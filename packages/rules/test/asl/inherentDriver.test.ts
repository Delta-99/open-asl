import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, applyVehicleEffect, crewMoraleOf, isUnarmedVehicle, piecesModule, turnModule, vehicleHasCrew, vehicleVp, type CounterDef, type ScenarioDef, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * The Inherent crew and the Inherent Driver (ASLRB D5.1): "All unarmed vehicles are manned only by an Inherent Driver who
 * never leaves the vehicle and is never treated as a crew"; "Inherent crews of unarmored vehicles take MC with a Morale
 * Level equal to that crew nationality's best unbroken 1st Line Infantry". Board u, open ground: a German Opel truck (no
 * armament) with a HS aboard, an armed German truck, an American one, an armored halftrack with no armament.
 */
const testModule: RuleModule = {
  id: 'test.driver',
  install(r) {
    r.action<Action & { id: string; effect: 'wreck' | 'immobilized' }>({
      type: 'test.effect',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        applyVehicleEffect(ctx, a.id, a.effect, 'test');
      },
    });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, testModule];
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, testModule];
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', date: 'June 1942', month: 6, sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const truckDef = (id: string, nationality: string, extra: Partial<VehicleDef> = {}) =>
  ({ id, nationality, name: id, kind: 'vehicle', tracked: false, movementType: 'truck', mp: 28, groundPressure: 'normal', unarmored: true, af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'normal', mg: {}, cs: 6, csPassengersOnly: true, ceDrm: 0, crewMorale: 8, cvp: 0, pp: 21, tow: 7, ...extra }) as CounterDef;
