import { describe, expect, it } from 'vitest';
import { REJOIN_TTL_MS, type Deadline, type MatchDoc } from '@asl/platform';
import { bothBack, pauseClock, postponeRefusal, rejoinFresh, resumeClock } from '../src/lib/postpone';

const ts = (millis: number) => ({ toMillis: () => millis }) as unknown as Deadline['at'];
const at = Date.UTC(2026, 11, 28, 20, 0);
const deadline = (left: number, cls: Deadline['class'] = 'turn'): Deadline => ({ at: ts(at + left), class: cls, side: 'ge', seq: 41 });
const live = (d: Deadline | null): Pick<MatchDoc, 'mode' | 'status' | 'deadline' | 'result'> => ({ mode: 'online', status: 'active', deadline: d, result: null });

describe('postponing a match', () => {
  it('is open to an online match under way with time on its clock', () => {
    expect(postponeRefusal(live(deadline(5 * 60_000)), at)).toBeNull();
    expect(postponeRefusal(live(null), at)).toBeNull();
  });
  it('is refused during a window, once the clock has run out, or for a match not under way', () => {
    expect(postponeRefusal(live(deadline(3000, 'window')), at)).toMatch(/window/);
    expect(postponeRefusal(live(deadline(-1)), at)).toMatch(/claimed/);
    expect(postponeRefusal({ ...live(null), status: 'complete' }, at)).toMatch(/not under way/);
    expect(postponeRefusal({ ...live(null), mode: 'hotseat' }, at)).toMatch(/online/);
  });
  it('keeps the time its owner had left, and gives it back from the moment both return', () => {
    const paused = pauseClock(deadline(7 * 60_000, 'setup'), at)!;
    expect(paused).toEqual({ leftMs: 7 * 60_000, class: 'setup', side: 'ge', seq: 41 });
    const later = at + 3 * 86_400_000;
    expect(resumeClock(paused, later, (m) => m)).toEqual({ at: later + 7 * 60_000, class: 'setup', side: 'ge', seq: 41 });
    expect(pauseClock(null, at)).toBeNull();
    expect(resumeClock(null, later, (m) => m)).toBeNull();
  });
});

describe('rejoining a postponed match', () => {
  const match = (rejoin: Record<string, number>) => ({ playerIds: ['a', 'b'], rejoin: Object.fromEntries(Object.entries(rejoin).map(([k, v]) => [k, ts(v)])) });
  it('resumes only when the opponent has a Rejoin waiting', () => {
    expect(bothBack(match({}), 'a', at)).toBe(false);
    expect(bothBack(match({ b: at - 60_000 }), 'a', at)).toBe(true);
  });
  it("lapses a Rejoin the opponent never answered: it must be clicked again", () => {
    expect(rejoinFresh(ts(at - REJOIN_TTL_MS + 1), at)).toBe(true);
    expect(rejoinFresh(ts(at - REJOIN_TTL_MS), at)).toBe(false);
    expect(bothBack(match({ b: at - REJOIN_TTL_MS - 1 }), 'a', at)).toBe(false);
    expect(rejoinFresh(null, at)).toBe(false);
  });
});
