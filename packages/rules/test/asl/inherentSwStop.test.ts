import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, VehicleDef } from '../../src';
import { aslCoreModules, CARRIED_MALF, inherentSwKillsOnFive, piecesModule, turnModule, vehicleMgDefs } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { T3 } from '../../src/sk3/status';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * ASLRB D2.6: a vehicle "cannot voluntarily stop or end its MPh in Motion in an enemy AFV's hex unless it is, at the moment
 * of entry and position of entry into that hex, capable of destroying or shocking the AFV with an original TK or IFT DR of
 * 5". Q&A to D2.6 & D6.1-.2: "Can a vehicle whose MA cannot comply with D2.6, stop in an enemy AFV's hex if the vehicle's
 * Inherent crew has access to an inherent SW of the vehicle and that SW can comply with D2.6? A Passenger has a SW and that
 * SW can comply ...? A Rider ...? A. Yes. No. No."
 *
 * An American M3A1 halftrack (U.S. Vehicle Note Z: an inherent BAZ; its MA a 3 FP AAMG that cannot harm the PzKpfw IVH)
 * drives from uQ5 into the hex uQ7 of the PzKpfw facing it. The BAZ 44's HEAT TK# 16 against the AF 8 front leaves a Final TK# of 8: a DR of
 * 5 destroys it, so the halftrack may stop there. Removed, malfunctioned, or with no PP of room for it, the BAZ does not count.
 */
const M3A1: VehicleDef = {
  id: 'am.M3A1ht', nationality: 'am', name: 'M3A1 Halftrack', kind: 'vehicle', tracked: false, movementType: 'halftrack', pp: 15, tow: 7, mp: 16, groundPressure: 'normal',
  af: { hull: { front: 1, side: 1, rear: 1 }, turret: { front: 1, side: 1, rear: 1 } }, turret: 'NT', targetSize: 'small', mg: { aamg: 3 }, maMg: { mg: 'aamg', rof: 1 }, cs: 5, openTopped: true, ceDrm: 2, crewMorale: 8, cvp: 0,
  carriedSw: [{ kind: 'BAZ' }],
};
const PZ: VehicleDef = {
  id: 'ge.pz4h', nationality: 'ge', name: 'PzKpfw IVH', kind: 'vehicle', tracked: true, mp: 12, groundPressure: 'normal', af: { hull: { front: 8, side: 3, rear: 3 }, turret: { front: 8, side: 4, rear: 4 } },
  turret: 'ST', targetSize: 'normal', ma: { type: 'AT', caliber: 75, barrel: 'LL', rof: 1, ammo: { he: true, ap: true } }, mg: { bmg: 2, cmg: 3 }, ceDrm: 2, crewMorale: 8, cvp: 0,
};
const counters: Record<string, CounterDef> = {
  'am.M3A1ht': M3A1 as CounterDef,
  'ge.pz4h': PZ as CounterDef,
  ...Object.fromEntries([M3A1, PZ].flatMap((d) => vehicleMgDefs(d)).map((d) => [d.id, d as CounterDef])),
  'am.BAZ44': { id: 'am.BAZ44', nationality: 'am', kind: 'sw', type: 'BAZ', fp: 8, range: 4, pp: 1, x: 11, latw: { th: [11, 9, 8, 7, 4], tk: 16 } } as CounterDef,
  'am.666': { id: 'am.666', nationality: 'am', kind: 'squad', quality: '1', fp: 6, range: 6, morale: 6, brokenMorale: 6, selfRally: false, assaultFire: true, smoke: 1, elrExempt: false } as CounterDef,
};
const AM_GE = { firstSide: 'am', date: 'Normandy, 10 July 1944', month: 7, sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];

