/**
 * Firestore side of the position checkpoints (`checkpoint.ts`): `private/checkpoint<slot>` of an online match, which no
 * player reads (the security rules' `private/` match). A checkpoint is written with the action it follows (`playAction`)
 * and, after a long replay, for the latest position due one; each is about 10 KB, one write per CHECKPOINT_EVERY
 * actions.
 */
import type { DocumentReference, Transaction } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions/v2';
import { storedRecording, type RecordingStep } from '@asl/content';
import type { Action } from '@asl/engine';
import { COL, type MatchDoc } from '@asl/platform';
import { CHECKPOINT_EVERY, CHECKPOINT_SLOTS, actionChain, bestResume, checkpointDue, checkpointSlot, encodeCheckpoint, type CheckpointDoc } from './checkpoint';
import { replayStoredMatch } from './recordingRuntime';

const checkpointRef = (ref: DocumentReference<MatchDoc>, slot: number) => ref.collection(COL.private).doc(`checkpoint${slot}`) as DocumentReference<CheckpointDoc>;

/** Store a checkpoint in its slot, in the transaction that commits the action it follows. */
export function writeCheckpoint(tx: Transaction, ref: DocumentReference<MatchDoc>, doc: CheckpointDoc) {
  tx.set(checkpointRef(ref, checkpointSlot(doc.actionIndex)), doc);
}

/**
 * Replay an online match's recording (`match.recording`) on from its latest trusted checkpoint at or before `max`
 * actions (all of them by default), and returns, with the replay, the chain hash of the actions (`chain`), which the
 * next action's checkpoint continues. A replay that passed a position due a checkpoint without one stores it. `onStep`
 * sees only the actions replayed: at least the last one when `max` is below the recording's length.
 */
export async function replayFromCheckpoint(ref: DocumentReference<MatchDoc>, match: MatchDoc, seed: string, actions: Action[], opts: { onStep?: (step: RecordingStep) => void; max?: number } = {}) {
  const recording = storedRecording(match.recording!, seed, actions);
  const chain = actionChain(recording.actions);
  if (match.mode !== 'online') return { ...(await replayStoredMatch(match, seed, actions, opts.onStep)), chain: chain[actions.length]!, resumedAt: 0 };
  const max = Math.min(opts.max ?? actions.length, actions.length);
  const docs = (await Promise.all([...Array(CHECKPOINT_SLOTS).keys()].map((slot) => checkpointRef(ref, slot).get()))).map((d) => d.data());
  const from = bestResume(docs, seed, recording, chain, max, (at, why) => logger.warn('checkpoint refused', { matchId: ref.id, at, why }));
  // The latest position due a checkpoint, unless the replay starts there or later.
  const due = actions.length - (actions.length % CHECKPOINT_EVERY);
  const wanted = checkpointDue(due) && due > (from?.actionIndex ?? 0) && !docs.some((d) => d?.actionIndex === due && d.prefix === chain[due]) ? due : 0;
  let fresh: CheckpointDoc | null = null;
  const game = await replayStoredMatch(match, seed, actions, (step) => {
    opts.onStep?.(step);
    if (step.actionIndex + 1 === wanted) fresh = encodeCheckpoint(seed, { actionIndex: wanted, runtimeId: step.runtimeId, prefix: chain[wanted]!, state: step.state });
  }, from ?? undefined);
  if (fresh) {
    const doc: CheckpointDoc = fresh;
    await checkpointRef(ref, checkpointSlot(doc.actionIndex)).set(doc).catch((e: unknown) => logger.warn('checkpoint not stored', { matchId: ref.id, at: doc.actionIndex, message: (e as Error).message }));
  }
  return { ...game, chain: chain[actions.length]!, resumedAt: from?.actionIndex ?? 0 };
}
