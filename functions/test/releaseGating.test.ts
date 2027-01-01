import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALL_SCENARIOS, scenarioCatalog } from '@asl/content';
import { FULL_ASL_RELEASED } from '@asl/platform';
import { scenarioRuleset } from '@asl/rules';
import { fullAslOpen, prepareScenario, requireRuleset } from '../src/lib/scenarios';

const player = { uid: 'u', token: {} } as never;
const admin = { uid: 'a', token: { admin: true } } as never;

afterEach(() => vi.unstubAllEnvs());

describe('development-only scenarios', () => {
  const devOnly = ALL_SCENARIOS.filter((s) => s.devOnly);

  it('include every test bed and the unreleased demo', () => {
    const ids = devOnly.map((s) => s.id);
    expect(ids).toContain('asl-testbed');
    expect(ids).toContain('demo-pacific');
    for (const s of ALL_SCENARIOS.filter((x) => x.id.startsWith('asl-testbed'))) expect(s.devOnly, s.id).toBe(true);
  });

  it('are refused off the emulator', () => {
    vi.stubEnv('FUNCTIONS_EMULATOR', undefined);
    for (const s of devOnly) expect(() => prepareScenario(s.id, []), s.id).toThrow(/not playable yet/);
    expect(prepareScenario('sk-s7', []).scenario.id).toBe('sk-s7');
  });

  it('are played on the emulator', () => {
    vi.stubEnv('FUNCTIONS_EMULATOR', 'true');
    for (const id of ['asl-testbed', 'demo-pacific']) expect(prepareScenario(id, []).scenario.id).toBe(id);
  });
});

describe('the Full ASL release switch', () => {
  it('keeps Full ASL to the emulator and admins before release', () => {
    vi.stubEnv('FUNCTIONS_EMULATOR', undefined);
    expect(fullAslOpen(player, false)).toBe(false);
    expect(fullAslOpen(admin, false)).toBe(true);
    vi.stubEnv('FUNCTIONS_EMULATOR', 'true');
    expect(fullAslOpen(player, false)).toBe(true);
  });

  it('opens Full ASL to every player once released', () => {
    vi.stubEnv('FUNCTIONS_EMULATOR', undefined);
    expect(fullAslOpen(player, true)).toBe(true);
  });
});

describe('Full ASL in production', () => {
  const CLASSIC = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 't1', 't2', 't3', 't4', 't5', 't6'].map((c) => `asl-classic-${c}`);

  it('lists exactly the sixteen classic cards and lets any player start each one', () => {
    // A production build lists the catalogue without the development-only scenarios (`scenarioCatalog(false)`).
    const listed = scenarioCatalog(false).filter((s) => s.rulesetId === 'full-asl' && s.playable).map((s) => s.id);
    expect(listed.sort()).toEqual([...CLASSIC].sort());
    vi.stubEnv('FUNCTIONS_EMULATOR', undefined);
    for (const id of CLASSIC) {
      const { scenario } = prepareScenario(id, []);
      if (FULL_ASL_RELEASED) expect(requireRuleset(player, scenario, 'full-asl'), id).toBe('full-asl');
      else expect(() => requireRuleset(player, scenario, 'full-asl'), id).toThrow(/Full ASL is not open/);
    }
    // Every other Full ASL scenario is a development-only test bed, refused off the emulator.
    for (const s of ALL_SCENARIOS.filter((x) => scenarioRuleset(x) === 'full-asl' && !CLASSIC.includes(x.id))) {
      expect(s.devOnly, s.id).toBe(true);
      expect(() => prepareScenario(s.id, []), s.id).toThrow(/not playable yet/);
    }
  });
});
