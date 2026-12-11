import type { Action, Ctx, Decision, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, defOf, isPersonnelDef, otherSide, personnelAt, statics, swHeldBy } from '../common/pieces';
import { hexOfLoc, locOf, locationAt, type LocId } from '../common/location';
import { PHASE_DECISION } from '../common/turn';
import { isVisibleTo } from '../sk1/known';
import { MOVE_FINISH, MOVE_SPENT, moveInternals, type MoveFinishFn, type MoveSpentFn, type MoveState } from '../sk1/movement';
import { moveLoc, moveState } from '../sk1/moveState';
import { SETUP_DECISION } from '../sk1/scenario';
import { DEPLOYED_FROM } from '../sk1/setupDeploy';
import { T, dcUserXPenalty, isBroken, isPinned, mmc, pieceOf, setTags, smc, sw } from '../sk1/status';
import { ftDcUsedIllegal } from '../sk1/movement';
import { T2 } from '../sk2/status';
import { fortLocationsKnownTo } from './fortifications';
import { isHeroDef } from './heatOfBattle';
import { isPrisoner, isUnarmedDef, usNumber } from './prisoners';

/*
 * The Set DC (ASLRB A23.7, A23.72): Setting one in play, the `set-dc` special rule that Sets them before play, and the record
 * every Set DC keeps until it is gone. Full ASL only: the Starter Kit only Places a DC (SK1/SK4 4.3).
 *
 * "A DC which is neither Placed nor Thrown is considered a Set DC ... one which has been Set prior to play by SSR, or which
 * was Set and declared during play by an Infantry unit which spent all of its MF (using Hazardous Movement) to Set the DC in
 * its Location during its MPh and made a dr ≤ its US# (subject to leadership drm by any leader assisting the unit to Set the
 * DC) without being pinned or broken" (A23.7).
 *
 * Setting in play (`move.setDc`):
 * - By the ATTACKER in his MPh, before the unit moves (all of its MF, in the Location it begins the MPh in): an Infantry unit
 *   possessing the DC that may start a move (Good Order, unpinned, not TI, not moved, not fired: `move.cannotStart`), not
 *   having used a FT or DC this Player Turn (A22.3), not berserk (A15.431: "DC can only be Thrown—not Placed or Set"), not on
 *   top of Wire (B26.45). A prisoner or an Unarmed unit holds no DC. Inside a pillbox it is Set in the pillbox Location, so
 *   B30.31's "only by a unit in its hex or Location" holds by construction (it is always the setter's own Location).
 * - The unit spends its whole MF allotment there as Hazardous Movement (A4.62: -2 to attacks on it, no FFNAM or FFMO;
 *   never Assault Movement, A4.61): the DEFENDER may First Fire at it on that expenditure, as many times per firer as MF
 *   spent there (A8.1, A8.3), and any Residual FP there attacks it. The penalty lasts only while it is so engaged, in that
 *   MPh (Q&A [K33] to A4.62, A23.7 ...).
 * - A leader in its Location may assist: his leadership modifier is the dr's drm (A23.7; a hero is no leader, A15.2). He
 *   takes part in the act, as a leader taking part in a Clearance attempt does (B24.7), so he spends all of his MF there
 *   too under Hazardous Movement; a pinned leader aids no dr (A7.831), a broken or eliminated one is gone.
 * - The dr ≤ US# (A1.6: SMC 1, HS/crew 2, squad 3), made once the Defensive First Fire on that expenditure is over (as a
 *   Placement becomes operable then, A23.3): a setter pinned, broken or eliminated before then has not Set it, and the DC
 *   stays with it (or in the Location, eliminated). Pass or fail, the attempt was the setter's one FT/DC of the Player Turn
 *   (A22.3). On a pass the DC is a Set DC in that Location: unpossessed, never Recovered (A23.72), "Set and declared", so
 *   open to both sides.
 * - The "?": Setting is Non-Assault Movement (Concealment Table Case A, answered on the DEFENDER's First Fire as any
 *   expenditure) and an action of its own (Case C, at the declaration). A setter that keeps its "?" rolls its dr in secret:
 *   its result shows (the Set DC is placed or not), its need (which tells its US#) does not.
 *
 * The record (`SET_DC_EXT`): each Set DC's Location, owner, the Player Turn it was Set (none for one Set before play: every
 * Player Turn is then subsequent), its X# (A23.2: the captured and non-elite penalties of the setter, or of the designated
 * detonator of one Set by SSR; Q&A [K33-ML] to A23.2 & A23.7), whether it is hidden, and its detonator. The DC piece is
 * tagged `dcSet` (its Set side up). The detonator is the setter, never an assisting leader (Q&A [An92] to A23.7); after a
 * Reduction it is still that unit (the HS keeps the squad's piece); after a Deploy the owner records which HS keeps it
 * ("record on side record the ID of one of the HS", Q&A [An92]); the ability is never transferred or recovered (Q&A [Kiri
 * Naiman] to A23.7), so a Recombination ends it (the squad formed is not "that unit") and it is gone with its unit.
 *
 * Hidden information. A Set DC Set in play is public: the act, the counter, and the setter. Which unit is the detonator is
 * the side's record: never in another seat's view (the detonator of an open special-rule Set DC, the HS that kept it). A
 * special-rule Set DC set up hidden is seen by its owner only, until Searching or its detonation reveals it (A23.72): it is
 * no Fortification, so A12.33's reveal by LOS does not apply. Nothing the other side may do depends on it: a hidden Set DC
 * is no weapon it could try to Recover.
 *
 * Detonation (A23.7, A23.71; `asl/dcDetonate.ts`) and the removals of A23.72 (malfunction, Clearance in `asl/clearance.ts`,
 * Searching in `asl/search.ts`, Random SW Destruction) build on the record: `setDcRecords`, `setDcDetonator`, `revealSetDc`,
 * `removeSetDc`.
 */

