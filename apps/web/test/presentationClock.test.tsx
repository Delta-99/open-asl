// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act as reactAct, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Action, Ctx, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import {
  CC_OUTCOME_MS,
  CZ_DEF,
  CZ_DEF_ID,
  CZ_WINDOW,
  DICE_BEAT_MS,
  DICE_REVEAL_MS,
  FP,
  SNIPER_ATTACK,
  SNIPER_BEAT_MS,
  SNIPER_DR_EVENT,
  SNIPER_PLACED_EVENT,
  aslConcealmentModules,
  aslCoreModules,
  piecesModule,
  presentationMs,
  rollBeatMs,
  sk1CoreModules,
  sk2CoreModules,
  sk3CoreModules,
  turnModule,
  type FireDeclaration,
  type FireMode,
  type ResolveFireFn,
  type ScenarioDef,
  type SniperAttackFn,
} from '@asl/rules';
import { makeEngine, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { useGameFx, type PresentationControl } from '../src/fx/useGameFx';
import { usePresentation, type Presentation } from '../src/game/presentation';

vi.mock('../src/audio/engine', () => ({ playSfx: () => {} }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/*
 * The screen plays each action beat by beat at the shared lengths (`presentationMs`), queued behind what is still playing;
 * the server keeps the same queue to start a window's fixed wait once the window is shown (ASLRB A12.1 footnote 18,
 * A14.2-A14.4). At Full, the last event of each action is shown exactly when `presentationMs` says, whatever came before.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const SIDES: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 7 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 7 }] };
const testModule: RuleModule = {
  id: 'test.sniper',
  install(r) {
    r.setup({ id: 'test.snipers', run: (ctx) => Object.entries({ ru: 'zP5', ge: 'zGG10' }).forEach(([side, hex]) => ctx.emit(SNIPER_PLACED_EVENT, { side, hex, san: 7 })) });
    // The attack made on its dr, as an activation makes it (A14.2): the dr is told first.
    r.action<Action & { dr: number }>({
      type: 'test.sniper',
      decisionKinds: ['phase'],
      resolve(ctx: Ctx, a) {
        ctx.emit(SNIPER_DR_EVENT, { side: 'ru', dr: a.dr, effective: a.dr <= 2 });
        if (a.dr <= 2) ctx.proc<SniperAttackFn>(SNIPER_ATTACK)(ctx, { side: 'ru', dr: a.dr });
      },
    });
    r.action<Action & { decl: FireDeclaration; mode: FireMode }>({ type: 'test.fire', decisionKinds: ['phase'], resolve: (ctx: Ctx, a) => ctx.proc<ResolveFireFn>(FP.resolve)(ctx, a.decl, a.mode) });
  },
};
const bed = (pieces: PieceSpec[], dice: number[]) =>
  makeEngine({ board: 'z', scenario: SIDES, modules: ASL, extra: [testModule], startPhase: 'PFPh', counters: { [CZ_DEF_ID]: CZ_DEF }, dice: [...dice, ...Array(60).fill(6)], seed: 'presentation-clock', pieces }) as { engine: Engine; state: GameState };
const ge = (id: string, hex: string, def = 'ge.467'): PieceSpec => ({ id, def, side: 'ge', hex });
const ru = (id: string, hex: string, def = 'ru.447'): PieceSpec => ({ id, def, side: 'ru', hex });

let seen: { present: Presentation } | null = null;
function Screen({ engine, state, log }: { engine: Engine; state: GameState; log: LoggedEvent[] }) {
  const present = usePresentation(engine, state, log, false, 0);
  const d = engine.currentDecision(present.state);
  useGameFx(engine.env(state), log, d, 'full', null, present, 0);
  seen = { present };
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
 * Plays `before` to its end, then `batches` one right after another (each its own action, all arriving at once), and
 * returns each batch's events.
 */
function play(pieces: PieceSpec[], dice: number[], before: Step[], batches: Step[]) {
  const { engine, state } = bed(pieces, dice);
  const created = engine.createGame({ scenarioId: 'test', sides: state.sides, attacker: state.attacker, seed: 'test' });
  let log = [...created.events];
  reactAct(() => root!.render(createElement(Screen, { engine, state, log })));
  let s = state;
  const submit = (step: Step) => {
    const d = engine.currentDecision(s)!;
    const a = typeof step === 'function' ? step(engine, s) : step;
    const t = engine.submit(s, { ...a, side: d.owner, decisionId: d.id } as Action);
    s = t.state;
    log = [...log, ...(t.events as LoggedEvent[])];
    reactAct(() => root!.render(createElement(Screen, { engine, state: s, log })));
    return t.events as LoggedEvent[];
  };
  for (const step of before) {
    submit(step);
    wait(60_000);
  }
  return { engine, events: batches.map(submit), state: () => s };
}

/** The last event of the last batch is shown exactly `ms` after the batches arrived (not a millisecond before). */
function expectShownAt(ms: number) {
  if (ms > 0) {
    wait(ms - 1);
    expect(seen!.present.resolving, `still playing at ${ms - 1} ms`).toBe(true);
    wait(1);
  }
  expect(seen!.present.resolving, `shown at ${ms} ms`).toBe(false);
}

/** When the screen shows the last batch, by the shared model: the batches before it queue, the last one is revealed. */
const modelled = (batches: LoggedEvent[][]) => batches.slice(0, -1).reduce((t, b) => t + presentationMs(b).queueMs, 0) + presentationMs(batches[batches.length - 1]!).revealMs;

const FIRE = { type: 'test.fire', decl: { units: ['g0'], sw: [], target: 'zK4' }, mode: 'prep' };
const FIRE_BED: [PieceSpec[], number[]] = [[ge('g0', 'zK5'), ru('r1', 'zK4')], [3, 4, 2, 2, 1]];
const W = ru('rw', 'zA1');

describe('the screen shows each action when the presentation clock says (A12.1 footnote 18, A14.2-A14.4)', () => {
  it('a Prep Fire whose DR calls for the Sniper: the fire, the MC, the SAN and the dr, then the forfeit window', () => {
    const r = play(...FIRE_BED, [], [FIRE]);
    expect(r.engine.currentDecision(r.state())?.kind).toBe(CZ_WINDOW);
    const t = presentationMs(r.events[0]!);
    expect(t.revealMs).toBe(DICE_BEAT_MS.full * 2 + SNIPER_BEAT_MS.full.san + SNIPER_BEAT_MS.full.dr);
    expectShownAt(modelled(r.events));
  });

  it('the forfeit closed at once behind the fire that opened it: the attack is shown after the fire, the Check window last', () => {
    const r = play(...FIRE_BED, [], [FIRE, { type: 'cz.window', choice: { yes: false } }]);
    expect(r.events[1]!.some((e) => e.type === 'asl.sniper.located')).toBe(true);
    expectShownAt(modelled(r.events));
  });

  it('a Sniper attack and the target chosen back to back (A14.2)', () => {
    const r = play([W, ge('g1', 'zP8'), ge('g2', 'zP8'), ge('g3', 'zP8')], [3, 4, 5, 5, 2, 2], [], [{ type: 'test.sniper', dr: 2 }, { type: 'sniper.choose', choice: 'g2' }]);
    expectShownAt(modelled(r.events));
  });

  it('a leader wounded: the wound severity roll is a beat inside the attack\'s result (A14.3, A17.11)', () => {
    const r = play([W, ge('a1', 'zP8', 'ge.L91')], [3, 4, 2], [], [{ type: 'test.sniper', dr: 2 }]);
    expect(r.events[0]!.some((e) => e.type === 'dice.rolled' && /wound severity/.test(String((e.payload as { label?: string }).label)))).toBe(true);
    expectShownAt(modelled(r.events));
  });

  it('the Sniper Check made after the attack, then the next action at once (A14.4)', () => {
    const units = (engine: Engine, s: GameState) => ({ type: 'cz.window', choice: { units: (engine.currentDecision(s)!.data as { units: string[] }).units } });
    const r = play([W, ge('g1', 'zP8'), ge('g2', 'zP8')], [3, 4, 6, 1, 3, 3], [], [{ type: 'test.sniper', dr: 2 }, units, { type: 'test.sniper', dr: 5 }]);
    expectShownAt(modelled(r.events));
  });

  it('three actions sent one after another: each queues behind the last', () => {
    const r = play([W, ge('g1', 'zP8'), ru('r2', 'zK4'), ge('g0', 'zK5')], [3, 4, 2, 6, 6, 3, 3, 3, 3], [], [{ type: 'test.sniper', dr: 4 }, FIRE, { type: 'test.sniper', dr: 5 }]);
    expectShownAt(modelled(r.events));
  });
});

/*
 * The beats the model counts that a played game reaches only rarely: simultaneous Close Combat rolls and their outcomes,
 * a phase change inside a roll's beat, an attack called for with no roll's toast to go on, a secret roll. Played on the
 * effects alone (the reveals they ask for, timed), from events as the rules record them.
 */
describe('the beats the model counts, timed on the effects alone', () => {
  function timeOf(batches: Omit<LoggedEvent, 'seq'>[][]) {
    const { engine, state } = bed([W, ge('g1', 'zP8')], []);
    const env = engine.env(state);
    const reveals: { seq: number; at: number }[] = [];
    const present: PresentationControl = { state, reveal: (seq) => reveals.push({ seq, at: performance.now() }), flush: () => {} };
    const t0 = performance.now();
    let seq = 0;
    let log: LoggedEvent[] = [{ seq: ++seq, type: 'test.start', payload: {} }];
    function Fx({ log: l }: { log: LoggedEvent[] }) {
      useGameFx(env, l, undefined, 'full', null, present, 0);
      return null;
    }
    reactAct(() => root!.render(createElement(Fx, { log })));
    const ends: number[] = [];
    for (const b of batches) {
      log = [...log, ...b.map((e) => ({ ...e, seq: ++seq }) as LoggedEvent)];
      ends.push(seq);
      reactAct(() => root!.render(createElement(Fx, { log })));
    }
    wait(60_000);
    return ends.map((end) => Math.min(...reveals.filter((r) => r.seq >= end).map((r) => r.at)) - t0);
  }
  const ev = (type: string, payload: Record<string, unknown> = {}) => ({ type, payload });
  const roll = (label: string, dice = [3, 4]) => ev('dice.rolled', { label, dice });

  it('simultaneous CC rolls: each a long beat, the outcomes a beat of their own, then the next roll', () => {
    const cc = [roll('CC ge in P8'), roll('CC ru in P8'), ev('piece.tagged', { id: 'g1', tags: { pinned: true } }), roll('MC for g1')];
    const [at] = timeOf([cc]);
    expect(presentationMs(cc).revealMs).toBe(rollBeatMs('full', true) * 2 + CC_OUTCOME_MS.full + DICE_REVEAL_MS.full);
    expect(at).toBe(presentationMs(cc).revealMs);
  });

  it('a phase change in a roll\'s beat waits for the beat to end; a second action queues behind the first', () => {
    const a = [roll('MC for g1'), ev('turn.phaseEnded', { phase: 'PFPh' })];
    const b = [roll('MC for g1')];
    const [ta, tb] = timeOf([a, b]);
    expect(presentationMs(a)).toEqual({ queueMs: DICE_BEAT_MS.full, revealMs: DICE_BEAT_MS.full });
    expect(ta).toBe(presentationMs(a).revealMs);
    expect(tb).toBe(presentationMs(a).queueMs + presentationMs(b).revealMs);
  });

  it('an attack called for with no roll\'s toast up opens a toast of its own; a secret roll takes no time', () => {
    const a = [ev('asl.sniper.activated', { side: 'ru', by: 'ge', total: 7 }), ev('dice.rolled', { label: 'Sniper dr', dice: [5] }), ev('asl.sniper.dr', { side: 'ru', dr: 5, effective: false })];
    const b = [ev('dice.rolled', { label: 'secret dr', dice: [2], secret: 'ru' }), roll('MC for g1')];
    const [ta, tb] = timeOf([a, b]);
    expect(presentationMs(a).revealMs).toBe(DICE_BEAT_MS.full + SNIPER_BEAT_MS.full.san + SNIPER_BEAT_MS.full.dr);
    expect(ta).toBe(presentationMs(a).revealMs);
    expect(tb).toBe(presentationMs(a).queueMs + presentationMs(b).revealMs);
  });

  it('footsteps and other beats without dice take no time of their own', () => {
    const a = [ev('piece.moved', { id: 'g1', from: { kind: 'hex', hex: 'zP8' }, loc: { kind: 'hex', hex: 'zP7' } })];
    const b = [roll('MC for g1')];
    const [ta, tb] = timeOf([a, b]);
    expect(presentationMs(a)).toEqual({ queueMs: 0, revealMs: 0 });
    expect(ta).toBe(0);
    expect(tb).toBe(presentationMs(b).revealMs);
  });
});
