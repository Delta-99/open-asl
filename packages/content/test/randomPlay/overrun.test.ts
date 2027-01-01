import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import {
  CC_RF,
  MUST_REACT_EVENT,
  NO_FIRE,
  OVR_EXT,
  OVR_RESOLVED,
  OVR_USED,
  PREVENTION_EVENT,
  moveState,
  statics,
} from '@asl/rules';
import { mulberry, playRandom, scenarioById } from '../../src';
import { overstacks, turnBoundaryCheck, withoutOpp } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/*
 * Weighted random play of vehicular Overrun (ASLRB D7) on the Overrun test bed (TB29O: tanks, a halftrack and a flame tank
 * against Russians in foxholes, one hidden, and a 45L AT Gun) and the Transports test bed (T30: armored halftracks with
 * Passengers, Carriers and a Crocodile): Overruns declared with the entry and after it, OVR Prevention shots (C5.64), and
 * the Reaction window after each Overrun (D7.2-D7.23: CC Reaction Fire, Non-CC Reaction Fire, mandatory FPF Reaction Fire).
 * Each run starts from one of the beds' Overrun fixtures and plays on for a few Player Turns. At every Player Turn boundary the Overrun record is gone and no unit keeps an Overrun or Reaction Fire tag.
 */
const TAGS = [OVR_USED, NO_FIRE, CC_RF];

describe('vehicular Overrun in weighted random play', () => {
  it(
    'TB29O and TB30: Overruns, OVR Prevention and Reaction Fire, with clean turn boundaries',
    () => {
      const counts: Record<string, number> = {};
      const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
      let before: { engine: Engine; state: GameState } | null = null;
      const reactionWindow = (engine: Engine, state: GameState) =>
        (engine.currentDecision(state)?.data as { ovrReaction?: boolean } | undefined)
          ?.ovrReaction === true;
      // A vehicle with an enemy unit in a hex beside it: the one to start, so the runs reach Overruns.
      const besideEnemy = (engine: Engine, state: GameState, id: string) => {
        const v = state.pieces[id];
        if (v?.loc.kind !== 'hex') return false;
        const near = new Set([v.loc.hex, ...statics(engine.env(state)).map.neighbors(v.loc.hex)]);
        return Object.values(state.pieces).some(
          (p) => p.side !== v.side && p.loc.kind === 'hex' && near.has(p.loc.hex) && !p.tags['hip'],
        );
      };
      const weigh = withoutOpp((a, legal, state, engine) => {
        before = { engine, state };
        if (overstacks(engine, state, a)) return 0;
        const vehicleMoving = !!moveState(engine.env(state))?.vehicle;
        const window = reactionWindow(engine, state);
        if (a.type === 'move.step' && a['vovr']) return 600;
        if (a.type === 'vmove.ovr') return 600;
        if (a.type === 'ovr.prevent') return 80;
        if (a.type === 'reactionFire') return 60;
        if ((a.type === 'defFire' || a.type === 'defFire.ordnance') && window) return 60;
        // Outside the Reaction window the DEFENDER mostly lets the vehicles come on.
        if (a.type === 'defPass') return window ? 1 : 40;
        if (a.type === 'vmove.start')
          return besideEnemy(engine, state, a['vehicle'] as string) ? 40 : 2;
        // A plain entry where an Overrun could be made instead is rare.
        if (
          a.type === 'move.step' &&
          legal.some((x) => x.type === 'move.step' && x['to'] === a['to'] && x['vovr'])
        )
          return 2;
        if (vehicleMoving && a.type === 'move.step') return 15;
        if (vehicleMoving && a.type === 'vmove.turn') return 5;
        // A started vehicle mostly moves on rather than stopping or ending its move where it is.
        if (vehicleMoving && (a.type === 'vmove.stop' || a.type === 'vmove.end')) return 3;
        // No vehicle begins its MPh Stopped or in Reverse (neither may Overrun), no crew leaves its vehicle, and no one drops a
        // "?" or lays Smoke of its own accord.
        if (
          [
            'vmove.esb',
            'vmove.ce',
            'vmove.begin',
            'vmove.reverse',
            'vehicle.abandon',
            'conceal.drop',
            'move.smoke',
          ].includes(a.type)
        )
          return 0;
        if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 3;
        return 1;
      });
      // Each run starts from an Overrun fixture (a tank or carrier beside its target, the bed's other units where it set them up)
      // with dice of its own, and plays on for a few Player Turns.
      const runs: [string, number, string][] = [
        ['asl-testbed-motion-overrun', 31, 'ovr-open'],
        ['asl-testbed-motion-overrun', 32, 'ovr-woods-ex'],
        ['asl-testbed-motion-overrun', 33, 'ovr-final-fire'],
        ['asl-testbed-motion-overrun', 34, 'ovr-final-fire'],
        ['asl-testbed-motion-overrun', 39, 'ovr-final-fire'],
        ['asl-testbed-motion-overrun', 35, 'ovr-prevention'],
        ['asl-testbed-motion-overrun', 40, 'ovr-prevention'],
        ['asl-testbed-transports', 36, 'ovr-halftrack'],
      ];
      for (const [id, seed, fixture] of runs) {
        const scenario = withoutSnipers(scenarioById(id)!);
        const check = turnBoundaryCheck(`${id} ${fixture} seed ${seed}`);
        let turn = '';
        let last: Action | null = null;
        // Setup takes the engine's default placement: the Overrun runs play from where the beds put their units.
        const pick: typeof weigh = (legal, state, engine, rand) =>
          (last = legal[0]?.type === 'setup.place' ? legal[0] : weigh(legal, state, engine, rand));
        try {
          playRandom(scenario, 'fixture-test', {
            rand: mulberry(seed),
            maxSteps: 250,
            fixture,
            reseed: `ovr-${seed}`,
            pick,
            onStep: (s, events, a: Action) => {
              check(s, events);
              const b = before as { engine: Engine; state: GameState } | null;
              for (const e of events) {
                if (e.type === OVR_RESOLVED) bump('ovrResolved');
                if (e.type === PREVENTION_EVENT) bump('prevention');
                if (e.type === MUST_REACT_EVENT) bump('mustReact');
              }
              if (a.type === 'reactionFire') bump('ccRf');
              if (
                (a.type === 'defFire' || a.type === 'defFire.ordnance') &&
                b &&
                reactionWindow(b.engine, b.state)
              )
                bump('nonCcRf');
              // A new Player Turn: no Overrun pending, no Overrun or Reaction Fire tag left (D7.13, D7.2).
              const now = `${s.turn}:${s.attacker}`;
              if (now !== turn) {
                turn = now;
                expect(s.ext[OVR_EXT] ?? null, `${id} ${now}`).toBeNull();
                for (const p of Object.values(s.pieces))
                  for (const t of TAGS)
                    expect(p.tags[t], `${id} ${now} ${p.id} ${t}`).toBeUndefined();
              }
            },
          });
        } catch (e) {
          throw new Error(
            `${id} ${fixture} seed ${seed} after ${JSON.stringify(last)}: ${String(e)}`,
          );
        }
      }
      const all = JSON.stringify(counts);
      expect(counts['ovrResolved'] ?? 0, all).toBeGreaterThanOrEqual(3);
      expect(counts['prevention'] ?? 0, all).toBeGreaterThan(0);
      expect(counts['ccRf'] ?? 0, all).toBeGreaterThan(0);
      expect(counts['nonCcRf'] ?? 0, all).toBeGreaterThan(0);
      expect(counts['mustReact'] ?? 0, all).toBeGreaterThan(0);
    },
    slow(900_000),
  );
});
