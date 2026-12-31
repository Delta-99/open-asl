import { describe, expect, it } from 'vitest';
import { aslCoreModules } from '../../../packages/rules/src/asl';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../../packages/rules/src/sk3';
import { RU_VS_GE, makeEngine } from '../../../packages/rules/test/fixtures';
import { describeEvents } from '../src/game/describe';

/*
 * A smoke dispenser's line gives its DRM item by item (SK4 7.5; ASLRB D13.3, D13.32), so the "+4" after the DR reads as the
 * BU +1, the sM fired while moving +2 and the Case A +1 that make it.
 */
describe('smoke dispenser log', () => {
  const { engine, state } = makeEngine({ scenario: RU_VS_GE, extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules], startPhase: 'MPh', pieces: [{ id: 't', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }] });
  const env = engine.env(state);

  it('lists each modifier of the DR', () => {
    const [line] = describeEvents(env, [
      { seq: 1, type: 'sk3.vehicle.smoke', payload: { vehicle: 't', kind: 'sM', n: 8, dr: [3, 4], drm: 4, placed: true, hex: 'yM6', caChange: { spines: 1, drm: 1 }, drms: { bu: 1, moving: 2, caseA: 1 } } },
    ] as never);
    expect(line!.text).toMatch(/\+4 .*\(\+1 BU, \+2 moving, \+1 Case A, turret turned 1 hexspine\(s\)\)$/);
  });

  it('an event recorded before the items were kept still reads with its Case A alone', () => {
    const [line] = describeEvents(env, [{ seq: 1, type: 'sk3.vehicle.smoke', payload: { vehicle: 't', kind: 'sM', n: 8, dr: [3, 4], drm: 1, placed: false, caChange: { spines: 1, drm: 1 } } }] as never);
    expect(line!.text).not.toMatch(/BU|moving/);
  });
});
