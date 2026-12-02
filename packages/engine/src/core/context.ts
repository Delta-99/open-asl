import type { QueryEnv } from './query';
import type { Action, Decision, GameResult, SideId } from './types';

export interface DiceRoll {
  label: string;
  /** For a DR, dice[0] is the white die and dice[1] the colored die. */
  dice: number[];
  total: number;
}

/**
 * Mutable resolution context handed to action resolvers, triggers and setup hooks.
 * `state` always reflects every event emitted so far.
 */
export interface Ctx extends QueryEnv {
  emit<P>(type: string, payload: P, source?: string): void;
  /**
   * Roll `count` d6 (1 = dr, 2 = DR). Recorded as a `dice.rolled` event. `secret` names the one side allowed to see a
   * roll made in secret (ASLRB B28.47's Secret dr): every other viewer's stream carries no trace of its dice.
   */
  roll(label: string, count?: number, opts?: { secret?: SideId }): DiceRoll;
  pushDecision(decision: Omit<Decision, 'id'>): Decision;
  /** Remove a decision (the top one if no id given). */
  popDecision(id?: string): void;
  endGame(result: GameResult): void;
  fail(message: string): never;
  /**
   * Stop this resolution to ask `decision` of its owner, a choice the rules give him in the middle of it (the rest of the
   * resolution waits for the answer). Nothing this resolution did is kept: the decision is pushed instead, and once it is
   * answered the action is resolved again from the same state, with the same dice, where `answer()` now returns that
   * answer at the same point. A rule calls `answer()` first and suspends only when it gives nothing.
   */
  suspend(decision: Omit<Decision, 'id'>): never;
  /** The next answer to a `suspend` of this resolution, in the order they were asked, or undefined. */
  answer(): Action | undefined;
  /** Invoke a named rule procedure (see RuleBuilder.procedure). */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  proc<F extends (...args: any[]) => any>(id: string): F;
}
