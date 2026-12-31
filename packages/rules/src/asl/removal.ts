import type { Action, Ctx, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, statics, swHeldBy } from '../common/pieces';
import { locOf } from '../common/location';
import type { VehicleDef } from '../common/statics';
import { PHASE_DECISION, askPhaseOwner } from '../common/turn';
import { moveInternals, moveState } from '../sk1/movement';
import { T, isGoodOrder, mmc, pieceOf, setTags, sideNationalities, smc } from '../sk1/status';
import { scenarioDate } from '../sk2/ammo';
import { T3, isAbandoned, isWreck, vehicle } from '../sk3/status';
import { freshId } from './freshId';
import { isHalftrackLike } from './halftracks';
import { UNLOADED_FROM } from './passengers';
import { NO_CAPTURED_PENALTY } from './scrounge';
import { WPN_DISABLED, disabledWeapons, isWeaponDisabled, markDisabled, vehicleMgPiece, type VehicleWeaponKey } from './vehicleDisabled';

/*
 * SW Removal (ASLRB D6.631, D6.83, and the Vehicle Notes that name what may be Removed). Full ASL only.
 * - D6.631: "A crew abandoning (5.41) an armored halftrack of that crew's nationality may Remove from the AFV and take with
 *   them (in dm form if possible), that halftrack's MG/mortar armament. The MG takes the form of a MG counter with the same
 *   or less FP as available to the vehicle." The structured `removable` data (`content/src/chapterH.ts`, each entry cited)
 *   names the weapon and the SW it becomes; Q&A to D6.631 turns a 3 FP AAMG into a 3-8 LMG, and the Vehicle Notes give
 *   the rest (German Note 58: the 251/sMG's CMG only as a LMG, its AAMG as a dm HMG by the crew or a Passenger; German
 *   Note 65 and U.S. Note Z: the inherent ATR/PSK/BAZ by the crew or a Passenger; British Note 64: the Carrier C's PIAT,
 *   its MA "Rmvl NA"). A vehicle with no such data (the PzKpfw IVH) Removes nothing. D5.41's "[EXC: a lone SMC; A21.22]"
 *   and a Temporary crew (not "of that crew's nationality") Remove nothing. The removed MG is marked Disabled on the
 *   vehicle (`markDisabled`); a removed inherent SW is gone from it (`carriedRemoved`).
 * - D6.83: "A Carrier HS/crew may also abandon/re-occupy a Carrier along with the Carrier's MG/ATR/mortar as per 6.631"
 *   (D6.83's quick dismount Removes nothing: `asl/carrierCrews.ts`).
 * - "The weapon can be returned and the Abandoned/Disabled counter removed from that AFV by a friendly crew's (with the
 *   appropriate MG/mortar counter) re-entry into the halftrack as per 5.42": the SW keeps `removedFrom` {vehicle, weapon};
 *   a crew holding it that re-enters (`move.reenter`) puts it back (`restoreRemoved`).
 * - "Armament Removable by a Passenger (e.g., the German SPW 251/sMG) is Removed as part of the normal unloading cost
 *   (6.5)": `removal.passenger`, at no further cost, by a Good Order unit that unloaded from the vehicle this MPh, before it
 *   moves on (Q&A D5.341: a Recalled AFV's Passengers may take such weapons as they unload; its crew may not Remove).
 * - U.S. Notes H, I: the M3A1's MA AAMG and secondary AAMG are MG of their own, Removed as a dm .50-cal HMG and a dm MMG
 *   (`AAMG`, `AAMG2`).
 * - British Note 67: the 3-in. mortar Carrier "starts each scenario Inherently carrying a dm 3-in. mortar of the latest
 *   model" (`carriedSw` MTR76, from the counter's "dm 76* MTR"): Removed by its abandoning crew as the dm 76mm mortar Gun
 *   (the [6-36] counter before September 1942, the [3-63] one from then, British Ordnance Note 2), portaged dm (A9.8),
 *   assembled and fired as a Gun; restowed by a crew re-entering with it, only dm ("The MTR must be dm to be restowed").
 *   Its "SA disabled" counter is the carried weapon marked Removed (`carriedRemoved`).
 * - British Note Q: the Carrier B's BATR MA "may be Scrounged/Removed": Removed (`MA`) as the British ATR counter, the MA
 *   Disabled.
 * - British Note I: the M5(a)'s optional MA, "Removed (D6.631) as such (i.e., as a British-colored 8-16 HMG or 4-10 MMG ...;
 *   see A25.35)": the MG(a) counter has the U.S. MMG's values, so it is Removed as the U.S. 4-10 MMG (`am.MMG`), which a
 *   British unit uses free of Captured penalties (A25.35). Only the "1" ROF (.30-cal) MA is in the Listing.
 * Not built: the 3-in. mortar Carrier's DVP of 2 without the MTR (no scenario counts DVP; Chapter F is not built), and U.S. Note Z's crew firing the inherent BAZ from the vehicle "as per C13.8-.81" in
 * place of its normal armament: the inherent BAZ is no piece until Removed, the ordnance shot path fires only a weapon piece
 * manned by Infantry, and the C13.81 Desperation attack would fall on an Inherent crew that is no unit of its own.
 */

