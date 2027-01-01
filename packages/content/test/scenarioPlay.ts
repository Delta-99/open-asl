import { expect, it } from 'vitest';
import type { ScenarioDef } from '@asl/rules';
import { PLAYABLE_SCENARIOS, applyBalance, extensionOf, mulberry, newSk1Game, playRandom, sk1Ruleset } from '../src';
import { skLocationViolation, turnBoundaryCheck } from './randomPlayChecks';
import { slow } from '../../../testing/slow';

/** How many files share the random play-throughs of the scenarios other than the classic cards (scenarios.part1..4.test.ts). */
export const SCENARIO_PARTS = 4;

/**
 * The playable scenarios of part `k` (0-based): every `SCENARIO_PARTS`th one, so each part takes a like share of the
 * scenarios and every scenario is in exactly one part.
 */
export const scenariosOfPart = (k: number) => PLAYABLE_SCENARIOS.filter((_, i) => i % SCENARIO_PARTS === k);

/**
 * The classic cards' play-throughs take minutes each (their full-ASL OBs and 6-14 turns), several times any other
 * scenario's, so they get files of their own (scenarios.part5..7.test.ts) instead of a share of parts 1-4.
 */
export const CLASSIC_PARTS = 3;
const isClassic = (s: ScenarioDef) => s.product === 'asl-classic';
/**
 * Seconds one seeded play-through of a classic card took (seed 7, 6000 steps, on one core); a card not listed counts 60.
 * They split the cards so the files take about as long as each other.
 */
const CLASSIC_PLAY_SECONDS: Record<string, number> = {
  'asl-classic-c': 100,
  'asl-classic-j': 95,
  'asl-classic-e': 85,
  'asl-classic-b': 75,
  'asl-classic-i': 55,
  'asl-classic-g': 40,
  'asl-classic-f': 25,
  'asl-classic-h': 15,
  'asl-classic-a': 15,
  'asl-classic-d': 10,
  'asl-classic-t3': 10,
  'asl-classic-t4': 10,
  'asl-classic-t5': 10,
  'asl-classic-t6': 10,
  'asl-classic-t1': 5,
  'asl-classic-t2': 5,
};
/** The classic cards of each classic part: the longest first, each to the part with the least time so far. */
function classicParts(): ScenarioDef[][] {
  const cost = (s: ScenarioDef) => CLASSIC_PLAY_SECONDS[s.id] ?? 60;
  const parts = Array.from({ length: CLASSIC_PARTS }, () => ({ seconds: 0, scenarios: [] as ScenarioDef[] }));
  const cards = PLAYABLE_SCENARIOS.filter(isClassic).sort((a, b) => cost(b) - cost(a) || (a.id < b.id ? -1 : 1));
  for (const s of cards) {
    const part = parts.reduce((m, p) => (p.seconds < m.seconds ? p : m));
    part.seconds += cost(s);
    part.scenarios.push(s);
  }
  return parts.map((p) => p.scenarios);
}
/**
 * The play-throughs of file `k` (0-based): parts 0-3 the other playable scenarios, every `SCENARIO_PARTS`th one; parts
 * 4 on the classic cards. Every playable scenario is in exactly one.
 */
export const playThroughsOfPart = (k: number): ScenarioDef[] =>
  k < SCENARIO_PARTS ? PLAYABLE_SCENARIOS.filter((s) => !isClassic(s)).filter((_, i) => i % SCENARIO_PARTS === k) : (classicParts()[k - SCENARIO_PARTS] ?? []);

/**
 * One test per scenario of play-through file `k` (`playThroughsOfPart`): it builds, takes every balance option, and plays through at random to a
 * result, with every Player Turn boundary clean (every tag in TAG_LIFECYCLE, no `playerTurn` tag into the next turn).
 */
export function scenarioPlayThroughs(k: number): void {
  for (const s of playThroughsOfPart(k)) {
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
    // A classic card's play-through may run past the local hang guard on a busy machine: three times its measured time.
    }, slow(Math.max(60_000, 3_000 * (CLASSIC_PLAY_SECONDS[s.id] ?? 0))));
  }
}
