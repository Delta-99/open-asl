import { describe, expect, it } from 'vitest';
import { ALL_SCENARIOS, ASL_SCENARIOS, FULL_SCENARIO_CATALOG, SCENARIO_CATALOG, listedScenario, scenarioCatalog, serviceScenarios } from '../src';

describe('scenario atlas catalogue', () => {
  it('gives every historical scenario one reviewed pin', () => {
    const historical = ALL_SCENARIOS.filter((scenario) => scenario.place && !scenario.devOnly);
    expect(SCENARIO_CATALOG).toHaveLength(historical.length);
    expect(new Set(SCENARIO_CATALOG.map((scenario) => scenario.id)).size).toBe(historical.length);
  });

  it('builds useful search facets', () => {
    const plouzane = SCENARIO_CATALOG.find((scenario) => scenario.id === 'sk-s7')!;
    expect(plouzane.place).toContain('Plouzane');
    expect(plouzane.nations).toEqual(expect.arrayContaining(['am', 'ge']));
    expect(plouzane.unitCount).toBeGreaterThan(0);
    expect(plouzane.dateISO).toBe('1944-08-26');
  });

  it('lists a nation for its troops, not for equipment a side borrows', () => {
    const nations = (id: string) => SCENARIO_CATALOG.find((scenario) => scenario.id === id)?.nations;
    // Free French fighting with American SW: French (British counters), not American.
    for (const id of ['lma-6', 'lma-7', 'lma-8']) {
      expect(nations(id), id).toBeDefined();
      expect(nations(id), id).not.toContain('am');
    }
    for (const s of ALL_SCENARIOS.filter((x) => x.place && !x.devOnly && x.sides.some((side) => side.nationality === 'am'))) {
      expect(nations(s.id), s.id).toContain('am');
    }
  });

  it('lists the development-only scenarios against the emulators and never in production', () => {
    // Every test bed is development-only, whichever module adds it.
    expect(ASL_SCENARIOS.length).toBeGreaterThan(0);
    for (const s of ALL_SCENARIOS.filter((x) => x.id.startsWith('asl-testbed'))) expect(s.devOnly, s.id).toBe(true);
    expect(SCENARIO_CATALOG.some((s) => s.devOnly)).toBe(false);
    expect(scenarioCatalog(false)).toBe(SCENARIO_CATALOG);
    expect(scenarioCatalog(true)).toBe(FULL_SCENARIO_CATALOG);
    const local = scenarioCatalog(true).map((s) => s.id);
    expect(local).toContain('asl-testbed');
    expect(local).toContain('sk-s7');
    expect(scenarioCatalog(false).map((s) => s.id)).not.toContain('asl-testbed');
    expect(scenarioCatalog(false).map((s) => s.id)).toContain('sk-s7');
    const bed = ALL_SCENARIOS.find((s) => s.id === 'asl-testbed')!;
    expect([listedScenario(bed, true), listedScenario(bed, false)]).toEqual([true, false]);
    const sk = ALL_SCENARIOS.find((s) => s.id === 'sk-s7')!;
    expect([listedScenario(sk, true), listedScenario(sk, false)]).toEqual([true, true]);
    // The service decorations count no development-only scenario, on the emulators or off them.
    expect(serviceScenarios().some((s) => s.devOnly)).toBe(false);
  });
});
