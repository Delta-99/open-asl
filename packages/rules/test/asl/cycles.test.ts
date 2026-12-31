import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, cycleLoadIllegal, fortCounters, moveState, overstackBy, piecesModule, riderMfUsed, turnModule, vehicleCrossing, type CounterDef, type FortPlacement, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Motorcycles (ASLRB D15-D15.7): mounting, the Riders' basic MF (the D15.41 EX), dismounting, the Motorcycle MP column,
 * no Reverse, no Bog, fire at motorcyclists and its results.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const sides: Partial<ScenarioDef> = { date: 'June 1941', firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const cycle = (id: string, size: 1 | 2 | 3, sidecar = false): CounterDef =>
  ({
    id,
    nationality: 'x',
    name: sidecar ? 'Sidecar' : 'Cycle',
    kind: 'vehicle',
    vehicleClass: 'MC',
    tracked: false,
    unarmored: true,
    ...(sidecar ? { pp: size } : {}),
    mp: sidecar ? 24 : 28,
    groundPressure: 'normal',
    af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } },
    turret: 'NT',
    targetSize: 'normal',
    mg: {},
    motorcycle: { size, sidecar, m: sidecar ? 9 : 10, targetDrm: -1 },
    ceDrm: 2,
    crewMorale: 7,
    cvp: 0,
    movementType: 'motorcycle',
  }) as unknown as CounterDef;
const COUNTERS: Record<string, CounterDef> = {
  'x.cycle1': cycle('x.cycle1', 1),
  'x.cycle2': cycle('x.cycle2', 2),
  'x.cycle3': cycle('x.cycle3', 3),
  'x.sidecar3': cycle('x.sidecar3', 3, true),
};

type A = Omit<Action, 'decisionId' | 'side'> & { side?: string };
const play = (engine: Engine, state: GameState, ...actions: A[]) => {
  let s = state;
  for (const a of actions) s = act(engine, s, a).state;
  return s;
};
const why = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
/** The Russians pass until the German mover is asked again. */
const pass = (engine: Engine, s: GameState) => {
  let t = s;
  for (let i = 0; i < 8 && engine.currentDecision(t)?.owner === 'ru'; i++) t = play(engine, t, { type: 'defPass' });
  return t;
};
const step = (engine: Engine, s: GameState, a: A) => pass(engine, play(engine, s, a));
const endMove = (engine: Engine, s: GameState) => (moveState(engine.env(s)) ? step(engine, s, { type: moveState(engine.env(s))!.vehicle ? 'vmove.end' : 'move.end' }) : s);

/** Row 5 of board u from C5 to N5 is a road (the D15.41 EX's eleven road hexes from D5). */
const ROW = ['uB5', 'uC5', 'uD5', 'uE5', 'uF5', 'uG5', 'uH5', 'uI5', 'uJ5', 'uK5', 'uL5', 'uM5', 'uN5'];
const ROADS: [string, string][] = ROW.slice(1, -1).map((h, i) => [h, ROW[i + 2]!]);

