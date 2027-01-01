import { describe, expect, it } from 'vitest';
import type { Engine, GameState, LoggedEvent } from '@asl/engine';
import { ALL_SCENARIOS, RecordingRegistry, decodeRecordedAction, mulberry, newGame, playRandom, reconstructRecording, storedRecording, type VersionedRecording } from '@asl/content';
import { CHECKPOINT_EVERY, actionChain, bestResume, chainStep, checkpointDue, checkpointRefusal, checkpointSlot, encodeCheckpoint, type CheckpointDoc } from '../src/lib/checkpoint';
import { stepsOf, viewersOf } from '../src/lib/views';
import { slow } from '../../testing/slow';

// A Full ASL card with hidden units ("?" and Dummies, A12) played at random by both seats, recorded under one runtime.
const scenario = ALL_SCENARIOS.find((s) => s.id === 'asl-classic-c')!;
const SEED = 'checkpoint-seed';
const game = playRandom(scenario, SEED, { rand: mulberry(3), maxSteps: 2 * CHECKPOINT_EVERY + 17, los: 'pixel' });
const RT = 'rt-current';
const registry = () => new RecordingRegistry().addRuntime({ id: RT, create: (s, seed) => newGame(s, seed, { los: 'pixel' }) });
const recording: VersionedRecording = { format: 1, scenario, seed: SEED, initialRuntimeId: RT, segments: [{ start: 0, runtimeId: RT }], actions: game.actions };
const chain = actionChain(recording.actions);

// The full replay, keeping the state after every action and each action's events.
const states: GameState[] = [];
const events: LoggedEvent[][] = [];
const full = reconstructRecording(recording, registry(), (step) => {
  states.push(step.state);
  events.push(step.events);
});
const at = (n: number) => encodeCheckpoint(SEED, { actionIndex: n, runtimeId: RT, prefix: chain[n]!, state: states[n - 1]! });

