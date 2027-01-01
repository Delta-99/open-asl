import type { Action, Ctx, Decision, DiceRoll, GameEvent, HexId, Piece, PieceId, QueryEnv, QueryResult, RuleModule, SideId } from '@asl/engine';
import { byId, defOf, hexOf, isPersonnelDef, isVehicleDef, otherSide, personnelAt, ruleRef, statics, swHeldBy } from '../common/pieces';
import { hexOfLoc, locExists, locOf, type LocId } from '../common/location';
import { capturedUseExempt, targetThDrm } from '../sk1/forceRules';
import { PHASE_DECISION, askPhaseOwner } from '../common/turn';
import type { AmmoKind, GunDef, IftResult, Mount } from '../common/statics';
import {
  FP,
  discloseDrm,
  fireTargetsAt,
  firedOwnFpThisPhase,
  firingSideOf,
  sideFiredThisPhase,
  fpfCheck,
  fpfLeaderLends,
  iftColumn,
  markFirers,
  onRoadInTheOpen,
  onWoodsRoad,
  outsideDrm,
  residualFpLeft,
  type ApplyResultFn,
  type AttackResolvedFn,
  type BeforeApplyFn,
  type FireAttackCtx,
  type FireDeclaration,
  type FireMode,
  type ResolveFireFn,
  withoutSecrets,
  leaderSwBar,
  mgHelperIllegal,
  afphMarker,
  opportunityFirer,
  friendlyOnlyTarget,
} from '../sk1/fire';
import { PHASE_FIRE_MODE, fireTargets, phaseOwner } from '../sk1/firePhases';
import { P as MP, type CasualtyFn, type CheckGroupFn, type FlushFn, type RandomSelectFn } from '../sk1/morale';
import { FIRST_FIRE, finishDefensiveFire, firstFireIllegal, firstFireLocations, firstFireTargets, firstFireMode, firstFireView, moveState, movingInfo, plausibleShot, recordRofChoice, shotRefusal, firstFireShotTargets, weaponShotIds } from '../sk1/movement';
import { hasLos, visibleEnemyAt, isKnownTo, isVisibleTo, knownEnemyAt, redactUnitLists } from '../sk1/known';
import {
  T,
  drmNotes,
  fireMarker,
  firedMarker,
  finalFireMarker,
  gun,
  gunHeldBy,
  hasDm,
  inMelee,
  isBroken,
  isCaptured,
  isCx,
  isGoodOrder,
  isMalf,
  isPinned,
  mmc,
  pieceOf,
  setTags,
  sideNationalities,
  smc,
  vehicleIfe,
  actionIllegal,
} from '../sk1/status';
import { isWoodsRoad, smoke58Counters, smoke58Markers, splitHindrance, targetHexHindrance, terrainOf, type LosTrace, type TargetHindrance } from '../sk1/terrain';
import { AMMO_NAME, AMMO_OUT, ammoColumn, ammoKinds, ammoOut, ammoStatus, defaultAmmo, isSmokeAmmo, leavesResidual, specialAmmoOf } from './ammo';
import { caChangeDrm, mountLabel, pieceArcChange, pieceCovers, pieceNearestSpine } from './arc';
import { emplacementLabel, emplacementThDrm, revealGun } from './guns';
import { T2, caTurnedIllegal, coveredArc, isHidden, isMgOrdnance, ACQ_CLEAR, acqClearOf, acqCandidates, acquisitionOf, allOrdnanceHeldBy, ordnanceOf, shotWeaponOf } from './status';
import { drNeeded, noteOriginalDr } from '../common/dice';

/*
 * Ordnance (SK4 3.2.4, 6.0–6.12): a Gun must secure a hit on the To Hit Chart before its effect
 * is resolved on the IFT. One action, `fire.ordnance`, fires a Gun in every way it can: on the
 * Infantry Target Type (TEM on the To Hit DR), the Area Target Type (red TH#, TEM on the IFT DR,
 * half the column, no ROF for a non-mortar) or as Infantry Firepower Equivalent (IFE, 6.8: on the
 * IFT like a MG, through the ordinary fire procedure). `defFire.ordnance` is the same during the
 * enemy MPh. The Gun may turn to face its target first (case 8 DRM) and, having lost ROF, fire
 * once more as Intensive Fire (+2, B# -2). The shot names its ammunition (`ammo.ts`): HE by default,
 * AP, Special Ammo with its depletion, or Smoke/WP that place a ⅝" counter instead of attacking.
 */

/**
 * `CAN`: full ASL Canister (ASLRB C8.4), fired at the vertex of three hexes (or three levels of a building) with no To Hit DR;
 * the Starter Kit counters carry no Canister, so a Starter Kit game never sees it.
 */
export type TargetType = 'ITT' | 'ATT' | 'IFE' | 'VTT' | 'CAN';

export interface OrdnanceShot {
  /** The Gun (or the vehicle whose Main Armament fires, SK3). */
  weapon: PieceId;
  /** The target Location (a hex id at ground level). */
  target: LocId;
  targetType: TargetType;
  /** Vehicle Target Type (SK4 3.2.4): the vehicle aimed at (the one enemy vehicle in the hex when absent). */
  targetUnit?: PieceId;
  /** Turn the Gun to this hexspine before firing (SK4 3.2.4). */
  ca?: number;
  /** Intensive Fire after losing ROF this phase (3.2.4). */
  intensive?: boolean;
  /** A leader in the Gun's hex directing the shot (leadership DRM on the To Hit DR). */
  director?: PieceId;
  /** Full ASL: the firing vehicle's Armor Leader directs the shot (ASLRB D3.44; optional, A10.72). Refused in the Starter Kit. */
  armorLeader?: true;
  /** The ammunition announced before the To Hit DR (SK4 6.2); HE (AP for a Gun without HE) when absent. */
  ammo?: AmmoKind;
  /**
   * A BAZ/PSK fired from inside a building (SK4 4.4.3): true takes the Backblast attack on the firer's
   * hex instead of the +2 To Hit DRM (a pinned firer must take it).
   */
  backblast?: boolean;
  /**
   * A SMC's MG fired as ordnance by him and a second SMC of his Location (SK1/SK4 4.1 "two SMC stacked together may fire any one
   * MG at full FP"; ASLRB A9.12, A9.61): without one a lone SMC's MG never fires as ordnance (its FP would be halved).
   */
  helper?: PieceId;
  /**
   * Full ASL: a heroic lone SMC fires his mortar ≤ 82mm as a hero, as a crew-served weapon fired by an enemy crew (ASLRB
   * A15.23: Non-Qualified Use penalties, its Covered Arc, Multiple ROF less one), rather than as a light mortar (A21.13 EXC,
   * C9.2), which a lone SMC may always do. Offered only where `'ordnance.heroChoice'` says so.
   */
  asHero?: true;
  /**
   * Full ASL: a Deliberate Immobilization attempt (ASLRB C5.7, Case G +5): a hull hit immobilizes, nothing else has an
   * effect. Refused in the Starter Kit (`'ordnance.deliberateImmobilization'`).
   */
  deliberateImmobilization?: true;
  /**
   * Full ASL: an Underbelly Hit attempt at an AFV crossing a wall/bocage hexside (ASLRB D4.3): a turret hit strikes its
   * underbelly (Aerial AF). Refused in the Starter Kit (`'ordnance.underbelly'`).
   */
  underbelly?: true;
  /**
   * Full ASL: the shot aims at the trailer the target vehicle tows, a separate target (ASLRB C10.41). Refused in the Starter Kit
   * (`'ordnance.trailer'`).
   */
  trailer?: true;
  /**
   * Full ASL Spotted Fire (ASLRB C9.3, C9.31): the mortar's designated Spotter, from whose Location the LOS (and its Hindrance)
   * is traced. Refused in the Starter Kit (`'ordnance.spotterIllegal'`).
   */
  spotter?: PieceId;
  /**
   * Full ASL Canister (`targetType: 'CAN'`, ASLRB C8.4): `corner` the vertex aimed at, as corner `k` of the target hex (the
   * target Location giving the attack's elevation); absent, the shot is at three contiguous levels of the target's building
   * hex, the target being the middle one.
   */
  canister?: { corner?: number };
  /**
   * Full ASL vertex aiming (ASLRB C.5, A4.34): the shot's LOS is traced to this corner of the target hex, named by the two
   * other hexes meeting there, instead of the hex centre. Only at a stack in Bypass, to a corner of a hexside it went along;
   * range, Covered Arc and the target Location stay the target hex's (C.5A, C.5B, C.5C). Refused in the Starter Kit
   * (`'ordnance.atIllegal'`).
   */
  at?: [HexId, HexId];
  /**
   * Full ASL (ASLRB C6.17): Defensive First Fire at a moving vehicle that credits this shot a single MP of those it spent in
   * its Location, so more shots may follow at a worse Case J, instead of the fewest MP that give the best Case J. Refused in
   * the Starter Kit (`'ordnance.mpSplitIllegal'`).
   */
  mpSplit?: true;
}

/** Tag: the vehicle's MA suffers Low Ammo (SK4 7.2.1; `T3.lowAmmo`, lasting). */
const LOW_AMMO = 'lowAmmo';

/** Everything the To Hit queries need to know about a shot. */
export interface ShotCtx {
  shot: OrdnanceShot;
  side: SideId;
  mode: FireMode;
  weapon: PieceId;
  def: GunDef;
  firer: PieceId;
  hex: HexId;
  /** The firing Location where it is not the hex itself (a SW such as a PSK fired from an upper level): LOS starts there. */
  loc?: LocId;
  /** The target Location (a hex id at ground level). */
  target: LocId;
  range: number;
  /** Hexspine changes made for this shot. */
  spines: number;
  /** Defensive First Fire vs these moving units. */
  moving?: PieceId[];
  movingInfo?: FireAttackCtx['moving'];
  /** The whole LOS Hindrance, the target hex's own Smoke included (it negates FFMO: ASLRB A24.2). */
  hindrance: number;
  /** The part of `hindrance` in the target hex itself: not outside the target hex for Residual FP (ASLRB A8.26; `FireAttackCtx`). */
  targetHindrance?: TargetHindrance;
  /** A preview before the shot is declared: nothing that needs the LOS is worked out (ASLRB A6.11; `FireAttackCtx`). */
  losBlind?: boolean;
  /** Full ASL Spotted Fire: the Spotter's Location, where the shot's LOS starts (ASLRB C9.3); the firer's otherwise. */
  losFrom?: LocId;
  nonQualified: boolean;
  captured: boolean;
  /** A mortar ≤ 82mm fired by a lone SMC as if it were a light mortar (`'ordnance.asLightMortar'`; ASLRB A21.13, C9.2). */
  asLightMortar?: true;
  /** The ammunition the shot uses. */
  ammo: AmmoKind;
  /** A vehicle's Main Armament firing (SK3): the vehicle piece. */
  firerVehicle?: PieceId;
  /** The vehicle a Vehicle Target Type shot is aimed at. */
  targetVehicle?: PieceId;
  /**
   * Full ASL: the shot counted as if its Gun had no Gyrostabilizer (a Gun Duel's DRM, ASLRB C2.2401 Q&A: neither the
   * Gyrostabilizer's Case C nor its +1 counts there). Never set in the Starter Kit.
   */
  asUnstabilized?: true;
}

/** What a resolved To Hit roll hands to the hit resolution (`OP.resolveHit`). */
export interface HitInfo {
  hit: boolean;
  ch: boolean;
  dice: [number, number];
  original: number;
  drm: number;
  mode: FireMode;
  movingInfo?: FireAttackCtx['moving'];
  /** Units the hit reaches without its Critical Hit (A12.13: their To Hit number, Case K included, was not met for one). */
  noCh?: PieceId[];
  /**
   * The aspect a hit on a vehicle strikes, where a rule names it rather than the To Hit dice (full ASL: the subsequent dr of
   * an Improbable Hit, ASLRB C3.6; the "normal hull hit" when only the lowest Final DR hits, C3.7).
   */
  location?: 'hull' | 'turret';
  /** The dice that place a hit on a vehicle instead of the To Hit DR's (full ASL: a Multiple Hit's second hit, ASLRB C3.8). */
  locDice?: [number, number];
  /** The Armor Factor the hit strikes, where a rule names it (full ASL: an Underbelly Hit's Aerial AF, ASLRB D4.3, C7.12). */
  af?: number;
  /** The Effects DR already rolled for this hit (full ASL: the one the firer chose of a Multiple Hit's two, ASLRB C3.8). */
  effectsDice?: [number, number];
  /** An Improbable Hit (full ASL, ASLRB C3.6): it never achieves Multiple Hits (C3.8). */
  improbable?: true;
  /**
   * The hit missed the non-hidden target hardest to hit: a concealed unit there needed Case K's lower number and the DR did
   * not meet it (full ASL, ASLRB C3.33 EXC: then a mortar's hit misses the target-hex units out of its firer's LOS).
   */
  hardestMissed?: true;
}

/** A shot's To Hit number (`toHitNumber`). */
export interface ToHitNumber {
  th: number;
  ch: number;
  red: boolean;
  /** Full ASL: the C3 Basic TH#, before the C4 Gun and Ammo modifications (ASLRB C3.3, C4.5). */
  basic?: number;
  /** Full ASL: each C4 modification of the Basic TH# (ASLRB C4.1–C4.4). */
  mods?: { id: string; label: string; value: number }[];
}

/** What a To Hit DR achieves (`'ordnance.thOutcome'`). */
export interface ThOutcome {
  hit: boolean;
  ch: boolean;
  /** The outcome waits on a subsequent dr (full ASL, ASLRB C3.6, C3.7). */
  needsDr?: true;
  /** The aspect of a vehicle the hit strikes, where the rule names it (`HitInfo.location`). */
  location?: 'hull' | 'turret';
  improbable?: true;
}

export interface OrdnanceOutcome {
  hit: boolean;
  ch: boolean;
  th: number | null;
  dr: [number, number];
  drm: number;
  rofKept: boolean;
  malfunctioned: boolean;
  removed: boolean;
  results: Record<PieceId, IftResult>;
  blocked?: string;
  /** The Gun never had the Special Ammo it announced and has not fired (SK4 6.2). */
  noAmmo?: boolean;
  /** Defensive fire with ROF kept: the Residual FP the hit would leave if the Gun chose not to retain its ROF (SK4 3.3.5). */
  rofResidual?: number;
}

declare module '@asl/engine' {
  interface QueryCatalog {
    /**
     * Whether a BAZ, PSK or PF fired from Location `loc` brings its Backblast (SK4 4.4.3; ASLRB C13.8): 'choice' (inside a
     * building: the Backblast attack or the +2 To Hit DRM), 'desperation' (only the Backblast attack, C13.81: full ASL, from
     * inside a pillbox) or null. `firer`: the unit firing it, when known (full ASL: a Passenger fires from inside its
     * vehicle, C13.8).
     */
    'ordnance.backblastAt': { ctx: { loc: LocId; firer?: PieceId }; value: 'choice' | 'desperation' | null };
    /**
     * The units a Backblast attack falls on: those in the firer's Location (SK4 4.4.3). Full ASL: a Passenger's Desperation
     * shot falls on its vehicle's Passengers (C13.81 "all occupants of the firing Location in such restrictive terrain").
     */
    'ordnance.backblastVictims': { ctx: { firer: PieceId; loc: LocId }; value: PieceId[] };
    /**
     * Whether a weapon brings Backblast where it is fired from (SK4 4.4.3: a BAZ, PSK or PF; not a PIAT). Full ASL adds the U.S.
     * 57mm RCL, which fires "as per 13.8" (ASLRB C12.23, C13.8), and leaves out the MOL-Projector (C13.51).
     */
    'ordnance.hasBackblast': { ctx: { def: GunDef }; value: boolean };
    /**
     * Whether a PF firer may pick `unit` as the one its hit affects (SK4 4.4.2: one manning a Gun/SW). Full ASL adds that the unit
     * must be Known (ASLRB C13.31).
     */
    'pf.namedTarget': { ctx: { side: SideId; unit: PieceId }; value: boolean };
    /** Whether a PF hit on several units picks by A.9 Random Selection with ties (full ASL, ASLRB C13.31); false in the Starter Kit. */
    'pf.randomTies': { ctx: Record<string, never>; value: boolean };
    /**
     * Whether HEAT may fire at the Infantry in `target` for a cover other than a building (ASLRB C8.31: "Infantry/Cavalry
     * receiving a wall/building/rubble/pillbox TEM"); false in the Starter Kit.
     */
    'ordnance.heatTarget': { ctx: { target: LocId; side: SideId; weapon?: PieceId }; value: boolean };
    /**
     * Whether a hit with this shot's ammunition leaves Residual FP (SK4 3.3.5, 6.2: not AP/APCR/APDS, not a PF). Full ASL:
     * nor the German 37mm Guns' H#[9] HEAT (ASLRB C8.31 note 4).
     */
    'ordnance.leavesResidual': { ctx: ShotCtx; value: boolean };
    /**
     * Why a Gun may not fire WP in this mode now, or null (SK4 6.2: at the start of the PFPh or DFPh, before any other fire
     * that phase, or as Defensive First Fire). Full ASL: in any friendly fire phase, before any non-SMOKE fire in it (ASLRB C8.6).
     */
    'ammo.wpTiming': { ctx: { gun: PieceId; mode: FireMode }; value: string | null };
    /**
     * Whether this shot may be fired at a Location holding only the firer's own units (ASLRB A7.4): never in the Starter Kit.
     * Full ASL: ordnance SMOKE (Q&A [K33] to A7.4, C3.33, C8.5 & C8.6: "Smoke, but not WP").
     */
    'ordnance.friendlyTargetOk': { ctx: OrdnanceShot; value: boolean };
    /**
     * Why a Canister shot (`targetType: 'CAN'`) may not be fired at its vertex, or null (full ASL, ASLRB C8.4). The Starter Kit
     * has no Canister and refuses it.
     */
    'ordnance.canisterIllegal': { ctx: { sc: ShotCtx; mode: FireMode; side: SideId }; value: string | null };
    /**
     * The LOS of a shot from `from` (the firer's Location, or its Spotter's) to its target. The Starter Kit traces it to the
     * target hex centre (`'los.trace'`); full ASL applies the atypical LOS rules of A6.12 as for any other fire: the corner
     * of a stack in Bypass (`OrdnanceShot.at`, ASLRB C.5, A4.34) and the A4.34 rule for the centre.
     */
    'ordnance.los': { ctx: { from: LocId; shot: OrdnanceShot }; value: LosTrace };
    /** Why a shot may not be traced to its corner `shot.at`, or null (full ASL, ASLRB C.5, A4.34). Refused in the Starter Kit. */
    'ordnance.atIllegal': { ctx: { shot: OrdnanceShot; side: SideId }; value: string | null };
    /** Why a shot may not take one MP of its target's Location (`OrdnanceShot.mpSplit`, full ASL C6.17), or null. Refused in the Starter Kit. */
    'ordnance.mpSplitIllegal': { ctx: { shot: OrdnanceShot; mode: FireMode; side: SideId; moving?: PieceId[] }; value: string | null };
    /** Why an ordnance shot is illegal, or null. */
    'ordnance.illegal': { ctx: { shot: OrdnanceShot; mode: FireMode; side: SideId; moving?: PieceId[] }; value: string | null };
    /**
     * Whether the ⅝" counter a Smoke or WP hit places is placed inside a building (full ASL, ASLRB A24.6 EXC: from the same
     * Location or an ADJACENT Location of the same building across a hexside of that building), so the weather leaves it.
     * Never in the Starter Kit.
     */
    'ordnance.smokeInside': { ctx: { sc: ShotCtx }; value: boolean };
    /** To Hit DRM of a shot (chart cases 1–25 as they apply). */
    'ordnance.thDrm': { ctx: ShotCtx; value: number };
    /**
     * The lettered To Hit Case (ASLRB C5, C6: "A" … "R", "C1", "J3" …) a To Hit DRM contribution stands for, shown before its
     * label in the shot preview and the log; null in the Starter Kit, whose chart numbers its cases.
     */
    'ordnance.thCase': { ctx: { id: string; sc: ShotCtx }; value: string | null };
    /**
     * Why `weapon` may not fire this Target Type at a target in its own hex, or null. The Starter Kit allows only the Vehicle
     * Target Type there (chart case 10); full ASL lets a Gun fire the Infantry Target Type too, never the Area Target Type
     * (ASLRB C5.5, C3.33).
     */
    'ordnance.ownHex': { ctx: { weapon: PieceId; targetType: TargetType }; value: string | null };
    /**
     * The hex a shot at the firer's own hex must have in its Covered Arc: none in the Starter Kit (the own hex is always
     * covered); full ASL, in Defensive First Fire, the hex the moving target entered from (ASLRB C5.51).
     */
    'ordnance.ownHexAim': { ctx: { weapon: PieceId; side: SideId; moving?: PieceId[] }; value: HexId | null };
    /**
     * The range at which the To Hit Chart is read for this shot: the shot's range in the Starter Kit. Full ASL reads a shot
     * within the firer's hex (range 0, ASLRB C5.5) on the chart's 0–6 band, the C3 table's (C3).
     */
    'ordnance.thRange': { ctx: ShotCtx; value: number };
    /**
     * The To Hit number of a shot (`toHitNumber`): the Starter Kit chart's cell, or null where it has none. Full ASL reads
     * the C3 To Hit Table by Target Type and range and adds the C4 Gun and Ammo modifications to its Basic TH# (ASLRB C3.3,
     * C4.5): `basic` and `mods` say how the Modified TH# was reached.
     */
    'ordnance.thNumber': { ctx: ShotCtx; value: ToHitNumber | null };
    /**
     * What a To Hit DR with Original DR `original` and Final DR `final` does against To Hit number `th` (Critical Hit
     * number `ch`): the Starter Kit's rule is the base (a hit on a Final DR ≤ `th`; a Critical Hit on an Original 2 on the
     * Area/Vehicle Target Type or a LATW table, else on a Final DR ≤ `ch`, SK4 6.1). `needsDr` asks for a subsequent dr
     * (`dr`, given on a second asking) before the outcome is known: full ASL's Original 2 rules (ASLRB C3.6, C3.7).
     */
    'ordnance.thOutcome': { ctx: { sc: ShotCtx; original: number; final: number; th: number; ch: number; dr?: number }; value: ThOutcome };
    /** Why a Deliberate Immobilization attempt (`OrdnanceShot.deliberateImmobilization`) may not be made, or null (ASLRB C5.71). */
    'ordnance.deliberateImmobilization': { ctx: { sc: ShotCtx; mode: FireMode; side: SideId }; value: string | null };
    /** Why an Underbelly Hit attempt (`OrdnanceShot.underbelly`) may not be made, or null (full ASL, ASLRB D4.3). */
    'ordnance.underbelly': { ctx: { sc: ShotCtx; mode: FireMode; side: SideId }; value: string | null };
    /** Why a shot at a towed trailer (`OrdnanceShot.trailer`) may not be made, or null (full ASL, ASLRB C10.41). */
    'ordnance.trailer': { ctx: { sc: ShotCtx; mode: FireMode; side: SideId }; value: string | null };
    /**
     * Why a shot may not be Spotted by `shot.spotter` now, or null (full ASL, ASLRB C9.3). The Starter Kit has no Spotters
     * (SK4 6.9): always refused.
     */
    'ordnance.spotterIllegal': { ctx: { shot: OrdnanceShot; mode: FireMode; side: SideId }; value: string | null };
    /** The units that may Spot for `weapon` (full ASL: its designated Spotter, ASLRB C9.3); none in the Starter Kit. */
    'ordnance.spotters': { ctx: { weapon: PieceId }; value: PieceId[] };
    /**
     * A target Location holding both Known and concealed enemy units (ASLRB A12.13, A12.121 EX): `present` when a "?"
     * stands there beside the Known units (public), `units` the concealed units among the shot's targets, hit only when
     * the same To Hit DR also meets the number with Case K's +2. None in the Starter Kit.
     */
    'ordnance.caseK': { ctx: { sc: ShotCtx; targets: PieceId[] }; value: { present: boolean; units: PieceId[] } };
    /**
     * Whether a To Hit DRM that depends on what the target is (`drm`: 'targetSize', 'emplacement') is a secret contribution
     * of the shot, applied and shown only when it decides the hit or the Critical Hit: full ASL against a concealed or hidden
     * Gun (ASLRB A12.2, A12.11). Never in the Starter Kit.
     */
    'ordnance.thSecret': { ctx: { sc: ShotCtx; drm: string }; value: boolean };
    /**
     * The To Hit DRM a Gun target brings to the shot (`part`: its Target Size, Case P; or the Emplacement TEM on the Infantry
     * Target Type), given the Starter Kit's (the first enemy Gun there; the best Emplaced crew, SK4 6.3, 6.7) as the default.
     * Full ASL gives each target its own (ASLRB C11.2 EX, C6.7) and the shot the lowest.
     */
    'ordnance.gunThDrm': { ctx: { sc: ShotCtx; part: 'targetSize' | 'emplacement' }; value: number };
    /**
     * The vehicles in Location `target` a Vehicle Target Type shot by `side` names one by one (`OrdnanceShot.targetUnit`):
     * none in the Starter Kit (a side has one vehicle per hex at the end of the MPh, SK4 3.3.2, so the shot takes the
     * enemy vehicle there); full ASL each of several enemy vehicles in one Location (ASLRB A5.2).
     */
    'ordnance.vttTargets': { ctx: { target: LocId; side: SideId }; value: PieceId[] };
    /**
     * What a Vehicle Target Type shot by `side` aims at in Location `target` where it finds no enemy vehicle: full ASL, an enemy
     * 5/8" "?" stack (its top "?", or its stand-in in a redacted view), which may be a concealed vehicle (ASLRB C3.31 "even if
     * HIP/concealed"; A12.2, A12.11). Null in the Starter Kit.
     */
    'ordnance.vttStack': { ctx: { target: LocId; side: SideId }; value: PieceId | null };
    /**
     * The wrecks in Location `target` a Vehicle Target Type shot by `side` may aim at: none in the Starter Kit (SK4 3.2.4 "not
     * a wreck"); full ASL, a non-burning wreck of either side, "treating the wreck as if it were still the original vehicle"
     * (ASLRB D10.1).
     */
    'ordnance.wreckTargets': { ctx: { target: LocId; side: SideId }; value: PieceId[] };
    /**
     * Locations a fire phase's Vehicle Target Type shots may aim at beyond the enemy-occupied ones (full ASL: a non-burning
     * wreck, which either side may attack, ASLRB D10.1). None in the Starter Kit.
     */
    'ordnance.vttOnlyTargets': { ctx: { side: SideId }; value: LocId[] };
    /** Whether the shot uses the red To Hit numbers. */
    'ordnance.redTh': { ctx: ShotCtx; value: boolean };
    /** Effective ROF for the shot. */
    'ordnance.rof': { ctx: ShotCtx; value: number };
    /** Whether Intensive Fire in the DFPh is limited to an adjacent hex (SK4 3.3.3); full ASL has no such limit (ASLRB C5.6, C2.241). */
    'ordnance.finalIntensiveAdjacent': { ctx: ShotCtx; value: boolean };
    /** Whether the shot takes Air Bursts (SK4 1.1.1: a Mortar's fire into woods; 8.2.1 jungle), unless a counter note bars them. */
    'ordnance.airBurst': { ctx: ShotCtx; value: boolean };
    /** Why the shot's ammunition may not be fired at this range (a counter note's limits), or null. */
    'ordnance.ammoRangeIllegal': { ctx: ShotCtx; value: string | null };
    /** Whether the Smoke or WP the shot places is Dispersed (SK4 6.2: fired in the DFPh or as Defensive First Fire). */
    'ordnance.smokeDispersed': { ctx: ShotCtx; value: boolean };
    /** Effective breakdown number for the shot (original TH DR ≥ it malfunctions the Gun). */
    'ordnance.breakdown': { ctx: ShotCtx; value: number };
    /**
     * A vehicle MA with a circled B# (SK4 7.2.1): `circled` when its B# is circled, `under` when it already suffers Low
     * Ammo. Null for any other weapon.
     */
    'ordnance.lowAmmo': { ctx: ShotCtx; value: { circled: boolean; under: boolean; b?: number } | null };
    /** Added to the final To Hit DR besides the DRM (SK3 case 16: the lower die again for Motion/Non-Stopped fire). */
    'ordnance.thExtra': { ctx: { sc: ShotCtx; dice: [number, number] }; value: number };
    /**
     * Whether Gun `gun` (or the vehicle MA `gun`, or a weapon its vehicle holds) keeps its acquisition as it moves to `to`:
     * never in the Starter Kit (SK4 6.10); full ASL, a Stabilized Gun that keeps its LOS to the acquired target (ASLRB D11.12,
     * C6.55).
     */
    'ordnance.keepsAcqOnMove': { ctx: { gun: PieceId; to: HexId | null }; value: boolean };
    /** Whether this shot gains Target Acquisition (never Bounding First Fire or a Motion vehicle, SK4 6.10). */
    'ordnance.acquires': { ctx: ShotCtx; value: boolean };
    /** Whether a special rule lets this leader modify this Gun's To Hit DR as if it were a SW (S23 SSR 2); never by default (ASL A7.531). */
    'ordnance.leaderDirects': { ctx: { weapon: PieceId; leader: PieceId }; value: boolean };
    /** Why an Infantry Target Type shot at a Location with no Known enemy unit is illegal; null when it has another target there (ASLRB B29.5: a roadblock). */
    'ordnance.noUnitTarget': { ctx: { shot: OrdnanceShot; mode: FireMode; side: SideId }; value: string | null };
    /** What else the shot attacks, for the shot composer and log (ASLRB B29.5: the roadblock and the To Hit DR it needs). */
    'ordnance.alsoAttacks': { ctx: ShotCtx; value: string[] };
    /**
     * Whether an Infantry Target Type hit in `target`, fired from `from`, attacks this vehicle's crew (SK4 3.2.4: "All enemy
     * targets except for BU AFV in the target hex can be affected by a hit including any Crew Exposed (7.7) units"; 7.12;
     * ASLRB C3.32, D.8B). The AFV itself is never harmed. None without the vehicle rules.
     */
    'ordnance.ittCrew': { ctx: { vehicle: PieceId; target: LocId; from?: LocId }; value: boolean };
    /**
     * Whether SMC `unit` mans Gun `gun` as a crew would, to possess and fire it (full ASL: a hero, ASLRB A15.23, A21.13 "a lone
     * SMC may fire a crew-served weapon only if heroic"). False in the Starter Kit: only a MMC may possess a Gun (SK4 1.2.6).
     */
    'gun.smcMans': { ctx: { gun: PieceId; unit: PieceId }; value: boolean };
    /**
     * Whether a second SMC (`OrdnanceShot.helper`) may fire `weapon`, other than an Infantry MG fired To Kill (SK1/SK4 4.1,
     * always allowed and judged by `mgHalvedFp`), with the SMC possessing it: full ASL a crew-served Gun ("Two or more SMC may
     * fire a crew-served weapon as a non-qualified MMC", ASLRB A21.13), the module judging the helper. False otherwise.
     */
    'ordnance.twoSmc': { ctx: { weapon: PieceId }; value: boolean };
    /**
     * Whether the shot is Non-Qualified Use (+2 To Hit, red TH#, B# -2, ROF -1; SK4 3.2.4, ASLRB A21.11-.12). The Starter Kit:
     * a Gun not fired by a crew (a Light Mortar, LATW or vehicle's weapon never). Full ASL adds the recoilless rifles (ASLRB
     * C12.2, C12.21: a squad/HS firing the U.S. SW; two SMC of the weapon's nationality not).
     */
    'ordnance.nonQualified': { ctx: { weapon: PieceId; firer: PieceId; helper?: PieceId; asLight: boolean }; value: boolean };
    /**
     * Why leader `leader` may not direct a shot of `weapon`, before the shared checks (full ASL: "leadership DRM never apply
     * when firing a RCL", ASLRB C12.21). None in the Starter Kit.
     */
    'ordnance.directorIllegal': { ctx: { weapon: PieceId; leader: PieceId; side: SideId }; value: string | null };
    /**
     * Whether SMC `unit` may fire `weapon`, a LATW normally needing two men (a BAZ or PSK), alone. False in the Starter Kit (SK4
     * 4.4.1: "never by a single SMC"); full ASL a hero does, adding +1 to its To Hit DR (ASLRB A15.23; SW Chart notes C, D).
     */
    'ordnance.loneSmcLatw': { ctx: { weapon: PieceId; unit: PieceId }; value: boolean };
    /**
     * Whether the SMC possessing `weapon` fires it with no `helper` as if it were a light mortar: full ASL, "a lone SMC may fire
     * a mortar ≤ 82mm as if it were a light mortar" (ASLRB A21.13 EXC, C9.2): no Non-Qualified Use penalty, no Covered Arc,
     * no Multiple ROF. Never in the Starter Kit.
     */
    'ordnance.asLightMortar': { ctx: { weapon: PieceId; helper?: PieceId; asHero?: true }; value: boolean };
    /**
     * Whether the SMC possessing `weapon` may choose to fire it as a hero (`OrdnanceShot.asHero`) instead of as a light mortar:
     * full ASL, a heroic SMC with a mortar ≤ 82mm (ASLRB A15.23, A21.13). Never in the Starter Kit.
     */
    'ordnance.heroChoice': { ctx: { weapon: PieceId }; value: boolean };
    /**
     * Why `weapon` may not fire at all in `mode`, whatever the target, beyond the Starter Kit's checks (`ordnanceWeaponIllegal`):
     * none in the Starter Kit. Full ASL: a hero's limits (ASLRB A15.23).
     */
    'ordnance.weaponIllegal': { ctx: { weapon: PieceId; mode: FireMode; side: SideId }; value: string | null };
    /** Why a vehicle's Main Armament may not fire this shot, or null (SK3; replaces the Gun's manning checks). */
    'ordnance.maIllegal': { ctx: { shot: OrdnanceShot; mode: FireMode; side: SideId; moving?: PieceId[] }; value: string | null };
  }
}

