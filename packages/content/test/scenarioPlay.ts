import { expect, it } from 'vitest';
import { PLAYABLE_SCENARIOS, applyBalance, extensionOf, mulberry, newSk1Game, playRandom, sk1Ruleset } from '../src';
import { skLocationViolation, turnBoundaryCheck } from './randomPlayChecks';
import { slow } from '../../../testing/slow';

/** How many files share the per-scenario random play-throughs (scenarios.part1..4.test.ts). */
export const SCENARIO_PARTS = 4;

/**
 * The playable scenarios of part `k` (0-based): every `SCENARIO_PARTS`th one, so each part takes a like share of the
 * scenarios and every scenario is in exactly one part.
 */
export const scenariosOfPart = (k: number) => PLAYABLE_SCENARIOS.filter((_, i) => i % SCENARIO_PARTS === k);

/**
 * One test per playable scenario of part `k`: it builds, takes every balance option, and plays through at random to a
 * result, with every Player Turn boundary clean (every tag in TAG_LIFECYCLE, no `playerTurn` tag into the next turn).
 */
export function scenarioPlayThroughs(k: number): void {
  for (const s of scenariosOfPart(k)) {
    it(`${s.id}: builds, applies every balance option, and plays through at random`, () => {
      expect(() => sk1Ruleset(s)).not.toThrow();
      for (const b of s.balance ?? []) {
        if (b.unavailable) expect(() => applyBalance(s, [b.side]), `${s.id} unavailable balance ${b.side}`).toThrow();
        else expect(() => newSk1Game(applyBalance(s, [b.side]), 'x', { los: 'grid' }), `${s.id} balance ${b.side}`).not.toThrow();
      }
      const check = turnBoundaryCheck(s.id);
      const { state, steps } = playRandom(s, 'seed-7', { rand: mulberry(7), maxSteps: 6000, onStep: check });
      expect(state.result, `${s.id} reached no result in ${steps} steps`).not.toBeNull();
      const upper = extensionOf(s)?.upperLocationHexes?.(s) ?? [];
      if (s.ruleset !== 'full-asl') expect(skLocationViolation(state, upper)).toBeNull();
      expect(s.sides.map((x) => x.side)).toContain(state.result!.winner ?? s.sides[0]!.side);
    }, slow(60_000));
  }
}
