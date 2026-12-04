import { expect } from 'vitest';
import type { GameState, LoggedEvent, Transition } from '@asl/engine';

/** The seed a test match keys its opaque decision ids with. */
export const KEY = 'views-test';

/**
 * What every view must hold whatever the ruleset (A12.1 footnote 18: only what the viewer could see): no real decision
 * id, no two `view.patch` events in a row, events numbered on one by one, and pieces in canonical order.
 */
export function expectViewShape(view: GameState, events: LoggedEvent[], before: GameState, t: Transition) {
  const json = JSON.stringify(view) + JSON.stringify(events);
  expect(json).not.toMatch(/"(?:id|decisionId)":"d\d+"/);
  for (const d of view.decisions) expect(d.id).toMatch(/^x[\w-]{12}$/);
  for (let k = 1; k < events.length; k++) {
    expect(events[k]!.type === 'view.patch' && events[k - 1]!.type === 'view.patch').toBe(false);
    expect(events[k]!.seq).toBe(events[k - 1]!.seq + 1);
  }
  const ids = Object.keys(view.pieces);
  const sorted = [...ids].sort((a, b) => Number(b.startsWith('?')) - Number(a.startsWith('?')) || (a < b ? -1 : a > b ? 1 : 0));
  expect(ids).toEqual(sorted);
  void before;
  void t;
}
