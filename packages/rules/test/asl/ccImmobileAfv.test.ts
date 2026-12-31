import { describe, expect, it } from 'vitest';
import { aslCoreModules } from '../../src';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { RU_VS_GE, makeEngine } from '../fixtures';

/*
 * ASLRB A11.61: "Any Immobile AFV is subject to a -1 CC DRM" (once, whatever immobilizes it). A Stunned or Shocked AFV is
 * A11.51's case: -1 "vs any vehicle without inherent manned functioning (e.g., Shock, stun ...) MG armament", not a second
 * -1 for being immobile. The Starter Kit keeps its own reading. A Russian squad attacks a PzKpfw IVF2 in yM5.
 */
const SK = [...sk2CoreModules, ...sk3CoreModules];
const ASL = [...SK, ...aslCoreModules];
const drm = (full: boolean, tags: Record<string, string | boolean>) => {
  const { engine, state } = makeEngine({
    pieces: [
      { id: 'b', def: 'ru.447', side: 'ru', hex: 'yM5', tags: { advancedInto: 'yM5' } },
      { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yM5', tags: { vca: 3, ca: 3, ...tags } },
    ],
    scenario: RU_VS_GE,
    extra: full ? ASL : SK,
    startPhase: 'CCPh',
  });
  const res = engine.env(state).explain('cc.drm', { hex: 'yM5', attackers: ['b'], targets: ['pz'], side: 'ru' }, 0);
  return { value: res.value, labels: res.trace.filter((t) => !t.suppressedBy && t.before !== t.after && t.label).map((t) => t.label as string) };
};

describe('ASLRB A11.61, A11.51: CC vs an Immobile AFV', () => {
  it('an immobilized AFV: -1 in full ASL as in the Starter Kit', () => {
    expect(drm(true, { immob: true }).labels).toContain('-1 vs immobile AFV');
    expect(drm(false, { immob: true }).labels).toContain('-1 vs immobile AFV');
  });

  it('a bogged and immobilized AFV: still only -1 for it', () => {
    expect(drm(true, { immob: true, bog: 'fresh' }).labels.filter((l) => /immobile/.test(l))).toHaveLength(1);
  });

  it('a Stunned (mobile) AFV in full ASL: the -1 without a manned MG, no immobile -1', () => {
    const r = drm(true, { stun: 'fresh' });
    expect(r.labels).not.toContain('-1 vs immobile AFV');
    expect(r.labels).toContain('-1 vs vehicle without a usable MG');
  });
});
