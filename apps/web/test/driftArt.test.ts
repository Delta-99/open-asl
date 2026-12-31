import { describe, expect, it } from 'vitest';
import { aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, type ScenarioDef } from '@asl/rules';
import { ASL_TESTBED_DEEP_SNOW_SCENARIO, ASL_TESTBED_DEEP_SNOW_WA_SCENARIO } from '@asl/content';
import { makeEngine } from '../../../packages/rules/test/fixtures';
import { driftArt, driftMarker } from '../src/game/driftArt';

/*
 * The Drift overlays (ASLRB E3.751: "A Drift affects only one hexside of its hex"): VASL's DriftO1–6, 1 on the north hexside
 * and on clockwise, centred on the Drift counter's hex.
 */
const env = (scenario: ScenarioDef) => {
  const ssr = scenario.ssr.filter((r) => r.module === 'drifts');
  const { engine, state } = makeEngine({
    board: 'x',
    scenario: { firstSide: 'ru', sides: scenario.sides, ssr } as unknown as Partial<ScenarioDef>,
    modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
    pieces: [],
  });
  return engine.env(state);
};

describe('Drift art', () => {
  it('the art by hexside: north 1, north-east 2, south-east 3, south 4, south-west 5, north-west 6', () => {
    expect([4, 5, 0, 1, 2, 3].map(driftMarker)).toEqual(['DriftO1', 'DriftO2', 'DriftO3', 'DriftO4', 'DriftO5', 'DriftO6']);
  });

  it('the deep-snow bed\'s two Drifts are drawn on their south hexsides; the Wall Advantage bed\'s third on CC4\'s east side', () => {
    expect(driftArt(env(ASL_TESTBED_DEEP_SNOW_SCENARIO))).toEqual([
      { hex: 'xCC4', k: 1, marker: 'DriftO4' },
      { hex: 'xFF5', k: 1, marker: 'DriftO4' },
    ]);
    const wa = driftArt(env(ASL_TESTBED_DEEP_SNOW_WA_SCENARIO));
    expect(wa).toHaveLength(3);
    expect(wa[2]!.hex).toBe('xCC4');
    expect(['DriftO2', 'DriftO3']).toContain(wa[2]!.marker);
  });
});
