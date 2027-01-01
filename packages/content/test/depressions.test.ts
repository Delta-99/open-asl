import { describe, expect, it } from 'vitest';
import { buildMap } from '../src';

/*
 * Depressions, bridges and cliffs on the geomorphic boards (ASLRB A6.3, B6.2, B11.1, B11.21, B19.2, B19.21, B20.2), traced on
 * the board art: board 5's gully (level -1, its woods in 5W2 W9 X2 X8 Z8 FF1, its stone bridges 5Y8 Z9 EE2), board 22's
 * shallow stream (its bridges 22K2 R7), board 2's cliffs round Hill 621 and board 3's cliff 3D3-C4.
 */

const at = (hex: string, height: number) => ({ hex, height });

describe('A6.3, B19.2, B20.2: LOS INTO a Depression on boards 5 and 22', () => {
  const m5 = buildMap([{ board: '5', x: 0, y: 0 }]);
  const m22 = buildMap([{ board: '22', x: 0, y: 0 }]);

  it('A6.3 EX: 5GG7 sees INTO EE8 along the gully through FF7; 5FF6 does not', () => {
    expect(m5.losAt(at('5GG7', 0), at('5EE8', -1)).clear).toBe(true);
    expect(m5.losAt(at('5FF6', 0), at('5EE8', -1)).clear).toBe(false);
  });

  it('every hexside between two adjacent gully hexes of board 5 is a Depression hexside, as drawn', () => {
    for (const h of m5.hexes()) {
      if (!h.features.includes('gully')) continue;
      for (const n of m5.neighbors(h.id)) {
        if (!m5.hex(n)!.features.includes('gully')) continue;
        const k = [0, 1, 2, 3, 4, 5].find((j) => m5.hexAcross(h.id, j) === n)!;
        expect(m5.depressionSides(h.id) & (1 << k), `${h.id}-${n}`).not.toBe(0);
        expect(m5.losAt(at(h.id, -1), at(n, -1)).clear, `${h.id}-${n}`).toBe(true);
      }
    }
  });

  it('B19.2: units IN the gully see along it, not out of its depiction; B19.21: gully-woods block it, at level -1 and at ground level', () => {
    expect(m5.losAt(at('5CC9', -1), at('5EE8', -1)).clear).toBe(true);
    expect(m5.losAt(at('5Y3', -1), at('5BB2', -1)).clear).toBe(false);
    const woods = m5.losAt(at('5Y8', -1), at('5AA10', -1));
    expect(woods).toMatchObject({ clear: false, obstacle: { hex: '5Z8', terrain: 'woods' } });
    expect(m5.losAt(at('5W8', 0), at('5Y9', 0))).toMatchObject({ clear: false, obstacle: { hex: '5X8', terrain: 'woods' } });
  });

  it('B20.2: along board 22 stream, IN to IN; a ground-level unit two hexes off sees nothing IN it', () => {
    expect(m22.losAt(at('22M4', -1), at('22O5', -1)).clear).toBe(true);
    expect(m22.losAt(at('22Q6', 0), at('22R8', -1)).clear).toBe(false);
    expect(m22.losAt(at('22Q8', 0), at('22R8', -1)).clear).toBe(true);
  });

  it('B6.2: a bridge Hinders a LOS through it at its level unless the LOS keeps to its road', () => {
    const bridge = (r: { crossed: { hex: string; terrain: string }[] }) => r.crossed.filter((c) => c.terrain === 'bridge').map((c) => c.hex);
    expect(bridge(m5.losAt(at('5X7', 0), at('5Y9', 0)))).toEqual([]);
    expect(bridge(m5.losAt(at('5Y10', 0), at('5AA9', 0)))).toEqual([]);
    expect(bridge(m5.losAt(at('5Y7', 0), at('5Y9', 0)))).toEqual(['5Y8']);
    expect(bridge(m22.losAt(at('22S7', 0), at('22Q8', 0)))).toEqual([]);
    expect(bridge(m22.losAt(at('22Q6', 0), at('22S8', 0)))).toEqual(['22R7']);
  });
});

