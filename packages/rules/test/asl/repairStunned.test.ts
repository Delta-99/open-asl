import { describe, expect, it } from 'vitest';
import { aslCoreModules } from '../../src';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { repairIllegal } from '../../src/sk3/vehicleStatus';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * ASLRB D3.7: a malfunctioned vehicle weapon may be repaired "by any inherent crew that is not shocked or stunned". SK4 7.2
 * bars only a Shocked (or UK) vehicle, and the Starter Kit keeps that.
 */
const SK = [...sk2CoreModules, ...sk3CoreModules];
const ASL = [...SK, ...aslCoreModules];
const game = (full: boolean, stun: string) => {
  const pieces: PieceSpec[] = [{ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yM5', tags: { vca: 0, ca: 0, stun } }];
  const { engine, state } = makeEngine({ pieces, scenario: { ...RU_VS_GE, firstSide: 'ge' }, extra: full ? ASL : SK, startPhase: 'RPh', dice: Array(40).fill(1) });
  const s = { ...state, pieces: { ...state.pieces, 'pz.cmg': { ...state.pieces['pz.cmg']!, tags: { ...state.pieces['pz.cmg']!.tags, malf: true } } } };
  return { engine, s };
};

describe('ASLRB D3.7: no repair by a Stunned crew', () => {
  it('full ASL: a Stunned tank may not repair its CMG', () => {
    const { engine, s } = game(true, 'fresh');
    expect(repairIllegal(engine.env(s), 'pz', 'pz.cmg', 'ge')).toMatch(/Stunned crew cannot repair/);
    expect(engine.legalActions(s, 'ge').some((a) => JSON.stringify(a).includes('pz.cmg') && /repair/i.test(a.type))).toBe(false);
  });

  it('full ASL: with the Stun gone to its +1 the crew repairs, and the CMG is fixed on a dr of 1', () => {
    const { engine, s } = game(true, 'plus1');
    expect(repairIllegal(engine.env(s), 'pz', 'pz.cmg', 'ge')).toBeNull();
    const a = engine.legalActions(s, 'ge').find((x) => JSON.stringify(x).includes('pz.cmg') && /repair/i.test(x.type))!;
    expect(a).toBeDefined();
    expect(act(engine, s, a).state.pieces['pz.cmg']!.tags['malf']).toBeUndefined();
  });

  it('the Starter Kit keeps SK4 7.2: a Stunned crew repairs', () => {
    const { engine, s } = game(false, 'fresh');
    expect(repairIllegal(engine.env(s), 'pz', 'pz.cmg', 'ge')).toBeNull();
  });
});
