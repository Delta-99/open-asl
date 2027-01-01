import type { Action, Ctx, Cube, Decision, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, defOf, isPersonnelDef, isVehicleDef, otherSide, statics, vehiclesInHex } from '../common/pieces';
import { hexOfLoc, isAt, locationsOf, type LocId } from '../common/location';
import { isVisibleTo } from '../sk1/known';
import { smokeDrmAt } from '../sk1/terrain';
import { fortifiedKnownTo, fortifiedRevealed, fortifiedState, isFortified, revealFortified } from '../sk1/fortified';
import { fortifiedPossibleTo } from './fortified';
import { isHidden } from '../sk2/status';
import { isAbandoned, isCe, isWreck, vehicleHasCrew } from '../sk3/status';
import { standsAsTerrain } from '../sk3/wrecks';
import { isConcealed } from '../sk4/status';
import { czAt, realConcealedAt, removeDummies, removeDummyStack } from './concealment';
import { CZ_START_ANSWER, type CzStartAnswerFn, type CzWindowData } from './czWindow';
import { entrenchmentKnownTo, isEntrenched } from './entrenchments';
import { counterTerrainIllegal, fortArea, fortCounters, fortificationsParams, isPillboxLoc, pillboxAt, seenByEnemy, revealFortification, type FortRecord } from './fortifications';
import { isInspectableBy } from './inspection';
import { interiorBuildingHex } from './levels';
import { pillboxKnownToSide, possiblePillbox as possiblePillboxTo } from './pillboxes';
import { isPrisoner } from './prisoners';
import { hexsideForDr } from './wind';
import { SNIPER_ATTACK, SNIPER_DONE, SNIPER_EXT, SNIPER_MOVED_EVENT, askSniperWindow, hasSniper, setSniperAwait, sniperAwaiting, sniperHex, sniperState, type SniperAttackFn, type SniperDoneFn, type SniperMovedEvent, type SniperState } from './sniper';
import { prcVulnerable } from './prc';
import { prcOf } from './passengers';

/*
 * The Sniper's target (ASLRB A14.2, A14.21, A14.22, A14.23; C1.31 and E.3 for the Random Location DR).
 *
 * - The Random Location DR (A14.2: "as if determining where a SR [C1.31] will land, but with no Initial Accuracy dr";
 *   E.3): "The colored dr indicates (using the hexagonal grid reference on the AR counter) the hexside direction from the
 *   AR that the SR has landed. The white dr ... is the number of hexes away from the AR counter along that Hex Grain in the
 *   errant direction" (C1.31). The Sniper counter is its own Directional Aid (Index "Directional Aid Counter": hexsides
 *   numbered 1-6, used "in accordance with a dr such as Sniper Target Selection"), drawn upright, so its hexside 1 is the
 *   top one and the numbers run clockwise as B.8's. The counter then moves to that hex ("and move his Sniper counter to
 *   that hex"), in the same resolution: nothing may be decided between the two (A12.12's EXC: no voluntary "?" removal
 *   "between when a Sniper target hex Random Location DR (14.2) is made and the Sniper counter is relocated").
 * - A target hex off the map (C1.321: an SR that lands offboard is marked on an extra board butted against the playing
 *   area) holds no target (Q&A to A2.51 et al.: offboard units are immune to Sniper attack), so the Alternate Target is
 *   searched from that imagined hex, by its distance to each hex of the map.
 * - "If that new target hex contains > one Location occupied by an eligible (14.22) enemy unit(s), the Sniper player
 *   selects which of those Locations to attack." Then, "prior to Random Selection, the Sniper may choose one of the
 *   following (if present in that Location) as its target: the enemy Sniper counter; a Vulnerable Inherent Crew; or an
 *   unarmored vehicle"; otherwise more than one eligible target in the Location means Random Selection (A.9: a dr each,
 *   the highest is affected, all who tie for it are), and "if the Random Selection results in multiple targets, only one
 *   (Sniper's choice) is attacked by the initial Sniper attack dr; the others are each subject to a new Sniper dr".
 * - A14.21: a target hex with neither an eligible target nor the enemy Sniper counter sends the counter to "the hex
 *   closest (in hexes) to that target hex which does contain one/both of them". Among two or more equidistant hexes "the
 *   Location with the lowest TEM is the target": "only the lowest (to a minimum of zero) in-hex TEM/SMOKE DRM applicable to
 *   any eligible target currently occupying that hex, regardless of LOS, is considered ... [EXC: the +1 HA TEM, and the +1
 *   Factory ... TEM, are NA]. Hidden Fortifications ... may be revealed at this time. If the target hex is still
 *   undetermined, the Sniper player chooses which of those equidistant hexes to attack." With one such hex the Sniper
 *   player picks its Location as in A14.2 (Q&A [VFTT 2 Feb 1998] to A14.21: the lowest-TEM Location is required only
 *   among two or more hexes); a hex chosen among equidistant ones is attacked at its lowest-TEM Location (Q&A [K33-ARE]
 *   to A14.2 & A14.21: the squad on top, not the crew in the bunker).
 * - A14.22: "All units are eligible Sniper targets except AFV with no Vulnerable PRC, units in subterranean ... or
 *   Interior-Building Locations, prisoners, or hidden/friendly/Aerial units. Enemy PRC are Vulnerable to Sniper attack if
 *   they are CE". A CE crew is targeted through its AFV.
 * - A14.22, A14.33: "Enemy PRC are Vulnerable to Sniper attack if they ... occupy a Partially Armored AFV or unarmored
 *   vehicle", and the unarmored vehicle itself is a target: three kinds of target in its Location, the vehicle (`<id>`,
 *   kind `vehicle`), its Inherent crew (`vc:<id>`, kind `crew`) while it has one (not Abandoned), and each Passenger. "An
 *   unarmored vehicle with no PRC (14.33) can be considered an ineligible target at the Option of the Sniper player": an
 *   empty Abandoned one is never offered (the option is always taken; a Sniper attack could only immobilize it). The
 *   Sniper may choose "a Vulnerable Inherent Crew; or an unarmored vehicle" before Random Selection (A14.2 EXC). "An
 *   unarmored vehicle and its PRC cannot be attacked by the same Sniper dr": each is a target of its own, and a tie that
 *   names more than one gives each after the first a new Sniper dr. A Partially Armored AFV's crew is a target whatever its
 *   CE status or the Sniper's direction (A14.22 names no Facing), broken by a 1 and pinned by a 2 as an unarmored vehicle's
 *   (A14.3); the AFV itself is not.
 * - A14.23: among concealed and unconcealed possible targets a concealed stack is one possible target for Random
 *   Selection; a concealed stack chosen (so, or because all are concealed) has its owner "declare the number (only) of
 *   eligible possible targets that stack contains. If it contains none (i.e., is a Dummy stack), it is automatically
 *   eliminated. If it contains one, that unit is selected. If it contains two or more, the player rolls for Random
 *   Selection accordingly." The Dummies of a stack holding real units are one combined target (Q&A [K33] to A.9, A14.23 &
 *   E1.4), and before choosing among tied concealed targets the Sniper player learns nothing of them (Q&A [K33] to A14.23).
 *
 * Hidden information. Everything the Sniper player is offered or shown is worked out on what he may know: the dice and the
 * counter's moves are public; a hidden unit is no target (A14.22) and so is passed over unseen; a concealed stack is one
 * candidate whose contents stay secret until its owner declares their number; units the Sniper side cannot see (beneath the
 * top counter of an uninspected stack, inside a pillbox) are offered by number, never by id; the TEM comparison uses only
 * the terrain, the Known Fortifications and the positions both players see. A real concealed stack that holds no eligible
 * target (a Buttoned Up AFV beneath a 5/8" "?") is no target either: its owner announces that it holds none (Q&A [K33] to
 * A14.21 & A14.22: the Sniper player learns which equidistant hex holds such a target), and the attack goes on without it.
 *
 * The choices of the Sniper player are decisions pushed once the action that called for the attack has resolved, so both
 * players see the dice and the counter's moves before them; the sequence's place is kept in the Sniper record (`current`,
 * public). The target side's choice to reveal a hidden Fortification for the TEM comparison is a window (`sniperReveal`)
 * that opens on a public condition, whatever it holds, asked the same way once the direction and distance are shown (the
 * record's `awaiting`). The resolution of the attack itself (A14.3) is `SNIPER_RESOLVE`.
 */

