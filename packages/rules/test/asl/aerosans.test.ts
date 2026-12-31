import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import type { HexTerrainSpec } from '../../src/common/map';
import { aslCoreModules, moveState, piecesModule, turnModule, vehicleMgDefs, type CounterDef, type VehicleDef } from '../../src';
import { hullTurnTooFar } from '../../src/sk3/vehicleMove';
import { recallMustMoveOn } from '../../src/sk3/recall';
import { T3 } from '../../src/sk3/status';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, testMap, type PieceSpec } from '../fixtures';

/*
 * Aerosans (ASLRB D17) on board y: an NKL-26-like Aerosan in yM5 facing east (VCA 1), its front hexes NE and SE of it.
 * Ground Snow unless a test says otherwise.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const NKL: VehicleDef = {
  id: 'ru.testNkl', nationality: 'ru', name: 'NKL-26', kind: 'vehicle', tracked: false, movementType: 'aerosan', mp: 30, groundPressure: 'low', openTopped: true,
  af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'normal', riders: 'aerosan',
  mg: { aamg: 4 }, maMg: { mg: 'aamg', rof: 1 }, ceDrm: 2, crewMorale: 7, cvp: 0,
};
const SHORT: VehicleDef = { ...NKL, id: 'ru.testNklShort', mp: 6 };
/** No Aerosan counter of the game prints a T#: the D17.26 towing test gives one a T# of 2. */
const TOWER: VehicleDef = { ...NKL, id: 'ru.testNklTow', tow: 2 } as VehicleDef;
/** The Russian 45L AT Gun's counter values (M# 11). */
const AT45: CounterDef = { id: 'ru.AT45L', nationality: 'ru', kind: 'gun', type: 'AT', caliber: 45, barrel: 'L', rof: 3, m: 11, targetSize: 'small', mount: 'NT', qsu: true, gunshield: true, ammo: { he: true, ap: true }, repair: 1, removeOnRepair6: true } as CounterDef;
const counters = Object.fromEntries([NKL, SHORT, TOWER, AT45, ...vehicleMgDefs(NKL), ...vehicleMgDefs(SHORT), ...vehicleMgDefs(TOWER)].map((d) => [d.id, d as CounterDef]));
const map = testMap();
const AT = 'yM5';
const [, NE, SE] = map.neighbors(AT) as string[];
const OPEN: Record<string, HexTerrainSpec> = Object.fromEntries([AT, NE!, SE!, ...map.neighbors(NE!), ...map.neighbors(SE!)].map((h) => [h, { terrain: 'open' }]));

interface Opts {
  ground?: 'normal' | 'mud' | 'snow' | 'deepSnow';
  terrain?: Record<string, HexTerrainSpec>;
  roads?: [string, string][];
  ssr?: { module: string; params?: unknown }[];
  dice?: number[];
  def?: string;
  extra?: PieceSpec[];
  walls?: { a: string; b: string; kind: 'wall' | 'hedge' | 'bocage' }[];
  date?: string;
}
const game = (o: Opts = {}) =>
  makeEngine({
    pieces: [{ id: 'a', def: o.def ?? 'ru.testNkl', side: 'ru', hex: AT, tags: { vca: 1, ce: true } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yA10' }, ...(o.extra ?? [])],
    terrain: { ...OPEN, ...o.terrain },
    ...(o.roads ? { roadHexsides: o.roads } : {}),
    ...(o.walls ? { hexsideTerrain: o.walls } : {}),
    modules: ASL,
    counters,
    startPhase: 'MPh',
    dice: [...(o.dice ?? []), ...Array(300).fill(3)],
    scenario: {
      ...(o.date ? { date: o.date } : {}),
      firstSide: 'ru',
      sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }],
      ssr: (o.ssr ?? []).map((s) => ({ module: s.module, params: s.params as never, text: s.module })),
      weather: { ground: o.ground ?? 'snow', wind: { from: 'W', force: 'calm' } } as never,
    } as never,
  });
