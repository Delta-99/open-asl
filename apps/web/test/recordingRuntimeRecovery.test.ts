import { beforeEach, expect, it, vi } from 'vitest';
import type { Action } from '@asl/engine';
import type { MatchDoc } from '@asl/platform';

const test = vi.hoisted(() => ({
  known: 'a'.repeat(64), future: 'b'.repeat(64), offline: 'c'.repeat(64),
  refresh: vi.fn(), active: vi.fn(), load: vi.fn(),
}));
vi.mock('../../../runtime-archive/manifest.json', () => ({ default: {
  format: 1, currentId: test.known, baselineId: test.known,
  runtimeIds: [test.known, test.offline], migrations: [],
} }));
vi.mock('../../../packages/content/src/commercial/runtimes', () => ({ PRIVATE_RUNTIMES: null }));
vi.mock('../src/firebase', () => ({ activeRuntimeId: test.active }));
vi.mock('../src/diagnostics/gameRecovery', async (original) => {
  const recovery = await original<typeof import('../src/diagnostics/gameRecovery')>();
  return { ...recovery, loadGameUpdate: () => recovery.loadGameUpdate(() => test.refresh(true)) };
});
vi.mock('@asl/content', async (original) => {
  const content = await original<typeof import('@asl/content')>();
  return { ...content, recordingLoader: (manifest: Parameters<typeof content.recordingLoader>[0]) => content.recordingLoader(manifest, test.load) };
});
import { prepareRecording } from '../src/match/recordingRuntime';

const match = (id: string, status = 'active') => ({
  mode: 'computer', status, seed: 'stale-browser',
  recording: { format: 1, initialRuntimeId: id, scenarioJson: '{}' },
}) as MatchDoc;

beforeEach(() => {
  vi.clearAllMocks();
  test.refresh.mockResolvedValue(false); // Offline, or the automatic update was already tried.
  test.active.mockResolvedValue(test.known);
  test.load.mockResolvedValue({ create: vi.fn() });
});

it('recovers an old tab opening a new private game before the live-release check', async () => {
  await expect(prepareRecording(match(test.future), [], true)).rejects.toThrow('The game update could not be loaded');
  expect(test.refresh).toHaveBeenCalledExactlyOnceWith(true);
  expect(test.active).not.toHaveBeenCalled();
  expect(test.load).not.toHaveBeenCalled();
});

it('also recovers a completed replay containing an unknown earlier rules segment', async () => {
  const actions = [test.known, test.future, test.known].map((runtimeId) => ({
    type: 'endPhase', side: 'am', decisionId: 'd', __recording: { runtimeId, migrationId: runtimeId === test.future ? 'release' : undefined },
  })) as Action[];
  await expect(prepareRecording(match(test.known, 'complete'), actions)).rejects.toThrow('The game update could not be loaded');
  expect(test.refresh).toHaveBeenCalledExactlyOnceWith(true);
  expect(test.load).not.toHaveBeenCalled();
});

it('automatically updates a private game without surfacing the runtime error during navigation', async () => {
  test.refresh.mockResolvedValue(true);
  const settled = vi.fn();
  void prepareRecording(match(test.future), [], true).then(settled, settled);
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(test.refresh).toHaveBeenCalledExactlyOnceWith(true);
  expect(settled).not.toHaveBeenCalled();
  expect(test.load).not.toHaveBeenCalled();
});

it('loads recognized recordings normally without refreshing', async () => {
  expect(await prepareRecording(match(test.known), [], true)).toBe(test.known);
  expect(test.load).toHaveBeenCalledExactlyOnceWith(test.known);
  expect(test.refresh).not.toHaveBeenCalled();
});

it('does not classify a network failure as an unknown rules release', async () => {
  test.load.mockRejectedValueOnce(new Error('offline'));
  await expect(prepareRecording(match(test.offline), [])).rejects.toThrow('offline');
  expect(test.refresh).not.toHaveBeenCalled();
});

it('still refuses invalid runtime identifiers without loading them or refreshing', async () => {
  await expect(prepareRecording(match('https://example.test/arbitrary.js'), [])).rejects.toThrow('Unregistered recording runtime');
  expect(test.refresh).not.toHaveBeenCalled();
  expect(test.load).not.toHaveBeenCalled();
});
