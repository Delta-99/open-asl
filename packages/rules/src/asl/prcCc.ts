import type { HexId, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, defOf, isPersonnelDef } from '../common/pieces';
import { isAt } from '../common/location';
import type { CcAttack } from '../sk1/closeCombat';
import { pieceOf } from '../sk1/status';
import { inMotion, isShocked, vehicle } from '../sk3/status';
import { isPassenger, isRider, prcVehicleOf } from './passengers';
import { isHalftrackLike, passengerCe } from './halftracks';
import { isCarrier } from './carriers';
import { passengersCapturable } from './vehicleCaptureCc';

/*
 * Riders and Passengers in Close Combat (ASLRB A11.611, D6.1, D6.22, D6.61, D6.72). Full ASL only: no Starter Kit unit
 * is aboard a vehicle.
 * - A11.611 "Riders can be attacked separately as an Infantry-vs-Infantry CC attack. Riders are susceptible to a +1 CC DRM
 *   when attacking and a -1 CC DRM when defending": the Riders of a vehicle in the Location are CC units of it (`cc.units`,
 *   `cc.across`), a target group of their own (`cc.attackIllegal`: an attack's targets are all on the ground, or all the
 *   Riders of one vehicle). Q&A to A11.11 & D6.22: a Rider attacking from an AFV in Motion uses half FP; defending, full.
 * - A11.611 "All other PRC cannot be attacked separately in CC ... and must share the fate of their vehicle": Passengers
 *   are CC targets only of a capture attempt against an unarmored stationary vehicle's Passengers (A11.52,
 *   `asl/vehicleCaptureCc.ts`); those of a vehicle eliminated in CC are eliminated (`asl/passengers.ts`, Survival).
 * - D6.1 "Passengers may engage in CC although at a disadvantage (A11.52 & A11.611)": a truck's or unarmored halftrack's
 *   Passenger attacks at +2 (D6.72 "Truck Passengers may engage in CC, but are severely penalized (A11.52)"); a CE armored
 *   halftrack's or Carrier's at +1 (A11.611's figure); a BU armored halftrack's Passengers may not attack (D6.61 "may not
 *   be attacked or attack").
 */

/** The Riders and Passengers of `side` aboard vehicles in Location `hex` (A11.611, D6.1). */
export function prcInCc(env: QueryEnv, hex: HexId, side: string): Piece[] {
  return Object.values(env.state.pieces)
    .filter((p) => p.side === side && (isRider(p) || isPassenger(env, p.id)) && isPersonnelDef(defOf(env, p)))
    .filter((p) => {
      const v = prcVehicleOf(env, p);
      return !!v && isAt(v, hex);
    })
    .sort(byId);
}

/** Where a CC unit fights: on the ground, or among the Riders/Passengers of one vehicle. */
const placeOf = (env: QueryEnv, id: PieceId): string => {
  const p = pieceOf(env, id);
  const v = prcVehicleOf(env, p);
  return v ? `${isRider(p) ? 'riders' : 'pax'}:${v.id}` : 'ground';
};

/** The CC DRM of a Passenger attacking from its vehicle (D6.1, D6.72): +2 unarmored, +1 armored halftrack/Carrier. */
export function passengerCcDrm(env: QueryEnv, unit: PieceId): number {
  const p = pieceOf(env, unit);
  const v = prcVehicleOf(env, p);
  if (!v || !isPassenger(env, p.id)) return 0;
  const d = vehicle(env, v)!;
  if (d.unarmored) return 2;
  return isHalftrackLike(d) ? 1 : 2;
}

/** Why a Passenger may not attack in CC now (D6.61: BU armored halftrack), or null. */
export function passengerCcIllegal(env: QueryEnv, unit: PieceId): string | null {
  const p = pieceOf(env, unit);
  const v = prcVehicleOf(env, p);
  if (!v || !isPassenger(env, p.id)) return null;
  const d = vehicle(env, v)!;
  // C7.42: "The crew and passengers of a shocked AFV are incapable of any action" (a Carrier's PRC aside, as for their fire).
  if (isShocked(v) && !isCarrier(d)) return 'The Passengers of a Shocked AFV are incapable of any action (ASLRB C7.42)';
  // D6.61, D6.62: each Passenger by its own CE status (a Passenger beneath its own BU counter is BU).
  if (isHalftrackLike(d) && !passengerCe(env, unit)) return 'Passengers of a Buttoned Up halftrack may not attack in CC (ASLRB D6.61)';
  return null;
}

