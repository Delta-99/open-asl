import { describe, expect, it } from 'vitest';
import { ringLayout, type TileSize } from '../src/board/ActionWheel';

const ONE_LINE: TileSize = { w: 92, h: 40 };

/** Pairs of tiles (and tile and hub) closer than the wheel's 4 px gap. */
function overlaps(sizes: TileSize[]): string[] {
  const c = ringLayout(sizes);
  const r = c.map((p, i) => ({ x0: p.x - sizes[i]!.w / 2, y0: p.y - sizes[i]!.h / 2, x1: p.x + sizes[i]!.w / 2, y1: p.y + sizes[i]!.h / 2 }));
  const apart = (a: (typeof r)[0], b: (typeof r)[0]) => a.x1 + 4 <= b.x0 || b.x1 + 4 <= a.x0 || a.y1 + 4 <= b.y0 || b.y1 + 4 <= a.y0;
  const bad: string[] = [];
  const hub = { x0: -44, y0: -44, x1: 44, y1: 44 };
  r.forEach((a, i) => {
    if (!apart(a, hub)) bad.push(`${i}/hub`);
    for (let j = i + 1; j < r.length; j++) if (!apart(a, r[j]!)) bad.push(`${i}/${j}`);
  });
  return bad;
}

describe('action wheel layout', () => {
  it('keeps one-line entries apart on rings of every size', () => {
    for (let n = 1; n <= 20; n++) expect(overlaps(Array(n).fill(ONE_LINE)), `${n} entries`).toEqual([]);
  });

  it('keeps the classic ring for one-line entries: 8 round an ellipse 153 by 92 px', () => {
    const c = ringLayout(Array(8).fill(ONE_LINE));
    expect(c[0]!.x).toBeCloseTo(0);
    expect(c[0]!.y).toBeCloseTo(-92);
    expect(c[2]!.x).toBeCloseTo(153);
  });

  it('spreads the ring when long labels wrap into tall tiles side by side', () => {
    // Nine vehicle entries with three wrapped labels next to each other on the right of the ring.
    const sizes = [ONE_LINE, { w: 92, h: 75 }, { w: 92, h: 88 }, { w: 92, h: 100 }, ONE_LINE, ONE_LINE, ONE_LINE, ONE_LINE, ONE_LINE];
    expect(overlaps(sizes)).toEqual([]);
    const tall = Array(12).fill({ w: 92, h: 100 });
    expect(overlaps(tall)).toEqual([]);
  });
});
