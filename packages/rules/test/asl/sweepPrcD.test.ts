import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import {
  OBA_CONTACT_ACTION,
  applyVehicleEffect,
  aslCoreModules,
  aslObaModule,
  moveState,
  piecesModule,
  turnModule,
  type CounterDef,
  type ObaBatteryDef,
  type ScenarioDef,
} from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS as BASE, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Passengers and Riders (ASLRB D6.1-D6.9) where they meet other rules: a towing AFV's Riders (D6.2, C10.13), the boarding
 * MF of the D6.4 EX, a Rider's Survival DR (D6.9), a pinned or broken Rider (A7.821, D6.23, A10.5), what PRC may and may not
 * do aboard (A9.8, C1.2, C13.51), and the Carrier HS's quick dismount (D6.83).
 */

const testModule: RuleModule = {
  id: 'test.prcSweep',
  install(r) {
    r.action<Action & { vehicle: string }>({ type: 'test.wreck', decisionKinds: ['phase'], resolve: (ctx, a) => applyVehicleEffect(ctx, a.vehicle, 'wreck', 'test') });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, testModule];
const sides = (first: string, other = 'ru'): Partial<ScenarioDef> => ({
  date: 'June 1944',
  month: 6,
  firstSide: first,
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
    { side: other, name: other === 'ru' ? 'Russian' : 'British', nationality: other, elr: 3 },
  ],
});
const COUNTERS: Record<string, CounterDef> = {
  // The PzKw IVF2 with its Rider capability, its T# and its CS#.
  'ge.pzivf2': { ...BASE['ge.pzivf2']!, riders: 'class', tow: 7, cs: 7 } as CounterDef,
  'ru.T34M43': { ...BASE['ru.T34M43']!, riders: 'class' } as CounterDef,
  'ge.AT37L': { id: 'ge.AT37L', nationality: 'ge', kind: 'gun', type: 'AT', caliber: 37, barrel: 'L', rof: 3, m: 12, targetSize: 'small', mount: 'NT', qsu: true, gunshield: true, ammo: { he: true, ap: true }, repair: 1, removeOnRepair6: true } as CounterDef,
  'ge.opel': { id: 'ge.opel', nationality: 'ge', name: 'Opel 6700', kind: 'vehicle', tracked: false, movementType: 'truck', mp: 28, groundPressure: 'normal', unarmored: true, af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'normal', mg: {}, ceDrm: 0, crewMorale: 7, cvp: 0, pp: 21, tow: 7 } as CounterDef,
  'ru.MOLP': { id: 'ru.MOLP', nationality: 'ru', kind: 'sw', type: 'MOLP', fp: 4, range: 4, pp: 2, x: 12, b: 11, repair: 1, removeOnRepair6: true, latw: { th: [10, 9, 8, 6, 4] } } as CounterDef,
  'ge.Radio': { id: 'ge.Radio', nationality: 'ge', kind: 'sw', type: 'Radio', fp: 0, range: 0, pp: 1, repair: 1, removeOnRepair6: true, contact: { steps: [{ n: 8 }] } } as unknown as CounterDef,
};

type A = Record<string, unknown>;
const play = (engine: Engine, s0: GameState, ...as: A[]) => as.reduce((t, a) => act(engine, t, a as never).state, s0);
const why = (engine: Engine, s: GameState, a: A) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
/** The other side passes until `side` is asked again. */
const pass = (engine: Engine, s: GameState, side = 'ge') => {
  let t = s;
  for (let i = 0; i < 10 && engine.currentDecision(t) && engine.currentDecision(t)!.owner !== side; i++) t = play(engine, t, { type: 'defPass' });
  return t;
};
const step = (engine: Engine, s: GameState, a: A) => pass(engine, play(engine, s, a));
const endMove = (engine: Engine, s: GameState) => (moveState(engine.env(s)) ? step(engine, s, { type: 'move.end' }) : s);
const legalOf = (engine: Engine, s: GameState, type: string) => engine.legalActions(s, engine.currentDecision(s)!.owner).filter((a) => a.type === type) as unknown as A[];
const asRider = (s: GameState, units: string[], by: string): GameState => {
  const pieces = { ...s.pieces };
  for (const u of units) pieces[u] = { ...pieces[u]!, loc: { kind: 'aboard', by, as: 'rider' } };
  return { ...s, pieces };
};
const OPEN = { uQ3: { terrain: 'open' }, uQ4: { terrain: 'open' }, uQ5: { terrain: 'open' }, uQ6: { terrain: 'open' }, uQ7: { terrain: 'open' } };
const bed = (pieces: PieceSpec[], opts: { first?: string; phase?: string; other?: string; extra?: RuleModule[]; ssr?: ScenarioDef['ssr']; dice?: number[] } = {}) =>
  makeEngine({
    board: 'u',
    scenario: { ...sides(opts.first ?? 'ge', opts.other), ...(opts.ssr ? { ssr: opts.ssr } : {}) },
    modules: ASL,
    counters: COUNTERS,
    startPhase: opts.phase ?? 'MPh',
    seed: 'prcSweep',
    terrain: OPEN,
    pieces,
    ...(opts.extra ? { extra: opts.extra } : {}),
    ...(opts.dice ? { dice: opts.dice } : {}),
  });

