import { describe, expect, it } from 'vitest';
import type { Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, ccAttackPreview, drmNotes, piecesModule, turnModule, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Full ASL Close Combat (ASLRB A11.11, A11.13, A11.14, A11.141, A11.15, A11.16, A11.34, A11.4, A11.51, A11.612, A4.51), and
 * the Starter Kit left as it was (SK1 3.8, SK4 3.8). Board y is Open Ground unless stated; the Germans are the ATTACKER.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };

function game(pieces: PieceSpec[], opts: { asl?: boolean; dice?: number[]; startPhase?: string; terrain?: Record<string, HexTerrainSpec>; hexMarkers?: Record<string, Record<string, unknown>>; ssr?: ScenarioDef['ssr'] } = {}) {
  return makeEngine({
    scenario: { ...GE_RU, ...(opts.ssr ? { ssr: opts.ssr } : {}) },
    modules: opts.asl === false ? SK : ASL,
    startPhase: opts.startPhase ?? 'APh',
    pieces,
    ...(opts.terrain ? { terrain: opts.terrain } : {}),
    ...(opts.dice ? { dice: opts.dice } : {}),
    ...(opts.hexMarkers ? { hexMarkers: opts.hexMarkers } : {}),
  });
}
const ge = (id: string, def = 'ge.467', hex = 'yO5', tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def, side: 'ge', hex, tags });
const ru = (id: string, def = 'ru.447', hex = 'yO5', tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def, side: 'ru', hex, tags });
/** A German unit that advanced into the Russians' Location this APh: a new CC there (the CC counter on it). */
const newcomer = (id: string, def = 'ge.467', hex = 'yO5', tags: PieceSpec['tags'] = {}): PieceSpec => ge(id, def, hex, { advancedInto: hex, ...tags });
const ev = <T,>(events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as T);

/** On to the CCPh and through it to the first declaration (nothing announced, the leaders as they are). */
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

describe('A11.11, A11.16, A4.51: the broken and CX DRM per target', () => {
  // Two German 4-6-7 attack a CX Russian 4-4-7 and a fresh one at 1:1 (kill 5) and roll 3+2.
  const play = (asl: boolean) => {
    const { engine, state } = game([newcomer('g1'), newcomer('g2'), ru('r1', 'ru.447', 'yO5', { cx: true }), ru('r2')], { asl, dice: [3, 2, 6, 6], hexMarkers: { yO5: { cc: true } } });
    let s = toDeclare(engine, state);
    const pv = ccAttackPreview(engine.env(s), 'yO5', 'ge', { attackers: ['g1', 'g2'], targets: ['r1', 'r2'] });
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g1', 'g2'], targets: ['r1', 'r2'] }] }).state;
    const t = act(engine, s, { type: 'cc.declare', attacks: [] });
    return { pv, t };
  };
  it('full ASL: the -1 applies only to the CX unit (Q&A to A11.11): it dies on 4, the other is Reduced on 5', () => {
    const { pv, t } = play(true);
    expect(pv.drm).toBe(0);
    expect(pv.drmNotes.map((n) => n.label)).toContain('-1 vs CX (1 of the 2 targets)');
    expect(t.state.pieces['r1']!.loc.kind).toBe('eliminated');
    expect(t.state.pieces['r2']!.defId).toBe('ru.247');
    expect(ev<{ targetDrm: Record<string, number> }>(t.events, 'sk1.cc.attack')[0]!.targetDrm).toEqual({ r1: -1 });
  });
  it('the Starter Kit: -1 to the whole attack (SK1 3.3): both die', () => {
    const { pv, t } = play(false);
    expect(pv.drm).toBe(-1);
    expect(t.state.pieces['r1']!.loc.kind).toBe('eliminated');
    expect(t.state.pieces['r2']!.loc.kind).toBe('eliminated');
  });
  it('full ASL: -2 against the broken unit of a mixed target; the Starter Kit only when every target is broken (SK1 3.8)', () => {
    const pieces = [newcomer('g1'), ru('r1', 'ru.447', 'yO5', { broken: true }), ru('r2')];
    for (const asl of [true, false]) {
      const { engine, state } = game(pieces, { asl, hexMarkers: { yO5: { cc: true } } });
      const s = toDeclare(engine, state);
      const pv = ccAttackPreview(engine.env(s), 'yO5', 'ge', { attackers: ['g1'], targets: ['r1', 'r2'] });
      expect(pv.drmNotes.map((n) => n.label).filter((l) => /broken/.test(l ?? ''))).toEqual(asl ? ['-2 vs broken (1 of the 2 targets)'] : []);
    }
  });
});

