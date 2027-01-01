import type { Ctx, Piece, PieceId, QueryEnv, QueryResult, RuleModule, SideId } from '@asl/engine';
import { adjacentFor, hexOfLoc, locOf, parseLoc, type LocId } from '../common/location';
import { defOf, isVehicleDef, statics, swHeldBy, unitsAt, vehiclesAt } from '../common/pieces';
import type { IftResult } from '../common/statics';
import { noteOriginalDr } from '../common/dice';
import {
  FP,
  afphMarker,
  attackFp,
  buildAttack,
  couldInflictNmc,
  discloseDrm,
  fireTargetsAt,
  firedOwnFpThisPhase,
  firerLos,
  iftColumn,
  isDc,
  leaderSwBar,
  leaveResidual,
  opportunityFirer,
  swFiredEarlier,
  type ApplyResultFn,
  type AttackResolvedFn,
  type BeforeApplyFn,
  type FireAttackCtx,
  type FireDeclaration,
  type FireMode,
  type FireOutcome,
  type FireResolvedFn,
  type ResolveFireFn,
} from '../sk1/fire';
import { P as MP, type FlushFn } from '../sk1/morale';
import { T, dcUserXPenalty, drmNotes, fireMarker, hasDm, inMelee, isBroken, isCx, isPinned, mmc, pieceOf, setTags, smc, sw } from '../sk1/status';
import { heightOf } from '../sk2/elevation';
import { facingOf, hitLocation, type Facing } from '../sk3/facing';
import { DC_TK, dcRepeatOnAfv } from '../sk3/infantryVsAfv';
import { isCe, isImmobile, inMotion, isWreck, vehicle } from '../sk3/status';
import { nonStopped } from '../sk3/vehicleCc';
import { applyVehicleEffect, ceDrmOf, crewTakesResult } from '../sk3/vehicleStatus';
import { prcCollateral } from './prc';
import { isVisibleTo } from '../sk1/known';
import { AFV_HINDRANCE } from './cz58';
import { isPillboxLoc } from './fortifications';
import { interiorBuildingHex } from './levels';
import { MOL_USED } from './molotov';
import { isPrisoner, isUnarmedDef } from './prisoners';
import { reactionOvr } from './ovrReaction';
import { isCavalry } from './cavalry';
import { prcVehicleOf } from './passengers';
import { prcFireRefusal } from './prcFire';

/*
 * The Thrown DC (ASLRB A23.6, A23.61, A23.62, A23.63, with A23.1, A23.2, A23.4, A23.41, A23.5 and C7.346 as they bear on it).
 *
 * The declaration (`FireDeclaration.dcThrow`, the thrower; `sw` the one DC it possesses; A23.1: no other FP combines):
 * - Who: "any unpinned, Good Order (or berserk) Personnel capable of SW use" possessing the DC (A23.6, A15.431); never a
 *   prisoner or an Unarmed unit (A20.5, A20.551), nor a unit in Melee. Throwing is a SW use (A7.35): a SMC's one SW, a HS's
 *   or crew's weapon at the cost of its own FP (A7.352), one of a squad's two (A7.351); a leader throwing directs nothing
 *   (A9.12; `leaderSwBar`); the unit's one FT/DC of the Player Turn (A22.3).
 * - When: "during any friendly fire phase (or Defensive First Fire)" (A23.6): the PFPh, Defensive First Fire, the DFPh
 *   (and Final Fire), the AFPh; never Subsequent First Fire or FPF (A23.63, A8.3: Small Arms, MG and IFE only), never by the
 *   ATTACKER in its MPh (Q&A [K33] to A23.6), never by a DEFENDING unit marked First Fire (A23.63). An unmarked DEFENDER
 *   may throw in Final Fire (A8.4 limits only marked units).
 * - Where: "into an ADJACENT Location in its LOS (including down to the next lower level of the thrower's hex via a
 *   stairwell), or down (from an upper-level building Location ...) to the ground-level, in-LOS Location of an adjacent hex,
 *   or to the ground level of a non-Interior Building hex from a higher level Location of that hex"; "may not be Thrown to
 *   a full-level higher elevation" (A23.6); never into the thrower's own Location (A23.61) but at an enemy vehicle in
 *   Bypass there (`dc.bypassSameLocation`). Never from inside a pillbox into an adjacent hex (B30.31); never from on top
 *   of Wire (B26.45, `asl/wire.ts`). A Location may be empty (Q&A [Probst] to A23.3 & A23.6: for Flame or rubble alone).
 *
 * The resolution, at once, on the 30 FP column (A23.6): "Both the target's and the thrower's Locations are immediately
 * attacked", each with "a separate DR" (the target first: A23.4's "second DR" is the Thrower's):
 * - The target Location: +2 (A23.6), +1 in the AFPh unless thrown by an Opportunity Firer (A23.62); its enemy units and any
 *   in Melee, never a non-Melee friendly unit, and in Defensive First Fire only the moving units (Q&A [Probst] to A23.1 &
 *   A23.6; A8.1).
 * - The Thrower's Location: +3 (A23.6), the AFPh's +1 likewise; every unit there, the thrower and its friends included;
 *   not attacked when the DC is thrown from an elevation two or more levels above the target (A23.6 EXC).
 * - Each: the defender's (or thrower's) TEM, never a LOS Hindrance (A23.1; Q&A [K33] to A23.6, A24.2 & E1.7: SMOKE and Night
 *   add nothing), no leadership (A23.1), no Cowering (A7.9), no PBF/TPBF or AFPh halving (A23.1); CX +1 (A23.4, read as both
 *   DRs), FFNAM/FFMO in Defensive First Fire, Encircled firer +1 and the other chart rows that are no Hindrance; Area Fire
 *   against units concealed when it is thrown (A23.1, A12.13).
 * - Malfunction (A23.4): an Original DR of 12, less the X# penalties (A23.2: non-elite or SMC user -2, captured -2), on the
 *   target Location's DR removes the DC without an attack in either Location; "a Thrown DC still detonates if the second DR
 *   is 12". The thrower has used its SW either way.
 * - A squad keeps its inherent FP for a separate attack that phase; a HS, crew or SMC loses it (A23.2, A7.351, A7.352).
 * - Residual FP in Defensive First Fire in both Locations, each lowered one column per point of the +2/+3 (Q&A [K33-ML] to
 *   A8.2, A8.26 & A23.6), none after a malfunction.
 * - Flame and rubble only in the target Location (Q&A [K33] to A23.41, A23.6 & B24.11); no Wire removed (B26.51), no
 *   roadblock (B29.5 with its errata: Placed only), no Breach (B23.711, B23.9221: a Placed DC); a pillbox's DM by the
 *   thrower's hex, its elimination on the Original KIA without the +2 a Placed DC has (B30.31, B30.92).
 *
 * Against an AFV (`FireDeclaration.vsVehicle`, predesignated, A23.5): the Position DR (C7.346) with +2 Thrown and +1 in the
 * AFPh, its facing by the hexside thrown through (the rear from the same hex, D3.2); ≤ 8 the To Kill DR, 9-11 a new DR on
 * its Vulnerable PRC, ≥ 12 an Area Fire attack on the other unarmored units in its Location (by a new DR, the +2 having
 * gone to the Position DR). Every other unit in the AFV's Location is immune below 12 (Q&A [K33] to A23.5 & C7.346), and the
 * Thrower's Location is attacked whatever the Position DR (the same Q&A) unless the DC proved a dud. A plain throw into an
 * AFV's Location makes no Position DR: the AFV and a non-vulnerable PRC are unaffected, a CE crew is attacked as any unit
 * (Q&A [K33] to A8.1, A8.2 & A23.6).
 *
 * From a vehicle, or by Cavalry:
 * - Throwers aboard: "LMG, PIAT, and Thrown DC are the only SW which can be fired by Passengers" (D6.1); sidecar Riders "LMG/
 *   Thrown DC" (D15.6, never while it moves); other Riders none (D6.22). Their status and their vehicle's are those of their
 *   other fire (`prc.fireRefusal`: a BU armored halftrack's Passengers, D6.61; D2.4; D.3). They Throw from their vehicle's
 *   Location. Mounted Cavalry Throws a DC too (A13.4 "Cavalry cannot use SW [EXC: MOL (22.6); Thrown DC (23.6)]").
 * - "+3 if Thrown from a non-stopped/Motion vehicle or by Cavalry" in the target Location (vs an AFV, on the Position DR),
 *   "+4 ... non-stopped/Motion vehicle/Cavalry" in the Thrower's (A23.6; D2.42 "[EXC: Thrown DC use +3 DRM instead]").
 * - "A DC Thrown from an AFV does not affect it, but does attack any Vulnerable PRC of that AFV" (A23.6): the Thrower's
 *   Location attack leaves that AFV out and makes a General Collateral Attack on its Vulnerable PRC (D.8B, the thrower among
 *   them if Vulnerable). A non-AFV (a truck) is attacked in it as any unit, its PRC with it.
 * Not here: the cliff case of A23.6 (no cliff hexside in any board's data); a wall/hedge hexside's TEM on both Locations
 * (B9.3: no such hexside in any board's data); predesignating an AFV the thrower cannot see (a 5/8" "?"); a vehicle in Bypass
 * (A23.61's EXC answers through `dc.bypassSameLocation`, false until vehicles may Bypass).
 */

