import type { Action, Ctx, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, statics } from '../common/pieces';
import { hexOfLoc, locOf } from '../common/location';
import type { GunDef } from '../common/statics';
import { PHASE_DECISION } from '../common/turn';
import { MOVE_BEFORE_RESUME, moveInternals, moveState, type MoveHoldFn } from '../sk1/movement';
import { T, fireMarker, gun, isBroken, isGoodOrder, isPinned, mmc, pieceOf, setTags } from '../sk1/status';
import { SPINES } from '../sk2/arc';
import { T2, acqClearOf } from '../sk2/status';
import { T3, inMotion, isCe, isWreck, vcaOf, vehicle } from '../sk3/status';
import { VS, applyVehicleEffect, type EffectAppliedFn, type VehicleEffectOpts } from '../sk3/vehicleStatus';
import { OP, chartThOutcome, toHitNumber, type ResolveHitFn } from '../sk2/ordnance';
import { movingVehicle, openVehicleMove, spendVehicle, startVehicle, vehicleEntryCost } from '../sk3/vehicleMove';
import { isTi } from './labor';
import { isLimbered } from './limber';
import { BOARD_MP, passengersOf, placeBeneath, prcOf } from './passengers';
import { IN_TOW, MPH_MF, TOW_EVENT, UNHOOKED, hookCost, porteeGunOf, towBarred, towedGunOf, type TowEvent } from './towing';
import { BAILED_OUT, phaseKey } from './vehicleKills';
import { WRECK_BURNING_TAG } from './mgVehicles';
import { isWaterObstacle } from './water';
import { RAMP_OPEN } from './lvt4';

/*
 * The LVT4's vehicle and Gun Passengers (U.S. Vehicle Note 51, `VehicleDef.rampPassengers`).
 * - "The ramp on the LVT4 enabled it to carry a vehicle/Gun as well as Personnel ... Such a Passenger-Gun/vehicle (including
 *   the latter's PRC) may not attack in any way": a Gun or vehicle aboard lies in the LVT (`{ kind: 'aboard', by }`, tag
 *   `lvtCargo` = the LVT), goes where it goes, possessed by no one, never fires (`fire.illegal`, `ordnance.maIllegal`), never
 *   starts on its own ("cannot claim or retain Motion status independently of the LVT4"); its PRC stay aboard it.
 * - "An LVT4 must be CE to (un)load any type of Passenger(s)"; (un)loading opens its ramp (`rampOpen`, asl/lvt4).
 * - PP CAPACITY: vehicle ≤ 2 tons 15, > 2 ≤ 4 tons 30 (by its Listing weight, `VehicleDef.weight`; the Jeep, U.S. Vehicle Note 54,
 *   by `LVT_VEHICLE_PP` where no weight is given);
 *   a non-MTR Gun of M# ≥ 10 10, M# 6-9 20, a MTR of 76-107mm 0, each with its ammunition (C10.13: 4 PP ≤ 99mm, 8 ≥ 100mm,
 *   footnote 1); "the PP cost of units/SW/ammo are reduced to zero if they are Passengers of a vehicle that is itself a
 *   Passenger" (footnote 3: the cargo vehicle's own PRC take none of the LVT's PP). The cargo comes off the LVT's capacity
 *   (`vehicle.ppCapacity`).
 * - VEHICLE: "Unloading a Passenger vehicle consists of driving it off the LVT4 into the LVT's Location at a cost of one MP for
 *   starting, plus one-fourth of the Passenger vehicle's MP allotment, plus CoT ... Loading is the reverse ...: the vehicle first
 *   enters the LVT's Location if necessary ..., and then expends one-fourth of its MP allotment plus one MP for CoT to load onto
 *   it, plus one MP to stop", with "the 'simultaneous expenditure' of each 25%-segment of movement allotment by both the
 *   Passenger vehicle and the LVT4" (D6.4-.5: the LVT keeps ¾ of its MP that MPh, `boardMp`). "An allowed vehicle can (un)load
 *   while towing a Gun ... by paying the extra MP for towing" (one MP, C10.1). "A Passenger vehicle or Gun may not change its CA
 *   relative to that of its LVT ... a vehicle's VCA must coincide with the LVT's VCA (or 'rear' VCA)". `lvt.driveOn` in the
 *   vehicle's own move (it ends Stopped aboard); `lvt.driveOff` {vehicle, rear?} between moves: it is placed in the Location
 *   facing the LVT's VCA (or its rear), starts (the start MP and its Mechanical Reliability DR) and pays ¼ + CoT, then moves on.
 * - GUN: "(Un)loading an unhooked Gun from/onto an LVT4 follows the same procedure as (un)hooking it from/to a towing vehicle
 *   (C10.11-.12)": in the Stopped LVT's own move, half its MP (two-thirds for a circled M#), the crew on foot in its Location
 *   possessing the Gun, unpinned and in Good Order, having spent no more than half its MF, the Gun limbered if not QSU, none of
 *   them having fired; the crew may load with it, or (unloading) be a Passenger or on foot. The DEFENDER may fire first, and it
 *   succeeds only if the crew comes through unpinned and in Good Order (D5.43); then all are TI and the LVT's move is over. An
 *   unloaded Gun may not be pushed that Player Turn (C10.3, `unhooked`). "A Gun may be (un)hooked from/to an allowable
 *   vehicle while both are Passengers on the LVT (any resulting TI status does not apply to the LVT)": `lvt.hookAboard`
 *   {vehicle, gun} hooks the Gun lying in the LVT to the vehicle aboard it, `lvt.unhookAboard` {vehicle} leaves its towed
 *   Gun lying in the LVT, in the MPh between moves, with a Good Order crew/HS aboard the LVT or the vehicle (C10.111); the
 *   vehicle has not moved and spends its hook-up MP where it stands, so it, the Gun and the crew are TI (A4.8); the LVT is
 *   not, and moves on.
 * - SURVIVAL: "If an LVT4 is destroyed (but does not burn) while on land, all unarmored vehicles and Guns aboard it are also
 *   destroyed; all such vehicular PRC roll for survival using the LVT's CS#" (placed beneath the wreck as survivors of D6.9).
 *   Burning, or sunk in a Water Obstacle (D16.6), its cargo's PRC die with it. "If an AFV is aboard such a destroyed LVT4,
 *   repeat the original attack, using its original DR but now vs the AFV and adding an extra +2 To Hit (or IFT for
 *   non-ordnance) DRM as well as all other DRM applicable to that AFV. If the AFV survives it is bogged but may freely unload
 *   in a subsequent friendly MPh if it first passes a Bog removal DR. The AFV's PRC automatically survive the LVT's
 *   destruction, but if the AFV does not survive they must roll for survival using the AFV's CS#": an ordnance hit's To Hit
 *   DR is taken again with the To Hit DRM of a shot at the AFV, +2 (`cargoRepeat` event); a hit goes on to its To Kill DR
 *   and its effects as any hit on it (its PRC then survive or not as for any destroyed vehicle, on its own CS#). Surviving, it
 *   is placed on the LVT's wreck's Location, Bogged ("freely unload" after a Bog removal DR is a Bogged vehicle's own way off).
 *   A MG To Kill attempt and a MOL-Projector hit are ordnance hits too (a To Hit DR on the Vehicle Target Type, A9.61,
 *   C13.5), repeated the same way. The non-ordnance attacks are repeated by their own rule (`VehicleEffectOpts.repeat`): their
 *   Original DR with the DRM of that attack on the AFV, +2 ("IFT for non-ordnance"): a FT, a DC (Placed or Thrown: the Position
 *   DR and To Kill DR), a MOL (its To Kill DR, the dice placing the hit), a CC attack (its CCV, the CC DRM of an attack on the
 *   AFV and the attack's own, and its third die if one was rolled), an Area Target Type HE or OBA hit (its IFT DR, the AFV's
 *   `fire.unitDrm`), and an A-T mine attack (its 36-column DR, the AFV's aerial AF DRM).
 *   A destruction that is no attack (a failed Bombardment NMC, C1.821; rubble, a Blaze, a failed Wreck Check, a crew's own
 *   destruction) repeats nothing: the AFV is destroyed with the LVT and its PRC roll for survival on the AFV's CS# (as when it
 *   does not survive). A burning LVT4 repeats nothing either: "If an LVT4 is destroyed (but does not burn)".
 */