declare module '@asl/engine' {
  interface QueryCatalog {
    /**
     * Why `setter` may not Set a DC in Location `loc`, beyond the base rules of `move.setDc`, or null: full ASL's berserk unit
     * (A15.431) and the unit on top of Wire (B26.45).
     */
    'dc.setIllegal': { ctx: { setter: PieceId; loc: LocId }; value: string | null };
  }
}

/** The DC's tag while it is a Set DC (its Set side up; never possessed, never Recovered, ASLRB A23.72). */
export const DC_SET = 'dcSet';
/**
 * The DC's tag while it is a hidden Set DC not yet revealed (A23.72): seen by its owner alone, from its Setting before play
 * until its reveal, and after its removal too (one taken off unrevealed tells the other side nothing).
 */
export const DC_SET_HIDDEN = 'dcSetHidden';
export const SET_DC_EXT = 'asl.setDc';
export const SET_DC_MODULE = 'set-dc';

export interface SetDcRecord {
  dc: PieceId;
  loc: LocId;
  side: SideId;
  /** The unit that may detonate it (A23.7); absent once the ability is gone, and in another seat's view. */
  detonator?: PieceId;
  /** The two HS of a Deployed detonator while the owner has yet to record which keeps the ability (Q&A [An92] to A23.7). */
  choose?: [PieceId, PieceId];
  /** The Player Turn it was Set in (detonation is in a subsequent one); null when Set before play by special rule. */
  setIn: { turn: number; attacker: SideId } | null;
  /** The X# its detonation malfunctions on (A23.7, A23.2); absent in another seat's view. */
  x?: number;
  /** Set up hidden by special rule (A23.72, A12.3). */
  hidden: boolean;
  /** A hidden one revealed (Searching or detonation, A23.72). */
  revealed?: true;
  /**
   * Where a hidden one stood before it was Set (held by a unit still to set up, or in the setup pool): the other seats see it
   * there until the setup decision it was Set in is over, so its Setting shows them nothing apart from the rest of that
   * setup (A23.72, A12.3). The owner's record alone.
   */
  was?: Piece['loc'];
}
export interface SetDcState {
  records: SetDcRecord[];
  /** Hidden Set DC taken off unrevealed (A23.72): their pieces stay their owner's alone, so the removal tells nothing. */
  gone?: { dc: PieceId; side: SideId }[];
}

export interface SetDcParams {
  side: SideId;
  /** How many of the side's DC it may Set before play. */
  count: number;
  /** Whether they may set up hidden (A12.3, A23.72). */
  hidden?: boolean;
  /** Where they may go: the side's setup area (default), or these hexes. */
  within?: HexId[];
  /** The card's name for the rule, e.g. 'SSR 4'. */
  rule?: string;
}

/** One special-rule Set DC as placed: the DC, its Location, hidden or open, and the designated detonator. */
export interface SetDcPlacement {
  dc: PieceId;
  loc: LocId;
  hidden?: boolean;
  detonator: PieceId;
}

export type SetDcAction = Action & { type: 'move.setDc'; dc: PieceId; setter: PieceId; leader?: PieceId };
export type SetDcPlaceAction = Action & { type: 'dcSet.place'; placements: SetDcPlacement[] };
export type SetDcKeepAction = Action & { type: 'dcSet.keep'; dc: PieceId; unit: PieceId };

/** The act of Setting, declared (A23.7): before the Defensive First Fire on it. */
export const DC_SET_EVENT = 'asl.dc.set';
export interface DcSetEvent {
  dc: PieceId;
  setter: PieceId;
  leader?: PieceId;
  loc: LocId;
  /** The MF spent there (all of the setter's, and the leader's). */
  mf: number;
}
/** The Set dr, or why none was made (the setter pinned, broken or eliminated first). */
export const DC_SET_DR_EVENT = 'asl.dc.setDr';
export interface DcSetDrEvent {
  dc: PieceId;
  setter: PieceId;
  leader?: PieceId;
  loc: LocId;
  /** The dr, its leadership drm and the US# it must not exceed; absent when no dr was made, or in the view of a seat the setter is hidden from. */
  dr?: number;
  drm?: number;
  us?: number;
  set: boolean;
  /** Why no dr was made. */
  why?: 'pinned' | 'broken' | 'eliminated';
}
/** Set DC added to the record (a pass in play, or the special rule's placement). */
export const DC_SET_PLACED_EVENT = 'asl.dc.setPlaced';
export interface DcSetPlacedEvent {
  side: SideId;
  records: SetDcRecord[];
  /** The special rule's placement before play. */
  ssr?: true;
}
/** A Set DC gone (detonated, malfunctioned, cleared, destroyed, eliminated with its Location). */
export const DC_SET_REMOVED_EVENT = 'asl.dc.setRemoved';
export interface DcSetRemovedEvent {
  dc: PieceId;
  loc: LocId;
  side: SideId;
  reason: string;
  /** Still hidden from the other side: it learns nothing. */
  hidden?: true;
}
/** A hidden Set DC revealed (A23.72). */
export const DC_SET_REVEALED_EVENT = 'asl.dc.setRevealed';
/** The owner's record of who may detonate changed (a Deploy, the HS recorded, the ability lost): the owner's alone. */
export const DC_DETONATOR_EVENT = 'asl.dc.detonator';
export interface DcDetonatorEvent {
  dc: PieceId;
  side: SideId;
  detonator: PieceId | null;
  choose?: [PieceId, PieceId];
  reason: 'deployed' | 'recorded' | 'recombined';
}

// ---------------------------------------------------------------- the record

const stateOf = (env: QueryEnv): SetDcState => (env.state.ext[SET_DC_EXT] as SetDcState | undefined) ?? { records: [] };
/** Every Set DC record (the owner's view of his own). */
export const setDcRecords = (env: QueryEnv): SetDcRecord[] => stateOf(env).records;
export const setDcRecordOf = (env: QueryEnv, dc: PieceId): SetDcRecord | null => setDcRecords(env).find((r) => r.dc === dc) ?? null;
/** The Set DC in a Location, as `viewer` may know them (a hidden one only its owner). */
export const setDcsAt = (env: QueryEnv, loc: LocId, viewer: SideId | null): SetDcRecord[] => setDcRecords(env).filter((r) => r.loc === loc && !!shownRecord(r, viewer));
/** Whether a piece is a Set DC (A23.7). */
export const isSetDc = (p: Piece | undefined): boolean => !!p && p.tags[DC_SET] === true;

