import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import type { ScenarioDef } from '@asl/rules';
import { RecordingRegistry, appendRecordingAction, reconstructRecording, type VersionedRecording } from '../src/recording';

const action = { type: 'advance', side: 'a', decisionId: 'd' };
function registry() {
  const registry = new RecordingRegistry();
  for (const [id, increment] of [['A', 1], ['B', 10], ['C', 100]] as const) {
    registry.addRuntime({ id, create: () => ({
      state: { turn: 0, rng: { seed: 123 } } as unknown as GameState,
      events: [],
      engine: { submit: (state: GameState, a: typeof action) => {
        if (a.type !== 'advance') throw new Error('Illegal move');
        return { state: { ...state, turn: state.turn + increment }, events: [] };
      } } as unknown as Engine,
    }) });
  }
  for (const [from, to] of [['A', 'B'], ['B', 'C']]) registry.addMigration({ id: `${from}-${to}`, from: from!, to: to!, migrate: (state) => state });
  return registry;
}
const empty = (): VersionedRecording => ({ format: 1, scenario: {} as ScenarioDef, seed: 'seed', initialRuntimeId: 'A', segments: [{ start: 0, runtimeId: 'A' }], actions: [] });

describe('versioned recordings', () => {
  it('preserves historical outcomes across A -> B -> C and a cold reconstruction', () => {
    const r = registry();
    const a = appendRecordingAction(empty(), r, 'A', action);
    const b = appendRecordingAction(a.recording, r, 'B', action, 'A-B');
    const c = appendRecordingAction(b.recording, r, 'C', action, 'B-C');
    const turns: number[] = [];
    const cold = reconstructRecording(JSON.parse(JSON.stringify(c.recording)), registry(), (step) => turns.push(step.state.turn));
    expect(turns).toEqual([1, 11, 111]);
    expect(cold.state).toEqual(c.state);
    expect(cold.state.rng).toEqual(a.state.rng);
    expect(a.recording.segments).toHaveLength(1);
  });
  it('replays on from a mid-recording position across runtime boundaries, as from the start', () => {
    const r = registry();
    let rec = empty();
    for (const [runtime, migration] of [['A'], ['A'], ['B', 'A-B'], ['B'], ['C', 'B-C'], ['C']] as const) rec = appendRecordingAction(rec, r, runtime, action, migration).recording;
    const states: GameState[] = [];
    const full = reconstructRecording(rec, r, (step) => states.push(step.state));
    const runtimes = ['A', 'A', 'B', 'B', 'C', 'C'];
    for (let at = 1; at <= rec.actions.length; at++) {
      const seen: number[] = [];
      const resumed = reconstructRecording(rec, r, (step) => seen.push(step.actionIndex), { actionIndex: at, runtimeId: runtimes[at - 1]!, state: states[at - 1]! });
      expect(resumed.state).toEqual(full.state);
      expect(resumed.runtimeId).toBe('C');
      expect(seen).toEqual([...Array(rec.actions.length - at).keys()].map((k) => k + at));
    }
    // A position under the wrong runtime, or past the recording's end, is refused.
    expect(() => reconstructRecording(rec, r, undefined, { actionIndex: 3, runtimeId: 'A', state: states[2]! })).toThrow('another runtime');
    expect(() => reconstructRecording(rec, r, undefined, { actionIndex: 7, runtimeId: 'C', state: full.state })).toThrow('outside');
  });
  it('switches an empty game without replacing its initial state', () => {
    const next = appendRecordingAction(empty(), registry(), 'B', action, 'A-B');
    expect(reconstructRecording(next.recording, registry()).state).toEqual(next.state);
    expect(next.recording.initialRuntimeId).toBe('A');
  });
  it('requires an explicit matching migration and available artifacts', () => {
    const a = appendRecordingAction(empty(), registry(), 'A', action);
    expect(() => appendRecordingAction(a.recording, registry(), 'B', action)).toThrow('migration unavailable');
    expect(() => appendRecordingAction(a.recording, registry(), 'C', action, 'A-B')).toThrow('migration unavailable');
    expect(() => reconstructRecording({ ...a.recording, initialRuntimeId: 'missing' }, registry())).toThrow('runtime unavailable');
  });
  it('rejects illegal new actions without changing history or adding a boundary', () => {
    const a = appendRecordingAction(empty(), registry(), 'A', action);
    const before = JSON.stringify(a.recording);
    expect(() => appendRecordingAction(a.recording, registry(), 'B', { ...action, type: 'illegal' }, 'A-B')).toThrow('Illegal move');
    expect(JSON.stringify(a.recording)).toBe(before);
  });
  it('rejects duplicate, unsorted and uncommitted boundaries', () => {
    for (const start of [0, -1, 0.5, 1, 2]) {
      expect(() => reconstructRecording({ ...empty(), actions: [action], segments: [{ start: 0, runtimeId: 'A' }, { start, runtimeId: 'B', migrationId: 'A-B' }] }, registry())).toThrow('boundary');
    }
  });
});
