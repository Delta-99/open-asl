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

  it('a thread through the middle of the same building is still blocked', () => {
    // R4 to R6 runs through the middle of R5's building depiction, with the art on both sides of the thread.
    const r = w.losAt(at('wR4', 0), at('wR6', 0), AUGUST);
    expect(r.clear).toBe(false);
  });
});
