import type { Action, Ctx, Decision, DiceRoll, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { hexOfLoc, locOf, type LocId } from '../common/location';
import { hexOf, otherSide, personnelAt, swHeldBy } from '../common/pieces';
import { capturedUseExempt } from '../sk1/forceRules';
import { FP, buildAttack, directorsOf, simpleDeclarations, type FireDeclaration, type FireMode, type ResolveFireFn } from '../sk1/fire';
import { DEF_FIRE_PAUSE, finishDefensiveFire, firstFireIllegal, firstFireMode, firstFireView, moveInternals, moveState, movingInfo, noteDefensiveFirers, recordRofChoice, resolveDefFire, weaponShotIds, type DefFireAction, type DefFirePauseFn } from '../sk1/movement';
import { firstFireTargets, moveLoc } from '../sk1/moveState';
import { fpfCheck, fpfLeaderLends } from '../sk1/fire';
import { T, fireMarker, inMelee, isBroken, isCaptured, isPinned, mmc, pieceOf, setTags, smc, sw } from '../sk1/status';
import { OP, backblastFrom, enemyVehicleAt, gunFirstFireMode, ifeDeclaration, shotContext, simpleShots, woodsBuildingOrRubble, type OrdnanceAction, type OrdnanceFireFn, type OrdnanceFireOpts, type OrdnancePauseFn, type OrdnanceResumeFn, type OrdnanceShot, type ShotCtx } from '../sk2/ordnance';
import { ammoKinds, ammoStatus, defaultAmmo } from '../sk2/ammo';
import { coveredArc, isHidden, ordnanceOf } from '../sk2/status';
import { pfCheck, pfIllegal, pfShotKey, firePf, simplePfShots, type PfShot } from '../sk3/panzerfaust';
import { paatc } from '../sk3/paatc';
import { T3, inMotion, vehicle as vehicleDef } from '../sk3/status';
import { reactionFireIllegal, reactionPairIllegal, resolveVsVehicle } from '../sk3/vehicleCc';
import { fireBffMg, turnToFire, vehicleMgOf } from '../sk3/vehicleMg';
import { mpInLosOf } from '../sk3/vehicleFire';
import { isConcealed } from '../sk4/status';
import { HD_CHOICE_EXT, type HdChoiceState } from './hullDown';
import { askHdChoice, hdQuestion } from './hullDownChoice';
import { installMaintainCa } from './maintainCa';
import { saPieceOf } from './secondaryArmament';
import { prcBffDeclarations, prcVehicleOf } from './prcFire';
import { pendingOvr } from './vehicleOvr';

/*
 * Gun Duels (ASLRB C2.2401, C5.33).
 *
 * - "Vs a non-concealed, non-Aerial DEFENDER's declared Defensive First Fire attack on it, a vehicle may attempt to Bounding
 *   First Fire its MA (/other-FP, including Passenger FP/SW) at that DEFENDER first, provided the vehicle need not change CA,
 *   is not conducting an OVR, its total Gun Duel DRM (i.e., its total Firer-Based [5.] and Acquisition [6.5] TH DRM for its
 *   potential shot) is < that of the DEFENDER, and the DEFENDER's attack is not Reaction Fire." So once a Defensive First Fire
 *   attack is declared at the moving vehicle's Location — an ordnance shot on the Vehicle Target Type, a Gun's IFE, a PF, or
 *   an attack on the IFT by Infantry, MG or a vehicle's MG (Q&A [VFTT 18 Sep 1998] to C2.2401: an Infantry attack too) — by
 *   firers none of which is concealed or hidden, the attack waits (`gunDuel` decision) while the vehicle's owner answers with
 *   one of the vehicle's Bounding First Fire attacks at a firing Location that needs no CA change: its MA (or its IFE), or its
 *   MGs; or declines (the answer when time runs out). There is no vehicle Overrun or Reaction Fire through these attacks.
 *   The vehicle's "other-FP" includes its Passengers'/Riders' FP and SW, alone or in a Fire Group with its MGs (D6.64): their
 *   Gun Duel DRM is that of an attack on the IFT, with Case C as NT fire from the vehicle (below).
 * - Which side fires first: the lower total Gun Duel DRM. A declaration whose DRM is the higher is still a Bounding First Fire
 *   declaration: the DEFENDER fires first, then the vehicle, with no other Defensive First Fire between (Q&A [K33] to
 *   C2.2401). Equal: both DR are made (the DEFENDER's first); "the lower Final TH (or non-ordnance IFT) DR fires first—and
 *   voids the opponent's return shot by eliminating, breaking, stunning or shocking it. If those two Final DR are equal, both
 *   shots are resolved simultaneously" (the DEFENDER's resolved first, the vehicle's whatever it did). The second attack of
 *   any order is made only by firers still able: not eliminated, broken, stunned, shocked, or wrecked; a Fire Group's firers
 *   that are still able make it without the others.
 * - Gun Duel DRM: every To Hit DRM of an ordnance shot whose lettered Case is A–I (C5, firer-based) or N (Acquisition, C6.5),
 *   and the other firer-based DRM C5 lists (CX, overstacking, leadership — Q&A [VFTT 27 Feb 1999] to C5 —, Encircled, a hero's,
 *   a firer on Wire). Never the doubling of the lower dr of Case C4 (it is no DRM here) nor a Gyrostabilizer's +1 (Q&A to
 *   C2.2401: both excluded): a Stabilized Gun's Gun Duel DRM is that of the same Gun without its Gyrostabilizer (plain Case
 *   C when stopped; Case C/C1/C2 alone when not), while its To Hit DR uses the Gyrostabilizer (`asl/gyro.ts`).
 * - "The order of fire for non-ordnance/SW is determined as if it were ordnance [EXC: TH Case A can apply to non-ordnance/SW
 *   only if mounted-on/aboard a vehicle that is changing CA; all such non-turret-mounted fire is considered NT for purposes of
 *   TH Case C, and A.5 applies to any type of FG]": an attack on the IFT counts the firer-based DRM it takes on the IFT
 *   (leadership, CX, overstacking, Encircled, hero, Wire; a vehicle weapon's CA change), plus as if ordnance Case D (+2, a
 *   pinned firer), Case E (+2, doubled in woods/building/rubble, a firer in the target hex), Case H (+2, a captured SW), and
 *   for a vehicle's MG in its own Bounding First Fire or in Motion Case C: +4 (turret-mounted CMG/AAMG of a turreted vehicle)
 *   or +5 (any other: NT), +1 from woods/building/rubble, +1 (C1) after 2½-3 MP, +2 (C2) after ≤ 2 MP in the target's LOS
 *   (the C2.2401 EX: a PSW's MA or CMG, Case C2, +6). A.5: a DRM that applies to some of a FG's firers applies to it only if
 *   it is detrimental. A Gun's IFE ("not considered ordnance", C2.29) drops Case A unless vehicular, and Case N (IFE never uses
 *   Acquisition). A PF (a LATW: Cases E and H are not its) counts Case D, Case C3's +2 when it takes it instead of the
 *   Backblast, and its unit's firer-based DRM on the IFT.
 * - "Any CA change the DEFENDER requires in order to shoot is made before the ATTACKER's shot if the DEFENDER's total Gun
 *   Duel DRM is ≤ the ATTACKER's": with equal DRM an ordnance DEFENDER turns before the DR (its shot keeps that turn's Case A).
 * - "After the initial Gun Duel has been fully resolved ... that DEFENDER may announce another attack vs that ATTACKER who in
 *   turn may declare another Gun Duel; this time the printed ROF of one firing weapon on each side may be included as a
 *   negative DRM": only between the same two (Q&A [K33] to C2.2401), recorded for the MPh (`PAIRS_EXT`).
 * - A winner that keeps its ROF fires again only after the loser's shot (Q&A [Gen24.2] to C2.24 & C2.2401): both shots are
 *   resolved before anyone decides anything else.
 * - Hull Down (B9.36, D4.2): each side's AFV aimed at by an ordnance shot of the duel chooses HD or in-hex TEM after the duel
 *   is declared and before any DR; the moving vehicle's choice for the DEFENDER's shot is made before the Gun Duel question.
 * - C6.17: "all MF/MP thusly expended by the target in that Location before the firer takes his first shot may (must, if
 *   engaging in a Gun Duel; 2.2401) be used to minimize the application of Case J1/J2 DRM to that first shot": the DEFENDER's
 *   duel shot is credited, as every Defensive First Fire shot is (`asl/caseJ.ts`), the MP that minimize its Case J.
 * - C5.33: "If the Bounding First Firer vehicle declares a shot prior to any MP expenditure, a DEFENDER can still declare a
 *   Gun Duel (2.2401) that he might win (due to the Bounding First Firer's use of TH Case C), and thus he could fire before the
 *   vehicle expends any MP"; "Only the ATTACKER may declare a Gun Duel [EXC: not if the DEFENDER has done so as per 5.33]".
 *   So a vehicle's Bounding First Fire (MA or MGs) declared before it has spent any MP in its MPh waits while the DEFENDER may
 *   declare a Defensive First Fire attack at the vehicle by units in the Location it aims at (Q&A [K33] to C2.2401 & C5.33:
 *   "Third parties cannot intervene") whose Gun Duel DRM is ≤ the vehicle's (one "he might win"); the duel is then resolved
 *   as above, the vehicle's declared attack its side's.
 *   A DEFENDER vehicle's MG/IFE attack that turns its turret, or a bow MG's that turns its hull, does the same: the turret or
 *   hull turns before the DR (the hull with its Bog Checks in woods or a building, a bog stopping it short voiding the
 *   DEFENDER's attack, the vehicle firing alone), and the IFT DR keeps that turn's Case A (as the attack's CA change, so the
 *   D3.51 turn record follows from it).
 * - C5.33 against its PRC's Bounding First Fire too (`prc.bff`): "A vehicle (including its Passengers)" fires Bounding Fire
 *   (C5.3), and C2.2401 counts "Passenger FP/SW" as the vehicle's own attack.
 * - C5.33 with D7.21 (Q&A [K33] to C2.2401, C5.33 & D7.21: a vehicle in Bypass of an Infantry unit's woods hex declares
 *   Bounding First Fire before any MP; the Infantry may declare a Gun Duel and, winning, "use CC Reaction Fire (D7.21) as its
 *   attack ... if not held in Melee (e.g., vehicle was in Motion)"): the DEFENDER's options also hold a CC Reaction Fire
 *   attack at the vehicle by each unit in the vehicle's Location that may make one (an MMC alone or with a SMC, as D7.21's
 *   A11.5 allows), not concealed or hidden (C2.2401: a non-concealed DEFENDER) and not in Melee. Its Gun Duel DRM is that of
 *   an attack on the IFT by those units (C2.2401 EXC: leadership, CX, Case E for a firer in the target hex). "To attempt CC
 *   Reaction Fire vs an AFV, the DEFENDER must first pass a PAATC" (D7.21): the PAATC is taken as the duel is declared,
 *   before either DR; a failure pins the unit, there is no duel, and the vehicle's Bounding First Fire is resolved. In a
 *   DR-off its Final DR is the CC DR with the CC DRM, the same DR then resolving the CC attack. A win voids the vehicle's
 *   shot only by C2.2401's list (eliminated, broken, stunned, shocked; a captured vehicle no longer fires for its owner): an
 *   Immobilized vehicle still fires. A unit the vehicle pins first makes no CC Reaction Fire (D7.213).
 * - "provided the vehicle ... is not conducting an OVR (D7.1), ... and the DEFENDER's attack is not Reaction Fire (D7.2)"
 *   (C2.2401; Q&A [VFTT 18 Sep 1998]: "an Overrun can never be a Gun Duel"): no duel is asked while an Overrun is pending,
 *   before it is resolved or in its Reaction Fire window; CC Reaction Fire and Street Fighting Reaction Fire are actions of
 *   their own that never wait for a duel.
 */

export const GUN_DUEL_DECISION = 'gunDuel';
export const GUN_DUEL_EVENT = 'asl.gunDuel';
export const GUN_DUEL_VOIDED_EVENT = 'asl.gunDuel.voided';
export const GUN_DUEL_PENDING_EXT = 'asl.gunDuel.pending';
const PENDING_EXT = GUN_DUEL_PENDING_EXT;
const RESOLVING_EXT = 'asl.gunDuel.resolving';
/** Whether the shots of a declared Gun Duel are being resolved now (C2.2401). */
export const gunDuelResolving = (env: QueryEnv): boolean => !!env.state.ext[RESOLVING_EXT];
/** The vehicle|DEFENDER-attack pairs that have dueled this MPh (C2.2401: a later duel of the same two counts the ROF). */
export const PAIRS_EXT = 'asl.gunDuel.pairs';
const RESUME = 'gunDuel.resume';

/** One side's attack in a Gun Duel: an ordnance shot (or IFE), a PF, or an attack on the IFT. */
/** C5.33 with D7.21: a CC Reaction Fire attack at the vehicle by `unit` (with a SMC `with`) in its Location `target`. */
export interface CcRfAttack {
  unit: PieceId;
  with?: PieceId;
  target: LocId;
}
export type DuelAttack =
  | { shot: OrdnanceShot; pf?: undefined; decl?: undefined; ccrf?: undefined }
  | { pf: PfShot; shot?: undefined; decl?: undefined; ccrf?: undefined }
  | { decl: FireDeclaration; shot?: undefined; pf?: undefined; ccrf?: undefined }
  | { ccrf: CcRfAttack; shot?: undefined; pf?: undefined; decl?: undefined };
export type GunDuelAction = Action & ({ type: 'gunDuel.declare'; shot?: OrdnanceShot; decl?: FireDeclaration; pf?: PfShot; ccrf?: CcRfAttack } | { type: 'gunDuel.decline' });
export interface GunDuelOption {
  /** The attack: the vehicle's MA shot or MGs, or (C5.33) the DEFENDER's ordnance shot, PF or IFT attack. */
  shot?: OrdnanceShot;
  decl?: FireDeclaration;
  pf?: PfShot;
  /** C5.33 with D7.21: the DEFENDER's CC Reaction Fire attack. */
  ccrf?: CcRfAttack;
  /** This attack's total Gun Duel DRM. */
  drm: number;
  /** Who fires first with it: the vehicle, the DEFENDER, or a DR-off. */
  order: 'vehicle' | 'defender' | 'drOff';
}
export interface GunDuelQuestion {
  vehicle: PieceId;
  /** The DEFENDER's weapon (or its lead firer for an attack on the IFT or a PF) and firing unit, and its Gun Duel DRM. */
  weapon: PieceId;
  firer: PieceId;
  defDrm: number;
  /** A later duel of the same two: each side's printed ROF counts (C2.2401). */
  again: boolean;
  options: GunDuelOption[];
  /**
   * C5.33: put to the DEFENDER against the vehicle's Bounding First Fire declared before any MP: `vDrm` is the vehicle's
   * Gun Duel DRM, `weapon`/`firer` the vehicle's, and the options are the DEFENDER's attacks (`defDrm` unused).
   */
  vsBff?: true;
  vDrm?: number;
  /** C5.33: what the vehicle fires (its weapon, or the units and SW of its own or its PRC's attack) and at which Location. */
  bff?: { firers: PieceId[]; directors?: PieceId[]; target: LocId };
}
export interface GunDuelEvent {
  vehicle: PieceId;
  weapon: PieceId;
  drm: { vehicle: number; defender: number };
  order: 'vehicle' | 'defender' | 'simultaneous';
  /** The two Final DR of a DR-off. */
  finals?: { vehicle: number; defender: number };
  /** C5.33: the DEFENDER declared it against a Bounding First Fire made before any MP. */
  vsBff?: true;
  /** The DEFENDER attack's key for "the same two" when it is not `weapon` (an attack on the IFT by several). */
  key?: string;
  /** Which side's attack named its Armor Leader (D3.44): his modifier is in that side's DRM. */
  armorLeader?: { vehicle?: true; defender?: true };
}
/** The second shot of a Gun Duel that was not made: its firer could no longer fire (C2.2401 "voids"). */
export interface GunDuelVoidedEvent {
  vehicle: PieceId;
  weapon: PieceId;
  voided: 'vehicle' | 'defender';
}
interface Pending {
  /** The declared action held: the DEFENDER's (`defFire.ordnance`, `defFire.pf`, `defFire`) or, C5.33, the vehicle's. */
  action: Action;
  decisionId: string;
  /** Hull Down choices made for this duel, one per AFV aimed at. */
  hds: NonNullable<HdChoiceState>[];
  /** Once declared, while a Hull Down question of the duel is out. */
  duel?: { def: DuelAttack; veh: DuelAttack; q: GunDuelQuestion };
}

const FIRER_CASES = new Set(['A', 'B', 'C', 'C1', 'C2', 'C3', 'C4', 'D', 'E', 'F', 'G', 'H', 'I', 'N']);
// An Armor Leader's (or an Inexperienced Crew's quasi one's) leadership DRM is Firer-Based (D3.44, D3.45; Q&A to C5).
const FIRER_OTHER = new Set(['asl.al.th', 'sk2.th.leadership', 'sk2.th.cx', 'asl.encircle.toHit', 'asl.overstack.firer.th', 'asl.wire.firer.th', 'asl.hero.swThDrm', 'asl.hero.twoManTh', 'ssr.cross-nationality.tohit']);
/** The firer-based DRM of an attack on the IFT (C5 "Other", leadership, hero) that count as if it were ordnance. */
const FIRER_IFT = new Set(['asl.al.ift', 'sk1.drm.leadership', 'sk1.drm.cx', 'asl.encircle.firer', 'asl.overstack.firer', 'asl.wire.firer', 'asl.hero.fireDrm', 'asl.hero.mgPlusOne', 'ssr.considered-cx.fire', 'ssr.cross-nationality.fire', 'sk2.drm.ife-non-qualified']);
/** A vehicle weapon's CA change on the IFT: Case A of a weapon "mounted-on/aboard a vehicle that is changing CA". */
const CA_IFT = new Set(['sk3.drm.turret-turn', 'sk3.drm.hull-turn', 'sk3.drm.maintain-ca', 'sk3.drm.maintain-vca']);

/** A shot's total Gun Duel DRM: its Firer-Based and Acquisition To Hit DRM (C2.2401); IFE without Case N, and without Case A unless vehicular (C2.29). */
export function gunDuelDrm(env: QueryEnv, sc: ShotCtx): number {
  const ife = sc.shot.targetType === 'IFE';
  const vehicular = !!sc.def.vehicle || !!sc.firerVehicle;
  let sum = 0;
  // A Stabilized Gun counts as one without: neither its Case C as Case B +1 nor its Motion +1 (Q&A to C2.2401; D11.11).
  for (const t of env.explain('ordnance.thDrm', { ...sc, asUnstabilized: true }, 0).trace) {
    if (t.suppressedBy || t.before === t.after) continue;
    const c = env.query('ordnance.thCase', { id: t.id, sc }, null);
    if (ife && (c === 'N' || (c === 'A' && !vehicular))) continue;
    if ((c && FIRER_CASES.has(c)) || FIRER_OTHER.has(t.id)) sum += (t.after as number) - (t.before as number);
  }
  return sum;
}

/** Case C of fire from vehicle `v` as if ordnance: T +4 or NT +5, +1 from woods/building/rubble, C1 +1, C2 +2 (C5.3, C5.31, C5.32). */
function vehicleCaseC(env: QueryEnv, v: Piece | undefined, turret: boolean, mode: FireMode, targetHex: string): number {
  if (!v || v.loc.kind !== 'hex') return 0;
  if (mode !== 'bounding' && !inMotion(v)) return 0;
  const mp = mode === 'bounding' ? mpInLosOf(env, v, targetHex) : 99;
  return (mp > 3 ? 4 : mp >= 2.5 ? 5 : 6) + (turret ? 0 : 1) + (woodsBuildingOrRubble(env, v.loc.hex) ? 1 : 0);
}

/** Case C of a vehicle's MG fired as if ordnance: T for a turret-mounted CMG/AAMG of a turreted vehicle, else NT. */
function mgCaseC(env: QueryEnv, mg: PieceId, mode: FireMode, targetHex: string): number {
  const m = vehicleMgOf(env, mg);
  const v = m ? env.state.pieces[m.vehicle] : undefined;
  if (!m || !v) return 0;
  const d = vehicleDef(env, v);
  const turret = (m.kind === 'cmg' || m.kind === 'aamg') && !!d && d.turret !== 'NT';
  return vehicleCaseC(env, v, turret, mode, targetHex);
}

/** Case C of a Passenger's/Rider's fire from its vehicle as if ordnance: always NT ("all such non-turret-mounted fire", C2.2401). */
const prcCaseC = (env: QueryEnv, firer: PieceId, mode: FireMode, targetHex: string): number =>
  vehicleCaseC(env, prcVehicleOf(env, env.state.pieces[firer]) ?? undefined, false, mode, targetHex);

/** The Gun Duel DRM of an attack on the IFT, as if it were ordnance (C2.2401 EXC, A.5); `latw`: a PF's (no Case E or H). */
export function iftDuelDrm(env: QueryEnv, decl: FireDeclaration, mode: FireMode, side: SideId, moving?: PieceId[], info?: ReturnType<typeof movingInfo>, latw = false): number {
  const attack = buildAttack(env, decl, mode, side, moving, info);
  let sum = 0;
  for (const t of env.explain('fire.drm', { attack }, 0).trace) {
    if (t.suppressedBy || t.before === t.after) continue;
    if (FIRER_IFT.has(t.id) || CA_IFT.has(t.id)) sum += (t.after as number) - (t.before as number);
  }
  const targetHex = hexOfLoc(decl.target);
  // A.5: each of these is detrimental, so it applies when any firer takes it.
  const firers = [...new Set(attack.parts.map((p) => p.firer))];
  if (firers.some((f) => env.state.pieces[f] && isPinned(env.state.pieces[f]!))) sum += 2;
  if (!latw) {
    const within = attack.parts.filter((p) => p.hex === targetHex);
    if (within.length) sum += within.some((p) => woodsBuildingOrRubble(env, p.hex)) ? 4 : 2;
    if (attack.parts.some((p) => p.kind === 'sw' && isCaptured(env, pieceOf(env, p.piece)) && !capturedUseExempt(env, p.piece, p.firer))) sum += 2;
  }
  sum += Math.max(0, ...attack.parts.map((p) => Math.max(mgCaseC(env, p.piece, mode, targetHex), prcCaseC(env, p.firer, mode, targetHex))));
  return sum;
}

/** A PF's Gun Duel DRM: its unit's firer-based DRM, Case D, and Case C3's +2 when it takes it instead of the Backblast. */
function pfDuelDrm(env: QueryEnv, pf: PfShot, side: SideId, moving?: PieceId[], info?: ReturnType<typeof movingInfo>): number {
  const decl: FireDeclaration = { units: [pf.unit], sw: [], target: pf.target, ...(pf.director !== undefined ? { director: pf.director } : {}) };
  const at = locOf(env.state, pieceOf(env, pf.unit));
  const c3 = !pf.backblast && !!at && backblastFrom(env, at, pf.unit) === 'choice' ? 2 : 0;
  return iftDuelDrm(env, decl, 'first', side, moving, info, true) + c3;
}

const firerOf = (env: QueryEnv, weapon: PieceId): PieceId => {
  const g = env.state.pieces[weapon]!;
  return g.loc.kind === 'held' ? g.loc.by : g.id;
};
/** The units making an attack (a SW's possessor), its directors left out. */
function attackFirers(env: QueryEnv, att: DuelAttack): PieceId[] {
  if (att.shot) return [firerOf(env, att.shot.weapon)];
  if (att.pf) return [att.pf.unit];
  if (att.ccrf) return ccRfUnits(att.ccrf);
  return [...new Set([...att.decl.units, ...att.decl.sw.filter((id) => env.state.pieces[id]).map((id) => firerOf(env, id))])];
}
/** The id the duel names the attack by: its weapon, its PF unit, or the lead weapon/unit of an attack on the IFT. */
const attackName = (att: DuelAttack): PieceId => att.shot?.weapon ?? att.pf?.unit ?? att.ccrf?.unit ?? att.decl!.sw[0] ?? att.decl!.units[0]!;
/** The DEFENDER attack's key for "the same two" (C2.2401): its weapon, its PF unit, or the firing units and SW. */
const attackKey = (att: DuelAttack): string => att.shot?.weapon ?? att.pf?.unit ?? (att.ccrf ? `cc:${ccRfUnits(att.ccrf).join('+')}` : [...att.decl!.units, ...att.decl!.sw].sort().join('+'));
const pairKey = (vehicle: PieceId, key: string) => `${vehicle}|${key}`;
const fought = (env: QueryEnv, vehicle: PieceId, key: string) => ((env.state.ext[PAIRS_EXT] as string[] | undefined) ?? []).includes(pairKey(vehicle, key));
/** The printed ROF of one firing weapon of the attack (the highest): C2.2401's negative DRM in a later duel. */
function printedRof(env: QueryEnv, att: DuelAttack): number {
  if (att.shot) return ordnanceOf(env, env.state.pieces[att.shot.weapon]!)?.rof ?? 0;
  if (att.pf || att.ccrf) return 0;
  return Math.max(0, ...att.decl.sw.map((id) => env.state.pieces[id]).filter((p): p is Piece => !!p).map((p) => sw(env, p)?.rof ?? ordnanceOf(env, p)?.rof ?? 0));
}

/** The moving units the DEFENDER's attack at `target` aims at, as Defensive First Fire resolves it. */
function defenderView(env: QueryEnv, target: LocId) {
  const ms = moveState(env)!;
  const view = firstFireView(env, ms, target) ?? ms;
  return { moving: firstFireTargets(env, view), movingInfo: movingInfo(env, view) };
}
const defenderTarget = (att: DuelAttack): LocId => att.shot?.target ?? att.pf?.target ?? att.ccrf?.target ?? att.decl!.target;
/** The units of a CC Reaction Fire attack: the MMC (or lone unit) first. */
const ccRfUnits = (c: CcRfAttack): PieceId[] => (c.with !== undefined ? [c.unit, c.with] : [c.unit]);
/**
 * A CC Reaction Fire attack as the attack on the IFT whose firer-based DRM give its Gun Duel DRM (C2.2401 EXC): the MMC, with
 * its SMC partner directing when he is a leader (his leadership) or attacking beside it when not.
 */
function ccRfDeclaration(env: QueryEnv, c: CcRfAttack): FireDeclaration {
  const partner = c.with !== undefined ? env.state.pieces[c.with] : undefined;
  const leads = !!partner && (smc(env, partner)?.leadership ?? 0) !== 0;
  return { units: partner && !leads ? [c.unit, partner.id] : [c.unit], sw: [], target: c.target, ...(partner && leads ? { directors: [partner.id] } : {}) };
}
/** The DEFENDER's shot as Defensive First Fire resolves it, with any options. */
function defenderContext(env: QueryEnv, shot: OrdnanceShot, side: SideId, opts: OrdnanceFireOpts = {}): ShotCtx {
  return shotContext(env, shot, gunFirstFireMode(env, shot), side, { ...defenderView(env, shot.target), ...opts });
}

/** An attack's total Gun Duel DRM, `again` counting its printed ROF (C2.2401). */
function attackDrm(env: QueryEnv, att: DuelAttack, side: SideId, defender: boolean, again: boolean): number {
  const rof = again ? printedRof(env, att) : 0;
  if (!defender) return (att.shot ? gunDuelDrm(env, shotContext(env, att.shot, 'bounding', side)) : iftDuelDrm(env, att.decl!, 'bounding', side)) - rof;
  const view = defenderView(env, defenderTarget(att));
  if (att.shot) return gunDuelDrm(env, defenderContext(env, att.shot, side)) - rof;
  if (att.pf) return pfDuelDrm(env, att.pf, side, view.moving, view.movingInfo) - rof;
  if (att.ccrf) {
    const decl = ccRfDeclaration(env, att.ccrf);
    return iftDuelDrm(env, decl, firstFireMode(env, decl), side, view.moving, view.movingInfo);
  }
  return iftDuelDrm(env, att.decl!, firstFireMode(env, att.decl!), side, view.moving, view.movingInfo) - rof;
}

/**
 * A Gun's shots as Gun Duel answers (C2.2401: the attack names its ammunition): one per ammunition it fires. The shot lists
 * give a Vehicle Target Type shot with no ammunition named, which fires AP, beside the one naming AP, and leave HE (the
 * Gun's default for the other Target Types) out at a vehicle: here the unnamed one reads as what it fires, a duplicate
 * goes, and HE at the vehicle is added where the Gun has it.
 */
function duelShots(env: QueryEnv, shots: OrdnanceShot[], legal: (s: OrdnanceShot) => boolean): OrdnanceShot[] {
  const out: OrdnanceShot[] = [];
  const seen = new Set<string>();
  const add = (s: OrdnanceShot) => {
    const g = env.state.pieces[s.weapon];
    const def = g ? ordnanceOf(env, g) : null;
    const fires = def && s.targetType !== 'IFE' ? (s.ammo ?? (s.targetType === 'VTT' && def.ammo.ap && !def.latw ? 'AP' : defaultAmmo(env, g!, def))) : s.ammo;
    const key = JSON.stringify({ ...s, ammo: fires });
    if (seen.has(key)) return;
    seen.add(key);
    out.push(s);
  };
  for (const s of shots) add(s);
  for (const s of shots) {
    if (s.targetType !== 'VTT' || s.ammo !== undefined) continue;
    const g = env.state.pieces[s.weapon];
    const def = g ? ordnanceOf(env, g) : null;
    if (!def || def.latw || !ammoKinds(def).includes('HE') || !ammoStatus(env, g!, def, 'HE').available) continue;
    const he: OrdnanceShot = { ...s, ammo: 'HE' };
    if (legal(he)) add(he);
  }
  return out;
}

/**
 * The moving vehicle's Bounding First Fire attacks at `at` that need no CA change (C2.2401): MA (and ordnance SA) shots, IFE, its MGs, and its
 * Passengers'/Riders' FP/SW ("its MA (/other-FP, including Passenger FP/SW)"): each of their declarations, and the largest
 * with its MGs where they may form one Fire Group (D6.64).
 */
function vehicleAnswers(env: QueryEnv, v: Piece, at: LocId): DuelAttack[] {
  if (locOf(env.state, v) === undefined) return [];
  const legal = (s: OrdnanceShot) => !env.query('ordnance.illegal', { shot: s, mode: 'bounding', side: v.side }, null);
  // Its ordnance SA too (D1.34: "a Gun of its own" the vehicle fires; C2.2401's "MA (/other-FP ...)").
  const sa = saPieceOf(env, v.id)?.id;
  const shots: DuelAttack[] = duelShots(env, simpleShots(env, v.side, [hexOfLoc(at)], 'bounding').filter((s) => (s.weapon === v.id || s.weapon === sa) && s.targetType !== 'ATT' && s.ca === undefined && legal(s)), legal).map((shot) => ({ shot }));
  const mgs = swHeldBy(env.state, v.id).filter((w) => vehicleMgOf(env, w.id) && !fireMarker(w)).map((w) => w.id);
  const ok = (ids: PieceId[]) => !env.query('fire.illegal', { decl: { units: [], sw: ids, target: at }, mode: 'bounding', side: v.side }, null);
  // Every MG that may fire together, and each alone (a lone CMG keeps Case C's T value: C2.2401 EX).
  const mg = ok(mgs) ? mgs : mgs.filter((id) => ok([id]));
  const sets = mg.length && ok(mg) ? [mg, ...(mg.length > 1 ? mg.map((id) => [id]) : [])] : [];
  const prc = prcBffDeclarations(env).filter((d) => d.target === at && !directorsOf(d).length);
  const most = [...prc].sort((a, b) => b.units.length + b.sw.length - (a.units.length + a.sw.length))[0];
  const withMgs: FireDeclaration | null = most && sets[0] ? { units: most.units, sw: [...most.sw, ...sets[0]], target: at } : null;
  const prcAnswers = [...prc, ...(withMgs && !env.query('fire.illegal', { decl: withMgs, mode: 'bounding', side: v.side }, null) ? [withMgs] : [])];
  return [...shots, ...sets.map((sw) => ({ decl: { units: [], sw, target: at } })), ...prcAnswers.map((decl) => ({ decl }))];
}

/** The DEFENDER's attack a declared Defensive First Fire action makes, if it is one a Gun Duel may answer (C2.2401). */
function declaredAttack(a: Action): DuelAttack | null {
  if (a.type === 'defFire.ordnance') {
    const shot = (a as OrdnanceAction).shot;
    return shot.targetType === 'VTT' || shot.targetType === 'IFE' ? { shot } : null;
  }
  if (a.type === 'defFire.pf') {
    const pf = (a as Action & { pf: PfShot }).pf;
    return pf.targetType === 'VTT' ? { pf } : null;
  }
  if (a.type === 'defFire') return { decl: (a as DefFireAction).decl };
  return null;
}

/** The Gun Duel the moving vehicle may declare against a declared Defensive First Fire attack, or null (C2.2401). */
export function gunDuelQuestion(env: QueryEnv, a: Action): GunDuelQuestion | null {
  if (env.state.ext[RESOLVING_EXT] || ovrPending(env)) return null;
  const att = declaredAttack(a);
  const side = (a as { side?: SideId }).side;
  if (!att || !side) return null;
  const ms = moveState(env);
  if (!ms?.vehicle || !ms.hex) return null;
  const target = defenderTarget(att);
  const view = firstFireView(env, ms, target) ?? ms;
  const moving = firstFireTargets(env, view);
  const named = att.shot?.targetUnit ?? att.pf?.targetUnit;
  const vehicleId = named ?? (att.decl ? moving.find((id) => id === ms.units[0]) : enemyVehicleAt(env, hexOfLoc(target), side, moving)?.id);
  const v = vehicleId ? env.state.pieces[vehicleId] : undefined;
  if (!v || !moving.includes(v.id) || v.side !== env.state.attacker || !vehicleDef(env, v)) return null;
  // An attack on the IFT is "on it" when it is aimed at the vehicle's own Location.
  if (att.decl && locOf(env.state, v) !== att.decl.target && moveLoc(view) !== att.decl.target) return null;
  const firers = attackFirers(env, att);
  // A hidden firer (a Gun keeps HIP as it fires in full ASL, A12.34 EXC) is more than concealed: no Gun Duel either.
  const hiddenOrConcealed = (id: PieceId) => !!env.state.pieces[id] && (isConcealed(env.state.pieces[id]!) || isHidden(env.state.pieces[id]!));
  const weapons = att.shot ? [att.shot.weapon] : att.decl ? [...att.decl.sw, ...directorsOf(att.decl)] : att.pf?.director !== undefined ? [att.pf.director] : [];
  if ([...firers, ...weapons].some(hiddenOrConcealed)) return null;
  const locs = [...new Set(firers.map((f) => locOf(env.state, pieceOf(env, f))).filter((l): l is LocId => !!l))];
  const key = attackKey(att);
  const again = fought(env, v.id, key);
  const defDrm = attackDrm(env, att, side, true, again);
  const options: GunDuelOption[] = locs
    .flatMap((at) => vehicleAnswers(env, v, at))
    .map((ans) => {
      const drm = attackDrm(env, ans, v.side, false, again);
      return { ...ans, drm, order: drm < defDrm ? ('vehicle' as const) : drm > defDrm ? ('defender' as const) : ('drOff' as const) };
    });
  if (!options.length) return null;
  return { vehicle: v.id, weapon: attackName(att), firer: firers[0]!, defDrm, again, options };
}

/**
 * Whether a vehicular Overrun is pending: declared and not yet resolved, or in its Reaction Fire window (D7.1, D7.2). No Gun
 * Duel then: the vehicle is "conducting an OVR", and an attack made in the window is Reaction Fire (C2.2401).
 */
const ovrPending = (env: QueryEnv): boolean => !!pendingOvr(env);

/** Whether the moving vehicle has spent no MP yet in its MPh (C5.33). */
function beforeAnyMp(env: QueryEnv, v: PieceId): boolean {
  const ms = moveState(env);
  return !!ms?.vehicle && ms.units[0] === v && (ms.spent[v] ?? 0) === 0 && !(ms.trail?.length);
}

/** The vehicle's Bounding First Fire attack a declared action makes (`vmove.bff`, `vmove.bffMg`, its PRC's `prc.bff`). */
function bffAttack(a: Action): DuelAttack | null {
  if (a.type === 'vmove.bff') return { shot: (a as OrdnanceAction).shot };
  if (a.type === 'vmove.bffMg' || a.type === 'prc.bff') return { decl: (a as Action & { decl: FireDeclaration }).decl };
  return null;
}

/** The DEFENDER's Defensive First Fire attacks at the vehicle by units in `at` (C5.33; Q&A [K33]: no third parties). */
function defenderAttacksFrom(env: QueryEnv, v: Piece, at: LocId, side: SideId): DuelAttack[] {
  const ms = moveState(env)!;
  const vLoc = moveLoc(ms);
  if (!vLoc) return [];
  const moving = [v.id];
  const inAt = (id: PieceId) => !!env.state.pieces[id] && locOf(env.state, pieceOf(env, id)) === at;
  const legal = (s: OrdnanceShot) => !env.query('ordnance.illegal', { shot: s, mode: gunFirstFireMode(env, s), side, moving }, null);
  const shots: DuelAttack[] = duelShots(env, simpleShots(env, side, [hexOfLoc(vLoc)], 'first', moving).filter((s) => (s.targetType === 'VTT' || s.targetType === 'IFE') && inAt(firerOf(env, s.weapon)) && legal(s)), legal).map((shot) => ({ shot }));
  const pfs: DuelAttack[] = simplePfShots(env, side, 'first', [hexOfLoc(vLoc)], moving)
    .filter((pf) => pf.targetType === 'VTT' && inAt(pf.unit) && !pfIllegal(env, side, pf, 'first', moving))
    .map((pf) => ({ pf }));
  const ifts: DuelAttack[] = simpleDeclarations(env, side, [vLoc], 'first', moving)
    .filter((d) => d.mol === undefined && [...d.units, ...d.sw.map((id) => firerOf(env, id))].every(inAt) && !firstFireIllegal(env, ms, d, side))
    .map((decl) => ({ decl }));
  return [...shots, ...pfs, ...ifts, ...ccRfAttacks(env, v, at, side)];
}

/**
 * Why `unit` may not make CC Reaction Fire at the moving vehicle `v` as its C5.33 Gun Duel attack, or null: the CC Reaction
 * Fire conditions (D7.21), not concealed or hidden (C2.2401: a "non-concealed" DEFENDER), not held in Melee (Q&A [K33] to
 * C2.2401, C5.33 & D7.21).
 */
export function ccRfDuelRefusal(env: QueryEnv, unit: PieceId, side: SideId): string | null {
  const p = env.state.pieces[unit];
  if (!p) return 'Not your unit';
  if (isConcealed(p) || isHidden(p)) return 'A concealed unit may not declare a Gun Duel (ASLRB C2.2401)';
  const why = reactionFireIllegal(env, unit, side);
  if (why) return why;
  // (`reactionFireIllegal` asks `vehicle.reactionFireRefusal` too: full ASL's other D7.21 refusals.)
  return inMelee(env, locOf(env.state, p) ?? null) ? 'Held in Melee: no CC Reaction Fire (ASLRB D7.21)' : null;
}

/** The DEFENDER's CC Reaction Fire attacks at the vehicle in its own Location `at` (C5.33, D7.21): each unit alone, each MMC with each SMC. */
function ccRfAttacks(env: QueryEnv, v: Piece, at: LocId, side: SideId): DuelAttack[] {
  if (locOf(env.state, v) !== at) return [];
  const able = personnelAt(env, at, side)
    .filter((p) => !ccRfDuelRefusal(env, p.id, side))
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const pairs = able.flatMap((m) => (mmc(env, m) ? able.filter((l) => smc(env, l) && !reactionPairIllegal(env, m.id, l.id, side)).map((l) => ({ unit: m.id, with: l.id, target: at })) : []));
  return [...able.map((p) => ({ unit: p.id, target: at })), ...pairs].map((ccrf) => ({ ccrf }));
}

/** The Gun Duel the DEFENDER may declare against a Bounding First Fire declared before any MP, or null (C5.33). */
export function bffDuelQuestion(env: QueryEnv, a: Action): GunDuelQuestion | null {
  if (env.state.ext[RESOLVING_EXT] || ovrPending(env)) return null;
  const att = bffAttack(a);
  if (!att) return null;
  const ms = moveState(env);
  const v = ms?.vehicle ? env.state.pieces[ms.units[0]!] : undefined;
  if (!v || !beforeAnyMp(env, v.id)) return null;
  const at = defenderTarget(att);
  const side = otherSide(env.state, v.side);
  if (!side) return null;
  const vKey = (d: DuelAttack) => attackKey(d);
  const options: GunDuelOption[] = [];
  let vDrm0: number | null = null;
  for (const d of defenderAttacksFrom(env, v, at, side)) {
    const again = fought(env, v.id, vKey(d));
    const vDrm = attackDrm(env, att, v.side, false, again);
    vDrm0 ??= vDrm;
    const drm = attackDrm(env, d, side, true, again);
    // "a Gun Duel ... that he might win": one whose DRM is not above the vehicle's.
    if (drm <= vDrm) options.push({ ...d, drm, order: drm < vDrm ? 'defender' : 'drOff' });
  }
  if (!options.length) return null;
  // A vehicle MG fired by a Passenger (U.S. Vehicle Note E) or a hero Rider (A15.23) names that unit with it.
  const by = att.decl ? Object.values(att.decl.vehicleMgBy ?? {}).filter((u) => !att.decl!.units.includes(u)).sort() : [];
  const firers = att.shot ? [att.shot.weapon] : att.pf ? [att.pf.unit] : [...att.decl!.units, ...by, ...att.decl!.sw];
  const directors = att.decl ? directorsOf(att.decl) : [];
  return { vehicle: v.id, weapon: attackName(att), firer: v.id, defDrm: 0, again: false, options, vsBff: true, vDrm: vDrm0 ?? 0, bff: { firers, ...(directors.length ? { directors } : {}), target: at } };
}

/** `ctx` whose next two-dice roll is `roll` (already made and logged): a Gun Duel's DR-off DR becomes the attack's own DR. */
function withRoll(ctx: Ctx, roll: DiceRoll | undefined): Ctx {
  if (!roll) return ctx;
  let used = false;
  const c = Object.create(ctx) as Ctx;
  c.roll = (label, count = 2, opts) => {
    if (used || count !== 2) return ctx.roll(label, count, opts);
    used = true;
    return { ...roll, label };
  };
  return c;
}

/** The moving vehicle (the duel's vehicle is always the one moving). */
const pendingVehicle = (env: QueryEnv): PieceId | undefined => moveState(env)?.units[0];

/**
 * Whether a firer can no longer fire: eliminated, broken, stunned, shocked or wrecked (C2.2401 "voids"). A Passenger still
 * aboard fires with its vehicle (C2.2401 "including Passenger FP/SW").
 */
function cannotFire(env: QueryEnv, id: PieceId): boolean {
  const p = env.state.pieces[id];
  if (!p || (p.loc.kind !== 'hex' && p.loc.kind !== 'held' && p.loc.kind !== 'aboard')) return true;
  return isBroken(p) || p.tags[T3.wreck] === true || !!p.tags[T3.stun] || !!p.tags[T3.shock];
}
/** The DEFENDER's attack as its firers still able to fire may make it, or null when none can (C2.2401 "voids"). */
function stillAble(env: QueryEnv, att: DuelAttack): DuelAttack | null {
  if (att.shot) return cannotFire(env, firerOf(env, att.shot.weapon)) || cannotFire(env, att.shot.weapon) ? null : att;
  if (att.pf) return cannotFire(env, att.pf.unit) ? null : att;
  // "no pinned unit ... may make a CC Reaction Fire attack" (D7.213); a SMC partner that cannot goes without the MMC.
  if (att.ccrf) {
    const c = att.ccrf;
    if (cannotFire(env, c.unit) || isPinned(pieceOf(env, c.unit))) return null;
    const keep = c.with !== undefined && !cannotFire(env, c.with) && !isPinned(pieceOf(env, c.with));
    return { ccrf: { unit: c.unit, ...(keep ? { with: c.with } : {}), target: c.target } };
  }
  const d = att.decl;
  const units = d.units.filter((u) => !cannotFire(env, u));
  // A SW fires only in the hands of a firer still able (one dropped as its possessor was eliminated does not).
  const sws = d.sw.filter((id) => {
    const p = env.state.pieces[id];
    return !!p && p.loc.kind === 'held' && !cannotFire(env, id) && !cannotFire(env, p.loc.by);
  });
  if (!units.length && !sws.length) return null;
  const dirs = directorsOf(d).filter((l) => !cannotFire(env, l));
  const { director: _d, directors: _ds, ...rest } = d;
  return { decl: { ...rest, units, sw: sws, ...(dirs.length ? { directors: dirs } : {}) } };
}

/** The attack without the firers no longer on the map (eliminated or captured), or null when none is left. */
function onMapPart(env: QueryEnv, att: DuelAttack): DuelAttack | null {
  if (!att.decl) return att;
  const on = (id: PieceId) => hexOf(env.state, pieceOf(env, id)) !== null;
  const units = att.decl.units.filter(on);
  const sws = att.decl.sw.filter(on);
  if (!units.length && !sws.length) return null;
  const dirs = directorsOf(att.decl).filter(on);
  const { director: _d, directors: _ds, ...rest } = att.decl;
  return { decl: { ...rest, units, sw: sws, ...(dirs.length ? { directors: dirs } : {}) } };
}

/** The action a duel attack would be declared as, for its target's Hull Down question (B9.36, D4.2). */
function asDeclared(att: DuelAttack, side: SideId, defender: boolean): Action | null {
  if (att.shot && att.shot.targetType === 'VTT') return { type: defender ? 'defFire.ordnance' : 'vmove.bff', shot: att.shot, side } as unknown as Action;
  if (att.pf) return { type: 'defFire.pf', pf: att.pf, side } as unknown as Action;
  return null;
}

export const gunDuelModule: RuleModule = {
  id: 'asl.gunDuel',
  ref: 'ASLRB C2.2401, C5.33',
  summary: 'Gun Duels: a moving vehicle answers a Defensive First Fire attack with its own Bounding First Fire, or a DEFENDER answers a Bounding First Fire made before any MP; the lower Firer-Based and Acquisition DRM fires first.',
  requires: ['asl.hullDownChoice'],
  install(r) {
    // D3.51: no further turret or hull turn after a shot at no Known enemy unit (`asl/maintainCa.ts`).
    installMaintainCa(r);
    r.event<{ pending: Pending | null }>({
      type: 'asl.gunDuel.pending',
      apply(d, p) {
        if (p.pending) d.ext[PENDING_EXT] = p.pending as unknown as Record<string, unknown>;
        else delete d.ext[PENDING_EXT];
      },
    });
    r.event<{ on: boolean }>({
      type: 'asl.gunDuel.resolving',
      apply(d, p) {
        if (p.on) d.ext[RESOLVING_EXT] = true;
        else delete d.ext[RESOLVING_EXT];
      },
    });
    // The Hull Down choice that holds for the duel shot about to be resolved (each side's AFV its own; B9.36, D4.2).
    r.event<{ hd: HdChoiceState | null }>({
      type: 'asl.gunDuel.hd',
      apply(d, p) {
        if (p.hd) d.ext[HD_CHOICE_EXT] = p.hd;
        else delete d.ext[HD_CHOICE_EXT];
      },
    });
    r.event<GunDuelEvent>({
      type: GUN_DUEL_EVENT,
      apply(d, p) {
        const pairs = (d.ext[PAIRS_EXT] as string[] | undefined) ?? [];
        const key = pairKey(p.vehicle, p.key ?? p.weapon);
        if (!pairs.includes(key)) d.ext[PAIRS_EXT] = [...pairs, key];
      },
    });
    r.event<GunDuelVoidedEvent>({ type: GUN_DUEL_VOIDED_EVENT, apply() {} });
    r.event<Record<string, never>>({
      type: 'asl.gunDuel.clear',
      apply(d) {
        delete d.ext[PAIRS_EXT];
      },
    });
    // The pairs are the MPh's: gone when it ends.
    r.on<{ phase: string }>({
      id: 'asl.gunDuel.clearPairs',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase === 'MPh' && ctx.state.ext[PAIRS_EXT]) ctx.emit('asl.gunDuel.clear', {});
      },
    });

    const ask = (ctx: Ctx, a: Action, d: Decision): boolean => {
      const q = gunDuelQuestion(ctx, a) ?? bffDuelQuestion(ctx, a);
      if (!q) return false;
      const hd = ctx.state.ext[HD_CHOICE_EXT] as HdChoiceState | undefined;
      const owner = q.vsBff ? otherSide(ctx.state, ctx.state.attacker)! : ctx.state.attacker;
      ctx.emit('asl.gunDuel.pending', { pending: { action: a, decisionId: d.id, hds: hd ? [hd] : [] } });
      ctx.pushDecision({ kind: GUN_DUEL_DECISION, owner, deadlineClass: 'interrupt', data: q as unknown as Record<string, unknown> });
      return true;
    };
    // Asked once the attack is declared, after its target's Hull Down choice (which resumes the shot through `OP.resume`).
    r.procedure<OrdnancePauseFn>(OP.pause, (next) => (ctx, a, d) => !!next?.(ctx, a, d) || ask(ctx, a, d));
    r.procedure<OrdnanceResumeFn>(OP.resume, (next) => (ctx, a, d) => {
      if (a.type === RESUME) return resumeDuel(ctx);
      if (ask(ctx, a, d)) return;
      next?.(ctx, a, d);
    });
    r.procedure<DefFirePauseFn>(DEF_FIRE_PAUSE, (next) => (ctx, a, d) => !!next?.(ctx, a, d) || ask(ctx, a, d));

    const optionOf = (o: GunDuelOption | GunDuelAction): DuelAttack | null => {
      const x = o as { shot?: OrdnanceShot; decl?: FireDeclaration; pf?: PfShot; ccrf?: CcRfAttack };
      return x.shot ? { shot: x.shot } : x.decl ? { decl: x.decl } : x.pf ? { pf: x.pf } : x.ccrf ? { ccrf: x.ccrf } : null;
    };
    r.action<GunDuelAction>({
      type: 'gunDuel.declare',
      decisionKinds: [GUN_DUEL_DECISION],
      legal: (_env, d) => (d.data as unknown as GunDuelQuestion).options.map((o) => ({ type: 'gunDuel.declare' as const, ...optionOf(o)! }) as GunDuelAction),
      validate(_env, a, d) {
        const q = d.data as unknown as GunDuelQuestion;
        const att = a.type === 'gunDuel.declare' ? optionOf(a) : null;
        if (!att) return 'Declare a Gun Duel with one of the attacks offered';
        if (q.options.some((o) => JSON.stringify(optionOf(o)) === JSON.stringify(att))) return null;
        return q.vsBff
          ? 'That is not an attack the DEFENDER may declare: Defensive First Fire at the vehicle by units in the Location it fires at, with a Gun Duel DRM not above its own (ASLRB C5.33)'
          : 'That is not an attack the vehicle may answer with: Bounding First Fire at the firer, with no CA change (ASLRB C2.2401)';
      },
      resolve: (ctx, a, d) => answer(ctx, a, d),
    });
    r.action<GunDuelAction>({
      type: 'gunDuel.decline',
      decisionKinds: [GUN_DUEL_DECISION],
      legal: () => [{ type: 'gunDuel.decline' } as GunDuelAction],
      resolve: (ctx, a, d) => answer(ctx, a, d),
    });
    r.autoResolver({ id: 'asl.gunDuel.auto', decisionKind: GUN_DUEL_DECISION, resolve: (_env, _d, reason) => (reason === 'timeout' ? { type: 'gunDuel.decline' } : null) });

    const pendingOf = (env: QueryEnv) => env.state.ext[PENDING_EXT] as unknown as Pending | undefined;
    const originalOf = (ctx: Ctx, pending: Pending) => ctx.state.decisions.find((x) => x.id === pending.decisionId) ?? ctx.state.decisions[ctx.state.decisions.length - 1]!;

    /** Go on with the held action as if no Gun Duel had been asked. */
    function resumeHeld(ctx: Ctx, pending: Pending) {
      const original = originalOf(ctx, pending);
      // The target's Hull Down choice, made before the question, holds for the held shot.
      const hd = pending.hds[0];
      if (hd) ctx.emit('asl.gunDuel.hd', { hd });
      if (pending.action.type === 'defFire') resolveDefFire(ctx, pending.action as DefFireAction);
      else ctx.proc<OrdnanceResumeFn>(OP.resume)(ctx, pending.action, original);
      if (ctx.state.ext[HD_CHOICE_EXT]) ctx.emit('asl.gunDuel.hd', { hd: null });
    }

    function answer(ctx: Ctx, a: GunDuelAction, d: Decision) {
      const pending = pendingOf(ctx);
      ctx.popDecision();
      if (!pending) return;
      const q = d.data as unknown as GunDuelQuestion;
      if (a.type === 'gunDuel.decline') {
        ctx.emit('asl.gunDuel.pending', { pending: null });
        ctx.emit('asl.gunDuel.resolving', { on: true });
        resumeHeld(ctx, pending);
        ctx.emit('asl.gunDuel.resolving', { on: false });
        return;
      }
      const chosen = optionOf(a)!;
      // D7.21: the PAATC comes first, before either duel DR; failed, the unit is pinned, there is no duel, and the
      // vehicle's Bounding First Fire is resolved (a pass stands for every later attack on that AFV this Player Turn).
      if (chosen.ccrf && mmc(ctx, pieceOf(ctx, chosen.ccrf.unit)) && !paatc(ctx, chosen.ccrf.unit, q.vehicle, 'reactionFire')) {
        ctx.emit('asl.gunDuel.pending', { pending: null });
        ctx.emit('asl.gunDuel.resolving', { on: true });
        resumeHeld(ctx, pending);
        ctx.emit('asl.gunDuel.resolving', { on: false });
        return;
      }
      const held = q.vsBff ? bffAttack(pending.action)! : declaredAttack(pending.action)!;
      const duel = q.vsBff ? { def: chosen, veh: held, q } : { def: held, veh: chosen, q };
      ctx.emit('asl.gunDuel.pending', { pending: { ...pending, duel } });
      resumeDuel(ctx);
    }

    /** Ask each Hull Down question the duel's shots put (B9.36, D4.2), then resolve the duel. */
    function resumeDuel(ctx: Ctx) {
      let pending = pendingOf(ctx);
      if (!pending?.duel) return;
      // An answer just given (`hd.choose` sets it before resuming): this duel's choice for that AFV.
      const just = ctx.state.ext[HD_CHOICE_EXT] as HdChoiceState | undefined;
      if (just && !pending.hds.some((h) => h.vehicle === just.vehicle)) {
        pending = { ...pending, hds: [...pending.hds, just] };
        ctx.emit('asl.gunDuel.pending', { pending });
      }
      const defSide = otherSide(ctx.state, ctx.state.attacker)!;
      const { def, veh } = pending.duel!;
      const hds = pending.hds;
      for (const asked of [asDeclared(def, defSide, true), asDeclared(veh, ctx.state.attacker, false)]) {
        if (!asked) continue;
        const hq = hdQuestion(ctx, asked);
        if (!hq || hds.some((h) => h.vehicle === hq.vehicle)) continue;
        if (askHdChoice(ctx, asked, { type: RESUME, side: pieceOf(ctx, hq.vehicle).side } as Action, pending.decisionId)) return;
      }
      ctx.emit('asl.gunDuel.pending', { pending: null });
      ctx.emit('asl.gunDuel.resolving', { on: true });
      duel(ctx, pending);
      if (ctx.state.ext[HD_CHOICE_EXT]) ctx.emit('asl.gunDuel.hd', { hd: null });
      ctx.emit('asl.gunDuel.resolving', { on: false });
    }

    /** Both attacks, in the Gun Duel's order, then the Defensive First Fire (or the vehicle's move) goes on (C2.2401, C5.33). */
    function duel(ctx: Ctx, pending: Pending) {
      const { def: def0, veh, q } = pending.duel!;
      const defSide = otherSide(ctx.state, ctx.state.attacker)!;
      const vehicle = q.vehicle;
      const again = !!q.again || fought(ctx, vehicle, attackKey(def0));
      const vDrm = attackDrm(ctx, veh, ctx.state.attacker, false, again);
      const dDrm = attackDrm(ctx, def0, defSide, true, again);
      const hdFor = (target: PieceId | undefined) => pending.hds.find((h) => h.vehicle === target) ?? null;
      const setHd = (att: DuelAttack, defender: boolean) => {
        const asked = asDeclared(att, defender ? defSide : ctx.state.attacker, defender);
        const hq = asked && hdQuestion(ctx, asked);
        const hd = hdFor(hq?.vehicle);
        if (hd || ctx.state.ext[HD_CHOICE_EXT]) ctx.emit('asl.gunDuel.hd', { hd });
      };
      const name = attackName(def0);
      const key = attackKey(def0);
      const named = (att: DuelAttack) => !!(att.shot?.armorLeader || att.decl?.armorLeader);
      const al = { ...(named(veh) ? { vehicle: true as const } : {}), ...(named(def0) ? { defender: true as const } : {}) };
      const evBase = { vehicle, weapon: name, ...(key !== name ? { key } : {}), ...(q.vsBff ? { vsBff: true as const } : {}), ...(al.vehicle || al.defender ? { armorLeader: al } : {}) };
      let def: DuelAttack | null = def0;
      let defOpts: OrdnanceFireOpts = {};
      let defRoll: DiceRoll | undefined;
      let vehRoll: DiceRoll | undefined;
      let order: GunDuelEvent['order'] = vDrm < dDrm ? 'vehicle' : 'defender';
      let finals: GunDuelEvent['finals'];
      const st: { firers: PieceId[]; fired: boolean; pf: OrdnanceShot | null; pfChecked: boolean } = {
        // Counted before it fires: the weapon's shot ids as they stand (`weaponShotIds`).
        firers: def0.shot ? [...weaponShotIds(ctx, def0.shot.weapon), ...(def0.shot.director !== undefined ? [def0.shot.director] : [])] : [],
        fired: false,
        pf: null,
        pfChecked: false,
      };
      // The PF check comes with the PF's use: made before the roll-off (the duel is fought with the PF it gives), else as it fires.
      const checkPf = (): boolean => {
        if (!def?.pf) return true;
        if (st.pfChecked) return !!st.pf;
        st.pfChecked = true;
        st.firers = [pfShotKey(ctx, def.pf.unit)];
        st.pf = pfCheck(ctx, def.pf, 'first');
        if (st.pf && def.pf.director !== undefined) st.firers.push(def.pf.director);
        return !!st.pf;
      };
      // The PF check is a SW use even when it yields no PF (SK4 4.4.2): its unit has fired at this Location.
      const counted = () => (st.fired || st.pfChecked ? st.firers : []);
      const finish = () => {
        if (q.vsBff) {
          noteDefensiveFirers(ctx, counted());
          if (!ctx.state.result) moveInternals.reAskMover(ctx);
        } else finishDefensiveFire(ctx, counted());
      };
      if (vDrm === dDrm) {
        // The DEFENDER turns first (its DRM is not above the ATTACKER's), then both DR are made.
        if (def0.shot && def0.shot.ca !== undefined) {
          const g = ctx.state.pieces[def0.shot.weapon]!;
          const from = coveredArc(g);
          if (def0.shot.ca !== from) {
            const spines = defenderContext(ctx, def0.shot, defSide).spines;
            ctx.emit('sk2.gun.ca', { gun: g.id, from, to: def0.shot.ca, spines, reason: 'fire' });
            if (coveredArc(ctx.state.pieces[g.id]!) !== def0.shot.ca) {
              // The turn stopped short: no DEFENDER shot; the vehicle fires.
              ctx.emit(GUN_DUEL_EVENT, { ...evBase, drm: { vehicle: vDrm, defender: dDrm }, order: 'vehicle' } satisfies GunDuelEvent);
              ctx.emit(GUN_DUEL_VOIDED_EVENT, { vehicle, weapon: name, voided: 'defender' } satisfies GunDuelVoidedEvent);
              setHd(veh, false);
              fireVehicle(ctx, veh);
              finish();
              return;
            }
            defOpts = { caFrom: from };
          }
        }
        // A DEFENDER vehicle's MG/IFE attack that turns its turret or (a bow weapon) its hull turns now too, the hull with its
        // Bog Checks in woods or a building; its IFT DR keeps that turn's Case A (the turns become the attack's `caChange`,
        // recorded for D3.51 as the attack is resolved). A hull stopped short by bogging makes no attack: the vehicle fires.
        if (def0.decl && (def0.decl.tca !== undefined || def0.decl.vca !== undefined)) {
          const pre = turnToFire(ctx, def0.decl);
          if (pre.stoppedShort) {
            ctx.emit(GUN_DUEL_EVENT, { ...evBase, drm: { vehicle: vDrm, defender: dDrm }, order: 'vehicle' } satisfies GunDuelEvent);
            ctx.emit(GUN_DUEL_VOIDED_EVENT, { vehicle, weapon: name, voided: 'defender' } satisfies GunDuelVoidedEvent);
            setHd(veh, false);
            fireVehicle(ctx, veh);
            finish();
            return;
          }
          def = { ...def0, decl: pre.decl };
        }
        if (!checkPf()) {
          // No PF: the DEFENDER has no shot; the vehicle fires.
          ctx.emit(GUN_DUEL_EVENT, { ...evBase, drm: { vehicle: vDrm, defender: dDrm }, order: 'vehicle' } satisfies GunDuelEvent);
          ctx.emit(GUN_DUEL_VOIDED_EVENT, { vehicle, weapon: name, voided: 'defender' } satisfies GunDuelVoidedEvent);
          setHd(veh, false);
          fireVehicle(ctx, veh);
          finish();
          return;
        }
        defRoll = ctx.roll(`Gun Duel: ${def0.ccrf ? 'CC' : def0.decl ? 'IFT' : 'To Hit'} ${defenderTarget(def0)}`);
        vehRoll = ctx.roll(`Gun Duel: ${veh.decl ? 'IFT' : 'To Hit'} ${veh.shot?.target ?? veh.decl!.target}`);
        setHd(def0, true);
        const dFinal = finalDr(ctx, st.pf ? { shot: st.pf } : def, defSide, true, defRoll, defOpts);
        setHd(veh, false);
        const vFinal = finalDr(ctx, veh, ctx.state.attacker, false, vehRoll, {});
        finals = { defender: dFinal, vehicle: vFinal };
        order = vFinal < dFinal ? 'vehicle' : vFinal > dFinal ? 'defender' : 'simultaneous';
      }
      ctx.emit(GUN_DUEL_EVENT, { ...evBase, drm: { vehicle: vDrm, defender: dDrm }, order, ...(finals ? { finals } : {}) } satisfies GunDuelEvent);
      let voided: GunDuelVoidedEvent['voided'] | undefined;
      const fireDefender = () => {
        setHd(def!, true);
        if (def!.ccrf) {
          st.firers = ccRfUnits(def!.ccrf);
          fireCcRf(ctx, defSide, def!.ccrf, vehicle, defRoll);
          st.fired = true;
          return;
        }
        if (def!.pf) {
          if (!checkPf()) return;
          firePf(ctx, def!.pf, st.pf!, 'first', { ...defenderView(ctx, def!.pf.target), ...(defRoll ? { roll: defRoll } : {}) });
          st.fired = true;
          return;
        }
        if (def!.shot) {
          const out = ctx.proc<OrdnanceFireFn>(OP.fire)(ctx, def!.shot, gunFirstFireMode(ctx, def!.shot), { ...defenderView(ctx, def!.shot.target), ...defOpts, ...(defRoll ? { roll: defRoll } : {}) });
          recordRofChoice(ctx, hexOfLoc(def!.shot.target), [def!.shot.weapon], out.rofResidual !== undefined ? [{ sws: [def!.shot.weapon], residual: out.rofResidual }] : undefined);
          st.fired = !out.noAmmo;
          return;
        }
        const decl = def!.decl!;
        st.firers = [...decl.units, ...decl.sw, ...directorsOf(decl)];
        const out = ctx.proc<ResolveFireFn>(FP.resolve)(ctx, decl, firstFireMode(ctx, decl), { ...defenderView(ctx, decl.target), ...(defRoll ? { roll: defRoll } : {}) });
        recordRofChoice(ctx, hexOfLoc(decl.target), decl.sw, out.rofResidual);
        st.fired = true;
      };
      if (order === 'vehicle') {
        setHd(veh, false);
        fireVehicle(ctx, veh, vehRoll);
        def = stillAble(ctx, def ?? def0);
        if (!def) voided = 'defender';
        else fireDefender();
      } else {
        fireDefender();
        // A vehicle captured by the DEFENDER's CC no longer fires for its owner (A21.2).
        if (order === 'defender' && (cannotFire(ctx, vehicle) || ctx.state.pieces[vehicle]!.side !== ctx.state.attacker)) voided = 'vehicle';
        else if (ctx.state.pieces[vehicle]) {
          // Fired first, the DEFENDER voids the shot of each of the vehicle's firers it eliminated, broke, stunned or shocked
          // (a Passenger or its SW; C2.2401); the rest fire. Simultaneous shots are both resolved, but an attack is traced
          // from its firers' Locations, so a firer eliminated by the other shot (no Location left) drops out of it.
          const left = order === 'defender' ? stillAble(ctx, veh) : onMapPart(ctx, veh);
          if (!left) voided = 'vehicle';
          else {
            setHd(left, false);
            fireVehicle(ctx, left, vehRoll);
          }
        }
      }
      if (voided) ctx.emit(GUN_DUEL_VOIDED_EVENT, { vehicle, weapon: name, voided } satisfies GunDuelVoidedEvent);
      finish();
    }

    /** The vehicle's attack of the duel: its MA's shot, or its MGs (C2.2401). */
    function fireVehicle(ctx: Ctx, veh: DuelAttack, roll?: DiceRoll) {
      if (veh.shot) ctx.proc<OrdnanceFireFn>(OP.fire)(ctx, veh.shot, 'bounding', roll ? { roll } : {});
      // Its MGs (with any PRC) forfeit its AFPh as Bounding First Fire; PRC alone fire as `prc.bff` does (D3.3).
      else if (veh.decl!.sw.some((id) => vehicleMgOf(ctx, id))) fireBffMg(ctx, veh.decl!, roll ? { roll } : {});
      else ctx.proc<ResolveFireFn>(FP.resolve)(ctx, veh.decl!, 'bounding', roll ? { roll } : {});
    }

    /**
     * The DEFENDER's CC Reaction Fire at the vehicle (D7.21), as the `reactionFire` action makes it, its PAATC already taken:
     * CCV -1 for a unit already marked with a First/Final Fire counter (or whose SW is), a First Fire counter after it (Final
     * for one already marked), and a Final-Fire-marked unit's FPF NMC on the Original DR (A8.31: a combining leader checks
     * first and lends his DRM only if unharmed). `roll`: the DR-off's DR, which is the CC DR.
     */
    function fireCcRf(ctx: Ctx, side: SideId, c: CcRfAttack, vehicle: PieceId, roll?: DiceRoll) {
      const ids = ccRfUnits(c);
      const markers = new Map(ids.map((id) => [id, fireMarker(pieceOf(ctx, id))]));
      const fired = (id: PieceId) => !!markers.get(id) || !!pieceOf(ctx, id).tags[T.firedSw] || swHeldBy(ctx.state, id).some((w) => fireMarker(w));
      const { dr } = resolveVsVehicle(withRoll(ctx, roll), side, ids, vehicle, { reaction: true, alreadyFired: ids.some(fired) });
      for (const id of ids) if (ctx.state.pieces[id]?.loc.kind === 'hex') setTags(ctx, id, { [T.fire]: markers.get(id) ? 'final' : 'first' });
      const fpfUsers = ids.filter((id) => markers.get(id) === 'final');
      if (!fpfUsers.length) return;
      let drm = 0;
      if (c.with !== undefined) {
        const before = ctx.state.pieces[c.with];
        if (before && before.loc.kind === 'hex') {
          const outcome = fpfCheck(ctx, c.with, dr);
          if (fpfLeaderLends(ctx, c.with, before, outcome)) drm = smc(ctx, pieceOf(ctx, c.with))?.leadership ?? 0;
        }
      }
      if (fpfUsers.includes(c.unit) && ctx.state.pieces[c.unit]?.loc.kind === 'hex') fpfCheck(ctx, c.unit, dr, drm);
    }

    /** An attack's Final DR on `roll`: To Hit for an ordnance shot, IFT for IFE and the rest ("Final TH (or non-ordnance IFT) DR"). */
    function finalDr(ctx: Ctx, att: DuelAttack, side: SideId, defender: boolean, roll: DiceRoll, opts: OrdnanceFireOpts): number {
      // CC Reaction Fire: the CC DR with its DRM (D7.21; A11.5), lower being better as on the IFT.
      if (att.ccrf) {
        const v = ctx.state.pieces[pendingVehicle(ctx) ?? ''];
        const hex = v && v.loc.kind === 'hex' ? v.loc.hex : hexOfLoc(att.ccrf.target);
        return roll.total + ctx.query('cc.drm', { hex, attackers: ccRfUnits(att.ccrf), targets: v ? [v.id] : [], side }, 0);
      }
      const view: Partial<ReturnType<typeof defenderView>> = defender ? defenderView(ctx, defenderTarget(att)) : {};
      if (att.shot) {
        const mode = defender ? gunFirstFireMode(ctx, att.shot) : 'bounding';
        const sc = shotContext(ctx, att.shot, mode, side, { ...view, ...opts, roll });
        if (att.shot.targetType === 'IFE') return roll.total + ctx.query('fire.drm', { attack: buildAttack(ctx, ifeDeclaration(ctx, att.shot, sc), mode, side, view.moving, view.movingInfo) }, 0);
        return roll.total + ctx.query('ordnance.thDrm', sc, 0) + ctx.query('ordnance.thExtra', { sc, dice: roll.dice as [number, number] }, 0);
      }
      const decl = att.decl!;
      const mode = defender ? firstFireMode(ctx, decl) : 'bounding';
      return roll.total + ctx.query('fire.drm', { attack: buildAttack(ctx, decl, mode, side, view.moving, view.movingInfo) }, 0);
    }
  },
};
