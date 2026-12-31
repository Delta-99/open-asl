// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { REJOIN_TTL_MS, type MatchDoc } from '@asl/platform';

const api = vi.fn(async (_name: string, _data: unknown) => ({ resumed: false }));
vi.mock('../src/auth/AuthProvider', () => ({ useMember: () => ({ user: { uid: 'me' } }) }));
vi.mock('../src/firebase', () => ({ api: (n: string, d: unknown) => api(n, d), errorOf: (e: Error) => ({ message: e.message }) }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const { PostponedRoom } = await import('../src/match/PostponedRoom');
const at = (millis: number) => ({ toDate: () => new Date(millis), toMillis: () => millis });
const scenario = { title: 'A Bridge' } as never;
const match = (rejoin: Record<string, number>): MatchDoc =>
  ({ status: 'postponed', seats: { a: { uid: 'me', displayName: 'Me' }, b: { uid: 'k', displayName: 'Kenji' } }, playerIds: ['me', 'k'], paused: { leftMs: 6 * 60_000 + 12_000, class: 'turn', side: 'a', seq: 4 }, rejoin: Object.fromEntries(Object.entries(rejoin).map(([k, v]) => [k, at(v)])) }) as unknown as MatchDoc;

let root: Root;
let host: HTMLDivElement;
const render = (m: MatchDoc) => act(() => root.render(createElement(MemoryRouter, null, createElement(PostponedRoom, { matchId: 'm1', match: m, scenario }))));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(Date.UTC(2026, 11, 28, 20));
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  api.mockClear();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

describe('a postponed match', () => {
  it('shows the stopped clock and a Rejoin that tells the server', async () => {
    render(match({}));
    expect(host.textContent).toContain('Postponed');
    expect(host.textContent).toContain('6:12 left');
    const rejoin = [...host.querySelectorAll('button')].find((b) => b.textContent === 'Rejoin')!;
    await act(async () => rejoin.click());
    expect(api).toHaveBeenCalledWith('rejoinMatch', { matchId: 'm1' });
  });
  it('waits with a countdown while my Rejoin is fresh, and says when the opponent is back', () => {
    const now = Date.now();
    render(match({ me: now - 60_000 }));
    expect(host.querySelector('.rejoin-room')).not.toBeNull();
    expect(host.textContent).toContain('9:00');
    expect(host.textContent).toContain('Not back yet');
    render(match({ me: now - 60_000, k: now }));
    expect(host.querySelector('.rejoin-seats .arrive')).not.toBeNull();
  });
  it('goes back to the card, saying so, when the opponent never comes', () => {
    render(match({ me: Date.now() - REJOIN_TTL_MS + 2000 }));
    expect(host.querySelector('.rejoin-room')).not.toBeNull();
    act(() => vi.advanceTimersByTime(3000));
    expect(host.querySelector('.rejoin-room')).toBeNull();
    expect(host.textContent).toContain('Kenji did not come back in time');
    expect([...host.querySelectorAll('button')].some((b) => b.textContent === 'Rejoin')).toBe(true);
  });
});
