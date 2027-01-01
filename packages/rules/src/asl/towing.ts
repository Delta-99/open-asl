import { PLATOON_MOVE_EXT } from './platoons';
import type { Action, Ctx, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { isArmoredCupola } from './dugIn';
import { byId, defOf, hexOf, statics, swHeldBy } from '../common/pieces';
import { hexOfLoc, locOf } from '../common/location';
import { terrainOf } from '../sk1/terrain';
import { rubbleAt } from './rubble';
import type { GunDef, VehicleDef } from '../common/statics';
import { PHASE_DECISION } from '../common/turn';
import { SETUP_PLACED, type SetupAction, type SetupPlacedFn } from '../sk1/scenario';
import { LIMBERED_TAG } from '../sk2/status';
import { MOVE_BEFORE_RESUME, MOVE_FINISH, moveInternals, moveState, type MoveFinishFn, type MoveHoldFn, type MoveState } from '../sk1/movement';
import { T, fireMarker, gun, isBroken, isDismantled, isGoodOrder, isPinned, mmc, pieceOf, setTags, smc } from '../sk1/status';
import { inCoveredArc, spineChange, SPINES } from '../sk2/arc';
import { scenarioDate } from '../sk2/ammo';
import { T2, acqClearOf, coveredArc } from '../sk2/status';
import { pushIllegal } from '../sk2/manhandle';
import { T3, inMotion, isAbandoned, isWreck, vcaOf, vehicle, vehicleHasCrew } from '../sk3/status';
import { VS, applyVehicleEffect, type EffectAppliedFn } from '../sk3/vehicleStatus';
import { freshId } from './freshId';
import { SCROUNGED, scroungeNow, scroungeableWeapons } from './scrounge';
import { TEMP_CREW, tempCrewKindFor } from './vehicleCapture';
import { type VehicleWeaponKey, isWeaponDisabled, vehicleMgPiece } from './vehicleDisabled';
import { isTi } from './labor';
import { isGunCrew, isLimbered, neverMoves } from './limber';
import { crewGroupIllegal, smcCrewGroups } from './gunCrew';
import { UNLOADED_FROM, UNLOAD_MF, passengersOf, weaponsAboard, passengerPpOf, loadKeepsConcealment, ppAboard, ppCapacity, prcDisembarked, shareConcealment, unloadMp, unloadSpent } from './passengers';
import { vehicleCrewDef } from './vehicleKills';
import { carrierHsCrews, isCarrier } from './carriers';
import { removablesOf, removalIllegal, removeOnAbandon, removedHeldFor, restoreRemoved, type RemovableKey } from './removal';
import { releaseSmcCrew, seatSmcCrew, smcCrewOf } from './smcCrew';

import { hasOptionalMa, optionalMaMg } from './inherentDriver';
/*
 * Towing, En Portee and the vehicle's crew leaving or retaking it (ASLRB C10.1-C10.13, C10.31, C10.5-C10.54, D5.41-D5.43).
 *
 * A Gun in tow or en portee lies in its vehicle: `{ kind: 'aboard', by: vehicle }` with `inTow` or `portee` (the vehicle's
 * id), so it is where the vehicle is, moves with it, is possessed by no one (no shot, no repair: Q&A to C10.1) and is in no
 * Location of its own: "A Gun in tow cannot be targeted separately from its vehicle" (C10.1) and it shares the vehicle's
 * concealment (Q&A to A12.11 & C10.1). "When a vehicle with a Gun in tow is destroyed, so is the Gun" (C10.1); "If a vehicle
 * porteeing a Gun is eliminated, the Gun is eliminated too" (C10.52).
 *
 * C10.1 TOWING: the vehicle's T# "must be ≤ a Gun's M#"; a horse-drawn ("h-d") Gun "cannot be towed by a motorized vehicle"
 * and "Tow NA" means none (the Ordnance Listing key); "one extra MP ... per hex entered (added after all other
 * modifications)" (`vehicle.extraMp`); "No vehicle may tow a Gun over a wall or hedge or into a building/rubble"; one Gun per
 * vehicle (Q&A to C10.11 & C10.3), never one in tow and one en portee (C10.5). No Reverse Movement while towing
 * (`asl/reverse.ts`, D2.2); Bypass and Deep Streams are not in the engine, so their bans wait for them.
 *
 * C10.11 HOOKING UP: "A Stopped vehicle not in Bypass may hook up a Gun ... by spending half (FRU) of its MP/MF allotment
 * [two-thirds (FRU) if it has a circled M#] in that Gun's hex ... provided a crew (as per 10.111) is on foot in that hex"
 * (`tow.hook`, in the vehicle's move; its printed MP: no ESB, Q&A to C10.12 & D2.5). "This expenditure does not itself
 * qualify that vehicle as a moving target, but does allow Defensive First Fire opportunities against it": the vehicle and
 * the crew are the DEFENDER's targets (the crew FFNAM until pinned, D5.43; Q&A to D6.4 & D6.5), and the hook-up succeeds
 * "only if it survives all such attacks unpinned and in Good Order" (D5.43), worked out once the DEFENDER has had his say
 * (`MOVE_BEFORE_RESUME`). "Neither that Gun, its crew, nor that vehicle/its PRC can fire during that PFPh/MPh and all are
 * TI for the rest of that Player Turn": none of them may have fired this phase or the last; on success all become TI and
 * the vehicle's move ends there. "That crew may also load into that towing vehicle at no extra MP/MF cost as it hooks up
 * (D6.4), but if it expends > half its MF allotment in pushing/entering that Gun's hex, that Gun cannot then be hooked up by
 * that unit in that MPh" (`mphMf`). "A non-QSU Gun must first be limbered." C10.31: a Gun pushed this MPh may be hooked
 * up "only if its pushing Infantry can still attempt to push that Gun another hex in that MPh" (`pushOn`); its TI from
 * pushing does not stop it, since C10.31 allows both in one MPh.
 *
 * C10.12 UNHOOKING: the same cost and conditions; "That Gun's crew may disembark ... at no extra MP/MF cost as part of
 * that unhooking procedure but that crew and Gun must remain TI in that hex [EXC: that vehicle may expend its remaining
 * MP/MF]"; "Neither the crew nor the vehicle/PRC may fire during that PFPh/MPh prior to unhooking"; "A Gun's CA may be
 * changed simultaneously as it is (un)hooked". The crew that disembarks is beneath either way (D6.1 EX); on a failure
 * (pinned or broken by the DEFENDER's fire) the Gun stays in tow. C10.3: "A Gun may not be pushed during the same Player
 * Turn in which it is unhooked" (`unhooked`).
 *
 * C10.13: the vehicle's Passenger capacity is "reduced by four PP—or by eight PP if the Gun being towed is ≥ 100mm"; an
 * empty vehicle may still tow below zero, a loaded one may not hook up (or load) past its capacity. "A dm 76-82mm mortar
 * lowers a vehicle's Passenger PP capacity by only four PP."
 *
 * C10.5 EN PORTEE: which Guns, by which vehicles, when: `GunDef.portee` (the Ordnance Notes); "Prior to setup the
 * appropriate vehicle must be noted on a side record": noting costs nothing, so every such vehicle counts as noted. "As a
 * passenger, the Gun and its ammo together use all but 5PP of the vehicle's Passenger capacity." C10.51: "(un)loaded only
 * after a crew counter has spent its entire MF allotment as unpinned, non-entrenched Good Order Infantry in the Location of
 * the Gun and a non-Bypass vehicle in a declared attempt (which makes it subject to Hazardous Movement)" (`move.portee`);
 * "A non-QSU Gun (un)loads in Limbered mode"; "the crew and vehicle become TI"; "A Gun may not be (un)loaded to/from a
 * vehicle that has expended any MP in the same MPh". C10.52: an Immobilized porteeing vehicle "is not flipped over to its
 * wreck side ... and the Gun may be unloaded". C10.53: "the Gun's CA must coincide with either the VCA or 'rear' VCA and may
 * not change relative to that VCA"; a Gunshield on a porteed AT protects the Passengers against Direct Fire from within the
 * Gun's CA "as if they were manning a non-Emplaced, non-vehicular AT". C10.54: Portee Fire where the Note allows it, by
 * the Passenger crew (a crew getting in takes the Gun, and leaves it in the vehicle as it gets out); "Bounding (First) Fire
 * and Motion Fire are NA"; Mounted Fire penalties are NA (no IFT halving reaches ordnance).
 *
 * D5.41: "A vehicle may be voluntarily Abandoned only during its own MPh by its Inherent crew expending all of its MF to be
 * placed beneath the vehicle. The vehicle/crew may not have moved or fired during that Player Turn" (nor been in Motion,
 * Q&A [K33]); "or attempt to unhook a Gun from it": the new crew counter is the Gun's crew, and the unhooking succeeds as
 * in C10.12 (D5.43). D5.42: "An Infantry unit may enter an Abandoned vehicle to become its Inherent crew only if it
 * occupies that vehicle's Location at the start of its MPh (not APh) and expends all of its MF to do so ... It may also
 * attempt to hook up a Gun as it does so. A vehicle may not be entered during the same Player Turn in which its previous
 * crew left" (`abandonedTurn`). Here a crew counter of the vehicle's nationality enters (other Infantry would be
 * Inexperienced crews, D5.42/A21.22: not built); it leaves play into the vehicle, which is no casualty. The DEFENDER may
 * fire at the vehicle, not as a moving target (Q&A to D5.42 & D6.4).
 */

export const IN_TOW = 'inTow';
export const TOW_HOOK = 'towHook';
export const TOW_UNHOOK = 'towUnhook';
export const MPH_MF = 'mphMf';
export const PUSH_ON = 'pushOn';
export const UNHOOKED = 'unhooked';
export const PORTEE = 'portee';
export const PORTEE_REAR = 'porteeRear';
export const PORTEE_TRY = 'porteeTry';
export const ABANDONED_TURN = 'abandonedTurn';
export const REENTER = 'reenter';
export const CREWED = 'crewedVehicle';

export const TOW_EVENT = 'asl.tow';
export const PORTEE_EVENT = 'asl.portee';
export const ABANDON_EVENT = 'asl.vehicle.abandon';
export const REENTER_EVENT = 'asl.vehicle.reenter';
export const CREW_ENTERED = 'asl.vehicle.crewEntered';

export type TowEvent = { vehicle: PieceId; gun: PieceId; crew: PieceId; smc?: PieceId[]; hook: boolean; ok: boolean; load?: boolean; ca?: number };
/** `smc`: the four SMC who, with the SMC possessing (or taking) the Gun, are its crew (C10.111). */
export type TowAction =
  | (Action & { type: 'tow.hook'; vehicle: PieceId; gun: PieceId; load?: boolean; ca?: number; smc?: PieceId[] })
  | (Action & { type: 'tow.unhook'; vehicle: PieceId; crew?: PieceId; ca?: number; smc?: PieceId[] })
  | (Action & { type: 'move.portee'; crew: PieceId; vehicle: PieceId; rear?: boolean })
  | (Action & {
      type: 'vehicle.abandon';
      vehicle: PieceId;
      unhook?: boolean;
      ca?: number;
      /** D5.411: leave it a non-burning wreck, or malfunction these weapons, as the crew leaves. */
      destroy?: 'wreck' | VehicleWeaponKey[];
      /** Q&A D5.41: scrounge it at once (the dr, no TI). */
      scrounge?: boolean;
      /** D6.631, D6.83: the armament the crew Removes and takes along as SW. */
      remove?: RemovableKey[];
      /** D6.83: a Carrier HS/crew dismounts quickly, as an unload during the Carrier's move (no Removal, no self-destruction). */
      quick?: boolean;
      /** D6.83 with D6.5 (Q&A [K33-d] to D6.5, D6.631 & D6.83): the SW lying in the Carrier the quick-dismounting crew takes along. */
      sw?: PieceId[];
    })
  /** `smc`: the other SMC who man the vehicle with the SMC `crew` (A21.22: two or more SMC are a HS, all heroes a crew). */
  | (Action & { type: 'move.reenter'; crew: PieceId; vehicle: PieceId; hook?: PieceId; ca?: number; hookSmc?: PieceId[]; smc?: PieceId[] });

type Pending = { gun: PieceId; crew: PieceId; smc?: PieceId[]; load?: boolean; ca?: number };
/** The crew's pieces: the crew, or the five SMC (C10.111). */
const crewIds = (p: { crew: PieceId; smc?: PieceId[] }): PieceId[] => [p.crew, ...(p.smc ?? [])].sort();
const pendingOf = (p: Piece | undefined, key: string): Pending | null => {
  const v = p?.tags[key];
  return typeof v === 'string' ? (JSON.parse(v) as Pending) : null;
};

/** The Gun a vehicle tows. */
export const towedGunOf = (env: QueryEnv, v: PieceId): Piece | null =>
  Object.values(env.state.pieces).find((p) => p.tags[IN_TOW] === true && p.loc.kind === 'aboard' && p.loc.by === v) ?? null;
/** The Gun a vehicle carries en portee (lying in it, or possessed by its Passenger crew). */
export const porteeGunOf = (env: QueryEnv, v: PieceId): Piece | null => Object.values(env.state.pieces).find((p) => p.tags[PORTEE] === v && p.loc.kind !== 'eliminated') ?? null;
export const isInTow = (p: Piece | undefined): boolean => p?.tags[IN_TOW] === true;

/** MP to hook up or unhook `g`: half the towing vehicle's printed MP, two-thirds for a circled M# (FRU, C10.11, C10.12). */
export const hookCost = (d: VehicleDef, g: GunDef): number => Math.ceil((d.mp * (g.mCircled ? 2 : 1)) / (g.mCircled ? 3 : 2));
/** The PP towing `g` takes off a vehicle's Passenger capacity (C10.13). */
const towPp = (g: GunDef): number => (g.caliber >= 100 ? 8 : 4);

const firedNow = (p: Piece | undefined): boolean => !!p && (fireMarker(p) !== undefined || p.tags[T3.bff] !== undefined);
/** Why the vehicle, its weapons or its Passengers may not take part: one of them fired this PFPh or MPh (C10.11, C10.12). */
function vehicleFired(env: QueryEnv, v: Piece): string | null {
  if (firedNow(v) || swHeldBy(env.state, v.id).some(firedNow)) return 'The vehicle fired this Player Turn (ASLRB C10.11)';
  if (passengersOf(env, v.id).some((p) => firedNow(p) || swHeldBy(env.state, p.id).some(firedNow))) return 'A Passenger fired this Player Turn (ASLRB C10.11)';
  return null;
}
const unitMf = (env: QueryEnv, u: PieceId) => env.query('unit.mf', { unit: u, stack: [u], doubleTime: false }, 4);

declare module '@asl/engine' {
  interface QueryCatalog {
    /** The Towing Number `vehicle` tows by (ASLRB C10.1: its counter's T#; full ASL combined wagons T2, D12.2). */
    'vehicle.towNumber': { ctx: { vehicle: PieceId }; value: number | undefined };
  }
}

/** Why `g` may never be towed by `v` (T#, h-d, Tow NA, NM/RFNM), or null (C10.1, C10.25, C10.26). */
export function towBarred(env: QueryEnv, v: Piece, g: Piece): string | null {
  const d = vehicle(env, v);
  const gd = gun(env, g);
  if (!d || !gd) return 'Not a vehicle and a Gun';
  if (gd.light || gd.vehicle) return 'Not a Gun counter';
  const tow = env.query('vehicle.towNumber', { vehicle: v.id }, d.tow);
  if (tow === undefined) return 'This vehicle has no T#: it cannot tow (ASLRB C10.1)';
  // A wagon is horse-drawn transport, not a motorized vehicle (D12).
  if (gd.hd && d.vehicleClass !== 'wagon' && d.movementType !== 'horseDrawn') return 'A horse-drawn Gun cannot be towed by a motorized vehicle (Ordnance Listing: h-d)';
  if (gd.towNa) return 'This Gun cannot be towed (Ordnance Listing: Tow NA)';
  if (neverMoves(gd)) return gd.rfnm ? 'A RFNM Gun never moves (ASLRB C10.25)' : 'A NM Gun never moves (ASLRB C10.26)';
  if (tow > gd.m) return `T${tow} is more than the Gun's M${gd.m}: this vehicle cannot tow it (ASLRB C10.1)`;
  return null;
}

/** The moving vehicle of the current move, stopped, or a reason. */
function stoppedMover(env: QueryEnv, vid: PieceId): { ms: MoveState; v: Piece; d: VehicleDef } | string {
  if (env.state.phase !== 'MPh') return 'Only in the MPh';
  const ms = moveState(env);
  if (!ms?.vehicle || ms.units[0] !== vid) return 'Take the vehicle up first (Stay put or Start)';
  // A concealed vehicle is hidden in the other side's redacted view (A12.2): no mover there.
  const v = env.state.pieces[vid];
  if (!v) return 'The vehicle is not in view';
  const d = vehicle(env, v);
  if (!d || v.loc.kind !== 'hex') return 'Not a vehicle on the map';
  if (!ms.vehicle.stopped || inMotion(v)) return 'The vehicle must be Stopped (ASLRB C10.11)';
  if (ms.halted || ms.vehicle.ending) return 'The vehicle has ended its move';
  if (ms.bypass) return 'Not in Bypass (ASLRB C10.11)';
  return { ms, v, d };
}

/** Why `vid` may not hook up `gunId` now (ASLRB C10.11, C10.111, C10.13, C10.31), or null. */
export function hookIllegal(env: QueryEnv, vid: PieceId, gunId: PieceId, load = false, smcs?: PieceId[]): string | null {
  const m = stoppedMover(env, vid);
  if (typeof m === 'string') return m;
  const { ms, v, d } = m;
  const g = env.state.pieces[gunId];
  const gd = g && gun(env, g);
  if (!g || !gd) return 'Not a Gun';
  if (g.side !== v.side) return 'Not your Gun';
  const barred = towBarred(env, v, g);
  if (barred) return barred;
  if (towedGunOf(env, vid)) return 'The vehicle already tows a Gun (ASLRB C10.11)';
  if (porteeGunOf(env, vid)) return 'The vehicle carries a Gun en portee: it may not tow another (ASLRB C10.5)';
  if (g.loc.kind !== 'held') return 'The Gun must be possessed by its crew on foot in the vehicle\'s hex (ASLRB C10.11)';
  const crew = pieceOf(env, g.loc.by);
  if (crew.loc.kind !== 'hex' || locOf(env.state, crew) !== locOf(env.state, v)) return 'The Gun and its crew must be on foot in the vehicle\'s Location (ASLRB C10.11)';
  if (!isGoodOrder(env, crew) || isPinned(crew)) return 'A pinned or broken crew cannot hook up its Gun';
  if (!gd.qsu && !isLimbered(g)) return 'A non-QSU Gun must first be limbered (ASLRB C10.11)';
  const pushed = g.tags[T2.manhandled] === true && g.tags[PUSH_ON] !== undefined;
  const group = crewGroupIllegal(env, crew, smcs, { allowTi: pushed });
  if (group) return group;
  if (pushed && g.tags[PUSH_ON] !== true) return 'The Gun was pushed this MPh and its pushers could not push it another hex: it cannot be hooked up now (ASLRB C10.31)';
  const crewPieces = [crew, ...(smcs ?? []).map((id) => pieceOf(env, id))];
  for (const c of crewPieces) {
    if (isTi(c) && !pushed) return `${c.id} is TI this Player Turn (ASLRB A4.8)`;
    const spent = typeof c.tags[MPH_MF] === 'number' ? (c.tags[MPH_MF] as number) : 0;
    if (spent > unitMf(env, c.id) / 2) return `${c.id} spent more than half its MF this MPh: it cannot hook up that Gun now (ASLRB C10.11)`;
    if (firedNow(c)) return 'The Gun or its crew fired this Player Turn (ASLRB C10.11)';
  }
  if (firedNow(g)) return 'The Gun or its crew fired this Player Turn (ASLRB C10.11)';
  const fired = vehicleFired(env, v);
  if (fired) return fired;
  const cost = hookCost(d, gd);
  if (moveInternals.remaining(ms, vid) < cost) return `Hooking up costs ${cost} MP (${gd.mCircled ? 'two-thirds' : 'half'} of its MP, ASLRB C10.11)`;
  // C10.13: a loaded vehicle may not go below zero.
  const aboard = ppAboard(env, vid) + (load ? passengerPpOf(env, crewPieces) : 0);
  if (aboard > 0 && aboard > ppCapacity(env, vid) - towPp(gd)) return `Not enough room: towing takes ${towPp(gd)} PP off the vehicle's capacity (ASLRB C10.13)`;
  return null;
}

/**
 * The crew that may unhook the Gun `vid` tows: `crew` if named (a crew/HS, or the SMC taking the Gun with four more, C10.111),
 * else a Passenger or on-foot crew/HS of its side.
 */
function unhookCrew(env: QueryEnv, v: Piece, crew?: PieceId): Piece | null {
  const here = Object.values(env.state.pieces)
    .filter((p) => p.side === v.side && (isGunCrew(env, p) || (!!crew && p.id === crew && !!smc(env, p))) && ((p.loc.kind === 'aboard' && p.loc.by === v.id) || (p.loc.kind === 'hex' && locOf(env.state, p) === locOf(env.state, v))))
    .sort((a, b) => (a.loc.kind === 'aboard' ? 0 : 1) - (b.loc.kind === 'aboard' ? 0 : 1) || byId(a, b));
  return crew ? (here.find((p) => p.id === crew) ?? null) : (here.find((p) => !crewUnhookIllegal(env, p)) ?? null);
}
function crewUnhookIllegal(env: QueryEnv, crew: Piece): string | null {
  if (!isGoodOrder(env, crew) || isPinned(crew) || isBroken(crew)) return `${crew.id} must be unpinned and in Good Order (ASLRB C10.12, D5.43)`;
  if (firedNow(crew) || swHeldBy(env.state, crew.id).some(firedNow)) return `${crew.id} fired this Player Turn (ASLRB C10.12)`;
  if (crew.loc.kind === 'hex' && isTi(crew)) return `${crew.id} is TI this Player Turn (ASLRB A4.8)`;
  if (crew.loc.kind === 'hex' && swHeldBy(env.state, crew.id).some((w) => gun(env, w))) return `${crew.id} already possesses a Gun`;
  if (crew.loc.kind === 'hex' && typeof crew.tags[MPH_MF] === 'number' && (crew.tags[MPH_MF] as number) > unitMf(env, crew.id) / 2) return `${crew.id} spent more than half its MF this MPh (ASLRB C10.11, C10.12)`;
  return null;
}

/**
 * The choices of four SMC who may hook up Gun `g` with the SMC possessing it (C10.111), or `[undefined]` when a MMC holds it.
 * Pushers become TI as they push (C10.3), yet may hook up the Gun they pushed (C10.31).
 */
export function hookSmcGroups(env: QueryEnv, g: Piece): (PieceId[] | undefined)[] {
  const by = g.loc.kind === 'held' ? env.state.pieces[g.loc.by] : undefined;
  if (!by || !smc(env, by)) return [undefined];
  const pushed = g.tags[T2.manhandled] === true && g.tags[PUSH_ON] !== undefined;
  return smcCrewGroups(env, by, { allowTi: pushed });
}

/** The groups of five SMC (sorted; the first takes the Gun) that may unhook the Gun `vid` tows (C10.111, C10.12). */
export function unhookSmcGroups(env: QueryEnv, vid: PieceId): PieceId[][] {
  const v = env.state.pieces[vid];
  if (!v || !towedGunOf(env, vid)) return [];
  const leads = Object.values(env.state.pieces)
    .filter((p) => p.side === v.side && !!smc(env, p) && ((p.loc.kind === 'aboard' && p.loc.by === vid) || (p.loc.kind === 'hex' && locOf(env.state, p) === locOf(env.state, v))))
    .sort(byId);
  const out: PieceId[][] = [];
  for (const lead of leads)
    for (const rest of smcCrewGroups(env, lead, { vehicle: vid })) {
      // Each group once: led by its first SMC.
      if (rest.some((id) => id < lead.id)) continue;
      if (!unhookIllegal(env, vid, lead.id, rest)) out.push([lead.id, ...rest]);
    }
  return out;
}

/** Why `vid` may not unhook its Gun now with `crew` (ASLRB C10.12), or null. */
export function unhookIllegal(env: QueryEnv, vid: PieceId, crew?: PieceId, smcs?: PieceId[]): string | null {
  const m = stoppedMover(env, vid);
  if (typeof m === 'string') return m;
  const { ms, v, d } = m;
  const g = towedGunOf(env, vid);
  if (!g) return 'The vehicle tows no Gun';
  const fired = vehicleFired(env, v);
  if (fired) return fired;
  const c = unhookCrew(env, v, crew);
  if (!c) return crew ? `${crew} is not a MMC (a crew, a HS, or a squad with its inherent HS) aboard or beside the vehicle (ASLRB C10.111)` : 'No MMC (a crew, a HS, or a squad with its inherent HS; ASLRB C10.111) aboard or on foot in the hex to unhook it';
  const bad = crewUnhookIllegal(env, c);
  if (bad) return bad;
  const group = crewGroupIllegal(env, c, smcs, { vehicle: vid });
  if (group) return group;
  for (const id of smcs ?? []) {
    const why = crewUnhookIllegal(env, pieceOf(env, id));
    if (why) return why;
  }
  const cost = hookCost(d, gun(env, g)!);
  if (moveInternals.remaining(ms, vid) < cost) return `Unhooking costs ${cost} MP (${gun(env, g)!.mCircled ? 'two-thirds' : 'half'} of its MP, ASLRB C10.12)`;
  return null;
}

/** Whether the scenario's date is within a portee period (the Ordnance Notes: "between 1941 and 8/43 inclusive"). */
function inPorteePeriod(env: QueryEnv, p: NonNullable<GunDef['portee']>): boolean {
  const { year, month } = scenarioDate(env);
  if (year === undefined) return false;
  const at = year * 12 + (month || 1);
  return at >= p.from.year * 12 + (p.from.month ?? 1) && at <= p.to.year * 12 + (p.to.month ?? 12);
}

/** Why `crewId` may not (un)load its Gun en portee to/from `vid` now (ASLRB C10.5, C10.51), or null. */
export function porteeIllegal(env: QueryEnv, crewId: PieceId, vid: PieceId): string | null {
  if (env.state.phase !== 'MPh') return 'Only in the MPh (ASLRB C10.51)';
  if (moveState(env)) return 'Finish moving the current stack first';
  const crew = env.state.pieces[crewId];
  const v = env.state.pieces[vid];
  const d = v && vehicle(env, v);
  if (!crew || !v || !d) return 'Not a crew and a vehicle';
  if (crew.side !== env.state.attacker || v.side !== crew.side) return 'Not your units';
  if (mmc(env, crew)?.kind !== 'crew') return 'Only a crew counter (un)loads a Gun en portee (ASLRB C10.51)';
  if (crew.loc.kind !== 'hex' || v.loc.kind !== 'hex' || locOf(env.state, crew) !== locOf(env.state, v)) return 'The crew must be on foot in the vehicle\'s Location (ASLRB C10.51)';
  if (crew.loc.pos?.ent) return 'An entrenched crew cannot (un)load a Gun (ASLRB C10.51)';
  if (crew.tags[T.moved]) return `${crewId} has already moved this MPh: it must spend its entire MF allotment (ASLRB C10.51)`;
  if (!isGoodOrder(env, crew) || isPinned(crew)) return 'A pinned or broken crew cannot (un)load a Gun (ASLRB C10.51)';
  if (isTi(crew)) return `${crewId} is TI this Player Turn (ASLRB A4.8)`;
  if (isWreck(v)) return 'A wreck carries nothing';
  if (v.tags[T.moved] || v.tags[T3.mpTrail] !== undefined) return 'The vehicle has expended MP this MPh (ASLRB C10.51)';
  if (inMotion(v)) return 'The vehicle is in Motion (ASLRB C10.51)';
  const held = swHeldBy(env.state, crewId).find((w) => gun(env, w));
  const lying = porteeGunOf(env, vid);
  if (held) {
    const gd = gun(env, held)!;
    if (!gd.portee || !gd.portee.vehicles.includes(v.defId)) return 'This vehicle may not carry this Gun en portee (the Ordnance Notes, ASLRB C10.5)';
    if (!inPorteePeriod(env, gd.portee)) return 'Not in this scenario\'s period (the Ordnance Notes, ASLRB C10.5)';
    if (lying) return 'The vehicle already carries a Gun en portee';
    if (towedGunOf(env, vid)) return 'The vehicle tows a Gun: it may not also carry one en portee (ASLRB C10.5)';
    if (!gd.qsu && !isLimbered(held)) return 'A non-QSU Gun is loaded in Limbered mode: limber it first (ASLRB C10.51)';
    if (ppAboard(env, vid) > 5) return 'The Gun and its ammo use all but 5PP of the vehicle: unload the rest first (ASLRB C10.5)';
    if (isAbandoned(v)) return 'The vehicle is Abandoned (ASLRB D5.4)';
    return null;
  }
  if (!lying || lying.loc.kind !== 'aboard') return 'The crew possesses no Gun to load, and the vehicle carries none it can unload';
  return null;
}

/** Why `vid`'s Inherent crew may not voluntarily abandon it now (ASLRB D5.41), or null. */
export function abandonIllegal(env: QueryEnv, vid: PieceId, unhook = false): string | null {
  if (env.state.phase !== 'MPh') return 'A vehicle is abandoned only in its own MPh (ASLRB D5.41)';
  if (moveState(env)) return 'Finish moving the current stack first';
  // A platoon member that has spent MP in an earlier Impulse has moved (D5.41); none is abandoned while its platoon moves.
  if (env.state.ext[PLATOON_MOVE_EXT]) return 'A platoon is moving by Impulses: finish its move first (ASLRB D14.3, D5.41)';
  const v = env.state.pieces[vid];
  if (!v || !vehicle(env, v)) return 'Not a vehicle';
  if (v.side !== env.state.attacker) return 'Not your vehicle';
  if (v.loc.kind !== 'hex') return 'Only a vehicle on the map';
  if (isWreck(v)) return 'A wreck has no crew';
  if (isAbandoned(v)) return 'The vehicle is already Abandoned';
  // A21.21: a SMC Temporary Driver leaves as he came in, the vehicle Abandoned; an Inherent Driver never leaves (D5.1).
  const smcCrew = smcCrewOf(env, vid).length > 0;
  if (!vehicleHasCrew(env, vid) && !smcCrew) return 'An unarmed vehicle\'s Inherent Driver never leaves it (ASLRB D5.1)';
  if (!vehicleCrewDef(env, v) && !smcCrew) return 'No crew counter for this vehicle';
  if (inMotion(v)) return 'A vehicle in Motion cannot be abandoned (ASLRB D5.41)';
  if (v.tags[T.moved] || v.tags[T3.movingTarget] || v.tags[T3.mpTrail] !== undefined) return 'The vehicle has moved this Player Turn (ASLRB D5.41)';
  if (firedNow(v) || swHeldBy(env.state, vid).some(firedNow)) return 'The vehicle fired this Player Turn (ASLRB D5.41)';
  if (isTi(v)) return `${vid} is TI this Player Turn (ASLRB A4.8)`;
  if (unhook && !towedGunOf(env, vid)) return 'The vehicle tows no Gun';
  return null;
}

/**
 * Why the Carrier `vid` may not be quick-dismounted now (D6.83: "The inherent crew/HS of a Carrier has the option to unload
 * more quickly as per 6.5"): during its own move, stopped, before it has spent more than 3/4 of its MP, with a quarter of
 * its MP left to spend (D6.5).
 */
export function quickDismountIllegal(env: QueryEnv, vid: PieceId): string | null {
  const v = env.state.pieces[vid];
  const d = v && vehicle(env, v);
  if (!v || !d) return 'Not a vehicle';
  if (!isCarrier(d)) return 'Only a Carrier\'s crew dismounts quickly (ASLRB D6.83)';
  if (env.state.phase !== 'MPh' || v.side !== env.state.attacker) return 'Only in its own MPh';
  if (v.loc.kind !== 'hex' || isWreck(v) || isAbandoned(v)) return 'The Carrier has no crew to dismount';
  if (!vehicleHasCrew(env, vid) || (!vehicleCrewDef(env, v) && !smcCrewOf(env, vid).length)) return 'No crew counter for this vehicle';
  const ms = moveState(env);
  if (!ms?.vehicle || ms.units[0] !== vid) return 'A quick dismount is an unload during the Carrier\'s own move (ASLRB D6.83, D6.5)';
  if (!ms.vehicle.stopped) return 'The Carrier must be stopped to unload (ASLRB D6.5)';
  if ((ms.spent[vid] ?? 0) > (3 * d.mp) / 4) return 'The Carrier has spent more than 3/4 of its MP: no more unloading this MPh (ASLRB D6.5)';
  if (moveInternals.remaining(ms, vid) < unloadMp(d)) return `Unloading costs ${unloadMp(d)} MP (a quarter of the allotment, ASLRB D6.5)`;
  return null;
}

/** D6.83: the crew leaves its Carrier as an unload (D6.5): placed beneath it with the MF the Carrier's spent MP cost it, free to move on. */
function quickDismount(ctx: Ctx, v: Piece, defId: string | null, sws: PieceId[] = []) {
  const d = vehicle(ctx, v)!;
  const ms = moveState(ctx)!;
  const mf = unloadSpent(d, ms.spent[v.id] ?? 0);
  const tags = mf >= 4 ? { [T.moved]: true } : { [UNLOAD_MF]: mf, [UNLOADED_FROM]: v.id };
  // A SMC crew comes out himself (A21.22; Q&A to A21.22, D5.4 & D5.6: as they entered).
  const smcs = releaseSmcCrew(ctx, v, tags);
  const id = smcs[0] ?? freshId(ctx, `${v.side}.crew`);
  if (!smcs.length) ctx.emit('piece.created', { piece: { id, defId: defId!, side: v.side, loc: { ...(v.loc as { kind: 'hex'; hex: string }) }, tags } });
  setTags(ctx, v.id, { [T3.abandoned]: true, [ABANDONED_TURN]: true });
  // It unloads "as per D6.5", so it may take the SW lying in the Carrier with it (Q&A [K33-d] to D6.5, D6.631 & D6.83).
  for (const w of [...sws].sort()) ctx.emit('piece.moved', { id: w, loc: { kind: 'held', by: id } });
  ctx.emit(ABANDON_EVENT, { vehicle: v.id, crew: id, quick: true });
  prcDisembarked(ctx, v.id, smcs.length ? smcs : [id]);
  const cur = moveState(ctx)!;
  // The Carrier, now crewless (D5.41), does nothing more this MPh: its move is halted where it stands, to end once the
  // DEFENDER has had his say on the unloading expenditure; the dismounted crew then moves on (D6.5).
  moveInternals.spendInPlace(ctx, cur, unloadMp(d), { stopped: [...new Set([...(cur.stopped ?? []), ...(smcs.length ? smcs : [id])])], halted: true });
  moveInternals.afterMfExpenditure(ctx);
}

/** D5.411: the vehicle self-destruction an abandoning crew chose. */
export const SELF_DESTRUCT_EVENT = 'asl.vehicle.selfDestruct';

/** The weapons of `v` its crew could malfunction as it leaves (D5.411): each functioning one with no Disabled counter. */
export function malfunctionable(env: QueryEnv, v: Piece): VehicleWeaponKey[] {
  const d = vehicle(env, v);
  if (!d) return [];
  const out: VehicleWeaponKey[] = [];
  // An optional MA (British Vehicle Note I) is there only on a vehicle set up with it.
  if ((d.ma || (d.maMg && (!optionalMaMg(d) || hasOptionalMa(env, v, d))) || d.ft?.ma) && v.tags[T.malf] === undefined && v.tags[T3.maDisabled] === undefined && !isWeaponDisabled(v, 'MA')) out.push('MA');
  for (const k of ['BMG', 'CMG', 'AAMG', 'AAMG2', 'RMG'] as const) {
    const mg = vehicleMgPiece(env, v, k);
    if (mg && mg.tags[T.malf] === undefined && mg.tags[T3.mgDisabled] === undefined && !isWeaponDisabled(v, k)) out.push(k);
  }
  return out;
}

/** Malfunction weapon `k` of vehicle `vid` (D5.411). */
function malfunctionWeapon(ctx: Ctx, vid: PieceId, k: VehicleWeaponKey) {
  const v = pieceOf(ctx, vid);
  if (k === 'MA') setTags(ctx, vid, { [T.malf]: true });
  else {
    const mg = vehicleMgPiece(ctx, v, k);
    if (mg) setTags(ctx, mg.id, { [T.malf]: true });
  }
}

/** Why the abandon options `a` are refused (D5.411, Q&A D5.41), or null. */
export function abandonOptionsIllegal(env: QueryEnv, vid: PieceId, a: { unhook?: boolean; destroy?: 'wreck' | VehicleWeaponKey[]; scrounge?: boolean; remove?: RemovableKey[] }): string | null {
  const v = env.state.pieces[vid];
  if (!v) return 'Not a vehicle';
  if (a.remove?.length) {
    const why = removalIllegal(env, vid, a.remove);
    if (why) return why;
    if (a.scrounge) return 'Remove its armament or Scrounge it, not both (ASLRB D6.631, D10.5)';
    if (Array.isArray(a.destroy) && a.destroy.some((k) => a.remove!.includes(k))) return 'A weapon Removed is not also malfunctioned (ASLRB D6.631, D5.411)';
  }
  if (a.destroy === 'wreck' && a.unhook) return 'A vehicle left a wreck tows nothing to unhook: choose one';
  if (Array.isArray(a.destroy)) {
    if (!a.destroy.length) return 'Name the weapons to malfunction';
    const can = malfunctionable(env, v);
    for (const k of a.destroy) if (!can.includes(k)) return `${k}: no functioning weapon to malfunction (ASLRB D5.411)`;
  } else if (a.destroy !== undefined && a.destroy !== 'wreck') return 'Destroy: a wreck or a list of weapons';
  if (a.scrounge) {
    if (smcCrewOf(env, vid).length) return 'A SMC crew scrounges nothing: only Infantry MMC scrounge (ASLRB D10.5)';
    if (v.tags[SCROUNGED] === true) return 'Already Scrounged (ASLRB D10.5)';
    if (!scroungeableWeapons(env, v).length) return 'Nothing to scrounge: no functioning BMG or AAMG (ASLRB D10.51)';
  }
  return null;
}

/** Why `crewId` may not enter Abandoned `vid` as its Inherent crew now (ASLRB D5.42), or null; `hook` a Gun to hook up as it does. */
export function reenterIllegal(env: QueryEnv, crewId: PieceId, vid: PieceId, hook?: PieceId, hookSmc?: PieceId[], smcs?: PieceId[]): string | null {
  if (env.state.phase !== 'MPh') return 'Only in the MPh (ASLRB D5.42)';
  if (moveState(env)) return 'Finish moving the current stack first';
  const crew = env.state.pieces[crewId];
  const v = env.state.pieces[vid];
  const d = v && vehicle(env, v);
  if (!crew || !v || !d) return 'Not a crew and a vehicle';
  if (crew.side !== env.state.attacker || v.side !== crew.side) return 'Not your units';
  if (isArmoredCupola(env, v)) return 'An Armored Cupola can hold no other unit—even a SMC—than its inherent Infantry crew (ASLRB D9.51)';
  if (!isAbandoned(v) || isWreck(v)) return 'Only an Abandoned vehicle is entered by a new crew (ASLRB D5.42)';
  if (v.tags[ABANDONED_TURN] !== undefined) return 'Its previous crew left this Player Turn (ASLRB D5.42)';
  if (crew.tags['noRecrew'] === vid) return 'This crew Abandoned it as a Recalled AFV and may not re-crew it (ASLRB D5.341)';
  // D5.42 "An Infantry unit may enter an Abandoned vehicle to become its Inherent crew": any MMC, or SMC (A21.21, A21.22,
  // D5.343); one other than a vehicular crew of its nationality becomes a Temporary crew (A21.22, `asl/vehicleCapture.ts`).
  if (!mmc(env, crew) && !smc(env, crew)) return 'Only Infantry enters a vehicle as its crew (ASLRB D5.42, A21.22)';
  if (smcs?.length) {
    if (!smc(env, crew)) return 'Only SMC man a vehicle together: an MMC enters as the crew on its own (ASLRB A21.22)';
    if (new Set([crewId, ...smcs]).size !== smcs.length + 1) return 'Each SMC once';
  }
  for (const id of [crewId, ...(smcs ?? [])]) {
    const u = env.state.pieces[id];
    if (!u || u.side !== crew.side || (id !== crewId && !smc(env, u))) return `${id}: not one of your SMC`;
    if (u.loc.kind !== 'hex' || locOf(env.state, u) !== locOf(env.state, v)) return 'The crew must be in the vehicle\'s Location at the start of its MPh (ASLRB D5.42)';
    if (u.tags[T.moved]) return `${id} has moved this MPh: it must spend all its MF (ASLRB D5.42)`;
    if (!isGoodOrder(env, u)) return 'A broken crew cannot enter a vehicle';
    if (isTi(u)) return `${id} is TI this Player Turn (ASLRB A4.8)`;
    // D6.631: a crew may carry back in the weapons Removed from this vehicle; anything else it drops first.
    if (swHeldBy(env.state, id).length > (mmc(env, u) ? removedHeldFor(env, id, vid).length : 0)) return `${id} must drop what it possesses first (it may carry in only the armament Removed from this vehicle, ASLRB D6.631)`;
  }
  if (hook) {
    const g = env.state.pieces[hook];
    const gd = g && gun(env, g);
    if (!g || !gd) return 'Not a Gun';
    const barred = towBarred(env, v, g);
    if (barred) return barred;
    if (towedGunOf(env, vid) || porteeGunOf(env, vid)) return 'The vehicle already carries a Gun';
    if (g.loc.kind !== 'held') return 'The Gun must be possessed by its crew on foot in the Location (ASLRB C10.11)';
    const gc = pieceOf(env, g.loc.by);
    if (gc.loc.kind !== 'hex' || locOf(env.state, gc) !== locOf(env.state, v)) return 'The Gun\'s crew must be on foot in the Location (ASLRB C10.11)';
    if (!isGoodOrder(env, gc) || isPinned(gc) || isTi(gc)) return 'The Gun needs an unpinned Good Order crew, HS or five SMC (ASLRB C10.111)';
    const group = crewGroupIllegal(env, gc, hookSmc);
    if (group) return group;
    if (!gd.qsu && !isLimbered(g)) return 'A non-QSU Gun must first be limbered (ASLRB C10.11)';
    if (firedNow(g) || firedNow(gc)) return 'The Gun or its crew fired this Player Turn (ASLRB C10.11)';
    const aboard = ppAboard(env, vid);
    if (aboard > 0 && aboard > ppCapacity(env, vid) - towPp(gd)) return `Not enough room: towing takes ${towPp(gd)} PP off the vehicle's capacity (ASLRB C10.13)`;
  }
  return null;
}

/** A move state for units that spend their whole MPh where they stand (D5.41, D5.42, C10.51): the DEFENDER's First Fire follows. */
function standingState(env: QueryEnv, hex: string, units: PieceId[], stopped: PieceId[], mf: number, hazardous: boolean): MoveState {
  return {
    units,
    stopped,
    started: units,
    hex,
    off: null,
    allowance: Object.fromEntries(units.map((u) => [u, mf])),
    spent: Object.fromEntries(units.map((u) => [u, mf])),
    doubleTime: false,
    assault: false,
    hexesEntered: 0,
    roadOnly: false,
    viaRoad: false,
    mfHere: Math.max(1, mf),
    firedHere: {},
    residualDrmHere: null,
    smokeTried: false,
    leaderBonus: [],
    from: null,
    trail: [{ hex, mp: Math.max(1, mf) }],
    halted: true,
    ...(hazardous ? { hazardous: true as const } : {}),
  } satisfies MoveState;
  void env;
}

function eliminateGun(ctx: Ctx, g: Piece, why: string) {
  ctx.emit('piece.eliminated', { id: g.id, reason: why });
}

/** Hook `g` up to `v` now (the D5.43 checks passed): in tow, Emplacement and acquisition gone, CA as asked. */
function hookNow(ctx: Ctx, v: Piece, g: Piece, ca?: number) {
  const from = coveredArc(g);
  if (ca !== undefined && ca !== from) ctx.emit('sk2.gun.ca', { gun: g.id, from, to: ca, spines: spineChange(from, ca), reason: 'tow' });
  ctx.emit('piece.moved', { id: g.id, loc: { kind: 'aboard', by: v.id } });
  setTags(ctx, g.id, { [IN_TOW]: true, [T2.emplaced]: null, [T2.hip]: null, ...acqClearOf(g) });
}

function unhookNow(ctx: Ctx, g: Piece, crew: PieceId, ca?: number, smcs?: PieceId[]) {
  const from = coveredArc(g);
  if (ca !== undefined && ca !== from) ctx.emit('sk2.gun.ca', { gun: g.id, from, to: ca, spines: spineChange(from, ca), reason: 'tow' });
  ctx.emit('piece.moved', { id: g.id, loc: { kind: 'held', by: crew } });
  setTags(ctx, g.id, { [IN_TOW]: null, [UNHOOKED]: true, ti: true });
  for (const id of [crew, ...(smcs ?? [])].sort()) setTags(ctx, id, { ti: true });
}

const fitFor = (env: QueryEnv, p: Piece | undefined): boolean => !!p && p.loc.kind !== 'eliminated' && isGoodOrder(env, p) && !isPinned(p) && !isBroken(p);

/** Resolve a declared hook-up or unhooking once the DEFENDER has had his say (D5.43). */
function resolvePending(ctx: Ctx) {
  for (const v of Object.values(ctx.state.pieces).sort(byId)) {
    const hook = pendingOf(v, TOW_HOOK);
    const unhook = pendingOf(v, TOW_UNHOOK);
    if (!hook && !unhook) continue;
    setTags(ctx, v.id, { [TOW_HOOK]: null, [TOW_UNHOOK]: null });
    const alive = v.loc.kind === 'hex' && !isWreck(v);
    if (hook) {
      const g = ctx.state.pieces[hook.gun];
      const crew = ctx.state.pieces[hook.crew];
      const ids = crewIds(hook);
      // Every one of the crew (all five SMC) must come through unpinned and in Good Order (D5.43, C10.111).
      const ok = alive && !!g && g.loc.kind === 'held' && g.loc.by === hook.crew && ids.every((id) => fitFor(ctx, ctx.state.pieces[id]) && locOf(ctx.state, ctx.state.pieces[id]!) === locOf(ctx.state, v));
      if (ok) {
        hookNow(ctx, v, g!, hook.ca);
        const load = !!hook.load;
        if (load) {
          const keep = loadKeepsConcealment(ctx, v.id, ids);
          for (const id of ids) ctx.emit('piece.moved', { id, loc: { kind: 'aboard', by: v.id } });
          shareConcealment(ctx, v.id, ids, keep);
          ctx.emit('asl.passengers.boarded', { vehicle: v.id, units: ids });
        }
        for (const id of [...new Set([g!.id, ...ids, v.id, ...passengersOf(ctx, v.id).map((p) => p.id)])].sort()) if (ctx.state.pieces[id] && !isTi(pieceOf(ctx, id))) setTags(ctx, id, { ti: true });
        // TI: the vehicle's move is over (A4.8).
        const ms = moveState(ctx);
        if (ms?.vehicle && ms.units[0] === v.id) ctx.emit('sk1.move.state', { state: { ...ms, halted: true } });
        ctx.emit(TOW_EVENT, { vehicle: v.id, gun: g!.id, crew: crew!.id, ...(hook.smc ? { smc: hook.smc } : {}), hook: true, ok: true, ...(load ? { load: true } : {}), ...(hook.ca !== undefined ? { ca: hook.ca } : {}) } satisfies TowEvent);
      } else ctx.emit(TOW_EVENT, { vehicle: v.id, gun: hook.gun, crew: hook.crew, ...(hook.smc ? { smc: hook.smc } : {}), hook: true, ok: false } satisfies TowEvent);
    }
    if (unhook) {
      const g = ctx.state.pieces[unhook.gun];
      const ids = crewIds(unhook);
      const ok =
        alive &&
        !!g &&
        isInTow(g) &&
        g.loc.kind === 'aboard' &&
        g.loc.by === v.id &&
        ids.every((id) => {
          const c = ctx.state.pieces[id];
          return fitFor(ctx, c) && c!.loc.kind === 'hex' && locOf(ctx.state, c!) === locOf(ctx.state, v);
        });
      if (ok) unhookNow(ctx, g!, unhook.crew, unhook.ca, unhook.smc);
      ctx.emit(TOW_EVENT, { vehicle: v.id, gun: unhook.gun, crew: unhook.crew, ...(unhook.smc ? { smc: unhook.smc } : {}), hook: false, ok, ...(ok && unhook.ca !== undefined ? { ca: unhook.ca } : {}) } satisfies TowEvent);
    }
  }
}

const hasPending = (env: QueryEnv) => Object.values(env.state.pieces).some((p) => p.tags[TOW_HOOK] !== undefined || p.tags[TOW_UNHOOK] !== undefined);

function placeOnFoot(ctx: Ctx, v: Piece, units: PieceId[]) {
  if (v.loc.kind !== 'hex') return;
  const { hex, level, sub } = v.loc;
  for (const u of [...units].sort()) ctx.emit('piece.moved', { id: u, loc: { kind: 'hex', hex, ...(level ? { level } : {}), ...(sub ? { sub } : {}) } });
  ctx.emit('asl.passengers.unloaded', { vehicle: v.id, units: [...units].sort() });
}

/** Why a porteed Gun may not fire now (C10.54: only where its Note allows Portee Fire; no Bounding (First) or Motion Fire), or null. */
function porteeFireIllegal(env: QueryEnv, weapon: PieceId, mode: string): string | null {
  const g = env.state.pieces[weapon];
  const vid = g?.tags[PORTEE] as PieceId | undefined;
  if (!g || vid === undefined) return null;
  if (!gun(env, g)?.portee?.fire) return 'This Gun may not fire en portee (the Ordnance Notes, ASLRB C10.54)';
  if (g.loc.kind !== 'held') return 'Its crew must be aboard to fire it en portee (ASLRB C10.54)';
  const veh = env.state.pieces[vid];
  if (!veh) return null;
  if (inMotion(veh)) return 'No Motion Fire en portee (ASLRB C10.54)';
  if (mode === 'bounding' || (mode === 'advancing' && (veh.tags[T3.mpTrail] !== undefined || veh.tags[T3.movingTarget] === true))) return 'No Bounding (First) Fire en portee (ASLRB C10.54)';
  return null;
}

/** The CA a porteed Gun keeps relative to its vehicle: the VCA or its rear (C10.53). */
const porteeCa = (v: Piece, rear: boolean) => (vcaOf(v) + (rear ? 3 : 0)) % SPINES;

/**
 * Why Gun `gid` may not start the scenario hooked up to, or en portee on, the vehicle its setup names (ASLRB C10.1, C10.5,
 * C11.3), or null. C11.3 "If a Gun ... starts a scenario hooked up ... it loses the 'Emplaced' To Hit DRM": a Gun may set up
 * in tow. C10.5 "(un)loaded on a vehicle (during setup/play)". The vehicle must be the side's, set up in the same setup (or
 * already on the map), able to tow it (`towBarred`) or noted to portee it in this period, carrying no other Gun; "No vehicle
 * may tow a Gun ... into a building/rubble", so a towing vehicle sets up outside them. Neither is HIP: the Gun lies in its
 * vehicle (no Location of its own). The crew may set up anywhere its own setup allows.
 */
export function setupTowIllegal(env: QueryEnv, side: string, action: SetupAction, gid: PieceId): string | null {
  const spec = action.guns?.[gid];
  if (!spec || (spec.tow === undefined && spec.portee === undefined)) return null;
  if (spec.tow !== undefined && spec.portee !== undefined) return `${gid}: a vehicle may not have one Gun en portee and another hooked up (ASLRB C10.5)`;
  const vid = (spec.tow ?? spec.portee)!;
  const g = env.state.pieces[gid];
  const v = env.state.pieces[vid];
  const gd = g && gun(env, g);
  if (!g || !gd || g.side !== side) return `${gid}: not your Gun`;
  if (!v || v.side !== side || !vehicle(env, v)) return `${gid}: ${vid} is not your vehicle`;
  if (isWreck(v)) return `${gid}: a wreck carries nothing`;
  const at = action.placements[vid] ?? (v.loc.kind === 'hex' ? locOf(env.state, v) : undefined);
  if (!at) return `${gid}: set up its vehicle ${vid} too`;
  const holder = action.sw?.[gid] ?? (g.loc.kind === 'held' ? g.loc.by : gid);
  const gAt = action.placements[holder];
  if (gAt && hexOfLoc(gAt) !== hexOfLoc(at)) return `${gid}: set it up in the hex of the vehicle that carries it`;
  if (spec.hip) return `${gid}: a Gun in tow or en portee lies in its vehicle and is not hidden on its own`;
  const others = Object.entries(action.guns ?? {}).filter(([id, o]) => id !== gid && (o.tow === vid || o.portee === vid));
  if (others.length || towedGunOf(env, vid) || porteeGunOf(env, vid)) return `${gid}: ${vid} already carries a Gun (ASLRB C10.11, C10.5)`;
  if (spec.tow !== undefined) {
    const barred = towBarred(env, v, g);
    if (barred) return `${gid}: ${barred}`;
    const hex = hexOfLoc(at);
    if (statics(env).map.hex(hex)?.buildingId || terrainOf(env, hex).id.startsWith('building') || terrainOf(env, hex).id.startsWith('rubble') || rubbleAt(env, hex)) return `${gid}: no vehicle may tow a Gun into a building or rubble (ASLRB C10.1)`;
    return null;
  }
  if (!gd.portee || !gd.portee.vehicles.includes(v.defId)) return `${gid}: ${vid} may not carry this Gun en portee (the Ordnance Notes, ASLRB C10.5)`;
  if (!inPorteePeriod(env, gd.portee)) return `${gid}: not in this scenario's period (the Ordnance Notes, ASLRB C10.5)`;
  if (ppAboard(env, vid) > 5) return `${gid}: the Gun and its ammo use all but 5PP of the vehicle (ASLRB C10.5)`;
  return null;
}

export const aslTowingModule: RuleModule = {
  id: 'asl.towing',
  ref: 'ASLRB C10.1-C10.13, C10.31, C10.5-C10.54, D5.41-D5.43',
  summary: 'Towing Guns (hooking up and unhooking, the extra MP, the PP it takes), carrying them en portee, and a vehicle\'s crew abandoning or retaking it.',
  requires: ['sk1.movement', 'asl.passengers', 'asl.limber'],
  install(r) {
    r.event<TowEvent>({ type: TOW_EVENT, apply() {} });
    // C10.1, C10.5, C11.3: a Gun set up in tow or en portee.
    r.contribute({
      id: 'asl.towing.setup',
      query: 'setup.illegal',
      ref: 'ASLRB C10.1, C10.5, C11.3',
      apply: (v, { side, action }, env) => {
        if (v) return v;
        for (const gid of Object.keys((action as SetupAction).guns ?? {}).sort()) {
          const why = setupTowIllegal(env, side, action as SetupAction, gid);
          if (why) return why;
        }
        return null;
      },
    });
    r.procedure<SetupPlacedFn>(SETUP_PLACED, (next) => (ctx, action, decision) => {
      next?.(ctx, action, decision);
      for (const [gid, spec] of Object.entries(action.guns ?? {}).sort(([a], [b]) => (a < b ? -1 : 1))) {
        const vid = spec.tow ?? spec.portee;
        const g = ctx.state.pieces[gid];
        const v = vid ? ctx.state.pieces[vid] : undefined;
        const gd = g && gun(ctx, g);
        if (!g || !gd || !v) continue;
        // "A non-QSU Gun must first be limbered" (C10.11), "(un)loads in Limbered mode" (C10.51).
        const limber = !gd.qsu && !isLimbered(g);
        if (spec.tow) hookNow(ctx, v, g);
        else {
          const to = porteeCa(v, !!spec.rear);
          const from = coveredArc(g);
          if (to !== from) ctx.emit('sk2.gun.ca', { gun: gid, from, to, spines: spineChange(from, to), reason: 'vehicle' });
          ctx.emit('piece.moved', { id: gid, loc: { kind: 'aboard', by: v.id } });
          setTags(ctx, gid, { [PORTEE]: v.id, ...(spec.rear ? { [PORTEE_REAR]: true } : {}), [T2.emplaced]: null, [T2.hip]: null });
        }
        if (limber) setTags(ctx, gid, { [LIMBERED_TAG]: true });
      }
    });
    r.event<{ vehicle: PieceId; gun: PieceId; crew: PieceId; load: boolean; ok: boolean }>({ type: PORTEE_EVENT, apply() {} });
    // `forced`: not the crew's choice (a broken crew's rout, D5.311; a Recalled AFV that cannot leave, D5.341).
    r.event<{ vehicle: PieceId; crew: PieceId; unhook?: PieceId; forced?: 'rout' | 'recall'; quick?: true }>({ type: ABANDON_EVENT, apply() {} });
    r.event<{ vehicle: PieceId; crew: PieceId; ok: boolean; hook?: PieceId; smc?: PieceId[] }>({ type: REENTER_EVENT, apply() {} });
    r.event<{ vehicle: PieceId; crew: PieceId; destroy: 'wreck' | VehicleWeaponKey[] }>({ type: SELF_DESTRUCT_EVENT, apply() {} });
    // The crew counter goes into the vehicle as its Inherent crew: out of play, no casualty (D5.42).
    r.event<{ crew: PieceId; vehicle: PieceId }>({
      type: CREW_ENTERED,
      apply(d, p) {
        const c = d.pieces[p.crew];
        if (!c) return;
        c.loc = { kind: 'eliminated' };
        // The Stun "+1" it carries goes back onto the vehicle (D5.34; `asl/crewCarryover.ts`), read off it after this.
        c.tags = { [CREWED]: p.vehicle, ...(c.tags['stunPlus1'] === true ? { stunPlus1: true } : {}) };
      },
    });

    // ------------------------------------------------------------ hooking up, unhooking (C10.11, C10.12)
    r.action<TowAction & { type: 'tow.hook' }>({
      type: 'tow.hook',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const ms = moveState(env);
        if (env.state.phase !== 'MPh' || !ms?.vehicle || !ms.units[0] || !env.state.pieces[ms.units[0]]) return [];
        const vid = ms.units[0];
        return Object.values(env.state.pieces)
          .filter((g) => g.side === env.state.attacker && gun(env, g) && g.loc.kind === 'held')
          .sort(byId)
          .flatMap((g) => {
            const groups = hookSmcGroups(env, g);
            // Each hook-up, and the same with the crew loading into the towing vehicle as it hooks up (C10.11).
            return groups
              .filter((sm) => !hookIllegal(env, vid, g.id, false, sm))
              .flatMap((sm) => {
                const hook = { type: 'tow.hook' as const, vehicle: vid, gun: g.id, ...(sm ? { smc: sm } : {}) };
                return hookIllegal(env, vid, g.id, true, sm) ? [hook] : [hook, { ...hook, load: true }];
              });
          });
      },
      validate(env, a) {
        if (a.ca !== undefined && (!Number.isInteger(a.ca) || a.ca < 0 || a.ca >= SPINES)) return 'Covered Arc is a hexspine 0-5';
        return hookIllegal(env, a.vehicle, a.gun, !!a.load, a.smc);
      },
      resolve(ctx, a) {
        const ms = moveState(ctx)!;
        const v = pieceOf(ctx, a.vehicle);
        const g = pieceOf(ctx, a.gun);
        const crew = (g.loc as { by: PieceId }).by;
        const cost = hookCost(vehicle(ctx, v)!, gun(ctx, g)!);
        const smcs = a.smc?.length ? [...a.smc].sort() : undefined;
        setTags(ctx, v.id, { [TOW_HOOK]: JSON.stringify({ gun: g.id, crew, ...(smcs ? { smc: smcs } : {}), ...(a.load ? { load: true } : {}), ...(a.ca !== undefined ? { ca: a.ca } : {}) } satisfies Pending) });
        // Not a moving target (C10.11): the vehicle stays stopped; the crew joins the expenditure as a target (D5.43).
        moveInternals.spendInPlace(ctx, ms, cost, { stopped: [...new Set([...(ms.stopped ?? []), crew, ...(smcs ?? [])])] });
        moveInternals.afterMfExpenditure(ctx);
      },
    });
    r.action<TowAction & { type: 'tow.unhook' }>({
      type: 'tow.unhook',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const ms = moveState(env);
        if (env.state.phase !== 'MPh' || !ms?.vehicle || !ms.units[0] || !env.state.pieces[ms.units[0]]) return [];
        const vid = ms.units[0];
        return [...(unhookIllegal(env, vid) ? [] : [{ type: 'tow.unhook' as const, vehicle: vid }]), ...unhookSmcGroups(env, vid).map((g) => ({ type: 'tow.unhook' as const, vehicle: vid, crew: g[0]!, smc: g.slice(1) }))];
      },
      validate(env, a) {
        if (a.ca !== undefined && (!Number.isInteger(a.ca) || a.ca < 0 || a.ca >= SPINES)) return 'Covered Arc is a hexspine 0-5';
        return unhookIllegal(env, a.vehicle, a.crew, a.smc);
      },
      resolve(ctx, a) {
        const ms = moveState(ctx)!;
        const v = pieceOf(ctx, a.vehicle);
        const g = towedGunOf(ctx, v.id)!;
        const crew = unhookCrew(ctx, v, a.crew)!;
        const smcs = a.smc?.length ? [...a.smc].sort() : undefined;
        const ids = crewIds({ crew: crew.id, ...(smcs ? { smc: smcs } : {}) });
        // The crew disembarks with it, at no extra cost (C10.12), and stays in the hex.
        const off = ids.filter((id) => ctx.state.pieces[id]?.loc.kind === 'aboard');
        if (off.length) {
          placeOnFoot(ctx, v, off);
          for (const id of off) setTags(ctx, id, { [T.moved]: true });
        }
        setTags(ctx, v.id, { [TOW_UNHOOK]: JSON.stringify({ gun: g.id, crew: crew.id, ...(smcs ? { smc: smcs } : {}), ...(a.ca !== undefined ? { ca: a.ca } : {}) } satisfies Pending) });
        const cur = moveState(ctx) ?? ms;
        moveInternals.spendInPlace(ctx, cur, hookCost(vehicle(ctx, v)!, gun(ctx, g)!), { stopped: [...new Set([...(cur.stopped ?? []), ...ids])] });
        moveInternals.afterMfExpenditure(ctx);
      },
    });
    // The outcome, before the mover goes on (D5.43; C10.12 "before the vehicle spends another MP").
    r.procedure<MoveHoldFn>(MOVE_BEFORE_RESUME, (next) => (ctx) => {
      if (hasPending(ctx)) resolvePending(ctx);
      return next!(ctx);
    });

    // ------------------------------------------------------------ the record of this MPh's move (C10.11, C10.31)
    r.procedure<MoveFinishFn>(MOVE_FINISH, (next) => (ctx) => {
      const ms = moveState(ctx);
      if (hasPending(ctx)) resolvePending(ctx);
      if (ms && !ms.vehicle) {
        for (const u of ms.units) {
          const p = ctx.state.pieces[u];
          if (!p || p.loc.kind === 'eliminated') continue;
          const before = typeof p.tags[MPH_MF] === 'number' ? (p.tags[MPH_MF] as number) : 0;
          if ((ms.spent[u] ?? 0) > 0) setTags(ctx, u, { [MPH_MF]: before + (ms.spent[u] ?? 0) });
        }
        // C10.31: "can still attempt to push that Gun another hex in that MPh (i.e., can attempt another Manhandling DR)":
        // not if the Gun had to stop; else only if some adjacent hex is a push the stack could still make with the MF it
        // has left (C10.3 "provided all the Infantry which has engaged in pushing ... have sufficient MF left").
        if (ms.manhandle && (ms.hexesEntered > 0 || ms.manhandle.mustStop)) {
          const open: MoveState = { ...ms, halted: false };
          const on = !ms.manhandle.mustStop && !!ms.hex && statics(ctx).map.neighbors(ms.hex).some((to) => !pushIllegal(ctx, open, to));
          setTags(ctx, ms.manhandle.gun, { [PUSH_ON]: on });
        }
      }
      const units = ms ? [...ms.units, ...(ms.stopped ?? [])] : [];
      next?.(ctx);
      for (const u of [...new Set(units)].sort()) {
        const p = ctx.state.pieces[u];
        if (p?.tags[PORTEE_TRY] !== undefined) finishPortee(ctx, p);
        if (p?.tags[REENTER] !== undefined) finishReenter(ctx, p);
      }
    });

    // ------------------------------------------------------------ towing (C10.1, C10.13)
    r.contribute({
      id: 'asl.towing.extraMp',
      query: 'vehicle.extraMp',
      ref: 'ASLRB C10.1',
      apply: (v, { vehicle: vid }, env) => v + (towedGunOf(env, vid) ? 1 : 0),
    });
    r.contribute({
      id: 'asl.towing.step',
      query: 'vehicle.stepIllegal',
      ref: 'ASLRB C10.1',
      layer: 20,
      apply(v, { ms, to }, env) {
        if (v || !towedGunOf(env, ms.units[0]!)) return v;
        const map = statics(env).map;
        const h = map.hex(to);
        if (h && (h.buildingId || h.terrain.startsWith('building') || h.terrain.startsWith('rubble'))) return 'A vehicle towing a Gun may not enter a building or rubble (ASLRB C10.1)';
        const sides = ms.hex ? ((map.hexside?.(ms.hex, to) as unknown as { kind: string }[] | undefined) ?? []) : [];
        // Bocage is a hedge (B9.5: all wall rules apply to it).
        if (sides.some((s) => s.kind === 'wall' || s.kind === 'hedge' || s.kind === 'bocage')) return 'A vehicle towing a Gun may not cross a wall or hedge (ASLRB C10.1)';
        return null;
      },
    });
    r.contribute({
      id: 'asl.towing.pp',
      query: 'vehicle.ppCapacity',
      ref: 'ASLRB C10.13, C10.5',
      apply(v, { vehicle: vid }, env) {
        const t = towedGunOf(env, vid);
        if (t) return v - towPp(gun(env, t)!);
        return porteeGunOf(env, vid) ? Math.min(v, 5) : v;
      },
    });
    // C10.13: "A dm 76-82mm mortar lowers a vehicle's Passenger PP capacity by only four PP." Not as Rider cargo: D6.2 "a dm
    // 76-82mm mortar is transported by Riders at its normal five PP cost".
    r.contribute({
      id: 'asl.towing.dmMortarPp',
      query: 'sw.pp',
      ref: 'ASLRB C10.13',
      layer: 30,
      apply(v, { sw }, env) {
        const p = env.state.pieces[sw];
        const d = p && gun(env, p);
        if (!p || !d || d.type !== 'MTR' || d.caliber < 76 || d.caliber > 82 || !isDismantled(p)) return v;
        const holder = p.loc.kind === 'held' ? env.state.pieces[p.loc.by] : p;
        return holder?.loc.kind === 'aboard' && holder.loc.as !== 'rider' ? Math.min(v, 4) : v;
      },
    });
    // C10.3: not pushed in the Player Turn it is unhooked.
    r.contribute({
      id: 'asl.towing.unhookedPush',
      query: 'gun.cannotPush',
      ref: 'ASLRB C10.3',
      layer: 20,
      apply: (v, { gun: id }, env) => v ?? (env.state.pieces[id]?.tags[UNHOOKED] !== undefined ? 'The Gun was unhooked this Player Turn: it may not be pushed (ASLRB C10.3)' : null),
    });

    // A TI vehicle may not move or fire (A4.8; C10.11, C10.51); its MGs are refused through their holder (`asl.labor`).
    r.contribute({
      id: 'asl.towing.tiVehicle',
      query: 'vehicle.cannotStart',
      ref: 'ASLRB A4.8, C10.11',
      layer: 20,
      apply: (v, { vehicle: vid }, env) => v ?? (env.state.pieces[vid]?.tags['ti'] === true ? `${vid} is TI this Player Turn and may not move (ASLRB A4.8)` : null),
    });
    r.contribute({
      id: 'asl.towing.tiMa',
      query: 'ordnance.maIllegal',
      ref: 'ASLRB A4.8',
      apply: (v, { shot }, env) => v ?? (env.state.pieces[shot.weapon]?.tags['ti'] === true ? `${shot.weapon} is TI this Player Turn and may not fire (ASLRB A4.8)` : null),
    });

    // The Gun goes with its vehicle (C10.1, C10.52).
    r.procedure<EffectAppliedFn>(VS.effectApplied, (next) => (ctx, id, effect, before, opts) => {
      next?.(ctx, id, effect, before, opts);
      if (effect !== 'wreck') return;
      const t = towedGunOf(ctx, id);
      if (t) eliminateGun(ctx, t, 'towed by a destroyed vehicle (ASLRB C10.1)');
      const p = porteeGunOf(ctx, id);
      if (p) eliminateGun(ctx, p, 'carried en portee by a destroyed vehicle (ASLRB C10.52)');
    });
    r.on<{ id: PieceId }>({
      id: 'asl.towing.vehicleGone',
      event: 'piece.eliminated',
      handler(ctx, ev) {
        const v = ctx.state.pieces[ev.payload.id];
        if (!v || !vehicle(ctx, v)) return;
        const g = towedGunOf(ctx, v.id) ?? porteeGunOf(ctx, v.id);
        if (g) eliminateGun(ctx, g, 'its vehicle was eliminated (ASLRB C10.1, C10.52)');
      },
    });

    // ------------------------------------------------------------ en portee (C10.5-C10.54)
    r.action<TowAction & { type: 'move.portee' }>({
      type: 'move.portee',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh' || moveState(env)) return [];
        const out: { type: 'move.portee'; crew: PieceId; vehicle: PieceId }[] = [];
        const vs = Object.values(env.state.pieces).filter((p) => p.side === env.state.attacker && p.loc.kind === 'hex' && vehicle(env, p)?.pp).sort(byId);
        for (const c of Object.values(env.state.pieces).sort(byId)) {
          if (c.side !== env.state.attacker || c.loc.kind !== 'hex' || mmc(env, c)?.kind !== 'crew') continue;
          for (const v of vs) if (!porteeIllegal(env, c.id, v.id)) out.push({ type: 'move.portee', crew: c.id, vehicle: v.id });
        }
        return out;
      },
      validate: (env, a) => porteeIllegal(env, a.crew, a.vehicle),
      resolve(ctx, a) {
        const crew = pieceOf(ctx, a.crew);
        const v = pieceOf(ctx, a.vehicle);
        const load = !!swHeldBy(ctx.state, a.crew).find((w) => gun(ctx, w));
        const mf = unitMf(ctx, a.crew);
        setTags(ctx, a.crew, { [PORTEE_TRY]: JSON.stringify({ vehicle: v.id, load, ...(a.rear ? { rear: true } : {}) }), [T.moved]: true, [T2.hazardous]: true });
        ctx.emit('sk1.move.state', { state: standingState(ctx, (v.loc as { hex: string }).hex, [crew.id], [], mf, true) });
        moveInternals.afterMfExpenditure(ctx);
      },
    });
    // A crew getting in takes its porteed Gun; getting out, it leaves it in the vehicle (C10.54).
    r.on<{ vehicle: PieceId; units: PieceId[] }>({
      id: 'asl.portee.boarded',
      event: 'asl.passengers.boarded',
      handler(ctx, ev) {
        const g = porteeGunOf(ctx, ev.payload.vehicle);
        if (!g || g.loc.kind !== 'aboard') return;
        const c = ev.payload.units.map((u) => pieceOf(ctx, u)).find((p) => mmc(ctx, p)?.kind === 'crew' && !swHeldBy(ctx.state, p.id).some((w) => gun(ctx, w)));
        if (c) ctx.emit('piece.moved', { id: g.id, loc: { kind: 'held', by: c.id } });
      },
    });
    r.on<{ vehicle: PieceId; units: PieceId[] }>({
      id: 'asl.portee.unloaded',
      event: 'asl.passengers.unloaded',
      handler(ctx, ev) {
        for (const u of ev.payload.units) for (const w of swHeldBy(ctx.state, u)) if (w.tags[PORTEE] === ev.payload.vehicle) ctx.emit('piece.moved', { id: w.id, loc: { kind: 'aboard', by: ev.payload.vehicle } });
      },
    });
    // C10.53: the Gun's CA turns with the vehicle, never on its own; C10.54: Portee Fire only where the Note gives it.
    r.on<{ id: PieceId; tags: Record<string, unknown> }>({
      id: 'asl.portee.vca',
      event: 'piece.tagged',
      handler(ctx, ev) {
        if (ev.payload.tags[T3.vca] === undefined) return;
        const g = porteeGunOf(ctx, ev.payload.id);
        if (!g) return;
        const to = porteeCa(pieceOf(ctx, ev.payload.id), g.tags[PORTEE_REAR] === true);
        const from = coveredArc(g);
        if (to !== from) ctx.emit('sk2.gun.ca', { gun: g.id, from, to, spines: spineChange(from, to), reason: 'vehicle' });
      },
    });
    r.contribute({
      id: 'asl.portee.ca',
      query: 'gun.canChangeCa',
      ref: 'ASLRB C10.53',
      layer: 20,
      apply: (v, { gun: id }, env) => v ?? (env.state.pieces[id]?.tags[PORTEE] !== undefined ? 'A porteed Gun\'s CA turns only with its vehicle (ASLRB C10.53)' : null),
    });
    r.contribute({ id: 'asl.portee.fire', query: 'ordnance.weaponIllegal', ref: 'ASLRB C10.54', apply: (v, { weapon, mode }, env) => v ?? porteeFireIllegal(env, weapon, mode) });
    r.contribute({ id: 'asl.portee.fireShot', query: 'ordnance.illegal', ref: 'ASLRB C10.54', apply: (v, { shot, mode }, env) => v ?? porteeFireIllegal(env, shot.weapon, mode) });
    r.contribute({
      id: 'asl.portee.shotCa',
      query: 'ordnance.illegal',
      ref: 'ASLRB C10.53',
      apply(v, { shot }, env) {
        if (v) return v;
        const g = env.state.pieces[shot.weapon];
        if (!g || g.tags[PORTEE] === undefined) return null;
        if (shot.ca !== undefined && shot.ca !== coveredArc(g)) return 'A porteed Gun\'s CA turns only with its vehicle (ASLRB C10.53)';
        const map = statics(env).map;
        const here = hexOf(env.state, g);
        const from = here ? map.hex(here)?.cube : undefined;
        const to = map.hex(shot.target.split(':')[0]!)?.cube;
        const ca = coveredArc(g);
        if (from && to && ca !== null && here !== shot.target.split(':')[0] && !inCoveredArc(from, ca, to)) return 'The target is outside the porteed Gun\'s CA (ASLRB C10.53)';
        return null;
      },
    });
    // C10.53: Passengers behind a porteed AT's Gunshield, against Direct Fire from within its CA.
    r.contribute({
      id: 'asl.portee.gunshield',
      query: 'gun.shieldDrm',
      ref: 'ASLRB C10.53',
      layer: 20,
      apply(v, { unit, attack }, env) {
        const p = env.state.pieces[unit];
        if (p?.loc.kind !== 'aboard') return v;
        const g = porteeGunOf(env, p.loc.by);
        const gd = g && gun(env, g);
        if (!g || !gd) return v;
        if (!gd.gunshield || gd.type !== 'AT' || !isGoodOrder(env, p) || attack.ordnance?.indirect || attack.parts.length === 0) return 0;
        const map = statics(env).map;
        const hex = hexOf(env.state, p);
        const ca = coveredArc(g);
        if (!hex || ca === null) return 0;
        if (attack.parts.some((part) => { const d = defOf(env, pieceOf(env, part.piece)) as { type?: string }; return d.type === 'MTR' || d.type === 'FT'; })) return 0;
        if (!attack.parts.every((part) => inCoveredArc(map.hex(hex)!.cube, ca, map.hex(part.hex)!.cube))) return 0;
        return attack.ordnance?.targetType === 'ITT' ? 2 : Math.max(0, 2 - Math.max(0, env.query('hex.tem', { hex }, 0)));
      },
    });

    // ------------------------------------------------------------ D5.41 voluntary Abandonment, D5.42 a new crew
    r.action<TowAction & { type: 'vehicle.abandon' }>({
      type: 'vehicle.abandon',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh') return [];
        const ms = moveState(env);
        if (ms) {
          if (!ms.vehicle || quickDismountIllegal(env, ms.units[0]!)) return [];
          const quick = { type: 'vehicle.abandon' as const, vehicle: ms.units[0]!, quick: true };
          const loose = weaponsAboard(env, ms.units[0]!).map((w) => w.id);
          return loose.length ? [quick, { ...quick, sw: loose }] : [quick];
        }
        return Object.values(env.state.pieces)
          .filter((p) => p.side === env.state.attacker && vehicle(env, p) && !abandonIllegal(env, p.id))
          .sort(byId)
          .flatMap((p) => {
            const base = { type: 'vehicle.abandon' as const, vehicle: p.id };
            const weapons = malfunctionable(env, p);
            // D5.411 and Q&A D5.41: leave it a wreck, malfunction its working weapons, or scrounge it at once.
            // D6.631: Remove everything removable.
            const rem = removablesOf(env, p, 'crew').map((x) => x.weapon);
            const options = [{ ...base, destroy: 'wreck' as const }, ...(weapons.length ? [{ ...base, destroy: weapons }] : []), { ...base, scrounge: true }, ...(rem.length ? [{ ...base, remove: rem }] : [])].filter((a) => !abandonOptionsIllegal(env, p.id, a));
            return [base, ...(towedGunOf(env, p.id) ? [{ ...base, unhook: true }] : []), ...options];
          });
      },
      validate(env, a) {
        if (a.ca !== undefined && (!Number.isInteger(a.ca) || a.ca < 0 || a.ca >= SPINES)) return 'Covered Arc is a hexspine 0-5';
        if (a.sw?.length && !a.quick) return 'Only a quick dismount takes the SW lying in the Carrier along (ASLRB D6.83, D6.5)';
        if (a.quick && a.sw?.some((w) => !weaponsAboard(env, a.vehicle).some((x) => x.id === w))) return 'Only a SW lying in the Carrier goes along (ASLRB D6.5, D6.83)';
        if (a.quick) return a.unhook || a.destroy || a.scrounge || a.remove?.length ? 'A quick dismount Removes nothing and destroys nothing (ASLRB D6.83)' : quickDismountIllegal(env, a.vehicle);
        return abandonIllegal(env, a.vehicle, !!a.unhook) ?? abandonOptionsIllegal(env, a.vehicle, a);
      },
      resolve(ctx, a) {
        const v = pieceOf(ctx, a.vehicle);
        const defId = vehicleCrewDef(ctx, v);
        if (a.quick) {
          quickDismount(ctx, v, defId, a.sw);
          return;
        }
        const hex = (v.loc as { hex: string }).hex;
        // All its MF spent beneath the vehicle (D5.41); a SMC crew comes out himself (A21.21; Q&A to A21.22, D5.4 & D5.6).
        const smcs = releaseSmcCrew(ctx, v, { [T.moved]: true });
        const id = smcs[0] ?? freshId(ctx, `${v.side}.crew`);
        if (!smcs.length) ctx.emit('piece.created', { piece: { id, defId: defId!, side: v.side, loc: { ...(v.loc as { kind: 'hex'; hex: string }) }, tags: { [T.moved]: true } } });
        setTags(ctx, v.id, { [T3.abandoned]: true, [ABANDONED_TURN]: true, [T3.ce]: null });
        const g = a.unhook ? towedGunOf(ctx, v.id) : null;
        if (g) setTags(ctx, v.id, { [TOW_UNHOOK]: JSON.stringify({ gun: g.id, crew: id, ...(a.ca !== undefined ? { ca: a.ca } : {}) } satisfies Pending) });
        ctx.emit(ABANDON_EVENT, { vehicle: v.id, crew: id, ...(g ? { unhook: g.id } : {}) });
        // Q&A D5.41: scrounged at once, then D5.411: its weapons malfunctioned, or the vehicle left a non-burning wreck (no
        // Crew Survival: the crew is out; the enemy has its CVP, A26.221).
        if (a.remove?.length) removeOnAbandon(ctx, v.id, id, a.remove);
        if (a.scrounge) scroungeNow(ctx, id, v.id, { ti: false });
        if (Array.isArray(a.destroy)) for (const k of a.destroy) malfunctionWeapon(ctx, v.id, k);
        if (a.destroy === 'wreck') applyVehicleEffect(ctx, v.id, 'wreck', 'destroyed by its crew as it is Abandoned (ASLRB D5.411)', { noSurvival: true });
        if (a.destroy) ctx.emit(SELF_DESTRUCT_EVENT, { vehicle: v.id, crew: id, destroy: a.destroy });
        prcDisembarked(ctx, v.id, smcs.length ? smcs : [id]);
        // The DEFENDER may fire at the crew leaving (FFNAM until pinned, D5.43) before the unhooking is known.
        ctx.emit('sk1.move.state', { state: { ...standingState(ctx, hex, [], smcs.length ? smcs : [id], unitMf(ctx, id), false) } });
        moveInternals.afterMfExpenditure(ctx);
      },
    });
    r.action<TowAction & { type: 'move.reenter' }>({
      type: 'move.reenter',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh' || moveState(env)) return [];
        const out: { type: 'move.reenter'; crew: PieceId; vehicle: PieceId }[] = [];
        const vs = Object.values(env.state.pieces).filter((p) => p.side === env.state.attacker && vehicle(env, p) && isAbandoned(p) && !isWreck(p)).sort(byId);
        if (!vs.length) return [];
        // Any MMC (D5.42 "An Infantry unit may enter an Abandoned vehicle"; a squad is exchanged for a HS, A21.22), as the
        // wheel offers it; SMC man one alone or together (A21.21) from the wheel only.
        for (const c of Object.values(env.state.pieces).sort(byId)) {
          if (c.side !== env.state.attacker || c.loc.kind !== 'hex' || !mmc(env, c)) continue;
          for (const v of vs) if (!reenterIllegal(env, c.id, v.id)) out.push({ type: 'move.reenter', crew: c.id, vehicle: v.id });
        }
        return out;
      },
      validate(env, a) {
        if (a.ca !== undefined && (!Number.isInteger(a.ca) || a.ca < 0 || a.ca >= SPINES)) return 'Covered Arc is a hexspine 0-5';
        return reenterIllegal(env, a.crew, a.vehicle, a.hook, a.hookSmc, a.smc);
      },
      resolve(ctx, a) {
        const v = pieceOf(ctx, a.vehicle);
        const mf = unitMf(ctx, a.crew);
        const smcs = [...(a.smc ?? [])].sort();
        setTags(ctx, a.crew, { [REENTER]: JSON.stringify({ vehicle: v.id, ...(a.hook ? { hook: a.hook } : {}), ...(a.hook && a.hookSmc?.length ? { hookSmc: [...a.hookSmc].sort() } : {}), ...(a.ca !== undefined ? { ca: a.ca } : {}), ...(smcs.length ? { smc: smcs } : {}) }), [T.moved]: true });
        for (const id of smcs) setTags(ctx, id, { [T.moved]: true });
        // The vehicle may be fired on, not as a moving target (Q&A to D5.42 & D6.4).
        ctx.emit('sk1.move.state', { state: standingState(ctx, (v.loc as { hex: string }).hex, [a.crew, ...smcs], [v.id], mf, false) });
        moveInternals.afterMfExpenditure(ctx);
      },
    });

    // ------------------------------------------------------------ the records' lifecycle
    r.on<{ phase: string }>({
      id: 'asl.towing.phaseEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        const ph = ev.payload.phase;
        if (ph !== 'MPh' && ph !== 'CCPh') return;
        const keys = ph === 'MPh' ? [MPH_MF, PUSH_ON, TOW_HOOK, TOW_UNHOOK, PORTEE_TRY, REENTER] : [UNHOOKED, ABANDONED_TURN];
        for (const p of Object.values(ctx.state.pieces).sort(byId)) {
          const has = keys.filter((k) => p.tags[k] !== undefined);
          if (has.length) setTags(ctx, p.id, Object.fromEntries(has.map((k) => [k, null])));
        }
      },
    });
  },
};

