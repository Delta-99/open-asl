import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { recordingLoader, storedRecording, reconstructRecording, type RecordingRuntime, type RecordingStep } from '@asl/content';
import type { Action } from '@asl/engine';
import type { MatchDoc } from '@asl/platform';
import manifest from '../../../runtime-archive/manifest.json';

/**
 * Where a runtime's module may be, in order: beside the bundle (functions/lib/runtimes, copied there by build.mjs), then the
 * repository's archive as seen from the bundle (functions/lib/index.js), then as seen from this source file
 * (functions/src/lib, for source-based admin tools and tests).
 */
export function runtimeFiles(id: string, base: string | URL = import.meta.url): URL[] {
  return [new URL(`./runtimes/${id}.mjs`, base), new URL(`../../runtime-archive/${id}.mjs`, base), new URL(`../../../runtime-archive/${id}.mjs`, base)];
}

/** A runtime module's bytes from the first of its places that holds it. */
export async function readRuntime(id: string, base: string | URL = import.meta.url): Promise<Buffer> {
  let missing: unknown;
  for (const file of runtimeFiles(id, base)) {
    try {
      return await readFile(file);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      missing ??= error;
    }
  }
  throw missing;
}

export const runtimeManifest = manifest;
export const runtimes = recordingLoader(manifest, async (id) => {
  const bytes = await readRuntime(id);
  if (createHash('sha256').update(bytes).digest('hex') !== id) throw new Error(`Runtime integrity check failed: ${id}`);
  return await import(`data:text/javascript;base64,${bytes.toString('base64')}`) as Omit<RecordingRuntime, 'id'>;
});

export async function replayStoredMatch(match: MatchDoc, seed: string, actions: Action[], onStep?: (step: RecordingStep) => void) {
  if (!match.recording) throw new Error('Match has no versioned recording header');
  const recording = storedRecording(match.recording, seed, actions);
  return reconstructRecording(recording, await runtimes.prepare(recording), onStep);
}
