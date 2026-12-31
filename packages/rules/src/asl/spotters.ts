import type { Action, Ctx, GameEvent, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, hexOf, statics } from '../common/pieces';
import { hexOfLoc, locOf, type LocId } from '../common/location';
import { PHASE_DECISION } from '../common/turn';
import { firedOwnFpThisPhase } from '../sk1/fire';
import { swUsedThisPhase } from '../sk1/firePhases';
import { hasLos, isVisibleTo, knownEnemyAt, knownEnemyUnits } from '../sk1/known';
import { moveState } from '../sk1/moveState';
import { FIRST_FIRE } from '../sk1/movement';
import { T, actionIllegal, fireMarker, isBroken, isGoodOrder, isPinned, mmc, setTags, smc } from '../sk1/status';
import type { FireMode } from '../sk1/fire';
import { firePhaseKey, T2, acqClearOf, ordnanceOf } from '../sk2/status';
import type { OrdnanceShot } from '../sk2/ordnance';
import { isTi } from './labor';
import { OPP_EVENT, OPP_TAG, type OppEvent } from './opportunityFire';
import { isPrisoner, prisonersOf, usNumber } from './prisoners';

/*
 * Spotters and Spotted Fire (ASLRB C9.3, C9.31; A7.212, A7.25, A10.532, A12.141, C6.5; ASOP 2.22A, 3.11A, 4.21D). Full ASL
 * only: the Starter Kit has no Spotters (SK4 6.9), and the shared ordnance code refuses a shot's `spotter` there.
 *
 * - A mortar's owner designates one Good Order Personnel unit in the mortar's hex or an adjacent one, at any level and
 *   without LOS (C9.3), as its Spotter (`spotter.designate`): the ATTACKER in his PFPh (ASOP 2.22A), the DEFENDER in his DFPh
 *   or Defensive First Fire (ASOP 4.21D; Q&A [K33] to C9.3: "any time before the firing phase", DFF counting as the DFPh).
 *   Not the mortar's own possessor, not a prisoner, nor a Guard whose US# is less than its prisoners' (Q&A [Gen25.2] to C1.2
 *   & C9.3). One unit spots for the mortars of one hex only ("any mortar(s) in one hex").
 * - The designation lasts. "A new Spotter may not be designated until the original Spotter is eliminated, broken, or
 *   captured—and not until the start of the owner's MPh following such a loss": the loss moves the record to `lost`; at the
 *   start of the owner's MPh it becomes `due`, and the owner designates then (ASOP 3.11A: before any stack moves) or at any
 *   later designation time. A Reduced Spotter keeps its id and so its designation (C9.3 EXC); a berserk one, one that left
 *   the map or escorts prisoners off it is none of the three, so no new Spotter (Q&A to C9.3 [VFTT #11]); it simply cannot
 *   spot. A Deploying Spotter names the HS that keeps the designation (Q&A [K33] to A1.31 & C9.3, `spotterKeep`).
 * - A Spotted shot (`OrdnanceShot.spotter`) traces its LOS, and its Hindrance, from the Spotter's Location (the shared
 *   `ShotCtx.losFrom`), at +2 To Hit (C9.31) with one less Multiple ROF; a pinned Spotter adds the Case D +2 once (C5 chart
 *   "Pinned Firer/Spotter") and leaves no Multiple ROF or Intensive Fire. Range and minimum range stay the mortar's.
 * - Spotting is the use of a SW by the Spotter (C9.3): the first Spotted shot of a phase sets the same tags as destroying a
 *   SW (`destroyWeapon`), so a HS, crew or SMC forfeits its own FP, a squad may still fire its own FP (Q&A [VFTT #13]), a
 *   leader directs nothing, and a PFPh Spotter is marked Prep Fire at the end of the PFPh. A Spotter spots in one Player Turn
 *   only for mortars of one Location at one target (C9.31 EX). A Known enemy in its Location confines it to that Location
 *   (A7.212). A leader with the mortar may direct the shot; the Spotter, or a leader in its Location, may not (Q&A [An96]).
 * - Acquisition gained by a Spotted shot is lost under every C6.5 condition as if the Spotter had fired the mortar (C9.31
 *   EX): the Spotter firing anything else, leaving its Location, breaking, or being eliminated or captured.
 * - Opportunity Fire (A7.25): the designated Spotter of an Opportunity mortar is marked with the Bounding Fire counter (Q&A
 *   [K33] to A7.25, A12.14 & C9.3; no "?" is lost). At the end of the AFPh, an Opportunity mortar that did not fire, with no
 *   Spotter able to spot and no Known enemy unit in its own LOS within its range, makes a breakdown DR (C9.3).
 * - Hidden information (Q&A [K33] to C9.3): the opponent sees a designation only while he can see both the mortar and the
 *   Spotter; Spotting itself costs no "?" (A12.141, the Concealment Table's Case C).
 * Not here: vehicles with a mortar as MA (Q&A [K33] to C9.3; no such counter), Passengers (D6), Gunflash (E1.89), Bore
 * Sighting through a Spotter's LOS (C6.42).
 */