/** Piece tag on a Gun or vehicle aboard an LVT4: the LVT (U.S. Vehicle Note 51); off when it leaves it. */
export const LVT_CARGO = 'lvtCargo';
/** Vehicle tag: a Gun (un)loading onto/from this LVT4 awaits the DEFENDER's fire (D5.43); off once resolved. */
export const LVT_PENDING = 'lvtGunPending';
/**
 * Vehicle tag on a vehicle aboard an LVT4 (un)hooking a Gun there: `{ gun?, crew }` (JSON; no `gun` to unhook), awaiting the
 * DEFENDER's fire at the hook-up MP (C10.11-.12, D5.43); off once resolved, in the same MPh.
 */
export const LVT_HOOK_PENDING = 'lvtHookPending';
export const CARGO_EVENT = 'asl.lvt4.cargo';
/** An AFV aboard a destroyed LVT4: the destroying ordnance attack repeated against it (Note 51 SURVIVAL). */
export const CARGO_REPEAT_EVENT = 'asl.lvt4.cargoRepeat';
export interface CargoRepeatEvent {
  lvt: PieceId;
  afv: PieceId;
  weapon: PieceId;
  original: number;
  drm: number;
  final: number;
  th: number | null;
  hit: boolean;
  /** No attack it can repeat: the AFV is destroyed with the LVT. */
  notRepeated?: true;
  /** A non-ordnance attack (FT, DC) repeated: its own To Kill events follow. */
  nonOrdnance?: true;
  /** It came through: Bogged in the wreck's Location. */
  survived?: true;
}
export interface CargoEvent {
  lvt: PieceId;
  piece: PieceId;
  load: boolean;
  ok: boolean;
  crew?: PieceId;
  /** Cargo lost with its LVT (SURVIVAL). */
  lost?: true;
}
export type LvtCargoAction =
  | (Action & { type: 'lvt.loadGun'; vehicle: PieceId; gun: PieceId; load?: boolean })
  | (Action & { type: 'lvt.unloadGun'; vehicle: PieceId; gun: PieceId; crew?: PieceId })
  | (Action & { type: 'lvt.driveOn'; lvt: PieceId })
  | (Action & { type: 'lvt.driveOff'; vehicle: PieceId; rear?: boolean })
  | (Action & { type: 'lvt.hookAboard'; vehicle: PieceId; gun: PieceId; crew?: PieceId })
  | (Action & { type: 'lvt.unhookAboard'; vehicle: PieceId; crew?: PieceId });

/** The vehicles the Note 51 table admits, by counter: the Jeep (¼-ton, U.S. Vehicle Note 54) is "≤ 2 tons". */
export const LVT_VEHICLE_PP: Record<string, 15 | 30> = { 'am.Jeep': 15 };

const rampLvt = (env: QueryEnv, id: PieceId | undefined): boolean => {
  const p = id ? env.state.pieces[id] : undefined;
  return !!p && !!vehicle(env, p)?.rampPassengers;
};
export const isCargo = (p: Piece | undefined): boolean => typeof p?.tags[LVT_CARGO] === 'string';
/** The Guns and vehicles aboard LVT `lvt`. */
export const cargoOf = (env: QueryEnv, lvt: PieceId): Piece[] =>
  Object.values(env.state.pieces)
    .filter((p) => p.tags[LVT_CARGO] === lvt && p.loc.kind === 'aboard' && p.loc.by === lvt)
    .sort(byId);

/** The PP a Gun takes aboard an LVT4 with its ammunition, or null when the table has no line for it (Note 51, C10.13). */
export function gunCargoPp(gd: GunDef): number | null {
  const ammo = gd.caliber >= 100 ? 8 : 4;
  if (gd.type === 'MTR') return gd.caliber >= 76 && gd.caliber <= 107 ? ammo : null;
  if (gd.m >= 10) return 10 + ammo;
  if (gd.m >= 6) return 20 + ammo;
  return null;
}
/** The PP `p` (a Gun or vehicle) takes aboard an LVT4, or null when it may not be carried. */
export function cargoPp(env: QueryEnv, p: Piece): number | null {
  const gd = gun(env, p);
  if (gd && !gd.vehicle) return gunCargoPp(gd);
  return vehicleCargoPp(env, p);
}
/** Note 51: "Vehicle of ≤ 2 tons 15 [PP]; > 2 but ≤ 4 tons 30", by its Listing weight; null over 4 tons or with no weight. */
export function vehicleCargoPp(env: QueryEnv, p: Piece): 15 | 30 | null {
  const d = vehicle(env, p);
  if (!d) return null;
  if (d.weight === undefined) return LVT_VEHICLE_PP[p.defId] ?? null;
  return d.weight <= 2 ? 15 : d.weight <= 4 ? 30 : null;
}
/** An AFV (an armored vehicle, D.1). */
const isAfv = (env: QueryEnv, p: Piece) => !vehicle(env, p)?.unarmored;
const cargoPpOf = (env: QueryEnv, lvt: PieceId) => cargoOf(env, lvt).reduce((n, p) => n + (cargoPp(env, p) ?? 0), 0);