/** A weapon of a vehicle that may be Removed: a vehicle weapon key, or `carried` (its inherent SW). */
export type RemovableKey = VehicleWeaponKey | 'carried';
/** SW tag: the vehicle and weapon it was Removed from (JSON `{ vehicle, weapon }`), until a crew puts it back. */
export const REMOVED_FROM = 'removedFrom';
/** Vehicle tag: the inherent SW kinds Removed from it (comma-separated). */
export const CARRIED_REMOVED = 'carriedRemoved';
export const REMOVAL_EVENT = 'asl.removal';
export const RESTORE_EVENT = 'asl.removal.restored';
/**
 * The reason of the `piece.eliminated` that takes a Removed weapon put back off the map. A side that cannot see the vehicle
 * gets that event without `RESTORE_EVENT` (which names the vehicle), so the log words it as the put-back by this reason.
 */
export const RESTORED_REASON = 'returned to its vehicle (ASLRB D6.631)';

export interface Removable {
  weapon: RemovableKey;
  /** The SW type it becomes, and the counter. */
  sw: string;
  defId: string;
  dm: boolean;
  passenger: boolean;
}

/** The inherent SW a vehicle carries at the scenario date (the last of its dated entries whose date has come), or null. */
export function carriedAt(env: QueryEnv, d: VehicleDef): string | null {
  const { year, month } = scenarioDate(env);
  let out: string | null = null;
  for (const c of d.carriedSw ?? []) {
    if (c.from && year !== undefined && (year < c.from.year || (year === c.from.year && month < (c.from.month ?? 1)))) continue;
    out = c.kind;
  }
  return out;
}

/** The SW counter a Removed (or Scrounged, D10.51) weapon becomes: the vehicle nationality's (`nat`), a Bazooka by year (C13.1). */
export function swDefFor(env: QueryEnv, nat: string, sw: string): string | null {
  const counters = statics(env).counters;
  if (sw === 'BAZ') {
    const y = scenarioDate(env).year ?? 1943;
    const id = `${nat}.BAZ${Math.min(45, Math.max(43, y - 1900))}`;
    return counters[id] ? id : null;
  }
  if (sw === 'MTR76') {
    // British Vehicle Note 67: "a dm 3-in. mortar of the latest model"; British Ordnance Note 2: "its range is 6-36
    // initially, but changes to 3-63 in September 1942" (the [6-36] counter `MTR76s`, then `MTR76`).
    const d = scenarioDate(env);
    const late = (d.year ?? 1943) > 1942 || ((d.year ?? 1943) === 1942 && (d.month ?? 12) >= 9);
    const id = `${nat}.${late ? 'MTR76' : 'MTR76s'}`;
    return counters[id] ? id : null;
  }
  // A counter of another nationality, named whole (British Vehicle Note I: the M5(a)'s MA "as a British-colored ... 4-10
  // MMG"; A25.35: the MG(a), which has the U.S. MMG's values).
  const id = sw.includes('.') ? sw : `${nat}.${sw}`;
  return counters[id] ? id : null;
}