/** C10.51: the crew spent its MF; if it is still unpinned and in Good Order, and the vehicle intact, the Gun is (un)loaded. */
function finishPortee(ctx: Ctx, crew: Piece) {
  const rec = JSON.parse(crew.tags[PORTEE_TRY] as string) as { vehicle: PieceId; load: boolean; rear?: boolean };
  setTags(ctx, crew.id, { [PORTEE_TRY]: null });
  const v = ctx.state.pieces[rec.vehicle];
  const ok = !!v && v.loc.kind === 'hex' && !isWreck(v) && fitFor(ctx, crew) && crew.loc.kind === 'hex' && locOf(ctx.state, crew) === locOf(ctx.state, v);
  const g = rec.load ? swHeldBy(ctx.state, crew.id).find((w) => gun(ctx, w)) : porteeGunOf(ctx, rec.vehicle);
  if (!ok || !g || !v) {
    ctx.emit(PORTEE_EVENT, { vehicle: rec.vehicle, gun: g?.id ?? '', crew: crew.id, load: rec.load, ok: false });
    return;
  }
  if (rec.load) {
    const to = porteeCa(v, !!rec.rear);
    const from = coveredArc(g);
    if (to !== from) ctx.emit('sk2.gun.ca', { gun: g.id, from, to, spines: spineChange(from, to), reason: 'vehicle' });
    ctx.emit('piece.moved', { id: g.id, loc: { kind: 'aboard', by: v.id } });
    setTags(ctx, g.id, { [PORTEE]: v.id, ...(rec.rear ? { [PORTEE_REAR]: true } : {}), [T2.emplaced]: null, [T2.hip]: null, ...acqClearOf(g) });
  } else {
    ctx.emit('piece.moved', { id: g.id, loc: { kind: 'held', by: crew.id } });
    setTags(ctx, g.id, { [PORTEE]: null, [PORTEE_REAR]: null });
  }
  for (const id of [crew.id, v.id]) if (!isTi(pieceOf(ctx, id))) setTags(ctx, id, { ti: true });
  ctx.emit(PORTEE_EVENT, { vehicle: v.id, gun: g.id, crew: crew.id, load: rec.load, ok: true });
}

