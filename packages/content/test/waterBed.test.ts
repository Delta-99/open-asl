import { describe, expect, it } from 'vitest';
import { boardArtLayers, newGame, scenarioById, staticsFor } from '../src';
import { placementHexes } from '@asl/rules';
import { withoutSnipers } from './snipers';

/*
 * The Water Obstacle test bed (TB32, board y): every grain hex redrawn as a pond one level beneath the surrounding terrain
 * (ASLRB B21.13, B21.2). B21.2: "a unit IN a Water Obstacle hex may trace a LOS into only the initial hex of each level
 * above it ... Similarly, a unit on a higher level may trace a LOS INTO a Water Obstacle hex only if between it and the
 * Water Obstacle hex, there are no other intervening hexsides (other than its own) of equal or higher elevation to it."
 */

const sc = scenarioById('asl-testbed-water')!;
const st = staticsFor(sc);
const map = st.map;

describe('TB32: board y\'s grain is ponds at Level -1', () => {
  it('every one of the 44 grain hexes is a pond at Level -1, and no other hex changed level', () => {
    const ponds = [...map.hexes()].filter((h) => h.terrain === 'pond');
    expect(ponds).toHaveLength(44);
    expect(ponds.every((h) => h.elevation === -1)).toBe(true);
    expect([...map.hexes()].filter((h) => h.terrain !== 'pond' && (h.elevation ?? 0) !== 0)).toEqual([]);
    expect(st.terrain['pond']).toMatchObject({ waterObstacle: 'pond', openGround: true });
  });

  it('draws board y with its water art over the grain', () => {
    expect(boardArtLayers(sc, sc.boards[0]!).some((l) => l.endsWith('grain-water.webp'))).toBe(true);
  });

  it('from IN the pond (Z4) the first hex of the bank is seen, the second hex beyond it is not (B21.2), both ways', () => {
    for (const [first, second] of [['yCC5', 'yDD5'], ['yZ6', 'yZ7'], ['yX4', 'yW4']] as const) {
      expect(map.los('yZ4', first).clear, first).toBe(true);
      expect(map.los(first, 'yZ4').clear, first).toBe(true);
      expect(map.los('yZ4', second).clear, second).toBe(false);
      expect(map.los(second, 'yZ4').clear, second).toBe(false);
    }
  });

  it('across the water the ponds see one another', () => {
    for (const to of ['yAA4', 'yZ5', 'yY4']) expect(map.los('yZ4', to).clear, to).toBe(true);
  });

  it('sets up with no unit in a pond (A2.9: only where it could enter), for every German unit and the AT Gun crew (C2.7)', () => {
    const g = newGame(withoutSnipers(sc), 'water-bed');
    const env = g.engine.env(g.state);
    const ge = Object.values(g.state.pieces).filter((p) => p.side === 'ge' && p.loc.kind === 'offboard' && ['ge.467', 'ge.228c', 'ge.kfz120'].includes(p.defId));
    expect(ge.length).toBeGreaterThanOrEqual(3);
    for (const p of ge) {
      const hexes = placementHexes(env, p);
      expect(hexes.length, p.defId).toBeGreaterThan(100);
      expect(hexes.some((h) => map.hex(h)?.terrain === 'pond'), p.defId).toBe(false);
    }
  });
});
