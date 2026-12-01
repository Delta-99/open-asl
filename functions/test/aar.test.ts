import { describe, expect, it } from 'vitest';
import { aarDue } from '../src/lib/aarDoc';

/** Whether a completed match gets an after action report (`writeAarOnMatchCompleted`). */
describe('aarDue', () => {
  const result = { winner: 'am', reason: 'victory conditions', winnerUid: 'u1', loserUid: 'computer' };
  it('is a public match complete with a result', () => {
    expect(aarDue({ status: 'complete', result, visibility: 'public' })).toBe(true);
    expect(aarDue({ status: 'complete', result })).toBe(true);
  });
  it('is not a private game, an unfinished one, or an abandoned one', () => {
    expect(aarDue({ status: 'complete', result, visibility: 'private' })).toBe(false);
    expect(aarDue({ status: 'active', result: null, visibility: 'public' })).toBe(false);
    expect(aarDue({ status: 'abandoned', result: null, visibility: 'public' })).toBe(false);
    expect(aarDue(undefined)).toBe(false);
  });
});
