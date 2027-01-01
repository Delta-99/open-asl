import { idPattern, seedRng, type Engine, type GameEvent, type GameState, type HexId, type Piece, type PieceId, type QueryEnv, type SideId } from '@asl/engine';
import { defOf, hexOf, isVehicleDef, otherSide, statics, unitsAt } from '../common/pieces';
import { isBroken, mmc, smc } from './status';
import { adjacentFor, adjacentLocs, isGroundLoc, locOf, type LocId } from '../common/location';
import { UNKNOWN_DEF_ID } from '../common/statics';

declare module '@asl/engine' {
  interface QueryCatalog {
    /**
     * Whether a piece is known to `viewer` (a side, or null for a shared screen / spectator):
     * everything is, except what hides under Hidden Initial Placement (SK2) from the other side.
     */
    'piece.visibleTo': { ctx: { piece: PieceId; viewer: SideId | null }; value: boolean };
    /**
     * What `viewer` sees in place of a piece hidden from them, if anything: a redacted view (`redactState`) puts
     * the returned piece on the board instead (a "?" counter over a concealed stack, SK4 8.3). Stand-ins of one
     * stack share an id, so the stack collapses to one counter. Null (the default) leaves nothing behind (HIP).
     */
    'piece.standIn': { ctx: { piece: PieceId; viewer: SideId | null; memo?: ViewMemo }; value: Piece | null };
    /**
     * Whether `viewer` may inspect a piece it sees: look at it, not only know it is there (full ASL A12.16, A2.9). Read
     * by the view layer only (`hiddenFrom`, `redactState`): a piece that is not inspectable leaves the view for its
     * stack's stand-in (`piece.standIn`), but stays visible and Known to the rules (`piece.visibleTo`, `piece.knownTo`),
     * so rout direction, DM and Interdiction still count it. Default: inspectable (the Starter Kit has no such rule).
     */
    'piece.inspectableBy': { ctx: { piece: PieceId; viewer: SideId | null; memo?: ViewMemo }; value: boolean };
    /**
     * The pieces of a position `viewer` may see but not inspect (full ASL A12.16), all at once: what `piece.inspectableBy`
     * answers piece by piece, worked out stack by stack. None in the Starter Kit.
     */
    'view.uninspected': { ctx: { viewer: SideId | null; memo?: ViewMemo }; value: ReadonlySet<PieceId> };
    /**
     * Units taking an action over several moves of their own, beyond the moving stack and the router (full ASL: a Human
     * Wave's units, a platoon moving by Impulses): their stacks are verified as they act (A12.16), so shown.
     */
    'view.acting': { ctx: Record<string, never>; value: PieceId[] };
    /**
     * Whether a piece is a *Known* unit to `viewer` (SK4 glossary KEU: "any unconcealed enemy unit to which the friendly
     * unit has LOS"): visible, and not under a "?" (SK4 8.3). Hidden pieces are neither visible nor known; a concealed
     * stack is visible (its "?" is on the board, it may be fired at) but not known (no DM, no Interdiction, no rout
     * direction, no Infantry Target Type). Default: visibility.
     */
    'piece.knownTo': { ctx: { piece: PieceId; viewer: SideId | null }; value: boolean };
    /**
     * Whether `viewer` may aim fire at the Location of an enemy piece: one it sees, and one it does not see but whose
     * presence is on the board (a concealed stack's "?", attacked as Area Fire, SK4 8.3.2). A unit under Hidden Initial
     * Placement is not (SK2; ASLRB A12.3). Default: visibility.
     */
    'piece.fireTarget': { ctx: { piece: PieceId; viewer: SideId }; value: boolean };
    /**
     * A visible piece as `viewer` may see it: a module whose secret the piece's own record would give away (a unit
     * beneath a hidden foxhole, one inside a hidden pillbox: full ASL A12.33) returns it with that part of its
     * Location left out. Default: the piece as it is.
     */
    'piece.redact': { ctx: { piece: Piece; viewer: SideId | null }; value: Piece };
  }
}

/**
 * Work the view layer may share between the queries of one redaction, and between the states of one transition:
 * - `los`: LOS answers keyed by the two Locations and a fingerprint of the counters that change LOS during play (a
 *   transition's states mostly share them, so one action's events do not trace the same LOS again);
 * - `scratch`: answers that hold for one state only, kept while `state` is the state being redacted.
 * A memo never changes an answer, only how often it is worked out, so a view stays a pure function of the state.
 */