const COUNTERS: Record<string, CounterDef> = {
  'ge.opel': truckDef('ge.opel', 'ge'),
  'ge.armed': truckDef('ge.armed', 'ge', { mg: { aamg: 2 } }),
  'am.armed': truckDef('am.armed', 'am', { mg: { bmg: 2 }, crewMorale: 7 }),
  'br.m5a': { ...truckDef('br.m5a', 'br', { movementType: 'halftrack' }), unarmored: undefined, af: { hull: { front: 1, side: 1, rear: 1 }, turret: { front: 1, side: 1, rear: 1 } } } as CounterDef,
  'x.wagon': { ...truckDef('x.wagon', 'x'), movementType: undefined, vehicleClass: 'wagon' } as CounterDef,
  'ge.128c': { id: 'ge.128c', nationality: 'ge', kind: 'crew', quality: 'E', fp: 1, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: true } as CounterDef,
};
const bed = (pieces: PieceSpec[], modules = ASL, startPhase = 'PFPh') =>
  makeEngine({ board: 'u', scenario: GE_RU, modules, counters: COUNTERS, startPhase, seed: 'driver', dice: Array(60).fill(3), pieces: [...pieces, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9' }] }) as { engine: Engine; state: GameState };
const opel: PieceSpec = { id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 0 } };
const hsAboard: PieceSpec = { id: 'h', def: 'ge.247', side: 'ge', aboard: 'tr' };
const types = (events: GameEvent[]) => events.map((e) => e.type);
const crews = (s: GameState) => Object.values(s.pieces).filter((p) => p.defId === 'ge.128c');

function advanceTo(engine: Engine, s0: GameState, phase: string, attacker: string, turn = s0.turn + 1): GameState {
  let s = s0;
  for (let i = 0; i < 800 && !(s.turn === turn && s.phase === phase && s.attacker === attacker && engine.currentDecision(s)?.kind === 'phase'); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end' || x.type === 'vmove.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal[0]!;
    s = act(engine, s, a).state;
  }
  return s;
}

describe('D5.1: which vehicles have an Inherent crew', () => {
  it('an unarmed truck, an unarmed armored halftrack and a wagon (D12.1; A26.212 EX) have only a Driver; an armed truck and every vehicle in the Starter Kit have a crew', () => {
    const { engine, state } = bed([opel, { id: 'a', def: 'ge.armed', side: 'ge', hex: 'uQ4' }, { id: 'm', def: 'br.m5a', side: 'ge', hex: 'uQ3' }, { id: 'w', def: 'x.wagon', side: 'ge', hex: 'uQ2' }]);
    const env = engine.env(state);
    expect([vehicleHasCrew(env, 'tr'), vehicleHasCrew(env, 'a'), vehicleHasCrew(env, 'm'), vehicleHasCrew(env, 'w')]).toEqual([false, true, false, false]);
    expect(isUnarmedVehicle(COUNTERS['ge.opel'] as VehicleDef)).toBe(true);
    const sk = bed([opel], SK);
    expect(vehicleHasCrew(sk.engine.env(sk.state), 'tr')).toBe(true);
  });

  it('A26.212: an unarmed vehicle\'s VP value counts no crew; an armed truck\'s does', () => {
    const { engine, state } = bed([opel, { id: 'a', def: 'ge.armed', side: 'ge', hex: 'uQ4' }, { id: 'm', def: 'br.m5a', side: 'ge', hex: 'uQ3' }]);
    const env = engine.env(state);
    expect(vehicleVp(env, state.pieces['tr']!, COUNTERS['ge.opel'] as VehicleDef)).toBe(1);
    expect(vehicleVp(env, state.pieces['a']!, COUNTERS['ge.armed'] as VehicleDef)).toBe(3);
    expect(vehicleVp(env, state.pieces['m']!, COUNTERS['br.m5a'] as VehicleDef)).toBe(2);
  });
});

describe('D5.1: the crew of an armed unarmored vehicle checks on its 1st Line Morale', () => {
  it('a German armed truck\'s crew: 7 (4-6-7), not the counter\'s elite 8; an American one: 6 (6-6-6)', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ge.armed', side: 'ge', hex: 'uQ4' }, { id: 'b', def: 'am.armed', side: 'ge', hex: 'uQ3' }]);
    const env = engine.env(state);
    expect(crewMoraleOf(env, 'a')).toBe(7);
    expect(crewMoraleOf(env, 'b')).toBe(6);
  });
  it('an armored AFV keeps the elite figure', () => {
    const { engine, state } = bed([{ id: 't', def: 'ge.pzivf2', side: 'ge', hex: 'uQ4', tags: { vca: 0 } }]);
    expect(crewMoraleOf(engine.env(state), 't')).toBe((engine.env(state).statics as { counters: Record<string, VehicleDef> }).counters['ge.pzivf2']!.crewMorale);
  });
});

describe('D5.1, D5.5, D5.6: the Driver never leaves the vehicle', () => {
  it('an immobilized Opel takes no Immobilization TC and no crew counter appears; it is not Abandoned', () => {
    const { engine, state } = bed([opel, hsAboard]);
    const r = act(engine, state, { type: 'test.effect', id: 'tr', effect: 'immobilized' });
    expect(r.state.pieces['tr']!.tags['immob']).toBe(true);
    expect(types(r.events)).not.toContain('asl.vehicle.immobilizationTc');
    expect(r.state.pieces['tr']!.tags['abandoned']).toBeUndefined();
    expect(crews(r.state)).toEqual([]);
  });

  it('a wrecked Opel puts no crew beneath it: its cs# is for its Passengers only', () => {
    const { engine, state } = bed([opel]);
    const r = act(engine, state, { type: 'test.effect', id: 'tr', effect: 'wreck' });
    const cs = r.events.filter((e) => e.type === 'asl.vehicle.crewSurvival').map((e) => e.payload as { noChance?: boolean });
    expect(cs).toEqual([expect.objectContaining({ noChance: true })]);
    expect(crews(r.state)).toEqual([]);
  });

  it('across Player Turns: the immobilized Opel\'s HS unloads in the next German MPh; no crew ever appears and the truck is never Abandoned', () => {
    const { engine, state } = bed([opel, hsAboard]);
    let s = act(engine, state, { type: 'test.effect', id: 'tr', effect: 'immobilized' }).state;
    s = advanceTo(engine, s, 'MPh', 'ge', 2);
    expect(s.pieces['tr']!.tags['abandoned']).toBeUndefined();
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vehicle.abandon')).toBe(false);
    s = act(engine, s, { type: 'vmove.begin', vehicle: 'tr' }).state;
    expect(engine.legalActions(s, 'ge')).toContainEqual(expect.objectContaining({ type: 'pass.unload', vehicle: 'tr', units: ['h'] }));
    s = act(engine, s, { type: 'pass.unload', vehicle: 'tr', units: ['h'] }).state;
    expect(s.pieces['h']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    expect(crews(s)).toEqual([]);
  });
});
