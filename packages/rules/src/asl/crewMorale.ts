import type { QueryEnv, RuleModule, SideId } from '@asl/engine';
import { statics } from '../common/pieces';
import { vehicle } from '../sk3/status';
import { isUnarmedPiece } from './inherentDriver';

/*
 * "German inherent crews have a morale level of 9" (SSR): the Morale the Inherent crew of each of the side's vehicles checks
 * on (D5.1, D5.3) is `morale` instead of the counter's. A vehicle with only an Inherent Driver (D5.1: an unarmed vehicle)
 * has no crew and keeps its driver's. An Armor Leader's Morale still replaces the crew's (D3.42): the SSR sets the crew's
 * own, below that.
 */

export const CREW_MORALE_MODULE = 'crew-morale';
export interface CrewMoraleParams {
  side: SideId;
  morale: number;
  rule?: string;
}

const paramsOf = (env: QueryEnv): CrewMoraleParams[] =>
  statics(env)
    .scenario.ssr.filter((s) => s.module === CREW_MORALE_MODULE && s.params)
    .map((s) => s.params as unknown as CrewMoraleParams);

/** The Morale an SSR gives the Inherent crew of vehicle `id`, or null when none does. */
export function ssrCrewMorale(env: QueryEnv, id: string): number | null {
  const p = env.state.pieces[id];
  if (!p || !vehicle(env, p) || isUnarmedPiece(env, p)) return null;
  return paramsOf(env).find((q) => q.side === p.side)?.morale ?? null;
}

export const crewMoraleModule: RuleModule = {
  id: CREW_MORALE_MODULE,
  ref: 'SSR; ASLRB D5.1, D3.42',
  summary: 'An SSR sets the Morale of a side\'s Inherent crews.',
  requires: ['sk3.vehicles'],
  install(r) {
    r.contribute({
      id: 'asl.crewMorale.ssr',
      query: 'vehicle.crewMorale',
      ref: 'SSR',
      // After the counter's own Morale (Base layer), before an Armor Leader's (D3.42).
      layer: 50,
      apply: (v, { vehicle: id }, env) => ssrCrewMorale(env, id) ?? v,
    });
  },
};
