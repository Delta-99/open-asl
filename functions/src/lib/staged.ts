import type { DocumentReference, Transaction } from 'firebase-admin/firestore';
import type { Decision } from '@asl/engine';
import type { ScenarioDef } from '@asl/rules';
import { COL, RANDOM_SIDE, type GameListingDoc, type MatchDoc } from '@asl/platform';
import { db, now } from './app';
import { drawSide, otherSide } from './scenarios';
import { baseMatch, forViews, matchRef } from '../matches';
import { seedNewOnlineMatch } from './viewStore';

/**
 * Why an action may not be played in a staged match (a scheduled game before its start), or null. Only setups are made
 * before the start, and the last of them waits for it: until then that side keeps a draft the opponent can review
 * (`drafts/{side}`), so the game cannot begin early and the clock never runs before the scheduled time.
 */
export function stagedRefusal(setup: boolean, nextIsSetup: boolean): string | null {
  if (!setup) return 'Only setups are made before the scheduled start.';
  if (!nextIsSetup) return 'The last setup is made when the game starts; until then it is a draft your opponent can review.';
  return null;
}

/**
 * Whether a decision is part of the setup: the game is still in its setup phase, or the decision runs on the setup clock.
 * The phase decides for runtimes recorded before decisions carried the setup clock class.
 */
export const isSetupStep = (phase: string, decision: Pick<Decision, 'deadlineClass'> | null | undefined): boolean => !!decision && (phase === 'setup' || decision.deadlineClass === 'setup');

/**
 * A scheduled game's match, made with its listing so the side that sets up first may do so at once. The host's seat is
 * taken (a side left to chance is drawn now); the other waits for the booking. Reads before writes, as a transaction needs.
 */
export async function stageMatch(tx: Transaction, listingId: string, listing: Pick<GameListingDoc, 'hostUid' | 'hostNickname' | 'side' | 'competition' | 'visibility'>, scenario: ScenarioDef, balance: string[], versionHash: string): Promise<{ ref: DocumentReference<MatchDoc>; write(): void }> {
  const ref = matchRef(db.collection(COL.matches).doc().id);
  const hostSide = listing.side === RANDOM_SIDE ? drawSide(scenario) : listing.side;
  const { doc, seed } = forViews(await baseMatch(tx, scenario, balance, versionHash, listing.hostUid, listing.competition, listing.visibility), scenario);
  const match: MatchDoc = {
    ...doc,
    mode: 'online',
    status: 'staged',
    listingId,
    playerIds: [listing.hostUid],
    seats: { [hostSide]: { uid: listing.hostUid, displayName: listing.hostNickname }, [otherSide(scenario, hostSide)]: null },
    pace: 'live',
    deadline: null,
  };
  return {
    ref,
    write: () => {
      tx.create(ref, match);
      seedNewOnlineMatch(tx, ref, scenario, seed, match);
    },
  };
}

/** The side of a staged match the host does not hold. */
export const openSide = (match: Pick<MatchDoc, 'seats'>) => Object.entries(match.seats).find(([, s]) => !s)?.[0] ?? null;

/** The booked opponent takes the open seat; the clock, once the game starts, counts from the scheduled time. */
export function seatOpponent(tx: Transaction, ref: DocumentReference<MatchDoc>, match: MatchDoc, uid: string, nickname: string, scheduledAt: unknown) {
  const side = openSide(match);
  if (!side) return;
  tx.update(ref, { [`seats.${side}`]: { uid, displayName: nickname }, playerIds: [...match.playerIds.filter((p) => p !== uid), uid], clockFrom: scheduledAt as never, updatedAt: now() });
}

/** A staged match whose game will not be played: withdrawn, expired, or its opponent gone after setting up. */
export function cancelStaged(tx: Transaction, ref: DocumentReference<MatchDoc>) {
  tx.update(ref, { status: 'cancelled', official: false, deadline: null, completedAt: now(), updatedAt: now() });
}

/**
 * The booked opponent backs out before the start. Their seat opens again and their draft goes. A setup they already
 * submitted cannot stay for whoever books next, nor can the host's setup made in sight of it: the match is then replaced
 * by a fresh one (`replace`).
 */
export function unseatOpponent(tx: Transaction, ref: DocumentReference<MatchDoc>, match: MatchDoc, uid: string): 'unseated' | 'replace' {
  const side = Object.entries(match.seats).find(([, s]) => s?.uid === uid)?.[0];
  if (!side) return 'unseated';
  if (match.stagedSetups?.includes(side)) return 'replace';
  tx.update(ref, { [`seats.${side}`]: null, playerIds: match.playerIds.filter((p) => p !== uid), clockFrom: null, updatedAt: now() });
  tx.delete(ref.collection(COL.drafts).doc(side));
  return 'unseated';
}