/** The Sniper player's choices in the target sequence (A14.2, A14.21): one decision, its step in its data. */
export const SNIPER_CHOICE_DECISION = 'asl.sniperChoice';
/** A14.2, C1.31: the Random Location DR, its direction and distance, and the hex it names (null: off the map). */
export const SNIPER_LOCATED_EVENT = 'asl.sniper.located';
/** The target sequence's place, set while a choice is pending and cleared at its end. */
export const SNIPER_SEQUENCE_EVENT = 'asl.sniper.sequence';
/** A14.22, A14.23: a concealed stack's owner announces it holds no eligible target (it is passed over). */
export const SNIPER_NO_ELIGIBLE_EVENT = 'asl.sniper.noEligible';
/** A14.23: the number of eligible possible targets a chosen concealed stack holds. */
export const SNIPER_DECLARED_EVENT = 'asl.sniper.declared';
/** A.9: a Random Selection among the possible targets of a Location. */
export const SNIPER_SELECTION_EVENT = 'asl.sniper.selection';
/** A14.21: the in-hex TEM of each Location compared among equidistant hexes. */
export const SNIPER_COMPARED_EVENT = 'asl.sniper.compared';
/** A14.2: the target(s) of the attack, the first taking the initial dr. */
export const SNIPER_TARGET_EVENT = 'asl.sniper.target';
/** A14.2: a new Sniper dr for another target tied in Random Selection. */
export const SNIPER_TIE_DR_EVENT = 'asl.sniper.tieDr';
/** A14.21: no hex of the map holds an eligible target or the enemy Sniper counter. */
export const SNIPER_NO_TARGET_EVENT = 'asl.sniper.noTarget';
/**
 * Procedure `asl.sniper.resolve`, (ctx, hit) => void: one target attacked by an effective Sniper dr (A14.3; resolved in
 * `asl/sniperResolve.ts`).
 */
export const SNIPER_RESOLVE = 'asl.sniper.resolve';

/** A token for "Random Selection" in the choice before it (A14.2 EXC). */
export const SNIPER_RANDOM = 'random';
/** The enemy Sniper counter as a target (A14.31). */
export const SNIPER_COUNTER = 'sniper';
/** A concealed stack as one possible target (A14.23). */
export const SNIPER_CZ = 'cz';

/**
 * A possible target in a Location, as both players may name it:
 * - a unit id, for a unit the Sniper side can see (an AFV for its CE crew);
 * - `u:<n>`, the n-th of the units the Sniper side cannot see but that are not concealed (an uninspected stack, a pillbox);
 * - `cz`, the concealed stack as a whole; `cz:<n>`, the n-th eligible possible target it was declared to hold;
 * - `sniper`, the enemy Sniper counter.
 */
export type SniperToken = string;

export type SniperStep = 'hex' | 'location' | 'pick' | 'tie';
/** Where a Sniper attack's target sequence stands while the Sniper player chooses (public: nothing secret is kept). */
export interface SniperSequence {
  side: SideId;
  dr: number;
  /** The hex the counter is in: the target hex. */
  hex: HexId;
  step: SniperStep;
  choices: string[];
  /** The Location attacked, once known. */
  loc?: LocId;
  /** Step `hex`: the lowest-TEM Locations of the equidistant hexes (A14.21). */
  lowest?: LocId[];
  /** Step `tie`: the possible targets the Random Selection tied (the Location's concealed targets by their number). */
  tied?: SniperToken[];
}
export type SniperChoiceAction = Action & { type: 'sniper.choose'; choice: string };

export interface SniperLocatedEvent {
  side: SideId;
  from: HexId;
  /** The white and the coloured dr (A.1: `dice[0]` white, `dice[1]` coloured). */
  dr: [number, number];
  /** The counter's hexside the coloured dr names (1 the top, clockwise). */
  hexside: number;
  /** The white dr: hexes along that hex grain. */
  hexes: number;
  /** The target hex, or null when it lies off the map (C1.321). */
  to: HexId | null;
}
export interface SniperSequenceEvent {
  current?: SniperSequence;
}
export interface SniperDeclaredEvent {
  side: SideId;
  loc: LocId;
  n: number;
}
export interface SniperSelectionEvent {
  side: SideId;
  loc: LocId;
  rolls: { target: SniperToken; dr: number }[];
  /** The targets tied for the highest dr: all affected (A.9). */
  chosen: SniperToken[];
}
export interface SniperComparedEvent {
  side: SideId;
  hexes: HexId[];
  /** The lowest in-hex TEM/SMOKE DRM of each Location holding a possible target (A14.21). */
  tem: Record<LocId, number>;
  lowest: LocId[];
}
export type SniperTargetKind = 'unit' | 'crew' | 'vehicle' | 'concealed' | 'dummy' | 'dummies' | 'sniper';
export interface SniperTargetEvent {
  side: SideId;
  loc: LocId;
  /** In attack order: the first takes the initial dr, each other a new one (A14.2). */
  targets: SniperToken[];
}
export interface SniperTieDrEvent {
  side: SideId;
  target: SniperToken;
  dr: number;
  effective: boolean;
}
/** One target of an effective Sniper dr, for its resolution (A14.3). `unit` is the engine's own and may be secret. */
export interface SniperHit {
  side: SideId;
  dr: number;
  loc: LocId;
  target: SniperToken;
  kind: SniperTargetKind;
  /** The unit attacked (an AFV, or an unarmored vehicle, for its crew); absent for the enemy Sniper and for Dummies. */
  unit?: PieceId;
  /** The enemy Sniper's side, when it is the target. */
  enemySniper?: SideId;
}
export type SniperResolveFn = (ctx: Ctx, hit: SniperHit) => void;