export const carriedGone = (v: Piece): string[] => (typeof v.tags[CARRIED_REMOVED] === 'string' && v.tags[CARRIED_REMOVED] ? (v.tags[CARRIED_REMOVED] as string).split(',') : []);

/** What of vehicle `v` may be Removed now, by its crew or (`passenger`) by a Passenger. */
export function removablesOf(env: QueryEnv, v: Piece, by: 'crew' | 'passenger'): Removable[] {
  const d = vehicle(env, v);
  if (!d?.removable || isWreck(v)) return [];
  const out: Removable[] = [];
  const carried = carriedAt(env, d);
  for (const r of d.removable) {
    if (by === 'passenger' && !r.passenger) continue;
    if (r.weapon === 'carried') {
      if (r.sw !== carried || carriedGone(v).includes(r.sw)) continue;
    } else {
      if (isWeaponDisabled(v, r.weapon)) continue;
      if (r.weapon === 'MA' ? v.tags[T3.maDisabled] !== undefined : !vehicleMgPiece(env, v, r.weapon) || vehicleMgPiece(env, v, r.weapon)!.tags[T3.mgDisabled] !== undefined) continue;
    }
    const defId = swDefFor(env, d.nationality, r.sw);
    if (defId) out.push({ weapon: r.weapon, sw: r.sw, defId, dm: !!r.dm, passenger: !!r.passenger });
  }
  return out;
}

/** Why the crew abandoning `vid` may not Remove `keys` (D6.631, D6.83, D5.41, A21.22), or null. */
export function removalIllegal(env: QueryEnv, vid: PieceId, keys: RemovableKey[]): string | null {
  if (!keys.length) return null;
  const v = env.state.pieces[vid];
  const d = v && vehicle(env, v);
  if (!v || !d) return 'Not a vehicle';
  if (!isHalftrackLike(d)) return 'Only an armored halftrack\'s (or a Carrier\'s) crew Removes its armament (ASLRB D6.631, D6.83)';
  // D5.41 "The crew [EXC: a lone SMC; A21.22] may Remove certain weapons".
  if (v.tags['tempCrew'] === 'smc') return 'A lone SMC crew Removes nothing (ASLRB D5.41, A21.22)';
  // A halftrack its side fields uncaptured (a Lend-Lease one too) is of its crew's nationality (`asl/vehicleKills.ts` crewNationality); a
  // captured one's Temporary crew is not.
  if (v.tags['tempCrew'] !== undefined || v.tags['capturedFrom'] !== undefined) return 'Only a crew of the halftrack\'s own nationality Removes its armament (ASLRB D6.631)';
  if (new Set(keys).size !== keys.length) return 'Each weapon once';
  const can = removablesOf(env, v, 'crew');
  for (const k of keys) if (!can.some((r) => r.weapon === k)) return `${k}: nothing to Remove (ASLRB D6.631)`;
  return null;
}

