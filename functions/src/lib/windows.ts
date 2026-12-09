import type { Engine, GameEvent, GameState, Transition } from '@asl/engine';
import type { MatchDoc } from '@asl/platform';
import { answeredInTime } from './clock';
import { CZ_WINDOW, czAt, czChoiceIllegal, czClosesAtOnce, czStandingChoice, presentationMs, redactState, type CzChoice, type CzPrefs, type CzWindowData, type PresentationTiming, type ViewMemo } from '@asl/rules';

/** `private/czWindow`: an early answer to the open window, held until it closes (never in a view). */
export interface EarlyAnswerDoc {
  seq: number;
  side: string;
  choice: CzChoice;
  /** When the server received it (ms since the epoch): an answer counts only if it came by the window's deadline. */
  at?: number;
}

/** Whether two reads of the early answer are the same answer (a close is played on the answer it read). */
export const sameEarlyAnswer = (a: EarlyAnswerDoc | undefined, b: EarlyAnswerDoc | undefined): boolean => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * The answer a window takes when it closes (ASLRB A12.1 footnote 18; the fixed window): the owner's early answer given at
 * this position, else what its standing orders say ("Don't ask", or an "Ask each time" prompt left unanswered), else the
 * engine's own standing order. An early answer received after `deadlineAt` (the window's deadline) does not count.
 */
export function closingChoice(engine: Engine, state: GameState, actionCount: number, early: EarlyAnswerDoc | undefined, prefs: CzPrefs | undefined, deadlineAt?: number): CzChoice {
  const decision = engine.currentDecision(state)!;
  if (early && early.seq === actionCount && early.side === decision.owner && (deadlineAt === undefined || early.at === undefined || early.at <= deadlineAt) && !czChoiceIllegal(decision, early.choice)) return early.choice;
  const env = engine.env(state);
  const choice = czStandingChoice(decision, prefs, (loc) => czAt(env, loc, decision.owner).map((p) => p.id));
  return czChoiceIllegal(decision, choice) ? (decision.data as unknown as CzWindowData).fallback : choice;
}

/**
 * The answer to play at once for the open window, or null when it keeps its fixed wait: a window no secret can shape (the
 * Sniper's forfeit, ASLRB A14.2) answered by its owner's standing order (`czClosesAtOnce`). Decided from the window and the
 * owner's settings alone, so the wait is the same whatever either side holds.
 */
export function atOnceChoice(engine: Engine, state: GameState, actionCount: number, prefs: CzPrefs | undefined): CzChoice | null {
  const decision = state.result ? undefined : engine.currentDecision(state);
  if (!decision || decision.kind !== CZ_WINDOW || !czClosesAtOnce(decision, prefs)) return null;
  return closingChoice(engine, state, actionCount, undefined, prefs);
}

/**
 * How the screens play an action (`presentationMs`), timed on its public events: those a spectator receives (`publicStep`,
 * its view step, else redacted here for no side). They never depend on what either side holds, so neither the window's
 * wait nor anything else timed on them tells either side anything (ASLRB A12.1 footnote 18).
 */
export function actionTiming(engine: Engine, before: GameState, t: Transition, publicStep?: GameEvent[], memo?: ViewMemo): PresentationTiming {
  return presentationMs(publicStep ?? engine.redactTransition(null, (x) => redactState(engine, x, null, memo), before, t.events));
}

/**
 * Why an answer to the window at `seq` (received at `receivedAt`) is refused, or null while the window is open there and
 * its deadline has not passed. A window that has closed since is told as time up, not as a position moved on: the action
 * after it (`next`, read only then) is its close (`cz.window`), so the answer came after the deadline (ASLRB A12.1
 * footnote 18), and the seat says so.
 */
export function windowAnswerRefusal(seq: unknown, match: Pick<MatchDoc, 'actionCount' | 'deadline'>, receivedAt: number, next?: { type: string }): 'stale' | 'time-up' | null {
  const d = match.deadline;
  if (seq === match.actionCount && d && d.class === 'window' && d.seq === seq) return answeredInTime(d, receivedAt) ? null : 'time-up';
  return typeof seq === 'number' && seq < match.actionCount && next?.type === 'cz.window' ? 'time-up' : 'stale';
}