type A = Omit<Action, 'decisionId' | 'side'>;
const pass = (engine: Engine, s: GameState): GameState => {
  let n = s;
  while (engine.currentDecision(n)?.owner === 'ge' && n.phase === 'MPh') n = act(engine, n, { type: 'defPass', side: 'ge' }).state;
  return n;
};
const play = (engine: Engine, s0: GameState, ...as: A[]) => as.reduce((s, a) => pass(engine, act(engine, pass(engine, s), a).state), s0);
const why = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
const spent = (engine: Engine, s: GameState) => moveState(engine.env(s))?.spent['a'] ?? 0;
/** `a`, then the defender's passes: the resulting state and every event on the way. */
const step = (engine: Engine, s: GameState, a: A) => {
  let r = act(engine, pass(engine, s), a);
  const events = [...r.events];
  while (engine.currentDecision(r.state)?.owner === 'ge' && r.state.phase === 'MPh') {
    r = act(engine, r.state, { type: 'defPass', side: 'ge' });
    events.push(...r.events);
  }
  return { state: r.state, events };
};
const eventsOf = (engine: Engine, s: GameState, a: A, type: string) => step(engine, s, a).events.filter((e) => e.type === type);

describe('ASLRB D17.2: an Aerosan moves only on snow, by its own table', () => {
  it('in Mud it may not start; on Ground Snow it may', () => {
    const mud = game({ ground: 'mud' });
    expect(why(mud.engine, mud.state, { type: 'vmove.start', vehicle: 'a' })).toMatch(/D17\.2/);
    const snow = game();
    expect(why(snow.engine, snow.state, { type: 'vmove.start', vehicle: 'a' })).toBeNull();
  });

  it('Open Ground 1 MP with no snow surcharge; orchard 3 MP; higher ground 4 + COT; woods and grain refused', () => {
    const { engine, state } = game();
    let s = play(engine, state, { type: 'vmove.start', vehicle: 'a' });
    expect(spent(engine, s)).toBe(1);
    s = play(engine, s, { type: 'move.step', to: NE! });
    expect(spent(engine, s)).toBe(2);
    const orchard = game({ terrain: { [SE!]: { terrain: 'orchard' } } });
    let o = play(orchard.engine, orchard.state, { type: 'vmove.start', vehicle: 'a' });
    o = play(orchard.engine, o, { type: 'move.step', to: SE! });
    expect(spent(orchard.engine, o)).toBe(4);
    const hill = game({ terrain: { [NE!]: { terrain: 'open', elevation: 1 } } });
    const h = play(hill.engine, play(hill.engine, hill.state, { type: 'vmove.start', vehicle: 'a' }), { type: 'move.step', to: NE! });
    expect(spent(hill.engine, h)).toBe(6);
    const closed = game({ terrain: { [NE!]: { terrain: 'woods' }, [SE!]: { terrain: 'grain' } } });
    const c = play(closed.engine, closed.state, { type: 'vmove.start', vehicle: 'a' });
    expect(why(closed.engine, c, { type: 'move.step', to: NE! })).toMatch(/may not enter woods.*D17\.2/);
    expect(why(closed.engine, c, { type: 'move.step', to: SE! })).toMatch(/may not enter grain.*D17\.2/);
  });
});

describe('ASLRB D17.2: no snow surcharge, the Foxhole row', () => {
  it('Deep Snow adds nothing; a Foxhole hex costs 1 + COT', () => {
    const deep = game({ ground: 'deepSnow' });
    const d = play(deep.engine, play(deep.engine, deep.state, { type: 'vmove.start', vehicle: 'a' }), { type: 'move.step', to: NE! });
    expect(spent(deep.engine, d)).toBe(2);
    const g = game();
    const fox = { ...g.state, ext: { ...g.state.ext, 'asl.fortifications': { counters: [{ id: 'ge.fort1', side: 'ge', kind: 'foxhole', hex: NE!, capacity: 2 }] } } } as GameState;
    const f = play(g.engine, play(g.engine, fox, { type: 'vmove.start', vehicle: 'a' }), { type: 'move.step', to: NE! });
    expect(spent(g.engine, f)).toBe(3);
  });
});

