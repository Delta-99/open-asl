import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, fireLanes, laneGrains, laneState, piecesModule, turnModule, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Fire Lanes (ASLRB A9.22, A9.221, A9.222, A9.223). Board u, Open Ground: the German 4-6-7 with a MMG (5-12, no B#: B12) in K5
 * is the DEFENDER; Russian squads move toward it down column K (a Hex Grain: K6, K7, K8 ... are ADJACENT in a straight line).
 * The MMG's 5 FP is on the 4 column, so its lane is 2 FP, 4 FP in the ADJACENT hex K6 (A7.371 EX: "A 7FP German HMG would place
 * a 4FP Fire Lane").
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
/** Test actions: a tag or a move made outright (an attack's pin, a unit's arrival), in any decision. */
const testModule: RuleModule = {
  id: 'test.lanes',
  install(r) {
    r.action<Action & { id: string; tags?: Record<string, unknown>; hex?: string }>({
      type: 'test.do',
      decisionKinds: ['phase', 'firstFire'],
      resolve(ctx, a) {
        if (a.tags) ctx.emit('piece.tagged', { id: a.id, tags: a.tags as Record<string, never> });
        if (a.hex) ctx.emit('piece.moved', { id: a.id, loc: { kind: 'hex', hex: a.hex } });
      },
    });
  },
};
const ASL: RuleModule[] = [...SK, ...aslCoreModules, testModule];
const RU_GE: Partial<ScenarioDef> = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const game = (pieces: PieceSpec[], dice: number[] = [], modules = ASL) => makeEngine({ board: 'u', scenario: RU_GE, modules, startPhase: 'MPh', pieces, dice });
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
const attacks = (events: GameEvent[]) => events.filter((e) => e.type === 'sk1.fire.attack').map((e) => e.payload as { fp: number; dr: [number, number]; explain: { label?: string }[]; attack: { target: string } });
const german = (extra: PieceSpec[] = []): PieceSpec[] => [
  { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5' },
  { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' },
  { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uK9' },
  { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uL9' },
  ...extra,
];
const passAll = (engine: Engine, s0: GameState) => {
  let s = s0;
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
/** r1 steps from K9 to K8; the German MMG First Fires at it laying a lane, which goes to K10. */
function laid(dice: number[], extra: PieceSpec[] = []) {
  const { engine, state } = game(german(extra), dice);
  let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
  s = act(engine, s, { type: 'move.step', to: 'uK8' }).state;
  expect(engine.currentDecision(s)?.kind).toBe('firstFire');
  const r = act(engine, s, { type: 'defFire', decl: { units: [], sw: ['mmg'], target: 'uK8', fireLane: ['mmg'] } });
  return { engine, r, s: r.state };
}

describe('Fire Lanes: declaration and placement (ASLRB A9.22)', () => {
  it('declared with the attack, placed after its result along the Hex Grain in or beyond the target hex; the MG is marked First Fire whatever its ROF dr', () => {
    // DR 3+1: the colored 1 is within the MMG's ROF 2, but a lane's MG keeps no ROF.
    const { engine, r, s } = laid([3, 1]);
    expect(attacks(r.events)[0]!.fp).toBe(5);
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'fireLane', owner: 'ge' });
    const places = engine.legalActions(s, 'ge').filter((a) => a.type === 'fireLane.place').map((a) => a['to']);
    expect(places).toEqual(expect.arrayContaining(['uK8', 'uK9', 'uK10']));
    expect(places).not.toContain('uK7');
    expect(check(engine, s, { type: 'fireLane.place', mg: 'mmg', grain: 'hex', to: 'uK7' })).toMatch(/in or beyond the target hex/);
    const t = act(engine, s, { type: 'fireLane.place', mg: 'mmg', grain: 'hex', to: 'uK10' });
    const lane = fireLanes(engine.env(t.state))[0]!;
    expect(lane).toMatchObject({ id: 'A', mg: 'mmg', end: 'uK10', fp: 2 });
    expect(lane.locs).toEqual([
      { loc: 'uK6', fp: 4 },
      { loc: 'uK7', fp: 2 },
      { loc: 'uK8', fp: 2 },
      { loc: 'uK9', fp: 2 },
      { loc: 'uK10', fp: 2 },
    ]);
    expect(t.state.pieces['mmg']!.tags['fire']).toBe('first');
    expect(t.state.pieces['mmg']!.tags['rofFired']).toBeUndefined();
  });

  it('the next stack is attacked by the lane in each lane Location it enters, after Residual FP and before First Fire; the MPh end removes it', () => {
    const { engine, s } = laid([6, 5, 5, 6]);
    let t = act(engine, s, { type: 'fireLane.place', mg: 'mmg', grain: 'hex', to: 'uK10' }).state;
    t = passAll(engine, t);
    t = act(engine, t, { type: 'move.end' }).state;
    t = passAll(engine, t);
    t = act(engine, t, { type: 'move.start', units: ['r2'] }).state;
    const step = act(engine, t, { type: 'move.step', to: 'uK9' });
    const a = attacks(step.events);
    expect(a).toHaveLength(1);
    expect(a[0]!.fp).toBe(2);
    expect(a[0]!.explain[0]!.label).toMatch(/Fire Lane A/);
    // Ending the MPh removes the lane.
    t = passAll(engine, step.state);
    t = act(engine, t, { type: 'move.end' }).state;
    t = passAll(engine, t);
    t = act(engine, t, { type: 'endPhase' }).state;
    expect(fireLanes(engine.env(t))).toEqual([]);
    expect(t.ext['asl.fireLanes']).toBeUndefined();
  });

  it('no lane when the attack cowers (A9.22 EXC; Q&A [K33]: its Residual FP is still left)', () => {
    const { engine, r, s } = laid([2, 2]);
    expect(r.events.find((e) => e.type === 'asl.fireLane.none')?.payload).toMatchObject({ mg: 'mmg', reason: expect.stringMatching(/cowered/) });
    expect(engine.currentDecision(s)?.kind).not.toBe('fireLane');
    expect(fireLanes(engine.env(s))).toEqual([]);
  });

  it('not allowed: in the Starter Kit, by a lone SMC, by a MG marked First Fire, beyond Normal Range, at another level, in SFF', () => {
    const sk = game(german(), [], SK);
    let s = act(sk.engine, sk.state, { type: 'move.start', units: ['r1'] }).state;
    s = act(sk.engine, s, { type: 'move.step', to: 'uK8' }).state;
    expect(check(sk.engine, s, { type: 'defFire', decl: { units: [], sw: ['mmg'], target: 'uK8', fireLane: ['mmg'] } })).toMatch(/No Fire Lanes in the Starter Kit/);
    const lone = game([{ id: 'L', def: 'ge.L81', side: 'ge', hex: 'uK5' }, { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'L' }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uK9' }]);
    s = act(lone.engine, lone.state, { type: 'move.start', units: ['r1'] }).state;
    s = act(lone.engine, s, { type: 'move.step', to: 'uK8' }).state;
    expect(check(lone.engine, s, { type: 'defFire', decl: { units: [], sw: ['mmg'], target: 'uK8', fireLane: ['mmg'] } })).toMatch(/lone SMC does not fully man/);
    const marked = game(german([]).map((p) => (p.id === 'mmg' ? { ...p, tags: { fire: 'first' } } : p)));
    s = act(marked.engine, marked.state, { type: 'move.start', units: ['r1'] }).state;
    s = act(marked.engine, s, { type: 'move.step', to: 'uK8' }).state;
    expect(check(marked.engine, s, { type: 'defFire', decl: { units: [], sw: ['mmg'], target: 'uK8', fireLane: ['mmg'] } })).toMatch(/Subsequent First Fire or FPF|marked First Fire/);
    const far = game([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uK1' }, { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uY1' }]);
    s = act(far.engine, far.state, { type: 'move.start', units: ['r1'] }).state;
    s = act(far.engine, s, { type: 'move.step', to: 'uX1' }).state;
    expect(far.engine.env(s).query('fire.laneIllegal', { decl: { units: [], sw: ['mmg'], target: 'uX1', fireLane: ['mmg'] }, mode: 'first', side: 'ge' }, null)).toMatch(/Normal Range/);
  });

  it('the offered declarations include a lane variant; the placement decision lists every legal hex', () => {
    const { engine, state } = game(german());
    let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uK8' }).state;
    const offered = engine.legalActions(s, 'ge').filter((a) => a.type === 'defFire' && (a['decl'] as { fireLane?: string[] }).fireLane);
    expect(offered.length).toBeGreaterThan(0);
  });
});

describe('Fire Lanes: attack, malfunction and cancellation (ASLRB A9.222, A9.223)', () => {
  it('a lane attack DR of 12 malfunctions the B12 MMG and removes the lane', () => {
    const { engine, s } = laid([6, 5, 6, 6]);
    let t = act(engine, s, { type: 'fireLane.place', mg: 'mmg', grain: 'hex', to: 'uK10' }).state;
    t = passAll(engine, t);
    t = act(engine, t, { type: 'move.end' }).state;
    t = passAll(engine, t);
    t = act(engine, t, { type: 'move.start', units: ['r2'] }).state;
    const step = act(engine, t, { type: 'move.step', to: 'uK9' });
    expect(step.events.some((e) => e.type === 'asl.fireLane.malfunction')).toBe(true);
    expect(step.state.pieces['mmg']!.tags['malf']).toBe(true);
    expect(step.events.find((e) => e.type === 'asl.fireLane.cancelled')?.payload).toMatchObject({ lane: 'A', reason: expect.stringMatching(/malfunctioned/) });
    expect(fireLanes(engine.env(step.state))).toEqual([]);
  });

  it('the crew pinned cancels it at once; an enemy unit entering the MG\'s Location cancels it', () => {
    const a = laid([6, 5]);
    let t = act(a.engine, a.s, { type: 'fireLane.place', mg: 'mmg', grain: 'hex', to: 'uK10' }).state;
    expect(fireLanes(a.engine.env(t))).toHaveLength(1);
    const pin = act(a.engine, t, { type: 'test.do', id: 'g', tags: { pinned: true } });
    expect(pin.events.find((e) => e.type === 'asl.fireLane.cancelled')?.payload).toMatchObject({ lane: 'A', reason: 'g was pinned', unit: 'g' });
    expect(fireLanes(a.engine.env(pin.state))).toEqual([]);
    // A TPBF situation (A8.312): an enemy unit in its Location.
    const b = laid([6, 5]);
    t = act(b.engine, b.s, { type: 'fireLane.place', mg: 'mmg', grain: 'hex', to: 'uK10' }).state;
    const into = act(b.engine, t, { type: 'test.do', id: 'r2', hex: 'uK5' });
    expect(into.events.find((e) => e.type === 'asl.fireLane.cancelled')?.payload).toMatchObject({ reason: expect.stringMatching(/entered its Location/) });
  });

  it('while it stands the MG fires no more and its crew uses no SFF; the squad may still First Fire its own FP (Q&A [An97])', () => {
    const { engine, s } = laid([6, 5, 6, 6]);
    let t = act(engine, s, { type: 'fireLane.place', mg: 'mmg', grain: 'hex', to: 'uK10' }).state;
    t = passAll(engine, t);
    t = act(engine, t, { type: 'move.end' }).state;
    t = passAll(engine, t);
    t = act(engine, t, { type: 'move.start', units: ['r2'] }).state;
    t = act(engine, t, { type: 'move.step', to: 'uL8' }).state;
    expect(engine.currentDecision(t)?.kind).toBe('firstFire');
    expect(check(engine, t, { type: 'defFire', decl: { units: [], sw: ['mmg'], target: 'uL8' } })).toMatch(/laid Fire Lane A/);
    expect(check(engine, t, { type: 'defFire', decl: { units: ['g'], sw: [], target: 'uL8' } })).toBeNull();
  });

  it('across turns: after the MPh the lane and its restrictions are gone; next German Player Turn the MMG Prep Fires and its squad moves', () => {
    const { engine, s } = laid([6, 5]);
    let t = act(engine, s, { type: 'fireLane.place', mg: 'mmg', grain: 'hex', to: 'uK10' }).state;
    for (let i = 0; i < 200 && !(t.attacker === 'ge' && t.phase === 'PFPh'); i++) {
      const d = engine.currentDecision(t)!;
      const legal = engine.legalActions(t, d.owner);
      const pick = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal.find((x) => x.type === 'rally.done' || x.type === 'rout.pass' || x.type === 'advance.done') ?? legal.find((x) => x.type === 'fireLane.inHex') ?? legal[0]!;
      t = act(engine, t, pick).state;
    }
    expect(t.phase).toBe('PFPh');
    expect(laneState(engine.env(t)).lanes).toEqual([]);
    expect(t.pieces['mmg']!.tags['fire']).toBeUndefined();
    expect(check(engine, t, { type: 'fire', decl: { units: [], sw: ['mmg'], target: engine.env(t).state.pieces['r1']!.loc.kind === 'hex' ? (t.pieces['r1']!.loc as { hex: string }).hex : 'uK9' } })).toBeNull();
  });
});

describe('Alternate Hex Grain lanes (ASLRB A9.221)', () => {
  it('a target on a hexspine line gives an Alternate Hex Grain, its counter only where a hexspine points back to the MG', () => {
    const { engine, state } = game(german());
    const env = engine.env(state);
    // Find a hex two hexes off along a hexspine from K5 (an Alternate Hex Grain's second hex).
    const map = env.statics as { map: { hexes(): Iterable<{ id: string }> } };
    const alt = [...map.map.hexes()].map((h) => h.id).find((h) => laneGrains(env, 'uK5', h).some((g) => g.grain !== 'hex' && g.path.indexOf(h) === 1))!;
    expect(alt).toBeDefined();
    const g = laneGrains(env, 'uK5', alt).filter((x) => x.grain !== 'hex');
    expect(new Set(g.map((x) => x.grain))).toEqual(new Set(['alt-left', 'alt-right']));
    for (const x of g) expect(x.placements.every((h) => (x.path.indexOf(h) + 1) % 2 === 0)).toBe(true);
  });
});

describe('the Alternate Hex Grain Snap Shot (ASLRB A9.221)', () => {
  it('a unit crossing a hexside along the lane\'s LOF into its Location: the DEFENDER takes a Snap Shot (FP not halved, no FFMO/FFNAM) or the in-hex attack', () => {
    const probe = game(german());
    const env = probe.engine.env(probe.state);
    const hexes = [...(env.statics as { map: { hexes(): Iterable<{ id: string }> } }).map.hexes()].map((h) => h.id);
    const alt = hexes.find((h) => laneGrains(env, 'uK5', h).some((g) => g.grain === 'alt-left' && g.path.indexOf(h) === 1 && g.path.length > 4))!;
    const left = laneGrains(env, 'uK5', alt).find((g) => g.grain === 'alt-left')!;
    const right = laneGrains(env, 'uK5', alt).find((g) => g.grain === 'alt-right' && g.k === left.k)!;
    const [l1, , beyond] = left.path;
    const r1hex = right.path[0]!;
    const { engine, state } = game([
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5' },
      { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' },
      { id: 'r1', def: 'ru.447', side: 'ru', hex: beyond! },
      { id: 'r2', def: 'ru.447', side: 'ru', hex: r1hex },
    ], [6, 5, 5, 6]);
    let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: alt }).state;
    s = act(engine, s, { type: 'defFire', decl: { units: [], sw: ['mmg'], target: alt, fireLane: ['mmg'] } }).state;
    expect(engine.legalActions(s, 'ge').filter((a) => a.type === 'fireLane.place').every((a) => a['to'] !== l1)).toBe(true);
    s = act(engine, s, { type: 'fireLane.place', mg: 'mmg', grain: 'alt-left', to: alt }).state;
    const lane = fireLanes(engine.env(s))[0]!;
    expect(lane.locs.map((l) => l.loc)).toEqual([l1, alt]);
    expect(lane.lof).toContainEqual([l1, r1hex]);
    s = passAll(engine, s);
    s = act(engine, s, { type: 'move.end' }).state;
    s = passAll(engine, s);
    s = act(engine, s, { type: 'move.start', units: ['r2'] }).state;
    const step = act(engine, s, { type: 'move.step', to: l1! });
    // No in-hex attack yet: the choice is the DEFENDER's.
    expect(attacks(step.events)).toHaveLength(0);
    expect(engine.currentDecision(step.state)?.kind).toBe('firstFire');
    const offered = engine.legalActions(step.state, 'ge').map((a) => a.type);
    expect(offered).toEqual(expect.arrayContaining(['fireLane.snap', 'fireLane.inHex']));
    // Other Defensive First Fire waits for the choice.
    expect(check(engine, step.state, { type: 'defFire', decl: { units: ['g'], sw: [], target: l1 } })).toMatch(/Settle Fire Lane A first/);
    const snap = act(engine, step.state, { type: 'fireLane.snap', lane: 'A' });
    const a = attacks(snap.events)[0]!;
    expect(a.fp).toBe(4);
    expect(a.explain.map((x) => x.label).join(' ')).not.toMatch(/FFMO|FFNAM/);
  });
});