// ---------------------------------------------------------------- the Random Location DR (C1.31, E.3)

/** The cube step across hexside `k` (`sideToward`'s numbering: 0 south-east, 1 south, ... 4 north, 5 north-east). */
const SIDE_STEP: readonly Cube[] = [
  { q: 1, r: 0, s: -1 },
  { q: 0, r: 1, s: -1 },
  { q: -1, r: 1, s: 0 },
  { q: -1, r: 0, s: 1 },
  { q: 0, r: -1, s: 1 },
  { q: 1, r: -1, s: 0 },
];

/** The cube `n` hexes from `from` along the hex grain across hexside `k` (C1.31). */
export function alongGrain(from: Cube, k: number, n: number): Cube {
  const d = SIDE_STEP[((k % 6) + 6) % 6]!;
  return { q: from.q + d.q * n, r: from.r + d.r * n, s: from.s + d.s * n };
}

/** The map hex at a cube, or null off the map (or in a hidden hex: no part of the playing area). */
function hexAtCube(env: QueryEnv, c: Cube): HexId | null {
  const map = statics(env).map as unknown as { atCube?: (c: Cube) => { id: HexId } | undefined; isHidden?: (id: HexId) => boolean };
  const h = map.atCube?.(c);
  return h && !map.isHidden?.(h.id) ? h.id : null;
}

const cubeDistance = (a: Cube, b: Cube) => Math.max(Math.abs(a.q - b.q), Math.abs(a.r - b.r), Math.abs(a.s - b.s));

// ---------------------------------------------------------------- targets (A14.22, A14.23)

/**
 * Whether the Sniper side is shown `p` (A12.16): it sees the unit and may inspect its stack. A unit beneath the top counter of
 * a stack out of the LOS of all its Good Order ground units is Known but not shown: offered by number, its result unsaid.
 */
export const sniperSees = (env: QueryEnv, p: Piece, side: SideId): boolean => isVisibleTo(env, p, side) && isInspectableBy(env, p, side);

const isUnarmoredDef = (d: ReturnType<typeof defOf>): boolean => isVehicleDef(d) && !!(d as { unarmored?: boolean }).unarmored;
/** A Partially Armored AFV (ASLRB D1.22): its Inherent crew is always Vulnerable to a Sniper (A14.22). */
export const isPartiallyArmoredDef = (d: ReturnType<typeof defOf>): boolean => isVehicleDef(d) && !!(d as { partiallyArmored?: string }).partiallyArmored;
/** The PRC of a vehicle (A14.22): its Passengers and Riders, not a SMC crewing it (A21.22). */
const passengersIn = prcOf;
/** An unarmored vehicle's Inherent crew is a Sniper target of its own while it has one (A14.22, A14.33); an unarmed one's Driver is none (D5.1). */
const hasInherentCrew = (env: QueryEnv, p: Piece): boolean => isUnarmoredDef(defOf(env, p)) && !isWreck(p) && !isAbandoned(p) && vehicleHasCrew(env, p.id);

/**
 * A unit's kind as a target, or null when it is no Sniper target (A14.22, A14.33): Personnel (a Passenger of an unarmored
 * vehicle too), an AFV for its CE crew, an unarmored vehicle with PRC as itself.
 */
function targetKind(env: QueryEnv, p: Piece): 'unit' | 'crew' | 'vehicle' | null {
  if (isHidden(p) || isPrisoner(p)) return null;
  const d = defOf(env, p);
  if (p.loc.kind === 'aboard') {
    // PRC "Vulnerable to Sniper attack if they are CE and/or occupy a Partially Armored AFV or unarmored vehicle" (A14.22);
    // Riders "are always Vulnerable to fire" (D6.23), CE halftrack Passengers too (`prc.vulnerable`).
    const v = env.state.pieces[p.loc.by];
    return isPersonnelDef(d) && !!v && v.loc.kind === 'hex' && !isHidden(v) && !isWreck(v) && (isUnarmoredDef(defOf(env, v)) || prcVulnerable(env, p.id)) ? 'unit' : null;
  }
  if (p.loc.kind !== 'hex') return null;
  // "units in subterranean ... Locations" (A14.22): a sewer (B8.2).
  if (p.loc.sub === 'sewer') return null;
  if (isPersonnelDef(d)) return 'unit';
  // "AFV with no Vulnerable PRC" are no target; a CE crew is, and so is the crew of a Partially Armored AFV, CE or not ("Enemy
  // PRC are Vulnerable to Sniper attack if they are CE and/or occupy a Partially Armored AFV", A14.22).
  if (isVehicleDef(d) && !isWreck(p) && !isUnarmoredDef(d) && (isCe(p) || (isPartiallyArmoredDef(d) && !isAbandoned(p)))) return 'crew';
  // An unarmored vehicle with PRC (its crew or Passengers); one with none is ineligible at the Sniper's option (A14.22).
  if (isUnarmoredDef(d) && !isWreck(p) && (hasInherentCrew(env, p) || passengersIn(env, p.id).length > 0)) return 'vehicle';
  return null;
}

/** One possible target: a unit, or the Inherent crew of an unarmored vehicle (`crew`, A14.33). */
type Entry = { p: Piece; crew?: true };
/** Each eligible piece as its targets: an unarmored vehicle with a crew is two, itself and its crew. */
const entriesOf = (env: QueryEnv, pieces: Piece[]): Entry[] => pieces.flatMap((p) => (targetKind(env, p) === 'vehicle' && hasInherentCrew(env, p) ? [{ p }, { p, crew: true as const }] : [{ p }]));
/** The token of a target the Sniper side sees. */
const seenToken = (e: Entry): SniperToken => (e.crew ? `${CREW_PREFIX}${e.p.id}` : e.p.id);
/** The token prefix of an unarmored vehicle's Inherent crew (A14.33). */
export const CREW_PREFIX = 'vc:';
/** The kind a target entry is attacked as. */
const entryKind = (env: QueryEnv, e: Entry): SniperTargetKind => (e.crew ? 'crew' : (targetKind(env, e.p) ?? 'unit'));

