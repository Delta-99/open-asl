import type { Action, Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { hexOfLoc, locOf, parseLoc, type LocId } from '../common/location';
import { byId, otherSide, personnelAt, statics, swHeldBy, unpossessedWeaponsAt, vehiclesAt } from '../common/pieces';
import { PHASE_DECISION } from '../common/turn';
import { P as MP, type RandomSelectFn } from '../sk1/morale';
import { FP, type FireDeclaration, type FireOutcome, type ResolveFireFn } from '../sk1/fire';
import { knownEnemyOccupantsAt } from '../sk1/known';
import { MOVE_BEFORE_FIRST_FIRE, MOVE_BEFORE_RESUME, MOVE_BYPASS, MOVE_ENTER, MOVE_FINISH, moveInternals, moveState, type MoveBypassFn, type MoveEnterFn, type MoveFinishFn, type MoveHoldFn, type MoveState, type VehicleMoveState, type VehicleOvrDecl } from '../sk1/movement';
import { T, fireMarker, gun, inherentOf, isBroken, isPinned, mmc, pieceOf, setTags, smc, sw, weapon } from '../sk1/status';
import { T3, crewCanAct, hasStunPlus1, inMotion, isBogged, isCe, isMobile, isWreck, vehicle } from '../sk3/status';
import { vehicleMgOf, vehicleMgUnavailable } from '../sk3/vehicleMg';
import { isMinimumMoveInto, movingVehicle, spendVehicle } from '../sk3/vehicleMove';
import { applyVehicleEffect } from '../sk3/vehicleStatus';
import { armorLeaderOf } from './armorLeaders';
import { czShownAt } from './concealment';
import { isHalftrackLike, passengersCe } from './halftracks';
import { isRider, passengersOf, prcOf } from './passengers';
import { vulnerablePrcOf } from './prc';
import { prcFireRefusal, prcVehicleOf } from './prcFire';
import { isVehicleFtPiece } from './vehicularFt';
import { armoredAssaultLeaveForOvr } from './armoredAssault';
import { setDcRandomDestruction } from './dcDetonate';
import { setDcRecords } from './dcSet';
import { isEntrenched } from './entrenchments';
import { isLimbered } from './limber';
import { vbmTag } from './vbm';
import { woodsPartialsAt } from './woodsTb';
import { isRoadHex, isWoodsRoad, terrainOf } from '../sk1/terrain';
import { markCcWhereShared } from './tpbf';
import { crossingOf, hexsideKindBetween, vehicleCrossing } from './hexsideTerrain';

/*
 * Vehicular Overrun (ASLRB D7.1-D7.17). Full ASL only: neither Starter Kit rulebook has an Overrun.
 * - D7.1 "An OVR is a form of Bounding First Fire. A vehicle that enters an enemy-occupied Location during the MPh can attack
 *   that Location's occupant(s) by expending one-fourth (FRU) of its printed MP allotment therein and announcing an OVR":
 *   a `move.step` with `vovr` (the entry plus ¼ of the printed MP, `move.stepCost` with `ovr`), or, after an entry into a
 *   Location with no Known enemy unit (A12.41), `vmove.ovr` in place. Not by a wagon (it expends MF), never into a pillbox (a
 *   vehicle cannot enter one, so its occupants are never in the Location overrun, B30.34).
 * - "provided it (and its PRC) is not already marked with a Bounding Fire counter [EXC: 7.14]": refused after any Bounding
 *   First Fire of the vehicle or its PRC this MPh other than an Overrun (Q&A [K33] to D3.3, D3.51 & D7: a MA that kept its
 *   ROF has no counter, yet "No OVR").
 * - "the OVR is resolved on the IFT immediately after the MP expenditure [EXC: Bog DR, and defensive First Fire other than
 *   Reaction Fire (7.2), prompted by that MP expenditure ... are resolved first]": declared with the entry (ext `asl.ovr`),
 *   the Bog Check, the A12.41 PAATC, `OVR_BEFORE` (OVR Prevention, C5.64), the DEFENDER's Defensive First Fire, then the OVR
 *   when the mover would get the decision back (`MOVE_BEFORE_RESUME`), then `OVR_AFTER` (Reaction Fire, D7.2). A Bog that
 *   leaves it outside the hex cancels it (Q&A [K33] to D7.1/D7.11/D7.15).
 * - D7.11 FP: the base (1 unarmored, 2 AFV, 4 an AFV whose MA is manned and functioning and not a MG, FT, MTR, ATR or
 *   IFE-capable; an ATR MA adds nothing, Q&A [K33] to C13.25), plus every manned and functioning MG/IFE tripled and halved
 *   (no RMG, D1.81/D1.82), the PRC that add (CE armored halftrack or Carrier Passengers ½, all others ¼, tripled; D6.72,
 *   D6.8, D6.22), the FT unmodified; or the FT alone (`ftOnly`, D7.15: no TEM). Frozen at the declaration ("combat results vs
 *   Passengers/Riders after an OVR declaration do not affect the OVR FP"), halved if the vehicle is no longer Mobile or is
 *   destroyed when it resolves (Q&A [J1] to D7.11: a broken or eliminated crew halves, a pinned or forced-BU one does not); no
 *   Motion/Non-Stopped halving.
 * - D7.12-D7.14: an AFV is no target but its Vulnerable PRC and CE crew are; +2 vs a Motion vehicle and its PRC; no OVR in
 *   Reverse; a Minimum Move spends all MP (D2.15) so carries none; after an OVR its weapons fire only in another OVR this
 *   MPh (Q&A [An91; An95w; An96] to D7.13); another OVR after leaving the hex (D7.14). Each vehicle attacks alone.
 * - D7.15 TEM: the Location's (none for a FT-only OVR); FFMO -1 vs Infantry in an Open Ground hex, cumulative with TEM.
 * - D7.16 leadership: the vehicle's Armor Leader, or a Passenger leader when other Passengers add FP (D6.65), never both.
 * - D7.17: an Original DR ≥ the B#/X# of a contributing weapon (12 for every one, the MA included) malfunctions one, by
 *   Random Selection among several (A9.71); with none to malfunction, a 12 immobilizes the vehicle (D8.1).
 */

declare module '@asl/engine' {
  interface QueryCatalog {
    /**
     * The base FP of `vehicle`'s Overrun (ASLRB D7.11): one for an unarmored vehicle, two for an AFV, four for an AFV whose MA is
     * manned and functioning and is not a MG, FT, MTR, ATR or IFE-capable.
     */
    'vehicle.ovrBaseFp': { ctx: { vehicle: PieceId }; value: number };
  }
}

/** Ext key of the Overrun being made (`PendingOvr`). */
export const OVR_EXT = 'asl.ovr';
/** Ext key: the Overrun declared with a Bypass step, from the step to its entry (ASLRB D7.13). */
const VBM_DECL_EXT = 'asl.ovr.vbmDecl';
/** Ext key: the moving vehicle whose entry made hidden units take the A12.41 PAATC (`at`: the `trail` length of that entry). */
const PAATC_EXT = 'asl.ovr.paatc';
/** The entry (`at`, of the moving vehicle's trail) whose A12.41 choice was answered: by the PAATC, or by revealing (`voluntary`). */
interface PaatcRec {
  vehicle: PieceId;
  at: number;
  voluntary?: true;
}
/** Tag: the vehicle has made an Overrun this MPh (ASLRB D7.13, D7.14); off as the MPh ends. */
export const OVR_USED = 'ovrUsed';
/**
 * Procedures run with the Overrun declared, before (`OVR_BEFORE`: OVR Prevention, ASLRB C5.64) and after (`OVR_AFTER`: the
 * Reaction Fire window, D7.2) it is resolved: true when a module holds the flow; it resumes with `resumeOvr`.
 */
export const OVR_BEFORE = 'asl.ovr.before';
export const OVR_AFTER = 'asl.ovr.after';
export type OvrHoldFn = (ctx: Ctx, ovr: PendingOvr) => boolean;

export const OVR_DECLARED = 'asl.ovr.declared';
export const OVR_CANCELLED = 'asl.ovr.cancelled';
export const OVR_RESOLVED = 'asl.ovr.resolved';
export const OVR_MALFUNCTION = 'asl.ovr.malfunction';

/** The FP of an Overrun by source, frozen at its declaration (ASLRB D7.11). */
export interface OvrFp {
  base: number;
  mg: number;
  ife: number;
  ft: number;
  prc: number;
  total: number;
}

/** The Overrun being made (ext `asl.ovr`). */
export interface PendingOvr {
  vehicle: PieceId;
  side: SideId;
  loc: LocId;
  /** The move it belongs to (`MoveState.stack`). */
  moveStack: number | string;
  /** The `trail` length of the expenditure that declared it. */
  entry: number;
  fp: OvrFp;
  /** The weapons whose FP it uses (the MA when its base 4 counts, each MG/IFE, the FT). */
  weapons: PieceId[];
  /** The Passengers/Riders adding their FP. */
  prc: PieceId[];
  ftOnly?: true;
  /** The MP the Overrun itself cost (¼ of the printed MP allotment, FRU). */
  mp: number;
  phase: 'before' | 'reaction';
  /** The hex it entered the Location from (ASLRB D7.15: a wall/hedge TEM only across the hexside it crossed). */
  from?: HexId;
  /** Made by a vehicle entering the hex in Bypass: only enemy units in Bypass there are attacked (ASLRB D7.13, D2.33). */
  vbm?: true;
  /** `OVR_BEFORE` has been run for it. */
  beforeDone?: true;
  /** Why the FP is halved (ASLRB D7.11), once it is: the vehicle was destroyed, or Immobilized, before the OVR resolved. */
  halved?: OvrHalving[];
  /** DEFENDER units that must make Reaction Fire (ASLRB D7.212, D7.221, D7.23). */
  must?: PieceId[];
  /** DEFENDER units that made Reaction Fire on this expenditure (ASLRB D7.2). */
  rfBy?: PieceId[];
  /** DEFENDER units that failed the Reaction Fire PAATC (ASLRB D7.21). */
  paatcFailed?: PieceId[];
}

export type VehicleOvrAction = Action & { type: 'vmove.ovr'; prc?: PieceId[]; ftOnly?: true };

/** The Overrun being made, or null. */
export function pendingOvr(env: QueryEnv): PendingOvr | null {
  return (env.state.ext[OVR_EXT] as PendingOvr | undefined) ?? null;
}
const setOvr = (ctx: Ctx, ovr: PendingOvr | null) => ctx.emit(OVR_EXT, { ovr });

// ---------------------------------------------------------------- what the vehicle brings (D7.11)

const isWagon = (env: QueryEnv, v: Piece) => vehicle(env, v)?.vehicleClass === 'wagon';
const fullyTracked = (env: QueryEnv, v: Piece) => {
  const d = vehicle(env, v);
  return !!d && d.tracked && !d.unarmored && !d.movementType;
};

/** Whether `v`'s MA is manned and functioning (ASLRB D7.11, fn 9): its crew can act, it is neither malfunctioned nor disabled. */
const maFunctioning = (env: QueryEnv, v: Piece) => !!vehicle(env, v)?.ma && crewCanAct(v) && v.tags[T.malf] === undefined && v.tags[T3.maDisabled] === undefined;

/** The default `vehicle.ovrBaseFp` (ASLRB D7.11). */
function baseFpOf(env: QueryEnv, v: Piece): number {
  const d = vehicle(env, v);
  if (!d) return 0;
  if (d.unarmored) return 1;
  const ma = d.ma;
  const four = !!ma && maFunctioning(env, v) && !['MG', 'MTR', 'ATR'].includes(ma.type) && !d.ft?.ma && !d.maMg && ma.ife === undefined && !d.ovrMaNotFunctioning;
  return four ? 4 : 2;
}

const malfOrDisabled = (w: Piece) => w.tags[T.malf] !== undefined || w.tags[T3.mgDisabled] !== undefined;

/** The MGs adding their FP: every manned and functioning one but an RMG (ASLRB D7.11, D1.81, D1.82); an AAMG only CE. */
function ovrMgs(env: QueryEnv, v: Piece): PieceId[] {
  if (!crewCanAct(v)) return [];
  return swHeldBy(env.state, v.id)
    .filter((w) => {
      const mg = vehicleMgOf(env, w.id);
      if (!mg || mg.kind === 'rmg' || isVehicleFtPiece(env, w) || malfOrDisabled(w)) return false;
      // Nor a "VCA ≤ level NA" CMG (Q&A to U.S. Vehicle Note V).
      if (mg.kind === 'cmg' && vehicle(env, v)?.vcaLevelNa) return false;
      return !vehicleMgUnavailable(env, w.id);
    })
    .map((w) => w.id)
    .sort();
}
/**
 * Whether the MA's IFE adds to the OVR (ASLRB D7.11 "all manned and functioning MG/IFE armament"); not a MA that may not
 * fire within the VCA at its own level (Q&A to U.S. Vehicle Note V: "Can such a weapon ... attack in OVR? A. No.").
 */
const ovrIfe = (env: QueryEnv, v: Piece): number => (maFunctioning(env, v) && !vehicle(env, v)?.vcaLevelNa ? (vehicle(env, v)?.ma?.ife ?? 0) : 0);
/** The vehicle's functioning FT, if any. */
function ovrFt(env: QueryEnv, v: Piece): Piece | undefined {
  if (!crewCanAct(v)) return undefined;
  return swHeldBy(env.state, v.id).find((w) => isVehicleFtPiece(env, w) && !malfOrDisabled(w));
}

/** The PRC of `v` that may add their FP to an Overrun of `loc` (ASLRB D7.11): those able to fire (D6.61: not BU), with FP. */
export function ovrPrcCandidates(env: QueryEnv, v: Piece, loc: LocId): PieceId[] {
  return prcOf(env, v.id)
    .filter((p) => (inherentOf(env, p)?.fp ?? 0) > 0 && !isBroken(p) && !isPinned(p) && !prcFireRefusal(env, p.id, 'bounding', undefined, { target: loc }))
    .map((p) => p.id)
    .sort();
}
/** The share of its printed FP a PRC adds (ASLRB D7.11: ½ CE armored halftrack/Carrier Passengers, ¼ all others; D6.72, D6.8). */
const prcShare = (env: QueryEnv, v: Piece, unit: Piece): number => (!isRider(unit) && isHalftrackLike(vehicle(env, v)) && passengersCe(env, v) ? 1 / 2 : 1 / 4);

/** The FP an Overrun by `v` with `decl` would have, by source, and the weapons and PRC it uses (ASLRB D7.11). */
export function ovrFp(env: QueryEnv, v: Piece, loc: LocId, decl: VehicleOvrDecl): { fp: OvrFp; weapons: PieceId[]; prc: PieceId[] } {
  const ft = ovrFt(env, v);
  const ftFp = ft ? (sw(env, ft)?.fp ?? 0) : 0;
  if (decl.ftOnly) return { fp: { base: 0, mg: 0, ife: 0, ft: ftFp, prc: 0, total: ftFp }, weapons: ft ? [ft.id] : [], prc: [] };
  const base = env.query('vehicle.ovrBaseFp', { vehicle: v.id }, baseFpOf(env, v));
  const mgs = ovrMgs(env, v);
  const mg = (mgs.reduce((s, id) => s + (sw(env, pieceOf(env, id))?.fp ?? 0), 0) * 3) / 2;
  const ifeRaw = ovrIfe(env, v);
  const ife = (ifeRaw * 3) / 2;
  const allowed = new Set(ovrPrcCandidates(env, v, loc));
  const prc = (decl.prc ?? []).filter((u) => allowed.has(u)).sort();
  const prcFp = prc.reduce((s, u) => {
    const p = pieceOf(env, u);
    return s + (inherentOf(env, p)?.fp ?? 0) * prcShare(env, v, p) * 3;
  }, 0);
  const weapons = [...(base === 4 || ifeRaw > 0 ? [v.id] : []), ...mgs, ...(ft ? [ft.id] : [])];
  return { fp: { base, mg, ife, ft: ftFp, prc: prcFp, total: base + mg + ife + ftFp + prcFp }, weapons, prc };
}

/**
 * D15.43 "Sidecars may even make an OVR (∆) in the same manner as any unarmored vehicle, adding 1/4 of their Riders' FP
 * (subject to TPBF) to the attack": the base 1 of an unarmored vehicle and the Riders' ¼ tripled (`prcShare`); a cycle makes none.
 */
const cycleNoOvr = (env: QueryEnv, v: Piece): boolean => {
  const m = vehicle(env, v)?.motorcycle;
  return !!m && !m.sidecar;
};

/** The ¼ of the printed MP allotment an Overrun costs (ASLRB D7.1: FRU). */
export const ovrMp = (env: QueryEnv, v: Piece): number => Math.ceil((vehicle(env, v)?.mp ?? 0) / 4);

// ---------------------------------------------------------------- targets (D7.12)

/** Whether an AFV `a` has something an Overrun's IFT attack can reach: its CE or Open-Topped crew, or Vulnerable PRC (D7.12). */
const afvExposed = (env: QueryEnv, a: Piece) => isCe(a) || !!vehicle(env, a)?.openTopped || vulnerablePrcOf(env, a.id).length > 0;

/**
 * The units of `side`'s enemy in `loc` an Overrun attacks (ASLRB D7.12): its Personnel, unarmored vehicles, and the AFVs with a
 * CE crew or Vulnerable PRC (for those, only their crew and PRC). Units in a pillbox are in another Location (B30.34).
 */
export function ovrTargets(env: QueryEnv, loc: LocId, side: SideId, vbm = false): PieceId[] {
  const enemy = (p: Piece) => p.side !== side;
  // D7.13: from Bypass, a DEFENDER in the woods/building obstacle cannot be overrun: only the vehicles in Bypass there.
  const people = vbm ? [] : personnelAt(env, loc).filter(enemy);
  const vehicles = vehiclesAt(env, loc, undefined, true).filter((p) => enemy(p) && (!vbm || !!vbmTag(p)) && (vehicle(env, p)?.unarmored || afvExposed(env, p)));
  return [...people, ...vehicles].map((p) => p.id).sort();
}

/** Whether an attackable enemy unit is Known in `loc` to `side` (ASLRB D7.1, A12.41). */
function knownTargetAt(env: QueryEnv, loc: LocId, side: SideId, vbm = false): boolean {
  const known = new Set(knownEnemyOccupantsAt(env, loc, side).map((p) => p.id));
  return ovrTargets(env, loc, side, vbm).some((id) => known.has(id));
}
/** The enemy Guns and SW lying visible and unpossessed in `loc` (ASLRB A9.74). */
function visibleWeaponsAt(env: QueryEnv, loc: LocId, side: SideId): Piece[] {
  return unpossessedWeaponsAt(env, loc).filter((w) => w.side !== side && w.tags['hip'] !== true);
}
/**
 * Whether the moving vehicle `v` could overrun `loc` on what its side may see (ASLRB D7.1, A12.41, A9.74): a Known attackable
 * enemy unit there, a "?" stack, or (a fully-tracked AFV) a visible enemy Gun/SW lying there.
 */
function publicOvrTarget(env: QueryEnv, v: Piece, loc: LocId, withCz: boolean, vbm = false): boolean {
  if (knownTargetAt(env, loc, v.side, vbm)) return true;
  if (vbm) return false;
  if (withCz && czShownAt(env, loc, otherSideOf(env, v.side)).length > 0) return true;
  return fullyTracked(env, v) && visibleWeaponsAt(env, loc, v.side).length > 0;
}
const otherSideOf = (env: QueryEnv, side: SideId): SideId => otherSide(env.state, side) ?? side;
/** Whether its side sees something in `loc` the vehicle `v` might overrun: a Known target, a "?" stack, a visible weapon (UI). */
export const ovrSeenAt = (env: QueryEnv, v: Piece, loc: LocId): boolean => publicOvrTarget(env, v, loc, true);

// ---------------------------------------------------------------- legality (D7.1, D7.13, D7.14)

/** Why `v` (with its PRC) may not overrun now for having fired Bounding First Fire this MPh other than in an OVR (D7.1, D7.13). */
function bffBar(env: QueryEnv, ms: MoveState & { vehicle: VehicleMoveState }, v: Piece): string | null {
  if (v.tags[OVR_USED] === true) return null;
  const marked = (p: Piece) => fireMarker(p) === 'bff' || p.tags[T.firedSwAs] === 'bff' || swHeldBy(env.state, p.id).some((w) => fireMarker(w) === 'bff');
  const fired = v.tags[T3.bff] !== undefined || !!ms.vehicle.bffFrom || !!ms.vehicle.maBff || marked(v) || prcOf(env, v.id).some(marked);
  return fired ? 'The vehicle (or its PRC) has fired Bounding First Fire this MPh: no OVR (ASLRB D7.1, D7.13)' : null;
}

/** Why the declaration `decl` is not one `v` may make at `loc` (ASLRB D7.11, D7.14, D7.15), or null. */
function declIllegal(env: QueryEnv, v: Piece, loc: LocId, decl: VehicleOvrDecl): string | null {
  if (decl.ftOnly) {
    if (!ovrFt(env, v)) return 'No functioning FT to overrun with (ASLRB D7.15)';
    if (decl.prc?.length) return 'An Overrun with the FT only adds no other FP (ASLRB D7.15)';
    return null;
  }
  const ok = new Set(ovrPrcCandidates(env, v, loc));
  const bad = (decl.prc ?? []).find((u) => !ok.has(u));
  if (bad) return prcOf(env, v.id).some((p) => p.id === bad) ? `${bad} may not add its FP: it cannot fire (ASLRB D7.11, D6.61)` : `${bad} is not aboard this vehicle: each vehicle overruns alone, with its own PRC (ASLRB D7.14)`;
  return null;
}

/** Why the moving vehicle may not make its step into `to` an Overrun with `decl` (ASLRB D7.1-D7.14), or null. */
export function vehicleOvrIllegal(env: QueryEnv, ms: MoveState, to: LocId, decl: VehicleOvrDecl, bypass?: HexId[]): string | null {
  if (env.state.phase !== 'MPh') return 'An Overrun is made in the MPh (ASLRB D7.1)';
  const m = movingVehicle(env);
  if (!m || !ms.vehicle || m.ms.units[0] !== ms.units[0]) return 'Only a moving vehicle overruns (ASLRB D7.1)';
  const v = m.p;
  if (isWagon(env, v)) return 'Wagons expend MF: no OVR (ASLRB D7.1)';
  if (cycleNoOvr(env, v)) return 'A cycle may be ridden through an enemy-occupied hex but not make an OVR: only a sidecar may (ASLRB D15.43)';
  if (parseLoc(to).sub === 'pb') return 'A pillbox may not be overrun: no vehicle can enter its Location (ASLRB D7.1, B30.34)';
  if (ms.vehicle.reverse) return 'An Overrun may not be made using Reverse Movement (ASLRB D7.13)';
  if (bypass) {
    // A12.42: no OVR on a Bypass entry into a concealed enemy's Location; D7.13: only units in Bypass there are targets.
    if (czShownAt(env, to, otherSideOf(env, v.side)).length) return 'An enemy "?" is there: no Overrun on a Bypass entry (ASLRB A12.42)';
    if (!publicOvrTarget(env, v, to, false, true)) return 'From Bypass only enemy units in Bypass there may be overrun, not those in the obstacle (ASLRB D7.13)';
  } else if (!publicOvrTarget(env, v, to, false)) {
    if (czShownAt(env, to, otherSideOf(env, v.side)).length) return 'Only unknown enemy units there: enter first; an Overrun may follow the PAATC (ASLRB D7.1, A12.41)';
    return fullyTracked(env, v) ? 'No Known enemy unit or visible Gun/SW there to overrun (ASLRB D7.1, A9.74)' : 'No Known enemy unit there to overrun (ASLRB D7.1)';
  }
  const bff = bffBar(env, ms as MoveState & { vehicle: VehicleMoveState }, v);
  if (bff) return bff;
  const bad = declIllegal(env, v, to, decl);
  if (bad) return bad;
  if (isMinimumMoveInto(env, ms as MoveState & { vehicle: VehicleMoveState }, to)) return 'A Minimum Move spends all its MP: no MP is left for an Overrun (ASLRB D2.15, D7.1)';
  const cost = env.query('move.stepCost', { ms, to, ovr: true, ...(bypass ? { bypass } : {}) }, 0);
  const left = moveInternals.remaining(ms, v.id);
  if (cost > left) return `Not enough MP: the entry and the Overrun's ${ovrMp(env, v)} MP (¼ of ${vehicle(env, v)!.mp}, FRU) cost ${cost}, ${left} left (ASLRB D7.1, D7.14)`;
  return null;
}

/** Why the moving vehicle may not Overrun where it stands (after an A12.41 entry), or null (ASLRB D7.1, A12.41, D7.14). */
export function ovrHereIllegal(env: QueryEnv, decl: VehicleOvrDecl): string | null {
  if (env.state.phase !== 'MPh') return 'An Overrun is made in the MPh (ASLRB D7.1)';
  const m = movingVehicle(env);
  if (!m || !m.ms.hex) return 'Only a moving vehicle on the map overruns (ASLRB D7.1)';
  const { ms, p: v } = m;
  const loc = locOf(env.state, v)!;
  if (isWagon(env, v)) return 'Wagons expend MF: no OVR (ASLRB D7.1)';
  if (cycleNoOvr(env, v)) return 'A cycle may be ridden through an enemy-occupied hex but not make an OVR: only a sidecar may (ASLRB D15.43)';
  if (ms.halted || !isMobile(v)) return 'The vehicle may no longer move or attack (ASLRB D7.1)';
  if (ms.vehicle.reverse) return 'An Overrun may not be made using Reverse Movement (ASLRB D7.13)';
  if (ms.vehicle.ovrHex === ms.hex) return 'It has overrun this hex: it must leave it before another Overrun here (ASLRB D7.14)';
  // D7.13: "A vehicle may not OVR the hex it begins its MPh in unless it leaves that hex and re-enters it."
  if (ms.vehicle.ovrEntry === undefined && ms.from === null && !ms.hexesEntered) return 'A vehicle may not Overrun the hex it begins its MPh in unless it leaves that hex and re-enters it (ASLRB D7.13)';
  if (ms.vehicle.ovrEntry === undefined || ms.vehicle.ovrEntry !== (ms.trail?.length ?? 0))
    return 'Only right after entering a Location that held no Known enemy unit, before spending any other MP (ASLRB D7.1, A12.41)';
  const rec = env.state.ext[PAATC_EXT] as PaatcRec | undefined;
  // Units that took the PAATC and passed stay unseen; the dice told the ATTACKER they were there. Revealed ones are Known.
  const paatc = !!rec && !rec.voluntary && rec.vehicle === v.id && rec.at === ms.vehicle.ovrEntry;
  if (!paatc && !publicOvrTarget(env, v, loc, true)) return 'No enemy unit to overrun here (ASLRB D7.1)';
  const bff = bffBar(env, ms, v);
  if (bff) return bff;
  const bad = declIllegal(env, v, loc, decl);
  if (bad) return bad;
  const left = moveInternals.remaining(ms, v.id);
  if (ovrMp(env, v) > left) return `Not enough MP: an Overrun costs ${ovrMp(env, v)} MP (¼ of ${vehicle(env, v)!.mp}, FRU), ${left} left (ASLRB D7.1)`;
  return null;
}

/** The Overrun declarations offered for vehicle `v` into `loc`: every PRC able to add, the vehicle alone, the FT alone (D7.11, D7.15). */
export function ovrDeclOptions(env: QueryEnv, v: Piece, loc: LocId): VehicleOvrDecl[] {
  const prc = ovrPrcCandidates(env, v, loc);
  return [prc.length ? { prc } : {}, ...(prc.length ? [{}] : []), ...(ovrFt(env, v) ? [{ ftOnly: true as const }] : [])];
}

/** What an Overrun into `to` would be: its MP, FP by source, targets. */
export interface OvrPreview {
  mp: number;
  fp: OvrFp;
  weapons: PieceId[];
  prc: PieceId[];
  targets: PieceId[];
}

/** The Overrun the moving vehicle would make into `to` with `decl` (in Bypass along `bypass`; the targets as its side knows them), or null where it may not. */
export function ovrPreview(env: QueryEnv, ms: MoveState, to: LocId, decl: VehicleOvrDecl, bypass?: HexId[]): OvrPreview | null {
  const m = movingVehicle(env);
  if (!m) return null;
  const here = m.ms.hex !== null && locOf(env.state, m.p) === to;
  if (here ? ovrHereIllegal(env, decl) : vehicleOvrIllegal(env, ms, to, decl, bypass)) return null;
  const { fp, weapons, prc } = ovrFp(env, m.p, to, decl);
  const known = new Set(knownEnemyOccupantsAt(env, to, m.p.side).map((p) => p.id));
  return { mp: ovrMp(env, m.p), fp, weapons, prc, targets: ovrTargets(env, to, m.p.side, !!bypass).filter((id) => known.has(id)) };
}

// ---------------------------------------------------------------- declaration and resolution

function declare(ctx: Ctx, v: Piece, loc: LocId, entry: number, moveStack: number | string, decl: VehicleOvrDecl, vbm = false, from?: HexId | null) {
  const { fp, weapons, prc } = ovrFp(ctx, v, loc, decl);
  const ovr: PendingOvr = { vehicle: v.id, side: v.side, loc, moveStack, entry, fp, weapons, prc, ...(from ? { from } : {}), ...(decl.ftOnly ? { ftOnly: true as const } : {}), ...(vbm ? { vbm: true as const } : {}), mp: ovrMp(ctx, v), phase: 'before' };
  setOvr(ctx, ovr);
  ctx.emit(OVR_DECLARED, { vehicle: v.id, loc, mp: ovr.mp, fp, weapons, prc, ...(decl.ftOnly ? { ftOnly: true } : {}) });
}

/** Why an Overrun's FP is halved (ASLRB D7.11). */
export type OvrHalving = 'destroyed' | 'immobile' | 'bogged';
const HALVING_TEXT: Record<OvrHalving, string> = {
  destroyed: 'destroyed before it could resolve its OVR',
  immobile: 'Immobile before it could resolve its OVR',
  bogged: 'Bogged before it could resolve its OVR',
};

/** Why the FP of `o` is halved as it resolves (ASLRB D7.11; Q&A [J1] and [K33] to D7.11), none when it is not. */
function halvings(env: QueryEnv, v: Piece): OvrHalving[] {
  if (isWreck(v)) return ['destroyed'];
  // Bogged is not Immobilized (D8.2): the log says which.
  if (!isMobile(v)) return [isBogged(v) ? 'bogged' : 'immobile'];
  return [];
}

/** The IFT column of `fp` FP (the largest column not above it). */
function columnOf(fp: number): number {
  const cols = [1, 2, 4, 6, 8, 12, 16, 20, 24, 30, 36];
  return cols.filter((c) => c <= fp).pop() ?? 0;
}

/** Ext key: the Locations overrun this MPh, by vehicle, with the IFT column used (ASLRB A9.74). */
const DONE_EXT = 'asl.ovr.done';
interface OvrDone {
  vehicle: PieceId;
  loc: LocId;
  column: number;
}
const doneOf = (env: QueryEnv): OvrDone[] => (env.state.ext[DONE_EXT] as OvrDone[] | undefined) ?? [];

/** The enemy Guns and SW in `loc` an OVR by `side` may destroy: unpossessed, not in an entrenchment, no Set DC (ASLRB A9.74). */
function ovrWeaponsAt(env: QueryEnv, loc: LocId, side: SideId): Piece[] {
  const set = new Set(setDcRecords(env).map((r) => r.dc));
  return unpossessedWeaponsAt(env, loc)
    .filter((w) => w.side !== side && !isEntrenched(w) && !set.has(w.id))
    .sort(byId);
}

/** A9.74 Random SW Destruction of `w` by an OVR: a dr on `column` (-1 for a fully-tracked AFV); KIA eliminates, K malfunctions. */
function swDestructionDr(ctx: Ctx, w: Piece, column: number, drm: number, why: string) {
  const dr = ctx.roll(`Random SW Destruction dr for ${w.id} (ASLRB A9.74)`, 1).total;
  const r = statics(ctx).tables.ift(column, dr + drm).kind;
  const x = (weapon(ctx, w) as { x?: number } | null)?.x;
  if (r === 'KIA' || (r === 'K' && (w.tags[T.malf] !== undefined || x !== undefined))) ctx.emit('piece.eliminated', { id: w.id, reason: `destroyed: ${why} (ASLRB A9.74)` });
  else if (r === 'K') setTags(ctx, w.id, { [T.malf]: true });
}

/** Resolve the pending Overrun (ASLRB D7.1, D7.11, D7.17, A9.74): its attack, then its weapons' malfunction or its immobilization. */
function resolveOvr(ctx: Ctx, o: PendingOvr) {
  const v = ctx.state.pieces[o.vehicle];
  if (!v || v.loc.kind !== 'hex' || locOf(ctx.state, v) !== o.loc) {
    ctx.emit(OVR_CANCELLED, { vehicle: o.vehicle, loc: o.loc, reason: !v || v.loc.kind === 'eliminated' ? 'gone' : 'notThere' });
    setOvr(ctx, null);
    return false;
  }
  const halved = halvings(ctx, v);
  const ovr: PendingOvr = { ...o, ...(halved.length ? { halved } : {}) };
  setOvr(ctx, ovr);
  const ft = o.ftOnly ? o.weapons[0] : undefined;
  const tracked = fullyTracked(ctx, v);
  const drm = tracked ? -1 : 0;
  const targets = ovrTargets(ctx, o.loc, o.side, !!o.vbm);
  let dr: number;
  let column: number;
  let empty = false;
  if (targets.length) {
    const decl: FireDeclaration = ft ? { units: [], sw: [ft], target: o.loc, ovr: { vehicle: o.vehicle, ftOnly: true } } : { units: [o.vehicle], sw: [], target: o.loc, ovr: { vehicle: o.vehicle } };
    // D7.13: from Bypass, only the units in Bypass there are attacked: the attack is given its targets.
    const out: FireOutcome = ctx.proc<ResolveFireFn>(FP.resolve)(ctx, decl, 'bounding', o.vbm ? { moving: targets } : undefined);
    dr = out.dr ? out.dr[0] + out.dr[1] : 0;
    column = out.column ?? columnOf(o.fp.total * (halved.length ? 1 / 2 : 1));
    // A9.74: a Final KIA lets the OVR destroy the weapons in the Location: those of the units it eliminated and the
    // unpossessed ones (each with -1 for a fully-tracked AFV), and a Set DC there.
    if (Object.values(out.results).some((r) => r.kind === 'KIA')) {
      for (const w of ovrWeaponsAt(ctx, o.loc, o.side)) if (ctx.state.pieces[w.id]?.loc.kind === 'hex') swDestructionDr(ctx, w, column, drm, 'OVR KIA');
      setDcRandomDestruction(ctx, o.loc, column, drm);
    }
  } else {
    // A9.74: a fully-tracked AFV overrunning a Location devoid of Personnel destroys every Gun/SW there not in an
    // entrenchment; its DR is made for D7.17 only (D7.17: "vs only inanimate objects").
    empty = true;
    column = columnOf(o.fp.total * (halved.length ? 1 / 2 : 1));
    const destroyed = tracked ? ovrWeaponsAt(ctx, o.loc, o.side) : [];
    for (const w of destroyed) ctx.emit('piece.eliminated', { id: w.id, reason: 'destroyed by a fully-tracked AFV OVR (ASLRB A9.74)' });
    dr = ctx.roll(`OVR DR vs ${o.loc} (no Personnel)`).total;
  }
  noteDone(ctx, { vehicle: o.vehicle, loc: o.loc, column });
  ctx.emit(OVR_RESOLVED, { vehicle: o.vehicle, loc: o.loc, fp: o.fp, ...(halved.length ? { halved } : {}), dr, ...(empty ? { empty: true } : {}) });
  marks(ctx, ovr);
  if (!isWreck(pieceOf(ctx, o.vehicle)) && ctx.state.pieces[o.vehicle]?.loc.kind === 'hex') malfunction(ctx, ovr, dr, !ft && !empty);
  return true;
}

function noteDone(ctx: Ctx, d: OvrDone) {
  ctx.emit(DONE_EXT, { done: [...doneOf(ctx).filter((x) => !(x.vehicle === d.vehicle && x.loc === d.loc)), d] });
}

/**
 * A9.74: "An overrunning, fully-tracked AFV which ends its MPh in a target Location may check for Random SW Destruction of
 * unlimbered, NM, and RFNM Guns and abandoned weapons even if the OVR did not result in a KIA unless the weapon is in an
 * entrenchment". Made for every such enemy weapon (never the ATTACKER's own abandoned ones).
 */
function endOfMph(ctx: Ctx, vehicleId: PieceId) {
  const v = ctx.state.pieces[vehicleId];
  if (!v || v.loc.kind !== 'hex') return;
  const here = locOf(ctx.state, v);
  // A7.211: the survivors of an OVR (and the vehicle's PRC) are marked with a CC counter once it ends its MPh there.
  if (doneOf(ctx).some((x) => x.vehicle === vehicleId && x.loc === here)) markCcWhereShared(ctx, [vehicleId]);
  if (isWreck(v)) return;
  const d = doneOf(ctx).find((x) => x.vehicle === vehicleId && x.loc === here);
  if (!d) return;
  if (!fullyTracked(ctx, v)) return;
  for (const w of endOfMphWeapons(ctx, d.loc, v.side)) swDestructionDr(ctx, w, d.column, -1, 'an overrunning fully-tracked AFV ended its MPh there');
}

/**
 * The weapons the A9.74 end-of-MPh check is made for: every enemy weapon abandoned there (QSU Guns included, Q&A [J. Ruud]
 * to A9.74 "unless they are abandoned"), and every manned enemy Gun that is not limbered (unlimbered, NM, RFNM; C10.2) and not
 * QSU (the same Q&A: a QSU Gun is exempt), none in an entrenchment and no Set DC.
 */
function endOfMphWeapons(env: QueryEnv, loc: LocId, side: SideId): Piece[] {
  const manned = personnelAt(env, loc)
    .filter((p) => p.side !== side && !isEntrenched(p))
    .flatMap((p) => swHeldBy(env.state, p.id))
    .filter((w) => {
      const g = gun(env, w);
      return !!g && !sw(env, w) && !g.qsu && !isLimbered(w);
    });
  return [...ovrWeaponsAt(env, loc, side), ...manned].sort(byId);
}

/** The marks an Overrun leaves (ASLRB D7.1, D3.3, D6.5): the vehicle's Bounding Fire counter, each weapon's and PRC's. */
function marks(ctx: Ctx, o: PendingOvr) {
  const v = ctx.state.pieces[o.vehicle];
  if (!v || isWreck(v)) return;
  setTags(ctx, o.vehicle, { [T3.bff]: true, [T3.bffRof]: null, [OVR_USED]: true });
  for (const id of o.weapons) if (id !== o.vehicle && ctx.state.pieces[id] && !fireMarker(pieceOf(ctx, id))) setTags(ctx, id, { [T.fire]: 'bff' });
  for (const id of o.prc) {
    const p = ctx.state.pieces[id];
    if (p && p.loc.kind !== 'eliminated' && prcVehicleOf(ctx, p)?.id === o.vehicle && fireMarker(p) !== 'bff') setTags(ctx, id, { [T.fire]: 'bff' });
  }
}

/** The breakdown number of weapon `id` in an Overrun (ASLRB D7.17): its B# (or a FT's X#), 12 when it has none. */
function ovrB(env: QueryEnv, id: PieceId, vehicleId: PieceId): number {
  if (id === vehicleId) return vehicle(env, pieceOf(env, id))?.ma?.b ?? 12;
  const w = weapon(env, pieceOf(env, id));
  return (w as { b?: number; x?: number } | null)?.b ?? (w as { x?: number } | null)?.x ?? 12;
}

/** D7.17: one contributing weapon malfunctions (A9.71), or a 12 with none able to immobilizes the vehicle (D8.1). */
function malfunction(ctx: Ctx, o: PendingOvr, dr: number, weaponsCount: boolean) {
  // A FT-only OVR breaks its FT down through its own X# (A22.3), as any FT attack.
  if (o.ftOnly) return;
  const hit = weaponsCount ? o.weapons.filter((id) => ctx.state.pieces[id] && dr >= ovrB(ctx, id, o.vehicle)) : [];
  if (hit.length) {
    const picks = hit.length > 1 ? ctx.proc<RandomSelectFn>(MP.randomSelect)(ctx, hit, 1, 'OVR weapon malfunction (ASLRB A9.71, D7.17)') : hit;
    for (const id of picks) {
      const isFt = isVehicleFtPiece(ctx, pieceOf(ctx, id));
      const x = id === o.vehicle ? undefined : (weapon(ctx, pieceOf(ctx, id)) as { x?: number } | null)?.x;
      // An X# reached eliminates (A.11): a vehicle's own FT is disabled for good.
      if (isFt || (x !== undefined && dr >= x)) setTags(ctx, id, { [T3.mgDisabled]: true });
      else setTags(ctx, id, { [T.malf]: true });
      ctx.emit(OVR_MALFUNCTION, { vehicle: o.vehicle, weapon: id, dr, ...(isFt || (x !== undefined && dr >= x) ? { disabled: true } : {}) });
    }
    return;
  }
  if (dr !== 12) return;
  applyVehicleEffect(ctx, o.vehicle, 'immobilized', 'OVR Original DR 12 (ASLRB D7.17, D8.1)');
  ctx.emit(OVR_MALFUNCTION, { vehicle: o.vehicle, immobilized: true, dr });
}

/**
 * Carry on with the Overrun after a hold (`OVR_BEFORE`/`OVR_AFTER`) is done: before it, the DEFENDER's Defensive First Fire on
 * the expenditure; after the Reaction Fire, the mover's decision.
 */
export function resumeOvr(ctx: Ctx) {
  const o = pendingOvr(ctx);
  if (o?.phase === 'before') {
    moveInternals.pruneMovers(ctx);
    if (!moveState(ctx)) return moveInternals.reAskMover(ctx);
    if (!ctx.proc<MoveHoldFn>(MOVE_BEFORE_FIRST_FIRE)(ctx)) moveInternals.offerFirstFire(ctx);
    return;
  }
  if (o) setOvr(ctx, null);
  moveInternals.reAskMover(ctx);
}

// ---------------------------------------------------------------- module

export const aslVehicleOvrModule: RuleModule = {
  id: 'asl.vehicleOvr',
  ref: 'ASLRB D7.1-D7.17',
  summary: 'Vehicular Overrun: declaration with the entry, MP, FP, targets, TEM, resolution after Defensive First Fire, Reaction Fire hold.',
  requires: ['sk1.movement'],
  install(r) {
    r.procedure<OvrHoldFn>(OVR_BEFORE, () => () => false);
    r.procedure<OvrHoldFn>(OVR_AFTER, () => () => false);
    r.event<{ ovr: PendingOvr | null }>({
      type: OVR_EXT,
      apply(d, p) {
        if (p.ovr) d.ext[OVR_EXT] = p.ovr as never;
        else delete d.ext[OVR_EXT];
      },
    });
    r.event<{ rec: PaatcRec | null }>({
      type: PAATC_EXT,
      apply(d, p) {
        if (p.rec) d.ext[PAATC_EXT] = p.rec as never;
        else delete d.ext[PAATC_EXT];
      },
    });
    r.event<{ done: OvrDone[] | null }>({
      type: DONE_EXT,
      apply(d, p) {
        if (p.done?.length) d.ext[DONE_EXT] = p.done as never;
        else delete d.ext[DONE_EXT];
      },
    });
    r.event<{ decl: VehicleOvrDecl | null }>({
      type: VBM_DECL_EXT,
      apply(d, p) {
        if (p.decl) d.ext[VBM_DECL_EXT] = p.decl as never;
        else delete d.ext[VBM_DECL_EXT];
      },
    });
    r.event({ type: OVR_DECLARED, apply() {} });
    r.event({ type: OVR_CANCELLED, apply() {} });
    r.event({ type: OVR_RESOLVED, apply() {} });
    r.event({ type: OVR_MALFUNCTION, apply() {} });


    // ---------------------------------------------------------------- the step (D7.1)
    r.contribute({
      id: 'asl.ovr.mp',
      query: 'move.stepCost',
      layer: 950,
      ref: 'ASLRB D7.1',
      label: '+¼ MP allotment (Overrun)',
      when: ({ ms, ovr }) => !!ovr && !!ms.vehicle,
      apply: (v, { ms }, env) => v + ovrMp(env, pieceOf(env, ms.units[0]!)),
    });
    // Layer 0 replaces the Starter Kit's refusal (no Overrun there, the query's default); later layers may add their own.
    r.contribute({ id: 'asl.ovr.stepIllegal', query: 'move.vovrIllegal', layer: 0, ref: 'ASLRB D7.1', apply: (_v, { ms, to, decl, bypass }, env) => vehicleOvrIllegal(env, ms, to, decl, bypass) });
    // A Bypass entry may carry an OVR of the enemy units in Bypass there (D7.13, D2.33).
    r.contribute({
      id: 'asl.ovr.bypassVariants',
      query: 'move.bypassSteps',
      layer: 900,
      ref: 'ASLRB D7.13, D2.33, A12.42',
      apply(v, { ms }, env) {
        const m = ms.vehicle ? movingVehicle(env) : null;
        if (!m || env.state.phase !== 'MPh') return v;
        const extra = v.flatMap((st) => {
          if (st.vovr || hexOfLoc(st.to) === m.ms.hex) return [];
          return ovrDeclOptions(env, m.p, st.to)
            .filter((d) => !vehicleOvrIllegal(env, ms, st.to, d, st.bypass))
            .map((vovr) => ({ ...st, vovr }));
        });
        return [...v, ...extra];
      },
    });
    r.procedure<MoveBypassFn>(MOVE_BYPASS, (next) => (ctx, ms, to, bypass, cost) => {
      const { vovrDecl, ...rest } = ms;
      if (!vovrDecl) return next?.(ctx, ms, to, bypass, cost);
      ctx.emit(VBM_DECL_EXT, { decl: vovrDecl });
      next?.(ctx, rest as MoveState, to, bypass, cost);
      if (ctx.state.ext[VBM_DECL_EXT]) ctx.emit(VBM_DECL_EXT, { decl: null });
    });
    r.contribute({
      id: 'asl.ovr.stepVariants',
      query: 'move.stepVariants',
      ref: 'ASLRB D7.1, D7.11, D7.15',
      apply(v, { ms, to }, env) {
        const m = ms.vehicle ? movingVehicle(env) : null;
        if (!m || env.state.phase !== 'MPh' || !publicOvrTarget(env, m.p, to, false)) return v;
        return [...v, ...ovrDeclOptions(env, m.p, to).map((vovr) => ({ type: 'move.step' as const, to, vovr }))];
      },
    });

    r.procedure<MoveEnterFn>(MOVE_ENTER, (next) => (ctx, msIn, to, cost, woods, extra) => {
      const { vovrDecl: fromStep, ...rest } = extra ?? {};
      const { vovrDecl: _d, ...msRest } = msIn;
      void _d;
      let ms = msRest as MoveState;
      const viaVbm = ctx.state.ext[VBM_DECL_EXT] as VehicleOvrDecl | undefined;
      if (viaVbm) ctx.emit(VBM_DECL_EXT, { decl: null });
      const vovrDecl = fromStep ?? viaVbm;
      const m = ms.vehicle ? movingVehicle(ctx) : null;
      if (!m || !ms.vehicle) return next!(ctx, ms, to, cost, woods, extra ? rest : undefined);
      // A wall/hedge/bocage hexside is crossed first, an expenditure of its own (B9.4, D4.3): the Overrun goes with the
      // entry that follows it, or with nothing if the crossing leaves it bogged in the hex it left (Q&A [K33-ML] to B9.4 & D7).
      if (vovrDecl && ms.hex && !vbmTag(pieceOf(ctx, m.p.id))) {
        const rec = crossingOf(ctx);
        const crossed = !!rec && rec.vehicle === m.p.id && rec.to === hexOfLoc(to) && rec.from === ms.hex;
        const x = crossed ? null : vehicleCrossing(ctx, m.p, ms.hex, hexOfLoc(to));
        if (x && !('refusal' in x)) return next!(ctx, ms, to, cost, woods, { ...rest, vovrDecl });
      }
      const entry = (ms.trail?.length ?? 0) + 1;
      const inBypass = vbmTag(pieceOf(ctx, m.p.id))?.hex === hexOfLoc(to);
      // A Location held no attackable enemy unit, "?" or weapon its side could see as it was entered: an Overrun may still
      // follow there, after the A12.41 PAATC (`vmove.ovr`); never after a Bypass entry (A12.42). The A12.41 choice is made
      // before this (the "?" windows wrap the entry): units it revealed, by a failed PAATC or voluntarily, were not Known as
      // the Location was entered, and "after which the vehicle may conduct an OVR if able to" (A12.41).
      const rec = ctx.state.ext[PAATC_EXT] as PaatcRec | undefined;
      const a1241 = !!rec && rec.vehicle === m.p.id && rec.at === entry;
      const later = !vovrDecl && !inBypass && (a1241 || !publicOvrTarget(ctx, m.p, to, false));
      // Armored Assault Infantry may not go into the overrun Location with it (Q&A [K33] to D7 & D9.31).
      if (vovrDecl) ms = armoredAssaultLeaveForOvr(ctx) ?? ms;
      const base = rest.vehicle ?? ms.vehicle ?? msIn.vehicle!;
      const { ovrEntry: _e, ovrHex: _h, ...vbase } = base;
      void _e;
      void _h;
      const vpatch: VehicleMoveState = { ...vbase, ...(later ? { ovrEntry: entry } : {}), ...(vovrDecl ? { ovrHex: hexOfLoc(to) } : {}) };
      if (vovrDecl) declare(ctx, m.p, to, entry, ms.stack ?? 0, vovrDecl, inBypass, ms.hex);
      return next!(ctx, { ...ms, vehicle: vpatch }, to, cost, woods, { ...rest, vehicle: vpatch });
    });
    // Hidden units that took the A12.41 PAATC: the dice told the ATTACKER something was there (`vmove.ovr`).
    r.on<{ loc: LocId; vehicle: PieceId }>({
      id: 'asl.ovr.paatcSeen',
      event: 'asl.cz.paatc',
      handler(ctx, ev) {
        const m = movingVehicle(ctx);
        if (!m || m.p.id !== ev.payload.vehicle) return;
        ctx.emit(PAATC_EXT, { rec: { vehicle: m.p.id, at: (m.ms.trail?.length ?? 0) + 1 } });
      },
    });
    // The A12.41 choice answered by revealing instead (a "?" stack's units, hidden units): the Location still held no Known
    // enemy unit as the vehicle entered it, so the OVR may follow (A12.41). Only the entry into the hex of the reveal.
    const voluntary = (ctx: Ctx, hex: string | null | undefined, side: SideId) => {
      const m = movingVehicle(ctx);
      if (!m || !hex || side === m.p.side || hex === m.ms.hex || ctx.state.phase !== 'MPh') return;
      ctx.emit(PAATC_EXT, { rec: { vehicle: m.p.id, at: (m.ms.trail?.length ?? 0) + 1, voluntary: true } });
    };
    r.on<{ hex: string; side: SideId; reason: string }>({
      id: 'asl.ovr.a1241Reveal',
      event: 'sk4.concealment.lost',
      handler: (ctx, ev) => void (ev.payload.reason === 'voluntary' && voluntary(ctx, ev.payload.hex, ev.payload.side)),
    });
    r.on<{ unit: PieceId; hex: string | null; reason: string }>({
      id: 'asl.ovr.a1241HipReveal',
      event: 'sk2.hip.unitRevealed',
      handler: (ctx, ev) => void (ev.payload.reason === 'voluntary' && voluntary(ctx, ev.payload.hex, pieceOf(ctx, ev.payload.unit).side)),
    });

    // OVR Prevention and the like, before the DEFENDER's First Fire on the expenditure (C5.64).
    r.procedure<MoveHoldFn>(MOVE_BEFORE_FIRST_FIRE, (next) => (ctx) => {
      const o = pendingOvr(ctx);
      const ms = moveState(ctx);
      if (o && o.phase === 'before' && !o.beforeDone && ms && (ms.trail?.length ?? 0) === o.entry) {
        const marked: PendingOvr = { ...o, beforeDone: true };
        setOvr(ctx, marked);
        if (ctx.proc<OvrHoldFn>(OVR_BEFORE)(ctx, marked)) return true;
      }
      return next!(ctx);
    });
    // The OVR itself once the Defensive First Fire on its expenditure is over, then Reaction Fire (D7.1, D7.2).
    r.procedure<MoveHoldFn>(MOVE_BEFORE_RESUME, (next) => (ctx) => {
      const o = pendingOvr(ctx);
      if (!o) return next!(ctx);
      if (o.phase === 'before') {
        if (resolveOvr(ctx, o)) {
          const after: PendingOvr = { ...pendingOvr(ctx)!, phase: 'reaction' };
          setOvr(ctx, after);
          if (ctx.state.result) return true;
          moveInternals.pruneMovers(ctx);
          if (ctx.proc<OvrHoldFn>(OVR_AFTER)(ctx, after)) return true;
        }
      }
      if (pendingOvr(ctx)) setOvr(ctx, null);
      return next!(ctx);
    });
    r.procedure<MoveFinishFn>(MOVE_FINISH, (next) => (ctx) => {
      const mover = moveState(ctx)?.units[0];
      next?.(ctx);
      if (pendingOvr(ctx) && !moveState(ctx)) setOvr(ctx, null);
      if (mover && ctx.state.pieces[mover]?.tags[OVR_USED] === true) endOfMph(ctx, mover);
    });

    // ---------------------------------------------------------------- the Overrun in place (A12.41)
    r.action<VehicleOvrAction>({
      type: 'vmove.ovr',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const m = movingVehicle(env);
        if (!m || !m.ms.hex || env.state.phase !== 'MPh') return [];
        const loc = locOf(env.state, m.p)!;
        return ovrDeclOptions(env, m.p, loc)
          .filter((d) => !ovrHereIllegal(env, d))
          .map((d) => ({ type: 'vmove.ovr' as const, ...(d.prc ? { prc: d.prc } : {}), ...(d.ftOnly ? { ftOnly: true as const } : {}) }));
      },
      validate: (env, a) => ovrHereIllegal(env, { ...(a.prc ? { prc: a.prc } : {}), ...(a.ftOnly ? { ftOnly: true as const } : {}) }),
      resolve(ctx, a) {
        const m = movingVehicle(ctx)!;
        const loc = locOf(ctx.state, m.p)!;
        const entry = (m.ms.trail?.length ?? 0) + 1;
        declare(ctx, m.p, loc, entry, m.ms.stack ?? 0, { ...(a.prc ? { prc: a.prc } : {}), ...(a.ftOnly ? { ftOnly: true as const } : {}) });
        const { ovrEntry: _e, ...vrest } = m.ms.vehicle;
        void _e;
        spendVehicle(ctx, { ...m.ms, vehicle: vrest }, ovrMp(ctx, m.p), { ovrHex: m.ms.hex! });
        moveInternals.afterMfExpenditure(ctx);
      },
    });

    // ---------------------------------------------------------------- the attack (D7.11-D7.16)
    const ovrOf = (env: QueryEnv, attack: { ovr?: { vehicle: PieceId } }) => (attack.ovr ? pendingOvr(env) : null);
    const halfIf = (o: PendingOvr | null) => (o?.halved?.length ? 1 / 2 : 1);
    // The vehicle's part carries the frozen FP of the whole Overrun (D7.11), tripling and halving already in it.
    r.contribute({
      id: 'asl.ovr.fp',
      query: 'fire.partFp',
      layer: 1,
      ref: 'ASLRB D7.11',
      label: ({ attack }, env) => {
        const o = ovrOf(env, attack);
        return `Overrun FP ${fmtFp(o?.fp?.total ?? 0)}${o?.halved?.length ? `, ½ (${o.halved.map((h) => HALVING_TEXT[h]).join(', ')})` : ''} (ASLRB D7.11)`;
      },
      when: ({ attack, part }) => !!attack.ovr && !attack.ovr.ftOnly && part.kind === 'inherent' && part.piece === attack.ovr.vehicle,
      apply: (v, { attack }, env) => {
        const o = ovrOf(env, attack);
        return v + (o?.fp ? o.fp.total * halfIf(o) : 0);
      },
    });
    r.contribute({
      id: 'asl.ovr.ftHalved',
      query: 'fire.partFp',
      layer: 240,
      ref: 'ASLRB D7.11',
      label: ({ attack }, env) => `½ (${(ovrOf(env, attack)?.halved ?? []).map((h) => HALVING_TEXT[h]).join(', ')}) (ASLRB D7.11)`,
      when: ({ attack }, env) => !!attack.ovr?.ftOnly && halfIf(ovrOf(env, attack)) < 1,
      apply: (v) => v / 2,
    });
    // Its tripling, halving and Motion are in the frozen FP; a FT is never modified (D7.11).
    const noOvr = (id: string, target: string, ref: string) =>
      r.suppress<'fire.partFp'>({ id, query: 'fire.partFp', target, ref, when: ({ attack }) => !!attack.ovr });
    noOvr('asl.ovr.noTpbf', 'sk3.fp.tpbf', 'ASLRB D7.11');
    noOvr('asl.ovr.noPbfLevels', 'asl.levels.pbf-between-levels', 'ASLRB D7.11');
    noOvr('asl.ovr.noFtMotion', 'asl.vft.motionBounding', 'ASLRB D7.11');
    // A14.1 never spares an OVR's DR: its Original DR decides the D7.17 malfunction or immobilization.
    r.contribute({ id: 'asl.ovr.drNeeded', query: 'dr.needed', layer: 950, ref: 'ASLRB D7.17, A14.1', apply: (v, c) => v || !!c.fire?.whole?.ovr });
    // A9.74: the OVR's weapon destruction is its own (`resolveOvr`), with the fully-tracked -1.
    r.contribute({ id: 'asl.ovr.swDestruction', query: 'fire.randomSwDestruction', layer: 950, ref: 'ASLRB A9.74', when: ({ attack }) => !!attack.ovr, apply: () => false });
    // Vehicle fire never cowers (A7.9), nor leaves Residual FP (A8.2: only Defensive First Fire does).
    r.contribute({ id: 'asl.ovr.noCower', query: 'fire.cowerShift', layer: 950, ref: 'ASLRB A7.9', when: ({ attack }) => !!attack.ovr, apply: () => 0 });

    // D7.12: +2 vs a Motion vehicle and its Vulnerable PRC.
    r.contribute({
      id: 'asl.ovr.motion',
      query: 'fire.unitDrm',
      ref: 'ASLRB D7.12, D2.41',
      label: '+2 OVR vs a Motion vehicle (ASLRB D7.12)',
      when: ({ attack, unit }, env) => {
        if (!attack.ovr) return false;
        const p = env.state.pieces[unit];
        const v = p && (vehicle(env, p) ? p : prcVehicleOf(env, p));
        return !!v && inMotion(v);
      },
      apply: (v) => v + 2,
    });
    // B13.32: in a woods-road hex the OVR takes the woods TEM "except vs vehicle(s) on the road" (and their PRC). B13.31: "a
    // vehicle(s) in a woods-road hex is always considered on the road unless beneath a partial Trail Break counter".
    r.contribute({
      id: 'asl.ovr.woodsRoad',
      query: 'fire.unitDrm',
      ref: 'ASLRB B13.32',
      label: 'no woods TEM vs a vehicle on the road (OVR, ASLRB B13.32)',
      when: ({ attack, unit }, env) => {
        if (!attack.ovr || attack.ovr.ftOnly) return false;
        const p = env.state.pieces[unit];
        const host = p && (vehicle(env, p) ? p : prcVehicleOf(env, p));
        if (!host || host.loc.kind !== 'hex') return false;
        const hex = host.loc.hex;
        if (woodsPartialsAt(env, hex).some((tb) => tb.vehicle === host.id)) return false;
        return terrainOf(env, hex).id === 'woods' && (isRoadHex(env, hex) || isWoodsRoad(env, hex)) && env.query('hex.tem', { hex: attack.target }, 0) > 0;
      },
      apply: (v, { attack }, env) => v - env.query('hex.tem', { hex: attack.target }, 0),
    });
    // D7.15: FFMO vs Infantry in an Open Ground hex, cumulative with TEM.
    r.contribute({
      id: 'asl.ovr.ffmo',
      query: 'fire.unitDrm',
      ref: 'ASLRB D7.15',
      label: '-1 FFMO (OVR in Open Ground, ASLRB D7.15)',
      when: ({ attack, unit }, env) => {
        const p = env.state.pieces[unit];
        return !!attack.ovr && !!p && p.loc.kind === 'hex' && !!(mmc(env, p) || smc(env, p)) && env.query('hex.openGround', { hex: p.loc.hex }, false);
      },
      apply: (v) => v - 1,
    });
    // D7.16: the Armor Leader, or a Passenger leader when other Passengers add FP (D6.65); one modifier only.
    r.suppress<'fire.drm'>({ id: 'asl.ovr.noAlIft', query: 'fire.drm', target: 'asl.al.ift', ref: 'ASLRB D7.16', when: ({ attack }) => !!attack.ovr });
    r.suppress<'fire.drm'>({ id: 'asl.ovr.noLeadership', query: 'fire.drm', target: 'sk1.drm.leadership', ref: 'ASLRB D7.16', when: ({ attack }) => !!attack.ovr });
    r.contribute({
      id: OVR_LEADER,
      query: 'fire.drm',
      ref: 'ASLRB D7.16, D3.44, D6.65',
      label: ({ attack }, env) => ovrLeader(env, attack.ovr!.vehicle)!.label,
      when: ({ attack }, env) => !!attack.ovr && !!ovrLeader(env, attack.ovr.vehicle),
      apply: (v, { attack }, env) => v + ovrLeader(env, attack.ovr!.vehicle)!.drm,
    });
    // D7.15: a wall/hedge's TEM only if the vehicle entered across that hexside, not cumulative with the in-hex TEM (B9.31).
    r.contribute({
      id: 'asl.ovr.hexside',
      query: 'fire.drm',
      ref: 'ASLRB D7.15, B9.31',
      label: ({ attack }, env) => {
        const o = ovrOf(env, attack)!;
        return `+${hexsideTem(env, o)} ${hexsideKindBetween(env, o.from!, hexOfLoc(o.loc))} TEM: entered across it (ASLRB D7.15)`;
      },
      when: ({ attack }, env) => !!attack.ovr && !attack.ovr.ftOnly && hexsideTem(env, ovrOf(env, attack)) > 0,
      apply: (v, { attack }, env) => v + hexsideTem(env, ovrOf(env, attack)),
    });
    // D5.34: a Stun "+1" AFV's OVR DR.
    r.contribute({
      id: 'asl.ovr.stun',
      query: 'fire.drm',
      ref: 'ASLRB D5.34',
      label: '+1 Stun (ASLRB D5.34)',
      when: ({ attack }, env) => !!attack.ovr && !!env.state.pieces[attack.ovr.vehicle] && hasStunPlus1(pieceOf(env, attack.ovr.vehicle)),
      apply: (v) => v + 1,
    });

    // ---------------------------------------------------------------- after the OVR (D7.13)
    // Q&A [An91; An95w; An96] to D7.13: after an OVR its weapons (and its PRC) fire only in another OVR this MPh.
    // The one reason, asked through `vehicle.weaponsBarred`, so the fire menus grey what the engine refuses.
    r.contribute({
      id: 'asl.ovr.usedBar',
      query: 'vehicle.weaponsBarred',
      ref: 'ASLRB D7.13',
      apply: (v, { vehicle: id }, env) =>
        v ?? (env.state.phase === 'MPh' && env.state.pieces[id]?.tags[OVR_USED] === true ? 'It has overrun this MPh: its weapons and PRC fire only in another Overrun (ASLRB D7.13)' : null),
    });
    const usedBar = (env: QueryEnv, ids: PieceId[]) => {
      if (env.state.phase !== 'MPh') return null;
      for (const id of ids) {
        const p = env.state.pieces[id];
        if (!p) continue;
        const v = vehicle(env, p) ? p : p.loc.kind === 'held' ? env.state.pieces[p.loc.by] : prcVehicleOf(env, p);
        const owner = v && vehicle(env, v) ? v : p.loc.kind === 'held' && env.state.pieces[p.loc.by] ? prcVehicleOf(env, pieceOf(env, p.loc.by)) : null;
        const why = owner ? env.query('vehicle.weaponsBarred', { vehicle: owner.id }, null) : null;
        if (why) return why;
      }
      return null;
    };
    r.contribute({ id: 'asl.ovr.usedFire', query: 'fire.illegal', ref: 'ASLRB D7.13', apply: (v, { decl }, env) => v ?? (decl.ovr ? null : usedBar(env, [...decl.units, ...decl.sw])) });
    r.contribute({ id: 'asl.ovr.usedOrdnance', query: 'ordnance.illegal', ref: 'ASLRB D7.13', apply: (v, { shot }, env) => v ?? usedBar(env, [shot.weapon]) });

    r.on<{ phase: string }>({
      id: 'asl.ovr.mphEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'MPh') return;
        if (pendingOvr(ctx)) setOvr(ctx, null);
        if (ctx.state.ext[PAATC_EXT]) ctx.emit(PAATC_EXT, { rec: null });
        if (ctx.state.ext[DONE_EXT]) ctx.emit(DONE_EXT, { done: null });
        if (ctx.state.ext[VBM_DECL_EXT]) ctx.emit(VBM_DECL_EXT, { decl: null });
        for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags[OVR_USED] !== undefined).sort(byId)) setTags(ctx, p.id, { [OVR_USED]: null });
      },
    });
  },
};

