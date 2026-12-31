import type { Action, Ctx, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, hexOf, statics, swHeldBy } from '../common/pieces';
import { locOf } from '../common/location';
import type { VehicleDef } from '../common/statics';
import { PHASE_DECISION } from '../common/turn';
import { moveInternals, moveState, type MoveState, type VehicleMoveState } from '../sk1/movement';
import { fireMarker, setTags } from '../sk1/status';
import { T3, crewCanAct, isCe, isWreck, vehicle, vehicleHasCrew } from '../sk3/status';
import { VEHICLE_BEFORE_MP, movingVehicle, spendVehicle, type VehicleBeforeMpFn } from '../sk3/vehicleMove';
import { placeGrenade } from './smokeGrenades';

/*
 * D13.35 Vehicular smoke grenades (full ASL; the Starter Kit's SK4 3.3.1 grenades are Infantry only): "the Inherent Crew
 * (or HS) of any vehicle with a MA weapon indicated on its counter may place Smoke Grenades (A24.1) using the same rules as
 * attempting to fire a Smoke Dispenser (13.2-.3), with the following exceptions":
 * - Who: a vehicle with a MA (a Gun, or an MG printed as the MA) and an Inherent crew that can act (D13.2: not Abandoned,
 *   not Stunned, Shocked or broken); never after the vehicle or its PRC fired a weapon this Player Turn (D13.2, the
 *   `vehicle.smokeIllegal` seam); once per Player Turn, shared with the dispenser ("A vehicle may attempt to use vehicular
 *   smoke grenades or a smoke dispenser, but not both, during the same MPh": `T3.smokeUsed`, set on the attempt).
 * - "A CT AFV crew must be CE to attempt placement" (an Always-CE Carrier is CE).
 * - One die, no DRM (A24.1's ∆): "a usage dr of '1' is necessary for successful placement by an armed-but-unarmored vehicle
 *   or BU OT AFV, or of '≤ 2' for any CE AFV (a '6' dr has no effect beyond prohibiting placement)": a 6 only fails.
 * - "a 1/2" Smoke counter is placed in the vehicle's own Location and treated as per A24.11" (`placeGrenade`, gone at the end
 *   of the MPh); "if placed during the opponent's MPh, the Smoke counter is removed at the end of that phase": the same
 *   moment, the ATTACKER's MPh being that phase.
 * - When: in its own MPh as the moving vehicle (1 MP only if placed, D13.2), or in the opponent's MPh "following any MP/MF
 *   expenditure by an opposing unit in the vehicle's LOS as if it were intervening with Defensive First Fire" (`defGrenades`).
 * - "Vehicular smoke grenades may not be used in any other way by PRC, nor may they be Removed/Scrounged": they are the
 *   vehicle's actions only; no counter exists to Remove or Scrounge.
 * - Q&A [Gen27.1] to D13.35 & F.10: an Inherent crew may not place WP grenades: white SMOKE only.
 * - A12.121 Case C "place SMOKE grenades": the attempt costs a concealed vehicle its "?" (`asl/concealment.ts`).
 * - "(or HS)": the Carriers, whose Inherent crew is a HS (D6.8), use the same action.
 */

export const VEHICLE_GRENADES_EVENT = 'asl.vehicle.grenades';
export interface VehicleGrenadesEvent {
  vehicle: PieceId;
  dr: number;
  /** The dr needed: 1 or 2. */
  need: number;
  placed: boolean;
  loc: string;
  defending: boolean;
}
export type VehicleGrenadesAction = (Action & { type: 'vmove.grenades' }) | (Action & { type: 'defGrenades'; vehicle: PieceId });

/** Whether the counter shows a MA weapon (a Gun, or a MG printed as its MA). */
const hasMa = (d: VehicleDef): boolean => !!d.ma || !!d.maMg;

/** The dr a vehicle's smoke grenades need now (D13.35): ≤ 2 for a CE AFV; 1 for an armed unarmored vehicle or a BU OT AFV; null for a BU CT AFV. */
export function grenadeNeed(d: VehicleDef, p: Piece): 1 | 2 | null {
  if (d.unarmored) return 1;
  if (isCe(p) || d.alwaysCe) return 2;
  return d.openTopped ? 1 : null;
}