describe('B11: cliffs on boards 2 and 3', () => {
  const m2 = buildMap([{ board: '2', x: 0, y: 0 }]);
  const m3 = buildMap([{ board: '3', x: 0, y: 0 }]);

  it('the map carries every cliff hexside, the higher hex first (B11.1 EX: 2W5-V4, 3D3-C4)', () => {
    expect(m2.cliffSides()).toHaveLength(27);
    expect(m2.cliffSides()).toContainEqual(expect.objectContaining({ a: '2W5', b: '2V4' }));
    expect(m3.cliffSides()).toEqual([expect.objectContaining({ a: '3D3', b: '3C4' })]);
    expect(m2.hexside('2W5', '2V4')).toEqual([{ kind: 'cliff' }]);
    // Cliffs are no wall: the rules' printed hexside obstacles leave them out.
    expect(m2.hexsideFeatures().filter((f) => f.a === '2W5' || f.b === '2W5')).toEqual([]);
  });

  it('B11.1: a hill brought to ground level by SSR takes its cliff along when the other side is at ground level too; another hill leaves it', () => {
    const flat = (hex: string) => buildMap([{ board: '3', x: 0, y: 0 }], { flatHills: [{ hexes: [hex], terrain: 'marsh' }] });
    expect(flat('3F3').cliffSides()).toEqual([]);
    expect(flat('3F3').hexside('3D3', '3C4')).toBeUndefined();
    expect(flat('3I8').cliffSides()).toEqual([expect.objectContaining({ a: '3D3', b: '3C4' })]);
    // "Hills do not exist" flattens every hill.
    expect(buildMap([{ board: '2', x: 0, y: 0 }], { redraw: [{ noHills: true }] }).cliffSides()).toEqual([]);
  });

  it('B11.21: the hex at the foot of a cliff is a Blind Hex to a non-adjacent viewer however high; the hex above it sees down', () => {
    const r = m2.losAt(at('2X5', 3), at('2V4', 0));
    expect(r).toMatchObject({ clear: false, obstacle: { terrain: 'cliff', blind: true } });
    expect(m2.losAt(at('2W5', 2), at('2V4', 0)).clear).toBe(true);
  });

  it('B11.21 beyond the foot: from 2M5 (level 3) the R2 cliff shadows S2 and T1, not the level 1 U1 (Chapter K, Hill 621)', () => {
    expect(m2.losAt(at('2M5', 3), at('2S2', 0)).clear).toBe(false);
    expect(m2.losAt(at('2M5', 3), at('2T1', 0)).clear).toBe(false);
    expect(m2.losAt(at('2M5', 3), at('2U1', 1)).clear).toBe(true);
  });

  it('B10: Hill 621 is level 3 in 2J4 K5 M5 N5 O5 P5 Q6, and no hexside of boards 1-5 or 22 is an Abrupt Elevation Change but a cliff', () => {
    expect([...m2.hexes()].filter((h) => h.elevation === 3).map((h) => h.id).sort()).toEqual(['2J4', '2K5', '2M5', '2N5', '2O5', '2P5', '2Q6']);
    for (const b of ['1', '2', '3', '4', '5', '22']) {
      const m = buildMap([{ board: b, x: 0, y: 0 }]);
      for (const h of m.hexes())
        for (const n of m.neighbors(h.id)) {
          const d = Math.abs((h.elevation ?? 0) - (m.hex(n)!.elevation ?? 0));
          if (d >= 2) expect(m.hexside(h.id, n), `${h.id}-${n}`).toEqual([{ kind: 'cliff' }]);
        }
    }
  });
});

describe('B9: the printed walls and hedges are the full ASL rules own', () => {
  it('board 4: a wall answers the rules (TEM, Wall Advantage) and still blocks the ground-level LOS', () => {
    const m4 = buildMap([{ board: '4', x: 0, y: 0 }]);
    expect(m4.hexsideFeatures()).toContainEqual({ a: '4I2', b: '4J1', kind: 'wall' });
    expect(m4.los('4H2', '4K1')).toMatchObject({ clear: false });
  });
});
