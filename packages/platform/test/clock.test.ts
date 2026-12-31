import { describe, expect, it } from 'vitest';
import { DEFAULT_PACE, allowanceMs, availablePace, formatLeft, paceDef } from '../src/clock';

describe('clock', () => {
  it('falls back to the default pace for unknown or missing paces', () => {
    expect(paceDef(undefined).id).toBe(DEFAULT_PACE);
    expect(paceDef('nope' as never).id).toBe(DEFAULT_PACE);
  });
  it('the default pace can actually be chosen', () => {
    expect(availablePace(DEFAULT_PACE)).toBe(true);
  });
  it('gives interrupts less time than turns at every pace', () => {
    for (const p of ['live', 'daily'] as const) expect(allowanceMs(p, 'interrupt')).toBeLessThan(allowanceMs(p, 'turn'));
  });
  it('gives a setup more time than a move, and a refit step a clock of its own', () => {
    expect(allowanceMs('live', 'setup')).toBe(20 * 60_000);
    expect(allowanceMs('live', 'refit')).toBe(10 * 60_000);
    for (const p of ['live', 'daily'] as const) expect(allowanceMs(p, 'setup')).toBeGreaterThanOrEqual(allowanceMs(p, 'turn'));
  });
  it("scales each class by the scenario's profile, but never a window's fixed wait", () => {
    expect(allowanceMs('live', 'setup', { setup: 2.25 })).toBe(45 * 60_000);
    expect(allowanceMs('live', 'turn', { setup: 2.25 })).toBe(10 * 60_000);
    expect(allowanceMs('live', 'window', { turn: 3 } as never)).toBe(allowanceMs('live', 'window'));
  });
  it('formats what is left', () => {
    expect(formatLeft(9 * 60_000 + 41_000)).toBe('9:41');
    expect(formatLeft(5 * 3600_000)).toBe('5 h 0 min');
    expect(formatLeft(2 * 86400_000 + 3 * 3600_000)).toBe('2 d 3 h');
    expect(formatLeft(-5)).toBe('0:00');
  });
});
