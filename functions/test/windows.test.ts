import { describe, expect, it } from 'vitest';
import type { Decision, GameState } from '@asl/engine';
import { CZ_DEF_ID, CZ_WINDOW, type CzWindowData } from '@asl/rules';
import { ALL_SCENARIOS, newSk1Game } from '@asl/content';
import { PACES, WINDOW_SECONDS, allowanceMs } from '@asl/platform';
import { closingChoice } from '../src/lib/windows';

/** The full ASL concealment test bed with a Russian "?" stack and an open window of the given kind. */
function withWindow(data: CzWindowData): { engine: ReturnType<typeof newSk1Game>['engine']; state: GameState } {
  const g = newSk1Game(ALL_SCENARIOS.find((s) => s.id === 'asl-testbed-concealment')!, 'windows');
  const cz = (id: string) => ({ id, defId: CZ_DEF_ID, side: 'ru', loc: { kind: 'hex' as const, hex: 'uK5' }, tags: {} });
  const window: Decision = { id: 'dw', kind: CZ_WINDOW, owner: 'ru', deadlineClass: 'window', data: data as unknown as Record<string, unknown> };
  return { engine: g.engine, state: { ...g.state, pieces: { ...g.state.pieces, q1: cz('q1'), q2: cz('q2'), q3: cz('q3') }, decisions: [window] } };
}

describe('closing a window (A12.1 footnote 18: the same wait whatever the answer)', () => {
  const checks: CzWindowData = { window: 'checks', loc: 'uK5', stacks: ['uK5'], max: 2, fallback: { n: 2 } };

  it('plays the early answer given at this position, else the standing order, else the engine\'s own', () => {
    const { engine, state } = withWindow(checks);
    expect(closingChoice(engine, state, 7, { seq: 7, side: 'ru', choice: { n: 1 } }, undefined)).toEqual({ n: 1 });
    // An answer given at another position, by the other seat, or out of range is ignored.
    expect(closingChoice(engine, state, 7, { seq: 6, side: 'ru', choice: { n: 1 } }, undefined)).toEqual({ n: 2 });
    expect(closingChoice(engine, state, 7, { seq: 7, side: 'ge', choice: { n: 1 } }, undefined)).toEqual({ n: 2 });
    expect(closingChoice(engine, state, 7, { seq: 7, side: 'ru', choice: { n: 5 } }, undefined)).toEqual({ n: 2 });
    // "Rolls as N units" on any "?" of the stack.
    expect(closingChoice(engine, state, 7, undefined, { mode: 'auto', orders: { q2: { rollsAs: 1 } } })).toEqual({ n: 1 });
  });

  it('the standing orders\' defaults: strip on for a "?" stack, off for a hidden unit; no HIP given up to deny', () => {
    const strip = withWindow({ window: 'strip', loc: 'uK9', stacks: ['uK5'], units: [], fallback: { yes: true } });
    expect(closingChoice(strip.engine, strip.state, 1, undefined, undefined)).toEqual({ yes: true });
    expect(closingChoice(strip.engine, strip.state, 1, undefined, { orders: { q1: { strip: false } } })).toEqual({ yes: false });
    const hidden = withWindow({ window: 'strip', loc: 'uK9', stacks: [], units: ['h1'], fallback: { yes: false } });
    expect(closingChoice(hidden.engine, hidden.state, 1, undefined, undefined)).toEqual({ yes: false });
    expect(closingChoice(hidden.engine, hidden.state, 1, undefined, { orders: { h1: { strip: true } } })).toEqual({ yes: true });
    const deny = withWindow({ window: 'deny', units: ['h1', 'h2'], fallback: { units: [] } });
    expect(closingChoice(deny.engine, deny.state, 1, undefined, { orders: { h2: { deny: true } } })).toEqual({ units: ['h2'] });
  });

  it('a window lasts the same fixed time at every pace and is no clock\'s', () => {
    for (const p of PACES) expect(allowanceMs(p.id, 'window')).toBe(WINDOW_SECONDS * 1000);
  });
});
