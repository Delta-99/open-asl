import { describe, expect, it } from 'vitest';
import { availableBoards, buildMap } from '../src';

/*
 * The LOS raster is drawn at the size of the high-resolution art (two pixels to the map's one), so a thread is judged by the
 * art as the board shows it (SK4 3.2.1, ASLRB A6.1: blocked where the obstruction is visible on both sides of the thread).
 */
describe('the LOS raster at the size of the board art', () => {
  it('tells a graze of a woods tip from a cut across a building corner', () => {
    // Board n above board m, turned: J9 to V7 nicks half a pixel of the art of the woods in J10.
    const mn = buildMap([{ board: 'm', x: 0, y: 0 }, { board: 'n', x: 0, y: 1, rotation: 180 }]);
    expect(mn.los('nJ9', 'mV7').clear).toBe(true);
    expect(mn.los('mV7', 'nJ9').clear).toBe(true);
    // Board y: M6 to P5 cuts the corner of N5's stone building, L7 to P4 its roof.
    const y = buildMap([{ board: 'y', x: 0, y: 0 }]);
    expect(y.los('yM6', 'yP5').clear).toBe(false);
    expect(y.los('yL7', 'yP4').clear).toBe(false);
    // Board z: R6 to O9 passes beside the roof in Q7's row, clear of its outline.
    expect(buildMap([{ board: 'z', x: 0, y: 0 }]).los('zR6', 'zO9').clear).toBe(true);
  });

  it('a thread well inside a grain field hinders in every hex of the field it crosses', () => {
    const x = buildMap([{ board: 'x', x: 0, y: 0 }]);
    const crossed = x.los('xY3', 'xY7').crossed.map((c) => c.hex);
    expect(crossed).toEqual(['xY4', 'xY5', 'xY6']);
  });

  it('every board traces: adjacent hexes always see each other', () => {
    for (const b of availableBoards()) {
      const m = buildMap([{ board: b, x: 0, y: 0 }]);
      // A LOS between adjacent hexes is always clear: its two hexes are the ends.
      const h = [...m.hexes()][40]!;
      for (const n of m.neighbors(h.id)) expect(m.los(h.id, n).clear).toBe(true);
    }
  });
});