export const OP = {
  /** (ctx, shot, mode, opts) => OrdnanceOutcome */
  fire: 'sk2.ordnance.fire',
  /** (ctx, sc, hit, targets, results) => IFT columns used (for Residual FP): the effect of a To Hit roll. SK3 wraps it for the Vehicle Target Type. */
  resolveHit: 'sk2.ordnance.resolveHit',
  /**
   * (ctx, sc, hit, label, preview) => DiceRoll: the IFT DR of an ordnance hit on the Infantry or Area Target Type. The
   * Starter Kit rolls it; full ASL lets a Multiple Hit roll a second and the firer choose (ASLRB C3.8), `preview(total)`
   * telling what each DR does. The caller notes the returned DR for A14.1; the procedure notes any other it rolls.
   */
  effectsRoll: 'sk2.ordnance.effectsRoll',
  /**
   * (ctx, action, decision) => boolean: asked first by every action that fires ordnance; true holds the action back
   * (full ASL: the target's owner first chooses between Hull Down and in-hex TEM, ASLRB B9.36, D4.2). The Starter Kit
   * never holds one back.
   */
  pause: 'sk2.ordnance.pause',
  /** (ctx, action, decision) => void: resolves an ordnance action that was held back, each module its own action types. */
  resume: 'sk2.ordnance.resume',
  /**
   * (ctx, sc, full, outcome) => QueryResult<number>, once the To Hit DR is rolled and before the secret part of the DRM is
   * disclosed: the shot's full To Hit DRM as it is to be disclosed (`outcome(drm)` tells what a DRM would make of the roll).
   * The Starter Kit returns it unchanged; full ASL settles a concealed AFV's secret Hindrance there (ASLRB D9.4).
   */
  secretDecided: 'sk2.ordnance.secretDecided',
  /**
   * (ctx, sc, hit, targets) => void: the NMC of a WP hit, after its ⅝" counter is placed. The Starter Kit's: the units hit,
   * one DRM from the target hex's TEM (SK4 6.2). Full ASL replaces it (every unit in the WP Location, ASLRB A24.31).
   */
  wpEffect: 'sk2.ordnance.wpEffect',
  /**
   * (ctx, sc, info, results) => void: the attacks of a Canister shot (full ASL, ASLRB C8.4), on its IFT DR, once the shot has
   * been fired (Depletion, breakdown and ROF already taken from that DR). Nothing in the Starter Kit, which has no Canister.
   */
  canister: 'sk2.ordnance.canister',
  /**
   * (ctx, attack, column, baseFinal) => the manning units it resolved: the effect of an ordnance hit on the Guns of the
   * Location (SK4 6.7: a CH or KIA destroys a Gun and its manning Infantry, a K malfunctions it and reduces them), before the
   * IFT result reaches the other units. Full ASL resolves Guns as targets itself (ASLRB C11.4–C11.6) and leaves this empty.
   */
  gunHit: 'sk2.ordnance.gunHit',
  /**
   * (ctx, attack) => void: an ordnance hit resolved with no IFT DR (full ASL only, ASLRB A14.1): what it does without one
   * (a Critical Hit's automatic destruction of a Gun, Q&A to C3.71 & C11.4). Nothing in the Starter Kit, which always rolls.
   */
  hitWithoutDr: 'sk2.ordnance.hitWithoutDr',
} as const;

export type GunHitFn = (ctx: Ctx, attack: FireAttackCtx, column: number, baseFinal: number) => PieceId[];
export type HitWithoutDrFn = (ctx: Ctx, attack: FireAttackCtx) => void;

/** What a Canister shot's attacks are resolved with (`OP.canister`). */
export interface CanisterFireInfo {
  dice: [number, number];
  original: number;
  mode: FireMode;
  moving?: PieceId[];
  movingInfo?: OrdnanceFireOpts['movingInfo'];
}
export type CanisterFn = (ctx: Ctx, sc: ShotCtx, info: CanisterFireInfo, results: Record<PieceId, IftResult>) => void;
export type WpEffectFn = (ctx: Ctx, sc: ShotCtx, hit: HitInfo, targets: PieceId[]) => void;
export type OrdnanceSecretDecidedFn = (ctx: Ctx, sc: ShotCtx, full: QueryResult<number>, outcome: (drm: number) => string) => QueryResult<number>;
export type OrdnancePauseFn = (ctx: Ctx, action: Action, decision: Decision) => boolean;
export type OrdnanceResumeFn = (ctx: Ctx, action: Action, decision: Decision) => void;
export type EffectsRollFn = (ctx: Ctx, sc: ShotCtx, hit: HitInfo, label: string, preview: (total: number) => { loc: LocId; column: number; drm: number; result: string }[]) => DiceRoll;
export type ResolveHitFn = (ctx: Ctx, sc: ShotCtx, hit: HitInfo, targets: PieceId[], results: Record<PieceId, IftResult>) => number[];

/**
 * Options of an ordnance shot: the moving stack it is fired at (Defensive First Fire), and, for a shot whose To Hit DR was
 * rolled before it is resolved (full ASL Gun Duels, ASLRB C2.2401), that `roll` and the Covered Arc `caFrom` it turned
 * from before the other side's shot (its Case A still applies).
 */
export type OrdnanceFireOpts = { moving?: PieceId[]; movingInfo?: FireAttackCtx['moving']; roll?: DiceRoll; caFrom?: number };
export type OrdnanceFireFn = (ctx: Ctx, shot: OrdnanceShot, mode: FireMode, opts?: OrdnanceFireOpts) => OrdnanceOutcome;

export type OrdnanceAction = Action & { shot: OrdnanceShot };
/** The question put to a Gun's owner when its acquired stack scatters (SK4 6.10): which hex keeps the counter. */
export const ACQ_CHOICE_DECISION = 'acqChoice';
export type AcqChooseAction = Action & { type: 'acq.choose'; gun: PieceId; hex: HexId };

/** The year of the scenario, from its dateline ("26 April 1941"); undefined when not given. */
const scenarioYear = (env: QueryEnv): number | undefined => {
  const m = /\b(19\d\d)\b/.exec(statics(env).scenario.date ?? '');
  return m ? Number(m[1]) : undefined;
};

/** Build the shot context (no legality checks). */
export function shotContext(env: QueryEnv, shot: OrdnanceShot, mode: FireMode, side: SideId, opts: OrdnanceFireOpts = {}): ShotCtx {
  const g = pieceOf(env, shot.weapon);
  const def = shotWeaponOf(env, g)!;
  const firer = g.loc.kind === 'held' ? g.loc.by : g.id;
  const hex = hexOf(env.state, g)!;
  const loc = locOf(env.state, g)!;
  const map = statics(env).map;
  const range = map.distance(hex, hexOfLoc(shot.target));
  const spines = shot.ca !== undefined ? pieceArcChange(env, g.id, opts.caFrom ?? coveredArc(g), shot.ca) : 0;
  // Spotted Fire traces the LOS from the Spotter's Location (full ASL, ASLRB C9.3); a shot without one from the firer's.
  const spotterAt = (shot.spotter !== undefined && env.state.pieces[shot.spotter] ? locOf(env.state, env.state.pieces[shot.spotter]!) : undefined) ?? undefined;
  const losFrom = spotterAt ?? loc;
  const los = ordnanceLos(env, losFrom, shot);
  const manner = env.state.pieces[firer];
  const targetVehicle = shot.targetType === 'VTT' ? (shot.targetUnit ?? vttTargetAt(env, shot.target, side, opts.moving)) : undefined;
  const asLight = env.query('ordnance.asLightMortar', { weapon: g.id, ...(shot.helper !== undefined ? { helper: shot.helper } : {}), ...(shot.asHero ? { asHero: true as const } : {}) }, false);
  return {
    shot,
    side,
    mode,
    weapon: g.id,
    def,
    firer,
    hex,
    ...(loc !== hex ? { loc } : {}),
    ...(spotterAt !== undefined ? { losFrom: spotterAt } : {}),
    target: shot.target,
    range,
    spines,
    ...(opts.moving ? { moving: opts.moving } : {}),
    ...(opts.movingInfo ? { movingInfo: opts.movingInfo } : {}),
    hindrance: los.hindrance,
    ...(targetHexHindrance(los, hexOfLoc(shot.target)) ? { targetHindrance: targetHexHindrance(los, hexOfLoc(shot.target))! } : {}),
    // Any squad, HS or SMC fires a Light Mortar with no detriment (SK4 4.5); a vehicle's crew mans its own MA.
    nonQualified: env.query(
      'ordnance.nonQualified',
      { weapon: g.id, firer, ...(shot.helper !== undefined ? { helper: shot.helper } : {}), asLight },
      !def.light && !def.vehicle && !asLight && (!manner || mmc(env, manner)?.kind !== 'crew'),
    ),
    ...(asLight ? { asLightMortar: true as const } : {}),
    // A special rule may let some units fire a captured weapon without the penalties (S27 SSR 3).
    captured: isCaptured(env, g) && !capturedUseExempt(env, g.id, firer),
    // Against a vehicle the natural round is AP (SK4 6.2); HE where the weapon has no AP.
    ammo: shot.ammo ?? (shot.targetType === 'VTT' && def.ammo.ap && !def.latw ? 'AP' : defaultAmmo(env, g, def)),
    // The vehicle firing its MA (the weapon itself) or, full ASL, its Secondary Armament (a weapon it holds).
    ...(def.vehicle || def.maMg ? { firerVehicle: firer } : {}),
    ...(targetVehicle ? { targetVehicle } : {}),
  };
}

/** Where a shot's LOS starts: the Spotter's Location for Spotted Fire (full ASL, ASLRB C9.3), else the firer's. */
export const shotLosFrom = (sc: Pick<ShotCtx, 'losFrom' | 'loc' | 'hex'>): LocId => sc.losFrom ?? sc.loc ?? sc.hex;
const NO_LOS: LosTrace = { clear: true, hindrance: 0, parts: [] };
/** The LOS of `shot` from `from` (`'ordnance.los'`): the target hex centre in the Starter Kit. */
export const ordnanceLos = (env: QueryEnv, from: LocId, shot: OrdnanceShot): LosTrace => env.query('ordnance.los', { from, shot }, env.query('los.trace', { from, to: shot.target }, NO_LOS));

/** A shot event without a Spotter that `viewer` cannot see (full ASL Spotted Fire; the Starter Kit has none). */
function withoutSecretSpotter(ev: GameEvent, viewer: SideId | null, env: QueryEnv): GameEvent {
  const p = ev.payload as { spotter?: PieceId };
  if (p.spotter === undefined) return ev;
  const s = env.state.pieces[p.spotter];
  if (s && isVisibleTo(env, s, viewer)) return ev;
  const { spotter: _s, ...rest } = p;
  return { ...ev, payload: rest };
}

/** What a Vehicle Target Type shot aims at in a Location: the enemy vehicle there, or what `'ordnance.vttStack'` names. */
export function vttTargetAt(env: QueryEnv, target: LocId, side: SideId, moving?: PieceId[]): PieceId | undefined {
  return enemyVehicleAt(env, target, side, moving)?.id ?? env.query('ordnance.vttStack', { target, side }, null) ?? env.query('ordnance.wreckTargets', { target, side }, [])[0];
}

/** The one enemy vehicle (not a wreck) in a hex, if any (SK4 3.3.2: a side has one vehicle per hex). */
export function enemyVehicleAt(env: QueryEnv, hex: HexId, side: SideId, moving?: PieceId[]): Piece | undefined {
  const there = Object.values(env.state.pieces)
    .filter((p) => p.side !== side && locOf(env.state, p) === hex && defOf(env, p).kind === 'vehicle' && p.tags['wreck'] !== true)
    .sort(byId);
  // During an enemy move the vehicle aimed at by default is the one moving (Defensive First Fire, SK4 3.3.3).
  return there.find((p) => moving?.includes(p.id)) ?? there[0];
}

/**
 * Whether the target's TEM is a To Hit DRM (case 17 "TEM (NA for ATT)"; ASLRB C6.8 Case Q): on the Infantry and the
 * Vehicle Target Type, a vehicle in Motion included. On the Area Target Type it modifies the IFT DR instead.
 */
export const temOnToHit = (sc: ShotCtx) => sc.shot.targetType === 'ITT' || sc.shot.targetType === 'VTT';

/**
 * Who a Woods-Road hex's TEM is judged for: the moving Infantry unit that entered it along the road, or, on the Vehicle
 * Target Type, the vehicle, which is always on the road there (ASLRB B13.31): either has the woods TEM only against a
 * firer whose LOS crosses the woods art.
 */
export function woodsRoadMover(env: QueryEnv, sc: ShotCtx): ShotCtx['movingInfo'] {
  if (sc.shot.targetType === 'VTT' && isWoodsRoad(env, hexOfLoc(sc.target))) return { ...sc.movingInfo, assault: !!sc.movingInfo?.assault, viaRoadIntoWoodsRoad: true };
  return sc.movingInfo;
}

/** The To Hit number and Critical Hit number of a shot, or null when the chart has no entry. */
export function toHitNumber(env: QueryEnv, sc: ShotCtx): ToHitNumber | null {
  if (sc.shot.targetType === 'IFE' || sc.shot.targetType === 'CAN') return null;
  // A LATW's own To Hit Table (counter back), at Infantry or a vehicle; its Critical Hit is an original 2 that hits (SK4 6.1).
  if (sc.def.latw) {
    // Its WP (full ASL, ASLRB C13.46) is an Area Target Type shot on the same table.
    const th = sc.shot.targetType === 'ITT' || sc.shot.targetType === 'VTT' || (sc.shot.targetType === 'ATT' && sc.ammo === 'WP') ? sc.def.latw.th[sc.range] : undefined;
    return th === undefined ? null : { th, ch: 2, red: false };
  }
  return env.query('ordnance.thNumber', sc, chartToHit(env, sc));
}

/** An IFT result as a log line or a choice names it: "1KIA", "K/2", "1MC", "PTC". */
export const iftResultLabel = (r: IftResult): string => (r.kind === 'KIA' ? `${r.n ?? 1}KIA` : r.kind === 'K' ? `K/${r.n ?? 0}` : r.kind === 'MC' ? `${r.n ?? 0}MC` : r.kind);

/** The Starter Kit To Hit Chart's number for a shot (SK4 3.2.4), or null where the chart has none. */
export function chartToHit(env: QueryEnv, sc: ShotCtx, range = env.query('ordnance.thRange', sc, sc.range)): ToHitNumber | null {
  // IFE and Canister make no To Hit DR (SK4 6.8; ASLRB C8.4).
  if (sc.shot.targetType === 'IFE' || sc.shot.targetType === 'CAN') return null;
  const entry = statics(env).tables.toHit(sc.def, sc.shot.targetType, range);
  if (!entry) return null;
  const red = env.query('ordnance.redTh', sc, false);
  // A MG firing as ordnance has no Critical Hit (chart note Ω).
  const noCh = sc.def.type === 'MG';
  return { th: red ? (entry.red ?? entry.black) : entry.black, ch: noCh ? 0 : red ? (entry.chRed ?? entry.ch) : entry.ch, red };
}

