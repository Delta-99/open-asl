import type { Engine, GameState } from '@asl/engine';
import { czAt, czChoiceIllegal, czStandingChoice, type CzChoice, type CzPrefs, type CzWindowData } from '@asl/rules';

/** `private/czWindow`: an early answer to the open window, held until it closes (never in a view). */
export interface EarlyAnswerDoc {
  seq: number;
  side: string;
  choice: CzChoice;
}

/**
 * The answer a window takes when it closes (ASLRB A12.1 footnote 18; the fixed window): the owner's early answer given at
 * this position, else what its standing orders say ("Don't ask", or an "Ask each time" prompt left unanswered), else the
 * engine's own standing order.
 */
export function closingChoice(engine: Engine, state: GameState, actionCount: number, early: EarlyAnswerDoc | undefined, prefs: CzPrefs | undefined): CzChoice {
  const decision = engine.currentDecision(state)!;
  if (early && early.seq === actionCount && early.side === decision.owner && !czChoiceIllegal(decision, early.choice)) return early.choice;
  const env = engine.env(state);
  const choice = czStandingChoice(decision, prefs, (loc) => czAt(env, loc, decision.owner).map((p) => p.id));
  return czChoiceIllegal(decision, choice) ? (decision.data as unknown as CzWindowData).fallback : choice;
}