export const SPOTTERS_EXT = 'asl.spotters';
export const SPOTTER_DESIGNATED = 'asl.spotter.designated';
export const SPOTTER_LOST = 'asl.spotter.lost';
export const SPOTTER_DUE = 'asl.spotter.due';
export const SPOTTER_CLEARED = 'asl.spotter.cleared';
export const SPOTTER_SPOTTED = 'asl.spotter.spotted';
export const SPOTTER_ACQ_LOST = 'asl.spotter.acqLost';
export const SPOTTER_OPP = 'asl.spotter.opp';
export const SPOTTER_BREAKDOWN = 'asl.spotter.breakdown';

export interface SpotterRecord {
  mortar: PieceId;
  spotter: PieceId;
  side: SideId;
  /** The mortar's acquisition came from a Spotted shot (C9.31 EX). */
  acq?: true;
}
export interface SpotterLost {
  mortar: PieceId;
  side: SideId;
  /** The owner's MPh has begun since the loss: a new Spotter may be designated (C9.3). */
  due?: true;
}
export interface SpotterUse {
  spotter: PieceId;
  side: SideId;
  /** The Player Turn (`turn` + attacker) and fire phase (`firePhaseKey`) of the use. */
  playerTurn: string;
  phase: string;
  target: LocId;
  /** The Location of the mortars spotted for. */
  from: LocId;
}
export interface SpottersState {
  records: SpotterRecord[];
  lost?: SpotterLost[];
  uses?: SpotterUse[];
  /** Opportunity mortars that have not fired yet this AFPh (C9.3, A7.25). */
  opp?: PieceId[];
}

export type SpotterDesignateAction = Action & { type: 'spotter.designate'; mortar: PieceId; spotter: PieceId };
export interface SpotterDesignatedEvent {
  mortar: PieceId;
  spotter: PieceId;
  side: SideId;
  /** A Deploying Spotter's designation passed to its other HS (Q&A [K33] to A1.31 & C9.3). */
  deploy?: true;
}
export interface SpotterLostEvent {
  mortar: PieceId;
  spotter: PieceId;
  side: SideId;
  reason: 'eliminated' | 'broken' | 'captured';
}

const stateOf = (env: QueryEnv): SpottersState => (env.state.ext[SPOTTERS_EXT] as SpottersState | undefined) ?? { records: [] };
const playerTurnKey = (env: QueryEnv) => `${env.state.turn}${env.state.attacker}`;

/** The designated Spotter record of mortar `mortar`, or undefined. */
export const spotterRecordOf = (env: QueryEnv, mortar: PieceId): SpotterRecord | undefined => stateOf(env).records.find((r) => r.mortar === mortar);
/** The mortars `unit` is the designated Spotter of, by id. */
export const mortarsSpottedBy = (env: QueryEnv, unit: PieceId): PieceId[] =>
  stateOf(env)
    .records.filter((r) => r.spotter === unit)
    .map((r) => r.mortar)
    .sort();

/** Whether `p` is a mortar (a SW or a Gun, C9.1). */
export const isMortar = (env: QueryEnv, p: Piece | undefined): boolean => !!p && ordnanceOf(env, p)?.type === 'MTR' && !ordnanceOf(env, p)?.vehicle;

const onMap = (p: Piece | undefined): boolean => !!p && (p.loc.kind === 'hex' || p.loc.kind === 'held');
const hexDistance = (env: QueryEnv, a: LocId, b: LocId) => statics(env).map.distance(hexOfLoc(a), hexOfLoc(b));
/** Where a unit stands for Spotting: on the map, held, or a Passenger/Rider at its vehicle's Location (D6.61, D6.62). */
const unitLoc = (env: QueryEnv, p: Piece): LocId | null =>
  p.loc.kind === 'hex' || p.loc.kind === 'held' || (p.loc.kind === 'aboard' && p.loc.as !== 'crew' && env.state.pieces[p.loc.by]?.loc.kind === 'hex' && !!(mmc(env, p) || smc(env, p))) ? locOf(env.state, p) : null;

/**
 * When `side` may designate a Spotter now, or why not: its own PFPh (ASOP 2.22A) and DFPh (4.21D), Defensive First Fire
 * counting as the DFPh (Q&A [K33] to C9.3), and the start of its MPh before any stack moves (3.11A).
 */
function designationTime(env: QueryEnv, side: SideId): string | null {
  const { phase, attacker } = env.state;
  if (phase === 'PFPh' && side === attacker) return null;
  if (phase === 'DFPh' && side !== attacker) return null;
  if (phase === 'MPh' && side !== attacker && moveState(env)) return null;
  if (phase === 'MPh' && side === attacker && !moveState(env) && !anyMoved(env, side)) return null;
  return 'A Spotter is designated in your PFPh, your DFPh (or Defensive First Fire), or at the start of your MPh (ASLRB C9.3; ASOP 2.22A, 3.11A, 4.21D)';
}

const anyMoved = (env: QueryEnv, side: SideId) => Object.values(env.state.pieces).some((p) => p.side === side && p.tags[T.moved] !== undefined);

