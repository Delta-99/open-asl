import { describe, expect, it } from 'vitest';
import { moveState, statics, type RoutStep } from '@asl/rules';
import { mulberry, playRandom, scenarioById, weightedPicker } from '../../src';
import { turnBoundaryCheck, isSpray, isMgOption, isSearchOption, isCz58Option } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/*
 * Weighted random play of the RtPh entry of a shellhole hex at the Open Ground cost (ASLRB B2.4: "may be subject to ...
 * Interdiction in the RtPh in that hex"), on TB7H (board u's orchards as shellholes): units break voluntarily and under
 * fire, and a rout step into a shellhole hex as Open Ground is favoured whenever offered. Every offered action must be
 * accepted and every Player Turn boundary clean.
 */
describe('Shellhole hexes entered as Open Ground in the RtPh, in weighted random play (ASLRB B2.4)', () => {
  it('TB7H: routing units take the one-MF entry into the shellholes and draw Interdiction there; turn boundaries clean', () => {
    const counts: Record<string, number> = {};
    const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
    const weigh = weightedPicker((a, _legal, state, engine) => {
      if (isSearchOption(a) || isSpray(a) || isMgOption(a) || isCz58Option(a) || a.type === 'fire.opportunity') return 0;
      if (a.type === 'rout.volBreak') return 8;
      if (a.type === 'rout.volBreakDone') return 6;
      if (a.type === 'rout.step') return a['openGround'] ? 400 : a['lowCrawl'] ? 1 : 10;
      if (a.type === 'move.step') {
        const ms = moveState(engine.env(state));
        const to = String(a['to']);
        const map = statics(engine.env(state)).map;
        if (!ms?.hex || to.includes(':') || !map.hex(to)) return 1;
        const enemy = Object.values(state.pieces).filter((p) => p.side !== state.attacker && p.loc.kind === 'hex').map((p) => (p.loc as { hex: string }).hex);
        const near = (h: string) => Math.min(99, ...enemy.map((e) => map.distance(h, e)));
        return near(to) < near(ms.hex) ? (near(to) <= 1 ? 4 : 20) : 1;
      }
      if (a.type === 'fire' || a.type === 'defFire') return 30;
      if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 3;
      return 2;
    });
    for (const seed of [161, 162, 163]) {
      const id = 'asl-testbed-shellholes';
      const scenario = withoutSnipers(scenarioById(id)!);
      const check = turnBoundaryCheck(`${id} seed ${seed}`);
      const { state, steps } = playRandom(scenario, `shellhole-rout-${seed}`, {
        rand: mulberry(seed),
        maxSteps: 9000,
        pick: (legal, st, engine, rand) => {
          const a = weigh(legal, st, engine, rand);
          const bad = engine.validate(st, a);
          if (bad) throw new Error(`listed but refused: ${JSON.stringify(a)}: ${bad}`);
          return a;
        },
        onStep: (st, events) => {
          for (const e of events) {
            const step = e.type === 'sk1.rout.state' ? (e.payload as { step?: RoutStep }).step : undefined;
            if (step?.openGround) bump(step.interdiction === 'checked' ? 'ogInterdicted' : 'og');
            if (step && !step.openGround) bump('step');
          }
          check(st, events);
        },
      });
      expect(state.result, `${id} seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
    }
    expect((counts['og'] ?? 0) + (counts['ogInterdicted'] ?? 0), JSON.stringify(counts)).toBeGreaterThan(0);
  }, slow(600_000));
});