const setup = (pieces: PieceSpec[], opts: { terrain?: Record<string, { terrain: string; features?: string[] }>; roads?: boolean; phase?: string; dice?: number[] } = {}) =>
  makeEngine({
    board: 'u',
    scenario: sides,
    modules: ASL,
    counters: COUNTERS,
    startPhase: opts.phase ?? 'MPh',
    seed: 'cycles',
    terrain: { ...Object.fromEntries(ROW.map((h, i) => [h, i > 0 && opts.roads !== false ? { terrain: 'open', features: ['road'] } : { terrain: 'open' }])), ...opts.terrain },
    ...(opts.roads === false ? {} : { roadHexsides: ROADS }),
    ...(opts.dice ? { dice: opts.dice } : {}),
    pieces: [...pieces, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9' }],
  });
const cyc = (id: string, def: string, hex: string, extra: Partial<PieceSpec> = {}): PieceSpec => ({ id, def, side: 'ge', hex, tags: { vca: 1 }, ...extra });

describe('D15.1, D15.2, D15.4: who may mount which motorcycle', () => {
  it('a squad mounts a squad cycle; a HS does not (it is smaller); three SMC fit a single sidecar, not a single cycle', () => {
    const { engine, state } = setup([cyc('c3', 'x.cycle3', 'uC5'), cyc('c1', 'x.cycle1', 'uC5'), { id: 'sq', def: 'ge.467', side: 'ge', hex: 'uC5' }, { id: 'hs', def: 'ge.247', side: 'ge', hex: 'uC5' }]);
    const env = engine.env(state);
    const p = (id: string) => state.pieces[id]!;
    expect(cycleLoadIllegal(env, 'c3', [p('sq')])).toBeNull();
    expect(cycleLoadIllegal(env, 'c3', [p('hs')])).toMatch(/only by a squad/);
    expect(cycleLoadIllegal(env, 'c1', [p('sq')])).toMatch(/only SMC/);
  });

  it('a squad holding a LMG may not mount a cycle (no portage, D15.2); it may mount a sidecar', () => {
    const { engine, state } = setup([cyc('c3', 'x.cycle3', 'uC5'), cyc('s3', 'x.sidecar3', 'uC5'), { id: 'sq', def: 'ge.467', side: 'ge', hex: 'uC5' }, { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'sq' }]);
    let s = play(engine, state, { type: 'move.start', units: ['sq'] });
    expect(why(engine, s, { type: 'move.mountCycle', cycle: 'c3' })).toMatch(/carries no SW/);
    expect(why(engine, s, { type: 'move.mountCycle', cycle: 's3' })).toBeNull();
    s = endMove(engine, step(engine, s, { type: 'move.mountCycle', cycle: 's3' }));
    expect(s.pieces['sq']!.loc).toEqual({ kind: 'aboard', by: 's3', as: 'rider' });
  });

  it('an unmounted cycle has no Start: no Inherent Driver (D15.4)', () => {
    const { engine, state } = setup([cyc('c3', 'x.cycle3', 'uC5')]);
    expect(why(engine, state, { type: 'vmove.start', vehicle: 'c3' })).toMatch(/no Inherent Driver/);
  });
});

describe('D15.41: the Riders\' basic MF', () => {
  /** The D15.41 EX: a leader moves one MF, mounts the cycle in uC5 and rides eleven road hexes to uN5, Starting and Stopping. */
  const ex = () => {
    const { engine, state } = setup([{ id: 'l', def: 'ge.L91', side: 'ge', hex: 'uB5' }, cyc('c1', 'x.cycle1', 'uC5')]);
    let s = play(engine, state, { type: 'move.start', units: ['l'] });
    s = step(engine, s, { type: 'move.step', to: 'uC5' });
    s = step(engine, s, { type: 'move.mountCycle', cycle: 'c1' });
    s = endMove(engine, s);
    return { engine, s };
  };

  it('mounting costs one MF: the leader rides with two MF used, the cycle keeps 14 of its 28 MP (D15.41 EX)', () => {
    const { engine, s } = ex();
    expect(s.pieces['l']!.loc).toEqual({ kind: 'aboard', by: 'c1', as: 'rider' });
    expect(riderMfUsed(engine.env(s), 'c1', 0)).toBe(2);
    expect(s.pieces['c1']!.tags['boardMp']).toBe(14);
  });

  it('eleven road hexes with Start and Stop are 7½ MP: two more MF; all four used, the leader may not dismount nor ride on (D15.41 EX)', () => {
    const { engine, s: s0 } = ex();
    let s = step(engine, s0, { type: 'vmove.start', vehicle: 'c1' });
    for (const h of ROW.slice(2)) s = step(engine, s, { type: 'move.step', to: h });
    s = step(engine, s, { type: 'vmove.stop' });
    const ms = moveState(engine.env(s))!;
    expect(ms.spent['c1']).toBe(7.5);
    expect(riderMfUsed(engine.env(s), 'c1', 7.5)).toBe(4);
    expect(why(engine, s, { type: 'pass.unload', vehicle: 'c1', units: ['l'] })).toMatch(/used 4 of their four basic MF/);
    expect(why(engine, s, { type: 'vmove.start', vehicle: 'c1' })).toMatch(/all four basic MF/);
  });

  it('after five road hexes the leader dismounts (one MF more) and the cycle may not move on without him', () => {
    const { engine, s: s0 } = ex();
    let s = step(engine, s0, { type: 'vmove.start', vehicle: 'c1' });
    for (const h of ROW.slice(2, 7)) s = step(engine, s, { type: 'move.step', to: h });
    s = step(engine, s, { type: 'vmove.stop' });
    // 1 + 2½ + 1 = 4½ MP: one ¼, so three MF used; the dismount is the fourth.
    expect(why(engine, s, { type: 'pass.unload', vehicle: 'c1', units: ['l'] })).toBeNull();
    s = step(engine, s, { type: 'pass.unload', vehicle: 'c1', units: ['l'] });
    expect(s.pieces['l']!.loc).toMatchObject({ kind: 'hex', hex: 'uH5' });
    expect(why(engine, s, { type: 'vmove.start', vehicle: 'c1' })).toMatch(/no Inherent Driver/);
  });

  it('a squad mounted from the start rides past ¾ of the MP, and no farther once all four MF are used', () => {
    const { engine, state } = setup([cyc('c3', 'x.cycle3', 'uC5'), { id: 'sq', def: 'ge.467', side: 'ge', aboard: 'c3' }]);
    const s0 = { ...state, pieces: { ...state.pieces, sq: { ...state.pieces['sq']!, loc: { kind: 'aboard' as const, by: 'c3', as: 'rider' as const } } } };
    let s = step(engine, s0, { type: 'vmove.start', vehicle: 'c3' });
    expect(why(engine, s, { type: 'vmove.reverse' })).not.toBeNull();
    for (const h of ROW.slice(2)) s = step(engine, s, { type: 'move.step', to: h });
    // 1 + 5½ = 6½ MP: one MF used.
    expect(riderMfUsed(engine.env(s), 'c3', moveState(engine.env(s))!.spent['c3']!)).toBe(1);
  });
});

describe('D15.1 Terrain Chart, D15.42, D15.47: where a motorcycle rides', () => {
  it('a cycle pays 3 MP in open ground and 4 in grain, and is not ridden into woods (only Pushed)', () => {
    const { engine, state } = setup([cyc('c3', 'x.cycle3', 'uC5'), { id: 'sq', def: 'ge.467', side: 'ge', aboard: 'c3' }], { roads: false, terrain: { uD5: { terrain: 'grain' }, uD4: { terrain: 'woods' } } });
    const s0 = { ...state, pieces: { ...state.pieces, sq: { ...state.pieces['sq']!, loc: { kind: 'aboard' as const, by: 'c3', as: 'rider' as const } } } };
    let s = step(engine, s0, { type: 'vmove.start', vehicle: 'c3' });
    expect(why(engine, s, { type: 'move.step', to: 'uD4' })).toMatch(/only be Pushed/);
    s = step(engine, s, { type: 'move.step', to: 'uD5' });
    expect(moveState(engine.env(s))!.spent['c3']).toBe(5);
    s = step(engine, s, { type: 'move.step', to: 'uE5' });
    expect(moveState(engine.env(s))!.spent['c3']).toBe(8);
  });

  it('a tank entering a hex holding a cycle pays no extra MP, nor the cycle for the tank (D15.42, D2.14)', () => {
    const { engine, state } = setup([cyc('c3', 'x.cycle3', 'uC5'), { id: 'sq', def: 'ge.467', side: 'ge', aboard: 'c3' }, cyc('c2', 'x.cycle2', 'uD5'), { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'uD5', tags: { vca: 1, ca: 1 } }], { roads: false });
    const s0 = { ...state, pieces: { ...state.pieces, sq: { ...state.pieces['sq']!, loc: { kind: 'aboard' as const, by: 'c3', as: 'rider' as const } } } };
    let s = step(engine, s0, { type: 'vmove.start', vehicle: 'c3' });
    s = step(engine, s, { type: 'move.step', to: 'uD5' });
    expect(moveState(engine.env(s))!.spent['c3']).toBe(4);
  });
});

describe('D15.5-D15.6: fire at and by motorcyclists', () => {
  const RU_FIRST: Partial<ScenarioDef> = { ...sides, firstSide: 'ru' };
  const mounted = (def = 'x.cycle3', tags: Record<string, unknown> = {}) => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: RU_FIRST,
      modules: ASL,
      counters: COUNTERS,
      startPhase: 'PFPh',
      seed: 'cycles',
      terrain: { uC5: { terrain: 'open' }, uC6: { terrain: 'open' }, uC7: { terrain: 'open' } },
      pieces: [cyc('c3', def, 'uC5', { tags: { vca: 1, ...tags } as never }), { id: 'sq', def: 'ge.467', side: 'ge', aboard: 'c3' }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uC7' }, { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uC7' }],
    });
    return { engine, s: { ...state, pieces: { ...state.pieces, sq: { ...state.pieces['sq']!, loc: { kind: 'aboard' as const, by: 'c3', as: 'rider' as const } } } } };
  };
  const fire8 = (engine: Engine, s: GameState, dice: number[]) => {
    engine.forceDice(...dice);
    return act(engine, s, { type: 'fire', decl: { units: ['r1', 'r2'], sw: [], target: 'uC5' } } as never);
  };
  const resultsOf = (events: { type: string; payload: unknown }[], unit: string) =>
    events.filter((e) => e.type === 'sk1.fire.result' && (e.payload as { unit: string }).unit === unit).map((e) => (e.payload as { result: { kind: string; n?: number } }).result);

  it('fire at the cycle\'s hex attacks the squad aboard, never the machine: no ★ Vehicle line, no Collateral Attack (D15.5)', () => {
    const { engine, s } = mounted();
    // Original 8, -1 vs Motorcyclist: a 1MC on the 8 column, not a NMC.
    const r = fire8(engine, s, [3, 5, 1, 1]);
    expect(r.events.some((e) => e.type === 'asl.truck.vehicleLine' || e.type === 'asl.prc.collateral')).toBe(false);
    expect(resultsOf(r.events, 'c3')).toEqual([]);
    expect(resultsOf(r.events, 'sq')).toEqual([{ kind: 'MC', n: 1 }]);
    expect(r.state.pieces['c3']!.tags['immob']).toBeUndefined();
  });

  it('a KIA removes the squad and its cycle, with no wreck (D15.51)', () => {
    const { engine, s } = mounted();
    const r = fire8(engine, s, [1, 1]);
    expect(r.state.pieces['sq']!.loc.kind).toBe('eliminated');
    expect(r.state.pieces['c3']!.loc.kind).toBe('eliminated');
    expect(r.state.pieces['c3']!.tags['wreck']).toBeUndefined();
    expect(r.events.some((e) => e.type === 'asl.cycles.removed')).toBe(true);
  });

  it('a motorcyclist broken while his cycle is stopped dismounts with no further effect (D15.53)', () => {
    const { engine, s } = mounted();
    // Final 6: a 2MC, failed on 11.
    const r = fire8(engine, s, [3, 4, 5, 6]);
    const sq = r.state.pieces['sq']!;
    expect(sq.tags['broken']).toBe(true);
    expect(sq.loc).toMatchObject({ kind: 'hex', hex: 'uC5' });
    expect(r.events.some((e) => e.type === 'asl.riders.bailOut')).toBe(false);
    expect(r.state.pieces['c3']!.loc).toMatchObject({ kind: 'hex', hex: 'uC5' });
  });

  it('broken while his cycle is in Motion, he must Bail Out (D15.53, D6.24)', () => {
    const { engine, s } = mounted('x.cycle3', { motion: true });
    const r = fire8(engine, s, [3, 4, 5, 6, 3, 3]);
    expect(r.events.some((e) => e.type === 'asl.riders.bailOut')).toBe(true);
    expect(r.state.pieces['sq']!.loc.kind === 'hex' || r.state.pieces['sq']!.loc.kind === 'eliminated').toBe(true);
  });

  it('a Pin has no effect on a motorcyclist: no Bail Out, still aboard (D15.54)', () => {
    const { engine, s } = mounted('x.cycle3', { motion: true });
    // Final 9: a PTC, failed on 12.
    const r = fire8(engine, s, [4, 6, 6, 6]);
    expect(r.state.pieces['sq']!.loc).toEqual({ kind: 'aboard', by: 'c3', as: 'rider' });
    expect(r.state.pieces['sq']!.tags['pinned']).toBeUndefined();
    expect(r.events.some((e) => e.type === 'asl.riders.bailOut')).toBe(false);
  });

  it('Riders mounted on a cycle may not fire; sidecar Riders may (D15.6)', () => {
    for (const [def, can] of [['x.cycle3', false], ['x.sidecar3', true]] as const) {
      const { engine, s } = mounted(def);
      const t = playTo(engine, s, 'ge', 'PFPh');
      const fires = engine.legalActions(t, 'ge').filter((a) => a.type === 'fire' && JSON.stringify(a).includes('"sq"'));
      expect(fires.length > 0).toBe(can);
    }
  });
});

