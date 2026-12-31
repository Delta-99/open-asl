import type { Piece, QueryEnv } from '@asl/engine';
import { REMOVED_FROM, statics, type VehicleDef } from '@asl/rules';
import { ruleCite } from './ruleCites';

/*
 * The rule a vehicle's Disabled counter comes from, for its card line, where the card can tell: a weapon Removed as a SW
 * (ASLRB D6.631), whose SW still names the vehicle and weapon, or the BMG a Churchill Crocodile leaves Disabled on
 * disconnecting its trailer (British Vehicle Note 38). A Disabled counter from a crew leaving (D5.41) or scrounging (D10.5)
 * has no cite here: the card says Scrounged apart.
 */

/** The cite for weapon `key` ('MA', 'BMG', 'AAMG2' ...) of vehicle `v` being Disabled, or null when the card cannot tell. */
export function disabledCite(env: QueryEnv, v: Piece, key: string): string | null {
  const removed = Object.values(env.state.pieces).some((w) => {
    const from = w.tags[REMOVED_FROM];
    if (typeof from !== 'string') return false;
    const r = JSON.parse(from) as { vehicle: string; weapon: string };
    return r.vehicle === v.id && r.weapon === key;
  });
  if (removed) return ruleCite('disabledRemoval', true);
  const trailer = Object.values(statics(env).counters).some((d) => (d as VehicleDef).trailerOff?.defId === v.defId && ((d as VehicleDef).trailerOff!.disabled as string[]).includes(key));
  return trailer ? ruleCite('disabledTrailer', true) : null;
}