export interface ViewMemo {
  los?: Map<string, boolean>;
  state?: GameState;
  scratch?: Map<string, unknown>;
  /** What `piece.visibleTo` denies a viewer in a state, as `hiddenFrom` found it (so inspection need not ask again). */
  invisible?: { state: GameState; viewer: SideId | null; ids: ReadonlySet<PieceId> };
  /** Right of Inspection's answers kept across the states of a transition and the actions after it, stack by stack (A12.16). */
  stacks?: Map<string, { sig: string; view: unknown }>;
}

/** A memo for the views of one transition (`redactState`'s last argument). */
export const viewMemo = (): ViewMemo => ({ los: new Map() });

/** Whether `viewer` *knows* a piece: visible and unconcealed (`piece.knownTo`). */
export const isKnownTo = (env: QueryEnv, piece: Piece, viewer: SideId | null): boolean =>
  env.query('piece.knownTo', { piece: piece.id, viewer }, isVisibleTo(env, piece, viewer));

/** Known Enemy Units of `side` on the map: personnel and non-wreck vehicles it can see and that are not concealed. */
export function knownEnemyUnits(env: QueryEnv, side: SideId): Piece[] {
  return [...perState(knownEnemyUnitsMemo, env, side, () => enemyUnits(env, side).filter((p) => isKnownTo(env, p, side)))];
}
const knownEnemyUnitsMemo = new WeakMap<GameState, Map<SideId, readonly Piece[]>>();

/** Known enemy units of `side` in a Location. */
export const knownEnemyAt = (env: QueryEnv, hex: LocId, side: SideId): Piece[] => visibleEnemyAt(env, hex, side).filter((p) => isKnownTo(env, p, side));

/**
 * Known enemy units of `side` in a Location that occupy it as enemies: an Abandoned vehicle (full ASL D5.41) is "neither
 * friendly nor enemy" (Q&A A7.4 & D5.4; E1.91: "not an enemy unit"), so it makes no Location enemy-occupied for entry,
 * Infantry OVR, a Dash or a rout. It is still a unit that may be fired at, so `knownEnemyAt` keeps it.
 */
export const knownEnemyOccupantsAt = (env: QueryEnv, hex: LocId, side: SideId): Piece[] => knownEnemyAt(env, hex, side).filter((p) => p.tags['abandoned'] !== true);

/** Whether `viewer` knows of a piece (SK1 has no concealment: only SK2's HIP hides anything). */
export const isVisibleTo = (env: QueryEnv, piece: Piece, viewer: SideId | null): boolean =>
  env.query('piece.visibleTo', { piece: piece.id, viewer }, true);

/** Whether `viewer` may fire at the Location holding a piece (`piece.fireTarget`). */
export const isFireTargetFor = (env: QueryEnv, piece: Piece, viewer: SideId): boolean =>
  env.query('piece.fireTarget', { piece: piece.id, viewer }, isVisibleTo(env, piece, viewer));

/** Enemy personnel on the map that `side` knows of (hidden Guns and crews are not Known Enemy Units). */
/** Enemy units on the map the side can see: personnel and non-wreck vehicles (both are Known Enemy Units, SK4 glossary). */
export function enemyUnits(env: QueryEnv, side: SideId): Piece[] {
  return [...perState(enemyUnitsMemo, env, side, () => {
    const enemy = otherSide(env.state, side);
    return Object.values(env.state.pieces).filter(
      (p) => p.side === enemy && p.loc.kind === 'hex' && (mmc(env, p) || smc(env, p) || (isVehicleDef(defOf(env, p)) && p.tags['wreck'] !== true)) && isVisibleTo(env, p, side),
    );
  })];
}
const enemyUnitsMemo = new WeakMap<GameState, Map<SideId, readonly Piece[]>>();

/**
 * A side's answer kept for one state (a state never changes: a new one is a new object), for lists every rule asks for
 * over and over while one action is weighed or resolved. Each caller copies it.
 */
function perState<T>(memo: WeakMap<GameState, Map<SideId, T>>, env: QueryEnv, side: SideId, make: () => T): T {
  let m = memo.get(env.state);
  if (!m) memo.set(env.state, (m = new Map()));
  let v = m.get(side);
  if (v === undefined) m.set(side, (v = make()));
  return v;
}

