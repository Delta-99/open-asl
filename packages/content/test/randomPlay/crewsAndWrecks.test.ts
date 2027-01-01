import { describe, expect, it } from 'vitest';
import type { Action } from '@asl/engine';
import { ABANDON_EVENT, CREW_BROKEN_EVENT, CREW_ROUTED_OUT_EVENT, REENTER_EVENT, SCROUNGE_VEHICLE_EVENT, SELF_DESTRUCT_EVENT } from '@asl/rules';
import { mulberry, playRandom, scenarioById } from '../../src';
import { isSearchOption, isSpray, turnBoundaryCheck, withoutOpp } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';

/*
 * Weighted random play of crews in and out of their vehicles on the TB29 test bed (ASLRB D5.311, D5.34, D5.341, D5.41,
 * D5.411, D5.42, D10.5): fire at the vehicles (the Marder's open rear, the halftracks' and trucks' crews through their unarmored facings,
 * Snipers on), crews abandoning their vehicles (wrecking them, malfunctioning their weapons or scrounging them as they go) and re-crewing
 * them, and Infantry scrounging wrecks and Abandoned vehicles in the RPh. Every Player Turn boundary is checked clean (`crewBroken`,
 * `stunPlus1`, `noRecrew`, `scrounged`, `wpnDisabled` and `tempCrew` listed and lasting), and after every action no Abandoned vehicle has a broken crew inside and a
 * crew still broken inside its vehicle is never there as its side's RtPh ends.
 */
describe('crews in and out of their vehicles in weighted random play (ASLRB D5.311, D5.34, D5.41)', () => {
  it(
    'asl-testbed-motion: vehicles fired on, crews broken inside rout out, crews abandon and re-crew, with clean turn boundaries',
    () => {
      const scenario = scenarioById('asl-testbed-motion')!;
      const counts: Record<string, number> = {};
      const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
      const weigh = withoutOpp((a: Action) => {
        if (isSearchOption(a) || isSpray(a)) return 0;
        if (a.type === 'fire' || a.type === 'fire.ordnance') return 25;
        if (a.type === 'vehicle.abandon') return a['destroy'] || a['scrounge'] ? 1 : 4;
        if (a.type === 'move.reenter') return 40;
        if (a.type === 'rally.scrounge') return 40;
        if (a.type === 'endPhase') return 2;
        return 1;
      });
      for (const seed of [81, 82]) {
        const check = turnBoundaryCheck(`asl-testbed-motion crews seed ${seed}`);
        playRandom(scenario, `crews-${seed}`, {
          rand: mulberry(seed),
          maxSteps: 3500,
          pick: weigh,
          onStep: (s, events) => {
            check(s, events);
            for (const e of events) {
              const p = e.payload as Record<string, unknown>;
              if (e.type === ABANDON_EVENT) bump(p['forced'] ? `abandon.${p['forced']}` : 'abandon');
              if (e.type === CREW_BROKEN_EVENT) bump('crewBroken');
              if (e.type === CREW_ROUTED_OUT_EVENT) bump('routedOut');
              if (e.type === REENTER_EVENT && p['ok']) bump('reentered');
              if (e.type === SCROUNGE_VEHICLE_EVENT) bump('scrounged');
              if (e.type === SELF_DESTRUCT_EVENT) bump('selfDestruct');
              if (e.type === 'turn.phaseEnded' && p['phase'] === 'RtPh')
                for (const v of Object.values(s.pieces)) expect(v.tags['crewBroken'], `${v.id} still has its broken crew inside after the RtPh`).toBeUndefined();
            }
            for (const v of Object.values(s.pieces)) if (v.tags['abandoned'] === true) expect(v.tags['crewBroken'], `${v.id} Abandoned with a broken crew inside`).toBeUndefined();
          },
        });
      }
      expect(counts['abandon'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    },
    slow(240_000),
  );
});
