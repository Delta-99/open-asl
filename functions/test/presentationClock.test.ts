import { describe, expect, it } from 'vitest';
import { Timestamp } from 'firebase-admin/firestore';
import type { Action, Ctx, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import {
  CZ_DEF,
  CZ_DEF_ID,
  CZ_WINDOW,
  DR_ORIGINAL,
  SNIPER_PLACED_EVENT,
  aslConcealmentModules,
  aslCoreModules,
  czWindowData,
  piecesModule,
  presentationMs,
  sk1CoreModules,
  sk2CoreModules,
  sk3CoreModules,
  turnModule,
  type DrOriginalFn,
  type ScenarioDef,
} from '@asl/rules';
import { WINDOW_LATENCY_MS, WINDOW_SECONDS, type MatchDoc } from '@asl/platform';
import { makeEngine, type PieceSpec } from '../../packages/rules/test/fixtures';
import { answeredInTime, deadlineAfter, presentationClock, windowClosable } from '../src/lib/clock';
import { actionTiming, atOnceChoice, closingChoice, sameEarlyAnswer, type EarlyAnswerDoc } from '../src/lib/windows';
import { stepsOf, viewersOf, type ViewSeqs } from '../src/lib/views';
import { KEY } from './viewShape';

/*
 * The presentation clock (ASLRB A12.1 footnote 18, A14.2-A14.4): a window's fixed wait begins once every screen playing at
 * Full has shown it, counting everything still playing before it, and is the same whatever its owner holds.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const SIDES: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 7 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 7 }] };
const testModule: RuleModule = {
  id: 'test.sniper',
  install(r) {
    r.setup({ id: 'test.snipers', run: (ctx) => Object.entries({ ru: 'zP5', ge: 'zGG10' }).forEach(([side, hex]) => ctx.emit(SNIPER_PLACED_EVENT, { side, hex, san: 7 })) });
    // A German Original DR equal to the Russian SAN calls for the Russian Sniper (A14.1).
    r.action<Action & { total: number }>({ type: 'test.dr', decisionKinds: ['phase'], resolve: (ctx: Ctx, a) => ctx.proc<DrOriginalFn>(DR_ORIGINAL)(ctx, { kind: 'MC', by: 'ge', total: a.total, label: 'test MC' }) });
    // A roll shown as a toast that calls for nothing.
    r.action<Action>({ type: 'test.roll', decisionKinds: ['phase'], resolve: (ctx: Ctx) => void ctx.roll('Morale Check', 2) });
  },
};
const bed = (pieces: PieceSpec[], dice: number[]) =>
  makeEngine({ board: 'z', scenario: SIDES, modules: ASL, extra: [testModule], startPhase: 'PFPh', counters: { [CZ_DEF_ID]: CZ_DEF }, dice: [...dice, ...Array(60).fill(6)], seed: 'presentation-clock', pieces }) as { engine: Engine; state: GameState };
const ge = (id: string, hex: string, tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex, tags });
/** No Good Order Russian unit sees P8: what is beneath its top counter stays unseen (A12.16). */
const BROKEN: PieceSpec = { id: 'rb', def: 'ru.447', side: 'ru', hex: 'zA1', tags: { broken: true } };
/**
 * Twins: beneath the broken top squad in P8, a Good Order squad that may make the Sniper Check (the owner holds a choice)
 * or one that has moved this Player Turn and may not. The Sniper dr 1 is effective; Random Location DR 3, 4; Random
 * Selection 6, 1 takes the top squad.
 */
const twin = (beneath: PieceSpec['tags'], before: number[] = []) => bed([BROKEN, ge('top', 'zP8', { broken: true, onTop: 1 }), ge('low', 'zP8', beneath)], [...before, 1, 3, 4, 6, 1]);
const MATCH: Pick<MatchDoc, 'pace'> = { pace: 'live' };
const ms = (t: Timestamp) => t.toMillis();

/** The server's handling of one committed action at `at` (ms): its views, its timing, the clock and the deadline after it. */
function serve(engine: Engine, before: GameState, action: Record<string, unknown>, seq: number, at: number, playbackEnd: number | undefined, visibility: 'public' | 'private' = 'public', bases: ViewSeqs = {}) {
  const d = engine.currentDecision(before)!;
  const t = engine.submit(before, { ...action, side: d.owner, decisionId: d.id } as Action);
  const viewers = viewersOf({ visibility }, before.sides);
  const { steps, snapshots } = stepsOf(engine, before, t, seq, d.owner, viewers, KEY, bases);
  const timing = actionTiming(engine, before, t, steps.find((s) => s.viewer === 'public')?.events);
  const clock = presentationClock(playbackEnd, at, timing);
  const deadline = deadlineAfter(MATCH, engine, t.state, seq, clock.shownAt, at);
  return { t, steps, timing, clock, deadline, bases: Object.fromEntries(snapshots.map((s) => [s.viewer, s.eventSeq])) as ViewSeqs };
}

/**
 * The German DR that calls for the Sniper, its forfeit window closed at once 40 ms later under the Russian standing order
 * ("Don't ask", Forfeit Off: attack), which opens the German Sniper Check window.
 */
function forfeitThenCheck(beneath: PieceSpec['tags'], visibility: 'public' | 'private' = 'public', t0 = 1_000_000) {
  const { engine, state } = twin(beneath);
  const a = serve(engine, state, { type: 'test.dr', total: 7 }, 1, t0, undefined, visibility);
  const forfeit = engine.currentDecision(a.t.state)!;
  expect(czWindowData(forfeit).window).toBe('sniperForfeit');
  const choice = atOnceChoice(engine, a.t.state, 1, undefined)!;
  expect(choice).toEqual({ yes: false });
  const b = serve(engine, a.t.state, { type: 'cz.window', choice }, 2, t0 + 40, a.clock.playbackEnd, visibility, a.bases);
  const check = engine.currentDecision(b.t.state)!;
  expect([check.kind, czWindowData(check).window, check.owner]).toEqual([CZ_WINDOW, 'sniperCheck', 'ge']);
  return { engine, a, b, t0 };
}

describe('the presentation clock', () => {
  it('an action starts at the later of its commit and the end of those before it; it never goes back', () => {
    const t = { queueMs: 3000, revealMs: 2500 };
    expect(presentationClock(undefined, 1000, t)).toEqual({ playbackEnd: 4000, shownAt: 3500 });
    expect(presentationClock(9000, 1000, t)).toEqual({ playbackEnd: 12_000, shownAt: 11_500 });
    expect(presentationClock(500, 1000, { queueMs: 0, revealMs: 0 })).toEqual({ playbackEnd: 1000, shownAt: 1000 });
    // Two commits racing on one position: only one is committed (the action count), and each reads the end in its
    // transaction, so a later commit's end is never before an earlier one's.
    let end: number | undefined;
    for (const at of [1000, 1040, 1200, 900]) {
      const next = presentationClock(end, at, t).playbackEnd;
      expect(next).toBeGreaterThan(end ?? 0);
      end = next;
    }
  });

  it('the forfeit closed at once, then the Sniper Check window: its wait begins once the attack has been shown after the fire (A14.2, A14.4)', () => {
    const { a, b, t0 } = forfeitThenCheck({});
    expect(a.timing.revealMs).toBeGreaterThan(0);
    expect(b.timing.revealMs).toBeGreaterThan(0);
    // Shown once the first action's beats have played and the attack's have played after them.
    expect(b.clock.shownAt).toBe(t0 + a.timing.queueMs + b.timing.revealMs);
    expect(ms(b.deadline!.at as Timestamp)).toBe(t0 + a.timing.queueMs + b.timing.revealMs + WINDOW_LATENCY_MS + WINDOW_SECONDS * 1000);
    // Not from the second commit alone, which would leave the owner the window's wait less the first action's beats.
    expect(ms(b.deadline!.at as Timestamp)).toBeGreaterThan(t0 + 40 + b.timing.revealMs + WINDOW_LATENCY_MS + WINDOW_SECONDS * 1000);
  });

  it('twins: the owner holds a unit that may make the Check, or none: the same deadline for both seats and the spectator, public or private', () => {
    const A = forfeitThenCheck({});
    const B = forfeitThenCheck({ moved: true });
    expect((A.engine.currentDecision(A.b.t.state)!.data as { units: string[] }).units).toEqual(['low']);
    expect((B.engine.currentDecision(B.b.t.state)!.data as { units: string[] }).units).toEqual([]);
    expect(B.b.deadline).toEqual(A.b.deadline);
    expect(B.a.clock).toEqual(A.a.clock);
    expect(B.b.clock).toEqual(A.b.clock);
    // The deadline is one match document: every seat and the spectator read the same. Every screen plays the same beats.
    for (const r of [A, B])
      for (const x of [r.a, r.b]) {
        const per = x.steps.map((s) => presentationMs(s.events));
        for (const p of per) expect(p).toEqual(x.timing);
      }
    // A private match (no spectator's view): timed on the same public events, redacted for no side.
    const P = forfeitThenCheck({}, 'private');
    expect(P.b.steps.some((s) => s.viewer === 'public')).toBe(false);
    expect(P.b.deadline).toEqual(A.b.deadline);
  });

  it('orders sent back to back: each queues behind the last, and the window after them waits for all of them', () => {
    const { engine, state } = twin({}, [6, 6, 6, 6, 6, 6]);
    const t0 = 2_000_000;
    // Three rolls that call for nothing, then the German DR that calls for the Sniper, all within 60 ms.
    let s = state;
    let end: number | undefined;
    let queued = 0;
    let seq = 0;
    let bases: ViewSeqs = {};
    for (let k = 0; k < 3; k++) {
      const r = serve(engine, s, { type: 'test.roll' }, ++seq, t0 + seq * 20, end, 'public', bases);
      expect(r.timing.queueMs).toBeGreaterThan(0);
      queued += r.timing.queueMs;
      ({ bases } = r);
      end = r.clock.playbackEnd;
      s = r.t.state;
    }
    const last = serve(engine, s, { type: 'test.dr', total: 7 }, ++seq, t0 + seq * 20, end, 'public', bases);
    expect(engine.currentDecision(last.t.state)?.kind).toBe(CZ_WINDOW);
    expect(last.clock.shownAt).toBe(t0 + 20 + queued + last.timing.revealMs);
    expect(ms(last.deadline!.at as Timestamp)).toBe(last.clock.shownAt + WINDOW_LATENCY_MS + WINDOW_SECONDS * 1000);
  });

  it('a decision that is no window keeps its own clock from the commit', () => {
    const { engine, state } = twin({});
    const r = serve(engine, state, { type: 'test.dr', total: 5 }, 1, 3_000_000, 3_000_000 + 60_000);
    expect(r.deadline!.class).not.toBe('window');
    expect(ms(r.deadline!.at as Timestamp)).toBe(3_000_000 + 10 * 60_000);
  });
});

describe('an answer that reached the server in time is never lost (A12.1 footnote 18)', () => {
  const at = 5_000_000;
  const deadline = { at: Timestamp.fromMillis(at), class: 'window' as const, side: 'ge', seq: 2 };

  it('received by the deadline it counts; after it, not; a close waits for the grace to pass', () => {
    expect(answeredInTime(deadline, at)).toBe(true);
    expect(answeredInTime(deadline, at + 1)).toBe(false);
    expect(windowClosable(deadline, at)).toBe(false);
    expect(windowClosable(deadline, at + 1000)).toBe(false);
    expect(windowClosable(deadline, at + 2000)).toBe(true);
  });

  /** An in-memory store of the early answer and the match's action count, with a transaction's read-check-write. */
  function table() {
    let early: EarlyAnswerDoc | undefined;
    let count = 2;
    let played: unknown[] = [];
    return {
      // `answerWindow`: refused unless received by the deadline and the window is still open at its position.
      answer(choice: { units: string[] }, receivedAt: number) {
        if (!answeredInTime(deadline, receivedAt) || count !== 2) return 'time-up';
        early = { seq: 2, side: 'ge', choice, at: receivedAt };
        return 'held';
      },
      // `closeWindow`: reads the answer, then commits only if it is still the one read (else closes again with it).
      read: () => early,
      commit(read: EarlyAnswerDoc | undefined, choice: unknown) {
        if (count !== 2) return 'stale';
        if (!sameEarlyAnswer(early, read)) return 'answer-arrived';
        count++;
        played = [...played, choice];
        return 'played';
      },
      played: () => played,
    };
  }
  const closing = (early: EarlyAnswerDoc | undefined) => {
    const { engine: e, b } = forfeitThenCheck({});
    return closingChoice(e, b.t.state, 2, early, undefined, at);
  };

  it('the answer stored before the close: the close plays it', () => {
    const db = table();
    expect(db.answer({ units: ['low'] }, at - 300)).toBe('held');
    const read = db.read();
    expect(db.commit(read, closing(read))).toBe('played');
    expect(db.played()).toEqual([{ units: ['low'] }]);
  });

  it('the close reads first, the answer lands before it commits: the commit is refused and the close made again with the answer', () => {
    const db = table();
    const read = db.read();
    expect(closing(read)).toEqual({ units: [] });
    expect(db.answer({ units: ['low'] }, at - 5)).toBe('held');
    expect(db.commit(read, closing(read))).toBe('answer-arrived');
    const again = db.read();
    expect(db.commit(again, closing(again))).toBe('played');
    expect(db.played()).toEqual([{ units: ['low'] }]);
  });

  it('an answer received after the deadline is refused, and one stored with a later time is never played', () => {
    const db = table();
    expect(db.answer({ units: ['low'] }, at + 10)).toBe('time-up');
    const read = db.read();
    expect(db.commit(read, closing(read))).toBe('played');
    expect(db.played()).toEqual([{ units: [] }]);
    expect(closing({ seq: 2, side: 'ge', choice: { units: ['low'] }, at: at + 10 })).toEqual({ units: [] });
    expect(closing({ seq: 2, side: 'ge', choice: { units: ['low'] }, at })).toEqual({ units: ['low'] });
  });

  it('the close committed first: an answer after it is refused', () => {
    const db = table();
    const read = db.read();
    expect(db.commit(read, closing(read))).toBe('played');
    expect(db.answer({ units: ['low'] }, at - 1)).toBe('time-up');
  });
});
