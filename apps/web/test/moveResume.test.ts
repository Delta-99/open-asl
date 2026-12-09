import { describe, expect, it } from 'vitest';
import { resumedSubgroup } from '../src/game/moveResume';

describe('a waiting subgroup taking over the move (SK1 3.3)', () => {
  it('names the units that took over from a stack that ended', () => {
    expect(resumedSubgroup({ units: ['L'], hex: 'I7' }, { units: ['s1', 's2'], hex: 'H7' })).toEqual(['s1', 's2']);
  });
  it('is null for the same stack stepping on, a stack losing units, or no move before or after', () => {
    expect(resumedSubgroup({ units: ['s1', 's2'], hex: 'H7' }, { units: ['s1', 's2'], hex: 'H8' })).toBeNull();
    expect(resumedSubgroup({ units: ['L', 's1', 's2'], hex: 'H7' }, { units: ['L'], hex: 'H7' })).toBeNull();
    expect(resumedSubgroup(null, { units: ['s1'], hex: 'H7' })).toBeNull();
    expect(resumedSubgroup({ units: ['s1'], hex: 'H7' }, null)).toBeNull();
  });
});