describe('across Player Turns', () => {
  it('the mounted leader rides on next Player Turn with all four MF, and the boarding records are gone', () => {
    const { engine, state } = setup([{ id: 'l', def: 'ge.L91', side: 'ge', hex: 'uB5' }, cyc('c1', 'x.cycle1', 'uC5')]);
    let s = play(engine, state, { type: 'move.start', units: ['l'] });
    s = step(engine, s, { type: 'move.step', to: 'uC5' });
    s = step(engine, s, { type: 'move.mountCycle', cycle: 'c1' });
    s = endMove(engine, s);
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.turn).toBe(2);
    expect(s.pieces['l']!.loc).toEqual({ kind: 'aboard', by: 'c1', as: 'rider' });
    expect(s.pieces['l']!.tags['boardMf']).toBeUndefined();
    expect(s.pieces['c1']!.tags['boardMp']).toBeUndefined();
    s = step(engine, s, { type: 'vmove.start', vehicle: 'c1' });
    for (const h of ROW.slice(2, 7)) s = step(engine, s, { type: 'move.step', to: h });
    s = step(engine, s, { type: 'vmove.stop' });
    s = step(engine, s, { type: 'pass.unload', vehicle: 'c1', units: ['l'] });
    expect(s.pieces['l']!.loc).toMatchObject({ kind: 'hex', hex: 'uH5' });
  });
});

