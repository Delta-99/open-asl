import { describe, expect, it } from 'vitest';
import type { Action } from '@asl/engine';
import { ARMORED_ASSAULTED, moveState } from '@asl/rules';
import { mulberry, playRandom, scenarioById } from '../../src';
import { overstacks, turnBoundaryCheck, withoutOpp } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/*
 * Weighted random play of Armored Assault (ASLRB D9.31) and woods Trail Breaks (B13.421) on the TB29 test bed: Infantry
 * beneath their AFV move with it often, stop or split off on the way, and the tanks drive through board u's woods,
 * leaving Trail Breaks (Infantry are drawn to friendly AFV hexes so they begin a later MPh beneath one); every Player Turn boundary is checked clean (the `armoredAssaulted` tag gone when the next
 * Player Turn begins).
 */
describe('Armored Assault and woods Trail Breaks in weighted random play', () => {
  it('asl-testbed-motion: Infantry move with their AFV, stop and split off, tanks break trails through woods, with clean turn boundaries', () => {
    const scenario = withoutSnipers(scenarioById('asl-testbed-motion')!);
    const counts: Record<string, number> = {};
    const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
    const weigh = withoutOpp((a, _legal, state, engine) => {
      if (overstacks(engine, state, a)) return 0;
      // A platoon member's Infantry move with it through the platoon's move (D14.333).
      if (a.type === 'move.armoredAssault' || (a.type === 'platoon.move' && a['aa'])) return 60;
      if (a.type === 'move.armoredAssault.leave') return 4;
      if (a.type === 'vmove.start') return 4;
      if (a.type === 'move.step') {
        const ms = moveState(engine.env(state));
        if (ms?.vehicle) return 25;
        // Infantry join a friendly vehicle's hex, to begin a later MPh beneath it.
        const to = a['to'] as string | { hex: string };
        const hex = typeof to === 'string' ? to : to?.hex;
        const side = ms ? state.pieces[ms.units[0] ?? '']?.side : undefined;
        return Object.values(state.pieces).some((p) => p.side === side && p.loc.kind === 'hex' && p.loc.hex === hex && p.tags['vca'] !== undefined) ? 60 : 4;
      }
      if (a.type === 'vmove.end') return 12;
      if (a.type === 'vmove.stop') return 3;
      // Prep Fire is rare, so the AFVs often begin their MPh free to Armored Assault (D9.31).
      if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : state.phase === 'PFPh' ? 200 : 3;
      return 1;
    });
    for (const seed of [81, 82]) {
      const check = turnBoundaryCheck(`asl-testbed-motion armored assault seed ${seed}`);
      playRandom(scenario, `terrain-assault-${seed}`, {
        rand: mulberry(seed),
        maxSteps: 3000,
        pick: weigh,
        onStep: (s, events, a: Action) => {
          check(s, events);
          if (a.type === 'move.armoredAssault' || (a.type === 'platoon.move' && a['aa'])) bump('armoredAssault');
          if (a.type === 'move.armoredAssault.leave') bump(a['wait'] ? 'split' : 'stop');
          for (const e of events) {
            if (e.type === 'asl.woodsTb.made') bump('woodsTb');
            if (e.type === 'piece.tagged' && (e.payload as { tags: Record<string, unknown> }).tags[ARMORED_ASSAULTED] !== undefined) bump('tagged');
          }
        },
      });
    }
    expect(counts['armoredAssault'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
  }, slow(240_000));
});
