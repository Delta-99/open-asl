import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { VBM, VBM_STEP_EVENT, hexOfLoc, moveState, vbmOf } from '@asl/rules';
import { mulberry, playRandom, scenarioById } from '../../src';
import { overstacks, turnBoundaryCheck, withoutOpp } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/*
 * Weighted random play of Vehicular Bypass Movement on the TB29 test bed (ASLRB D2.3-D2.34): the tanks Bypass the woods
 * and buildings of boards v and u, change their VCA at the CAFP and go on, end their MPh in Bypass and drive out of it in
 * the next Player Turn, and fire at and from vehicles in Bypass (D2.32-D2.37: to and from the CAFP, the Bypass TCA); every
 * Player Turn boundary is checked clean.
 */
describe('Vehicular Bypass in weighted random play', () => {
  it('asl-testbed-motion: VBM steps, CAFP VCA changes, stationary Bypass into the next Player Turn, with clean turn boundaries', () => {
    const scenario = withoutSnipers(scenarioById('asl-testbed-motion')!);
    const counts: Record<string, number> = {};
    const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
    let before: { engine: Engine; state: GameState } | null = null;
    const inBypass = (engine: Engine, state: GameState) => {
      const ms = moveState(engine.env(state));
      const p = ms?.vehicle ? state.pieces[ms.units[0]!] : undefined;
      return !!vbmOf(state, p);
    };
    // Whether an ordnance shot is fired by, or at, a vehicle in Bypass.
    const bypassShot = (state: GameState, a: Action): 'from' | 'at' | null => {
      if (a.type !== 'fire.ordnance') return null;
      const shot = a['shot'] as { weapon: string; target: string };
      const w = state.pieces[shot.weapon];
      const firer = w?.loc.kind === 'held' ? state.pieces[w.loc.by] : w;
      if (vbmOf(state, firer)) return 'from';
      const hex = hexOfLoc(shot.target);
      return Object.values(state.pieces).some((p) => vbmOf(state, p)?.hex === hex && !p.tags['wreck']) ? 'at' : null;
    };
    const weigh = withoutOpp((a, _legal, state, engine) => {
      before = { engine, state };
      if (overstacks(engine, state, a)) return 0;
      if (a.type === 'vmove.start') return 10;
      if (a.type === 'move.step' && a['bypass'] && moveState(engine.env(state))?.vehicle) return 120;
      if (a.type === 'vmove.turn') return inBypass(engine, state) ? 40 : 4;
      if (a.type === 'move.step') return moveState(engine.env(state))?.vehicle ? 15 : 4;
      if (a.type === 'vmove.stop') return inBypass(engine, state) ? 30 : 3;
      // Ending the move in Bypass carries the position into the next Player Turn (D2.34).
      if (a.type === 'vmove.end') return inBypass(engine, state) ? 80 : 20;
      if (a.type === 'vmove.reverse') return 4;
      if (a.type === 'vmove.esb') return 0;
      if (a.type === 'fire.ordnance') return bypassShot(state, a) ? 200 : 2;
      if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 3;
      return 1;
    });
    for (const seed of [89, 90]) {
      const check = turnBoundaryCheck(`asl-testbed-motion vbm seed ${seed}`);
      const heldAt = new Map<string, number>();
      playRandom(scenario, `vbm-${seed}`, {
        rand: mulberry(seed),
        maxSteps: 3000,
        pick: weigh,
        onStep: (s, events, a: Action) => {
          check(s, events);
          const b = before as { engine: Engine; state: GameState } | null;
          for (const e of events) if (e.type === VBM_STEP_EVENT) bump('vbmStep');
          if (b && a.type === 'vmove.turn' && inBypass(b.engine, b.state)) bump('cafpTurn');
          const shot = b ? bypassShot(b.state, a) : null;
          if (shot) bump(shot === 'from' ? 'fireFromBypass' : 'fireAtBypass');
          // A vehicle still in Bypass at a later Player Turn than the one it went there in: stationary Bypass carried over.
          for (const p of Object.values(s.pieces)) {
            if (typeof p.tags[VBM] !== 'string') continue;
            const t = s.turn * 2 + (s.attacker === s.sides[0] ? 0 : 1);
            const since = heldAt.get(p.id);
            if (since === undefined) heldAt.set(p.id, t);
            else if (since < t) bump('heldOver');
            // The tag stands only on a vehicle in the hex it names (a wreck keeps it there too).
            expect(vbmOf(s, p), `${p.id} ${String(p.tags[VBM])}`).not.toBeNull();
          }
          for (const id of [...heldAt.keys()]) if (typeof s.pieces[id]?.tags[VBM] !== 'string') heldAt.delete(id);
        },
      });
    }
    expect(counts['vbmStep'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    expect(counts['cafpTurn'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    expect(counts['heldOver'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    expect((counts['fireFromBypass'] ?? 0) + (counts['fireAtBypass'] ?? 0), JSON.stringify(counts)).toBeGreaterThan(0);
  }, slow(240_000));
});