describe('A11.15: a Melee of broken units holds until the CCPh', () => {
  const pieces = [ge('g', 'ge.467', 'yO5', { broken: true }), ru('r', 'ru.447', 'yO5', { broken: true })];
  it('full ASL: Infantry of both sides, broken or not (Q&A to A11.15 & A11.16); the Starter Kit wants an unbroken unit (SK1 3.8)', () => {
    for (const asl of [true, false]) {
      const { engine, state } = game(pieces, { asl, hexMarkers: { yO5: { melee: true } } });
      expect(engine.env(state).query('cc.meleeHolds', { hex: 'yO5' }, false)).toBe(asl);
    }
  });
  it('one side gone, it ends at once (Q&A to A11.15)', () => {
    const { engine, state } = game([ge('g', 'ge.467', 'yO5', { broken: true })], { hexMarkers: { yO5: { melee: true } } });
    expect(engine.env(state).query('cc.meleeHolds', { hex: 'yO5' }, false)).toBe(false);
  });
  it('a vehicle holds the Infantry (A11.7); one in Motion does not', () => {
    const t34 = { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'yO5', tags: { vca: 0, ca: 0 } };
    const held = game([ge('g'), t34], { hexMarkers: { yO5: { melee: true } } });
    expect(held.engine.env(held.state).query('cc.meleeHolds', { hex: 'yO5' }, false)).toBe(true);
    const moving = game([ge('g'), { ...t34, tags: { vca: 0, ca: 0, motion: true } }], { hexMarkers: { yO5: { melee: true } } });
    expect(moving.engine.env(moving.state).query('cc.meleeHolds', { hex: 'yO5' }, false)).toBe(false);
  });
});