/** A Thrown DC declared (ASLRB A23.6): before its DR. `throwerAttack`: whether the Thrower's Location will be attacked. */
export const DC_THROW_EVENT = 'asl.dc.throw';
export interface DcThrowEvent {
  thrower: PieceId;
  dc: PieceId;
  target: LocId;
  from: LocId;
  mode: FireMode;
  /** The X# it malfunctions on (A23.4, A23.2). */
  x: number;
  /** The AFV it is Thrown at (A23.5), if predesignated. */
  vehicle?: PieceId;
  /** +1 to each DR (or the Position DR), Thrown in the AFPh not as Opportunity Fire (A23.62). */
  afph: boolean;
  throwerAttack: boolean;
  /** Why the Thrower's Location is not attacked (A23.6 EXC: from two or more levels above). */
  throwerSpared?: string;
  /** Thrown from a non-stopped/Motion vehicle or by Cavalry (A23.6): +3 at the target, +4 at the Thrower's Location. */
  moving?: true;
}
/** A Thrown DC that malfunctioned: removed without detonating (ASLRB A23.4); `dr` the DR that did it. */
export const DC_MALFUNCTION_EVENT = 'asl.dc.malfunction';
export interface DcMalfunctionEvent {
  dc: PieceId;
  thrower: PieceId;
  target: LocId;
  dr: [number, number];
  x: number;
  /** What the DR was: the target Location's IFT DR, a To Kill DR, or the IFT DR a Position DR called for. */
  on: 'ift' | 'toKill' | 'position';
}

/** The Thrown DC's DRM (ASLRB A23.6, A23.62), as `fire.drm` contributions on its two attacks. */
const THROWN_TARGET = 'asl.dcThrown.target';
const THROWN_THROWER = 'asl.dcThrown.thrower';
const THROWN_AFPH = 'asl.dcThrown.afph';

const holderOf = (env: QueryEnv, w: PieceId): PieceId | undefined => {
  const l = env.state.pieces[w]?.loc;
  return l?.kind === 'held' ? l.by : undefined;
};
const kindOf = (env: QueryEnv, p: Piece): 'squad' | 'hs' | 'crew' | 'smc' | null => (smc(env, p) ? 'smc' : ((mmc(env, p)?.kind as 'squad' | 'hs' | 'crew' | undefined) ?? null));

/** The X# a DC Thrown by `thrower` malfunctions on (ASLRB A23.4; A23.2: the captured SW penalty for non-elite users; A21.11). */
export function dcThrownX(env: QueryEnv, dc: PieceId, thrower: PieceId): number {
  const base = env.query('sw.breakdown', { sw: dc, user: thrower }, sw(env, pieceOf(env, dc))?.x ?? 12) ?? 12;
  return base - dcUserXPenalty(env, dc, thrower);
}

/** Whether a DC Thrown in this mode by `thrower` takes the AFPh's +1 (ASLRB A23.62: not as Opportunity Fire). */
export const dcThrownAfph = (env: QueryEnv, mode: FireMode, thrower: PieceId, dc: PieceId): boolean =>
  mode === 'advancing' && !opportunityFirer(env, thrower) && !opportunityFirer(env, dc);

/** Whether a DC Thrown by `thrower` is Thrown from a non-stopped/Motion vehicle or by Cavalry: +3/+4 for +2/+3 (A23.6). */
export function dcThrownFromMoving(env: QueryEnv, thrower: PieceId | undefined): boolean {
  const p = thrower !== undefined ? env.state.pieces[thrower] : undefined;
  if (!p) return false;
  if (isCavalry(env, p.id)) return true;
  const v = prcVehicleOf(env, p);
  return !!v && (inMotion(v) || nonStopped(env, v));
}

/** The AFV a DC is Thrown from (its thrower a Passenger or Rider of it), whose Vulnerable PRC alone its Thrower's Location attack reaches (A23.6). */
const thrownFromAfv = (env: QueryEnv, thrower: PieceId): Piece | null => {
  const v = prcVehicleOf(env, env.state.pieces[thrower]);
  return v && !vehicle(env, v)?.unarmored ? v : null;
};

/** Whether the Thrower's Location is spared: the DC is Thrown from two or more levels above its target (ASLRB A23.6 EXC). */
export const throwerSpared = (env: QueryEnv, from: LocId, target: LocId): boolean => heightOf(env, from) - heightOf(env, target) >= 2;

/**
 * Why `unit` may not Throw a DC in this mode, whatever the target, or null (ASLRB A23.6, A23.63, A7.35, A7.8, A20.5,
 * A20.551, A22.3): for the declaration and for the thrower choice shown to a player.
 */
