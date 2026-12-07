import { expect, it, vi } from 'vitest';
import { gameUpdateUrl, loadGameUpdate, recoverGameBuild, type GameRecoveryEnv } from '../src/diagnostics/gameRecovery';

function environment(current = '/assets/old.js', latest = '/assets/new.js') {
  const saved = new Map<string, string>();
  return {
    currentEntry: current, latestEntry: vi.fn(async () => latest),
    storage: { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => { saved.set(key, value); } },
    reload: vi.fn(), active: () => true,
  } satisfies GameRecoveryEnv;
}

it('automatically reloads a locked game when hosting has a newer entry script', async () => {
  const env = environment();
  expect(await recoverGameBuild(env)).toBe(true);
  expect(env.reload).toHaveBeenCalledOnce();
});
it('keeps ordinary recovery for two screens running the same build', async () => {
  const env = environment('/assets/current.js', '/assets/current.js');
  expect(await recoverGameBuild(env)).toBe(false);
  expect(env.reload).not.toHaveBeenCalled();
});
it('refreshes once when rules activate without changing the already-staged website', async () => {
  const env = environment('/assets/current.js', '/assets/current.js');
  expect(await recoverGameBuild(env, true)).toBe(true);
  expect(await recoverGameBuild(env, true)).toBe(false);
  expect(env.reload).toHaveBeenCalledOnce();
});
it('survives a reload that receives stale HTML without another automatic reload', async () => {
  const env = environment();
  await recoverGameBuild(env);
  const nextPage = { ...env, reload: vi.fn() };
  expect(await recoverGameBuild(nextPage)).toBe(false);
  expect(nextPage.reload).not.toHaveBeenCalled();
  nextPage.latestEntry.mockResolvedValue('/assets/even-newer.js');
  expect(await recoverGameBuild(nextPage)).toBe(true);
});
it('does not refresh for an offline check, blocked storage, or a board already closed', async () => {
  const offline = environment();
  offline.latestEntry.mockRejectedValue(new Error('offline'));
  expect(await recoverGameBuild(offline)).toBe(false);
  expect(await recoverGameBuild({ ...environment(), storage: undefined })).toBe(false);
  expect(await recoverGameBuild({ ...environment(), storage: { getItem: () => { throw new Error('blocked'); }, setItem: () => {} } })).toBe(false);
  const closed = environment();
  closed.active = () => false;
  expect(await recoverGameBuild(closed)).toBe(false);
  expect(closed.reload).not.toHaveBeenCalled();
});

it('reopens the same game using a new URL while preserving its query and fragment', () => {
  const href = 'https://asl.example/match/saved-game?view=replay#turn-3';
  const latest = 'https://asl.example/assets/index-new.js';
  const url = new URL(gameUpdateUrl(href, latest));
  expect(url.origin + url.pathname).toBe('https://asl.example/match/saved-game');
  expect(url.searchParams.get('view')).toBe('replay');
  expect(url.hash).toBe('#turn-3');
  expect(url.searchParams.get('__asl_update')).toBe(latest);
  expect(url.href).not.toBe(href);
});

it.each([undefined, { getItem: () => { throw new Error('blocked'); }, setItem: () => {} }])('recovers once using the URL when storage is unavailable: %s', async (storage) => {
  const env = { ...environment(), storage, attemptedEntry: null };
  expect(await recoverGameBuild(env, true)).toBe(true);
  expect(env.reload).toHaveBeenCalledExactlyOnceWith('/assets/new.js');
  const reopened = { ...env, attemptedEntry: '/assets/new.js', reload: vi.fn() };
  expect(await recoverGameBuild(reopened, true)).toBe(false);
  expect(reopened.reload).not.toHaveBeenCalled();
  // A later deployment can still recover this tab.
  reopened.latestEntry.mockResolvedValue('/assets/newer.js');
  expect(await recoverGameBuild(reopened, true)).toBe(true);
});

it('keeps loading while automatic navigation starts, without a transient unavailable-game error', async () => {
  const refresh = vi.fn(async () => true);
  const settled = vi.fn();
  void loadGameUpdate(refresh).then(settled, settled);
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(refresh).toHaveBeenCalledOnce();
  expect(settled).not.toHaveBeenCalled();
});

it('reports a failed automatic update without asking for a manual hard refresh', async () => {
  await expect(loadGameUpdate(async () => false)).rejects.toThrow('The game update could not be loaded');
});