describe('D15.56: a wounded motorcyclist', () => {
  it('rides on with the normal four basic MF (not a wounded SMC\'s three) and dismounts with the last; no Bail Out', () => {
    const { engine, state } = setup([{ id: 'l', def: 'ge.L91', side: 'ge', hex: 'uC5', tags: { wounds: 1 } }, cyc('c1', 'x.cycle1', 'uC5')]);
    const s0 = { ...state, pieces: { ...state.pieces, l: { ...state.pieces['l']!, loc: { kind: 'aboard' as const, by: 'c1', as: 'rider' as const } } } };
    let s = step(engine, s0, { type: 'vmove.start', vehicle: 'c1' });
    for (const h of ROW.slice(2, 7)) s = step(engine, s, { type: 'move.step', to: h });
    expect(s.pieces['l']!.loc).toEqual({ kind: 'aboard', by: 'c1', as: 'rider' });
    s = step(engine, s, { type: 'vmove.stop' });
    s = step(engine, s, { type: 'pass.unload', vehicle: 'c1', units: ['l'] });
    expect(s.pieces['l']!.loc).toMatchObject({ kind: 'hex', hex: 'uH5' });
  });
});

describe('D15.4: Pushing a motorcycle as a Gun (C10.3)', () => {
  // uC5-uD5 is a road hexside; uC4 is woods.
  const bed = (dice: number[], pieces: PieceSpec[] = [{ id: 'sq', def: 'ge.467', side: 'ge', hex: 'uC5' }]) =>
    setup([cyc('c3', 'x.cycle3', 'uC5'), ...pieces], { dice, terrain: { uC4: { terrain: 'woods' } } });
  it('a squad pushes its squad cycle along the road (2 MF, DR 6 +2 MF -2 road -1 lone squad < M# 10), then only by pushing; Hazardous Movement; TI at the end', () => {
    const { engine, state } = bed([3, 3]);
    let s = play(engine, state, { type: 'move.start', units: ['sq'] });
    expect(why(engine, s, { type: 'move.pushCycle', cycle: 'c3', to: 'uD5' })).toBeNull();
    const r = act(engine, s, { type: 'move.pushCycle', cycle: 'c3', to: 'uD5' } as never);
    expect(r.events.find((e) => e.type === 'asl.cycles.push')?.payload).toMatchObject({ dr: 6, drm: -1, m: 10, outcome: 'moved' });
    s = pass(engine, r.state);
    expect(s.pieces['c3']!.loc).toMatchObject({ hex: 'uD5' });
    expect(s.pieces['sq']!.loc).toMatchObject({ hex: 'uD5' });
    expect(s.pieces['sq']!.tags['hazardous']).toBe(true);
    expect(why(engine, s, { type: 'move.step', to: 'uE5' })).toMatch(/pushing a motorcycle/);
    // 2 of 4 MF left: a push into the next road hex costs 2.
    expect(why(engine, s, { type: 'move.pushCycle', cycle: 'c3', to: 'uE5' })).toBeNull();
    s = endMove(engine, s);
    expect(s.pieces['sq']!.tags['ti']).toBe(true);
    expect(why(engine, s, { type: 'move.mountCycle', cycle: 'c3' })).not.toBeNull();
    const n = playTo(engine, s, 'ge', 'MPh');
    expect(n.turn).toBe(2);
    expect(n.pieces['c3']!.tags['cyclePushedBy']).toBeUndefined();
    expect(n.pieces['sq']!.tags['hazardous']).toBeUndefined();
  });

  it('a HS may not push a squad cycle; a failed push (DR 12) moves nothing and ends the move', () => {
    const hs = bed([6, 6], [{ id: 'hs', def: 'ge.247', side: 'ge', hex: 'uC5' }]);
    const h = play(hs.engine, hs.state, { type: 'move.start', units: ['hs'] });
    expect(why(hs.engine, h, { type: 'move.pushCycle', cycle: 'c3', to: 'uD5' })).toMatch(/only by a squad/);
    const { engine, state } = bed([6, 6]);
    const s = play(engine, state, { type: 'move.start', units: ['sq'] });
    const r = act(engine, s, { type: 'move.pushCycle', cycle: 'c3', to: 'uD5' } as never);
    expect(r.events.find((e) => e.type === 'asl.cycles.push')?.payload).toMatchObject({ outcome: 'failed' });
    expect(r.state.pieces['c3']!.loc).toMatchObject({ hex: 'uC5' });
  });

  it('pushed into woods (4 MF: +1 TEM +4 MF -1), it is mounted there next Player Turn and ridden out (D15.45)', () => {
    const { engine, state } = bed([2, 2]);
    let s = play(engine, state, { type: 'move.start', units: ['sq'] });
    const r = act(engine, s, { type: 'move.pushCycle', cycle: 'c3', to: 'uC4' } as never);
    expect(r.events.find((e) => e.type === 'asl.cycles.push')?.payload).toMatchObject({ drm: 4, outcome: 'moved' });
    s = endMove(engine, pass(engine, r.state));
    expect(s.pieces['c3']!.loc).toMatchObject({ hex: 'uC4' });
    s = playTo(engine, s, 'ge', 'MPh');
    s = play(engine, s, { type: 'move.start', units: ['sq'] });
    s = step(engine, s, { type: 'move.mountCycle', cycle: 'c3' });
    s = endMove(engine, s);
    expect(s.pieces['sq']!.loc).toEqual({ kind: 'aboard', by: 'c3', as: 'rider' });
    s = playTo(engine, s, 'ge', 'MPh');
    s = step(engine, s, { type: 'vmove.start', vehicle: 'c3' });
    // Out of the woods it was pushed into: a step into its VCA is open (terrain restrictions apply only to entry).
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.step')).toBe(true);
    expect(why(engine, s, { type: 'move.step', to: 'uC5' })).not.toMatch(/Pushed/);
  });
});

