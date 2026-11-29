import { describe, expect, it } from 'vitest';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { RU_VS_GE, makeEngine } from '../../../packages/rules/test/fixtures';
import { caChangeFor, spineToward } from '../src/game/ordnance';

/*
 * A cave is a Location of its hex (ASLRB G11), and a shot at a unit in it names that Location ("yK2:cave"). The Covered
 * Arc a Gun must turn to before it fires depends only on the hex the target is in, so a Location id counts as its hex
 * rather than failing the map's hex lookup.
 */
describe('Covered Arc change toward a target named by its Location', () => {
  // A German 75L AT Gun in yK5 held by its crew, Covered Arc pointing north (spine 0).
  const { engine, state } = makeEngine({
    scenario: { ...RU_VS_GE, firstSide: 'ru' },
    extra: sk2CoreModules,
    startPhase: 'PFPh',
    pieces: [
      { id: 'c', def: 'ge.228c', side: 'ge', hex: 'yK5' },
      { id: 'gun', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 0 } },
    ],
  });
  const env = engine.env(state);

  it('a target south of the arc: the same turn for the cave Location as for its hex', () => {
    const turn = caChangeFor(env, 'gun', 'yK8');
    expect(turn).not.toBeNull();
    expect(caChangeFor(env, 'gun', 'yK8:cave')).toBe(turn);
    expect(spineToward(env, 'yK5', 'yK8:cave')).toBe(spineToward(env, 'yK5', 'yK8'));
  });

  it('a target already in the arc: no turn, for the Location as for its hex', () => {
    expect(caChangeFor(env, 'gun', 'yK2')).toBeNull();
    expect(caChangeFor(env, 'gun', 'yK2:cave')).toBeNull();
  });
});
