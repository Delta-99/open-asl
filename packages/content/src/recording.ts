import type { Action, Engine, GameState, LoggedEvent, Transition } from '@asl/engine';
import type { ScenarioDef } from '@asl/rules';

/** IDs identify immutable, archived executable artifacts, not just rule declarations. */
export interface RecordingSegment {
  /** Zero-based action offset at which this runtime first accepts an action. */
  start: number;
  runtimeId: string;
  /** Required when switching runtimes; identifies an immutable migration. */
  migrationId?: string;
}

export interface VersionedRecording {
  format: 1;
  scenario: ScenarioDef;
  seed: string;
  initialRuntimeId: string;
  segments: RecordingSegment[];
  actions: Action[];
}

export interface RecordingRuntime {
  id: string;
  create(scenario: ScenarioDef, seed: string): { engine: Engine; state: GameState; events: LoggedEvent[] };
}

export interface RecordingMigration {
  id: string;
  from: string;
  to: string;
  migrate(state: GameState): GameState;
}

/** Resolve only trusted, locally registered artifacts; never execute a URL supplied by a client. */
export class RecordingRegistry {
  private readonly runtimes = new Map<string, RecordingRuntime>();
  private readonly migrations = new Map<string, RecordingMigration>();

  addRuntime(runtime: RecordingRuntime): this {
    if (!runtime.id || this.runtimes.has(runtime.id)) throw new Error(`Duplicate or empty runtime: ${runtime.id}`);
    this.runtimes.set(runtime.id, runtime);
    return this;
  }

  addMigration(migration: RecordingMigration): this {
    if (!migration.id || this.migrations.has(migration.id)) throw new Error(`Duplicate or empty migration: ${migration.id}`);
    this.migrations.set(migration.id, migration);
    return this;
  }

  runtime(id: string): RecordingRuntime {
    const runtime = this.runtimes.get(id);
    if (!runtime) throw new Error(`Recording runtime unavailable: ${id}`);
    return runtime;
  }

  migrate(id: string | undefined, from: string, to: string, state: GameState): GameState {
    const migration = id ? this.migrations.get(id) : undefined;
    if (!migration || migration.from !== from || migration.to !== to) throw new Error(`Recording migration unavailable: ${from} -> ${to} (${id ?? 'missing'})`);
    // A migration must not mutate frames already handed to the replay UI or AAR consumer.
    return migration.migrate(JSON.parse(JSON.stringify(state)) as GameState);
  }
}

export interface RecordingStep extends Transition {
  engine: Engine;
  before: GameState;
  runtimeId: string;
  actionIndex: number;
}

function validateRecording(recording: VersionedRecording, registry: RecordingRegistry): void {
  if (recording.format !== 1 || recording.segments[0]?.start !== 0) throw new Error('Invalid recording header');
  let previous = -1;
  for (const segment of recording.segments) {
    if (!Number.isSafeInteger(segment.start) || segment.start <= previous || segment.start > recording.actions.length) throw new Error('Invalid recording segment boundary');
    if (segment.start > 0 && segment.start === recording.actions.length) throw new Error('Recording boundary has no accepted action');
    registry.runtime(segment.runtimeId);
    previous = segment.start;
  }
}

/**
 * A position part-way through a recording to replay on from: the state after its first `actionIndex` actions, under
 * the runtime that accepted the last of them. The engine keeps nothing between actions that the state does not hold
 * (the dice stream is `state.rng`), so replaying on from it reaches the same states and events as replaying from the
 * start. The caller vouches for the state (a server checks its own stored copy before trusting it).
 */
export interface RecordingResume {
  actionIndex: number;
  runtimeId: string;
  state: GameState;
}

/** Index of the segment whose runtime accepted the action at `actionIndex`. */
function segmentAt(recording: VersionedRecording, actionIndex: number): number {
  let index = 0;
  while (recording.segments[index + 1] && recording.segments[index + 1]!.start <= actionIndex) index++;
  return index;
}

/**
 * Replay uses the runtime that accepted each move, including its original legality checks. With `from`, the replay
 * begins at that position instead of the scenario's start: `onStep` sees only the actions after it, and `initial` is
 * still the game as the scenario sets it up.
 */
export function reconstructRecording(recording: VersionedRecording, registry: RecordingRegistry, onStep?: (step: RecordingStep) => void, from?: RecordingResume) {
  validateRecording(recording, registry);
  let segmentIndex = 0;
  let runtimeId = recording.initialRuntimeId;
  const initial = registry.runtime(runtimeId).create(recording.scenario, recording.seed);
  let { engine, state } = initial;
  let begin = 0;
  const first = recording.segments[0]!;
  if (from && from.actionIndex > 0) {
    if (!Number.isSafeInteger(from.actionIndex) || from.actionIndex > recording.actions.length) throw new Error('Resume point outside the recording');
    segmentIndex = segmentAt(recording, from.actionIndex - 1);
    runtimeId = recording.segments[segmentIndex]!.runtimeId;
    if (from.runtimeId !== runtimeId) throw new Error(`Resume point recorded under another runtime: ${from.runtimeId}`);
    engine = runtimeId === recording.initialRuntimeId ? initial.engine : registry.runtime(runtimeId).create(recording.scenario, recording.seed).engine;
    state = from.state;
    begin = from.actionIndex;
  } else if (first.runtimeId !== runtimeId) {
    state = registry.migrate(first.migrationId, runtimeId, first.runtimeId, state);
    runtimeId = first.runtimeId;
    engine = registry.runtime(runtimeId).create(recording.scenario, recording.seed).engine;
  } else if (first.migrationId) throw new Error('Unexpected initial migration');
  for (let actionIndex = begin; actionIndex < recording.actions.length; actionIndex++) {
    const nextSegment = recording.segments[segmentIndex + 1];
    if (nextSegment?.start === actionIndex) {
      state = registry.migrate(nextSegment.migrationId, runtimeId, nextSegment.runtimeId, state);
      runtimeId = nextSegment.runtimeId;
      engine = registry.runtime(runtimeId).create(recording.scenario, recording.seed).engine;
      segmentIndex++;
    }
    const before = state;
    const transition = engine.submit(before, recording.actions[actionIndex]!);
    state = transition.state;
    onStep?.({ ...transition, before, engine, runtimeId, actionIndex });
  }
  return { engine, state, runtimeId, initial };
}

/**
 * Prepare the next accepted move and its boundary together. The caller must atomically persist
 * both under a compare-and-swap on recording length and active runtime; this function does no I/O.
 */
export function appendRecordingAction(recording: VersionedRecording, registry: RecordingRegistry, activeRuntimeId: string, action: Action, migrationId?: string) {
  const current = reconstructRecording(recording, registry);
  let { engine, state } = current;
  const segments = [...recording.segments];
  if (activeRuntimeId !== current.runtimeId) {
    state = registry.migrate(migrationId, current.runtimeId, activeRuntimeId, state);
    engine = registry.runtime(activeRuntimeId).create(recording.scenario, recording.seed).engine;
    // Even a game with no moves retains the runtime that produced its initial state.
    const boundary = { start: recording.actions.length, runtimeId: activeRuntimeId, migrationId };
    if (recording.actions.length === 0) segments[0] = boundary;
    else segments.push(boundary);
  }
  const transition = engine.submit(state, action);
  return {
    recording: { ...recording, segments, actions: [...recording.actions, JSON.parse(JSON.stringify(action)) as Action] },
    ...transition,
    engine,
  };
}
