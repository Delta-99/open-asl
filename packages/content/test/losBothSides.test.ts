import { describe, expect, it } from 'vitest';
import type { LosEnd } from '@asl/rules';
import { buildMap } from '../src';

/*
 * A thread blocks only where it crosses an obstacle depiction "with the obstruction visible on both sides of the
 * thread" (ASLRB A6.1; SK4 3.2.1 "with the obstacle visible on both sides of the string"). A thread that grazes the
 * corner of a building's art, with the art on one side only, is not blocked.
 */

const w = buildMap([{ board: 'w', x: 0, y: 0 }]);
const turned = buildMap([{ board: 'w', x: 0, y: 0, rotation: 180 }]);
const at = (hex: string, height: number): LosEnd => ({ hex, height });
const AUGUST = { orchardInSeason: true };

describe('a thread grazing obstacle art (A6.1)', () => {
  it('S4 to Q6 on board w passes the tip of the R5 wooden building without crossing it', () => {
    expect(w.los('wS4', 'wQ6').clear).toBe(true);
    expect(w.losAt(at('wS4', 0), at('wQ6', 0), AUGUST).clear).toBe(true);
    expect(w.losAt(at('wQ6', 0), at('wS4', 0), AUGUST).clear).toBe(true);
  });

  it('is the same on the board turned upside down', () => {
    expect(turned.los('wS4', 'wQ6').clear).toBe(true);
  });

  it('a thread cutting across a building corner for 2 px or more is blocked, though the raster shows the art on one side', () => {
    // M6 to P5 on board y runs across the corner of N6's building: on the board the corner shows on both sides of the
    // thread, but the coarser terrain raster puts the art under the thread and to one side only.
    const y = buildMap([{ board: 'y', x: 0, y: 0 }]);
    expect(y.los('yM6', 'yP5').clear).toBe(false);
    expect(y.los('yP5', 'yM6').clear).toBe(false);
    expect(y.losAt(at('yM6', 0), at('yP5', 0)).clear).toBe(false);
  });

  it('a thread that runs along the outermost pixels of a woods tip, and clears it moved half a pixel, grazes it', () => {
    // N7 on board u to M4 on board v below it runs almost straight down past the tip of the woods at the join: 2 px along
    // the art's last pixel column, with the art on one side only.
    const uv = buildMap([{ board: 'u', x: 0, y: 0 }, { board: 'v', x: 0, y: 1 }]);
    expect(uv.los('uN7', 'vM4').clear).toBe(true);
    expect(uv.los('vM4', 'uN7').clear).toBe(true);
    expect(uv.losAt(at('uN7', 0), at('vM4', 0)).clear).toBe(true);
    // M7 to M4 runs down through the same woods.
    expect(uv.los('uM7', 'vM4').clear).toBe(false);
  });

  it('a thread through the middle of the same building is still blocked', () => {
    // R4 to R6 runs through the middle of R5's building depiction, with the art on both sides of the thread.
    const r = w.losAt(at('wR4', 0), at('wR6', 0), AUGUST);
    expect(r.clear).toBe(false);
  });
});
