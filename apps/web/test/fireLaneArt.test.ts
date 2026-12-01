import { describe, expect, it } from 'vitest';
import { laneCounterMarker, laneGeometry, type LaneDrawing } from '../src/board/fireLaneArt';

/*
 * A Fire Lane on the board (ASLRB A9.22, A9.221): the ribbon starts at the MG's hexside (a Hex Grain) or the hexspine's corner
 * (an Alternate Hex Grain) and runs to the counter's hex centre; the chips sit on it in each hex with FP; the counter's arrow
 * points back to the MG.
 */

// A toy grid: hex centres one unit step of 60 px apart along x (a Hex Grain due east), so the geometry can be checked by hand.
const STEP = 60;
const grid: Record<string, { x: number; y: number }> = { M: { x: 0, y: 0 }, a: { x: 60, y: 0 }, b: { x: 120, y: 0 }, c: { x: 180, y: 0 } };
const at = (h: string) => grid[h] ?? null;
const lane = (over: Partial<LaneDrawing> = {}): LaneDrawing => ({ id: 'A', from: 'M', grain: 'hex', path: ['a', 'b', 'c'], end: 'c', chips: [{ hex: 'a', fp: 4 }, { hex: 'c', fp: 2 }], gaps: ['b'], fp: 2, ...over });

describe('Fire Lane geometry (ASLRB A9.22, A9.221)', () => {
  it('a Hex Grain lane runs from the MG\'s hexside to the counter\'s hex centre, through the hex centres', () => {
    const g = laneGeometry(lane(), at)!;
    expect(g.start).toEqual({ x: STEP / 2, y: 0 });
    expect(g.stop).toEqual({ x: 180, y: 0 });
    expect(g.dir).toEqual({ x: 1, y: 0 });
  });

  it('each chip sits on the ribbon short of its hex centre, toward the MG, with its FP; a gap is a hatched hex', () => {
    const g = laneGeometry(lane(), at)!;
    // The counter's hex shows its FP on the counter itself.
    expect(g.chips.map((c) => [c.hex, c.text])).toEqual([['a', '4']]);
    expect(laneGeometry(lane({ fp: 3 }), at)!.chips.map((c) => c.text)).toEqual(['4', '2']);
    for (const c of g.chips) {
      expect(c.y).toBeCloseTo(0);
      expect(c.x).toBeLessThan(grid[c.hex]!.x);
      expect(c.x).toBeGreaterThan(grid[c.hex]!.x - STEP / 2);
    }
    expect(g.gaps).toEqual([{ hex: 'b', x: 120, y: 0, r: expect.any(Number) }]);
  });

  it('in a hex holding counters (a unit, a Residual FP counter) the chip keeps to the hex\'s edge, clear of them', () => {
    const free = laneGeometry(lane(), at)!.chips[0]!;
    const crowded = laneGeometry(lane(), at, (h) => h === 'a')!.chips[0]!;
    expect(crowded.x).toBeLessThan(free.x);
    expect(grid['a']!.x - crowded.x).toBeGreaterThan(STEP * 0.4);
    expect(grid['a']!.x - crowded.x).toBeLessThan(STEP / 2);
  });

  it('the counter\'s arrow points back along the lane to the MG', () => {
    // East of the MG: the arrow points west (270° clockwise from up).
    expect(((laneGeometry(lane(), at)!.counter.back * 180) / Math.PI + 360) % 360).toBeCloseTo(270);
    // A lane running south: the arrow points north (0°).
    const south = { M: { x: 0, y: 0 }, a: { x: 0, y: 60 }, b: { x: 0, y: 120 } } as Record<string, { x: number; y: number }>;
    const g = laneGeometry(lane({ path: ['a', 'b'], end: 'b', gaps: [] }), (h) => south[h] ?? null)!;
    expect(Math.abs(g.counter.back)).toBeCloseTo(0);
  });

  it('an Alternate Hex Grain lane starts at the hexspine corner and lies to the side of its first hex', () => {
    // The hexspine line due east; the zigzag's first hex above it (negative y), the counter's hex on the line.
    const alt: Record<string, { x: number; y: number }> = { M: { x: 0, y: 0 }, a: { x: 45, y: -30 }, b: { x: 90, y: 0 } };
    const g = laneGeometry(lane({ grain: 'alt-left', path: ['a', 'b'], end: 'b', chips: [{ hex: 'a', fp: 4 }, { hex: 'b', fp: 2 }], gaps: [] }), (h) => alt[h] ?? null)!;
    const step = Math.hypot(45, 30);
    expect(g.start.x).toBeCloseTo(step / Math.sqrt(3));
    expect(g.start.y).toBeLessThan(0);
    expect(g.stop.y).toBeLessThan(0);
    expect(g.stop.x).toBeCloseTo(90);
    // The chip of the hex beside the line stays in that hex (above the line), short of its centre.
    const a = g.chips.find((c) => c.hex === 'a')!;
    expect(a.y).toBeLessThan(-15);
    expect(a.x).toBeLessThan(45);
    // The other side lies below the line.
    const right = laneGeometry(lane({ grain: 'alt-right', path: ['a2', 'b'], end: 'b', chips: [], gaps: [] }), (h) => (h === 'a2' ? { x: 45, y: 30 } : (alt[h] ?? null)))!;
    expect(right.stop.y).toBeGreaterThan(0);
  });

  it('a lane with a hex off the map is not drawn', () => {
    expect(laneGeometry(lane({ end: 'zz' }), at)).toBeNull();
  });
});

describe('Fire Lane counter (ASLRB A9.22)', () => {
  it('is VASL\'s Fire Lane counter for its FP, with the Hex Grain or Alternate Hex Grain arrow', () => {
    expect(laneCounterMarker({ fp: 4, grain: 'hex' })).toBe('FireLane4');
    expect(laneCounterMarker({ fp: 2, grain: 'alt-left' })).toBe('FireLane2A');
    expect(laneCounterMarker({ fp: 1, grain: 'alt-right' })).toBe('FireLane1A');
    // No layer for 8 FP (no SW MG has more than 8 FP): the board falls back to the Residual FP counter.
    expect(laneCounterMarker({ fp: 8, grain: 'hex' })).toBeNull();
  });

  it('turns so its arrow (printed pointing right) points back to the MG', () => {
    // East of the MG: the arrow points west, a half turn.
    expect(Math.abs(laneGeometry(lane(), at)!.counter.turn)).toBeCloseTo(Math.PI);
    // South of the MG: the arrow points up, a quarter turn back.
    const south = { M: { x: 0, y: 0 }, a: { x: 0, y: 60 }, b: { x: 0, y: 120 } } as Record<string, { x: number; y: number }>;
    expect(laneGeometry(lane({ path: ['a', 'b'], end: 'b', gaps: [] }), (h) => south[h] ?? null)!.counter.turn).toBeCloseTo(-Math.PI / 2);
  });

  it('a grain the counter may go along is drawn faint, its placement hexes ringed', () => {
    const g = laneGeometry(lane({ faint: true, chips: [], gaps: [], placements: ['b', 'c'] }), at)!;
    expect(g.rings.map((r) => r.hex)).toEqual(['b', 'c']);
    expect(g.chips).toEqual([]);
  });
});
