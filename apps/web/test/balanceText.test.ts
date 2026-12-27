import { describe, expect, it } from 'vitest';
import { balanceOf } from '@asl/platform';
import { balanceText } from '../src/lobby-v2/balanceText';

describe('the Scenario Atlas balance line', () => {
  const sides = [
    { side: 'ru', name: 'Russian' },
    { side: 'ge', name: 'German' },
  ];
  it('names the leading side by its name, not its id', () => {
    expect(balanceText(balanceOf({ rankedResults: 10, draws: 0, sideWins: { ru: 6, ge: 4 } }), sides)).toBe('Leans Russian');
    expect(balanceText(balanceOf({ rankedResults: 10, draws: 0, sideWins: { ru: 3, ge: 7 } }), sides)).toBe('German favored');
    expect(balanceText(balanceOf({ rankedResults: 10, draws: 0, sideWins: { ru: 5, ge: 5 } }), sides)).toBe('Balanced');
    expect(balanceText(balanceOf({ rankedResults: 9, draws: 0, sideWins: { ru: 9 } }), sides)).toBeNull();
  });
});
