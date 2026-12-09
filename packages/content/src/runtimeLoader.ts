import type { RecordingRuntime, VersionedRecording } from './recording';
import { RecordingRegistry } from './recording';

export interface RuntimeManifest {
  format: number;
  currentId: string;
  baselineId: string;
  runtimeIds: string[];
  /** Explicitly reviewed state-compatible release pairs. No automatic identity fallback. */
  migrations: { from: string; to: string; id: string; kind: string }[];
}

/**
 * The runtime a new or continued game runs on while no rules release has been activated. In production that is the
 * baseline, the rules every game began under before releases were recorded. On the local emulators nothing was ever
 * released, so the baseline would hold every game to those first rules while the screen offers the current ones (an
 * action the screen offers would be refused as unknown): there the newest archived runtime is used.
 */
export function unreleasedRuntimeId(manifest: Pick<RuntimeManifest, 'currentId' | 'baselineId'>, emulators: boolean): string {
  return emulators ? manifest.currentId : manifest.baselineId;
}

export function recordingLoader(manifest: RuntimeManifest, load: (id: string) => Promise<Omit<RecordingRuntime, 'id'>>) {
  const registry = new RecordingRegistry();
  const pending = new Map<string, Promise<void>>();
  const allowed = new Set(manifest.runtimeIds);
  if (manifest.format !== 1 || !allowed.has(manifest.currentId) || !allowed.has(manifest.baselineId) || manifest.runtimeIds.some((id) => !/^[a-f0-9]{64}$/.test(id))) throw new Error('Invalid runtime manifest');
  for (const migration of manifest.migrations) {
    if (migration.kind !== 'identity' || !allowed.has(migration.from) || !allowed.has(migration.to)) throw new Error('Unsupported runtime migration');
    registry.addMigration({ ...migration, migrate: (state) => state });
  }
  async function ensure(id: string) {
    if (!allowed.has(id)) throw new Error(`Unregistered recording runtime: ${id}`);
    let promise = pending.get(id);
    if (!promise) {
      promise = load(id).then((runtime) => {
        if (typeof runtime.create !== 'function') throw new Error(`Invalid runtime artifact: ${id}`);
        registry.addRuntime({ id, create: runtime.create });
      }).catch((error) => { pending.delete(id); throw error; });
      pending.set(id, promise);
    }
    await promise;
  }
  return {
    manifest,
    registry,
    ensure,
    async prepare(recording: VersionedRecording) {
      await Promise.all([...new Set([recording.initialRuntimeId, ...recording.segments.map((s) => s.runtimeId)])].map(ensure));
      return registry;
    },
    migration(from: string, to: string): string {
      const migration = manifest.migrations.find((m) => m.from === from && m.to === to);
      if (!migration) throw new Error(`Release has no approved migration: ${from} -> ${to}`);
      return migration.id;
    },
  };
}
