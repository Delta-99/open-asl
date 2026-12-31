import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { productById } from '@asl/content';
import { useMember } from '../auth/AuthProvider';
import { db } from '../firebase';

/**
 * Printed modules whose scenarios open only once the account has shown it owns them. The proof is kept by the server
 * at `users/{uid}/entitlements/{product}`, which only its owner may read and no client may write.
 */
export function useEntitlement(product: string | undefined): boolean | undefined {
  const { user } = useMember();
  const [owned, setOwned] = useState<{ key: string; value: boolean }>();
  const key = `${user.uid}/${product}`;
  useEffect(() => {
    if (!product || productById(product)?.ownership !== 'verified') return;
    return onSnapshot(
      doc(db, 'users', user.uid, 'entitlements', product),
      (snap) => setOwned({ key, value: snap.exists() }),
      () => setOwned({ key, value: false }),
    );
  }, [user.uid, product, key]);
  if (!product || productById(product)?.ownership !== 'verified') return true;
  return owned?.key === key ? owned.value : undefined;
}