/** Create the SW a Removed weapon becomes, held by `holder`, and take it off the vehicle. */
function removeOne(ctx: Ctx, v: Piece, holder: PieceId, r: Removable, by: 'crew' | 'passenger') {
  const id = freshId(ctx, `${v.side}.${r.sw}`);
  const mg = r.weapon === 'carried' || r.weapon === 'MA' ? undefined : vehicleMgPiece(ctx, v, r.weapon);
  const malf = r.weapon === 'MA' ? v.tags[T.malf] !== undefined : mg?.tags[T.malf] !== undefined;
  // A Lend-Lease vehicle's MG is its side's own once Removed, the counter still the vehicle nationality's: no Captured
  // penalties (as A25.35 has it for a U.S.-built MG Removed by a British unit). A captured vehicle Removes nothing.
  const nats = sideNationalities(ctx, v.side);
  const own = nats.includes(statics(ctx).counters[r.defId]?.nationality ?? '') ? null : nats[0];
  ctx.emit('piece.created', {
    piece: { id, defId: r.defId, side: v.side, loc: { kind: 'held', by: holder }, tags: { [REMOVED_FROM]: JSON.stringify({ vehicle: v.id, weapon: r.weapon }), ...(r.dm ? { [T.dismantled]: true } : {}), ...(malf ? { [T.malf]: true } : {}), ...(own ? { [NO_CAPTURED_PENALTY]: own } : {}) } },
  });
  if (r.weapon === 'carried') setTags(ctx, v.id, { [CARRIED_REMOVED]: [...carriedGone(pieceOf(ctx, v.id)), r.sw].sort().join(',') });
  else markDisabled(ctx, v.id, r.weapon);
  ctx.emit(REMOVAL_EVENT, { vehicle: v.id, weapon: r.weapon, sw: id, defId: r.defId, by: holder, as: by });
}

/** D6.631: the crew `crewId` abandoning `vid` takes `keys` with it. */
export function removeOnAbandon(ctx: Ctx, vid: PieceId, crewId: PieceId, keys: RemovableKey[]) {
  const v = pieceOf(ctx, vid);
  const can = removablesOf(ctx, v, 'crew');
  for (const k of [...keys].sort()) {
    const r = can.find((x) => x.weapon === k);
    if (r) removeOne(ctx, pieceOf(ctx, vid), crewId, r, 'crew');
  }
}

/** The SW `unit` holds that were Removed from `vid`. */
export const removedHeldFor = (env: QueryEnv, unit: PieceId, vid: PieceId): Piece[] =>
  swHeldBy(env.state, unit).filter((w) => typeof w.tags[REMOVED_FROM] === 'string' && (JSON.parse(w.tags[REMOVED_FROM] as string) as { vehicle: string }).vehicle === vid);

/** D6.631: a crew re-entering `vid` with weapons Removed from it puts them back and lifts their Disabled counters. */
export function restoreRemoved(ctx: Ctx, vid: PieceId, crewId: PieceId) {
  for (const w of removedHeldFor(ctx, crewId, vid).sort(byId)) {
    const { weapon } = JSON.parse(w.tags[REMOVED_FROM] as string) as { weapon: RemovableKey };
    const v = pieceOf(ctx, vid);
    // British Vehicle Note 67: "The MTR must be dm to be restowed".
    if (weapon === 'carried' && /\.MTR76s?$/.test(w.defId) && w.tags[T.dismantled] !== true) continue;
    if (weapon === 'carried') {
      const kind = carriedGone(v).filter((k) => !w.defId.endsWith(`.${k}`) && !(k === 'BAZ' && /\.BAZ\d\d$/.test(w.defId)) && !(k === 'MTR76' && /\.MTR76s?$/.test(w.defId)));
      setTags(ctx, vid, { [CARRIED_REMOVED]: kind.length ? kind.join(',') : null });
    } else {
      const left = disabledWeapons(v).filter((k) => k !== weapon);
      setTags(ctx, vid, { [WPN_DISABLED]: left.length ? left.join(',') : null, ...(weapon === 'MA' ? { [T3.maDisabled]: null } : {}) });
      const mg = vehicleMgPiece(ctx, v, weapon);
      if (mg) setTags(ctx, mg.id, { [T3.mgDisabled]: null, ...(w.tags[T.malf] !== undefined ? { [T.malf]: true } : {}) });
      if (weapon === 'MA' && w.tags[T.malf] !== undefined) setTags(ctx, vid, { [T.malf]: true });
    }
    ctx.emit('piece.eliminated', { id: w.id, reason: RESTORED_REASON });
    ctx.emit(RESTORE_EVENT, { vehicle: vid, weapon, sw: w.id, by: crewId });
  }
}

