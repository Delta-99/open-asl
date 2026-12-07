import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { recordingLoader, storedRecording, reconstructRecording, type RecordingRuntime, type RecordingStep } from '@asl/content';
import type { Action } from '@asl/engine';
import type { MatchDoc } from '@asl/platform';
import manifest from '../../../runtime-archive/manifest.json';

export const runtimeManifest = manifest;
export const runtimes = recordingLoader(manifest, async (id) => {
  const file = new URL(`./runtimes/${id}.mjs`, import.meta.url);
  // The bundle lives in functions/lib/index.js. Source-based admin tools use the repository archive.
  const source = new URL(`../../../runtime-archive/${id}.mjs`, import.meta.url);
  const bytes = await readFile(file).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return readFile(source);
  });
  if (createHash('sha256').update(bytes).digest('hex') !== id) throw new Error(`Runtime integrity check failed: ${id}`);
  return await import(`data:text/javascript;base64,${bytes.toString('base64')}`) as Omit<RecordingRuntime, 'id'>;
});

export async function replayStoredMatch(match: MatchDoc, seed: string, actions: Action[], onStep?: (step: RecordingStep) => void) {
  if (!match.recording) throw new Error('Match has no versioned recording header');
  const recording = storedRecording(match.recording, seed, actions);
  return reconstructRecording(recording, await runtimes.prepare(recording), onStep);
}
