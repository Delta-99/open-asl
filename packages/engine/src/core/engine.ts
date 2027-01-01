import { Immer, produce, type Draft } from 'immer';
import type { Ctx, DiceRoll } from './context';
import { QueryPipeline, type QueryEnv, type QueryName, type QueryCtx, type QueryValue, type Statics } from './query';
import { ANY_DECISION, type Ruleset } from './registry';
import { rollDie, seedRng } from './rng';
import {
  RuleError,
  type Action,
  type Decision,
  type GameEvent,
  type GameResult,
  type GameState,
  type LoggedEvent,
  type RngState,
  type SideId,
} from './types';
import { applyPatch, deepEqual, diffStates, emptyPatch, idPattern, mentionsAny, type ViewPatch } from './view';

export interface EngineOptions {
  /**
   * Test hook: dice values consumed in order instead of the RNG. The rolled
   * values are still recorded as events, so logs stay replayable.
   */
  forcedDice?: number[];
  /** Safety valve for runaway trigger chains. */
  maxEventsPerAction?: number;
  /**
   * Bot engines only (hypothetical play): states are not deep-frozen. The same states and events,
   * faster; nothing then stops code from mutating a state it was handed, so the live game never uses it.
   */
  unfrozen?: boolean;
}

const unfrozen = new Immer({ autoFreeze: false });

export interface GameInit {
  scenarioId: string;
  sides: string[];
  attacker: string;
  seed: string;
}

export interface Transition {
  state: GameState;
  events: LoggedEvent[];
}

interface BuiltinPayloads {
  /**
   * `rng` is the generator state after the roll; a redacted view carries the dice without it. `secret`: the only side
   * that may see the roll (a secret dr); any other viewer gets a `view.patch` in its place.
   */
  'dice.rolled': { label: string; dice: number[]; rng?: RngState; secret?: SideId };
  'decision.pushed': { decision: Decision };
  'decision.popped': { id: string };
  'game.ended': { result: GameResult };
  /** A redacted view's stand-in for an event it may not see (`redactTransition`). */
  'view.patch': ViewPatch;
}

const BUILTIN_EVENTS: { [K in keyof BuiltinPayloads]: (d: Draft<GameState>, p: BuiltinPayloads[K]) => void } = {
  'dice.rolled': (d, p) => {
    if (p.rng) d.rng = p.rng;
  },
  'view.patch': applyPatch,
  'decision.pushed': (d, p) => {
    d.decisions.push(p.decision);
  },
  'decision.popped': (d, p) => {
    const i = d.decisions.findIndex((x) => x.id === p.id);
    if (i >= 0) d.decisions.splice(i, 1);
  },
  'game.ended': (d, p) => {
    d.result = p.result;
    d.decisions = [];
  },
};

/**
 * A roll as a viewer sees it: without the generator state, and with every piece hidden from them that its label names
 * (`Rally <id>`) shown as "?": the roll is made in plain sight, which counter made it is not.
 */
function viewRoll(p: BuiltinPayloads['dice.rolled'], hidden: Set<string>): BuiltinPayloads['dice.rolled'] {
  const { rng: _rng, ...rest } = p;
  void _rng;
  const re = idPattern(hidden, 'g');
  return re && re.test(rest.label) ? { ...rest, label: rest.label.replace(re, '$1?') } : rest;
}

/**
 * Whether a view between the first and the last of a transition's `views` shows a piece the last one does not, somewhere
 * the first one did not (absent from it, or elsewhere): what the viewer would glimpse only in passing, such as a unit
 * placed and then hidden by one action. A piece seen where it stood before, then hidden, shows nothing new. Nor does a
 * stand-in only the view has (no piece of the real states, `fulls`: a "?" or an uninspected stack, A12.1, A12.16) where
 * the first view already showed a piece of its side: a stack seen there whose look changes in passing, as when it gains
 * concealment at the end of a Player Turn.
 */
