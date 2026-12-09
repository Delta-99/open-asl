// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act as reactAct, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Action, Ctx, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import {
  CZ5_DEF,
  CZ5_DEF_ID,
  CZ_DEF,
  CZ_DEF_ID,
  CZ_WINDOW,
  FORTIFICATIONS_MODULE,
  FP,
  SNIPER_ATTACK,
  SNIPER_BEAT_MS,
  SNIPER_PLACED_EVENT,
  aslConcealmentModules,
  aslCoreModules,
  piecesModule,
  sk1CoreModules,
  sk2CoreModules,
  sk3CoreModules,
  sniperBeatKinds,
  turnModule,
  windowLeadMs,
  type FireDeclaration,
  type FireMode,
  type HexTerrainSpec,
  type ResolveFireFn,
  type ScenarioDef,
  type SniperAttackFn,
} from '@asl/rules';
import { makeEngine, type PieceSpec } from '../../../packages/rules/test/fixtures';
import type { GameFx } from '../src/fx/useGameFx';
import { useGameFx } from '../src/fx/useGameFx';
import { usePresentation, type Presentation } from '../src/game/presentation';

vi.mock('../src/audio/engine', () => ({ playSfx: () => {} }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/*
 * Every answer in a Sniper's sequence (ASLRB A14.2-A14.4) is shown step by step, whether or not it rolls: the board, the
 * log and the next choice or window follow the Sniper beats it starts, and the window comes once they have all played, at
 * the lead the server gives a window's fixed wait (`windowLeadMs`).
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const SIDES: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 7 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 7 }] };
const testSniper = (at: Record<string, string>, foxholes: string[]): RuleModule => ({
  id: 'test.sniper',
  install(r) {
    r.setup({
      id: 'test.snipers',
      run(ctx) {
        for (const [side, hex] of Object.entries(at)) ctx.emit(SNIPER_PLACED_EVENT, { side, hex, san: 7 });
        if (foxholes.length) ctx.emit('asl.fort.placed', { side: 'ge', counters: foxholes.map((hex, k) => ({ id: `ge.fort${k + 1}`, side: 'ge', kind: 'foxhole', hex, hidden: true, capacity: 1 })) });
      },
    });
    r.action<Action & { dr: number }>({ type: 'test.sniper', decisionKinds: ['phase'], resolve: (ctx: Ctx, a) => ctx.proc<SniperAttackFn>(SNIPER_ATTACK)(ctx, { side: 'ru', dr: a.dr }) });
    r.action<Action & { decl: FireDeclaration; mode: FireMode }>({ type: 'test.fire', decisionKinds: ['phase'], resolve: (ctx: Ctx, a) => ctx.proc<ResolveFireFn>(FP.resolve)(ctx, a.decl, a.mode) });
  },
});
interface Bed {
  pieces: PieceSpec[];
  dice: number[];
  at?: Record<string, string>;
  terrain?: Record<string, HexTerrainSpec>;
  foxholes?: string[];
  ssr?: ScenarioDef['ssr'];
}
const bed = (o: Bed) =>
  makeEngine({
    board: 'z',
    scenario: { ...SIDES, ...(o.ssr ? { ssr: o.ssr } : {}) },
    modules: ASL,
    extra: [testSniper(o.at ?? { ru: 'zP5', ge: 'zGG10' }, o.foxholes ?? [])],
    startPhase: 'PFPh',
    terrain: o.terrain,
    counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF },
    dice: [...o.dice, ...Array(60).fill(6)],
    seed: 'sniper-reveal',
    pieces: o.pieces,
  }) as { engine: Engine; state: GameState };
const ge = (id: string, hex: string, extra: Partial<PieceSpec> = {}): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex, ...extra });
const WATCH: PieceSpec = { id: 'rw', def: 'ru.447', side: 'ru', hex: 'zA1' };
const BUILDING: Record<string, HexTerrainSpec> = { zP8: { terrain: 'building-stone', buildingId: 'z-B1', building: { upper: 1, stairwell: 'inherent' }, obstacleHeight: 1.5 } };

/** A decision as the screen shows it: its kind, owner and step or window. */
const nameOf = (d: { kind: string; owner: string; data?: Record<string, unknown> }) => `${d.kind}:${d.owner}:${String(d.data?.['window'] ?? d.data?.['step'] ?? '')}`;
let seen: { present: Presentation; fx: GameFx; decision: string | null } | null = null;
function Screen({ engine, state, log }: { engine: Engine; state: GameState; log: LoggedEvent[] }) {
  const present = usePresentation(engine, state, log, false, 0);
  const d = engine.currentDecision(present.state);
  const fx = useGameFx(engine.env(state), log, d, 'full', null, present, 0);
  seen = { present, fx, decision: d ? nameOf(d) : null };
  return null;
}
let root: Root | null = null;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] });
  root = createRoot(document.createElement('div'));
});
afterEach(() => {
  reactAct(() => root?.unmount());
  root = null;
  seen = null;
  vi.useRealTimers();
});
const wait = (ms: number) => reactAct(() => void vi.advanceTimersByTime(ms));