export function enemyPersonnel(env: QueryEnv, side: SideId): Piece[] {
  const enemy = otherSide(env.state, side);
  return Object.values(env.state.pieces).filter(
    (p) => p.side === enemy && p.loc.kind === 'hex' && (mmc(env, p) || smc(env, p)) && isVisibleTo(env, p, side),
  );
}

/** Enemy units (personnel and vehicles that are not wrecks) in a Location (a hex id at ground level) that `side` knows of. */
export const visibleEnemyAt = (env: QueryEnv, hex: LocId, side: SideId): Piece[] =>
  unitsAt(env, hex, otherSide(env.state, side)).filter((p) => isVisibleTo(env, p, side));

/** LOS between two Locations (hex ids at ground level), Smoke and other counters included; a Location sees itself. */
export const hasLos = (env: QueryEnv, from: LocId, to: LocId) =>
  from === to || env.query('los.trace', { from, to, clearOnly: true }, { clear: true, hindrance: 0, parts: [] }).clear;

/**
 * Known Enemy Units for a friendly unit in Location `hex` (a hex id at ground level): enemy units to which it has LOS,
 * vehicles that are not wrecks included ("Any unconcealed (8.3) enemy unit", SK4 glossary; ASLRB A10.62 "a Known armed
 * enemy unit"). (SK1 has no concealment, so every enemy in LOS is known.)
 */
export function knownEnemiesFrom(env: QueryEnv, side: SideId, hex: LocId, opts: { unbrokenOnly?: boolean } = {}): Piece[] {
  return enemyUnits(env, side).filter((e) => {
    if (opts.unbrokenOnly && isBroken(e)) return false;
    if (!isKnownTo(env, e, side)) return false;
    return hasLos(env, hex, locOf(env.state, e)!);
  });
}

/** A Known enemy in the same or an ADJACENT Location (ASLRB A.8; in the Starter Kit, the same or a neighbouring hex). */
export function adjacentToKnownEnemy(env: QueryEnv, side: SideId, hex: LocId, opts: { unbrokenOnly?: boolean } = {}): boolean {
  const map = statics(env).map;
  let near: LocId[] | undefined;
  return knownEnemiesFrom(env, side, hex, opts).some((e) => {
    const eh = locOf(env.state, e)!;
    if (eh === hex) return true;
    // Between ground Locations, the neighbouring hexes; otherwise the 'loc.adjacent' answer, or ADJACENT for DM purposes
    // (full ASL: through a pillbox's Covered Arc, ASLRB B30.2).
    if (isGroundLoc(eh) && isGroundLoc(hex)) return map.distance(eh, hex) === 1;
    return (near ??= adjacentLocs(env, hex)).includes(eh) || adjacentFor(env, hex, eh, 'dm');
  });
}

export const unitHex = (env: QueryEnv, id: PieceId) => hexOf(env.state, env.state.pieces[id]!);

/**
 * The state as `viewer` may see it: pieces hidden from them (SK2 Hidden Initial Placement) are
 * left out, so the board, stack cards and log built from it cannot show them. A null viewer
 * (a spectator) sees only what has been revealed. The hotseat screen filters with this; the full
 * view (stand-ins, secret `ext` slices, decisions) is `redactState`, which the online server and
 * the computer opponent use. Online, a seat only ever receives its own redacted view.
 */
export function visibleState(env: QueryEnv, state: GameState, viewer: SideId | null, memo: ViewMemo = {}): GameState {
  const hidden = hiddenFrom(env, state, viewer, memo);
  if (hidden.size === 0) return state;
  const pieces: Record<string, Piece> = { ...state.pieces };
  for (const id of hidden) delete pieces[id];
  return { ...state, pieces };
}

/**
 * The pieces `viewer` may not see: those `piece.visibleTo` denies, those it sees but may not inspect
 * (`piece.inspectableBy`: beneath the top counter of a stack out of its LOS, full ASL A12.16), and whatever they hold (a
 * hidden crew's Gun, a waiting reinforcement's LMG, a hidden vehicle's MGs), since a weapon's `loc.by` would name its
 * hidden holder.
 */