export function dcThrowerIllegal(env: QueryEnv, unit: PieceId, mode: FireMode, side: SideId, dc?: PieceId): string | null {
  const p = env.state.pieces[unit];
  if (!p || p.side !== side) return `${unit} is not yours`;
  if (p.loc.kind !== 'hex' && !(p.loc.kind === 'aboard' && prcVehicleOf(env, p))) return `${unit} is not on the map`;
  if (isVehicleDef(defOf(env, p)) || !kindOf(env, p)) return 'Only Personnel may Throw a DC (ASLRB A23.6)';
  // Aboard a vehicle: a Passenger, or a sidecar's Rider, as its other fire allows (D6.1, D6.22, D15.6, D6.61).
  if (p.loc.kind === 'aboard') {
    const dcId = dc ?? swHeldBy(env.state, unit).find((w) => isDc(env, w.id))?.id;
    const aboard = prcFireRefusal(env, unit, mode, dcId, { anyTarget: true });
    if (aboard) return aboard;
  }
  if (isPrisoner(p)) return 'A prisoner may use no SW (ASLRB A20.5)';
  if (isUnarmedDef(env, p)) return 'An Unarmed unit may use no SW (ASLRB A20.551)';
  if (isBroken(p) && p.tags['berserk'] !== true) return `${unit} is not in Good Order: only an unpinned, Good Order (or berserk) unit may Throw a DC (ASLRB A23.6)`;
  if (isPinned(p)) return 'A pinned unit may not Throw a DC (ASLRB A23.6, A7.8)';
  if (inMelee(env, locOf(env.state, p))) return `${unit} is in Melee`;
  const m = fireMarker(p);
  // A23.63 first: a DEFENDING unit marked First Fire may throw none, whatever mode its other weapons would give.
  if ((mode === 'first' || mode === 'subsequentFirst' || mode === 'fpf' || mode === 'final') && m === 'first') return 'A unit marked First Fire may not Throw a DC (ASLRB A23.63)';
  if (mode === 'subsequentFirst' || mode === 'fpf') return 'A DC may not be Thrown in Subsequent First Fire or FPF (ASLRB A23.63, A8.3)';
  if (mode === 'bounding') return 'The ATTACKER may not Throw a DC in its MPh (ASLRB A23.6)';
  if (mode === 'final' && m === 'final') return `${unit} is marked Final Fire`;
  if (mode === 'first' && m) return `${unit} is already marked ${m === 'final' ? 'Final' : m} Fire`;
  if (mode === 'prep' && m === 'opp') return `${unit} is designated for Opportunity Fire: it fires in the AFPh, not the PFPh (ASLRB A7.25)`;
  const kind = kindOf(env, p)!;
  // A squad may Throw in a phase it fires its own FP (A23.2); a HS, crew or SMC that did may then use no weapon (A7.352).
  if (mode === 'prep' && m && (kind !== 'squad' || m !== 'prep')) return `${unit} has already fired this Player Turn`;
  if (mode === 'advancing' && m && m !== 'opp' && (kind !== 'squad' || m !== 'adv')) return `${unit} has already fired this Player Turn`;
  const used = (p.tags[T.ftDcUsed] as PieceId | undefined) ?? null;
  if (used !== null) return `${unit} already used ${used} this Player Turn: a unit may use only one FT/DC in a Player Turn (ASLRB A22.3)`;
  if (p.tags[MOL_USED] === true) return `${unit} made a MOL Check this phase and may use no other SW (ASLRB A22.611, A7.353)`;
  const swUses = swFiredEarlier(env, unit, []) + ((p.tags[T.swDestroyed] as number | undefined) ?? 0) + (p.tags[T.mgHelped] === true ? 1 : 0) + (p.tags['heroSw'] === true ? 1 : 0);
  if (kind === 'smc') {
    if (swUses > 0) return 'A SMC may use only one SW per phase (ASLRB A7.35)';
    const bar = leaderSwBar(env, p, mode);
    if (bar) return bar;
  } else if (kind === 'squad') {
    if (swUses >= 2) return 'A squad may use at most two SW per phase (ASLRB A7.351)';
  } else {
    const who = kind === 'hs' ? 'half-squad' : 'crew';
    if (swUses > 0) return `A ${who} may use only one weapon per phase (ASLRB A7.352)`;
    if (p.tags[T.ownFpForfeit] === true || (firedOwnFpThisPhase(env, unit) && mode !== 'final')) return `A ${who} that fired its own FP may not then use a weapon (ASLRB A7.352)`;
  }
  return null;
}

/**
 * The downward Throws of A23.6 beyond ADJACENT: from an upper-level building Location to the ground-level Location of an
 * adjacent hex, or to the ground level of its own hex if not an Interior Building hex (B23.32's term; the levels between
 * are not attacked, Q&A [Probst] to A23.6).
 */
function thrownDown(env: QueryEnv, from: LocId, target: LocId): boolean {
  const f = parseLoc(from);
  const t = parseLoc(target);
  if (f.level < 1 || f.sub || t.level !== 0 || t.sub) return false;
  if (f.hex === t.hex) return !interiorBuildingHex(env, f.hex);
  return statics(env).map.distance(f.hex, t.hex) === 1;
}

/**
 * Why a DC may not be Thrown from `from` into `target`, or null (ASLRB A23.6, A23.61, B30.31): `bypassVehicle`, an enemy
 * vehicle in Bypass of the thrower's own Location it is Thrown at (A23.61 EXC).
 */
export function dcThrowTargetIllegal(env: QueryEnv, from: LocId, target: LocId, bypassVehicle = false): string | null {
  if (target === from) return bypassVehicle ? null : 'A DC may not be Thrown into the Location of the unit possessing it (ASLRB A23.61)';
  if (heightOf(env, target) - heightOf(env, from) >= 1) return 'A DC cannot be Thrown up to a higher elevation (ASLRB A23.6)';
  if (isPillboxLoc(from) && hexOfLoc(target) !== hexOfLoc(from)) return 'A DC cannot be Thrown from inside a pillbox into an adjacent hex (ASLRB B30.31)';
  if (!adjacentFor(env, from, target, 'dc') && !thrownDown(env, from, target)) {
    return 'A DC is Thrown into an ADJACENT Location, or down to the ground level of an adjacent hex or of its own non-Interior Building hex (ASLRB A23.6)';
  }
  if (!firerLos(env, from, { target }).clear) return 'A DC is Thrown only into a Location in its LOS (ASLRB A23.6)';
  return null;
}

/** Why a Thrown DC declaration may not be made, or null: its whole legality (ASLRB A23.1, A23.5, A23.6, A23.61, A23.63). */
export function dcThrowIllegal(env: QueryEnv, decl: FireDeclaration, mode: FireMode, side: SideId): string | null {
  const thrower = decl.dcThrow!;
  if (decl.units.length || decl.sw.length !== 1) return 'A Thrown DC attacks alone: no other FP may combine with it (ASLRB A23.1)';
  const dcId = decl.sw[0]!;
  const dc = env.state.pieces[dcId];
  if (!dc || !isDc(env, dcId) || holderOf(env, dcId) !== thrower) return `${thrower} possesses no such DC`;
  if (dc.side !== side) return `${dcId} is not yours`;
  if (decl.mol !== undefined || decl.spray !== undefined || decl.fireLane?.length || decl.snap || Object.keys(decl.mgHelpers ?? {}).length) return 'A Thrown DC is one attack of its own (ASLRB A23.1)';
  if ((decl.directors ?? []).length || decl.director !== undefined) return 'Leadership does not modify a DC attack (ASLRB A23.1)';
  const why = dcThrowerIllegal(env, thrower, mode, side, dcId);
  if (why) return why;
  const from = locOf(env.state, pieceOf(env, thrower))!;
  let bypass = false;
  if (decl.vsVehicle !== undefined) {
    const v = env.state.pieces[decl.vsVehicle];
    // Only an AFV the thrower's side sees is named (A23.5 "predesignated"); any other id names nothing, so no secret is told.
    const vLoc = v ? locOf(env.state, v) : null;
    // A non-burning wreck of either side may be named too (D10.1, `fire.wreckTarget`).
    if (!v || vLoc !== decl.target || !isVehicleDef(defOf(env, v)) || !isVisibleTo(env, v, side) || (isWreck(v) ? !env.query('fire.wreckTarget', { piece: v.id }, false) : v.side === side)) return 'The predesignated vehicle is not in the target Location';
    if (vehicle(env, v)?.unarmored) return 'Only an AFV is predesignated as a DC\'s target (ASLRB A23.5): Throw the DC at the Location';
    bypass = decl.target === from && env.query('dc.bypassSameLocation', { vehicle: v.id, loc: from }, false);
    // D7.22: Thrown at the vehicle in the thrower's own Location as Non-CC Reaction Fire against its Overrun.
    if (decl.target === from && !bypass) {
      const o = reactionOvr(env);
      if (o && o.vehicle === v.id && o.loc === from) return null;
    }
  }
  return dcThrowTargetIllegal(env, from, decl.target, bypass);
}

