import { expect, it } from 'vitest';
import { ASL_TESTBED_SCENARIO, DEV_FIXTURES, fixtureActions, newGame, scenarioById } from '../src';
import { slow } from '../../../testing/slow';

/** How many files share the fixture builds (fixtures.part1..3.test.ts). */
export const FIXTURE_PARTS = 3;

/** The fixtures of every scenario but the TB1 test bed (whose own fixtures fixtures.test.ts loads one by one). */
const BUILT = DEV_FIXTURES.filter((f) => f.scenarioId !== ASL_TESTBED_SCENARIO.id).map((f) => f.id);

/** The fixtures of part `k` (0-based): every `FIXTURE_PARTS`th one, so each fixture is built in exactly one part. */
export const fixturesOfPart = (k: number) => BUILT.filter((_, i) => i % FIXTURE_PARTS === k);

/** A fresh game of the fixture's own scenario with its actions applied, as the dev UI does. */
function loadOn(id: string) {
  const fx = DEV_FIXTURES.find((f) => f.id === id)!;
  const g = newGame(scenarioById(fx.scenarioId)!, 'fixture-test');
  let state = g.state;
  for (const a of fixtureActions(g.engine, g.state, id)) state = g.engine.submit(state, a).state;
  return { engine: g.engine, state };
}

/** One test per fixture of part `k`, so each has its own time budget: a rules change that breaks a fixture fails here. */
export function fixtureBuilds(k: number): void {
  it.each(fixturesOfPart(k))('builds the %s fixture', (id) => {
    expect(() => loadOn(id)).not.toThrow();
  }, slow(60_000));
}