/** A record as `viewer` may see it: its owner everything; anyone else an open (or revealed) one without its detonator or X#. */
/** A hidden Set DC placed in a setup decision of its owner's that is still open (A23.72, A12.3). */
function settingUp(env: QueryEnv, rec: SetDcRecord | null | undefined): boolean {
  if (!rec || rec.setIn || !rec.hidden || rec.revealed || !rec.was) return false;
  const d = env.state.decisions[env.state.decisions.length - 1];
  return d?.kind === SETUP_DECISION && d.owner === rec.side;
}

export function shownRecord(r: SetDcRecord, viewer: SideId | null): SetDcRecord | null {
  if (viewer === r.side) return r;
  if (r.hidden && !r.revealed) return null;
  return { dc: r.dc, loc: r.loc, side: r.side, setIn: r.setIn, hidden: r.hidden, ...(r.revealed ? { revealed: true as const } : {}) };
}

/**
 * The unit that may detonate a Set DC now, or null: none recorded (the ability lost), a Deploy whose HS the owner has yet to
 * record, or the unit gone from the map (eliminated, or folded into a Recombination).
 */
export function setDcDetonator(env: QueryEnv, r: SetDcRecord): PieceId | null {
  if (!r.detonator || r.choose) return null;
  const p = env.state.pieces[r.detonator];
  return p && p.loc.kind !== 'eliminated' && p.side === r.side ? r.detonator : null;
}

/** Whether a Set DC was Set in the Player Turn now being played (A23.7: detonation is "in a subsequent Player Turn"). */
export const setThisPlayerTurn = (env: QueryEnv, r: SetDcRecord): boolean => !!r.setIn && r.setIn.turn === env.state.turn && r.setIn.attacker === env.state.attacker;

/** Take a Set DC off: its record and the piece (eliminated: it is never Recovered, A23.72). */
export function removeSetDc(ctx: Ctx, dc: PieceId, reason: string) {
  const r = setDcRecordOf(ctx, dc);
  if (!r) return;
  ctx.emit(DC_SET_REMOVED_EVENT, { dc, loc: r.loc, side: r.side, reason, ...(r.hidden && !r.revealed ? { hidden: true as const } : {}) } satisfies DcSetRemovedEvent);
  const p = ctx.state.pieces[dc];
  if (p && p.loc.kind !== 'eliminated') ctx.emit('piece.eliminated', { id: dc, reason });
}

/** Reveal a hidden Set DC to the other side (A23.72: by Searching or its detonation). */
export function revealSetDc(ctx: Ctx, dc: PieceId, reason: 'search' | 'detonation') {
  const r = setDcRecordOf(ctx, dc);
  if (!r || !r.hidden || r.revealed) return;
  ctx.emit(DC_SET_REVEALED_EVENT, { record: { ...r, revealed: true }, reason });
  setTags(ctx, dc, { [DC_SET_HIDDEN]: null });
}

// ---------------------------------------------------------------- who may Set, and with what need

/** The X# of a DC used by `user` (A23.2, A23.7): the counter's (less a captured one's penalty) less a non-elite or SMC user's. */
export function setDcX(env: QueryEnv, dc: PieceId, user: PieceId): number {
  const base = env.query('sw.breakdown', { sw: dc, user }, 12) ?? 12;
  return base - dcUserXPenalty(env, dc, user);
}

const isLeader = (env: QueryEnv, p: Piece) => !!smc(env, p) && defOf(env, p).kind === 'leader' && !isHeroDef(env, p);
const isInfantry = (env: QueryEnv, p: Piece) => !!(mmc(env, p) || smc(env, p));

/** The drm an assisting leader gives the Set dr (A23.7): his leadership modifier for that unit. */
export const setDcLeaderDrm = (env: QueryEnv, leader: PieceId, setter: PieceId): number =>
  env.query('unit.leadership', { unit: leader, for: setter }, smc(env, pieceOf(env, leader))?.leadership ?? 0);

/** The Set dr's need (A23.7): its US#, the leader's drm, and the highest dr that passes (0 or less: it cannot). */
export function setDcNeed(env: QueryEnv, setter: PieceId, leader?: PieceId): { us: number; drm: number; need: number } {
  const us = usNumber(env, pieceOf(env, setter));
  const drm = leader ? setDcLeaderDrm(env, leader, setter) : 0;
  return { us, drm, need: us - drm };
}

/** Why `setter` may not Set `dc` now (A23.7, A22.3, A15.431, B26.45), with `leader` assisting; null when it may. */
export function setDcIllegal(env: QueryEnv, side: SideId, a: { dc: PieceId; setter: PieceId; leader?: PieceId }): string | null {
  if (env.state.phase !== 'MPh' || env.state.attacker !== side) return 'A DC is Set by the ATTACKER in his MPh (ASLRB A23.7)';
  const p = env.state.pieces[a.setter];
  if (!p || p.side !== side) return `${a.setter} is not yours`;
  if (p.loc.kind !== 'hex') return `${a.setter} is not on the map`;
  if (!isInfantry(env, p) || isPrisoner(p) || isUnarmedDef(env, p)) return `${a.setter} is not Infantry able to use a DC (ASLRB A23.7)`;
  const w = env.state.pieces[a.dc];
  if (!w || w.loc.kind !== 'held' || w.loc.by !== a.setter || sw(env, w)?.type !== 'DC') return `${a.setter} possesses no such DC`;
  if (moveState(env)) return 'A DC is Set before the unit moves, with all of its MF in the Location it starts in: finish the moving stack first (ASLRB A23.7)';
  const units = [a.setter, ...(a.leader ? [a.leader] : [])];
  if (a.leader !== undefined) {
    const l = env.state.pieces[a.leader];
    if (!l || l.side !== side || a.leader === a.setter) return `${a.leader} is not a leader of yours who could assist`;
    if (!isLeader(env, l)) return isHeroDef(env, l) ? 'A hero is not a leader: he gives no leadership drm (ASLRB A15.2)' : `${a.leader} is not a leader`;
    if (locOf(env.state, l) !== locOf(env.state, p)) return `${a.leader} is not in ${a.setter}'s Location`;
  }
  const own = env.query('dc.setIllegal', { setter: a.setter, loc: locOf(env.state, p)! }, null);
  if (own) return own;
  const start = env.query('move.cannotStart', { units, doubleTime: false, assault: false }, null);
  if (start) return start;
  return ftDcUsedIllegal(env, a.setter);
}

