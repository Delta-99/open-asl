import { describe, expect, it } from 'vitest';
import { ALL_SCENARIOS, SCENARIO_CATALOG } from '../src';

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
});
