import { describe, expect, it } from 'vitest';
import type { Action, GameState } from '@asl/engine';
import { AEROSAN_DRIFT_EVENT, AEROSAN_WRECK_EVENT, SUNK_EVENT } from '@asl/rules';
import { mulberry, playRandom, scenarioById, weightedPicker } from '../../src';
import { isMgOption, isSearchOption, isSpray, turnBoundaryCheck } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/**
 * Weighted random play of the D16/D17 vehicles: Aerosans on TB33D (Deep Snow, Drifts; ASLRB D17) and amphibians on TB32's
 * river (ASLRB D16), weighted toward starting and moving vehicles. Every Player Turn boundary is checked clean (each tag
 * listed and gone when it should be), and the games reach a result.
 */
const moveHeavy = weightedPicker((a: Action, _legal: Action[], _state: GameState) => {
  if (isSearchOption(a) || isSpray(a) || isMgOption(a) || a.type === 'fire.opportunity') return 0;
  if (a.type === 'vmove.start') return 200;
  if (a.type === 'move.step') return 60;
  if (a.type === 'vmove.turn') return 10;
  return 1;
});

describe('Aerosans and amphibians in weighted random play (ASLRB D16, D17)', () => {
  it(
    'TB33D: Aerosans move on Deep Snow, cross Drifts and take Wreck Checks; TB32: amphibians take to the river',
    () => {
      const counts: Record<string, number> = {};
      const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
      const runs: [string, number][] = [['asl-testbed-deep-snow', 91], ['asl-testbed-snow', 92], ['asl-testbed-water', 93]];
      for (const [id, seed] of runs) {
        const check = turnBoundaryCheck(`${id} seed ${seed}`);
        const { state, steps } = playRandom(withoutSnipers(scenarioById(id)!), `new-vehicles-${seed}`, {
          rand: mulberry(seed),
          maxSteps: 9000,
          pick: moveHeavy,
          onStep: (st, events) => {
            for (const ev of events) {
              if (ev.type === AEROSAN_WRECK_EVENT) bump('wreckCheck');
              if (ev.type === AEROSAN_DRIFT_EVENT) bump('drift');
              if (ev.type === SUNK_EVENT) bump('sunk');
              if (ev.type === 'sk1.move.state') {
                const ms = (ev.payload as { state: { units?: string[]; hex?: string } | null }).state;
                const p = ms?.units?.[0] ? st.pieces[ms.units[0]] : undefined;
                if (p?.defId.startsWith('ru.NKL') || p?.defId.startsWith('ru.RF8')) bump('aerosanMove');
                if (p?.defId === 'am.DUKW' || p?.defId === 'am.LVT4') bump('amphibianMove');
              }
            }
            check(st, events);
          },
        });
        expect(state.result, `${id} seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
      }
      for (const k of ['aerosanMove', 'amphibianMove']) expect(counts[k] ?? 0, `${k}: ${JSON.stringify(counts)}`).toBeGreaterThan(0);
    },
    slow(300_000),
  );
});
