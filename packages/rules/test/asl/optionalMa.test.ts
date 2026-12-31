import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { NO_CAPTURED_PENALTY, aslCoreModules, applyVehicleEffect, isWeaponDisabled, moveState, optionalMgDefs, piecesModule, removablesOf, turnModule, vehicleHasCrew, type CounterDef, type VehicleDef } from '../../src';
import { isUnarmedPiece, isUnarmedVehicle } from '../../src/asl/inherentDriver';
import { vehicleVpParts } from '../../src/asl/victory';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * British Vehicle Note I (the M5(a)): "The optional MA is ... a U.S. .30-cal MMG (as signified by "MA: MMG(a)" on the counter)
 * if it has a "1" ROF, and may be Removed (D6.631) as such (i.e., as a British-colored ... 4-10 MMG ...; see A25.35). It is
 * always available with a 1.3 RF. The vehicle, if armed, has an Inherent crew and thus has a CS# instead of a cs# (D5.6)."
 * D1.84: the scenario OB shows which vehicles have the optional armament: here one M5(a) set up with its MA MG, one without.
 * The def is the Chapter H data's (Listing 63: MA "AAMG†1" ROF 1, "Opt 4†1"; cs 5).
 */
const M5A: VehicleDef = {
  id: 'br.m5a', nationality: 'br', name: 'M5(a)', kind: 'vehicle', tracked: false, movementType: 'halftrack', pp: 15, tow: 6, mp: 19, redMp: true, groundPressure: 'normal',
  af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 1, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'small', mg: {}, cs: 5, csPassengersOnly: true, openTopped: true, ceDrm: 2, crewMorale: 8, cvp: 0,
  vehicleClass: 'ht', optionalArmament: [{ weapon: 'AAMG (MA: U.S. .30-cal MMG, ROF 1)', fp: 4, rf: 1.3, ma: true, rof: 1 }], maMg: { mg: 'aamg', rof: 1 },
  removableArmament: 'Optional MA removable (D6.631)', removable: [{ weapon: 'AAMG', sw: 'am.MMG' }],
} as VehicleDef;
const unit = (id: string, nat: string, kind: 'squad' | 'crew', fp: number, morale: number) => ({ id, nationality: nat, kind, quality: '1', fp, range: 4, morale, brokenMorale: morale, selfRally: false, assaultFire: false, smoke: 0, elrExempt: kind === 'crew' }) as unknown as CounterDef;
const counters: Record<string, CounterDef> = Object.fromEntries(
  [M5A, ...optionalMgDefs(M5A), unit('br.127c', 'br', 'crew', 1, 7), unit('br.447', 'br', 'squad', 4, 7), unit('ge.467', 'ge', 'squad', 4, 7), { id: 'am.MMG', nationality: 'am', kind: 'sw', type: 'MMG', fp: 4, range: 10, pp: 3, rof: 2, repair: 2, removeOnRepair6: true } as unknown as CounterDef].map((d) => [d.id, d]),
);
const testModule: RuleModule = {
  id: 'test.optionalMa',
  install(r) {
    r.action<Action & { id: string; effect: 'wreck' }>({ type: 'test.effect', decisionKinds: ['phase'], resolve: (ctx, a) => applyVehicleEffect(ctx, a.id, a.effect, 'test') });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, testModule];
const SIDES = { firstSide: 'br', sides: [{ side: 'br', name: 'British', nationality: 'br', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const armed: PieceSpec[] = [{ id: 'a', def: 'br.m5a', side: 'br', hex: 'yM5', tags: { vca: 0, ce: true } }, { id: 'mg', def: 'br.m5a.aamg', side: 'br', heldBy: 'a' }];
const bare: PieceSpec = { id: 'u', def: 'br.m5a', side: 'br', hex: 'yM7', tags: { vca: 0, ce: true } };
const foe: PieceSpec = { id: 'x', def: 'ge.467', side: 'ge', hex: 'yA1' };
const game = (pieces: PieceSpec[], startPhase = 'MPh') => makeEngine({ pieces: [...pieces, foe], scenario: SIDES as never, modules: ASL, counters, startPhase, dice: Array(400).fill(3) });
const play = (engine: Engine, s: GameState, ...as: Record<string, unknown>[]) => as.reduce((t, a) => act(engine, t, a as never).state, s);
const legal = (engine: Engine, s: GameState, type: string) => engine.legalActions(s, engine.currentDecision(s)!.owner).filter((a) => a.type === type) as unknown as Record<string, unknown>[];
const onMap = (s: GameState, defId: string) => Object.values(s.pieces).filter((p) => p.defId === defId && p.loc.kind !== 'eliminated');
const endMove = (engine: Engine, s0: GameState) => {
  let s = s0;
  for (let i = 0; i < 12; i++) {
    const d = engine.currentDecision(s)!;
    if (d.owner !== s.attacker) s = play(engine, s, { type: 'defPass' });
    else if (moveState(engine.env(s))) s = play(engine, s, { type: legal(engine, s, 'vmove.end').length ? 'vmove.end' : 'move.end' });
    else break;
  }
  return s;
};

describe('British Vehicle Note I: the M5(a)\'s optional MA', () => {
  it('its MA MG is a 4 FP AAMG at ROF 1; the counter alone is unarmed (a Driver, no crew); set up with its MA it is armed, with a crew', () => {
    expect(counters['br.m5a.aamg']).toMatchObject({ kind: 'sw', type: 'AAMG', fp: 4, rof: 1, fixed: true });
    expect(isUnarmedVehicle(M5A)).toBe(true);
    const { engine, state } = game([...armed, bare]);
    const env = engine.env(state);
    expect(isUnarmedPiece(env, state.pieces['u']!)).toBe(true);
    expect(isUnarmedPiece(env, state.pieces['a']!)).toBe(false);
    expect(vehicleHasCrew(env, 'u')).toBe(false);
    expect(vehicleHasCrew(env, 'a')).toBe(true);
    // A26.212: one, +1 for a working MA, +1 for its 1 AF, +2 for its Inherent crew; the bare one has neither MA nor crew.
    expect(vehicleVpParts(env, state.pieces['a']!, M5A)).toEqual({ base: 1, ma: 1, af: 1, crew: 2 });
    expect(vehicleVpParts(env, state.pieces['u']!, M5A)).toEqual({ base: 1, ma: 0, af: 1, crew: 0 });
  });

  it('D5.6: wrecked, the armed one\'s crew rolls for survival on its CS# 5; the bare one\'s cs# is its Passengers\' alone', () => {
    const one = game(armed, 'PFPh');
    const r = act(one.engine, one.state, { type: 'test.effect', id: 'a', effect: 'wreck' } as never);
    const cs = r.events.filter((e) => e.type === 'asl.vehicle.crewSurvival').map((e) => e.payload as { noChance?: boolean; cs: number });
    expect(cs).toHaveLength(1);
    expect(cs[0]!.noChance).toBeUndefined();
    // Survival DR 3+3 > 5: none; but the DR was made.
    const two = game([bare], 'PFPh');
    const q = act(two.engine, two.state, { type: 'test.effect', id: 'u', effect: 'wreck' } as never);
    expect(q.events.filter((e) => e.type === 'asl.vehicle.crewSurvival').map((e) => e.payload)).toEqual([expect.objectContaining({ noChance: true })]);
  });

  it('D6.631 with A25.35: its abandoning crew Removes the MA as the U.S. 4-10 MMG, used free of Captured penalties; the bare one has nothing to Remove', () => {
    const { engine, state } = game([...armed, bare]);
    expect(removablesOf(engine.env(state), state.pieces['a']!, 'crew').map((r) => [r.weapon, r.defId])).toEqual([['AAMG', 'am.MMG']]);
    expect(removablesOf(engine.env(state), state.pieces['u']!, 'crew')).toEqual([]);
    expect(legal(engine, state, 'vehicle.abandon').some((a) => a['vehicle'] === 'u')).toBe(false);
    const s = play(engine, state, { type: 'vehicle.abandon', vehicle: 'a', remove: ['AAMG'] });
    const crew = onMap(s, 'br.127c')[0]!;
    const mmg = onMap(s, 'am.MMG')[0]!;
    expect(mmg.loc).toEqual({ kind: 'held', by: crew.id });
    expect(mmg.tags[NO_CAPTURED_PENALTY]).toBe('br');
    expect(isWeaponDisabled(s.pieces['a']!, 'AAMG')).toBe(true);
    // Still the vehicle that came with its MA: an Abandoned armed vehicle, its crew outside (A26.222 EX), not one with a Driver.
    expect(isUnarmedPiece(engine.env(s), s.pieces['a']!)).toBe(false);
  });

  it('next Player Turn the crew re-enters with the MMG: the MA is back and working, worth its VP again, and the M5(a) moves', () => {
    const { engine, state } = game(armed);
    let s = endMove(engine, play(engine, state, { type: 'vehicle.abandon', vehicle: 'a', remove: ['AAMG'] }));
    expect(vehicleVpParts(engine.env(s), s.pieces['a']!, M5A)).toEqual({ base: 1, ma: 0, af: 1, crew: 0 });
    const crew = onMap(s, 'br.127c')[0]!.id;
    s = playTo(engine, playTo(engine, s, 'ge', 'RPh'), 'br', 'MPh');
    s = play(engine, s, { type: 'move.reenter', crew, vehicle: 'a' });
    expect(onMap(s, 'am.MMG')).toEqual([]);
    expect(isWeaponDisabled(s.pieces['a']!, 'AAMG')).toBe(false);
    expect(vehicleVpParts(engine.env(s), s.pieces['a']!, M5A)).toEqual({ base: 1, ma: 1, af: 1, crew: 2 });
    s = endMove(engine, s);
    s = playTo(engine, playTo(engine, s, 'ge', 'RPh'), 'br', 'MPh');
    expect(legal(engine, s, 'vmove.begin').some((a) => (a['vehicle'] ?? (a['units'] as string[] | undefined)?.[0]) === 'a')).toBe(true);
  });
});