/** What a wall/hedge the Overrun entered across adds over the Location's own TEM (D7.15, B9.31: the larger of the two). */
function hexsideTem(env: QueryEnv, o: PendingOvr | null): number {
  if (!o?.from) return 0;
  const kind = hexsideKindBetween(env, o.from, hexOfLoc(o.loc));
  const tem = kind === 'wall' ? 2 : kind === 'hedge' ? 1 : 0;
  return Math.max(0, tem - Math.max(0, env.query('hex.tem', { hex: o.loc }, 0)));
}

/** The `fire.drm` contribution of an Overrun's leadership (D7.16); the Armor Leader reveal reads it as the IFT one. */
export const OVR_LEADER = 'asl.ovr.leader';

/** The one leadership modifier an Overrun by `vehicleId` takes (ASLRB D7.16): the better of its Armor Leader and a Passenger leader. */
function ovrLeader(env: QueryEnv, vehicleId: PieceId): { drm: number; label: string } | null {
  const o = pendingOvr(env);
  const al = armorLeaderOf(env, vehicleId);
  const adding = (o?.vehicle === vehicleId ? o.prc : []).map((id) => env.state.pieces[id]).filter((p): p is Piece => !!p && !isRider(p));
  // A Passenger leader directs only an attack in which other Passengers take part (D6.65); a Rider leader never (D7.16).
  const pax = adding.length
    ? passengersOf(env, vehicleId)
        .filter((p) => !adding.some((a) => a.id === p.id) && !!smc(env, p) && (smc(env, p)!.leadership ?? 0) !== 0 && !isBroken(p) && !isPinned(p))
        .map((p) => smc(env, p)!.leadership ?? 0)
    : [];
  const best = pax.length ? Math.min(...pax) : null;
  if (al && (best === null || al.drm <= best)) return { drm: al.drm, label: al.quasi ? `${sign(al.drm)} Inexperienced Crew (ASLRB D3.45)` : `${sign(al.drm)} Armor Leader (ASLRB D7.16)` };
  return best !== null ? { drm: best, label: `${sign(best)} Passenger leader (ASLRB D7.16, D6.65)` } : null;
}
const sign = (n: number) => `${n > 0 ? '+' : ''}${n}`;
/** FP as players read it: ½, ¼ and ¾ as fractions ("4½"). */
export const fmtFp = (n: number) => (Number.isInteger(n) ? String(n) : n % 1 === 0.5 ? `${Math.floor(n)}½` : n % 1 === 0.25 ? `${Math.floor(n)}¼` : n % 1 === 0.75 ? `${Math.floor(n)}¾` : n.toFixed(2));

