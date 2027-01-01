import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { aslConcealmentModules, aslCoreModules, pendingRouts, piecesModule, redactState, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';
import { testFire } from './helpers';

/*
 * What a router's owner is told about a rout he must make (A10.5) when the enemy that forces it lies beneath the top
 * counter of a stack he may not inspect (A12.16: out of the LOS of all his Good Order ground units). The rules still
 * judge the rout by every Known enemy unit, so the unit must rout; the must-rout list and the reason the phase may not
 * end name no unit or weapon beneath the top counter. Twins differ only in what lies beneath the 9-1.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, testFire];
const TOP: PieceSpec = { id: 'L1', def: 'ru.L91', side: 'ru', hex: 'zK5', tags: { onTop: 1 } };
/** The broken German in Open Ground, three hexes from the stack: in the Normal Range of either squad beneath the 9-1. */
const ROUTER: PieceSpec = { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK2', tags: { broken: true, dm: true } };
const TWINS: Record<string, [PieceSpec[], PieceSpec[]]> = {
  'a 4-4-7 with a LMG, or a 4-5-8 and a second leader': [
    [TOP, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK5' }, { id: 'rl', def: 'ru.LMG', side: 'ru', heldBy: 'r1' }],
    [TOP, { id: 'x1', def: 'ru.458', side: 'ru', hex: 'zK5' }, { id: 'x2', def: 'ru.L81', side: 'ru', hex: 'zK5' }],
  ],
};
const bed = (ru: PieceSpec[], extra: PieceSpec[] = []) => {
  const g = makeEngine({
    board: 'z',
    scenario: { firstSide: 'ge', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] },
    modules: ASL,
    startPhase: 'RtPh',
    terrain: { zH1: { terrain: 'woods' }, zH2: { terrain: 'woods' } },
    pieces: [...ru, ROUTER, ...extra],
    seed: 'twins',
  });
  let s = g.state;
  while (g.engine.currentDecision(s)?.kind === 'volBreak') s = act(g.engine, s, { type: 'rout.volBreakDone' }).state;
  return { engine: g.engine, state: s };
};
/** What the German is told: the must-rout list and the reason the phase may not end, judged on `s` (whole or his view). */
const told = (engine: Engine, s: GameState) => JSON.stringify({ routs: pendingRouts(engine.env(s)), blocked: engine.env(s).query('phase.endBlocked', {}, null) });

describe('A must-rout forced by an enemy the router may not inspect names no unit beneath the top counter (A10.5, A12.16)', () => {
  for (const [name, [a, b]] of Object.entries(TWINS)) {
    it(`${name}: the German's unit must rout in both, and he is told the same in both, from the whole position and from his view`, () => {
      const A = bed(a);
      const B = bed(b);
      expect(A.engine.currentDecision(A.state)?.owner).toBe('ge');
      for (const t of [A, B]) {
        const r = pendingRouts(t.engine.env(t.state)).find((x) => x.unit === 'g1')!;
        expect(r.must).toBe(true);
        expect(r.reason).toEqual({ kind: 'unseen' });
        expect(t.engine.env(t.state).query('phase.endBlocked', {}, null)).toMatch(/must rout/);
      }
      expect(told(A.engine, A.state)).toBe(told(B.engine, B.state));
      expect(told(A.engine, redactState(A.engine, A.state, 'ge'))).toBe(told(B.engine, redactState(B.engine, B.state, 'ge')));
      expect(told(A.engine, redactState(A.engine, A.state, 'ge'))).toBe(told(A.engine, A.state));
    });
  }

  it('with a Good Order German in the LOS of the stack he may inspect it, and the reason names the squad that forces the rout', () => {
    const { engine, state } = bed(TWINS['a 4-4-7 with a LMG, or a 4-5-8 and a second leader']![0], [{ id: 'g2', def: 'ge.467', side: 'ge', hex: 'zA10' }]);
    const r = pendingRouts(engine.env(state)).find((x) => x.unit === 'g1')!;
    expect(r.must).toBe(true);
    expect(r.reason).toMatchObject({ kind: 'openGround', hex: 'zK5' });
    expect(['r1', 'L1']).toContain(r.reason!.enemy);
  });
});
