// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const current = 'https://asl.example/assets/index-old.js';
const latest = 'https://asl.example/assets/index-new.js';
const route = 'https://asl.example/match/saved-game?view=board#orders';

function browser(href = route, blockedStorage = false) {
  const values = new Map<string, string>();
  const replace = vi.fn();
  vi.stubGlobal('window', {
    location: { href, origin: 'https://asl.example', replace },
    get sessionStorage() {
      if (blockedStorage) throw new Error('Storage blocked');
      return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
    },
  });
  document.head.innerHTML = `<script type="module" src="${current}"></script>`;
  const fetch = vi.fn(async () => ({ ok: true, text: async () => `<script type="module" src="${latest}"></script>` }));
  vi.stubGlobal('fetch', fetch);
  return { replace, fetch };
}

beforeEach(() => vi.resetModules());
afterEach(() => { vi.unstubAllGlobals(); document.head.innerHTML = ''; });

it('fetches fresh HTML and automatically replaces the same match URL, once for concurrent failures', async () => {
  const { replace, fetch } = browser();
  const { refreshStaleGame } = await import('../src/diagnostics/gameRecovery');
  expect(await Promise.all([refreshStaleGame(true), refreshStaleGame(true)])).toEqual([true, true]);
  expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/^\/index\.html\?game-update=\d+$/), { cache: 'no-store' });
  expect(replace).toHaveBeenCalledOnce();
  const destination = new URL(replace.mock.calls[0]![0]);
  expect(destination.pathname).toBe('/match/saved-game');
  expect(destination.searchParams.get('view')).toBe('board');
  expect(destination.hash).toBe('#orders');
  expect(destination.searchParams.get('__asl_update')).toBe(latest);
  expect(await refreshStaleGame(true)).toBe(true); // A further caller waits for the existing navigation.
  expect(replace).toHaveBeenCalledOnce();
});

it('refreshes with blocked storage and prevents another navigation if the reopened page is still stale', async () => {
  const first = browser(route, true);
  const { refreshStaleGame } = await import('../src/diagnostics/gameRecovery');
  expect(await refreshStaleGame(true)).toBe(true);
  const destination = first.replace.mock.calls[0]![0] as string;
  // A new document has fresh module state and no session storage, but keeps the URL guard.
  vi.resetModules();
  const reopened = browser(destination, true);
  const next = await import('../src/diagnostics/gameRecovery');
  expect(await next.refreshStaleGame(true)).toBe(false);
  expect(reopened.replace).not.toHaveBeenCalled();
});

it('does not navigate away from the saved game when the update cannot be fetched', async () => {
  const { replace, fetch } = browser();
  fetch.mockRejectedValueOnce(new Error('offline'));
  const { refreshStaleGame } = await import('../src/diagnostics/gameRecovery');
  expect(await refreshStaleGame(true)).toBe(false);
  expect(replace).not.toHaveBeenCalled();
});