/**
 * MMC `crew` becomes Abandoned vehicle `v`'s Inherent crew (D5.42). A21.22: a squad is exchanged for a HS that enters; its
 * other HS stays outside. Any but a vehicular crew of the vehicle's nationality is a Temporary crew, which leaves as it
 * entered. D6.82: a Carrier HS re-entering a Carrier of its nationality is its own inherent crew.
 */
export function crewEnters(ctx: Ctx, crew: Piece, v: Piece) {
  const kind = carrierHsCrews(ctx, crew, v) ? null : tempCrewKindFor(ctx, crew, v);
  let enters = crew;
  const m = mmc(ctx, crew);
  if (m?.kind === 'squad' && m.reducesTo) {
    ctx.emit('piece.replaced', { id: crew.id, defId: m.reducesTo, from: crew.defId, reason: 'deploy' });
    const out = freshId(ctx, `${crew.side}.hs`);
    ctx.emit('piece.created', { piece: { id: out, defId: m.reducesTo, side: crew.side, loc: { ...crew.loc }, tags: { [T.moved]: true } } });
    enters = pieceOf(ctx, crew.id);
  }
  // D6.631: the armament it carries back is restored and its Disabled counters lifted.
  restoreRemoved(ctx, v.id, crew.id);
  ctx.emit(CREW_ENTERED, { crew: crew.id, vehicle: v.id });
  setTags(ctx, v.id, { [T3.abandoned]: null, [TEMP_CREW]: kind ? `${kind}:${enters.defId}` : null });
}

