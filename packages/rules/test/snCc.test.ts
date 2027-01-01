import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { cdwsIllegal, cdwsTargets, piecesModule, playerTurnLeftovers, turnModule, type CounterDef, type ScenarioDef } from '../src';
import { sk1CoreModules } from '../src/sk1';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules } from '../src/sk3';
import { COUNTERS as BASE, act, makeEngine, playTo, type PieceSpec } from './fixtures';

/*
 * The sN in Close Combat in the Starter Kit. SK4 Close Combat sidebar: "Beginning in July 1944, certain German AFV are
 * equipped with a close defense weapon system (Nahverteidigungswaffe). It can be used to make an HE attack on the IFT if the
 * AFV is BU, but only during the CCPh after the AFV has been attacked in that CCPh (or if the AFV is the ambusher). If fired,
 * it attacks all Infantry units (including friendly ones) in the hex with 16 FP on the IFT. It cannot be combined with any
 * other attack and no TH roll is needed, however, if the original IFT roll is greater than the usage number (do not add +1
 * for being BU) there is no effect. No TEM/Smoke or other LOS Hindrances apply to this attack." SK4 7.5: "The sN is also
 * used during the CCPh as an attack vs enemy units, but without placing smoke."
 *
 * Before: the Starter Kit offered no sN attack at all (the `cc.sN` action was full ASL's); these tests failed.
 *
 * The Russians are the ATTACKER; yO5 is Open Ground. The fixture IFT's 16 column reads 9 as a 1MC.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const RU_GE: Partial<ScenarioDef> = { date: 'August 1944', firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const COUNTERS: Record<string, CounterDef> = { 'ge.pzivf2': { ...BASE['ge.pzivf2']!, smoke: [{ kind: 'sN', n: 9 }] } as CounterDef };

function game(extra: PieceSpec[] = [], tkTags: PieceSpec['tags'] = {}, dice: number[] = []) {
  return makeEngine({
    scenario: RU_GE,
    modules: SK,
    counters: COUNTERS,
    startPhase: 'APh',
    dice,
    hexMarkers: { yO5: { cc: true } },
    pieces: [
      { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'yO5', tags: { vca: 0, ca: 0, ...tkTags } },
      { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yO5', tags: { advancedInto: 'yO5' } },
      ...extra,
    ],
  });
}
function toDeclare(engine: Engine, s0: GameState): GameState {
  let s = s0.phase === 'CCPh' ? s0 : act(engine, s0, { type: 'endPhase' }).state;
  for (let i = 0; i < 10 && s.phase === 'CCPh' && engine.currentDecision(s)?.kind !== 'ccDeclare'; i++) {
    const d = engine.currentDecision(s)!;
    const pick = engine.legalActions(s, d.owner).find((a) => a.type === 'cc.announced' || a.type === 'cc.arranged' || a.type === 'cc.chooseHex');
    if (!pick) break;
    s = act(engine, s, pick).state;
  }
  return s;
}
const why = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};

describe('SK4 Close Combat sidebar, 7.5: the sN attack in CC (Starter Kit)', () => {
  it('attacked by the squad (no effect), the BU tank fires its sN: 16 FP on every Infantry unit in the hex, its own HS too', () => {
    // The Russian CC vs the tank: 6,6 does nothing. The sN: 4,5 = 9 ≤ 9. Then each unit's 1MC, both passed on 1,2.
    const { engine, state } = game([{ id: 'h', def: 'ge.247', side: 'ge', hex: 'yO5' }], {}, [6, 6, 4, 5, 1, 2, 1, 2]);
    let s = toDeclare(engine, state);
    expect(cdwsTargets(engine.env(s), 'tk')).toEqual(['h', 'r1']);
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['r1'], targets: ['tk'] }] }).state;
    expect(engine.currentDecision(s)!.owner).toBe('ge');
    expect(engine.legalActions(s, 'ge')).toContainEqual(expect.objectContaining({ type: 'cc.sN', vehicle: 'tk' }));
    const r = act(engine, s, { type: 'cc.sN', vehicle: 'tk' });
    expect(r.events.find((e) => e.type === 'asl.cdws.fired')?.payload).toMatchObject({ vehicle: 'tk', dr: 9, usage: 9, effect: true, targets: ['h', 'r1'] });
    const res = r.events.filter((e) => e.type === 'sk1.fire.result').map((e) => e.payload as { unit: string; result: { kind: string } });
    expect(res.map((x) => [x.unit, x.result.kind]).sort()).toEqual([['h', 'MC'], ['r1', 'MC']]);
    // No smoke is placed (SK4 7.5).
    expect(Object.values(r.state.hexMarkers ?? {}).some((m) => (m as Record<string, unknown>)['smoke'])).toBe(false);
    s = r.state;
    // "It cannot be combined with any other attack".
    expect(why(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['tk'], targets: ['r1'] }] })).toMatch(/fired its sN/);
    s = act(engine, s, { type: 'cc.declare', attacks: [] }).state;
    const next = playTo(engine, s, 'ge', 'MPh');
    expect(playerTurnLeftovers(next)).toEqual([]);
    expect(next.pieces['tk']!.tags['cdwsArmed']).toBeUndefined();
    expect(next.pieces['tk']!.tags['cdwsFired']).toBeUndefined();
    expect(next.pieces['tk']!.tags['smokeUsed']).toBeUndefined();
    // The tank moves in its own MPh.
    expect(engine.legalActions(next, 'ge').some((a) => a.type === 'vmove.start')).toBe(true);
  });

  it('an Original DR above the Usage Number does nothing', () => {
    const { engine, state } = game([], {}, [6, 6, 5, 5]);
    let s = toDeclare(engine, state);
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['r1'], targets: ['tk'] }] }).state;
    const r = act(engine, s, { type: 'cc.sN', vehicle: 'tk' });
    expect(r.events.find((e) => e.type === 'asl.cdws.fired')?.payload).toMatchObject({ dr: 10, effect: false });
    expect(r.events.some((e) => e.type === 'sk1.fire.result')).toBe(false);
  });

  it('before being attacked it may not fire; an attack on its friendly HS does not arm it (the sidebar names the AFV); a CE tank never', () => {
    const { engine, state } = game([{ id: 'h', def: 'ge.247', side: 'ge', hex: 'yO5' }]);
    let s = toDeclare(engine, state);
    expect(cdwsIllegal(engine.env(s), 'tk', 'ge')).toMatch(/after the AFV/);
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['r1'], targets: ['h'] }] }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'ccDeclare', owner: 'ge' });
    expect(why(engine, s, { type: 'cc.sN', vehicle: 'tk' })).toMatch(/after the AFV/);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'cc.sN')).toBe(false);
    const ce = game([], { ce: true });
    const t = toDeclare(ce.engine, ce.state);
    expect(cdwsIllegal(ce.engine.env(t), 'tk')).toMatch(/Buttoned Up/);
  });

  it('an AFV whose only CC attack is its sN (no MG) is still asked once attacked, and fires it; next turn it moves', () => {
    // Before: the CC declaration was skipped for a side with no CC attack on the Infantry rules' list, so an AFV without
    // MGs was never offered its sN. The Russian CC vs the tank: 6,6 does nothing. The sN: 4,5 = 9; the squad's 1MC on 1,2.
    const noMg: Record<string, CounterDef> = { 'ge.pzivf2': { ...COUNTERS['ge.pzivf2']!, mg: {} } as CounterDef };
    const { engine, state } = makeEngine({ scenario: RU_GE, modules: SK, counters: noMg, startPhase: 'APh', dice: [6, 6, 4, 5, 1, 2], hexMarkers: { yO5: { cc: true } }, pieces: [{ id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'yO5', tags: { vca: 0, ca: 0 } }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yO5', tags: { advancedInto: 'yO5' } }] });
    let s = toDeclare(engine, state);
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['r1'], targets: ['tk'] }] }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'ccDeclare', owner: 'ge' });
    expect(engine.legalActions(s, 'ge')).toContainEqual(expect.objectContaining({ type: 'cc.sN', vehicle: 'tk' }));
    const r = act(engine, s, { type: 'cc.sN', vehicle: 'tk' });
    expect(r.events.find((e) => e.type === 'asl.cdws.fired')?.payload).toMatchObject({ vehicle: 'tk', effect: true, targets: ['r1'] });
    // With nothing else to declare, its declaration closes by itself.
    expect(engine.currentDecision(r.state)?.kind).not.toBe('ccDeclare');
    const next = playTo(engine, r.state, 'ge', 'MPh');
    expect(playerTurnLeftovers(next)).toEqual([]);
    expect(engine.legalActions(next, 'ge').some((a) => a.type === 'vmove.start')).toBe(true);
  });

  it('an AFV without MGs that was not attacked is not asked (its sN is not armed)', () => {
    const noMg: Record<string, CounterDef> = { 'ge.pzivf2': { ...COUNTERS['ge.pzivf2']!, mg: {} } as CounterDef };
    const { engine, state } = makeEngine({ scenario: RU_GE, modules: SK, counters: noMg, startPhase: 'APh', hexMarkers: { yO5: { cc: true } }, pieces: [{ id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'yO5', tags: { vca: 0, ca: 0 } }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yO5', tags: { advancedInto: 'yO5' } }] });
    const s = act(engine, toDeclare(engine, state), { type: 'cc.declare', attacks: [] }).state;
    expect(engine.currentDecision(s)?.kind).not.toBe('ccDeclare');
  });

  it('before July 1944 the AFV has no sN', () => {
    const early: Record<string, CounterDef> = { 'ge.pzivf2': { ...BASE['ge.pzivf2']!, smoke: [{ kind: 'sN', steps: [{ n: 9, from: { year: 1944, month: 7 } }] }] } as CounterDef };
    const { engine, state } = makeEngine({ scenario: { ...RU_GE, date: 'May 1944', month: 5 } as Partial<ScenarioDef>, modules: SK, counters: early, startPhase: 'APh', hexMarkers: { yO5: { cc: true } }, pieces: [{ id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'yO5', tags: { vca: 0, ca: 0 } }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yO5', tags: { advancedInto: 'yO5' } }] });
    const s = toDeclare(engine, state);
    expect(cdwsIllegal(engine.env(s), 'tk', 'ge')).toMatch(/no Close Defense Weapon System/);
  });
});
