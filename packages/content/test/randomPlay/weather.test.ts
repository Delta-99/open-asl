import { describe, expect, it } from 'vitest';
import type { Action, GameEvent, GameState } from '@asl/engine';
import { crossesDrift, defOf, driftChains, driftSources, hexOfLoc, isWaterObstacle, moveState, smokeIn, smokelessGround, statics } from '@asl/rules';
import { mulberry, newGame, playRandom, scenarioById, weightedPicker } from '../../src';
import { isMgOption, isSearchOption, isSpray, turnBoundaryCheck } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/**
 * Weighted random play of water and winter terrain (ASLRB B21, E3.6-E3.75, D8.23) on the TB32 (ponds), TB33 (Ground Snow),
 * TB33D (Deep Snow, a plowed road, Drifts), TB33M (Mud) and TB33X (Extreme Winter) test beds: weighted toward vehicle steps,
 * Infantry steps, Bypass, smoke, Entrenching and Clearance. After every action: no unit stands IN a Water Obstacle unless
 * it is an amphibian (B21.4: no fordable river on these beds); in Mud and Deep Snow no SMOKE stands outside a building
 * but that emanating from a Blaze, a burning wreck's included, and drifting from it (E3.734, A24.61). At every turn boundary the usual checks, with the secret Bog record (D8.23) gone. Counts secret Bog reveals
 * (bogged and not) and Drift crossings (E3.752).
 */
const BEDS: [string, number][] = [
  ['asl-testbed-water', 31],
  ['asl-testbed-snow', 32],
  ['asl-testbed-deep-snow', 33],
  ['asl-testbed-mud', 34],
  ['asl-testbed-mud', 35],
  ['asl-testbed-extreme-winter', 36],
];

describe('Water and winter terrain in weighted random play (ASLRB B21, E3, D8.23)', () => {
  it(
    'T32-T33X: vehicles and Infantry move, smoke and dig in water, snow and mud; secret Bog DRs are revealed; Drifts are crossed',
    () => {
      const counts: Record<string, number> = {};
      const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
      const pick = weightedPicker((a: Action, _legal: Action[], state: GameState) => {
        if (isSearchOption(a) || isSpray(a) || isMgOption(a) || a.type === 'fire.opportunity') return 0;
        if (a.type === 'move.step') return moveState({ state } as never)?.vehicle ? 40 : 30;
        if (a.type === 'vmove.start') return 40;
        if (a.type === 'move.bypass') return 10;
        if (a.type === 'vmove.smoke' || a.type === 'defSmoke' || a.type === 'vmove.grenades' || a.type === 'move.smoke') return 20;
        if (a.type === 'entrench.attempt' || a.type === 'clearance.declare') return 10;
        if (a.type === 'endPhase') return 1 / 3;
        return 1;
      });
      for (const [id, seed] of BEDS) {
        const scenario = withoutSnipers(scenarioById(id)!);
        // The ruleset's engine, to read any state of the run.
        const { engine } = newGame(scenario, 'weather-env');
        const check = turnBoundaryCheck(`${id} seed ${seed}`);
        let last: Record<string, string> = {};
        const { state, steps } = playRandom(scenario, `weather-${seed}`, {
          rand: mulberry(seed),
          maxSteps: 9000,
          pick,
          onStep: (st: GameState, events: GameEvent[]) => {
            check(st, events);
            for (const ev of events) {
              const p = ev.payload as Record<string, unknown>;
              if (ev.type === 'asl.secretBog.revealed') bump(p['bogged'] ? 'secretBog:bogged' : 'secretBog:none');
            }
            const env = engine.env(st);
            const map = statics(env).map;
            const now: Record<string, string> = {};
            for (const u of Object.values(st.pieces)) {
              if (u.loc.kind !== 'hex') continue;
              now[u.id] = u.loc.hex;
              // B21.4: nothing stands IN a Water Obstacle on these beds but an amphibian (none here) on the water.
              if (isWaterObstacle(env, u.loc.hex)) expect((defOf(env, u) as { amphibious?: unknown }).amphibious, `${id}: ${u.id} in the water of ${u.loc.hex}`).toBeTruthy();
            }
            for (const [u, hex] of Object.entries(now)) if (last[u] && last[u] !== hex && crossesDrift(env, last[u]!, hex)) bump('drift:crossed');
            last = now;
            // E3.734: in Mud or Deep Snow, SMOKE only inside a building or emanating from a Blaze (its drift too, A24.61).
            if (smokelessGround(env)) {
              const blazes = driftSources(env).filter((x) => x.blaze);
              const chains = driftChains(env);
              const fromBlaze = new Set(blazes.flatMap((x) => [hexOfLoc(x.loc), ...(chains.get(x.source)?.hexes ?? [])]));
              for (const hex of Object.keys(st.hexMarkers)) if (smokeIn(env, hex) && !fromBlaze.has(hex)) expect(!!map.hex(hex)?.buildingId, `${id}: SMOKE in ${hex} outside a building`).toBe(true);
            }
          },
        });
        expect(state.result, `${id} seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
      }
      expect(counts['secretBog:bogged'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
      expect(counts['secretBog:none'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
      expect(counts['drift:crossed'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    },
    slow(600_000),
  );
});