function setup(opts: { vtags?: Record<string, unknown>; modules?: RuleModule[]; fill?: boolean } = {}) {
  const pieces: PieceSpec[] = [
    { id: 'v', def: 'am.M3A1ht', side: 'am', hex: 'uQ5', tags: { vca: 3, ce: true, ...(opts.vtags ?? {}) } as never },
    { id: 'p0', def: 'am.666', side: 'am', aboard: 'v' },
    { id: 't', def: 'ge.pz4h', side: 'ge', hex: 'uQ7', tags: { vca: 0, ca: 0 } },
  ];
  const g = makeEngine({ board: 'u', scenario: AM_GE, modules: opts.modules ?? ASL, counters, startPhase: 'MPh', seed: 'stop', pieces, dice: Array(600).fill(4) });
  let state = g.state;
  // Five 1 PP SW lying aboard with the squad's 10 PP fill its 15 PP: no room for the BAZ to take counter form.
  if (opts.fill) state = { ...state, pieces: { ...state.pieces, ...Object.fromEntries(Array.from({ length: 5 }, (_, i) => [`w${i}`, { id: `w${i}`, defId: 'ge.LMG', side: 'am', loc: { kind: 'aboard', by: 'v' }, tags: {} }])) } } as GameState;
  return { engine: g.engine, state };
}
const passDff = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' } as never).state;
  return s;
};
const play = (engine: Engine, state: GameState, ...actions: (Omit<Action, 'decisionId' | 'side'> & { side?: string })[]) => {
  let s = state;
  for (const a of actions) s = passDff(engine, act(engine, s, a).state);
  return s;
};
const intoTheHex = (engine: Engine, state: GameState) => play(engine, state, { type: 'vmove.start', vehicle: 'v' }, { type: 'move.step', to: 'uQ6' }, { type: 'move.step', to: 'uQ7' });
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => engine.validate(s, { ...a, side: 'am', decisionId: engine.currentDecision(s)!.id } as never);
const offered = (engine: Engine, s: GameState, type: string) => engine.legalActions(s, 'am').some((a) => a.type === type);

describe('D2.6 (Q&A to D2.6 & D6.1-.2): the Inherent crew\'s inherent SW makes the stop in an enemy AFV\'s hex', () => {
  it('the M3A1 whose AAMG cannot comply may stop in the PzKpfw\'s hex on its BAZ: offered and accepted', () => {
    const { engine, state } = setup();
    const s = intoTheHex(engine, state);
    expect(s.pieces['v']!.loc).toEqual({ kind: 'hex', hex: 'uQ7' });
    expect(inherentSwKillsOnFive(engine.env(s), s.pieces['v']!, s.pieces['t']!, 'uQ6')).toBe(true);
    expect(check(engine, s, { type: 'vmove.stop' })).toBeNull();
    expect(offered(engine, s, 'vmove.stop')).toBe(true);
  });

  it('with the BAZ Removed, malfunctioned, or no unused PP for it to take counter form, it may not stop there', () => {
    for (const opts of [{ vtags: { carriedRemoved: 'BAZ' } }, { vtags: { [CARRIED_MALF]: true } }, { fill: true }]) {
      const { engine, state } = setup(opts);
      const s = intoTheHex(engine, state);
      expect(s.pieces['v']!.loc).toEqual({ kind: 'hex', hex: 'uQ7' });
      expect(check(engine, s, { type: 'vmove.stop' })).toMatch(/enemy AFV's hex/);
      expect(offered(engine, s, 'vmove.stop')).toBe(false);
    }
  });

  it('a Passenger\'s own BAZ does not count (Q&A: "No")', () => {
    const { engine, state } = setup({ vtags: { carriedRemoved: 'BAZ' } });
    const s0 = { ...state, pieces: { ...state.pieces, b: { id: 'b', defId: 'am.BAZ44', side: 'am', loc: { kind: 'held', by: 'p0' }, tags: {} } } } as GameState;
    const s = intoTheHex(engine, s0);
    expect(check(engine, s, { type: 'vmove.stop' })).toMatch(/enemy AFV's hex/);
  });

  it('the Starter Kit is unchanged: only the MA counts', () => {
    const { engine, state } = setup({ modules: SK });
    const s = intoTheHex(engine, state);
    expect(check(engine, s, { type: 'vmove.stop' })).toMatch(/enemy AFV's hex/);
  });

  it('stopped there, it plays on into the next Player Turn: no Motion, it moves again, and the BAZ takes counter form', () => {
    const { engine, state } = setup();
    let s = intoTheHex(engine, state);
    s = play(engine, s, { type: 'vmove.stop' });
    s = play(engine, s, { type: 'vmove.end' });
    expect(s.pieces['v']!.loc).toEqual({ kind: 'hex', hex: 'uQ7' });
    expect(s.pieces['v']!.tags[T3.motion]).toBeUndefined();
    s = playTo(engine, s, 'am', 'PFPh', (st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    expect(s.turn).toBeGreaterThan(state.turn);
    expect(engine.legalActions(s, 'am').some((a) => a.type === 'inherentSw.form' && a['vehicle'] === 'v')).toBe(true);
    s = playTo(engine, s, 'am', 'MPh', (st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    expect(engine.legalActions(s, 'am').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'v')).toBe(true);
  });
});
