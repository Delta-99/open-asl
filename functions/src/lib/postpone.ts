import type { Timestamp } from 'firebase-admin/firestore';
import { REJOIN_TTL_MS, type Deadline, type MatchDoc, type PausedClock } from '@asl/platform';

const ms = (t: unknown) => (t as Timestamp).toMillis();

/**
 * Why a match cannot be postponed now, or null. Only a match under way, between two seated players, with no window's
 * fixed wait open (it closes in seconds and is charged to no clock) and no decision overdue (a lapsed clock belongs to its
 * claim: postponing must not rescue a player out of time).
 */
export function postponeRefusal(match: Pick<MatchDoc, 'mode' | 'status' | 'deadline' | 'result'>, at: number): string | null {
  if (match.mode !== 'online') return 'Only an online match can be postponed.';
  if (match.status !== 'active' || match.result) return 'That match is not under way.';
  const d = match.deadline;
  if (d?.class === 'window') return 'Wait for the open window to close.';
  if (d && ms(d.at) <= at) return 'The clock has run out on this move: it can be claimed, not postponed.';
  return null;
}

/** The clock to keep while postponed: what the owner had left (none while no decision is clocked). */
export function pauseClock(deadline: Deadline | null | undefined, at: number): PausedClock | null {
  if (!deadline) return null;
  return { leftMs: Math.max(0, ms(deadline.at) - at), class: deadline.class, side: deadline.side, seq: deadline.seq };
}

/** The clock again, from the moment both players are back. */
export function resumeClock<T>(paused: PausedClock | null | undefined, at: number, stamp: (millis: number) => T): (Omit<Deadline, 'at'> & { at: T }) | null {
  if (!paused) return null;
  return { at: stamp(at + paused.leftMs), class: paused.class, side: paused.side, seq: paused.seq };
}

/** Whether a Rejoin click is still waiting for the opponent's (it lapses after `REJOIN_TTL_MS`). */
export const rejoinFresh = (t: unknown, at: number) => !!t && at - ms(t) < REJOIN_TTL_MS;

/** Whether `uid`'s Rejoin at `at` brings the match back: every other seated player has a fresh Rejoin waiting. */
export function bothBack(match: Pick<MatchDoc, 'playerIds' | 'rejoin'>, uid: string, at: number): boolean {
  return match.playerIds.filter((p) => p !== uid).every((p) => rejoinFresh(match.rejoin?.[p], at));
}
