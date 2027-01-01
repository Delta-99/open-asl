/**
 * Position checkpoints of an online match: the game state after every CHECKPOINT_EVERY-th recorded action, kept by the
 * server in the match's private documents so that a cold instance replays only the actions after the last one, not the
 * whole recording (a long Full ASL game is thousands of actions, minutes of replay). The pure part: encoding, and the
 * checks a stored checkpoint must pass before its state is trusted. `checkpointStore.ts` reads and writes them.
 *
 * A checkpoint is trusted only if it is the server's own copy for this very recording: its MAC (keyed by the match's
 * private seed) covers its action count, the runtime that accepted its last action, the hash of every recorded action
 * before it and the state's bytes. An undone action, a rewritten recording or a changed byte fails a check, and the
 * replay then begins from an earlier checkpoint or from the start: a checkpoint can only save time, never change the
 * position.
 */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { Action, GameState } from '@asl/engine';
import type { RecordingResume, VersionedRecording } from '@asl/content';

/**
 * Actions between checkpoints: a cold replay plays at most this many less one. A late action of a long Full ASL game
 * takes up to ~0.25 s to replay on one vCPU, so 24 of them stay well inside a callable's time.
 */
export const CHECKPOINT_EVERY = 25;
/**
 * Checkpoints kept per match, each in its own slot (`checkpoint<n>`): the newest is passed only by an undo of the very
 * action it was taken at, and the one before it still holds.
 */
export const CHECKPOINT_SLOTS = 2;

export const checkpointSlot = (actionIndex: number) => Math.floor(actionIndex / CHECKPOINT_EVERY) % CHECKPOINT_SLOTS;

/** Whether the position after `actionIndex` actions is one a checkpoint is taken at. */
export const checkpointDue = (actionIndex: number) => actionIndex > 0 && actionIndex % CHECKPOINT_EVERY === 0;

/** `private/checkpoint<slot>` of a match. */
export interface CheckpointDoc {
  v: 1;
  /** Actions replayed to reach the state. */
  actionIndex: number;
  /** The runtime that accepted the last of them (the state's own). */
  runtimeId: string;
  /** `actionChain` of those actions. */
  prefix: string;
  /** The state, JSON, gzipped. */
  state: Uint8Array;
  mac: string;
}

const sha256 = (data: string | Uint8Array) => createHash('sha256').update(data).digest('hex');

/** The chain hash of a recording one action longer: `chain` of the actions before it, then this one. */
export const chainStep = (chain: string, action: Action) => sha256(`${chain}\n${JSON.stringify(action)}`);

/** The chain hash of every prefix of a recording's actions (as `storedRecording` gives them): [0] is the empty one. */
export function actionChain(actions: readonly Action[]): string[] {
  const out = [''];
  for (const action of actions) out.push(chainStep(out[out.length - 1]!, action));
  return out;
}

const macOf = (key: string, doc: Omit<CheckpointDoc, 'mac' | 'v'>) =>
  createHmac('sha256', `checkpoint:${key}`).update(`v1|${doc.actionIndex}|${doc.runtimeId}|${doc.prefix}|${sha256(doc.state)}`).digest('hex');

/** A checkpoint of `state`, the position after `actionIndex` actions whose chain hash is `prefix`; `key` is the match's seed. */
export function encodeCheckpoint(key: string, at: { actionIndex: number; runtimeId: string; prefix: string; state: GameState }): CheckpointDoc {
  const body = { actionIndex: at.actionIndex, runtimeId: at.runtimeId, prefix: at.prefix, state: gzipSync(JSON.stringify(at.state)) };
  return { v: 1, ...body, mac: macOf(key, body) };
}

/** Why a stored checkpoint is not used (`null` when it is). */
export function checkpointRefusal(doc: Partial<CheckpointDoc> | undefined, key: string, recording: Pick<VersionedRecording, 'segments'>, chain: readonly string[], max: number): string | null {
  if (!doc || doc.v !== 1 || typeof doc.mac !== 'string' || typeof doc.runtimeId !== 'string' || typeof doc.prefix !== 'string' || !(doc.state instanceof Uint8Array)) return 'malformed';
  const at = doc.actionIndex;
  if (typeof at !== 'number' || !Number.isSafeInteger(at) || at < 1) return 'malformed';
  if (at > max) return 'ahead';
  if (chain[at] !== doc.prefix) return 'other recording';
  let segment = recording.segments[0]!;
  for (const s of recording.segments) if (s.start <= at - 1) segment = s;
  if (segment.runtimeId !== doc.runtimeId) return 'other runtime';
  const want = Buffer.from(macOf(key, { actionIndex: at, runtimeId: doc.runtimeId, prefix: doc.prefix, state: doc.state }), 'hex');
  const got = Buffer.from(doc.mac, 'hex');
  if (got.length !== want.length || !timingSafeEqual(got, want)) return 'bad mac';
  return null;
}

/** The position a trusted checkpoint holds. */
export function resumeOf(doc: CheckpointDoc): RecordingResume {
  return { actionIndex: doc.actionIndex, runtimeId: doc.runtimeId, state: JSON.parse(gunzipSync(doc.state).toString('utf8')) as GameState };
}

/**
 * The latest trusted position among stored checkpoints at or before `max` actions, or null (replay from the start).
 * `refused` hears of each one set aside, for the log.
 */
export function bestResume(docs: readonly (Partial<CheckpointDoc> | undefined)[], key: string, recording: Pick<VersionedRecording, 'segments'>, chain: readonly string[], max: number, refused?: (actionIndex: unknown, why: string) => void): RecordingResume | null {
  const trusted: CheckpointDoc[] = [];
  for (const doc of docs) {
    if (!doc) continue;
    const why = checkpointRefusal(doc, key, recording, chain, max);
    if (!why) trusted.push(doc as CheckpointDoc);
    else if (why !== 'ahead') refused?.(doc.actionIndex, why);
  }
  for (const doc of trusted.sort((a, b) => b.actionIndex - a.actionIndex)) {
    try {
      return resumeOf(doc);
    } catch (e) {
      refused?.(doc.actionIndex, `unreadable: ${(e as Error).message}`);
    }
  }
  return null;
}
