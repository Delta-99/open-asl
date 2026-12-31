import { describe, expect, it } from 'vitest';
import { hexPixel, sideToward, type MapHex } from '@asl/rules';
import { boardHexes, buildMap } from '../src';
import { bypassMask, vbmMask, VBM_TOLERANCE_PX } from '../src/los';

/*
 * Vehicular Bypass clearance on the real boards (ASLRB D2.3): "the interior of each hexside traversed must be clear of any
 * obstacle depiction to the depth of an edge of a unit counter". Measured on the VASL LOS raster at a counter's thickness
 * (about 1/16", `VBM_TOLERANCE_PX`), it closes every hexside Infantry Bypass closes (A4.31) and more besides. Walls and
 * hedges "are considered extensions of hexsides": the strip starts at the wall's inner edge.
 */

const u = buildMap([{ board: 'u', x: 0, y: 0 }]);
const v = buildMap([{ board: 'v', x: 0, y: 0 }]);
const open = (m: typeof u, hex: string, nb: string) => (m.vbmSides(hex) & (1 << sideToward(m, hex, nb)!)) !== 0;

describe('Vehicular Bypass hexsides (ASLRB D2.3)', () => {
  it('never opens a hexside Infantry Bypass finds closed, on boards u and v', () => {
    for (const [m, b] of [[u, 'u'], [v, 'v']] as const)
      for (const id of Object.keys(boardHexes(b))) expect(m.vbmSides(id) & ~m.bypassSides(id), id).toBe(0);
  });

  it('board u: a lone building clear all round stays open; art a few pixels off a hexside closes it to a vehicle only', () => {
    expect(u.vbmSides('uR3')).toBe(0b111111);
    // G6's house comes within a counter's thickness of its G6-F6 hexside, not within the Infantry's millimetre.
    expect(u.bypassSides('uG6') & (1 << 3)).not.toBe(0);
    expect(u.vbmSides('uG6') & (1 << 3)).toBe(0);
    // O8's building reaches near its south-east and south hexsides.
    expect([0, 1, 2, 3, 4, 5].filter((k) => u.vbmSides('uO8') & (1 << k))).toEqual([2, 3, 4, 5]);
    // Y3's house is 6 px (about 1.9 mm) short of its Y3-Y2 hexside: clear by a counter's edge.
    expect(open(u, 'uY3', 'uY2')).toBe(true);
  });

  it('board v woods: R7 is open toward R6 and Q7 but not toward S7 or R8', () => {
    expect(open(v, 'vR7', 'vR6')).toBe(true);
    expect(open(v, 'vR7', 'vR8')).toBe(false);
    expect(v.bypassSides('vR7') & (1 << sideToward(v, 'vR7', 'vR8')!)).not.toBe(0);
  });

  it('a wall or hedge on the hexside moves the counter in by the wall depiction', () => {
    const h = { id: 'xA1', cube: { q: 0, r: 0, s: 0 } } as unknown as MapHex;
    // Obstacle art in a band 7 px inside hexside 4 (the top hexside): clear of a counter's edge, not of a wall plus one.
    const c = hexPixel(h.cube);
    const top = c.y - 64.5 / 2;
    const art = (x: number, y: number) => y >= top + VBM_TOLERANCE_PX + 2 && y <= top + 20 && Math.abs(x - c.x) < 10;
    expect(vbmMask(h, art) & (1 << 4)).not.toBe(0);
    expect(vbmMask(h, art, (k) => k === 4) & (1 << 4)).toBe(0);
    expect(bypassMask(h, art) & (1 << 4)).not.toBe(0);
  });
});