/** The hex a DC holder would Throw from: its own on the map, or its vehicle's when aboard (a Passenger or Rider); else null. */
function throwerHex(env: QueryEnv, p: Piece): string | null {
  if (p.loc.kind === 'hex') return p.loc.hex;
  if (p.loc.kind !== 'aboard' || !prcVehicleOf(env, p)) return null;
  const loc = locOf(env.state, p);
  return loc ? hexOfLoc(loc) : null;
}

/**
 * The Throws the units of `stack` could make at `target` (ASLRB A23.6, A23.5): each DC a Personnel unit of it possesses
 * within a hex of the target, at the Location and predesignating each AFV there `side` sees. Unchecked: the caller validates
 * each (`simpleDeclarations`), so the lists of legal attacks and the Defensive First Fire offer count a DC holder that has
 * no FP of its own.
 */
export function dcThrowDeclarations(env: QueryEnv, stack: PieceId[], target: LocId, side: SideId): FireDeclaration[] {
  const map = statics(env).map;
  const out: FireDeclaration[] = [];
  let afvs: PieceId[] | null = null;
  for (const id of [...stack].sort()) {
    const p = env.state.pieces[id];
    const at = p && p.side === side && kindOf(env, p) ? throwerHex(env, p) : null;
    if (!p || !at || map.distance(at, hexOfLoc(target)) > 1) continue;
    for (const w of swHeldBy(env.state, p.id).filter((s) => isDc(env, s.id)).sort((a, b) => (a.id < b.id ? -1 : 1))) {
      afvs ??= [
        ...unitsAt(env, target).filter((v) => v.side !== side && isVehicleDef(defOf(env, v)) && !isWreck(v) && !vehicle(env, v)?.unarmored && isVisibleTo(env, v, side)),
        // A non-burning wreck there, of either side (D10.1).
        ...vehiclesAt(env, target).filter((v) => isWreck(v) && !vehicle(env, v)?.unarmored && env.query('fire.wreckTarget', { piece: v.id }, false)),
      ]
        .map((v) => v.id)
        .sort();
      out.push({ units: [], sw: [w.id], target, dcThrow: p.id }, ...afvs.map((v) => ({ units: [], sw: [w.id], target, dcThrow: p.id, vsVehicle: v })));
    }
  }
  return out;
}

/** One unit's place in the choice of who Throws a DC (handles on the map), with its X# or the engine's reason it cannot. */
export interface DcThrowerChoice {
  unit: PieceId;
  dc: PieceId;
  /** The declaration made if this unit throws this DC. */
  decl: FireDeclaration;
  /** The X# the DC malfunctions on in its hands (ASLRB A23.4, A23.2). */
  x: number;
  /** Why it cannot Throw it here and now, or null. */
  why: string | null;
}

/**
 * Who of `side` may Throw a DC at `target` (ASLRB A23.6), predesignating `vehicle` if given (A23.5): every DC its units on
 * the map possess within a hex of the target, each with its declaration, its X# and the engine's refusal (judged as the
 * declaration is, with `moving` the moving units in Defensive First Fire). Nothing in it depends on what a "?" hides.
 */
export function dcThrowerChoices(env: QueryEnv, target: LocId, mode: FireMode, side: SideId, opts: { vehicle?: PieceId; moving?: PieceId[] } = {}): DcThrowerChoice[] {
  const map = statics(env).map;
  const out: DcThrowerChoice[] = [];
  for (const p of Object.values(env.state.pieces).sort((a, b) => (a.id < b.id ? -1 : 1))) {
    const at = p.side === side && kindOf(env, p) ? throwerHex(env, p) : null;
    if (!at || map.distance(at, hexOfLoc(target)) > 1) continue;
    for (const w of swHeldBy(env.state, p.id).filter((s) => isDc(env, s.id)).sort((a, b) => (a.id < b.id ? -1 : 1))) {
      const decl: FireDeclaration = { units: [], sw: [w.id], target, dcThrow: p.id, ...(opts.vehicle !== undefined ? { vsVehicle: opts.vehicle } : {}) };
      const why = env.query('fire.illegal', { decl, mode, side, ...(opts.moving ? { moving: opts.moving } : {}) }, null);
      out.push({ unit: p.id, dc: w.id, decl, x: dcThrownX(env, w.id, p.id), why });
    }
  }
  return out;
}

/**
 * A unit has used a DC (Thrown, or a Set DC's detonation NTC): a SW use, its one FT/DC of the Player Turn (A7.35, A22.3,
 * A23.2, A7.352; Q&A [K33-ML] to A23.2 & A23.7: the NTC is a SW use, pass or fail, "it might as well be marked").
 */
export function markDcUser(ctx: Ctx, thrower: PieceId, dc: PieceId, mode: FireMode) {
  const p = ctx.state.pieces[thrower];
  if (!p || p.loc.kind === 'eliminated') return;
  const marker = mode === 'prep' ? 'prep' : mode === 'advancing' ? afphMarker(ctx, thrower) : mode === 'first' ? 'first' : 'final';
  const kind = kindOf(ctx, p);
  setTags(ctx, thrower, {
    // A squad keeps its own FP for the phase (A23.2), marked as any unit that fired only a SW (SK1 3.2.2); a HS, crew or
    // SMC has used its one weapon and wears the marker now (A7.352, A7.35).
    ...(kind !== 'squad' ? { [T.fire]: marker } : {}),
    ...(p.tags[T.firedSw] !== true ? { [T.firedSw]: true, [T.firedSwAs]: marker } : {}),
    [T.ftDcUsed]: dc,
    ...(kind === 'hs' || kind === 'crew' ? { [T.ownFpForfeit]: true } : {}),
  });
}