/** Why mortar `mortar` may not have a new Spotter now (C9.3), or null. */
export function mortarDesignationIllegal(env: QueryEnv, side: SideId, mortar: PieceId): string | null {
  const m = env.state.pieces[mortar];
  if (!m || !isMortar(env, m)) return 'Only a mortar has a Spotter (ASLRB C9.3)';
  if (m.side !== side) return 'Not your mortar';
  if (!onMap(m) || !hexOf(env.state, m)) return 'The mortar is not on the map';
  if (m.tags[T.dismantled]) return 'A dismantled mortar cannot fire (ASLRB A9.8)';
  const time = designationTime(env, side);
  if (time) return time;
  const rec = spotterRecordOf(env, mortar);
  if (rec) return `${mortar} already has a Spotter (${rec.spotter}): a new one only once it is eliminated, broken or captured (ASLRB C9.3)`;
  const lost = stateOf(env).lost?.find((l) => l.mortar === mortar);
  if (lost && !lost.due) return `${mortar} lost its Spotter: a new one is designated from the start of your next MPh (ASLRB C9.3)`;
  return null;
}

/** Why `unit` may not be designated Spotter of `mortar` by `side` now (C9.3), or null. */
export function designateIllegal(env: QueryEnv, side: SideId, mortar: PieceId, unit: PieceId): string | null {
  const why = mortarDesignationIllegal(env, side, mortar);
  if (why) return why;
  return spotterCandidateIllegal(env, side, mortar, unit);
}

/** Why `unit` could not be the Spotter of `mortar` (C9.3), whatever the time, or null. */
export function spotterCandidateIllegal(env: QueryEnv, side: SideId, mortar: PieceId, unit: PieceId): string | null {
  const m = env.state.pieces[mortar];
  const p = env.state.pieces[unit];
  if (!m || !p || p.side !== side) return 'Not your unit';
  if (!mmc(env, p) && !smc(env, p)) return 'A Spotter is a Personnel unit (ASLRB C9.3)';
  if (isPrisoner(p)) return 'A prisoner cannot be a Spotter';
  // A Passenger/Rider may Spot from its vehicle's Location unless it may not fire now: a BU armored halftrack's Passengers
  // may not "Spot/Observe for Indirect Fire" (D6.61, D6.62); C9.3 itself bars no PRC. A SMC crew is no Spotter.
  const at = unitLoc(env, p);
  const mAt = unitLoc(env, m);
  if (!at || !mAt) return 'A Spotter must be on the map';
  if (p.loc.kind === 'aboard') {
    const why = env.query('prc.fireRefusal', { unit, mode: env.state.phase === 'DFPh' ? 'final' : 'prep' }, null);
    if (why) return why;
  }
  if (!isGoodOrder(env, p)) return 'A Spotter must be in Good Order (ASLRB C9.3)';
  if (m.loc.kind === 'held' && m.loc.by === unit) return `${unit} possesses the mortar: its Spotter is another unit (ASLRB C9.3)`;
  if (hexDistance(env, at, mAt) > 1) return 'A Spotter is in the mortar\'s hex or an adjacent one (ASLRB C9.3)';
  const prisoners = prisonersOf(env, unit);
  if (prisoners.length && usNumber(env, p) < prisoners.reduce((n, x) => n + usNumber(env, x), 0)) return 'A Guard whose US# is less than its prisoners\' cannot spot (Q&A to ASLRB C1.2, C9.3)';
  const other = mortarsSpottedBy(env, unit).find((x) => {
    const xm = env.state.pieces[x];
    return x !== mortar && !!xm && hexOf(env.state, xm) !== hexOf(env.state, m);
  });
  if (other) return `${unit} spots for ${other}: a Spotter spots for the mortars of one hex (ASLRB C9.3)`;
  return null;
}

/** The units `side` may designate as Spotter of `mortar` now. */
export function spotterCandidates(env: QueryEnv, side: SideId, mortar: PieceId): PieceId[] {
  if (mortarDesignationIllegal(env, side, mortar)) return [];
  return Object.values(env.state.pieces)
    .filter((p) => p.side === side && (mmc(env, p) || smc(env, p)) && !spotterCandidateIllegal(env, side, mortar, p.id))
    .sort(byId)
    .map((p) => p.id);
}

/** The mortars of `side` on the map, by id. */
const mortarsOf = (env: QueryEnv, side: SideId): Piece[] =>
  Object.values(env.state.pieces)
    .filter((p) => p.side === side && isMortar(env, p) && onMap(p))
    .sort(byId);

/** This Player Turn's Spotting by `unit` (C9.31 EX): one target, mortars of one Location. */
const usesOf = (env: QueryEnv, unit: PieceId): SpotterUse[] => (stateOf(env).uses ?? []).filter((u) => u.spotter === unit && u.playerTurn === playerTurnKey(env));

/**
 * Why `unit` may not use a SW now for Spotting (C9.3: "the equivalent of using a SW"), or null. A unit that has already
 * spotted this phase spots again at no new cost (one use of the SW per phase). A marker earned this phase by its own fire
 * leaves the SW limits to decide (a squad may fire its own FP and spot, Q&A to C9.3).
 */
