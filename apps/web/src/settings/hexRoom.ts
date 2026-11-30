import { useSyncExternalStore } from 'react';

/** How much larger a hex is drawn against its counters: 1 as printed, up to half as large again, in steps of 5%. */
export const HEX_ROOM_MAX = 1.5;
export const HEX_ROOM_STEP = 0.05;
const snap = (n: number) => (Number.isFinite(n) ? Math.min(HEX_ROOM_MAX, Math.max(1, Math.round(Math.round(n / HEX_ROOM_STEP) * HEX_ROOM_STEP * 100) / 100)) : 1);

const key = 'asl.hexRoom';
const listeners = new Set<() => void>();
let room = 1;
try {
  room = snap(Number(localStorage.getItem(key) ?? 1));
} catch {
  // The board still supports session-only preferences when storage is unavailable.
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useHexRoom(): number {
  return useSyncExternalStore(subscribe, () => room, () => 1);
}

export function setHexRoom(next: number) {
  room = snap(next);
  try {
    localStorage.setItem(key, String(room));
  } catch {
    // Keep the in-memory setting.
  }
  for (const listener of listeners) listener();
}