function glimpsed(views: GameState[], fulls: GameState[]): boolean {
  const first = views[0]!;
  const last = views[views.length - 1]!;
  const hexOf = (loc: unknown) => (loc && typeof loc === 'object' && 'hex' in loc ? (loc as { hex: unknown }).hex : undefined);
  const seenAt = (side: string, loc: unknown) => {
    const hex = hexOf(loc);
    return hex !== undefined && Object.values(first.pieces).some((q) => q.side === side && hexOf(q.loc) === hex);
  };
  for (let k = 1; k < views.length - 1; k++) {
    for (const [id, p] of Object.entries(views[k]!.pieces)) {
      if (id in last.pieces) continue;
      const was = first.pieces[id];
      if (was && deepEqual(was.loc, p.loc)) continue;
      if (!was && !fulls.some((f) => id in f.pieces) && seenAt(p.side, p.loc)) continue;
      return true;
    }
  }
  return false;
}

/**
 * A key naming a query's arguments exactly (`ctx`, `base`; the query's own name keys the map it goes in), or null when
 * one is not plain data (a Set, a Map, a class instance or a function): such a query is not kept. Strings go with their
 * length, so no two different arguments share a key.
 */
function memoKey(ctx: unknown, base: unknown): string | null {
  const c = plainKey(ctx);
  if (c === null) return null;
  const b = plainKey(base);
  return b === null ? null : c + '|' + b;
}
const IS_BASE = Symbol('base');
const NOT_PLAIN = Symbol('not plain');
/** A deep copy of plain data (primitives, arrays, plain objects), or `NOT_PLAIN` when there is anything else in it. */
function copyPlain(v: unknown): unknown {
  if (v === null || typeof v !== 'object') return typeof v === 'function' || typeof v === 'symbol' ? NOT_PLAIN : v;
  if (Array.isArray(v)) {
    const out: unknown[] = new Array(v.length);
    for (let i = 0; i < v.length; i++) {
      const x = copyPlain(v[i]);
      if (x === NOT_PLAIN) return NOT_PLAIN;
      out[i] = x;
    }
    return out;
  }
  const proto = Object.getPrototypeOf(v);
  if (proto !== Object.prototype && proto !== null) return NOT_PLAIN;
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(v)) {
    const x = copyPlain((v as Record<string, unknown>)[k]);
    if (x === NOT_PLAIN) return NOT_PLAIN;
    out[k] = x;
  }
  return out;
}
/** Freezes plain data all the way down (a shared answer of a pure query), and returns it. */
function deepFreeze<T>(v: T): T {
  if (v && typeof v === 'object' && !Object.isFrozen(v)) {
    Object.freeze(v);
    for (const x of Object.values(v)) deepFreeze(x);
  }
  return v;
}
function plainKey(v: unknown): string | null {
  switch (typeof v) {
    case 'string':
      return 's' + v.length + ':' + v;
    case 'number':
      return Object.is(v, -0) ? 'n-0' : 'n' + v;
    case 'boolean':
      return v ? 'T' : 'F';
    case 'undefined':
      return 'U';
    case 'object': {
      if (v === null) return 'N';
      if (Array.isArray(v)) {
        let out = '[';
        for (const x of v) {
          const k = plainKey(x);
          if (k === null) return null;
          out += k + ',';
        }
        return out + ']';
      }
      const proto = Object.getPrototypeOf(v);
      if (proto !== Object.prototype && proto !== null) return null;
      let out = '{';
      for (const k in v) {
        if (!Object.prototype.hasOwnProperty.call(v, k)) continue;
        const x = plainKey((v as Record<string, unknown>)[k]);
        if (x === null) return null;
        out += k.length + ':' + k + '=' + x + ',';
      }
      return out + '}';
    }
    default:
      return null;
  }
}

/** Whether an action may answer a decision of this kind (`ANY_DECISION` answers every kind). */
const answers = (def: { decisionKinds: string[] }, kind: string) => def.decisionKinds.includes(kind) || def.decisionKinds.includes(ANY_DECISION);

