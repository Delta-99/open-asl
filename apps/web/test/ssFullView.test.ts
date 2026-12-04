import { describe, expect, it } from 'vitest';
import { deepEqual, type LoggedEvent } from '@asl/engine';
import { fullViewEvents, fullViewState, nextFullViewMark, secretsInPlay, sideNameOf, type FullViewMark } from '@asl/rules';
import { ASL_TESTBED_CONCEALMENT_SCENARIO, fixtureActions, newGame } from '@asl/content';
import { buildReplay } from '../src/match/replayTimeline';
import { foldFullView, fullViewDelay, fullViewStart, servesFullView } from '../src/superSpectator/fullView';
import { slow } from '../../../testing/slow';

/**
 * The commentators' room on a live match where a "?" or a hidden unit can be in play: it folds the full view the
 * server releases (held back to the start of the current Player Turn while one is in play, A12.1 footnote 18) instead
 * of replaying the recording with the seed.
 */
describe("the commentators' room on the served full view", () => {
  it('follows the served view only while the match is live and nothing has opened its recording', () => {
    expect(servesFullView({ roomServed: true, status: 'active' })).toBe(true);
    expect(servesFullView({ roomServed: true, status: 'open' })).toBe(true);
    expect(servesFullView({ roomServed: true, status: 'complete', seed: 's' })).toBe(false);
    expect(servesFullView({ roomServed: true, status: 'abandoned' })).toBe(false);
    expect(servesFullView({ status: 'active' })).toBe(false);
  });

  it('folds the released steps into the positions a replay of the recording reaches, and stops at the start of the current Player Turn', () => {
    const scenario = ASL_TESTBED_CONCEALMENT_SCENARIO;
    const g = newGame(scenario, 'room-fold');
    const actions = fixtureActions(g.engine, g.state, 'cz-detect');
    // The server's side: each action's full step and the release mark after it.
    const steps: LoggedEvent[][] = [fullViewEvents(g.events)];
    let mark: FullViewMark = { seq: 0, held: secretsInPlay(g.state) };
    let state = g.state;
    for (const [k, a] of actions.entries()) {
      const t = g.engine.submit(state, a);
      steps.push(fullViewEvents(t.events));
      mark = nextFullViewMark(mark, state, t.state, k + 1);
      state = t.state;
    }
    expect(mark.held).toBe('concealment');
    expect(mark.seq).toBeLessThan(actions.length);

    // The room's side: what the mark releases, read in two batches as the mark moves.
    const engine = g.engine;
    const start = fullViewStart(engine, scenario);
    const early = foldFullView(engine, start, steps.slice(0, 4), null);
    const room = foldFullView(engine, start, steps.slice(0, mark.seq + 1), { steps: steps.slice(0, 4), replay: early });
    expect(room.error).toBeNull();
    expect(room.frames.length).toBe(mark.seq + 1);
    expect(room.frames[2]).toBe(early.frames[2]);
    const replay = buildReplay(scenario, 'room-fold', actions);
    for (let k = 0; k <= mark.seq; k++) {
      expect(deepEqual(room.frames[k]!.state, fullViewState(replay.frames[k]!.state)), `frame ${k}`).toBe(true);
      expect(room.frames[k]!.logLen).toBe(replay.frames[k]!.logLen);
    }
    // Nothing past the mark: the room's last frame is the German Player Turn 2 as it began.
    const last = room.frames[mark.seq]!.state;
    expect([last.turn, last.attacker]).toEqual([2, 'ge']);
    expect(deepEqual(last, fullViewState(replay.frames[actions.length]!.state))).toBe(false);

    // The banner says where the view ends and why.
    const env = engine.env(last);
    const text = fullViewDelay(room.frames, mark, (s) => sideNameOf(env, s));
    const ended = room.frames[mark.seq - 1]!.state;
    expect(text).toBe(`Full view: end of ${sideNameOf(env, ended.attacker)} Player Turn ${ended.turn} (concealment in play, A12.1 fn 18)`);
    expect(fullViewDelay(room.frames, { seq: mark.seq, held: null }, (s) => s)).toBeNull();
    expect(fullViewDelay(room.frames, { seq: mark.seq, held: 'hidden' }, (s) => s)).toContain('hidden units in play');
  }, slow(120_000));

  it('folds again from the start when the steps read change (an undo of a released step)', () => {
    const scenario = ASL_TESTBED_CONCEALMENT_SCENARIO;
    const g = newGame(scenario, 'room-undo');
    const start = fullViewStart(g.engine, scenario);
    const steps = [fullViewEvents(g.events)];
    const first = foldFullView(g.engine, start, steps, null);
    const again = foldFullView(g.engine, start, [[...steps[0]!]], { steps, replay: first });
    expect(again.frames[0]).not.toBe(first.frames[0]);
    expect(deepEqual(again.frames[0]!.state, first.frames[0]!.state)).toBe(true);
    expect(foldFullView(g.engine, start, [], { steps, replay: first }).frames).toEqual([]);
  });
});
