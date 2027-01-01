import { describe, expect, it } from 'vitest';
import { hasLos, isManholeHex, sewerDestinations, type ScenarioDef } from '@asl/rules';
import { applyBalance, newGame, scenarioById, staticsFor } from '../src';

/*
 * Sewers (ASLRB B8.1-B8.5) on board 1: 21 black-circle Manholes, plus every paved road hex where at least three hexsides
 * are crossed by a road (B8.1's examples: 1AA5 a black circle, 1Y9 a road junction).
 */
const scenario = scenarioById('asl-testbed-sewers')!;
const BLACK_CIRCLES = ['1AA5', '1E4', '1H5', '1K5', '1L7', '1N4', '1Q3', '1Q6', '1T2', '1T4', '1T7', '1U3', '1V2', '1W4', '1W5', '1X2', '1X4', '1Y3', '1Y5', '1Y7', '1Z7'];

describe('B8.1: board 1 Manholes', () => {
  it('the test bed is development data only and makes the sewers usable by SSR', () => {
    expect(scenario.devOnly).toBe(true);
    expect(scenario.ssr.map((s) => s.module)).toContain('sewers');
  });

  it('every black circle is a Manhole; so are the paved road junctions such as 1Y9 and 1D5, not a plain road hex', () => {
    const { engine, state } = newGame(scenario, 'sewers-1');
    const env = engine.env(state);
    const map = staticsFor(scenario).map;
    const circles = [...map.hexes()].filter((h) => h.features.includes('manhole')).map((h) => h.id).sort();
    expect(circles).toEqual([...BLACK_CIRCLES].sort());
    for (const h of [...BLACK_CIRCLES, '1Y9', '1D5']) expect(isManholeHex(env, h), h).toBe(true);
    // A paved road hex the road only passes through (two road hexsides) has none.
    const plainRoad = [...map.hexes()].find((h) => h.features.includes('road:paved') && map.neighbors(h.id).filter((n) => map.roadHexside!(h.id, n)).length === 2)!;
    expect(isManholeHex(env, plainRoad.id)).toBe(false);
    expect(env.query('hex.locations', { hex: '1Y9' }, ['1Y9'])).toContain('1Y9:sewer');
  });

  it('in play: a sewer sees only the sewers beside it, and reaches the Manholes within three hexes', () => {
    const { engine, state } = newGame(scenario, 'sewers-1');
    const env = engine.env(state);
    expect(hasLos(env, '1K5', '1K5:sewer')).toBe(false);
    expect(hasLos(env, '1W4:sewer', '1W5:sewer')).toBe(true);
    const from = sewerDestinations(env, '1K5', 'ru');
    expect(from).toContain('1L7:sewer');
    expect(from).toContain('1H5:sewer');
    expect(from).not.toContain('1Q6:sewer');
  });
});

describe('the classic cards\' balance: "Allow Sewer Movement by Russian units"', () => {
  it('an addSsr balance makes the sewers usable for the side it names, and the engine offers Sewer Movement', () => {
    const base: ScenarioDef = {
      ...scenario,
      ssr: [],
      balance: [{ side: 'ru', text: 'Allow Sewer Movement by Russian units.', changes: [{ op: 'addSsr', module: 'sewers', params: { sides: ['ru'] }, text: 'Sewer Movement by Russian units (B8.1).' }] }],
    };
    expect(staticsFor(base).scenario.ssr.length).toBe(0);
    const balanced = applyBalance(base, ['ru']);
    expect(balanced.ssr).toEqual([{ module: 'sewers', params: { sides: ['ru'] }, text: 'Sewer Movement by Russian units (B8.1).' }]);
    const { engine, state } = newGame(balanced, 'sewers-2');
    expect(engine.ruleset.actions.has('sewer.move')).toBe(true);
    expect(isManholeHex(engine.env(state), '1K5')).toBe(true);
    const unbalanced = newGame(applyBalance(base, []), 'sewers-3');
    expect(unbalanced.engine.ruleset.actions.has('sewer.move')).toBe(false);
  });
});