/** The decision data key under which a suspended resolution waits (`ctx.suspend`). */
export const SUSPENDED = '__suspended';
interface Suspended {
  /** The action whose resolution asked the question. */
  action: Action;
  /** The answers given to its earlier questions, in order. */
  answers: Action[];
}
class Suspension extends Error {
  constructor(readonly decision: Omit<Decision, 'id'>) {
    super(`suspended for "${decision.kind}"`);
  }
}

export class Engine {
  readonly pipeline: QueryPipeline;
  private forced: number[];
  private readonly produce: typeof produce;

  constructor(
    readonly ruleset: Ruleset,
    readonly statics: Statics,
    private readonly options: EngineOptions = {},
  ) {
    this.pipeline = new QueryPipeline(ruleset.contributions, ruleset.suppressions);
    this.forced = [...(options.forcedDice ?? [])];
    this.produce = options.unfrozen ? unfrozen.produce : produce;
  }

  /** Queue more forced dice (tests). */
  forceDice(...values: number[]) {
    this.forced.push(...values);
  }

  env(state: GameState): QueryEnv {
    const pipeline = this.pipeline;
    const statics = this.statics;
    const pure = this.ruleset.pureQueries;
    const shared = this.ruleset.sharedQueries;
    let depth = 0;
    let memo: Map<string, Map<string, unknown>> | undefined;
    const env: QueryEnv = {
      state,
      statics,
      query: (name, ctx, base) => {
        let answers: Map<string, unknown> | undefined;
        // A pure query's answer, kept per state (`RuleBuilder.pure`): each caller gets its own copy, and the caller's own
        // `base` back when that was the answer.
        const key = pure?.has(name) ? memoKey(ctx, base) : null;
        if (key !== null) {
          memo ??= this.memoOf(state);
          answers = memo.get(name);
          if (!answers) memo.set(name, (answers = new Map()));
          const hit = answers.get(key);
          if (hit !== undefined || answers.has(key)) {
            return (hit === IS_BASE ? base : shared?.has(name) ? hit : copyPlain(hit)) as never;
          }
        }
        depth++;
        try {
          const v = pipeline.value(name, ctx, base, env, depth);
          if (key !== null) {
            if (v === base) answers!.set(key, IS_BASE);
            else if (shared?.has(name)) {
              if (copyPlain(v) !== NOT_PLAIN) answers!.set(key, deepFreeze(v));
            } else {
              const kept = copyPlain(v);
              if (kept !== NOT_PLAIN) answers!.set(key, kept);
            }
          }
          return v;
        } finally {
          depth--;
        }
      },
      explain: (name, ctx, base) => {
        depth++;
        try {
          return pipeline.run(name, ctx, base, env, depth);
        } finally {
          depth--;
        }
      },
    };
    return env;
  }

  /** The answers to pure queries kept for one state (states are immutable: a new state is a new object). */
  private readonly memos = new WeakMap<GameState, Map<string, Map<string, unknown>>>();
  private memoOf(state: GameState): Map<string, Map<string, unknown>> {
    let m = this.memos.get(state);
    if (!m) this.memos.set(state, (m = new Map()));
    return m;
  }

  query<Q extends QueryName>(state: GameState, name: Q, ctx: QueryCtx<Q>, base: QueryValue<Q>) {
    return this.env(state).explain(name, ctx, base);
  }

  /** The pristine pre-setup state. Folding a game's full event log over this reproduces it. */
  initialState(init: GameInit): GameState {
    return {
      rulesetId: this.ruleset.id,
      scenarioId: init.scenarioId,
      seq: 0,
      turn: 1,
      phase: 'setup',
      attacker: init.attacker,
      sides: init.sides,
      pieces: {},
      hexMarkers: {},
      decisions: [],
      rng: seedRng(init.seed),
      result: null,
      ext: {},
    };
  }

  /** Create a fresh game and run every setup hook (scenario placement, first phase, ...). */
  createGame(init: GameInit): Transition {
    return this.run(this.initialState(init), (ctx) => {
      for (const hook of this.ruleset.setupHooks) hook.run(ctx);
    });
  }

  currentDecision(state: GameState): Decision | undefined {
    return state.decisions[state.decisions.length - 1];
  }