const firedNow = (p: Piece | undefined): boolean => !!p && (fireMarker(p) !== undefined || p.tags[T3.bff] !== undefined);
const unitMf = (env: QueryEnv, u: PieceId) => env.query('unit.mf', { unit: u, stack: [u], doubleTime: false }, 4);

/** The Stopped LVT4 of the current move, CE, or a reason. */
function stoppedLvt(env: QueryEnv, id: PieceId): Piece | string {
  if (env.state.phase !== 'MPh') return 'Only in the MPh';
  const m = movingVehicle(env);
  if (!m || m.p.id !== id) return 'Take the LVT up first (Stay put or Start)';
  if (!rampLvt(env, id)) return 'Only an LVT4 carries a Gun or vehicle as Passenger (U.S. Vehicle Note 51)';
  if (!m.ms.vehicle.stopped || inMotion(m.p)) return 'The LVT must be Stopped (ASLRB C10.11)';
  if (m.ms.halted || m.ms.vehicle.ending) return 'The LVT has ended its move';
  if (!isCe(m.p)) return 'The LVT4 must be CE to (un)load Passengers (U.S. Vehicle Note 51)';
  return m.p;
}

/** Why the moving LVT4 `vid` may not load Gun `gunId` (with its crew if `load`) now (Note 51, C10.11), or null. */
export function loadGunIllegal(env: QueryEnv, vid: PieceId, gunId: PieceId, load = false): string | null {
  const v = stoppedLvt(env, vid);
  if (typeof v === 'string') return v;
  const g = env.state.pieces[gunId];
  const gd = g && gun(env, g);
  if (!g || !gd || gd.vehicle || gd.light) return 'Not a Gun';
  if (g.side !== v.side) return 'Not your Gun';
  const pp = gunCargoPp(gd);
  if (pp === null) return 'The LVT4 carries a Gun of M# ≥ 6 or a 76-107mm MTR only (U.S. Vehicle Note 51)';
  if (g.loc.kind !== 'held') return 'The Gun must be possessed by its crew on foot in the LVT\'s Location (ASLRB C10.11)';
  const crew = pieceOf(env, g.loc.by);
  if (crew.loc.kind !== 'hex' || locOf(env.state, crew) !== locOf(env.state, v)) return 'The Gun and its crew must be on foot in the LVT\'s Location (ASLRB C10.11)';
  if (!isGoodOrder(env, crew) || isPinned(crew)) return 'A pinned or broken crew cannot load its Gun';
  if (!gd.qsu && !isLimbered(g)) return 'A non-QSU Gun must first be limbered (ASLRB C10.11)';
  if (isTi(crew)) return `${crew.id} is TI this Player Turn (ASLRB A4.8)`;
  const spent = typeof crew.tags[MPH_MF] === 'number' ? (crew.tags[MPH_MF] as number) : 0;
  if (spent > unitMf(env, crew.id) / 2) return `${crew.id} spent more than half its MF this MPh (ASLRB C10.11)`;
  if (firedNow(crew) || firedNow(g)) return 'The Gun or its crew fired this Player Turn (ASLRB C10.11)';
  if (firedNow(v) || passengersOf(env, v.id).some(firedNow)) return 'The LVT or a Passenger fired this Player Turn (ASLRB C10.11)';
  const ms = moveState(env)!;
  const cost = hookCost(vehicle(env, v)!, gd);
  if (moveInternals.remaining(ms, vid) < cost) return `Loading costs ${cost} MP (${gd.mCircled ? 'two-thirds' : 'half'} of its MP, ASLRB C10.11)`;
  const crewPp = load ? (mmc(env, crew)?.kind === 'squad' ? 10 : 5) : 0;
  const room = env.query('vehicle.ppCapacity', { vehicle: vid }, vehicle(env, v)!.pp ?? 0) - ppPersonnel(env, vid);
  if (pp + crewPp > room) return `Not enough room: the Gun takes ${pp} PP, ${room} left (U.S. Vehicle Note 51)`;
  return null;
}
/** The Personnel PP aboard (the cargo is off the capacity already). */
const ppPersonnel = (env: QueryEnv, vid: PieceId) => passengersOf(env, vid).reduce((n, p) => n + (mmc(env, p)?.kind === 'squad' ? 10 : mmc(env, p) ? 5 : 0), 0);

/** The crew that may unload Gun `gunId` from LVT `vid`: `crew` if named, else a Passenger or on-foot crew/HS of its side. */
function unloadCrew(env: QueryEnv, v: Piece, crew?: PieceId): Piece | null {
  const fits = (p: Piece) => p.side === v.side && (mmc(env, p)?.kind === 'crew' || mmc(env, p)?.kind === 'hs') && isGoodOrder(env, p) && !isPinned(p) && !isBroken(p) && !firedNow(p) && ((p.loc.kind === 'aboard' && p.loc.by === v.id) || (p.loc.kind === 'hex' && locOf(env.state, p) === locOf(env.state, v) && !isTi(p)));
  const here = Object.values(env.state.pieces).filter(fits).sort((a, b) => (a.loc.kind === 'aboard' ? 0 : 1) - (b.loc.kind === 'aboard' ? 0 : 1) || byId(a, b));
  return crew ? (here.find((p) => p.id === crew) ?? null) : (here[0] ?? null);
}

/** Why the moving LVT4 `vid` may not unload Gun `gunId` now (Note 51, C10.12), or null. */
export function unloadGunIllegal(env: QueryEnv, vid: PieceId, gunId: PieceId, crew?: PieceId): string | null {
  const v = stoppedLvt(env, vid);
  if (typeof v === 'string') return v;
  const g = env.state.pieces[gunId];
  if (!g || g.tags[LVT_CARGO] !== vid || !gun(env, g)) return 'No such Gun aboard';
  if (!unloadCrew(env, v, crew)) return 'A Good Order crew (or HS) aboard or on foot in the Location must take the Gun (ASLRB C10.12)';
  if (firedNow(v) || passengersOf(env, v.id).some(firedNow)) return 'The LVT or a Passenger fired this Player Turn (ASLRB C10.12)';
  const cost = hookCost(vehicle(env, v)!, gun(env, g)!);
  if (moveInternals.remaining(moveState(env)!, vid) < cost) return `Unloading costs ${cost} MP (ASLRB C10.12)`;
  return null;
}

const aligned = (p: Piece, lvt: Piece) => vcaOf(p) === vcaOf(lvt) || vcaOf(p) === (vcaOf(lvt) + 3) % SPINES;
const loadMp = (env: QueryEnv, p: Piece) => Math.ceil((vehicle(env, p)?.mp ?? 0) / 4) + 1 + 1 + (towedGunOf(env, p.id) ? 1 : 0);

