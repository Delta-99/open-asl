import { describe, expect, it } from 'vitest';
import { CLIMB_DR_EVENT, CLIMB_EVENT, isClimbLoc, locOf, type ClimbDr } from '@asl/rules';
import { mulberry, playRandom, scenarioById } from '../../src';
import { overstacks, turnBoundaryCheck, withoutOpp } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/*
 * Weighted random play of the Cliffs test bed (ASLRB B11, B11.4-B11.434; board 2's cliff-ringed hills): Climbs are favoured
 * over every other act and the advance off a Climb counter over every other advance, so stacks start Climbing, take their
 * Falling DR each MPh, are fired on while on the cliff, reach the top and advance onto it; every Player Turn boundary is
 * checked clean.
 */
describe('Climbing in weighted random play', () => {
  it('asl-testbed-cliffs: units Climb up and down the cliffs, fall, and advance off the Climb counter, with clean turn boundaries', () => {
    const scenario = withoutSnipers(scenarioById('asl-testbed-cliffs')!);
    const counts: Record<string, number> = {};
    const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
    const weigh = withoutOpp((a, _legal, state, engine) => {
      if (overstacks(engine, state, a)) return 0;
      if (a.type === 'move.climb') return 200;
      if (a.type === 'move.doubleTime' || a.type === 'move.dash') return 0;
      if (a.type === 'advance') {
        const u = (a['units'] as string[] | undefined)?.[0];
        const p = u ? state.pieces[u] : undefined;
        return p && isClimbLoc(locOf(state, p)) ? 200 : 2;
      }
      if (a.type === 'move.start') return 8;
      if (a.type === 'move.step') return 2;
      // Fire is rare, so the climbers live to reach the top.
      if (a.type === 'fire' || a.type === 'defFire') return 0.3;
      if (a.type === 'endPhase') return state.phase === 'MPh' ? 0.5 : 4;
      return 1;
    });
    for (const seed of [21, 22]) {
      const check = turnBoundaryCheck(`asl-testbed-cliffs seed ${seed}`);
      const climbers = new Set<string>();
      const { state, steps } = playRandom(scenario, `cliffs-${seed}`, {
        rand: mulberry(seed),
        maxSteps: 6000,
        pick: weigh,
        onStep: (st, events, a) => {
          check(st, events);
          for (const e of events) {
            if (e.type === CLIMB_EVENT) bump('climb');
            if (e.type === CLIMB_DR_EVENT) bump(`dr-${(e.payload as ClimbDr).result}`);
          }
          // B11.432: a unit on a Climb counter before the advance and off it after.
          if (a.type === 'advance') for (const u of a['units'] as string[]) if (climbers.has(u) && st.pieces[u]?.loc.kind === 'hex' && !isClimbLoc(locOf(st, st.pieces[u]!))) bump('advancedOff');
          climbers.clear();
          for (const p of Object.values(st.pieces)) if (p.loc.kind === 'hex' && isClimbLoc(locOf(st, p))) climbers.add(p.id);
          if (climbers.size) bump('onCounter');
        },
      });
      expect(state.result, `seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
    }
    expect(counts['climb'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    expect(counts['dr-moved'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    expect(counts['onCounter'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    // B11.432: climbers reach the top or the foot and advance off the counter.
    expect(counts['advancedOff'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
  }, slow(300_000));
});