export const aslPrcCcModule: RuleModule = {
  id: 'asl.prcCc',
  ref: 'ASLRB A11.611, D6.1, D6.22, D6.61, D6.72',
  summary: 'Riders and Passengers in Close Combat: Riders attacked separately at -1 and attacking at +1; Passengers attack at a disadvantage and are never targets.',
  requires: ['asl.passengers'],
  install(r) {
    r.contribute({
      id: 'asl.prcCc.units',
      query: 'cc.units',
      ref: 'ASLRB A11.611, D6.1',
      apply: (v, { hex, side }, env) => {
        const prc = prcInCc(env, hex, side).map((p) => p.id);
        return prc.length ? [...v, ...prc.filter((id) => !v.includes(id))] : v;
      },
    });
    r.contribute({
      id: 'asl.prcCc.across',
      query: 'cc.across',
      ref: 'ASLRB A11.611',
      apply: (v, { hex, unit }, env) => {
        if (v) return v;
        const vh = prcVehicleOf(env, env.state.pieces[unit]);
        return !!vh && isAt(vh, hex);
      },
    });
    // A Passenger is not a CC target (A11.611); a BU halftrack's Passengers may not attack (D6.61).
    r.contribute({
      id: 'asl.prcCc.mayAttack',
      query: 'cc.mayAttack',
      ref: 'ASLRB D6.61',
      apply: (v, { unit }, env) => v && !passengerCcIllegal(env, unit),
    });
    // Each attack's targets are one group: the units on the ground, or the Riders of one vehicle (A11.611 "attacked
    // separately"). An "everyone at everyone" option is split into one per group; Passengers drop out of the targets.
    r.contribute({
      id: 'asl.prcCc.options',
      query: 'cc.options',
      ref: 'ASLRB A11.611',
      apply: (v, _c, env) => {
        const out: CcAttack[] = [];
        for (const a of v) {
          const targets = a.targets.filter((t) => !isPassenger(env, t));
          const groups = new Map<string, PieceId[]>();
          for (const t of targets) groups.set(placeOf(env, t), [...(groups.get(placeOf(env, t)) ?? []), t]);
          for (const ts of groups.values()) out.push({ ...a, targets: ts });
        }
        return out;
      },
    });
    r.contribute({
      id: 'asl.prcCc.attackIllegal',
      query: 'cc.attackIllegal',
      ref: 'ASLRB A11.611, D6.61',
      apply(v, { attack }, env) {
        if (v) return v;
        // A11.52: the Passengers of an unarmored stationary vehicle are attacked, by a capture attempt only.
        if (attack.targets.some((t) => isPassenger(env, t)) && !(attack.capture && passengersCapturable(env, attack.targets))) {
          return passengersCapturable(env, attack.targets) ? 'The Passengers of an unarmored vehicle are attacked only to capture them (ASLRB A11.52)' : 'Passengers cannot be attacked separately in CC: they share the fate of their vehicle (ASLRB A11.611)';
        }
        if (new Set(attack.targets.map((t) => placeOf(env, t))).size > 1) return 'Riders are attacked separately from the units on the ground and from other vehicles\' Riders (ASLRB A11.611)';
        for (const a of attack.attackers) {
          const why = passengerCcIllegal(env, a);
          if (why) return why;
        }
        return null;
      },
    });
    r.contribute({
      id: 'asl.prcCc.riderAttacks',
      query: 'cc.drm',
      ref: 'ASLRB A11.611, D6.22',
      label: '+1 Riders attacking',
      when: ({ attackers }, env) => attackers.some((a) => isRider(env.state.pieces[a])),
      apply: (v) => v + 1,
    });
    r.contribute({
      id: 'asl.prcCc.riderDefends',
      query: 'cc.drm',
      ref: 'ASLRB A11.611',
      label: '-1 vs Riders',
      when: ({ targets }, env) => targets.length > 0 && targets.every((t) => isRider(env.state.pieces[t])),
      apply: (v) => v - 1,
    });
    r.contribute({
      id: 'asl.prcCc.passengerAttacks',
      query: 'cc.drm',
      ref: 'ASLRB D6.1, D6.72, A11.52, A11.611',
      label: ({ attackers }, env) => `+${Math.max(...attackers.map((a) => passengerCcDrm(env, a)))} Passengers attacking from their vehicle`,
      when: ({ attackers }, env) => attackers.some((a) => passengerCcDrm(env, a) > 0),
      apply: (v, { attackers }, env) => v + Math.max(...attackers.map((a) => passengerCcDrm(env, a))),
    });
    // Q&A to A11.11 & D6.22: a Rider attacking from an AFV in Motion uses half its FP.
    r.contribute({
      id: 'asl.prcCc.riderMotion',
      query: 'cc.attackFp',
      ref: 'ASLRB D6.22',
      when: ({ unit }, env) => {
        const p = env.state.pieces[unit];
        const v = prcVehicleOf(env, p);
        return isRider(p) && !!v && inMotion(v);
      },
      apply: (v) => v / 2,
    });
  },
};
