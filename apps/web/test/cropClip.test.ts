import { describe, expect, it } from 'vitest';
import { GEO } from '@asl/rules';
import { clipPolygonToRect, mapClipRect, segmentInRect } from '../src/board/crop';

/* A half hex at the map's edge is lit as the half on the board: highlights and outlines are clipped to the playable area. */
describe('clipPolygonToRect', () => {
  const square = [0, 0, 10, 0, 10, 10, 0, 10];
  it('a polygon inside is unchanged; one half outside keeps its inside half', () => {
    expect(clipPolygonToRect(square, { x0: -5, y0: -5, x1: 20, y1: 20 })).toEqual(square);
    const half = clipPolygonToRect(square, { x0: -5, y0: 5, x1: 20, y1: 20 });
    expect(Math.min(...half.filter((_, i) => i % 2 === 1))).toBe(5);
    expect(Math.max(...half.filter((_, i) => i % 2 === 1))).toBe(10);
  });
  it('wholly outside: nothing drawn', () => {
    expect(clipPolygonToRect(square, { x0: 20, y0: 20, x1: 30, y1: 30 })).toEqual([]);
  });
});

describe('mapClipRect', () => {
  const id = (x: number, y: number) => ({ x, y });
  it('one board: its art; two butted side by side: their union; boards in an L: no clip', () => {
    const { width: W, height: H } = GEO.px;
    const one = mapClipRect([{ x: 0, y: 0 } as never], id)!;
    expect([one.x0, one.y0, one.x1, one.y1]).toEqual([0, 0, W, H]);
    const two = mapClipRect([{ x: 0, y: 0 } as never, { x: 1, y: 0 } as never], id)!;
    expect([two.x0, two.x1]).toEqual([0, 2 * W]);
    expect(mapClipRect([{ x: 0, y: 0 } as never, { x: 1, y: 0 } as never, { x: 0, y: 1 } as never], id)).toBeNull();
  });
});

describe('segmentInRect: a line drawn out from a hex on the map stops at the map edge (C1.321)', () => {
  const r = { x0: 0, y0: 0, x1: 100, y1: 50 };
  it('a line wholly on the map is drawn whole', () => {
    expect(segmentInRect({ x: 10, y: 10 }, { x: 90, y: 40 }, r)).toBe(1);
  });
  it('a line running off the top edge stops there', () => {
    const t = segmentInRect({ x: 50, y: 30 }, { x: 50, y: -30 }, r);
    expect(t).toBeCloseTo(0.5);
    expect(30 + (-60) * t).toBeCloseTo(0);
  });
  it('a line running off a corner stops at the first edge it meets', () => {
    expect(segmentInRect({ x: 90, y: 40 }, { x: 130, y: 60 }, r)).toBeCloseTo(0.25);
  });
  it('a line from a point off the map: nothing drawn', () => {
    expect(segmentInRect({ x: -10, y: 10 }, { x: 20, y: 10 }, r)).toBe(0);
  });
});
