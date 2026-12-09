import type { ScenarioDef } from '@asl/rules';

/**
 * `scenario` with no SAN on any side, so no side has a Sniper (ASLRB A14.01: Snipers belong to an OB with a SAN of 2 or
 * more). For a seeded test whose subject is another rule: its decisions and dice stay those it was written for. Tests of
 * the Sniper, and the random play that guards every turn boundary, keep the scenario's SAN.
 */
export function withoutSnipers(scenario: ScenarioDef): ScenarioDef {
  return { ...scenario, sides: scenario.sides.map(({ san: _san, ...side }) => side) };
}