/** The attack event of one of a Thrown DC's attacks (`sk1.fire.attack`, with `dcThrown` so the log tells which). */
function emitAttack(ctx: Ctx, attack: FireAttackCtx, mode: FireMode, fp: number, column: number | null, dice: [number, number], drmRes: QueryResult<number>, label: string, area?: { targets: PieceId[]; fp: number; column: number | null }) {
  const t = attack.dcThrown!;
  ctx.emit('sk1.fire.attack', {
    attack: { mode, target: attack.target, parts: [t.dc], dcThrown: { thrower: t.thrower, loc: t.loc } },
    from: [locOf(ctx.state, pieceOf(ctx, t.thrower)) ?? attack.target],
    fp,
    column,
    dr: dice,
    drm: drmRes.value,
    cowered: false,
    fpExplain: [{ id: 'asl.dcThrown.fp', label }],
    ...(area && area.targets.length ? { area: { ...area, fpExplain: [{ id: 'sk4.fp.vs-concealed', label: '½ Area Fire (concealed target)' }] } } : {}),
    explain: drmNotes(drmRes),
  });
}

/** The units of a Location a Thrown DC's attack is on (Q&A [Probst] to A23.1 & A23.6; A8.1). */
function targetsOf(env: QueryEnv, loc: LocId, side: SideId, where: 'target' | 'thrower', moving?: PieceId[]): PieceId[] {
  if (where === 'thrower') return unitsAt(env, loc).map((p) => p.id).sort();
  if (moving) return moving.filter((id) => env.state.pieces[id] && env.state.pieces[id]!.tags['wreck'] !== true).sort();
  return fireTargetsAt(env, loc, side, true).map((p) => p.id).sort();
}

interface LocAttack {
  attack: FireAttackCtx;
  column: number | null;
  drmRes: QueryResult<number>;
  /** The DC failed to detonate on this DR (A23.4): no attack, no Residual FP. */
  dud: boolean;
}

/**
 * One IFT attack of the Thrown DC on a Location: its DR, the X# when `malfunctions` (the target's DR only, A23.4), the
 * Area Fire halving against units concealed now (A23.1), the rubble check and the effects on the Location (target only),
 * the results. Its FP is the DC's 30, or 15 for the Area Fire of a Position DR of 12 or more (`dcThrown.area`, C7.346).
 */
function iftAttack(ctx: Ctx, attack: FireAttackCtx, mode: FireMode, x: number, malfunctions: boolean, rollLabel: string, results: Record<PieceId, IftResult>): LocAttack & { dice: [number, number] } {
  const t = attack.dcThrown!;
  const area = !!t.area;
  const a = attack;
  const fp = attackFp(ctx, a);
  const column = iftColumn(ctx, fp);
  // A broken unit is DM if the attack could inflict a NMC (A10.62), before the DR.
  const fullDrm = ctx.explain('fire.drm', { attack: a }, 0);
  const desperate = column !== null && couldInflictNmc(ctx, fp, fullDrm.value, 0) ? a.targets.filter((u) => ctx.state.pieces[u] && isBroken(pieceOf(ctx, u)) && !hasDm(pieceOf(ctx, u))) : [];
  for (const u of desperate) setTags(ctx, u, { [T.dm]: true });
  const roll = ctx.roll(rollLabel);
  // The thrower's side makes the DR: an IFT DR for a Sniper (A14.1).
  noteOriginalDr(ctx, roll, 'IFT', attack.side);
  const dice = roll.dice as [number, number];
  const dud = malfunctions && roll.total >= x;
  if (dud) {
    ctx.emit(DC_MALFUNCTION_EVENT, { dc: t.dc, thrower: t.thrower, target: attack.target, dr: dice, x, on: area ? 'position' : 'ift' } satisfies DcMalfunctionEvent);
    ctx.proc<AttackResolvedFn>(FP.attackResolved)(ctx, { target: attack.target, by: 'dc', result: null, malfunctioned: true, originalDr: roll.total, side: attack.side, dc: { form: 'thrown', loc: t.loc } });
    return { attack: a, column: null, drmRes: fullDrm, dud: true, dice };
  }
  const drmRes = discloseDrm(ctx, a, column, roll.total, fullDrm);
  const drm = drmRes.value;
  const areaFound = column === null ? [] : ctx.query('fire.areaTargets', { attack: a }, [] as PieceId[]);
  const areaShown = areaFound.length ? ctx.query('fire.areaShown', { attack: a, targets: areaFound }, areaFound) : [];
  const areaFp = areaShown.length ? attackFp(ctx, { ...a, vsConcealed: true }) : 0;
  const label = area ? `DC 30 FP, ½ Area Fire on a Position DR of 12 or more: ${fp} FP (ASLRB C7.346)` : `Thrown DC ${fp} FP (ASLRB A23.6)`;
  emitAttack(ctx, a, mode, fp, column, dice, drmRes, label, areaShown.length ? { targets: areaShown, fp: areaFp, column: iftColumn(ctx, areaFp) } : undefined);
  if (desperate.length) ctx.emit('sk1.fire.dm', { units: desperate });
  // Rubble only in the target Location (Q&A [K33] to A23.41, A23.6 & B24.11), judged on the Original DR (B24.11).
  const rubbled = column !== null && t.loc === 'target' && ctx.proc<BeforeApplyFn>(FP.beforeApply)(ctx, { target: attack.target, by: 'dc', column, originalDr: roll.total, side: attack.side });
  if (column !== null && !rubbled && a.targets.length) {
    ctx.proc<ApplyResultFn>(FP.applyResult)(ctx, a, column, roll.total + drm, results);
    ctx.proc<FlushFn>(MP.flushLeaderLoss)(ctx);
  }
  const ift = statics(ctx).tables.ift;
  ctx.proc<AttackResolvedFn>(FP.attackResolved)(ctx, {
    target: attack.target,
    by: 'dc',
    result: column === null ? null : ift(column, roll.total + drm).kind,
    malfunctioned: false,
    originalResult: column === null ? null : ift(column, roll.total).kind,
    originalDr: roll.total,
    from: hexOfLoc(locOf(ctx.state, pieceOf(ctx, t.thrower)) ?? attack.target),
    side: attack.side,
    ...(rubbled ? { rubbled: true } : {}),
    dc: { form: 'thrown', loc: t.loc },
  });
  return { attack: a, column, drmRes, dud: false, dice };
}

/** The attack ctx of one of the Thrown DC's attacks: the DC alone, no Hindrance (A23.1), on `loc`'s units. */
function thrownAttack(ctx: Ctx, decl: FireDeclaration, mode: FireMode, side: SideId, loc: LocId, where: 'target' | 'thrower', afph: boolean, opts: Parameters<ResolveFireFn>[3]): FireAttackCtx {
  const base = buildAttack(ctx, { units: [], sw: decl.sw, target: loc }, mode, side, where === 'target' ? opts?.moving : undefined, where === 'target' ? opts?.movingInfo : undefined);
  const { targetHindrance: _th, directors: _d, ...rest } = base;
  return { ...rest, hindrance: 0, targets: targetsOf(ctx, loc, side, where, where === 'target' ? opts?.moving : undefined), dcThrown: { dc: decl.sw[0]!, thrower: decl.dcThrow!, loc: where, afph } };
}

/**
 * The Position DR of a DC Thrown at an AFV (ASLRB A23.5, C7.346): the ASLSK chart's terms (as `sk3/infantryVsAfv.ts`'s
 * Placed DC) and the full ASL ones (`dc.position.drm`, with the Thrown +2 and the AFPh +1), then its result. Returns what
 * the Thrower's Location attack and the Residual FP need: whether the DC proved a dud and the FP it attacked with.
 */
