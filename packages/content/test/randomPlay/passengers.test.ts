import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { COLLATERAL_EVENT, UNARMORED_TK_EVENT, VEHICLE_LINE_EVENT, isUnarmored } from '@asl/rules';
import { mulberry, playRandom, scenarioById, weightedPicker } from '../../src';
import { isMgOption, isSearchOption, isSpray, turnBoundaryCheck } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/**
 * Weighted random play of Passengers and trucks (ASLRB D6.1, D6.4, D6.5, D6.9, A7.308, D6.71): T26 from its Passengers
 * fixture and from the start, weighted toward Infantry starting to move beside an unarmored vehicle and boarding it, the
 * vehicle moving loaded and unloading, broken Passengers routing beneath, and fire at the trucks. Every Player Turn boundary is checked clean (each tag listed and
 * gone when it should be), and after every action no Passenger is aboard a vehicle that is no longer on the map intact.
 */
describe('Passengers and trucks in weighted random play (ASLRB D6.4, D6.5, D6.9, A7.308)', () => {
  it(
    'TB26: Infantry board the trucks, ride, unload and move on; broken Passengers rout beneath; the trucks are shot at',
    () => {
      const scenario = withoutSnipers(scenarioById('asl-testbed-ordnance')!);
      const counts: Record<string, number> = {};
      const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
      /** Whether a unit stands in a hex with an intact unarmored vehicle of its side. */
      const besideTruck = (engine: Engine, state: GameState, id: string) => {
        const p = state.pieces[id];
        if (!p || p.loc.kind !== 'hex') return false;
        const hex = p.loc.hex;
        return Object.values(state.pieces).some((v) => v.side === p.side && v.loc.kind === 'hex' && v.loc.hex === hex && v.tags['wreck'] !== true && isUnarmored(engine.env(state), v.id));
      };
      const loaded = (state: GameState, id: string) => Object.values(state.pieces).some((p) => p.loc.kind === 'aboard' && p.loc.by === id);
      const pick = weightedPicker((a: Action, _legal: Action[], state: GameState, engine: Engine) => {
        if (isSearchOption(a) || isSpray(a) || isMgOption(a) || a.type === 'fire.opportunity') return 0;
        if (a.type === 'move.board') return 200;
        if (a.type === 'pass.unload') return 60;
        if (a.type === 'pass.routBeneath') return 40;
        if (a.type === 'move.start') return (a['units'] as string[]).some((u) => besideTruck(engine, state, u)) ? 40 : 1;
        if (a.type === 'vmove.begin' || a.type === 'vmove.start') return loaded(state, a['vehicle'] as string) ? 30 : 2;
        return 1;
      });
      // From the fixture with the HS beside the Opel, and once from a random setup (the trucks shot at by the Americans).
      const runs: [number, string | null][] = [[61, 'ord-passengers'], [62, 'ord-passengers'], [63, null]];
      for (const [seed, fixture] of runs) {
        const check = turnBoundaryCheck(`asl-testbed-ordnance passengers seed ${seed}${fixture ? ` ${fixture}` : ''}`);
        const { state, steps } = playRandom(scenario, fixture ? 'fixture-test' : `passengers-${seed}`, {
          ...(fixture ? { fixture, reseed: `passengers-${seed}` } : {}),
          rand: mulberry(seed),
          maxSteps: 9000,
          pick,
          onStep: (st, events, a) => {
            if (a.type === 'move.board' || a.type === 'pass.unload' || a.type === 'pass.routBeneath') bump(a.type);
            for (const ev of events) {
              if (ev.type === 'asl.passengers.boarded') bump('boarded');
              if (ev.type === 'asl.passengers.unloaded') bump('unloaded');
              if (ev.type === 'asl.passengers.survival') bump('survival');
              if (ev.type === VEHICLE_LINE_EVENT) bump('vehicleLine');
              if (ev.type === UNARMORED_TK_EVENT) bump('unarmoredTk');
              if (ev.type === COLLATERAL_EVENT) bump('collateral');
            }
            check(st, events);
            // A Passenger is aboard an intact vehicle on the map, never a wreck or a piece gone (D6.9).
            for (const p of Object.values(st.pieces)) {
              if (p.loc.kind !== 'aboard') continue;
              const v = st.pieces[p.loc.by];
              expect(v?.loc.kind, `${p.id} aboard ${p.loc.by}`).toBe('hex');
              expect(v?.tags['wreck'], `${p.id} aboard the wreck ${p.loc.by}`).toBeUndefined();
            }
          },
        });
        expect(state.result, `seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
      }
      expect(counts['boarded'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
      expect(counts['unloaded'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    },
    slow(240_000),
  );
});
