import type { Action } from '@asl/engine';
import type { ScenarioDef } from '@asl/rules';
import type { VersionedRecording } from './recording';

/** Internal transport envelope; it is removed before submitting an action to any engine. */
export const RECORDING_META = '__recording';
export function decodeRecordedAction(doc: { json: string; runtimeId?: string; migrationId?: string }): Action {
  const action = JSON.parse(doc.json) as Action;
  delete action[RECORDING_META];
  if (doc.runtimeId) action[RECORDING_META] = { runtimeId: doc.runtimeId, migrationId: doc.migrationId };
  return action;
}

export function storedRecording(header: { format: 1; initialRuntimeId: string; scenarioJson: string }, seed: string, recorded: Action[]): VersionedRecording {
  const segments: VersionedRecording['segments'] = [{ start: 0, runtimeId: header.initialRuntimeId }];
  let runtimeId = header.initialRuntimeId;
  const actions = recorded.map((value, start) => {
    const action = { ...value };
    const meta = action[RECORDING_META] as { runtimeId: string; migrationId?: string } | undefined;
    delete action[RECORDING_META];
    const next = meta?.runtimeId ?? header.initialRuntimeId;
    if (next !== runtimeId) {
      const segment = { start, runtimeId: next, migrationId: meta?.migrationId };
      if (start === 0) segments[0] = segment;
      else segments.push(segment);
      runtimeId = next;
    } else if (meta?.migrationId) throw new Error('Migration without runtime boundary');
    return action;
  });
  return { format: header.format, scenario: JSON.parse(header.scenarioJson) as ScenarioDef, seed, initialRuntimeId: header.initialRuntimeId, segments, actions };
}
