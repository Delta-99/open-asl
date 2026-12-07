import { describe, expect, it } from 'vitest';
import { seedRng, type Action, type Decision, type Engine, type GameState } from '@asl/engine';
import { CZ_SIDE_KEY, CZ_WINDOW, czAt, czStandingChoice, redactState, type CzChoice, type CzOrders, type CzPrefs, type CzWindowData } from '@asl/rules';
import { ALL_SCENARIOS, newSk1Game } from '@asl/content';
import { closingChoice, type EarlyAnswerDoc } from '../src/lib/windows';
import { stepsOf, viewersOf } from '../src/lib/views';
import { KEY } from './viewShape';
import { slow } from '../../testing/slow';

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

/**
 * The fixed window's promise (ASLRB A12.1 footnote 18: the referee "reports to the opponent only those moves and attacks
 * which he judges the opponent will be able to see"): a seat's mode is its own. Games that differ only in how the window
 * owner's choices reach the server must give the other seat, the public and the computer opponent the same views and steps:
 *
 * - "Don't ask", the standing orders set to the answers;
 * - "Ask each time", answered early (the answer held until the window closes), with no standing orders set;
 * - "Ask each time", answered late (after the window closed: the stale answer is ignored), the standing orders set to the
 *   answers;
 * - "Ask each time", not answered at all, the standing orders set to the answers.
 */
type Variant = 'auto' | 'early' | 'late' | 'never';
const VARIANTS: Variant[] = ['auto', 'early', 'late', 'never'];

/** Standing orders that give `answer` for the window `d` (the wheel's toggles on each stack and hidden unit). */
function ordersFor(engine: Engine, state: GameState, d: Decision, answer: CzChoice): Record<string, CzOrders> {
  const w = d.data as unknown as CzWindowData;
  const env = engine.env(state);
  const keys = (loc: string) => czAt(env, loc, d.owner).map((p) => p.id);
  const out: Record<string, CzOrders> = {};
  const set = (k: string, o: CzOrders) => (out[k] = { ...out[k], ...o });
  for (const loc of w.stacks ?? []) {
    for (const k of keys(loc)) {
      if (w.window === 'checks' && answer.n !== undefined) set(k, { rollsAs: answer.n });
      if (w.window === 'interdict') set(k, { interdict: (answer.locs ?? []).includes(loc) });
      if (w.window === 'strip') set(k, { strip: !!answer.yes });
      if (w.window === 'paatc') set(k, { revealPaatc: !!answer.yes });
      if (w.window === 'wa') set(k, { showWa: !!answer.yes });
    }
  }
  for (const u of w.units ?? []) {
    if (w.window === 'deny') set(u, { deny: (answer.units ?? []).includes(u) });
    if (w.window === 'strip') set(u, { strip: !!answer.yes });
  }
  // "Roll for Search casualties" is the side's (ASLRB A12.154).
  if (w.window === 'searchCasualty') set(CZ_SIDE_KEY, { searchCasualty: !!answer.yes });
  return out;
}

/** The recorded answer the server plays when the window closes, for a variant. */
function closing(engine: Engine, state: GameState, count: number, d: Decision, answer: CzChoice, variant: Variant): CzChoice {
  const orders: CzPrefs = { orders: ordersFor(engine, state, d, answer) };
  const early: EarlyAnswerDoc = { seq: count, side: d.owner, choice: answer };
  switch (variant) {
    case 'auto':
      return closingChoice(engine, state, count, undefined, { mode: 'auto', ...orders });
    case 'early':
      return closingChoice(engine, state, count, early, { mode: 'ask' });
    case 'late':
      // Given after the window closed: it names a position the match has left.
      return closingChoice(engine, state, count, { ...early, seq: count - 1 }, { mode: 'ask', ...orders });
    case 'never':
      return closingChoice(engine, state, count, undefined, { mode: 'ask', ...orders });
  }
}