const NONE: ReadonlySet<PieceId> = new Set();
export function hiddenFrom(env: QueryEnv, state: GameState, viewer: SideId | null, memo: ViewMemo = {}): Set<PieceId> {
  const hidden = new Set<PieceId>();
  // A stand-in is itself what the viewer may see (`piece.standIn`): redacting an already redacted view (an online
  // client's snapshot) keeps it, so `redactState` is idempotent.
  for (const p of Object.values(state.pieces)) if (p.defId !== UNKNOWN_DEF_ID && !isVisibleTo(env, p, viewer)) hidden.add(p.id);
  memo.invisible = { state, viewer, ids: new Set(hidden) };
  for (const id of env.query('view.uninspected', { viewer, memo }, NONE)) {
    const p = state.pieces[id];
    if (p && p.defId !== UNKNOWN_DEF_ID && p.side !== viewer) hidden.add(id);
  }
  if (hidden.size === 0) return hidden;
  let grew = true;
  while (grew) {
    grew = false;
    for (const p of Object.values(state.pieces)) {
      if (!hidden.has(p.id) && (p.loc.kind === 'held' || p.loc.kind === 'aboard') && hidden.has(p.loc.by)) {
        hidden.add(p.id);
        grew = true;
      }
    }
  }
  return hidden;
}

/**
 * An event that lists the units it reached (an attack's Area Fire targets, a To Hit shot's or a hit's units) as
 * `viewer` may read it: each unit the viewer cannot see becomes the stand-in it sees in its place (the "?" over a
 * concealed stack, SK4 8.3), once per stand-in, and one with no stand-in (a hidden unit) is left out. The firer of a
 * shot at a "?" still sees the shot, its dice and its column; only what lies under the "?" stays secret.
 * `null` when a single-unit field names a unit the viewer cannot see: the engine then sends a `view.patch`.
 */
export function redactUnitLists(event: GameEvent, viewer: SideId | null, env: QueryEnv): GameEvent | null {
  const memo: ViewMemo = {};
  const hidden = hiddenFrom(env, env.state, viewer, memo);
  if (hidden.size === 0) return event;
  const standIn = (id: PieceId) => env.query('piece.standIn', { piece: id, viewer, memo }, null)?.id ?? null;
  let withheld = false;
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string') {
      if (hidden.has(v)) withheld = true;
      return v;
    }
    if (Array.isArray(v)) {
      const out: unknown[] = [];
      for (const x of v) {
        const y = typeof x === 'string' && hidden.has(x) ? standIn(x) : walk(x);
        if (y !== null && !(typeof y === 'string' && out.includes(y))) out.push(y);
      }
      return out;
    }
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  const payload = walk(event.payload);
  return withheld ? null : { ...event, payload };
}

/**
 * An event about a group's movement (a platoon's Impulses, a Human Wave) as `viewer` may read it: every unit he cannot see
 * is left out of its lists, with no stand-in and no count (a concealed member stays a "?" he may not tell from a Dummy,
 * A12.1), and so is a list entry or a nested record (an Armored Assault) that names one. `null` when the event's own
 * single-unit field names one: the engine then sends a `view.patch`.
 */
export function redactUnseenMembers(event: GameEvent, viewer: SideId | null, env: QueryEnv): GameEvent | null {
  const hidden = hiddenFrom(env, env.state, viewer, {});
  if (hidden.size === 0) return event;
  const DROP = Symbol('drop');
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string') return hidden.has(v) ? DROP : v;
    if (Array.isArray(v)) return v.map(walk).filter((x) => x !== DROP);
    if (v && typeof v === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v)) {
        const y = walk(x);
        if (y === DROP) return DROP;
        out[k] = y;
      }
      return out;
    }
    return v;
  };
  const top: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(event.payload as Record<string, unknown>)) {
    const y = walk(x);
    if (y === DROP && typeof x === 'string') return null;
    if (y !== DROP) top[k] = y;
  }
  return { ...event, payload: top };
}

/** The generator state every redacted view carries: a viewer never rolls, and must not learn the real one. */
export const VIEW_RNG = seedRng('view');

/**
 * The state as `viewer` (a side, or null for a spectator) may see it, in full: `visibleState` plus
 * - a stand-in where a hidden piece offers one (`piece.standIn`: the "?" over a concealed stack);
 * - each module's secret `ext` slice as its redactor shows it (`RuleBuilder.redact`);
 * - pending decisions with hidden pieces taken out of their `data` (`redactDecision`);
 * - a fixed dice generator state.
 * The online server builds each viewer's snapshot with it (`Engine.redactTransition` pairs the events with it),
 * the computer opponent plays from it, and a hotseat screen may show it. It is a pure
 * function of the state, so a redacted snapshot never depends on how the position was reached. `memo` (`viewMemo`)
 * only saves work: pass one to every state of a transition so its LOS answers are not traced again.
 */
