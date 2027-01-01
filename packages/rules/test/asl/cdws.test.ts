import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, cdwsIllegal, cdwsTargets, piecesModule, turnModule, vehicleMgDefs, type CounterDef, type ScenarioDef, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS as BASE, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * The Close Defense Weapon System (ASLRB A11.622, D13.34): a BU German AFV with "sN" fires it in the CCPh once it (or its
 * escort) has been attacked in CC: 16 FP on the IFT against every unarmored unit in its Location, friendly ones too; an
 * Original DR above its Usage Number does nothing. The Russians are the ATTACKER; yO5 is Open Ground. The fixture IFT's 16
 * column reads 9 as a 1MC.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const RU_GE: Partial<ScenarioDef> = { date: 'August 1944', firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const COUNTERS: Record<string, CounterDef> = { 'ge.pzivf2': { ...BASE['ge.pzivf2']!, smoke: [{ kind: 'sN', n: 9 }] } as CounterDef };

function game(extra: PieceSpec[] = [], tkTags: PieceSpec['tags'] = {}, dice: number[] = []) {
  return makeEngine({
    scenario: RU_GE,
    modules: ASL,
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

describe('A11.622: the sN in CC', () => {
  it('attacked by the squad (no effect), the BU tank fires its sN: 16 FP on the squad and its own escort, DR 9 a 1MC', () => {
    // The Russian CC vs the tank: 6,6 does nothing. The sN: 4,5 = 9 ≤ 9. Then each unit's 1MC, both passed on 1,2.
    const { engine, state } = game([{ id: 'h', def: 'ge.247', side: 'ge', hex: 'yO5' }], {}, [6, 6, 4, 5, 1, 2, 1, 2]);
    let s = toDeclare(engine, state);
    expect(engine.currentDecision(s)!.owner).toBe('ru');
    expect(cdwsTargets(engine.env(s), 'tk')).toEqual(['h', 'r1']);
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['r1'], targets: ['tk'] }] }).state;
    expect(engine.currentDecision(s)!.owner).toBe('ge');
    expect(engine.legalActions(s, 'ge')).toContainEqual(expect.objectContaining({ type: 'cc.sN', vehicle: 'tk' }));
    const r = act(engine, s, { type: 'cc.sN', vehicle: 'tk' });
    expect(r.events.find((e) => e.type === 'asl.cdws.fired')?.payload).toMatchObject({ vehicle: 'tk', dr: 9, usage: 9, effect: true, targets: ['h', 'r1'] });
    const res = r.events.filter((e) => e.type === 'sk1.fire.result').map((e) => e.payload as { unit: string; result: { kind: string } });
    expect(res.map((x) => [x.unit, x.result.kind]).sort()).toEqual([['h', 'MC'], ['r1', 'MC']]);
    s = r.state;
    expect(engine.currentDecision(s)!.kind).toBe('ccDeclare');
    // A11.622: "cannot be combined with any other form of FP", but it is an attack of its own: the rule's example has the
    // tank fire its sN, then attack again with its CMG in that CCPh (A11.62: CMG/AAMG FP in one or more CC attacks).
    expect(why(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['tk'], targets: ['r1'] }] })).toBeNull();
    s = act(engine, s, { type: 'cc.declare', attacks: [] }).state;
    const next = playTo(engine, s, 'ge', 'MPh');
    expect(next.pieces['tk']!.tags['cdwsArmed']).toBeUndefined();
    expect(next.pieces['tk']!.tags['cdwsFired']).toBeUndefined();
    expect(next.pieces['tk']!.tags['smokeUsed']).toBeUndefined();
  });

  it('in Motion it still attacks on the 16 column: the sN FP is never halved (D3 chart note 8; Q&A to A11.622)', () => {
    const { engine, state } = game([], { motion: true }, [6, 6, 4, 5, 1, 2]);
    let s = toDeclare(engine, state);
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['r1'], targets: ['tk'] }] }).state;
    const r = act(engine, s, { type: 'cc.sN', vehicle: 'tk' });
    expect(r.events.find((e) => e.type === 'asl.cdws.fired')?.payload).toMatchObject({ effect: true, targets: ['r1'] });
    // DR 9 on the 16 column is the fixture's 1MC, as for a stopped tank.
    const res = r.events.filter((e) => e.type === 'sk1.fire.result').map((e) => e.payload as { unit: string; result: { kind: string } });
    expect(res.map((x) => [x.unit, x.result.kind])).toEqual([['r1', 'MC']]);
  });

  it('an Original DR above the Usage Number does nothing', () => {
    const { engine, state } = game([], {}, [6, 6, 5, 5]);
    let s = toDeclare(engine, state);
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['r1'], targets: ['tk'] }] }).state;
    const r = act(engine, s, { type: 'cc.sN', vehicle: 'tk' });
    expect(r.events.find((e) => e.type === 'asl.cdws.fired')?.payload).toMatchObject({ dr: 10, effect: false });
    expect(r.events.some((e) => e.type === 'sk1.fire.result')).toBe(false);
  });

  it('before being attacked it may not fire (the Russian declined); a CE tank never', () => {
    const { engine, state } = game();
    let s = toDeclare(engine, state);
    s = act(engine, s, { type: 'cc.declare', attacks: [] }).state;
    // The Russians declared no attack: the Germans declare next, and their tank may not fire its sN.
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'ccDeclare', owner: 'ge' });
    expect(why(engine, s, { type: 'cc.sN', vehicle: 'tk' })).toMatch(/after the AFV \(in full ASL, or its Personnel Escort\) was attacked/);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'cc.sN')).toBe(false);
    const ce = game([], { ce: true });
    const t = toDeclare(ce.engine, ce.state);
    expect(cdwsIllegal(ce.engine.env(t), 'tk')).toMatch(/Buttoned Up/);
  });
});