describe('ASLRB D17.22: the Aerosan Wreck Check', () => {
  it('a Trench: a dr of 6 Immobilizes it, its Rider Bails Out and its crew takes a NMC; next Player Turn it may not move', () => {
    const { engine, state } = game({ dice: [6], extra: [{ id: 'r', def: 'ru.447', side: 'ru', aboard: 'a' }] });
    const s0 = {
      ...state,
      ext: { ...state.ext, 'asl.fortifications': { counters: [{ id: 'ge.fort1', side: 'ge', kind: 'trench', hex: SE!, capacity: 3 }] } },
      pieces: { ...state.pieces, r: { ...state.pieces['r']!, loc: { kind: 'aboard' as const, by: 'a', as: 'rider' as const } } },
    } as GameState;
    const s1 = play(engine, s0, { type: 'vmove.start', vehicle: 'a' });
    const r = step(engine, s1, { type: 'move.step', to: SE! });
    expect(r.events.find((e) => e.type === 'asl.aerosan.wreckCheck')?.payload).toMatchObject({ dr: 6, immobilized: true });
    expect(r.state.pieces['a']!.tags[T3.immob]).toBe(true);
    expect(r.state.pieces['a']!.loc).toMatchObject({ hex: SE });
    expect(r.state.pieces['r']!.loc).toMatchObject({ kind: 'hex', hex: SE });
    expect(r.events.some((e) => e.type === 'asl.riders.bailOut')).toBe(true);
    expect(r.events.some((e) => e.type === 'sk3.vehicle.check')).toBe(true);
    const n = playTo(engine, pass(engine, r.state), 'ru', 'MPh');
    expect(n.turn).toBe(2);
    expect(why(engine, n, { type: 'vmove.start', vehicle: 'a' })).not.toBeNull();
  });

  it('a Woods-Road along the road: 2 MP and a Wreck Check, none at a declared 4 MP; across a non-road hexside refused', () => {
    const terrain = { [AT]: { terrain: 'open', features: ['road'] }, [NE!]: { terrain: 'woods', features: ['woods-road'] }, [SE!]: { terrain: 'woods', features: ['woods-road'] } };
    const g = game({ terrain, roads: [[AT, NE!]], dice: [2] });
    const s = play(g.engine, g.state, { type: 'vmove.start', vehicle: 'a' });
    expect(why(g.engine, s, { type: 'move.step', to: SE! })).toMatch(/only along the road.*D17\.21/);
    const checks = eventsOf(g.engine, s, { type: 'move.step', to: NE! }, 'asl.aerosan.wreckCheck');
    expect(checks.map((e) => e.payload)).toEqual([expect.objectContaining({ dr: 2, immobilized: false })]);
    expect(eventsOf(g.engine, s, { type: 'move.step', to: NE!, declared: 4 }, 'asl.aerosan.wreckCheck')).toEqual([]);
  });

  it('Wire fails it at once', () => {
    const g = game();
    const fort = { ...g.state, ext: { ...g.state.ext, 'asl.fortifications': { counters: [{ id: 'ge.fort1', side: 'ge', kind: 'wire', hex: NE! }] } } } as GameState;
    const s = play(g.engine, fort, { type: 'vmove.start', vehicle: 'a' });
    const r = step(g.engine, s, { type: 'move.step', to: NE! });
    expect(r.events.find((e) => e.type === 'asl.aerosan.wreckCheck')?.payload).toMatchObject({ wire: true, immobilized: true });
    expect(r.state.pieces['a']!.tags[T3.immob]).toBe(true);
  });
});

describe('Drifts (E3.75) in the Aerosan Movement Table', () => {
  const drift = [{ module: 'drifts', params: { hexsides: [[NE!, AT]] } }];
  it('crossing costs a DR more than the COT; the colored die is its Wreck Check', () => {
    const g = game({ ground: 'deepSnow', ssr: drift, dice: [5, 2] });
    const s = play(g.engine, g.state, { type: 'vmove.start', vehicle: 'a' });
    const r = step(g.engine, s, { type: 'move.step', to: NE! });
    expect(r.events.find((e) => e.type === 'asl.aerosan.drift')?.payload).toMatchObject({ dr: [5, 2], mp: 8, crossed: true });
    expect(r.events.find((e) => e.type === 'asl.aerosan.wreckCheck')?.payload).toMatchObject({ dr: 2, immobilized: false });
    expect(r.state.pieces['a']!.loc).toMatchObject({ hex: NE });
    expect(spent(g.engine, r.state)).toBe(9);
    expect(r.events.some((e) => e.type === 'sk3.vehicle.bog')).toBe(false);
    expect(r.state.pieces['a']!.tags['aerosanDriftDr']).toBeUndefined();
  });

  it('short of those MP it ends its MPh in Motion where it is', () => {
    const g = game({ ground: 'deepSnow', ssr: drift, dice: [5, 2], def: 'ru.testNklShort' });
    const s = play(g.engine, g.state, { type: 'vmove.start', vehicle: 'a' });
    const r = step(g.engine, s, { type: 'move.step', to: NE! });
    expect(r.events.find((e) => e.type === 'asl.aerosan.drift')?.payload).toMatchObject({ mp: 8, crossed: false });
    expect(r.state.pieces['a']!.loc).toMatchObject({ hex: AT });
    const e = moveState(g.engine.env(r.state)) ? play(g.engine, r.state, { type: 'vmove.end' }) : r.state;
    expect(moveState(g.engine.env(e))).toBeFalsy();
    expect(e.pieces['a']!.tags[T3.motion]).toBe(true);
  });
});