/** Places fortification counters (a minefield, Wire) for the cross-rule tests. */
const fortModule: RuleModule = {
  id: 'test.forts',
  install(r) {
    r.action<Action & { fortSide: string; counters: FortPlacement[] }>({
      type: 'test.fortPlace',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        const n = fortCounters(ctx).length;
        ctx.emit('asl.fort.placed', { side: a.fortSide, counters: a.counters.map((c, i) => ({ ...c, id: `${a.fortSide}.fort${n + i + 1}`, side: a.fortSide })) });
      },
    });
  },
};

describe('D15.3, B26.42, B28.5, A26.212, Q&A to D15.5: motorcycles in the other rules', () => {
  const bed = (forts: FortPlacement[] = [], extra: PieceSpec[] = []) => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: sides,
      modules: ASL,
      extra: [fortModule],
      counters: COUNTERS,
      startPhase: 'MPh',
      seed: 'cycles',
      terrain: Object.fromEntries(ROW.map((h) => [h, { terrain: 'open' }])),
      pieces: [cyc('c3', 'x.cycle3', 'uC5'), { id: 'sq', def: 'ge.467', side: 'ge', aboard: 'c3' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9' }, ...extra],
    });
    let s: GameState = { ...state, pieces: { ...state.pieces, sq: { ...state.pieces['sq']!, loc: { kind: 'aboard' as const, by: 'c3', as: 'rider' as const } } } };
    if (forts.length) s = act(engine, s, { type: 'test.fortPlace', fortSide: 'ru', counters: forts } as never).state;
    return { engine, s };
  };

  it('only the Riders count for stacking: three mounted squads on their cycles are three squads, no vehicle overstack (D15.3)', () => {
    const { engine, s } = bed([], [cyc('c4', 'x.cycle3', 'uC5'), cyc('c5', 'x.cycle3', 'uC5'), { id: 'sq4', def: 'ge.467', side: 'ge', aboard: 'c4' }, { id: 'sq5', def: 'ge.467', side: 'ge', aboard: 'c5' }, { id: 'sq6', def: 'ge.467', side: 'ge', hex: 'uC5' }]);
    const t = { ...s, pieces: { ...s.pieces, sq4: { ...s.pieces['sq4']!, loc: { kind: 'aboard' as const, by: 'c4', as: 'rider' as const } }, sq5: { ...s.pieces['sq5']!, loc: { kind: 'aboard' as const, by: 'c5', as: 'rider' as const } } } };
    expect(overstackBy(engine.env(t), 'uC5', 'ge')).toEqual({ personnel: 1, vehicles: 0 });
  });

  it('a motorcycle may not enter a Known Wire Location (B26.42)', () => {
    const { engine, s: s0 } = bed([{ kind: 'wire', hex: 'uD5', hidden: false } as FortPlacement]);
    const s = step(engine, s0, { type: 'vmove.start', vehicle: 'c3' });
    expect(why(engine, s, { type: 'move.step', to: 'uD5' })).toMatch(/B26\.42/);
  });

  it('a minefield attacks the Riders as Infantry and never the machine (no A-T dr, B28.5)', () => {
    const { engine, s: s0 } = bed([{ kind: 'mines', hex: 'uD5', hidden: true, mines: { ap: 12, at: 6 } } as unknown as FortPlacement]);
    let s = step(engine, s0, { type: 'vmove.start', vehicle: 'c3' });
    engine.forceDice(6, 6);
    const r = act(engine, s, { type: 'move.step', to: 'uD5' });
    s = r.state;
    const at = r.events.filter((e) => e.type === 'asl.mines.attack').map((e) => (e.payload as { units: string[] }).units);
    expect(at).toEqual([['c3']]);
    expect(r.events.some((e) => e.type === 'asl.mines.vehicle')).toBe(false);
    expect(r.events.filter((e) => e.type === 'sk1.fire.result').map((e) => (e.payload as { unit: string }).unit)).toEqual(['sq']);
  });

  it('a motorcycle is worth no VP; it is never a CC target (its Riders are, A26.212, Q&A to D15.5)', () => {
    const { engine, s } = bed([], [{ id: 'rc', def: 'ru.447', side: 'ru', hex: 'uC5' }]);
    const env = engine.env(s);
    expect(env.query('vp.casualty', { unit: 'c3' }, 1)).toBe(0);
    expect(env.query('cc.units', { hex: 'uC5', side: 'ge' }, [])).not.toContain('c3');
  });
});