/** Why the moving vehicle may not drive onto LVT4 `lvtId` now (Note 51), or null. */
export function driveOnIllegal(env: QueryEnv, lvtId: PieceId): string | null {
  if (env.state.phase !== 'MPh') return 'Only in the MPh';
  const m = movingVehicle(env);
  if (!m || !m.ms.hex) return 'Move the vehicle into the LVT\'s Location first';
  const p = m.p;
  const lvt = env.state.pieces[lvtId];
  if (!lvt || !rampLvt(env, lvtId) || lvt.side !== p.side || lvt.loc.kind !== 'hex') return 'Only onto a friendly LVT4 (U.S. Vehicle Note 51)';
  if (locOf(env.state, lvt) !== locOf(env.state, p)) return 'The LVT is not in the vehicle\'s Location';
  if (isWreck(lvt) || inMotion(lvt) || lvt.tags[T3.immob]) return 'The LVT must be Stopped and Mobile';
  if (!isCe(lvt)) return 'The LVT4 must be CE to (un)load Passengers (U.S. Vehicle Note 51)';
  const pp = vehicleCargoPp(env, p);
  if (!pp) return 'The LVT4 carries only a vehicle of ≤ 4 tons (U.S. Vehicle Note 51)';
  if (m.ms.halted || m.ms.vehicle.ending) return 'The vehicle has ended its move';
  if (m.ms.vehicle.reverse && towedGunOf(env, p.id)) return 'No Reverse Movement while towing (ASLRB C10.1)';
  if (!aligned(p, lvt)) return 'Its VCA must coincide with the LVT\'s VCA or "rear" VCA (U.S. Vehicle Note 51)';
  const room = env.query('vehicle.ppCapacity', { vehicle: lvtId }, vehicle(env, lvt)!.pp ?? 0) - ppPersonnel(env, lvtId);
  if (pp > room) return `Not enough room: it takes ${pp} PP, ${room} left (U.S. Vehicle Note 51)`;
  const cost = loadMp(env, p);
  if (moveInternals.remaining(m.ms, p.id) < cost) return `Driving aboard costs ${cost} MP (¼ of its MP, one for CoT, one to stop${towedGunOf(env, p.id) ? ', one for its Gun in tow' : ''})`;
  return null;
}

/** Why vehicle `vid` may not drive off its LVT4 now (Note 51), or null. */
export function driveOffIllegal(env: QueryEnv, vid: PieceId): string | null {
  if (env.state.phase !== 'MPh') return 'Only in the MPh';
  if (moveState(env)) return 'Finish moving the current stack first';
  const p = env.state.pieces[vid];
  const lvtId = p?.tags[LVT_CARGO] as PieceId | undefined;
  const lvt = lvtId ? env.state.pieces[lvtId] : undefined;
  if (!p || !lvt || !vehicle(env, p) || p.side !== env.state.attacker) return 'Not a vehicle of yours aboard an LVT4';
  if (lvt.loc.kind !== 'hex') return 'The LVT is not on the map';
  if (!isCe(lvt)) return 'The LVT4 must be CE to (un)load Passengers (U.S. Vehicle Note 51)';
  if (p.tags[T.moved]) return 'It has moved this MPh';
  if (lvt.tags[BOARD_MP] !== undefined && (lvt.tags[BOARD_MP] as number) <= 0) return 'The LVT has no MP left to share in the unloading';
  const h = statics(env).map.hex(lvt.loc.hex);
  if (h && isWaterObstacle(env, lvt.loc.hex)) return 'Not into a Water Obstacle: the vehicle would be afloat';
  return null;
}

/** The crew that (un)hooks a Gun aboard LVT `lvt` to/from the vehicle `vid` aboard it: a Good Order crew/HS of its side, a Passenger of either (C10.111). */
function aboardCrew(env: QueryEnv, lvt: PieceId, vid: PieceId, side: string, crew?: PieceId): Piece | null {
  const fits = (p: Piece) =>
    p.side === side && p.loc.kind === 'aboard' && (p.loc.by === lvt || p.loc.by === vid) && (mmc(env, p)?.kind === 'crew' || mmc(env, p)?.kind === 'hs') && isGoodOrder(env, p) && !isPinned(p) && !isBroken(p) && !isTi(p) && !firedNow(p);
  const all = Object.values(env.state.pieces).filter(fits).sort(byId);
  return crew ? (all.find((p) => p.id === crew) ?? null) : (all[0] ?? null);
}

/** Why the vehicle `vid` aboard an LVT4 may not hook up Gun `gunId` lying in it (or, `gunId` undefined, unhook its towed Gun) now (Note 51), or null. */
export function hookAboardIllegal(env: QueryEnv, vid: PieceId, gunId: PieceId | undefined, crew?: PieceId): string | null {
  if (env.state.phase !== 'MPh') return 'Only in the MPh (ASLRB C10.11)';
  if (moveState(env)) return 'Finish moving the current stack first';
  const v = env.state.pieces[vid];
  const lvtId = v?.tags[LVT_CARGO] as PieceId | undefined;
  if (!v || !lvtId || !vehicle(env, v) || v.side !== env.state.attacker) return 'Not a vehicle of yours aboard an LVT4';
  if (v.tags[T.moved] || isTi(v)) return 'It has moved this MPh';
  if (firedNow(v)) return 'It fired this Player Turn (ASLRB C10.11)';
  if (!aboardCrew(env, lvtId, vid, v.side, crew)) return 'A Good Order crew (or HS) aboard must work the Gun (ASLRB C10.111)';
  if (gunId === undefined) {
    const g = towedGunOf(env, vid);
    if (!g) return 'The vehicle tows no Gun';
    const pp = gunCargoPp(gun(env, g)!);
    const room = env.query('vehicle.ppCapacity', { vehicle: lvtId }, vehicle(env, pieceOf(env, lvtId))!.pp ?? 0) - ppPersonnel(env, lvtId);
    if (pp === null || pp > room) return 'Not enough room in the LVT4 for the Gun on its own (U.S. Vehicle Note 51)';
    return null;
  }
  const g = env.state.pieces[gunId];
  if (!g || g.tags[LVT_CARGO] !== lvtId || !gun(env, g)) return 'The Gun must lie in the same LVT4 (U.S. Vehicle Note 51)';
  const barred = towBarred(env, v, g);
  if (barred) return barred;
  if (towedGunOf(env, vid)) return 'The vehicle already tows a Gun (ASLRB C10.11)';
  if (porteeGunOf(env, vid)) return 'The vehicle carries a Gun en portee: it may not tow another (ASLRB C10.5)';
  if (firedNow(g)) return 'The Gun fired this Player Turn (ASLRB C10.11)';
  return null;
}

