import { describe, expect, it } from 'vitest';
import { factoryTemApplies, isVehicularEntrance, statics, withinFactory, type FireAttackCtx } from '@asl/rules';
import { FACTORY_X3_HEXES, newGame, scenarioById, staticsFor } from '../src';

/*
 * The Factory SSR (ASLRB B23.74) on board 1's building X3: nine stone hexes with printed stairwells in X3 and X5, a
 * 2½-level building without the SSR. As a Factory it keeps its buildingId (a VC naming "hexes of building X3" still finds
 * them), loses its upper levels, and is a 2½-level LOS obstacle.
 */
const scenario = scenarioById('asl-testbed-factory')!;

describe('B23.74: board 1 building X3 as a Factory', () => {
  it('the test bed is development data only and names the Factory by SSR', () => {
    expect(scenario.devOnly).toBe(true);
    expect(scenario.ssr.map((s) => s.module)).toContain('factory');
  });

  it('every hex of the building is marked, keeps its buildingId and has no upper level; X3 and X5 are stairwells', () => {
    const map = staticsFor(scenario).map;
    const ids = new Set(FACTORY_X3_HEXES.map((h) => map.hex(h)?.buildingId));
    expect(ids.size).toBe(1);
    expect([...ids][0]).toBeTruthy();
    // Every hex of that building, and no other, is in the Factory.
    const all = [...map.hexes()].filter((h) => h.buildingId === [...ids][0]).map((h) => h.id);
    expect(all.sort()).toEqual([...FACTORY_X3_HEXES].sort());
    for (const h of FACTORY_X3_HEXES) {
      const hex = map.hex(h)!;
      expect(hex.features, h).toContain('factory');
      expect(hex.building, h).toBeUndefined();
      expect(hex.obstacleHeight, h).toBe(2.5);
    }
    expect(FACTORY_X3_HEXES.filter((h) => map.hex(h)!.features.includes('factory-stairwell')).sort()).toEqual(['1X3', '1X5']);
  });

  it('without the SSR the same building keeps its upper levels', () => {
    const plain = staticsFor({ ...scenario, ssr: [] }).map;
    expect(plain.hex('1X3')!.building?.upper).toBeGreaterThan(0);
    expect(plain.hex('1X3')!.features).not.toContain('factory');
  });

  it('in play: LOS across the Factory is clear with a Hindrance, fire inside takes +1, and the stairwells are Vehicular-Sized Entrances', () => {
    const { engine, state } = newGame(scenario, 'factory-1');
    const env = engine.env(state);
    expect(statics(env).map.hex('1X3')!.features).toContain('factory');
    expect(isVehicularEntrance(env, '1X3')).toBe(true);
    expect(isVehicularEntrance(env, '1X5')).toBe(true);
    // X2 to X5 runs down the middle of the building through X3 and X4.
    expect(withinFactory(env, '1X2', '1X5').within).toBe(true);
    const trace = env.query('los.trace', { from: '1X2', to: '1X5' }, { clear: false, hindrance: 0, parts: [] });
    expect(trace.clear).toBe(true);
    expect(trace.hindrance).toBe(2);
    const attack: FireAttackCtx = { mode: 'prep', side: 'ru', target: '1X5', parts: [{ piece: 'a', firer: 'a', kind: 'inherent', hex: '1X2', range: 4, dist: 3 }], targets: [], hindrance: 2 };
    expect(factoryTemApplies(env, attack)).toBe(true);
    expect(factoryTemApplies(env, { ...attack, parts: [{ ...attack.parts[0]!, hex: '1Z4' }] })).toBe(false);
  });
});
