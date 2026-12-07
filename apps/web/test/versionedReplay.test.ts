import { expect, it, vi } from 'vitest';
import { RecordingRegistry, type VersionedRecording } from '@asl/content';
import type { Engine, GameState } from '@asl/engine';
import type { ScenarioDef } from '@asl/rules';
import { buildVersionedReplay, extendVersionedReplay } from '../src/match/replayTimeline';

it('extends live replay through a rules boundary without repeating old moves, retaining frame engines', () => {
  const registry = new RecordingRegistry();
  const submits = [1, 10].map((increment) => vi.fn((state: GameState) => ({ state: { ...state, turn: state.turn + increment }, events: [] })));
  const engines = submits.map((submit) => ({ submit } as unknown as Engine));
  ['A', 'B'].forEach((id, i) => registry.addRuntime({ id, create: () => ({ engine: engines[i]!, state: { turn: 0 } as GameState, events: [] }) }));
  registry.addMigration({ id: 'A-B', from: 'A', to: 'B', migrate: (s) => s });
  const action = { type: 'move', side: 'a', decisionId: 'd' };
  const recording: VersionedRecording = { format: 1, initialRuntimeId: 'A', seed: 'seed', scenario: {} as ScenarioDef, segments: [{ start: 0, runtimeId: 'A' }], actions: [action] };
  const first = buildVersionedReplay(recording, registry);
  const next = extendVersionedReplay(first, { ...recording, segments: [...recording.segments, { start: 1, runtimeId: 'B', migrationId: 'A-B' }], actions: [action, action] }, registry);
  expect(next.error).toBeNull();
  expect(next.frames.map((f) => f.state.turn)).toEqual([0, 1, 11]);
  expect(next.frames[1]!.engine).toBe(engines[0]);
  expect(next.frames[2]!.engine).toBe(engines[1]);
  expect(submits[0]).toHaveBeenCalledTimes(1);
  expect(first.frames).toHaveLength(2);
});
