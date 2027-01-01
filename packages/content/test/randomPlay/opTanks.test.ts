import { describe, expect, it } from 'vitest';
import type { Action, GameState } from '@asl/engine';
import { OBA_CONTACT_ACTION, OP_ENTER_ACTION, OP_ENTER_EVENT, OP_LEAVE_ACTION, OP_LEAVE_EVENT, OP_OBS_OUT } from '@asl/rules';
import { mulberry, playRandom, scenarioById, weightedPicker } from '../../src';
import { isMgOption, isSearchOption, isSpray, turnBoundaryCheck } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/**
 * Weighted random play of OP tanks (ASLRB H1.461, C1.6): TB27T from the start, weighted toward each OP tank calling its
 * battery, its Observer leaving it as a leader and re-entering it. Every Player Turn boundary is checked clean (each tag
 * listed and gone when it should be).
 */
describe('OP tanks in weighted random play (ASLRB H1.461)', () => {
  it(
    'TB27T: the OP tanks call their batteries; their Observers leave and re-enter them',
    () => {
      const scenario = withoutSnipers(scenarioById('asl-testbed-op-tank')!);
      const counts: Record<string, number> = {};
      const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
      // An OP tank whose Observer is out, and that Observer, stay where they are, so that he can re-enter it.
      const outObservers = (state: GameState) => new Set(Object.values(state.pieces).map((p) => p.tags[OP_OBS_OUT]).filter((x): x is string => typeof x === 'string'));
      const pick = weightedPicker((a: Action, _legal: Action[], state: GameState) => {
        if (isSearchOption(a) || isSpray(a) || isMgOption(a) || a.type === 'fire.opportunity') return 0;
        if ((a.type === 'vmove.start' || a.type === 'vmove.begin') && state.pieces[a['vehicle'] as string]?.tags[OP_OBS_OUT] !== undefined) return 0;
        const units = [...((a['units'] as string[] | undefined) ?? []), ...(typeof a['unit'] === 'string' ? [a['unit']] : [])];
        if (a.type !== OP_ENTER_ACTION && units.some((u) => outObservers(state).has(u))) return 0;
        if (a.type === OBA_CONTACT_ACTION) return 60;
        if (a.type === OP_LEAVE_ACTION) return 30;
        if (a.type === OP_ENTER_ACTION) return 200;
        return 1;
      });
      for (const seed of [71, 72, 73]) {
        const check = turnBoundaryCheck(`asl-testbed-op-tank seed ${seed}`);
        const { state, steps } = playRandom(scenario, `op-tanks-${seed}`, {
          rand: mulberry(seed),
          maxSteps: 6000,
          pick,
          onStep: (st, events, a) => {
            if (a.type === OBA_CONTACT_ACTION) bump('contact');
            for (const ev of events) {
              if (ev.type === OP_LEAVE_EVENT) bump('left');
              if (ev.type === OP_ENTER_EVENT) bump('entered');
            }
            check(st, events);
          },
        });
        expect(state.result, `seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
      }
      expect(counts['contact'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
      expect(counts['left'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
      expect(counts['entered'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    },
    slow(240_000),
  );
});