describe('German Vehicle Note 30: the Tiger\'s mine dischargers', () => {
  // "used (in CC/melee only) just like a sN, but with 12 FP and no smoke placement ability": "M7" on the PzKpfw VIE's back.
  const TIGER = { ...BASE['ge.pzvie']!, smoke: undefined, mineDischargers: 7 } as CounterDef;
  const TIGER_COUNTERS: Record<string, CounterDef> = Object.fromEntries([TIGER, ...vehicleMgDefs(TIGER as VehicleDef)].map((d) => [d.id, d as CounterDef]));
  const tiger = (tags: PieceSpec['tags'] = {}, dice: number[] = []) =>
    makeEngine({
      scenario: RU_GE,
      modules: ASL,
      counters: TIGER_COUNTERS,
      startPhase: 'APh',
      dice,
      hexMarkers: { yO5: { cc: true } },
      pieces: [
        { id: 'tk', def: 'ge.pzvie', side: 'ge', hex: 'yO5', tags: { vca: 0, ca: 0, ...tags } },
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yO5', tags: { advancedInto: 'yO5' } },
      ],
    });

  it('attacked, the BU Tiger fires them on the 12 column: DR 7 ≤ 7, the fixture\'s 2MC; no smoke placed, and next Player Turn nothing is left', () => {
    const { engine, state } = tiger({}, [6, 6, 3, 4, 1, 2]);
    let s = toDeclare(engine, state);
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['r1'], targets: ['tk'] }] }).state;
    expect(engine.legalActions(s, 'ge')).toContainEqual(expect.objectContaining({ type: 'cc.sN', vehicle: 'tk' }));
    const r = act(engine, s, { type: 'cc.sN', vehicle: 'tk' });
    expect(r.events.find((e) => e.type === 'asl.cdws.fired')?.payload).toMatchObject({ vehicle: 'tk', dr: 7, usage: 7, effect: true, kind: 'M', fp: 12 });
    const res = r.events.filter((e) => e.type === 'sk1.fire.result').map((e) => e.payload as { unit: string; result: { kind: string; n?: number } });
    expect(res.map((x) => [x.unit, x.result.kind, x.result.n])).toEqual([['r1', 'MC', 2]]);
    expect(r.state.pieces['tk']!.tags['smokeUsed']).toBeUndefined();
    s = engine.currentDecision(r.state)?.kind === 'ccDeclare' ? act(engine, r.state, { type: 'cc.declare', attacks: [] }).state : r.state;
    const next = playTo(engine, s, 'ge', 'MPh');
    expect(next.pieces['tk']!.tags['cdwsFired']).toBeUndefined();
    expect(next.pieces['tk']!.tags['cdwsArmed']).toBeUndefined();
  });

  it('only from a BU Tiger, as the sN; a Tiger without them has none', () => {
    const ce = tiger({ ce: true });
    expect(cdwsIllegal(ce.engine.env(toDeclare(ce.engine, ce.state)), 'tk')).toMatch(/mine dischargers .*Buttoned Up.*Note 30/);
    const plain = makeEngine({ scenario: RU_GE, modules: ASL, counters: { ...TIGER_COUNTERS, 'ge.pzvie': { ...TIGER, mineDischargers: undefined } as CounterDef }, startPhase: 'APh', hexMarkers: { yO5: { cc: true } }, pieces: [{ id: 'tk', def: 'ge.pzvie', side: 'ge', hex: 'yO5', tags: { vca: 0, ca: 0 } }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yO5', tags: { advancedInto: 'yO5' } }] });
    expect(cdwsIllegal(plain.engine.env(toDeclare(plain.engine, plain.state)), 'tk')).toMatch(/no Close Defense Weapon System/);
  });
});