function hookAboard(ctx: Ctx, vid: PieceId, gunId: PieceId | undefined, crewId?: PieceId) {
  const v = pieceOf(ctx, vid);
  const lvtId = v.tags[LVT_CARGO] as PieceId;
  const crew = aboardCrew(ctx, lvtId, vid, v.side, crewId)!;
  const g = gunId ? pieceOf(ctx, gunId) : towedGunOf(ctx, vid)!;
  const hook = gunId !== undefined;
  if (hook) {
    ctx.emit('piece.moved', { id: g.id, loc: { kind: 'aboard', by: vid } });
    setTags(ctx, g.id, { [LVT_CARGO]: null, [IN_TOW]: true });
  } else {
    ctx.emit('piece.moved', { id: g.id, loc: { kind: 'aboard', by: lvtId } });
    setTags(ctx, g.id, { [IN_TOW]: null, [LVT_CARGO]: lvtId, [UNHOOKED]: true });
  }
  // Its hook-up MP spent where it stands (C10.11-.12): the vehicle, the Gun and the crew TI (A4.8), not the LVT.
  for (const id of [vid, g.id, crew.id].sort()) setTags(ctx, id, { ti: true, ...(id === vid ? { [T.moved]: true } : {}) });
  ctx.emit(TOW_EVENT, { vehicle: vid, gun: g.id, crew: crew.id, hook, ok: true } satisfies TowEvent);
}

/**
 * The (un)hook-up aboard as a hook-up anywhere (C10.11-.12): the vehicle spends its hook-up MP where it stands, the crew
 * a target with it (D5.43), and the DEFENDER may fire at that expenditure before it takes effect. The vehicle is the
 * moving unit, stopped in the LVT's hex; once the fire is resolved it has finished its move.
 */
function beginHookAboard(ctx: Ctx, vid: PieceId, gunId: PieceId | undefined, crewId?: PieceId) {
  const v = pieceOf(ctx, vid);
  const lvt = pieceOf(ctx, v.tags[LVT_CARGO] as PieceId);
  const crew = aboardCrew(ctx, lvt.id, vid, v.side, crewId)!;
  const g = gunId ? pieceOf(ctx, gunId) : towedGunOf(ctx, vid)!;
  const hex = lvt.loc.kind === 'hex' ? lvt.loc.hex : null;
  setTags(ctx, vid, { [LVT_HOOK_PENDING]: JSON.stringify({ ...(gunId ? { gun: gunId } : {}), crew: crew.id }) });
  const d = vehicle(ctx, v)!;
  const opened = openVehicleMove(ctx, v, d, {});
  ctx.emit('sk1.move.state', { state: { ...opened, hex, vehicle: { ...opened.vehicle, started: false, stopped: true, origin: hex } } });
  moveInternals.spendInPlace(ctx, moveState(ctx)!, hookCost(d, gun(ctx, g)!), { stopped: [crew.id] });
  moveInternals.afterMfExpenditure(ctx);
}

/** The DEFENDER's fire resolved: the (un)hook-up takes effect if the crew is still Good Order and both vehicles are whole. */
function resolveHookAboard(ctx: Ctx) {
  for (const v of Object.values(ctx.state.pieces).filter((p) => typeof p.tags[LVT_HOOK_PENDING] === 'string').sort(byId)) {
    const pend = JSON.parse(v.tags[LVT_HOOK_PENDING] as string) as { gun?: PieceId; crew: PieceId };
    setTags(ctx, v.id, { [LVT_HOOK_PENDING]: null });
    const lvt = ctx.state.pieces[v.tags[LVT_CARGO] as PieceId];
    const c = ctx.state.pieces[pend.crew];
    const g = pend.gun ? ctx.state.pieces[pend.gun] : towedGunOf(ctx, v.id);
    const ok =
      !!lvt && lvt.loc.kind === 'hex' && !isWreck(lvt) && !isWreck(v) && v.loc.kind === 'aboard' && !!g && g.loc.kind === 'aboard' &&
      !!c && c.loc.kind === 'aboard' && isGoodOrder(ctx, c) && !isPinned(c) && !isBroken(c);
    if (ok) hookAboard(ctx, v.id, pend.gun, pend.crew);
    else ctx.emit(TOW_EVENT, { vehicle: v.id, gun: g?.id ?? pend.gun ?? '', crew: pend.crew, hook: !!pend.gun, ok: false } satisfies TowEvent);
    const ms = moveState(ctx);
    if (ms?.units[0] === v.id) ctx.emit('sk1.move.state', { state: { ...ms, halted: true } });
  }
}

function resolvePending(ctx: Ctx) {
  for (const v of Object.values(ctx.state.pieces).filter((p) => typeof p.tags[LVT_PENDING] === 'string').sort(byId)) {
    const pend = JSON.parse(v.tags[LVT_PENDING] as string) as { gun: PieceId; crew: PieceId; load?: boolean; unload?: boolean };
    setTags(ctx, v.id, { [LVT_PENDING]: null });
    const g = ctx.state.pieces[pend.gun];
    const c = ctx.state.pieces[pend.crew];
    const fit = !!c && c.loc.kind !== 'eliminated' && isGoodOrder(ctx, c) && !isPinned(c) && !isBroken(c);
    const alive = v.loc.kind === 'hex' && !isWreck(v);
    if (!pend.unload) {
      const ok = alive && fit && !!g && g.loc.kind === 'held' && g.loc.by === pend.crew;
      if (ok) {
        ctx.emit('piece.moved', { id: g!.id, loc: { kind: 'aboard', by: v.id } });
        setTags(ctx, g!.id, { [LVT_CARGO]: v.id, [T2.emplaced]: null, [T2.hip]: null, ...acqClearOf(g!) });
        if (pend.load) {
          ctx.emit('piece.moved', { id: c!.id, loc: { kind: 'aboard', by: v.id } });
          ctx.emit('asl.passengers.boarded', { vehicle: v.id, units: [c!.id] });
        }
      }
      ctx.emit(CARGO_EVENT, { lvt: v.id, piece: pend.gun, load: true, ok, crew: pend.crew } satisfies CargoEvent);
      if (!ok) continue;
    } else {
      const ok = alive && fit && !!g && g.tags[LVT_CARGO] === v.id;
      if (ok) {
        ctx.emit('piece.moved', { id: g!.id, loc: { kind: 'held', by: c!.id } });
        setTags(ctx, g!.id, { [LVT_CARGO]: null, [UNHOOKED]: true });
      }
      ctx.emit(CARGO_EVENT, { lvt: v.id, piece: pend.gun, load: false, ok, crew: pend.crew } satisfies CargoEvent);
      if (!ok) continue;
    }
    for (const id of [...new Set([pend.gun, pend.crew, v.id, ...passengersOf(ctx, v.id).map((p) => p.id)])].sort()) if (ctx.state.pieces[id] && !isTi(pieceOf(ctx, id))) setTags(ctx, id, { ti: true });
    if (!v.tags[RAMP_OPEN]) setTags(ctx, v.id, { [RAMP_OPEN]: true });
    const ms = moveState(ctx);
    if (ms?.vehicle && ms.units[0] === v.id) ctx.emit('sk1.move.state', { state: { ...ms, halted: true } });
  }
}

