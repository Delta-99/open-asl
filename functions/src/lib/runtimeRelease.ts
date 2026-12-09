import type { Transaction } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { db } from './app';
import { unreleasedRuntimeId } from '@asl/content';
import { runtimeManifest } from './recordingRuntime';

const unreleased = () => unreleasedRuntimeId(runtimeManifest, process.env.FUNCTIONS_EMULATOR === 'true');

/** Read inside the action transaction: activation cannot race a committed move. */
export async function requireRuntimeRelease(tx: Transaction, runtimeId: string): Promise<void> {
  const release = (await tx.get(db.collection('releases').doc('rules'))).data();
  const active = release?.runtimeId ?? unreleased();
  if (active !== runtimeId) throw new HttpsError('failed-precondition', 'Rules have been updated. Reloading your saved game.', { code: 'runtime-stale', runtimeId: active });
}

export async function activeRuntimeId(tx?: Transaction): Promise<string> {
  const ref = db.collection('releases').doc('rules');
  return (await (tx ? tx.get(ref) : ref.get())).data()?.runtimeId ?? unreleased();
}