/**
 * The Starter Kit reading of a To Hit DR (SK4 6.1): a hit on a Final DR ≤ the To Hit number; a Critical Hit on an Original
 * 2 that hits on the Area or Vehicle Target Type or a LATW's table, else on a Final DR ≤ the Critical Hit number.
 */
export function chartThOutcome(sc: ShotCtx, original: number, final: number, th: number, ch: number): ThOutcome {
  const hit = final <= th;
  return { hit, ch: hit && ch > 0 && (sc.shot.targetType === 'ATT' || sc.shot.targetType === 'VTT' || sc.def.latw ? original === 2 : final <= ch) };
}

/**
 * The To Hit DRM notes of a shot for its log line, each labelled with the lettered To Hit Case it stands for where the
 * ruleset names one (`'ordnance.thCase'`; full ASL C5, C6), as the shot preview shows them.
 */
export function thDrmNotes(env: QueryEnv, sc: ShotCtx, res: QueryResult<number>): { id: string; label?: string }[] {
  return drmNotes(res).map((n) => ({ ...n, ...(n.label ? { label: thCaseLabel(env, sc, n.id, n.label) } : {}) }));
}

/** `label` preceded by the lettered To Hit Case contribution `id` stands for (full ASL), as it is shown to players. */
export function thCaseLabel(env: QueryEnv, sc: ShotCtx, id: string, label: string): string {
  const c = env.query('ordnance.thCase', { id, sc }, null);
  // A label that already names its Case (a Dashing unit's "Case J") is shown as it is.
  return c && !label.includes(`Case ${c}`) ? `Case ${c}: ${label}` : label;
}

/**
 * Targets of a shot at a hex: the moving stack during the MPh, otherwise the personnel there (`fireTargetsAt`: everyone in a
 * Melee hex; the firer's own Infantry too unless the shot comes from inside that Location). An Area Target Type hit "can
 * potentially affect all units in the hex" (SK4 3.2.4), so it attacks the vehicles there too (SK4 7.11, 7.12). An Infantry
 * Target Type hit attacks the vulnerable crews of the AFV there, never the AFV (`ordnance.ittCrew`; SK4 3.2.4, 7.12).
 */
function shotTargets(env: QueryEnv, side: SideId, target: HexId, moving?: PieceId[], targetVehicle?: PieceId, from?: LocId, area = false): PieceId[] {
  // A Vehicle Target Type hit affects that vehicle alone (SK4 3.2.4).
  if (targetVehicle) return env.state.pieces[targetVehicle]?.loc.kind === 'hex' ? [targetVehicle] : [];
  // A mover wrecked on its way is no longer a target (sk1 buildAttack).
  if (moving) return moving.filter((u) => env.state.pieces[u]?.loc.kind === 'hex' && env.state.pieces[u]?.tags['wreck'] !== true);
  return fireTargetsAt(env, target, side, from === target, from ? [from] : undefined)
    .filter((p) => isPersonnelDef(defOf(env, p)) || (isVehicleDef(defOf(env, p)) && p.tags['wreck'] !== true && (area || env.query('ordnance.ittCrew', { vehicle: p.id, target, ...(from ? { from } : {}) }, false))))
    .map((p) => p.id)
    .sort();
}

/**
 * Whether a shot of this Target Type and ammunition gives each concealed unit at a Location with Known units its own To
 * Hit number, Case K's +2 (A12.13, A12.121 EX): the Infantry Target Type, and the Area Target Type (C3.331: "All other TH
 * DRM apply ... in the normal manner vs each applicable target"; its EX hits the Known squads once the DR is "low enough
 * to hit the concealed squad"); never SMOKE/WP, where Case K applies only when no unit there is Known (C6.2 EXC), nor the
 * Vehicle Target Type, whose hit reaches its one vehicle.
 */
export const caseKPerUnit = (targetType: string, ammo: AmmoKind): boolean => targetType === 'ITT' || (targetType === 'ATT' && !isSmokeAmmo(ammo));

/**
 * A Panzerfaust hit on Infantry affects one unit in the hex (SK4 4.4.2): the one the firer named when it
 * mans a Gun or SW (`shot.targetUnit`), otherwise one picked at random (a dr until it falls on one).
 */
function pfTarget(ctx: Ctx, sc: ShotCtx, targets: PieceId[]): PieceId[] {
  if (sc.def.type !== 'PF' || sc.shot.targetType !== 'ITT' || targets.length <= 1) return targets;
  const named = sc.shot.targetUnit;
  if (named && targets.includes(named) && ctx.query('pf.namedTarget', { side: sc.side, unit: named }, swHeldBy(ctx.state, named).length > 0)) return [named];
  // Full ASL: A.9 Random Selection, every unit tied for the highest dr affected (ASLRB C13.31).
  if (ctx.query('pf.randomTies', {}, false)) return ctx.proc<RandomSelectFn>(MP.randomSelect)(ctx, targets, 1, 'Panzerfaust', { ties: true });
  for (;;) {
    const dr = ctx.roll(`Panzerfaust: which unit (1-${targets.length})`, 1).total;
    if (dr <= targets.length) return [targets[dr - 1]!];
  }
}

/** The leadership DRM a directing leader gives the firer (his printed DRM, as the rules adjust it). */
const directorDrm = (env: QueryEnv, leader: PieceId, firer: PieceId) => env.query('unit.leadership', { unit: leader, for: firer }, smc(env, pieceOf(env, leader))?.leadership ?? 0);

/** A BAZ, PSK (or PF) fired from inside a building brings Backblast or the +2 DRM; a PIAT does not (SK4 4.4.3). */
const hasBackblast = (env: QueryEnv, def: GunDef) => env.query('ordnance.hasBackblast', { def }, !!def.latw && def.type !== 'PIAT');
/** A building a BAZ/PSK fired from has Backblast (SK4 4.4.3), except a PTO hut (SK4 8.2.1: "no Backblast penalty for firing from a hut"). */
const backblastHex = (env: QueryEnv, hex: HexId) => isBuildingHex(env, hex) && !terrainOf(env, hex).building;
/** The Backblast a BAZ/PSK/PF fired from Location `loc` brings (`'ordnance.backblastAt'`): in a building the choice (SK4 4.4.3, 8.2.1). */
export const backblastFrom = (env: QueryEnv, loc: LocId, firer?: PieceId): 'choice' | 'desperation' | null =>
  env.query('ordnance.backblastAt', { loc, ...(firer !== undefined ? { firer } : {}) }, backblastHex(env, hexOfLoc(loc)) ? 'choice' : null);
/** The holder of a held weapon. */
const holderIdOf = (w: Piece | undefined): PieceId | undefined => (w?.loc.kind === 'held' ? w.loc.by : undefined);
/** The Backblast firing this weapon where it is now brings: a BAZ or PSK (not a PIAT) in a building (not a hut), or full ASL's Desperation (C13.81). */
export function latwBackblast(env: QueryEnv, weapon: PieceId): 'choice' | 'desperation' | null {
  const w = env.state.pieces[weapon];
  const d = w ? ordnanceOf(env, w) : null;
  const at = w ? locOf(env.state, w) : null;
  return !!d && !!at && hasBackblast(env, d) ? backblastFrom(env, at, holderIdOf(w)) : null;
}
/** The Backblast of a shot (`backblastFrom` of its firer's Location), null for a weapon without one. */
const shotBackblast = (env: QueryEnv, sc: ShotCtx) => (hasBackblast(env, sc.def) ? backblastFrom(env, locOf(env.state, pieceOf(env, sc.firer)) ?? sc.hex, sc.firer) : null);
/** A Light Anti-Tank Weapon (SK4 4.4): a BAZ/PSK/PIAT on its own To Hit Table, or an ATR (4.4.4) on the chart's ATR row. */
const isLatw = (def: GunDef) => !!def.latw || def.type === 'ATR';

/**
 * Why a leader may not modify this weapon's To Hit DR, or null. A leader affects the To Hit DR of
 * ordnance SW only, a Light Mortar or a LATW (ASL A7.531; SK4 is silent), never a Gun's or a
 * vehicle's, unless a special rule says so (`ordnance.leaderDirects`, S23 SSR 2). He must stand in the
 * weapon's hex, Good Order and unpinned, not have used a weapon himself, and not fire it himself.
 */
export function ordnanceDirectorIllegal(env: QueryEnv, weapon: PieceId, leader: PieceId, side: SideId, targetType: TargetType): string | null {
  const g = env.state.pieces[weapon];
  const def = g ? shotWeaponOf(env, g) : null;
  const l = env.state.pieces[leader];
  if (!g || !def) return 'Not a Gun';
  if (!l || !smc(env, l) || l.side !== side) return 'Director must be a friendly leader';
  if (targetType === 'IFE') return 'Leadership never modifies IFE';
  const ruled = env.query('ordnance.directorIllegal', { weapon, leader, side }, null);
  if (ruled) return ruled;
  if (!def.light && !def.latw && !env.query('ordnance.leaderDirects', { weapon, leader }, false)) return 'A leader modifies the To Hit DR of SW ordnance only, never a Gun\'s (ASL A7.531)';
  return swDirectorIllegal(env, leader, side, hexOf(env.state, g), g.loc.kind === 'held' ? g.loc.by : g.id);
}

/**
 * The leader's side of directing an ordnance SW shot fired from `hex` by `firer` (ASL A7.531): a friendly leader in
 * that hex, Good Order and unpinned, who has not used a weapon this phase and is not the firer. Shared with the
 * Panzerfaust, whose weapon only exists once its check is made.
 */
export function swDirectorIllegal(env: QueryEnv, leader: PieceId, side: SideId, hex: HexId | null | undefined, firer: PieceId): string | null {
  const l = env.state.pieces[leader];
  if (!l || !smc(env, l) || l.side !== side) return 'Director must be a friendly leader';
  if (hexOf(env.state, l) !== hex) return 'Director must be in the firer\'s hex';
  if (isBroken(l) || isPinned(l) || !isGoodOrder(env, l)) return 'Director must be Good Order and unpinned';
  if (l.tags[T.firedSw]) return 'A leader who used a weapon this phase cannot direct fire';
  if (firer === l.id) return 'A leader cannot direct his own fire';
  return null;
}

/**
 * Why a Gun, Mortar or LATW cannot fire at all in `mode`, whatever the target: who mans it, a malfunction, having
 * moved or been manhandled before the AFPh. The wheel greys its "Fire …" entry with this reason (otherwise
 * a Mortar that moved can be lined up in the AFPh, and only the shot itself says it cannot fire).
 * Not for a vehicle's Main Armament, which the vehicle rules judge.
 */
/**
 * A HS or crew fires one weapon "but forfeits its own FP" (SK4 4.0): in a fire phase it uses one or the other. Having
 * fired its own FP this phase it may not fire a Gun, Mortar or LATW too, not even later in the MPh, since only Small
 * Arms, MG and IFE fire as Subsequent First Fire (ASLRB A8.3). A squad fires one weapon at no cost to its own FP.
 * Prep Fire marks "the firing unit (and Weapon)" (SK4 3.2.2) and only units "which did not fire in the PFPh" fire in
 * the AFPh (ASLRB A3.5), so one that fired its own FP in the PFPh fires its weapon in the AFPh no more than in the PFPh.
 */
function ownFpSpent(env: QueryEnv, manner: Piece, what: string, mode: FireMode): string | null {
  const kind = mmc(env, manner)?.kind;
  if (kind !== 'hs' && kind !== 'crew') return null;
  const unit = kind === 'hs' ? 'half-squad' : 'crew';
  if (firedOwnFpThisPhase(env, manner.id)) return `A ${unit} that fired its own FP this phase may not also fire its ${what}`;
  // An Opportunity Firer's Prep Fire marker is from this AFPh (ASLRB A7.25): the check above judges it.
  if (mode === 'advancing' && fireMarker(manner) === 'prep' && !opportunityFirer(env, manner.id)) return `A ${unit} that fired its own FP in the PFPh may not fire its ${what} in the AFPh`;
  return null;
}

/**
 * A unit's weapon uses this phase other than this weapon: weapons it holds that fired (marked, or unmarked with ROF
 * kept) and uses whose weapon is gone (a SW destroyed, a PF check; SK4 4.4.2). A HS, crew or SMC fires one weapon a
 * phase and a squad at most two, the second only while its own FP is unspent (SK4 4.0; ASLRB A7.35, A7.351). The
 * same weapon firing again with ROF is not another use. A squad manning a Gun is left to the Gun rules: only its SW
 * (a Mortar, a LATW, a MG fired as ordnance) count against it here.
 */
function otherWeaponUsed(env: QueryEnv, manner: Piece, g: Piece, light: boolean, what: string): string | null {
  const others = swHeldBy(env.state, manner.id).filter((w) => w.id !== g.id && (firedMarker(w) || w.tags[T.rofFired] !== undefined)).length;
  const used = others + ((manner.tags[T.swDestroyed] as number | undefined) ?? 0) + (manner.tags[T.mgHelped] ? 1 : 0);
  if (used === 0) return null;
  const kind = mmc(env, manner)?.kind;
  if (kind === 'hs' || kind === 'crew' || smc(env, manner)) return `A ${kind === 'hs' ? 'half-squad' : kind === 'crew' ? 'crew' : 'SMC'} that used another weapon this phase may not also fire its ${what}`;
  if (kind === 'squad' && light) {
    if (used >= 2) return 'A squad may use at most two SW per phase';
    if (firedOwnFpThisPhase(env, manner.id) || manner.tags[T.ownFpForfeit]) return 'A squad that fired its own FP may use only one SW';
  }
  return null;
}

/**
 * Why `weapon` may not attack the moving stack again now, in Defensive First Fire, or null: no more attacks in the stack's
 * Location than the MF/MP it spent there (SK1 3.3.1; ASLRB A8.1, A8.3). A weapon that kept Rate of Fire may fire again,
 * but only once the stack has spent another MF there; a stack that ends its move with MF left offers no new one. The shot
 * composer and the wheel grey a Gun or Mortar with this reason rather than offer a shot the Defensive First Fire refuses.
 */
export function ordnanceShotLimit(env: QueryEnv, weapon: PieceId, director?: PieceId): string | null {
  const ms = moveState(env);
  if (!ms || !ms.hex) return null;
  for (const id of [...weaponShotIds(env, weapon), ...(director !== undefined ? [director] : [])]) {
    const again = shotRefusal(env, ms, id);
    if (again) return again;
  }
  return null;
}

export function ordnanceWeaponIllegal(env: QueryEnv, weapon: PieceId, mode: FireMode, side: SideId): string | null {
  const g = env.state.pieces[weapon];
  const def = g ? shotWeaponOf(env, g) : null;
  // A vehicle's weapons are judged by the vehicle rules (an MA MG's To Kill shot in `ordnanceIllegal`).
  if (!g || !def || def.vehicle || def.maMg) return null;
  const what = weaponName(def);
  if (g.side !== side) return `Not your ${what}`;
  if (g.loc.kind !== 'held') return def.light ? `Nobody possesses the ${what}` : 'The Gun is not manned';
  const manner = pieceOf(env, g.loc.by);
  if (!mmc(env, manner) && !(def.light && smc(env, manner)) && !env.query('gun.smcMans', { gun: g.id, unit: manner.id }, false)) return 'Only a MMC may fire a Gun';
  if (!isGoodOrder(env, manner)) return `The ${def.light ? 'possessing' : 'manning'} unit is not in Good Order`;
  const spent = ownFpSpent(env, manner, what, mode) ?? otherWeaponUsed(env, manner, g, !!def.light, what) ?? leaderSwBar(env, manner, mode) ?? env.query('ordnance.weaponIllegal', { weapon: g.id, mode, side }, null);
  if (spent) return spent;
  if (isMalf(g)) return `The ${what} is malfunctioned`;
  const lone = loneSmcLatwIllegal(env, g, def, manner, side);
  if (lone) return lone;
  const halved = isMgOrdnance(def) ? mgHalvedFp(env, manner, mode, side, g.id) : null;
  if (halved) return halved;
  const turned = caTurnedIllegal(env, g) ?? caTurnedIllegal(env, manner);
  if (turned) return turned;
  if (mode === 'advancing' && !isLatw(def) && env.query('fire.weaponMovedForAfph', { sw: g.id, holder: manner.id }, !!(g.tags[T.moved] || manner.tags[T.moved]))) return `A ${weaponName(def)} that moved cannot fire in the AFPh`;
  if (mode === 'advancing' && (g.tags[T2.manhandled] || manner.tags[T2.manhandled])) return 'A manhandled Gun cannot fire in the AFPh';
  return null;
}

/**
 * A BAZ or PSK is fired by any unbroken Infantry MMC, or by two SMC; never by a single SMC (SK4 4.4.1). A PIAT may be
 * used by a SMC at full effect (4.4.5), a PF by a SMC that passes its PF check (+2, 4.4.2). Full ASL: a hero fires one
 * alone (`ordnance.loneSmcLatw`; ASLRB A15.23). Whatever the target, so the fire entry is greyed with it too.
 */
function loneSmcLatwIllegal(env: QueryEnv, g: Piece, def: GunDef, manner: Piece, side: SideId): string | null {
  if (!def.latw || def.type === 'PIAT' || def.type === 'PF' || !smc(env, manner)) return null;
  const at = locOf(env.state, manner);
  if (!at || personnelAt(env, at, side).some((p) => p.id !== manner.id && smc(env, p) && isGoodOrder(env, p) && !isPinned(p))) return null;
  return env.query('ordnance.loneSmcLatw', { weapon: g.id, unit: manner.id }, false) ? null : `A single SMC may not fire a ${weaponName(def)}`;
}

/** What the messages call a weapon: a Gun, a Light Mortar, or a SW by its type (BAZ, ATR, MG ...). */
const weaponName = (def: GunDef) => (def.latw || def.type === 'ATR' || (def.light && def.type === 'RCL') || isMgOrdnance(def) ? def.type : def.light ? 'Mortar' : 'Gun');

/**
 * Why an Infantry MG may not fire as ordnance now: the attack must be made "without any form of halved FP penalty"
 * (SK4 4.1; ASLRB A9.61), so not in the AFPh (SK1 3.5), not by a pinned unit (3.2.1), not by a lone SMC (4.1),
 * and not as Subsequent First Fire or FPF (3.3.1). A MG marked First Fire fires no more in the DFPh at full FP
 * either; the fire marker check below covers that.
 */
function mgHalvedFp(env: QueryEnv, manner: Piece, mode: FireMode, side: SideId, mg: PieceId, helper?: PieceId | null): string | null {
  const why = `A MG fires as ordnance only without halved FP (${ruleRef(env, 'SK4 4.1', 'ASLRB A9.61')})`;
  // A vehicle's MA MG: the AFPh halving of vehicular MG fire "does not apply to ... MA attempting a To Kill DR as ordnance"
  // (ASLRB D3.53); a vehicle neither pins nor uses SFF/FPF.
  if (isVehicleDef(defOf(env, manner))) return null;
  // An Opportunity Firer's MG is not halved in the AFPh (full ASL, ASLRB A7.24, A7.25).
  if (mode === 'advancing' && !opportunityFirer(env, mg)) return `${why}: all fire is halved in the AFPh`;
  if (mode === 'subsequentFirst' || mode === 'fpf') return `${why}: Subsequent First Fire and FPF are halved`;
  if (isPinned(manner)) return `${why}: a pinned unit fires at half FP`;
  const hex = locOf(env.state, manner);
  if (smc(env, manner) && hex) {
    // `helper` undefined: whether any second SMC could help (the wheel's question); null: none named; else the one named.
    if (helper === undefined) {
      if (!personnelAt(env, hex, side).some((p) => p.id !== manner.id && smc(env, p) && !mgHelperIllegal(env, mg, p.id, mode, side))) return `${why}: a lone SMC fires a MG at half FP`;
    } else if (helper === null) return `${why}: a lone SMC fires a MG at half FP (name a second SMC to fire it with him)`;
    else {
      const bad = mgHelperIllegal(env, mg, helper, mode, side);
      if (bad) return bad;
      if (isPinned(pieceOf(env, helper))) return `${why}: a pinned unit fires at half FP`;
    }
  }
  return null;
}