describe('ASLRB D17.25: VCA changes', () => {
  it('in its MPh: one hexspine right after the Start or an entry, not two, not twice; next Player Turn it starts afresh', () => {
    const { engine, state } = game();
    let s = play(engine, state, { type: 'vmove.start', vehicle: 'a' });
    expect(why(engine, s, { type: 'vmove.turn', vca: 3 })).toMatch(/one hexspine per hex/);
    s = play(engine, s, { type: 'vmove.turn', vca: 2 });
    expect(s.pieces['a']!.tags[T3.vca]).toBe(2);
    expect(why(engine, s, { type: 'vmove.turn', vca: 1 })).toMatch(/only right after entering a hex or after a Start MP/);
    s = play(engine, s, { type: 'move.step', to: SE! });
    expect(why(engine, s, { type: 'vmove.turn', vca: 1 })).toBeNull();
    s = play(engine, s, { type: 'vmove.turn', vca: 1 }, { type: 'vmove.stop' }, { type: 'vmove.end' });
    let n = playTo(engine, s, 'ru', 'MPh');
    expect(n.turn).toBe(2);
    expect(n.pieces['a']!.tags['aerosanTurnAt']).toBeUndefined();
    n = play(engine, n, { type: 'vmove.start', vehicle: 'a' });
    expect(why(engine, n, { type: 'vmove.turn', vca: 2 })).toBeNull();
  });

  it('outside its MPh: one hexspine, once', () => {
    const { engine, state } = game();
    const env = engine.env(state);
    const p = state.pieces['a']!;
    expect(hullTurnTooFar(env, p, 2)).toBeNull();
    expect(hullTurnTooFar(env, p, 3)).toMatch(/D17\.25/);
    const faced = { ...state, pieces: { ...state.pieces, a: { ...p, tags: { ...p.tags, aerosanFaced: true } } } };
    expect(hullTurnTooFar(engine.env(faced), faced.pieces['a']!, 2)).toMatch(/D17\.25/);
  });
});

describe('ASLRB D17.21, D17.24, D17.4, D17.5', () => {
  it('no Reverse, no VBM, no Bog; Winter Camouflage; -1 to CC against it', () => {
    const { engine, state } = game();
    const env = engine.env(state);
    expect(env.query('vehicle.cannotReverse', { vehicle: 'a' }, null)).toMatch(/D17\.21/);
    expect(env.query('vehicle.vbmIllegal', { vehicle: 'a' }, null)).toMatch(/D17\.21/);
    expect(env.query('vehicle.bogIn', { vehicle: 'a', hex: AT, turn: false }, true)).toBe(false);
    expect(env.query('vehicle.bogExempt', { vehicle: 'a' }, false)).toBe(true);
    expect(env.query('vehicle.secretBogExempt', { vehicle: 'a' }, false)).toBe(true);
    expect(env.query('unit.winterCamo', { unit: 'a' }, false)).toBe(true);
    const cc = env.explain('cc.drm', { hex: AT, attackers: ['g'], targets: ['a'], side: 'ge' }, 0);
    expect(cc.trace.some((t) => t.label === '-1 vs Aerosan (D17.5)')).toBe(true);
  });
});