  /** Concrete legal actions for `side`; optional types skip unrelated generators. */
  legalActions(state: GameState, side: string, types?: readonly string[]): Action[] {
    const decision = this.currentDecision(state);
    if (!decision || decision.owner !== side || state.result) return [];
    const env = this.env(state);
    const out: Action[] = [];
    for (const def of this.ruleset.actions.values()) {
      if (types && !types.includes(def.type)) continue;
      if (!answers(def, decision.kind) || !def.legal) continue;
      for (const a of def.legal(env, decision)) {
        out.push({ ...a, side, decisionId: decision.id } as Action);
      }
    }
    return out;
  }

  validate(state: GameState, action: Action): string | null {
    if (state.result) return 'Game is over';
    const decision = this.currentDecision(state);
    if (!decision) return 'No decision is pending';
    if (decision.id !== action.decisionId) return 'Action answers a stale decision';
    if (decision.owner !== action.side) return `It is ${decision.owner}'s decision`;
    const def = this.ruleset.actions.get(action.type);
    if (!def) return `Unknown action "${action.type}"`;
    if (!answers(def, decision.kind)) {
      return `"${action.type}" cannot answer a "${decision.kind}" decision`;
    }
    return def.validate?.(this.env(state), action, decision) ?? null;
  }

  /** Apply a player action, then any automatic decisions that follow. */
  submit(state: GameState, action: Action): Transition {
    const err = this.validate(state, action);
    if (err) throw new RuleError(err);
    return this.autoResolve(this.step(state, action), 'auto');
  }

  /**
   * Resolve one action that answers the current decision. An answer to a suspended resolution's decision (`ctx.suspend`)
   * pops that decision and resolves the suspended action again, with every answer given so far; a resolution that
   * suspends is dropped (the dice it used are rolled again, the same, when it resumes) and its decision pushed instead.
   */
  private step(state: GameState, action: Action): Transition {
    const decision = this.currentDecision(state)!;
    const susp = decision.data?.[SUSPENDED] as Suspended | undefined;
    const target = susp ? susp.action : action;
    const answers = susp ? [...susp.answers, action] : [];
    const forced = [...this.forced];
    try {
      return this.run(
        state,
        (ctx) => {
          if (susp) ctx.popDecision(decision.id);
          this.ruleset.actions.get(target.type)!.resolve(ctx, target, this.currentDecision(ctx.state)!);
          // The action's effects are all resolved: the after-action hooks (`AfterActionDef`).
          for (const hook of this.ruleset.afterActions) {
            if (ctx.state.result) break;
            hook.run(ctx);
          }
        },
        answers,
      );
    } catch (e) {
      if (!(e instanceof Suspension)) throw e;
      this.forced = forced;
      const asked: Suspended = { action: target, answers };
      return this.run(state, (ctx) => {
        if (susp) ctx.popDecision(decision.id);
        ctx.pushDecision({ ...e.decision, data: { ...e.decision.data, [SUSPENDED]: asked } });
      });
    }
  }

  /** Answer the current decision as if its deadline expired (default policy). */
  timeout(state: GameState): Transition | null {
    const decision = this.currentDecision(state);
    if (!decision) return null;
    const auto = this.findAuto(state, decision, 'timeout');
    if (!auto) return null;
    return this.submit(state, auto);
  }

  private findAuto(state: GameState, decision: Decision, reason: 'auto' | 'timeout'): Action | null {
    const env = this.env(state);
    for (const r of this.ruleset.autoResolvers.get(decision.kind) ?? []) {
      const a = r.resolve(env, decision, reason);
      if (a) return { ...a, side: decision.owner, decisionId: decision.id } as Action;
    }
    return null;
  }

  private autoResolve(t: Transition, reason: 'auto'): Transition {
    let { state } = t;
    const events = [...t.events];
    for (let guard = 0; guard < 10_000; guard++) {
      const decision = this.currentDecision(state);
      if (!decision || state.result) break;
      const auto = this.findAuto(state, decision, reason);
      if (!auto) break;
      const err = this.validate(state, auto);
      if (err) throw new Error(`Auto-resolver produced an illegal action for "${decision.kind}": ${err}`);
      const next = this.step(state, auto);
      state = next.state;
      events.push(...next.events);
    }
    return { state, events };
  }