/** Whether `p` is an eligible Sniper target of the enemy of `side` (A14.22). */
export const isSniperTarget = (env: QueryEnv, p: Piece, side: SideId): boolean => p.side !== side && targetKind(env, p) !== null;

/** What a Location's concealed stack of `enemy` holds for the Sniper (A14.23): its eligible real units and its Dummies. */
function czContents(env: QueryEnv, loc: LocId, enemy: SideId): { cz: number; real: Piece[]; eligible: Entry[]; dummies: number } {
  const cz = czAt(env, loc, enemy).length;
  const real = realConcealedAt(env, loc, enemy);
  // A concealed unarmored vehicle holds its crew and Passengers beneath the same "?" (A12.2).
  const inside = real.flatMap((p) => [p, ...(isUnarmoredDef(defOf(env, p)) ? passengersIn(env, p.id) : [])]);
  const eligible = entriesOf(env, inside.filter((p) => targetKind(env, p) !== null));
  // The "?" over real units is theirs; any other is a Dummy (A12.11).
  const dummies = real.length ? Math.max(0, cz - 1) : cz;
  return { cz, real, eligible, dummies };
}

/**
 * The concealed stack's eligible possible targets, in the order the Sniper names them (`cz:1`, `cz:2`, ...): its
 * eligible real units (by id), then its Dummies as one (Q&A [K33] to A.9, A14.23 & E1.4). An empty list: a Dummy stack.
 */
function czTargets(env: QueryEnv, loc: LocId, enemy: SideId): ({ unit: Piece; crew?: true } | { dummies: true })[] {
  const c = czContents(env, loc, enemy);
  if (!c.real.length) return [];
  return [...c.eligible.map((e) => ({ unit: e.p, ...(e.crew ? { crew: true as const } : {}) })), ...(c.dummies ? [{ dummies: true as const }] : [])];
}

/** Whether a Location's concealed stack is a possible target (A14.23): a Dummy stack, or one holding an eligible target. */
function czIsTarget(env: QueryEnv, loc: LocId, enemy: SideId): boolean {
  const c = czContents(env, loc, enemy);
  if (!c.cz) return false;
  return !c.real.length || c.eligible.length > 0 || c.dummies > 0;
}
/** A real concealed stack holding no eligible target, whose owner announces so (A14.22, A14.23). */
function czHoldsNone(env: QueryEnv, loc: LocId, enemy: SideId): boolean {
  return czContents(env, loc, enemy).cz > 0 && !czIsTarget(env, loc, enemy);
}

/** Whether the enemy Sniper counter is in `hex` ("part of every Location in the hex it occupies", A14.31). */
const enemySniperIn = (env: QueryEnv, side: SideId, hex: HexId): boolean => {
  const enemy = otherSide(env.state, side);
  return !!enemy && hasSniper(env, enemy) && sniperHex(env, enemy) === hex;
};

/** The units of the enemy of `side` directly in `loc` (or aboard an unarmored vehicle there) that are eligible and not concealed. */
function openTargets(env: QueryEnv, side: SideId, loc: LocId): Piece[] {
  const at = (p: Piece): boolean => {
    if (p.loc.kind === 'hex') return isAt(p, loc);
    const v = p.loc.kind === 'aboard' ? env.state.pieces[p.loc.by] : undefined;
    return !!v && v.loc.kind === 'hex' && isAt(v, loc) && !isConcealed(v);
  };
  return Object.values(env.state.pieces)
    .filter((p) => p.side !== side && at(p) && !isConcealed(p) && targetKind(env, p) !== null)
    .sort(byId);
}

/** Whether a Location holds an eligible enemy unit or concealed stack (A14.2: "occupied by an eligible enemy unit(s)"). */
function locationOccupied(env: QueryEnv, side: SideId, loc: LocId): boolean {
  const enemy = otherSide(env.state, side)!;
  if (interiorBuildingHex(env, hexOfLoc(loc))) return false;
  return openTargets(env, side, loc).length > 0 || czIsTarget(env, loc, enemy);
}

/** Whether a hex holds an eligible target or the enemy Sniper counter (A14.21). */
export function hexHoldsTarget(env: QueryEnv, side: SideId, hex: HexId): boolean {
  return enemySniperIn(env, side, hex) || locationsOf(env, hex).some((l) => locationOccupied(env, side, l));
}

/**
 * The possible targets of the Sniper of `side` in a Location, as tokens (see `SniperToken`), in a fixed order: the enemy
 * Sniper counter, the units the Sniper side sees (by id), those it does not (by number), the concealed stack.
 */
export function locationTargets(env: QueryEnv, side: SideId, loc: LocId): SniperToken[] {
  const enemy = otherSide(env.state, side)!;
  const out: SniperToken[] = [];
  if (enemySniperIn(env, side, hexOfLoc(loc))) out.push(SNIPER_COUNTER);
  if (interiorBuildingHex(env, hexOfLoc(loc))) return out;
  const open = entriesOf(env, openTargets(env, side, loc));
  const seen = open.filter((e) => sniperSees(env, viewPiece(env, e.p), side));
  const unseen = open.filter((e) => !sniperSees(env, viewPiece(env, e.p), side));
  out.push(...seen.map(seenToken), ...unseen.map((_, k) => `u:${k + 1}`));
  if (czIsTarget(env, loc, enemy)) out.push(SNIPER_CZ);
  return out;
}

/** A token's target as the engine knows it (`unit` may be secret: never put it in an event or the state). */
export function tokenTarget(env: QueryEnv, side: SideId, loc: LocId, token: SniperToken): Omit<SniperHit, 'side' | 'dr' | 'loc'> {
  const enemy = otherSide(env.state, side)!;
  if (token === SNIPER_COUNTER) return { target: token, kind: 'sniper', enemySniper: enemy };
  if (token === SNIPER_CZ) return { target: token, kind: 'dummy' };
  if (token.startsWith('cz:')) {
    const t = czTargets(env, loc, enemy)[Number(token.slice(3)) - 1];
    if (!t) throw new Error(`no concealed target ${token} in ${loc}`);
    if ('dummies' in t) return { target: token, kind: 'dummies' };
    // A concealed unarmored vehicle's crew or the vehicle itself is attacked as such once it is named (A14.33).
    const k = t.crew ? 'crew' : targetKind(env, t.unit);
    return { target: token, kind: k === 'crew' || k === 'vehicle' ? k : 'concealed', unit: t.unit.id };
  }
  const open = entriesOf(env, openTargets(env, side, loc));
  const e = token.startsWith('u:')
    ? open.filter((q) => !sniperSees(env, viewPiece(env, q.p), side))[Number(token.slice(2)) - 1]
    : open.find((q) => seenToken(q) === token);
  if (!e) throw new Error(`no Sniper target ${token} in ${loc}`);
  const kind = entryKind(env, e);
  return { target: token, kind: kind === 'crew' || kind === 'vehicle' ? kind : 'unit', unit: e.p.id };
}

