import { describe, expect, it } from 'vitest';
import { smoke58Chits } from '../src/game/smoke';

describe('⅝" Smoke counters on the board', () => {
  it('shows drifting Dispersed SMOKE on gray counters and original SMOKE on white ones (ASLRB A24.61)', () => {
    const chits = smoke58Chits({ smoke58: 'smoke@ge,smoke.d@ru,smoke.d@drift~T3~1' });
    expect(chits.map((c) => c.marker)).toEqual(['Smk3', 'Smk2', 'Smk2gr']);
    expect(chits[2]!.label).toBe('Drifting Smoke from a Blaze (+2)');
  });

  it('names a numbered counter\'s drift for its source, and drifting WP as such (ASLRB A24.61)', () => {
    const chits = smoke58Chits({ smoke58: 'smoke@ge#1,smoke.d@drift~T3#1~1,wp.d@drift~T4#2~1' });
    expect(chits.map((c) => [c.marker, c.label])).toEqual([
      ['Smk3', 'Smoke (+3)'],
      ['Smk2gr', 'Drifting Smoke from a SMOKE counter (+2)'],
      ['WP1gr', 'Drifting WP (+1)'],
    ]);
  });
});