export type RemovalAction = Action & { type: 'removal.passenger'; unit: PieceId; vehicle: PieceId; weapon: RemovableKey };

/** Why `unit`, which unloaded from `vid`, may not Remove `weapon` now (D6.631), or null. */
export function passengerRemovalIllegal(env: QueryEnv, unit: PieceId, vid: PieceId, weapon: RemovableKey): string | null {
  if (env.state.phase !== 'MPh') return 'A Passenger Removes armament as it unloads, in the MPh (ASLRB D6.631, D6.5)';
  const p = env.state.pieces[unit];
  const v = env.state.pieces[vid];
  if (!p || !v || !vehicle(env, v)) return 'Not a unit and a vehicle';
  if (p.side !== env.state.attacker || v.side !== p.side) return 'Not your units';
  if (p.tags[UNLOADED_FROM] !== vid) return 'Only a Passenger unloading from it this MPh Removes its armament (ASLRB D6.631)';
  // D6.83: a crew that dismounted quickly (the vehicle is Abandoned) Removes nothing.
  if (isAbandoned(v)) return 'A crew that dismounted quickly may not Remove the vehicle armament (ASLRB D6.83)';
  if (!mmc(env, p) && !smc(env, p)) return 'Not Personnel';
  if (!isGoodOrder(env, p)) return 'A broken unit Removes nothing';
  if (p.loc.kind !== 'hex' || locOf(env.state, p) !== locOf(env.state, v)) return 'It has left the vehicle\'s Location';
  const ms = moveState(env);
  if (ms && !ms.units.includes(vid)) return 'Finish moving the current stack first';
  if (!removablesOf(env, v, 'passenger').some((r) => r.weapon === weapon)) return `${weapon}: nothing a Passenger may Remove (ASLRB D6.631)`;
  return null;
}

export const aslRemovalModule: RuleModule = {
  id: 'asl.removal',
  ref: 'ASLRB D6.631, D6.83',
  summary: 'SW Removal: an abandoning crew takes its armored halftrack\'s or Carrier\'s MG (or inherent SW) along as a SW, a Passenger takes what its Vehicle Note allows as it unloads, and a crew re-entering with it puts it back.',
  requires: ['asl.passengers'],
  install(r) {
    r.event<{ vehicle: PieceId; weapon: RemovableKey; sw: PieceId; defId: string; by: PieceId; as: 'crew' | 'passenger' }>({ type: REMOVAL_EVENT, apply() {} });
    r.event<{ vehicle: PieceId; weapon: RemovableKey; sw: PieceId; by: PieceId }>({ type: RESTORE_EVENT, apply() {} });
    r.action<RemovalAction>({
      type: 'removal.passenger',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh') return [];
        const out: Omit<RemovalAction, 'side' | 'decisionId'>[] = [];
        for (const p of Object.values(env.state.pieces).sort(byId)) {
          const vid = p.tags[UNLOADED_FROM];
          if (p.side !== env.state.attacker || typeof vid !== 'string' || !env.state.pieces[vid]) continue;
          for (const r of removablesOf(env, pieceOf(env, vid), 'passenger')) if (!passengerRemovalIllegal(env, p.id, vid, r.weapon)) out.push({ type: 'removal.passenger', unit: p.id, vehicle: vid, weapon: r.weapon });
        }
        return out;
      },
      validate: (env, a) => passengerRemovalIllegal(env, a.unit, a.vehicle, a.weapon),
      resolve(ctx, a) {
        const v = pieceOf(ctx, a.vehicle);
        const rm = removablesOf(ctx, v, 'passenger').find((x) => x.weapon === a.weapon)!;
        removeOne(ctx, v, a.unit, rm, 'passenger');
        // Part of the unloading cost: no MF, and the unit may still move on (D6.631, D6.5).
        if (moveState(ctx)) {
          moveInternals.reAskMover(ctx);
          return;
        }
        ctx.popDecision();
        askPhaseOwner(ctx, ctx.state.attacker);
      },
    });
  },
};