type Step = Record<string, unknown> | ((engine: Engine, s: GameState) => Record<string, unknown>);
/**
 * Plays `steps` on the screen, each to its end, then the last one: returns the state before it, its transition, and the
 * decision shown before it.
 */
function stage(o: Bed, steps: Step[]) {
  const { engine, state } = bed(o);
  const created = engine.createGame({ scenarioId: 'test', sides: state.sides, attacker: state.attacker, seed: 'test' });
  let log = [...created.events];
  reactAct(() => root!.render(createElement(Screen, { engine, state, log })));
  let s = state;
  let last: { before: GameState; events: LoggedEvent[]; state: GameState } | null = null;
  for (const step of steps) {
    const d = engine.currentDecision(s)!;
    const a = typeof step === 'function' ? step(engine, s) : step;
    const t = engine.submit(s, { ...a, side: d.owner, decisionId: d.id } as Action);
    last = { before: s, events: t.events as LoggedEvent[], state: t.state };
    s = t.state;
    log = [...log, ...(t.events as LoggedEvent[])];
    reactAct(() => root!.render(createElement(Screen, { engine, state: s, log })));
    const next = engine.currentDecision(s);
    if (step !== steps[steps.length - 1]) wait(60_000);
    else return { engine, ...last, next: next ? nameOf(next) : null };
  }
  throw new Error('no steps');
}

/** The answer's events wait for their beats: nothing of it shows at once, the window last, at the server's lead. */
function expectPlayedInOrder(r: ReturnType<typeof stage>) {
  const first = r.events.find((e) => e.type === 'dice.rolled' || sniperBeatKinds(e).length > 0)!;
  expect(first, 'the answer starts a Sniper beat').toBeTruthy();
  // At once: the answer's first step is still to play; the decision it leads to is not shown yet.
  expect(seen!.present.resolving).toBe(true);
  expect(Math.max(...seen!.present.log.map((e) => e.seq))).toBeLessThan(first.seq);
  if (!r.next?.startsWith('phase:')) expect(seen!.decision).not.toBe(r.next);
  const lead = windowLeadMs(r.events);
  if (r.next && !r.next.startsWith('phase:')) {
    // A window or a choice opened: it is shown once every beat before it has played (a window's fixed wait is put back on
    // the server by the same lengths).
    wait(lead - 100);
    if (!r.next?.startsWith('phase:')) expect(seen!.decision).not.toBe(r.next);
    wait(200);
    expect(seen!.decision).toBe(r.next);
  }
  wait(60_000);
  expect(seen!.present.resolving).toBe(false);
  expect(seen!.decision).toBe(r.next);
  return r.next;
}
/** The attack's result is in the log only once its target beat has played (A14.3). */
function expectResultAfterTarget(r: ReturnType<typeof stage>) {
  expect(r.events.some((e) => e.type === 'asl.sniper.result')).toBe(true);
  wait(SNIPER_BEAT_MS.full.target - 100);
  expect(seen!.present.log.some((e) => e.seq > r.before.seq && e.type === 'asl.sniper.result')).toBe(false);
  if (!r.next?.startsWith('phase:')) expect(seen!.decision).not.toBe(r.next);
}