describe('D6.2, C10.13: a towing AFV carries Riders', () => {
  const pieces: PieceSpec[] = [
    { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0 } },
    { id: 'gun', def: 'ge.AT37L', side: 'ge', aboard: 'tk', tags: { ca: 0, limbered: true, inTow: true } },
    { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' },
    { id: 'r', def: 'ru.447', side: 'ru', hex: 'uA1' },
  ];

  it('a squad mounts the Pz IV towing a Gun (towing cuts Passenger room, not Rider room); it moves, stops, and they unload; next Player Turn both move', () => {
    const { engine, state } = bed(pieces);
    let s = play(engine, state, { type: 'move.start', units: ['g'] });
    expect(why(engine, s, { type: 'move.ride', vehicle: 'tk' })).toBeNull();
    s = endMove(engine, step(engine, s, { type: 'move.ride', vehicle: 'tk' }));
    expect(s.pieces['g']!.loc).toEqual({ kind: 'aboard', by: 'tk', as: 'rider' });
    s = step(engine, s, { type: 'vmove.start', vehicle: 'tk' });
    s = step(engine, s, { type: 'move.step', to: 'uQ4' });
    expect(s.pieces['tk']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ4' });
    expect(s.pieces['gun']!.loc).toEqual({ kind: 'aboard', by: 'tk' });
    expect(s.pieces['g']!.loc).toEqual({ kind: 'aboard', by: 'tk', as: 'rider' });
    s = step(engine, s, { type: 'vmove.stop' });
    expect(why(engine, s, { type: 'pass.unload', vehicle: 'tk', units: ['g'] })).toBeNull();
    s = step(engine, s, { type: 'pass.unload', vehicle: 'tk', units: ['g'] });
    expect(s.pieces['g']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ4' });
    expect(s.pieces['gun']!.tags['inTow']).toBe(true);
    s = step(engine, s, { type: 'vmove.end' });
    s = endMove(engine, s);
    s = playTo(engine, s, 'ge', 'MPh');
    expect([s.attacker, s.turn]).toEqual(['ge', 2]);
    expect(s.pieces['g']!.tags['unloadedFrom']).toBeUndefined();
    expect(why(engine, s, { type: 'move.start', units: ['g'] })).toBeNull();
    expect(why(engine, s, { type: 'vmove.start', vehicle: 'tk' })).toBeNull();
    expect(s.pieces['gun']!.loc).toEqual({ kind: 'aboard', by: 'tk' });
  });
});

describe('D6.4 EX: a squad with five PP boards with an 8-0 (A4.12, A4.42)', () => {
  const pieces = (leader: boolean, from = 'uQ4'): PieceSpec[] => [
    { id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 0 } },
    { id: 'g', def: 'ge.467', side: 'ge', hex: from },
    { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' },
    { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g' },
    ...(leader ? [{ id: 'l', def: 'ge.L80', side: 'ge', hex: from } as PieceSpec] : []),
    { id: 'r', def: 'ru.447', side: 'ru', hex: 'uA1' },
  ];
  const board = (leader: boolean, path: string[], from = 'uQ4') => {
    const { engine, state } = bed(pieces(leader, from));
    let s = play(engine, state, { type: 'move.start', units: leader ? ['g', 'l'] : ['g'] });
    for (const to of path) s = step(engine, s, { type: 'move.step', to });
    return { engine, s };
  };
  const boardMp = (engine: Engine, s0: GameState) => {
    const s = endMove(engine, step(engine, s0, { type: 'move.board', vehicle: 'tr' }));
    expect(s.pieces['g']!.loc).toEqual({ kind: 'aboard', by: 'tr' });
    return s.pieces['tr']!.tags['boardMp'];
  };

  it('alone it has two MF: one Open Ground hex and the boarding spend both, leaving the truck nothing', () => {
    const { engine, s } = board(false, ['uQ5']);
    expect(boardMp(engine, s)).toBe(0);
  });

  it('with an 8-0 carrying nothing (his IPC added to the squad\'s) it has three: the truck keeps one-fourth of its 28 MP', () => {
    const { engine, s } = board(true, ['uQ5']);
    expect(boardMp(engine, s)).toBe(7);
  });

  it('the leader\'s MF bonus never counts toward the boarding: after two Open Ground hexes the squad boards with none left, after three it may not board', () => {
    const two = board(true, ['uQ4', 'uQ5'], 'uQ3');
    expect(boardMp(two.engine, two.s)).toBe(0);
    const three = board(true, ['uQ3', 'uQ4', 'uQ5'], 'uQ2');
    expect(why(three.engine, three.s, { type: 'move.board', vehicle: 'tr' })).toMatch(/no MF left to board .*no leader MF bonus, A4.12/);
  });
});

describe('D6.9: a Rider\'s Survival DR', () => {
  it('a Pz IV (CS 7) destroyed without burning: each Rider rolls Survival; a survivor is beneath the wreck and moves next Player Turn', () => {
    const { engine, state } = bed(
      [
        { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0 } },
        { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' },
        { id: 'l', def: 'ge.L91', side: 'ge', hex: 'uQ5' },
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uA1' },
      ],
      { first: 'ru', phase: 'PFPh' },
    );
    const s0 = asRider(state, ['g', 'l'], 'tk');
    // One Survival DR of 6 (≤ 7: survives) and one of 12 (eliminated), whichever Rider rolls first.
    engine.forceDice(3, 3, 6, 6);
    const r = act(engine, s0, { type: 'test.wreck', vehicle: 'tk' } as never);
    expect(r.state.pieces['tk']!.tags['wreck']).toBe(true);
    const rolls = r.events.filter((e) => e.type === 'asl.passengers.survival').map((e) => e.payload as { unit: string; cs: number; dr: number[]; survived: boolean });
    expect(rolls.map((x) => x.unit).sort()).toEqual(['g', 'l']);
    expect(rolls.every((x) => x.cs === 7 && x.survived === x.dr[0]! + x.dr[1]! <= 7)).toBe(true);
    const survivor = rolls.find((x) => x.survived)!.unit;
    const lost = rolls.find((x) => !x.survived)!.unit;
    expect(r.state.pieces[lost]!.loc.kind).toBe('eliminated');
    expect(r.state.pieces[survivor]!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    // D6.9: "A Rider who must check for Survival does not have to Bail Out".
    expect(r.events.some((e) => e.type === 'asl.riders.bailOut')).toBe(false);
    const next = playTo(engine, r.state, 'ge', 'MPh');
    expect(next.pieces[survivor]!.tags['bailedOut']).toBeUndefined();
    expect(why(engine, next, { type: 'move.start', units: [survivor] })).toBeNull();
  });
});

describe('A7.821, D6.23, A10.5: a pinned or broken Rider', () => {
  const fireBed = () => {
    const { engine, state } = bed(
      [
        { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'uQ5', tags: { vca: 3, ca: 3 } },
        { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' },
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uQ7' },
        { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uQ7' },
      ],
      { first: 'ru', phase: 'PFPh' },
    );
    return { engine, s: asRider(state, ['g'], 'tk') };
  };
  const fire8 = (engine: Engine, s: GameState, dice: number[]) => {
    engine.forceDice(...dice);
    return act(engine, s, { type: 'fire', decl: { units: ['r1', 'r2'], sw: [], target: 'uQ5' } } as never);
  };

  it('a Rider pinned by a PTC Bails Out: beneath the AFV, pinned, not broken; next Player Turn it moves', () => {
    const { engine, s } = fireBed();
    // 8 FP, DR 9: a PTC. The PTC DR 12 fails: pinned. The Bail Out NMC on 2,2 holds.
    const r = fire8(engine, s, [4, 5, 6, 6, 2, 2]);
    expect(r.events.some((e) => e.type === 'asl.riders.bailOut')).toBe(true);
    expect(r.state.pieces['g']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    expect(r.state.pieces['g']!.tags['pinned']).toBe(true);
    expect(r.state.pieces['g']!.tags['broken']).toBeUndefined();
    const next = playTo(engine, r.state, 'ge', 'MPh');
    expect(next.pieces['g']!.tags['pinned']).toBeUndefined();
    expect(next.pieces['g']!.tags['riderBailOut']).toBeUndefined();
    expect(why(engine, next, { type: 'move.start', units: ['g'] })).toBeNull();
  });

  it('a Rider broken and Bailed Out in the enemy\'s LOS in Open Ground must rout in that Player Turn\'s RtPh', () => {
    const { engine, s } = fireBed();
    // 1MC on 5,5 fails: broken; it Bails Out beneath the AFV (NMC 2,2 holds).
    const r = fire8(engine, s, [3, 4, 5, 5, 2, 2]);
    expect(r.state.pieces['g']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    let t = playTo(engine, r.state, 'ru', 'RtPh');
    for (let i = 0; i < 10 && engine.currentDecision(t)!.owner !== 'ge'; i++) t = play(engine, t, legalOf(engine, t, 'rout.volBreakDone')[0] ?? legalOf(engine, t, 'endPhase')[0] ?? legalOf(engine, t, 'defPass')[0]!);
    expect(t.phase).toBe('RtPh');
    const routs = legalOf(engine, t, 'rout.step').filter((a) => a['unit'] === 'g');
    expect(routs.length).toBeGreaterThan(0);
    t = play(engine, t, routs[0]!);
    expect(t.pieces['g']!.loc).toMatchObject({ kind: 'hex' });
    expect((t.pieces['g']!.loc as { hex: string }).hex).not.toBe('uQ5');
  });
});

describe('A9.8 (Q&A to A9.8 & D6.1): a Passenger neither dismantles nor assembles a SW aboard', () => {
  it('the squad with a MMG aboard the truck is not offered the conversion; out of the truck it may dismantle it', () => {
    const pieces = (aboard: boolean): PieceSpec[] => [
      { id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 0 } },
      { id: 'g', def: 'ge.467', side: 'ge', ...(aboard ? { aboard: 'tr' } : { hex: 'uQ5' }) },
      { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' },
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'uA1' },
    ];
    const out = bed(pieces(false), { phase: 'PFPh' });
    expect(why(out.engine, out.state, { type: 'dm.dismantle', sw: 'mmg' })).toBeNull();
    const inside = bed(pieces(true), { phase: 'PFPh' });
    expect(legalOf(inside.engine, inside.state, 'dm.dismantle')).toEqual([]);
  });
});

describe('C1.2: a Rider may not attempt Radio Contact', () => {
  const BATTERY: ObaBatteryDef[] = [{ id: 'ge-105', side: 'ge', caliber: 105, radio: 'ge.Radio' }];
  const ssr = [{ module: 'oba', params: { batteries: BATTERY } as unknown as Record<string, unknown>, text: '' }];
  const pieces = (rider: boolean): PieceSpec[] => [
    { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0 } },
    { id: 'L', def: 'ge.L91', side: 'ge', hex: 'uQ5' },
    { id: 'radio', def: 'ge.Radio', side: 'ge', heldBy: 'L' },
    { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9' },
  ];
  const game = (rider: boolean) => {
    const { engine, state } = bed(pieces(rider), { phase: 'PFPh', extra: [aslObaModule], ssr });
    return { engine, s: rider ? asRider(state, ['L'], 'tk') : state };
  };

  it('the 9-1 with the radio on the hex is offered Contact; mounted as a Rider he is not, with the reason', () => {
    const off = game(false);
    expect(legalOf(off.engine, off.s, OBA_CONTACT_ACTION).map((a) => a['battery'])).toEqual(['ge-105']);
    const on = game(true);
    expect(on.s.pieces['radio']!.loc).toEqual({ kind: 'held', by: 'L' });
    expect(legalOf(on.engine, on.s, OBA_CONTACT_ACTION)).toEqual([]);
    expect(why(on.engine, on.s, { type: OBA_CONTACT_ACTION, battery: 'ge-105' })).toMatch(/A Rider may not attempt Radio Contact \(ASLRB C1.2\)/);
  });
});

describe('C13.51: a MOL-Projector is carried by PRC but not fired by them', () => {
  it('a Russian squad with a MOL-P mounts a T-34 as a Rider; aboard, the projector may not fire; on the hex, it may', () => {
    const pieces: PieceSpec[] = [
      { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'uQ5', tags: { vca: 0, ca: 0 } },
      { id: 'c', def: 'ru.447', side: 'ru', hex: 'uQ5' },
      { id: 'm', def: 'ru.MOLP', side: 'ru', heldBy: 'c' },
      { id: 'e', def: 'ge.467', side: 'ge', hex: 'uQ3' },
    ];
    const mph = bed(pieces, { first: 'ru' });
    let s = play(mph.engine, mph.state, { type: 'move.start', units: ['c'] });
    expect(why(mph.engine, s, { type: 'move.ride', vehicle: 't34' })).toBeNull();
    s = endMove(mph.engine, pass(mph.engine, play(mph.engine, s, { type: 'move.ride', vehicle: 't34' }), 'ru'));
    expect(s.pieces['c']!.loc).toEqual({ kind: 'aboard', by: 't34', as: 'rider' });
    expect(s.pieces['m']!.loc).toEqual({ kind: 'held', by: 'c' });

    const pf = bed(pieces, { first: 'ru', phase: 'PFPh' });
    const shot = { weapon: 'm', target: 'uQ3', targetType: 'ITT' };
    const illegal = (st: GameState) => pf.engine.env(st).query('ordnance.illegal', { shot, mode: 'prep', side: 'ru' } as never, null);
    expect(illegal(pf.state)).toBeNull();
    expect(illegal(asRider(pf.state, ['c'], 't34'))).toMatch(/may not be fired by Passengers or Riders, though they may carry it \(ASLRB C13.51\)/);
  });
});
