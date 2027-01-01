import { describe, expect, it } from 'vitest';
import { isSewerLoc, locOf } from '@asl/rules';
import { mulberry, playRandom, scenarioById } from '../../src';
import { turnBoundaryCheck, withoutOpp } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';

/*
 * Weighted random play of the Sewers test bed (ASLRB B8.1-B8.5, board 1): Sewer Movement is favoured over every other start
 * of a move, and advancing out of a sewer over every other advance, so stacks enter, wander, get lost, roll for emergence,
 * emerge and are attacked; every Player Turn boundary is checked clean and no broken unit ever stands in a sewer (B8.45).
 */
describe('Sewers in weighted random play', () => {
  it('asl-testbed-sewers: stacks use the sewers, emerge, and every Player Turn boundary is clean', () => {
    const scenario = scenarioById('asl-testbed-sewers')!;
    const counts: Record<string, number> = {};
    const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
    const weigh = withoutOpp((a, _legal, state, engine) => {
      if (a.type === 'move.doubleTime' || a.type === 'move.dash') return 0;
      if (a.type === 'sewer.move') return 60;
      if (a.type === 'sewer.dest') return 10;
      if (a.type === 'advance') {
        const first = state.pieces[(a['units'] as string[])[0]!];
        const from = first ? locOf(state, first) : null;
        return from && isSewerLoc(from) ? 80 : 3;
      }
      if (a.type === 'move.start') return 6;
      return a.type === 'endPhase' ? 4 : 1;
    });
    for (const seed of [1, 2]) {
      const check = turnBoundaryCheck(`asl-testbed-sewers seed ${seed}`);
      // Where the advancing units stood before the step.
      let wasIn = new Map<string, string | null>();
      const { state, steps } = playRandom(scenario, `sewers-${seed}`, {
        rand: mulberry(seed),
        maxSteps: 9000,
        pick: (legal, st, engine, rand) => {
          wasIn = new Map(Object.values(st.pieces).map((p) => [p.id, locOf(st, p)]));
          return weigh(legal, st, engine, rand);
        },
        onStep: (st, events, a) => {
          check(st, events);
          if (a.type === 'sewer.move') bump('sewer.move');
          for (const e of events) {
            if (e.type === 'asl.sewer.moved') bump((e.payload as { lost: boolean }).lost ? 'lost' : 'moved');
            if (e.type === 'asl.sewer.tc') bump('tc');
            if (e.type === 'asl.sewer.emergence') bump(`emergence:${String((e.payload as { result?: string }).result ?? 'none')}`);
          }
          if (a.type === 'advance') {
            const id = (a['units'] as string[])[0]!;
            const before = wasIn.get(id);
            if (before && isSewerLoc(before)) bump(isSewerLoc(locOf(st, st.pieces[id]!)) ? 'sewer CC advance' : 'emerged');
          }
          for (const p of Object.values(st.pieces)) {
            if (p.loc.kind === 'hex' && p.loc.sub === 'sewer' && (p.tags['broken'] === true || p.tags['berserk'] === true)) throw new Error(`${p.id} broken or berserk in a sewer`);
          }
        },
      });
      expect(state.result, `seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
    }
    expect(counts['moved'] ?? 0).toBeGreaterThan(0);
    expect(counts['emerged'] ?? 0).toBeGreaterThan(0);
    expect(Object.keys(counts).some((k) => k.startsWith('emergence:'))).toBe(true);
  }, slow(180_000));
});