function positionDr(ctx: Ctx, decl: FireDeclaration, mode: FireMode, side: SideId, afph: boolean, x: number, opts: Parameters<ResolveFireFn>[3], results: Record<PieceId, IftResult>): { dud: boolean; residual: LocAttack | null; dice: [number, number] } {
  const thrower = decl.dcThrow!;
  const dcId = decl.sw[0]!;
  const v = pieceOf(ctx, decl.vsVehicle!);
  const d = vehicle(ctx, v)!;
  const map = statics(ctx).map;
  const from = locOf(ctx.state, pieceOf(ctx, thrower))!;
  const vHex = hexOfLoc(decl.target);
  const fromHex = hexOfLoc(from);
  const same = vHex === fromHex;
  // "If Thrown ... from within the same hex, the Target Facing is Rear; otherwise it is the hexside through which it was
  // Thrown" (A23.5, D3.2).
  const facing: Facing = same ? 'rear' : ctx.query('vehicle.hitFacing', { vehicle: v.id, from: fromHex, location: 'hull' }, facingOf(map.hex(vHex)!.cube, (v.tags['vca'] as number | undefined) ?? 0, map.hex(fromHex)!.cube, d.af.hull));
  const explain: { id: string; label?: string }[] = [];
  let drm = 0;
  const add = (id: string, label: string, n: number) => {
    drm += n;
    explain.push({ id, label });
  };
  if (inMotion(v)) add('sk3.dc.motion', '+2 Motion AFV', 2);
  if (isCx(pieceOf(ctx, thrower))) add('sk3.dc.cx', '+1 CX thrower', 1);
  if (isCe(v)) add('sk3.dc.ce', '+1 target AFV is CE', 1);
  if (facing === 'front') add('sk3.dc.front', '+1 Thrown through the hull front', 1);
  if (facing === 'rear') add('sk3.dc.rear', '-1 Thrown through the hull rear', -1);
  if (isImmobile(v)) add('sk3.dc.immobile', '-2 immobile AFV', -2);
  const moving = opts?.moving?.includes(v.id) ?? false;
  const sameHexBypass = same && ctx.query('dc.bypassSameLocation', { vehicle: v.id, loc: decl.target }, false);
  const more = ctx.explain('dc.position.drm', { dc: dcId, vehicle: v.id, from, facing, moving, sameHexBypass, thrown: true, afph }, 0);
  drm += more.value;
  explain.push(...drmNotes(more));
  const roll = ctx.roll(`DC Position DR vs ${v.id} (Thrown)`);
  const final = roll.total + drm;
  const kind = final <= 8 ? 'armor' : final <= 11 ? 'crew' : 'area';
  const aerial = kind === 'armor' ? ctx.query('dc.position.aerialAf', { vehicle: v.id, final }, null) : null;
  ctx.emit('sk3.dcPlacement', { dc: dcId, vehicle: v.id, dr: roll.dice as [number, number], drm, explain, final, result: kind, ...(aerial !== null ? { aerialAf: aerial } : {}), thrown: true, thrower });
  // The target Location's attack as Residual FP sees it: the 30 FP of the DC (15 as Area Fire), its +2 counting (Q&A [K33] to
  // A8.1, A8.2 & A23.6: "12 reduced at least 2 columns").
  const residualAttack = thrownAttack(ctx, decl, mode, side, decl.target, 'target', afph, opts);
  if (kind === 'area') {
    // ≥ 12: no effect on the AFV or its PRC; the other unarmored units in its Location by an Area Fire attack (C7.346). Its
    // +2 went to the Position DR "instead" (A23.6 EXC), so this new DR has only the Location's own DRM.
    const halved: FireAttackCtx = { ...residualAttack, dcThrown: { ...residualAttack.dcThrown!, area: true } };
    const others: FireAttackCtx = { ...halved, targets: halved.targets.filter((u) => !isVehicleDef(defOf(ctx, pieceOf(ctx, u)))), dcThrown: { ...halved.dcThrown!, position: true } };
    const r = iftAttack(ctx, others, mode, x, true, `DC attack on ${decl.target}: Area Fire (Position DR ${final})`, results);
    // Its Residual FP is the 12 column's, lowered for the Thrown +2 all the same ("6 reduced at least 2 columns", the Q&A).
    return { dud: r.dud, residual: r.dud ? null : { attack: halved, column: iftColumn(ctx, attackFp(ctx, halved)), drmRes: ctx.explain('fire.drm', { attack: halved }, 0), dud: false }, dice: roll.dice as [number, number] };
  }
  if (kind === 'armor') {
    const [white, colored] = roll.dice as [number, number];
    const location = hitLocation(white, colored);
    const af = aerial ?? (location === 'turret' ? d.af.turret[facing] : d.af.hull[facing]);
    const modifiedTk = DC_TK + (facing === 'rear' ? 1 : 0);
    const finalTk = modifiedTk - af;
    const tkRoll = ctx.roll(`DC To Kill ${v.id} (${location} ${facing}, Final TK ${finalTk})`);
    const dr = tkRoll.total;
    const result = dr === 12 ? 'dud' : dr < finalTk ? 'kill' : dr === finalTk || dr === finalTk + 1 ? (location === 'hull' ? 'immobilized' : 'shock') : 'none';
    ctx.emit('sk3.toKill', { weapon: dcId, target: v.id, ammo: 'DC', ch: false, location, facing, af, tk: DC_TK, modifiedTk, finalTk, dr: tkRoll.dice as [number, number], result, thrown: true });
    const by = `Thrown DC (${location} ${facing}, TK ${finalTk}, DR ${dr})`;
    if (result === 'kill')
      applyVehicleEffect(ctx, v.id, 'wreck', by, {
        repeat: (c, afv, extra) => dcRepeatOnAfv(c, { dc: dcId, from: fromHex, fromLoc: from, sameHex: same, posDice: roll.dice as [number, number], firerDrm: isCx(pieceOf(ctx, thrower)) ? 1 : 0, tkDice: tkRoll.dice as [number, number], thrown: true, afph }, afv, extra),
      });
    else if (result === 'immobilized') applyVehicleEffect(ctx, v.id, 'immobilized', by);
    else if (result === 'shock') applyVehicleEffect(ctx, v.id, 'shock', by);
    if (result === 'dud') ctx.emit(DC_MALFUNCTION_EVENT, { dc: dcId, thrower, target: decl.target, dr: tkRoll.dice as [number, number], x: 12, on: 'toKill' } satisfies DcMalfunctionEvent);
    // The Specific Collateral Attack on its Vulnerable PRC with the To Kill DR (D.8A; D.8 table notes 6, 7).
    const prcColumn = iftColumn(ctx, sw(ctx, pieceOf(ctx, dcId))?.fp ?? 0);
    if (result !== 'kill' && result !== 'dud' && prcColumn !== null) prcCollateral(ctx, { vehicle: v.id, column: prcColumn, originalDr: dr, kind: 'specific', reason: 'Specific Collateral Attack (Thrown DC, ASLRB D.8A)', out: results });
    return { dud: result === 'dud', residual: result === 'dud' ? null : { attack: residualAttack, column: iftColumn(ctx, attackFp(ctx, residualAttack)), drmRes: ctx.explain('fire.drm', { attack: residualAttack }, 0), dud: false }, dice: roll.dice as [number, number] };
  }
  // 9-11: a Specific Collateral Attack on the Vulnerable PRC by a new DR, on the DC's 30 FP with the CE DRM only (C7.346);
  // made against a Buttoned Up AFV too, though it can affect nothing, for its Residual FP (Q&A [K33] to A8.1, A8.2 & A23.6).
  const def = sw(ctx, pieceOf(ctx, dcId))!;
  const column = iftColumn(ctx, def.fp);
  const crewRoll = ctx.roll(`DC attack on the crew of ${v.id} (Thrown)`);
  noteOriginalDr(ctx, crewRoll, 'IFT', side);
  if (crewRoll.total >= x) {
    ctx.emit(DC_MALFUNCTION_EVENT, { dc: dcId, thrower, target: decl.target, dr: crewRoll.dice as [number, number], x, on: 'position' } satisfies DcMalfunctionEvent);
    return { dud: true, residual: null, dice: roll.dice as [number, number] };
  }
  const ce = isCe(v);
  // The CE DRM of the Target Facing the DC was Thrown through (D5.31).
  const ceDrm = ceDrmOf(ctx, v.id, { facing, from: fromHex });
  const res: IftResult = column === null || !ce ? { kind: 'none' } : statics(ctx).tables.ift(column, crewRoll.total + ceDrm);
  ctx.emit('sk1.fire.attack', {
    attack: { mode, target: decl.target, parts: [dcId], dcThrown: { thrower, loc: 'target' } },
    fp: def.fp,
    column,
    dr: crewRoll.dice as [number, number],
    drm: ce ? ceDrm : 0,
    cowered: false,
    explain: [{ id: 'sk3.dc.crew', label: ce ? `DC ${def.fp} FP on the CE crew` : 'Buttoned Up: no Vulnerable PRC to affect (ASLRB C7.346)' }, ...(ce ? [{ id: 'sk3.ce', label: `+${ceDrm} Crew Exposed` }] : [])],
  });
  if (ce) {
    ctx.emit('sk1.fire.result', { unit: v.id, result: res, finalDr: crewRoll.total + ceDrm });
    results[v.id] = res;
  }
  // Its Passengers and Riders, with the same new DR (D.8A), before the crew's result: the crew's Stun or Recall from this
  // attack does not take it from them (D.8).
  if (column !== null) prcCollateral(ctx, { vehicle: v.id, column, originalDr: crewRoll.total, kind: 'specific', reason: 'Specific Collateral Attack (Thrown DC, ASLRB D.8A)', out: results });
  if (ce) crewTakesResult(ctx, v.id, res, 'Thrown DC on the CE crew');
  return { dud: false, residual: { attack: residualAttack, column: iftColumn(ctx, attackFp(ctx, residualAttack)), drmRes: ctx.explain('fire.drm', { attack: residualAttack }, 0), dud: false }, dice: roll.dice as [number, number] };
}

