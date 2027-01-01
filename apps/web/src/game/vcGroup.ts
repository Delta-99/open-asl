import type { Piece, QueryEnv } from '@asl/engine';
import { mmc, smc, victoryLeaves, type Statics, type VictoryCondition } from '@asl/rules';

/**
 * The victory-condition group a unit counts for, by the scenario force it was created with, when the victory conditions
 * name groups of forces ("a unit of each company in the same building": Easy Company or Item Company). Null for any other
 * unit or scenario. The card lists the forces openly, so either side may see it.
 */
export function vcGroupOf(env: QueryEnv, p: Piece): string | null {
  const scenario = (env.statics as Statics).scenario;
  const force = scenario.forces[p.tags['force'] as number]?.id;
  // Only the MMC and SMC the condition counts (`buildingWithForces`), not their weapons.
  if (!force || !(mmc(env, p) || smc(env, p))) return null;
  for (const vc of victoryLeaves(scenario)) {
    if (vc.kind !== 'forcesInBuilding' || vc.side !== p.side) continue;
    const g = (vc as Extract<VictoryCondition, { kind: 'forcesInBuilding' }>).groups.find((x) => x.forces.includes(force));
    if (g) return g.label;
  }
  return null;
}
