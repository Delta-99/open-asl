import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore';
import { setGlobalOptions } from 'firebase-functions/v2';

initializeApp();
setGlobalOptions({ region: 'us-central1', maxInstances: 10 });

/**
 * Options for a function that replays a game or starts one. The bundle (every scenario and the current rules) holds
 * about 220 MB once loaded, and the archived runtime a recorded game is replayed with about 45 MB more: past the
 * 256 MiB default before the replay has begun, so such a call ran out of memory and failed.
 */
export const REPLAYS = { memory: '512MiB' } as const;

export const db = getFirestore();
export const adminAuth = getAuth();
export const now = () => FieldValue.serverTimestamp();
export const stamp = () => Timestamp.now();
export { FieldValue };