describe('ASLRB D17.21, D17.23: gullies, streams, Sunken/Elevated Roads, walls and railroads (a synthetic map)', () => {
  const blocked = (o: Opts, to: string) => {
    const g = game(o);
    return why(g.engine, play(g.engine, g.state, { type: 'vmove.start', vehicle: 'a' }), { type: 'move.step', to });
  };
  it('no gully or stream; a Sunken or Elevated Road only along the road; no wall or hedge unless the road crosses it', () => {
    expect(blocked({ terrain: { [NE!]: { terrain: 'open', features: ['gully'] } } }, NE!)).toMatch(/gully or stream.*D17\.21/);
    expect(blocked({ terrain: { [NE!]: { terrain: 'open', features: ['stream'] } } }, NE!)).toMatch(/gully or stream/);
    expect(blocked({ terrain: { [NE!]: { terrain: 'open', features: ['road', 'sunken-road'] } } }, NE!)).toMatch(/Sunken or Elevated Road hex only along the road/);
    expect(blocked({ terrain: { [AT]: { terrain: 'open', features: ['road'] }, [NE!]: { terrain: 'open', features: ['road', 'elevated-road'] } }, roads: [[AT, NE!]] }, NE!)).toBeNull();
    expect(blocked({ walls: [{ a: AT, b: NE!, kind: 'wall' }] }, NE!)).toMatch(/unbreached wall or hedge/);
    expect(blocked({ walls: [{ a: AT, b: NE!, kind: 'hedge' }] }, NE!)).toMatch(/unbreached wall or hedge/);
    expect(blocked({ walls: [{ a: AT, b: SE!, kind: 'hedge' }] }, NE!)).toBeNull();
  });

  it('a GLRR hex at 1 MP (even in woods) with a Wreck Check in Ground Snow, none in Deep Snow; an Embankment Railroad only along the railroad or at a crossing', () => {
    const rr = { [NE!]: { terrain: 'woods', features: ['railroad'] } };
    const g = game({ terrain: rr, dice: [4] });
    const s = play(g.engine, g.state, { type: 'vmove.start', vehicle: 'a' });
    const r = step(g.engine, s, { type: 'move.step', to: NE! });
    expect(spent(g.engine, r.state)).toBe(2);
    expect(r.events.find((e) => e.type === 'asl.aerosan.wreckCheck')?.payload).toMatchObject({ dr: 4, immobilized: false });
    const deep = game({ ground: 'deepSnow', terrain: rr });
    expect(eventsOf(deep.engine, play(deep.engine, deep.state, { type: 'vmove.start', vehicle: 'a' }), { type: 'move.step', to: NE! }, 'asl.aerosan.wreckCheck')).toEqual([]);
    expect(blocked({ terrain: { [NE!]: { terrain: 'open', features: ['railroad:embankment'] } } }, NE!)).toMatch(/only across a RR hexside or via a RR Crossing.*D17\.23/);
    // Along the railroad (AT is a railroad hex too): allowed, 1 MP.
    const along = game({ terrain: { [AT]: { terrain: 'open', features: ['railroad'] }, [NE!]: { terrain: 'open', features: ['railroad:embankment'] } } });
    const a = step(along.engine, play(along.engine, along.state, { type: 'vmove.start', vehicle: 'a' }), { type: 'move.step', to: NE! });
    expect(spent(along.engine, a.state)).toBe(2);
    // Via the RR Crossing: the road's 1 MP, no Wreck Check.
    const cross = game({ terrain: { [AT]: { terrain: 'open', features: ['road'] }, [NE!]: { terrain: 'open', features: ['road', 'railroad:embankment'] } }, roads: [[AT, NE!]] });
    const c = step(cross.engine, play(cross.engine, cross.state, { type: 'vmove.start', vehicle: 'a' }), { type: 'move.step', to: NE! });
    expect(spent(cross.engine, c.state)).toBe(2);
    expect(c.events.some((e) => e.type === 'asl.aerosan.wreckCheck')).toBe(false);
  });
});

