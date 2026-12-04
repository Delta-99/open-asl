import { describe, expect, it } from 'vitest';
import { deepEqual, type Action, type Engine, type GameState, type LoggedEvent } from '@asl/engine';
import { fullViewState, playerTurnOf, secretsInPlay, type FullViewMark, type ScenarioDef } from '@asl/rules';
import { ASL_TESTBED_CONCEALMENT_SCENARIO, fixtureActions, hiddenPossible, newGame, scenarioById } from '@asl/content';
import { roomStepOf, usesRoom } from '../src/lib/views';
import { slow } from '../../testing/slow';

/**
 * The commentators' full view of a live online match (A12.1 footnote 18: the referee reports to each side only what it
 * will be able to see): while a "?" or a hidden unit is in play it is released only up to the start of the current
 * Player Turn; with none in play it is live.
 */

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Served {
  engine: Engine;
  /** `states[k]`: the full position after action k (0: the game as created). */
  states: GameState[];
  /** `steps[k]`: the full view's events of action k (0: the creation events). */
  steps: LoggedEvent[][];
  /** `marks[k]`: the release mark after action k. */
  marks: FullViewMark[];
}

/** Serve a game as the server does: each action's full step and release mark (`roomStepOf`). */
function serve(scenario: ScenarioDef, seed: string, play: (engine: Engine, state: GameState, k: number) => Action | null, opts: { los?: 'grid' } = {}): Served {
  const g = newGame(scenario, seed, opts);
  const states = [g.state];
  const steps = [roomStepOf(g.engine.initialState(g.init), { state: g.state, events: g.events }, 0, g.state.attacker, { seq: 0, held: null }).step.events];
  const marks: FullViewMark[] = [{ seq: 0, held: secretsInPlay(g.state) }];
  for (let k = 1; ; k++) {
    const state = states[k - 1]!;
    if (state.result) break;
    const action = play(g.engine, state, k);
    if (!action) break;
    const t = g.engine.submit(state, action);
    const { step, mark } = roomStepOf(state, t, k, action.side, marks[k - 1]!);
    expect(step.before).toEqual(marks[k - 1]);
    states.push(t.state);
    steps.push(step.events);
    marks.push(mark);
  }
  return { engine: g.engine, states, steps, marks };
}

/** What the room's client folds from the released steps, from the empty position every view starts from. */
function fold(s: Served, through: number, scenario: ScenarioDef): GameState {
  let state = s.engine.initialState({ scenarioId: scenario.id, sides: scenario.sides.map((x) => x.side), attacker: scenario.firstSide, seed: 'view' });
  for (let k = 0; k <= through; k++) state = s.engine.applyEvents(state, s.steps[k]!);
  return state;
}

const randomPlay = (seed: number) => {
  const rand = mulberry(seed);
  return (engine: Engine, state: GameState): Action | null => {
    const d = engine.currentDecision(state);
    if (!d) return null;
    const legal = engine.legalActions(state, d.owner);
    const doing = legal.filter((a) => a.type !== 'endPhase' && a.type !== 'defPass');
    const pool = doing.length && rand() < 0.7 ? doing : legal;
    return (pool[Math.floor(rand() * pool.length)] as Action | undefined) ?? null;
  };
};

describe("the commentators' full view (A12.1 footnote 18)", () => {
  it('serves only matches where a "?" or a hidden unit can be in play: full ASL, concealment, hidden units, Guns that may set up hidden', () => {
    expect(hiddenPossible(ASL_TESTBED_CONCEALMENT_SCENARIO)).toBe(true);
    expect(hiddenPossible(scenarioById('asl-testbed')!)).toBe(true);
    // A Gun may set up hidden (SK2 6.4); infantry alone, with no special rule, never hides.
    expect(hiddenPossible(scenarioById('demo-gun-line')!)).toBe(true);
    expect(hiddenPossible(scenarioById('demo-crossroads')!)).toBe(false);
    expect(usesRoom({ mode: 'online', model: 'views', roomServed: true })).toBe(true);
    expect(usesRoom({ mode: 'online', model: 'views' })).toBe(false);
    expect(usesRoom({ mode: 'hotseat', roomServed: true })).toBe(false);
  });

  it('holds a Player Turn with a "?" in play back until it ends, then shows the position at the start of the next one', () => {
    const scenario = ASL_TESTBED_CONCEALMENT_SCENARIO;
    const g = newGame(scenario, 'full-view');
    const actions = fixtureActions(g.engine, g.state, 'cz-detect');
    const s = serve(scenario, 'full-view', (_e, _s, k) => actions[k - 1] ?? null);
    const last = s.states.length - 1;
    expect(last).toBe(actions.length);
    let held = 0;
    for (let k = 1; k <= last; k++) {
      const mark = s.marks[k]!;
      expect(mark.seq).toBeGreaterThanOrEqual(s.marks[k - 1]!.seq);
      expect(mark.seq).toBeLessThanOrEqual(k);
      if (!secretsInPlay(s.states[k]!)) {
        expect(mark).toEqual({ seq: k, held: null });
        continue;
      }
      expect(mark.held).toBe('concealment');
      if (mark.seq < k) held++;
      // Released through the first action of a Player Turn: what the room shows is the position as that turn began.
      if (mark.seq > 0 && mark.seq !== s.marks[k - 1]!.seq && s.marks[k - 1]!.held) expect(playerTurnOf(s.states[mark.seq]!)).not.toBe(playerTurnOf(s.states[mark.seq - 1]!));
    }
    expect(held).toBeGreaterThan(0);
    // The fixture stops in the German Turn 2 MPh with "?" on the map: the room has the start of this Player Turn and
    // nothing of it since.
    const end = s.marks[last]!;
    expect(end.held).toBe('concealment');
    expect(end.seq).toBeLessThan(last);
    expect(playerTurnOf(s.states[end.seq]!)).toBe('2:ge');
    expect(playerTurnOf(s.states[end.seq - 1]!)).not.toBe('2:ge');
    // The room folds the released steps into exactly the full position at the release point, the dice generator fixed;
    // no step carries the generator, which would foretell the dice of the Player Turn held back.
    expect(deepEqual(fold(s, end.seq, scenario), fullViewState(s.states[end.seq]!))).toBe(true);
    for (const st of s.steps) expect(JSON.stringify(st)).not.toContain('"rng"');
    // Every release point folds the same way.
    for (const m of new Set(s.marks.map((x) => x.seq))) expect(deepEqual(fold(s, m, scenario), fullViewState(s.states[m]!)), `release ${m}`).toBe(true);
  }, slow(120_000));

  it('is live action by action while no "?" or hidden unit is in play, and every step folds to the full position', () => {
    const scenario = scenarioById('demo-gun-line')!;
    const pick = randomPlay(11);
    const s = serve(scenario, 'full-view-live', (e, st, k) => (k > 150 ? null : pick(e, st)), { los: 'grid' });
    let live = 0;
    for (let k = 1; k < s.states.length; k++) {
      if (secretsInPlay(s.states[k]!)) {
        expect(s.marks[k]!.held).toBe('hidden');
        continue;
      }
      expect(s.marks[k]).toEqual({ seq: k, held: null });
      live++;
      expect(deepEqual(fold(s, k, scenario), fullViewState(s.states[k]!)), `step ${k}`).toBe(true);
    }
    expect(live).toBeGreaterThan(0);
  }, slow(120_000));
});
