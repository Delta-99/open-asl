import type { Action, Ctx, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { isArmoredCupola } from './dugIn';
import { markCcWhereShared } from './tpbf';
import { locKey, locOf } from '../common/location';
import { byId, defOf, isPersonnelDef, isWeaponDef, swHeldBy } from '../common/pieces';
import type { VehicleDef } from '../common/statics';
import { PHASE_DECISION } from '../common/turn';
import { eliminate } from '../sk1/morale';
import { VS, type EffectAppliedFn } from '../sk3/vehicleStatus';
import { BAILED_OUT, phaseKey } from './vehicleKills';
import { WRECK_BURNING_TAG } from './mgVehicles';
import { isCz, settle } from './concealment';
import { T4, isConcealed } from '../sk4/status';
import { ENTRY_MISSED, type EntryMissedFn } from '../sk1/advance';
import { MOVE_FINISH, moveInternals, moveState, type MoveFinishFn, type MoveState } from '../sk1/movement';
import { ROUT_START_SIDE, markRouted, routingSideIdle, type RoutStartSideFn } from '../sk1/rout';
import { T, fireMarker, ppOf, isBroken, isGoodOrder, isPinned, mmc, pieceOf, setTags, smc } from '../sk1/status';
import { T3, crewCanAct, inMotion, isAbandoned, isBogged, isMovingTarget, isStunned, isWreck, vehicle } from '../sk3/status';
import { PAX_BU, passengersCe } from './halftracks';
import { isCarrier } from './carriers';
import { RADIOLESS_NTC } from './platoons';

/*
 * Passengers (ASLRB D6.1, D6.3, D6.31, D6.4, D6.5, D5.43, D1.5). Full ASL only: no Starter Kit vehicle carries Personnel.
 * - A Passenger rides inside its vehicle: its Location is `{ kind: 'aboard', by: vehicle }` (D6.3 "Units being transported
 *   are placed on top of the vehicle; units beneath a vehicle are on foot"). It is where the vehicle is (`locOf`) and moves
 *   with it, and is in no rule's "units in a Location" (`isAt`): a rule that reaches PRC asks for them (`passengersOf`).
 * - Capacity (D6.1): "a squad equals ten PP, a HS/Crew five PP, and ≤ four SMC equal zero PP"; "See A5.5 for
 *   equivalents" ("Five SMC equal a HS"), so n SMC count 5 × ⌊n/5⌋ PP; SW count their PP. "#PP" is the counter's capacity
 *   (D1.5), less what a rule takes off it (`vehicle.ppCapacity`: C10.13's towed Gun's ammo).
 * - Loading (D6.4): "A vehicle must be stopped to embark Passengers ... it may not move in that MPh prior to their loading
 *   (including the expenditure of a MP to bring a Motion vehicle to a stop)" (Q&A [K33]: it may spend no MP at all). "It
 *   costs one MF to board a vehicle from the same Location." The boarding stack (`move.board`) spends that MF in place; the
 *   DEFENDER may fire at it (FFNAM: it is Infantry until it is aboard, D5.43) and at the vehicle "due to its expenditure of
 *   MP" (D6.1), which is not a moving target for Case J. The units board as the stack's move ends, only those still
 *   unpinned and in Good Order, and only if the vehicle survived (D5.43, D6.1 EX). "The vehicle retains 1/4 of its MP
 *   allotment for use in that MPh for each MF remaining to the Infantry that board it. If more than one Infantry unit
 *   boards the vehicle, only the unit expending the most MF is counted" (`boardMp`, FRU as D6.5's quarters). "A leader
 *   cannot apply his MF bonus to units that load/unload during the same MPh (A4.12)": the stack's leader bonus does not
 *   count toward the MF a boarding unit has left.
 * - Unloading (D6.5): "at a cost of one-fourth (FRU) of its MP allotment ... per disembarking stack but only while stopped
 *   during its own MPh" (`pass.unload`, in the vehicle's move: it must be taken up, `vmove.begin`, or have stopped).
 *   "Disembarking Personnel must expend one MF to be placed beneath the vehicle and are additionally considered to have
 *   already expended one MF for every one-fourth of the MP allotment (FRU) used by the vehicle during that turn prior to
 *   unloading" (Q&A [K33]: a ZIS-5 (21 MP) that spent 6 MP leaves its Passengers 2 + 1 MF spent). "may not unload after a
 *   vehicle has spent > than 3/4 of its printed MP allotment". The unloaded units are DEFENDER targets of that expenditure
 *   (FFNAM; FFMO from an unarmored conveyance in Open Ground) and may then move on with what is left of "its overall limit
 *   of four MF" (`unloadMf`), but "no unit other than the conveying vehicle and any other disembarking PRC of that vehicle
 *   may move in the interim": once another unit starts to move, the right lapses.
 *   "Passengers/Riders may leave a vehicle that fired in the preceding PFPh and expended no MP in this MPh, although they
 *   could not leave the vehicle's Location" (Q&A [K33]: one MF; the vehicle is immune), and likewise from a vehicle whose
 *   crew cannot act (C7.42 "may unload in their MPh (D6.5)"): such units unload without a vehicle move. "Unloading pinned
 *   Passengers may not leave the Dismount Location". "No unloading in the turn of bogging" (Q&A [K33] to D6.5 & D8.1).
 *   "Passengers/Riders which fire ... during a MPh may not unload in that phase" (a Passenger that fired this phase).
 *   "Loading (or unloading) may never occur during the APh": both are MPh actions.
 * - Riders (D6.2) board (`move.ride`, `asl/riders.ts`) and unload the same way, with `as: 'rider'` on their Location; they
 *   roll Survival with the Passengers (D6.9).
 * Not here: Rider limits and Bail Out (`asl/riders.ts`), armored halftrack Passenger CE/BU (D6.6-D6.66) and Carriers
 * (D6.8-D6.84) (their own modules); OVR (no OVR). Loading onto and unloading from a vehicle in Bypass (D2.36, D6.5: at its CAFP for the First
 * Fire at that expenditure, then in the obstacle) is `asl/vbmFire.ts`'s.
 */

/** A broken Passenger placed beneath its Abandoned vehicle at the start of its side's RtPh (ASLRB D6.1). */
export const FORCED_ROUT_EVENT = 'asl.passengers.forcedRout';
/**
 * PRC have just left their vehicle into its Location, other than by Survival: unloading, Bailing Out, routing beneath it, a
 * crew Abandoning it (ASLRB B28.43 "PRC which disembark or Bail Out"; Q&A to B28.41 & D5.6: not a crew Surviving). A no-op
 * here; full ASL minefields attack them (`asl/mines.ts`).
 */
export const PRC_DISEMBARKED = 'asl.prc.disembarked';
export type PrcDisembarkedFn = (ctx: Ctx, vehicle: PieceId, units: PieceId[]) => void;
/** Whether `vehicle` and the Infantry `units` about to load onto it are all concealed (A12.2; Q&A [K33] to A12., A12.2 & D6.). */
export function loadKeepsConcealment(env: QueryEnv, vehicleId: PieceId, units: readonly PieceId[]): boolean {
  const v = env.state.pieces[vehicleId];
  return !!v && isConcealed(v) && units.every((u) => !!env.state.pieces[u] && isConcealed(env.state.pieces[u]!));
}

/**
 * After `units` have loaded onto `vehicle`: concealment applies to a vehicle and its PRC alike (A12.2), and "If either the
 * vehicle or the Infantry loading up are unconcealed, then the other party loses '?'" (Q&A [K33] to A12., A12.2 & D6.).
 * `keep` is `loadKeepsConcealment` asked before they loaded. The boarders' own "?" stay in the Location, over the vehicle
 * if it is still concealed, else they go with nothing beneath (A12.11).
 */
export function shareConcealment(ctx: Ctx, vehicleId: PieceId, units: readonly PieceId[], keep: boolean) {
  const v = pieceOf(ctx, vehicleId);
  if (v.loc.kind !== 'hex') return;
  if (!keep) for (const u of [...units].sort()) if (isConcealed(pieceOf(ctx, u))) setTags(ctx, u, { [T4.concealed]: null });
  if (!keep && isConcealed(v)) for (const p of [v, ...prcOf(ctx, vehicleId)]) if (isConcealed(p)) setTags(ctx, p.id, { [T4.concealed]: null });
  settle(ctx, locKey(v.loc as never), v.side);
}

/** Tell the rules (`PRC_DISEMBARKED`) that `units` have just left `vehicle`. */
export const prcDisembarked = (ctx: Ctx, vehicle: PieceId, units: PieceId[]) => ctx.proc<PrcDisembarkedFn>(PRC_DISEMBARKED)(ctx, vehicle, [...units].sort());

/** Whether `unit` is a Passenger: Personnel inside a vehicle (D6.1), not a Rider on it (D6.2) nor a SMC crewing it (A21.22). */
export const isPassenger = (env: QueryEnv, unit: PieceId): boolean => {
  const p = env.state.pieces[unit];
  return p?.loc.kind === 'aboard' && !p.loc.as && isPersonnelDef(defOf(env, p)) && !!vehicle(env, pieceOf(env, p.loc.by));
};
/** Whether `p` is a Rider: Personnel transported on the outside of an AFV (ASLRB D6.2). */
export const isRider = (p: Piece | undefined): boolean => p?.loc.kind === 'aboard' && p.loc.as === 'rider';

/** The vehicle a Passenger/Rider `p` is aboard (not a SMC crewing it, A21.21), or null. */
export function prcVehicleOf(env: QueryEnv, p: Piece | undefined): Piece | null {
  if (!p || p.loc.kind !== 'aboard' || p.loc.as === 'crew' || !isPersonnelDef(defOf(env, p))) return null;
  const v = env.state.pieces[p.loc.by];
  return v && vehicle(env, v) ? v : null;
}

/**
 * A moving vehicle (C.8): in Motion, or one that has entered a new hex, used VBM or begun its MPh in Motion this Player
 * Turn (the moving-target marker), or the vehicle moving now.
 */
const isMovingVehicle = (env: QueryEnv, v: PieceId): boolean => {
  const p = env.state.pieces[v];
  if (!p) return false;
  const ms = moveState(env);
  return inMotion(p) || isMovingTarget(p) || (!!ms?.vehicle && ms.units[0] === v);
};

/**
 * Whether Passenger leader `l` aboard `vid` is CE in a halftrack that has not entered a new hex/hexside or been in Motion
 * during the current phase (D6.651): a halftrack (or Carrier, D6.8) whose Passengers are CE (an unarmored one's always
 * are), not in Motion, and not moving or moved in this MPh (a new hex or a VCA change, D2.11).
 */
function ceHalftrackLeader(env: QueryEnv, l: Piece, vid: PieceId): boolean {
  const v = env.state.pieces[vid];
  const d = v && vehicle(env, v);
  if (!v || !d || (d.movementType !== 'halftrack' && !isCarrier(d))) return false;
  if (!d.unarmored && (!passengersCe(env, v) || l.tags[PAX_BU] === true)) return false;
  if (inMotion(v)) return false;
  if (env.state.phase !== 'MPh') return true;
  const ms = moveState(env);
  return !v.tags[T.moved] && !(ms?.vehicle && ms.units[0] === vid && (ms.hexesEntered > 0 || v.tags[T3.mpTrail] !== undefined));
}

/**
 * D6.651 "A leader who is a Passenger can only affect the Rally/MC/TC of other Passengers in the same vehicle unless he is
 * CE in a halftrack that has not entered a new hex/hexside or been in Motion during the current phase" (`ceHalftrackLeader`:
 * then he affects his Location as any leader). "Likewise, a non-Passenger leader may only affect Passengers of a
 * non-moving (C.8) vehicle, but regardless of whether they are CE." Why `leader` may not lend his DRM to `unit`, or null.
 */
export function passengerLeadershipBar(env: QueryEnv, leader: PieceId, unit: PieceId): string | null {
  const l = env.state.pieces[leader];
  const u = env.state.pieces[unit];
  if (!l || !u) return null;
  const lBy = l.loc.kind === 'aboard' && !l.loc.as ? l.loc.by : null;
  const uBy = u.loc.kind === 'aboard' ? u.loc.by : null;
  if (lBy && lBy !== uBy) {
    if (!ceHalftrackLeader(env, l, lBy)) return 'A Passenger leader affects only the Passengers of his own vehicle unless CE in a halftrack that has not moved or been in Motion this phase (ASLRB D6.651)';
    if (uBy && isMovingVehicle(env, uBy)) return 'A leader outside a moving vehicle cannot affect its Passengers (ASLRB D6.651, C.8)';
    return null;
  }
  if (!lBy && uBy && isMovingVehicle(env, uBy)) return 'A leader outside a moving vehicle cannot affect its Passengers (ASLRB D6.651, C.8)';
  return null;
}

declare module '@asl/engine' {
  interface QueryCatalog {
    /** The Passenger PP a vehicle may carry now: its #PP (ASLRB D1.5), less what a rule takes off it (C10.13). */
    'vehicle.ppCapacity': { ctx: { vehicle: PieceId }; value: number };
    /** Why `units` may not unload from `vehicle` now beyond the D6.5 rules (full ASL motorcycles, ASLRB D15.41, D15.43), or null. */
    'vehicle.unloadIllegal': { ctx: { vehicle: PieceId; units: PieceId[] }; value: string | null };
    /** Why Infantry may not board `vehicle` now for a rule of the vehicle's own, or null (the LVT4 must be CE, U.S. Vehicle Note 51). */
    'vehicle.boardIllegal': { ctx: { vehicle: PieceId }; value: string | null };
  }
}

/** Unit tag: MF an unloaded unit has already spent this MPh, while it may still move on (ASLRB D6.5). */
export const UNLOAD_MF = 'unloadMf';
/** Vehicle tag: the MP it may still spend this MPh after Infantry boarded it (ASLRB D6.4). */
export const BOARD_MP = 'boardMp';
/**
 * The MF a Passenger spent this MPh outside its vehicle's MP: before it got in (its move to the vehicle and the one MF to
 * board) and on a Recovery aboard (A4.44), which count against its four MF if it unloads in the same MPh (D6.5).
 */
export const BOARD_MF = 'boardMf';
/** Unit tag: the vehicle it unloaded from this MPh (ASLRB D6.5: that vehicle may move on while the unit waits its turn). */
export const UNLOADED_FROM = 'unloadedFrom';
export const SURVIVAL_EVENT = 'asl.passengers.survival';

export type PassengerAction =
  | (Action & { type: 'move.board'; vehicle: PieceId })
  | (Action & { type: 'pass.unload'; vehicle: PieceId; units: PieceId[] })
  | (Action & { type: 'pass.routBeneath'; unit: PieceId });

export const isAboard = (p: Piece | undefined): boolean => p?.loc.kind === 'aboard';
/** The vehicle a Passenger rides in. */
export const conveyorOf = (env: QueryEnv, p: Piece): Piece | null => (p.loc.kind === 'aboard' ? (env.state.pieces[p.loc.by] ?? null) : null);
/** The Passengers of a vehicle (D6.1): the Personnel inside it, not its Riders (D6.2) nor a SMC crew (A21.22), in id order. */
export const passengersOf = (env: QueryEnv, v: PieceId): Piece[] =>
  Object.values(env.state.pieces)
    .filter((p) => p.loc.kind === 'aboard' && p.loc.by === v && !p.loc.as && isPersonnelDef(defOf(env, p)))
    .sort(byId);
/** The Riders of an AFV (ASLRB D6.2), in id order. (`ridersOf` in `asl/withdrawal.ts` is the SMC riding along in a Withdrawal.) */
export const afvRidersOf = (env: QueryEnv, v: PieceId): Piece[] =>
  Object.values(env.state.pieces)
    .filter((p) => p.loc.kind === 'aboard' && p.loc.by === v && p.loc.as === 'rider' && isPersonnelDef(defOf(env, p)))
    .sort(byId);
/** A vehicle's Passengers and Riders (its PRC other than the inherent crew, ASLRB D.8), in id order. */
export const prcOf = (env: QueryEnv, v: PieceId): Piece[] => [...passengersOf(env, v), ...afvRidersOf(env, v)].sort(byId);
/** The weapons lying in a vehicle (no Passenger holds them, ASLRB D6.31); not a Gun in tow or en portee (C10.1, C10.5), nor an LVT4's Gun Passenger (U.S. Vehicle Note 51). */
export const weaponsAboard = (env: QueryEnv, v: PieceId): Piece[] =>
  Object.values(env.state.pieces)
    .filter((p) => p.loc.kind === 'aboard' && p.loc.by === v && isWeaponDef(defOf(env, p)) && p.tags['inTow'] === undefined && p.tags['portee'] === undefined && p.tags['lvtCargo'] === undefined)
    .sort(byId);

/**
 * D6.4: "A SW may not be loaded onto or remain aboard an AFV without Passenger/Rider accompaniment [EXC: any halftrack or
 * Carrier may retain any SW placed in it if those SW apply to that vehicle's Passenger PP capacity]". A SW left lying in
 * such an AFV once no Passenger or Rider rides in it (its holder eliminated aboard, the last of them gone) is placed beneath
 * the AFV in its Location, unpossessed, at once: where unloading puts what leaves a vehicle (D6.5). A non-AFV keeps it (it
 * may be Recovered there, D6.31); a wreck's are the D6.9 Survival's to dispose of.
 */
function dropUnaccompaniedSw(ctx: Ctx) {
  const byVehicle = new Map<PieceId, Piece[]>();
  for (const w of Object.values(ctx.state.pieces)) {
    // SW only (a dm Gun portaged as one, A9.8): a Gun is towed, en portee or an LVT4's cargo, never a SW lying loose.
    const kind = defOf(ctx, w).kind;
    if (w.loc.kind !== 'aboard' || w.loc.as || !isWeaponDef(defOf(ctx, w)) || !(kind === 'sw' || (kind === 'gun' && w.tags[T.dismantled] === true))) continue;
    if (w.tags['inTow'] !== undefined || w.tags['portee'] !== undefined || w.tags['lvtCargo'] !== undefined || w.tags['inherentForm'] !== undefined) continue;
    byVehicle.set(w.loc.by, [...(byVehicle.get(w.loc.by) ?? []), w]);
  }
  for (const [vid, sws] of [...byVehicle].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const v = ctx.state.pieces[vid];
    const d = v && vehicle(ctx, v);
    if (!v || !d || v.loc.kind !== 'hex' || isWreck(v) || d.unarmored || d.movementType === 'halftrack' || isCarrier(d) || prcOf(ctx, vid).length) continue;
    const { hex, level, sub } = v.loc;
    for (const w of sws.sort(byId)) {
      ctx.emit('piece.moved', { id: w.id, loc: { kind: 'hex', hex, ...(level ? { level } : {}), ...(sub ? { sub } : {}) } });
      ctx.emit(SW_LEFT_EVENT, { vehicle: vid, sw: w.id });
    }
  }
}
/** A SW placed beneath an AFV that no Passenger or Rider accompanies any more (D6.4). */
export const SW_LEFT_EVENT = 'asl.passengers.swBeneath';

const swPp = (env: QueryEnv, w: Piece) => ppOf(env, w);
/** What `units` (with their SW) take of a vehicle's Passenger capacity, counted together with `smcBefore` SMC already aboard. */
export function passengerPpOf(env: QueryEnv, units: Piece[], smcBefore = 0): number {
  let pp = 0;
  let smcs = smcBefore;
  for (const u of units) {
    const m = mmc(env, u);
    if (m) pp += m.kind === 'squad' ? 10 : 5;
    else if (smc(env, u)) smcs++;
    for (const w of swHeldBy(env.state, u.id)) pp += swPp(env, w);
  }
  return pp + 5 * Math.floor(smcs / 5) - 5 * Math.floor(smcBefore / 5);
}
/** The Passenger PP a vehicle carries now. */
export const ppAboard = (env: QueryEnv, v: PieceId): number =>
  passengerPpOf(env, passengersOf(env, v)) + weaponsAboard(env, v).reduce((n, w) => n + swPp(env, w), 0);
/** The Passenger PP a vehicle may carry. */
export const ppCapacity = (env: QueryEnv, v: PieceId): number => {
  const d = vehicle(env, pieceOf(env, v));
  return d?.pp ? env.query('vehicle.ppCapacity', { vehicle: v }, d.pp) : 0;
};

const quarter = (d: VehicleDef) => d.mp / 4;
/** MP to unload one stack: a quarter of the allotment, FRU (ASLRB D6.5). */
export const unloadMp = (d: VehicleDef): number => Math.ceil(quarter(d));

/** Why the moving stack may not board `vehicle` now (ASLRB D6.1, D6.4), or null. */
export function boardIllegal(env: QueryEnv, vehicleId: PieceId): string | null {
  if (env.state.phase !== 'MPh') return 'Infantry board a vehicle only in the MPh (ASLRB D6.1)';
  const ms = moveState(env);
  if (!ms || ms.vehicle || !ms.units.length) return 'Move the Infantry into the vehicle\'s Location first';
  const v = env.state.pieces[vehicleId];
  const d = v && vehicle(env, v);
  if (!v || !d) return 'Not a vehicle';
  if (v.side !== env.state.attacker) return 'Not your vehicle';
  if (isArmoredCupola(env, v)) return 'An Armored Cupola can hold no other unit—even a SMC—than its inherent Infantry crew (ASLRB D9.51)';
  // A sidecar's #PP is the SW its Riders carry (D15.2): Infantry mount a motorcycle (`move.mountCycle`), never board it.
  if (d.movementType === 'motorcycle' || d.motorcycle) return 'Infantry mount a motorcycle as its Riders (ASLRB D15.4)';
  if (!d.pp) return 'This vehicle carries no Passengers: it has no #PP (ASLRB D1.5, D6.1)';
  const own = env.query('vehicle.boardIllegal', { vehicle: vehicleId }, null);
  if (own) return own;
  if (v.loc.kind !== 'hex' || !ms.hex || locOf(env.state, v) !== locOfMove(ms)) return 'The vehicle is not in the moving stack\'s Location (ASLRB D6.4)';
  if (isWreck(v)) return 'A wreck carries no one';
  if (isAbandoned(v)) return 'The vehicle is Abandoned (ASLRB D5.4)';
  if (inMotion(v)) return 'The vehicle is in Motion: it must be stopped to embark Passengers (ASLRB D6.4)';
  if (v.tags[T.moved]) return 'The vehicle has already moved this MPh: it may not move before its Passengers load (ASLRB D6.4)';
  if (ms.manhandle || ms.dash || ms.bypass) return 'This stack cannot board now';
  for (const u of ms.units) {
    const left = moveInternals.remaining(ms, u) - (ms.leaderBonus.includes(u) ? 2 : 0);
    if (left < 1) return `${u} has no MF left to board (one MF, ASLRB D6.4; no leader MF bonus, A4.12)`;
  }
  const room = ppCapacity(env, vehicleId) - ppAboard(env, vehicleId);
  const smcAboard = passengersOf(env, vehicleId).filter((p) => smc(env, p)).length;
  // British Vehicle Note BB: "This vehicle may carry as a Passenger one (only) SMC and/or 1PP SW."
  if (d.nationality === 'br' && d.noteLetters?.includes('BB')) {
    if (ms.units.some((u) => !smc(env, pieceOf(env, u)))) return 'This vehicle carries as a Passenger one SMC only (British Vehicle Note BB)';
    if (smcAboard + ms.units.length > 1) return 'This vehicle carries as a Passenger one SMC only (British Vehicle Note BB)';
  }
  // A20.51: a Guard's prisoners "may accompany them as Passengers/Riders only if the vehicle has sufficient Transport
  // Capacity for them all".
  const prisoners = Object.values(env.state.pieces).filter((p) => p.loc.kind === 'guarded' && ms.units.includes(p.loc.by)).sort(byId);
  const need = passengerPpOf(env, [...ms.units.map((u) => pieceOf(env, u)), ...prisoners], smcAboard);
  if (need > room) return `Not enough room: ${need} PP to load${prisoners.length ? ' (with the prisoners, ASLRB A20.51)' : ''}, ${Math.max(0, room)} PP free (ASLRB D6.1)`;
  return null;
}

const locOfMove = (ms: MoveState) => (ms.hex ? locKey({ kind: 'hex', hex: ms.hex, ...(ms.level ? { level: ms.level } : {}), ...(ms.sub ? { sub: ms.sub } : {}) }) : null);

/** Why `units` may not unload from `vehicleId` now (ASLRB D6.1, D6.5, D5.4; `vehicle.unloadIllegal`), or null. */
export function unloadIllegal(env: QueryEnv, vehicleId: PieceId, units: PieceId[]): string | null {
  // The vehicle's own rule first: it says more than the general one it may also meet (D15.41's four MF before D6.5's MP).
  return env.query('vehicle.unloadIllegal', { vehicle: vehicleId, units }, null) ?? baseUnloadIllegal(env, vehicleId, units);
}
function baseUnloadIllegal(env: QueryEnv, vehicleId: PieceId, units: PieceId[]): string | null {
  if (env.state.phase !== 'MPh') return 'Passengers unload only in their MPh (ASLRB D6.1, D6.5)';
  const v = env.state.pieces[vehicleId];
  const d = v && vehicle(env, v);
  if (!v || !d) return 'Not a vehicle';
  if (v.side !== env.state.attacker) return 'Not your vehicle';
  if (v.loc.kind !== 'hex') return 'Only a vehicle on the map unloads';
  if (!units.length) return 'Choose the Passengers to unload';
  // D5.34: a Stunned AFV "may not ... move ... or expend MP for any reason during the remainder of that Player Turn"; Q&A to
  // D5.34: its Passengers may not disembark "as if the vehicle wasn't under the effects of stun": "a Stunned vehicle cannot
  // do anything". The +1 side (a later Player Turn) no longer stops them.
  if (isStunned(v)) return 'The vehicle is Stunned: it can do nothing this Player Turn, so no one unloads from it (ASLRB D5.34; Q&A to D5.34)';
  if (new Set(units).size !== units.length) return 'Each Passenger once';
  for (const u of units) {
    const p = env.state.pieces[u];
    if (!p || p.loc.kind !== 'aboard' || p.loc.by !== vehicleId) return `${u} is not aboard this vehicle`;
    if (p.loc.as === 'crew') return `${u} mans the vehicle as its crew: he leaves it by Abandoning it (ASLRB D5.41, A21.22)`;
    // "Passengers/Riders that have not yet fired may unload in the MPh" (D.3); "which fire ... during a MPh may not unload in
    // that phase" (D6.5).
    // A broken unit does not move in the MPh (A10.5): it leaves its vehicle by routing beneath it (D6.1).
    if (isBroken(p)) return `${u} is broken: it may rout beneath the vehicle in the RtPh instead (ASLRB D6.1)`;
    // A weapon it fired (its own SW, or a vehicle MG it fired, U.S. Vehicle Note E) is its fire too (`firedSwAs`).
    if (fireMarker(p) || p.tags[T.firedSwAs] !== undefined) return `${u} has fired or directed fire: it may not unload this phase (ASLRB D.3, D6.5)`;
  }
  const ms = moveState(env);
  // A radioless AFV that failed its NTC spends its MP as Delay and does nothing more, "though Passengers/Riders may unload"
  // (ASLRB D14.23): they get out where it stands once its move is over, as from a vehicle that cannot act.
  const ntcFailed = v.tags[RADIOLESS_NTC] === 'failed';
  if (ms?.vehicle && ms.units[0] === vehicleId) {
    if (ntcFailed) return 'End the vehicle\'s move first: its Passengers/Riders then unload where it stands (ASLRB D14.23)';
    if (!ms.vehicle.stopped) return 'The vehicle must be stopped to unload (ASLRB D6.5)';
    if (isBogged(v)) return 'No unloading in the turn of bogging (ASLRB D6.5; Q&A to D6.5 & D8.1)';
    const spent = ms.spent[vehicleId] ?? 0;
    if (spent > (3 * d.mp) / 4) return 'The vehicle has spent more than 3/4 of its MP: no more unloading this MPh (ASLRB D6.5)';
    if (moveInternals.remaining(ms, vehicleId) < unloadMp(d)) return `Unloading costs ${unloadMp(d)} MP (a quarter of the allotment, ASLRB D6.5)`;
    return null;
  }
  if (ms) return 'Finish moving the current stack first';
  if (ntcFailed) return null;
  if (v.tags[T.moved]) return 'The vehicle has already moved this phase';
  if (inMotion(v)) return 'The vehicle is in Motion: take it up and stop it to unload (ASLRB D6.5)';
  // A vehicle that Prep Fired, or whose crew cannot act, lets its Passengers out where it stands (D6.5; C7.42).
  if (fireMarker(v) || swHeldBy(env.state, vehicleId).some((w) => fireMarker(w)) || !crewCanAct(v)) return null;
  return 'Take the vehicle up first (Stay put or Start), then unload (ASLRB D6.5: the vehicle spends a quarter of its MP)';
}

/** Why broken Passenger `unit` may not rout beneath its vehicle now (ASLRB D6.1, D5.311), or null. */
export function routBeneathIllegal(env: QueryEnv, unit: PieceId): string | null {
  const p = env.state.pieces[unit];
  if (!p || p.loc.kind !== 'aboard') return 'Not a Passenger';
  if (env.state.phase !== 'RtPh') return 'Only in the RtPh';
  const side = routingSideIdle(env);
  if (p.side !== side) return 'Not the side routing now';
  if (!isBroken(p)) return 'Only a broken Passenger routs';
  const v = conveyorOf(env, p);
  if (!v || v.loc.kind !== 'hex') return 'Its vehicle is not on the map';
  if (inMotion(v)) return 'The vehicle is in Motion: it must be Stopped (ASLRB D6.1)';
  return null;
}

/** The MF already spent by a unit unloading after the vehicle spent `spent` MP this MPh (ASLRB D6.5). */
export const unloadSpent = (d: VehicleDef, spent: number): number => Math.min(4, Math.ceil(spent / quarter(d) - 1e-9) + 1);

/** Place `units` beneath their vehicle `v` (D6.3), as unloaded (D6.5) unless `unloaded` is false (a Rider Bailing Out, D6.24). */
export function placeBeneath(ctx: Ctx, v: Piece, units: PieceId[], unloaded = true) {
  if (v.loc.kind !== 'hex') return;
  const { hex, level, sub } = v.loc;
  for (const u of [...units].sort()) ctx.emit('piece.moved', { id: u, loc: { kind: 'hex', hex, ...(level ? { level } : {}), ...(sub ? { sub } : {}) } });
  if (unloaded) ctx.emit('asl.passengers.unloaded', { vehicle: v.id, units: [...units].sort() });
  // Into an enemy-occupied Location: a CC counter, the units not held in Melee (D6.5).
  markCcWhereShared(ctx, units);
}

export const aslPassengersModule: RuleModule = {
  id: 'asl.passengers',
  ref: 'ASLRB D6.1, D6.3, D6.31, D6.4, D6.5, D5.43, D1.5',
  summary: 'Passengers: boarding a stopped vehicle for one MF, riding inside it within its PP capacity, and unloading for a quarter of its MP.',
  requires: ['sk1.movement'],
  install(r) {
    r.event<{ vehicle: PieceId; units: PieceId[] }>({ type: 'asl.passengers.boarded', apply() {} });
    r.event<{ vehicle: PieceId; units: PieceId[] }>({ type: 'asl.passengers.unloaded', apply() {} });
    r.event({ type: SURVIVAL_EVENT, apply() {} });
    r.event<{ vehicle: PieceId; sw: PieceId }>({ type: SW_LEFT_EVENT, apply() {} });
    // D6.4: checked whenever a piece leaves a vehicle or is eliminated.
    for (const event of ['piece.moved', 'piece.eliminated']) r.on({ id: `asl.passengers.swLeft.${event}`, event, handler: (ctx) => dropUnaccompaniedSw(ctx) });
    r.procedure<PrcDisembarkedFn>(PRC_DISEMBARKED, (next) => (ctx, v, units) => next?.(ctx, v, units));
    r.event<{ unit: PieceId; vehicle: PieceId }>({ type: FORCED_ROUT_EVENT, apply() {} });

    r.action<PassengerAction & { type: 'move.board' }>({
      type: 'move.board',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const ms = moveState(env);
        if (!ms || ms.vehicle || !ms.hex) return [];
        return Object.values(env.state.pieces)
          .filter((p) => p.side === env.state.attacker && p.loc.kind === 'hex' && p.loc.hex === ms.hex && !!vehicle(env, p)?.pp && !boardIllegal(env, p.id))
          .sort(byId)
          .map((p) => ({ type: 'move.board' as const, vehicle: p.id }));
      },
      validate: (env, a) => boardIllegal(env, a.vehicle),
      resolve(ctx, a) {
        const ms = moveState(ctx)!;
        // The vehicle shares the expenditure as a First Fire target (D6.1), not as a moving target.
        moveInternals.spendInPlace(ctx, ms, 1, { board: a.vehicle, halted: true, stopped: [...new Set([...(ms.stopped ?? []), a.vehicle])] });
        moveInternals.afterMfExpenditure(ctx);
      },
    });

    // The boarders still unpinned and in Good Order get in as the stack's move ends (D5.43, D6.1 EX).
    r.procedure<MoveFinishFn>(MOVE_FINISH, (next) => (ctx) => {
      const ms = moveState(ctx);
      const vid = ms?.board;
      if (!ms || !vid) return next?.(ctx);
      const v = ctx.state.pieces[vid];
      const d = v && vehicle(ctx, v);
      const ok = !!v && !!d && v.loc.kind === 'hex' && !isWreck(v);
      const boarders = ok
        ? ms.units.filter((u) => {
            const p = ctx.state.pieces[u];
            return !!p && !isCz(p) && p.loc.kind === 'hex' && !isPinned(p) && !isBroken(p) && isGoodOrder(ctx, p);
          })
        : [];
      const left = boarders.map((u) => moveInternals.remaining(ms, u) - (ms.leaderBonus.includes(u) ? 2 : 0));
      const spent = new Map(boarders.map((u) => [u, ms.spent[u] ?? 0]));
      next?.(ctx);
      if (!boarders.length || !d) return;
      // A Rider mounts on the outside (`move.ride`, D6.2); a Passenger gets in.
      const rider = (ms as MoveState & { boardAs?: 'rider' }).boardAs === 'rider';
      const keep = loadKeepsConcealment(ctx, vid, boarders);
      for (const u of [...boarders].sort()) {
        ctx.emit('piece.moved', { id: u, loc: { kind: 'aboard', by: vid, ...(rider ? { as: 'rider' as const } : {}) } });
        setTags(ctx, u, { [BOARD_MF]: spent.get(u)! });
      }
      shareConcealment(ctx, vid, boarders, keep);
      const mfLeft = Math.max(0, Math.min(...left));
      const mp = Math.ceil((d.mp * mfLeft) / 4);
      const prev = v!.tags[BOARD_MP];
      setTags(ctx, vid, { [BOARD_MP]: typeof prev === 'number' ? Math.min(prev, mp) : mp });
      ctx.emit('asl.passengers.boarded', { vehicle: vid, units: [...boarders].sort(), ...(rider ? { as: 'rider' } : {}) });
    });

    // The MP a vehicle keeps after Infantry boarded it (D6.4).
    r.contribute({
      id: 'asl.passengers.boardMp',
      query: 'unit.mf',
      layer: 7,
      when: ({ unit }, env) => typeof env.state.pieces[unit]?.tags[BOARD_MP] === 'number',
      apply: (v, { unit }, env) => Math.min(v, env.state.pieces[unit]!.tags[BOARD_MP] as number),
    });

    r.action<PassengerAction & { type: 'pass.unload' }>({
      type: 'pass.unload',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh') return [];
        const out: { type: 'pass.unload'; vehicle: PieceId; units: PieceId[] }[] = [];
        for (const v of Object.values(env.state.pieces).sort(byId)) {
          if (v.side !== env.state.attacker || !vehicle(env, v)) continue;
          // Passengers and Riders alike (D6.5).
          const ps = prcOf(env, v.id).map((p) => p.id);
          if (ps.length && !unloadIllegal(env, v.id, ps)) out.push({ type: 'pass.unload', vehicle: v.id, units: ps });
          else {
            // Those that did not fire or add their FP to an OVR may still disembark (D6.5).
            const some = ps.filter((u) => !unloadIllegal(env, v.id, [u]));
            if (some.length && some.length < ps.length && !unloadIllegal(env, v.id, some)) out.push({ type: 'pass.unload', vehicle: v.id, units: some });
          }
        }
        return out;
      },
      validate: (env, a) => unloadIllegal(env, a.vehicle, a.units),
      resolve(ctx, a) {
        const v = pieceOf(ctx, a.vehicle);
        const d = vehicle(ctx, v)!;
        const units = [...a.units].sort();
        const ms = moveState(ctx);
        if (ms?.vehicle && ms.units[0] === a.vehicle) {
          const spentBefore = ms.spent[a.vehicle] ?? 0;
          placeBeneath(ctx, v, units);
          // "keeping in mind its overall limit of four MF": what it spent this MPh before boarding counts too (D6.5).
          for (const u of units) {
            const p = pieceOf(ctx, u);
            const mf = unloadSpent(d, spentBefore) + (typeof p.tags[BOARD_MF] === 'number' ? (p.tags[BOARD_MF] as number) : 0);
            // A unit that boarded this MPh has ended a move already: it may still move on (its moved mark comes back as that
            // chance lapses or the MPh ends).
            setTags(ctx, u, isPinned(p) || mf >= 4 ? { [T.moved]: true } : { [UNLOAD_MF]: mf, [T.moved]: null });
          }
          prcDisembarked(ctx, v.id, units);
          const cur = moveState(ctx)!;
          moveInternals.spendInPlace(ctx, cur, unloadMp(d), { stopped: [...new Set([...(cur.stopped ?? []), ...units])] });
          moveInternals.afterMfExpenditure(ctx);
          return;
        }
        // From a vehicle that Prep Fired or cannot act: one MF, the vehicle immune, and no further move (Q&A to D6.5).
        placeBeneath(ctx, v, units);
        for (const u of units) setTags(ctx, u, { [T.moved]: true });
        prcDisembarked(ctx, v.id, units);
        ctx.emit('sk1.move.state', {
          state: {
            units: [],
            stopped: units,
            started: units,
            hex: v.loc.kind === 'hex' ? v.loc.hex : null,
            ...(v.loc.kind === 'hex' && v.loc.level ? { level: v.loc.level } : {}),
            off: null,
            allowance: Object.fromEntries(units.map((u) => [u, 1])),
            spent: Object.fromEntries(units.map((u) => [u, 1])),
            doubleTime: false,
            assault: false,
            hexesEntered: 0,
            roadOnly: false,
            viaRoad: false,
            mfHere: 1,
            firedHere: {},
            residualDrmHere: null,
            smokeTried: false,
            leaderBonus: [],
            from: null,
            trail: [{ hex: v.loc.kind === 'hex' ? v.loc.hex : '', mp: 1 }],
            halted: true,
            ending: true,
          } satisfies MoveState,
        });
        moveInternals.afterMfExpenditure(ctx);
      },
    });

    // An unloaded unit moves on with the MF it has left of four, before any other unit moves (D6.5).
    r.contribute({
      id: 'asl.passengers.unloadedMove',
      query: 'move.startState',
      layer: 50,
      apply(v, { units }, env) {
        const pre = units.filter((u) => typeof env.state.pieces[u]?.tags[UNLOAD_MF] === 'number');
        if (!pre.length) return v;
        return { ...(v as Partial<MoveState>), leaderBonus: [] };
      },
    });
    r.contribute({
      id: 'asl.passengers.unloadedMf',
      query: 'unit.mf',
      layer: 180,
      when: ({ unit }, env) => typeof env.state.pieces[unit]?.tags[UNLOAD_MF] === 'number',
      apply: (v, { unit }, env) => Math.min(v, 4) - (env.state.pieces[unit]!.tags[UNLOAD_MF] as number),
    });
    r.contribute({
      id: 'asl.passengers.unloadedTogether',
      query: 'move.cannotStart',
      layer: 50,
      apply(v, { units }, env) {
        if (v) return v;
        const pre = units.filter((u) => typeof env.state.pieces[u]?.tags[UNLOAD_MF] === 'number');
        if (pre.length && pre.length !== units.length) return 'Units that unloaded move on by themselves this MPh (ASLRB D6.5)';
        return null;
      },
    });
    // Once a unit other than the conveying vehicle or its unloaded Passengers starts to move, the others' chance is over.
    r.on<{ state: MoveState | null }>({
      id: 'asl.passengers.lapse',
      event: 'sk1.move.state',
      handler(ctx, ev) {
        const s = ev.payload.state;
        if (!s || !s.units.length) return;
        const waiting = Object.values(ctx.state.pieces).filter((p) => typeof p.tags[UNLOAD_MF] === 'number').sort(byId);
        if (!waiting.length) return;
        const conveyors = new Set(waiting.map((p) => p.tags[UNLOADED_FROM]));
        const own = s.units.every((u) => conveyors.has(u) || typeof ctx.state.pieces[u]?.tags[UNLOAD_MF] === 'number');
        for (const p of waiting) {
          // Its own move has begun with the MF counted (`unit.mf`): the record is spent.
          if (s.units.includes(p.id)) setTags(ctx, p.id, { [UNLOAD_MF]: null });
          else if (!own) setTags(ctx, p.id, { [UNLOAD_MF]: null, [T.moved]: true });
        }
      },
    });
    r.on({
      id: 'asl.passengers.unloadedFrom',
      event: 'asl.passengers.unloaded',
      handler(ctx, ev) {
        const { vehicle: vid, units } = ev.payload as { vehicle: PieceId; units: PieceId[] };
        for (const u of units) setTags(ctx, u, { [UNLOADED_FROM]: vid });
      },
    });
    // D6.9: the vehicle is destroyed. A burning wreck or CC kills its Passengers outright (A7.308, A11.611); otherwise each
    // makes its own Survival DR against the CS# (+1 if broken; the crew's Shock/Stun DRM does not apply), and a survivor is
    // placed beneath the wreck, its MF spent, in Hazardous Movement for the phase. "SW not possessed by Surviving PRC are
    // eliminated."
    r.procedure<EffectAppliedFn>(VS.effectApplied, (next) => (ctx, id, effect, before, opts) => {
      next?.(ctx, id, effect, before, opts);
      if (effect !== 'wreck') return;
      // Riders too: "A Rider who must check for Survival does not have to Bail Out" (D6.9).
      const ps = prcOf(ctx, id);
      const loose = weaponsAboard(ctx, id);
      if (!ps.length && !loose.length) return;
      const v = pieceOf(ctx, id);
      const d = vehicle(ctx, v);
      const burning = v.tags[WRECK_BURNING_TAG] === true;
      for (const p of ps) {
        if (burning || opts.cc || !d || d.cs === undefined || v.loc.kind !== 'hex') {
          ctx.emit(SURVIVAL_EVENT, { vehicle: id, unit: p.id, survived: false, reason: burning ? 'burning' : opts.cc ? 'cc' : 'none' });
          eliminate(ctx, p.id, burning ? 'Passenger of a burning wreck (ASLRB A7.308, D6.9)' : 'Passenger of a vehicle eliminated in CC (ASLRB A11.611)');
          continue;
        }
        const drm = isBroken(p) ? 1 : 0;
        const roll = ctx.roll(`Passenger Survival for ${p.id} (CS ${d.cs})`);
        const survived = roll.total + drm <= d.cs;
        ctx.emit(SURVIVAL_EVENT, { vehicle: id, unit: p.id, cs: d.cs, dr: roll.dice, drm, survived });
        if (!survived) {
          eliminate(ctx, p.id, 'failed its Passenger Survival DR (ASLRB D6.9)');
          continue;
        }
        placeBeneath(ctx, v, [p.id]);
        setTags(ctx, p.id, { [BAILED_OUT]: phaseKey(ctx), ...(ctx.state.phase === 'MPh' && p.side === ctx.state.attacker ? { [T.moved]: true } : {}) });
      }
      for (const w of weaponsAboard(ctx, id)) ctx.emit('piece.eliminated', { id: w.id, reason: 'SW left in a destroyed vehicle (ASLRB D6.9)' });
    });

    // A2.5: a vehicle due to enter that never did is eliminated, and its Passengers/Riders (and the SW loose in it) with it:
    // they were offboard with it and failed to enter too.
    r.procedure<EntryMissedFn>(ENTRY_MISSED, (next) => (ctx, unit) => {
      const aboard = [...prcOf(ctx, unit), ...weaponsAboard(ctx, unit)];
      next?.(ctx, unit);
      for (const p of aboard) if (ctx.state.pieces[p.id]?.loc.kind === 'aboard') ctx.emit('piece.eliminated', { id: p.id, reason: 'failed to enter' });
    });

    // D6.1: "Passengers may remain in their vehicle even while broken or may rout beneath a Stopped vehicle per 5.311"; the
    // dismount takes the unit's whole rout (D5.311 "it expends all its initial-RtPh MF"). Staying is the default: a broken
    // Passenger is "free from rout requirements".
    r.action<PassengerAction & { type: 'pass.routBeneath' }>({
      type: 'pass.routBeneath',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const side = routingSideIdle(env);
        if (env.state.phase !== 'RtPh' || !side) return [];
        return Object.values(env.state.pieces)
          .filter((p) => p.side === side && p.loc.kind === 'aboard' && !routBeneathIllegal(env, p.id))
          .sort(byId)
          .map((p) => ({ type: 'pass.routBeneath' as const, unit: p.id }));
      },
      validate: (env, a) => routBeneathIllegal(env, a.unit),
      resolve(ctx, a) {
        const p = pieceOf(ctx, a.unit);
        const v = conveyorOf(ctx, p)!;
        placeBeneath(ctx, v, [a.unit]);
        setTags(ctx, a.unit, { [T.dm]: true });
        markRouted(ctx, a.unit);
        prcDisembarked(ctx, v.id, [a.unit]);
      },
    });

    // D6.1: "unless the inherent crew (if any) is eliminated, breaks, or Abandons the vehicle, in which case any broken
    // Passengers must rout beneath the vehicle". At the start of its side's RtPh, the broken Passenger of an Abandoned
    // vehicle is placed beneath it under DM, its rout spent (D5.311). A crew that breaks or is eliminated leaves the vehicle
    // Abandoned (`asl/unprotectedCrew.ts`, which routs its broken crew out first and then these Passengers).
    r.procedure<RoutStartSideFn>(ROUT_START_SIDE, (next) => (ctx, side) => {
      next?.(ctx, side);
      forcePassengerRouts(ctx, side);
    });
    // The side's RtPh is asked for when a broken Passenger of it may rout beneath its vehicle.
    r.contribute({
      id: 'asl.passengers.routAsk',
      query: 'rout.askOwner',
      ref: 'ASLRB D6.1',
      apply: (v, { side }, env) =>
        v || Object.values(env.state.pieces).some((p) => p.side === side && p.loc.kind === 'aboard' && isBroken(p) && !!conveyorOf(env, p) && conveyorOf(env, p)!.loc.kind === 'hex' && !inMotion(conveyorOf(env, p)!)),
    });

    // D6.31: "PRC may not Recover SW not already in their vehicle"; "SW carried by a vehicle's Passenger PP capacity can be
    // unloaded/Recovered only by Passengers of the same vehicle" (a unit outside never reaches them: they lie aboard).
    r.contribute({
      id: 'asl.passengers.recoverAboard',
      query: 'recover.aboardSw',
      ref: 'ASLRB D6.31',
      apply: (v, { unit }, env) => {
        const p = env.state.pieces[unit];
        return p?.loc.kind === 'aboard' && isPassenger(env, unit) ? [...v, ...weaponsAboard(env, p.loc.by).map((w) => w.id)] : v;
      },
    });
    r.contribute({
      id: 'asl.passengers.recoverOutside',
      query: 'recover.illegal',
      ref: 'ASLRB D6.31',
      apply: (v, { unit, sw }, env) => {
        if (v) return v;
        const p = env.state.pieces[unit];
        if (p?.loc.kind !== 'aboard') return null;
        return weaponsAboard(env, p.loc.by).some((w) => w.id === sw) ? null : 'A Passenger may Recover only a SW already in its vehicle (ASLRB D6.31)';
      },
    });
    // D6.651: a Passenger takes part in the RPh where its vehicle stands (Self-Rally, a leader's rally, its DM's removal).
    r.contribute({ id: 'asl.passengers.rallyAboard', query: 'rally.aboard', ref: 'ASLRB D6.651', apply: (v, { unit }, env) => v || isPassenger(env, unit) });
    // A10.61's -1 for woods or a building is the hex's terrain, which a Passenger aboard its vehicle is not in (it takes
    // none of the hex's TEM either): none aboard. Units on foot in the same hex keep it.
    r.suppress<'rally.drm'>({ id: 'asl.passengers.noRallyTerrain', query: 'rally.drm', target: 'sk1.rally.cover', ref: 'ASLRB A10.61, D6.651', label: 'aboard a vehicle: not in the hex\'s terrain', when: ({ unit }, env) => isPassenger(env, unit) });
    // D6.651: who may lend a leadership DRM to whom, for Rally, MC and TC alike.
    r.contribute({
      id: 'asl.passengers.leadership',
      query: 'leadership.moraleBarred',
      ref: 'ASLRB D6.651',
      apply: (v, { leader, unit }, env) => v || passengerLeadershipBar(env, leader, unit) !== null,
    });
    r.contribute({
      id: 'asl.passengers.rallyLeader',
      query: 'rally.byLeaderIllegal',
      ref: 'ASLRB D6.651',
      apply: (v, { leader, unit }, env) => v ?? passengerLeadershipBar(env, leader, unit),
    });
    // D6.651, A10.2: a Passenger leader's loss checks only the other Passengers of his vehicle; a leader outside it, none of
    // them; a Rider leader's, nobody.
    r.contribute({
      id: 'asl.passengers.leaderLoss',
      query: 'leaderLoss.only',
      ref: 'ASLRB D6.651, A10.2',
      layer: 50,
      apply(v, { unit }, env) {
        const p = env.state.pieces[unit];
        if (p?.loc.kind !== 'aboard') return v;
        // A10.2 "[EXC: Riders ... neither take nor cause LLMC/LLTC]".
        if (p.loc.as === 'rider') return [];
        const by = p.loc.by;
        const mates = passengersOf(env, by).map((x) => x.id).filter((id) => id !== unit);
        return v ? v.filter((id) => mates.includes(id)) : mates;
      },
    });

    // The MPh ends: what is left of the D6.4/D6.5 records goes.
    r.on<{ phase: string }>({
      id: 'asl.passengers.mphEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'MPh') return;
        for (const p of Object.values(ctx.state.pieces).sort(byId)) {
          // A unit that unloaded and did not move on still moved this MPh (its fire in the AFPh is Bounding Fire).
          if (p.tags[BOARD_MP] !== undefined || p.tags[BOARD_MF] !== undefined || p.tags[UNLOAD_MF] !== undefined || p.tags[UNLOADED_FROM] !== undefined)
            setTags(ctx, p.id, { [BOARD_MP]: null, [BOARD_MF]: null, [UNLOAD_MF]: null, [UNLOADED_FROM]: null, ...(p.tags[UNLOAD_MF] !== undefined ? { [T.moved]: true } : {}) });
        }
      },
    });
  },
};

/** The vehicle def of a Passenger's carrier. */
export const conveyorDef = (env: QueryEnv, p: Piece): VehicleDef | null => {
  const v = conveyorOf(env, p);
  return v ? vehicle(env, v) : null;
};

/** D6.1: the broken Passengers of `side` aboard an Abandoned vehicle rout beneath it, under DM, their rout spent (D5.311). */
export function forcePassengerRouts(ctx: Ctx, side: SideId) {
  const forced = Object.values(ctx.state.pieces)
    .filter((p) => p.side === side && p.loc.kind === 'aboard' && isBroken(p) && isPersonnelDef(defOf(ctx, p)))
    .filter((p) => {
      const v = conveyorOf(ctx, p);
      return !!v && v.loc.kind === 'hex' && isAbandoned(v);
    })
    .sort(byId);
  for (const p of forced) {
    placeBeneath(ctx, conveyorOf(ctx, p)!, [p.id]);
    setTags(ctx, p.id, { [T.dm]: true });
    markRouted(ctx, p.id);
    ctx.emit(FORCED_ROUT_EVENT, { unit: p.id, vehicle: (p.loc as { by: PieceId }).by });
    prcDisembarked(ctx, (p.loc as { by: PieceId }).by, [p.id]);
  }
}
