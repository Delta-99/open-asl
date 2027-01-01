import { describe, expect, it } from 'vitest';
import { ALL_SCENARIOS, COMMERCIAL_SCENARIOS, PRODUCTS, compareNumbers, productById, scenarioName, scenarioNumber, searchScenarios } from '../src';

describe('scenario catalogue', () => {
  it('gives every scenario a known product and a unique id and number within it', () => {
    const seen = new Set<string>();
    for (const s of ALL_SCENARIOS) {
      expect(productById(s.product), `${s.id} product`).toBeDefined();
      const key = `${s.product}/${scenarioNumber(s)}`;
      expect(seen.has(key), key).toBe(false);
      seen.add(key);
    }
    expect(new Set(ALL_SCENARIOS.map((s) => s.id)).size).toBe(ALL_SCENARIOS.length);
    expect(new Set(PRODUCTS.map((p) => p.id)).size).toBe(PRODUCTS.length);
  });

  it('orders card numbers naturally', () => {
    expect(['S10', 'S2', 'A1', 'S1', 'J45'].sort(compareNumbers)).toEqual(['A1', 'J45', 'S1', 'S2', 'S10']);
  });

  it('strips the card number from the title', () => {
    const s7 = ALL_SCENARIOS.find((s) => s.id === 'sk-s7')!;
    expect(scenarioNumber(s7)).toBe('S7');
    expect(scenarioName(s7)).toBe('Prelude to Festung Brest');
  });

  it('searches by number, place, designer, product and nation', () => {
    const ids = (q: Parameters<typeof searchScenarios>[0]) => searchScenarios(q).map((s) => s.id);
    const commercial = new Set(COMMERCIAL_SCENARIOS.map((s) => s.id));
    const free = (q: Parameters<typeof searchScenarios>[0]) => ids(q).filter((id) => !commercial.has(id));
    expect(ids({ text: 's7' })).toContain('sk-s7');
    expect(ids({ text: 'plouzane 1944' })).toEqual(['sk-s7']);
    expect(free({ text: 'closier' })).toEqual(['sk-s7']);
    expect(ids({ text: 'starter kit' })).toContain('sk-s7');
    expect(ids({ text: 'starter kit' })).not.toContain('demo-crossroads');
    expect(ids({ text: 'brest' })).toEqual(['sk-s7']);
    expect(ids({ text: 'stalingrad' })).toContain('sk-s18');
    expect(ids({ text: 'stalingrad' }).length).toBeGreaterThan(1);
    expect(free({ text: 'stalingrad', playableOnly: true })).toEqual(['sk-s18', 'sk-s35', 'asl-classic-a', 'asl-classic-b', 'asl-classic-c']);
    expect(ids({ text: 'german' })).toEqual(ALL_SCENARIOS.filter((s) => s.sides.some((x) => x.name === 'German')).map((s) => s.id));
    expect(ids({ text: 'german', product: 'demo' })).toEqual(['demo-crossroads', 'demo-gun-line', 'demo-armor', 'asl-testbed', 'asl-testbed-fire', 'asl-testbed-mines', 'asl-testbed-pillbox', 'asl-testbed-vehicles', 'asl-testbed-deploy', 'asl-testbed-movement', 'asl-testbed-shellholes', 'asl-testbed-stacking', 'asl-testbed-british', 'asl-testbed-morale', 'asl-testbed-cc', 'asl-testbed-prisoners', 'asl-testbed-hob', 'asl-testbed-integrity', 'asl-testbed-concealment', 'asl-testbed-search', 'asl-testbed-concealment-vehicles', 'asl-testbed-flame', 'asl-testbed-demolition', 'asl-testbed-demolition-wreck', 'asl-testbed-smoke', 'asl-testbed-russians', 'asl-testbed-radioless', 'asl-testbed-late-war', 'asl-testbed-victory', 'asl-testbed-ordnance', 'asl-testbed-artillery', 'asl-testbed-bombardment', 'asl-testbed-barrage', 'asl-testbed-night', 'asl-testbed-op-tank', 'asl-testbed-towing', 'asl-testbed-motion', 'asl-testbed-motion-dug-in', 'asl-testbed-motion-overrun', 'asl-testbed-motion-unbog', 'asl-testbed-transports', 'asl-testbed-transports-1943', 'asl-testbed-transports-1943-pax', 'asl-testbed-cycles', 'asl-testbed-transports-trailer', 'asl-testbed-cavalry', 'asl-testbed-cavalry-charge', 'asl-testbed-cavalry-german', 'asl-testbed-water', 'asl-testbed-water-cargo', 'asl-testbed-water-cargo-afv', 'asl-testbed-snow', 'asl-testbed-deep-snow', 'asl-testbed-deep-snow-cavalry', 'asl-testbed-deep-snow-wa', 'asl-testbed-mud', 'asl-testbed-extreme-winter', 'asl-testbed-night2', 'asl-testbed-convoy', 'asl-testbed-factory', 'asl-testbed-rubble-ssr', 'asl-testbed-upper-levels', 'asl-testbed-forts-ob', 'asl-testbed-sewers', 'asl-testbed-depressions', 'asl-testbed-cliffs']);
    expect(ids({ text: 'nothing matches this' })).toEqual([]);
  });
});

describe('scenarioFacts', () => {
  it('reads a card: sides by the VC, VC type and each side\'s special rules', async () => {
    const { scenarioById: byId, scenarioFacts: factsOf } = await import('../src/index');
    const f = factsOf(byId('sk-s35')!);
    expect(f.attacker.side).not.toBe(f.defender.side);
    expect(f.attacker.squads).toBeGreaterThan(0);
    expect(f.vcTypes).toEqual(['building']);
    expect(f.rules.find((r) => r.key === 'commissar')?.role).toBe('defender');
    expect(f.rules.find((r) => r.key === 'airSupport')?.role).toBe('attacker');
    expect([f.oba, f.night]).toEqual([false, false]);
  });
});
