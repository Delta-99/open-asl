import type { Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { hexOf, statics, swHeldBy } from '../common/pieces';
import { T, firedMarker } from '../sk1/status';
import { smokeDispenser, vehicle } from '../sk3/status';
import { prcOf } from './passengers';
import { smokeIllegalIn } from './winterGround';

/*
 * Vehicular smoke dispensers, what full ASL says beyond the Starter Kit's SK4 7.5 (the shared rules are
 * `sk3/vehicleMove.ts`'s):
 * - D13.2 "and the AFV/PRC has not yet fired (including Bounding or Defensive First Fire) any weapon during that Player
 *   Turn": a Passenger or Rider aboard that has fired this Player Turn (its own FP or a SW: a fire marker, or the SW fired
 *   that it no longer holds) bars the dispenser, in either player's MPh (`vehicle.smokeIllegal`). The vehicle's own fire
 *   is the shared rule's.
 * - D13.1 "An AFV is equipped with such only if the reverse side of its counter contains the appropriate abbreviation":
 *   a counter that lists two (the Cromwell IV, Churchill VII and Churchill Crocodile: British Vehicle Note Z "has both a sD
 *   and a sM") may use either, one attempt per Player Turn in all (D13.2 "An AFV may attempt to dispense smoke once per
 *   Player Turn"): `vehicle.smokeDispensers` lists each one at the scenario date; the Starter Kit keeps the first.
 */

/** Whether `p` (a Passenger or Rider) has fired any weapon this Player Turn: a fire marker on it or on a SW it holds, or a SW it fired. */
function prcHasFired(env: QueryEnv, p: Piece): boolean {
  if (firedMarker(p) || p.tags[T.firedSw] !== undefined || p.tags[T.firedSwAs] !== undefined) return true;
  return swHeldBy(env.state, p.id).some((w) => firedMarker(w));
}

/** Why `vehicleId`'s PRC keep it from dispensing smoke (D13.2), or null. */
export function prcSmokeBar(env: QueryEnv, vehicleId: PieceId): string | null {
  return prcOf(env, vehicleId).some((u) => prcHasFired(env, u)) ? 'Its Passengers/Riders have fired this Player Turn (ASLRB D13.2)' : null;
}

/** Every smoke dispenser the counter lists that it has at the scenario date (D13.1). */
export function allSmokeDispensers(env: QueryEnv, vehicleId: PieceId): { kind: 'sD' | 'sM' | 'sP' | 'sN'; n: number }[] {
  const p = env.state.pieces[vehicleId];
  const d = p && vehicle(env, p);
  if (!d) return [];
  // Each listed dispenser on its own, so a dated one is read at the scenario date as `smokeDispenser` reads the first.
  return (d.smoke ?? []).flatMap((s) => {
    const one = smokeDispenser(env, { ...d, smoke: [s] });
    return one ? [one] : [];
  });
}

/** Why no SMOKE may go into `vehicleId`'s own hex (A24.1, E3.734), or null. */
function ownHexSmokeIllegal(env: QueryEnv, vehicleId: PieceId): string | null {
  const p = env.state.pieces[vehicleId];
  const at = p ? hexOf(env.state, p) : null;
  return at && statics(env).map.hex(at) ? smokeIllegalIn(env, at, at) : null;
}

export const aslVehicleSmokeModule: RuleModule = {
  id: 'asl.vehicleSmoke',
  requires: [],
  install(r) {
    r.contribute({ id: 'asl.vehicleSmoke.prcFired', query: 'vehicle.smokeIllegal', ref: 'ASLRB D13.2', apply: (v, { vehicle: id }, env) => v ?? prcSmokeBar(env, id) });
    // A24.1, E3.734: no SMOKE in a Water Obstacle, nor in Mud/Deep Snow outside a building. The dispensers and the smoke
    // grenades (`asl/vehicleSmokeGrenades.ts`) both ask this seam; a vehicle outside a building in Mud or Deep Snow thereby
    // fires no Smoke Mortar either (sM cannot fire from inside a building, SK4 7.5).
    r.contribute({ id: 'asl.vehicleSmoke.ground', query: 'vehicle.smokeIllegal', ref: 'ASLRB A24.1, E3.734', apply: (v, { vehicle: id }, env) => v ?? ownHexSmokeIllegal(env, id) });
    // A24.1, E3.734: nor may a Smoke Mortar fire its SMOKE into such a hex.
    r.contribute({ id: 'asl.vehicleSmoke.smTarget', query: 'vehicle.smTargetIllegal', ref: 'ASLRB A24.1, E3.734', apply: (v, { from, target }, env) => v ?? smokeIllegalIn(env, target, from) });
    r.contribute({ id: 'asl.vehicleSmoke.dispensers', query: 'vehicle.smokeDispensers', ref: 'ASLRB D13.1', apply: (_v, { vehicle: id }, env) => allSmokeDispensers(env, id) });
  },
};