describe('A11.13: a SW lost with the unit that possessed it', () => {
  // The German 4-6-7 attacks the Russian 4-4-7 with its LMG at 1:1 (kill 5); the Russian strikes back at 1:1 with 6+5.
  const play = (dice: number[], asl = true) => {
    const { engine, state } = game([newcomer('g1'), ru('r'), { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 'r' }], { asl, dice, hexMarkers: { yO5: { cc: true } } });
    let s = toDeclare(engine, state);
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g1'], targets: ['r'] }] }).state;
    return act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['r'], targets: ['g1'] }] });
  };
  it('an Original colored dr of 1 (DR 3) and a dr of 5 ≤ the Kill Number 5: the LMG is eliminated too', () => {
    const t = play([2, 1, 6, 5, 5]);
    expect(t.state.pieces['r']!.loc.kind).toBe('eliminated');
    expect(t.state.pieces['lmg']!.loc.kind).toBe('eliminated');
    expect(ev(t.events, 'asl.cc.swLoss')).toEqual([{ unit: 'r', sw: 'lmg', colored: 1, dr: 5, kill: 5, side: 'ge', lost: true }]);
  });
  it('a dr above the Kill Number leaves it in the Location, unpossessed', () => {
    const t = play([2, 1, 6, 5, 6]);
    expect(t.state.pieces['r']!.loc.kind).toBe('eliminated');
    expect(t.state.pieces['lmg']!.loc).toMatchObject({ kind: 'hex', hex: 'yO5' });
  });
  it('a colored dr of 2 (DR 3): no dr; the Starter Kit never', () => {
    for (const asl of [true, false]) {
      const t = play([1, 2, 6, 5], asl);
      expect(t.state.pieces['r']!.loc.kind).toBe('eliminated');
      expect(t.state.pieces['lmg']!.loc).toMatchObject({ kind: 'hex', hex: 'yO5' });
      expect(t.events.filter((e) => e.type === 'dice.rolled' && /^(CC|A11.13)/.test((e.payload as { label: string }).label))).toHaveLength(2);
    }
    const sk = play([2, 1, 6, 5], false);
    expect(sk.state.pieces['lmg']!.loc).toMatchObject({ kind: 'hex', hex: 'yO5' });
  });
  it("a vehicle's CMG attack kills on the CC Table's black numbers too (A11.62)", () => {
    // The PzKpfw IV's 5 FP CMG against the Russian HS's CCV 3: 3:2, kill 6; the HS passes, the vehicle rolls 2+1.
    const { engine, state } = game([{ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yO5', tags: { vca: 0, ca: 0 } }, { id: 'pzc', def: 'ge.pzivf2.cmg', side: 'ge', heldBy: 'pz' }, ru('r', 'ru.247'), { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 'r' }], {
      dice: [2, 1, 3],
      hexMarkers: { yO5: { melee: true } },
    });
    let s = toDeclare(engine, state);
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'ccDeclare', owner: 'ru' });
    s = act(engine, s, { type: 'cc.declare', attacks: [] }).state;
    const t = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['pz'], targets: ['r'] }] });
    expect(t.state.pieces['r']!.loc.kind).toBe('eliminated');
    expect(t.state.pieces['lmg']!.loc.kind).toBe('eliminated');
  });
});