/** The piece the Sniper side must see to be shown a target: a Passenger is seen as its vehicle is. */
const viewPiece = (env: QueryEnv, p: Piece): Piece => (p.loc.kind === 'aboard' ? (env.state.pieces[p.loc.by] ?? p) : p);

/**
 * Tokens the Sniper may choose before Random Selection (A14.2 EXC): "the enemy Sniper counter; a Vulnerable Inherent Crew;
 * or an unarmored vehicle", those he sees (a CE crew of an AFV, an unarmored vehicle's crew, the unarmored vehicle).
 */
function pickable(env: QueryEnv, side: SideId, loc: LocId, tokens: SniperToken[]): SniperToken[] {
  return tokens.filter((t) => {
    if (t === SNIPER_COUNTER) return true;
    if (t.startsWith(CREW_PREFIX)) return true;
    if (t.includes(':') || t === SNIPER_CZ || !env.state.pieces[t]) return false;
    const k = targetKind(env, env.state.pieces[t]!);
    return k === 'crew' || k === 'vehicle';
  });
}

// ---------------------------------------------------------------- the TEM comparison (A14.21)

/**
 * The in-hex TEM/SMOKE DRM a possible target has for A14.21, on what both players know: the Location's TEM (a Known
 * Fortified Building Location's +1, B23.92; the cover of a wreck or a friendly AFV where the hex has no positive TEM, SK4
 * 7.4), +2 beneath a Known entrenchment in place of it (B27.3), a Known pillbox's CA Defense Modification (B30.112, the
 * lower of its two), the hex's SMOKE, never below zero. Height Advantage is NA (A14.21 EXC); no Factory is in play. A CE
 * crew has no in-hex TEM (the CE DRM is no TEM, D5.31). A concealed stack is judged by where its "?" stand, never by what
 * is beneath them.
 */
export function sniperTem(env: QueryEnv, side: SideId, loc: LocId, token: SniperToken): number {
  const hex = hexOfLoc(loc);
  const enemy = otherSide(env.state, side)!;
  const smoke = smokeDrmAt(env, loc);
  const base = (): number => {
    if (isPillboxLoc(loc)) {
      const pb = pillboxKnownToSide(env, hex, side) ?? pillboxAt(env, hex);
      return Math.min(pb?.pillbox?.ca ?? 3, pb?.pillbox?.nca ?? 5);
    }
    const tem = Math.max(0, env.query('hex.tem', { hex: loc }, 0));
    const fort = isFortified(env, loc) && fortifiedKnownTo(env, loc, side) ? 1 : 0;
    const cover =
      tem <= 0 && vehiclesInHex(env, hex).some((v) => sniperSees(env, v, side) && (isWreck(v) || v.side === enemy) && standsAsTerrain(env, v) && env.query('vehicle.givesCover', { vehicle: v.id }, true)) ? 1 : 0;
    return tem + fort + cover;
  };
  let tem: number;
  if (token === SNIPER_COUNTER) tem = base();
  else if (token === SNIPER_CZ) {
    const q = czAt(env, loc, enemy)[0];
    tem = q && isEntrenched(q) && entrenchmentKnownTo(env, hex, side) ? 2 : base();
  } else {
    const t = tokenTarget(env, side, loc, token);
    const p = env.state.pieces[t.unit!]!;
    // A crew, an unarmored vehicle and its Passengers have no in-hex TEM (D9.3: an unarmored vehicle gives none).
    if (t.kind === 'crew' || t.kind === 'vehicle' || p.loc.kind === 'aboard') tem = 0;
    else if (!isPillboxLoc(loc) && isEntrenched(p) && entrenchmentKnownTo(env, hex, side)) tem = 2;
    else tem = base();
  }
  return Math.max(0, tem + smoke);
}

/** The lowest A14.21 TEM among a Location's possible targets. */
const locationTem = (env: QueryEnv, side: SideId, loc: LocId): number => Math.min(...locationTargets(env, side, loc).map((t) => sniperTem(env, side, loc, t)));

/** The Locations of a hex that hold a possible target (the enemy Sniper counter alone: the ground Location). */
function targetLocations(env: QueryEnv, side: SideId, hex: HexId): LocId[] {
  const locs = locationsOf(env, hex).filter((l) => locationOccupied(env, side, l));
  return locs.length ? locs : enemySniperIn(env, side, hex) ? [hex] : [];
}

// ---------------------------------------------------------------- hidden Fortifications (A14.21)

/**
 * Whether the target side could hold a hidden Fortification in `hex` as far as the Sniper side knows (A14.21 "Hidden
 * Fortifications ... may be revealed at this time"): a pillbox it cannot rule out, an entrenchment its OB has and the hex
 * could hide, a Fortified Building Location not yet shown. Only what `side` may know, so the reveal window opens alike
 * whether or not one is there.
 */
export function hiddenFortificationPossible(env: QueryEnv, side: SideId, hex: HexId): boolean {
  const enemy = otherSide(env.state, side)!;
  if (possiblePillboxTo(env, side, hex)) return true;
  if (locationsOf(env, hex).some((l) => fortifiedPossibleTo(env, l, side) && !fortifiedKnownTo(env, l, side))) return true;
  const p = fortificationsParams(env, enemy);
  if (!p || !((p.foxholes ?? 0) + (p.trenches ?? 0) + (p.ditch ?? 0))) return false;
  if (entrenchmentKnownTo(env, hex, side) || !fortArea(env, enemy).includes(hex)) return false;
  const probe: FortRecord = { id: `${enemy}.probe`, side: enemy, kind: p.foxholes ? 'foxhole' : 'trench', hex, hidden: true, capacity: 1 };
  return !counterTerrainIllegal(env, probe) && !seenByEnemy(env, probe);
}

