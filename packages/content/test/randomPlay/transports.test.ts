import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { levelOf, moveState, reversing, statics, terrainOf } from '@asl/rules';
import { mulberry, playRandom, scenarioById, weightedPicker } from '../../src';
import { isMgOption, isSearchOption, isSpray, turnBoundaryCheck } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/**
 * Weighted random play of halftracks and trucks moving by their own Terrain Chart columns (ASLRB D2.1, D2.16) on the
 * transports test bed (TB30): weighted toward starting the halftracks, Carriers and trucks and driving them over the Open
 * Ground, grain, brush and roads of boards w and x. After every step of one the MP it paid are the column's (Open Ground
 * 1 for a halftrack, 4 for a truck, the ½ MP road rate for a truck; a Reverse step is left to D2.21's multiple), and every Player Turn boundary is checked clean.
 */
describe('Halftracks and trucks in weighted random play (ASLRB D2.1, D2.16)', () => {
  it(
    'TB30: the SPWs, Carriers, the Opel and the 15-cwt drive over Open Ground, grain, brush and roads at their own columns',
    () => {
      const scenario = withoutSnipers(scenarioById('asl-testbed-transports')!);
      const counts: Record<string, number> = {};
      const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
      const columnOf = (engine: Engine, state: GameState, id: string) => {
        const d = statics(engine.env(state)).counters[state.pieces[id]?.defId ?? ''] as { kind?: string; tracked?: boolean; movementType?: string } | undefined;
        return d?.kind === 'vehicle' ? (d.tracked ? 'tracked' : d.movementType ?? 'ac') : null;
      };
      let before: { engine: Engine; state: GameState } | null = null;
      const pick = weightedPicker((a: Action, _legal: Action[], state: GameState, engine: Engine) => {
        before = { engine, state };
        if (isSearchOption(a) || isSpray(a) || isMgOption(a) || a.type === 'fire.opportunity') return 0;
        if (a.type === 'vmove.start') return columnOf(engine, state, a['vehicle'] as string) === 'tracked' ? 4 : 40;
        if (a.type === 'move.step' && moveState(engine.env(state))?.vehicle) return 30;
        if (a.type === 'vmove.stop' || a.type === 'vmove.end') return 2;
        if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 4;
        return 1;
      });
      for (const seed of [81, 82]) {
        const check = turnBoundaryCheck(`asl-testbed-transports columns seed ${seed}`);
        const { state, steps } = playRandom(scenario, `transports-${seed}`, {
          rand: mulberry(seed),
          maxSteps: 5000,
          pick,
          onStep: (st, events, a) => {
            const b = before as { engine: Engine; state: GameState } | null;
            if (a.type === 'move.step' && b) {
              const ms = moveState(b.engine.env(b.state));
              const id = ms?.units[0];
              const col = id && ms?.vehicle ? columnOf(b.engine, b.state, id) : null;
              if (id && (col === 'halftrack' || col === 'truck')) {
                const to = String(a['to']);
                const env = b.engine.env(st);
                const map = statics(env).map;
                const after = moveState(env);
                const paid = after && after.units[0] === id ? after.spent[id]! - ms!.spent[id]! : null;
                if (map.hex(to) && paid !== null && st.pieces[id]?.loc.kind === 'hex' && (st.pieces[id]!.loc as { hex: string }).hex === to) {
                  const t = terrainOf(env, to).id;
                  const road = !!after?.viaRoad;
                  bump(`${col}:${road ? 'road' : t}`);
                  // Plain Open Ground off the road, nothing else there, driving forward: the column's rate. A Reverse step pays its
                  // multiple of it (D2.21: ×4 tracked, halftracks taken as tracked; ×3 trucks), not the column's rate.
                  const alone = !Object.values(st.pieces).some((p) => p.id !== id && p.loc.kind === 'hex' && (p.loc as { hex: string }).hex === to && columnOf(b.engine, st, p.id));
                  if (t === 'open' && !road && alone && !reversing(after) && !a['declared'] && !!ms!.hex && map.hex(ms!.hex) && levelOf(env, ms!.hex) === levelOf(env, to)) {
                    expect(paid, `${id} into ${to}`).toBe(col === 'truck' ? 4 : 1);
                  }
                }
              }
            }
            check(st, events);
          },
        });
        expect(state.result, `seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
      }
      expect((counts['halftrack:open'] ?? 0) + (counts['halftrack:grain'] ?? 0), JSON.stringify(counts)).toBeGreaterThan(0);
      expect(counts['truck:open'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    },
    slow(240_000),
  );
});

/** Whether a vehicle of the side to move that carries Passengers or Riders stands in the hex of `loc`. */
const carrierAt = (engine: Engine, state: GameState, loc: { kind: string; hex?: string } | undefined): boolean => {
  if (!loc || loc.kind !== 'hex' || !loc.hex) return false;
  const counters = statics(engine.env(state)).counters as Record<string, { kind?: string; pp?: number; tracked?: boolean } | undefined>;
  return Object.values(state.pieces).some((p) => {
    const d = counters[p.defId];
    return p.side === state.attacker && p.loc.kind === 'hex' && p.loc.hex === loc.hex && d?.kind === 'vehicle' && (!!d.pp || !!d.tracked) && p.tags['wreck'] !== true;
  });
};

describe('Passengers and Riders in weighted random play (ASLRB D6)', () => {
  it(
    'TB30 and TB30D: units ride, board, unload and fire from their vehicles, go CE, Recover and Abandon; every turn boundary checks clean',
    () => {
      const counts: Record<string, number> = {};
      const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
      const WEIGHTS: Record<string, number> = { 'move.ride': 60, 'move.board': 60, 'pass.unload': 25, 'vmove.paxCe': 20, 'prc.bff': 40, 'passenger.recover': 20, 'vehicle.abandon': 6, 'removal.passenger': 10, 'vmove.start': 20 };
      const pick = weightedPicker((a: Action, _legal: Action[], state: GameState, engine: Engine) => {
        if (isSearchOption(a) || isSpray(a) || isMgOption(a) || a.type === 'fire.opportunity') return 0;
        // A fire declaration with a Passenger/Rider among the firers.
        if ((a.type === 'fire' || a.type === 'defFire') && ((a['decl'] as { units?: string[] } | undefined)?.units ?? []).some((u) => state.pieces[u]?.loc.kind === 'aboard')) return 50;
        const ms = moveState(engine.env(state));
        if (a.type === 'move.step' && ms?.vehicle) return 15;
        // Boarding and riding are offered only to a moving stack in the vehicle's Location (D6.4): Infantry that start or
        // step where a friendly vehicle with Passenger capacity stands are what reach them.
        if (a.type === 'move.start') return carrierAt(engine, state, state.pieces[(a['units'] as string[] | undefined)?.[0] ?? '']?.loc) ? 40 : 2;
        if (a.type === 'move.step' && ms && !ms.vehicle) return carrierAt(engine, state, { kind: 'hex', hex: String(a['to']) }) ? 30 : 1;
        if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 4;
        return WEIGHTS[a.type] ?? 1;
      });
      for (const [id, seed] of [['asl-testbed-transports', 83], ['asl-testbed-transports-1943', 84]] as const) {
        const check = turnBoundaryCheck(`${id} passengers seed ${seed}`);
        const { state, steps } = playRandom(withoutSnipers(scenarioById(id)!), `prc-${seed}`, {
          rand: mulberry(seed),
          maxSteps: 6000,
          pick,
          onStep: (st, events, a) => {
            if (a.type in WEIGHTS) bump(a.type);
            if ((a.type === 'fire' || a.type === 'defFire') && ((a['decl'] as { units?: string[] } | undefined)?.units ?? []).some((u) => st.pieces[u]?.loc.kind === 'aboard')) bump('prcFire');
            check(st, events);
          },
        });
        expect(state.result, `${id} seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
      }
      expect((counts['move.board'] ?? 0) + (counts['move.ride'] ?? 0), JSON.stringify(counts)).toBeGreaterThan(0);
      expect(counts['pass.unload'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    },
    slow(300_000),
  );
});