describe('A11.4: the Ambush drm in full; A11.17, A11.18 Stealth and Lax by SSR', () => {
  const drm = (pieces: PieceSpec[], side: string, ssr: ScenarioDef['ssr'] = []) => {
    const { engine, state } = game(pieces, { ssr });
    const env = engine.env(state);
    const res = env.explain('cc.ambushDrm', { hex: 'yO5', side, units: pieces.filter((p) => p.side === side && p.hex === 'yO5' && !/pz|t34/.test(p.id)).map((p) => p.id) }, 0);
    return { value: res.value, labels: drmNotes(res).flatMap((n) => (n.label ? [n.label] : [])) };
  };
  it('the Partisan EX without its "?": a Stealthy squad -1, its CX 8-0 +1', () => {
    expect(drm([ge('g'), ge('l', 'ge.L80', 'yO5', { cx: true })], 'ge', [{ module: 'stealthy', params: { side: 'ge', defs: ['ge.467'] }, text: '' }])).toEqual({ value: 0, labels: ['+1 CX', '-1 Stealthy'] });
  });
  it('H3: a BU AFV in the force, +2 Vehicle and +1 BU AFV', () => {
    expect(drm([ge('g'), { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yO5', tags: { vca: 0, ca: 0 } }], 'ge')).toEqual({ value: 3, labels: ['+2 Vehicle', '+1 BU AFV'] });
    expect(drm([ge('g'), { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yO5', tags: { vca: 0, ca: 0, ce: true } }], 'ge')).toEqual({ value: 2, labels: ['+2 Vehicle'] });
  });
  it('J2: a broken unit +1', () => {
    expect(drm([ru('r', 'ru.447', 'yO5', { broken: true })], 'ru')).toEqual({ value: 1, labels: ['+1 broken'] });
  });
  it('a 6+1 leader with a MMC: his +1 applies (A10.7); alone he adds nothing', () => {
    expect(drm([ru('r'), ru('l', 'ru.L61')], 'ru')).toEqual({ value: 1, labels: ['+1 leadership'] });
    expect(drm([ru('l', 'ru.L61')], 'ru')).toEqual({ value: 0, labels: [] });
  });
  it('a leader with another SMC is not alone (A11.14): the best leadership applies', () => {
    expect(drm([ru('l1', 'ru.L91'), ru('l2', 'ru.L81')], 'ru').value).toBe(-1);
  });
  it('Lax by SSR +1; a Lax unit is never Stealthy (A11.17 "unless Lax"); Inexperienced is Lax (A19.36)', () => {
    const lax = [{ module: 'lax', params: { side: 'ru' }, text: '' }];
    expect(drm([ru('r')], 'ru', lax)).toEqual({ value: 1, labels: ['+1 Lax'] });
    expect(drm([ru('r')], 'ru', [...lax, { module: 'stealthy', params: { side: 'ru' }, text: '' }])).toEqual({ value: 1, labels: ['+1 Lax'] });
    expect(drm([ru('r', 'ru.426')], 'ru')).toEqual({ value: 1, labels: ['+1 Lax (Inexperienced)'] });
  });
  it('the Starter Kit keeps its own list (SK1 3.8): Inexperienced, no broken, no vehicle, no positive leadership', () => {
    const { engine, state } = game([ru('r', 'ru.426', 'yO5', { broken: true }), ru('l', 'ru.L61')], { asl: false });
    const res = engine.env(state).explain('cc.ambushDrm', { hex: 'yO5', side: 'ru', units: ['r', 'l'] }, 0);
    expect(drmNotes(res).flatMap((n) => (n.label ? [n.label] : []))).toEqual(['+1 Inexperienced']);
  });
});

describe('A11.34: an Ambush in a Location holding a vehicle', () => {
  it('the ambusher resolves all its attacks first; the vehicle sequence waits for the next CCPh', () => {
    // The German advanced into the woods: his dr 1 against the Russian 6 (+3 for the BU T-34) ambushes.
    const { engine, state } = game([newcomer('g'), ru('r'), { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yO5', tags: { vca: 0, ca: 0 } }], { dice: [1, 6], terrain: { yO5: { terrain: 'woods' } }, hexMarkers: { yO5: { cc: true } } });
    const s = toDeclare(engine, state);
    expect(s.ext['sk1.cc']).toMatchObject({ ambusher: 'ge', step: 'ambusher' });
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'ccDeclare', owner: 'ge' });
  });
});

describe('A11.14, A11.141: SMC in CC', () => {
  it('a DEFENDER leader beside a friendly MMC attacks alone only once announced, and then defends alone', () => {
    const pieces = [newcomer('g'), ru('r'), ru('l', 'ru.L91')];
    const { engine, state } = game(pieces, { hexMarkers: { yO5: { cc: true } } });
    let s = act(engine, state, { type: 'endPhase' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'ccAnnounce', owner: 'ru' });
    // Not announced: the leader attacks only with the squad he is stacked on.
    const quiet = toDeclare(engine, act(engine, s, { type: 'cc.announced' }).state);
    const g1 = act(engine, quiet, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['l', 'r'] }] }).state;
    expect(engine.validate(g1, { type: 'cc.declare', attacks: [{ attackers: ['l'], targets: ['g'] }], side: 'ru', decisionId: engine.currentDecision(g1)!.id })).toMatch(/did not announce his solo attack status/);
    expect(engine.validate(quiet, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['l'] }], side: 'ge', decisionId: engine.currentDecision(quiet)!.id })).toMatch(/defends together with r/);
    // Announced: he defends alone, so he may be singled out, and attacks alone.
    s = act(engine, s, { type: 'cc.announce', unit: 'l', as: 'solo' }).state;
    s = toDeclare(engine, act(engine, s, { type: 'cc.announced' }).state);
    expect(engine.validate(s, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['l'] }], side: 'ge', decisionId: engine.currentDecision(s)!.id })).toBeNull();
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['r'] }] }).state;
    expect(engine.validate(s, { type: 'cc.declare', attacks: [{ attackers: ['l', 'r'], targets: ['g'] }], side: 'ru', decisionId: engine.currentDecision(s)!.id })).toMatch(/announced his solo attack status/);
    expect(engine.validate(s, { type: 'cc.declare', attacks: [{ attackers: ['l'], targets: ['g'] }], side: 'ru', decisionId: engine.currentDecision(s)!.id })).toBeNull();
  });
  it('the A11.141 EX: a 4-6-7 with an 8-1 attack two 4-4-7 at 1:2 (5-8) with -1', () => {
    const { engine, state } = game([newcomer('g'), newcomer('l', 'ge.L81'), ru('r1'), ru('r2')], { hexMarkers: { yO5: { cc: true } } });
    const s = toDeclare(engine, state);
    const pv = ccAttackPreview(engine.env(s), 'yO5', 'ge', { attackers: ['g', 'l'], targets: ['r1', 'r2'] });
    expect([pv.attackFp, pv.defenseFp, pv.odds, pv.drm]).toEqual([5, 8, '1:2', -1]);
  });
  it('two leaders together are not alone: the better directs their attack (A11.14, A11.141); in the Starter Kit no DRM without a MMC', () => {
    for (const asl of [true, false]) {
      const { engine, state } = game([newcomer('l1', 'ge.L91'), newcomer('l2', 'ge.L81'), ru('r', 'ru.247')], { asl, hexMarkers: { yO5: { cc: true } } });
      const s = toDeclare(engine, state);
      expect(ccAttackPreview(engine.env(s), 'yO5', 'ge', { attackers: ['l1', 'l2'], targets: ['r'] }).drm).toBe(asl ? -1 : 0);
      expect(ccAttackPreview(engine.env(s), 'yO5', 'ge', { attackers: ['l1'], targets: ['r'] }).drm).toBe(0);
    }
  });
});