/** A Thrown DC's resolution (ASLRB A23.6): the target Location (or the AFV's Position DR), then the Thrower's Location. */
export function resolveThrownDc(ctx: Ctx, decl: FireDeclaration, mode: FireMode, opts?: Parameters<ResolveFireFn>[3]): FireOutcome {
  const thrower = decl.dcThrow!;
  const dcId = decl.sw[0]!;
  const side = pieceOf(ctx, thrower).side;
  const from = locOf(ctx.state, pieceOf(ctx, thrower))!;
  const x = dcThrownX(ctx, dcId, thrower);
  const afph = dcThrownAfph(ctx, mode, thrower, dcId);
  const spared = throwerSpared(ctx, from, decl.target);
  ctx.emit(DC_THROW_EVENT, {
    thrower,
    dc: dcId,
    target: decl.target,
    from,
    mode,
    x,
    ...(decl.vsVehicle !== undefined ? { vehicle: decl.vsVehicle } : {}),
    afph,
    throwerAttack: !spared,
    ...(spared ? { throwerSpared: 'Thrown from two or more levels above the target (ASLRB A23.6)' } : {}),
    ...(dcThrownFromMoving(ctx, thrower) ? { moving: true as const } : {}),
  } satisfies DcThrowEvent);
  const results: Record<PieceId, IftResult> = {};
  const done: LocAttack[] = [];
  // Both attacks as declared, before either changes the board (the DC leaves play after them).
  const atTarget = thrownAttack(ctx, decl, mode, side, decl.target, 'target', afph, opts);
  const atThrower = thrownAttack(ctx, decl, mode, side, from, 'thrower', afph, opts);
  let dud: boolean;
  let dice: [number, number];
  let column: number | null = null;
  if (decl.vsVehicle !== undefined) {
    const p = positionDr(ctx, decl, mode, side, afph, x, opts, results);
    dud = p.dud;
    dice = p.dice;
    if (p.residual) done.push(p.residual);
  } else {
    const r = iftAttack(ctx, atTarget, mode, x, true, `Thrown DC attack on ${decl.target}`, results);
    dud = r.dud;
    dice = r.dice;
    column = r.column;
    if (!dud) done.push(r);
  }
  // The Thrower's Location, by a second DR that never malfunctions (A23.4 EXC), unless the DC failed to detonate.
  if (!dud && !spared) {
    // A23.6: "A DC Thrown from an AFV does not affect it, but does attack any Vulnerable PRC of that AFV".
    const afv = thrownFromAfv(ctx, thrower);
    const targets = targetsOf(ctx, from, side, 'thrower').filter((u) => u !== afv?.id);
    const r = iftAttack(ctx, { ...atThrower, targets }, mode, x, false, `Thrown DC attack on the Thrower's Location ${from}`, results);
    done.push(r);
    if (afv && r.column !== null && ctx.state.pieces[afv.id]?.loc.kind === 'hex')
      prcCollateral(ctx, { vehicle: afv.id, column: r.column, originalDr: r.dice[0] + r.dice[1], finalDr: r.dice[0] + r.dice[1] + r.drmRes.value, kind: 'general', attack: { ...atThrower, targets: [afv.id] }, reason: 'A DC Thrown from an AFV attacks its Vulnerable PRC, not the AFV (ASLRB A23.6)', out: results });
  }
  // Residual FP in Defensive First Fire, in each Location attacked (Q&A [K33] to A8.2 & A23.6).
  const { residualFp } = leaveResidual(ctx, decl, mode, done.map((d) => ({ attack: d.attack, column: d.column ?? iftColumn(ctx, attackFp(ctx, d.attack)), drmRes: d.drmRes })), [], [], 0);
  if (ctx.state.pieces[dcId]?.loc.kind !== 'eliminated') ctx.emit('piece.eliminated', { id: dcId, reason: dud ? 'DC malfunctioned (ASLRB A23.4)' : 'DC detonated' });
  markDcUser(ctx, thrower, dcId, mode);
  ctx.proc<FireResolvedFn>(FP.fireResolved)(ctx, { attack: atTarget, mode, dr: dice });
  ctx.proc<FlushFn>(MP.flushLeaderLoss)(ctx);
  return { column, dr: dice, cowered: false, results, rofKept: [], malfunctioned: dud ? [dcId] : [], residualFp };
}

