import { describe, expect, it } from 'vitest';
import { aslConcealmentModules, aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, vehicleMgUnavailable } from '@asl/rules';
import { RU_VS_GE, makeEngine } from '../../../packages/rules/test/fixtures';
import { fireSelectable } from '../src/game/fireSelection';

/*
 * A Restricted Slow Traverse turret (ASLRB D1.321): while its crew is CE the T-34 M43 fires neither its MA nor its CMG. The
 * wheel's MG entries come from these: `fireSelectable` picks only the MGs that may fire, and an MG barred whatever the target
 * shows greyed with `vehicleMgUnavailable`'s reason.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const bed = (ce: boolean) => {
  const { engine, state } = makeEngine({
    board: 'u',
    scenario: RU_VS_GE,
    modules: ASL,
    startPhase: 'PFPh',
    pieces: [
      { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'uQ7', tags: { vca: 0, ca: 0, ...(ce ? { ce: true } : {}) } },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' },
    ],
  });
  const env = engine.env(state);
  return { env, picked: fireSelectable(env, [state.pieces['t']!], { firstFire: false, phase: 'PFPh' }) };
};

describe('D1.321: the CMG of a CE Restricted Slow Traverse turret on the wheel', () => {
  it('CE: the CMG is left out of the vehicle\'s MG fire and greyed with the RST reason; the BMG still fires', () => {
    const { env, picked } = bed(true);
    expect(picked).not.toContain('t.cmg');
    expect(picked).toContain('t.bmg');
    expect(vehicleMgUnavailable(env, 't.cmg')).toMatch(/Restricted Slow Traverse/);
  });

  it('Buttoned Up: both MGs fire, nothing greyed', () => {
    const { env, picked } = bed(false);
    expect(picked).toEqual(expect.arrayContaining(['t.bmg', 't.cmg']));
    expect(vehicleMgUnavailable(env, 't.cmg')).toBeNull();
  });
});
