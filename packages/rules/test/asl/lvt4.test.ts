import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, applyVehicleEffect, fortCounters, type FortPlacement, gunCargoPp, hexOf, moveState, piecesModule, ppCapacity, playerTurnLeftovers, turnModule, vehicleCargoPp, vehicleMgDefs, type CounterDef, type FireDeclaration, type ScenarioDef, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * The LVT4's ramp (U.S. Vehicle Note 51) on board u: the LVT4 in uQ5 facing east (VCA 1) with a 6-6-6 aboard, a German
 * 4-6-7 behind it in uP5 (its rear Target Facing) and another ahead in uR5.
 */
/** Places Fortifications as a scenario's setup would. */
const fortPlacer: RuleModule = {
  id: 'test.lvt4.forts',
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
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCEN: Partial<ScenarioDef> = { date: 'March 1945', firstSide: 'am', sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const LVT4 = {
  id: 'am.LVT4', nationality: 'am', name: 'LVT4', kind: 'vehicle', tracked: true, pp: 39, mp: 12, redMp: true, groundPressure: 'low',
  af: { hull: { front: 1, side: 0, rear: 0 }, turret: { front: 1, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'large', mg: {}, cs: 7,
  waterMp: 3, amphibious: 'amphibian', openTopped: true, rampPassengers: true, riders: 'smcOnly', ceDrm: 2, crewMorale: 7, cvp: 0,
} as unknown as CounterDef;
const ARMED = { ...(LVT4 as unknown as VehicleDef), mg: { aamg: 6, aamgSecondary: [4, 4] }, maMg: { mg: 'aamg' as const, rof: 2 } };

const game = (opts: { ce?: boolean } = {}) =>
  makeEngine({
    board: 'u',
    scenario: SCEN,
    modules: ASL,
    counters: { 'am.LVT4': LVT4 },
    startPhase: 'MPh',
    terrain: { uP5: { terrain: 'open' }, uQ5: { terrain: 'open' }, uR5: { terrain: 'open' } },
    pieces: [
      { id: 'lvt', def: 'am.LVT4', side: 'am', hex: 'uQ5', tags: { vca: 1, ...(opts.ce === false ? {} : { ce: true }) } },
      { id: 'a', def: 'am.666', side: 'am', aboard: 'lvt' },
      { id: 'back', def: 'ge.467', side: 'ge', hex: 'uP5' },
      { id: 'front', def: 'ge.467', side: 'ge', hex: 'uR5' },
      { id: 'afar', def: 'am.666', side: 'am', hex: 'uGG1' },
    ] as PieceSpec[],
  });
type A = Omit<Action, 'decisionId' | 'side'> & { side?: string };
const play = (engine: Engine, s0: GameState, ...as: A[]) => as.reduce((s, a) => act(engine, s, a).state, s0);
const why = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
const defPass = (engine: Engine, s: GameState) => {
  let t = s;
  for (let i = 0; i < 8 && engine.currentDecision(t)?.owner === 'ge' && t.phase === 'MPh'; i++) t = act(engine, t, { type: 'defPass' }).state;
  return t;
};
const lineOf = (r: { events: { type: string; payload: unknown }[] }) => r.events.find((e) => e.type === 'asl.truck.vehicleLine');

describe('U.S. Vehicle Note 51: the LVT4\'s ramp', () => {
  it('BU, it may not unload; CE, it may', () => {
    const bu = game({ ce: false });
    const s = defPass(bu.engine, play(bu.engine, bu.state, { type: 'vmove.begin', vehicle: 'lvt' }));
    expect(why(bu.engine, s, { type: 'pass.unload', vehicle: 'lvt', units: ['a'] })).toMatch(/must be CE/);
    const ce = game();
    const t = defPass(ce.engine, play(ce.engine, ce.state, { type: 'vmove.begin', vehicle: 'lvt' }));
    expect(why(ce.engine, t, { type: 'pass.unload', vehicle: 'lvt', units: ['a'] })).toBeNull();
  });

  it('after unloading, Defensive First Fire through its rear attacks it as unarmored; through its front it does not; next Player Turn the ramp is shut', () => {
    const { engine, state } = game();
    let s = defPass(engine, play(engine, state, { type: 'vmove.begin', vehicle: 'lvt' }));
    s = play(engine, s, { type: 'pass.unload', vehicle: 'lvt', units: ['a'] });
    expect(s.pieces['lvt']!.tags['rampOpen']).toBe(true);
    expect(engine.currentDecision(s)!.owner).toBe('ge');
    engine.forceDice(5, 6, 6, 6, 6, 6);
    const rear = act(engine, s, { type: 'defFire', decl: { units: ['back'], sw: [], target: 'uQ5' } });
    expect(lineOf(rear)).toBeDefined();
    engine.forceDice(5, 6, 6, 6, 6, 6);
    const front = act(engine, s, { type: 'defFire', decl: { units: ['front'], sw: [], target: 'uQ5' } });
    expect(lineOf(front)).toBeUndefined();
    let n = defPass(engine, rear.state);
    n = defPass(engine, play(engine, n, { type: 'vmove.end' }));
    expect(n.pieces['lvt']!.tags['rampOpen']).toBe(true);
    n = playTo(engine, n, 'am', 'DFPh');
    expect(n.pieces['lvt']!.tags['rampOpen']).toBeUndefined();
    n = playTo(engine, n, 'am', 'MPh');
    expect(n.turn).toBe(2);
    expect(why(engine, n, { type: 'vmove.start', vehicle: 'lvt' })).toBeNull();
  });
});

describe('U.S. Vehicle Note 51, C7.31: a Defensive First Fire ordnance hit on the open rear', () => {
  const guns = () => {
    const { engine, state } = makeEngine({
      board: 'u', scenario: SCEN, modules: ASL, counters: { 'am.LVT4': LVT4 }, startPhase: 'MPh',
      terrain: { uO5: { terrain: 'open' }, uP5: { terrain: 'open' }, uQ5: { terrain: 'open' }, uR5: { terrain: 'open' }, uS5: { terrain: 'open' } },
      pieces: [
        { id: 'lvt', def: 'am.LVT4', side: 'am', hex: 'uQ5', tags: { vca: 1, ce: true } },
        { id: 'a', def: 'am.666', side: 'am', aboard: 'lvt' },
        { id: 'cb', def: 'ge.228c', side: 'ge', hex: 'uO5' },
        { id: 'gb', def: 'ge.AT75L', side: 'ge', heldBy: 'cb', tags: { ca: 1 } },
        { id: 'cf', def: 'ge.228c', side: 'ge', hex: 'uS5' },
        { id: 'gf', def: 'ge.AT75L', side: 'ge', heldBy: 'cf', tags: { ca: 4 } },
        { id: 'afar', def: 'am.666', side: 'am', hex: 'uGG1' },
      ] as PieceSpec[],
    });
    let s = defPass(engine, play(engine, state, { type: 'vmove.begin', vehicle: 'lvt' }));
    s = play(engine, s, { type: 'pass.unload', vehicle: 'lvt', units: ['a'] });
    return { engine, s, state };
  };
  const shot = (engine: Engine, s: GameState, weapon: string, dice: number[], target = 'uQ5') => {
    engine.forceDice(...dice);
    return act(engine, s, { type: 'defFire.ordnance', shot: { weapon, target, targetType: 'VTT', ammo: 'AP' } } as never);
  };
  it('from behind, a hit is treated as on an unarmored vehicle (the Unarmored TK#); from the front it is on armor', () => {
    const { engine, s } = guns();
    expect(s.pieces['lvt']!.tags['rampOpen']).toBe(true);
    const rear = shot(engine, s, 'gb', [2, 1, 6, 6, 6, 6, 6, 6]);
    expect(rear.events.filter((e) => e.type === 'asl.truck.toKill')).toHaveLength(1);
    expect(rear.events.filter((e) => e.type === 'sk3.toKill')).toHaveLength(0);
    const front = shot(engine, s, 'gf', [2, 1, 6, 6, 6, 6, 6, 6]);
    expect(front.events.filter((e) => e.type === 'asl.truck.toKill')).toHaveLength(0);
    expect(front.events.filter((e) => e.type === 'sk3.toKill')).toHaveLength(1);
  });
  it('before it unloads, a hit from behind is on armor', () => {
    const { engine, state } = guns();
    // The Start MP in uQ5: Defensive First Fire there, the ramp shut.
    const begun = act(engine, state, { type: 'vmove.start', vehicle: 'lvt' }).state;
    expect(engine.currentDecision(begun)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    const r = shot(engine, begun, 'gb', [2, 1, 6, 6, 6, 6, 6, 6]);
    // The LVT's Passenger may answer in a Gun Duel (C2.2401); it declines.
    const all = [...r.events, ...act(engine, r.state, { type: 'gunDuel.decline' } as never).events];
    expect(all.filter((e) => e.type === 'asl.truck.toKill')).toHaveLength(0);
    expect(all.filter((e) => e.type === 'sk3.toKill').map((e) => e.payload)).toMatchObject([{ facing: 'rear' }]);
  });
});

describe('U.S. Vehicle Note 51: the LVT4\'s three AAMG', () => {
  // The LVT4 in uQ5 facing east (VCA 1), a squad Passenger to fire the secondaries (U.S. Vehicle Note E); Germans north (uQ2), south (uQ8), east (uU5) and west (uM5) of it.
  const armed = () =>
    makeEngine({
      board: 'u',
      scenario: SCEN,
      modules: ASL,
      counters: Object.fromEntries([ARMED, ...vehicleMgDefs(ARMED)].map((d) => [d.id, d as CounterDef])),
      startPhase: 'PFPh',
      pieces: [
        { id: 'lvt', def: 'am.LVT4', side: 'am', hex: 'uQ5', tags: { vca: 1, ce: true } },
        { id: 'p', def: 'am.666', side: 'am', aboard: 'lvt' },
        ...['uQ2', 'uQ8', 'uU5', 'uM5'].map((hex) => ({ id: hex, def: 'ge.467', side: 'ge', hex })),
      ] as PieceSpec[],
    });
  const illegal = (engine: Engine, s: GameState, mg: string, target: string) =>
    engine.env(s).query('fire.illegal', { decl: { units: [], sw: [mg], target, ...(mg === 'lvt.aamg' ? {} : { vehicleMgBy: { [mg]: 'p' } }) } as FireDeclaration, mode: 'prep', side: 'am' }, null);

  it('the MA AAMG only within the VCA; the first secondary only to port, the second only to starboard, both into the rear', () => {
    const { engine, state } = armed();
    expect(state.pieces['lvt.aamg2']?.defId).toBe('am.LVT4.aamg2');
    const bears = (mg: string) => ['uU5', 'uQ2', 'uQ8', 'uM5'].map((t) => illegal(engine, state, mg, t) === null);
    expect(bears('lvt.aamg')).toEqual([true, false, false, false]);
    expect(bears('lvt.aamg2')).toEqual([false, true, false, true]);
    expect(bears('lvt.aamg3')).toEqual([false, false, true, true]);
    expect(illegal(engine, state, 'lvt.aamg2', 'uU5')).toMatch(/port/);
  });
});

describe('U.S. Vehicle Note T: no mud or snow-covered Bog DRM for an LVT', () => {
  const env = (ground: 'mud' | 'snow') => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: { ...SCEN, weather: { ground, wind: { from: 'W', force: 'calm' } } } as never,
      modules: ASL,
      counters: { 'am.LVT4': LVT4 },
      startPhase: 'MPh',
      pieces: [
        { id: 'lvt', def: 'am.LVT4', side: 'am', hex: 'uQ5', tags: { vca: 1 } },
        { id: 'tank', def: 'ru.T34M43', side: 'am', hex: 'uQ5', tags: { vca: 1 } },
      ] as PieceSpec[],
    });
    return engine.env(state);
  };
  it('in Mud and on snow the LVT4 takes no ground line; a T-34 does', () => {
    for (const g of ['mud', 'snow'] as const) {
      const e = env(g);
      const ground = (v: string) => e.explain('vehicle.bogDrm', { vehicle: v, hex: 'uQ5', halfMp: false }, 0).trace.find((t) => t.id === 'asl.bog.ground');
      expect(ground('lvt')?.suppressedBy, g).toBe('asl.lvt.noGroundBogDrm');
      expect(ground('tank'), g).toMatchObject({ before: expect.any(Number) });
      expect(ground('tank')?.suppressedBy, g).toBeUndefined();
      expect(e.query('vehicle.bogDrm', { vehicle: 'tank', hex: 'uQ5', halfMp: false }, 0) - e.query('vehicle.bogDrm', { vehicle: 'lvt', hex: 'uQ5', halfMp: false }, 0), g).toBeGreaterThanOrEqual(1);
    }
  });
});

/*
 * Gun and vehicle Passengers (U.S. Vehicle Note 51) on board u: the CE LVT4 in uQ5 facing east (VCA 1) with a 6-6-6 aboard;
 * a 57L AT (M# 10: 10 PP and 4 PP ammunition) limbered beside it with its 2-2-7 crew; a Jeep (≤ 2 tons: 15 PP).
 */
const wrecker: RuleModule = {
  id: 'test.lvtWreck',
  install(r) {
    r.action<Action & { id: string }>({ type: 'test.wreck', decisionKinds: ['phase'], resolve: (ctx, a) => applyVehicleEffect(ctx, a.id, 'wreck', 'test') });
  },
};
const CARGO_COUNTERS: Record<string, CounterDef> = {
  'am.LVT4': LVT4,
  'am.AT57L': { id: 'am.AT57L', nationality: 'am', kind: 'gun', type: 'AT', caliber: 57, barrel: 'L', rof: 3, m: 10, targetSize: 'small', mount: 'NT', qsu: false, gunshield: true, ammo: { he: true, ap: true }, repair: 1, removeOnRepair6: true } as CounterDef,
  'am.227c': { id: 'am.227c', nationality: 'am', kind: 'crew', quality: 'E', fp: 2, range: 2, morale: 7, brokenMorale: 7, selfRally: true, assaultFire: false, elrExempt: true } as CounterDef,
  'am.Jeep': { id: 'am.Jeep', nationality: 'am', name: 'Jeep', kind: 'vehicle', tracked: false, movementType: 'truck', mp: 37, pp: 9, tow: 10, unarmored: true, groundPressure: 'normal', af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'verySmall', mg: {}, cs: 6, csPassengersOnly: true, ceDrm: 2, crewMorale: 7, cvp: 0 } as CounterDef,
};
const cargoGame = (pieces: PieceSpec[], opts: { dice?: number[] } = {}) =>
  makeEngine({
    board: 'u',
    scenario: SCEN,
    modules: [...ASL, wrecker],
    counters: CARGO_COUNTERS,
    startPhase: 'MPh',
    terrain: { uP5: { terrain: 'open' }, uQ5: { terrain: 'open' }, uR5: { terrain: 'open' }, uS5: { terrain: 'open' } },
    ...(opts.dice ? { dice: opts.dice } : {}),
    pieces: [
      { id: 'lvt', def: 'am.LVT4', side: 'am', hex: 'uQ5', tags: { vca: 1, ce: true } },
      { id: 'a', def: 'am.666', side: 'am', aboard: 'lvt' },
      { id: 'far', def: 'ge.467', side: 'ge', hex: 'uGG10' },
      ...pieces,
    ] as PieceSpec[],
  });
const GUN: PieceSpec[] = [
  { id: 'c', def: 'am.227c', side: 'am', hex: 'uQ5' },
  { id: 'g', def: 'am.AT57L', side: 'am', heldBy: 'c', tags: { limbered: true, ca: 1 } },
];

describe('U.S. Vehicle Note 51: a Gun as the LVT4\'s Passenger', () => {
  it('loads as a hook-up (half its MP) with its crew: 14 PP of the 39 taken; TI; next MPh it rides to uR5 and is unloaded there, not pushed that turn', () => {
    const { engine, state } = cargoGame(GUN);
    let s = defPass(engine, play(engine, state, { type: 'vmove.begin', vehicle: 'lvt' }));
    expect(why(engine, s, { type: 'lvt.loadGun', vehicle: 'lvt', gun: 'g', load: true })).toBeNull();
    s = defPass(engine, play(engine, s, { type: 'lvt.loadGun', vehicle: 'lvt', gun: 'g', load: true }));
    expect(s.pieces['g']!.loc).toEqual({ kind: 'aboard', by: 'lvt' });
    expect(s.pieces['g']!.tags['lvtCargo']).toBe('lvt');
    expect(s.pieces['c']!.loc).toEqual({ kind: 'aboard', by: 'lvt' });
    expect(ppCapacity(engine.env(s), 'lvt')).toBe(25);
    expect(s.pieces['lvt']!.tags['ti']).toBe(true);
    s = playTo(engine, s, 'am', 'MPh');
    expect(s.turn).toBe(2);
    expect(s.pieces['lvt']!.tags['ti']).toBeUndefined();
    s = defPass(engine, play(engine, s, { type: 'vmove.start', vehicle: 'lvt' }));
    s = defPass(engine, play(engine, s, { type: 'move.step', to: 'uR5' }));
    s = defPass(engine, play(engine, s, { type: 'vmove.stop' }));
    expect(hexOf(s, s.pieces['g']!)).toBe('uR5');
    expect(why(engine, s, { type: 'lvt.unloadGun', vehicle: 'lvt', gun: 'g' })).toBeNull();
    s = defPass(engine, play(engine, s, { type: 'lvt.unloadGun', vehicle: 'lvt', gun: 'g' }));
    expect(s.pieces['g']!.loc).toEqual({ kind: 'held', by: 'c' });
    expect(s.pieces['c']!.loc).toMatchObject({ kind: 'hex', hex: 'uR5' });
    expect(s.pieces['g']!.tags['lvtCargo']).toBeUndefined();
    expect(s.pieces['g']!.tags['unhooked']).toBe(true);
  });

  it('BU, or a Gun of M# 4, or more PP than are left: refused with the reason', () => {
    const bu = cargoGame(GUN);
    const b = { ...bu.state, pieces: { ...bu.state.pieces, lvt: { ...bu.state.pieces['lvt']!, tags: { vca: 1 } } } };
    const s = defPass(bu.engine, play(bu.engine, b, { type: 'vmove.begin', vehicle: 'lvt' }));
    expect(why(bu.engine, s, { type: 'lvt.loadGun', vehicle: 'lvt', gun: 'g' })).toMatch(/must be CE/);
    expect(gunCargoPp({ type: 'AA', caliber: 76, m: 4 } as never)).toBeNull();
    expect(gunCargoPp({ type: 'ART', caliber: 105, m: 6 } as never)).toBe(28);
    expect(gunCargoPp({ type: 'MTR', caliber: 81, m: 12 } as never)).toBe(4);
    const full = cargoGame([...GUN, { id: 'a2', def: 'am.666', side: 'am', aboard: 'lvt' }, { id: 'a3', def: 'am.666', side: 'am', aboard: 'lvt' }]);
    const f = defPass(full.engine, play(full.engine, full.state, { type: 'vmove.begin', vehicle: 'lvt' }));
    expect(why(full.engine, f, { type: 'lvt.loadGun', vehicle: 'lvt', gun: 'g' })).toMatch(/Not enough room: the Gun takes 14 PP, 9 left/);
  });
});

describe('U.S. Vehicle Note 51: a vehicle as the LVT4\'s Passenger', () => {
  const JEEP: PieceSpec[] = [{ id: 'j', def: 'am.Jeep', side: 'am', hex: 'uQ5', tags: { vca: 1 } }];

  it('a Jeep facing the LVT\'s VCA drives on (¼ MP + CoT + stop = 12 MP); the LVT keeps ¾ of its MP; next MPh it drives off facing the rear and moves on', () => {
    const { engine, state } = cargoGame(JEEP);
    let s = defPass(engine, play(engine, state, { type: 'vmove.begin', vehicle: 'j' }));
    expect(why(engine, s, { type: 'lvt.driveOn', lvt: 'lvt' })).toBeNull();
    s = defPass(engine, play(engine, s, { type: 'lvt.driveOn', lvt: 'lvt' }));
    if (moveState(engine.env(s))) s = defPass(engine, play(engine, s, { type: 'vmove.end' }));
    expect(s.pieces['j']!.loc).toEqual({ kind: 'aboard', by: 'lvt' });
    expect(ppCapacity(engine.env(s), 'lvt')).toBe(24);
    expect(s.pieces['lvt']!.tags['boardMp']).toBe(9);
    expect(why(engine, s, { type: 'vmove.start', vehicle: 'j' })).not.toBeNull();
    s = playTo(engine, s, 'am', 'MPh');
    expect(s.turn).toBe(2);
    s = defPass(engine, play(engine, s, { type: 'lvt.driveOff', vehicle: 'j', rear: true }));
    expect(s.pieces['j']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    expect(s.pieces['j']!.tags['vca']).toBe(4);
    const ms = moveState(engine.env(s))!;
    expect(ms.units[0]).toBe('j');
    expect(ms.spent['j']).toBeGreaterThanOrEqual(11);
    s = defPass(engine, play(engine, s, { type: 'move.step', to: 'uP5' }));
    expect(s.pieces['j']!.loc).toMatchObject({ hex: 'uP5' });
  });

  it('a Jeep facing across the LVT is refused; one aboard and its HS may not attack', () => {
    const askew = cargoGame([{ id: 'j', def: 'am.Jeep', side: 'am', hex: 'uQ5', tags: { vca: 2 } }]);
    const s = defPass(askew.engine, play(askew.engine, askew.state, { type: 'vmove.begin', vehicle: 'j' }));
    expect(why(askew.engine, s, { type: 'lvt.driveOn', lvt: 'lvt' })).toMatch(/VCA must coincide/);
    const aboard = cargoGame([
      { id: 'j', def: 'am.Jeep', side: 'am', aboard: 'lvt', tags: { vca: 1, lvtCargo: 'lvt' } },
      { id: 'h', def: 'am.336', side: 'am', aboard: 'j' },
    ]);
    const env = aboard.engine.env(aboard.state);
    expect(env.query('fire.illegal', { decl: { units: ['h'], sw: [], target: 'uR5' } as FireDeclaration, mode: 'prep', side: 'am' }, null)).toMatch(/may not attack in any way/);
  });
});

describe('U.S. Vehicle Note 51: the vehicle PP table by weight', () => {
  const KFZ = { ...(CARGO_COUNTERS['am.Jeep'] as object), id: 'am.kfz', name: 'Light truck', weight: 3.5, mp: 30 } as CounterDef;
  const TRUCK5 = { ...(CARGO_COUNTERS['am.Jeep'] as object), id: 'am.truck5', name: 'Truck', weight: 5 } as CounterDef;
  const CARRIER = { ...(CARGO_COUNTERS['am.Jeep'] as object), id: 'am.carrier', name: 'Carrier', weight: 4, tracked: true, unarmored: false, af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } } } as unknown as CounterDef;
  const weighed = (def: string) =>
    makeEngine({
      board: 'u',
      scenario: SCEN,
      modules: ASL,
      counters: { ...CARGO_COUNTERS, 'am.kfz': KFZ, 'am.truck5': TRUCK5, 'am.carrier': CARRIER },
      startPhase: 'MPh',
      terrain: { uP5: { terrain: 'open' }, uQ5: { terrain: 'open' }, uR5: { terrain: 'open' } },
      pieces: [
        { id: 'lvt', def: 'am.LVT4', side: 'am', hex: 'uQ5', tags: { vca: 1, ce: true } },
        { id: 'v', def, side: 'am', hex: 'uQ5', tags: { vca: 1 } },
        { id: 'far', def: 'ge.467', side: 'ge', hex: 'uGG10' },
      ] as PieceSpec[],
    });
  it('a 3.5-ton truck drives on for 30 PP and drives off the next MPh; a 5-ton truck is refused; a 4-ton AFV drives on', () => {
    const { engine, state } = weighed('am.kfz');
    expect(vehicleCargoPp(engine.env(state), state.pieces['v']!)).toBe(30);
    let s = defPass(engine, play(engine, state, { type: 'vmove.begin', vehicle: 'v' }));
    expect(engine.legalActions(s, 'am').some((a) => a.type === 'lvt.driveOn')).toBe(true);
    s = defPass(engine, play(engine, s, { type: 'lvt.driveOn', lvt: 'lvt' }));
    if (moveState(engine.env(s))) s = defPass(engine, play(engine, s, { type: 'vmove.end' }));
    expect(ppCapacity(engine.env(s), 'lvt')).toBe(39 - 30);
    s = playTo(engine, s, 'am', 'MPh');
    expect(s.turn).toBe(2);
    expect(why(engine, s, { type: 'lvt.driveOff', vehicle: 'v' })).toBeNull();
    const g = weighed('am.truck5');
    const t = defPass(g.engine, play(g.engine, g.state, { type: 'vmove.begin', vehicle: 'v' }));
    expect(why(g.engine, t, { type: 'lvt.driveOn', lvt: 'lvt' })).toMatch(/only a vehicle of ≤ 4 tons/);
    expect(g.engine.legalActions(t, 'am').some((a) => a.type === 'lvt.driveOn')).toBe(false);
    // An AFV of ≤ 4 tons (a Carrier) is allowed: "Vehicle of ... > 2 but ≤ 4 tons 30" (its SURVIVAL: below).
    const c = weighed('am.carrier');
    const u = defPass(c.engine, play(c.engine, c.state, { type: 'vmove.begin', vehicle: 'v' }));
    expect(why(c.engine, u, { type: 'lvt.driveOn', lvt: 'lvt' })).toBeNull();
    expect(c.engine.legalActions(u, 'am').some((a) => a.type === 'lvt.driveOn')).toBe(true);
  });
});

describe('U.S. Vehicle Note 51: a Gun (un)hooked while both are Passengers on the LVT', () => {
  const ABOARD: PieceSpec[] = [
    { id: 'j', def: 'am.Jeep', side: 'am', aboard: 'lvt', tags: { vca: 1, lvtCargo: 'lvt' } },
    { id: 'g', def: 'am.AT57L', side: 'am', aboard: 'lvt', tags: { lvtCargo: 'lvt', ca: 1, limbered: true } },
    // The Jeep's Passenger: it takes none of the LVT's PP (Note 51 footnote 3).
    { id: 'c', def: 'am.227c', side: 'am', aboard: 'j' },
  ];
  it('the Jeep hooks up the 57L aboard: the Jeep, the Gun and the crew TI, the LVT4 not; it moves on; next Player Turn the Jeep unhooks it aboard', () => {
    const { engine, state } = cargoGame(ABOARD, { dice: Array(200).fill(3) });
    expect(engine.legalActions(state, 'am').filter((a) => a.type === 'lvt.hookAboard')).toEqual([expect.objectContaining({ vehicle: 'j', gun: 'g' })]);
    const before = ppCapacity(engine.env(state), 'lvt');
    let s = defPass(engine, play(engine, state, { type: 'lvt.hookAboard', vehicle: 'j', gun: 'g' }));
    expect(s.pieces['g']!.loc).toEqual({ kind: 'aboard', by: 'j' });
    expect(s.pieces['g']!.tags['inTow']).toBe(true);
    expect(s.pieces['g']!.tags['lvtCargo']).toBeUndefined();
    for (const id of ['j', 'g', 'c']) expect(s.pieces[id]!.tags['ti']).toBe(true);
    expect(s.pieces['lvt']!.tags['ti']).toBeUndefined();
    // The Gun is no longer cargo of its own: its PP come back.
    expect(ppCapacity(engine.env(s), 'lvt')).toBe(before + 14);
    s = defPass(engine, play(engine, s, { type: 'vmove.start', vehicle: 'lvt' }));
    s = defPass(engine, play(engine, s, { type: 'move.step', to: 'uR5' }));
    expect(hexOf(s, s.pieces['g']!)).toBe('uR5');
    s = playTo(engine, s, 'am', 'MPh');
    expect(s.turn).toBe(2);
    for (const id of ['j', 'g', 'c']) expect(s.pieces[id]!.tags['ti']).toBeUndefined();
    expect(why(engine, s, { type: 'lvt.unhookAboard', vehicle: 'j' })).toBeNull();
    s = defPass(engine, play(engine, s, { type: 'lvt.unhookAboard', vehicle: 'j' }));
    expect(s.pieces['g']!.loc).toEqual({ kind: 'aboard', by: 'lvt' });
    expect(s.pieces['g']!.tags['lvtCargo']).toBe('lvt');
    expect(s.pieces['g']!.tags['inTow']).toBeUndefined();
  });
  it('the hook-up MP draw the DEFENDER\'s fire first (C10.11-.12, D5.43): his DFF window is offered before it takes effect; then TI, and into the next Player Turn', () => {
    const { engine, state } = cargoGame([...ABOARD, { id: 'near', def: 'ge.467', side: 'ge', hex: 'uS5' }], { dice: Array(200).fill(3) });
    let s = play(engine, state, { type: 'lvt.hookAboard', vehicle: 'j', gun: 'g' });
    // The window: the German's First Fire decision, the hook-up not yet made.
    expect(engine.currentDecision(s)).toMatchObject({ owner: 'ge', kind: 'firstFire' });
    expect(typeof s.pieces['j']!.tags['lvtHookPending']).toBe('string');
    expect(s.pieces['g']!.loc).toEqual({ kind: 'aboard', by: 'lvt' });
    expect(s.pieces['g']!.tags['inTow']).toBeUndefined();
    s = defPass(engine, s);
    expect(engine.currentDecision(s)).toMatchObject({ owner: 'am', kind: 'phase' });
    expect(moveState(engine.env(s))).toBeFalsy();
    expect(s.pieces['j']!.tags['lvtHookPending']).toBeUndefined();
    expect(s.pieces['g']!.loc).toEqual({ kind: 'aboard', by: 'j' });
    for (const id of ['j', 'g', 'c']) expect(s.pieces[id]!.tags['ti']).toBe(true);
    expect(s.pieces['lvt']!.tags['ti']).toBeUndefined();
    expect(engine.legalActions(s, 'am').some((a) => a.type === 'vmove.begin' && (a as unknown as { vehicle: string }).vehicle === 'lvt')).toBe(true);
    s = playTo(engine, s, 'ge', 'RPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    s = playTo(engine, s, 'am', 'MPh');
    expect(s.turn).toBe(2);
    for (const id of ['j', 'g', 'c']) expect(s.pieces[id]!.tags['ti']).toBeUndefined();
    expect(why(engine, s, { type: 'lvt.unhookAboard', vehicle: 'j' })).toBeNull();
  });

  it('no crew aboard: refused with the reason', () => {
    const { engine, state } = cargoGame(ABOARD.slice(0, 2));
    expect(why(engine, state, { type: 'lvt.hookAboard', vehicle: 'j', gun: 'g' })).toMatch(/crew \(or HS\) aboard/);
  });
});

describe('U.S. Vehicle Note 51: SURVIVAL', () => {
  it('the LVT4 destroyed on land: the Gun and the Jeep aboard are destroyed; the HS in the Jeep rolls with the LVT\'s CS# 7 and survives beneath the wreck', () => {
    const { engine, state } = cargoGame(
      [
        { id: 'g', def: 'am.AT57L', side: 'am', aboard: 'lvt', tags: { lvtCargo: 'lvt', ca: 1 } },
        { id: 'j', def: 'am.Jeep', side: 'am', aboard: 'lvt', tags: { vca: 1, lvtCargo: 'lvt' } },
        { id: 'h', def: 'am.336', side: 'am', aboard: 'j' },
      ],
      { dice: [1, 1, 1, 1, 1, 1, 1, 1] },
    );
    const r = act(engine, state, { type: 'test.wreck', id: 'lvt' } as never);
    expect(r.state.pieces['g']!.loc.kind).toBe('eliminated');
    expect(r.state.pieces['j']!.loc.kind).toBe('eliminated');
    expect(r.state.pieces['h']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    expect(r.events.some((e) => e.type === 'asl.lvt4.cargo' && (e.payload as { lost?: boolean }).lost)).toBe(true);
  });
});

describe('U.S. Vehicle Note 51 SURVIVAL: an AFV aboard a destroyed LVT4', () => {
  // The LVT4 in uQ5 facing east with a 4-ton Carrier (AF 0) aboard and a HS in the Carrier; a German 75L AT Gun behind it in
  // uO5 fires in its Prep Fire Phase. The fixture chart: To Hit 10 at 2 hexes; To Kill 17 for a German 75.
  const CARRIER = { ...(CARGO_COUNTERS['am.Jeep'] as object), id: 'am.carrier', name: 'Carrier', weight: 4, tracked: true, unarmored: false, cs: 6, af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } } } as unknown as CounterDef;
  const bed = () =>
    makeEngine({
      board: 'u',
      scenario: { ...SCEN, firstSide: 'ge' },
      modules: ASL,
      counters: { ...CARGO_COUNTERS, 'am.carrier': CARRIER },
      startPhase: 'PFPh',
      terrain: { uO5: { terrain: 'open' }, uP5: { terrain: 'open' }, uQ5: { terrain: 'open' } },
      pieces: [
        { id: 'lvt', def: 'am.LVT4', side: 'am', hex: 'uQ5', tags: { vca: 1, ce: true } },
        { id: 'v', def: 'am.carrier', side: 'am', aboard: 'lvt', tags: { vca: 1, lvtCargo: 'lvt' } },
        { id: 'h', def: 'am.336', side: 'am', aboard: 'v' },
        { id: 'cb', def: 'ge.228c', side: 'ge', hex: 'uO5' },
        { id: 'gb', def: 'ge.AT75L', side: 'ge', heldBy: 'cb', tags: { ca: 1 } },
      ] as PieceSpec[],
    });
  const fire = (engine: Engine, s: GameState, dice: number[]) => {
    engine.forceDice(...dice);
    return act(engine, s, { type: 'fire.ordnance', shot: { weapon: 'gb', target: 'uQ5', targetType: 'VTT', ammo: 'AP' } } as never);
  };
  const repeatOf = (r: { events: { type: string; payload: unknown }[] }) => r.events.filter((e) => e.type === 'asl.lvt4.cargoRepeat').map((e) => e.payload as Record<string, unknown>);

  it('the To Hit DR is repeated at the Carrier with +2: a hit, and its own To Kill DR destroys it; the HS rolls on the Carrier\'s CS#', () => {
    const { engine, state } = bed();
    // To Hit 2+1; the LVT's To Kill 5+5 (10 < 17, not ≤ half: no Blaze); the Carrier's To Kill 5+5; the HS's Survival 1+1.
    const r = fire(engine, state, [2, 1, 5, 5, 5, 5, 1, 1, 1, 1, 1, 1]);
    expect(r.state.pieces['lvt']!.tags['wreck']).toBe(true);
    const rep = repeatOf(r);
    expect(rep[0]).toMatchObject({ afv: 'v', weapon: 'gb', original: 3, hit: true });
    expect(rep[0]!['drm'] as number).toBeGreaterThanOrEqual(2);
    expect(r.events.filter((e) => e.type === 'sk3.toKill').map((e) => (e.payload as { target: string }).target)).toEqual(['lvt', 'v']);
    expect(r.state.pieces['v']!.tags['wreck']).toBe(true);
    expect(r.state.pieces['v']!.tags['lvtCargo']).toBeUndefined();
    expect(r.state.pieces['h']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
  });

  it('the repeated DR misses at +2: the Carrier survives Bogged in the wreck\'s Location, its HS still aboard; next Player Turn it is still Bogged and the Gun fires again', () => {
    const { engine, state } = bed();
    // To Hit 4+4 = 8 hits the large LVT (10, -1 for its size); at the Carrier, +2 and its own size: a miss.
    const r = fire(engine, state, [4, 4, 5, 5, 6, 6, 6, 6]);
    expect(r.state.pieces['lvt']!.tags['wreck']).toBe(true);
    const rep = repeatOf(r);
    expect(rep[0]).toMatchObject({ afv: 'v', original: 8 });
    expect(rep[0]!['final']).toBe(8 + (rep[0]!['drm'] as number));
    expect(rep[0]!['hit']).toBe(false);
    {
      expect(rep.some((x) => x['survived'])).toBe(true);
      expect(r.state.pieces['v']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
      expect(r.state.pieces['v']!.tags['bog']).toBe('bogged');
      expect(r.state.pieces['v']!.tags['lvtCargo']).toBeUndefined();
      expect(r.state.pieces['h']!.loc).toEqual({ kind: 'aboard', by: 'v' });
      let s = playTo(engine, r.state, 'am', 'MPh');
      expect(s.pieces['v']!.tags['bog']).toBe('bogged');
      s = playTo(engine, s, 'ge', 'PFPh');
      expect(engine.validate(s, { type: 'fire.ordnance', shot: { weapon: 'gb', target: 'uQ5', targetType: 'VTT', ammo: 'AP', targetUnit: 'v' }, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never)).toBeNull();
    }
  });

  // A German squad behind the LVT in uP5 Throws a DC at it (A23.6, C7.346): Position DR +2 Thrown, -1 through the rear.
  const dcBed = (dice: number[]) =>
    makeEngine({
      board: 'u',
      scenario: { ...SCEN, firstSide: 'ge' },
      modules: ASL,
      counters: { ...CARGO_COUNTERS, 'am.carrier': CARRIER },
      startPhase: 'PFPh',
      dice: [...dice, ...Array(40).fill(1)],
      terrain: { uP5: { terrain: 'open' }, uQ5: { terrain: 'open' } },
      pieces: [
        { id: 'lvt', def: 'am.LVT4', side: 'am', hex: 'uQ5', tags: { vca: 1 } },
        { id: 'v', def: 'am.carrier', side: 'am', aboard: 'lvt', tags: { vca: 1, lvtCargo: 'lvt' } },
        { id: 'h', def: 'am.336', side: 'am', aboard: 'v' },
        { id: 'gq', def: 'ge.467', side: 'ge', hex: 'uP5' },
        { id: 'gdc', def: 'ge.DC', side: 'ge', heldBy: 'gq' },
      ] as PieceSpec[],
    });
  const throwDc = (engine: Engine, s: GameState) => act(engine, s, { type: 'fire', decl: { units: [], sw: ['gdc'], target: 'uQ5', dcThrow: 'gq', vsVehicle: 'lvt' } } as never);
  const placements = (r: { events: { type: string; payload: unknown }[] }) => r.events.filter((e) => e.type === 'sk3.dcPlacement').map((e) => e.payload as Record<string, unknown>);

  it('a Thrown DC that destroys the LVT is repeated at the Carrier with its Original DR and +2: Position 3, -1 rear +2 Thrown +2 → 6 (the LVT\'s -2 Open-Topped not the Carrier\'s), the armor; To Kill 10 < 17 destroys it too', () => {
    const { engine, state } = dcBed([1, 2, 5, 5]);
    const r = throwDc(engine, state);
    expect(r.state.pieces['lvt']!.tags['wreck']).toBe(true);
    expect(repeatOf(r)[0]).toMatchObject({ afv: 'v', nonOrdnance: true, drm: 2 });
    const [lvtPos, afvPos] = placements(r);
    expect(lvtPos).toMatchObject({ vehicle: 'lvt', final: 2 });
    expect(afvPos).toMatchObject({ vehicle: 'v', dr: [1, 2], final: 6, result: 'armor' });
    expect((afvPos!['explain'] as { label: string }[]).map((x) => x.label)).toContain('+2 aboard a destroyed LVT4 (U.S. Vehicle Note 51)');
    expect(r.events.filter((e) => e.type === 'sk3.toKill').map((e) => [(e.payload as { target: string }).target, (e.payload as { dr: number[] }).dr])).toEqual([['lvt', [5, 5]], ['v', [5, 5]]]);
    expect(r.state.pieces['v']!.tags['wreck']).toBe(true);
    expect(r.state.pieces['v']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
  });

  it('repeated, Position 6 +3 → 9 strikes no armor (the LVT\'s was 6 +1 → 7): the Carrier survives Bogged with its HS aboard; next Player Turn it is still Bogged', () => {
    const { engine, state } = dcBed([3, 3, 5, 5]);
    const r = throwDc(engine, state);
    expect(r.state.pieces['lvt']!.tags['wreck']).toBe(true);
    expect(placements(r)[1]).toMatchObject({ vehicle: 'v', final: 9, result: 'crew' });
    expect(repeatOf(r).some((x) => x['survived'])).toBe(true);
    expect(r.state.pieces['v']!.tags['wreck']).toBeUndefined();
    expect(r.state.pieces['v']!.tags['bog']).toBe('bogged');
    expect(r.state.pieces['h']!.loc).toEqual({ kind: 'aboard', by: 'v' });
    const s = playTo(engine, r.state, 'am', 'MPh');
    expect(s.pieces['v']!.tags['bog']).toBe('bogged');
    expect(s.pieces['v']!.tags['lvtCargo']).toBeUndefined();
  });

  it('a FT To Kill DR equal to the LVT\'s Final TK# eliminates it unburnt (C7.5); repeated at the Carrier with the FT\'s TK# against it, 11 +2 > 9: it survives Bogged', () => {
    const { engine, state } = makeEngine({
      board: 'u', scenario: { ...SCEN, firstSide: 'ge' }, modules: ASL, counters: { ...CARGO_COUNTERS, 'am.carrier': CARRIER }, startPhase: 'PFPh',
      dice: [5, 6, ...Array(40).fill(1)],
      terrain: { uP5: { terrain: 'open' }, uQ5: { terrain: 'open' } },
      pieces: [
        { id: 'lvt', def: 'am.LVT4', side: 'am', hex: 'uQ5', tags: { vca: 1 } },
        { id: 'v', def: 'am.carrier', side: 'am', aboard: 'lvt', tags: { vca: 1, lvtCargo: 'lvt' } },
        { id: 'gc', def: 'ge.228c', side: 'ge', hex: 'uP5' },
        { id: 'gft', def: 'ge.FT', side: 'ge', heldBy: 'gc' },
      ] as PieceSpec[],
    });
    const r = act(engine, state, { type: 'fire', decl: { units: [], sw: ['gft'], target: 'uQ5', vsVehicle: 'lvt' } } as never);
    const tks = r.events.filter((e) => e.type === 'sk3.toKill').map((e) => e.payload as Record<string, unknown>);
    expect(tks.map((x) => [x['target'], x['finalTk'], x['result']])).toEqual([['lvt', 11, 'kill'], ['v', 9, 'none']]);
    expect(tks[1]!['drm']).toBe(2);
    expect(r.state.pieces['lvt']!.tags['wreck']).toBe(true);
    expect(r.state.pieces['v']!.tags['wreck']).toBeUndefined();
    expect(r.state.pieces['v']!.tags['bog']).toBe('bogged');
  });

  // Close Combat (A11.5): a German 4-6-7 (CCV 5) in the LVT's hex attacks it in the CCPh: -2 Open-Topped, -1 no usable MG. An
  // Original DR that eliminates the LVT without burning it (a Final DR above half the CCV, A11.501) is repeated at the
  // Carrier with the CC DRM of an attack on it, +2.
  const OT_CARRIER = { ...(CARRIER as object), id: 'am.carrierOt', openTopped: true } as unknown as CounterDef;
  const ccBed = (dice: number[], carrier: { def: string; ce?: boolean } = { def: 'am.carrier' }) => {
    const g = makeEngine({
      board: 'u', scenario: { ...SCEN, firstSide: 'ge' }, modules: ASL, counters: { ...CARGO_COUNTERS, 'am.carrier': CARRIER, 'am.carrierOt': OT_CARRIER }, startPhase: 'CCPh',
      dice: [...dice, ...Array(40).fill(6)],
      terrain: { uQ5: { terrain: 'open' } },
      pieces: [
        { id: 'lvt', def: 'am.LVT4', side: 'am', hex: 'uQ5', tags: { vca: 1 } },
        { id: 'v', def: carrier.def, side: 'am', aboard: 'lvt', tags: { vca: 1, lvtCargo: 'lvt', ...(carrier.ce ? { ce: true } : {}) } },
        { id: 'gq', def: 'ge.467', side: 'ge', hex: 'uQ5' },
      ] as PieceSpec[],
    });
    let s = g.state;
    for (let i = 0; i < 6; i++) {
      const d = g.engine.currentDecision(s)!;
      if (d.kind === 'ccHex') s = act(g.engine, s, { type: 'cc.chooseHex', hex: 'uQ5' } as never).state;
      else if (d.kind === 'ccArrange') s = act(g.engine, s, { type: 'cc.arranged' } as never).state;
      else if (d.kind === 'ccDeclare' && d.owner === 'am') s = act(g.engine, s, { type: 'cc.declare', attacks: [] } as never).state;
      else break;
    }
    return { engine: g.engine, state: s };
  };
  const ccOf = (r: { events: { type: string; payload: unknown }[] }) => r.events.filter((e) => e.type === 'sk3.cc.vsVehicle').map((e) => e.payload as Record<string, unknown>);
  const ccAtLvt = (engine: Engine, s: GameState) => act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['gq'], targets: ['lvt'] }] } as never);

  it('a CC attack that eliminates the LVT (3+3 -3 = 3 < 5, unburnt) is repeated at a CE Open-Topped Carrier: 6 -2 -1 -1 +2 = 4 < 5 destroys it', () => {
    const { engine, state } = ccBed([3, 3], { def: 'am.carrierOt', ce: true });
    expect(engine.currentDecision(state)).toMatchObject({ kind: 'ccDeclare', owner: 'ge' });
    const r = ccAtLvt(engine, state);
    const [lvt, afv] = ccOf(r);
    expect(lvt).toMatchObject({ vehicle: 'lvt', dr: [3, 3], drm: -3, ccv: 5, result: 'eliminated' });
    expect(r.state.pieces['lvt']!.tags['burning']).toBeUndefined();
    expect(afv).toMatchObject({ vehicle: 'v', dr: [3, 3], drm: -2, ccv: 5, result: 'eliminated', repeat: true });
    expect((afv!['drmExplain'] as { label: string }[]).map((x) => x.label)).toContain('+2 aboard a destroyed LVT4 (U.S. Vehicle Note 51)');
    expect(repeatOf(r)[0]).toMatchObject({ afv: 'v', nonOrdnance: true, drm: 2 });
    expect(r.state.pieces['v']!.tags['wreck']).toBe(true);
    expect(r.state.pieces['v']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
  });

  it('repeated at a Carrier neither CE nor Open-Topped, 6 -1 +2 = 7 fails: it survives Bogged; next Player Turn it is still Bogged', () => {
    const { engine, state } = ccBed([3, 3]);
    const r = ccAtLvt(engine, state);
    const [lvt, afv] = ccOf(r);
    expect(lvt).toMatchObject({ result: 'eliminated' });
    expect(afv).toMatchObject({ vehicle: 'v', drm: 1, result: 'none', repeat: true });
    expect(r.state.pieces['v']!.tags['wreck']).toBeUndefined();
    expect(r.state.pieces['v']!.tags['bog']).toBe('bogged');
    const s = playTo(engine, r.state, 'am', 'MPh');
    expect(s.pieces['v']!.tags['bog']).toBe('bogged');
    expect(s.pieces['v']!.tags['lvtCargo']).toBeUndefined();
  });

  it('a CC Final DR at most half the CCV burns the LVT: nothing is repeated ("destroyed (but does not burn)"), the Carrier is lost with it', () => {
    const { engine, state } = ccBed([2, 1]);
    const r = ccAtLvt(engine, state);
    expect(r.state.pieces['lvt']!.tags['burning']).toBe(true);
    expect(ccOf(r)).toHaveLength(1);
    expect(r.state.pieces['v']?.loc.kind ?? 'eliminated').toBe('eliminated');
  });

  // An Area Target Type HE hit (SK4 7.11): a German 150mm infantry gun in uO5 fires HE at the LVT; a KIA eliminates it, and
  // its IFT DR is repeated at the Carrier with the Carrier's own DRM (all AF ≤ 4: -1) and +2.
  const attBed = () =>
    makeEngine({
      board: 'u', scenario: { ...SCEN, firstSide: 'ge' }, modules: ASL, counters: { ...CARGO_COUNTERS, 'am.carrier': CARRIER }, startPhase: 'PFPh',
      terrain: { uO5: { terrain: 'open' }, uP5: { terrain: 'open' }, uQ5: { terrain: 'open' } },
      pieces: [
        { id: 'lvt', def: 'am.LVT4', side: 'am', hex: 'uQ5', tags: { vca: 1 } },
        { id: 'v', def: 'am.carrier', side: 'am', aboard: 'lvt', tags: { vca: 1, lvtCargo: 'lvt' } },
        { id: 'cb', def: 'ge.228c', side: 'ge', hex: 'uO5' },
        { id: 'gb', def: 'ge.INF150s', side: 'ge', heldBy: 'cb', tags: { ca: 1 } },
      ] as PieceSpec[],
    });
  const attFire = (engine: Engine, s: GameState, ift: [number, number]) => {
    engine.forceDice(2, 1, ...ift, ...Array(40).fill(6));
    return act(engine, s, { type: 'fire.ordnance', shot: { weapon: 'gb', target: 'uQ5', targetType: 'ATT', ammo: 'HE' } } as never);
  };
  const areaHits = (r: { events: { type: string; payload: unknown }[] }) => r.events.filter((e) => e.type === 'sk3.areaHit').map((e) => e.payload as Record<string, unknown>);

  it('an Area Target Type KIA that leaves the LVT unburnt (IFT DR 5 -2 = 3 on the 8 column) is repeated at the Carrier with +2: 5 -1 +2 = 6 Shocks it; it survives Bogged into the next Player Turn', () => {
    const { engine, state } = attBed();
    const r = attFire(engine, state, [2, 3]);
    const hits = areaHits(r);
    expect(hits[0]).toMatchObject({ vehicle: 'lvt', column: 8, drm: -2, effect: 'kill' });
    expect(r.state.pieces['lvt']!.tags['wreck']).toBe(true);
    expect(r.state.pieces['lvt']!.tags['burning']).toBeUndefined();
    // The same IFT DR and hit location dice, the Carrier's own DRM (-1, all AF ≤ 4) and +2.
    expect(hits[1]).toMatchObject({ vehicle: 'v', column: 8, dr: hits[0]!['dr'], drm: 1, effect: 'shock' });
    expect(repeatOf(r)[0]).toMatchObject({ afv: 'v', nonOrdnance: true, drm: 2 });
    expect(repeatOf(r).some((x) => x['survived'])).toBe(true);
    expect(r.state.pieces['v']!.tags['wreck']).toBeUndefined();
    expect(r.state.pieces['v']!.tags['bog']).toBe('bogged');
    const s = playTo(engine, r.state, 'am', 'MPh');
    expect(s.pieces['v']!.tags['bog']).toBe('bogged');
    expect(s.pieces['v']!.tags['lvtCargo']).toBeUndefined();
  });

  it('an Area Target Type KIA that burns the LVT (IFT DR 4 -2 = 2) repeats nothing: the Carrier is lost with it', () => {
    const { engine, state } = attBed();
    const r = attFire(engine, state, [2, 2]);
    expect(r.state.pieces['lvt']!.tags['burning']).toBe(true);
    expect(areaHits(r)).toHaveLength(1);
    expect(r.state.pieces['v']?.loc.kind ?? 'eliminated').toBe('eliminated');
  });

  it('a non-ordnance destruction with no attack to repeat (here a bare wreck): the Carrier is destroyed with the LVT', () => {
    const { engine, state } = makeEngine({
      board: 'u', scenario: SCEN, modules: [...ASL, wrecker], counters: { ...CARGO_COUNTERS, 'am.carrier': CARRIER }, startPhase: 'MPh', dice: Array(20).fill(1),
      terrain: { uQ5: { terrain: 'open' } },
      pieces: [
        { id: 'lvt', def: 'am.LVT4', side: 'am', hex: 'uQ5', tags: { vca: 1, ce: true } },
        { id: 'v', def: 'am.carrier', side: 'am', aboard: 'lvt', tags: { vca: 1, lvtCargo: 'lvt' } },
        { id: 'far', def: 'ge.467', side: 'ge', hex: 'uGG10' },
      ] as PieceSpec[],
    });
    const r = act(engine, state, { type: 'test.wreck', id: 'lvt' } as never);
    expect(repeatOf(r)[0]).toMatchObject({ afv: 'v', notRepeated: true });
    expect(r.state.pieces['v']!.tags['wreck']).toBe(true);
    expect(r.state.pieces['v']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
  });

  // A Russian squad (MOL capability) and a Russian crew with a MOL-Projector behind the LVT4 (uP5, its rear), the LVT4 and its
  // Carrier here on the German side; and an A-T minefield ahead of it in uR5.
  const MOLP = { id: 'ru.MOLP', nationality: 'ru', kind: 'sw', type: 'MOLP', fp: 4, range: 4, pp: 2, x: 12, b: 11, repair: 1, removeOnRepair6: true, latw: { th: [10, 9, 8, 6, 4] } } as unknown as CounterDef;
  const RU_CREW = { id: 'ru.228c', nationality: 'ru', kind: 'crew', quality: 'E', fp: 2, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: true } as unknown as CounterDef;
  const ruBed = (carrier: CounterDef, dice: number[]) =>
    makeEngine({
      board: 'u',
      scenario: { date: 'June 1942', month: 6, firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }], ssr: [{ module: 'molotov', params: { side: 'ru' }, text: 'MOL capability (A22.6)' }] as never },
      modules: ASL,
      counters: { ...CARGO_COUNTERS, 'am.carrier': carrier, 'ru.MOLP': MOLP, 'ru.228c': RU_CREW },
      startPhase: 'PFPh',
      terrain: { uP5: { terrain: 'open' }, uQ5: { terrain: 'open' } },
      dice: [...dice, ...Array(60).fill(6)],
      pieces: [
        { id: 'lvt', def: 'am.LVT4', side: 'ge', hex: 'uQ5', tags: { vca: 1 } },
        { id: 'v', def: 'am.carrier', side: 'ge', aboard: 'lvt', tags: { vca: 1, lvtCargo: 'lvt' } },
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uP5' },
        { id: 'c', def: 'ru.228c', side: 'ru', hex: 'uP5' },
        { id: 'm', def: 'ru.MOLP', side: 'ru', heldBy: 'c' },
      ] as PieceSpec[],
    });
  const toKills = (r: { events: { type: string; payload: unknown }[] }) => r.events.filter((e) => e.type === 'sk3.toKill').map((e) => e.payload as Record<string, unknown>);

  // The LVT4 armored all round here, so that an A-T mine attacks it on the 36 column rather than eliminating it unarmored
  // (B28.52); the Carrier aboard (AF 0, Aerial AF 0) takes the same DR with +2.
  const mineBed = (atDice: [number, number]) =>
    makeEngine({
      board: 'u', scenario: SCEN, modules: ASL, extra: [fortPlacer], startPhase: 'MPh',
      counters: { ...CARGO_COUNTERS, 'am.LVT4': { ...(LVT4 as object), af: { hull: { front: 1, side: 1, rear: 1 }, turret: { front: 1, side: 1, rear: 1 } } } as unknown as CounterDef, 'am.carrier': OT_CARRIER },
      terrain: { uQ5: { terrain: 'open' }, uR5: { terrain: 'open' } },
      // The A-T dr 1 (≤ 2 factors: an attack), then the A-T DR.
      dice: [1, 1, 1, ...atDice, ...Array(60).fill(6)],
      pieces: [
        { id: 'lvt', def: 'am.LVT4', side: 'am', hex: 'uQ5', tags: { vca: 1 } },
        { id: 'v', def: 'am.carrier', side: 'am', aboard: 'lvt', tags: { vca: 1, lvtCargo: 'lvt' } },
        { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uGG1' },
      ] as PieceSpec[],
    });
  const intoMines = (atDice: [number, number]) => {
    const { engine, state } = mineBed(atDice);
    let s = act(engine, state, { type: 'test.fortPlace', fortSide: 'ge', counters: [{ kind: 'mines', hex: 'uR5', hidden: true, mines: { at: 2 } }] } as never).state;
    s = act(engine, s, { type: 'vmove.start', vehicle: 'lvt' } as never).state;
    const r = act(engine, s, { type: 'move.step', to: 'uR5' } as never);
    const hits = r.events.filter((e) => e.type === 'asl.mines.vehicle').map((e) => e.payload as Record<string, unknown>).filter((x) => x['kind'] === 'at');
    return { engine, r, hits };
  };

  it('an A-T mine attack that wrecks the LVT4 (3+4 = 7) is repeated at the Carrier with the same DR +2 (9): it is wrecked too', () => {
    const { r, hits } = intoMines([3, 4]);
    expect(hits).toEqual([expect.objectContaining({ vehicle: 'lvt', dr: [3, 4], drm: 0, effect: 'wreck' }), expect.objectContaining({ vehicle: 'v', dr: [3, 4], drm: 2, effect: 'wreck' })]);
    expect(repeatOf(r)[0]).toMatchObject({ afv: 'v', nonOrdnance: true, drm: 2 });
    expect(r.state.pieces['v']!.tags['wreck']).toBe(true);
  });

  it('repeated, 4+4 +2 = 10 does nothing: the Carrier survives Bogged in the minefield; next Player Turn it is still Bogged', () => {
    const { engine, r, hits } = intoMines([4, 4]);
    expect(hits).toEqual([expect.objectContaining({ vehicle: 'lvt', effect: 'wreck' }), expect.objectContaining({ vehicle: 'v', dr: [4, 4], drm: 2, effect: 'none' })]);
    expect(repeatOf(r).some((x) => x['survived'])).toBe(true);
    expect(r.state.pieces['v']!.loc).toMatchObject({ kind: 'hex', hex: 'uR5' });
    expect(r.state.pieces['v']!.tags['wreck']).toBeUndefined();
    expect(r.state.pieces['v']!.tags['bog']).toBe('bogged');
    const n = playTo(engine, r.state, 'am', 'MPh');
    expect(n.turn).toBe(2);
    expect(n.pieces['v']!.tags['bog']).toBe('bogged');
    expect(n.pieces['v']!.tags['lvtCargo']).toBeUndefined();
  });

  it('a MOL whose To Kill DR equals the LVT4\'s TK# 9 (6 +2 Open-Topped +1 rear) eliminates it unburnt (C7.5); repeated at the Open-Topped Carrier, 9 +2 = 11 > TK 9: it survives Bogged', () => {
    const { engine, state } = ruBed(OT_CARRIER, [1, 4, 5]);
    const r = act(engine, state, { type: 'fire', decl: { units: ['r'], sw: [], target: 'uQ5', mol: 'r', vsVehicle: 'lvt' } } as never);
    expect(toKills(r)).toEqual([expect.objectContaining({ target: 'lvt', ammo: 'MOL', finalTk: 9, dr: [4, 5], result: 'kill' }), expect.objectContaining({ target: 'v', ammo: 'MOL', finalTk: 9, dr: [4, 5], drm: 2, result: 'none' })]);
    expect(r.state.pieces['lvt']!.tags['burning']).toBeUndefined();
    expect(repeatOf(r)[0]).toMatchObject({ afv: 'v', nonOrdnance: true, drm: 2 });
    expect(r.state.pieces['v']!.tags['wreck']).toBeUndefined();
    expect(r.state.pieces['v']!.tags['bog']).toBe('bogged');
  });

  it('a MOL To Kill DR below the LVT4\'s TK# burns it: nothing is repeated, the Carrier is lost with it', () => {
    const { engine, state } = ruBed(OT_CARRIER, [1, 4, 4]);
    const r = act(engine, state, { type: 'fire', decl: { units: ['r'], sw: [], target: 'uQ5', mol: 'r', vsVehicle: 'lvt' } } as never);
    expect(r.state.pieces['lvt']!.tags['burning']).toBe(true);
    expect(toKills(r)).toHaveLength(1);
    expect(repeatOf(r).filter((x) => !x['notRepeated'])).toEqual([]);
  });

  it('a MOL-Projector hit (To Hit 1+2) that eliminates the LVT4 is repeated at the Carrier on its To Hit DR +2 and more: 3 +6 = 9 ≤ TH 9 hits, and its own MOL To Kill DR 2+2 destroys it', () => {
    const { engine, state } = ruBed(OT_CARRIER, [1, 2, 4, 4, 2, 2]);
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'm', target: 'uQ5', targetType: 'VTT' } } as never);
    expect(toKills(r).map((x) => [x['target'], x['ammo'], x['dr'], x['result']])).toEqual([['lvt', 'MOL', [4, 4], 'kill'], ['v', 'MOL', [2, 2], 'kill']]);
    expect(repeatOf(r)[0]).toMatchObject({ afv: 'v', weapon: 'm', original: 3, final: 9, th: 9, hit: true });
    expect(r.state.pieces['v']!.tags['wreck']).toBe(true);
  });

  it('repeated, the MOL-Projector\'s To Kill DR 4+5 misses the Carrier\'s TK#: it survives Bogged', () => {
    const { engine, state } = ruBed(OT_CARRIER, [1, 2, 4, 4, 4, 5]);
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'm', target: 'uQ5', targetType: 'VTT' } } as never);
    expect(toKills(r).map((x) => [x['target'], x['result']])).toEqual([['lvt', 'kill'], ['v', 'none']]);
    expect(repeatOf(r).some((x) => x['survived'])).toBe(true);
    expect(r.state.pieces['v']!.tags['wreck']).toBeUndefined();
    expect(r.state.pieces['v']!.tags['bog']).toBe('bogged');
  });
});
