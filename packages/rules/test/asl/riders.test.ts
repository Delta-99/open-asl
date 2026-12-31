import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { afvRidersOf, aslCoreModules, moveState, passengersOf, piecesModule, prcOf, redactState, rideIllegal, turnModule, type CounterDef, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS as BASE, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Riders (ASLRB D6.2-D6.24): mounting an AFV, the date, class and capacity limits, the terrain and turret that make them
 * Bail Out, unloading, Survival, and Bail Out itself.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const sides = (date: string, first = 'ge'): Partial<ScenarioDef> => ({ date, firstSide: first, sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] });
const COUNTERS: Record<string, CounterDef> = {
  'ge.pzivf2': { ...BASE['ge.pzivf2']!, riders: 'class' } as CounterDef,
  'ru.T34M43': { ...BASE['ru.T34M43']!, riders: 'class' } as CounterDef,
  'ge.spw2511': { ...BASE['ge.spw2511']!, riders: 'smcOnly' } as CounterDef,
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
/** The DEFENDER (or whoever is asked) passes until the German mover is asked again. */
const pass = (engine: Engine, s: GameState, other = 'ru') => {
  let t = s;
  for (let i = 0; i < 8 && engine.currentDecision(t)?.owner === other; i++) t = play(engine, t, { type: 'defPass' });
  return t;
};
const step = (engine: Engine, s: GameState, a: A) => pass(engine, play(engine, s, a));
const endMove = (engine: Engine, s: GameState) => (moveState(engine.env(s)) ? step(engine, s, { type: 'move.end' }) : s);

const setup = (opts: { date?: string; first?: string; phase?: string; pieces?: PieceSpec[]; terrain?: Record<string, { terrain: string }>; roads?: [string, string][]; dice?: number[]; seed?: string } = {}) =>
  makeEngine({
    board: 'u',
    scenario: sides(opts.date ?? 'June 1944', opts.first ?? 'ge'),
    modules: ASL,
    counters: COUNTERS,
    startPhase: opts.phase ?? 'MPh',
    seed: opts.seed ?? 'riders',
    terrain: { uQ5: { terrain: 'open' }, uQ4: { terrain: 'open' }, uQ6: { terrain: 'open' }, ...opts.terrain },
    ...(opts.roads ? { roadHexsides: opts.roads } : {}),
    ...(opts.dice ? { dice: opts.dice } : {}),
    pieces: opts.pieces ?? [
      { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0 } },
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uQ5' },
      { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uQ5' },
      { id: 'l', def: 'ge.L91', side: 'ge', hex: 'uQ5' },
      { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g1' },
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9' },
    ],
  });

/** A German stack that has mounted the PzIVF2 in uQ5. */
const mounted = (units: string[], opts: Parameters<typeof setup>[0] = {}) => {
  const { engine, state } = setup(opts);
  let s = play(engine, state, { type: 'move.start', units });
  s = step(engine, s, { type: 'move.ride', vehicle: 'tk' });
  s = endMove(engine, s);
  return { engine, s };
};

describe('D6.2, D6.4: mounting an AFV as Riders', () => {
  it('a squad rides a PzIVF2 for one MF: it is aboard as a Rider, not a Passenger; the AFV keeps ¼ of its MP per MF left', () => {
    const { engine, s } = mounted(['g2']);
    expect(s.pieces['g2']!.loc).toEqual({ kind: 'aboard', by: 'tk', as: 'rider' });
    expect(afvRidersOf(engine.env(s), 'tk').map((p) => p.id)).toEqual(['g2']);
    expect(passengersOf(engine.env(s), 'tk')).toEqual([]);
    expect(prcOf(engine.env(s), 'tk').map((p) => p.id)).toEqual(['g2']);
    // 4 MF, 1 spent: 14 × 3/4 = 10.5 → 11.
    expect(s.pieces['tk']!.tags['boardMp']).toBe(11);
  });

  it('a truck is never offered "Ride": Riders ride only on the outside of an AFV', () => {
    const { engine, state } = setup({ pieces: [{ id: 'tr', def: 'ge.truck', side: 'ge', hex: 'uQ5', tags: { vca: 0 } }, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uQ5' }] });
    const s = play(engine, state, { type: 'move.start', units: ['g1'] });
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.ride')).toBe(false);
    expect(rideIllegal(engine.env(s), 'tr')).toMatch(/outside of an AFV/);
  });

  it('1942: only the Russians may use AFV Riders; before 1942 nobody', () => {
    const ge42 = setup({ date: 'August 1942' });
    const s = play(ge42.engine, ge42.state, { type: 'move.start', units: ['g2'] });
    expect(why(ge42.engine, s, { type: 'move.ride', vehicle: 'tk' })).toMatch(/only by the Russians/);
    const ru42 = setup({ date: 'August 1942', first: 'ru', pieces: [{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'uQ5', tags: { vca: 0, ca: 0 } }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uQ5' }] });
    const t = play(ru42.engine, ru42.state, { type: 'move.start', units: ['r1'] });
    expect(why(ru42.engine, t, { type: 'move.ride', vehicle: 't34' })).toBeNull();
    const ru41 = setup({ date: 'November 1941', first: 'ru', pieces: [{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'uQ5', tags: { vca: 0, ca: 0 } }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uQ5' }] });
    const u = play(ru41.engine, ru41.state, { type: 'move.start', units: ['r1'] });
    expect(why(ru41.engine, u, { type: 'move.ride', vehicle: 't34' })).toMatch(/before 1942/);
  });

  it('Rider capacity is 14 PP: two squads (20 PP) may not both ride', () => {
    const { engine, state } = setup();
    const s = play(engine, state, { type: 'move.start', units: ['g1', 'g2'] });
    expect(why(engine, s, { type: 'move.ride', vehicle: 'tk' })).toMatch(/Not enough Rider room: 21 PP to mount, 14 of 14 PP free/);
  });

  it('a vehicle outside the Rider classes carries one SMC and the two PP he possesses as a Rider, no MMC', () => {
    const pieces: PieceSpec[] = [
      { id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'uQ5', tags: { vca: 0 } },
      { id: 'l', def: 'ge.L91', side: 'ge', hex: 'uQ5' },
      { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'l' },
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uQ5' },
    ];
    const { engine, state } = setup({ pieces });
    let s = play(engine, state, { type: 'move.start', units: ['g1'] });
    expect(why(engine, s, { type: 'move.ride', vehicle: 'ht' })).toMatch(/only one SMC/);
    s = play(engine, state, { type: 'move.start', units: ['l'] });
    expect(why(engine, s, { type: 'move.ride', vehicle: 'ht' })).toBeNull();
    s = endMove(engine, step(engine, s, { type: 'move.ride', vehicle: 'ht' }));
    expect(s.pieces['l']!.loc).toEqual({ kind: 'aboard', by: 'ht', as: 'rider' });
  });

  it('B13.43: no Riders mount an AFV in a woods hex off the road', () => {
    const { engine, state } = setup({ terrain: { uQ5: { terrain: 'woods' } } });
    const s = play(engine, state, { type: 'move.start', units: ['g2'] });
    expect(why(engine, s, { type: 'move.ride', vehicle: 'tk' })).toMatch(/woods hex/);
  });
});

describe('D6.5, D6.9: Riders unload and roll Survival as Passengers do', () => {
  it('next Player Turn the Riders are still aboard; they unload in the MPh for a quarter of the AFV\'s MP', () => {
    const { engine, s: s0 } = mounted(['g2']);
    // Through the German turn and the Russian one, back to the German MPh.
    let s = playTo(engine, s0, 'ge', 'MPh');
    expect([s.phase, s.attacker, s.turn]).toEqual(['MPh', 'ge', 2]);
    expect(s.pieces['g2']!.loc).toEqual({ kind: 'aboard', by: 'tk', as: 'rider' });
    s = step(engine, s, { type: 'vmove.begin', vehicle: 'tk' });
    expect(why(engine, s, { type: 'pass.unload', vehicle: 'tk', units: ['g2'] })).toBeNull();
    s = step(engine, s, { type: 'pass.unload', vehicle: 'tk', units: ['g2'] });
    expect(s.pieces['g2']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
  });
});

describe('D6.21: terrain and turret make Riders Bail Out', () => {
  const pieces: PieceSpec[] = [
    { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0 } },
    { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uQ5' },
    { id: 'r', def: 'ru.447', side: 'ru', hex: 'uA1' },
  ];
  const aboard = (opts: Parameters<typeof setup>[0]) => {
    const { engine, state } = setup({ ...opts, pieces });
    const s: GameState = { ...state, pieces: { ...state.pieces, g2: { ...state.pieces['g2']!, loc: { kind: 'aboard', by: 'tk', as: 'rider' } } } };
    return { engine, s };
  };

  it('an AFV entering woods sheds its Riders in the hex it leaves: NMC, marked Prep Fire, moved', () => {
    const { engine, s: s0 } = aboard({ terrain: { uQ4: { terrain: 'woods' } } });
    let s = step(engine, s0, { type: 'vmove.start', vehicle: 'tk' });
    engine.forceDice(2, 2);
    s = pass(engine, play(engine, s, { type: 'move.step', to: 'uQ4' }));
    expect(s.pieces['g2']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    expect(s.pieces['g2']!.tags['fire']).toBe('prep');
    expect(s.pieces['g2']!.tags['moved']).toBe(true);
    expect(s.pieces['g2']!.tags['riderBailOut']).toBeDefined();
  });

  it('the Bailed Out squad and the AFV move and fire next Player Turn; riderBailOut and riderTca are gone', () => {
    const { engine, s: s0 } = aboard({ terrain: { uQ4: { terrain: 'woods' } } });
    let s = step(engine, s0, { type: 'vmove.start', vehicle: 'tk' });
    engine.forceDice(2, 2);
    s = pass(engine, play(engine, s, { type: 'move.step', to: 'uQ4' }));
    s = step(engine, s, { type: 'vmove.stop' });
    s = step(engine, s, { type: 'vmove.end' });
    expect(s.pieces['tk']!.tags['riderTca']).toBeUndefined();
    s = playTo(engine, s, 'ge', 'PFPh');
    expect([s.attacker, s.turn]).toEqual(['ge', 2]);
    expect(s.pieces['g2']!.tags['riderBailOut']).toBeUndefined();
    expect(s.pieces['g2']!.tags['fire']).toBeUndefined();
    expect(why(engine, s, { type: 'fire', decl: { units: ['g2'], sw: [], target: 'uQ8' } })).toBeNull();
    s = playTo(engine, s, 'ge', 'MPh');
    expect(why(engine, s, { type: 'move.start', units: ['g2'] })).toBeNull();
    expect(why(engine, s, { type: 'vmove.start', vehicle: 'tk' })).toBeNull();
  });

  it('along a road hexside into a woods-road hex they stay aboard', () => {
    const { engine, s: s0 } = aboard({ terrain: { uQ4: { terrain: 'woods' } }, roads: [['uQ5', 'uQ4']] });
    let s = step(engine, s0, { type: 'vmove.start', vehicle: 'tk' });
    s = step(engine, s, { type: 'move.step', to: 'uQ4' });
    expect(s.pieces['g2']!.loc).toEqual({ kind: 'aboard', by: 'tk', as: 'rider' });
  });

  it('a turret turned against the hull makes them Bail Out; a hull turn with the turret going along does not', () => {
    const { engine, s: s0 } = aboard({});
    let s = step(engine, s0, { type: 'vmove.start', vehicle: 'tk' });
    // The first action records the turret's offset.
    s = step(engine, s, { type: 'move.step', to: 'uQ4' });
    expect(s.pieces['g2']!.loc.kind).toBe('aboard');
    engine.forceDice(2, 2);
    s = pass(engine, play(engine, s, { type: 'vmove.turret', tca: 2 }));
    expect(s.pieces['g2']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ4' });
  });
});

describe('D6.24: Bail Out', () => {
  it('a broken Rider\'s SW is eliminated; an unbroken one\'s is checked: dr 4-6 malfunctions it', () => {
    const pieces: PieceSpec[] = [
      { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0 } },
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uQ5' },
      { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g1' },
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'uA1' },
    ];
    const { engine, state } = setup({ pieces, terrain: { uQ4: { terrain: 'woods' } } });
    const s0: GameState = { ...state, pieces: { ...state.pieces, g1: { ...state.pieces['g1']!, loc: { kind: 'aboard', by: 'tk', as: 'rider' } } } };
    let s = step(engine, s0, { type: 'vmove.start', vehicle: 'tk' });
    // NMC passed on 2,2; the LMG's dr 5 malfunctions it.
    engine.forceDice(2, 2, 5);
    s = pass(engine, play(engine, s, { type: 'move.step', to: 'uQ4' }));
    expect(s.pieces['lmg']!.loc).toEqual({ kind: 'held', by: 'g1' });
    expect(s.pieces['lmg']!.tags['malf']).toBe(true);
  });
});

describe('Riders out of the enemy\'s sight', () => {
  it('a hidden tank\'s Riders are hidden with it: the Russian view is the same with or without them', () => {
    const view = (aboard: boolean) => {
      const { engine, state } = setup();
      const pieces: GameState['pieces'] = { ...state.pieces, tk: { ...state.pieces['tk']!, tags: { ...state.pieces['tk']!.tags, hip: true } } };
      if (aboard) pieces['g2'] = { ...pieces['g2']!, loc: { kind: 'aboard', by: 'tk', as: 'rider' } };
      else delete pieces['g2'];
      return redactState(engine, { ...state, pieces }, 'ru').pieces;
    };
    const a = view(true);
    const b = view(false);
    expect(a['g2']).toBeUndefined();
    expect(Object.keys(a).sort()).toEqual(Object.keys(b).sort());
  });
});
