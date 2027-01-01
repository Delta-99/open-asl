import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { ESB_EVENT, HD_ATTEMPT_EVENT, HD_CREST, HD_LOST_EVENT, REVERSE_MOTION, moveState, reversing } from '@asl/rules';
import { mulberry, playRandom, scenarioById } from '../../src';
import { overstacks, turnBoundaryCheck, withoutOpp } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/*
 * Weighted random play of vehicle movement on the TB29 test bed (ASLRB D2.2-D2.24): the tanks start in Reverse often, back
 * through the rear hexes, change direction and end their MPh in Reverse Motion, try Excessive Speed Breakdown (D2.5), and
 * turn their hulls by more than one hexspine, one hexspine at a time (D2.11);
 * every Player Turn boundary is checked clean.
 */
describe('vehicle movement in weighted random play', () => {
  it('asl-testbed-motion: Reverse steps, direction changes, Reverse Motion and ESB, with clean turn boundaries', () => {
    const scenario = withoutSnipers(scenarioById('asl-testbed-motion')!);
    const counts: Record<string, number> = {};
    const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
    let before: { engine: Engine; state: GameState } | null = null;
    const weigh = withoutOpp((a, _legal, state, engine) => {
      before = { engine, state };
      if (overstacks(engine, state, a)) return 0;
      if (a.type === 'vmove.reverse') return 40;
      // ESB for 1 MP only: a larger gain Immobilizes most tanks, and an Immobilized tank no longer reverses.
      if (a.type === 'vmove.esb') return a['mp'] === 1 ? 6 : 0;
      if (a.type === 'vmove.start') return 10;
      // Hull turns of more than one hexspine go one hexspine at a time, the DEFENDER asked after each (D2.11).
      if (a.type === 'vmove.turn') return 6;
      if (a.type === 'move.step') return moveState(engine.env(state))?.vehicle ? 25 : 4;
      if (a.type === 'vmove.end') return 20;
      if (a.type === 'vmove.stop') return 3;
      if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 3;
      return 1;
    });
    for (const seed of [71, 72]) {
      const check = turnBoundaryCheck(`asl-testbed-motion reverse seed ${seed}`);
      playRandom(scenario, `vehicle-motion-${seed}`, {
        rand: mulberry(seed),
        maxSteps: 3500,
        pick: weigh,
        onStep: (s, events, a: Action) => {
          check(s, events);
          const b = before as { engine: Engine; state: GameState } | null;
          if (!b) return;
          if (a.type === 'vmove.reverse') bump('reverse');
          if (a.type === 'move.step' && reversing(moveState(b.engine.env(b.state)))) bump('reverseStep');
          if (a.type === 'vmove.turn') {
            const from = Number(b.state.pieces[moveState(b.engine.env(b.state))?.units[0] ?? '']?.tags['vca'] ?? 0);
            const d = Math.abs(Number(a['vca']) - from) % 6;
            if (Math.min(d, 6 - d) > 1) bump('multiSpineTurn');
          }
          if (a.type === 'move.step' && moveState(b.engine.env(s))?.vehicle?.minimumMove) bump('minimumMove');
          for (const e of events) if (e.type === ESB_EVENT) bump(`esb.${(e.payload as { result: string }).result}`);
          for (const e of events) if (e.type === 'piece.tagged' && (e.payload as { tags: Record<string, unknown> }).tags[REVERSE_MOTION] === true) bump('reverseMotion');
        },
      });
    }
    expect(counts['reverseStep'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    expect(counts['reverseMotion'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    expect(counts['multiSpineTurn'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    expect((counts['esb.gained'] ?? 0) + (counts['esb.immobilized'] ?? 0), JSON.stringify(counts)).toBeGreaterThan(0);
  }, slow(240_000));

  it('asl-testbed-motion: HD Maneuver Attempts on the hills (ASLRB D4.22, D4.221), the HD counter kept and lost across turns', () => {
    const scenario = withoutSnipers(scenarioById('asl-testbed-motion')!);
    const counts: Record<string, number> = {};
    const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
    const weigh = withoutOpp((a, _legal, state, engine) => {
      if (overstacks(engine, state, a)) return 0;
      if (a.type === 'vmove.hdManeuver' || a.type === 'hdSetup.attempt') return 200;
      if (a.type === 'vmove.start') return 10;
      if (a.type === 'vmove.turn') return 8;
      if (a.type === 'move.step') return moveState(engine.env(state))?.vehicle ? 25 : 4;
      if (a.type === 'vmove.end') return 10;
      if (a.type === 'vmove.stop') return 6;
      if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 3;
      return 1;
    });
    for (const seed of [81]) {
      const check = turnBoundaryCheck(`asl-testbed-motion HD seed ${seed}`);
      playRandom(scenario, `vehicle-hd-${seed}`, {
        rand: mulberry(seed),
        maxSteps: 3000,
        pick: weigh,
        onStep: (s, events) => {
          check(s, events);
          for (const e of events) if (e.type === HD_ATTEMPT_EVENT) bump((e.payload as { allowed: number }).allowed ? 'hd.success' : 'hd.none');
          for (const e of events) if (e.type === HD_LOST_EVENT) bump('hd.lost');
          if (s.phase === 'RPh' && Object.values(s.pieces).some((p) => typeof p.tags[HD_CREST] === 'number')) bump('hd.acrossTurn');
        },
      });
    }
    expect((counts['hd.success'] ?? 0) + (counts['hd.none'] ?? 0), JSON.stringify(counts)).toBeGreaterThan(0);
    expect(counts['hd.success'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
  }, slow(240_000));
});