export const aslDcThrownModule: RuleModule = {
  id: 'asl.dcThrown',
  ref: 'ASLRB A23.6, A23.61, A23.62, A23.63, A23.4, A23.5, C7.346',
  summary: 'The Thrown DC: who, when and where; the target and Thrower\'s Location attacks (+2/+3, +1 AFPh); malfunction; vs an AFV.',
  requires: ['sk1.fire', 'asl.dcPosition'],
  install(r) {
    r.event<DcThrowEvent>({ type: DC_THROW_EVENT, apply() {} });
    r.event<DcMalfunctionEvent>({ type: DC_MALFUNCTION_EVENT, apply() {} });

    r.contribute({ id: 'asl.dcThrown.illegal', query: 'fire.dcThrowIllegal', layer: 0, ref: 'ASLRB A23.6, A23.61, A23.63', apply: (_v, { decl, mode, side }, env) => dcThrowIllegal(env, decl, mode, side) });

    // A13.4 "Cavalry cannot use SW [EXC: MOL (22.6); Thrown DC (23.6)]": the Cavalry SW bar never refuses a Thrown DC.
    r.suppress<'fire.illegal'>({ id: 'asl.dcThrown.cavalry', query: 'fire.illegal', target: 'asl.cav.noSw', ref: 'ASLRB A13.4', when: ({ decl }) => decl.dcThrow !== undefined });
    // A DC explodes with 30 FP and "is not subject to FP modification" (A23.1); Thrown, it "is resolved immediately on the 30 FP
    // column" (A23.6). Its thrower's Mounted Fire, Motion or Bounding First Fire halving (A13.4, D6.1, D6.22, D2.42, D6.63) is
    // not applied to it: Cavalry and a non-stopped/Motion vehicle pay the +3/+4 DRM instead (A23.6). Only the Area Fire of
    // concealment (A23.1) and of a Position DR of 12 or more (C7.346) halve it.
    for (const target of ['asl.cav.mountedFire', 'asl.prcFire.mounted', 'asl.prcFire.riderMoved', 'asl.prcFire.motion', 'asl.prcFire.bff'])
      r.suppress<'fire.partFp'>({ id: `asl.dcThrown.fullFp.${target}`, query: 'fire.partFp', target, ref: 'ASLRB A23.1, A23.6', when: ({ part }, env) => part.kind === 'sw' && isDc(env, part.piece) });
    // The +2 / +3 and the AFPh's +1 (A23.6, A23.62); never on the Area Fire attack a Position DR of 12 calls for (A23.6 EXC).
    const position = (a: FireAttackCtx) => a.dcThrown?.position === true;
    r.contribute({
      id: THROWN_TARGET,
      query: 'fire.drm',
      ref: 'ASLRB A23.6',
      label: ({ attack }, env) => (dcThrownFromMoving(env, attack.dcThrown?.thrower) ? '+3 Thrown DC from a non-stopped/Motion vehicle or by Cavalry (ASLRB A23.6)' : '+2 Thrown DC (ASLRB A23.6)'),
      when: ({ attack }) => attack.dcThrown?.loc === 'target' && !position(attack),
      apply: (v, { attack }, env) => v + (dcThrownFromMoving(env, attack.dcThrown?.thrower) ? 3 : 2),
    });
    r.contribute({
      id: THROWN_THROWER,
      query: 'fire.drm',
      ref: 'ASLRB A23.6',
      label: ({ attack }, env) => (dcThrownFromMoving(env, attack.dcThrown?.thrower) ? '+4 the Thrower\'s Location, Thrown from a non-stopped/Motion vehicle or by Cavalry (ASLRB A23.6)' : '+3 the Thrower\'s Location (ASLRB A23.6)'),
      when: ({ attack }) => attack.dcThrown?.loc === 'thrower',
      apply: (v, { attack }, env) => v + (dcThrownFromMoving(env, attack.dcThrown?.thrower) ? 4 : 3),
    });
    r.contribute({
      id: THROWN_AFPH,
      query: 'fire.drm',
      ref: 'ASLRB A23.62',
      label: '+1 Thrown in the AFPh (ASLRB A23.62)',
      when: ({ attack }) => !!attack.dcThrown?.afph && !position(attack),
      apply: (v) => v + 1,
    });
    // The Area Fire attack of a Position DR of 12 or more: half the DC's 30 FP (C7.346 note @).
    r.contribute({
      id: 'asl.dcThrown.positionArea',
      query: 'fire.partFp',
      layer: 240,
      ref: 'ASLRB C7.346',
      label: '½ Area Fire: Position DR of 12 or more (ASLRB C7.346)',
      when: ({ attack, part }) => !!attack.dcThrown?.area && part.piece === attack.dcThrown.dc,
      apply: (v) => v / 2,
    });
    // "Is the amount of Residual FP left by the Thrown DC reduced for the +2/+3/+4 DRM ... Yes" (Q&A [K33-ML] to A8.2, A8.26 & A23.6).
    r.contribute({ id: 'asl.dcThrown.residual', query: 'fire.residualOutside', ref: 'ASLRB A8.26', apply: (v, { attack }) => (attack.dcThrown ? [...v, THROWN_TARGET, THROWN_THROWER, THROWN_AFPH] : v) });
    // No LOS Hindrance of any kind (A23.1): an AFV's (D9.4) neither.
    r.suppress<'fire.drm'>({ id: 'asl.dcThrown.noAfvHindrance', query: 'fire.drm', target: AFV_HINDRANCE, ref: 'ASLRB A23.1', label: 'a DC: no LOS Hindrance (ASLRB A23.1)', when: ({ attack }) => !!attack.dcThrown });
    r.suppress<'fire.drm'>({ id: 'asl.dcThrown.noSnow', query: 'fire.drm', target: 'sk1.weather.fallingSnow', ref: 'ASLRB A23.1', label: 'a DC: no LOS Hindrance (ASLRB A23.1)', when: ({ attack }) => !!attack.dcThrown });

    // The Thrown DC's Position DRM (C7.346): "+2 Thrown DC" and "+1 Thrown DC in AFPh (not as Opportunity Fire)".
    r.contribute({
      id: 'asl.dc.position.thrown',
      query: 'dc.position.drm',
      ref: 'ASLRB C7.346, A23.6',
      label: ({ dc }, env) => (dcThrownFromMoving(env, holderOf(env, dc)) ? '+3 Thrown DC from a non-stopped/Motion vehicle or by Cavalry (ASLRB C7.346, A23.6)' : '+2 Thrown DC (ASLRB C7.346)'),
      when: ({ thrown }) => !!thrown,
      apply: (v, { dc }, env) => v + (dcThrownFromMoving(env, holderOf(env, dc)) ? 3 : 2),
    });
    r.contribute({ id: 'asl.dc.position.thrownAfph', query: 'dc.position.drm', ref: 'ASLRB C7.346, A23.62', label: '+1 Thrown in the AFPh (ASLRB C7.346, A23.62)', when: ({ thrown, afph }) => !!thrown && !!afph, apply: (v) => v + 1 });

    // The Throws a stack could make, for the legal lists and the Defensive First Fire offer (`simpleDeclarations`).
    r.contribute({ id: 'asl.dcThrown.declarations', query: 'fire.stackDeclarations', ref: 'ASLRB A23.6, A23.5', apply: (v, { stack, target, side }, env) => [...v, ...dcThrowDeclarations(env, stack, target, side)] });
    r.procedure<ResolveFireFn>(FP.resolve, (next) => (ctx, decl, mode, opts) => (decl.dcThrow === undefined ? next!(ctx, decl, mode, opts) : resolveThrownDc(ctx, decl, mode, opts)));
  },
};