/** The target side's own hidden Fortifications in those hexes it may reveal (`fortified:<loc>` for a Fortified Location). */
function revealable(env: QueryEnv, owner: SideId, hexes: HexId[]): string[] {
  const out: string[] = [];
  for (const c of fortCounters(env)) {
    if (c.side !== owner || !c.hidden || c.revealed || !hexes.includes(c.hex)) continue;
    if (c.kind === 'foxhole' || c.kind === 'trench' || c.kind === 'ditch' || c.kind === 'pillbox') out.push(c.id);
  }
  const st = fortifiedState(env);
  if (st?.side === owner) for (const h of hexes) for (const l of locationsOf(env, h)) if (isFortified(env, l) && !fortifiedRevealed(env, l)) out.push(`fortified:${l}`);
  return out.sort();
}

// ---------------------------------------------------------------- the sequence

const setCurrent = (ctx: Ctx, current?: SniperSequence) => ctx.emit(SNIPER_SEQUENCE_EVENT, (current ? { current } : {}) satisfies SniperSequenceEvent);
const currentOf = (env: QueryEnv): SniperSequence | undefined => sniperState(env)?.current;

/** Ask the Sniper player a choice of the sequence: the action's resolution ends here; `sniper.choose` goes on. */
function ask(ctx: Ctx, seq: SniperSequence) {
  setCurrent(ctx, seq);
  ctx.pushDecision({ kind: SNIPER_CHOICE_DECISION, owner: seq.side, deadlineClass: 'turn', data: { step: seq.step, hex: seq.hex, choices: seq.choices, ...(seq.loc ? { loc: seq.loc } : {}) } });
}

function moveCounter(ctx: Ctx, side: SideId, to: HexId, alternate: boolean) {
  const from = sniperHex(ctx, side);
  if (!from) return;
  ctx.emit(SNIPER_MOVED_EVENT, { side, from, to, ...(alternate ? { alternate: true } : {}) } satisfies SniperMovedEvent);
}

/** Announce each real concealed stack of the target side in these hexes that holds no eligible target (A14.22, A14.23). */
function announceNone(ctx: Ctx, side: SideId, hexes: HexId[]) {
  const enemy = otherSide(ctx.state, side)!;
  for (const h of hexes) for (const l of locationsOf(ctx, h)) if (czHoldsNone(ctx, l, enemy)) ctx.emit(SNIPER_NO_ELIGIBLE_EVENT, { side, loc: l });
}

/** A14.2: an effective Sniper dr not forfeited. The Random Location DR, the move, then the target hex. */
export function sniperAttack(ctx: Ctx, a: { side: SideId; dr: number; loc?: LocId }) {
  const from = sniperHex(ctx, a.side);
  if (!from) return;
  // E1.76: the automatic attack on a captured MG's Location: the target in that Location as A14.2 chooses it (the Sniper's
  // pick, else Random Selection), the counter staying where it is; nobody eligible left there, no attack.
  if (a.loc) {
    const hex = hexOfLoc(a.loc);
    if (locationTargets(ctx, a.side, a.loc).length) return selectIn(ctx, { side: a.side, dr: a.dr, hex }, a.loc);
    ctx.emit(SNIPER_NO_TARGET_EVENT, { side: a.side, hex });
    ctx.proc<SniperDoneFn>(SNIPER_DONE)(ctx, { side: a.side, dr: a.dr, loc: null });
    return;
  }
  const map = statics(ctx).map;
  const roll = ctx.roll('Random Location DR', 2);
  const [white, coloured] = roll.dice as [number, number];
  const origin = map.hex(from)!.cube;
  const at = alongGrain(origin, hexsideForDr(coloured), white);
  const to = hexAtCube(ctx, at);
  ctx.emit(SNIPER_LOCATED_EVENT, { side: a.side, from, dr: [white, coloured], hexside: coloured, hexes: white, to } satisfies SniperLocatedEvent);
  // "... and move his Sniper counter to that hex", at once (A12.12's EXC: nothing is decided in between).
  if (to) moveCounter(ctx, a.side, to, false);
  if (to) announceNone(ctx, a.side, [to]);
  if (to && hexHoldsTarget(ctx, a.side, to)) return atHex(ctx, { side: a.side, dr: a.dr, hex: to }, to, null);
  alternate(ctx, a.side, a.dr, at, to);
}

/** A14.21: the closest hex holding an eligible target or the enemy Sniper counter, from the target hex (on the map or not). */
function alternate(ctx: Ctx, side: SideId, dr: number, at: Cube, target: HexId | null) {
  const map = statics(ctx).map;
  const ring = new Map<number, HexId[]>();
  for (const h of map.hexes()) {
    if (map.isHidden?.(h.id) || h.id === target) continue;
    const d = cubeDistance(at, h.cube);
    ring.set(d, [...(ring.get(d) ?? []), h.id]);
  }
  const distances = [...ring.keys()].sort((x, y) => x - y);
  for (const d of distances) {
    const hexes = ring.get(d)!.sort();
    announceNone(ctx, side, hexes);
    const found = hexes.filter((h) => hexHoldsTarget(ctx, side, h));
    if (!found.length) continue;
    if (found.length === 1) {
      moveCounter(ctx, side, found[0]!, true);
      return atHex(ctx, { side, dr, hex: found[0]! }, found[0]!, null);
    }
    return compare(ctx, side, dr, found);
  }
  ctx.emit(SNIPER_NO_TARGET_EVENT, { side, hex: sniperHex(ctx, side) });
  ctx.proc<SniperDoneFn>(SNIPER_DONE)(ctx, { side, dr, loc: null });
}

/** A14.21 among two or more equidistant hexes: the reveal window, the TEM comparison, the Sniper's choice if still tied. */
function compare(ctx: Ctx, side: SideId, dr: number, hexes: HexId[]) {
  const enemy = otherSide(ctx.state, side)!;
  // The target side may reveal hidden Fortifications there; the window opens whenever the Sniper side cannot rule one out.
  if (hexes.some((h) => hiddenFortificationPossible(ctx, side, h))) {
    const forts = revealable(ctx, enemy, hexes);
    askSniperWindow(ctx, enemy, { kind: 'reveal', side, dr, hexes }, { window: 'sniperReveal', loc: hexes[0], stacks: hexes, forts, fallback: { forts: [] } });
    return;
  }
  compareTem(ctx, side, dr, hexes);
}

/** The reveal window's answer (A14.21): the Fortifications chosen are revealed, then the comparison is made. */
function revealAnswered(ctx: Ctx, side: SideId, dr: number, hexes: HexId[], chosen: string[]) {
  const forts = revealable(ctx, otherSide(ctx.state, side)!, hexes);
  for (const id of chosen) {
    if (!forts.includes(id)) continue;
    if (id.startsWith('fortified:')) revealFortified(ctx, id.slice('fortified:'.length), 'sniper');
    else revealFortification(ctx, id, 'sniper');
  }
  compareTem(ctx, side, dr, hexes);
}

