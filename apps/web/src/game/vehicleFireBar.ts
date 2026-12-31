import type { Piece, PieceId, QueryEnv } from '@asl/engine';
import type { FireMode } from '@asl/rules';
import { vehicle, vehicleCrewFireRefusal, vehicleMgOf, vehicleWeaponAfphBar } from '@asl/rules';

/*
 * Why a vehicle's own fire entries on the wheel (its MA and SA shots, "Fire MGs", "Fire one MG", its MA's IFE with the MGs,
 * its FT, an AAMG fired at a vehicle) are greyed whatever the target: the refusals the engine gives for every target.
 * - A Stunned, Shocked, broken or absent crew fires nothing (SK4 7.10; ASLRB D5.341, D5.4).
 * - Full ASL: a vehicle whose Passengers/Riders fired Bounding First Fire wears the Bounding Fire counter and fires nothing in
 *   its AFPh (ASLRB D3.3), the refusal `fire.illegal` and `ordnance.illegal` give for its weapons; and whatever
 *   `vehicle.weaponsBarred` says (a DD tank with screens erect, D16.12; after an Overrun, D7.13).
 */

/** Why vehicle `v` fires none of its own weapons in `mode`, whatever the target, or null. */
export const vehicleOwnFireBar = (env: QueryEnv, v: Piece, mode: FireMode): string | null =>
  vehicleCrewFireRefusal(v) ?? vehicleWeaponAfphBar(env, v.id, mode) ?? env.query('vehicle.weaponsBarred', { vehicle: v.id }, null);

/** Why weapon `w` (a vehicle itself firing its MA, or a weapon a vehicle holds) may not fire in `mode` whatever the target, or null; null for any other weapon. */
export const vehicleWeaponFireBar = (env: QueryEnv, w: Piece, mode: FireMode): string | null => {
  const owner = vehicle(env, w) ? w.id : vehicleMgOf(env, w.id)?.vehicle;
  return vehicleWeaponAfphBar(env, w.id, mode) ?? (owner ? env.query('vehicle.weaponsBarred', { vehicle: owner }, null) : null);
};

/**
 * Why a stack's plain "Fire" (`ids`, the pieces it picks) may not fire in `mode` whatever the target, when every piece is a
 * vehicle or one of its weapons: the vehicle's own refusal (`vehicleOwnFireBar`), else null.
 */
export function vehicleStackFireBar(env: QueryEnv, ids: PieceId[], mode: FireMode): string | null {
  if (!ids.length) return null;
  const vehicles = new Set<PieceId>();
  for (const id of ids) {
    const p = env.state.pieces[id];
    const v = p && vehicle(env, p) ? p.id : vehicleMgOf(env, id)?.vehicle;
    if (!v) return null;
    vehicles.add(v);
  }
  let why: string | null = null;
  for (const v of vehicles) {
    why = vehicleOwnFireBar(env, env.state.pieces[v]!, mode);
    if (!why) return null;
  }
  return why;
}
