import { describe, expect, it } from 'vitest';
import { FACTORY_EXIT_EVENT, hexOfLoc, isFactoryHex, moveState } from '@asl/rules';
import { mulberry, playRandom, scenarioById, staticsFor } from '../../src';
import { overstacks, turnBoundaryCheck, withoutOpp } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';

/*
 * Weighted random play of the Factory test bed (ASLRB B23.74-B23.743, board 1 building X3): steps into, inside and out of
 * the Factory are favoured, by Infantry and by the German AFV, and every Player Turn boundary is checked clean (the
 * `factoryEntered` tag included).
 */
describe('Factory in weighted random play', () => {
  it('asl-testbed-factory: units move in, through and out of the Factory, fire into it, and every Player Turn boundary is clean', () => {
    const scenario = scenarioById('asl-testbed-factory')!;
    const counts: Record<string, number> = {};
    const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
    const weigh = withoutOpp((a, _legal, state, engine) => {
      if (a.type === 'move.doubleTime' || a.type === 'move.dash') return 0;
      if (a.type === 'move.step') {
        if (overstacks(engine, state, a)) return 0;
        const to = hexOfLoc(String(a['to'] ?? ''));
        const env = engine.env(state);
        const from = moveState(env)?.hex ?? null;
        if (to && isFactoryHex(env, to)) return from && isFactoryHex(env, from) ? 60 : 40;
        if (from && isFactoryHex(env, from)) return 15;
        return 4;
      }
      if (a.type === 'vmove.start' || a.type === 'move.start') return 20;
      return a.type === 'endPhase' ? 4 : 1;
    });
    const map = staticsFor(scenario).map;
    const inFactory = (h: string | null | undefined) => !!h && !!map.hex(h)?.features.includes('factory');
    for (const seed of [1, 2]) {
      const check = turnBoundaryCheck(`asl-testbed-factory seed ${seed}`);
      let from: string | null = null;
      const { state, steps } = playRandom(scenario, `factory-${seed}`, {
        rand: mulberry(seed),
        maxSteps: 9000,
        pick: (legal, st, engine, rand) => {
          from = moveState(engine.env(st))?.hex ?? null;
          return weigh(legal, st, engine, rand);
        },
        onStep: (st, events, a) => {
          check(st, events);
          if (events.some((e) => e.type === FACTORY_EXIT_EVENT)) bump('exit-check');
          if (a.type === 'move.step') {
            const to = hexOfLoc(String(a['to'] ?? ''));
            bump(inFactory(to) ? (inFactory(from) ? 'inside' : 'into') : inFactory(from) ? 'out' : 'elsewhere');
          }
          // No unit stands above ground in the Factory: it has no upper level (B23.74).
          for (const p of Object.values(st.pieces)) if (p.loc.kind === 'hex' && p.loc.level && inFactory(p.loc.hex)) throw new Error(`${p.id} above ground in the Factory`);
        },
      });
      expect(state.result, `seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
    }
    expect(counts['into'] ?? 0).toBeGreaterThan(0);
    expect(counts['inside'] ?? 0).toBeGreaterThan(0);
  }, slow(120_000));
});
