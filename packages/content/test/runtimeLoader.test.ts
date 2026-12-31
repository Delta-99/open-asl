import { describe, expect, it, vi } from 'vitest';
import { recordingLoader, unreleasedRuntimeId } from '../src/runtimeLoader';
import { decodeRecordedAction, storedRecording } from '../src/storedRecording';
import type { RecordingRuntime } from '../src/recording';
import { registerBoardSource, type BoardSource } from '../src/maps';
const a = 'a'.repeat(64), b = 'b'.repeat(64);
const manifest = { format: 1, currentId: b, baselineId: a, runtimeIds: [a, b], migrations: [{ id: 'a-b', from: a, to: b, kind: 'identity' }] };
const create = (() => { throw new Error('unused'); }) as RecordingRuntime['create'];
const header = { format: 1 as const, initialRuntimeId: a, scenarioJson: '{}' };
const doc = (runtimeId?: string, migrationId?: string) => ({ json: JSON.stringify({ type: 'move', side: 'a', decisionId: 'd', __recording: { runtimeId: 'forged' } }), runtimeId, migrationId });

describe('runtime loading and stored recordings', () => {
  it('runs games on the baseline until a release, except on the local emulators, which run the newest runtime', () => {
    expect(unreleasedRuntimeId(manifest, false)).toBe(a);
    expect(unreleasedRuntimeId(manifest, true)).toBe(b);
  });

  it('loads an allowlisted runtime once for concurrent readers', async () => {
    const load = vi.fn(async () => ({ create }));
    const loader = recordingLoader(manifest, load);
    await Promise.all([loader.ensure(a), loader.ensure(a)]);
    expect(load).toHaveBeenCalledTimes(1);
    expect(loader.registry.runtime(a).create).toBe(create);
    await expect(loader.ensure('https://example.com/evil')).rejects.toThrow('Unregistered');
    expect(load).toHaveBeenCalledTimes(1);
  });
  it('hands a runtime the boards registered by the time each game is created', async () => {
    const register = vi.fn();
    const made = vi.fn(create);
    const loader = recordingLoader(manifest, async () => ({ create: made, registerBoardSource: register }));
    await loader.ensure(b);
    const source = { hexes: {}, roadHexsides: [], raster: '' } as unknown as BoardSource;
    registerBoardSource('zz-runtime-test', source);
    expect(() => loader.registry.runtime(b).create({} as never, 's')).toThrow('unused');
    expect(register).toHaveBeenCalledWith('zz-runtime-test', source, undefined);
    expect(made).toHaveBeenCalledTimes(1);
  });
  it('retries a failed artifact fetch without caching the failure', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ create });
    const loader = recordingLoader(manifest, load);
    await expect(loader.ensure(a)).rejects.toThrow('offline');
    await loader.ensure(a);
    expect(load).toHaveBeenCalledTimes(2);
  });
  it('requires a reviewed migration, including when jumping multiple deployments', () => {
    const loader = recordingLoader(manifest, async () => ({ create }));
    expect(loader.migration(a, b)).toBe('a-b');
    expect(() => loader.migration(b, a)).toThrow('no approved migration');
  });
  it('uses trusted document metadata, strips injected metadata and derives boundaries', () => {
    const actions = [decodeRecordedAction(doc()), decodeRecordedAction(doc(b, 'a-b')), decodeRecordedAction(doc(b))];
    const recording = storedRecording(header, 'seed', actions);
    expect(recording.segments).toEqual([{ start: 0, runtimeId: a }, { start: 1, runtimeId: b, migrationId: 'a-b' }]);
    expect(recording.actions.every((action) => !('__recording' in action))).toBe(true);
    expect(storedRecording(header, 'seed', actions.slice(0, 1)).segments).toHaveLength(1);
  });
  it('keeps an empty game’s original initialization when its first move uses new rules', () => {
    const recording = storedRecording(header, 'seed', [decodeRecordedAction(doc(b, 'a-b'))]);
    expect(recording.initialRuntimeId).toBe(a);
    expect(recording.segments).toEqual([{ start: 0, runtimeId: b, migrationId: 'a-b' }]);
  });
});