interface Played {
  /** Per action: each non-owner viewer's step and snapshot (the other seat and the public), as the server writes them. */
  views: string[];
  /** What reaches the computer opponent playing the other seat (`scrub` before its dice are replaced). */
  bot: string[];
  windows: Record<string, number>;
}

function play(variant: Variant, seed: number, maxActions: number, id = 'asl-testbed-concealment'): Played {
  const scenario = ALL_SCENARIOS.find((s) => s.id === id)!;
  const g = newSk1Game(scenario, `modes-${seed}`, { los: 'grid' });
  const engine = g.engine;
  const rand = mulberry(seed);
  let state = g.state;
  const out: Played = { views: [], bot: [], windows: {} };
  const bases: Record<string, number> = {};
  for (let n = 1; n <= maxActions && !state.result; n++) {
    const d = engine.currentDecision(state);
    if (!d) break;
    const legal = engine.legalActions(state, d.owner);
    // The pick is drawn the same way in every variant, so the games stay in step.
    const pick = legal[Math.floor(rand() * legal.length)]!;
    let action: Action = pick;
    if (d.kind === CZ_WINDOW) {
      const w = d.data as unknown as CzWindowData;
      out.windows[w.window] = (out.windows[w.window] ?? 0) + 1;
      // The owner's answer, as standing orders can state it (an order set with no stack or unit to apply to is the engine's own).
      const answer = czStandingChoice(d, { orders: ordersFor(engine, state, d, (pick as unknown as { choice: CzChoice }).choice) }, (loc) => czAt(engine.env(state), loc, d.owner).map((p) => p.id));
      action = { type: 'cz.window', side: d.owner, decisionId: d.id, choice: closing(engine, state, n, d, answer, variant) } as Action;
      expect(action['choice'], `${variant} ${w.window}`).toEqual(answer);
    }
    const t = engine.submit(state, action);
    const other = d.owner === 'ru' ? 'ge' : 'ru';
    const viewers = viewersOf({ visibility: 'public' } as never, state.sides).filter((v) => v.side !== d.owner);
    const { steps, snapshots } = stepsOf(engine, state, t, n, d.owner, viewers, KEY, bases);
    for (const s of snapshots) bases[s.viewer] = s.eventSeq;
    out.views.push(JSON.stringify({ steps, snapshots }));
    out.bot.push(JSON.stringify({ ...redactState(engine, t.state, other), rng: seedRng('bot') }));
    state = t.state;
  }
  return out;
}

describe('the window mode is the seat\'s own (ASLRB A12.1 footnote 18)', () => {
  it('"Don\'t ask" and "Ask each time" answered early, late or not at all give the other seat, the public and the computer opponent the same', () => {
    const all: Record<string, number> = {};
    // T15, and T16 with its Search Casualty window (ASLRB A12.154).
    for (const [seed, id] of [
      [31, 'asl-testbed-concealment'],
      [32, 'asl-testbed-search'],
    ] as const) {
      const runs = VARIANTS.map((v) => play(v, seed, 700, id));
      for (const [k, n] of Object.entries(runs[0]!.windows)) all[k] = (all[k] ?? 0) + n;
      for (let i = 1; i < runs.length; i++) {
        expect(runs[i]!.views.length, VARIANTS[i]).toBe(runs[0]!.views.length);
        for (let k = 0; k < runs[0]!.views.length; k++) {
          expect(runs[i]!.views[k], `${VARIANTS[i]} seed ${seed} action ${k + 1}`).toBe(runs[0]!.views[k]);
          expect(runs[i]!.bot[k], `${VARIANTS[i]} seed ${seed} action ${k + 1} (computer opponent)`).toBe(runs[0]!.bot[k]);
        }
      }
    }
    // The games met windows to answer.
    expect(Object.values(all).reduce((a, b) => a + b, 0), JSON.stringify(all)).toBeGreaterThan(0);
  }, slow(300_000));
});