export function redactState(engine: Engine, state: GameState, viewer: SideId | null, memo: ViewMemo = {}): GameState {
  const env = engine.env(state);
  const hidden = hiddenFrom(env, state, viewer, memo);
  const pieces: Record<string, Piece> = {};
  const standIns = new Map<string, Piece>();
  for (const p of Object.values(state.pieces)) {
    if (!hidden.has(p.id)) pieces[p.id] = env.query('piece.redact', { piece: p, viewer }, p);
    else {
      const standIn = env.query('piece.standIn', { piece: p.id, viewer, memo }, null);
      if (standIn && !standIns.has(standIn.id)) standIns.set(standIn.id, standIn);
    }
  }
  // Stand-ins go after the pieces seen, in the order of their ids: put where the first hidden piece beneath them stood,
  // their place among the keys would tell a real unit's "?" (among the units' ids) from a Dummy stack's (A12.1).
  for (const id of [...standIns.keys()].sort()) pieces[id] = standIns.get(id)!;
  // A prisoner the viewer sees (its own unit, full ASL A20.5) stands above its Guard: one the viewer may not see (beneath
  // a "?", or beneath the top counter of a stack it may not inspect, A12.1, A12.16) is named by the stand-in over it, so
  // the prisoner stays in its place on the board without naming the Guard. With no stand-in the prisoner, a counter in
  // that hidden stack, is left out as the Guard is.
  if (hidden.size > 0) {
    for (const [id, p] of Object.entries(pieces)) {
      if (p.loc.kind !== 'guarded' || !hidden.has(p.loc.by)) continue;
      const over = env.query('piece.standIn', { piece: p.loc.by, viewer, memo }, null);
      if (over) pieces[id] = { ...p, loc: { ...p.loc, by: over.id } };
      else delete pieces[id];
    }
  }
  let ext: Record<string, unknown> = { ...state.ext };
  let decisions = state.decisions;
  for (const r of engine.ruleset.redactors) {
    if (r.ext && r.redactExt && ext[r.ext] !== undefined) {
      const slice = r.redactExt(ext[r.ext], viewer, env);
      if (slice === undefined) delete ext[r.ext];
      else ext[r.ext] = slice;
    }
    if (r.redactDecision) decisions = decisions.map((d) => r.redactDecision!(d, viewer, env));
  }
  if (hidden.size > 0) {
    // Last line of defence: a piece id names its counter (`ge.3.0.ge.467.1`), so no hidden id may survive anywhere
    // the viewer can read, whatever slice a module keeps it in (a vehicle's LOS-at-start record, a moving stack's
    // unit list, a leader's `stackedOn`), nor inside a string built from ids (a record keyed by a stack's units). Modules
    // that want the viewer to see *something* instead (a stand-in id, an opaque key) register a redactor or keep no id
    // in the string, which this then leaves alone.
    const re = idPattern(hidden)!;
    ext = scrubIds(ext, re) as Record<string, unknown>;
    decisions = decisions.map((d) => (d.data ? { ...d, data: scrubIds(d.data, re) as Record<string, unknown> } : d));
    for (const [id, p] of Object.entries(pieces)) {
      if (Object.values(p.tags).some((v) => typeof v === 'string' && re.test(v))) pieces[id] = { ...p, tags: scrubIds(p.tags, re) as Piece['tags'] };
    }
    return { ...state, pieces, ext, decisions, rng: VIEW_RNG, hexMarkers: scrubIds(state.hexMarkers, re) as GameState['hexMarkers'] };
  }
  return { ...state, pieces, ext, decisions, rng: VIEW_RNG };
}

/**
 * `value` without any mention of the ids `re` matches (`idPattern`): keys and string values that name one, whole or
 * inside a string built from ids, are dropped, array elements too.
 */
function scrubIds(value: unknown, re: RegExp): unknown {
  if (typeof value === 'string') return re.test(value) ? undefined : value;
  if (Array.isArray(value)) {
    let changed = false;
    const out: unknown[] = [];
    for (const v of value) {
      const r = scrubIds(v, re);
      if (r !== v) changed = true;
      if (r !== undefined || (v === undefined)) out.push(r);
    }
    return changed ? out : value;
  }
  if (value && typeof value === 'object') {
    let changed = false;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (re.test(k)) {
        changed = true;
        continue;
      }
      const r = scrubIds(v, re);
      if (r !== v) changed = true;
      if (r !== undefined) out[k] = r;
    }
    return changed ? out : value;
  }
  return value;
}