/** The LVT is destroyed or eliminated: its cargo goes with it, the cargo vehicles' PRC roll with its CS# (Note 51 SURVIVAL). */
function loseCargo(ctx: Ctx, lvtId: PieceId, wrecked: boolean, opts: VehicleEffectOpts = {}) {
  const lvt = pieceOf(ctx, lvtId);
  const d = vehicle(ctx, lvt);
  const onLand = lvt.loc.kind === 'hex' && !isWaterObstacle(ctx, lvt.loc.hex);
  const burning = lvt.tags[WRECK_BURNING_TAG] === true;
  for (const c of cargoOf(ctx, lvtId)) {
    if (wrecked && !burning && onLand && !!vehicle(ctx, c) && isAfv(ctx, c)) {
      repeatOnAfv(ctx, lvt, c, opts);
      continue;
    }
    for (const p of prcOf(ctx, c.id)) {
      if (!wrecked || burning || !onLand || d?.cs === undefined) {
        ctx.emit('piece.eliminated', { id: p.id, reason: 'aboard a vehicle carried by a destroyed LVT4 (U.S. Vehicle Note 51)' });
        continue;
      }
      const drm = isBroken(p) ? 1 : 0;
      const roll = ctx.roll(`Survival for ${p.id} aboard ${c.id} (the LVT's CS ${d.cs}, U.S. Vehicle Note 51)`);
      if (roll.total + drm > d.cs) {
        ctx.emit('piece.eliminated', { id: p.id, reason: 'failed its Survival DR (U.S. Vehicle Note 51)' });
        continue;
      }
      placeBeneath(ctx, lvt, [p.id]);
      setTags(ctx, p.id, { [BAILED_OUT]: phaseKey(ctx), ...(ctx.state.phase === 'MPh' && p.side === ctx.state.attacker ? { [T.moved]: true } : {}) });
    }
    ctx.emit(CARGO_EVENT, { lvt: lvtId, piece: c.id, load: false, ok: false, lost: true } satisfies CargoEvent);
    ctx.emit('piece.eliminated', { id: c.id, reason: 'aboard a destroyed LVT4 (U.S. Vehicle Note 51)' });
  }
}

/**
 * Note 51 SURVIVAL for an AFV aboard a destroyed LVT4: the destroying ordnance hit's Original To Hit DR again, now at the AFV
 * with the DRM that apply to it and +2; a hit is resolved on it as any hit (To Kill DR and effects). It survives Bogged in the
 * wreck's Location. A FT or DC attack is repeated by its own rule (`VehicleEffectOpts.repeat`); without an attack to repeat it
 * is destroyed (see the header).
 */
function repeatOnAfv(ctx: Ctx, lvt: Piece, afv: Piece, opts: VehicleEffectOpts) {
  const o = opts.ordnanceHit;
  const base = { lvt: lvt.id, afv: afv.id };
  if (!o && opts.repeat) {
    ctx.emit('piece.moved', { id: afv.id, loc: lvt.loc });
    setTags(ctx, afv.id, { [LVT_CARGO]: null });
    ctx.emit(CARGO_REPEAT_EVENT, { ...base, weapon: '', original: 0, drm: 2, final: 0, th: null, hit: true, nonOrdnance: true } satisfies CargoRepeatEvent);
    opts.repeat(ctx, afv.id, 2);
    const after = ctx.state.pieces[afv.id];
    if (after && !isWreck(after)) {
      setTags(ctx, afv.id, { [T3.bog]: 'bogged', [T3.motion]: null });
      ctx.emit(CARGO_REPEAT_EVENT, { ...base, weapon: '', original: 0, drm: 2, final: 0, th: null, hit: true, nonOrdnance: true, survived: true } satisfies CargoRepeatEvent);
    }
    return;
  }
  if (!o) {
    ctx.emit(CARGO_REPEAT_EVENT, { ...base, weapon: '', original: 0, drm: 0, final: 0, th: null, hit: true, notRepeated: true } satisfies CargoRepeatEvent);
    ctx.emit('piece.moved', { id: afv.id, loc: lvt.loc });
    setTags(ctx, afv.id, { [LVT_CARGO]: null });
    applyVehicleEffect(ctx, afv.id, 'wreck', 'aboard a destroyed LVT4 (U.S. Vehicle Note 51)');
    return;
  }
  const sc = { ...o.sc, targetVehicle: afv.id };
  const original = o.hit.original;
  const thn = toHitNumber(ctx, sc);
  const drm = ctx.query('ordnance.thDrm', sc, 0) + 2;
  const extra = ctx.query('ordnance.thExtra', { sc, dice: o.hit.dice }, 0);
  const final = original + drm + extra;
  const out = thn ? ctx.query('ordnance.thOutcome', { sc, original, final, th: thn.th, ch: thn.ch }, chartThOutcome(sc, original, final, thn.th, thn.ch)) : null;
  const hit = !!out?.hit;
  // The AFV is off the LVT's wreck either way: in its Location (a hit resolved there, its PRC surviving or not on its own CS#).
  ctx.emit('piece.moved', { id: afv.id, loc: lvt.loc });
  setTags(ctx, afv.id, { [LVT_CARGO]: null });
  ctx.emit(CARGO_REPEAT_EVENT, { ...base, weapon: sc.weapon, original, drm: drm + extra, final, th: thn?.th ?? null, hit } satisfies CargoRepeatEvent);
  if (hit) {
    // Its own hit location and To Kill DR: not the LVT's (no Multiple Hit dice, no rule-named aspect carried over).
    const { effectsDice: _e, location: _l, ...rest } = o.hit;
    void _e;
    void _l;
    ctx.proc<ResolveHitFn>(OP.resolveHit)(ctx, sc, { ...rest, hit: true, ch: !!out!.ch, drm: drm + extra, ...(out!.location ? { location: out!.location } : {}) }, [afv.id], {});
  }
  const after = ctx.state.pieces[afv.id];
  if (after && !isWreck(after)) {
    setTags(ctx, afv.id, { [T3.bog]: 'bogged', [T3.motion]: null });
    ctx.emit(CARGO_REPEAT_EVENT, { ...base, weapon: sc.weapon, original, drm: drm + extra, final, th: thn?.th ?? null, hit, survived: true } satisfies CargoRepeatEvent);
  }
}

const cargoOwner = (env: QueryEnv, id: PieceId | undefined): boolean => {
  const p = id ? env.state.pieces[id] : undefined;
  if (!p) return false;
  if (isCargo(p)) return true;
  // The PRC of a cargo vehicle, and the weapons they or it hold.
  if (p.loc.kind === 'aboard' || p.loc.kind === 'held') return cargoOwner(env, p.loc.by);
  return false;
};

