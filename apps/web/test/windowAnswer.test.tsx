// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { CzChoice } from '@asl/rules';
import { useNow } from '../src/ui/time';
import { useWindowAnswer } from '../src/match/useWindowAnswer';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/*
 * A window's fixed time online (ASLRB A12.1 footnote 18): its handles turn grey at the deadline itself, and an answer
 * refused as too late never takes back the one the server already holds.
 */

let root: Root | null = null;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
  vi.setSystemTime(1_000_000);
  root = createRoot(document.createElement('div'));
});
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  vi.useRealTimers();
});

describe('the countdown reads the time at the deadline itself', () => {
  let left: number | null = null;
  function Clock({ due }: { due: number }) {
    const now = useNow(250, due);
    left = Math.max(0, Math.ceil((due - now) / 1000));
    return null;
  }

  it('a deadline between two ticks: 0 ("Time\'s up") at the deadline, not on the next tick', () => {
    const due = Date.now() + 1_100;
    act(() => root!.render(createElement(Clock, { due })));
    expect(left).toBe(2);
    act(() => vi.advanceTimersByTime(1_099));
    expect(left).toBe(1);
    act(() => vi.advanceTimersByTime(1));
    expect(left).toBe(0);
  });
});

describe('the answer the server holds stays shown', () => {
  const JOIN: CzChoice = { units: ['r1'] };
  const GO: CzChoice = { units: ['r1'], go: true } as unknown as CzChoice;
  let seen: ReturnType<typeof useWindowAnswer> | null = null;
  function Owner({ seq, send }: { seq: number; send: (seq: number, c: CzChoice) => Promise<void> }) {
    seen = useWindowAnswer(seq, send, (e) => (e as { code?: string }).code);
    return null;
  }

  it('an answer in time, then one refused as too late: the first is still shown, and the seat is told its time was up', async () => {
    const send = vi.fn(async (_seq: number, c: CzChoice) => {
      if (c === GO) throw Object.assign(new Error("Time's up"), { code: 'time-up' });
    });
    act(() => root!.render(createElement(Owner, { seq: 7, send })));
    await act(async () => seen!.answer(JOIN));
    expect(seen!.held).toEqual(JOIN);
    await act(async () => seen!.answer(GO));
    expect(seen!.held).toEqual(JOIN);
    expect(seen!.timeUp).toBe(true);
  });

  it('the later answer shows while on its way; a refusal falls back to the one before, even if that one is still on its way', async () => {
    let releaseJoin: () => void = () => {};
    let refuseGo: (e: unknown) => void = () => {};
    const send = (_seq: number, c: CzChoice) => new Promise<void>((ok, no) => (c === JOIN ? (releaseJoin = ok) : (refuseGo = no)));
    act(() => root!.render(createElement(Owner, { seq: 7, send })));
    let a: Promise<void> = Promise.resolve();
    let b: Promise<void> = Promise.resolve();
    act(() => void (a = seen!.answer(JOIN)));
    act(() => void (b = seen!.answer(GO)));
    expect(seen!.held).toBe(GO);
    await act(async () => {
      refuseGo(Object.assign(new Error('x'), { code: 'time-up' }));
      await b;
    });
    expect(seen!.held).toBe(JOIN);
    await act(async () => {
      releaseJoin();
      await a;
    });
    expect(seen!.held).toBe(JOIN);
  });

  it('a new window starts with no answer held', async () => {
    const send = vi.fn(async () => {});
    act(() => root!.render(createElement(Owner, { seq: 7, send })));
    await act(async () => seen!.answer(JOIN));
    act(() => root!.render(createElement(Owner, { seq: 9, send })));
    expect(seen!.held).toBeNull();
    expect(seen!.timeUp).toBe(false);
  });
});