/** One unit's place in the choice of who Sets a DC (presentation: handles on the map), with its need or the reason it cannot. */
export interface DcSetterChoice {
  unit: PieceId;
  dc: PieceId;
  us: number;
  /** The highest dr that passes unassisted (its US#). */
  need: number;
  why: string | null;
}
/** A leader who could assist, with his drm, or the reason he cannot (judged with the first setter that may Set). */
export interface DcSetLeaderChoice {
  unit: PieceId;
  drm: number;
  why: string | null;
}

/**
 * Who of `side` in Location `loc` may Set a DC now (A23.7), each DC held with its need or the engine's reason; and the
 * leaders there who could assist, with the drm each would give.
 */
export function dcSetChoices(env: QueryEnv, loc: LocId, side: SideId): { setters: DcSetterChoice[]; leaders: DcSetLeaderChoice[] } {
  const here = personnelAt(env, loc, side).sort(byId);
  const setters: DcSetterChoice[] = [];
  for (const p of here) {
    for (const w of swHeldBy(env.state, p.id).filter((s) => sw(env, s)?.type === 'DC').sort(byId)) {
      const us = usNumber(env, p);
      setters.push({ unit: p.id, dc: w.id, us, need: us, why: setDcIllegal(env, side, { dc: w.id, setter: p.id }) });
    }
  }
  const first = setters.find((s) => !s.why);
  const leaders: DcSetLeaderChoice[] = here
    .filter((l) => isLeader(env, l))
    .filter((l) => !first || l.id !== first.unit)
    .map((l) => ({
      unit: l.id,
      drm: first ? setDcLeaderDrm(env, l.id, first.unit) : (smc(env, l)?.leadership ?? 0),
      why: first ? setDcIllegal(env, side, { dc: first.dc, setter: first.unit, leader: l.id }) : 'No unit here may Set a DC',
    }));
  return { setters, leaders };
}

/** The Set DC whose detonator is `unit` (the owner's record). */
export const setDcsDetonatedBy = (env: QueryEnv, unit: PieceId): SetDcRecord[] => setDcRecords(env).filter((r) => r.detonator === unit && !r.choose);

/**
 * Why a Deploy of `squad` may not go as declared for its Set DC (Q&A [An92] to A23.7: "record on side record the ID of one
 * of the HS that retains the ability"): a detonator names the HS that keeps it, the squad's own counter (`first`) or the
 * new one (`second`); any other squad names none.
 */
export function dcKeepIllegal(env: QueryEnv, squad: PieceId, keep: 'first' | 'second' | undefined): string | null {
  const detonates = setDcsDetonatedBy(env, squad).length > 0;
  if (detonates && !keep) return 'Name the HS that keeps the ability to detonate the Set DC (Q&A to ASLRB A23.7)';
  if (!detonates && keep) return `${squad} detonates no Set DC`;
  return null;
}

/** A detonator squad has Deployed into `squad` (its own counter) and `second`: the HS the owner named keeps the ability. */
export function recordDeployKeep(ctx: Ctx, squad: PieceId, second: PieceId, keep: 'first' | 'second') {
  for (const rec of setDcRecords(ctx)) {
    if (!rec.choose || !rec.choose.includes(squad) || !rec.choose.includes(second)) continue;
    ctx.emit(DC_DETONATOR_EVENT, { dc: rec.dc, side: rec.side, detonator: keep === 'first' ? squad : second, reason: 'recorded' } satisfies DcDetonatorEvent);
  }
}

// ---------------------------------------------------------------- the special rule

export function setDcParams(env: QueryEnv, side: SideId): SetDcParams | null {
  const s = statics(env).scenario.ssr.find((r) => r.module === SET_DC_MODULE && (r.params as unknown as SetDcParams | undefined)?.side === side);
  return s ? (s.params as unknown as SetDcParams) : null;
}

/** The hexes the special rule lets `side` Set its DC in: the card's list, else the side's at-start setup area. */
export function setDcArea(env: QueryEnv, side: SideId): HexId[] {
  const p = setDcParams(env, side);
  const map = statics(env).map;
  if (p?.within) return p.within.filter((h) => !!map.hex(h));
  const area = new Set<HexId>();
  for (const f of statics(env).scenario.forces) {
    if (f.side !== side || f.setup.kind === 'enter' || f.setup.kind === 'scatter') continue;
    for (const h of f.setup.hexes) if (map.hex(h)) area.add(h);
  }
  return [...area].sort();
}

/** The DC of `side` not yet on the map (held by its units, or still to be assigned at setup) that the special rule may Set. */
export function setDcPool(env: QueryEnv, side: SideId): Piece[] {
  return Object.values(env.state.pieces)
    .filter((w) => w.side === side && sw(env, w)?.type === 'DC' && !isSetDc(w) && (w.loc.kind === 'held' || (w.loc.kind === 'offboard' && w.loc.edge === 'setup')))
    .sort(byId);
}