  /** Fold already-recorded events (replay fast path; no rules are re-run). */
  applyEvents(state: GameState, events: GameEvent[]): GameState {
    let s = state;
    for (const ev of events) s = this.applyOne(s, ev);
    return s;
  }

  /**
   * The events of a transition as `viewer` may see them, each with the `seq` of the real event it stands for. `redact`
   * turns a full state into that viewer's snapshot (the rules' `redactState`); it must be a pure function of the state.
   * An event is passed through (a `dice.rolled` without its `rng` unless it is another side's secret roll, or as a
   * module's redactor rewrites it) only when it names no piece the viewer cannot see and folding it over the previous
   * redacted snapshot gives exactly the next one; otherwise the viewer gets a `view.patch` with the difference, and
   * nothing at all when that difference is empty: an event that changes nothing the viewer may see is not sent, so the
   * number of events a viewer receives never counts what happened out of his sight (A12.1 footnote 18: the opponent is
   * told only what he "will be able to see"). So for every prefix, `applyEvents(redact(before), redacted)` is
   * `redact(after)` but for `seq`, which counts the events the viewer received (`sameView`).
   *
   * Except where a step in between would show the viewer a piece the transition ends by hiding from him (`glimpsed`):
   * a unit set up and then marked hidden or concealed by the same action, whose placement would otherwise name it and
   * its hex. Then the viewer sees only the outcome of a run of events: its dice (as above) and one `view.patch` from the
   * view before the run to the view after it, on its last event (none when they are the same). The run is the shortest one
   * that holds every such step, widened over each neighbouring event that would not pass through as itself, so that the
   * events before and after it, reaching him one by one as above, are all ones he would see as they are. A patch beside
   * the run would tell its piece-by-piece order: Dummies set up one at a time grow a "?" stack 1, 2, 3 where a real
   * concealed stack appears whole (A12.1, A26.15). Only the whole run then folds to the view after it.
   */
  redactTransition(viewer: SideId | null, redact: (state: GameState) => GameState, before: GameState, events: LoggedEvent[]): LoggedEvent[] {
    const fulls: GameState[] = [before];
    for (const ev of events) fulls.push(this.applyOne(fulls[fulls.length - 1]!, ev));
    const views = fulls.map(redact);
    if (glimpsed(views, fulls)) {
      // Only the part of the transition that shows something in passing goes as its outcome; the longest runs of events
      // before and after it whose views, checked with the transition's first and last, show nothing new still go one by
      // one (a public Wind Change after a stack's end-of-turn concealment gain, B25.651).
      const n = events.length;
      const last = views[n]!;
      let i = 0;
      while (i + 1 < n && !glimpsed([...views.slice(0, i + 2), last], fulls)) i++;
      let j = n;
      while (j - 1 > i && !glimpsed([views[0]!, ...views.slice(j - 1)], fulls)) j--;
      // Widen it over the neighbours the viewer would get only as a patch (or not at all): what is left outside goes as
      // itself, the same whatever the hidden pieces are.
      while (i > 0 && !this.passed(viewer, fulls, views, events, i - 1)) i--;
      while (j < n && !this.passed(viewer, fulls, views, events, j)) j++;
      return [
        ...this.eventwise(viewer, fulls, views, events, 0, i),
        ...this.outcomeOnly(viewer, fulls.slice(i, j + 1), views.slice(i, j + 1), events.slice(i, j)),
        ...this.eventwise(viewer, fulls, views, events, j, n),
      ];
    }
    return this.eventwise(viewer, fulls, views, events, 0, events.length);
  }