/** A14.21: the TEM comparison among the equidistant hexes, then the Sniper's choice if still tied. */
function compareTem(ctx: Ctx, side: SideId, dr: number, hexes: HexId[]) {
  const tem: Record<LocId, number> = {};
  for (const h of hexes) for (const l of targetLocations(ctx, side, h)) tem[l] = locationTem(ctx, side, l);
  const low = Math.min(...Object.values(tem));
  const lowest = Object.keys(tem).filter((l) => tem[l] === low).sort();
  ctx.emit(SNIPER_COMPARED_EVENT, { side, hexes, tem, lowest } satisfies SniperComparedEvent);
  const tied = [...new Set(lowest.map(hexOfLoc))].sort();
  if (tied.length > 1) return ask(ctx, { side, dr, hex: sniperHex(ctx, side)!, step: 'hex', choices: tied, lowest });
  moveCounter(ctx, side, tied[0]!, true);
  atHex(ctx, { side, dr, hex: tied[0]! }, tied[0]!, lowest);
}

/** The target hex: its Location (the Sniper player's choice among several, A14.2), then the target in it. */
function atHex(ctx: Ctx, base: Pick<SniperSequence, 'side' | 'dr' | 'hex'>, hex: HexId, only: LocId[] | null) {
  const locs = targetLocations(ctx, base.side, hex).filter((l) => !only || only.includes(l));
  if (locs.length > 1) return ask(ctx, { ...base, step: 'location', choices: locs });
  selectIn(ctx, base, locs[0]!);
}

/** The target in a Location (A14.2): the Sniper's pick before Random Selection, else Random Selection, with ties. */
function selectIn(ctx: Ctx, base: Pick<SniperSequence, 'side' | 'dr' | 'hex'>, loc: LocId) {
  const tokens = locationTargets(ctx, base.side, loc);
  if (tokens.length === 1) return expand(ctx, { ...base, loc }, tokens);
  const picks = pickable(ctx, base.side, loc, tokens);
  if (picks.length) return ask(ctx, { ...base, loc, step: 'pick', choices: [...picks, SNIPER_RANDOM] });
  randomIn(ctx, { ...base, loc }, tokens);
}

/** A.9 for a Sniper target: a dr per possible target, the highest affected, all who tie for it. */
function randomSelect(ctx: Ctx, side: SideId, loc: LocId, pool: SniperToken[], name: (t: SniperToken) => string): SniperToken[] {
  if (pool.length <= 1) return pool;
  const rolls = pool.map((target) => ({ target, dr: ctx.roll(`Sniper target Random Selection: ${name(target)}`, 1).total }));
  const high = Math.max(...rolls.map((r) => r.dr));
  const chosen = rolls.filter((r) => r.dr === high).map((r) => r.target);
  ctx.emit(SNIPER_SELECTION_EVENT, { side, loc, rolls, chosen } satisfies SniperSelectionEvent);
  return chosen;
}

const tokenName = (t: SniperToken): string => (t === SNIPER_CZ ? 'concealed stack' : t.startsWith('cz:') ? `concealed unit ${t.slice(3)}` : t.startsWith('u:') ? `unseen unit ${t.slice(2)}` : t.startsWith(CREW_PREFIX) ? `crew of ${t.slice(CREW_PREFIX.length)}` : t);

function randomIn(ctx: Ctx, seq: Pick<SniperSequence, 'side' | 'dr' | 'hex' | 'loc'>, tokens: SniperToken[]) {
  // The enemy Sniper counter is no unit: it is the target only by the Sniper player's choice (A14.2 EXC, A14.31).
  const pool = tokens.filter((t) => t !== SNIPER_COUNTER);
  expand(ctx, seq, randomSelect(ctx, seq.side, seq.loc!, pool, tokenName));
}

/**
 * The concealed stack among the chosen: its owner declares how many eligible possible targets it holds (A14.23); none: a
 * Dummy stack, eliminated; one: that target; more: Random Selection among them. Then the Sniper's choice among several.
 */
function expand(ctx: Ctx, seq: Pick<SniperSequence, 'side' | 'dr' | 'hex' | 'loc'>, chosen: SniperToken[]) {
  const enemy = otherSide(ctx.state, seq.side)!;
  const loc = seq.loc!;
  let out = chosen;
  if (chosen.includes(SNIPER_CZ)) {
    const inner = czTargets(ctx, loc, enemy);
    ctx.emit(SNIPER_DECLARED_EVENT, { side: seq.side, loc, n: inner.length } satisfies SniperDeclaredEvent);
    let picked: SniperToken[];
    if (!inner.length) {
      // "If it contains none (i.e., is a Dummy stack), it is automatically eliminated."
      removeDummyStack(ctx, loc, enemy, 'sniper');
      picked = [SNIPER_CZ];
    } else picked = randomSelect(ctx, seq.side, loc, inner.map((_, k) => `cz:${k + 1}`), tokenName);
    // The Dummies of a real stack chosen are removed as one target (Q&A [K33] to A.9, A14.23 & E1.4).
    for (const t of picked) if (t.startsWith('cz:') && 'dummies' in inner[Number(t.slice(3)) - 1]!) removeDummies(ctx, loc, enemy, 'sniper');
    out = chosen.flatMap((t) => (t === SNIPER_CZ ? picked : [t]));
  }
  if (out.length > 1) return ask(ctx, { ...seq, loc, step: 'tie', choices: out, tied: out });
  attackTargets(ctx, seq, loc, out);
}

/** The attack on its target(s): the first takes the initial dr, each other a new Sniper dr (A14.2), then the sequence ends. */
function attackTargets(ctx: Ctx, seq: Pick<SniperSequence, 'side' | 'dr'>, loc: LocId, order: SniperToken[]) {
  ctx.emit(SNIPER_TARGET_EVENT, { side: seq.side, loc, targets: order } satisfies SniperTargetEvent);
  // A Dummy stack or combined Dummies already removed have no other target to name; the rest resolve by token.
  const hits = order.map((t) => hitOf(ctx, seq.side, loc, t));
  if (currentOf(ctx)) setCurrent(ctx);
  hits.forEach((h, k) => {
    let dr = seq.dr;
    // A target the earlier ones' resolution removed (a LLMC, Q&A [K33] to A10.2 & A14.1) is attacked no more.
    if (h.unit && !ctx.state.pieces[h.unit]) return;
    if (k > 0) {
      dr = ctx.roll('Sniper dr', 1).total;
      ctx.emit(SNIPER_TIE_DR_EVENT, { side: seq.side, target: h.target, dr, effective: dr <= 2 } satisfies SniperTieDrEvent);
      if (dr > 2) return;
    }
    ctx.proc<SniperResolveFn>(SNIPER_RESOLVE)(ctx, { ...h, side: seq.side, dr, loc });
  });
  ctx.proc<SniperDoneFn>(SNIPER_DONE)(ctx, { side: seq.side, dr: seq.dr, loc });
}