/** Why `side` may not Set these DC before play by the special rule (A23.7, A23.72, A12.3), or null. */
export function setDcPlaceIllegal(env: QueryEnv, side: SideId, placements: SetDcPlacement[]): string | null {
  const p = setDcParams(env, side);
  if (!p) return 'This side has no DC to Set before play';
  if (setDcRecords(env).some((r) => r.side === side && !r.setIn)) return 'The Set DC are already placed';
  if (!placements.length) return 'Place at least one Set DC';
  if (placements.length > p.count) return `Only ${p.count} DC may be Set before play (${p.rule ?? 'special rule'})`;
  const pool = new Set(setDcPool(env, side).map((w) => w.id));
  const area = new Set(setDcArea(env, side));
  const seen = new Set<PieceId>();
  for (const x of placements) {
    if (!pool.has(x.dc) || seen.has(x.dc)) return `${x.dc} is not a DC of yours that may be Set`;
    seen.add(x.dc);
    const hex = hexOfLoc(x.loc);
    if (!area.has(hex)) return `${hex} is outside the area the ${p.rule ?? 'special rule'} allows`;
    if (!fortLocationsKnownTo(env, hex, side).includes(x.loc)) return `${x.loc} is not a Location of ${hex}`;
    if (x.hidden && !p.hidden) return `The ${p.rule ?? 'special rule'} does not let them set up hidden`;
    if (!x.detonator) return 'Choose the unit that detonates it (ASLRB A23.7)';
    const d = env.state.pieces[x.detonator];
    if (!d || d.side !== side || d.loc.kind === 'eliminated' || !isPersonnelDef(defOf(env, d)) || !isInfantry(env, d) || isUnarmedDef(env, d)) return `${x.detonator} is not one of your Infantry units: it may not be the detonator (ASLRB A23.7)`;
  }
  return null;
}

/** The engine's own placement (tests, the computer opponent's setup): the pool's first DC in the area's first hexes. */
export function defaultSetDcPlacement(env: QueryEnv, side: SideId): SetDcPlacement[] {
  const p = setDcParams(env, side);
  if (!p) return [];
  const area = setDcArea(env, side);
  const det = Object.values(env.state.pieces).filter((u) => u.side === side && u.loc.kind !== 'eliminated' && isInfantry(env, u) && !isUnarmedDef(env, u)).sort(byId)[0];
  if (!det || !area.length) return [];
  return setDcPool(env, side)
    .slice(0, p.count)
    .map((w, i) => ({ dc: w.id, loc: area[i % area.length]!, detonator: det.id, ...(p.hidden ? { hidden: true } : {}) }));
}

/** The special rule's placement made (A23.7, A23.72): each DC on its Set side in its Location, the records with their detonators. */
export function placeSetDcs(ctx: Ctx, side: SideId, placements: SetDcPlacement[]) {
  const ordered = [...placements].sort((p, q) => (p.dc < q.dc ? -1 : 1));
  // The records first, each hidden one with where it stood: the other seats' view of it never changes while this setup
  // decision lasts (A23.72, A12.3).
  const records: SetDcRecord[] = ordered.map((x) => ({ dc: x.dc, loc: x.loc, side, detonator: x.detonator, setIn: null, x: setDcX(ctx, x.dc, x.detonator), hidden: !!x.hidden, ...(x.hidden ? { was: ctx.state.pieces[x.dc]!.loc } : {}) }));
  ctx.emit(DC_SET_PLACED_EVENT, { side, records, ssr: true } satisfies DcSetPlacedEvent);
  for (const x of ordered) {
    // Hidden first: a hidden one is never seen on its way to its Location.
    setTags(ctx, x.dc, { [DC_SET]: true, ...(x.hidden ? { [DC_SET_HIDDEN]: true } : {}) });
    ctx.emit('piece.moved', { id: x.dc, loc: locationAt(x.loc) });
  }
}

// ---------------------------------------------------------------- the Set dr

/** The setter's dr, once the Defensive First Fire on its expenditure is over (A23.7). */
function resolveSetDr(ctx: Ctx, ms: MoveState) {
  const { dc, setter, leader } = ms.setPending!;
  for (const id of [setter, ...(leader ? [leader] : [])]) if (ctx.state.pieces[id]?.tags[T2.hazardous]) setTags(ctx, id, { [T2.hazardous]: null });
  const p = ctx.state.pieces[setter];
  const w = ctx.state.pieces[dc];
  const loc = p && p.loc.kind === 'hex' ? locOf(ctx.state, p)! : moveLoc(ms)!;
  const why = !p || p.loc.kind !== 'hex' ? 'eliminated' : isBroken(p) ? 'broken' : isPinned(p) ? 'pinned' : null;
  if (why || !w || w.loc.kind !== 'held' || w.loc.by !== setter) {
    ctx.emit(DC_SET_DR_EVENT, { dc, setter, ...(leader ? { leader } : {}), loc, set: false, why: why ?? 'eliminated' } satisfies DcSetDrEvent);
    return;
  }
  // A leader who was pinned, broken or eliminated meanwhile assists no more (A7.831).
  const l = leader ? ctx.state.pieces[leader] : undefined;
  const assisting = l && l.loc.kind === 'hex' && !isBroken(l) && !isPinned(l) && locOf(ctx.state, l) === loc ? leader : undefined;
  const { us, drm } = setDcNeed(ctx, setter, assisting);
  // A setter the other side cannot see rolls in secret: the dr would tell its US# (A12.1).
  const enemy = otherSide(ctx.state, p!.side);
  const secret = !!enemy && !isVisibleTo(ctx, p!, enemy);
  const dr = ctx.roll(`Set DC dr for ${setter} (ASLRB A23.7)`, 1, secret ? { secret: p!.side } : undefined).total;
  const set = dr + drm <= us;
  ctx.emit(DC_SET_DR_EVENT, { dc, setter, ...(assisting ? { leader: assisting } : {}), loc, dr, drm, us, set } satisfies DcSetDrEvent);
  if (!set) return;
  ctx.emit('piece.moved', { id: dc, loc: locationAt(loc) });
  setTags(ctx, dc, { [DC_SET]: true });
  const record: SetDcRecord = { dc, loc, side: p!.side, detonator: setter, setIn: { turn: ctx.state.turn, attacker: ctx.state.attacker }, x: setDcX(ctx, dc, setter), hidden: false };
  ctx.emit(DC_SET_PLACED_EVENT, { side: p!.side, records: [record] } satisfies DcSetPlacedEvent);
}

