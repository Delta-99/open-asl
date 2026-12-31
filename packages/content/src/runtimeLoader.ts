import type { RecordingRuntime, VersionedRecording } from './recording';
import { RecordingRegistry } from './recording';
import { registeredBoards } from './maps';
import type { BoardSource } from './maps';
import type { BoardShape } from '@asl/rules';

/** A runtime artifact's exports. Artifacts archived before boards could be delivered at run time have no `registerBoardSource`. */
export type RuntimeModule = Omit<RecordingRuntime, 'id'> & { registerBoardSource?: (id: string, source: BoardSource, shape?: BoardShape) => void };

export interface RuntimeManifest {
  format: number;
  currentId: string;
  baselineId: string;
  runtimeIds: string[];
  /** Explicitly reviewed state-compatible release pairs. No automatic identity fallback. */
  migrations: { from: string; to: string; id: string; kind: string }[];
}

/**
 * Runtimes a deployment archives apart from the published ones, in `runtime-archive/commercial/` (left out of the public
 * export with its manifest): the rules of material the deployment may not publish. They are added to the published
 * manifest's, and the newest of them becomes the current runtime.
 */
export interface PrivateRuntimes {
  currentId: string;
  runtimeIds: string[];
  migrations: RuntimeManifest['migrations'];
}

/** The published manifest with a deployment's private runtimes added. */
export function mergeRuntimeManifests(base: RuntimeManifest, extra?: PrivateRuntimes | null): RuntimeManifest {
  if (!extra) return base;
  return {
    ...base,
    currentId: extra.currentId,
    runtimeIds: [...base.runtimeIds, ...extra.runtimeIds.filter((id) => !base.runtimeIds.includes(id))],
    migrations: [...base.migrations, ...extra.migrations],
  };
}

/** A runtime's file, relative to the runtime archive: a private runtime sits in its own folder. */
export function runtimeFileOf(extra: PrivateRuntimes | null | undefined, id: string): string {
  return extra?.runtimeIds.includes(id) ? `commercial/${id}.mjs` : `${id}.mjs`;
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

export function recordingLoader(manifest: RuntimeManifest, load: (id: string) => Promise<RuntimeModule>) {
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
        // Each game is created with the boards this host holds at that moment, which may arrive after the runtime loaded.
        const register = runtime.registerBoardSource;
        const create: RecordingRuntime['create'] = register
          ? (scenario, seed) => {
              for (const b of registeredBoards()) register(b.id, b.source, b.shape);
              return runtime.create(scenario, seed);
            }
          : runtime.create;
        registry.addRuntime({ id, create });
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