/** SMC `smcs` man Abandoned vehicle `v` as its Temporary crew or Driver (A21.21, A21.22, D5.42). */
export function smcEnters(ctx: Ctx, v: Piece, smcs: PieceId[]) {
  setTags(ctx, v.id, { [T3.abandoned]: null });
  seatSmcCrew(ctx, v.id, smcs);
}

/** D5.42: the crew spent its MF entering; it becomes the vehicle's Inherent crew (and hooks up the Gun, if it said so). */
function finishReenter(ctx: Ctx, crew: Piece) {
  const rec = JSON.parse(crew.tags[REENTER] as string) as { vehicle: PieceId; hook?: PieceId; hookSmc?: PieceId[]; ca?: number; smc?: PieceId[] };
  setTags(ctx, crew.id, { [REENTER]: null });
  const v = ctx.state.pieces[rec.vehicle];
  const ok = !!v && v.loc.kind === 'hex' && !isWreck(v) && crew.loc.kind === 'hex' && !isBroken(crew) && locOf(ctx.state, crew) === locOf(ctx.state, v);
  if (!ok || !v) {
    ctx.emit(REENTER_EVENT, { vehicle: rec.vehicle, crew: crew.id, ok: false });
    return;
  }
  // SMC enter themselves (A21.21, A21.22): each must come through unpinned and in Good Order (D5.43 EX); one that does
  // not stays out, and the others man it without him.
  if (smc(ctx, crew)) {
    const fit = [crew.id, ...(rec.smc ?? [])].filter((id) => {
      const u = ctx.state.pieces[id];
      return !!u && fitFor(ctx, u) && u.loc.kind === 'hex' && locOf(ctx.state, u) === locOf(ctx.state, v);
    });
    if (!fit.length) {
      ctx.emit(REENTER_EVENT, { vehicle: v.id, crew: crew.id, ok: false });
      return;
    }
    smcEnters(ctx, v, fit);
    ctx.emit(REENTER_EVENT, { vehicle: v.id, crew: crew.id, ok: true, ...(fit.length > 1 ? { smc: fit } : {}) });
    return;
  }
  crewEnters(ctx, crew, v);
  let hooked: PieceId | undefined;
  const g = rec.hook ? ctx.state.pieces[rec.hook] : undefined;
  const gcIds = g && g.loc.kind === 'held' ? crewIds({ crew: g.loc.by, ...(rec.hookSmc ? { smc: rec.hookSmc } : {}) }) : [];
  if (g && g.loc.kind === 'held' && gcIds.every((id) => fitFor(ctx, ctx.state.pieces[id])) && !towBarred(ctx, v, g)) {
    const gc = g.loc.by;
    hookNow(ctx, v, g, rec.ca);
    for (const id of [...new Set([g.id, ...gcIds, v.id])].sort()) setTags(ctx, id, { ti: true });
    hooked = g.id;
    ctx.emit(TOW_EVENT, { vehicle: v.id, gun: g.id, crew: gc, ...(rec.hookSmc ? { smc: rec.hookSmc } : {}), hook: true, ok: true, ...(rec.ca !== undefined ? { ca: rec.ca } : {}) } satisfies TowEvent);
  }
  ctx.emit(REENTER_EVENT, { vehicle: v.id, crew: crew.id, ok: true, ...(hooked ? { hook: hooked } : {}) });
}