// ---------------------------------------------------------------- the modules

/** Setting a DC in play, the record and what each side sees of it (full ASL core). */
export const aslDcSetModule: RuleModule = {
  id: 'asl.dcSet',
  ref: 'ASLRB A23.7, A23.72, A4.62, A1.6',
  summary: 'The Set DC: Setting one in the MPh (all MF, Hazardous Movement, a dr ≤ US# after Defensive First Fire), its record and detonator, a hidden one seen by its owner only.',
  requires: ['sk1.movement', 'sk1.fire'],
  install(r) {
    r.event<DcSetEvent>({ type: DC_SET_EVENT, apply() {} });
    r.event<DcSetDrEvent>({ type: DC_SET_DR_EVENT, apply() {} });
    r.event<DcSetPlacedEvent>({
      type: DC_SET_PLACED_EVENT,
      apply(d, p) {
        const st = (d.ext[SET_DC_EXT] as SetDcState | undefined) ?? { records: [] };
        d.ext[SET_DC_EXT] = { ...st, records: [...st.records.filter((x) => !p.records.some((n) => n.dc === x.dc)), ...p.records].sort((a, b) => (a.dc < b.dc ? -1 : 1)) };
      },
    });
    r.event<DcSetRemovedEvent>({
      type: DC_SET_REMOVED_EVENT,
      apply(d, p) {
        const st = d.ext[SET_DC_EXT] as SetDcState | undefined;
        if (!st) return;
        const records = st.records.filter((x) => x.dc !== p.dc);
        const gone = [...(st.gone ?? []), ...(p.hidden ? [{ dc: p.dc, side: p.side }] : [])];
        if (records.length || gone.length) d.ext[SET_DC_EXT] = { records, ...(gone.length ? { gone } : {}) };
        else delete d.ext[SET_DC_EXT];
      },
    });
    r.event<{ record: SetDcRecord; reason: string }>({
      type: DC_SET_REVEALED_EVENT,
      apply(d, p) {
        const st = d.ext[SET_DC_EXT] as SetDcState | undefined;
        if (st) d.ext[SET_DC_EXT] = { ...st, records: st.records.map((x) => (x.dc === p.record.dc ? { ...x, revealed: true as const } : x)) };
      },
    });
    r.event<DcDetonatorEvent>({
      type: DC_DETONATOR_EVENT,
      apply(d, p) {
        const st = d.ext[SET_DC_EXT] as SetDcState | undefined;
        if (!st) return;
        d.ext[SET_DC_EXT] = {
          ...st,
          records: st.records.map((x) => {
            if (x.dc !== p.dc) return x;
            const { detonator: _d, choose: _c, ...rest } = x;
            return { ...rest, ...(p.detonator ? { detonator: p.detonator } : {}), ...(p.choose ? { choose: p.choose } : {}) };
          }),
        };
      },
    });

    // ---------------------------------------------------------------- Setting in play
    r.action<SetDcAction>({
      type: 'move.setDc',
      decisionKinds: [PHASE_DECISION],
      // Each DC a unit may Set now, alone and with each leader there who may assist (random play; the wheel asks the player).
      legal(env, d) {
        if (env.state.phase !== 'MPh' || env.state.attacker !== d.owner || moveState(env)) return [];
        const out: SetDcAction[] = [];
        for (const p of Object.values(env.state.pieces).filter((x) => x.side === d.owner && x.loc.kind === 'hex').sort(byId)) {
          for (const w of swHeldBy(env.state, p.id).filter((s) => sw(env, s)?.type === 'DC').sort(byId)) {
            if (setDcIllegal(env, d.owner, { dc: w.id, setter: p.id })) continue;
            out.push({ type: 'move.setDc', dc: w.id, setter: p.id } as SetDcAction);
            for (const l of personnelAt(env, locOf(env.state, p)!, d.owner).filter((x) => x.id !== p.id).sort(byId))
              if (!setDcIllegal(env, d.owner, { dc: w.id, setter: p.id, leader: l.id })) out.push({ type: 'move.setDc', dc: w.id, setter: p.id, leader: l.id } as SetDcAction);
          }
        }
        return out;
      },
      validate: (env, a) => setDcIllegal(env, a.side, a),
      resolve(ctx, a) {
        const units = [a.setter, ...(a.leader ? [a.leader] : [])].sort();
        const p = pieceOf(ctx, a.setter);
        const loc = locOf(ctx.state, p)!;
        const allowance = Object.fromEntries(units.map((u) => [u, ctx.query('unit.mf', { unit: u, stack: units, doubleTime: false }, 0)]));
        const mf = Math.max(...Object.values(allowance));
        ctx.emit(DC_SET_EVENT, { dc: a.dc, setter: a.setter, ...(a.leader ? { leader: a.leader } : {}), loc, mf } satisfies DcSetEvent);
        // The attempt is the setter's one FT/DC of the Player Turn (A22.3), pass or fail; Hazardous Movement while so engaged (A4.62).
        setTags(ctx, a.setter, { [T.ftDcUsed]: a.dc });
        for (const u of units) setTags(ctx, u, { [T2.hazardous]: true });
        ctx.proc<MoveSpentFn>(MOVE_SPENT)(ctx, units, []);
        // All of their MF where they stand: a stack whose move is that one expenditure, the DEFENDER's First Fire on it next.
        const hex = p.loc.kind === 'hex' ? p.loc : null;
        const ms: MoveState = {
          units,
          started: units,
          hex: hexOfLoc(loc),
          ...(hex?.level ? { level: hex.level } : {}),
          ...(hex?.sub ? { sub: hex.sub as MoveState['sub'] } : {}),
          allowance,
          spent: { ...allowance },
          doubleTime: false,
          assault: false,
          hexesEntered: 0,
          roadOnly: false,
          viaRoad: false,
          mfHere: mf,
          firedHere: {},
          residualDrmHere: null,
          smokeTried: false,
          leaderBonus: [],
          from: null,
          trail: [{ hex: hexOfLoc(loc), mp: mf }],
          ...ctx.query('move.startState', { units }, {}),
          halted: true,
          hazardous: true,
          setPending: { dc: a.dc, setter: a.setter, ...(a.leader ? { leader: a.leader } : {}) },
        };
        ctx.emit('sk1.move.state', { state: ms });
        moveInternals.afterMfExpenditure(ctx);
      },
    });
    // The dr, once the DEFENDER has had his say on the expenditure: as the halted stack is finished.
    r.procedure<MoveFinishFn>(MOVE_FINISH, (next) => (ctx) => {
      const ms = moveState(ctx);
      if (ms?.setPending) {
        resolveSetDr(ctx, ms);
        ctx.emit('sk1.move.state', { state: { ...moveState(ctx)!, setPending: undefined } });
        // The setter and the leader have spent their MPh (A23.7: all of their MF).
        for (const u of [ms.setPending.setter, ms.setPending.leader]) if (u && ctx.state.pieces[u]?.loc.kind === 'hex' && ctx.state.pieces[u]!.tags[T.moved] !== true) setTags(ctx, u, { [T.moved]: true });
      }
      next?.(ctx);
    });
    // Hazardous Movement for Setting (A4.62, A23.7), named for what it is (the SK4 6.5 contribution says manhandling). It is
    // off with the dr, within that MPh (Q&A [K33] to A4.62, A23.7 ...: only during that MPh).
    const setting = (env: QueryEnv, unit: PieceId) => {
      const sp = moveState(env)?.setPending;
      return !!sp && (sp.setter === unit || sp.leader === unit);
    };
    r.suppress({ id: 'asl.dcSet.not-sk-hazardous', query: 'fire.unitDrm', target: 'sk2.drm.hazardous', ref: 'ASLRB A23.7', when: ({ unit }, env) => setting(env, unit) });
    r.contribute({
      id: 'asl.dcSet.hazardous',
      query: 'fire.unitDrm',
      ref: 'ASLRB A23.7, A4.62',
      label: '-2 Hazardous Movement (Setting a DC, ASLRB A23.7)',
      when: ({ unit }, env) => setting(env, unit) && pieceOf(env, unit).tags[T2.hazardous] === true,
      apply: (v) => v - 2,
    });

    // ---------------------------------------------------------------- the record's life
    // A Set DC is never Recovered (A23.72); one the side may not see is no weapon it could name.
    r.contribute({
      id: 'asl.dcSet.no-recover',
      query: 'recover.illegal',
      ref: 'ASLRB A23.72',
      apply(v, { unit, sw: w }, env) {
        if (v) return v;
        const p = env.state.pieces[w];
        if (!isSetDc(p)) return null;
        const side = env.state.pieces[unit]?.side ?? null;
        return isVisibleTo(env, p!, side) ? 'A Set DC cannot be Recovered (ASLRB A23.72)' : 'No such unpossessed SW here';
      },
    });
    // Gone with its piece (rubble, a Blaze, any rule that eliminates the unpossessed weapons of its Location).
    r.on<{ id: PieceId; reason: string }>({
      id: 'asl.dcSet.eliminated',
      event: 'piece.eliminated',
      handler(ctx, ev) {
        const rec = setDcRecordOf(ctx, ev.payload.id);
        if (rec) ctx.emit(DC_SET_REMOVED_EVENT, { dc: rec.dc, loc: rec.loc, side: rec.side, reason: ev.payload.reason, ...(rec.hidden && !rec.revealed ? { hidden: true as const } : {}) } satisfies DcSetRemovedEvent);
      },
    });
    // A Deploy splits a detonator in two (the squad's piece is the first HS): the owner records which HS keeps the ability
    // (Q&A [An92] to A23.7). A Reduction keeps the piece, and the ability with it.
    r.on<{ piece: Piece }>({
      id: 'asl.dcSet.split',
      event: 'piece.created',
      handler(ctx, ev) {
        const np = ev.payload.piece;
        if (np.tags[DEPLOYED_FROM] === undefined) return;
        for (const rec of setDcRecords(ctx)) {
          if (!rec.detonator || rec.choose || !np.id.startsWith(`${rec.detonator}.`) || np.side !== rec.side) continue;
          ctx.emit(DC_DETONATOR_EVENT, { dc: rec.dc, side: rec.side, detonator: rec.detonator, choose: [rec.detonator, np.id], reason: 'deployed' } satisfies DcDetonatorEvent);
        }
      },
    });
    // A Recombination ends it: the squad formed is not "that unit", and the ability is never transferred (Q&A [Kiri Naiman]).
    const lose = (ctx: Ctx, ids: PieceId[]) => {
      for (const rec of setDcRecords(ctx)) {
        const gone = rec.choose ? rec.choose.filter((h) => ids.includes(h)) : rec.detonator && ids.includes(rec.detonator) ? [rec.detonator] : [];
        if (!gone.length) continue;
        const left = rec.choose ? rec.choose.filter((h) => !ids.includes(h)) : [];
        // The HS not yet recorded: the one left keeps it only by the owner's record, which is now the only one he can make.
        ctx.emit(DC_DETONATOR_EVENT, { dc: rec.dc, side: rec.side, detonator: left.length === 1 ? left[0]! : null, reason: 'recombined' } satisfies DcDetonatorEvent);
      }
    };
    r.on<{ id: PieceId; reason?: string }>({ id: 'asl.dcSet.recombined', event: 'piece.replaced', handler: (ctx, ev) => ev.payload.reason === 'recombine' && lose(ctx, [ev.payload.id]) });
    r.on<{ removed: PieceId; squad: PieceId }>({ id: 'asl.dcSet.recombinedGone', event: 'asl.recombined', handler: (ctx, ev) => lose(ctx, [ev.payload.removed, ev.payload.squad]) });

    // The owner records which HS keeps the ability (Q&A [An92] to A23.7): his choice, not the engine's.
    r.action<SetDcKeepAction>({
      type: 'dcSet.keep',
      decisionKinds: [PHASE_DECISION, SETUP_DECISION],
      legal(env, d) {
        return setDcRecords(env)
          .filter((x) => x.side === d.owner && x.choose)
          .flatMap((x) => x.choose!.map((u) => ({ type: 'dcSet.keep', dc: x.dc, unit: u }) as SetDcKeepAction));
      },
      validate(env, a, d) {
        const rec = setDcRecordOf(env, a.dc);
        if (!rec || rec.side !== d.owner || !rec.choose) return 'No Set DC of yours awaits the record of which HS keeps its detonation';
        return rec.choose.includes(a.unit) ? null : `${a.unit} is not one of the two HS (Q&A to ASLRB A23.7)`;
      },
      resolve(ctx, a) {
        const rec = setDcRecordOf(ctx, a.dc)!;
        ctx.emit(DC_DETONATOR_EVENT, { dc: a.dc, side: rec.side, detonator: a.unit, reason: 'recorded' } satisfies DcDetonatorEvent);
      },
    });
    // The setup ends only once every Deployed detonator's HS is recorded (A2.9 setup Deployment).
    r.contribute({
      id: 'asl.dcSet.setupChoice',
      query: 'setup.illegal',
      ref: 'ASLRB A23.7',
      apply: (v, { side }, env) => v ?? (setDcRecords(env).some((x) => x.side === side && x.choose) ? 'Record which HS keeps the ability to detonate the Set DC (Q&A to ASLRB A23.7)' : null),
    });

    // ---------------------------------------------------------------- what each side sees
    // A hidden Set DC is its owner's alone until revealed (A23.72); it is no Fortification, so no LOS reveals it (A12.33).
    r.contribute({
      id: 'asl.dcSet.visible',
      query: 'piece.visibleTo',
      layer: 0,
      apply(v, { piece, viewer }, env) {
        const p = env.state.pieces[piece];
        if (!p) return v;
        const rec = isSetDc(p) || p.loc.kind === 'eliminated' ? setDcRecordOf(env, piece) : null;
        const hidden = p.tags[DC_SET_HIDDEN] === true || (!!rec && rec.hidden && !rec.revealed) || (p.loc.kind === 'eliminated' && !!stateOf(env).gone?.some((g) => g.dc === piece));
        return hidden ? viewer === p.side : v;
      },
    });
    // Until the setup decision it was Set in is over, the other seats see a hidden Set DC where it stood before (held by a
    // unit still to set up), as a stand-in under its own id: it leaves their view with the rest of that setup, as the SW of a
    // concealed unit does, so neither its Setting nor the id it carries tells them it was Set (A23.72, A12.3).
    r.contribute({
      id: 'asl.dcSet.standIn',
      query: 'piece.standIn',
      ref: 'A23.72',
      apply(v, { piece, viewer }, env) {
        const p = env.state.pieces[piece];
        if (v || !p || viewer === p.side || !isSetDc(p)) return v;
        const rec = setDcRecordOf(env, piece);
        if (!rec?.was || !settingUp(env, rec)) return v;
        const { [DC_SET]: _s, [DC_SET_HIDDEN]: _h, ...tags } = p.tags;
        return { ...p, loc: rec.was, tags };
      },
    });
    r.redact({
      id: 'asl.dcSet.redact',
      ext: SET_DC_EXT,
      redactExt(slice, viewer) {
        const st = slice as SetDcState;
        const records = st.records.map((x) => shownRecord(x, viewer)).filter((x): x is SetDcRecord => !!x);
        const gone = (st.gone ?? []).filter((g) => g.side === viewer);
        return records.length || gone.length ? { records, ...(gone.length ? { gone } : {}) } : undefined;
      },
      events: [DC_SET_PLACED_EVENT, DC_SET_REMOVED_EVENT, DC_SET_REVEALED_EVENT, DC_DETONATOR_EVENT],
      redactEvent(ev, viewer) {
        if (ev.type === DC_DETONATOR_EVENT) return (ev.payload as DcDetonatorEvent).side === viewer ? ev : null;
        if (ev.type === DC_SET_REMOVED_EVENT) {
          const p = ev.payload as DcSetRemovedEvent;
          return !p.hidden || p.side === viewer ? ev : null;
        }
        if (ev.type === DC_SET_REVEALED_EVENT) {
          const p = ev.payload as { record: SetDcRecord; reason: string };
          return { ...ev, payload: { record: shownRecord(p.record, viewer), reason: p.reason } };
        }
        const p = ev.payload as DcSetPlacedEvent;
        const records = p.records.map((x) => shownRecord(x, viewer)).filter((x): x is SetDcRecord => !!x);
        return records.length ? { ...ev, payload: { ...p, records } } : null;
      },
    });
  },
};

/** The `set-dc` special rule: a side Sets DC before play, open or hidden, each with its designated detonator (A23.7, A23.72). */
export const setDcSsrModule: RuleModule = {
  id: 'ssr.set-dc',
  ref: 'ASLRB A23.7, A23.72, A12.3',
  summary: 'A side Sets DC before play by special rule, open or hidden, each with a detonator recorded on its side record.',
  requires: ['asl.dcSet', 'sk1.scenario'],
  install(r) {
    r.action<SetDcPlaceAction>({
      type: 'dcSet.place',
      decisionKinds: [SETUP_DECISION],
      legal(env, d) {
        if (!setDcParams(env, d.owner) || setDcRecords(env).some((x) => x.side === d.owner && !x.setIn)) return [];
        const placements = defaultSetDcPlacement(env, d.owner);
        return placements.length ? [{ type: 'dcSet.place', placements } as SetDcPlaceAction] : [];
      },
      validate: (env, a, d: Decision) => setDcPlaceIllegal(env, d.owner, a.placements),
      resolve: (ctx, a, d: Decision) => placeSetDcs(ctx, d.owner, a.placements),
    });
  },
};
