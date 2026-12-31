import { describe, expect, it } from 'vitest';
import { acrossSide } from '@asl/rules';
import { boardHexes, buildMap } from '../src';

/*
 * Crest Line hexsides on the real board (ASLRB D4.22): the hexsides of a hill hex beyond which the ground is lower, read from
 * the board art's elevations (`crestMask`, a strip just outside each hexside all lower than the hex). Board u's hill: D5 is
 * a level 1 hex on its rim with four contiguous lower hexsides; E9 lies inside it; a hexside on the map edge counts none.
 */

const u = buildMap([{ board: 'u', x: 0, y: 0 }]);
const sides = (hex: string) => [0, 1, 2, 3, 4, 5].filter((k) => u.crestSides!(hex) & (1 << k));

describe('Board u Crest Line hexsides', () => {
  it('rim hexes have their lower hexsides; an interior hill hex none; ground level hexes none', () => {
    expect(sides('uD5')).toEqual([1, 2, 3, 4]);
    expect(sides('uH9')).toEqual([0, 1, 3, 4, 5]);
    expect(sides('uE9')).toEqual([]);
    expect(sides('uC9')).toEqual([2, 3, 4]);
    expect(sides('uE8')).toEqual([3, 4, 5]);
    for (const [id, h] of Object.entries(boardHexes('u'))) if (!(h.elevation ?? 0)) expect(u.crestSides!(id), id).toBe(0);
  });

  it('a hexside with no hex beyond it (the map edge) is no Crest Line', () => {
    expect(sides('uC10')).toEqual([0, 2, 3]);
  });

  it('every marked hexside faces a neighbour lower than the hex', () => {
    const hexes = boardHexes('u');
    let n = 0;
    for (const [id, h] of Object.entries(hexes)) {
      for (const k of sides(id)) {
        const nb = acrossSide(u, id, k)!;
        expect(nb, `${id} side ${k}`).toBeDefined();
        expect(hexes[nb]!.elevation ?? 0, `${id} side ${k}`).toBeLessThan(h.elevation ?? 0);
        n++;
      }
    }
    expect(n).toBeGreaterThan(20);
  });
});