describe('ASLRB D17.25: the VCA change announced before entering', () => {
  it('made with the entry for 1 MP more: the Defensive First Fire at the entry sees the new VCA; no other change in that hex; next Player Turn none is pending', () => {
    const { engine, state } = game({ extra: [{ id: 'near', def: 'ge.467', side: 'ge', hex: map.neighbors(NE!)[1]! }] });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'a' }).state;
    s = pass(engine, s);
    expect(why(engine, s, { type: 'asl.aerosan.announceTurn', vca: 3 })).toMatch(/one hexspine per hex/);
    s = play(engine, s, { type: 'asl.aerosan.announceTurn', vca: 2 });
    expect(s.pieces['a']!.tags['aerosanAnnounced']).toBe(2);
    expect(s.pieces['a']!.tags[T3.vca]).toBe(1);
    const r = act(engine, s, { type: 'move.step', to: NE! });
    // The defender is asked at the entry: the Aerosan already faces its new VCA.
    expect(engine.currentDecision(r.state)?.kind).toBe('firstFire');
    expect(r.state.pieces['a']!.loc).toMatchObject({ hex: NE });
    expect(r.state.pieces['a']!.tags[T3.vca]).toBe(2);
    s = pass(engine, r.state);
    expect(spent(engine, s)).toBe(3);
    expect(s.pieces['a']!.tags['aerosanAnnounced']).toBeUndefined();
    expect(why(engine, s, { type: 'vmove.turn', vca: 3 })).toMatch(/only right after entering a hex or after a Start MP/);
    s = play(engine, s, { type: 'asl.aerosan.announceTurn', vca: 3 });
    s = play(engine, s, { type: 'vmove.stop' }, { type: 'vmove.end' });
    const n = playTo(engine, s, 'ru', 'MPh');
    expect(n.turn).toBe(2);
    expect(n.pieces['a']!.tags['aerosanAnnounced']).toBeUndefined();
    const m = play(engine, n, { type: 'vmove.start', vehicle: 'a' });
    expect(why(engine, m, { type: 'asl.aerosan.announceTurn', vca: 3 })).toBeNull();
  });

  it('short of the MP for a Drift crossing with its announced change, it ends its MPh where it is', () => {
    // 6 MP, 1 spent on the Start: the COT 1 + the DR 4 = 5 would cross; with the announced change 6 do not.
    const g = game({ ground: 'deepSnow', ssr: [{ module: 'drifts', params: { hexsides: [[NE!, AT]] } }], dice: [2, 2], def: 'ru.testNklShort' });
    const s = play(g.engine, g.state, { type: 'vmove.start', vehicle: 'a' }, { type: 'asl.aerosan.announceTurn', vca: 2 });
    const r = step(g.engine, s, { type: 'move.step', to: NE! });
    expect(r.events.find((e) => e.type === 'asl.aerosan.drift')?.payload).toMatchObject({ mp: 6, crossed: false });
    expect(r.state.pieces['a']!.loc).toMatchObject({ hex: AT });
    expect(r.state.pieces['a']!.tags[T3.vca]).toBe(1);
    expect(r.state.pieces['a']!.tags['aerosanAnnounced']).toBeUndefined();
  });
});

describe('ASLRB D17.22: MP spent for an OVR are not counted', () => {
  it('a Woods-Road entered along the road at 2 MP with an OVR still takes its Wreck Check', () => {
    const terrain = { [AT]: { terrain: 'open', features: ['road'] }, [NE!]: { terrain: 'woods', features: ['woods-road'] } };
    const g = game({ terrain, roads: [[AT, NE!]], dice: [2], extra: [{ id: 'foe', def: 'ge.467', side: 'ge', hex: NE! }] });
    const s = play(g.engine, g.state, { type: 'vmove.start', vehicle: 'a' });
    const ovr = act(g.engine, pass(g.engine, s), { type: 'move.step', to: NE!, vovr: {} } as never);
    const ms = moveState(g.engine.env(ovr.state))!;
    expect(ms.mfHere).toBeGreaterThan(3);
    expect(ovr.events.find((e) => e.type === 'asl.aerosan.wreckCheck')?.payload).toMatchObject({ dr: 2 });
  });
});

describe('ASLRB D17.26: towing', () => {
  const tow = (ssr: Opts['ssr'] = []) => {
    const g = game({ def: 'ru.testNklTow', ssr, extra: [{ id: 'gun', def: 'ru.AT45L', side: 'ru', aboard: 'a', tags: { ca: 0, limbered: true, inTow: true } }] });
    const s = play(g.engine, play(g.engine, g.state, { type: 'vmove.start', vehicle: 'a' }), { type: 'move.step', to: NE! });
    return spent(g.engine, s);
  };
  it('two MP more per hex towing a Gun; one with transport-skis by SSR', () => {
    expect(tow()).toBe(4);
    expect(tow([{ module: 'transport-skis' }])).toBe(3);
    expect(tow([{ module: 'transport-skis', params: { defs: ['ru.other'] } }])).toBe(4);
  });
});