  /** `redactTransition`'s events `from` to `to` (exclusive), one by one: each passed through, or a patch, or nothing. */
  private eventwise(viewer: SideId | null, fulls: GameState[], views: GameState[], events: LoggedEvent[], from: number, to: number): LoggedEvent[] {
    const out: LoggedEvent[] = [];
    for (let k = from; k < to; k++) {
      const ev = events[k]!;
      const accepted = this.passed(viewer, fulls, views, events, k);
      const { seq: _seq, ...rest } = ev;
      void _seq;
      if (accepted) out.push({ ...rest, ...accepted, seq: ev.seq });
      else {
        const patch = diffStates(views[k]!, views[k + 1]!);
        if (!emptyPatch(patch)) out.push({ type: 'view.patch', payload: patch, seq: ev.seq });
      }
    }
    return out;
  }

  /**
   * Event `k` of a transition as the viewer may receive it as itself (a roll without its `rng`, or as a module's redactor
   * rewrites it), or null when it names a piece he cannot see, or folding it over his view before it does not give his
   * view after it: then he gets a patch or nothing.
   */
  private passed(viewer: SideId | null, fulls: GameState[], views: GameState[], events: LoggedEvent[], k: number): GameEvent | null {
    const ev = events[k]!;
    const full = fulls[k]!;
    const view = views[k]!;
    const nextFull = fulls[k + 1]!;
    const nextView = views[k + 1]!;
    const redactor = this.ruleset.redactors.findLast((r) => r.events?.includes(ev.type));
    const hidden = new Set<string>();
    for (const id of Object.keys(full.pieces)) if (!(id in view.pieces)) hidden.add(id);
    for (const id of Object.keys(nextFull.pieces)) if (!(id in nextView.pieces)) hidden.add(id);
    const secretRoll = ev.type === 'dice.rolled' && (ev.payload as BuiltinPayloads['dice.rolled']).secret;
    let candidate: GameEvent | null = ev.type !== 'dice.rolled' ? ev : secretRoll && secretRoll !== viewer ? null : { ...ev, payload: viewRoll(ev.payload as BuiltinPayloads['dice.rolled'], hidden) };
    if (candidate && redactor?.redactEvent) candidate = redactor.redactEvent(candidate, viewer, this.env(nextFull));
    if (candidate && redactor?.quietWhenUnchanged?.(this.env(nextFull)) && deepEqual({ ...view, seq: 0 }, { ...nextView, seq: 0 })) candidate = null;
    if (!candidate || mentionsAny(candidate.payload, hidden)) return null;
    try {
      return deepEqual(this.applyOne(view, candidate), nextView) ? candidate : null;
    } catch {
      return null;
    }
  }

  /** `redactTransition` for a transition the viewer may see only the outcome of: its dice, then one patch. */
  private outcomeOnly(viewer: SideId | null, fulls: GameState[], views: GameState[], events: LoggedEvent[]): LoggedEvent[] {
    const hidden = new Set<string>();
    fulls.forEach((f, k) => {
      for (const id of Object.keys(f.pieces)) if (!(id in views[k]!.pieces)) hidden.add(id);
    });
    const first = views[0]!;
    const last = views[views.length - 1]!;
    const out: LoggedEvent[] = [];
    for (const [k, ev] of events.entries()) {
      const { seq: _seq, ...rest } = ev;
      void _seq;
      if (k < events.length - 1 && ev.type === 'dice.rolled') {
        const roll = ev.payload as BuiltinPayloads['dice.rolled'];
        let shown = roll.secret && roll.secret !== viewer ? null : viewRoll(roll, hidden);
        // A roll's own redactor (what its label tells of a piece shown as "?"), as `redactTransition` applies it.
        const redactor = this.ruleset.redactors.find((r) => r.events?.includes('dice.rolled'));
        if (shown && redactor?.redactEvent) shown = (redactor.redactEvent({ type: ev.type, payload: shown }, viewer, this.env(fulls[k + 1]!))?.payload as typeof shown | undefined) ?? null;
        if (shown && !mentionsAny(shown, hidden)) out.push({ ...rest, payload: shown, seq: ev.seq });
      } else if (k === events.length - 1) {
        const patch = diffStates(first, last);
        if (!emptyPatch(patch)) out.push({ type: 'view.patch', payload: patch, seq: ev.seq });
      }
    }
    return out;
  }

