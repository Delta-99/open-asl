import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue, Timestamp, type Transaction } from 'firebase-admin/firestore';
import { ownershipProduct } from '@asl/content';
import { COL } from '@asl/platform';
import type { ScenarioDef } from '@asl/rules';
import { db } from './app';

/**
 * Products an account has shown it owns: `users/{uid}/entitlements/{product}`, written only by the server once the
 * account has answered a question from the product's rulebook, and kept for good.
 */
export const entitlementRef = (uid: string, product: string) => db.doc(`users/${uid}/entitlements/${product}`);

/**
 * Grant a product for good, inside the transaction that checked the proof: the entitlement itself, and the product on
 * the player's public collection (`PublicProfileDoc.collection`). Reads first, as a transaction requires: call it
 * before any other write of the transaction.
 */
export async function grantEntitlement(tx: Transaction, uid: string, product: string, proof: Record<string, unknown>): Promise<void> {
  const profile = db.doc(`${COL.publicProfiles}/${uid}`);
  const exists = (await tx.get(profile)).exists;
  tx.set(entitlementRef(uid, product), { at: Timestamp.now(), ...proof });
  if (exists) tx.update(profile, { collection: FieldValue.arrayUnion(product) });
}

export async function hasEntitlement(uid: string, product: string): Promise<boolean> {
  return (await entitlementRef(uid, product).get()).exists;
}

/**
 * Every account seated in a game of this scenario owns its product, where the product asks for that. `uids` are the
 * human seats (a computer opponent has none). The caller is named apart from the others, so the message can say whose
 * proof is missing: `details.missing` is 'you', 'opponent' or 'both'.
 */
export async function requireOwnership(scenario: Pick<ScenarioDef, 'product'>, caller: string, others: (string | null | undefined)[] = []): Promise<void> {
  const product = ownershipProduct(scenario);
  if (!product) return;
  const seats = others.filter((u): u is string => !!u && u !== caller);
  const [mine, ...theirs] = await Promise.all([caller, ...seats].map((u) => hasEntitlement(u, product)));
  const opponentMissing = theirs.some((ok) => !ok);
  if (mine && !opponentMissing) return;
  const missing = !mine && opponentMissing ? 'both' : !mine ? 'you' : 'opponent';
  throw new HttpsError(
    'failed-precondition',
    missing === 'you' ? 'Verify that you own this module to play its scenarios.' : missing === 'opponent' ? 'Your opponent has not verified that they own this module.' : 'Both players must verify that they own this module.',
    { code: 'ownership', product, missing },
  );
}
