import { describe, expect, it } from 'vitest';
import { aslCoreModules, ordnanceWeaponIllegal, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, vehicleMgDefs, type CounterDef, type VehicleDef } from '@asl/rules';
import { COUNTERS, makeEngine, RU_VS_GE, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { shotOptions } from '../src/game/ordnance';

/*
 * A Passenger's BAZ on the fire wheel (ASLRB D6.1, D6.22, C13.8, C13.81): from inside its vehicle only the Desperation shots
 * (the Backblast attack) are offered; a Rider's BAZ is greyed with the reason.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const counters: Record<string, CounterDef> = Object.fromEntries(vehicleMgDefs(COUNTERS['ge.spw2511'] as VehicleDef).map((d) => [d.id, d as CounterDef]));
const bed = (vehicle: string, rider = false) => {
  const pieces: PieceSpec[] = [
    { id: 'v', def: vehicle, side: 'ge', hex: 'uQ5', tags: { vca: 1, ce: true } },
    { id: 'p', def: 'ge.467', side: 'ge', aboard: 'v' },
    { id: 'w', def: 'ge.BAZ43', side: 'ge', heldBy: 'p' },
    { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'uQ7', tags: { vca: 0, ca: 0 } },
  ];
  const g = makeEngine({ board: 'u', scenario: { ...RU_VS_GE, firstSide: 'ge' }, modules: ASL, counters, startPhase: 'PFPh', pieces });
  const state = rider ? { ...g.state, pieces: { ...g.state.pieces, p: { ...g.state.pieces['p']!, loc: { kind: 'aboard' as const, by: 'v', as: 'rider' as const } } } } : g.state;
  return { engine: g.engine, state };
};

describe('a Passenger\'s BAZ on the fire wheel (D6.1, C13.8)', () => {
  it('only the Desperation (Backblast) shots; a Rider\'s BAZ is refused with the reason', () => {
    const { engine, state } = bed('ge.spw2511');
    const env = engine.env(state);
    const opts = shotOptions(env, 'w', 'prep').filter((o) => o.type === 'VTT' || o.type === 'ITT');
    expect(opts.length).toBeGreaterThan(0);
    expect(opts.every((o) => o.backblast === true)).toBe(true);
    expect(ordnanceWeaponIllegal(env, 'w', 'prep', 'ge')).toBeNull();
    const r = bed('ru.T34M43', true);
    expect(ordnanceWeaponIllegal(r.engine.env(r.state), 'w', 'prep', 'ge')).toMatch(/Riders may not use SW/);
  });
});
