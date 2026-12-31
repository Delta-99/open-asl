import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { Timestamp } from 'firebase-admin/firestore';
import type { MatchDoc } from '@asl/platform';
import { db, now } from './lib/app';
import { requireMember, requireString } from './lib/auth';
import { readUser } from './lib/users';
import { bothBack, pauseClock, postponeRefusal, rejoinFresh, resumeClock } from './lib/postpone';
import { matchRef } from './matches';

/** The seat a member holds at this match, or a refusal. */
function seatOf(match: MatchDoc, uid: string): string {
  const side = Object.entries(match.seats).find(([, s]) => s?.uid === uid)?.[0];
  if (!side) throw new HttpsError('permission-denied', 'You are not seated at this table.');
  return side;
}

/** requestPostpone: a seated player asks the opponent to postpone the match. A refused request may be asked again later. */
export const requestPostpone = onCall(async (req) => {
  const { uid } = requireMember(req);
  const matchId = requireString(req.data?.matchId, 'matchId');
  const ref = matchRef(matchId);
  const id = `${Date.now()}`;
  await db.runTransaction(async (tx) => {
    const match = (await tx.get(ref)).data();
    if (!match) throw new HttpsError('not-found', 'No such match.');
    const side = seatOf(match, uid);
    const refusal = postponeRefusal(match, Date.now());
    if (refusal) throw new HttpsError('failed-precondition', refusal);
    if (match.postpone?.status === 'pending') throw new HttpsError('failed-precondition', 'A request to postpone is already waiting for an answer.');
    tx.update(ref, { postpone: { id, side, status: 'pending', at: now() }, updatedAt: now() });
  });
  return { id };
});

/** cancelPostpone: the asker withdraws a pending request. */
export const cancelPostpone = onCall(async (req) => {
  const { uid } = requireMember(req);
  const matchId = requireString(req.data?.matchId, 'matchId');
  const ref = matchRef(matchId);
  await db.runTransaction(async (tx) => {
    const match = (await tx.get(ref)).data();
    if (!match) throw new HttpsError('not-found', 'No such match.');
    const side = seatOf(match, uid);
    if (match.postpone?.status === 'pending' && match.postpone.side === side) tx.update(ref, { postpone: null, updatedAt: now() });
  });
});

/**
 * answerPostpone: the opponent agrees or refuses. Agreeing stops the match: its clock is kept as it stood, no deadline runs,
 * and both players are free to play other matches until both rejoin.
 */
export const answerPostpone = onCall(async (req) => {
  const { uid } = requireMember(req);
  const matchId = requireString(req.data?.matchId, 'matchId');
  const id = requireString(req.data?.id, 'id');
  const agree = req.data?.agree === true;
  const ref = matchRef(matchId);
  await db.runTransaction(async (tx) => {
    const match = (await tx.get(ref)).data();
    if (!match) throw new HttpsError('not-found', 'No such match.');
    const side = seatOf(match, uid);
    const ask = match.postpone;
    if (!ask || ask.id !== id || ask.status !== 'pending') throw new HttpsError('failed-precondition', 'That request has been withdrawn.', { code: 'stale' });
    if (ask.side === side) throw new HttpsError('failed-precondition', 'Your opponent answers your request.');
    if (!agree) {
      tx.update(ref, { postpone: { ...ask, status: 'refused' }, updatedAt: now() });
      return;
    }
    const at = Date.now();
    const refusal = postponeRefusal(match, at);
    if (refusal) throw new HttpsError('failed-precondition', refusal);
    const players = await Promise.all(match.playerIds.map((p) => readUser(tx, p)));
    tx.update(ref, { status: 'postponed', paused: pauseClock(match.deadline, at), deadline: null, rejoin: {}, undo: null, postpone: null, updatedAt: now() });
    for (const player of players) if (player.data.activeMatchId === ref.id) tx.update(player.ref, { activeMatchId: null, updatedAt: now() });
  });
  return { postponed: agree };
});

/**
 * rejoinMatch: a seated player is back at a postponed match. When every other player's Rejoin is still fresh (within
 * `REJOIN_TTL_MS`), the match resumes: its clock runs again with the time its owner had left, and it is again each
 * player's one live match. Otherwise this Rejoin waits, and lapses if the opponent does not come in time.
 */
export const rejoinMatch = onCall(async (req) => {
  const { uid } = requireMember(req);
  const matchId = requireString(req.data?.matchId, 'matchId');
  const ref = matchRef(matchId);
  return db.runTransaction(async (tx) => {
    const match = (await tx.get(ref)).data();
    if (!match) throw new HttpsError('not-found', 'No such match.');
    seatOf(match, uid);
    if (match.status !== 'postponed') throw new HttpsError('failed-precondition', 'That match is not postponed.', { code: 'stale' });
    const players = await Promise.all(match.playerIds.map((p) => readUser(tx, p)));
    const me = players.find((p) => p.ref.id === uid)!;
    if (me.data.activeMatchId && me.data.activeMatchId !== ref.id) throw new HttpsError('failed-precondition', 'Finish your current match first.', { code: 'busy' });
    const at = Date.now();
    if (!bothBack(match, uid, at)) {
      tx.update(ref, { [`rejoin.${uid}`]: now(), updatedAt: now() });
      return { resumed: false, waitingSince: at };
    }
    const busy = players.find((p) => p.ref.id !== uid && p.data.activeMatchId && p.data.activeMatchId !== ref.id);
    if (busy) {
      // The opponent has gone into another match since clicking Rejoin: their click no longer stands.
      tx.update(ref, { [`rejoin.${busy.ref.id}`]: null, [`rejoin.${uid}`]: now(), updatedAt: now() });
      return { resumed: false, waitingSince: at };
    }
    tx.update(ref, { status: 'active', deadline: resumeClock(match.paused, at, Timestamp.fromMillis), paused: null, rejoin: null, updatedAt: now() });
    for (const player of players) tx.update(player.ref, { activeMatchId: ref.id, updatedAt: now() });
    return { resumed: true };
  });
});

/** leaveRejoin: a player stops waiting at a postponed match before their Rejoin lapses. */
export const leaveRejoin = onCall(async (req) => {
  const { uid } = requireMember(req);
  const matchId = requireString(req.data?.matchId, 'matchId');
  const ref = matchRef(matchId);
  await db.runTransaction(async (tx) => {
    const match = (await tx.get(ref)).data();
    if (!match) throw new HttpsError('not-found', 'No such match.');
    seatOf(match, uid);
    if (match.status === 'postponed' && rejoinFresh(match.rejoin?.[uid], Date.now())) tx.update(ref, { [`rejoin.${uid}`]: null, updatedAt: now() });
  });
});