function spotterSwUseIllegal(env: QueryEnv, p: Piece, mode: FireMode): string | null {
  const marker = fireMarker(p);
  if (mode === 'prep' && marker === 'opp') return `${p.id} is marked for Opportunity Fire: it spots in the AFPh (ASLRB A7.25)`;
  if (mode === 'advancing' && marker === 'prep') return `${p.id} fired in the PFPh: it cannot spot in the AFPh (ASLRB A3.5)`;
  if (marker === 'final' && mode !== 'prep' && mode !== 'advancing') return `${p.id} is marked Final Fire`;
  if (mode === 'final' && marker === 'first') return `${p.id} is marked First Fire: it cannot spot in the DFPh (ASLRB A8.4)`;
  if (usesOf(env, p.id).some((u) => u.phase === firePhaseKey(env))) return null;
  const used = swUsedThisPhase(env, p) + (p.tags[T.mgHelped] ? 1 : 0);
  const kind = mmc(env, p)?.kind;
  if (kind === 'hs' || kind === 'crew' || smc(env, p)) {
    if (firedOwnFpThisPhase(env, p.id)) return `${p.id} fired its own FP this phase: spotting is the use of a SW (ASLRB C9.3)`;
    if (used > 0) return `${p.id} used a SW this phase: spotting is the use of a SW (ASLRB C9.3)`;
  } else if (kind === 'squad') {
    if (used >= 2) return 'A squad may use at most two SW per phase: spotting is the use of a SW (ASLRB C9.3, A7.351)';
    if (used === 1 && (firedOwnFpThisPhase(env, p.id) || p.tags[T.ownFpForfeit])) return 'A squad that fired its own FP may use only one SW: spotting is the use of a SW (ASLRB C9.3, A7.351)';
  }
  return null;
}

/**
 * Why `unit` may not spot for `mortar` now in `mode`, whatever the target (C9.3), or null: its designated Spotter, Good Order,
 * in the mortar's hex or an adjacent one, free to use a SW. The wheel greys a Spotted shot with it.
 */
export function spotterReadyIllegal(env: QueryEnv, mortar: PieceId, unit: PieceId, mode: FireMode): string | null {
  const m = env.state.pieces[mortar];
  if (!isMortar(env, m)) return 'Only a mortar uses Spotted Fire (ASLRB C9.3)';
  const rec = spotterRecordOf(env, mortar);
  if (!rec || rec.spotter !== unit) return `${unit} is not the Spotter of ${mortar} (ASLRB C9.3)`;
  const p = env.state.pieces[unit];
  const at = p && unitLoc(env, p);
  const mAt = m && unitLoc(env, m);
  if (!p || !at || !mAt) return `${unit} is not on the map`;
  if (!isGoodOrder(env, p)) return 'A Spotter must be in Good Order (ASLRB C9.3)';
  if (isTi(p)) return `${unit} is TI (ASLRB A4.8)`;
  if (hexDistance(env, at, mAt) > 1) return 'The Spotter must be in the mortar\'s hex or an adjacent one (ASLRB C9.3)';
  const busy = actionIllegal(env, [unit]);
  if (busy) return busy;
  const use = spotterSwUseIllegal(env, p, mode);
  if (use) return use;
  const prior = usesOf(env, unit);
  if (prior.some((u) => u.from !== mAt)) return `${unit} spotted for mortars in ${prior[0]!.from} this Player Turn: mortars of one Location only (ASLRB C9.31)`;
  return null;
}

/** Why `leader` may not direct a shot Spotted by `spotter` (Q&A [An96] to C9.3: not the Spotter, nor a leader in its Location), or null. */
export function spottedDirectorIllegal(env: QueryEnv, spotter: PieceId, leader: PieceId): string | null {
  if (leader === spotter) return 'The Spotter cannot direct the shot it spots (Q&A to ASLRB C9.3)';
  const d = env.state.pieces[leader];
  const p = env.state.pieces[spotter];
  if (d && p && unitLoc(env, d) === unitLoc(env, p)) return 'A leader in the Spotter\'s Location cannot direct a Spotted shot (Q&A to ASLRB C9.3)';
  return null;
}

/** Why `shot` may not be Spotted as declared (C9.3, C9.31, A7.212), or null. */
export function spottedShotIllegal(env: QueryEnv, shot: OrdnanceShot, mode: FireMode, side: SideId): string | null {
  const unit = shot.spotter!;
  const ready = spotterReadyIllegal(env, shot.weapon, unit, mode);
  if (ready) return ready;
  const p = env.state.pieces[unit]!;
  const at = unitLoc(env, p)!;
  const prior = usesOf(env, unit);
  if (prior.some((u) => u.target !== shot.target)) return `${unit} spotted at ${prior[0]!.target} this Player Turn: one target only (ASLRB C9.31)`;
  if (knownEnemyAt(env, at, side).length && shot.target !== at) return 'A Known enemy unit is in the Spotter\'s Location: it spots only there (ASLRB A7.212)';
  if (shot.intensive && isPinned(p)) return 'A pinned Spotter pins the mortar crew: no Intensive Fire (ASLRB C9.3, C5.6)';
  return shot.director !== undefined ? spottedDirectorIllegal(env, unit, shot.director) : null;
}

/** The Spotters that may spot for `weapon` (its designated one, if any). */
function spottersFor(env: QueryEnv, weapon: PieceId): PieceId[] {
  const rec = spotterRecordOf(env, weapon);
  return rec && env.state.pieces[rec.spotter] ? [rec.spotter] : [];
}

/** Whether the Spotter of `mortar` could spot for it now in `mode` (the AFPh breakdown check, C9.3). */
const canSpotNow = (env: QueryEnv, mortar: PieceId, mode: FireMode): boolean => {
  const rec = spotterRecordOf(env, mortar);
  return !!rec && !spotterReadyIllegal(env, mortar, rec.spotter, mode);
};