function ordnanceIllegal(env: QueryEnv, shot: OrdnanceShot, mode: FireMode, side: SideId, moving?: PieceId[]): string | null {
  // No shot at a Location holding only the firer's own units, the Area Target Type included (ASLRB A7.4, C3.33).
  const ownOnly = friendlyOnlyTarget(env, shot.target, side);
  if (ownOnly && !env.query('ordnance.friendlyTargetOk', shot, false)) return ownOnly;
  const g = env.state.pieces[shot.weapon];
  const def = g ? shotWeaponOf(env, g) : null;
  if (!g || !def) return 'Not a Gun';
  const what = def.sa ? 'Secondary Armament' : def.vehicle ? 'Main Armament' : weaponName(def);
  if (g.side !== side) return `Not your ${what}`;
  let manner: Piece;
  if (def.vehicle) {
    // A vehicle's MA is manned by its inherent crew (SK4 7.2): the vehicle rules say whether it may fire. Full ASL: so is its
    // Secondary Armament, a weapon the vehicle holds (ASLRB D1.34).
    const why = env.query('ordnance.maIllegal', { shot, mode, side, ...(moving ? { moving } : {}) }, null);
    if (why) return why;
    manner = g.loc.kind === 'held' ? pieceOf(env, g.loc.by) : g;
  } else if (def.maMg) {
    // A vehicle's MA MG (SK4 4.1; ASLRB D3.54): the vehicle fires it as it fires the MG on the IFT (its crew, arc, markers,
    // Motion), judged by the vehicle MG rules.
    manner = pieceOf(env, (g.loc as { by: PieceId }).by);
    const why = env.query('fire.illegal', { decl: { units: [], sw: [g.id], target: shot.target }, mode, side, ...(moving ? { moving } : {}) }, null);
    if (why) return why;
  } else {
    if (g.loc.kind !== 'held') return def.light ? `Nobody possesses the ${what}` : 'The Gun is not manned';
    manner = pieceOf(env, g.loc.by);
    // A Light Mortar is fired by a squad, HS or SMC (SK4 4.5); a Gun by a MMC.
    if (!mmc(env, manner) && !(def.light && smc(env, manner)) && !env.query('gun.smcMans', { gun: g.id, unit: manner.id }, false)) return 'Only a MMC may fire a Gun';
    const spent = ownFpSpent(env, manner, what, mode) ?? otherWeaponUsed(env, manner, g, !!def.light, what);
    if (spent) return spent;
    // A leader who directed fire this phase may not use a SW in it (SK1 4.0, ASLRB A9.12): Light Mortar, LATW, MG as ordnance.
    const bar = leaderSwBar(env, manner, mode);
    if (bar) return bar;
    // A BAZ is fired by any unbroken Infantry MMC, or by two SMC; never by a single SMC (SK4 4.4.1). A PIAT
    // may be used by a SMC at full effect (4.4.5), a PF by a SMC that passes its PF check (+2, 4.4.2).
    const lone = loneSmcLatwIllegal(env, g, def, manner, side);
    if (lone) return lone;
    if (!isGoodOrder(env, manner)) return `The ${def.light ? 'possessing' : 'manning'} unit is not in Good Order`;
  }
  if (isMalf(g)) return `The ${what} is malfunctioned`;
  const turned = caTurnedIllegal(env, g) ?? caTurnedIllegal(env, manner);
  if (turned) return turned;
  const map = statics(env).map;
  if (!locExists(env, shot.target)) return 'Unknown target hex';
  const sc = shotContext(env, shot, mode, side, moving ? { moving } : {});
  // A Gun or MA may fire into its own hex, which is part of its Covered Arc (SK4 3.2.4; a vehicle's Bounding First Fire
  // "including vs units in the AFV's own hex", SK4 3.3.2.2; ASLRB C3.2 and its Q&A). Only the Area Target Type may not.
  if (sc.range === 0) {
    const own = env.query('ordnance.ownHex', { weapon: g.id, targetType: shot.targetType }, shot.targetType === 'ATT' ? 'The Area Target Type cannot be used in the firer’s own hex' : null);
    if (own) return own;
  }
  if (shot.deliberateImmobilization) {
    const why = env.query('ordnance.deliberateImmobilization', { sc, mode, side }, 'Deliberate Immobilization is a full ASL rule (ASLRB C5.7)');
    if (why) return why;
  }
  if (shot.underbelly) {
    const why = env.query('ordnance.underbelly', { sc, mode, side }, 'Underbelly Hits are a full ASL rule (ASLRB D4.3)');
    if (why) return why;
  }
  if (shot.trailer) {
    const why = env.query('ordnance.trailer', { sc, mode, side }, 'Trailers are a full ASL rule (ASLRB C10.41)');
    if (why) return why;
  }
  if (shot.targetType === 'VTT') {
    // The Vehicle Target Type is fired at one enemy vehicle that is not a wreck (SK4 3.2.4); never by a Mortar.
    const tv = sc.targetVehicle ? env.state.pieces[sc.targetVehicle] : undefined;
    // Full ASL: at a 5/8" "?" stack the shot is declared whatever is beneath it (C3.31 "even if HIP/concealed"; A12.11, A12.2).
    const atStack = !!tv && locOf(env.state, tv) === shot.target && env.query('ordnance.vttStack', { target: shot.target, side }, null) !== null && (tv.id === env.query('ordnance.vttStack', { target: shot.target, side }, null) || !env.query('piece.visibleTo', { piece: tv.id, viewer: side }, true));
    const atWreck = !!tv && env.query('ordnance.wreckTargets', { target: shot.target, side }, []).includes(tv.id);
    if (!atStack && !atWreck) {
      // A vehicle the firing side cannot see (hidden, or beneath a "?") is refused as an empty hex or an unknown id is, so the
      // refusal tells no secret (SK4 3.2.4: a vehicle is aimed at only as a Known unit).
      if (!tv || locOf(env.state, tv) !== shot.target || tv.side === side || defOf(env, tv).kind !== 'vehicle' || !env.query('piece.visibleTo', { piece: tv.id, viewer: side }, true)) return 'No enemy vehicle there to aim at';
      if (tv.tags['wreck']) return 'That vehicle is a wreck';
    }
    // Defensive First Fire attacks only the moving unit, never a vehicle that sits in its hex (SK4 3.3.3, ASLRB A8.1).
    if (moving && !moving.includes(tv.id)) return 'Defensive First Fire may attack only the moving unit: that vehicle is not moving';
    if (def.type === 'MTR') return 'A Mortar cannot use the Vehicle Target Type';
  } else if (isMgOrdnance(def)) return `A MG fires as ordnance only at an AFV (${ruleRef(env, 'SK4 4.1', 'ASLRB A9.6')}); at anything else it fires on the IFT`;
  if (isMgOrdnance(def)) {
    const halved = mgHalvedFp(env, manner, mode, side, g.id, shot.helper ?? null);
    if (halved) return halved;
  } else if (shot.helper !== undefined && !env.query('ordnance.twoSmc', { weapon: g.id }, false)) return `Only a SMC's MG is fired by two SMC (${ruleRef(env, 'SK1 4.1', 'ASLRB A9.12')})`;
  if (shot.asHero && !env.query('ordnance.heroChoice', { weapon: g.id }, false)) return 'Only a hero possessing a mortar of 82mm or less chooses to fire it as a hero rather than as a light mortar (ASLRB A15.23, A21.13)';
  if (shot.at !== undefined) {
    const why = env.query('ordnance.atIllegal', { shot, side }, 'Fire traced to a hex corner is a full ASL rule (ASLRB C.5, A4.34)');
    if (why) return why;
  }
  if (shot.mpSplit !== undefined) {
    const why = env.query('ordnance.mpSplitIllegal', { shot, mode, side, ...(moving ? { moving } : {}) }, 'Splitting a moving vehicle\'s MP among shots is a full ASL rule (ASLRB C6.17)');
    if (why) return why;
  }
  if (shot.spotter !== undefined) {
    const why = env.query('ordnance.spotterIllegal', { shot, mode, side }, 'Spotted Fire is a full ASL rule (ASLRB C9.3)');
    if (why) return why;
  }
  if (shot.helper !== undefined && shot.director === shot.helper) return `${shot.helper} fires the ${isMgOrdnance(def) ? 'MG' : what} and so cannot direct it (${ruleRef(env, 'SK1 4.0', 'ASLRB A9.12')})`;
  // A mortar ≤ 82mm fired by a lone SMC as a light mortar is treated as a SW: no Covered Arc (ASLRB A21.13, C9.2).
  if (def.light || sc.asLightMortar) {
    // A SW has no Covered Arc (SK4 4.5).
    if (shot.ca !== undefined) return `A ${def.type === 'MTR' ? 'Light Mortar' : def.type} has no Covered Arc`;
  } else {
    // Within its own hex a rule may set where the Gun aims (`ordnance.ownHexAim`); none does in the Starter Kit.
    const own = sc.range === 0 ? env.query('ordnance.ownHexAim', { weapon: g.id, side, ...(moving ? { moving } : {}) }, null) : null;
    const aimHex = own && map.hex(own) ? own : caAimHex(env, sc.hex, shot.target, side);
    if (shot.ca !== undefined) {
      if (!Number.isInteger(shot.ca) || shot.ca < 0 || shot.ca > 5) return 'Covered Arc is a hexspine 0-5';
      if (isPinned(manner)) return 'A pinned Gun cannot change its Covered Arc';
      if (!pieceCovers(env, g.id, map.hex(sc.hex)!.cube, shot.ca, map.hex(aimHex)!.cube, aimHex)) return 'The target is outside the new Covered Arc';
    } else if (!pieceCovers(env, g.id, map.hex(sc.hex)!.cube, coveredArc(g), map.hex(aimHex)!.cube, aimHex)) {
      return sc.range === 0 ? `It entered this hex from outside the Covered Arc: turn the Gun to the hexside it came through first (${ruleRef(env, 'SK4 3.2.4', 'ASLRB C3.2, C3.21')})` : 'The target is outside the Covered Arc (turn the Gun first)';
    }
  }
  if (sc.def.minRange !== undefined && sc.range < sc.def.minRange) return 'Inside the minimum range';
  if (sc.def.maxRange !== undefined && sc.range > sc.def.maxRange) return isMgOrdnance(sc.def) ? `A MG fires as ordnance only within its normal range (${sc.def.maxRange} hexes, ${ruleRef(env, 'SK4 4.1', 'ASLRB A9.61')})` : sc.def.vehicle && sc.def.type === 'MG' ? `This MG MA's maximum range for To Hit purposes is ${sc.def.maxRange} hexes (ASLRB A9.61)` : 'Beyond the maximum range';
  // A LATW may Advancing Fire after moving (+2, chart case 12); a Gun or Mortar that moved may not.
  if (mode === 'advancing' && !isLatw(def) && !def.vehicle && env.query('fire.weaponMovedForAfph', { sw: g.id, holder: manner.id }, !!(g.tags[T.moved] || manner.tags[T.moved]))) return `A ${weaponName(def)} that moved cannot fire in the AFPh`;
  if (mode === 'advancing' && (g.tags[T2.manhandled] || manner.tags[T2.manhandled])) return 'A manhandled Gun cannot fire in the AFPh';
  if (shot.director !== undefined) {
    const why = ordnanceDirectorIllegal(env, shot.weapon, shot.director, side, shot.targetType);
    if (why) return why;
  }
  // A Mortar may not fire from a building (SK4 1.1.1, 6.9).
  if (sc.def.type === 'MTR' && isBuildingHex(env, sc.hex)) return 'A Mortar may not fire from a building';
  if (sc.def.type === 'MTR' && shot.targetType !== 'ATT') return 'A Mortar must use the Area Target Type';
  if (sc.def.latw && shot.targetType !== 'ITT' && shot.targetType !== 'VTT' && !(shot.targetType === 'ATT' && sc.ammo === 'WP')) return `A ${sc.def.type} fires on its own To Hit Table at units (Infantry Target Type) or at a vehicle`;
  const bb = shotBackblast(env, sc);
  if (shot.backblast !== undefined && !bb) return 'Backblast only arises firing a BAZ or PSK from inside a building';
  if (bb === 'choice' && isPinned(manner) && shot.backblast === false) return 'A pinned firer cannot take the +2 to avoid Backblast';
  if (bb === 'desperation' && shot.backblast !== true) return 'Fired from here only with the Desperation penalty: the Backblast attack on everyone in the firing Location (ASLRB C13.8, C13.81)';
  // SK4 4.4.5: "A PIAT may not fire at a unit one level lower and in an adjacent hex."
  if (sc.def.type === 'PIAT' && sc.range === 1 && (map.hex(hexOfLoc(shot.target))!.elevation ?? 0) === (map.hex(sc.hex)!.elevation ?? 0) - 1) return 'A PIAT may not fire at an adjacent unit one level lower';
  // In Final Fire a Gun fires under its manning unit's First or Final Fire marker as well as its own (SK4 3.3.3), so a
  // crew marked First Fire in the MPh leaves its unfired Gun only Intensive Fire at an adjacent hex.
  const marker = mode === 'final' && !def.vehicle ? finalFireMarker(env, g) : fireMarker(g);
  if (shot.targetType === 'IFE') {
    if (!sc.def.ife) return 'The Gun has no Infantry Firepower Equivalent';
    if (shot.ammo !== undefined) return 'IFE fires no ammunition';
    const decl = ifeDeclaration(env, shot, sc);
    return env.query('fire.illegal', { decl, mode, side, ...(moving ? { moving } : {}) }, null);
  }
  const why = ammoIllegal(env, g, sc, mode, side);
  if (why) return why;
  if (shot.targetType === 'CAN') {
    const can = env.query('ordnance.canisterIllegal', { sc, mode, side }, 'Canister is a full ASL rule (ASLRB C8.4)');
    if (can) return can;
  } else if (!toHitNumber(env, sc)) return sc.shot.targetType === 'ATT' ? 'This Gun cannot use the Area Target Type at that range' : sc.shot.targetType === 'VTT' ? 'The Vehicle Target Type has no To Hit number at that range' : 'Out of range';
  // ITT needs a Known Enemy Unit; the ATT may fire at any hex (SK4 6.11), hidden Guns included (+2, 6.4).
  if (!moving && shot.targetType === 'ITT' && knownEnemyAt(env, shot.target, side).length === 0) {
    // No Known enemy unit there: another target may be (full ASL: a roadblock, ASLRB B29.5).
    const why = env.query('ordnance.noUnitTarget', { shot, mode, side }, 'No target there');
    if (why) return why;
  }
  if (g.tags[T2.intensive]) return 'The Gun has used Intensive Fire this Player Turn';
  if (shot.intensive) {
    if (def.light) return 'A SW cannot use Intensive Fire';
    // "As if it were a light mortar" (ASLRB A21.13 EXC): a light mortar is a SW (C9.2), and a SW has no Intensive Fire.
    if (sc.asLightMortar) return 'A mortar fired as a light mortar is a SW: no Intensive Fire (ASLRB A21.13, C9.2)';
    if (sc.def.noIntensive) return 'This Gun may not use Intensive Fire ("No IF" on the counter)';
    if (!marker || marker === 'opp') return 'Intensive Fire is only possible after the Gun has fired and lost ROF';
    // "Intensive Fire cannot be used during the AFPh except by an Opportunity Firer" (ASLRB C5.6, A7.25).
    if (mode === 'advancing' && !opportunityFirer(env, g.id)) return 'No Intensive Fire in the AFPh';
    // "A unit already marked with Final Fire cannot fire during Final Fire" (SK4 3.3.3).
    if (mode === 'final' && marker === 'final') return 'The Gun is marked Final Fire';
    if (mode === 'final' && sc.range > 1 && env.query('ordnance.finalIntensiveAdjacent', sc, true)) return 'Intensive Fire in the DFPh is only possible against an adjacent hex';
    if (isPinned(manner)) return 'A pinned Gun cannot use Intensive Fire';
  } else {
    switch (mode) {
      case 'prep':
      case 'first':
        if (marker === 'opp') return 'The Gun is designated for Opportunity Fire: it fires in the AFPh (ASLRB A7.25)';
        if (marker) return 'The Gun has already fired this phase';
        break;
      case 'advancing':
        // An Opportunity Firer's weapon fires in the AFPh under its Bounding Fire counter (ASLRB A7.25).
        if (marker && marker !== 'opp') return 'The Gun has already fired this phase';
        break;
      case 'subsequentFirst':
      case 'fpf':
        return def.light ? 'A Light Mortar marked First Fire cannot fire again this MPh' : 'A Gun marked First Fire may only fire again as Intensive Fire';
      case 'final':
        if (marker === 'first' && !fireMarker(g))
          return def.light
            ? `The possessing unit is marked First Fire, and its ${what} with it: no more fire at full strength this Player Turn (${ruleRef(env, 'SK4 3.3.3', 'ASLRB A8.1, A8.4')})`
            : env.query('ordnance.finalIntensiveAdjacent', sc, true)
              ? `The manning unit is marked First Fire: its Gun may fire only as Intensive Fire at an adjacent hex (${ruleRef(env, 'SK4 3.3.3', 'ASLRB A8.41, C5.6')})`
              : 'The manning unit is marked First Fire: its Gun may fire only as Intensive Fire (ASLRB C2.241, C5.6)';
        if (marker) return 'The Gun has already fired this Player Turn';
        break;
      case 'bounding':
        // Bounding First Fire again only with ROF kept, after another MP (SK4 3.3.2.2): the vehicle rules decide.
        if (marker && marker !== 'bff') return 'The vehicle has already fired this Player Turn';
        break;
    }
  }
  return null;
}

/** A second Good Order friendly SMC in the firer's hex, so a SMC's Light Mortar is not fired by a lone SMC (SK4 4.5). */
const otherSmcHelps = (env: QueryEnv, sc: ShotCtx) =>
  personnelAt(env, locOf(env.state, pieceOf(env, sc.firer)) ?? sc.hex, sc.side).some((p) => p.id !== sc.firer && smc(env, p) && isGoodOrder(env, p) && !isPinned(p));

const WOODS_LIKE = new Set(['woods', 'jungle', 'jungle-light', 'bamboo']);
/**
 * Woods (under PTO Terrain jungle and bamboo, "treated as woods", SK4 8.2.1), a building or rubble: where the To Hit
 * chart's "woods/building" cases bite (case 1 +3, case 8 doubled, case 10 +4; ASLRB C5.11 "woods/building/rubble").
 */
export const woodsBuildingOrRubble = (env: QueryEnv, hex: HexId): boolean => {
  const t = terrainOf(env, hex).id;
  return WOODS_LIKE.has(t) || t.startsWith('rubble') || isBuildingHex(env, hex);
};
const closeName = (env: QueryEnv, hex: HexId) => (isBuildingHex(env, hex) ? 'a building' : terrainOf(env, hex).id.startsWith('rubble') ? 'rubble' : terrainOf(env, hex).name.toLowerCase());
/**
 * Case 8 doubles for a firer in woods, a building or rubble, but not for a vehicle on the road in a Woods-Road hex
 * (ASLRB C5.11; the engine keeps vehicles on the road there).
 */
const caDoubled = (env: QueryEnv, hex: HexId, vehicle: boolean, firer?: PieceId) =>
  woodsBuildingOrRubble(env, hex) && !(vehicle && isWoodsRoad(env, hex)) && !(firer !== undefined && env.query('vehicle.inBypass', { vehicle: firer, hex }, false));
/** Case 8: the Covered Arc change DRM, doubled for a firer in woods, a building or rubble. */
const caDrm = (env: QueryEnv, hex: HexId, mount: Mount, spines: number, vehicle: boolean, firer?: PieceId) => caChangeDrm(mount, spines) * (caDoubled(env, hex, vehicle, firer) ? 2 : 1);
const ifeCaDrm = (env: QueryEnv, attack: FireAttackCtx) => {
  const hex = hexOf(env.state, pieceOf(env, attack.caChange!.weapon));
  return hex ? caDrm(env, hex, attack.caChange!.mount, attack.caChange!.spines, true, attack.caChange!.weapon) : caChangeDrm(attack.caChange!.mount, attack.caChange!.spines);
};

const isBuildingHex = (env: QueryEnv, hex: HexId) => !!statics(env).map.hex(hex)?.buildingId || terrainOf(env, hex).id.startsWith('building');

/**
 * Whether a Gun may fire this ammunition on this Target Type now, whatever the target (SK4 3.2.4,
 * 6.2): available at this date and not depleted; Smoke and WP only on the Area Target Type,
 * AP/HEAT/APCR/APDS never on it; Smoke at the start of the PFPh/DFPh (before the side fires
 * anything else that phase), WP then or as Defensive First Fire.
 */
export function ammoUseIllegal(env: QueryEnv, g: Piece, def: GunDef, ammo: AmmoKind, targetType: TargetType, mode: FireMode): string | null {
  const st = ammoStatus(env, g, def, ammo);
  if (!st.available) return st.why ?? `No ${AMMO_NAME[ammo]}`;
  if (targetType === 'IFE') return 'IFE fires no ammunition';
  // Canister is fired at a vertex (or three levels of a building) with no To Hit DR, and nothing else is (ASLRB C8.4).
  if ((ammo === 'CANISTER') !== (targetType === 'CAN')) return ammo === 'CANISTER' ? 'Canister is fired at a vertex of three hexes, not on a Target Type (ASLRB C8.4)' : 'Only Canister is fired at a vertex (ASLRB C8.4)';
  if (targetType === 'CAN') return null;
  if (targetType === 'ATT') {
    if (ammo !== 'HE' && !isSmokeAmmo(ammo)) return `${AMMO_NAME[ammo]} cannot be fired on the Area Target Type`;
  } else if (isSmokeAmmo(ammo)) return `${AMMO_NAME[ammo]} is fired on the Area Target Type`;
  if (ammo === 'SMOKE' && mode !== 'prep' && mode !== 'final') return 'Smoke is fired at the start of the PFPh or DFPh';
  if (ammo === 'WP') {
    const wp = env.query('ammo.wpTiming', { gun: g.id, mode }, mode === 'advancing' ? 'WP is fired at the start of the PFPh or DFPh, or as Defensive First Fire' : null);
    if (wp) return wp;
  }
  if (isSmokeAmmo(ammo) && (mode === 'prep' || mode === 'final') && sideFiredNonSmoke(env, g)) return 'Smoke and WP are fired before any other fire this phase (SK4 6.2, ASLRB C8.5)';
  if (targetType === 'VTT') return null;
  if (!isSmokeAmmo(ammo) && ammoColumn(env, def, ammo, targetType, false) === null) return `This Gun has no ${targetType} column`;
  return null;
}

/**
 * Whether the side firing `g` has fired anything other than Smoke this PFPh/DFPh. SK4 6.2 places Ordnance Smoke "at
 * the start of the PFPh or DFPh" and WP "at the start of the PFPh or the DFPh or as Defensive First Fire"; once fire
 * other than Smoke has begun the phase has started, so no more Smoke or WP may be fired in it. ASLRB C8.5 says the
 * same: "Once any unit fires anything other than SMOKE during that PFPh/DFPh, no SMOKE may be fired during that
 * PFPh/DFPh" (C8.6: WP likewise, "prior to any friendly unit firing anything other than SMOKE"). Smoke after Smoke,
 * by the same firer or another, stays open. Any IFT attack (a unit's own FP, a SW, a MG, IFE) counts, as does an
 * ordnance shot of other ammunition, hit or miss.
 */
export function sideFiredNonSmoke(env: QueryEnv, g: Piece): boolean {
  const side = firingSideOf(env, g.id);
  return sideFiredThisPhase(env, side!) || Object.values(env.state.pieces).some((p) => !!p.tags[T2.firedNonSmoke] && firingSideOf(env, p.id) === side);
}

/** The ammunition check of a shot: `ammoUseIllegal`, and HEAT only at Infantry in a building or at a Gun. */
function ammoIllegal(env: QueryEnv, g: Piece, sc: ShotCtx, mode: FireMode, side: SideId): string | null {
  const why = ammoUseIllegal(env, g, sc.def, sc.ammo, sc.shot.targetType, mode) ?? env.query('ordnance.ammoRangeIllegal', sc, null);
  if (why) return why;
  if (sc.ammo === 'HEAT' && sc.shot.targetType !== 'VTT' && !isBuildingHex(env, hexOfLoc(sc.shot.target)) && !enemyGunAt(env, sc.shot.target, side) && !env.query('ordnance.heatTarget', { target: sc.shot.target, side, weapon: sc.weapon }, false)) return 'HEAT may only be fired at Infantry in a building or at a Gun (or at a vehicle)';
  // SK4 8.2.1: "HEAT cannot be used against Infantry in a hut."
  if (sc.ammo === 'HEAT' && sc.shot.targetType === 'ITT' && terrainOf(env, sc.shot.target).building && !enemyGunAt(env, sc.shot.target, side)) return 'HEAT cannot be used against Infantry in a hut';
  return null;
}

const enemyGunAt = (env: QueryEnv, hex: HexId, side: SideId) =>
  Object.values(env.state.pieces).some((p) => p.side !== side && p.loc.kind !== 'eliminated' && gun(env, p) && locOf(env.state, p) === hex);

/** A Gun's IFE shot as an ordinary fire declaration (the Gun alone; no leadership, SK4 6.8). */
export function ifeDeclaration(env: QueryEnv, shot: OrdnanceShot, sc: ShotCtx): FireDeclaration {
  return {
    units: [],
    sw: [shot.weapon],
    target: shot.target,
    // Full ASL vertex aiming (ASLRB C.5, A4.34): the IFE's LOS goes to the corner the shot names, as any other fire's.
    ...(shot.at ? { at: { [hexOfLoc(shotLosFrom(sc))]: shot.at } } : {}),
    ...(sc.spines > 0 ? { caChange: { weapon: shot.weapon, spines: sc.spines, mount: sc.def.mount } } : {}),
    ...(shot.armorLeader ? { armorLeader: true as const } : {}),
    // Full ASL: the second SMC firing a SMC's crew-served Gun with him fires its IFE too, and so uses a SW (ASLRB A21.13).
    ...(shot.helper !== undefined && env.query('ordnance.twoSmc', { weapon: shot.weapon }, false) ? { mgHelpers: { [shot.weapon]: shot.helper } } : {}),
  };
}

/** Residual FP left by an ordnance hit (SK4 3.3.5): half the column, one column less per positive outside DRM. */
function placeOrdnanceResidual(ctx: Ctx, target: HexId, column: number, outsidePoints: number, bonusColumns = 0) {
  const fp = residualFpLeft(ctx, column, outsidePoints, bonusColumns);
  const existing = (ctx.state.hexMarkers[target]?.['residualFp'] as number | undefined) ?? 0;
  if (fp > existing) ctx.emit('hex.marker', { hex: target, key: 'residualFp', value: fp, residual: { column, outside: outsidePoints, bonus: bonusColumns } });
}

/**
 * A Smoke or WP hit places a ⅝" counter in the target hex (SK4 1.2.5, 6.2): full in the PFPh (+3
 * Smoke, +2 WP), Dispersed in the DFPh or as Defensive First Fire (+2 Smoke, +1 WP). It joins any
 * counters already there: there is no limit on SMOKE counters in a hex, and their DRM add up to at most
 * +3 (ASLRB A24.2), each dispersing on its own side's schedule.
 */
function placeOrdnanceSmoke(ctx: Ctx, sc: ShotCtx, hex: HexId, ammo: AmmoKind, side: SideId) {
  const kind = ammo === 'WP' ? 'wp' : 'smoke';
  const dispersed = ctx.query('ordnance.smokeDispersed', sc, false);
  const inside = ctx.query('ordnance.smokeInside', { sc }, false);
  const m = ctx.state.hexMarkers[hex];
  for (const e of smoke58Markers(hex, m, [...smoke58Counters(m), { kind, dispersed, side, ...(inside ? { inside: true as const } : {}) }])) ctx.emit('hex.marker', e);
  ctx.emit('sk2.smoke.placed', { hex, kind, dispersed, side });
}

/**
 * Units hit by WP take a NMC with the TEM subtracted from the DR; a Mortar's Air Burst in woods adds
 * +1 instead; a WP Critical Hit adds the positive TEM (SK4 6.2).
 */
function wpEffect(ctx: Ctx, sc: ShotCtx, { ch }: HitInfo, targets: PieceId[]) {
  const units = targets.filter((u) => ctx.state.pieces[u]?.loc.kind === 'hex');
  if (units.length === 0) return;
  const tem = ctx.query('hex.tem', { hex: sc.target }, 0);
  const airBurst = ctx.query('ordnance.airBurst', sc, false);
  const mod = airBurst ? 1 : ch ? Math.max(0, tem) : -tem;
  ctx.emit('sk2.ordnance.wp', { weapon: sc.weapon, target: sc.target, units, mod, ch, airBurst });
  ctx.proc<CheckGroupFn>(MP.checkGroup)(ctx, units, { kind: 'MC', mod, reason: ch ? 'WP Critical Hit NMC' : 'WP NMC' });
}