describe('position checkpoints of an online match', () => {
  it('replays on from a checkpoint to the same position and events as the whole recording', () => {
    expect(recording.actions.length).toBeGreaterThan(2 * CHECKPOINT_EVERY);
    const docs = [at(CHECKPOINT_EVERY), at(2 * CHECKPOINT_EVERY)];
    const from = bestResume(docs, SEED, recording, chain, recording.actions.length)!;
    expect(from.actionIndex).toBe(2 * CHECKPOINT_EVERY);
    const seen: LoggedEvent[][] = [];
    const resumed = reconstructRecording(JSON.parse(JSON.stringify(recording)) as VersionedRecording, registry(), (step) => seen.push(step.events), from);
    expect(JSON.stringify(resumed.state)).toBe(JSON.stringify(full.state));
    expect(seen).toEqual(events.slice(2 * CHECKPOINT_EVERY));
    // The decision then put to the players is the same one, with the same legal actions.
    const d = full.engine.currentDecision(full.state);
    expect(resumed.engine.currentDecision(resumed.state)).toEqual(d);
    if (d) expect(resumed.engine.legalActions(resumed.state, d.owner)).toEqual(full.engine.legalActions(full.state, d.owner));
  });

  it("serves each seat the same views from a resumed position: what is hidden stays hidden (A12)", () => {
    const from = bestResume([at(CHECKPOINT_EVERY)], SEED, recording, chain, recording.actions.length)!;
    // The next action from the checkpoint, played from the stored state and from the full replay's: the same views.
    const i = CHECKPOINT_EVERY;
    const action = recording.actions[i]!;
    const viewers = viewersOf({ visibility: 'public' }, full.state.sides);
    const views = (engine: Engine, before: GameState) => stepsOf(engine, before, engine.submit(before, action), i + 1, action.side!, viewers, SEED, {});
    const fromFull = views(full.engine, states[i - 1]!);
    const fromCheckpoint = views(registry().runtime(RT).create(scenario, SEED).engine, from.state);
    expect(fromCheckpoint).toEqual(fromFull);
  }, slow(30_000));

  it('refuses a checkpoint whose state, count, runtime, key or recording differs from the one it was taken of', () => {
    const good = at(CHECKPOINT_EVERY);
    const max = recording.actions.length;
    expect(checkpointRefusal(good, SEED, recording, chain, max)).toBeNull();
    const flipped = Buffer.from(good.state);
    flipped[flipped.length - 9] = flipped[flipped.length - 9]! ^ 1;
    expect(checkpointRefusal({ ...good, state: flipped }, SEED, recording, chain, max)).toBe('bad mac');
    // A state swapped for another position's, with the count left alone.
    expect(checkpointRefusal({ ...good, state: at(2 * CHECKPOINT_EVERY).state }, SEED, recording, chain, max)).toBe('bad mac');
    expect(checkpointRefusal({ ...good, actionIndex: CHECKPOINT_EVERY + 1 }, SEED, recording, chain, max)).toBe('other recording');
    expect(checkpointRefusal({ ...good, actionIndex: CHECKPOINT_EVERY + 1, prefix: chain[CHECKPOINT_EVERY + 1]! }, SEED, recording, chain, max)).toBe('bad mac');
    expect(checkpointRefusal({ ...good, runtimeId: 'rt-other' }, SEED, recording, chain, max)).toBe('other runtime');
    expect(checkpointRefusal(good, 'another-seed', recording, chain, max)).toBe('bad mac');
    expect(checkpointRefusal({ ...good, mac: 'zz' }, SEED, recording, chain, max)).toBe('bad mac');
    expect(checkpointRefusal({ ...good, v: 2 } as unknown as CheckpointDoc, SEED, recording, chain, max)).toBe('malformed');
    // An action before it rewritten (or undone and played otherwise): the recording is not the one it was taken of.
    const rewritten = actionChain([...recording.actions.slice(0, 3), { ...recording.actions[3]!, extra: 1 }, ...recording.actions.slice(4)]);
    expect(checkpointRefusal(good, SEED, recording, rewritten, max)).toBe('other recording');
    // A checkpoint past the position asked for (an undo) is not used, and the earlier one is.
    expect(checkpointRefusal(good, SEED, recording, chain, CHECKPOINT_EVERY - 1)).toBe('ahead');
    const refused: string[] = [];
    const from = bestResume([{ ...at(2 * CHECKPOINT_EVERY), state: flipped }, good], SEED, recording, chain, max, (_, why) => refused.push(why));
    expect(from?.actionIndex).toBe(CHECKPOINT_EVERY);
    expect(refused).toEqual(['bad mac']);
    expect(bestResume([at(2 * CHECKPOINT_EVERY)], SEED, recording, chain, 2 * CHECKPOINT_EVERY - 1)).toBeNull();
  });

  it('chains the action the server records as a cold replay reads it back', () => {
    // playAction chains the action it stores; a cold replay chains the recording's actions as storedRecording gives them.
    const docs = recording.actions.map((a) => ({ json: JSON.stringify(a), runtimeId: RT }));
    const read = storedRecording({ format: 1, initialRuntimeId: RT, scenarioJson: JSON.stringify(scenario) }, SEED, docs.map(decodeRecordedAction));
    let c = '';
    for (const a of recording.actions) c = chainStep(c, decodeRecordedAction({ json: JSON.stringify(a) }));
    expect(c).toBe(actionChain(read.actions)[read.actions.length]);
  });

  it('takes one every CHECKPOINT_EVERY actions, alternating between its slots', () => {
    expect([0, 1, CHECKPOINT_EVERY - 1].map(checkpointDue)).toEqual([false, false, false]);
    expect([CHECKPOINT_EVERY, 2 * CHECKPOINT_EVERY].map(checkpointDue)).toEqual([true, true]);
    expect([CHECKPOINT_EVERY, 2 * CHECKPOINT_EVERY, 3 * CHECKPOINT_EVERY].map(checkpointSlot)).toEqual([1, 0, 1]);
    // Small: a late Full ASL position is tens of KB of JSON, a few KB stored.
    expect(at(2 * CHECKPOINT_EVERY).state.length).toBeLessThan(64 * 1024);
  });
});

