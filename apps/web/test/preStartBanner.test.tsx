// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { MatchDoc } from '@asl/platform';

vi.mock('../src/auth/AuthProvider', () => ({ useMember: () => ({ user: { uid: 'me' } }) }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const { PreStartBanner, untilStart } = await import('../src/match/PreStartBanner');
const at = (millis: number) => ({ toDate: () => new Date(millis), toMillis: () => millis });
const scenario = { title: 'A Bridge', sides: [{ side: 'a', name: 'Reds' }, { side: 'b', name: 'Blues', setupFirst: true }] } as never;
const START = Date.UTC(2026, 11, 29, 20);
const match = (booked: boolean): MatchDoc =>
  ({ status: 'staged', seats: { a: { uid: 'me', displayName: 'Me' }, b: booked ? { uid: 'k', displayName: 'Kenji' } : null }, clockFrom: booked ? at(START) : null, stagedSetups: ['a'], actionCount: 1, summary: { toMove: 'b' } }) as unknown as MatchDoc;

let root: Root;
let host: HTMLDivElement;
const onReview = vi.fn();
const render = (m: MatchDoc, review: string | null = null) => act(() => root.render(createElement(PreStartBanner, { match: m, scenario, review, onReview })));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START - 26 * 3600_000);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  onReview.mockClear();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

describe('the pre-start banner', () => {
  it('counts down to the start and offers both setups, mine or theirs for review once the opponent has booked', () => {
    render(match(true));
    expect(host.textContent).toContain('1d 02h 00m');
    const buttons = [...host.querySelectorAll('.prestart-review button')] as HTMLButtonElement[];
    expect(buttons.map((b) => b.textContent)).toEqual(['Both', 'Mine', 'Theirs']);
    expect(buttons[0]!.getAttribute('aria-checked')).toBe('true');
    act(() => buttons[2]!.click());
    expect(onReview).toHaveBeenCalledWith('b');
    act(() => buttons[1]!.click());
    expect(onReview).toHaveBeenCalledWith('a');
  });
  it('shows the chosen side as checked, and no review control before anyone has booked', () => {
    render(match(true), 'b');
    expect(host.querySelector('.prestart-review button[aria-checked="true"]')?.textContent).toBe('Theirs');
    render(match(false));
    expect(host.querySelector('.prestart-review')).toBeNull();
  });
  it('names the card\'s first side for the first setup until a setup is made, whoever moves first', () => {
    render({ ...match(false), stagedSetups: [], actionCount: 0, summary: { toMove: 'a' } } as unknown as MatchDoc);
    expect(host.querySelectorAll('.prestart-stages li')[1]!.textContent).toContain('Blues');
  });
  it('formats the time to the start', () => {
    expect(untilStart(3 * 3600_000 + 5 * 60_000)).toBe('3h 05m');
    expect(untilStart(12 * 60_000 + 9_000)).toBe('12m 09s');
  });
});