/** The fire marker a shot by `weapon` leaves (as `markFirers` decides it). */
const markerFor = (env: QueryEnv, mode: FireMode, weapon: PieceId): 'prep' | 'adv' | 'first' | 'final' | 'bff' =>
  mode === 'prep' ? 'prep' : mode === 'advancing' ? afphMarker(env, weapon) : mode === 'bounding' ? 'bff' : mode === 'first' ? 'first' : 'final';

/**
 * What the Original To Hit DR (a Canister's IFT DR, ASLRB C8.4) does to the weapon: breakdown (SK4 6.12), Low Ammo (SK4
 * 7.2.1) and the Depletion Number of the ammunition fired (SK4 6.2).
 */
function shotBreakdown(ctx: Ctx, sc: ShotCtx, g: Piece, original: number): { malfunctioned: boolean; removed: boolean; lowAmmo: boolean; circledB: number; depletion: 'kept' | 'last' | 'never' | 'malf' | null; depletionN: number | null } {
  const { shot, ammo } = sc;
  // Breakdown (SK4 6.12): on the original TH DR.
  const b = ctx.query('ordnance.breakdown', sc, 12);
  const printedB = sc.def.b ?? 12;
  let malfunctioned = false;
  let removed = false;
  if (original >= b && sc.def.latw?.x !== undefined && (sc.def.b === undefined || original >= sc.def.latw.x)) {
    // A LATW is removed on an original TH DR ≥ its X# (SK4 4.4.1); a PIAT's B# malfunctions it (4.4.5). One with both (the
    // full ASL Molotov Projector: B11, X12, ASLRB C13.59) malfunctions on its B# and is removed on its X#.
    removed = true;
  } else if (original >= b) {
    // Intensive Fire, Non-Qualified or captured use, or a SW fired by an Inexperienced MMC: an original
    // DR ≥ the printed B# removes the weapon for good (SK4 6.12).
    const inexperienced = !!sc.def.light && ctx.query('unit.inexperienced', { unit: sc.firer }, false);
    if ((shot.intensive || sc.nonQualified || sc.captured || inexperienced) && original >= printedB) removed = true;
    else malfunctioned = true;
  }
  // Low Ammo (SK4 7.2.1): "A MA with a circled B# malfunctions on an original 12 TH DR and suffers Low Ammo on any other TH
  // DR greater than or equal to the circled B#"; Low Ammo makes "a new B# one less than the original circled B# and causes
  // the MA to be permanently disabled on any TH DR greater than or equal to the original circled B#".
  let lowAmmo = false;
  const circled = removed ? null : ctx.query('ordnance.lowAmmo', sc, null);
  // The circled B# is the printed one unless a rule gives another (full ASL Ammunition Shortage, ASLRB A19.131).
  const circledB = circled?.b ?? printedB;
  if (circled?.circled) {
    if (circled.under) {
      if (original >= circledB) {
        removed = true;
        malfunctioned = false;
      }
    } else if (original >= circledB && original < 12) {
      malfunctioned = false;
      lowAmmo = true;
    }
  }

  // Limited ammunition (SK4 6.2): the original TH DR against the Depletion Number. Below it the Gun
  // has the ammo; equal, for this shot only; above, it never had it and has not fired. A malfunction
  // fires the shot and uses the ammo up.
  let depletion: 'kept' | 'last' | 'never' | 'malf' | null = null;
  const depletionN = specialAmmoOf(sc.def, ammo) ? (ammoStatus(ctx, g, sc.def, ammo).depletion ?? null) : null;
  if (depletionN !== null) depletion = malfunctioned || removed ? 'malf' : original > depletionN ? 'never' : original === depletionN ? 'last' : 'kept';

  return { malfunctioned, removed, lowAmmo, circledB, depletion, depletionN };
}

/** Whether the Gun keeps its ROF after a shot whose colored die (a Canister's IFT DR, ASLRB C8.4) is `colored`; the log is told. */
function shotRof(ctx: Ctx, sc: ShotCtx, g: Piece, mode: FireMode, colored: number, broke: boolean): boolean {
  const { shot } = sc;
  // ROF (SK4 1.2.4.1, 3.2.4): kept when the colored dr is within the effective ROF, never in the AFPh ("may fire again
  // in that phase (except the AFPh)", SK4 1.2.4.1).
  const rof = ctx.query('ordnance.rof', sc, 0);
  const manner = pieceOf(ctx, sc.firer);
  // Fire on the Area Target Type by other than a Mortar consumes all of the Gun's ROF (SK4 3.2.4; ASLRB C3.33: Intensive
  // Fire excepted): said as such, not as a colored dr above a ROF of 0.
  const areaFire = shot.targetType === 'ATT' && sc.def.type !== 'MTR';
  // An Opportunity Firer keeps it (ASLRB A7.25, C5.2; the C chart's LOST ROF list: "Non-Opportunity Fire in AFPh").
  const why = shot.intensive ? 'intensive' : broke ? 'malfunction' : mode === 'advancing' && !opportunityFirer(ctx, g.id) ? 'afph' : areaFire ? 'area' : colored > rof ? 'exceeded' : isPinned(manner) ? 'pinned' : null;
  const rofKept = why === null && rof > 0;
  if (sc.def.rof || shot.intensive) ctx.emit('sk2.ordnance.rof', { weapon: g.id, colored, rof, kept: rofKept, why });
  return rofKept;
}

/**
 * A shot's markers and the weapon's state once it is resolved: fire markers, Intensive Fire, malfunction, Low Ammo, removal,
 * the Backblast attack and an FPF firer's NMC.
 */
function shotAftermath(ctx: Ctx, sc: ShotCtx, g: Piece, r: { original: number; colored: number; rofKept: boolean; malfunctioned: boolean; removed: boolean; lowAmmo: boolean; circledB: number; targets: PieceId[]; results: Record<PieceId, IftResult> }): void {
  const { shot, side, mode, ammo } = sc;
  const { original, colored, rofKept, malfunctioned, removed, lowAmmo, circledB, targets, results } = r;
  const part = { piece: g.id, firer: sc.firer, kind: 'ordnance' as const, hex: sc.hex, range: 99, dist: sc.range };
  // Markers and the Gun's state.
  // A leader who directed the shot is marked as having fired too (ASL A7.531).
  const attackForMarks: FireAttackCtx = { mode, side, target: shot.target, parts: [part], targets, hindrance: 0, ...(shot.director !== undefined ? { directors: [shot.director] } : {}), ...(shot.helper !== undefined ? { mgHelpers: { [g.id]: shot.helper } } : {}) };
  markFirers(ctx, attackForMarks, mode, false, rofKept ? [g.id] : []);
  if (!isSmokeAmmo(ammo)) setTags(ctx, g.id, { [T2.firedNonSmoke]: true });
  if (shot.intensive) setTags(ctx, g.id, { [T2.intensive]: true, [T.fire]: markerFor(ctx, mode, g.id) });
  // "A non-vehicular Gun with no ROF shown on its counter that changes its CA is marked with an Intensive Fire counter
  // after that shot and cannot fire again that Player Turn" (SK4 3.2.4). A vehicle's MA keeps its Intensive Fire.
  else if (!sc.def.rof && !sc.def.vehicle && sc.spines > 0) setTags(ctx, g.id, { [T2.intensive]: true });
  if (malfunctioned) {
    setTags(ctx, g.id, { [T.malf]: true });
    ctx.emit('sk2.gun.malf', { gun: g.id, dr: original, removed: false });
  }
  if (lowAmmo) {
    setTags(ctx, g.id, { [LOW_AMMO]: true });
    ctx.emit('sk2.gun.lowAmmo', { gun: g.id, dr: original, b: circledB });
  }
  if (removed) {
    ctx.emit('sk2.gun.malf', { gun: g.id, dr: original, removed: true });
    // A vehicle's MA is disabled for good and the vehicle Recalled (SK4 3.2.4, 7.10); a Gun or LATW leaves play.
    // Full ASL: a Secondary Armament is disabled on its own piece, and the vehicle is Recalled only once its MA and every SA
    // are (ASLRB D3.7, `vehicle.recallOnDisabled`).
    if (sc.def.sa) setTags(ctx, g.id, { [T.malf]: null, mgDisabled: true });
    else if (sc.def.vehicle) setTags(ctx, g.id, { [T.malf]: null, maDisabled: true, ...(ctx.query('vehicle.recallOnDisabled', { vehicle: g.id }, true) ? { recall: true } : {}) });
    else ctx.emit('piece.eliminated', { id: g.id, reason: sc.def.latw ? `${sc.def.type} removed (X#)` : 'Gun removed (breakdown)' });
  }
  // Backblast (SK4 4.4.3): everyone in the firer's building hex takes a 1 FP attack on the colored dr, no TEM.
  if (shot.backblast && shotBackblast(ctx, sc)) {
    const at = locOf(ctx.state, pieceOf(ctx, sc.firer)) ?? sc.hex;
    const occupants = [...ctx.query('ordnance.backblastVictims', { firer: sc.firer, loc: at }, personnelAt(ctx, at).map((p) => p.id))].sort();
    const attack: FireAttackCtx = { mode, side, target: sc.hex, parts: [], targets: occupants, hindrance: 0 };
    ctx.emit('sk1.fire.attack', {
      // `backblast`: the log tells it as the Backblast attack on the colored dr alone, not as the weapon's own fire.
      attack: { mode, target: sc.hex, parts: [g.id], backblast: true },
      fp: 1,
      column: iftColumn(ctx, 1),
      dr: [colored, 0],
      drm: 0,
      cowered: false,
      explain: [{ id: 'sk2.latw.backblast', label: `Backblast: 1 FP column on the colored dr (${colored}), no TEM` }],
    });
    ctx.proc<ApplyResultFn>(FP.applyResult)(ctx, attack, 1, colored, results);
  }
  if (mode === 'fpf') {
    // The directing leader is one of the units using FPF (SK1 3.3.1) and, as the leader, checks first: his DRM applies
    // to the firer's NMC only if he passes it unharmed (never to his own, ASLRB A8.31 EX).
    let drm = 0;
    const director = shot.director !== undefined ? ctx.state.pieces[shot.director] : undefined;
    if (director && director.loc.kind !== 'eliminated') {
      const outcome = fpfCheck(ctx, director.id, original);
      if (fpfLeaderLends(ctx, director.id, director, outcome)) drm = directorDrm(ctx, director.id, sc.firer);
    }
    fpfCheck(ctx, sc.firer, original, drm);
  }
  ctx.proc<FlushFn>(MP.flushLeaderLoss)(ctx);
}

/**
 * A Canister shot (full ASL, ASLRB C8.4): "A To Hit DR is not required for Canister"; "The IFT DR also serves as the Ammo
 * Depletion, armament breakdown, and ROF checks usually resolved with the To Hit DR. If the Canister Depletion Number has
 * been exceeded, 8.9 applies" (the Gun has not fired: its CA turn undone, HIP kept). The attacks are `OP.canister`'s. Firing
 * Canister removes the Gun's Acquired Target counter (C6.5) and leaves no Residual FP (A8.25: ordnance leaves it only on a
 * hit, and Canister makes none).
 */
function fireCanister(ctx: Ctx, sc: ShotCtx, g: Piece, opts: OrdnanceFireOpts, caBefore: number, hipShot: string | null): OrdnanceOutcome {
  const { shot, side, mode } = sc;
  const roll = opts.roll ?? ctx.roll(`Canister ${shot.target}`);
  noteOriginalDr(ctx, roll, 'IFT', side);
  const [white, colored] = roll.dice as [number, number];
  const original = roll.total;
  const { malfunctioned, removed, lowAmmo, circledB, depletion, depletionN } = shotBreakdown(ctx, sc, g, original);
  if (hipShot === 'afterAmmo' && depletion !== 'never' && isHidden(pieceOf(ctx, g.id))) revealGun(ctx, g.id, 'fire');
  if (depletion !== null) {
    if (depletion !== 'kept') setTags(ctx, g.id, { [AMMO_OUT]: [...ammoOut(pieceOf(ctx, g.id)), sc.ammo].join(',') });
    ctx.emit('sk2.ordnance.ammo', { weapon: g.id, ammo: sc.ammo, depletion: depletionN!, dr: original, result: depletion });
  }
  const nothing: OrdnanceOutcome = { hit: false, ch: false, th: null, dr: [white, colored], drm: 0, rofKept: false, malfunctioned: false, removed: false, results: {} };
  if (depletion === 'never') {
    ctx.emit('sk2.ordnance.canister', { weapon: g.id, firer: sc.firer, from: sc.hex, mode, target: shot.target, ...(shot.canister?.corner !== undefined ? { corner: shot.canister.corner } : {}), dr: [white, colored], range: sc.range, noAmmo: true });
    if (shot.ca !== undefined && sc.spines > 0) ctx.emit('sk2.gun.ca', { gun: g.id, from: shot.ca, to: caBefore, spines: sc.spines, reason: 'noAmmo' });
    return { ...nothing, noAmmo: true };
  }
  ctx.emit('sk2.ordnance.canister', { weapon: g.id, firer: sc.firer, from: sc.hex, mode, target: shot.target, ...(shot.canister?.corner !== undefined ? { corner: shot.canister.corner } : {}), dr: [white, colored], range: sc.range, intensive: !!shot.intensive, caChange: sc.spines });
  const rofKept = shotRof(ctx, sc, g, mode, colored, malfunctioned || removed);
  const results: Record<PieceId, IftResult> = {};
  const before = new Set(Object.keys(ctx.state.pieces).filter((id) => ctx.state.pieces[id]!.loc.kind !== 'eliminated'));
  ctx.proc<CanisterFn>(OP.canister)(ctx, sc, { dice: [white, colored], original, mode, ...(opts.moving ? { moving: opts.moving } : {}), ...(opts.movingInfo ? { movingInfo: opts.movingInfo } : {}) }, results);
  // C6.5: "the Gun ... fires SMOKE or Canister": any acquisition is lost, its manning Infantry's other weapons' too.
  const now = ctx.state.pieces[g.id];
  if (now && Object.keys(acqClearOf(now)).length) setTags(ctx, g.id, ACQ_CLEAR);
  for (const other of allOrdnanceHeldBy(ctx, sc.firer)) if (other.id !== g.id && other.tags[T2.acq] !== undefined) setTags(ctx, other.id, ACQ_CLEAR);
  const targets = Object.keys(results).filter((id) => before.has(id)).sort();
  shotAftermath(ctx, sc, g, { original, colored, rofKept, malfunctioned, removed, lowAmmo, circledB, targets, results });
  return { ...nothing, rofKept, malfunctioned, removed, results };
}

function fireOrdnance(ctx: Ctx, shot: OrdnanceShot, mode: FireMode, opts: OrdnanceFireOpts = {}): OrdnanceOutcome {
  const g = pieceOf(ctx, shot.weapon);
  const side = g.side;
  const sc = shotContext(ctx, shot, mode, side, opts);
  const nothing: OrdnanceOutcome = { hit: false, ch: false, th: null, dr: [0, 0], drm: 0, rofKept: false, malfunctioned: false, removed: false, results: {} };
  const caBefore = opts.caFrom ?? coveredArc(g);

  // Turning to face the target comes first (and gives the Gun away).
  if (shot.ca !== undefined && sc.spines > 0 && coveredArc(g) !== shot.ca) {
    ctx.emit('sk2.gun.ca', { gun: g.id, from: coveredArc(g), to: shot.ca, spines: sc.spines, reason: 'fire' });
    // The turn can stop short (a vehicle bogging as it pivots in woods or a building, SK4 7.6): the target is
    // still outside the CA, so there is no shot.
    if (coveredArc(pieceOf(ctx, g.id)) !== shot.ca) return nothing;
  }
  // A hidden Gun's shot gives it away (SK4 6.4 "A Gun that fires ... loses HIP"): before the To Hit DR, unless the ruleset
  // keeps it hidden (full ASL, A12.34 EXC). A Special Ammo attempt waits for the Depletion Number: above it "the Weapon never
  // had that Special Ammo and has not fired" (SK4 6.2; ASLRB C8.9), so it keeps HIP.
  const special = shot.targetType !== 'IFE' && !!specialAmmoOf(sc.def, sc.ammo);
  const hipShot = isHidden(g) ? ctx.query('ordnance.hipShot', { gun: g.id, special }, special ? 'afterAmmo' : 'reveal') : null;
  if (hipShot === 'reveal') revealGun(ctx, g.id, 'fire');

  // IFE: on the IFT like a MG, through the ordinary fire procedure.
  if (shot.targetType === 'IFE') {
    const decl = ifeDeclaration(ctx, shot, sc);
    const out = ctx.proc<ResolveFireFn>(FP.resolve)(ctx, decl, mode, opts);
    // IFE loses whatever acquisition the Gun had (SK4 6.8, 6.10).
    setTags(ctx, g.id, { ...acqClearOf(pieceOf(ctx, g.id)), [T2.firedNonSmoke]: true });
    return {
      hit: out.column !== null,
      ch: false,
      th: null,
      // Always made: an IFE attack may malfunction the Gun on an Original 12 (its inherent B#, ASLRB C2.28), a game result
      // (A14.1).
      dr: out.dr!,
      drm: 0,
      rofKept: out.rofKept.includes(g.id),
      malfunctioned: out.malfunctioned.includes(g.id),
      removed: ctx.state.pieces[g.id]?.loc.kind === 'eliminated',
      results: out.results,
    };
  }
  // Canister (full ASL, ASLRB C8.4): no To Hit DR; its IFT DR does the rest.
  if (shot.targetType === 'CAN') return fireCanister(ctx, sc, g, opts, caBefore, hipShot);

  // LOS: a blocked shot is still a shot (SK1 3.2, ASLRB A6.11). The Gun has fired "for all purposes",
  // so its To Hit DR is still made for breakdown, Special Ammo depletion and ROF; it cannot hit.
  const los = ordnanceLos(ctx, shotLosFrom(sc), shot);
  const blind = los.clear ? null : (los.blockedBy ?? 'blocked');

  // The To Hit roll.
  const thn = toHitNumber(ctx, sc)!;
  let fullDrmRes = ctx.explain('ordnance.thDrm', sc, 0);
  const roll = opts.roll ?? ctx.roll(`To Hit ${shot.target}`);
  noteOriginalDr(ctx, roll, 'TH', side, undefined, [sc.firer]);
  const [white, colored] = roll.dice as [number, number];
  const original = roll.total;
  // SK3 case 16 adds the lower die again for a Motion/Non-Stopped firer.
  const extra = ctx.query('ordnance.thExtra', { sc, dice: [white, colored] }, 0);
  // A secret part of the DRM (an unrevealed fortified building's +1; full ASL: a concealed Gun's Target Size and Emplacement
  // TEM, A12.2) is applied, and told of, only when it decides the hit or the Critical Hit, the concealed units' own Case K
  // number included where one is reported (A12.13); otherwise the shot is resolved with the visible DRM, which gives the
  // same outcome.
  const perTypeK = !blind && caseKPerUnit(shot.targetType, sc.ammo);
  const kPresent = perTypeK && ctx.query('ordnance.caseK', { sc, targets: [] }, { present: false, units: [] }).present;
  // What a Final DR achieves (`'ordnance.thOutcome'`): the Starter Kit's reading, or full ASL's Original 2 rules with their
  // subsequent dr (ASLRB C3.6, C3.7), rolled once below where some reading of the DRM needs it.
  let subDr: number | undefined;
  const outcomeAt = (f: number): ThOutcome => ctx.query('ordnance.thOutcome', { sc, original, final: f, th: thn.th, ch: thn.ch, ...(subDr !== undefined ? { dr: subDr } : {}) }, chartThOutcome(sc, original, f, thn.th, thn.ch));
  const hitWith = (drm: number) => {
    const f = original + drm + extra;
    const o = outcomeAt(f);
    // The concealed units' own number: the same DR with Case K's +2 (A12.13).
    const ko = kPresent ? outcomeAt(f + 2) : null;
    const k = !!ko && o.hit && ko.hit;
    return { hit: o.hit, ch: o.ch, k, kCh: k && o.ch && ko!.ch, ...(o.location ? { location: o.location } : {}), ...(o.improbable ? { improbable: true } : {}) };
  };
  if (!blind && original === 2) {
    const readings = [fullDrmRes.value, withoutSecrets(fullDrmRes).value];
    if (readings.some((v) => outcomeAt(original + v + extra).needsDr || (kPresent && outcomeAt(original + v + extra + 2).needsDr))) {
      subDr = ctx.roll(`To Hit ${shot.target}: subsequent dr`, 1).total;
    }
  }
  fullDrmRes = ctx.proc<OrdnanceSecretDecidedFn>(OP.secretDecided)(ctx, sc, fullDrmRes, (v) => JSON.stringify(hitWith(v)));
  const shownRes = withoutSecrets(fullDrmRes);
  const full = hitWith(fullDrmRes.value);
  const shown = hitWith(shownRes.value);
  const drmRes = full.hit === shown.hit && full.ch === shown.ch && full.k === shown.k && full.kCh === shown.kCh ? shownRes : fullDrmRes;
  const drm = drmRes.value;
  const final = original + drm + extra;
  const ammo = sc.ammo;
  const targets = blind ? [] : pfTarget(ctx, sc, shotTargets(ctx, side, shot.target, opts.moving, sc.targetVehicle, sc.loc ?? sc.hex, shot.targetType === 'ATT'));

  const { malfunctioned, removed, lowAmmo, circledB, depletion, depletionN } = shotBreakdown(ctx, sc, g, original);

  const out = outcomeAt(final);
  const hit = !blind && depletion !== 'never' && out.hit;
  const ch = hit && out.ch;
  // A12.13: "any attack capable of affecting both types must be resolved once for each type, using a different ... To Hit
  // Numbers for ordnance but the same DR": the concealed units are hit only if the DR also meets the number with Case K's +2
  // (A12.121 EX), and critically only if it meets that Critical Hit number.
  const caseK = perTypeK ? ctx.query('ordnance.caseK', { sc, targets }, { present: false, units: [] }) : { present: false, units: [] };
  const kOut = outcomeAt(final + 2);
  const kHit = hit && kOut.hit;
  const kCh = kHit && ch && kOut.ch;
  const hitTargets = caseK.units.length && !kHit ? targets.filter((u) => !caseK.units.includes(u)) : targets;
  // C8.9: a Gun that never had the Special Ammunition has not fired, so it stays hidden; otherwise it is revealed now.
  if (hipShot === 'afterAmmo' && depletion !== 'never' && isHidden(pieceOf(ctx, g.id))) revealGun(ctx, g.id, 'fire');
  if (blind) ctx.emit('sk2.ordnance.noLos', { weapon: g.id, firer: sc.firer, ...(shot.spotter !== undefined ? { spotter: shot.spotter } : {}), from: sc.hex, target: shot.target, ...(shot.at ? { at: shot.at } : {}), blockedBy: blind, dr: [white, colored], ammo, ...(depletion === 'never' ? { noAmmo: true } : {}) });
  else ctx.emit('sk2.ordnance.shot', {
    weapon: g.id,
    firer: sc.firer,
    ...(shot.director !== undefined ? { director: shot.director } : {}),
    ...(shot.spotter !== undefined ? { spotter: shot.spotter } : {}),
    // Full ASL: the second SMC firing a crew-served weapon with its SMC possessor, or a lone SMC's mortar fired as a light
    // mortar (ASLRB A21.13, C9.2); never in the Starter Kit.
    ...(shot.helper !== undefined && ctx.query('ordnance.twoSmc', { weapon: g.id }, false) ? { helper: shot.helper } : {}),
    ...(sc.asLightMortar ? { asLightMortar: true } : {}),
    ...(shot.asHero ? { asHero: true } : {}),
    from: sc.hex,
    mode,
    target: shot.target,
    // Full ASL vertex aiming: the corner the LOS was traced to (ASLRB C.5, A4.34).
    ...(shot.at ? { at: shot.at } : {}),
    targetType: shot.targetType,
    ammo,
    range: sc.range,
    th: thn.th,
    red: thn.red,
    ch: thn.ch,
    ...(thn.basic !== undefined ? { basic: thn.basic, mods: thn.mods ?? [] } : {}),
    dr: [white, colored],
    ...(subDr !== undefined ? { subDr } : {}),
    ...(out.improbable ? { improbable: true } : {}),
    ...(hit && out.location ? { location: out.location } : {}),
    drm: drm + extra,
    explain: [...thDrmNotes(ctx, sc, drmRes), ...(extra ? [{ id: 'sk3.th.lowerDie', label: `+${extra} lower die again (Motion/Non-Stopped fire)` }] : [])],
    outcome: depletion === 'never' ? 'noAmmo' : ch ? 'ch' : hit ? 'hit' : 'miss',
    intensive: !!shot.intensive,
    caChange: sc.spines,
    targets,
    ...(sc.targetVehicle ? { targetUnit: sc.targetVehicle } : {}),
    // Full ASL: aimed at the trailer the target tows (ASLRB C10.41).
    ...(shot.trailer ? { trailer: true } : {}),
    ...(caseK.present ? { caseK: { th: thn.th - 2, hit: kHit } } : {}),
  });
  if (depletion !== null) {
    if (depletion !== 'kept') setTags(ctx, g.id, { [AMMO_OUT]: [...ammoOut(pieceOf(ctx, g.id)), ammo].join(',') });
    ctx.emit('sk2.ordnance.ammo', { weapon: g.id, ammo, depletion: depletionN!, dr: original, result: depletion });
  }
  // Never had it: the Gun has not fired (no ROF spent, no marker, acquisition kept), and a turn
  // made for the shot is undone: the Gun may fire again from its old Covered Arc.
  if (depletion === 'never') {
    if (shot.ca !== undefined && sc.spines > 0) ctx.emit('sk2.gun.ca', { gun: g.id, from: shot.ca, to: caBefore, spines: sc.spines, reason: 'noAmmo' });
    return { ...nothing, th: thn.th, dr: [white, colored], drm, noAmmo: true, ...(blind ? { blocked: blind } : {}) };
  }

  const rofKept = shotRof(ctx, sc, g, mode, colored, malfunctioned || removed);

  // Acquisition (SK4 6.10, 6.11): every TH DR places a -1 Acquired Target counter on the target
  // (ITT: the ½" one on the units there; ATT: the ⅝" one on the hex) or flips the one already
  // there to -2. Set after the hit resolves, since an IFT attack with the Gun as a part clears it.
  const acqLevel = g.tags[T2.acqHex] === shot.target ? 2 : 1;

  // The effect of a hit (the Vehicle Target Type's To Kill is the SK3 module's).
  const results: Record<PieceId, IftResult> = {};
  const hitInfo: HitInfo = { hit, ch, dice: [white, colored], original, drm: drm + extra, mode, ...(opts.movingInfo ? { movingInfo: opts.movingInfo } : {}), ...(caseK.units.length && kHit && !kCh ? { noCh: caseK.units } : {}), ...(hit && out.location ? { location: out.location } : {}), ...(hit && out.improbable ? { improbable: true as const } : {}), ...(hit && !kHit && caseK.present ? { hardestMissed: true as const } : {}) };
  const usedColumns = ctx.proc<ResolveHitFn>(OP.resolveHit)(ctx, sc, hitInfo, hitTargets, results);
  // Residual FP (SK4 3.3.5): none when the Gun malfunctions, uses Intensive Fire, or fires AP/APCR/APDS
  // (6.2); from the highest column used; Air Bursts add a column. A Gun that kept ROF leaves none
  // unless its owner "chooses" not to retain the ROF: the amount is reported for that choice.
  let rofResidual: number | undefined;
  if (usedColumns.length && (mode === 'first' || mode === 'subsequentFirst' || mode === 'fpf') && !malfunctioned && !removed && !shot.intensive && ctx.query('ordnance.leavesResidual', sc, leavesResidual(ammo) && sc.def.type !== 'PF')) {
    const column = Math.max(...usedColumns);
    const airBurst = ctx.query('ordnance.airBurst', sc, false);
    const bonus = ctx.query('fire.residualBonus', { target: shot.target, ordnance: { ammo, airBurst } }, 0);
    if (!rofKept) placeOrdnanceResidual(ctx, shot.target, iftColumn(ctx, column) ?? column, outsideDrm(drmRes, OUTSIDE_TH), bonus);
    else rofResidual = residualFpLeft(ctx, iftColumn(ctx, column) ?? column, outsideDrm(drmRes, OUTSIDE_TH), bonus);
  }

  // Smoke and WP use an acquisition but never gain one, and lose what there was (SK4 6.10, 6.11).
  // A LATW or an Infantry MG never gains Acquisition (SK4 4.5 grants it to Light Mortars alone among SW).
  // The ½" counter sits on the units it acquired. A shot that eliminates (or wrecks) every one of them leaves it waiting
  // in their Location: neither SK4 6.10's list nor ASLRB C6.5's counts the target's elimination among the ways a target
  // stops being acquired, and the counter applies to every Known unit in that Location (ASLRB C6.51), as when the target
  // leaves the LOS; the next enemy unit to enter receives it.
  // Only Known units are acquired (SK4 8.3.2: a concealed target is acquired by the Area Target Type, or once the shot made it drop its "?").
  const survivors = targets.filter((u) => ctx.state.pieces[u] && ctx.state.pieces[u].loc.kind !== 'eliminated' && ctx.state.pieces[u].tags['wreck'] !== true && (shot.targetType === 'ATT' || isKnownTo(ctx, ctx.state.pieces[u]!, side)));
  const allKilled = targets.length > 0 && targets.every((u) => !ctx.state.pieces[u] || ctx.state.pieces[u].loc.kind === 'eliminated' || ctx.state.pieces[u].tags['wreck'] === true);
  const acquires = ctx.query('ordnance.acquires', sc, true);
  // What the Gun holds now (the hit's own IFT attack may have cleared it): only a held acquisition is lost.
  const loseAcq = (): void => {
    const now = ctx.state.pieces[g.id];
    if (now && Object.keys(acqClearOf(now)).length) setTags(ctx, g.id, ACQ_CLEAR);
  };
  // A blocked shot acquires nothing; it keeps an acquisition of that same target and loses any other (6.10).
  if (blind) {
    if (g.tags[T2.acqHex] !== shot.target) loseAcq();
  } else if (acquires && !malfunctioned && !removed && !isSmokeAmmo(ammo) && !isLatw(sc.def) && !isMgOrdnance(sc.def) && (shot.targetType === 'ATT' || survivors.length > 0 || allKilled)) {
    // A Vehicle Target Type acquisition is the ½" counter on the vehicle, like the Infantry Target Type's.
    const type = shot.targetType === 'ATT' ? 'ATT' : 'ITT';
    const units = type === 'ATT' ? [] : survivors;
    setTags(ctx, g.id, { [T2.acq]: type, [T2.acqHex]: shot.target, [T2.acqUnits]: units.join(','), [T2.acqLevel]: acqLevel });
    ctx.emit('sk2.acquired', { weapon: g.id, hex: shot.target, type, units, level: acqLevel });
  } else loseAcq();
  // Its manning Infantry has attacked this target: any other weapon it holds loses an acquisition of a different one
  // (SK4 6.10 "until the Weapon or its manning Infantry ... attacks a different target"). A squad with two mortars
  // never keeps acquisitions on two targets.
  for (const other of allOrdnanceHeldBy(ctx, sc.firer))
    if (other.id !== g.id && other.tags[T2.acq] !== undefined && other.tags[T2.acqHex] !== shot.target) setTags(ctx, other.id, ACQ_CLEAR);

  shotAftermath(ctx, sc, g, { original, colored, rofKept, malfunctioned, removed, lowAmmo, circledB, targets, results });

  return { hit, ch, th: thn.th, dr: [white, colored], drm, rofKept, malfunctioned, removed, results, ...(blind ? { blocked: blind } : {}), ...(rofResidual !== undefined ? { rofResidual } : {}) };
}