describe('D15.43: a sidecar overruns, a cycle rides through', () => {
  const bed = () => {
    const { engine, state } = setup([cyc('s3', 'x.sidecar3', 'uC5'), { id: 'sq', def: 'ge.467', side: 'ge', hex: 'uC5' }, cyc('c3', 'x.cycle3', 'uC5'), { id: 'sq2', def: 'ge.467', side: 'ge', hex: 'uC5' }, { id: 'foe', def: 'ru.447', side: 'ru', hex: 'uD5' }]);
    const aboard = (by: string) => ({ kind: 'aboard' as const, by, as: 'rider' as const });
    return { engine, state: { ...state, pieces: { ...state.pieces, sq: { ...state.pieces['sq']!, loc: aboard('s3') }, sq2: { ...state.pieces['sq2']!, loc: aboard('c3') } } } };
  };
  it('the sidecar\'s OVR: 1 for an unarmored vehicle plus ¼ of its Riders\' 4 FP tripled (TPBF): 4 FP; the cycle is refused but may enter the hex', () => {
    const { engine, state } = bed();
    const s = step(engine, state, { type: 'vmove.start', vehicle: 's3' });
    const r = act(engine, s, { type: 'move.step', to: 'uD5', vovr: { prc: ['sq'] } } as never);
    expect(r.events.find((e) => e.type === 'asl.ovr.declared')?.payload).toMatchObject({ fp: { base: 1, prc: 3, total: 4 }, prc: ['sq'] });
    const c = step(engine, state, { type: 'vmove.start', vehicle: 'c3' });
    expect(why(engine, c, { type: 'move.step', to: 'uD5', vovr: {} })).toMatch(/only a sidecar may.*D15\.43/);
    expect(why(engine, c, { type: 'move.step', to: 'uD5' })).toBeNull();
  });
});

