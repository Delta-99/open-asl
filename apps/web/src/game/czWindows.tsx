import { useCallback, useEffect, useState } from 'react';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import type { SideId } from '@asl/engine';
import type { CzMode, CzOrders, CzPrefs } from '@asl/rules';
import { COL } from '@asl/platform';
import { db } from '../firebase';

/*
 * The owner's side of the fixed windows (ASLRB A12.1 footnote 18): the "Don't ask" / "Ask each time" mode in the game's
 * settings, the standing orders set on the wheel, and the prompt drawn on the map. Online the mode and the orders are
 * kept in the seat's own `seatPrefs` document (the server reads them when a window closes); in a hotseat or computer game
 * they stay in this browser, and a window is answered at once.
 */

const LOCAL_KEY = (scope: string, side: string) => `asl.czPrefs.${scope}.${side}`;

/** The seat's mode and standing orders: online in `seatPrefs/{side}`, locally in this browser. */
export function useCzPrefs(opts: { matchId?: string | undefined; online: boolean; sides: SideId[] }): { prefs: (side: SideId) => CzPrefs; setMode(side: SideId, m: CzMode): void; setOrder(side: SideId, key: string, patch: CzOrders): void } {
  const { matchId, online, sides } = opts;
  const scope = matchId ?? 'local';
  const [all, setAll] = useState<Record<SideId, CzPrefs>>(() => {
    const out: Record<SideId, CzPrefs> = {};
    if (!online)
      for (const s of sides) {
        try {
          const raw = localStorage.getItem(LOCAL_KEY(scope, s));
          if (raw) out[s] = JSON.parse(raw) as CzPrefs;
        } catch {
          // No storage (a private window): the defaults hold for this visit.
        }
      }
    return out;
  });
  const sideKey = sides.join(',');
  useEffect(() => {
    if (!online || !matchId) return;
    const stops = sides.map((s) =>
      onSnapshot(
        doc(db, COL.matches, matchId, COL.seatPrefs, s),
        (snap) => setAll((cur) => ({ ...cur, [s]: (snap.data() as CzPrefs | undefined) ?? {} })),
        () => {},
      ),
    );
    return () => stops.forEach((f) => f());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, matchId, sideKey]);
  const save = useCallback(
    (side: SideId, next: CzPrefs) => {
      setAll((cur) => ({ ...cur, [side]: next }));
      if (online && matchId) void setDoc(doc(db, COL.matches, matchId, COL.seatPrefs, side), { ...next, at: serverTimestamp() }).catch(() => {});
      else
        try {
          localStorage.setItem(LOCAL_KEY(scope, side), JSON.stringify(next));
        } catch {
          // As above.
        }
    },
    [online, matchId, scope],
  );
  const prefs = useCallback((side: SideId) => all[side] ?? {}, [all]);
  const setMode = useCallback((side: SideId, mode: CzMode) => save(side, { ...(all[side] ?? {}), mode }), [all, save]);
  const setOrder = useCallback(
    (side: SideId, key: string, patch: CzOrders) => {
      const cur = all[side] ?? {};
      save(side, { ...cur, orders: { ...(cur.orders ?? {}), [key]: { ...(cur.orders?.[key] ?? {}), ...patch } } });
    },
    [all, save],
  );
  return { prefs, setMode, setOrder };
}

export * from './czWindowsModel';