/** The effect of a hit on the Infantry or Area Target Type (SK4 3.2.4): Smoke placement, or the IFT attack; returns the columns used. */
function resolveHitBase(ctx: Ctx, sc: ShotCtx, h: HitInfo, targets: PieceId[], results: Record<PieceId, IftResult>): number[] {
  const { shot, side, ammo } = sc;
  const { hit, ch, mode } = h;
  if (!hit || shot.targetType === 'VTT') return [];
  if (isSmokeAmmo(ammo)) {
    placeOrdnanceSmoke(ctx, sc, hexOfLoc(shot.target), ammo, side);
    if (ammo === 'WP') ctx.proc<WpEffectFn>(OP.wpEffect)(ctx, sc, h, targets);
    return [];
  }
  // Air Bursts (SK4 1.1.1): Mortar fire into woods (PTO: jungle, 8.2.1) takes -1 instead of the TEM.
  const airBurst = ctx.query('ordnance.airBurst', sc, false);
  // A Critical Hit's special provisions apply to one randomly determined target (6.1); the rest
  // take a normal hit with the same IFT DR.
  // Units whose To Hit number missed the Critical Hit (A12.13, Case K) take the normal hit; the CH goes to one of the rest.
  const chPool = h.noCh?.length ? targets.filter((u) => !h.noCh!.includes(u)) : targets;
  const chTarget = ch && (chPool.length > 1 || chPool.length < targets.length) && chPool.length ? (chPool.length > 1 ? ctx.proc<RandomSelectFn>(MP.randomSelect)(ctx, chPool, 1, 'Critical Hit')[0]! : chPool[0]!) : null;
  const hitGroups: { ch: boolean; units: PieceId[]; loc: LocId }[] = !ch
    ? [{ ch: false, units: targets, loc: shot.target }]
    : chTarget
      ? [{ ch: true, units: [chTarget], loc: shot.target }, { ch: false, units: targets.filter((u) => u !== chTarget), loc: shot.target }]
      : [{ ch: true, units: targets, loc: shot.target }];
  // Mortar fire is Indirect Fire (ASLRB C.1): in full ASL a hit on a building hex attacks each of its levels with the
  // same IFT DR (B23.32; only the highest level of an Interior Building Hex). A Starter Kit hex has one Location.
  const indirect = sc.def.type === 'MTR';
  const indirectLocs = indirect && !h.movingInfo ? ctx.query('fire.indirectLocations', { target: shot.target }, [shot.target]) : [shot.target];
  // An Area Target Type hit may reach other Locations of the hex (S70: a cave and its hill, "except an ATT attack with LOS").
  // A mortar's hit reaches the target-hex Locations out of its firer's (Spotter's) LOS only if it hit the target hardest to hit
  // (full ASL, ASLRB C3.33 EXC; the Starter Kit's hex is one Location).
  const reached = indirect && h.hardestMissed ? indirectLocs.filter((l) => l === shot.target || hasLos(ctx, shotLosFrom(sc), l)) : indirectLocs;
  const hitLocs = shot.targetType === 'ATT' && !h.movingInfo ? ctx.query('fire.areaLocations', { target: shot.target, from: sc.loc ?? sc.hex, ...(indirect ? { indirect } : {}) }, reached) : reached;
  const groups = [
    ...hitGroups.filter((g) => hitLocs.includes(g.loc)),
    ...hitLocs.filter((l) => l !== shot.target).map((loc) => ({ ch: false, units: shotTargets(ctx, side, loc, undefined, undefined, sc.loc ?? sc.hex, shot.targetType === 'ATT'), loc })),
  ].filter((g) => g.units.length > 0 || g.loc === shot.target);
  const planned = groups.flatMap((grp) => {
    const printed = ammoColumn(ctx, sc.def, ammo as Exclude<AmmoKind, 'SMOKE' | 'WP'>, shot.targetType as 'ITT' | 'ATT', grp.ch);
    // Full ASL: HE into Marsh is halved (ASLRB B16.31, C3.53); below the first IFT column it has no effect.
    const he = printed === null || ammo !== 'HE' ? printed : ctx.query('fire.heFpInto', { target: grp.loc, fp: printed, kind: 'ordnance' }, printed);
    const column = he === printed ? printed : iftColumn(ctx, he!);
    if (column === null) return [];
    const attack: FireAttackCtx = {
      mode,
      side,
      target: grp.loc,
      parts: [{ piece: sc.weapon, firer: sc.firer, kind: 'ordnance' as const, hex: sc.hex, range: 99, dist: sc.range }],
      targets: grp.units,
      ...(h.movingInfo ? { moving: h.movingInfo } : {}),
      hindrance: 0,
      ordnance: {
        targetType: shot.targetType as 'ITT' | 'ATT',
        ch: grp.ch,
        column,
        thDice: h.dice,
        ...(ammo !== 'HE' ? { ammo: ammo as 'AP' | 'HEAT' | 'APCR' | 'APDS' } : {}),
        ...(airBurst ? { airBurst } : {}),
        ...(indirect ? { indirect } : {}),
      },
    };
    const iftDrmRes = ctx.explain('fire.drm', { attack }, 0);
    // A broken target not under DM becomes DM if the attack could possibly inflict a NMC.
    const best = statics(ctx).tables.ift(column, 2 + iftDrmRes.value).kind;
    const desperate = best !== 'none' && best !== 'PTC' ? grp.units.filter((u) => isBroken(pieceOf(ctx, u)) && !hasDm(pieceOf(ctx, u))) : [];
    for (const u of desperate) setTags(ctx, u, { [T.dm]: true });
    return [{ grp, column, attack, iftDrmRes, desperate }];
  });
  if (!planned.length) return [];
  // Full ASL: no IFT DR where, on what the firer may know, it can yield no game result but a SAN (ASLRB A14.1; Q&A [K33] to
  // C3.71 & C11.4: "No IFT DR if there is nothing else to affect"). The hit stands: its Residual FP, Acquisition and DM.
  const he = ammo === 'HE' || ammo === 'HEAT';
  if (!drNeeded(ctx, { kind: 'IFT', by: side, target: shot.target, fire: { mode, attacks: planned.map((x) => ({ attack: x.attack, column: x.column })), he } })) {
    for (const { grp, column, attack, iftDrmRes, desperate } of planned) {
      const shown = withoutSecrets(iftDrmRes);
      ctx.emit('sk1.fire.noDr', {
        attack: { mode, target: grp.loc, parts: [sc.weapon] },
        from: [sc.hex],
        fp: column,
        column: iftColumn(ctx, column),
        drm: shown.value,
        explain: [{ id: 'sk2.ordnance.hit', label: `${grp.ch ? 'Critical Hit' : 'Hit'} (${shot.targetType}${ammo !== 'HE' ? `, ${AMMO_NAME[ammo]}` : ''}): ${column} column` }, ...drmNotes(shown)],
      });
      if (desperate.length) ctx.emit('sk1.fire.dm', { units: desperate });
      ctx.proc<HitWithoutDrFn>(OP.hitWithoutDr)(ctx, attack);
    }
    return planned.map((p) => p.column);
  }
  const iftOf = (total: number) =>
    planned.map(({ grp, column, iftDrmRes }) => {
      const shown = withoutSecrets(iftDrmRes).value;
      return { loc: grp.loc, column: iftColumn(ctx, column) ?? column, drm: shown, result: iftResultLabel(statics(ctx).tables.ift(iftColumn(ctx, column) ?? column, total + shown)) };
    });
  const ift = ctx.proc<EffectsRollFn>(OP.effectsRoll)(ctx, sc, h, `${ch ? 'Critical Hit' : 'Hit'} on ${shot.target}`, iftOf);
  noteOriginalDr(ctx, ift, 'IFT', side);
  for (const { grp, column, attack, iftDrmRes: fullIftRes, desperate } of planned) {
    // A secret part of the IFT DRM (a fortified building's reversed +1 on a Critical Hit) is disclosed only when it
    // changes a result, or whether a broken target became DM (`discloseDrm`, as for small arms).
    const nmcAt = (drm: number) => {
      const k = statics(ctx).tables.ift(column, 2 + drm).kind;
      return k !== 'none' && k !== 'PTC';
    };
    const forced = grp.units.some((u) => isBroken(pieceOf(ctx, u))) && nmcAt(fullIftRes.value) !== nmcAt(withoutSecrets(fullIftRes).value);
    const iftDrmRes = discloseDrm(ctx, attack, column, ift.total, fullIftRes, forced);
    const iftDrm = iftDrmRes.value;
    ctx.emit('sk1.fire.attack', {
      attack: { mode, target: grp.loc, parts: [sc.weapon] },
      from: [sc.hex],
      fp: column,
      column: iftColumn(ctx, column),
      dr: ift.dice as [number, number],
      drm: iftDrm,
      cowered: false,
      explain: [
        { id: 'sk2.ordnance.hit', label: `${grp.ch ? 'Critical Hit' : 'Hit'} (${shot.targetType}${ammo !== 'HE' ? `, ${AMMO_NAME[ammo]}` : ''}): ${column} column` },
        ...drmNotes(iftDrmRes),
      ],
    });
    ctx.emit('sk2.ordnance.hit', { weapon: sc.weapon, target: grp.loc, targetType: shot.targetType, ammo, ch: grp.ch, column, dr: ift.dice as [number, number], drm: iftDrm, units: grp.units });
    if (desperate.length) ctx.emit('sk1.fire.dm', { units: desperate });
    // Full ASL: a HE or HEAT KIA on the Original DR may collapse a building Location into rubble before the attack reaches
    // its occupants (ASLRB B24.11); the base procedure never does.
    const by = ammo === 'HE' || ammo === 'HEAT' ? 'he' : 'other';
    const rubbled = ctx.proc<BeforeApplyFn>(FP.beforeApply)(ctx, { target: grp.loc, by, column, originalDr: ift.total, caliber: sc.def.caliber, heat: ammo === 'HEAT', side, from: sc.hex, ...(planned.length > 1 ? { group: planned.map((x) => x.grp.loc) } : {}) });
    if (!rubbled) ctx.proc<ApplyResultFn>(FP.applyResult)(ctx, attack, column, ift.total + iftDrm, results);
    ctx.proc<AttackResolvedFn>(FP.attackResolved)(ctx, {
      target: grp.loc,
      by,
      result: statics(ctx).tables.ift(column, ift.total + iftDrm).kind,
      malfunctioned: false,
      from: sc.hex,
      side,
      originalResult: statics(ctx).tables.ift(column, ift.total).kind,
      originalDr: ift.total,
      heat: ammo === 'HEAT',
      ...(rubbled ? { rubbled: true } : {}),
      ...(indirect ? { indirect: { column } } : {}),
    });
  }
  return planned.map((p) => p.column);
}

/**
 * To Hit DRM contribution ids caused by conditions outside the target hex (they cut Residual FP, SK4 3.3.5). Not
 * `sk2.th.target-smoke`: the target hex's own Smoke is a condition of the target hex (ASLRB A8.26).
 */
const OUTSIDE_TH = new Set(['sk2.th.latwAfph', 'sk2.th.backblast', 'sk2.th.cx', 'sk2.th.apcr-range', 'sk2.th.hindrance', 'sk2.th.leadership', 'sk2.th.caChange', 'sk2.th.intensive', 'sk2.th.nonQualified', 'sk2.th.captured', 'sk2.th.afph', 'sk2.th.pinned']);

/**
 * The hex whose place in the Covered Arc decides a shot at `target`: the target hex itself, which for a Gun's own hex is
 * always in its CA (SK4 3.2.4), except during the enemy MPh, when its own hex is "part of its CA ... only if an entering
 * unit enters through a hexside of the appropriate weapon's CA or if the weapon changes its CA to encompass the hexside
 * as the unit enters" (SK4 3.2.4; ASLRB C3.2 Q&A): then the hex the mover came from, whose hexside it crossed.
 */
export function caAimHex(env: QueryEnv, firerHex: HexId, target: LocId, side: SideId): HexId {
  const th = hexOfLoc(target);
  if (th !== firerHex || env.state.phase !== 'MPh' || side === env.state.attacker) return th;
  const ms = moveState(env);
  const from = ms?.hex === th ? ms.from : null;
  return from && from !== th && statics(env).map.hex(from) ? from : th;
}

/** Shots the AI/tests can take: one per Gun, target hex and usable Target Type (turning the Gun if it must). */
export function simpleShots(env: QueryEnv, side: SideId, targets: HexId[], mode: FireMode, moving?: PieceId[]): OrdnanceShot[] {
  const out: OrdnanceShot[] = [];
  const map = statics(env).map;
  for (const g of Object.values(env.state.pieces).filter((p) => p.side === side && ordnanceOf(env, p) && (p.loc.kind === 'held' || (p.loc.kind === 'hex' && ordnanceOf(env, p)!.vehicle))).sort(byId)) {
    const def = ordnanceOf(env, g)!;
    const hex = hexOf(env.state, g);
    if (!hex) continue;
    // Full ASL: a crew-served Gun of a SMC fired with each other friendly SMC of his Location (ASLRB A21.13); none otherwise.
    const holder = g.loc.kind === 'held' ? env.state.pieces[g.loc.by] : undefined;
    const helpers: (PieceId | undefined)[] = [
      undefined,
      ...(holder && env.query('ordnance.twoSmc', { weapon: g.id }, false)
        ? personnelAt(env, locOf(env.state, holder) ?? hex, side)
            .filter((p) => p.id !== holder.id && smc(env, p))
            .map((p) => p.id)
            .sort()
        : []),
    ];
    // Full ASL: a hero's mortar ≤ 82mm fired by him as a hero, beside the light mortar way (ASLRB A15.23, A21.13).
    const ways: { helper?: PieceId; asHero?: true }[] = [...helpers.map((h) => (h === undefined ? {} : { helper: h })), ...(holder && env.query('ordnance.heroChoice', { weapon: g.id }, false) ? [{ asHero: true as const }] : [])];
    for (const t of targets) for (const way of ways) {
      const { helper, asHero } = way;
      const th = map.hex(hexOfLoc(t));
      if (!th) continue;
      const vehicleThere = !!vttTargetAt(env, t, side);
      if (t === hex && !vehicleThere && env.query('ordnance.ownHex', { weapon: g.id, targetType: 'ITT' }, null)) continue;
      // A Light Mortar has no Covered Arc: every hex is covered; so for a mortar ≤ 82mm a lone SMC fires as one (A21.13).
      const asLight = helper === undefined && !asHero && env.query('ordnance.asLightMortar', { weapon: g.id }, false);
      // Its own hex during the enemy MPh counts by the hexside the mover came in through (SK4 3.2.4; full ASL C5.51).
      const ownAim = t === hex ? env.query('ordnance.ownHexAim', { weapon: g.id, side, ...(moving ? { moving } : {}) }, null) : null;
      const aimHex = ownAim ?? caAimHex(env, hex, t, side);
      const aim = (map.hex(aimHex) ?? map.offboardHex(aimHex))?.cube ?? th.cube;
      const covered = !!def.light || asLight || pieceCovers(env, g.id, map.hex(hex)!.cube, coveredArc(g), aim, aimHex);
      const near = covered ? null : pieceNearestSpine(env, g.id, map.hex(hex)!.cube, coveredArc(g), aim, aimHex);
      if (!covered && near === null) continue;
      const ca = near ?? undefined;
      const types: TargetType[] = [];
      if (def.latw) types.push('ITT');
      else {
        if (statics(env).tables.gunColumn(def, 'ITT') !== null) types.push('ITT');
        if (statics(env).tables.gunColumn(def, 'ATT') !== null) types.push('ATT');
        if (def.ife) types.push('IFE');
      }
      if (vehicleThere && def.type !== 'MTR') types.push('VTT');
      // From inside a building a LATW chooses the +2 DRM or the Backblast (SK4 4.4.3).
      const bbMode = hasBackblast(env, def) ? backblastFrom(env, locOf(env.state, g) ?? hex, holderIdOf(g)) : null;
      const backblasts: (boolean | undefined)[] = bbMode === 'choice' ? [false, true] : bbMode === 'desperation' ? [true] : [undefined];
      // The default ammunition, then each other kind the Gun could announce (SK4 6.2).
      const dflt = defaultAmmo(env, g, def);
      // Canister is fired at a vertex, never at a hex on a Target Type (full ASL, ASLRB C8.4: `canisterAims`).
      const ammos: (AmmoKind | undefined)[] = [undefined, ...ammoKinds(def).filter((k) => k !== dflt && k !== 'CANISTER' && ammoStatus(env, g, def, k).available)];
      const named = vehicleThere ? env.query('ordnance.vttTargets', { target: t, side }, []) : [];
      // Full ASL Spotted Fire (ASLRB C9.3): each shot again through the mortar's Spotter; none in the Starter Kit.
      const spotters = env.query('ordnance.spotters', { weapon: g.id }, []);
      for (const targetType of types) {
        for (const ammo of targetType === 'IFE' ? [undefined] : ammos) {
          for (const intensive of [false, true]) {
            for (const backblast of backblasts) for (const targetUnit of targetType === 'VTT' && named.length ? named : [undefined]) for (const di of targetType === 'VTT' ? [false, true] : [false]) for (const spotter of [undefined, ...spotters]) {
              const shot: OrdnanceShot = {
                weapon: g.id,
                target: t,
                targetType,
                ...(targetUnit ? { targetUnit } : {}),
                ...(ca !== undefined ? { ca } : {}),
                ...(intensive ? { intensive } : {}),
                ...(ammo ? { ammo } : {}),
                ...(backblast !== undefined ? { backblast } : {}),
                ...(helper !== undefined ? { helper } : {}),
                ...(asHero ? { asHero } : {}),
                // Full ASL's Case G attempt (ASLRB C5.7); refused in the Starter Kit by `ordnance.deliberateImmobilization`.
                ...(di ? { deliberateImmobilization: true as const } : {}),
                ...(spotter !== undefined ? { spotter } : {}),
              };
              if (targetType === 'IFE' && intensive) continue;
              // IFE marked First (Final) Fire fires again like a MG, as Subsequent First Fire (FPF), not as Intensive Fire
              // (SK4 6.8; ASLRB C2.29): its Defensive First Fire mode is the ordinary one, as the move's own check reads it.
              const m = moving && mode === 'first' && targetType === 'IFE' ? gunFirstFireMode(env, shot) : mode;
              if (!env.query('ordnance.illegal', { shot, mode: m, side, ...(moving ? { moving } : {}) }, null)) out.push(shot);
            }
          }
        }
      }
    }
  }
  return out;
}