export const aslLvt4CargoModule: RuleModule = {
  id: 'asl.lvt4.cargo',
  ref: 'U.S. Vehicle Note 51',
  summary: 'LVT4: a Gun or vehicle as Passenger (PP table, loading as hooking up, driving on and off), no attack aboard, Survival.',
  requires: ['asl.lvt4', 'asl.towing', 'asl.passengers'],
  install(r) {
    r.event<CargoEvent>({ type: CARGO_EVENT, apply() {} });
    r.contribute({
      id: 'asl.lvt4.cargoPp',
      query: 'vehicle.ppCapacity',
      ref: 'U.S. Vehicle Note 51',
      when: ({ vehicle: id }, env) => rampLvt(env, id),
      apply: (v, { vehicle: id }, env) => v - cargoPpOf(env, id),
    });
    // "Such a Passenger-Gun/vehicle (including the latter's PRC) may not attack in any way."
    r.contribute({
      id: 'asl.lvt4.cargoFire',
      query: 'fire.illegal',
      ref: 'U.S. Vehicle Note 51',
      apply: (v, { decl }, env) => v ?? ([...decl.units, ...(decl.sw ?? [])].some((u) => cargoOwner(env, u)) ? 'A Gun or vehicle carried by an LVT4, and its PRC, may not attack in any way (U.S. Vehicle Note 51)' : null),
    });
    r.contribute({
      id: 'asl.lvt4.cargoMa',
      query: 'ordnance.maIllegal',
      ref: 'U.S. Vehicle Note 51',
      apply: (v, { shot }, env) => v ?? (cargoOwner(env, shot.weapon) || cargoOwner(env, (shot as { vehicle?: PieceId }).vehicle) ? 'A Gun or vehicle carried by an LVT4 may not attack in any way (U.S. Vehicle Note 51)' : null),
    });
    r.contribute({
      id: 'asl.lvt4.cargoStart',
      query: 'vehicle.cannotStart',
      ref: 'U.S. Vehicle Note 51',
      apply: (v, { vehicle: id }, env) => v ?? (isCargo(env.state.pieces[id]) ? 'It is aboard an LVT4: drive it off first (U.S. Vehicle Note 51)' : null),
    });
    r.contribute({
      id: 'asl.lvt4.cargoUnload',
      query: 'vehicle.unloadIllegal',
      ref: 'U.S. Vehicle Note 51',
      apply: (v, { vehicle: id }, env) => v ?? (isCargo(env.state.pieces[id]) ? 'It is aboard an LVT4: drive it off first (U.S. Vehicle Note 51)' : null),
    });

    r.action<LvtCargoAction & { type: 'lvt.loadGun' }>({
      type: 'lvt.loadGun',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const m = movingVehicle(env);
        if (!m || !rampLvt(env, m.p.id)) return [];
        return Object.values(env.state.pieces)
          .filter((g) => g.side === m.p.side && g.loc.kind === 'held' && !!gun(env, g))
          .sort(byId)
          .flatMap((g) => [false, true].filter((load) => !loadGunIllegal(env, m.p.id, g.id, load)).map((load) => ({ type: 'lvt.loadGun' as const, vehicle: m.p.id, gun: g.id, ...(load ? { load: true } : {}) })));
      },
      validate: (env, a) => loadGunIllegal(env, a.vehicle, a.gun, !!a.load),
      resolve(ctx, a) {
        const m = movingVehicle(ctx)!;
        const g = pieceOf(ctx, a.gun);
        const crew = (g.loc as { by: PieceId }).by;
        setTags(ctx, a.vehicle, { [LVT_PENDING]: JSON.stringify({ gun: a.gun, crew, ...(a.load ? { load: true } : {}) }) });
        // As a hook-up: not a moving target; the crew joins the expenditure as a target (C10.11, D5.43).
        spendVehicle(ctx, m.ms, hookCost(vehicle(ctx, m.p)!, gun(ctx, g)!), {}, { stopped: [...new Set([...(m.ms.stopped ?? []), crew])] });
        moveInternals.afterMfExpenditure(ctx);
      },
    });
    r.action<LvtCargoAction & { type: 'lvt.unloadGun' }>({
      type: 'lvt.unloadGun',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const m = movingVehicle(env);
        if (!m || !rampLvt(env, m.p.id)) return [];
        return cargoOf(env, m.p.id)
          .filter((g) => !!gun(env, g) && !unloadGunIllegal(env, m.p.id, g.id))
          .map((g) => ({ type: 'lvt.unloadGun' as const, vehicle: m.p.id, gun: g.id }));
      },
      validate: (env, a) => unloadGunIllegal(env, a.vehicle, a.gun, a.crew),
      resolve(ctx, a) {
        const m = movingVehicle(ctx)!;
        const crew = unloadCrew(ctx, m.p, a.crew)!;
        // The crew gets out with it at no extra cost (C10.12) and stays in the Location.
        if (crew.loc.kind === 'aboard' && m.p.loc.kind === 'hex') {
          ctx.emit('piece.moved', { id: crew.id, loc: { kind: 'hex', hex: m.p.loc.hex, ...(m.p.loc.level ? { level: m.p.loc.level } : {}) } });
          ctx.emit('asl.passengers.unloaded', { vehicle: m.p.id, units: [crew.id] });
          setTags(ctx, crew.id, { [T.moved]: true });
        }
        setTags(ctx, a.vehicle, { [LVT_PENDING]: JSON.stringify({ gun: a.gun, crew: crew.id, unload: true }) });
        const cur = movingVehicle(ctx)!;
        spendVehicle(ctx, cur.ms, hookCost(vehicle(ctx, m.p)!, gun(ctx, pieceOf(ctx, a.gun))!), {}, { stopped: [...new Set([...(cur.ms.stopped ?? []), crew.id])] });
        moveInternals.afterMfExpenditure(ctx);
      },
    });
    r.procedure<MoveHoldFn>(MOVE_BEFORE_RESUME, (next) => (ctx) => {
      if (Object.values(ctx.state.pieces).some((p) => typeof p.tags[LVT_PENDING] === 'string')) resolvePending(ctx);
      if (Object.values(ctx.state.pieces).some((p) => typeof p.tags[LVT_HOOK_PENDING] === 'string')) resolveHookAboard(ctx);
      return next!(ctx);
    });

    r.action<LvtCargoAction & { type: 'lvt.driveOn' }>({
      type: 'lvt.driveOn',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const m = movingVehicle(env);
        if (!m || !vehicleCargoPp(env, m.p)) return [];
        return Object.values(env.state.pieces)
          .filter((p) => p.id !== m.p.id && rampLvt(env, p.id) && !driveOnIllegal(env, p.id))
          .sort(byId)
          .map((p) => ({ type: 'lvt.driveOn' as const, lvt: p.id }));
      },
      validate: (env, a) => driveOnIllegal(env, a.lvt),
      resolve(ctx, a) {
        const m = movingVehicle(ctx)!;
        const lvt = pieceOf(ctx, a.lvt);
        spendVehicle(ctx, m.ms, loadMp(ctx, m.p), { stopped: true, started: false });
        ctx.emit('piece.moved', { id: m.p.id, loc: { kind: 'aboard', by: lvt.id } });
        setTags(ctx, m.p.id, { [LVT_CARGO]: lvt.id, [T3.motion]: null, [T.moved]: true });
        // The LVT shares each 25% of the loading: ¾ of its MP left this MPh (D6.4).
        const d = vehicle(ctx, lvt)!;
        const keep = d.mp - Math.ceil(d.mp / 4);
        const prev = lvt.tags[BOARD_MP];
        setTags(ctx, lvt.id, { [BOARD_MP]: typeof prev === 'number' ? Math.min(prev, keep) : keep, ...(lvt.tags[RAMP_OPEN] ? {} : { [RAMP_OPEN]: true }) });
        ctx.emit(CARGO_EVENT, { lvt: lvt.id, piece: m.p.id, load: true, ok: true } satisfies CargoEvent);
        const cur = moveState(ctx);
        if (cur) ctx.emit('sk1.move.state', { state: { ...cur, halted: true } });
        moveInternals.afterMfExpenditure(ctx);
      },
    });
    r.action<LvtCargoAction & { type: 'lvt.driveOff' }>({
      type: 'lvt.driveOff',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh' || moveState(env)) return [];
        return Object.values(env.state.pieces)
          .filter((p) => isCargo(p) && !!vehicle(env, p) && !driveOffIllegal(env, p.id))
          .sort(byId)
          .flatMap((p) => [{ type: 'lvt.driveOff' as const, vehicle: p.id }, { type: 'lvt.driveOff' as const, vehicle: p.id, rear: true }]);
      },
      validate: (env, a) => driveOffIllegal(env, a.vehicle),
      resolve(ctx, a) {
        const p = pieceOf(ctx, a.vehicle);
        const lvt = pieceOf(ctx, p.tags[LVT_CARGO] as PieceId);
        const loc = lvt.loc as { kind: 'hex'; hex: string; level?: number };
        ctx.emit('piece.moved', { id: p.id, loc: { kind: 'hex', hex: loc.hex, ...(loc.level ? { level: loc.level } : {}) } });
        const vca = (vcaOf(lvt) + (a.rear ? 3 : 0)) % SPINES;
        setTags(ctx, p.id, { [LVT_CARGO]: null, [T3.vca]: vca });
        const d = vehicle(ctx, lvt)!;
        const keep = d.mp - Math.ceil(d.mp / 4);
        const prev = lvt.tags[BOARD_MP];
        setTags(ctx, lvt.id, { [BOARD_MP]: typeof prev === 'number' ? Math.min(prev, keep) : keep, ...(lvt.tags[RAMP_OPEN] ? {} : { [RAMP_OPEN]: true }) });
        ctx.emit(CARGO_EVENT, { lvt: lvt.id, piece: p.id, load: false, ok: true } satisfies CargoEvent);
        // Started (its start MP and Mechanical Reliability), then ¼ of its MP and the CoT; it may move on.
        startVehicle(ctx, p.id);
        const m = movingVehicle(ctx);
        if (!m || m.p.id !== p.id || m.ms.halted) return;
        const cot = vehicleEntryCost(ctx, p, null, hexOfLoc(locOf(ctx.state, p)!), { viaRoad: false });
        const cost = Math.min(Math.ceil((vehicle(ctx, p)?.mp ?? 0) / 4) + (Number.isFinite(cot) ? cot : 1) + (towedGunOf(ctx, p.id) ? 1 : 0), moveInternals.remaining(m.ms, p.id));
        spendVehicle(ctx, m.ms, cost, {});
        moveInternals.afterMfExpenditure(ctx);
      },
    });

    // "A Gun may be (un)hooked from/to an allowable vehicle while both are Passengers on the LVT."
    r.action<LvtCargoAction & { type: 'lvt.hookAboard' }>({
      type: 'lvt.hookAboard',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh' || moveState(env)) return [];
        const vs = Object.values(env.state.pieces).filter((p) => isCargo(p) && !!vehicle(env, p)).sort(byId);
        return vs.flatMap((v) => cargoOf(env, v.tags[LVT_CARGO] as PieceId).filter((g) => !!gun(env, g) && !hookAboardIllegal(env, v.id, g.id)).map((g) => ({ type: 'lvt.hookAboard' as const, vehicle: v.id, gun: g.id })));
      },
      validate: (env, a) => hookAboardIllegal(env, a.vehicle, a.gun, a.crew),
      resolve: (ctx, a) => beginHookAboard(ctx, a.vehicle, a.gun, a.crew),
    });
    r.action<LvtCargoAction & { type: 'lvt.unhookAboard' }>({
      type: 'lvt.unhookAboard',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh' || moveState(env)) return [];
        return Object.values(env.state.pieces)
          .filter((p) => isCargo(p) && !!vehicle(env, p) && !hookAboardIllegal(env, p.id, undefined))
          .sort(byId)
          .map((p) => ({ type: 'lvt.unhookAboard' as const, vehicle: p.id }));
      },
      validate: (env, a) => hookAboardIllegal(env, a.vehicle, undefined, a.crew),
      resolve: (ctx, a) => beginHookAboard(ctx, a.vehicle, undefined, a.crew),
    });

    r.event<CargoRepeatEvent>({ type: CARGO_REPEAT_EVENT, apply() {} });
    // SURVIVAL: the cargo goes with its LVT.
    r.procedure<EffectAppliedFn>(VS.effectApplied, (next) => (ctx, id, effect, before, opts) => {
      next?.(ctx, id, effect, before, opts);
      if (effect === 'wreck' && cargoOf(ctx, id).length) loseCargo(ctx, id, true, opts);
    });
    r.on<{ id: PieceId }>({
      id: 'asl.lvt4.cargoGone',
      event: 'piece.eliminated',
      handler(ctx, ev) {
        const v = ctx.state.pieces[ev.payload.id];
        if (v && rampLvt(ctx, v.id) && cargoOf(ctx, v.id).length) loseCargo(ctx, v.id, false);
      },
    });
  },
};

/** The stack card's note of an LVT4's Gun and vehicle Passengers, as piece ids, or [] (Note 51). */
export const cargoIds = (env: QueryEnv, lvt: PieceId): PieceId[] => cargoOf(env, lvt).map((p) => p.id);