describe('Terrain Chart row 9: a hedge or wall is "NA P" for a motorcycle', () => {
  it('the ridden motorcycle may not cross a hedge (an Armored Car pays 3 + COT); along the road through it, it may', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: sides,
      modules: ASL,
      counters: COUNTERS,
      startPhase: 'MPh',
      terrain: Object.fromEntries(ROW.map((h) => [h, { terrain: 'open' }])),
      hexsideTerrain: [{ a: 'uC5', b: 'uD5', kind: 'hedge' }],
      pieces: [cyc('c3', 'x.cycle3', 'uC5'), { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9' }],
    });
    const p = state.pieces['c3']!;
    expect(vehicleCrossing(engine.env(state), p, 'uC5', 'uD5')).toMatchObject({ refusal: expect.stringMatching(/only Pushed/) });
    const road = makeEngine({ board: 'u', scenario: sides, modules: ASL, counters: COUNTERS, startPhase: 'MPh', terrain: Object.fromEntries(ROW.map((h) => [h, { terrain: 'open', features: ['road'] }])), roadHexsides: [['uC5', 'uD5']], hexsideTerrain: [{ a: 'uC5', b: 'uD5', kind: 'hedge' }], pieces: [cyc('c3', 'x.cycle3', 'uC5'), { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9' }] });
    expect(vehicleCrossing(road.engine.env(road.state), road.state.pieces['c3']!, 'uC5', 'uD5')).toBeNull();
  });
});