/** The Defensive First Fire mode of a Gun shot: by the Gun's marker (First → Intensive as SFF), IFE by the ordinary rule. */
export function gunFirstFireMode(env: QueryEnv, shot: OrdnanceShot): FireMode {
  if (shot.targetType === 'IFE') return firstFireMode(env, { units: [], sw: [shot.weapon], target: shot.target });
  const m = fireMarker(pieceOf(env, shot.weapon));
  return m === 'first' ? 'subsequentFirst' : m === 'final' ? 'fpf' : 'first';
}

export const ordnanceModule: RuleModule = {
  id: 'sk2.ordnance',
  ref: 'SK4 3.2.4, 3.3.3, 3.3.5, 6.1, 6.2, 6.8, 6.10–6.12',
  summary: 'Ordnance: the To Hit process for Guns, Intensive Fire, IFE, acquisition, breakdown.',
  requires: ['sk2.guns', 'sk1.movement', 'sk1.firePhases'],
  install(r) {
    r.event<{
      weapon: PieceId; firer: PieceId; director?: PieceId; mode: FireMode; target: HexId; targetType: TargetType; range: number;
      /** Full ASL: the Spotter of a Spotted shot (ASLRB C9.3). */
      spotter?: PieceId;
      /** Full ASL: the second SMC firing a SMC's crew-served weapon with him (ASLRB A21.13). */
      helper?: PieceId;
      /** Full ASL: a lone SMC's mortar <= 82mm fired as if a light mortar (ASLRB C9.2). */
      asLightMortar?: true;
      /** Full ASL: a hero's mortar <= 82mm fired by him as a hero, not as a light mortar (ASLRB A15.23). */
      asHero?: true;
      /** The hex fired from (since 2026-10-27), so the shot's LOS can be shown again later. */
      from?: HexId;
      th: number; red: boolean; ch: number; dr: [number, number]; drm: number; explain: { id: string; label?: string }[];
      outcome: 'miss' | 'hit' | 'ch' | 'noAmmo'; intensive: boolean; caChange: number; targets: PieceId[]; ammo: AmmoKind;
      /** Full ASL: the C3 Basic TH# and the C4 modifications that made `th` (ASLRB C3.3, C4.5). */
      basic?: number;
      mods?: { id: string; label: string; value: number }[];
      /** Full ASL: the subsequent dr after an Original 2 (ASLRB C3.6, C3.7), an Improbable Hit, the aspect it named. */
      subDr?: number;
      improbable?: true;
      location?: 'hull' | 'turret';
      /** Full ASL: aimed at the trailer the target vehicle tows (ASLRB C10.41). */
      trailer?: true;
    }>({ type: 'sk2.ordnance.shot', apply() {} });
    r.event<{ weapon: PieceId; ammo: AmmoKind; depletion: number; dr: number; result: 'kept' | 'last' | 'never' | 'malf' }>({ type: 'sk2.ordnance.ammo', apply() {} });
    r.event<{ hex: HexId; kind: 'smoke' | 'wp'; dispersed: boolean; side: SideId }>({ type: 'sk2.smoke.placed', apply() {} });
    r.event<{ weapon: PieceId; target: HexId; units: PieceId[]; mod: number; ch: boolean; airBurst: boolean }>({ type: 'sk2.ordnance.wp', apply() {} });
    // A Canister shot (full ASL, ASLRB C8.4): its IFT DR, or `noAmmo` when the Depletion Number was exceeded (C8.9).
    r.event<{ weapon: PieceId; firer: PieceId; from: HexId; mode: FireMode; target: LocId; corner?: number; dr: [number, number]; range: number; intensive?: boolean; caChange?: number; noAmmo?: boolean }>({ type: 'sk2.ordnance.canister', apply() {} });
    r.event<{ weapon: PieceId; firer: PieceId; /** The hex fired from (since 2026-10-27). */ from?: HexId; target: HexId; blockedBy: string; /** The To Hit DR still made (since 2026-11-01). */ dr?: [number, number]; ammo?: AmmoKind; noAmmo?: boolean }>({ type: 'sk2.ordnance.noLos', apply() {} });
    r.event<{ weapon: PieceId; target: HexId; targetType: TargetType; ammo: AmmoKind; ch: boolean; column: number; dr: [number, number]; drm: number; units: PieceId[] }>({ type: 'sk2.ordnance.hit', apply() {} });
    // A shot at a "?" names the units under it: the firer sees the shot and its dice, the "?" in their place.
    // A Spotter the viewer cannot see is left out of the shot (full ASL, Q&A [K33] to ASLRB C9.3), not the shot itself.
    r.redact({ id: 'sk2.ordnance.redact', events: ['sk2.ordnance.shot', 'sk2.ordnance.hit', 'sk2.ordnance.noLos'], redactEvent: (ev, viewer, env) => redactUnitLists(withoutSecretSpotter(ev, viewer, env), viewer, env) });
    r.event<{ weapon: PieceId; colored: number; rof: number; kept: boolean; why: string | null }>({ type: 'sk2.ordnance.rof', apply() {} });
    r.event<{ weapon: PieceId; hex: HexId; type: 'ITT' | 'ATT'; units: PieceId[]; level: number }>({ type: 'sk2.acquired', apply() {} });
    r.event<{ gun: PieceId; dr: number; removed: boolean }>({ type: 'sk2.gun.malf', apply() {} });
    // A circled B# MA's Low Ammo (SK4 7.2.1): its new B# is one less, and the original B# disables it for good.
    r.event<{ gun: PieceId; dr: number; b: number }>({ type: 'sk2.gun.lowAmmo', apply() {} });

    r.procedure<OrdnanceFireFn>(OP.fire, () => (ctx, shot, mode, opts) => fireOrdnance(ctx, shot, mode, opts));
    r.procedure<CanisterFn>(OP.canister, () => () => {});
    r.procedure<OrdnancePauseFn>(OP.pause, () => () => false);
    r.procedure<OrdnanceSecretDecidedFn>(OP.secretDecided, () => (_ctx, _sc, full) => full);
    r.procedure<OrdnanceResumeFn>(OP.resume, (next) => (ctx, a, d) => {
      if (a.type === 'fire.ordnance') resolveFire(ctx, a as OrdnanceAction);
      else if (a.type === 'defFire.ordnance') resolveDefFire(ctx, a as OrdnanceAction);
      else next?.(ctx, a, d);
    });
    r.procedure<ResolveHitFn>(OP.resolveHit, () => (ctx, sc, hit, targets, results) => resolveHitBase(ctx, sc, hit, targets, results));
    r.procedure<EffectsRollFn>(OP.effectsRoll, () => (ctx, _sc, _hit, label) => ctx.roll(label));
    r.procedure<WpEffectFn>(OP.wpEffect, () => wpEffect);

    // ---------------------------------------------------------------- legality
    r.contribute({
      id: 'sk2.ordnance.illegal.base',
      query: 'ordnance.illegal',
      layer: 0,
      apply: (v, { shot, mode, side, moving }, env) => v ?? ordnanceIllegal(env, shot, mode, side, moving),
    });
    // A Gun or vehicle whose crew or possessor may take no action (`unit.actionIllegal`) does not fire.
    r.contribute({
      id: 'sk2.ordnance.illegal.action',
      query: 'ordnance.illegal',
      layer: 0,
      apply: (v, { shot }, env) => {
        if (v) return v;
        const w = env.state.pieces[shot.weapon];
        return actionIllegal(env, [shot.weapon, ...(w?.loc.kind === 'held' ? [w.loc.by] : []), ...(shot.director ? [shot.director] : [])]);
      },
    });

    // ---------------------------------------------------------------- red To Hit numbers
    r.contribute({
      id: 'sk2.th.red.base',
      query: 'ordnance.redTh',
      ref: 'SK4 3.2.4',
      layer: 0,
      apply(_v, sc, env) {
        if (sc.shot.targetType === 'ATT') return true;
        if (sc.captured || sc.nonQualified) return true;
        // Nationality picks red only for a MA or Gun; an Infantry MG uses the black numbers (SK4 3.2.4; ASLRB A9.61).
        if (isMgOrdnance(sc.def)) return false;
        const year = scenarioYear(env);
        // U.S.-built ordnance used by another nationality (the "(a)" in its name) is red before 1944 and black after
        // (ASLRB A25.32), shown as "Red TH#s (Pre44)" on its counter back (SK3 Russian Vehicle Note 50).
        const v = statics(env).counters[sc.def.id];
        if (v?.kind === 'vehicle' && v.redThBefore !== undefined) return year !== undefined && year < v.redThBefore;
        const nat = sc.def.nationality;
        if (['ru', 'it', 'al', 'ax'].includes(nat)) return true;
        return nat === 'am' && year !== undefined && year < 1944;
      },
    });

    // ---------------------------------------------------------------- To Hit DRM (chart cases)
    const th = (id: string, ref: string, label: string | ((sc: ShotCtx, env: QueryEnv) => string), when: (sc: ShotCtx, env: QueryEnv) => boolean, drm: (sc: ShotCtx, env: QueryEnv) => number, secret?: (sc: ShotCtx, env: QueryEnv) => boolean) =>
      r.contribute({ id: `sk2.th.${id}`, query: 'ordnance.thDrm', ref, label, when, ...(secret ? { secret } : {}), apply: (v, sc, env) => v + drm(sc, env) });
    const thSecret = (drm: string) => (sc: ShotCtx, env: QueryEnv) => env.query('ordnance.thSecret', { sc, drm }, false);
    // Case B is for ordnance "not using Opportunity Fire" (ASLRB C5.2, A7.25), Case C3 for LATW fired "without" it (C5.34, C13.1).
    th('afph', 'case 1', (sc, env) => `+${afphDrm(sc, env)} fire in the AFPh`, (sc, env) => sc.mode === 'advancing' && !isLatw(sc.def) && !(sc.firerVehicle && pieceOf(env, sc.firerVehicle).tags[T.moved]) && !opportunityFirer(env, sc.weapon), afphDrm);
    // S27 SSR 4: +1 To Hit against the units of listed forces on listed turns.
    th('targetDrm', 'SSR', (sc, env) => `+${targetThDrm(env, sc.side, sc.target)} SSR vs these troops (Turn ${env.state.turn})`, (sc, env) => (sc.shot.targetType === 'ITT' || sc.shot.targetType === 'ATT') && targetThDrm(env, sc.side, sc.target) > 0, (sc, env) => targetThDrm(env, sc.side, sc.target));
    th('latwAfph', 'case 12', '+2 LATW fire in the AFPh', (sc, env) => sc.mode === 'advancing' && isLatw(sc.def) && !opportunityFirer(env, sc.weapon), () => 2);
    th('pinned', 'case 2', '+2 pinned firer', (sc, env) => isPinned(pieceOf(env, sc.firer)), () => 2);
    th('nonQualified', 'case 3', '+2 Non-Qualified Use', (sc) => sc.nonQualified, () => 2);
    th('captured', 'case 4', '+2 captured use', (sc) => sc.captured, () => 2);
    th('cx', 'case 5', '+1 CX', (sc, env) => isCx(pieceOf(env, sc.firer)) || (sc.shot.director !== undefined && isCx(pieceOf(env, sc.shot.director))), () => 1);
    th(
      'leadership',
      'case 6',
      (sc, env) => `${directorDrm(env, sc.shot.director!, sc.firer)} leadership`,
      (sc, env) => sc.shot.director !== undefined && directorDrm(env, sc.shot.director!, sc.firer) !== 0,
      (sc, env) => directorDrm(env, sc.shot.director!, sc.firer),
    );
    th(
      'caChange',
      'case 8',
      (sc, env) => `+${caDrm(env, sc.hex, sc.def.mount, sc.spines, !!sc.def.vehicle, sc.firer)} Covered Arc change (${env.query('vehicle.inBypass', { vehicle: sc.firer, hex: sc.hex }, false) ? 'by Bypass Target Facings, ASLRB D2.321' : `${sc.spines} hexspine${sc.spines === 1 ? '' : 's'}`}, ${mountLabel(sc.def.mount)}${caDoubled(env, sc.hex, !!sc.def.vehicle, sc.firer) ? `, ×2 in ${closeName(env, sc.hex)}` : ''})`,
      (sc) => sc.spines > 0,
      (sc, env) => caDrm(env, sc.hex, sc.def.mount, sc.spines, !!sc.def.vehicle, sc.firer),
    );
    th('smoke', 'case 7', '-2 Smoke at under 13 hexes', (sc) => isSmokeAmmo(sc.ammo) && sc.range < 13, () => -2);
    th('apcr-range', 'case 11', (sc) => `+1 ${AMMO_NAME[sc.ammo]} at 13 hexes or more`, (sc) => (sc.ammo === 'APCR' || sc.ammo === 'APDS') && sc.range >= 13, () => 1);
    th('intensive', 'case 9', '+2 Intensive Fire', (sc) => !!sc.shot.intensive, () => 2);
    th('backblast', 'SK4 4.4.3', '+2 firing from a building (no Backblast)', (sc, env) => !sc.shot.backblast && shotBackblast(env, sc) === 'choice', () => 2);
    th('tem', 'case 17', (sc, env) => `+${env.query('hex.tem', { hex: sc.target }, 0)} TEM (${terrainOf(env, sc.target).name})`, (sc, env) => temOnToHit(sc) && env.query('hex.tem', { hex: sc.target }, 0) !== 0 && !onWoodsRoad(env, woodsRoadMover(env, sc), [sc.loc ?? sc.hex], sc.target, !!sc.losBlind), (sc, env) => env.query('hex.tem', { hex: sc.target }, 0));
    const emplTh = (sc: ShotCtx, env: QueryEnv) => env.query('ordnance.gunThDrm', { sc, part: 'emplacement' }, emplacementThDrm(env, sc.target, sc.side));
    th('emplacement', 'SK4 6.3', (sc, env) => emplacementLabel(env, sc.target, emplTh(sc, env)), (sc, env) => sc.shot.targetType === 'ITT' && emplTh(sc, env) > 0, emplTh, thSecret('emplacement'));
    // Case 18 in two parts: the Hindrance outside the target hex lowers Residual FP (`OUTSIDE_TH`); the target hex's own
    // Smoke does not (SK1 3.3.1, ASLRB A8.26).
    th('hindrance', 'case 18', (sc) => `+${splitHindrance(sc.hindrance, sc.targetHindrance).outside} LOS Hindrance`, (sc) => splitHindrance(sc.hindrance, sc.targetHindrance).outside > 0, (sc) => splitHindrance(sc.hindrance, sc.targetHindrance).outside);
    th('target-smoke', 'case 18', (sc) => `+${splitHindrance(sc.hindrance, sc.targetHindrance).target} ${sc.targetHindrance?.names.join(', ') ?? 'Smoke'} (target hex)`, (sc) => splitHindrance(sc.hindrance, sc.targetHindrance).target > 0, (sc) => splitHindrance(sc.hindrance, sc.targetHindrance).target);
    th('ffnam', 'case 19', '-1 FFNAM', (sc) => !!sc.movingInfo && !sc.movingInfo.assault && !sc.movingInfo.pinned && !hazardousMover(sc), () => -1);
    th('ffmo', 'case 19', '-1 FFMO', (sc, env) => !!sc.movingInfo && !sc.movingInfo.pinned && sc.hindrance === 0 && (!!sc.movingInfo.openGround || env.query('hex.openGround', { hex: sc.target }, false) || onRoadInTheOpen(env, sc.movingInfo, [sc.loc ?? sc.hex], sc.target, !!sc.losBlind)) && !hazardousMover(sc), () => -1);
    th('acquired', 'case 20', (sc, env) => `-${acquisition(sc, env)} Acquired Target`, (sc, env) => acquisition(sc, env) > 0, (sc, env) => -acquisition(sc, env));
    th('hazardous', 'case 21', '-2 target using Hazardous Movement', (sc) => hazardousMover(sc), () => -2);
    th('targetSize', 'case 22', (sc, env) => `${targetSizeDrm(sc, env) > 0 ? '+' : ''}${targetSizeDrm(sc, env)} target size`, (sc, env) => targetSizeDrm(sc, env) !== 0, targetSizeDrm, thSecret('targetSize'));

    function afphDrm(sc: ShotCtx, env: QueryEnv): number {
      return woodsBuildingOrRubble(env, sc.hex) ? 3 : 2;
    }
    function hazardousMover(sc: ShotCtx): boolean {
      return !!sc.moving && sc.moving.length > 0 && sc.moving.every((u) => !!u) && !!sc.movingInfo && (sc.movingInfo as { hazardous?: boolean }).hazardous === true;
    }
    function acquisition(sc: ShotCtx, env: QueryEnv): number {
      const a = acquisitionOf(pieceOf(env, sc.weapon));
      return a && a.hex === sc.target ? a.level : 0;
    }
    /** Case 22 vs a Gun in the target hex: small target +1, large -1 (the first enemy Gun there). */
    function targetSizeDrm(sc: ShotCtx, env: QueryEnv): number {
      return env.query('ordnance.gunThDrm', { sc, part: 'targetSize' }, skTargetSizeDrm(sc, env));
    }
    function skTargetSizeDrm(sc: ShotCtx, env: QueryEnv): number {
      const enemy = otherSide(env.state, sc.side);
      const target = Object.values(env.state.pieces).find((p) => p.side === enemy && gun(env, p) && locOf(env.state, p) === sc.target);
      const size = target ? gun(env, target)!.targetSize : 'normal';
      return size === 'small' ? 1 : size === 'large' ? -1 : 0;
    }

    // ---------------------------------------------------------------- ROF and breakdown
    r.contribute({
      id: 'sk2.ordnance.rof.base',
      query: 'ordnance.rof',
      layer: 0,
      apply(_v, sc, env) {
        if (sc.shot.targetType === 'ATT' && sc.def.type !== 'MTR') return 0;
        let rof = sc.def.rof ?? 0;
        // A Light Mortar fired by a lone SMC has no ROF; two SMC fire it with no detriment (SK4 4.5).
        if (sc.def.light && smc(env, pieceOf(env, sc.firer)) && !otherSmcHelps(env, sc)) return 0;
        // A mortar ≤ 82mm fired by a lone SMC as if it were a light mortar loses its Multiple ROF (ASLRB A21.13, C9.2).
        if (sc.asLightMortar) return 0;
        if (sc.captured) rof -= 1;
        if (sc.nonQualified) rof -= 1;
        if (sc.spines > 0 && sc.def.mount === 'NT' && sc.def.type !== 'MTR') rof -= 1;
        return Math.max(0, rof);
      },
    });
    // Air Bursts (SK4 1.1.1): a Mortar's fire into woods (PTO: jungle, 8.2.1).
    r.contribute({
      id: 'sk2.ordnance.airBurst.base',
      query: 'ordnance.airBurst',
      layer: 0,
      apply: (_v, sc, env) => sc.def.type === 'MTR' && !!terrainOf(env, sc.target).airBursts,
    });
    // Smoke/WP fired in the PFPh is full; otherwise Dispersed (SK4 6.2).
    r.contribute({
      id: 'sk2.ordnance.smokeDispersed.base',
      query: 'ordnance.smokeDispersed',
      layer: 0,
      apply: (_v, sc) => sc.mode !== 'prep',
    });
    r.contribute({
      id: 'sk2.ordnance.breakdown.base',
      query: 'ordnance.breakdown',
      layer: 0,
      apply(_v, sc, env) {
        let b = env.query('sw.breakdown', { sw: sc.weapon, user: sc.firer, ...(sc.asLightMortar ? { lightMortar: true } : {}) }, 12) ?? 12;
        if (sc.shot.intensive) b -= 2;
        return b;
      },
    });
    // Non-Qualified Use lowers the B# by 2 (SK4 3.2.4), for IFE too.
    r.contribute({
      id: 'sk2.sw.breakdown.nonQualified',
      query: 'sw.breakdown',
      ref: 'SK4 3.2.4',
      label: '-2 Non-Qualified Use',
      when: ({ sw: id, user, lightMortar }, env) => !lightMortar && !!gun(env, pieceOf(env, id)) && !!user && mmc(env, pieceOf(env, user))?.kind !== 'crew',
      apply: (v) => (v === null ? v : v - 2),
    });
    // IFE use lowers the ROF by one (SK4 6.8); the IFT path reads `sw.rof`, the To Hit path `ordnance.rof`.
    r.contribute({
      id: 'sk2.sw.rof.ife',
      query: 'sw.rof',
      ref: 'SK4 6.8',
      when: ({ sw: id }, env) => !!gun(env, pieceOf(env, id)) || !!vehicleIfe(env, pieceOf(env, id)),
      apply: (v) => Math.max(0, v - 1),
    });
    r.contribute({
      id: 'sk2.sw.rof.nonQualified',
      query: 'sw.rof',
      ref: 'SK4 3.2.4',
      when: ({ sw: id, user }, env) => !!gun(env, pieceOf(env, id)) && !!user && mmc(env, pieceOf(env, user))?.kind !== 'crew',
      apply: (v) => Math.max(0, v - 1),
    });

    // A Light Mortar fires only through the To Hit process (SK4 4.5, 6.9), never with a fire group on the IFT.
    r.contribute({
      id: 'sk2.fire.illegal.light-mortar',
      query: 'fire.illegal',
      apply: (v, { decl }, env) =>
        v ??
        (() => {
          // An ATR is also a 1 FP SW on the IFT vs Infantry (SK4 4.4.4).
          const o = decl.sw.map((id) => ordnanceOf(env, env.state.pieces[id] ?? pieceOf(env, id))).find((d) => d?.light && d.type !== 'ATR');
          if (!o) return null;
          if (o.latw) return `A ${o.type} fires on its own To Hit Table: use Fire ${o.type}`;
          // Full ASL's U.S. recoilless rifle, a SW on the C3 To Hit Table (ASLRB C12.1).
          return o.type === 'RCL' ? 'A RCL fires on the To Hit Table: use Fire RCL' : 'A Light Mortar fires on the To Hit Table: use Fire Mortar';
        })(),
    });

    // ---------------------------------------------------------------- IFE on the IFT
    r.contribute({
      id: 'sk2.fire.illegal.ife',
      query: 'fire.illegal',
      apply(v, { decl, side, moving }, env) {
        if (v) return v;
        const guns = decl.sw.filter((id) => !!gun(env, env.state.pieces[id] ?? pieceOf(env, id)));
        if (guns.length === 0) return null;
        if (guns.length > 1 || decl.units.length > 0 || decl.sw.length > 1) return 'A Gun firing IFE may not form a Fire Group';
        if (decl.directors?.length || decl.director) return 'Leadership never modifies IFE';
        const g = pieceOf(env, guns[0]!);
        const def = gun(env, g)!;
        if (!def.ife) return 'The Gun has no Infantry Firepower Equivalent';
        const map = statics(env).map;
        const hex = hexOf(env.state, g)!;
        if (map.distance(hex, hexOfLoc(decl.target)) > (env.query('fire.swLongRange', { sw: g.id }, false) ? 32 : 16)) return env.query('fire.swLongRange', { sw: g.id }, false) ? 'IFE reaches 32 hexes, halved beyond 16 (ASLRB C2.29)' : 'IFE has a range of 16 hexes';
        if (!moving && g.tags[T2.intensive]) return 'The Gun has used Intensive Fire this Player Turn';
        if (!decl.caChange && !pieceCovers(env, g.id, map.hex(hex)!.cube, coveredArc(g), map.hex(hexOfLoc(decl.target))!.cube, hexOfLoc(decl.target))) return 'The target is outside the Covered Arc (turn the Gun first)';
        void side;
        return null;
      },
    });
    r.contribute({
      id: 'sk2.cower.ife',
      query: 'fire.cowerShift',
      layer: 950,
      ref: 'SK4 6.8',
      when: ({ attack }, env) => attack.parts.some((p) => p.kind === 'sw' && !!gun(env, pieceOf(env, p.piece))),
      apply: () => 0,
    });
    r.contribute({
      id: 'sk2.drm.ife-ca-change',
      query: 'fire.drm',
      ref: 'SK4 6.8 (case 8)',
      label: ({ attack }, env) => `+${ifeCaDrm(env, attack)} Covered Arc change`,
      when: ({ attack }) => !!attack.caChange && attack.caChange.spines > 0,
      apply: (v, { attack }, env) => v + ifeCaDrm(env, attack),
    });
    r.contribute({
      id: 'sk2.drm.ife-non-qualified',
      query: 'fire.drm',
      ref: 'SK4 3.2.4 (case 3)',
      label: '+2 Non-Qualified Use',
      when: ({ attack }, env) => attack.parts.some((p) => p.kind === 'sw' && !!gun(env, pieceOf(env, p.piece)) && mmc(env, pieceOf(env, p.firer))?.kind !== 'crew'),
      apply: (v) => v + 2,
    });

    // ---------------------------------------------------------------- ordnance hits on the IFT (SK4 3.2.4)
    // TEM was applied to the To Hit DR on the ITT; hindrance, CX, leadership and the moving-target
    // DRMs are To Hit matters; the IFT DR of a hit takes only the ATT's TEM (and a CH's reversed TEM).
    for (const target of ['sk1.drm.hindrance', 'sk1.drm.target-smoke', 'sk1.drm.leadership', 'sk1.drm.cx', 'sk1.drm.ffnam', 'sk1.drm.ffmo', 'sk1.drm.woods-road']) {
      // Full ASL: a FFE's attack on a unit entering its Blast Area takes FFMO/FFNAM in the MPh (ASLRB C1.51).
      const moverDrm = target === 'sk1.drm.ffnam' || target === 'sk1.drm.ffmo';
      r.suppress<'fire.drm'>({ id: `sk2.ordnance.suppress.${target}`, query: 'fire.drm', target, ref: 'SK4 3.2.4', when: ({ attack }) => !!attack.ordnance && !(moverDrm && attack.ordnance.ffeEntry) });
    }
    for (const target of ['sk1.drm.tem', 'ssr.fortified.drm']) {
      r.suppress<'fire.drm'>({ id: `sk2.ordnance.suppress.${target}`, query: 'fire.drm', target, ref: 'SK4 3.2.4', when: ({ attack }) => attack.ordnance?.targetType === 'ITT' });
    }
    // On the Area Target Type the TEM is an IFT DRM: a Critical Hit takes it reversed instead (SK4 6.1), not both.
    r.suppress<'fire.drm'>({
      id: 'sk2.ordnance.suppress.ch-tem',
      query: 'fire.drm',
      target: 'sk1.drm.tem',
      ref: 'SK4 6.1',
      when: ({ attack }, env) => attack.ordnance?.targetType === 'ATT' && !!attack.ordnance.ch && !attack.ordnance.airBurst && env.query('hex.tem', { hex: attack.target }, 0) > 0,
    });
    r.contribute({
      id: 'sk2.drm.ch-reversed-tem',
      query: 'fire.drm',
      ref: 'SK4 6.1',
      label: ({ attack }, env) => `-${Math.max(0, env.query('hex.tem', { hex: attack.target }, 0))} Critical Hit: TEM reversed`,
      when: ({ attack }, env) => !!attack.ordnance?.ch && !attack.ordnance.airBurst && env.query('hex.tem', { hex: attack.target }, 0) > 0,
      apply: (v, { attack }, env) => v - env.query('hex.tem', { hex: attack.target }, 0),
    });
    // Air Bursts (SK4 1.1.1): Mortar fire vs Infantry in woods takes -1 instead of the +1 woods TEM,
    // Critical Hit or not (6.1).
    r.suppress<'fire.drm'>({ id: 'sk2.ordnance.suppress.airBurst-tem', query: 'fire.drm', target: 'sk1.drm.tem', ref: 'SK4 1.1.1', when: ({ attack }) => !!attack.ordnance?.airBurst });
    r.contribute({
      id: 'sk2.drm.air-burst',
      query: 'fire.drm',
      ref: 'SK4 1.1.1',
      label: '-1 Air Burst (woods)',
      when: ({ attack }) => !!attack.ordnance?.airBurst,
      apply: (v) => v - 1,
    });

    // ⅝" Smoke disperses at the start of the placing side's next PFPh: Dispersed counters come off,
    // full ones flip (SK4 1.2.5). A Gun may fire Smoke again from the next phase (6.2).
    r.on<{ phase: string; attacker: SideId }>({
      id: 'sk2.smoke.disperse',
      event: 'turn.phaseStarted',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'PFPh') return;
        for (const [hex, m] of Object.entries(ctx.state.hexMarkers).sort()) {
          const counters = smoke58Counters(m);
          if (!counters.some((c) => c.side === ev.payload.attacker)) continue;
          const left = counters.flatMap((c) => (c.side !== ev.payload.attacker ? [c] : c.dispersed ? [] : [{ ...c, dispersed: true }]));
          for (const e of smoke58Markers(hex as HexId, m, left)) ctx.emit('hex.marker', e);
        }
      },
    });
    r.on<{ phase: string }>({
      id: 'sk2.smoke.phase-end',
      event: 'turn.phaseEnded',
      handler(ctx) {
        for (const p of Object.values(ctx.state.pieces).sort(byId)) if (p.tags[T2.firedNonSmoke] !== undefined) setTags(ctx, p.id, { [T2.firedNonSmoke]: null });
      },
    });

    // Acquisition is lost (SK4 6.10) when the Gun fires its IFE or its manning unit fires inherent FP...
    r.on<{ attack: { parts: PieceId[]; target: string } }>({
      id: 'sk2.ordnance.acq.ife',
      event: 'sk1.fire.attack',
      handler(ctx, ev) {
        const { parts, target } = ev.payload.attack;
        for (const id of parts) {
          const p = ctx.state.pieces[id];
          if (!p) continue;
          if (ordnanceOf(ctx, p) && p.tags[T2.acq] !== undefined) setTags(ctx, id, ACQ_CLEAR);
          // Each weapon the firer holds that is not in the attack: its manning unit fired its inherent FP (SK4 6.10).
          for (const held of allOrdnanceHeldBy(ctx, id))
            if (held.tags[T2.acq] !== undefined && !parts.includes(held.id)) setTags(ctx, held.id, ACQ_CLEAR);
          // A SW the unit fires (its MG) at a different target: its manning Infantry "attacks a different target", and
          // the Ordnance it holds loses that acquisition (SK4 6.10).
          if (p.loc.kind === 'held' && !ordnanceOf(ctx, p))
            for (const held of allOrdnanceHeldBy(ctx, p.loc.by))
              if (held.tags[T2.acq] !== undefined && !parts.includes(held.id) && held.tags[T2.acqHex] !== target) setTags(ctx, held.id, ACQ_CLEAR);
        }
      },
    });
    // ...when the Gun or its manning Infantry leaves its location, or the manning unit breaks.
    r.on<{ id: PieceId; tags: Record<string, unknown> }>({
      id: 'sk2.ordnance.acq.broken',
      event: 'piece.tagged',
      handler(ctx, ev) {
        if (ev.payload.tags[T.broken] !== true) return;
        for (const held of allOrdnanceHeldBy(ctx, ev.payload.id)) if (held.tags[T2.acq] !== undefined) setTags(ctx, held.id, ACQ_CLEAR);
      },
    });
    r.on<{ id: PieceId; reason: string }>({
      id: 'sk2.ordnance.acq.eliminated',
      event: 'piece.eliminated',
      handler(ctx, ev) {
        // An acquired unit that dies drops off the ½" counter; when the last of them does, the counter waits in their
        // Location for the next enemy unit to enter (SK4 6.10 and ASLRB C6.5 list no target elimination among the ways
        // acquisition is lost; C6.51: it applies to every Known unit in that Location).
        for (const g of gunsWithAcquisition(ctx)) {
          const a = acquisitionOf(g)!;
          if (!a.units.includes(ev.payload.id)) continue;
          setTags(ctx, g.id, { [T2.acqUnits]: a.units.filter((u) => u !== ev.payload.id).join(',') });
        }
      },
    });
    // The ½" counter follows its target while the Gun keeps a LOS to it; when the target leaves the
    // LOS the counter stays in the last hex it had a LOS to, and the next enemy unit to enter that
    // hex receives it (SK4 6.10). The ⅝" counter belongs to its hex and tracks nothing (6.11).
    r.on<{ id: PieceId; loc: { kind: string; hex?: HexId } }>({
      id: 'sk2.ordnance.acq.moved',
      event: 'piece.moved',
      handler(ctx, ev) {
        const p = ctx.state.pieces[ev.payload.id];
        if (!p) return;
        // A Gun (or an AFV's MA) leaving its location loses its own acquisition; an AFV is also a target
        // that other Guns' counters follow, below.
        const to = ev.payload.loc.kind === 'hex' ? ev.payload.loc.hex! : null;
        // Full ASL: a Stabilized Gun keeps it while it keeps its LOS to the target (`ordnance.keepsAcqOnMove`).
        const keeps = (g: PieceId) => ctx.query('ordnance.keepsAcqOnMove', { gun: g, to }, false);
        if (ordnanceOf(ctx, p)) {
          if (p.tags[T2.acq] !== undefined && !keeps(p.id)) setTags(ctx, p.id, { ...ACQ_CLEAR, [T2.emplaced]: null });
        } else {
          for (const held of allOrdnanceHeldBy(ctx, p.id)) if (held.tags[T2.acq] !== undefined && !keeps(held.id)) setTags(ctx, held.id, ACQ_CLEAR);
        }
        for (const g of gunsWithAcquisition(ctx)) {
          const a = acquisitionOf(g)!;
          if (a.units.includes(p.id)) {
            const gh = hexOf(ctx.state, g);
            if (to && gh && hasLos(ctx, gh, to)) {
              // An acquired stack that scatters into different hexes keeps one counter, on the target of the firer's
              // choice (SK4 6.10; ASLRB C6.5): while some acquired units are still elsewhere the counter stays put, and
              // the firer is asked once the move is done (below). A stack moving together is apart only for a moment
              // (each unit's move is its own event), and the counter goes with the last of them.
              const elsewhere = a.units.some((u) => u !== p.id && ctx.state.pieces[u] && hexOf(ctx.state, ctx.state.pieces[u]!) !== to);
              setTags(ctx, g.id, { [T2.acqHex]: elsewhere ? a.hex : to });
            } else setTags(ctx, g.id, { [T2.acqUnits]: a.units.filter((u) => u !== p.id).join(',') });
          } else if (a.type === 'ITT' && a.units.length === 0 && to === a.hex && p.side !== g.side && p.tags['wreck'] !== true && (isPersonnelDef(defOf(ctx, p)) || isVehicleDef(defOf(ctx, p)))) {
            setTags(ctx, g.id, { [T2.acqUnits]: p.id });
          }
        }
      },
    });
    // The firer is asked which hex keeps a scattered acquisition as soon as the move that scattered it is done, before
    // anything else that follows it (Defensive First Fire, the mover's next order): on top of the next decision pushed.
    r.on<{ decision: { kind: string } }>({
      id: 'sk2.ordnance.acq.ask',
      event: 'decision.pushed',
      handler(ctx, ev) {
        if (ev.payload.decision.kind === ACQ_CHOICE_DECISION) return;
        for (const g of gunsWithAcquisition(ctx).filter((x) => acqCandidates(ctx, x).length > 1)) {
          const asked = ctx.state.decisions.find((d) => d.kind === ACQ_CHOICE_DECISION && d.data?.['gun'] === g.id);
          if (asked) ctx.popDecision(asked.id);
          ctx.pushDecision({ kind: ACQ_CHOICE_DECISION, owner: g.side, deadlineClass: 'turn', data: { gun: g.id } });
        }
      },
    });
    // The firer's choice of the hex that keeps a scattered acquisition (SK4 6.10).
    r.event<{ weapon: PieceId; hex: HexId; units: PieceId[] }>({ type: 'sk2.acq.kept', apply() {} });
    r.action<AcqChooseAction>({
      type: 'acq.choose',
      decisionKinds: [ACQ_CHOICE_DECISION],
      legal(env, d) {
        const g = env.state.pieces[d.data?.['gun'] as PieceId];
        return g ? acqCandidates(env, g).map((hex) => ({ type: 'acq.choose' as const, gun: g.id, hex })) : [];
      },
      validate(env, a, d) {
        if (a.gun !== d.data?.['gun']) return 'Not the Gun asked about';
        const g = env.state.pieces[a.gun];
        if (!g) return null;
        const a0 = acquisitionOf(g);
        // Nothing left to choose (they came together again, or one side of the split is gone): the counter stays.
        if (acqCandidates(env, g).length < 2) return a0 === null || a.hex === a0.hex ? null : 'The acquisition is no longer split';
        return acqCandidates(env, g).includes(a.hex) ? null : 'None of the acquired units is in that hex';
      },
      resolve(ctx, a, d) {
        ctx.popDecision(d.id);
        const g = ctx.state.pieces[a.gun];
        const acq = g && acquisitionOf(g);
        if (!g || !acq || acqCandidates(ctx, g).length < 2) return;
        const units = acq.units.filter((u) => ctx.state.pieces[u] && hexOf(ctx.state, ctx.state.pieces[u]!) === a.hex);
        setTags(ctx, g.id, { [T2.acqHex]: a.hex, [T2.acqUnits]: units.join(',') });
        ctx.emit('sk2.acq.kept', { weapon: g.id, hex: a.hex, units });
      },
    });
    r.autoResolver({
      id: 'sk2.acq.choice.auto',
      decisionKind: ACQ_CHOICE_DECISION,
      resolve(env, d, reason) {
        const g = env.state.pieces[d.data?.['gun'] as PieceId];
        const a = g && acquisitionOf(g);
        // Moot: the Gun or its acquisition is gone, or the units are together again (or a shot chose for him).
        if (!g || !a || acqCandidates(env, g).length < 2) return { type: 'acq.choose', gun: d.data?.['gun'], hex: a?.hex ?? '' };
        // Time ran out: the counter stays where it was if any acquired unit is still there.
        if (reason === 'timeout') {
          const c = acqCandidates(env, g);
          return { type: 'acq.choose', gun: g.id, hex: c.includes(a.hex) ? a.hex : c[0]! };
        }
        return null;
      },
    });
    function gunsWithAcquisition(env: QueryEnv): Piece[] {
      return Object.values(env.state.pieces).filter((g) => ordnanceOf(env, g) && g.tags[T2.acq] !== undefined).sort(byId);
    }

    // ---------------------------------------------------------------- Guns as targets (SK4 6.7)
    r.procedure<ApplyResultFn>(FP.applyResult, (next) => (ctx, attack, column, baseFinal, out) => {
      if (!attack.ordnance || !next) {
        next?.(ctx, attack, column, baseFinal, out);
        return;
      }
      const handled = new Set(ctx.proc<GunHitFn>(OP.gunHit)(ctx, attack, column, baseFinal));
      next(ctx, { ...attack, targets: attack.targets.filter((u) => !handled.has(u)) }, column, baseFinal, out);
    });
    r.procedure<HitWithoutDrFn>(OP.hitWithoutDr, () => () => {});
    r.procedure<GunHitFn>(OP.gunHit, () => (ctx, attack, column, baseFinal) => {
      if (!attack.ordnance) return [];
      const tables = statics(ctx).tables;
      const direct = tables.ift(column, baseFinal);
      const enemy = otherSide(ctx.state, attack.side);
      const handled = new Set<PieceId>();
      for (const g of Object.values(ctx.state.pieces).filter((p) => p.side === enemy && gun(ctx, p) && hexOf(ctx.state, p) === attack.target).sort(byId)) {
        const manner = g.loc.kind === 'held' ? g.loc.by : null;
        if (manner && !attack.targets.includes(manner)) continue;
        if (attack.ordnance.ch || direct.kind === 'KIA') {
          ctx.emit('sk2.gun.destroyed', { gun: g.id, reason: attack.ordnance.ch ? 'Critical Hit' : 'Direct Hit (KIA)' });
          ctx.emit('piece.eliminated', { id: g.id, reason: attack.ordnance.ch ? 'Critical Hit' : 'Direct Hit' });
          if (manner) {
            // A CH destroys the crew whatever the IFT DR (SK4 6.1, 6.7), so it is reported as a kill.
            const result: IftResult = attack.ordnance.ch ? { kind: 'KIA' } : direct;
            ctx.emit('sk1.fire.result', { unit: manner, result, finalDr: baseFinal, ...(attack.ordnance.ch ? { critical: true } : {}) });
            ctx.proc<CasualtyFn>(MP.casualtyReduce)(ctx, manner, 'Direct Hit');
            if (ctx.state.pieces[manner]?.loc.kind !== 'eliminated') ctx.proc<CasualtyFn>(MP.casualtyReduce)(ctx, manner, 'Direct Hit');
            handled.add(manner);
          }
        } else if (direct.kind === 'K') {
          setTags(ctx, g.id, { [T.malf]: true });
          ctx.emit('sk2.gun.malf', { gun: g.id, dr: baseFinal, removed: false });
          if (manner) {
            ctx.emit('sk1.fire.result', { unit: manner, result: direct, finalDr: baseFinal });
            ctx.proc<CasualtyFn>(MP.casualtyReduce)(ctx, manner, 'Direct Hit (K)');
            handled.add(manner);
          }
        }
      }
      return [...handled];
    });

    // ---------------------------------------------------------------- actions
    r.action<OrdnanceAction>({
      type: 'fire.ordnance',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const mode = PHASE_FIRE_MODE[env.state.phase];
        if (!mode) return [];
        const side = phaseOwner(env);
        const targets = fireTargets(env, side);
        // Full ASL: a Location holding only what a Vehicle Target Type shot may aim at (a wreck, D10.1) is offered for that.
        const vttOnly = env.query('ordnance.vttOnlyTargets', { side }, []).filter((t) => !targets.includes(t));
        const shots = [...simpleShots(env, side, targets, mode), ...(vttOnly.length ? simpleShots(env, side, vttOnly, mode).filter((x) => x.targetType === 'VTT') : [])];
        return shots.map((shot) => ({ type: 'fire.ordnance', shot }));
      },
      validate(env, a) {
        const mode = PHASE_FIRE_MODE[env.state.phase];
        if (!mode) return 'No fire attacks in this phase';
        if (a.side !== phaseOwner(env)) return 'Not your fire phase';
        return env.query('ordnance.illegal', { shot: a.shot, mode, side: a.side }, null);
      },
      resolve(ctx, a, d) {
        if (!ctx.proc<OrdnancePauseFn>(OP.pause)(ctx, a, d)) resolveFire(ctx, a);
      },
    });
    function resolveFire(ctx: Ctx, a: OrdnanceAction) {
      ctx.proc<OrdnanceFireFn>(OP.fire)(ctx, a.shot, PHASE_FIRE_MODE[ctx.state.phase]!);
      if (!ctx.state.result) {
        ctx.popDecision();
        askPhaseOwner(ctx, phaseOwner(ctx));
      }
    }

    r.action<OrdnanceAction>({
      type: 'defFire.ordnance',
      decisionKinds: [FIRST_FIRE],
      legal(env) {
        const ms = moveState(env);
        if (!ms || !ms.hex) return [];
        const side = otherSide(env.state, env.state.attacker);
        const out: OrdnanceAction[] = [];
        // The moving stack, and (full ASL) units it left in Bypass of another hex (ASLRB A4.32, A4.33).
        for (const target of firstFireLocations(env, ms)) {
          const view = firstFireView(env, ms, target)!;
          for (const shot of simpleShots(env, side, [target], 'first', firstFireTargets(env, view))) {
            if (!defShotIllegal(env, shot, side)) out.push({ type: 'defFire.ordnance', shot } as OrdnanceAction);
          }
        }
        return out;
      },
      validate(env, a) {
        const ms = moveState(env);
        if (!ms || !ms.hex) return 'Nothing is moving';
        if (!firstFireView(env, ms, a.shot.target)) return 'Defensive First Fire must target the moving stack';
        return defShotIllegal(env, a.shot, a.side);
      },
      resolve(ctx, a, d) {
        if (!ctx.proc<OrdnancePauseFn>(OP.pause)(ctx, a, d)) resolveDefFire(ctx, a);
      },
    });
    function resolveDefFire(ctx: Ctx, a: OrdnanceAction) {
      const ms = moveState(ctx)!;
      const view = firstFireView(ctx, ms, a.shot.target) ?? ms;
      const mode = gunFirstFireMode(ctx, a.shot);
      // Who held the weapon as it fired, whatever becomes of it in the shot.
      const counted = weaponShotIds(ctx, a.shot.weapon);
      const targets = firstFireShotTargets(ctx, view, [...counted, ...(a.shot.director !== undefined ? [a.shot.director] : [])]);
      const out = ctx.proc<OrdnanceFireFn>(OP.fire)(ctx, a.shot, mode, { moving: targets, movingInfo: movingInfo(ctx, view) });
      recordRofChoice(ctx, a.shot.target, [a.shot.weapon], out.rofResidual !== undefined ? [{ sws: [a.shot.weapon], residual: out.rofResidual }] : undefined);
      // A Gun that never had the Special Ammo has not fired (SK4 6.2), so the shot does not count
      // against this location: it may fire again here with other ammo.
      finishDefensiveFire(ctx, out.noAmmo ? [] : [...counted, ...(a.shot.director !== undefined ? [a.shot.director] : [])]);
    }

    function defShotIllegal(env: QueryEnv, shot: OrdnanceShot, side: SideId): string | null {
      const moving = moveState(env);
      if (!moving || !moving.hex) return 'Nothing is moving';
      // At units left in Bypass of another hex: that Location's MF and First Fire counts (ASLRB A4.32, A4.33).
      const ms = firstFireView(env, moving, shot.target) ?? moving;
      const mode = gunFirstFireMode(env, shot);
      if (shot.targetType === 'IFE') {
        const sc = shotContext(env, shot, mode, side, { moving: firstFireTargets(env, ms) });
        const decl = ifeDeclaration(env, shot, sc);
        const why = firstFireIllegal(env, ms, decl, side);
        if (why) return why;
        return env.query('ordnance.illegal', { shot, mode, side, moving: firstFireTargets(env, ms) }, null);
      }
      // A Gun marked First Fire fires again only as Intensive Fire (SK4 3.3.3), at any range.
      if (mode === 'subsequentFirst' && !shot.intensive) return 'A Gun marked First Fire may only fire again as Intensive Fire';
      if (mode === 'fpf') return 'A Gun marked Final Fire cannot fire again';
      const why = env.query('ordnance.illegal', { shot, mode, side, moving: firstFireTargets(env, ms) }, null);
      if (why) return why;
      for (const id of [...weaponShotIds(env, shot.weapon), ...(shot.director !== undefined ? [shot.director] : [])]) {
        const again = shotRefusal(env, ms, id);
        if (again) return again;
      }
      return null;
    }

    // The defender is interrupted for a Gun shot too.
    r.contribute({
      id: 'sk2.move.firstFire.ordnance',
      query: 'move.firstFireAvailable',
      apply(v, { hex, units, side }, env) {
        if (v) return v;
        const hiddenToo = env.query('move.firstFireCountsHidden', {}, true);
        return simpleShots(env, side, [hex], 'first', units).some((shot) => {
          if (defShotIllegal(env, shot, side)) return false;
          const g = pieceOf(env, shot.weapon);
          // Full ASL asks on a public condition for hidden units (`move.firstFireCountsHidden`).
          if (!hiddenToo && (isHidden(g) || (g.loc.kind === 'held' && isHidden(pieceOf(env, g.loc.by))))) return false;
          return plausibleShot(env, [locOf(env.state, g)!], hex);
        });
      },
    });
  },
};