/** Why `id` may not attempt vehicular smoke grenades now (`defending`: in the opponent's MPh), or null (D13.35). */
export function grenadesIllegal(env: QueryEnv, id: PieceId, side: string, defending: boolean): string | null {
  const p = env.state.pieces[id];
  const d = p && vehicle(env, p);
  if (!p || !d) return 'Not a vehicle';
  if (p.side !== side) return 'Not your vehicle';
  if (!hasMa(d)) return 'Only a vehicle with a MA on its counter carries smoke grenades (ASLRB D13.35)';
  if (isWreck(p) || !crewCanAct(p) || !vehicleHasCrew(env, id)) return 'The crew cannot place smoke grenades now (ASLRB D13.2, D13.35)';
  if (p.tags[T3.smokeUsed]) return 'Smoke grenades or the smoke dispenser were tried this Player Turn (ASLRB D13.35)';
  if (fireMarker(p) || p.tags[T3.bff] || swHeldBy(env.state, id).some((w) => fireMarker(w))) return 'A vehicle that has fired a weapon this Player Turn may not place smoke grenades (ASLRB D13.2)';
  const barred = env.query('vehicle.smokeIllegal', { vehicle: id, defending }, null);
  if (barred) return barred;
  if (grenadeNeed(d, p) === null) return 'A CT AFV crew must be CE to place smoke grenades (ASLRB D13.35)';
  const at = hexOf(env.state, p);
  if (!at || !statics(env).map.hex(at)) return 'The vehicle is not on the map';
  if (!defending) {
    const ms = moveState(env);
    if (!ms?.vehicle || ms.units[0] !== id) return 'In your MPh the vehicle must be the one moving';
    const bar = env.query('vehicle.mphSmokeIllegal', { vehicle: id }, null);
    if (bar) return bar;
    if (moveInternals.remaining(ms, id) < 1) return 'Placing smoke grenades costs 1 MP';
  }
  return null;
}

function attempt(ctx: Ctx, id: PieceId, defending: boolean) {
  const p = ctx.state.pieces[id]!;
  const need = grenadeNeed(vehicle(ctx, p)!, p)!;
  const loc = locOf(ctx.state, p)!;
  const dr = ctx.roll(`Vehicular smoke grenades by ${id} (dr ≤ ${need})`, 1).total;
  const placed = dr <= need;
  setTags(ctx, id, { [T3.smokeUsed]: true });
  ctx.emit(VEHICLE_GRENADES_EVENT, { vehicle: id, dr, need, placed, loc, defending } satisfies VehicleGrenadesEvent);
  if (placed) placeGrenade(ctx, loc, 'smoke');
  const ms = moveState(ctx);
  if (!defending && placed && ms?.vehicle) {
    // Its own MPh: 1 MP, an expenditure the DEFENDER may answer (D13.2).
    spendVehicle(ctx, ms as MoveState & { vehicle: VehicleMoveState }, 1, {});
    moveInternals.afterMfExpenditure(ctx);
    return;
  }
  if (!defending) moveInternals.reAskMover(ctx);
}

export const aslVehicleSmokeGrenadesModule: RuleModule = {
  id: 'asl.vehicleSmokeGrenades',
  requires: [],
  install(r) {
    r.event<VehicleGrenadesEvent>({ type: VEHICLE_GRENADES_EVENT, apply() {} });
    r.action<Action & { type: 'vmove.grenades' }>({
      type: 'vmove.grenades',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const m = movingVehicle(env);
        if (!m || !m.ms.hex) return [];
        return grenadesIllegal(env, m.p.id, m.p.side, false) ? [] : [{ type: 'vmove.grenades' as const }];
      },
      validate(env, a) {
        const m = movingVehicle(env);
        if (!m) return 'No vehicle is moving';
        return grenadesIllegal(env, m.p.id, a.side, false);
      },
      resolve(ctx) {
        const id = movingVehicle(ctx)!.p.id;
        if (ctx.proc<VehicleBeforeMpFn>(VEHICLE_BEFORE_MP)(ctx, id)) attempt(ctx, id, false);
      },
    });
    // In the opponent's MPh, as if intervening with Defensive First Fire after an expenditure in the vehicle's LOS (D13.2).
    r.action<Action & { type: 'defGrenades'; vehicle: PieceId }>({
      type: 'defGrenades',
      decisionKinds: ['firstFire'],
      legal(env) {
        const ms = moveState(env);
        if (!ms?.hex) return [];
        const side = env.state.sides.find((s) => s !== env.state.attacker)!;
        return Object.values(env.state.pieces)
          .filter((p) => p.side === side && !!vehicle(env, p) && !grenadesIllegal(env, p.id, side, true))
          .filter((p) => {
            const at = hexOf(env.state, p);
            return !!at && env.query('los.trace', { from: at, to: ms.hex! }, { clear: true, hindrance: 0, parts: [] }).clear;
          })
          .sort(byId)
          .map((p) => ({ type: 'defGrenades' as const, vehicle: p.id }));
      },
      validate(env, a) {
        const ms = moveState(env);
        if (!ms?.hex) return 'Nothing is moving';
        const p = env.state.pieces[a.vehicle];
        const at = p && hexOf(env.state, p);
        if (!at || !env.query('los.trace', { from: at, to: ms.hex }, { clear: true, hindrance: 0, parts: [] }).clear) return "The moving unit is not in the vehicle's LOS";
        return grenadesIllegal(env, a.vehicle, a.side, true);
      },
      resolve(ctx, a) {
        attempt(ctx, a.vehicle, true);
        // The grenades are no weapon: the DEFENDER keeps the floor and the vehicle may still fire.
        ctx.popDecision();
        moveInternals.offerFirstFire(ctx);
      },
    });
  },
};
