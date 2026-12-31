import { describe, expect, it } from 'vitest';
import { longWord } from '../src/board/ActionWheel';

describe('a wheel label with a word too long to sit beside its icon', () => {
  it('ten letters fit beside an icon; eleven or more set the label closer with the icon above', () => {
    expect(longWord('Hidden Roadblock toward M17')).toBe(false);
    expect(longWord('Leadership')).toBe(false);
    expect(longWord('Stone-wall Squad: 2-1-8 (7 of 7 left)')).toBe(false);
    expect(longWord('Fire flamethrower')).toBe(true);
    expect(longWord('Entrenchment')).toBe(true);
  });
  it('text with no spaces between words is left to break where its script allows', () => {
    expect(longWord('火炎放射器で射撃する')).toBe(false);
  });
});