/** A Deploying Spotter squad's designation passes to its new HS `to` (Q&A [K33] to A1.31 & C9.3). */
export function passSpotter(ctx: Ctx, from: PieceId, to: PieceId) {
  for (const rec of stateOf(ctx).records.filter((x) => x.spotter === from)) ctx.emit(SPOTTER_DESIGNATED, { mortar: rec.mortar, spotter: to, side: rec.side, deploy: true } satisfies SpotterDesignatedEvent);
}

function emitLost(ctx: Ctx, rec: SpotterRecord, reason: SpotterLostEvent['reason']) {
  ctx.emit(SPOTTER_LOST, { mortar: rec.mortar, spotter: rec.spotter, side: rec.side, reason } satisfies SpotterLostEvent);
}

/** The mortar's acquisition from a Spotted shot is lost as if its Spotter had fired it (C9.31 EX, C6.5). */
function loseSpottedAcq(ctx: Ctx, rec: SpotterRecord, why: string) {
  if (!rec.acq) return;
  const m = ctx.state.pieces[rec.mortar];
  ctx.emit(SPOTTER_ACQ_LOST, { mortar: rec.mortar, spotter: rec.spotter, side: rec.side, why });
  if (m && m.tags[T2.acq] !== undefined) setTags(ctx, m.id, acqClearOf(m));
}

/** Records whose mortar is gone or captured are cleared; a Spotter eliminated, broken or captured is lost (C9.3). */
function review(ctx: Ctx) {
  const st = ctx.state.ext[SPOTTERS_EXT] as SpottersState | undefined;
  if (!st) return;
  for (const rec of [...st.records]) {
    const m = ctx.state.pieces[rec.mortar];
    if (!m || m.loc.kind === 'eliminated' || m.side !== rec.side) {
      ctx.emit(SPOTTER_CLEARED, { mortar: rec.mortar, side: rec.side, reason: 'mortar' });
      continue;
    }
    const p = ctx.state.pieces[rec.spotter];
    const reason: SpotterLostEvent['reason'] | null = !p || p.loc.kind === 'eliminated' ? 'eliminated' : isPrisoner(p) || p.side !== rec.side ? 'captured' : isBroken(p) ? 'broken' : null;
    if (reason) {
      loseSpottedAcq(ctx, rec, reason);
      emitLost(ctx, rec, reason);
    }
  }
  for (const l of [...(st.lost ?? [])]) {
    const m = ctx.state.pieces[l.mortar];
    if (!m || m.loc.kind === 'eliminated' || m.side !== l.side) ctx.emit(SPOTTER_CLEARED, { mortar: l.mortar, side: l.side, reason: 'mortar' });
  }
  for (const id of [...(st.opp ?? [])]) {
    const m = ctx.state.pieces[id];
    if (!m || m.loc.kind === 'eliminated') ctx.emit(SPOTTER_OPP, { fired: [id] });
  }
}

/** The breakdown DR of an Opportunity mortar unable to fire in the AFPh (C9.3): B# as for a shot; ≥ it malfunctions. */
function breakdownDr(ctx: Ctx, mortar: Piece) {
  const def = ordnanceOf(ctx, mortar)!;
  const user = mortar.loc.kind === 'held' ? mortar.loc.by : undefined;
  const printed = def.b ?? 12;
  const b = ctx.query('sw.breakdown', { sw: mortar.id, ...(user ? { user } : {}) }, printed) ?? printed;
  const roll = ctx.roll(`Breakdown DR of ${mortar.id} (Opportunity Fire, no Spotter or target)`);
  const removed = roll.total >= b && b < printed && roll.total >= printed;
  const malf = roll.total >= b && !removed;
  ctx.emit(SPOTTER_BREAKDOWN, { mortar: mortar.id, side: mortar.side, dr: roll.dice, b, result: removed ? 'removed' : malf ? 'malf' : 'none' });
  if (malf) {
    setTags(ctx, mortar.id, { [T.malf]: true });
    ctx.emit('sk2.gun.malf', { gun: mortar.id, dr: roll.total, removed: false });
  } else if (removed) {
    ctx.emit('sk2.gun.malf', { gun: mortar.id, dr: roll.total, removed: true });
    ctx.emit('piece.eliminated', { id: mortar.id, reason: 'Gun removed (breakdown)' });
  }
}

/** Whether a Known enemy unit is in `mortar`'s own LOS within its range (C9.3). */
function targetInOwnLos(env: QueryEnv, mortar: Piece): boolean {
  const def = ordnanceOf(env, mortar)!;
  const at = unitLoc(env, mortar);
  if (!at) return false;
  return knownEnemyUnits(env, mortar.side).some((e) => {
    const to = unitLoc(env, e);
    if (!to) return false;
    const r = hexDistance(env, at, to);
    if (def.minRange !== undefined && r < def.minRange) return false;
    if (def.maxRange !== undefined && r > def.maxRange) return false;
    return hasLos(env, at, to);
  });
}

type ShotPayload = { weapon: PieceId; firer: PieceId; spotter?: PieceId; mode?: FireMode; target: LocId; outcome?: string };

/** One shown record, or null: the opponent sees it only while he sees the mortar and the Spotter (Q&A [K33] to C9.3). */
function shown(env: QueryEnv, mortar: PieceId, spotter: PieceId, side: SideId, viewer: SideId | null): boolean {
  if (viewer === side) return true;
  const m = env.state.pieces[mortar];
  const p = env.state.pieces[spotter];
  return !!m && !!p && isVisibleTo(env, m, viewer) && isVisibleTo(env, p, viewer);
}

