import type { Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { Layer } from '@asl/engine';
import { defOf } from '../common/pieces';
import { T, pieceOf } from '../sk1/status';
import type { FireMode } from '../sk1/fire';
import { type ShotCtx } from '../sk2/ordnance';
import { ordnanceOf } from '../sk2/status';
import { inMotion, vehicle } from '../sk3/status';
import { nonStopped } from '../sk3/vehicleCc';
import { mpInLosOf } from '../sk3/vehicleFire';
import { isHalftrackLike } from './halftracks';
import { isRider, passengersOf, prcVehicleOf } from './passengers';
import { prcFireRefusal } from './prcFire';
import { inherentFormVehicle } from './inherentSw';

/*
 * Passengers firing ordnance SW from inside their vehicle (ASLRB D6.1, C13.8, C13.81, C5.35). Full ASL only.
 *
 * - D6.1: "LMG, PIAT, and Thrown DC are the only SW which can be fired by Passengers [EXC: Desperation attacks by SCW/RCL as
 *   per C13.8-.81]"; D6.22: "Riders may not use SW". So of the ordnance SW a Passenger fires a PIAT, or a BAZ/PSK (any weapon
 *   with Backblast) with the Desperation penalty; a Rider none. Its status and its vehicle's are those of its other fire
 *   (`prc.fireRefusal`: Good Order, D2.4, D.3, D3.3, a BU halftrack's Passengers, A6.5 Reciprocity at its target).
 * - C13.8: a weapon with Backblast "may not be fired from inside a vehicle ... without a Desperation (13.81) penalty", and the
 *   EXC that allows non-Desperation fire from rubble or a building's ground floor is "not from pillbox, sewer, or vehicle":
 *   from inside a vehicle it fires only with Desperation (`ordnance.backblastAt` 'desperation' for a firer aboard).
 * - C13.81: "all occupants of the firing Location in such restrictive terrain undergo attack on the 1 FP column of the IFT
 *   using only the colored dr of that To Hit DR. No drm apply": inside a vehicle, its Passengers (the firer among them;
 *   `ordnance.backblastVictims`). Riders, on the outside, and units on foot in the hex are not inside it. Reading: the vehicle
 *   and its Inherent crew are not attacked (C13.81 attacks "occupants", and the vehicle is the restrictive terrain).
 * - Q&A [VFTT #9] to C5.35, C13.8 & D6.1: Passengers firing such a weapon "from a Motion/Non-Stopped vehicle ... rather than
 *   using the customary Case C3, these and the other SW ordnance [EXC: MG NA] would apply all the other Case C DRM as if a
 *   non-Stabilized NT Gun; and a +2 Mounted Fire DRM would also apply if not in an armored HT". So a Passenger's ordnance SW
 *   shot (a PIAT too) takes Case C as a NT Gun's (+5 after > 3 MP in the target's LOS, C1 +1, C2 +2; a Motion vehicle's fire outside
 *   its MPh the first row, as `sk3/vehicleFire.ts` `boundingDrm` reads it) when its vehicle is moving (its Bounding First Fire), Non-Stopped or in Motion, or fires in the AFPh after moving,
 *   in place of Case C3's +2 for a LATW in the AFPh; Case C4's lower dr added again when the vehicle is Non-Stopped or in
 *   Motion; and +2 for Mounted Fire (D6.1: their FP "halved for Mounted Fire [EXC: armored halftracks; 6.63]") unless the
 *   vehicle is an armored halftrack or Carrier (D6.8).
 *
 * - A Passenger's PF (C13.3: a SCW; D6.1's EXC "Desperation attacks by SCW"): the PF check is made aboard (`pf.fromAboard`), as a
 *   Passenger's other fire (`pf.unitIllegal`: `prc.fireRefusal`; a Rider none, D6.22); its shot is the Desperation attack above
 *   (`pf.illegal` of `asl/panzerfaust.ts` reads `ordnance.backblastAt`), with the same Case C, C4 and Mounted Fire. It is fired as
 *   Prep, Advancing or Defensive Fire, never as Bounding First Fire: SK4 4.4.2's PF check has no Bounding First Fire.
 *
 * - An RCL carried as Passenger PP: the U.S. 57mm RCL (a SW with Backblast, `asl/latw.ts`) fires as the BAZ does, a Desperation
 *   attack; any other RCL SW never fires from a vehicle (C12.23 "[EXC: the US 57mm RCL may fire as per 13.8]").
 */

/** The vehicle a firer is a Passenger of (not a Rider), or null. */
function passengerVehicle(env: QueryEnv, firer: PieceId): Piece | null {
  const p = env.state.pieces[firer];
  return isRider(p) ? null : prcVehicleOf(env, p);
}
const riderOn = (env: QueryEnv, firer: PieceId): boolean => isRider(env.state.pieces[firer]) && !!prcVehicleOf(env, env.state.pieces[firer]);
const holderOf = (env: QueryEnv, weapon: PieceId): PieceId | undefined => {
  const w = env.state.pieces[weapon];
  return w?.loc.kind === 'held' ? w.loc.by : undefined;
};

/**
 * The vehicle a SW shot is fired from inside: its Passenger's, or the vehicle whose Inherent crew fires its inherent SW in
 * counter form (U.S. Vehicle Note Z "as per C13.8-.81": the same Case C, C4 and Mounted Fire; `asl/inherentSw.ts`).
 */
const firedFromInside = (env: QueryEnv, sc: Pick<ShotCtx, 'firer' | 'weapon'>): Piece | null => passengerVehicle(env, sc.firer) ?? inherentFormVehicle(env, env.state.pieces[sc.weapon]);

/** The Case C DRM of a Passenger's shot, as a non-Stabilized NT Gun's (C5.3, Q&A to C5.35), or 0. */
export function passengerCaseC(env: QueryEnv, sc: ShotCtx): number {
  const v = firedFromInside(env, sc);
  if (!v || sc.def.maMg) return 0;
  const bff = sc.mode === 'bounding' || (sc.mode === 'advancing' && !!v.tags[T.moved]) || inMotion(v) || nonStopped(env, v);
  if (!bff) return 0;
  const mp = sc.mode === 'bounding' ? mpInLosOf(env, v, sc.target, !!sc.losBlind) : 99;
  return (mp > 3 ? 4 : mp >= 2.5 ? 5 : 6) + 1;
}

/** Why an ordnance SW held by a unit aboard a vehicle may not fire, or null (D6.1, D6.22, C13.8). */
function aboardShotIllegal(env: QueryEnv, weapon: PieceId, backblast: boolean | undefined): string | null {
  const holder = holderOf(env, weapon);
  if (!holder || !prcVehicleOf(env, env.state.pieces[holder])) return null;
  if (riderOn(env, holder)) return 'Riders may not use SW (ASLRB D6.22)';
  const w = pieceOf(env, weapon);
  // A Gun aboard (en portee, C10.54) is its crew's, not a Passenger's SW.
  if (defOf(env, w).kind !== 'sw') return null;
  const d = ordnanceOf(env, w);
  if (!d || d.type === 'PIAT') return null;
  const withBackblast = env.query('ordnance.hasBackblast', { def: d }, !!d.latw);
  // C12.23: "A RCL may never fire from a building, rubble, entrenchment, pillbox, cave, or vehicle [EXC: the US 57mm RCL may
  // fire as per 13.8]".
  if (!withBackblast && d.type === 'RCL') return 'A RCL may never fire from a vehicle, save the U.S. 57mm RCL as a Desperation attack (ASLRB C12.23, C13.8)';
  if (!withBackblast) return 'LMG, PIAT and Thrown DC are the only SW Passengers may fire, and a BAZ/PSK only as a Desperation attack (ASLRB D6.1, C13.8)';
  return backblast === true ? null : 'From inside a vehicle a BAZ/PSK fires only with the Desperation penalty (ASLRB C13.8, C13.81, D6.1)';
}

/** Why a unit aboard a vehicle may not make a PF check now, or null (D6.1, D6.22). */
function aboardPfIllegal(env: QueryEnv, unit: PieceId, mode: FireMode): string | null {
  if (!prcVehicleOf(env, env.state.pieces[unit])) return null;
  if (riderOn(env, unit)) return 'Riders may not use SW (ASLRB D6.22)';
  if (!passengerVehicle(env, unit)) return 'Only a Passenger may fire a Panzerfaust from inside its vehicle (ASLRB D6.1)';
  return prcFireRefusal(env, unit, mode, undefined, { anyTarget: true });
}

export const aslPrcOrdnanceModule: RuleModule = {
  id: 'asl.prcOrdnance',
  ref: 'ASLRB D6.1, D6.22, C13.8, C13.81, C5.35',
  summary: 'Passengers fire a PIAT, or a BAZ/PSK/PF with the Desperation penalty, from inside their vehicle; Riders no SW; Case C, C4 and Mounted Fire on their To Hit DR.',
  requires: ['asl.prcFire'],
  install(r) {
    r.contribute({
      id: 'asl.prcOrdnance.backblastAt',
      query: 'ordnance.backblastAt',
      ref: 'ASLRB C13.8',
      layer: Layer.Clamp,
      apply: (v, { firer }, env) => (firer !== undefined && passengerVehicle(env, firer) ? 'desperation' : v),
    });
    r.contribute({
      id: 'asl.prcOrdnance.victims',
      query: 'ordnance.backblastVictims',
      ref: 'ASLRB C13.81',
      apply: (v, { firer }, env) => {
        const veh = passengerVehicle(env, firer);
        return veh ? passengersOf(env, veh.id).map((p) => p.id) : v;
      },
    });
    r.contribute({
      id: 'asl.prcOrdnance.illegal',
      query: 'ordnance.illegal',
      ref: 'ASLRB D6.1, D6.22, C13.8',
      apply(v, { shot, mode }, env) {
        if (v) return v;
        const holder = holderOf(env, shot.weapon);
        if (!holder || !prcVehicleOf(env, env.state.pieces[holder])) return null;
        return aboardShotIllegal(env, shot.weapon, shot.backblast) ?? prcFireRefusal(env, holder, mode, undefined, { target: shot.target });
      },
    });
    // The same refusals at any target, for the fire wheel's entries (the Desperation shot stands for the weapon's way to fire).
    r.contribute({
      id: 'asl.prcOrdnance.weaponIllegal',
      query: 'ordnance.weaponIllegal',
      ref: 'ASLRB D6.1, D6.22, C13.8',
      apply(v, { weapon, mode }, env) {
        if (v) return v;
        const holder = holderOf(env, weapon);
        if (!holder || !prcVehicleOf(env, env.state.pieces[holder])) return null;
        return aboardShotIllegal(env, weapon, true) ?? prcFireRefusal(env, holder, mode, undefined, { anyTarget: true });
      },
    });
    r.contribute({ id: 'asl.prcOrdnance.pfAboard', query: 'pf.fromAboard', ref: 'ASLRB D6.1, C13.8', apply: (v, { unit }, env) => v || !!prcVehicleOf(env, env.state.pieces[unit]) });
    r.contribute({ id: 'asl.prcOrdnance.pfUnit', query: 'pf.unitIllegal', ref: 'ASLRB D6.1, D6.22', apply: (v, { unit, mode }, env) => v ?? aboardPfIllegal(env, unit, mode) });
    r.contribute({
      id: 'asl.prcOrdnance.caseC',
      query: 'ordnance.thDrm',
      ref: 'ASLRB C5.3, C5.35',
      label: (sc, env) => `+${passengerCaseC(env, sc)} fired from a moving vehicle, as a NT Gun (Case C)`,
      when: (sc, env) => passengerCaseC(env, sc) > 0,
      apply: (v, sc, env) => v + passengerCaseC(env, sc),
    });
    r.suppress<'ordnance.thDrm'>({ id: 'asl.prcOrdnance.noC3', query: 'ordnance.thDrm', target: 'sk2.th.latwAfph', when: (sc, env) => passengerCaseC(env, sc) > 0 });
    r.contribute({
      id: 'asl.prcOrdnance.c4',
      query: 'ordnance.thExtra',
      ref: 'ASLRB C5.35',
      when: ({ sc }, env) => {
        const v = firedFromInside(env, sc);
        return !!v && nonStopped(env, v);
      },
      apply: (v, { dice }) => v + Math.min(dice[0], dice[1]),
    });
    r.contribute({
      id: 'asl.prcOrdnance.mounted',
      query: 'ordnance.thDrm',
      ref: 'ASLRB D6.1',
      label: '+2 Mounted Fire',
      when: (sc, env) => {
        const v = firedFromInside(env, sc);
        const d = v ? vehicle(env, v) : null;
        return !!d && !isHalftrackLike(d);
      },
      apply: (v) => v + 2,
    });
  },
};
