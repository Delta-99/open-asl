import { describe, expect, it } from 'vitest';
import type { Action, GameState } from '@asl/engine';
import { CAV_CHARGE, CAV_CHARGE_EVENT, CAV_GALLOP_EVENT, CAV_HORSE, CAV_MOUNT_EVENT, HORSE_LINE_EVENT, hexOfLoc, moveState, type CavCharge } from '@asl/rules';
import { mulberry, playRandom, scenarioById, staticsFor, weightedPicker } from '../../src';
import { isMgOption, isSearchOption, isSpray, turnBoundaryCheck } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/**
 * Weighted random play of Cavalry (ASLRB A13) on its test bed (TB31C), from the start, from its Charge fixture and from its
 * mounted setup, a Cavalry Wave (A13.62) among the choices: weighted
 * toward mounting, Galloping and Charging. Every Player Turn boundary is checked clean (each tag listed and gone when it
 * should be), and after every action each mounted unit shares its Location with its Horse counter (A13.1).
 */
describe('Cavalry in weighted random play (ASLRB A13)', () => {
  it(
    'TB31C: units mount, Gallop and Charge; Horses are fired on; every Rider stays with its Horse',
    () => {
      const scenario = withoutSnipers(scenarioById('asl-testbed-cavalry-charge')!);
      const counts: Record<string, number> = {};
      const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
      const map = staticsFor(scenario).map;
      const pick = weightedPicker((a: Action, _legal: Action[], state: GameState) => {
        if (isSearchOption(a) || isSpray(a) || isMgOption(a) || a.type === 'fire.opportunity') return 0;
        // A declared Charge rides on toward its target (A13.6): the step that closes on it, never the End.
        const charge = state.ext[CAV_CHARGE] as CavCharge | undefined;
        const ms = charge && charge.phase === 'declared' ? moveState({ state } as never) : null;
        // The German lets most Charges ride in, to be met by the mandatory TPBF (A8.312, A13.351).
        if (ms && a.type === 'defFire') return 0.05;
        if (charge && ms?.hex && (a.type === 'move.step' || a.type === 'move.end')) {
          if (a.type === 'move.end' || a['bypass']) return 0;
          const to = hexOfLoc(a['to'] as string);
          return map.distance(to, hexOfLoc(charge.target)) < map.distance(ms.hex, hexOfLoc(charge.target)) ? 500 : 0;
        }
        if (a.type === 'cav.charge') return 400;
        // A Cavalry Wave now and then (A13.62): its steps are the only moves while it lasts.
        if (a.type === 'cw.declare') return 30;
        if (a.type === 'cav.mount') return 300;
        if (a.type === 'cav.gallop') return 20;
        if (a.type === 'cav.dismount') return 3;
        return 1;
      });
      // The mounted fixture (A13.1) starts every stack Cavalry, so the Charge is offered from the first MPh.
      const runs: [number, string | null][] = [[81, 'cavalry-charge'], [82, null], [83, 'cavalry-mounted'], [84, 'cavalry-mounted'], [85, 'cavalry-mounted']];
      for (const [seed, fixture] of runs) {
        const check = turnBoundaryCheck(`asl-testbed-cavalry-charge seed ${seed}${fixture ? ` ${fixture}` : ''}`);
        const { state, steps } = playRandom(scenario, fixture ? 'fixture-test' : `cavalry-${seed}`, {
          ...(fixture ? { fixture, reseed: `cavalry-${seed}` } : {}),
          rand: mulberry(seed),
          maxSteps: 9000,
          pick,
          onStep: (st, events, act) => {
            if (act?.type === 'cav.charge') bump('declared');
            for (const ev of events) {
              const p = ev.payload as Record<string, unknown>;
              if (ev.type === CAV_MOUNT_EVENT) bump(p['mounted'] ? 'mounted' : 'dismounted');
              if (ev.type === CAV_GALLOP_EVENT) bump('gallop');
              if (ev.type === CAV_CHARGE_EVENT) bump(p['attacked'] ? 'chargeAttack' : 'chargeNone');
              if (ev.type === HORSE_LINE_EVENT) bump('horseLine');
              if (ev.type === 'asl.cavalryWave.declared') bump('wave');
            }
            check(st, events);
            for (const u of Object.values(st.pieces)) {
              const h = u.tags[CAV_HORSE];
              if (h === undefined || u.loc.kind !== 'hex') continue;
              const horse = st.pieces[h as string];
              expect(horse?.loc, `${u.id} rides ${String(h)}`).toEqual(u.loc);
            }
          },
        });
        expect(state.result, `seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
      }
      for (const k of ['mounted', 'gallop', 'chargeAttack', 'wave']) expect(counts[k] ?? 0, `${k}: ${JSON.stringify(counts)}`).toBeGreaterThan(0);
    },
    slow(240_000),
  );
});
