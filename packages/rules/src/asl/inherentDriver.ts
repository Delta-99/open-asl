import type { Piece, QueryEnv, RuleModule } from '@asl/engine';
import { swHeldBy } from '../common/pieces';
import type { VehicleDef } from '../common/statics';
import { pieceOf } from '../sk1/status';
import { vehicle, vehicleMgDefId } from '../sk3/status';

/*
 * The Inherent crew and the Inherent Driver (ASLRB D5.1).
 *
 * - "All armed vehicles are manned by an Inherent crew which is not represented by a crew counter until it leaves the
 *   vehicle." "All unarmed vehicles are manned only by an Inherent Driver who never leaves the vehicle and is never treated
 *   as a crew": `vehicle.hasInherentCrew` is false for an unarmed vehicle, so it takes no Immobilization TC (D5.5), puts no
 *   crew beneath its wreck (D5.6: its cs# is its Passengers' alone), cannot be Abandoned (D5.41) nor turned into a wreck
 *   by its crew (Q&A [K33] to D5.411: "only vehicles that can have an Inherent crew"), and offers a Sniper no crew target
 *   (A14.33). Unarmed is read from the counter, not the weapons it has left: a vehicle stripped of its armament keeps no
 *   Driver unless a Vehicle Note says so (Q&A [K33] to D5.1 & D6.631), so a halftrack whose MG was Removed still has its
 *   crew. A wagon or sledge has a Driver too (D12 gives it no crew; A26.212 EX: "an unarmed truck or a Wagon/Sledge one
 *   point (no crew)"). Motorcycles keep their own rules (D15).
 * - An optional MA (British Vehicle Note I, the M5(a): "The vehicle, if armed, has an Inherent crew and thus has a CS#
 *   instead of a cs#"): the counter without it is unarmed, with a Driver and a cs#; one whose scenario OB gives it the MA
 *   (D1.84; its MA MG piece, `optionalMgDefs`) is armed, with a crew and a CS#. Armed is read from the setup, as for any
 *   counter: Removing the MA (D6.631) leaves a Disabled MG piece on it, and the crew that came with it.
 *   `isUnarmedPiece` gives the answer for a vehicle on the map; `isUnarmedVehicle` that for its counter alone.
 * - "While inside an AFV, the crew checks morale with a Morale Level equal to that of its nationality's best unbroken elite
 *   Infantry MMC; Inherent crews of unarmored vehicles take MC with a Morale Level equal to that crew nationality's best
 *   unbroken 1st Line Infantry. [EXC: Armor Leaders (3.42) & Inexperienced Crews (3.45).]" The counter's `crewMorale` is
 *   the elite figure; an armed unarmored vehicle's crew takes its nationality's 1st Line squad Morale instead (German
 *   4-6-7, Russian 4-4-7, British 4-5-7: 7; American 6-6-6, Italian 3-4-6: 6), applied first so an Armor Leader's or an
 *   Inexperienced Crew's Morale still replaces it. A Partially Armored AFV is no unarmored vehicle (D1.22).
 */

/** The optional MA a vehicle's Listing gives it (British Vehicle Note I), or null: its MA MG kind. */
export const optionalMaMg = (d: VehicleDef): 'bmg' | 'cmg' | 'aamg' | null => (d.maMg && d.optionalArmament?.some((o) => o.ma) ? d.maMg.mg : null);

/**
 * Whether a vehicle counter carries no armament at all: no MA, no MG of any mount, no FT, no SA, nothing removable or
 * carried. An optional MA, and what Removing it gives, is no armament of the counter's own (`isUnarmedPiece`).
 */
export const noArmament = (d: VehicleDef): boolean => {
  const opt = !!optionalMaMg(d);
  return (
    !d.ma &&
    (!d.maMg || opt) &&
    !d.ft &&
    !d.saGun &&
    !d.sa &&
    (!d.removableArmament || opt) &&
    !d.carriedSw?.length &&
    !Object.values(d.mg ?? {}).some((x) => typeof x === 'number' && x > 0)
  );
};

/** Whether vehicle `p` was set up with its optional MA (British Vehicle Note I): it holds that MG piece, Disabled or not. */
export function hasOptionalMa(env: QueryEnv, p: Piece, d: VehicleDef): boolean {
  const mg = optionalMaMg(d);
  return !!mg && swHeldBy(env.state, p.id).some((w) => w.defId === vehicleMgDefId(d.id, mg));
}

/** Whether vehicle `p` is unarmed (D5.1): its counter is, and it was not set up with an optional MA. */
export function isUnarmedPiece(env: QueryEnv, p: Piece): boolean {
  const d = vehicle(env, p);
  return !!d && isUnarmedVehicle(d) && !hasOptionalMa(env, p, d);
}

/** An unarmed vehicle (D5.1): no armament (a wagon or sledge among them, A26.212 EX), and no motorcycle (whose Riders D15 governs). */
export const isUnarmedVehicle = (d: VehicleDef): boolean => noArmament(d) && d.vehicleClass !== 'MC' && !d.motorcycle;

/** The Morale of each nationality's best 1st Line Infantry squad (D5.1: the crew of an unarmored vehicle). */
const FIRST_LINE: Record<string, number> = { ge: 7, ru: 7, br: 7, al: 7, fr: 7, fi: 7, ja: 7, am: 6, it: 6 };

/** The Morale an armed unarmored vehicle's Inherent crew checks on (D5.1), or null for any other vehicle. */
export function unarmoredCrewMorale(d: VehicleDef): number | null {
  if (!d.unarmored || isUnarmedVehicle(d) || d.vehicleClass === 'wagon' || d.vehicleClass === 'MC') return null;
  return FIRST_LINE[d.nationality] ?? Math.max(6, d.crewMorale - 1);
}

export const aslInherentDriverModule: RuleModule = {
  id: 'asl.inherentDriver',
  ref: 'ASLRB D5.1',
  summary: 'An unarmed vehicle has only an Inherent Driver, never a crew; an armed unarmored vehicle\'s crew checks on its nationality\'s 1st Line Morale.',
  install(r) {
    r.contribute({
      id: 'asl.inherentDriver.noCrew',
      query: 'vehicle.hasInherentCrew',
      ref: 'ASLRB D5.1',
      apply: (v, { vehicle: id }, env) => {
        const p = env.state.pieces[id];
        return v && !(p && isUnarmedPiece(env, p));
      },
    });
    r.contribute({
      id: 'asl.inherentDriver.firstLine',
      query: 'vehicle.crewMorale',
      ref: 'ASLRB D5.1',
      layer: 0,
      apply: (v, { vehicle: id }, env) => {
        const d = vehicle(env, pieceOf(env, id));
        return (d && unarmoredCrewMorale(d)) ?? v;
      },
    });
  },
};