/** A target as the resolution needs it; a removed Dummy stack or Dummies keep their kind. */
function hitOf(env: QueryEnv, side: SideId, loc: LocId, token: SniperToken): Omit<SniperHit, 'side' | 'dr' | 'loc'> {
  if (token === SNIPER_CZ) return { target: token, kind: 'dummy' };
  if (token.startsWith('cz:') && !env.state.pieces[tokenTargetSafe(env, side, loc, token) ?? '']) return { target: token, kind: 'dummies' };
  return tokenTarget(env, side, loc, token);
}
function tokenTargetSafe(env: QueryEnv, side: SideId, loc: LocId, token: SniperToken): PieceId | undefined {
  try {
    return tokenTarget(env, side, loc, token).unit;
  } catch {
    return undefined;
  }
}

/** The Sniper player's answer to a step of the sequence. */
function chooseResolve(ctx: Ctx, a: SniperChoiceAction, d: Decision) {
  const seq = currentOf(ctx)!;
  ctx.popDecision(d.id);
  const base = { side: seq.side, dr: seq.dr, hex: seq.hex };
  switch (seq.step) {
    case 'hex':
      moveCounter(ctx, seq.side, a.choice, true);
      setCurrent(ctx);
      return atHex(ctx, { ...base, hex: a.choice }, a.choice, seq.lowest ?? null);
    case 'location':
      setCurrent(ctx);
      return selectIn(ctx, base, a.choice);
    case 'pick':
      setCurrent(ctx);
      if (a.choice === SNIPER_RANDOM) return randomIn(ctx, { ...base, loc: seq.loc! }, locationTargets(ctx, seq.side, seq.loc!));
      return attackTargets(ctx, base, seq.loc!, [a.choice]);
    case 'tie':
      setCurrent(ctx);
      return attackTargets(ctx, base, seq.loc!, [a.choice, ...(seq.tied ?? seq.choices).filter((t) => t !== a.choice)]);
  }
}

export const aslSniperTargetModule: RuleModule = {
  id: 'asl.sniperTarget',
  ref: 'ASLRB A14.2, A14.21, A14.22, A14.23, C1.31, E.3',
  summary:
    'The Sniper\'s target: a Random Location DR from the counter moves it; the Sniper player chooses the Location, may choose the enemy Sniper or a CE crew, else Random Selection with ties; an empty target hex sends it to the closest hex with a target, the lowest TEM among equidistant ones; concealed stacks declare their number.',
  requires: ['asl.sniper'],
  install(r) {
    r.event<SniperLocatedEvent>({ type: SNIPER_LOCATED_EVENT, apply() {} });
    r.event<SniperSequenceEvent>({
      type: SNIPER_SEQUENCE_EVENT,
      apply(d, p) {
        const { current: _c, ...st } = d.ext[SNIPER_EXT] as SniperState;
        void _c;
        d.ext[SNIPER_EXT] = p.current ? { ...st, current: p.current } : st;
      },
    });
    r.event<{ side: SideId; loc: LocId }>({ type: SNIPER_NO_ELIGIBLE_EVENT, apply() {} });
    r.event<SniperDeclaredEvent>({ type: SNIPER_DECLARED_EVENT, apply() {} });
    r.event<SniperSelectionEvent>({ type: SNIPER_SELECTION_EVENT, apply() {} });
    r.event<SniperComparedEvent>({ type: SNIPER_COMPARED_EVENT, apply() {} });
    r.event<SniperTargetEvent>({ type: SNIPER_TARGET_EVENT, apply() {} });
    r.event<SniperTieDrEvent>({ type: SNIPER_TIE_DR_EVENT, apply() {} });
    r.event<{ side: SideId; hex: HexId | null }>({ type: SNIPER_NO_TARGET_EVENT, apply() {} });

    // The attack (A14.2): no call to the default, which resolved nothing.
    r.procedure<SniperAttackFn>(SNIPER_ATTACK, () => sniperAttack);
    // The result of each target (A14.3) is the resolution module's (`asl/sniperResolve.ts`).
    r.procedure<SniperResolveFn>(SNIPER_RESOLVE, (next) => next ?? (() => undefined));

    r.action<SniperChoiceAction>({
      type: 'sniper.choose',
      decisionKinds: [SNIPER_CHOICE_DECISION],
      legal: (_env, d) => ((d.data?.['choices'] as string[] | undefined) ?? []).map((choice) => ({ type: 'sniper.choose' as const, choice })),
      validate(env, a, d) {
        const choices = (d.data?.['choices'] as string[] | undefined) ?? [];
        if (choices.includes(a.choice)) return null;
        const step = currentOf(env)?.step;
        if (step === 'hex') return 'Choose one of the equidistant hexes with the lowest TEM (ASLRB A14.21)';
        if (step === 'location') return 'Choose one of the Locations holding an eligible target (ASLRB A14.2)';
        if (step === 'pick') return 'Choose the enemy Sniper, a CE crew, or Random Selection (ASLRB A14.2)';
        return 'Choose one of the targets tied in Random Selection (ASLRB A14.2)';
      },
      resolve: chooseResolve,
    });
    // The reveal window, asked once the Random Location DR has sent the counter's search to the equidistant hexes (A14.21).
    r.procedure<CzStartAnswerFn>(CZ_START_ANSWER, (next) => (ctx, d, choice) => {
      const w = sniperAwaiting(ctx);
      if ((d.data as unknown as CzWindowData).window !== 'sniperReveal' || w?.kind !== 'reveal') return next!(ctx, d, choice);
      ctx.popDecision(d.id);
      setSniperAwait(ctx);
      revealAnswered(ctx, w.side, w.dr, w.hexes, choice.forts ?? []);
    });
    // A player whose time runs out takes Random Selection before it, else the first choice.
    r.autoResolver({
      id: 'asl.sniper.choose-timeout',
      decisionKind: SNIPER_CHOICE_DECISION,
      resolve: (_env, d, reason) => {
        if (reason !== 'timeout') return null;
        const choices = (d.data?.['choices'] as string[] | undefined) ?? [];
        const choice = choices.includes(SNIPER_RANDOM) ? SNIPER_RANDOM : choices[0];
        return choice ? { type: 'sniper.choose', choice } : null;
      },
    });
  },
};

export { hexAtCube as sniperHexAtCube };
