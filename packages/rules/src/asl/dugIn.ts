import type { Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { defOf, isVehicleDef } from '../common/pieces';
import type { VehicleDef } from '../common/statics';
import { pieceOf } from '../sk1/status';
import { T3, isWreck, vehicle } from '../sk3/status';
import { isEntrenchedVehicle } from './entrenchments';

/*
 * The Dug-In AFV of full ASL (ASLRB D9.54) and the AFV/wreck that hinders no LOS (D9.4).
 *
 * D9.54: "A Dug-In AFV is treated as an Armored Cupola except as stated otherwise. A Dug-In AFV is HD to all Direct Fire
 * attacks [EXC: vs Aerial AF], has a +1 Target Size [EXC: if the AFV actually has a +2 Target Size], and does not create a
 * Hindrance. A Dug-In AFV has a vehicular (not Infantry) crew (and therefore, unlike other Armored Cupolas, cannot place a
 * Fire Lane), can be CE, does have a CS#, and will leave a scroungeable (or burning) wreck which does not leave a wreck
 * Hindrance (9.4)." What it is Dug-In by is the scenario's: the `dugIn` tag a dig-in special rule sets (`sk3/digIn.ts`), whose
 * own +1 To Hit stands in the Starter Kit for D9.54's Target Size and is replaced by it here.
 * - HD to all Direct Fire: `asl/hullDown.ts` (kind 'dugIn', from every Location; never Indirect Fire, D4.2). It never moves
 *   or changes its VCA (D9.5 "Immobile tank"; `sk3/vehicleMove.ts`); its turret turns as any (D9.52 "free to change its TCA").
 * - Target Size (D9.53, D9.54): +1 in place of its own size, unless that is +2.
 * - No Hindrance (D9.4 "or if entrenched/Dug-In"): neither the AFV nor its wreck; nor does an entrenched AFV (B27.52) hinder.
 *   No +1 TEM to Infantry in its Location (D9.3 "that AFV/wreck is entrenched (B27.52), Dug-In (9.54)"); its wreck gives
 *   none either but still costs MP to enter (Q&A [K33] to D9.3 & D9.54: "No. Yes.").
 * - D9.52: "An Armored Cupola is never eligible for concealment": no "?" (`asl/concealment.ts`).
 * - D9.51: "Immobilization TC are never required" (`asl/vehicleKills.ts`). "All of an Armored Cupola's MG armament is usable
 *   in CC": its BMG too, and a CMG the counter limits to the VCA (`vehicle.ccMg`).
 * - D9.54 "cannot place a Fire Lane": a vehicle's MG lays none (`asl/fireLanes.ts` takes only Infantry-manned MG).
 * - Against OBA or a mortar the only TEM is C1.55's (OT, AF), none for the Dug-In status (Q&A [K33] to B27.52, C1.55 & D9.54).
 * Not here: D9.52 placement as a pillbox and its Wall Advantage (no wall on any board), D9.5's Armored Cupola itself.
 */

/** An Armored Cupola (D9.5): Dug-In for its immobility, but it hinders and shelters as any AFV (Q&A [K33] to D9.3, D9.4 & D9.5). */
export const isArmoredCupola = (env: QueryEnv, p: Piece | undefined): boolean => {
  if (!p) return false;
  const d = defOf(env, p);
  return isVehicleDef(d) && !!(d as VehicleDef).armoredCupola;
};

/** A Dug-In AFV or the wreck it left (D9.54; Q&A [K33] to D9.3 & D9.54). */
export const isDugInAfv = (env: QueryEnv, p: Piece | undefined): boolean => !!p && p.tags[T3.dugIn] === true && isVehicleDef(defOf(env, p));

/** An AFV or wreck that is no LOS Hindrance (D9.4 "or if entrenched/Dug-In"). */
export const hindranceExempt = (env: QueryEnv, p: Piece | undefined): boolean => (isDugInAfv(env, p) && !isArmoredCupola(env, p)) || isEntrenchedVehicle(env, p);

const sizeOf = (env: QueryEnv, id: PieceId | undefined) => (id ? vehicle(env, pieceOf(env, id))?.targetSize : undefined);

export const aslDugInModule: RuleModule = {
  id: 'asl.dugIn',
  ref: 'ASLRB D9.54, D9.5-D9.53, D9.3, D9.4',
  summary: 'Dug-In AFV: HD to all Direct Fire, +1 Target Size, no Hindrance or TEM (nor an entrenched AFV), never concealed, all MG in CC.',
  requires: ['sk1.fire'],
  install(r) {
    // D9.4: no Hindrance from an entrenched or Dug-In AFV, nor from a Dug-In AFV's wreck.
    r.contribute({ id: 'asl.dugIn.noHindrance', query: 'vehicle.hindersLos', ref: 'ASLRB D9.4', apply: (v, { vehicle: id }, env) => v && !hindranceExempt(env, env.state.pieces[id]) });
    // D9.3: no +1 TEM to the Infantry in its Location, the wreck's neither (Q&A [K33] to D9.3 & D9.54).
    r.contribute({ id: 'asl.dugIn.noCover', query: 'vehicle.givesCover', ref: 'ASLRB D9.3', apply: (v, { vehicle: id }, env) => v && (!isDugInAfv(env, env.state.pieces[id]) || isArmoredCupola(env, env.state.pieces[id])) });

    // Target Size (D9.53, D9.54): +1 in place of its own, a +2 kept. The Starter Kit rule's own +1 To Hit is that size.
    const dugInTarget = (sc: { shot: { targetType: string }; targetVehicle?: PieceId }, env: QueryEnv) => sc.shot.targetType === 'VTT' && isDugInAfv(env, sc.targetVehicle ? env.state.pieces[sc.targetVehicle] : undefined);
    const sized = (sc: Parameters<typeof dugInTarget>[0], env: QueryEnv) => dugInTarget(sc, env) && sizeOf(env, sc.targetVehicle) !== 'verySmall';
    r.suppress<'ordnance.thDrm'>({ id: 'asl.dugIn.noOwnSize', query: 'ordnance.thDrm', target: 'sk3.th.vehicleSize', ref: 'ASLRB D9.54', when: sized });
    r.suppress<'ordnance.thDrm'>({ id: 'asl.dugIn.noSsrDrm', query: 'ordnance.thDrm', target: 'ssr.dig-in.th', ref: 'ASLRB D9.54', when: dugInTarget });
    r.contribute({ id: 'asl.dugIn.size', query: 'ordnance.thDrm', ref: 'ASLRB D9.53, D9.54', label: '+1 Dug-In AFV Target Size (D9.54)', when: sized, apply: (v) => v + 1 });

    // D9.51: every MG of a Dug-In AFV is usable in CC.
    r.contribute({ id: 'asl.dugIn.ccMg', query: 'vehicle.ccMg', ref: 'ASLRB D9.51, D9.54', apply: (v, { vehicle: id }, env) => v || (isDugInAfv(env, env.state.pieces[id]) && !isWreck(env.state.pieces[id]!)) });
  },
};
