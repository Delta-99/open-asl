import { describe, expect, it } from 'vitest';
import { deepEqual, type GameState } from '@asl/engine';
import { redactState, viewMemo } from '@asl/rules';
import { mulberry, playRandom, scenarioById } from '../src';
import { slow } from '../../../testing/slow';

/*
 * Right of Inspection (ASLRB A12.16) judged only for the stacks a transition changed: a memo kept across the states of
 * random games (as the server keeps it with its position) must give every viewer the same view as judging each state
 * afresh.
 */
describe('A12.16 inspection memo kept across states', () => {
  it('TB1 and TB15: every viewer\'s view with the memo kept across states equals the view judged afresh', () => {
    for (const id of ['asl-testbed', 'asl-testbed-concealment']) {
      const states: GameState[] = [];
      const { engine } = playRandom(scenarioById(id)!, `memo-${id}`, { rand: mulberry(7), maxSteps: 400, onStep: (st) => states.push(st) });
      const memos = new Map<string, ReturnType<typeof viewMemo>>();
      let compared = 0;
      for (const s of states) {
        for (const v of [...s.sides, null]) {
          const k = String(v);
          if (!memos.has(k)) memos.set(k, viewMemo());
          const kept = redactState(engine, s, v, memos.get(k));
          const fresh = redactState(engine, s, v);
          expect(deepEqual(kept, fresh), `${id} seq ${s.seq} viewer ${k}`).toBe(true);
          compared++;
        }
      }
      expect(compared).toBeGreaterThan(300);
    }
  }, slow(300_000));
});
