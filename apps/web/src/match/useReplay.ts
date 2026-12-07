import { storedRecording } from '@asl/content';
import type { MatchRecordingHeader } from '@asl/platform';
import { runtimes } from './recordingRuntime';
import { useMemo, useRef } from 'react';
import type { Action } from '@asl/engine';
import type { ScenarioDef } from '@asl/rules';
import { buildReplay, buildVersionedReplay, extendVersionedReplay, extendReplay, type Replay } from './replayTimeline';

/**
 * A recording replayed once, every step kept; actions recorded later (a match still being played) carry it on rather
 * than replaying it from the start.
 */
export function useReplay(scenario: ScenarioDef, seed: string, actions: Action[], recording?: MatchRecordingHeader): Replay {
  const built = useRef<{ key: string; actions: Action[]; replay: Replay } | null>(null);
  return useMemo(() => {
    const key = JSON.stringify([seed, recording ?? scenario]);
    const prev = built.current?.key === key ? built.current : null;
    if (recording) {
      const saved = storedRecording(recording, seed, actions);
      const prefix = prev && actions.length >= prev.actions.length && prev.actions.every((action, i) => JSON.stringify(action) === JSON.stringify(actions[i]));
      const next = prefix ? extendVersionedReplay(prev.replay, saved, runtimes.registry) : buildVersionedReplay(saved, runtimes.registry);
      built.current = { key, actions, replay: next };
      return next;
    }
    const kept = prev ? prev.replay.frames.length - 1 : 0;
    const same = prev && actions.length >= kept && (kept === 0 || JSON.stringify(actions[kept - 1]) === JSON.stringify(prev.actions[kept - 1]));
    const next = prev && same ? extendReplay(prev.replay, actions) : buildReplay(scenario, seed, actions);
    built.current = { key, actions, replay: next };
    return next;
  }, [scenario, seed, actions, recording]);
}
