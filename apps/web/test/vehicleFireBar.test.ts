import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, vehicleMgDefs, type CounterDef, type FireDeclaration, type VehicleDef } from '@asl/rules';
import { RU_VS_GE, act, makeEngine, playTo } from '../../../packages/rules/test/fixtures';
import { vehicleOwnFireBar, vehicleStackFireBar, vehicleWeaponFireBar } from '../src/game/vehicleFireBar';
import { fireSelectable } from '../src/game/fireSelection';

/*
 * The vehicle's own fire entries on the wheel in its AFPh after its Passengers' Bounding First Fire (ASLRB D3.3): an M3A1
 * halftrack in uQ5 whose Passenger half-squad fires the secondary AAMG as it begins its MPh, a Russian squad in uQ7.
 */
const M3A1: VehicleDef = {
  id: 'am.m3a1', nationality: 'am', name: 'M3A1 ht', kind: 'vehicle', tracked: false, movementType: 'halftrack', pp: 15, tow: 6, mp: 20, groundPressure: 'normal',
  af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 1, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'small', mg: { aamg: 4, aamgSecondary: [2] }, maMg: { mg: 'aamg', rof: 2 }, cs: 5,
  openTopped: true, ceDrm: 2, crewMorale: 7, cvp: 0,
};
const counters: Record<string, CounterDef> = Object.fromEntries([M3A1, ...vehicleMgDefs(M3A1)].map((d) => [d.id, d as CounterDef]));
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];

const defPass = (engine: Engine, s0: GameState) => {
  let s = s0;
  while (engine.currentDecision(s)!.owner === 'ru') s = act(engine, s, { type: engine.currentDecision(s)!.kind === 'gunDuel' ? 'gunDuel.decline' : 'defPass' }).state;
  return s;
};

describe('D3.3: the vehicle\'s own fire entries after its PRC\'s Bounding First Fire', () => {
  it('greyed in the AFPh with the engine\'s reason, its MA AAMG and its secondary AAMG alike; open again next Player Turn', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: { ...RU_VS_GE, firstSide: 'ge' } as never,
      modules: ASL,
      counters,
      startPhase: 'MPh',
      dice: Array(400).fill(4),
      pieces: [
        { id: 'v', def: 'am.m3a1', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0, ce: true } },
        { id: 'h', def: 'ge.247', side: 'ge', aboard: 'v' },
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ7' },
      ],
    });
    let s = defPass(engine, act(engine, state, { type: 'vmove.begin', vehicle: 'v' }).state);
    const decl = { units: [], sw: ['v.aamg2'], target: 'uQ7', vehicleMgBy: { 'v.aamg2': 'h' } } as FireDeclaration;
    s = defPass(engine, act(engine, s, { type: 'prc.bff', decl } as never).state);
    s = defPass(engine, act(engine, s, { type: 'vmove.end' }).state);
    s = playTo(engine, s, 'ge', 'AFPh');
    const env = engine.env(s);
    const v = s.pieces['v']!;
    const engineSays = env.query('fire.illegal', { decl: { units: [], sw: ['v.aamg'], target: 'uQ7' }, mode: 'advancing', side: 'ge' }, null);
    expect(engineSays).toMatch(/D3\.3/);
    // At the vehicle's own hex, where the wheel asks, the engine names the hex first.
    expect(env.query('fire.illegal', { decl: { units: [], sw: ['v.aamg'], target: 'uQ5' }, mode: 'advancing', side: 'ge' }, null)).not.toMatch(/D3\.3/);
    expect(vehicleOwnFireBar(env, v, 'advancing')).toBe(engineSays);
    expect(vehicleWeaponFireBar(env, s.pieces['v.aamg']!, 'advancing')).toBe(engineSays);
    expect(vehicleWeaponFireBar(env, v, 'advancing')).toBe(engineSays);
    expect(vehicleOwnFireBar(env, v, 'prep')).toBeNull();
    // The stack's plain "Fire" picks only the MG its crew may fire (the secondary AAMG is a Passenger's, U.S. Vehicle Note E),
    // and is greyed with the same D3.3 reason.
    const picked = fireSelectable(env, [v], { firstFire: false, phase: 'AFPh' });
    expect(picked).toEqual(['v.aamg']);
    expect(vehicleStackFireBar(env, picked, 'advancing')).toBe(engineSays);
    expect(vehicleStackFireBar(env, ['v.aamg', 'h'], 'advancing')).toBeNull();
    s = playTo(engine, playTo(engine, s, 'ru', 'RPh'), 'ge', 'PFPh');
    expect(vehicleOwnFireBar(engine.env(s), s.pieces['v']!, 'prep')).toBeNull();
    expect(engine.env(s).query('fire.illegal', { decl: { units: [], sw: ['v.aamg'], target: 'uQ7' }, mode: 'prep', side: 'ge' }, null)).toBeNull();
    // Next Player Turn the plain "Fire" is open, and what it picks the engine accepts.
    const next = fireSelectable(engine.env(s), [s.pieces['v']!], { firstFire: false, phase: 'PFPh' });
    expect(next).toEqual(['v.aamg']);
    expect(vehicleStackFireBar(engine.env(s), next, 'prep')).toBeNull();
    expect(engine.env(s).query('fire.illegal', { decl: { units: [], sw: next, target: 'uQ7' }, mode: 'prep', side: 'ge' }, null)).toBeNull();
  });
});
