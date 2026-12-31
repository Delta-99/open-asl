import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore';
import { COL } from '@asl/platform';
import { productById } from '@asl/content';
import { useMember } from '../auth/AuthProvider';
import { db } from '../firebase';

/**
 * The products the account has shown it owns (`users/{uid}/entitlements`, written only by the server and kept for
 * good), live. Undefined until the first read.
 */
export function useOwnedProducts(): ReadonlySet<string> | undefined {
  const { user } = useMember();
  const [owned, setOwned] = useState<{ uid: string; ids: ReadonlySet<string> }>();
  useEffect(
    () =>
      onSnapshot(
        collection(db, COL.users, user.uid, 'entitlements'),
        (snap) => setOwned({ uid: user.uid, ids: new Set(snap.docs.map((d) => d.id)) }),
        () => setOwned({ uid: user.uid, ids: new Set() }),
      ),
    [user.uid],
  );
  return owned?.uid === user.uid ? owned.ids : undefined;
}

/**
 * Whether a scenario of this product is in the account's collection: always for a product that asks no proof. While the
 * collection is still loading every scenario reads as owned, so nothing flickers grey on the way in.
 */
export const ownsProduct = (owned: ReadonlySet<string> | undefined, product: string | undefined): boolean =>
  productById(product)?.ownership !== 'verified' || !owned || owned.has(product!);

/**
 * The atlas setting "Show modules I don't own", kept on the account (`UserDoc.atlasHideUnowned`) so it follows the
 * player to every device. Shown by default.
 */
export function useAtlasHideUnowned(): [boolean, (hide: boolean) => void] {
  const { user, profile } = useMember();
  const [local, setLocal] = useState<boolean>();
  const stored = profile.atlasHideUnowned ?? false;
  useEffect(() => setLocal(undefined), [stored]);
  const set = (hide: boolean) => {
    setLocal(hide);
    void updateDoc(doc(db, COL.users, user.uid), { atlasHideUnowned: hide, updatedAt: serverTimestamp() }).catch(() => setLocal(undefined));
  };
  return [local ?? stored, set];
}
