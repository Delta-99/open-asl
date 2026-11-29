import { describe, expect, it } from 'vitest';
import { cubeLine, cubeLineTouching, segmentTouchesHex, type Cube } from '../src';

const k = (c: Cube) => `${c.q},${c.r},${c.s}`;
const set = (cs: Cube[]) => new Set(cs.map(k));

// ASLRB B.6: a LOS enters a hex "even if only to trace a LOS to or through a vertex of such a hex".
describe('hexes a straight line touches, vertices included (ASLRB B.6)', () => {
  // 0,0,0 → 1,4,−5 (range 5) passes exactly through the vertex at 2/3,8/3,−10/3 where 0,3,−3, 1,2,−3 and 1,3,−4
  // meet, and by symmetry through the one at 1/3,4/3,−5/3 where 0,1,−1, 0,2,−2 and 1,1,−2 meet.
  const a = { q: 0, r: 0, s: 0 };
  const b = { q: 1, r: 4, s: -5 };

  it('the sampled hex line misses a hex the line touches only at a vertex', () => {
    const { hexes, alt } = cubeLine(a, b);
    const sampled = set([...hexes, ...alt.filter((c): c is Cube => !!c)]);
    expect(sampled.has('0,3,-3') && sampled.has('1,2,-3')).toBe(false);
  });

  it('lists every hex meeting at each vertex the line passes through', () => {
    const touched = set(cubeLineTouching(a, b));
    for (const h of ['0,3,-3', '1,2,-3', '1,3,-4', '0,1,-1', '0,2,-2', '1,1,-2']) expect(touched.has(h)).toBe(true);
  });

  it('is the same set traced from either end', () => {
    expect(set(cubeLineTouching(b, a))).toEqual(set(cubeLineTouching(a, b)));
  });

  it('leaves out a hex the line passes near but does not touch', () => {
    // 1,0,−1 neighbours 0,1,−1 on the line but the line stays clear of it.
    expect(segmentTouchesHex(a, b, { q: 1, r: 0, s: -1 })).toBe(false);
    expect(segmentTouchesHex(a, b, { q: -1, r: 2, s: -1 })).toBe(false);
    // A line along a hexside touches both hexes of that hexside.
    expect(set(cubeLineTouching(a, { q: 1, r: 1, s: -2 }))).toEqual(set([a, { q: 1, r: 1, s: -2 }, { q: 0, r: 1, s: -1 }, { q: 1, r: 0, s: -1 }]));
  });

  it('finds every touched hex: the same set as testing each hex near the line, over every line within 8 hexes', () => {
    const key = (c: Cube) => `${c.q},${c.r}`;
    const a: Cube = { q: 0, r: 0, s: 0 };
    for (let q = -8; q <= 8; q++) {
      for (let r = Math.max(-8, -q - 8); r <= Math.min(8, -q + 8); r++) {
        const b: Cube = { q, r, s: -q - r };
        const brute: string[] = [];
        for (let hq = -9; hq <= 9; hq++) for (let hr = -9; hr <= 9; hr++) if (segmentTouchesHex(a, b, { q: hq, r: hr, s: -hq - hr })) brute.push(`${hq},${hr}`);
        expect(cubeLineTouching(a, b).map(key).sort(), key(b)).toEqual(brute.sort());
      }
    }
  });
});