export const aslSpottersModule: RuleModule = {
  id: 'asl.spotters',
  ref: 'ASLRB C9.3, C9.31, A7.212, A7.25, C6.5',
  summary: 'Mortar Spotters: designation, Spotted Fire from the Spotter\'s LOS at +2 and one less ROF, loss and replacement.',
  requires: ['sk1.firePhases', 'asl.opportunityFire'],
  install(r) {
    const write = (d: { ext: Record<string, unknown> }, f: (st: SpottersState) => SpottersState) => {
      const st = f((d.ext[SPOTTERS_EXT] as SpottersState | undefined) ?? { records: [] });
      if (st.lost && !st.lost.length) delete st.lost;
      if (st.uses && !st.uses.length) delete st.uses;
      if (st.opp && !st.opp.length) delete st.opp;
      if (st.records.length || st.lost || st.uses || st.opp) d.ext[SPOTTERS_EXT] = st;
      else delete d.ext[SPOTTERS_EXT];
    };
    r.event<SpotterDesignatedEvent>({
      type: SPOTTER_DESIGNATED,
      apply(d, p) {
        write(d, (st) => ({
          ...st,
          records: [...st.records.filter((x) => x.mortar !== p.mortar), { mortar: p.mortar, spotter: p.spotter, side: p.side }].sort((a, b) => (a.mortar < b.mortar ? -1 : 1)),
          lost: (st.lost ?? []).filter((l) => l.mortar !== p.mortar),
        }));
      },
    });
    r.event<SpotterLostEvent>({
      type: SPOTTER_LOST,
      apply(d, p) {
        write(d, (st) => ({ ...st, records: st.records.filter((x) => x.mortar !== p.mortar), lost: [...(st.lost ?? []).filter((l) => l.mortar !== p.mortar), { mortar: p.mortar, side: p.side }] }));
      },
    });
    r.event<{ side: SideId; mortars: PieceId[] }>({
      type: SPOTTER_DUE,
      apply(d, p) {
        write(d, (st) => ({ ...st, lost: (st.lost ?? []).map((l) => (p.mortars.includes(l.mortar) ? { ...l, due: true as const } : l)) }));
      },
    });
    r.event<{ mortar: PieceId; side: SideId; reason: string }>({
      type: SPOTTER_CLEARED,
      apply(d, p) {
        write(d, (st) => ({ ...st, records: st.records.filter((x) => x.mortar !== p.mortar), lost: (st.lost ?? []).filter((l) => l.mortar !== p.mortar) }));
      },
    });
    r.event<{ spotter: PieceId; mortar: PieceId; side: SideId; target: LocId; from: LocId; playerTurn: string; phase: string; acq?: boolean }>({
      type: SPOTTER_SPOTTED,
      apply(d, p) {
        write(d, (st) => {
          const uses = (st.uses ?? []).filter((u) => u.playerTurn === p.playerTurn);
          const dup = uses.some((u) => u.spotter === p.spotter && u.phase === p.phase && u.target === p.target && u.from === p.from);
          return {
            ...st,
            records: p.acq === undefined ? st.records : st.records.map((x) => (x.mortar === p.mortar ? (p.acq ? { ...x, acq: true as const } : { mortar: x.mortar, spotter: x.spotter, side: x.side }) : x)),
            uses: dup ? uses : [...uses, { spotter: p.spotter, side: p.side, playerTurn: p.playerTurn, phase: p.phase, target: p.target, from: p.from }],
          };
        });
      },
    });
    r.event<{ mortar: PieceId; spotter?: PieceId; side: SideId; why: string; unspotted?: true }>({
      type: SPOTTER_ACQ_LOST,
      apply(d, p) {
        write(d, (st) => ({ ...st, records: st.records.map((x) => (x.mortar === p.mortar ? { mortar: x.mortar, spotter: x.spotter, side: x.side } : x)) }));
      },
    });
    r.event<{ designated?: PieceId[]; fired?: PieceId[]; reset?: true }>({
      type: SPOTTER_OPP,
      apply(d, p) {
        write(d, (st) => ({ ...st, opp: p.reset ? [] : [...new Set([...(st.opp ?? []), ...(p.designated ?? [])])].filter((x) => !(p.fired ?? []).includes(x)).sort() }));
      },
    });
    r.event<{ playerTurn: string }>({
      type: 'asl.spotter.turn',
      apply(d, p) {
        write(d, (st) => ({ ...st, uses: (st.uses ?? []).filter((u) => u.playerTurn === p.playerTurn) }));
      },
    });
    r.event<{ mortar: PieceId; side: SideId; dr: number[]; b: number; result: 'none' | 'malf' | 'removed' }>({ type: SPOTTER_BREAKDOWN, apply() {} });

    // ---------------------------------------------------------------- designation
    r.action<SpotterDesignateAction>({
      type: 'spotter.designate',
      decisionKinds: [PHASE_DECISION, FIRST_FIRE],
      legal(env, d) {
        const out: SpotterDesignateAction[] = [];
        for (const m of mortarsOf(env, d.owner)) for (const u of spotterCandidates(env, d.owner, m.id)) out.push({ type: 'spotter.designate', mortar: m.id, spotter: u } as SpotterDesignateAction);
        return out;
      },
      validate(env, a, d) {
        if (d.kind === FIRST_FIRE && env.state.phase !== 'MPh') return 'Not now';
        return designateIllegal(env, a.side, a.mortar, a.spotter);
      },
      resolve(ctx, a) {
        // Designating costs no "?" (A12.141 lists no such activity; Q&A [K33] to A7.25, A12.14 & C9.3).
        ctx.emit(SPOTTER_DESIGNATED, { mortar: a.mortar, spotter: a.spotter, side: a.side } satisfies SpotterDesignatedEvent);
      },
    });

    // ---------------------------------------------------------------- Spotted Fire
    r.contribute({ id: 'asl.spotters.list', query: 'ordnance.spotters', ref: 'ASLRB C9.3', apply: (v, { weapon }, env) => (v.length ? v : spottersFor(env, weapon)) });
    r.contribute({ id: 'asl.spotters.illegal', query: 'ordnance.spotterIllegal', ref: 'ASLRB C9.3, C9.31, A7.212', apply: (_v, { shot, mode, side }, env) => spottedShotIllegal(env, shot, mode, side) });
    r.contribute({
      id: 'asl.th.spotted',
      query: 'ordnance.thDrm',
      ref: 'ASLRB C9.31',
      label: '+2 Spotted Fire',
      when: (sc) => sc.shot.spotter !== undefined,
      apply: (v) => v + 2,
    });
    // C5 chart Case D: "Pinned Firer/Spotter" +2, once (the crew's own pin already counts it).
    r.contribute({
      id: 'asl.th.spotterPinned',
      query: 'ordnance.thDrm',
      ref: 'ASLRB C9.3, C5 Case D',
      label: '+2 pinned Spotter',
      when: (sc, env) => {
        const p = sc.shot.spotter !== undefined ? env.state.pieces[sc.shot.spotter] : undefined;
        return !!p && isPinned(p) && !isPinned(env.state.pieces[sc.firer]!);
      },
      apply: (v) => v + 2,
    });
    // C9.31: Spotted Fire lowers the Multiple ROF by one; a pinned Spotter leaves none (C5 Case D "Multiple ROF NA").
    r.contribute({
      id: 'asl.spotters.rof',
      query: 'ordnance.rof',
      layer: 50,
      ref: 'ASLRB C9.31, C5 Case D',
      when: (sc) => sc.shot.spotter !== undefined,
      apply: (v, sc, env) => (isPinned(env.state.pieces[sc.shot.spotter!]!) ? 0 : Math.max(0, v - 1)),
    });

    // The shot is the Spotter's use of a SW this phase (C9.3), and its acquisition the Spotter's (C9.31 EX).
    for (const event of ['sk2.ordnance.shot', 'sk2.ordnance.noLos'])
      r.on<ShotPayload>({
        id: `asl.spotters.${event}`,
        event,
        handler(ctx, ev) {
          const { weapon, firer, spotter, target } = ev.payload;
          if (stateOf(ctx).opp?.includes(weapon)) ctx.emit(SPOTTER_OPP, { fired: [weapon] });
          // The Spotter firing any weapon of its own loses the acquisition it spotted for (C6.5, C9.31 EX).
          for (const rec of stateOf(ctx).records) if (rec.spotter === firer && rec.mortar !== weapon) loseSpottedAcq(ctx, rec, 'fired');
          const rec = spotterRecordOf(ctx, weapon);
          if (!rec) return;
          const shot = event === 'sk2.ordnance.shot';
          if (spotter === undefined) {
            if (shot && rec.acq) ctx.emit(SPOTTER_ACQ_LOST, { mortar: weapon, side: rec.side, why: 'unspotted', unspotted: true });
            return;
          }
          const p = ctx.state.pieces[spotter];
          const m = ctx.state.pieces[weapon];
          const from = m && unitLoc(ctx, m);
          if (!p || !from) return;
          const phase = firePhaseKey(ctx);
          const first = !usesOf(ctx, spotter).some((u) => u.phase === phase);
          if (first) {
            const used = swUsedThisPhase(ctx, p) + 1;
            const kind = mmc(ctx, p)?.kind;
            setTags(ctx, spotter, {
              [T.firedSw]: true,
              [T.firedSwAs]: ctx.state.phase === 'PFPh' ? 'prep' : 'first',
              [T.swDestroyed]: ((p.tags[T.swDestroyed] as number | undefined) ?? 0) + 1,
              ...(((kind === 'hs' || kind === 'crew' || smc(ctx, p)) && used >= 1) || (kind === 'squad' && used >= 2) ? { [T.ownFpForfeit]: true } : {}),
            });
          }
          // The acquisition this shot may gain (`sk2.acquired` follows the shot event) is the Spotter's (C9.31 EX).
          ctx.emit(SPOTTER_SPOTTED, { spotter, mortar: weapon, side: rec.side, target, from, playerTurn: playerTurnKey(ctx), phase, ...(shot ? { acq: true } : {}) });
        },
      });
    // C6.5 as if the Spotter had fired the mortar: its fire, its leaving its Location (C9.31 EX).
    r.on<{ attack: { parts: PieceId[] } }>({
      id: 'asl.spotters.fired',
      event: 'sk1.fire.attack',
      handler(ctx, ev) {
        const st = ctx.state.ext[SPOTTERS_EXT] as SpottersState | undefined;
        if (!st?.records.some((x) => x.acq)) return;
        const firers = new Set(ev.payload.attack.parts.flatMap((id) => {
          const w = ctx.state.pieces[id];
          return w?.loc.kind === 'held' ? [id, w.loc.by] : [id];
        }));
        for (const rec of st.records) if (firers.has(rec.spotter)) loseSpottedAcq(ctx, rec, 'fired');
      },
    });
    r.on<{ id: PieceId; loc: { kind: string } }>({
      id: 'asl.spotters.moved',
      event: 'piece.moved',
      handler(ctx, ev) {
        const st = ctx.state.ext[SPOTTERS_EXT] as SpottersState | undefined;
        if (!st) return;
        for (const rec of st.records) if (rec.spotter === ev.payload.id) loseSpottedAcq(ctx, rec, 'moved');
        review(ctx);
      },
    });
    for (const event of ['piece.tagged', 'piece.eliminated'])
      r.on({
        id: `asl.spotters.review.${event}`,
        event,
        handler(ctx) {
          review(ctx);
        },
      });

    // ---------------------------------------------------------------- timing
    r.on<{ phase: string; attacker: SideId }>({
      id: 'asl.spotters.phaseStarted',
      event: 'turn.phaseStarted',
      handler(ctx, ev) {
        const st = ctx.state.ext[SPOTTERS_EXT] as SpottersState | undefined;
        if (!st) return;
        // The start of the owner's MPh following the loss (C9.3; ASOP 3.11A).
        if (ev.payload.phase === 'MPh') {
          const mortars = (st.lost ?? []).filter((l) => l.side === ev.payload.attacker && !l.due).map((l) => l.mortar);
          if (mortars.length) ctx.emit(SPOTTER_DUE, { side: ev.payload.attacker, mortars });
        }
        if (ev.payload.phase === 'RPh' && st.uses?.length) ctx.emit('asl.spotter.turn', { playerTurn: playerTurnKey(ctx) });
      },
    });

    // ---------------------------------------------------------------- Opportunity Fire (A7.25, C9.3)
    r.on<OppEvent>({
      id: 'asl.spotters.opp',
      event: OPP_EVENT,
      handler(ctx, ev) {
        const mortars = ev.payload.weapons.filter((w) => isMortar(ctx, ctx.state.pieces[w]));
        if (!mortars.length) return;
        ctx.emit(SPOTTER_OPP, { designated: mortars });
        for (const w of mortars) {
          const rec = spotterRecordOf(ctx, w);
          const p = rec && ctx.state.pieces[rec.spotter];
          if (p && !fireMarker(p) && isGoodOrder(ctx, p)) setTags(ctx, p.id, { [T.fire]: 'opp' });
        }
      },
    });
    r.on<{ phase: string }>({
      id: 'asl.spotters.oppBreakdown',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'AFPh') return;
        const left = stateOf(ctx).opp ?? [];
        if (!left.length) return;
        ctx.emit(SPOTTER_OPP, { reset: true });
        for (const id of left) {
          const m = ctx.state.pieces[id];
          if (!m || !onMap(m) || m.tags[T.malf]) continue;
          if (canSpotNow(ctx, id, 'advancing') || targetInOwnLos(ctx, m)) continue;
          breakdownDr(ctx, m);
        }
      },
    });

    // ---------------------------------------------------------------- hidden information (Q&A [K33] to C9.3)
    r.redact({
      id: 'asl.spotters.redact',
      ext: SPOTTERS_EXT,
      redactExt(slice, viewer, env) {
        const st = slice as SpottersState;
        const records = st.records.filter((x) => shown(env, x.mortar, x.spotter, x.side, viewer));
        const lost = (st.lost ?? []).filter((l) => l.side === viewer);
        const uses = (st.uses ?? []).filter((u) => u.side === viewer);
        const opp = (st.opp ?? []).filter((id) => env.state.pieces[id]?.side === viewer);
        if (!records.length && !lost.length && !uses.length && !opp.length) return undefined;
        return { records, ...(lost.length ? { lost } : {}), ...(uses.length ? { uses } : {}), ...(opp.length ? { opp } : {}) };
      },
      events: [SPOTTER_DESIGNATED, SPOTTER_LOST, SPOTTER_DUE, SPOTTER_CLEARED, SPOTTER_SPOTTED, SPOTTER_ACQ_LOST, SPOTTER_OPP, 'asl.spotter.turn'],
      redactEvent(ev: GameEvent, viewer, env) {
        const p = ev.payload as { side?: SideId; mortar?: PieceId; spotter?: PieceId; designated?: PieceId[]; fired?: PieceId[] };
        if (ev.type === SPOTTER_DESIGNATED || ev.type === SPOTTER_LOST) return shown(env, p.mortar!, p.spotter!, p.side!, viewer) ? ev : null;
        if (ev.type === SPOTTER_OPP) {
          const own = (ids?: PieceId[]) => ids?.some((id) => env.state.pieces[id]?.side === viewer);
          return own(p.designated) || own(p.fired) ? ev : null;
        }
        if (ev.type === 'asl.spotter.turn') return ev;
        return p.side === viewer ? ev : null;
      },
    });
  },
};