describe('a Sniper choice that rolls no dice is shown beat by beat, its prompt after them (A14.2-A14.4)', () => {
  it('the Location chosen (A14.2): the target, then the result', () => {
    const o = { dice: [3, 4], terrain: BUILDING, pieces: [WATCH, ge('g1', 'zP8'), ge('g2', 'zP8', { level: 1 })] };
    const r = stage(o, [{ type: 'test.sniper', dr: 2 }, { type: 'sniper.choose', choice: 'zP8:1' }]);
    expectResultAfterTarget(r);
    expectPlayedInOrder(stage(o, [{ type: 'test.sniper', dr: 2 }, { type: 'sniper.choose', choice: 'zP8:1' }]));
  });

  it('the enemy Sniper counter picked (A14.2, A14.31), and Random Selection picked: the Sniper Check window after the result', () => {
    const o = { dice: [3, 4], at: { ru: 'zP5', ge: 'zP8' }, pieces: [WATCH, ge('g1', 'zP8')] };
    const r = stage(o, [{ type: 'test.sniper', dr: 1 }, { type: 'sniper.choose', choice: 'sniper' }]);
    expectResultAfterTarget(r);
    expect(expectPlayedInOrder(stage(o, [{ type: 'test.sniper', dr: 1 }, { type: 'sniper.choose', choice: 'sniper' }]))).toBe(`${CZ_WINDOW}:ge:sniperCheck`);
    expectPlayedInOrder(stage(o, [{ type: 'test.sniper', dr: 2 }, { type: 'sniper.choose', choice: 'random' }]));
  });

  it('a tie chosen (A14.2): the target, the result, the new Sniper dr', () => {
    const o = { dice: [3, 4, 5, 5, 2, 2], pieces: [WATCH, ge('g1', 'zP8'), ge('g2', 'zP8'), ge('g3', 'zP8')] };
    const r = stage(o, [{ type: 'test.sniper', dr: 2 }, { type: 'sniper.choose', choice: 'g2' }]);
    expectResultAfterTarget(r);
    expect(expectPlayedInOrder(stage(o, [{ type: 'test.sniper', dr: 2 }, { type: 'sniper.choose', choice: 'g2' }]))).toBe(`${CZ_WINDOW}:ge:sniperCheck`);
  });

  it('an equidistant hex chosen (A14.21): the counter\'s move and the Random Selection, then the tie choice', () => {
    const o = { dice: [3, 4], pieces: [ge('g1', 'zP10'), ge('g2', 'zP6'), ge('g3', 'zP6')] };
    const r = stage(o, [{ type: 'test.sniper', dr: 2 }, { type: 'sniper.choose', choice: 'zP6' }]);
    expect(expectPlayedInOrder(r)).toBe('asl.sniperChoice:ru:tie');
  });

  it('the reveal window answered (A14.21): what follows it waits for its beats', () => {
    const ssr = [{ module: FORTIFICATIONS_MODULE, params: { side: 'ge', foxholes: 2, within: ['zP10', 'zP6'] } }] as ScenarioDef['ssr'];
    const o = { dice: [3, 4], pieces: [ge('g1', 'zP10'), ge('g2', 'zP6')], foxholes: ['zP10'], ssr };
    const r = stage(o, [{ type: 'test.sniper', dr: 2 }, { type: 'cz.window', choice: { forts: [] } }, { type: 'sniper.choose', choice: 'zP6' }]);
    expectPlayedInOrder(r);
  });

  it('the Sniper Check made (A14.4): its DR and result before what follows', () => {
    const o = { dice: [3, 4, 6, 1, 3, 3], pieces: [WATCH, ge('g1', 'zP8'), ge('g2', 'zP8')] };
    const units = (engine: Engine, s: GameState) => ({ type: 'cz.window', choice: { units: (engine.currentDecision(s)!.data as { units: string[] }).units } });
    const r = stage(o, [{ type: 'test.sniper', dr: 2 }, units]);
    expect(r.events.some((e) => e.type === 'asl.sniper.check')).toBe(true);
    expectPlayedInOrder(r);
  });
});

describe('the Sniper repositioned after a forfeit (A14.2): the move is shown before the game goes on', () => {
  it('the counter moves on its beat; the decision after it follows', () => {
    // The German squad's Prep Fire DR 3+4 = 7 calls for the Russian Sniper (SAN 7); its dr 1 is forfeited.
    const o = { dice: [3, 4, 2, 2, 1], pieces: [ge('g0', 'zK5'), { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK4' } as PieceSpec] };
    const r = stage(o, [
      { type: 'test.fire', decl: { units: ['g0'], sw: [], target: 'zK4' }, mode: 'prep' },
      { type: 'cz.window', choice: { yes: true } },
      (engine: Engine, s: GameState) => engine.legalActions(s, engine.currentDecision(s)!.owner).find((a) => a.type === 'sniper.reposition')! as unknown as Record<string, unknown>,
    ]);
    expect(r.events.some((e) => e.type === 'asl.sniper.moved')).toBe(true);
    expectPlayedInOrder(r);
  });
});

describe('an undo takes the undone Sniper sequence off the screen', () => {
  it('the held toast and its card go; the action played again shows its own card alone', () => {
    const o = { dice: [3, 4, 2, 2, 1], pieces: [ge('g0', 'zK5'), { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK4' } as PieceSpec] };
    const { engine, state } = bed(o);
    const created = engine.createGame({ scenarioId: 'test', sides: state.sides, attacker: state.attacker, seed: 'test' });
    const base = [...created.events];
    reactAct(() => root!.render(createElement(Screen, { engine, state, log: base })));
    const d = engine.currentDecision(state)!;
    const fire = { type: 'test.fire', decl: { units: ['g0'], sw: [], target: 'zK4' }, mode: 'prep', side: d.owner, decisionId: d.id } as unknown as Action;
    const t = engine.submit(state, fire);
    expect(engine.currentDecision(t.state)?.kind).toBe(CZ_WINDOW);
    reactAct(() => root!.render(createElement(Screen, { engine, state: t.state, log: [...base, ...(t.events as LoggedEvent[])] })));
    wait(60_000);
    // The forfeit window holds the sequence open: its toast and card stay up.
    expect(seen!.fx.toasts.filter((x) => x.sniper)).toHaveLength(1);
    // Undo: back to before the fire.
    reactAct(() => root!.render(createElement(Screen, { engine, state, log: base })));
    expect(seen!.fx.toasts).toEqual([]);
    // Played again: one card, its own.
    reactAct(() => root!.render(createElement(Screen, { engine, state: t.state, log: [...base, ...(t.events as LoggedEvent[])] })));
    wait(60_000);
    expect(seen!.fx.toasts.filter((x) => x.sniper)).toHaveLength(1);
  });
});