  private applyOne(state: GameState, ev: GameEvent): GameState {
    const builtin = BUILTIN_EVENTS[ev.type as keyof BuiltinPayloads];
    const def = this.ruleset.events.get(ev.type);
    if (!builtin && !def) throw new Error(`No event definition for "${ev.type}"`);
    return this.produce(state, (draft) => {
      if (builtin) (builtin as (d: Draft<GameState>, p: unknown) => void)(draft, ev.payload);
      else def!.apply(draft, ev.payload);
      draft.seq++;
    });
  }

  private run(start: GameState, body: (ctx: Ctx) => void, answers: Action[] = []): Transition {
    const engine = this;
    let answered = 0;
    const log: LoggedEvent[] = [];
    const limit = this.options.maxEventsPerAction ?? 50_000;
    let state = start;
    let env = this.env(state);

    const setState = (s: GameState) => {
      state = s;
      env = engine.env(s);
    };

    const emitRaw = (ev: GameEvent, applied: Set<string>) => {
      // Replacement effects get first look; each replacer sees an event lineage at most once.
      for (const r of engine.ruleset.replacements.get(ev.type) ?? []) {
        if (applied.has(r.id)) continue;
        if (r.when && !r.when(env, ev)) continue;
        const replaced = r.replace(env, ev);
        if (replaced.length === 1 && replaced[0] === ev) continue;
        const next = new Set(applied).add(r.id);
        for (const e of replaced) emitRaw(e, next);
        return;
      }
      setState(engine.applyOne(state, ev));
      log.push({ ...ev, seq: state.seq });
      if (log.length > limit) throw new Error('Event limit exceeded; probable trigger loop');
      for (const t of engine.ruleset.triggers.get(ev.type) ?? []) {
        t.handler(ctx, ev);
      }
    };

    const ctx: Ctx = {
      get state() {
        return state;
      },
      statics: this.statics,
      query: (name, c, base) => env.query(name, c, base),
      explain: (name, c, base) => env.explain(name, c, base),
      emit(type, payload, source) {
        emitRaw({ type, payload, ...(source ? { source } : {}) }, new Set());
      },
      roll(label, count = 2, opts): DiceRoll {
        const dice: number[] = [];
        let rng = state.rng;
        for (let i = 0; i < count; i++) {
          const forced = engine.forced.shift();
          if (forced !== undefined) {
            dice.push(forced);
          } else {
            const [v, next] = rollDie(rng);
            dice.push(v);
            rng = next;
          }
        }
        ctx.emit('dice.rolled', { label, dice, rng, ...(opts?.secret ? { secret: opts.secret } : {}) });
        return { label, dice, total: dice.reduce((a, b) => a + b, 0) };
      },
      pushDecision(d) {
        const decision: Decision = { ...d, id: `d${state.seq + 1}` };
        ctx.emit('decision.pushed', { decision });
        return decision;
      },
      popDecision(id) {
        const target = id ?? state.decisions[state.decisions.length - 1]?.id;
        if (target) ctx.emit('decision.popped', { id: target });
      },
      endGame(result) {
        ctx.emit('game.ended', { result });
      },
      fail(message): never {
        throw new RuleError(message);
      },
      suspend(decision): never {
        throw new Suspension(decision);
      },
      answer() {
        return answers[answered++];
      },
      proc(id) {
        const fn = engine.ruleset.procedures.get(id);
        if (!fn) throw new Error(`No procedure "${id}" in ruleset ${engine.ruleset.id}`);
        return fn as never;
      },
    };

    body(ctx);

    const finalEnv = this.env(state);
    for (const inv of this.ruleset.invariants) {
      const violation = inv.check(finalEnv);
      if (violation) throw new Error(`Invariant "${inv.id}" violated: ${violation}`);
    }
    if (!state.result && state.decisions.length === 0 && state.phase !== 'setup') {
      throw new Error('Engine stalled: no pending decision and the game has not ended');
    }
    return { state, events: log };
  }
}