describe('ASLRB D17.3: Riders up to seven PP regardless of time frame', () => {
  const riders = (units: string[], date: string) => {
    const extra: PieceSpec[] = [
      { id: 'hs', def: 'ru.237', side: 'ru', hex: AT },
      { id: 'sq', def: 'ru.447', side: 'ru', hex: AT },
      { id: 'ld', def: 'ru.L81', side: 'ru', hex: AT },
    ];
    const { engine, state } = game({ date, extra });
    return { engine, s: play(engine, state, { type: 'move.start', units }) };
  };
  it('1941, before any AFV Riders (D6.2): a half-squad and a leader ride; a squad (10 PP) is past the seven', () => {
    const ok = riders(['hs', 'ld'], 'December 1941');
    expect(why(ok.engine, ok.s, { type: 'move.ride', vehicle: 'a' })).toBeNull();
    const big = riders(['sq'], 'December 1941');
    expect(why(big.engine, big.s, { type: 'move.ride', vehicle: 'a' })).toMatch(/of 7 PP free/);
  });
  it('the Riders are still aboard next Player Turn and the Aerosan moves with them', () => {
    const { engine, s: s0 } = riders(['hs', 'ld'], 'December 1941');
    let s = play(engine, s0, { type: 'move.ride', vehicle: 'a' });
    if (moveState(engine.env(s))) s = play(engine, s, { type: 'move.end' });
    expect(s.pieces['hs']!.loc).toEqual({ kind: 'aboard', by: 'a', as: 'rider' });
    s = playTo(engine, s, 'ru', 'MPh');
    expect(s.pieces['hs']!.loc).toEqual({ kind: 'aboard', by: 'a', as: 'rider' });
    expect(s.pieces['ld']!.loc).toEqual({ kind: 'aboard', by: 'a', as: 'rider' });
    expect(why(engine, s, { type: 'vmove.start', vehicle: 'a' })).toBeNull();
  });
});

describe('D17.2, D5.341: a Recalled Aerosan prices its onward steps by its own table', () => {
  it('ringed by grain it may not enter (a wheeled vehicle may), it may end its move; on open ground toward its edge it must move on', () => {
    const grain = Object.fromEntries(map.neighbors(AT).map((h) => [h, { terrain: 'grain' }]));
    const recalled = (terrain: Record<string, HexTerrainSpec>) => {
      const { engine, state } = makeEngine({
        pieces: [{ id: 'a', def: 'ru.testNkl', side: 'ru', hex: AT, tags: { vca: 3, ce: true, recall: true, maDisabled: true } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yA1' }],
        terrain: { ...OPEN, ...terrain },
        modules: ASL,
        counters,
        startPhase: 'MPh',
        dice: Array(300).fill(3),
        scenario: { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }], forces: [{ id: 'ru', group: 'Russians', side: 'ru', units: [], setup: { kind: 'enter', turn: 1, edge: 'S' } }], weather: { ground: 'snow', wind: { from: 'W', force: 'calm' } } } as never,
      });
      const s = play(engine, state, { type: 'vmove.start', vehicle: 'a' } as A);
      const env = engine.env(s);
      return recallMustMoveOn(env, moveState(env) as never, s.pieces['a']!);
    };
    expect(recalled(grain)).toBeNull();
    expect(recalled({})).toMatch(/keeps moving toward its friendly board edge/);
  });
});

describe('A5.11, D2.14: an Aerosan pays for Personnel overstacking and for other vehicles, as any vehicle', () => {
  it('one MP per squad-equivalent beyond the limit in the hex entered', () => {
    const into = (extra: PieceSpec[]) => {
      const { engine, state } = game({ extra });
      const s = play(engine, state, { type: 'vmove.start', vehicle: 'a' } as A);
      const env = engine.env(s);
      return env.query('vehicle.stepEntryCost', { ms: moveState(env)!, to: NE! } as never, 0);
    };
    const base = into([]);
    const squads = (n: number): PieceSpec[] => Array.from({ length: n }, (_, i) => ({ id: `r${i}`, def: 'ru.447', side: 'ru', hex: NE! }));
    expect(into(squads(3))).toBe(base);
    expect(into(squads(4))).toBe(base + 1);
  });
});
