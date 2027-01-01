import { describe, expect, it } from 'vitest';
import type { Action, GameState } from '@asl/engine';
import { LIMBER_EVENT, PORTEE_EVENT, TOW_EVENT } from '@asl/rules';
import { mulberry, playRandom, scenarioById, weightedPicker } from '../../src';
import { isMgOption, isSearchOption, isSpray, turnBoundaryCheck } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/**
 * Weighted random play of Gun movement (ASLRB C10.1-C10.13, C10.2, C10.5, D5.41, D5.42) on the towing test bed (TB28), from
 * its hook-up and portee fixtures and from the start: weighted toward limbering, hooking up, driving with the Gun in tow,
 * unhooking, loading and unloading the PaK en portee, abandoning a vehicle and retaking it. Every Player Turn boundary is
 * checked clean (each tag listed and gone when it should be), and after every action a Gun in tow or en portee rides in a
 * vehicle that is still on the map intact (or has left it), and a Gun in tow is possessed by no one.
 */
describe('Towing and En Portee in weighted random play (ASLRB C10, D5.41, D5.42)', () => {
  it(
    'TB28: Guns are limbered, hooked up, towed and unhooked; the PaK goes en portee and comes off; trucks are abandoned and retaken',
    () => {
      const scenario = withoutSnipers(scenarioById('asl-testbed-towing')!);
      const counts: Record<string, number> = {};
      const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
      const towing = (state: GameState, v: string) => Object.values(state.pieces).some((p) => p.tags['inTow'] === true && p.loc.kind === 'aboard' && p.loc.by === v);
      const pick = weightedPicker((a: Action, _legal: Action[], state: GameState) => {
        if (isSearchOption(a) || isSpray(a) || isMgOption(a) || a.type === 'fire.opportunity') return 0;
        if (a.type === 'tow.hook') return 300;
        if (a.type === 'move.portee') return 200;
        if (a.type === 'gun.limber') return 120;
        if (a.type === 'tow.unhook') return towing(state, a['vehicle'] as string) && state.turn > 1 ? 40 : 5;
        if (a.type === 'gun.unlimber') return 10;
        if (a.type === 'vehicle.abandon') return a['unhook'] ? 15 : 3;
        if (a.type === 'move.reenter') return 60;
        // A towing truck stops somewhere to unhook (C10.12: only a Stopped vehicle), its crew aboard since the hook-up.
        const mover = (state.ext['sk1.move'] as { units?: string[] } | undefined)?.units?.[0];
        if (a.type === 'vmove.stop') return mover && towing(state, mover) && state.turn > 1 ? 30 : 1;
        if (a.type === 'vmove.begin') return 30;
        if (a.type === 'vmove.start') return towing(state, a['vehicle'] as string) ? 30 : 4;
        return 1;
      });
      const runs: [number, string | null][] = [[71, 'tow-hook'], [72, 'tow-portee'], [73, null]];
      for (const [seed, fixture] of runs) {
        const check = turnBoundaryCheck(`asl-testbed-towing seed ${seed}${fixture ? ` ${fixture}` : ''}`);
        const { state, steps } = playRandom(scenario, fixture ? 'fixture-test' : `towing-${seed}`, {
          ...(fixture ? { fixture, reseed: `towing-${seed}` } : {}),
          rand: mulberry(seed),
          maxSteps: 9000,
          pick,
          onStep: (st, events, a) => {
            if (['tow.hook', 'tow.unhook', 'move.portee', 'gun.limber', 'gun.unlimber', 'vehicle.abandon', 'move.reenter'].includes(a.type)) bump(a.type);
            for (const ev of events) {
              const p = ev.payload as Record<string, unknown>;
              if (ev.type === TOW_EVENT && p['ok']) bump(p['hook'] ? 'hooked' : 'unhooked');
              if (ev.type === PORTEE_EVENT && p['ok']) bump(p['load'] ? 'porteeLoaded' : 'porteeUnloaded');
              if (ev.type === LIMBER_EVENT) bump(p['limbered'] ? 'limbered' : 'unlimbered');
              if (ev.type === 'asl.vehicle.reenter' && p['ok']) bump('reentered');
            }
            check(st, events);
            for (const g of Object.values(st.pieces)) {
              if (g.tags['inTow'] === undefined && g.tags['portee'] === undefined) continue;
              if (g.loc.kind === 'eliminated') continue;
              if (g.tags['inTow'] !== undefined) expect(g.loc.kind, `${g.id} in tow`).toBe('aboard');
              const vid = g.tags['inTow'] !== undefined ? (g.loc as { by: string }).by : (g.tags['portee'] as string);
              const v = st.pieces[vid];
              expect(v?.loc.kind === 'hex' || v?.loc.kind === 'offboard', `${g.id} rides ${vid} (${v?.loc.kind})`).toBe(true);
              expect(v?.tags['wreck'], `${g.id} rides the wreck ${vid}`).toBeUndefined();
            }
          },
        });
        expect(state.result, `seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
      }
      for (const k of ['hooked', 'unhooked', 'limbered', 'porteeLoaded']) expect(counts[k] ?? 0, `${k}: ${JSON.stringify(counts)}`).toBeGreaterThan(0);
    },
    slow(240_000),
  );
});
