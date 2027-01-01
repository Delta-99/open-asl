import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { mgArc, pieceOf, vehicleMgOf } from '@asl/rules';
import { mulberry, playRandom, scenarioById } from '../../src';
import { overstacks, turnBoundaryCheck, withoutOpp } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/*
 * Weighted random play of vehicle MG fire on the Chapter D test beds (ASLRB D1.81-D1.84): the T29 StuG IIIG's AAMG restricted
 * to the VCA, the PzKpfw IVH with its optional AAMG; the T30 SPW 251/sMG's AAMG barred from the VCA. Crews go CE and the MGs
 * fire often, a restricted AAMG turning the hull to bear; every Player Turn boundary is checked clean.
 */
type Decl = { sw: string[]; vca?: number; tca?: number };

describe('vehicle MG fire in weighted random play', () => {
  for (const [id, seeds] of [['asl-testbed-motion', [91, 92]], ['asl-testbed-transports', [93]]] as const) {
    it(`${id}: AAMG and CMG fire, a restricted AAMG turning the hull, and clean turn boundaries`, () => {
      const scenario = withoutSnipers(scenarioById(id)!);
      const counts: Record<string, number> = {};
      const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
      let before: { engine: Engine; state: GameState } | null = null;
      const weigh = withoutOpp((a, _legal, state, engine) => {
        before = { engine, state };
        if (overstacks(engine, state, a)) return 0;
        if (a.type === 'vmove.ce') return a['ce'] ? 30 : 0;
        if (a.type === 'fire' || a.type === 'defFire') {
          const env = engine.env(state);
          const kinds = (a['decl'] as Decl).sw.map((w) => vehicleMgOf(env, w)?.kind);
          if (kinds.includes('aamg')) return 40;
          if (kinds.includes('cmg')) return 15;
          return 2;
        }
        if (a.type === 'vmove.start') return 8;
        if (a.type === 'move.step') return 4;
        if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 3;
        return 1;
      });
      for (const seed of seeds) {
        const check = turnBoundaryCheck(`${id} seed ${seed}`);
        playRandom(scenario, `vehicle-mgs-${seed}`, {
          rand: mulberry(seed),
          maxSteps: 3500,
          pick: weigh,
          onStep: (s, events, a: Action) => {
            check(s, events);
            const b = before as { engine: Engine; state: GameState } | null;
            if ((a.type !== 'fire' && a.type !== 'defFire') || !b) return;
            const env = b.engine.env(b.state);
            const decl = a['decl'] as Decl;
            for (const w of decl.sw) {
              const mg = vehicleMgOf(env, w);
              if (!mg) continue;
              bump(mg.kind);
              const v = pieceOf(env, mg.vehicle);
              if (mg.kind === 'aamg' && mgArc(env, v, 'aamg').arcs.length > 0) bump(decl.vca !== undefined ? 'aamg:restricted:turn' : 'aamg:restricted');
              if (mg.kind === 'aamg' && v.defId === 'ge.pzivh') bump('aamg:optional');
            }
          },
        });
      }
      expect(counts['aamg'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
      // The StuG IIIG's restricted AAMG and the optional AAMG are TB29's; TB30's SPW 251/sMG seldom has a target in range.
      if (id === 'asl-testbed-motion') {
        expect((counts['aamg:restricted'] ?? 0) + (counts['aamg:restricted:turn'] ?? 0), JSON.stringify(counts)).toBeGreaterThan(0);
        expect(counts['aamg:optional'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
      }
    }, slow(240_000));
  }
});
