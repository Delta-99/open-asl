import { beforeEach, expect, it, vi } from 'vitest';
import { readFile } from 'node:fs/promises';
import type { MatchDoc } from '@asl/platform';
import { scenarioById } from '@asl/content';
import manifest from '../../../runtime-archive/manifest.json';

const release = vi.hoisted(() => ({ active: '', reads: vi.fn() }));
vi.mock('../src/firebase', () => ({ activeRuntimeId: async () => { release.reads(); return release.active; } }));
// Load the same immutable artifacts as the browser, through Node's supported data URL imports.
vi.mock('@asl/content', async (original) => {
  const content = await original<typeof import('@asl/content')>();
  return { ...content, recordingLoader: (m: Parameters<typeof content.recordingLoader>[0]) => content.recordingLoader(m, async (id) => {
    const source = await readFile(new URL(`../../../runtime-archive/${id}.mjs`, import.meta.url));
    return import(`data:text/javascript;base64,${source.toString('base64')}`);
  }) };
});
import { prepareRecording, restoreLocalRecording, runtimes } from '../src/match/recordingRuntime';

const match = {
  status: 'active', seed: 'rollout-test',
  recording: { format: 1, initialRuntimeId: manifest.baselineId, scenarioJson: JSON.stringify(scenarioById('lma-9')!) },
} as MatchDoc;
beforeEach(() => { release.active = manifest.baselineId; release.reads.mockClear(); });

it('new hosting continues an active game using the server’s older runtime until activation', async () => {
  const target = await prepareRecording(match, [], true);
  expect(target).toBe(manifest.baselineId);
  const restored = restoreLocalRecording(match, [], target);
  const old = runtimes.registry.runtime(manifest.baselineId).create(JSON.parse(match.recording!.scenarioJson), match.seed!);
  expect(restored.state).toEqual(old.state);
  expect(restored.engine.currentDecision(restored.state)).toEqual(old.engine.currentDecision(old.state));
});

it('activation selects the approved migration without changing the initial recording', async () => {
  release.active = manifest.currentId;
  const target = await prepareRecording(match, [], true);
  expect(target).toBe(manifest.currentId);
  expect(() => restoreLocalRecording(match, [], target)).not.toThrow();
  expect(match.recording!.initialRuntimeId).toBe(manifest.baselineId);
});

it('historical replay does not depend on the live release registry', async () => {
  release.active = 'unavailable-future-runtime';
  expect(await prepareRecording({ ...match, status: 'complete' }, [], false)).toBeUndefined();
  expect(() => restoreLocalRecording({ ...match, status: 'complete' }, [])).not.toThrow();
  expect(release.reads).not.toHaveBeenCalled();
});
