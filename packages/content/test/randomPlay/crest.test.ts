import { describe, expect, it } from 'vitest';
import { CREST_DROP_EVENT, crestDirOf, inCrest, locOf } from '@asl/rules';
import { mulberry, playRandom, scenarioById } from '../../src';
import { overstacks, turnBoundaryCheck, withoutOpp } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/*
 * Weighted random play of Crest status (ASLRB B20.9-B20.96) on the Depressions test bed (boards 5 and 22): steps and
 * advances into Crest status are favoured over every other move, so Infantry claim it from outside and from IN the
 * Depression, leave it, fight from it (Area Fire, the entrenchment TEM), break there and drop INTO the Depression in the
 * RtPh or in Melee; every Player Turn boundary is checked clean.
 */
describe('Crest status in weighted random play', () => {
  it('asl-testbed-depressions: units claim and leave Crest status, with clean turn boundaries', () => {
    const scenario = withoutSnipers(scenarioById('asl-testbed-depressions')!);
    const counts: Record<string, number> = {};
    const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
    const weigh = withoutOpp((a, _legal, state, engine) => {
      if (overstacks(engine, state, a)) return 0;
      if (a.type === 'move.doubleTime' || a.type === 'move.dash') return 0;
      if (a.type === 'move.step') {
        const to = a['to'] as string;
        if (crestDirOf(to) !== null) return 80;
        const here = Object.values(state.pieces).find((p) => inCrest(p) && p.side === state.attacker);
        return here ? 4 : 10;
      }
      if (a.type === 'advance') return crestDirOf(a['to'] as string) !== null ? 60 : 3;
      if (a.type === 'move.start') return 8;
      if (a.type === 'fire' || a.type === 'defFire') return 2;
      if (a.type === 'fire.ordnance' || a.type === 'defFire.ordnance') return 0.5;
      if (a.type === 'endPhase') return state.phase === 'MPh' ? 0.5 : 4;
      return 1;
    });
    for (const seed of [21, 22]) {
      const check = turnBoundaryCheck(`asl-testbed-depressions crest seed ${seed}`);
      const { state, steps } = playRandom(scenario, `crest-${seed}`, {
        rand: mulberry(seed),
        maxSteps: 6000,
        pick: weigh,
        onStep: (st, events, a) => {
          check(st, events);
          if (a.type === 'move.step' && crestDirOf(a['to'] as string) !== null) bump('claimMove');
          if (a.type === 'advance' && crestDirOf(a['to'] as string) !== null) bump('claimAdvance');
          for (const e of events) if (e.type === CREST_DROP_EVENT) bump(`drop:${(e.payload as { why: string }).why}`);
          for (const p of Object.values(st.pieces)) {
            const l = locOf(st, p);
            if (l && crestDirOf(l) !== null && p.tags['fire'] !== undefined) bump('firedFromCrest');
          }
        },
      });
      expect(state.result, `seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
    }
    expect(counts['claimMove'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    expect(counts['claimAdvance'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    // Broken in Crest status, a unit leaves it INTO the Depression in its RtPh (B20.96).
    expect(counts['drop:broken'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
  }, slow(300_000));
});