describe('A11.51: the escort DRM; A11.612: no AF in CC', () => {
  const pz = { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yO5', tags: { vca: 0, ca: 0 } };
  const pzMg = { id: 'pzc', def: 'ge.pzivf2.cmg', side: 'ge', heldBy: 'pz' };
  it('+2 per unbroken, unpinned escorting squad, +1 per HS; not a broken or pinned one', () => {
    const { engine, state } = game([pz, pzMg, ge('g1'), ge('g2', 'ge.247'), ge('g3', 'ge.467', 'yO5', { broken: true }), ge('g4', 'ge.467', 'yO5', { pinned: true }), ru('r')], { hexMarkers: { yO5: { melee: true } } });
    const pv = ccAttackPreview(engine.env(state), 'yO5', 'ru', { attackers: ['r'], targets: ['pz'] });
    expect(pv.drmNotes.map((n) => n.label)).toContain('+3 escort (A11.51)');
  });
  it('the Starter Kit has no escort DRM (SK4 3.8)', () => {
    const { engine, state } = game([pz, pzMg, ge('g1'), ru('r')], { asl: false, hexMarkers: { yO5: { melee: true } } });
    expect(ccAttackPreview(engine.env(state), 'yO5', 'ru', { attackers: ['r'], targets: ['pz'] }).drmNotes.map((n) => n.label)).not.toContain('+2 escort (A11.51)');
  });
  it('the armor does not count: the same CCV and DRM against a T-34 (AF 11) as against a PzKpfw IV (AF 6)', () => {
    const t34 = { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'yO5', tags: { vca: 0, ca: 0 } };
    const t34Mg = { id: 'tc', def: 'ru.T34M43.cmg', side: 'ru', heldBy: 't' };
    const a = game([pz, pzMg, ru('r')], { hexMarkers: { yO5: { melee: true } } });
    const b = game([t34, t34Mg, ge('g')], { hexMarkers: { yO5: { melee: true } } });
    const pa = ccAttackPreview(a.engine.env(a.state), 'yO5', 'ru', { attackers: ['r'], targets: ['pz'] });
    const pb = ccAttackPreview(b.engine.env(b.state), 'yO5', 'ge', { attackers: ['g'], targets: ['t'] });
    expect([pa.ccv?.value, pa.drm]).toEqual([pb.ccv?.value, pb.drm]);
  });
});
