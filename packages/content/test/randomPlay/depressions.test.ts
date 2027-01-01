import { describe, expect, it } from 'vitest';
import { CROSS_BOG_EVENT, CROSS_EVENT, hexOfLoc, isBeneathLoc, locOf, moveState, statics } from '@asl/rules';
import { mulberry, playRandom, scenarioById } from '../../src';
import { overstacks, turnBoundaryCheck, withoutOpp } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/** Board 5's gully, its bridges, and board 22's stream. */
const DEPRESSION = new Set(['gully', 'stream']);

/*
 * Weighted random play of the Depressions test bed (ASLRB A6.3, B6, B19, B20; boards 5 and 22): steps into a gully or
 * stream hex, beneath or onto a bridge, are favoured over every other step, so Infantry wade the deep stream (CX), vehicles
 * climb out of it (the uphill crossing, its Bog DR, Underbelly Hits), drive beneath the bridges, and units fight from IN the
 * Depression; every Player Turn boundary is checked clean.
 */
describe('Gullies, streams and bridges in weighted random play', () => {
  it('asl-testbed-depressions: units enter and leave the gully and stream, cross the bridges, with clean turn boundaries', () => {
    const scenario = withoutSnipers(scenarioById('asl-testbed-depressions')!);
    const counts: Record<string, number> = {};
    const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
    let map: ReturnType<typeof statics>['map'] | undefined;
    const weigh = withoutOpp((a, _legal, state, engine) => {
      map ??= statics(engine.env(state)).map;
      if (overstacks(engine, state, a)) return 0;
      if (a.type === 'move.doubleTime' || a.type === 'move.dash') return 0;
      if (a.type === 'move.step') {
        const to = a['to'] as string;
        if (isBeneathLoc(to)) return 60;
        const into = (h: string) => !!map?.hex(h.split(':')[0]!)?.features.some((f) => DEPRESSION.has(f) || f.startsWith('bridge:'));
        const ms = moveState(engine.env(state));
        // A vehicle IN the Depression climbs out (the crossing under test); elsewhere every step drifts toward it.
        if (ms?.vehicle && ms.hex && into(ms.hex) && !into(to)) return 80;
        return into(to) ? 40 : ms?.vehicle ? 10 : 6;
      }
      if (a.type === 'vmove.start') return 60;
      if (a.type === 'move.start') return 8;
      // Fire is rare, so units live to move and the vehicles drive.
      if (a.type === 'fire' || a.type === 'fire.ordnance' || a.type === 'defFire' || a.type === 'defFire.ordnance') return 0.3;
      if (a.type === 'endPhase') return state.phase === 'MPh' ? 0.5 : 4;
      return 1;
    });
    for (const seed of [11, 12]) {
      const check = turnBoundaryCheck(`asl-testbed-depressions seed ${seed}`);
      const { state, steps } = playRandom(scenario, `depressions-${seed}`, {
        rand: mulberry(seed),
        maxSteps: 6000,
        pick: weigh,
        onStep: (st, events, a) => {
          if (a.type === 'vmove.start') bump('vstart');
          check(st, events);
          for (const e of events) {
            if (e.type === CROSS_EVENT && (e.payload as { kind: string }).kind === 'depression') bump('climb');
            if (e.type === CROSS_BOG_EVENT && (e.payload as { kind: string }).kind === 'depression') bump('bog');
            if (e.type === 'piece.tagged' && (e.payload as { tags: Record<string, unknown> }).tags['cx'] === true) bump('cx');
          }
          for (const p of Object.values(st.pieces)) {
            const l = locOf(st, p);
            if (l && isBeneathLoc(l)) bump(p.tags['vca'] !== undefined ? 'vehicleBeneath' : 'beneath');
            if (l && p.tags['vca'] !== undefined && map?.hex(hexOfLoc(l))?.features.some((f) => DEPRESSION.has(f))) bump('vehicleIn');
          }
        },
      });
      expect(state.result, `seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
    }
    expect(counts['climb'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    expect(counts['cx'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    expect(counts['beneath'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    // Vehicles drive beneath the bridges along the gully and stream (B6.4).
    expect(counts['vehicleBeneath'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
  }, slow(300_000));
});
