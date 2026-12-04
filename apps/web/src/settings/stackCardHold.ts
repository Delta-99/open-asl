import { useSyncExternalStore } from 'react';

/**
 * Whether the stack card stays up while the pointer is on it, so its units can be ticked and right-clicked (the
 * default). Off, the card is a readout the pointer passes through: it goes as soon as the pointer leaves the hex,
 * whether or not the pointer crosses the card on the way.
 */
const key = 'asl.stackCardHold';
const listeners = new Set<() => void>();
let enabled = true;
try {
  enabled = localStorage.getItem(key) !== 'off';
} catch {
  // Storage unavailable: the setting lasts for the session.
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useStackCardHold() {
  return useSyncExternalStore(subscribe, () => enabled, () => true);
}

export function setStackCardHold(on: boolean) {
  enabled = on;
  try {
    localStorage.setItem(key, on ? 'on' : 'off');
  } catch {
    // Keep the in-memory setting.
  }
  for (const listener of listeners) listener();
}
