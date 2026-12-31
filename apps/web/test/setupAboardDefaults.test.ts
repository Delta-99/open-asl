import { describe, expect, it } from 'vitest';
import { aslCoreModules } from '../../../packages/rules/src/asl';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../../packages/rules/src/sk3';
import { COUNTERS, RU_VS_GE, makeEngine } from '../../../packages/rules/test/fixtures';
import type { CounterDef, VehicleDef } from '@asl/rules';
import { defaultAboard } from '../src/game/setupAboardUi';

/*
 * Automatic placement fills in the default Passengers (German Vehicle Note 58: a 2-4-7 HS starts aboard each SPW 251/sMG)
 * around the choices the player already made: a unit he put aboard, or a vehicle he loaded, stays as he chose.
 */
const SMG = {
  id: 'ge.spw251mg', nationality: 'ge', name: 'SPW 251/sMG', kind: 'vehicle', tracked: false, movementType: 'halftrack', pp: 15, tow: 7, mp: 16, groundPressure: 'normal',
  af: { hull: { front: 1, side: 1, rear: 1 }, turret: { front: 1, side: 1, rear: 1 } }, turret: 'NT', targetSize: 'small', mg: { cmg: 2, aamg: 7 }, cs: 5, openTopped: true, ceDrm: 2, crewMorale: 8, cvp: 0,
} as unknown as VehicleDef;
const HS = { ...COUNTERS['ge.247']!, id: 'ge.247h' } as CounterDef;
const counters = { ...COUNTERS, [SMG.id]: SMG as CounterDef, [HS.id]: HS };

describe('automatic placement keeps the player\'s Passenger choices (German Vehicle Note 58)', () => {
  const setup = () => {
    const { engine, state } = makeEngine({
      scenario: RU_VS_GE,
      extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
      counters,
      startPhase: 'MPh',
      pieces: [
        { id: 'v1', def: 'ge.spw251mg', side: 'ge', hex: 'yA1', tags: { vca: 0 } },
        { id: 'v2', def: 'ge.spw251mg', side: 'ge', hex: 'yA1', tags: { vca: 0 } },
        { id: 'h1', def: 'ge.247h', side: 'ge', hex: 'yA1' },
        { id: 'h2', def: 'ge.247h', side: 'ge', hex: 'yA1' },
        { id: 'q', def: 'ge.467', side: 'ge', hex: 'yA1' },
      ],
    });
    return engine.env(state);
  };
  it('with no choice made, each SPW 251/sMG gets its HS', () => {
    const env = setup();
    const d = defaultAboard(env, 'ge', ['v1', 'v2', 'h1', 'h2', 'q'], { v1: 'yM5', v2: 'yN5', h1: 'yA2', h2: 'yA3', q: 'yM5' });
    expect(Object.keys(d.aboard).sort()).toEqual(['h1', 'h2']);
  });
  it('a squad the player put aboard v1 stays there, and v1 gets no default HS', () => {
    const env = setup();
    const d = defaultAboard(env, 'ge', ['v1', 'v2', 'h1', 'h2', 'q'], { v1: 'yM5', v2: 'yN5', h1: 'yA2', h2: 'yA3', q: 'yM5' }, { q: { vehicle: 'v1' } });
    expect(d.aboard['q']).toEqual({ vehicle: 'v1' });
    expect(Object.values(d.aboard).filter((s) => s.vehicle === 'v1')).toHaveLength(1);
    expect(Object.values(d.aboard).filter((s) => s.vehicle === 'v2')).toHaveLength(1);
  });
  it('a HS the player made a Rider of v2 stays a Rider', () => {
    const env = setup();
    const d = defaultAboard(env, 'ge', ['v1', 'v2', 'h1', 'h2', 'q'], { v1: 'yM5', v2: 'yN5', h1: 'yN5', h2: 'yA3', q: 'yM5' }, { h1: { vehicle: 'v2', rider: true } });
    expect(d.aboard['h1']).toEqual({ vehicle: 'v2', rider: true });
    expect(d.placements['h1']).toBe('yN5');
  });
});
