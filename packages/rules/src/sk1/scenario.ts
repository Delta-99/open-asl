import type { Action, Ctx, Decision, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { hasLeftMap, byId, defOf, isGunDef, isMmcDef, isPersonnelDef, isVehicleDef, isWeaponDef, otherSide, personnelAt, ruleRef, statics, swHeldBy, unitsAt, unitsInHex } from '../common/pieces';
import { hexOfLoc, isGroundLoc, locExists, locId, locKey, locOf, locationAt, locationsOf, parseLoc, type LocId } from '../common/location';
import { BOARD_PREFIX_RE } from '../common/map';
import { GAME_BEGIN, GAME_SETTLE_END, SCENARIO_END, advancePhase, type GameBeginFn, type GameSettleEndFn, type ScenarioEndFn } from '../common/turn';
import { losFirepower, losFirepowerVersus } from './losFirepower';
import { areaVp } from './areaVp';
import { vpTally } from './vpTally';
import { controlHexesHeld, controlSwingTally, cvpLeadTally, exitedFrom, roadPathMet, squadRatioMet } from './vcKinds';
import { clearAreasTally, squadEquivalentsLost } from './clearAreas';
import { OPEN_STACK_LIMIT, stackLimit } from './movement';
import { MOVE_EXIT, exitMf, moveState, type MoveExitFn, type MoveState } from './movement';
import { AP, type AdvanceExitFn } from './advance';
import { UNKNOWN_DEF_ID, type CounterDef, type GameMap, type ScenarioDef, type ScenarioForce, type VictoryCondition, type SetupConstraint } from '../common/statics';
import { isBroken, isGoodOrder, mmc, pieceOf, ppOf, setTags, smc, squadEquivalents } from './status';
import { isRoadHex, terrainOf } from './terrain';
import { hexNamer } from '../labels';
import { isVisibleTo } from './known';

declare module '@asl/engine' {
  interface QueryCatalog {
    /** Why `unit` may not leave the map from `hex` by the terrain there (a module's ban), or null. Default: null. */
    'exit.fromIllegal': { ctx: { unit: PieceId; hex: HexId }; value: string | null };
    /**
     * Control as the units' positions give it, for rules that amend it (full ASL: Control forfeited by a Kindled Fire,
     * ASLRB A26.16; a building reduced to rubble is no building, B24.1). The default returns `next` unchanged.
     */
    'control.adjust': { ctx: { next: ControlState; prev: ControlState }; value: ControlState };
    /**
     * Whether `unit`, already a Good Order Infantry MMC not in Bypass, may gain Control at `scope` (its upper-level Location,
     * A26.11; its hex from ground level, A26.13; its building, A26.14). The Starter Kit asks nothing more (true); full ASL
     * asks that it be armed (A26.11) and leaves out a hex rubbled from the ground for the building (B24.1).
     */
    'control.gains': { ctx: { unit: PieceId; scope: ControlScope }; value: boolean };
    /**
     * Whether `unit` keeps the other side from gaining Control at `scope`, or (`afv`) from an AFV Controlling its Location
     * (A26.12; SK4 Definitions). The Starter Kit: any Personnel unit or vehicle (SK1/SK4 Definitions "without the presence of
     * an enemy unit"), and for an AFV a Good Order unit ("devoid of Good Order enemy units"); full ASL: an armed one (A26.11,
     * A26.12).
     */
    'control.denies': { ctx: { unit: PieceId; scope: ControlScope | 'afv' }; value: boolean };
    /** Whether an AFV Controlling its Location in `hex` Controls the hex too: always in the Starter Kit; full ASL only where its Location is the hex's only one (A26.12). */
    'control.afvHex': { ctx: { hex: HexId }; value: boolean };
    /**
     * Whether a hex's ground Location is Controlled apart from the hex (`ControlState.ground`): full ASL, where a unit in
     * another Location of the hex keeps the hex from a side that holds its ground Location (ASLRB A26.11, A26.13). False in
     * the Starter Kit: a hex is one Location, Controlled with the hex.
     */
    'control.groundApart': { ctx: Record<string, never>; value: boolean };
    /** Recorded Control as `viewer` may see it, when a ruleset keeps its own view of it (full ASL A26.15); null: `shownControl`. */
    'control.view': { ctx: { stored: ControlState; viewer: SideId | null }; value: ControlState | null };
    /** Casualty VP value of an eliminated unit. */
    'vp.casualty': { ctx: { unit: PieceId }; value: number };
    /** Extra fields a default (AI/test) setup action carries, e.g. Gun Covered Arcs. */
    'setup.defaults': { ctx: { side: SideId; todo: PieceId[]; placements: Record<PieceId, HexId> }; value: Record<string, unknown> };
    /**
     * Other legal setups beside the default one (`action`), for random play: a ruleset's own setup choices (full ASL: 5/8"
     * "?", A12.2). The default stays the first offer, the one the computer opponent builds on. None by default.
     */
    'setup.variants': { ctx: { side: SideId; todo: PieceId[]; action: SetupAction }; value: SetupAction[] };
    /** Why a setup action's extra fields are illegal (after placements and SW assignments passed), or null. */
    /** The hexes a unit waiting to set up may be placed in, over its force's setup hexes (a Campaign Game's Setup Area). */
    'setup.placementHexes': { ctx: { piece: PieceId }; value: HexId[] };
    'setup.illegal': { ctx: { side: SideId; todo: PieceId[]; action: SetupAction }; value: string | null };
    /**
     * Why `unit` (with what it holds) may not set up in `hex` by a rule of another rule pack (a large Gun in a building),
     * or null. The default placement steers clear of such hexes; the setup action is still judged by 'setup.illegal'.
     */
    'setup.hexIllegal': { ctx: { side: SideId; unit: PieceId; hex: HexId; sw?: Record<PieceId, PieceId> }; value: string | null };
    /** Whether a victory condition another rule pack defines currently holds (null: nobody answers). */
    'vc.achieved': { ctx: { vc: VictoryCondition }; value: boolean | null };
    /** How many of a side's AFV in the hexes are mobile with a functioning MA (0 without the vehicle rules). */
    'area.armedMobileAfv': { ctx: { side: SideId; hexes: HexId[] }; value: number };
    /** Whether a vehicle's MA is functioning (neither malfunctioned nor disabled); null for a unit that is no vehicle or without the vehicle rules. */
    'vehicle.maFunctioning': { ctx: { unit: PieceId }; value: boolean | null };
    /** The winner of a game the victory conditions leave drawn, by an agreed special rule (C SSR 6); null: a draw. */
    'vc.drawBreak': { ctx: Record<string, never>; value: SideId | null };
    /** The casualty VP an `eliminateCvp` condition asks for in play (a special rule may set it). */
    'vc.cvp': { ctx: { vc: VictoryCondition & { kind: 'eliminateCvp' } }; value: number };
    /** Exit VP value of a unit. */
    'vp.exit': { ctx: { unit: PieceId }; value: number };
    /**
     * Whether a force's entering units may be kept back at their offboard setup (SSR "tactical
     * reserve"): how many, and when and where those kept back enter instead. Null: all must set up.
     */
    'setup.reserve': { ctx: { side: SideId; force: number }; value: ReserveRule | null };
  }
}


/**
 * What an entering unit has already expended per its force's card: a vehicle its MP (`mpSpent`, a number or "half"), else
 * the force's MF; anything else only MF (`mfSpent`), a number.
 */
export function entrySpentOf(def: CounterDef | undefined, setup: { mfSpent?: number; mpSpent?: number | 'half' }): number | 'half' | undefined {
  if (def && isVehicleDef(def)) return setup.mpSpent ?? setup.mfSpent;
  return setup.mfSpent;
}

export const SETUP_DECISION = 'setup';
/** RPh step (a): the ATTACKER sets up offboard all forces due to enter this Player Turn (SK1 3.1, 3.3). */
export const OFFBOARD_SETUP_DECISION = 'offboardSetup';

/** Units a player may hold back from an offboard setup, and when and where they enter instead. */
export interface ReserveRule {
  /** The Player Turn the units kept back enter on. */
  turn: number;
  /** Scenario edges they may enter from then. */
  edges: string[];
  /** The most that may be kept back. */
  mmc: number;
  smc: number;
  sw: number;
  /** The card's name for the rule, e.g. "SSR 2 (tactical reserve)". */
  label?: string;
}

/** The reserve rule for a piece's force, if the scenario has one. */
export const reserveRuleFor = (env: QueryEnv, p: Piece): ReserveRule | null => env.query('setup.reserve', { side: p.side, force: p.tags['force'] as number }, null);

/**
 * Why the units left unplaced at an offboard setup may not be kept back, or null: only a force
 * with a reserve rule may leave units behind, and no more MMC, SMC or SW (the weapons the
 * unplaced units will carry) than it allows.
 */
export function reserveIllegal(env: QueryEnv, side: SideId, todo: Piece[], placements: Record<PieceId, HexId>, sw: Record<PieceId, PieceId> = {}): string | null {
  const left = todo.filter((p) => !placements[p.id]);
  if (left.length === 0) return null;
  const byForce = new Map<number, Piece[]>();
  for (const p of left) byForce.set(p.tags['force'] as number, [...(byForce.get(p.tags['force'] as number) ?? []), p]);
  for (const [fi, pieces] of byForce) {
    const rule = env.query('setup.reserve', { side, force: fi }, null);
    if (!rule) return 'Place every unit before confirming';
    const leftIds = new Set(pieces.map((p) => p.id));
    const mmcN = pieces.filter((p) => mmc(env, p)).length;
    const smcN = pieces.filter((p) => smc(env, p)).length;
    // A weapon stays with the unit holding it unless the setup hands it to another.
    const swN = Object.values(env.state.pieces).filter((w) => w.loc.kind === 'held' && defOf(env, w).kind === 'sw' && leftIds.has(sw[w.id] ?? w.loc.by)).length;
    if (mmcN > rule.mmc || smcN > rule.smc || swN > rule.sw) {
      return `At most ${rule.mmc} MMC, ${rule.smc} SMC and ${rule.sw} SW may be kept back${rule.label ? ` (${rule.label})` : ''}: ${mmcN} MMC, ${smcN} SMC and ${swN} SW are unplaced`;
    }
  }
  return null;
}

const CONTROL = 'sk1.control';
/**
 * Control has three tiers (ASLRB A26.11–26.14): Locations, hexes and buildings. A hex is Controlled from its
 * ground level (A26.13), a building from any non-rooftop level (A26.14). A hex's ground Location is Controlled
 * with the hex; `locations` holds only the other Locations (upper levels), so it is never written in the Starter
 * Kit, which plays at ground level. Full ASL keeps the ground Location apart where it differs from the hex (`ground`).
 * Only hex and building Control are shown for now.
 */
/** Where a unit's Control counts: an upper-level Location (A26.11), its hex (A26.13), its building (A26.14). */
export type ControlScope = 'location' | 'hex' | 'building';

export interface ControlState {
  hexes: Record<HexId, SideId>;
  buildings: Record<string, SideId>;
  /** Hexes an AFV Controls only while it sits there (SK4 Definitions): the controller to revert to (null: nobody). */
  afv?: Record<HexId, SideId | null>;
  /** Control of the Locations above ground level (ASLRB A26.11); absent when there is none. */
  locations?: Record<LocId, SideId>;
  /**
   * Full ASL: Control of a hex's ground Location where it is not the hex's (ASLRB A26.11, A26.13): a side's armed Good Order
   * MMC took the ground Location while an armed enemy unit in another Location of the hex kept the hex from it (A26.11 EX:
   * "gaining Control of that Location ... but not of the hex due to the 4-4-7 in the upper level"). Elsewhere the ground
   * Location is Controlled with its hex (`groundControlOf`). Absent when there is none; never in the Starter Kit.
   */
  ground?: Record<HexId, SideId>;
}

/** Who Controls the ground Location of `hex` (ASLRB A26.11): its own record where it differs from the hex's, else the hex's. */
export const groundControlOf = (c: ControlState, hex: HexId): SideId | undefined => c.ground?.[hex] ?? c.hexes[hex];

/**
 * Who Controls a Location (ASLRB A26.11): the ground Location with its hex (`groundControlOf`); any other Location by its
 * own record, gained by occupying it (or by Mopping Up, A12.153), else as at scenario start ("all Locations/hexes/buildings
 * within its set-up area"). Control of the hex or the building never hands over an upper level not entered (A26.11 EX: the
 * German "gains Control of that Location ... but not of the hex due to the 4-4-7 in the upper level"; "the Russian would
 * Control the upper level Locations of V2 and V3, while the German player would Control the building, all its hexes, and
 * all other Locations"). Read from the state in hand: a seat's view gives its known Control (A26.15).
 */
export function locationControlOf(env: QueryEnv, loc: LocId): SideId | undefined {
  const { hex, level, sub } = parseLoc(loc);
  const h = statics(env).map.hex(hex)?.id ?? hex;
  const c = controlState(env);
  if (!level && !sub) return groundControlOf(c, h);
  return c.locations?.[locId(h, level, sub)] ?? startControl(env).hexes[h];
}

/**
 * The building Locations of a hex: its ground Location and each of its levels, cellar included (B23.2, B23.41). A Sewer
 * (B8.2), Crest (B20.9) or pillbox (B30) Location is a Location of the hex but not of its building; a rooftop (B23.8) is
 * left out as A26.14 leaves it out of Building Control.
 */
export const buildingLocationsOf = (env: QueryEnv, hex: HexId): LocId[] => locationsOf(env, hex).filter((l) => !parseLoc(l).sub);
/**
 * Control as recorded: what was gained in play (and the card's own at-start Control). Writers of Control build on this,
 * not on `controlState`, so that the setup areas' start Control adds no event: decision ids count events, and recorded
 * games keep replaying.
 */
export const storedControl = (env: QueryEnv): ControlState => (env.state.ext[CONTROL] as ControlState | undefined) ?? { hexes: {}, buildings: {} };

/**
 * Recorded Control as `viewer` may see it. "Control of a Location/hex/building by a concealed or HIP armed unit need
 * not be declared until game end" (ASLRB A26.15): Control a side holds only through units hidden from the viewer (a
 * HIP unit, SK2) is left out, so a hidden unit's hex is not named by the record its setup wrote; the viewer reads the
 * setup-area Control in its place (`controlState`). An AFV's hold ends where its vehicles are hidden: the hex shows the
 * Control it reverts to (SK4 Definitions). Units still concealed but on the board under a "?" are seen, so theirs shows.
 * Pure in the state, and the same on a view already redacted (no hidden piece is left in it to judge by).
 */
function shownControl(env: QueryEnv, c: ControlState, viewer: SideId | null): ControlState {
  const sideAt = new Map<string, { seen: Set<SideId>; unseen: Set<SideId> }>();
  const note = (k: string, side: SideId, seen: boolean) => {
    const e = sideAt.get(k) ?? { seen: new Set<SideId>(), unseen: new Set<SideId>() };
    (seen ? e.seen : e.unseen).add(side);
    sideAt.set(k, e);
  };
  for (const p of Object.values(env.state.pieces)) {
    if (p.loc.kind !== 'hex') continue;
    // Seen whole, or as a "?" (a stand-in, or one already in a redacted view).
    const seen = p.defId === UNKNOWN_DEF_ID || isVisibleTo(env, p, viewer) || !!env.query('piece.standIn', { piece: p.id, viewer }, null);
    note(p.loc.hex, p.side, seen);
    if (!isGroundLoc(locKey(p.loc))) note(locKey(p.loc), p.side, seen);
  }
  if (![...sideAt.values()].some((e) => e.unseen.size > 0)) return c;
  /** Every unit of `side` at these keys is hidden from the viewer (and there is one). */
  const onlyHidden = (keys: string[], side: SideId) => keys.some((k) => sideAt.get(k)?.unseen.has(side)) && !keys.some((k) => sideAt.get(k)?.seen.has(side));
  let out = c;
  const edit = <K extends 'hexes' | 'buildings' | 'locations'>(key: K, k: string, v: SideId | undefined) => {
    const rec = { ...((out[key] as Record<string, SideId> | undefined) ?? {}) };
    if (v === undefined) delete rec[k];
    else rec[k] = v;
    out = { ...out, [key]: rec };
  };
  for (const [h, former] of Object.entries(c.afv ?? {})) {
    const side = c.hexes[h];
    if (!side || side === viewer || !onlyHidden([h], side)) continue;
    const afv = { ...out.afv };
    delete afv[h];
    out = { ...out, afv };
    edit('hexes', h, former ?? undefined);
  }
  for (const [h, side] of Object.entries(out.hexes)) if (side !== viewer && !(h in (c.afv ?? {})) && onlyHidden([h], side)) edit('hexes', h, undefined);
  const buildings = buildingHexes(statics(env).map);
  for (const [b, side] of Object.entries(c.buildings)) if (side !== viewer && onlyHidden(buildings.get(b) ?? [], side)) edit('buildings', b, undefined);
  for (const [loc, side] of Object.entries(c.locations ?? {})) if (side !== viewer && onlyHidden([loc], side)) edit('locations', loc, undefined);
  if (out.afv && Object.keys(out.afv).length === 0) {
    const { afv: _afv, ...rest } = out;
    void _afv;
    out = rest;
  }
  if (out.locations && Object.keys(out.locations).length === 0) {
    const { locations: _l, ...rest } = out;
    void _l;
    out = rest;
  }
  return out;
}

/** Whether a Control record holds no Control at all. */
export function controlEmpty(c: ControlState): boolean {
  return !Object.keys(c.hexes).length && !Object.keys(c.buildings).length && !Object.keys(c.afv ?? {}).length && !Object.keys(c.locations ?? {}).length;
}

/** Recorded Control as `viewer` may see it: a ruleset's own view (`control.view`, full ASL A26.15), else `shownControl`. */
function controlShownTo(env: QueryEnv, c: ControlState, viewer: SideId | null): ControlState {
  return env.query('control.view', { stored: c, viewer }, null) ?? shownControl(env, c, viewer);
}

/**
 * Control now: what each side had at scenario start from its setup area (`setupAreaControl`, A26.11), overlaid by
 * what is recorded (`storedControl`), then passed through the rules that amend Control (`control.adjust`: a building
 * wholly rubbled is nobody's, B24.1). A hex whose recorded Control is withdrawn (an AFV leaving) is back to its start.
 */
export const controlState = (env: QueryEnv): ControlState => {
  const cached = MERGED.get(env.state);
  if (cached) return cached;
  const stored = env.state.ext[CONTROL] as ControlState | undefined;
  const start = startControl(env);
  const merged: ControlState = stored ? { ...stored, hexes: { ...start.hexes, ...stored.hexes }, buildings: { ...start.buildings, ...stored.buildings } } : start;
  const out = env.query('control.adjust', { next: merged, prev: stored ?? { hexes: {}, buildings: {} } }, merged);
  MERGED.set(env.state, out);
  return out;
};
const MERGED = new WeakMap<object, ControlState>();
const START = new WeakMap<object, ControlState>();
const startControl = (env: QueryEnv): ControlState => {
  const st = statics(env);
  let c = START.get(st);
  if (!c) START.set(st, (c = setupAreaControl(env)));
  return c;
};

/**
 * Every hex a side Controls, for display: hex control plus every hex of a Controlled building
 * (SK1 2.0 "Control": a Good Order MMC gains the hex or building it occupies with no enemy
 * unit present; control persists until the enemy gains it).
 */
export function controlledHexes(env: QueryEnv): Record<HexId, SideId> {
  const ctl = controlState(env);
  const out: Record<HexId, SideId> = {};
  for (const h of statics(env).map.hexes()) {
    const b = h.buildingId ? ctl.buildings[h.buildingId] : undefined;
    const side = ctl.hexes[h.id] ?? b;
    if (side) out[h.id] = side;
  }
  return out;
}

/**
 * The control chits to draw: Control of the hexes the victory conditions turn on, read as they read it.
 * A `controlHexes` condition, and a `vpTally` source of Controlled hexes, count hex Control alone (ASLRB
 * A26.13: only an MMC in the hex gains it), so only those hexes get a chit, and only once entered. A
 * `controlBuildings` condition shows each of its buildings' hexes under the building's Control (A26.14).
 * A `custom` condition is opaque: every Controlled hex shows. Hexes no condition names show nothing,
 * however many a side walked through.
 */
export function controlChits(env: QueryEnv, scenario: ScenarioDef): Record<HexId, SideId> {
  const map = statics(env).map;
  const ctl = controlState(env);
  const hexes = new Set<HexId>();
  const buildings = new Set<string>();
  let everything = false;
  const walk = (vc: VictoryCondition): void => {
    switch (vc.kind) {
      case 'controlHexes':
        for (const h of vc.hexes) hexes.add(map.hex(h)?.id ?? h);
        break;
      case 'vpTally':
        for (const src of vc.sources) if (src.kind === 'controlledHexes') for (const h of src.hexes) hexes.add(map.hex(h)?.id ?? h);
        break;
      case 'controlBuildings':
        for (const b of vc.buildings) buildings.add(b);
        break;
      case 'custom':
        everything = true;
        break;
      case 'all':
      case 'any':
        vc.of.forEach(walk);
        break;
      default:
        break;
    }
  };
  scenario.victory.forEach(walk);
  if (everything) return controlledHexes(env);
  const out: Record<HexId, SideId> = {};
  for (const h of map.hexes()) {
    if (h.buildingId && buildings.has(h.buildingId) && ctl.buildings[h.buildingId]) out[h.id] = ctl.buildings[h.buildingId]!;
    if (hexes.has(h.id) && ctl.hexes[h.id]) out[h.id] = ctl.hexes[h.id]!;
  }
  return out;
}

/**
 * Whether Control matters to this scenario's victory conditions, so the client knows whether to
 * draw control chits at all. Control is still tracked either way (SK1 2.0); this only governs
 * display. `custom` conditions are opaque, so they count as caring about Control.
 */
export function controlMatters(scenario: ScenarioDef): boolean {
  const walk = (vc: VictoryCondition): boolean => {
    switch (vc.kind) {
      case 'controlHexes':
      case 'controlBuildings':
      case 'custom':
        return true;
      case 'all':
      case 'any':
        return vc.of.some(walk);
      default:
        return false;
    }
  };
  return scenario.victory.some(walk);
}

const EXITED = 'sk1.exited';
/** A combined scenario's result by part, recorded as it ends (`victoryResult`). */
export const VC_RESULT = 'sk1.vcResult';
const CASUALTIES = 'sk1.casualties';

/**
 * One line of a side's casualty ledger: a unit eliminated, or a squad Casualty Reduced to a
 * half-squad (worth 1 CVP; the half-squad's own elimination is a second line). `defId` is the
 * counter the unit was when the loss was taken.
 */
export interface Casualty {
  unit: PieceId;
  side: SideId;
  /**
   * Full ASL adds 'captured' (CVP to the captor while the unit is a prisoner, ASLRB A26.222; doubled at the scenario end,
   * A20.1) and 'released' (those CVP lost again, a negative `vp`, when it escapes or is freed).
   */
  kind: 'eliminated' | 'reduced' | 'captured' | 'released';
  defId: string;
  vp: number;
  turn: number;
  phase: string;
  reason: string;
  /**
   * Full ASL: a 'captured' row that doubles a capture: as the scenario ends, for a prisoner still under guard or a Gun
   * still captured (`end`, ASLRB A20.1, A26.222), or at once for a prisoner eliminated by its own side's fire (`ownFire`,
   * A20.54).
   */
  double?: 'end' | 'ownFire';
}

/**
 * The Casualty VP an elimination books, as the piece was just before it left play: full ASL values a piece by what it is
 * when eliminated (ASLRB A26.21: a malfunctioned MA, a prisoner's former counter) and books a captured Gun's loss to the
 * side it was captured from (A26.222), which the eliminated piece, its tags gone, no longer shows.
 */
export interface EliminatedCvp {
  side: SideId;
  vp: number;
}

/**
 * Whether `viewer` may see which counter a casualty row's unit was: the unit, and each piece holding or guarding it, seen by
 * him and inspectable (ASLRB A12.16).
 */
function casualtyShownTo(env: QueryEnv, unit: PieceId, viewer: SideId | null): boolean {
  let p: Piece | undefined = env.state.pieces[unit];
  for (let k = 0; p && k < 8; k++) {
    if (p.side === viewer) return true;
    if (!isVisibleTo(env, p, viewer) || !env.query('piece.inspectableBy', { piece: p.id, viewer }, true)) return false;
    if (p.loc.kind !== 'held' && p.loc.kind !== 'guarded' && p.loc.kind !== 'aboard') return true;
    p = env.state.pieces[p.loc.by];
  }
  return true;
}

/** Casualties taken by `side` (every side when omitted), in the order they happened. */
export const casualties = (env: QueryEnv, side?: SideId): Casualty[] =>
  ((env.state.ext[CASUALTIES] as Casualty[] | undefined) ?? []).filter((c) => side === undefined || c.side === side);

/** MMC (squads, half-squads and crews) `side` has lost: eliminated, a Casualty Reduction to a half-squad not counting (LMA5's VC). */
export const mmcLost = (env: QueryEnv, side: SideId): Casualty[] =>
  casualties(env, side).filter((c) => {
    const d = statics(env).counters[c.defId];
    return c.kind === 'eliminated' && !!d && isMmcDef(d);
  });

/**
 * The building in which `side` has a unit of every group of a `forcesInBuilding` condition, if any: MMC or SMC on the
 * map, whatever their state, each counted for the scenario force it was created with.
 */
export function buildingWithForces(env: QueryEnv, vc: VictoryCondition & { kind: 'forcesInBuilding' }): string | null {
  const sc = statics(env).scenario;
  const map = statics(env).map;
  const found = new Map<string, Set<number>>();
  for (const p of Object.values(env.state.pieces).sort(byId)) {
    if (p.side !== vc.side || p.loc.kind !== 'hex' || !(mmc(env, p) || smc(env, p))) continue;
    const b = map.hex(p.loc.hex)?.buildingId;
    const force = sc.forces[p.tags['force'] as number]?.id;
    if (!b || !force) continue;
    vc.groups.forEach((g, gi) => {
      if (g.forces.includes(force)) found.set(b, (found.get(b) ?? new Set()).add(gi));
    });
  }
  for (const [b, groups] of [...found].sort(([x], [y]) => (x < y ? -1 : 1))) if (groups.size === vc.groups.length) return b;
  return null;
}

/**
 * CVP totals the scenario's victory conditions turn on, keyed by the side amassing them: an
 * `eliminateCvp` goal wins for that side, a `cvpBelow` cap on the other side denies them the game.
 */
/** Every condition of the scenario, those inside `all`/`any` included (each keeps its own `side`). */
export function victoryLeaves(scenario: ScenarioDef): VictoryCondition[] {
  return scenario.victory.flatMap(function leaves(vc: VictoryCondition): VictoryCondition[] {
    return vc.kind === 'all' || vc.kind === 'any' ? vc.of.flatMap(leaves) : [vc];
  });
}

/** The exit VP condition of a side, also when it is one part of an `all` ("exit 9 VP provided ..."). */
export function exitVpCondition(scenario: ScenarioDef, side: SideId): (VictoryCondition & { kind: 'exitVp' }) | undefined {
  return victoryLeaves(scenario).find((v): v is VictoryCondition & { kind: 'exitVp' } => v.kind === 'exitVp' && v.side === side);
}

export function cvpThresholds(scenario: ScenarioDef, env?: QueryEnv): { side: SideId; cvp: number; effect: 'wins' | 'denies' }[] {
  const other = (side: SideId) => scenario.sides.find((s) => s.side !== side)?.side ?? side;
  const out: { side: SideId; cvp: number; effect: 'wins' | 'denies' }[] = [];
  const walk = (vc: VictoryCondition) => {
    if (vc.kind === 'all' || vc.kind === 'any') vc.of.forEach(walk);
    else if (vc.kind === 'eliminateCvp') out.push({ side: vc.side, cvp: env ? cvpGoal(env, vc) : vc.cvp, effect: 'wins' });
    else if (vc.kind === 'cvpBelow') out.push({ side: other(vc.side), cvp: vc.cvp, effect: 'denies' });
  };
  scenario.victory.forEach(walk);
  return out;
}

/**
 * The casualty VP an `eliminateCvp` condition asks for in this game: the card's number, unless a
 * special rule sets it in play (S20's Chart 1 roll; Infinity until it is made).
 */
export const cvpGoal = (env: QueryEnv, vc: VictoryCondition & { kind: 'eliminateCvp' }): number => env.query('vc.cvp', { vc }, vc.cvp);

/** Deterministic piece ids for a scenario force entry. */
export function forcePieceIds(side: SideId, forceIdx: number, unitIdx: number, def: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => `${side}.${forceIdx}.${unitIdx}.${def}.${i + 1}`);
}

export type SetupAction = Action & {
  /** Personnel → Location (a hex id at ground level; ASLRB A2.8), or the offboard hex of entering units. */
  placements: Record<PieceId, LocId>;
  /** SW → possessing personnel. */
  sw?: Record<PieceId, PieceId>;
  /**
   * Guns being set up: their Covered Arc (hexspine 0–5), whether they use Hidden Initial Placement (SK2), and (full ASL)
   * whether one qualified for Emplacement sets up non-Emplaced (ASLRB C11.3).
   */
  guns?: Record<
    PieceId,
    {
      ca: number;
      hip?: boolean;
      notEmplaced?: boolean;
      /** Full ASL: the Gun starts hooked up to this vehicle of the same setup (ASLRB C10.1, C11.3). */
      tow?: PieceId;
      /** Full ASL: the Gun starts en portee on this vehicle (ASLRB C10.5), its CA the vehicle's VCA or, with `rear`, its rear. */
      portee?: PieceId;
      rear?: boolean;
    }
  >;
  /** Vehicles being set up: the Vehicle Covered Arc, a turret's own arc when it differs, and whether the crew starts Crew Exposed (SK3). */
  vehicles?: Record<PieceId, { vca: number; tca?: number; ce?: boolean; dugIn?: boolean; /** Full ASL: set up in Bypass along hexside `side` of its hex, its CAFP corner `cafp` (Q&A to A2.9 & D2.34). */ bypass?: { side: number; cafp: number } }>;
  /** Personnel set up hidden with their weapons, where a special rule allows it (S23 SSR 1, `hidden-units`). */
  hidden?: PieceId[];
  /** Personnel set up under an OB concealment counter (SK4 8.3): in Concealment Terrain, one counter per stack. */
  concealed?: PieceId[];
  /** Personnel set up beneath a foxhole, trench or Wire counter in their hex (full ASL B27.1, B27.51, B26.4; the `fortifications` special rule). */
  beneath?: PieceId[];
  /** Weapons that start the scenario dismantled at their owner's option (full ASL A9.8, `asl/dismantled.ts`). */
  dm?: PieceId[];
  /** An entry queue's units in the order they were placed, first to enter first (`setup.queue` of an entering force). */
  queue?: PieceId[];
};

/** Procedure run after a setup's placements are applied: (ctx, action, decision). Other rule packs wrap it (Guns). */
export const SETUP_PLACED = 'sk1.scenario.placed';

/** Reinforcements set up on the map hexes their card names, as their side's RPh begins (ASLRB A2.51). */
export interface AppearedEvent {
  side: SideId;
  units: PieceId[];
  hexes: HexId[];
}
/** Reinforcements due to appear that none of their hexes could take: they come on the given Game Turn (ASLRB A2.5). */
export interface AppearDelayedEvent {
  side: SideId;
  units: PieceId[];
  turn: number;
}
export type SetupPlacedFn = (ctx: Ctx, action: SetupAction, decision: Decision) => void;

function setupHexes(force: ScenarioForce): HexId[] | null {
  return force.setup.kind === 'hexes' || force.setup.kind === 'area' ? force.setup.hexes : null;
}

/**
 * The groups a unit of a `joinsAnyOf` force may still set up with, in setup step order: those of the step it is offered
 * in now (`SETUP_WITH`, else the earliest step), and the later ones. Null for any other unit.
 */
function joinGroups(env: QueryEnv, p: Piece): { now: ScenarioForce[]; later: number | null } | null {
  const ids = forceOf(env, p)?.joinsAnyOf;
  if (!ids?.length) return null;
  const forces = statics(env).scenario.forces.filter((f) => ids.includes(f.id ?? ''));
  const steps = [...new Set(forces.map(setupStepOf))].sort((a, b) => a - b);
  const at = typeof p.tags[SETUP_WITH] === 'number' ? (p.tags[SETUP_WITH] as number) : steps[0]!;
  return { now: forces.filter((f) => setupStepOf(f) === at), later: steps.find((x) => x > at) ?? null };
}
/** Tag: the setup step a unit of a `joinsAnyOf` force is now offered in, once its earlier groups' steps passed it by. */
export const SETUP_WITH = 'setupWith';
/** The setup step a unit is placed in: its force's, or for a `joinsAnyOf` unit the step it is now offered in. */
const pieceStepOf = (env: QueryEnv, p: Piece): number => (typeof p.tags[SETUP_WITH] === 'number' ? (p.tags[SETUP_WITH] as number) : setupStepOf(forceOf(env, p)));
/** Whether a unit may be left unplaced in its present setup step: a `joinsAnyOf` unit with a later group still to set up. */
export const mayWaitForLaterGroup = (env: QueryEnv, p: Piece): boolean => p.loc.kind === 'offboard' && p.loc.edge === 'setup' && (joinGroups(env, p)?.later ?? null) !== null;

/** The building level a card sets a force up at (`setup.level`, full ASL: "3M2 (2nd Level)"), if any. */
const setupLevel = (force: ScenarioForce | undefined): number | undefined => (force?.setup.kind === 'hexes' ? force.setup.level : undefined);

/** Where a piece sets up in `hex`: the level its card names (ASLRB B23.421), else the hex (ground level). */
export const setupLocIn = (env: QueryEnv, p: Piece, hex: HexId): LocId => {
  const level = setupLevel(forceOf(env, p));
  return level && statics(env).map.hex(hex) ? `${hex}:${level}` : hex;
};

/** Default stacking cap used by the quick-start placement (and any force-specific limit). */
/** A card's own MMC-per-hex limit for a force; without one only the stacking limits apply (SK1 3.3). */
const maxMmcPerHex = (force: ScenarioForce) => (force.setup.kind === 'area' ? (force.setup.maxMmcPerHex ?? Infinity) : Infinity);

const forceOf = (env: QueryEnv, p: Piece) => statics(env).scenario.forces[p.tags['force'] as number]!;

/** Whether `p` belongs to an entry queue set up in the setup phase (`setup.queue`). */
const queued = (env: QueryEnv, p: Piece) => {
  const f = statics(env).scenario.forces[p.tags['force'] as number];
  return f?.setup.kind === 'enter' && !!f.setup.queue;
};

/** Whether the game is still in its setup phase. */
const settingUp = (env: QueryEnv) => env.state.decisions.some((d) => d.kind === SETUP_DECISION || d.data?.['phase'] === 'setup');

/** Entering units of `side` due this Player Turn that are not yet set up offboard (in the setup phase: its entry queues'). */
function dueOffboard(env: QueryEnv, side: SideId): Piece[] {
  const setup = settingUp(env);
  return Object.values(env.state.pieces)
    .filter(
      (p) =>
        p.side === side &&
        p.loc.kind === 'offboard' &&
        !p.loc.hex &&
        (setup ? queued(env, p) : p.tags['entryTurn'] === env.state.turn) &&
        p.loc.edge !== 'setup' &&
        !hasLeftMap(p),
    )
    .sort(byId);
}

/** The piece tag of a unit's place in its entry queue's column (1: first to enter). */
export const QUEUE_POS = 'queuePos';

function setQueue(ctx: Ctx, todo: Piece[], a: SetupAction) {
  const map = statics(ctx).map;
  const order = [...new Set([...(a.queue ?? []).filter((id) => a.placements[id]), ...Object.keys(a.placements).sort()])];
  const seen = new Map<HexId, number>();
  for (const id of order) {
    const p = todo.find((x) => x.id === id);
    if (!p) continue;
    const f = forceOf(ctx, p);
    if (f.setup.kind !== 'enter' || !f.setup.queue) continue;
    const off = hexOfLoc(a.placements[id]!);
    const lane = (f.setup.hexes ?? []).find((h) => map.offboardNeighbors(off).onboard.includes(map.hex(h)?.id ?? h)) ?? null;
    const pos = (seen.get(off) ?? 0) + 1;
    seen.set(off, pos);
    const base = typeof p.tags['entryMfSpent'] === 'number' ? (p.tags['entryMfSpent'] as number) : 0;
    const extra = (pos - 1) * (f.setup.queue.mpPerHex ?? 1);
    setTags(ctx, id, { [QUEUE_POS]: pos, ...(lane ? { entryHexes: map.hex(lane)?.id ?? lane } : {}), ...(extra ? { entryMfSpent: base + extra } : {}) });
  }
}

/** Why `unit` may not begin to enter yet: a unit ahead of it in its entry queue's column is still offboard (`setup.queue`). */
export function queueBlocked(env: QueryEnv, unit: PieceId): string | null {
  const p = env.state.pieces[unit];
  const pos = p?.tags[QUEUE_POS];
  if (!p || typeof pos !== 'number' || p.loc.kind !== 'offboard' || !p.loc.hex) return null;
  const at = p.loc.hex;
  const ahead = Object.values(env.state.pieces).find((x) => x.side === p.side && x.loc.kind === 'offboard' && x.loc.hex === at && typeof x.tags[QUEUE_POS] === 'number' && (x.tags[QUEUE_POS] as number) < pos);
  return ahead ? 'Units enter in the order they were set up offboard: one ahead of it in its column has not entered yet (SSR)' : null;
}

/** The pieces a setup decision asks its owner to place (a side's "set up last" forces in their own, later decision). */
export function piecesToPlace(env: QueryEnv, d: Decision): Piece[] {
  if (d.kind === SETUP_DECISION) return unplaced(env, d.owner, decisionStep(d));
  if (d.kind === OFFBOARD_SETUP_DECISION) return dueOffboard(env, d.owner);
  return [];
}

/**
 * Hexes a piece may be placed in: its force's setup hexes (any map hex if unrestricted), or for
 * entering units the offboard hexes along their entry edge (beside the allowed entry hexes, if any).
 */
/**
 * The setup hexes of each piece, per game state: the setup screen asks for them for every counter on every hex it
 * lights, and `placementIllegal` for every placement each time, so they are worked out once per state (a state is
 * never changed in place; a new one gets new answers).
 */
const placementCache = new WeakMap<object, Map<PieceId, { list: HexId[]; set: Set<HexId> }>>();
function cachedPlacement(env: QueryEnv, p: Piece): { list: HexId[]; set: Set<HexId> } {
  let byPiece = placementCache.get(env.state);
  if (!byPiece) placementCache.set(env.state, (byPiece = new Map()));
  // The piece passed in may not be the state's own (a pending placement is a copy): keyed by what decides the answer.
  const key = `${p.id}|${p.loc.kind === 'offboard' ? p.loc.edge : p.loc.kind}`;
  let hit = byPiece.get(key);
  if (!hit) {
    const list = placementHexesOf(env, p);
    byPiece.set(key, (hit = { list, set: new Set(list) }));
  }
  return hit;
}

export function placementHexes(env: QueryEnv, p: Piece): HexId[] {
  // A copy: callers may sort or trim it.
  return [...cachedPlacement(env, p).list];
}

/** Whether `hex` is one of the piece's setup hexes (`placementHexes`), without a scan of the list. */
export const isPlacementHex = (env: QueryEnv, p: Piece, hex: HexId): boolean => cachedPlacement(env, p).set.has(hex);

function placementHexesOf(env: QueryEnv, p: Piece): HexId[] {
  const map = statics(env).map;
  if (p.loc.kind === 'offboard' && p.loc.edge === 'setup') {
    // Not where no unit may enter (S19's flooded grain), whatever area the card names. A rule may set the hexes of a unit
    // of its own (a Campaign Game's Retained unit sets up in its Setup Area).
    const join = joinGroups(env, p);
    const base = join ? [...new Set(join.now.flatMap((f) => setupHexes(f) ?? []))] : (setupHexes(forceOf(env, p)) ?? [...map.hexes()].map((h) => h.id));
    return env.query('setup.placementHexes', { piece: p.id }, base).filter((h) => terrainOf(env, h).mf !== Infinity);
  }
  // A force the card has appear on map hexes is set up on them, where a unit may enter (ASLRB A2.51).
  const appear = p.tags['appearHexes'] as string | undefined;
  if (appear !== undefined && p.loc.kind === 'offboard') return appear.split(',').filter((h) => !!map.hex(h) && terrainOf(env, h).mf !== Infinity);
  const edge = p.tags['entryEdge'] as string | undefined;
  if (!edge) return [];
  const allowed = (p.tags['entryHexes'] as string | undefined)?.split(',');
  // Units kept in reserve may have a choice of edges ("north and/or east"): 'N,E'.
  const along = edge.split(',').flatMap((e) => map.offboard(e));
  const hexes = along.filter((h) => !allowed || map.offboardNeighbors(h.id).onboard.some((n) => allowed.includes(n))).map((h) => h.id);
  if (!allowed) return hexes;
  // Infantry keep the stacking limits offboard (ASLRB A5.1): a force told to enter through one hex or a few ("any one
  // west edge hex", S68) waits in as many offboard hexes along the edge as it needs, walking along it to the entry hex
  // (A2.51). The area grows one offboard hex at a time each way until it holds the units due to enter there.
  const waiting = Object.values(env.state.pieces).filter((q) => q.side === p.side && q.tags['force'] === p.tags['force'] && q.tags['entryHexes'] === p.tags['entryHexes'] && q.tags['entryTurn'] === p.tags['entryTurn'] && !!mmc(env, q));
  const need = squadEquivalents(env, waiting);
  const out = new Set(hexes);
  const onEdge = new Set(along.map((h) => h.id));
  while (out.size && out.size * OPEN_STACK_LIMIT.se < need) {
    const more = [...out].flatMap((h) => map.offboardNeighbors(h).offboard).filter((h) => onEdge.has(h) && !out.has(h));
    if (!more.length) break;
    for (const h of more) out.add(h);
  }
  return [...out];
}

/** Personnel and vehicles already in a (map Location or offboard) hex, other than the pieces being placed. */
function occupants(env: QueryEnv, hex: LocId, side: SideId, exclude: Set<PieceId>): Piece[] {
  if (!statics(env).map.offboardHex(hex)) return unitsAt(env, hex, side).filter((p) => !exclude.has(p.id));
  return Object.values(env.state.pieces).filter(
    (p) => p.side === side && p.loc.kind === 'offboard' && p.loc.hex === hex && !exclude.has(p.id) && !!(mmc(env, p) || smc(env, p) || isVehicleDef(defOf(env, p))),
  );
}

/**
 * Why a (possibly partial) set of placements is illegal, or null. With `partial`, unplaced pieces
 * are allowed (for live feedback while a player is still placing).
 */
export function placementIllegal(env: QueryEnv, side: SideId, todo: Piece[], placements: Record<PieceId, LocId>, partial = false, sw: Record<PieceId, PieceId> = {}): string | null {
  const ids = new Set(todo.map((p) => p.id));
  for (const p of todo) {
    const loc = placements[p.id];
    if (!loc) {
      // A force with a reserve rule may leave units behind (`reserveIllegal` counts them).
      // A unit joining any of several groups may wait for a later group's step (`joinsAnyOf`).
      if (partial || reserveRuleFor(env, p) || mayWaitForLaterGroup(env, p)) continue;
      return 'Place every unit before confirming';
    }
    const hex = hexOfLoc(loc);
    if (!isPlacementHex(env, p, hex)) return `${hex} is not a setup hex for this unit`;
    // Above ground level only where the hex has that Location (full ASL upper building levels), and only Infantry.
    if (!isGroundLoc(loc) && (!locExists(env, loc) || !isPersonnelDef(defOf(env, p)))) return `${p.id} cannot set up at ${loc}`;
    // A card that names the level ("3M2 (2nd Level)") binds the unit to that Location of the hex (ASLRB B23.421).
    const level = setupLevel(forceOf(env, p));
    if (level && p.loc.kind === 'offboard' && p.loc.edge === 'setup' && loc !== `${hex}:${level}`) return `${p.id} sets up on Level ${level} of ${hex}`;
    // Not in a hex the enemy already holds, where overlapping setup areas meet (S7): play would open in Melee. A
    // hidden enemy (HIP, sk2/hip.ts) does not bar it, or the refusal would give its hex away.
    if (statics(env).map.hex(hex) && unitsInHex(env, hex, otherSide(env.state, side)).some((e) => e.tags['hip'] !== true)) return `${hex} is held by the enemy`;
  }
  for (const id of Object.keys(placements)) if (!ids.has(id)) return `${id} is not being set up`;
  // Per-force MMC-per-hex limits (e.g. "no more than one MMC per hex").
  const forceMmc = new Map<string, number>();
  for (const p of todo) {
    const hex = placements[p.id] && hexOfLoc(placements[p.id]!);
    if (!hex || !mmc(env, p)) continue;
    const k = `${p.tags['force']}|${hex}`;
    forceMmc.set(k, (forceMmc.get(k) ?? 0) + 1);
    const cap = maxMmcPerHex(forceOf(env, p));
    if (forceMmc.get(k)! > cap && forceOf(env, p).setup.kind === 'area') return `No more than ${cap} MMC per hex (${hex})`;
  }
  // Stacking per Location (ASLRB A5.1; the hex in the Starter Kit).
  const byLoc = new Map<LocId, Piece[]>();
  for (const p of todo) {
    const loc = placements[p.id];
    if (loc) byLoc.set(loc, [...(byLoc.get(loc) ?? []), p]);
  }
  for (const [hex, placed] of byLoc) {
    const offboard = !!statics(env).map.offboardHex(hex) && !statics(env).map.hex(hex);
    const all = [...occupants(env, hex, side, ids), ...placed];
    const se = squadEquivalents(env, all);
    // Infantry stacking binds offboard too: ASLRB A5.1, the limits are exceeded "never during initial or offboard
    // setup"; A2.51 places offboard units on real hexes. Offboard is Open Ground (SK4 3.3), so no terrain lowers it.
    const limit = offboard ? OPEN_STACK_LIMIT : stackLimit(env, hex, side);
    if (se > limit.se) return `Stacking limit exceeded in ${hex} (${limit.se} squad-equivalents)`;
    if (all.filter((p) => smc(env, p)).length > limit.smc) return `Too many leaders in ${hex} (${limit.smc} SMC)`;
    // A SMC may possess any number of SW but never portage more than two PP (SK1 4.0, ASLRB A4.42, A4.43). On the map
    // it can drop the excess in its MPh; offboard it has no Location to drop it in, so it could never enter.
    if (offboard) {
      for (const p of placed.filter((u) => smc(env, u))) {
        const carried = carriedWith(env, p.id, sw);
        const pp = carried.reduce((n, w) => n + ppOf(env, w), 0);
        if (pp > 2) return `The ${defName(env, p.defId)} could not enter carrying ${carried.map((w) => defName(env, w.defId)).join(' and ')} (${pp} PP): a SMC may never carry more than 2 PP (${ruleRef(env, 'SK1 4.0', 'ASLRB A4.42')}). Give a squad the weapons he cannot carry`;
      }
    }
    // Each side may have one vehicle in a hex (SK4 2.0 Stacking Limits, 3.3.2), but only "at the end of the MPh": a
    // vehicle never ends one offboard (it must enter or is eliminated), so offboard vehicles may share a hex (ASLRB A5.2 only penalises vehicle overstacking).
    if (!offboard && all.filter((p) => isVehicleDef(defOf(env, p)) && !p.tags['wreck']).length > 1) return `Only one vehicle per side may be in ${hex}`;
  }
  // The card's setup constraints bind the units setting up on the map, never reinforcements set up offboard later in
  // the game (LMA2: two German HS that have since moved adjacent do not bar the Turn 2 reinforcements).
  if (todo.length && todo.every((p) => p.loc.kind === 'offboard' && p.loc.edge !== 'setup')) return null;
  return constraintViolation(env, side, placements, partial, sw);
}

/**
 * Where a piece of the side stands for setup constraints: the hex of its placement, its hex, or its holder's.
 * The card constraints speak of hexes (distances, terrain, "share a hex"), whatever the level.
 */
function setupPosition(env: QueryEnv, p: Piece, placements: Record<PieceId, LocId>, sw: Record<PieceId, PieceId> = {}): HexId | null {
  // A weapon the setup hands to another unit stands where that unit does.
  const by = sw[p.id] ?? (p.loc.kind === 'held' ? p.loc.by : null);
  if (by) {
    const h = env.state.pieces[by];
    return h ? setupPosition(env, h, placements, sw) : null;
  }
  if (placements[p.id]) return hexOfLoc(placements[p.id]!);
  return p.loc.kind === 'hex' ? p.loc.hex : null;
}

const defName = (env: QueryEnv, def: string) => {
  const d = statics(env).counters[def];
  if (!d) return def;
  if (d.kind === 'gun') return `${d.caliber}${d.barrel ?? ''} ${d.type} Gun`;
  if (d.kind === 'leader') return `${d.morale}${d.leadership > 0 ? '+' : '-'}${Math.abs(d.leadership)} leader`;
  if (d.kind === 'sw') return d.type;
  if (d.kind === 'vehicle') return d.name;
  if (d.kind === 'unknown') return '?';
  if (d.kind === 'horse') return 'Horse';
  return `${d.fp}-${d.range}-${d.morale}${d.kind === 'hs' ? ' HS' : d.kind === 'crew' ? ' crew' : ''}`;
};

/**
 * Why the side's setup breaks a force's card constraints (distance from buildings, Gun spacing,
 * nationalities not sharing a hex), or null. With `partial`, rules that need every piece placed
 * ("within 5 hexes of another Gun") wait until they all are.
 */
export function constraintViolation(env: QueryEnv, side: SideId, placements: Record<PieceId, LocId>, _partial = false, sw: Record<PieceId, PieceId> = {}): string | null {
  const sc = statics(env).scenario;
  const map = statics(env).map;
  const pieces = Object.values(env.state.pieces).filter((p) => p.side === side && p.loc.kind !== 'eliminated').sort(byId);
  const at = (p: Piece) => setupPosition(env, p, placements, sw);
  const buildingHexes = [...map.hexes()].filter((h) => !!h.buildingId);
  for (const [fi, force] of sc.forces.entries()) {
    if (force.side !== side || force.setup.kind === 'enter' || force.setup.kind === 'scatter' || !force.setup.constraints) continue;
    for (const c of force.setup.constraints) {
      switch (c.kind) {
        case 'awayFromBuildings': {
          for (const p of pieces.filter((x) => c.defs.includes(x.defId))) {
            const hex = at(p);
            if (!hex) continue;
            const near = buildingHexes.find((b) => map.distance(b.id, hex) < c.atLeast);
            if (near) return `${defName(env, p.defId)} in ${hex} must be at least ${c.atLeast} hexes from every building (${near.id})`;
          }
          break;
        }
        case 'spacing': {
          const placed = pieces.filter((x) => c.defs.includes(x.defId)).map((p) => ({ p, hex: at(p) }));
          const located = placed.filter((x): x is { p: Piece; hex: HexId } => !!x.hex);
          for (const a of located) {
            for (const b of located) {
              if (a.p.id >= b.p.id) continue;
              const d = map.distance(a.hex, b.hex);
              if (c.atLeast !== undefined && d < c.atLeast) {
                // "with no more than one MMC per hex and not adjacent to any other MMC" (S17) names several defs.
                if (a.p.defId !== b.p.defId) return `${defName(env, a.p.defId)} and ${defName(env, b.p.defId)} must be at least ${c.atLeast} hexes apart (${a.hex}, ${b.hex})`;
                if (d === 0) return `${defName(env, a.p.defId)}s may not share a hex (${a.hex})`;
                return c.atLeast === 2
                  ? `${defName(env, a.p.defId)}s may not be adjacent to each other (${a.hex}, ${b.hex})`
                  : `${defName(env, a.p.defId)}s must be at least ${c.atLeast} hexes apart (${a.hex}, ${b.hex})`;
              }
            }
          }
          if (c.withinOfAnother !== undefined && located.length === placed.length && located.length > 1) {
            for (const a of located) {
              const ok = located.some((b) => b.p.id !== a.p.id && map.distance(a.hex, b.hex) <= c.withinOfAnother!);
              if (!ok) return `${defName(env, a.p.defId)} in ${a.hex} must be within ${c.withinOfAnother} hexes of at least one other`;
            }
          }
          break;
        }
        case 'inFortifiedBuilding': {
          for (const p of pieces.filter((x) => x.tags['force'] === fi && isPersonnelDef(defOf(env, x)))) {
            const hex = at(p);
            if (!hex) continue;
            if (!env.query('hex.fortified', { hex }, false)) return `${defName(env, p.defId)} must set up in the fortified building (${hex})`;
          }
          break;
        }
        case 'notEnemyControlled': {
          const held = controlledHexes(env);
          for (const p of pieces.filter((x) => x.tags['force'] === fi && isPersonnelDef(defOf(env, x)))) {
            const hex = at(p);
            if (!hex) continue;
            if (held[hex] && held[hex] !== side) return `${defName(env, p.defId)} may not set up in a hex the enemy Controls (${hex})`;
          }
          break;
        }
        case 'maxMmcIn': {
          const inside = new Set(c.hexes.map((h) => map.hex(h)?.id ?? h));
          const there = pieces.filter((x) => x.tags['force'] === fi && mmc(env, x) && inside.has(map.hex(at(x) ?? '')?.id ?? ''));
          if (there.length > c.atMost) return `No more than ${c.atMost} MMC may set up in ${c.label} (${there.map((x) => at(x)).join(', ')})`;
          break;
        }
        case 'withMmc': {
          // Judged once the side's MMC are down, so a leader may be placed before them.
          const mmcs = pieces.filter((x) => mmc(env, x));
          if (_partial && mmcs.some((x) => !at(x))) break;
          for (const p of pieces.filter((x) => x.tags['force'] === fi && smc(env, x))) {
            const hex = at(p);
            if (!hex) continue;
            if (!mmcs.some((x) => at(x) === hex)) return `${defName(env, p.defId)} must set up with a MMC (${hex})`;
          }
          break;
        }
        case 'maxSquadEquivalentsPerHex': {
          // The force's MMC in each hex, in squad-equivalents (a squad 1, a half-squad or crew ½).
          const byHex = new Map<HexId, number>();
          for (const p of pieces.filter((x) => x.tags['force'] === fi && mmc(env, x))) {
            const hex = at(p);
            if (!hex) continue;
            byHex.set(hex, (byHex.get(hex) ?? 0) + (mmc(env, p)!.kind === 'squad' ? 1 : 0.5));
          }
          for (const [hex, se] of byHex) if (se > c.atMost + 1e-9) return `No more than ${c.atMost} squad-equivalents may set up in one hex (${hex})`;
          break;
        }
        case 'notAdjacentMmc': {
          // No two of the side's MMC in adjacent hexes, one of them of this force, unless both hexes are among the
          // exception's (a card's one building).
          const except = new Set((c.exceptHexes ?? []).map((h) => map.hex(h)?.id ?? h));
          const mine = pieces.filter((x) => mmc(env, x)).map((p) => ({ p, hex: at(p) })).filter((x): x is { p: Piece; hex: HexId } => !!x.hex);
          for (const a of mine) {
            if (a.p.tags['force'] !== fi) continue;
            for (const b of mine) {
              if (b.p.id === a.p.id || map.distance(a.hex, b.hex) !== 1) continue;
              if (except.has(map.hex(a.hex)?.id ?? a.hex) && except.has(map.hex(b.hex)?.id ?? b.hex)) continue;
              return `${defName(env, a.p.defId)} may not set up adjacent to another MMC (${a.hex}, ${b.hex})${c.exceptLabel ? ` unless both are ${c.exceptLabel}` : ''}`;
            }
          }
          break;
        }
        case 'onTerrain': {
          for (const p of pieces.filter((x) => x.tags['force'] === fi && c.defs.includes(x.defId))) {
            const hex = at(p);
            if (!hex || !map.hex(hex)) continue;
            if (!c.terrains.includes(terrainOf(env, hex).id) && !(c.road && isRoadHex(env, hex))) {
              const names = [...(c.road ? ['road'] : []), ...c.terrains.map((t) => statics(env).terrain[t]?.name ?? t)];
              return `${defName(env, p.defId)} may set up only in ${names.join(', ')} hexes (${hex})`;
            }
          }
          break;
        }
        case 'minWithin': {
          // Minimums: judged only once every piece of the force is down.
          if (_partial) break;
          const short = setupAnchorProgress(env, side, placements, sw)
            .filter((a) => a.force === fi)
            .find((a) => a.counts.some((c) => c.have < c.need));
          if (short) {
            const missing = short.counts.filter((c) => c.have < c.need).map((c) => `${c.need} ${c.label} (${c.have} now)`);
            return `At least ${missing.join(', ')} must set up within ${c.range} hexes of ${short.anchor.replace(BOARD_PREFIX_RE, '')}`;
          }
          break;
        }
        case 'nearVehicle': {
          // The infantry may be placed before the vehicles. While some vehicle is not down yet, a unit may stand near a
          // placed vehicle or near any hex an unplaced one may still set up in (its force's setup hexes); the "no
          // nearer" bound is judged against the placed vehicles only. Once all are down, the placed ones alone decide.
          const vehicles = pieces.filter((x) => isVehicleDef(defOf(env, x)) && x.tags['wreck'] !== true);
          const unplaced = vehicles.filter((x) => !at(x));
          const spots = vehicles.map(at).filter((h): h is HexId => !!h && !!map.hex(h));
          const could: HexId[] = [];
          if (_partial && unplaced.length) {
            for (const v of unplaced) {
              const vs = sc.forces[v.tags['force'] as number]?.setup;
              // A vehicle without a listed setup area could go anywhere: nothing to judge yet.
              if (!vs || (vs.kind !== 'area' && vs.kind !== 'hexes') || !vs.hexes?.length) { could.length = 0; break; }
              could.push(...vs.hexes.filter((h) => !spots.includes(map.hex(h)?.id ?? h)));
            }
            if (!could.length) break;
          }
          const lo = c.atLeast ?? 0;
          for (const p of pieces.filter((x) => x.tags['force'] === fi && isPersonnelDef(defOf(env, x)))) {
            const hex = at(p);
            if (!hex || !map.hex(hex)) continue;
            // "One hex from the tanks": near one of them, and no nearer than that to any (not in the hex of the next one).
            const placedNear = Math.min(...spots.map((v) => map.distance(v, hex)));
            const near = Math.min(placedNear, ...could.map((v) => map.distance(v, hex)));
            if (near > c.atMost || placedNear < lo) {
              const where = c.atMost === 1 && lo === 1 ? 'adjacent to' : lo > 0 ? `${lo}-${c.atMost} hexes from` : `within ${c.atMost} hex${c.atMost === 1 ? '' : 'es'} of`;
              return `${defName(env, p.defId)} must set up ${where} a friendly vehicle (${hex})`;
            }
          }
          break;
        }
        case 'notOnPavedRoad': {
          for (const p of pieces.filter((x) => c.defs.includes(x.defId))) {
            const hex = at(p);
            if (!hex || !map.hex(hex)) continue;
            if (map.hex(hex)!.features.includes('road:paved')) return `${defName(env, p.defId)} may not set up on a paved road (${hex})`;
          }
          break;
        }
        case 'notWithNationalities': {
          for (const p of pieces.filter((x) => x.tags['force'] === fi && isPersonnelDef(defOf(env, x)))) {
            const hex = at(p);
            if (!hex) continue;
            const other = pieces.find(
              (x) => x.id !== p.id && isPersonnelDef(defOf(env, x)) && c.nationalities.includes(defOf(env, x).nationality) && at(x) === hex,
            );
            if (other) return `${defName(env, p.defId)} may not set up in a hex with ${defName(env, other.defId)} (${hex})`;
          }
          break;
        }
      }
    }
  }
  return null;
}

/** One anchor hex of a `minWithin` setup constraint and how many of each kind of piece stand within range of it. */
export interface SetupAnchorProgress {
  force: number;
  anchor: HexId;
  range: number;
  counts: { kind: 'mmc' | 'smc' | 'sw'; label: string; need: number; have: number }[];
}

/**
 * The `minWithin` setup constraints of the side's forces (LMA9 SSR 1: "at least 4 MMC, 1 leader and 1 SW within two
 * hexes of each deployment hex"), anchor by anchor, counted over the placements so far (and the SW handed out in
 * `sw`). Empty when no force of the side has one. A piece within range of two anchors counts for both.
 */
export function setupAnchorProgress(env: QueryEnv, side: SideId, placements: Record<PieceId, LocId>, sw: Record<PieceId, PieceId> = {}): SetupAnchorProgress[] {
  const sc = statics(env).scenario;
  const map = statics(env).map;
  const out: SetupAnchorProgress[] = [];
  const pieces = Object.values(env.state.pieces).filter((p) => p.side === side && p.loc.kind !== 'eliminated').sort(byId);
  for (const [fi, force] of sc.forces.entries()) {
    if (force.side !== side || (force.setup.kind !== 'area' && force.setup.kind !== 'hexes')) continue;
    for (const c of force.setup.constraints ?? []) {
      if (c.kind !== 'minWithin') continue;
      // A weapon belongs to the force of the unit holding it (it carries no force tag of its own).
      const forceTag = (p: Piece): unknown => p.tags['force'] ?? (p.loc.kind === 'held' && env.state.pieces[p.loc.by] ? forceTag(env.state.pieces[p.loc.by]!) : undefined);
      const mine = pieces.filter((p) => forceTag(p) === fi);
      for (const anchor of c.anchors) {
        const near = (p: Piece) => {
          const hex = setupPosition(env, p, placements, sw);
          return !!hex && !!map.hex(hex) && !!map.hex(anchor) && map.distance(hex, anchor) <= c.range;
        };
        const counts: SetupAnchorProgress['counts'] = [];
        if (c.mmc) counts.push({ kind: 'mmc', label: 'MMC', need: c.mmc, have: mine.filter((p) => !!mmc(env, p) && near(p)).length });
        if (c.smc) counts.push({ kind: 'smc', label: c.smc === 1 ? 'leader' : 'leaders', need: c.smc, have: mine.filter((p) => !!smc(env, p) && near(p)).length });
        if (c.sw) counts.push({ kind: 'sw', label: 'SW', need: c.sw, have: mine.filter((p) => isWeaponDef(defOf(env, p)) && !isVehicleDef(defOf(env, p)) && near(p)).length });
        out.push({ force: fi, anchor, range: c.range, counts });
      }
    }
  }
  return out;
}

/**
 * Why a setup's SW assignments (SW id → the unit to possess it) are illegal, or null. At setup a
 * SW may be given to any unit of its own group that is being set up, MMC or SMC alike, whatever
 * hex each is placed in; it just may not set up unpossessed (SK1 4.0).
 */
export function swAssignmentIllegal(env: QueryEnv, side: SideId, todo: Piece[], sw: Record<PieceId, PieceId>): string | null {
  const ids = new Set(todo.map((p) => p.id));
  for (const [swId, holder] of Object.entries(sw)) {
    const s = env.state.pieces[swId];
    const h = env.state.pieces[holder];
    if (!s || !h || s.side !== side || h.side !== side || !isWeaponDef(defOf(env, s))) return 'Invalid SW assignment';
    if (s.loc.kind !== 'held' || !ids.has(s.loc.by)) return `${swId} is not a SW being set up`;
    if (!ids.has(holder) || !(mmc(env, h) || smc(env, h))) return `${swId} can only be given to a unit being set up`;
    const owner = pieceOf(env, s.loc.by);
    if (owner.tags['force'] !== h.tags['force']) {
      const group = statics(env).scenario.forces[owner.tags['force'] as number]?.group;
      return `${swId} belongs to ${group ? `"${group}"` : 'another group'} and must set up with one of its units`;
    }
  }
  return null;
}

/** Hand each SW to the unit the setup gave it (the assignments having passed `swAssignmentIllegal`). */
function applySwAssignments(ctx: Ctx, sw: Record<PieceId, PieceId> | undefined) {
  for (const [swId, holder] of Object.entries(sw ?? {}).sort()) {
    const s = pieceOf(ctx, swId);
    if (s.loc.kind === 'held' && s.loc.by === holder) continue;
    ctx.emit('piece.moved', { id: swId, loc: { kind: 'held', by: holder } });
  }
}

/** The weapons a unit carries once the setup's SW assignments `sw` (SW id → unit) are applied. */
function carriedWith(env: QueryEnv, holder: PieceId, sw: Record<PieceId, PieceId>): Piece[] {
  return Object.values(env.state.pieces).filter((w) => w.loc.kind === 'held' && (sw[w.id] ?? w.loc.by) === holder);
}

/**
 * Why handing weapon `swId` to `holder` breaks the setup so far, or null: the assignment rules (SK1 4.0) and the card's
 * constraints, judged with the weapon where its new holder stands and the weapons not yet handed out in `sw` standing
 * nowhere. A Gun dropped beside a building ("≥ 2 hexes away from any building") is refused here, or every later
 * placement would fail on it.
 */
export function weaponDropIllegal(
  env: QueryEnv,
  side: SideId,
  todo: Piece[],
  placements: Record<PieceId, LocId>,
  sw: Record<PieceId, PieceId>,
  swId: PieceId,
  holder: PieceId,
): string | null {
  const next = { ...sw, [swId]: holder };
  const tray = todo.filter((p) => mmc(env, p) || smc(env, p)).flatMap((p) => swHeldBy(env.state, p.id));
  const where = { ...Object.fromEntries(tray.map((w) => [w.id, '-'])), ...next };
  return swAssignmentIllegal(env, side, todo, next) ?? placementIllegal(env, side, todo, placements, true, where);
}

/**
 * Every weapon of the units being set up with a holder: the player's assignments `sw` kept, the rest with the unit the
 * card gave them. A carrier the player has handed another weapon gives its own to a unit of its group left carrying
 * nothing (two crews that swapped Guns: each Gun stays with one crew, never two with one).
 */
export function defaultSwAssignment(env: QueryEnv, todo: Piece[], sw: Record<PieceId, PieceId>): Record<PieceId, PieceId> {
  const assign = { ...sw };
  const given = new Set(Object.values(sw));
  const load = (id: PieceId) => Object.values(assign).filter((h) => h === id).length;
  // Only Infantry hand weapons about; a vehicle's own armament stays with it (SK4 7.8).
  for (const p of todo.filter((u) => mmc(env, u) || smc(env, u))) {
    for (const w of swHeldBy(env.state, p.id).sort(byId)) {
      if (assign[w.id]) continue;
      // A Gun sets up possessed by a MMC only (the Guns module's setup check), so its spare carrier is a MMC.
      const isGun = isGunDef(defOf(env, w));
      const spare = given.has(p.id)
        ? todo.find((u) => u.id !== p.id && u.tags['force'] === p.tags['force'] && (isGun ? mmc(env, u) : mmc(env, u) || smc(env, u)) && load(u.id) === 0 && swHeldBy(env.state, u.id).every((x) => sw[x.id]))
        : undefined;
      // A SMC never portages more than two PP (SK1 4.0): a card weapon listed with a leader whose squads come later
      // (S20's 9-2 and MMG, its squads from a chart roll) goes to a squad of his group instead.
      const holder = spare?.id ?? p.id;
      const pp = (id: PieceId) => Object.entries(assign).filter(([, h]) => h === id).reduce((n, [s]) => n + ppOf(env, pieceOf(env, s)), 0);
      const squad = smc(env, p) && holder === p.id && pp(p.id) + ppOf(env, w) > 2
        ? todo.filter((u) => u.tags['force'] === p.tags['force'] && mmc(env, u)).sort((a, b) => load(a.id) - load(b.id) || byId(a, b))[0]
        : undefined;
      assign[w.id] = squad?.id ?? holder;
    }
  }
  return assign;
}

/**
 * A legal default placement (round-robin over each piece's hexes within stacking limits, offboard
 * units near the middle of their edge), keeping any placements already made. Null if impossible.
 * `sw` gives weapons to other units than the card's (the setup's SW assignments); the constraints follow them.
 */
export function defaultPlacement(
  env: QueryEnv,
  side: SideId,
  todo: Piece[],
  existing: Record<PieceId, HexId> = {},
  sw: Record<PieceId, PieceId> = {},
): Record<PieceId, HexId> | null {
  const placements: Record<PieceId, HexId> = { ...existing };
  // Who carries what, indexed once: the ranking below asks it for every hex of every piece.
  const carried = new Map<PieceId, Piece[]>();
  for (const w of Object.values(env.state.pieces)) {
    if (w.loc.kind !== 'held') continue;
    const by = sw[w.id] ?? w.loc.by;
    const list = carried.get(by);
    if (list) list.push(w);
    else carried.set(by, [w]);
  }
  const held = (id: PieceId) => carried.get(id) ?? [];
  const sc = statics(env).scenario;
  const map = statics(env).map;
  // The spacing constraints a piece is under (through the weapons it carries too), for ranking hexes.
  const spacingOf = (p: Piece) => {
    const defs = [p.defId, ...held(p.id).map((w) => w.defId)];
    const f = sc.forces[p.tags['force'] as number];
    const cs = f && (f.setup.kind === 'hexes' || f.setup.kind === 'area') ? (f.setup.constraints ?? []) : [];
    return cs.filter((c): c is Extract<SetupConstraint, { kind: 'spacing' }> => c.kind === 'spacing' && c.defs.some((d) => defs.includes(d)));
  };
  // Constrained pieces first (so the rest fits around them), then MMC so SMC can join them within the per-hex limits.
  // Under anchor minimums (`minWithin`), units carrying SW go first so the weapons spread over the anchors.
  const anchored = (p: Piece) => {
    const f = sc.forces[p.tags['force'] as number];
    const cs = f && (f.setup.kind === 'hexes' || f.setup.kind === 'area') ? (f.setup.constraints ?? []) : [];
    return cs.some((c) => c.kind === 'minWithin') ? held(p.id).length : 0;
  };
  // Units that must set up near a vehicle (LMA4 SSR 3) go after the vehicles.
  const nearVehicle = sc.forces.some((f) => f.side === side && (f.setup.kind === 'hexes' || f.setup.kind === 'area') && f.setup.constraints?.some((c) => c.kind === 'nearVehicle'));
  const vehicleFirst = (p: Piece) => (nearVehicle && !isVehicleDef(defOf(env, p)) ? 1 : 0);
  // Within a kind, the best units first: they take the best hexes, and the leaders then join the stacks worth leading.
  const worth = (p: Piece) => {
    const m = mmc(env, p);
    const l = smc(env, p);
    return m ? m.fp * 2 + m.morale + held(p.id).length * 3 : l ? -l.leadership * 10 + l.morale : 0;
  };
  const order = [...todo].sort((a, b) => vehicleFirst(a) - vehicleFirst(b) || Number(spacingOf(a).length === 0) - Number(spacingOf(b).length === 0) || Number(!mmc(env, a)) - Number(!mmc(env, b)) || anchored(b) - anchored(a) || worth(b) - worth(a));
  const geo = setupGeography(env, side);
  // The side's pieces already on the map, by hex (a fixture, an earlier force), for the stack a hex holds.
  const onMapAt = new Map<HexId, Piece[]>();
  for (const q of Object.values(env.state.pieces)) {
    if (q.side !== side || q.loc.kind !== 'hex') continue;
    const list = onMapAt.get(q.loc.hex);
    if (list) list.push(q);
    else onMapAt.set(q.loc.hex, [q]);
  }
  const tactical = (h: HexId, p: Piece) => tacticalRank(env, geo, h, p, placements, held, onMapAt);
  for (const p of order) {
    if (placements[p.id]) continue;
    const options = placementHexes(env, p);
    // Offboard: prefer hexes near the middle of the edge.
    const mid = options[Math.floor(options.length / 2)];
    // Spacing: prefer a hex within reach of a piece already placed under the same rule.
    const anchors = spacingOf(p).flatMap((c) =>
      todo
        .filter((o) => o.id !== p.id && placements[o.id] && [o.defId, ...held(o.id).map((w) => w.defId)].some((d) => c.defs.includes(d)))
        .map((o) => ({ hex: hexOfLoc(placements[o.id]!), near: c.withinOfAnother ?? Infinity, far: c.atLeast ?? 0 })),
    );
    const spacingRank = (h: HexId) =>
      anchors.length === 0 ? 0 : Math.min(...anchors.map((a) => {
        const d = map.distance(h, a.hex);
        return d >= a.far && d <= a.near ? 0 : d < a.far ? 100 : d - a.near;
      }));
    // Anchor minimums (`minWithin`): prefer the anchor where this piece (and the SW it carries) fills the most shortfalls.
    const fills = anchorFills(env, side, p, placements, held);
    const anchorRank = (h: HexId) => (fills.length === 0 ? 0 : 10 * (Math.max(...fills.map((f) => f.gain)) - Math.max(0, ...fills.filter((f) => map.distance(h, f.anchor) <= f.range).map((f) => f.gain))));
    // The card's constraints decide first; among the hexes they allow, the tactical rank (cover, the goals, the enemy's
    // front, spreading the stacks) picks; the middle of an edge only breaks ties for a force entering with no goals.
    const rank = (h: HexId) => 100 * (spacingRank(h) + anchorRank(h)) + tactical(h, p) + (p.loc.kind === 'offboard' && p.loc.edge !== 'setup' && mid ? 0.01 * Math.abs(options.indexOf(h) - options.indexOf(mid)) : 0);
    const usedAt = new Map<LocId, number>();
    for (const x of Object.values(placements)) usedAt.set(x, (usedAt.get(x) ?? 0) + 1);
    const used = (h: HexId) => usedAt.get(h) ?? 0;
    // Each hex ranked once (the placements do not change while they are sorted).
    const ranks = new Map<HexId, number>();
    const rankOf = (h: HexId) => {
      let v = ranks.get(h);
      if (v === undefined) ranks.set(h, (v = rank(h)));
      return v;
    };
    const sorted = [...options].sort((a, b) => rankOf(a) - rankOf(b) || used(a) - used(b) || (a < b ? -1 : 1));
    const hex = sorted.find((h) => !placementIllegal(env, side, todo, { ...placements, [p.id]: setupLocIn(env, p, h) }, true, sw) && !env.query('setup.hexIllegal', { side, unit: p.id, hex: h, sw }, null));
    if (!hex) return null;
    placements[p.id] = setupLocIn(env, p, hex);
  }
  return placements;
}

/** The enemy's likely front (its setup or entry hexes, sampled) and the hexes the card's victory conditions name, for ranking setup hexes. */
export function setupGeography(env: QueryEnv, side: SideId): { front: HexId[]; goals: HexId[]; holder: boolean } {
  const sc = statics(env).scenario;
  const map = statics(env).map;
  const sample = (hs: HexId[], n: number): HexId[] => {
    const on = [...new Set(hs)].filter((h) => map.hex(h));
    if (on.length <= n) return on;
    const step = on.length / n;
    return Array.from({ length: n }, (_, i) => on[Math.floor(i * step)]!);
  };
  const front: HexId[] = [];
  for (const f of sc.forces) {
    if (f.side === side) continue;
    if (f.setup.kind === 'area' || f.setup.kind === 'hexes') front.push(...sample(f.setup.hexes, 8));
    else if (f.setup.kind === 'enter') front.push(...sample(f.setup.hexes?.length ? f.setup.hexes : map.edge(f.setup.edge), 8));
  }
  const goals: HexId[] = [];
  for (const vc of victoryLeaves(sc)) {
    switch (vc.kind) {
      case 'exitVp':
        goals.push(...(vc.hexes?.length ? vc.hexes : map.edge(vc.edge)));
        break;
      case 'clearAreas':
        for (const a of vc.areas) goals.push(...a.hexes);
        break;
      case 'controlBuildings':
        for (const h of map.hexes()) if (h.buildingId && vc.buildings.includes(h.buildingId)) goals.push(h.id);
        break;
      case 'vpTally':
        for (const src of vc.sources) if (src.kind === 'controlledHexes') goals.push(...src.hexes);
        break;
      default:
        if ('hexes' in vc && Array.isArray(vc.hexes)) goals.push(...(vc.hexes as HexId[]));
    }
  }
  // A side with no victory condition of its own naming places holds them against the other side.
  const holder = !victoryLeaves(sc).some((vc) => vc.side === side);
  return { front: [...new Set(front)], goals: sample(goals, 16), holder };
}

/**
 * How poor a setup hex is for a piece, lower being better: cover (Infantry and Guns want TEM, vehicles the open), the
 * way to the card's goals and toward the enemy's front, and the stack already there (two MMC make a fire group, a
 * third is one attack's worth of casualties; a leader joins MMC with no leader yet; a Gun or a vehicle stands alone).
 */
function tacticalRank(env: QueryEnv, geo: { front: HexId[]; goals: HexId[]; holder: boolean }, h: HexId, p: Piece, placements: Record<PieceId, LocId>, held: (id: PieceId) => Piece[], onMapAt: Map<HexId, Piece[]>): number {
  const map = statics(env).map;
  const vehicleP = isVehicleDef(defOf(env, p));
  const gunP = held(p.id).some((w) => isGunDef(defOf(env, w)));
  const leaderP = !!smc(env, p);
  const onMap = !!map.hex(h);
  // Hex distance by cubes: an offboard entry hex has a cube too, and `map.distance` knows only map hexes.
  const cube = (x: HexId) => (map.hex(x) ?? map.offboardHex(x))?.cube;
  const ch = cube(h);
  const dist = (hs: HexId[]) => {
    if (!ch || !hs.length) return 0;
    let best = Infinity;
    for (const g of hs) {
      const cg = cube(g);
      if (cg) best = Math.min(best, Math.max(Math.abs(cg.q - ch.q), Math.abs(cg.r - ch.r), Math.abs(cg.s - ch.s)));
    }
    return Number.isFinite(best) ? best : 0;
  };
  let r = 0;
  if (onMap) {
    const tem = env.query('hex.tem', { hex: h }, 0);
    r += vehicleP ? (tem > 0 ? 2 : 0) : -Math.min(tem, 3);
  }
  // A taker heads for the goals. A holder garrisons them and screens a few hexes in front of them, toward the enemy,
  // where the screen gets turns of fire before the goals are reached; failing goals, toward the enemy.
  if (geo.goals.length) {
    const d = dist(geo.goals);
    r += geo.holder ? 0.4 * Math.min(d, Math.abs(d - 3)) + 0.15 * dist(geo.front) : 0.5 * d + 0.1 * dist(geo.front);
    // A goal no MMC of the side guards yet (none within 1 hex) is worth a garrison before a second one elsewhere.
    if (geo.holder && d === 0 && !vehicleP && onMap) {
      const guarded = Object.entries(placements).some(([id, x]) => {
        const q = env.state.pieces[id];
        return !!q && !!mmc(env, q) && !!map.hex(hexOfLoc(x)) && map.distance(hexOfLoc(x), h) <= 1;
      });
      if (!guarded) r -= 2;
    }
  }
  else r += 0.3 * dist(geo.front);
  // The stack there already: the pieces placed so far, and any of the side's already on the map (a fixture, an earlier force).
  const there = [
    ...Object.entries(placements).filter(([, x]) => x === h).map(([id]) => env.state.pieces[id]).filter((q): q is Piece => !!q),
    ...(onMapAt.get(h) ?? []).filter((q) => q.side === p.side && !(q.id in placements)),
  ];
  const mmcs = there.filter((q) => mmc(env, q)).length;
  const leaders = there.filter((q) => smc(env, q)).length;
  const guns = there.filter((q) => held(q.id).some((w) => isGunDef(defOf(env, w)))).length;
  const vehicles = there.filter((q) => isVehicleDef(defOf(env, q))).length;
  if (vehicleP) r += vehicles ? 6 : 0;
  else if (gunP) r += guns || mmcs ? 4 : 0;
  else if (leaderP) r += mmcs === 0 ? 3 : leaders ? 2 : 0;
  else r += mmcs >= 2 ? 4 : mmcs === 1 ? 0.5 : 0;
  return r;
}

/**
 * For a piece about to be placed by default: each `minWithin` anchor of its force and how many of that anchor's
 * shortfalls (MMC, leaders, SW it carries) placing it there would make up, given the placements so far.
 */
function anchorFills(env: QueryEnv, side: SideId, p: Piece, placements: Record<PieceId, LocId>, held: (id: PieceId) => Piece[]): { anchor: HexId; range: number; gain: number }[] {
  const progress = setupAnchorProgress(env, side, placements).filter((a) => a.force === p.tags['force']);
  if (progress.length === 0) return [];
  const carried = held(p.id).filter((w) => !isVehicleDef(defOf(env, w))).length;
  return progress.map((a) => {
    let gain = 0;
    for (const c of a.counts) {
      const adds = c.kind === 'mmc' ? (mmc(env, p) ? 1 : 0) : c.kind === 'smc' ? (smc(env, p) ? 1 : 0) : carried;
      gain += Math.min(adds, Math.max(0, c.need - c.have));
    }
    return { anchor: a.anchor, range: a.range, gain };
  });
}

export const scenarioModule: RuleModule = {
  id: 'sk1.scenario',
  ref: 'SK1 1.3, 3.3, 3.9',
  summary: 'Scenario setup, reinforcements, Control and victory conditions.',
  requires: ['common.pieces', 'common.turn', 'sk1.status'],
  install(r) {
    r.event<{ state: ControlState }>({
      type: 'sk1.control',
      apply(d, p) {
        d.ext[CONTROL] = p.state;
      },
    });
    r.procedure<ControlUpdatedFn>(CONTROL_UPDATED, (next) => next ?? (() => {}));
    // Control held by units the viewer cannot see is not shown to him (ASLRB A26.15), in the slice and in its events.
    r.redact({
      id: 'sk1.control.redact',
      ext: CONTROL,
      // Full ASL: Control the viewer is shown none of is no slice in his view, as before any Control was recorded, so a
      // lone hidden unit's Control shows nothing by the slice's presence (A26.15, A12.1 footnote 18).
      redactExt: (slice, viewer, env) => {
        const shown = controlShownTo(env, slice as ControlState, viewer);
        return controlEmpty(shown) && env.query('concealment.fullAsl', {}, false) ? undefined : shown;
      },
      events: ['sk1.control'],
      redactEvent: (ev, viewer, env) => ({ ...ev, payload: { state: controlShownTo(env, (ev.payload as { state: ControlState }).state, viewer) } }),
      // Full ASL: Control taken by a unit the viewer cannot see changes nothing in his view, so the event is not his either
      // (ASLRB A26.15, A12.1 footnote 18). The Starter Kit's views are left as they were.
      quietWhenUnchanged: (env) => env.query('concealment.fullAsl', {}, false),
    });
    /** Units held back at an offboard setup under a reserve rule, to enter on `turn` from `edges`. */
    r.event<{ side: SideId; pieces: PieceId[]; turn: number; edges: string[]; label: string | null }>({ type: 'sk1.reserve', apply() {} });
    // A reinforcement set up on the map hexes its card names (ASLRB A2.51), and one none of them could take, a turn later (A2.5).
    r.event<AppearedEvent>({ type: 'sk1.appeared', apply() {} });
    r.event<AppearDelayedEvent>({ type: 'sk1.appearDelayed', apply() {} });
    r.event<ExitRow>({
      type: 'sk1.exited',
      apply(d, p) {
        const list = (d.ext[EXITED] as ExitRow[] | undefined) ?? [];
        list.push(p);
        d.ext[EXITED] = list;
        // A prisoner's row is its captor's Exit VP; the prisoner itself stays above its Guard (full ASL, ASLRB A26.23).
        if (!p.prisoner) d.pieces[p.unit]!.loc = { kind: 'offboard', edge: 'exited' };
      },
    });
    r.event<Casualty>({
      type: 'sk1.casualty',
      apply(d, p) {
        const list = (d.ext[CASUALTIES] as Casualty[] | undefined) ?? [];
        list.push(p);
        d.ext[CASUALTIES] = list;
      },
    });
    // The ledger: every eliminated personnel unit at its counter's CVP value (a value and side the elimination carries,
    // read before the piece left play, when full ASL gives them: `EliminatedCvp`)...
    r.on<{ id: PieceId; reason: string; cvp?: EliminatedCvp }>({
      id: 'sk1.casualties.eliminated',
      event: 'piece.eliminated',
      handler(ctx, ev) {
        const p = ctx.state.pieces[ev.payload.id];
        if (!p) return;
        const vp = ev.payload.cvp?.vp ?? ctx.query('vp.casualty', { unit: p.id }, 0);
        if (vp <= 0) return;
        ctx.emit('sk1.casualty', { unit: p.id, side: ev.payload.cvp?.side ?? p.side, kind: 'eliminated', defId: p.defId, vp, turn: ctx.state.turn, phase: ctx.state.phase, reason: ev.payload.reason });
      },
    });
    // A row names the counter the unit was. While that unit stands where the viewer may not see it, or beneath the top
    // counter of a stack he may not inspect, or was eliminated in a Location he may not inspect (ASLRB A12.16:
    // `piece.inspectableBy` answers for an eliminated piece by its last Location), the row shows him only its CVP: its
    // counter is the "?" stand-in's.
    r.redact({
      id: 'sk1.casualties.redact',
      ext: CASUALTIES,
      redactExt: (slice, viewer, env) => {
        const rows = slice as Casualty[];
        let changed = false;
        const out = rows.map((c) => {
          if (c.defId === UNKNOWN_DEF_ID || casualtyShownTo(env, c.unit, viewer)) return c;
          changed = true;
          return { ...c, defId: UNKNOWN_DEF_ID };
        });
        return changed ? out : rows;
      },
    });
    // ...and 1 CVP for a squad Casualty Reduced to a half-squad (the half-squad's loss adds the other 1).
    r.on<{ unit: PieceId; from: string; to: string; reason: string }>({
      id: 'sk1.casualties.reduced',
      event: 'sk1.casualtyReduced',
      handler(ctx, ev) {
        const p = ctx.state.pieces[ev.payload.unit];
        if (!p) return;
        ctx.emit('sk1.casualty', { unit: p.id, side: p.side, kind: 'reduced', defId: ev.payload.from, vp: 1, turn: ctx.state.turn, phase: ctx.state.phase, reason: ev.payload.reason });
      },
    });

    r.contribute({
      id: 'sk1.vp.casualty',
      query: 'vp.casualty',
      layer: 0,
      // Squad and crew 2, half-squad 1, leader 1 (+1 per negative leadership step): the values the cards that price a crew
      // print ("each squad/crew is worth 2 VP") and ASLRB A26.211's ("Each squad or crew is worth two VP").
      apply(_v, { unit }, env) {
        const d = defOf(env, pieceOf(env, unit));
        if (isMmcDef(d)) return d.kind === 'hs' ? 1 : 2;
        if (d.kind === 'leader') return 1 + Math.max(0, -d.leadership);
        return 0;
      },
    });
    r.contribute({
      id: 'sk1.vp.exit',
      query: 'vp.exit',
      layer: 0,
      apply(_v, { unit }, env) {
        const p = pieceOf(env, unit);
        const vc = exitVpCondition(statics(env).scenario, p.side);
        if (vc?.leaderVp !== undefined && defOf(env, p).kind === 'leader') return vc.leaderVp;
        return env.query('vp.casualty', { unit }, 0);
      },
    });

    // Create every piece in the scenario OB. Fixed positions are placed directly;
    // areas are left for the owning player's setup decision.
    r.setup({
      id: 'sk1.scenario.create',
      priority: 0,
      run(ctx) {
        const sc = statics(ctx).scenario;
        sc.forces.forEach((force, fi) => {
          // A Campaign Game force comes with its own CG Date (or a purchase), not with the game's creation.
          if (force.cg && force.cg.date !== 1) return;
          // Fixed setup: one hex per piece of the force, assigned in order.
          const total = force.units.reduce((a, u) => a + u.count, 0);
          const fixedHexes = force.setup.kind === 'hexes' && force.setup.hexes.length === total ? [...force.setup.hexes] : null;
          force.units.forEach((u, ui) => {
            const ids = forcePieceIds(force.side, fi, ui, u.def, u.count);
            ids.forEach((id) => {
              const fixed = fixedHexes?.shift();
              const loc =
                force.setup.kind === 'enter'
                  ? ({ kind: 'offboard', edge: force.setup.edge } as const)
                  : force.setup.kind === 'scatter'
                    ? ({ kind: 'offboard', edge: 'scatter' } as const)
                    : fixed
                    ? locationAt(setupLevel(force) ? `${fixed}:${setupLevel(force)}` : fixed)
                    : ({ kind: 'offboard', edge: 'setup' } as const);
              const tags: Record<string, string | number> = { force: fi };
              if (force.setup.kind === 'enter') {
                tags['entryTurn'] = force.setup.turn;
                // A force that appears on map hexes has no edge to enter by: it is set up on them when due (ASLRB A2.51).
                if (force.setup.appear) tags['appearHexes'] = (force.setup.hexes ?? []).join(',');
                else {
                  tags['entryEdge'] = force.setup.edge;
                  if (force.setup.hexes) tags['entryHexes'] = force.setup.hexes.join(',');
                }
                // Infantry enter with MF, vehicles with MP (or half their allowance), already expended per the card: a
                // force's MP ("with AFV having expended half of their MP") never reach its Infantry.
                const spent = entrySpentOf(statics(ctx).counters[u.def], force.setup);
                if (spent) tags['entryMfSpent'] = spent;
                if (force.setup.provisional) {
                  // Provisional reinforcements are not due until the RPh dr releases them (below).
                  tags['entryRoll'] = typeof force.setup.provisional === 'string' ? force.setup.provisional : 'drAtMost' in force.setup.provisional ? 'drAtMost' : 'drBelowTurnTimes';
                  tags['entryFrom'] = force.setup.turn;
                  tags['entryTurn'] = 0;
                }
              }
              ctx.emit('piece.created', { piece: { id, defId: u.def, side: force.side, loc, tags } });
              (u.withSw ?? []).forEach((swDef, si) => {
                ctx.emit('piece.created', {
                  piece: { id: `${id}.sw${si + 1}`, defId: swDef, side: force.side, loc: { kind: 'held', by: id }, tags: {} },
                });
              });
            });
          });
        });
        // Control the card hands a side at the start, before anyone sets up (over the setup areas', see `controlState`).
        if (sc.initialControl?.length) {
          const map = statics(ctx).map;
          const prev = storedControl(ctx);
          const hexes = { ...prev.hexes };
          for (const c of sc.initialControl) for (const h of c.hexes) hexes[map.hex(h)?.id ?? h] = c.side;
          ctx.emit('sk1.control', { state: { ...prev, hexes } });
        }
        pushSetupDecisions(ctx);
      },
    });

    r.procedure<SetupPlacedFn>(SETUP_PLACED, () => () => {});
    // An entry queue's units enter in their column's order (`setup.queue`).
    r.contribute({
      id: 'sk1.queue.move',
      query: 'move.cannotStart',
      apply: (v, { units }, env) => v ?? units.map((u) => queueBlocked(env, u)).find((x) => x) ?? null,
    });
    r.contribute({
      id: 'sk1.queue.vehicle',
      query: 'vehicle.cannotBegin',
      apply: (v, { vehicle }, env) => v ?? queueBlocked(env, vehicle),
    });
    // "Simultaneous Set Up": a side's placed units are not shown to the other until the setup is over (ASLRB A2.9).
    r.contribute({
      id: 'sk1.setup.simultaneous',
      query: 'piece.visibleTo',
      layer: 10,
      apply: (v, { piece, viewer }, env) => (v && env.state.pieces[piece] && hiddenBySimultaneousSetup(env, env.state.pieces[piece]!, viewer) ? false : v),
    });
    r.action<SetupAction>({
      type: 'setup.place',
      decisionKinds: [SETUP_DECISION],
      // A default placement for AI and tests; players place units themselves.
      legal(env, d) {
        const todo = piecesToPlace(env, d);
        const placements = defaultPlacement(env, d.owner, todo);
        if (!placements) return [];
        const ids = todo.map((p) => p.id);
        const base: SetupAction = { type: 'setup.place', placements, ...env.query('setup.defaults', { side: d.owner, todo: ids, placements }, {}) } as SetupAction;
        return [base, ...env.query('setup.variants', { side: d.owner, todo: ids, action: base }, [])];
      },
      validate(env, a, d) {
        const todo = piecesToPlace(env, d);
        return (
          placementIllegal(env, d.owner, todo, a.placements, false, a.sw ?? {}) ??
          swAssignmentIllegal(env, d.owner, todo, a.sw ?? {}) ??
          env.query('setup.illegal', { side: d.owner, todo: todo.map((p) => p.id), action: a }, null)
        );
      },
      resolve(ctx, a, d) {
        const todo = piecesToPlace(ctx, d);
        for (const [id, loc] of Object.entries(a.placements).sort()) ctx.emit('piece.moved', { id, loc: locationAt(loc) });
        // A unit joining any of several groups: placed, it is with that group; left unplaced, it waits for the next group's step.
        for (const p of todo) {
          const join = joinGroups(ctx, p);
          if (!join) continue;
          if (a.placements[p.id] || join.later === null) {
            if (p.tags[SETUP_WITH] !== undefined) setTags(ctx, p.id, { [SETUP_WITH]: null });
          } else setTags(ctx, p.id, { [SETUP_WITH]: join.later });
        }
        applySwAssignments(ctx, a.sw);
        ctx.proc<SetupPlacedFn>(SETUP_PLACED)(ctx, a, d);
        ctx.popDecision();
        if (ctx.state.decisions.length === 0) {
          // All setup done: hand over to the turn sequence.
          ctx.proc<(c: Ctx) => void>('sk1.scenario.begin')(ctx);
        }
      },
    });
    // RPh step (a), first: the ATTACKER rolls for any provisional (SSR) reinforcements. A force
    // that enters "on a dr < the current Turn number" rolls once per Player Turn from its first
    // possible turn; a success makes it due this Player Turn like any other reinforcement.
    r.on<{ phase: string }>({
      id: 'sk1.scenario.provisional-roll',
      event: 'turn.phaseStarted',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'RPh') return;
        const turn = ctx.state.turn;
        const waiting = Object.values(ctx.state.pieces)
          .filter(
            (p) =>
              p.side === ctx.state.attacker &&
              p.loc.kind === 'offboard' &&
              !p.loc.hex &&
              (p.tags['entryRoll'] === 'drBelowTurn' || p.tags['entryRoll'] === 'drAtMost' || p.tags['entryRoll'] === 'drBelowTurnTimes') &&
              p.tags['entryTurn'] === 0 &&
              turn >= (p.tags['entryFrom'] as number),
          )
          .sort(byId);
        const byForce = new Map<number, Piece[]>();
        for (const p of waiting) byForce.set(p.tags['force'] as number, [...(byForce.get(p.tags['force'] as number) ?? []), p]);
        for (const [fi, pieces] of [...byForce].sort(([a], [b]) => a - b)) {
          const force = statics(ctx).scenario.forces[fi]!;
          const prov = force.setup.kind === 'enter' ? force.setup.provisional : undefined;
          // A chart of circled numbers: a dr ≤ the turn's number; no roll on a turn the chart leaves out.
          const chart = prov && typeof prov !== 'string' && 'drAtMost' in prov ? prov.drAtMost : undefined;
          const atMost = chart?.[turn];
          if (chart && atMost === undefined) continue;
          // "Less than twice the number of the current turn" (LMA7 SSR 4): a multiple of the turn.
          const below = prov && typeof prov !== 'string' && 'drBelowTurnTimes' in prov ? turn * prov.drBelowTurnTimes : turn;
          const need = atMost !== undefined ? `≤ ${atMost}` : `< ${below}`;
          const dr = ctx.roll(`${force.group ?? 'Reinforcements'}: entry dr (needs ${need})`, 1).dice[0]!;
          if (atMost !== undefined ? dr <= atMost : dr < below) for (const p of pieces) setTags(ctx, p.id, { entryTurn: turn });
        }
      },
    });
    // RPh step (a): the ATTACKER sets up offboard all forces due to enter this Player Turn.
    // Registered after the RPh's own start handler, so this decision sits on top of it.
    r.on<{ phase: string }>({
      id: 'sk1.scenario.offboard-setup',
      event: 'turn.phaseStarted',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'RPh') return;
        // A unit due to appear on map hexes none of which can take it (enemy-held, or full) comes a Game Turn later: delayed
        // entry is never voluntary (ASLRB A2.5).
        const due = dueOffboard(ctx, ctx.state.attacker);
        const blocked = due.filter((p) => p.tags['appearHexes'] !== undefined && !placementHexes(ctx, p).some((h) => !placementIllegal(ctx, ctx.state.attacker, due, { [p.id]: h }, true)));
        for (const p of blocked) setTags(ctx, p.id, { entryTurn: ctx.state.turn + 1 });
        if (blocked.length) ctx.emit('sk1.appearDelayed', { side: ctx.state.attacker, units: blocked.map((p) => p.id), turn: ctx.state.turn + 1 } satisfies AppearDelayedEvent);
        if (dueOffboard(ctx, ctx.state.attacker).length === 0) return;
        ctx.pushDecision({ kind: OFFBOARD_SETUP_DECISION, owner: ctx.state.attacker, deadlineClass: 'setup', data: {} });
      },
    });
    r.action<SetupAction>({
      type: 'setup.offboard',
      decisionKinds: [OFFBOARD_SETUP_DECISION],
      legal(env, d) {
        const todo = dueOffboard(env, d.owner);
        // Only the weapons moved off their card carrier (one a leader could not carry in) are named.
        const sw = Object.fromEntries(Object.entries(defaultSwAssignment(env, todo, {})).filter(([w, h]) => { const l = pieceOf(env, w).loc; return l.kind !== 'held' || l.by !== h; }));
        const placements = defaultPlacement(env, d.owner, todo, {}, sw);
        if (!placements) return [];
        const ids = todo.map((p) => p.id);
        const base: SetupAction = { type: 'setup.offboard', placements, ...(Object.keys(sw).length ? { sw } : {}), ...env.query('setup.defaults', { side: d.owner, todo: ids, placements }, {}) } as SetupAction;
        return [base, ...env.query('setup.variants', { side: d.owner, todo: ids, action: base }, [])];
      },
      validate(env, a, d) {
        const todo = dueOffboard(env, d.owner);
        return (
          placementIllegal(env, d.owner, todo, a.placements, false, a.sw ?? {}) ??
          swAssignmentIllegal(env, d.owner, todo, a.sw ?? {}) ??
          reserveIllegal(env, d.owner, todo, a.placements, a.sw ?? {}) ??
          env.query('setup.illegal', { side: d.owner, todo: todo.map((p) => p.id), action: a }, null)
        );
      },
      resolve(ctx, a) {
        const decision = ctx.state.decisions[ctx.state.decisions.length - 1]!;
        const todo = dueOffboard(ctx, decision.owner);
        const appeared: PieceId[] = [];
        for (const [id, hex] of Object.entries(a.placements).sort()) {
          const p = pieceOf(ctx, id);
          // A force that appears on map hexes is set up on the map itself, its waiting over (ASLRB A2.51).
          if (p.tags['appearHexes'] !== undefined && statics(ctx).map.hex(hexOfLoc(hex))) {
            ctx.emit('piece.moved', { id, loc: locationAt(hex) });
            setTags(ctx, id, { appearHexes: null });
            appeared.push(id);
            continue;
          }
          ctx.emit('piece.moved', { id, loc: { kind: 'offboard', edge: p.loc.kind === 'offboard' ? p.loc.edge : undefined, hex } });
        }
        if (appeared.length) ctx.emit('sk1.appeared', { side: decision.owner, units: appeared, hexes: [...new Set(appeared.map((u) => hexOfLoc(a.placements[u]!)))].sort() } satisfies AppearedEvent);
        applySwAssignments(ctx, a.sw);
        // Units kept back (a reserve rule allowed it) enter later, from the edges it names.
        const kept = todo.filter((p) => !a.placements[p.id]).sort(byId);
        const byForce = new Map<number, Piece[]>();
        for (const p of kept) byForce.set(p.tags['force'] as number, [...(byForce.get(p.tags['force'] as number) ?? []), p]);
        for (const [, pieces] of [...byForce].sort(([x], [y]) => x - y)) {
          const rule = reserveRuleFor(ctx, pieces[0]!)!;
          const map = statics(ctx).map;
          const hexes = [...new Set(rule.edges.flatMap((e) => map.edge(e)))].join(',');
          // Their offboard edge becomes the rule's too: movement reads it before the entry tag (S6: otherwise a reserve staged on
          // the east edge could only slide along it).
          for (const p of pieces) {
            ctx.emit('piece.moved', { id: p.id, loc: { kind: 'offboard', edge: rule.edges.join(',') } });
            setTags(ctx, p.id, { entryTurn: rule.turn, entryEdge: rule.edges.join(','), entryHexes: hexes, reserve: rule.label ?? 'tactical reserve' });
          }
          ctx.emit('sk1.reserve', { side: pieces[0]!.side, pieces: pieces.map((p) => p.id), turn: rule.turn, edges: rule.edges, label: rule.label ?? null });
        }
        // An entry queue: each column's units numbered in the order placed, each to enter on its column's hex only.
        if (decision.data?.['queue']) setQueue(ctx, todo, a);
        // Other rule packs' setup extras (a vehicle's facing, SK3) apply to an offboard setup too.
        ctx.proc<SetupPlacedFn>(SETUP_PLACED)(ctx, a, decision);
        ctx.popDecision();
        // An entry queue set up last of all ends the setup.
        if (decision.data?.['phase'] === 'setup' && ctx.state.decisions.length === 0) ctx.proc<(c: Ctx) => void>('sk1.scenario.begin')(ctx);
      },
    });

    r.procedure<(c: Ctx) => void>('sk1.scenario.begin', () => (ctx) => {
      ctx.emit('turn.playerTurn', { turn: 1, attacker: statics(ctx).scenario.firstSide });
      advancePhase(ctx);
    });
    // A scenario with every unit in fixed hexes has no setup to place: play begins as the game is created, and it is the
    // same Player Turn 1 a placed setup begins, so what starts with it (SSR starting states) applies there too.
    r.procedure<GameBeginFn>(GAME_BEGIN, () => (ctx) => ctx.proc<(c: Ctx) => void>('sk1.scenario.begin')(ctx));

    r.action<Action & { unit: PieceId }>({
      type: 'move.exit',
      decisionKinds: ['phase'],
      // Each moving unit that may step off from where it stands now (the UI offers these; without them it
      // never shows the choice at all).
      legal(env, d) {
        const ms = env.state.phase === 'MPh' ? moveState(env) : null;
        if (!ms) return [];
        return ms.units.filter((unit) => exitRefusal(env, d.owner, unit) === null).map((unit) => ({ type: 'move.exit' as const, unit }));
      },
      validate: (env, a) => exitRefusal(env, a.side, a.unit),
      resolve(ctx, a) {
        ctx.emit('sk1.exited', exitRowOf(ctx, a.unit, a.side));
        // SW stay held by the exited unit and leave the map with it.
        const ms = moveState(ctx)!;
        const rest = ms.units.filter((u) => u !== a.unit);
        ctx.emit('sk1.move.state', { state: rest.length ? ({ ...ms, units: rest } satisfies MoveState) : null });
        ctx.popDecision();
        ctx.pushDecision({ kind: 'phase', owner: ctx.state.attacker, deadlineClass: 'turn', data: { phase: 'MPh' } });
      },
    });

    // Stepping off the map from an exit hex (the ordinary move step, into the offboard hex beyond the edge): the whole
    // stack exits, each unit as `move.exit` would (exiting one unit at a time from the wheel
    // is easily missed, leaving a stack sitting on the exit hexes at game end).
    r.contribute({
      id: 'sk1.exit.step',
      query: 'move.exitIllegal',
      apply(_v, { ms, to }, env) {
        if (env.state.phase !== 'MPh') return 'Units exit during the MPh';
        const side = env.state.attacker;
        for (const unit of ms.units) {
          const why = exitRefusal(env, side, unit);
          if (why) return why;
        }
        const cost = env.query('move.stepCost', { ms, to }, 1);
        const viaRoad = statics(env).map.roadHexside?.(ms.hex!, to) ?? false;
        for (const unit of ms.units) {
          const left = (ms.allowance[unit] ?? 0) - (ms.spent[unit] ?? 0) + (ms.roadOnly && viaRoad ? 1 : 0);
          if (cost > left) return `Exiting here costs ${cost} MF (${unit} has ${left})`;
        }
        return null;
      },
    });
    // Advancing off the map (ASLRB A2.6, "normal MPh/APh capabilities"; SK4 3.3: Good Order units exiting as part of the
    // VC, as if the offboard hex were Open Ground): from a hex the side may exit from now.
    r.contribute({
      id: 'sk1.scenario.advance-exit',
      query: 'advance.exitIllegal',
      ref: 'ASLRB A2.6; SK4 3.3',
      apply(_v, { units, side }, env) {
        for (const unit of units) {
          const p = env.state.pieces[unit];
          if (!p || p.loc.kind !== 'hex') return 'Not your unit on the map';
          if (!isGoodOrder(env, p)) return 'Only Good Order units may exit';
          const allowed = exitHexes(env, side, unit);
          if (allowed === null) return 'This scenario does not allow exiting';
          if (allowed.size === 0) return 'Exiting is not allowed yet this turn';
          if (!allowed.has(p.loc.hex)) return `Units exit from ${describeExits(env, side)}`;
  const banned = env.query('exit.fromIllegal', { unit, hex: p.loc.hex }, null);
  if (banned) return banned;
        }
        return null;
      },
    });
    r.procedure<AdvanceExitFn>(AP.exit, (next) => (ctx, units, to) => {
      next?.(ctx, units, to);
      for (const unit of units) ctx.emit('sk1.exited', exitRowOf(ctx, unit, pieceOf(ctx, unit).side));
    });
    r.procedure<MoveExitFn>(MOVE_EXIT, () => (ctx, ms) => {
      const side = ctx.state.attacker;
      for (const unit of [...ms.units].sort()) ctx.emit('sk1.exited', exitRowOf(ctx, unit, side, ms.hex ?? undefined));
      ctx.emit('sk1.move.state', { state: null });
      const top = ctx.state.decisions[ctx.state.decisions.length - 1];
      if (top?.kind === 'phase') ctx.popDecision(top.id);
      if (!ctx.state.result) ctx.pushDecision({ kind: 'phase', owner: ctx.state.attacker, deadlineClass: 'turn', data: { phase: 'MPh' } });
    });

    // Control is gained the moment a Good Order MMC occupies a hex with no enemy present
    // (SK1 2.0), so it is re-evaluated after every event that can change who is where or
    // in what state, not at the end of the phase.
    // hex.marker: a Melee counter coming off restores Good Order (SK1 2.0 "Good Order").
    // Of the tags, only broken (Good Order) and wreck (AFV Control) count.
    for (const event of ['piece.created', 'piece.moved', 'piece.eliminated', 'piece.tagged', 'piece.replaced', 'hex.marker']) {
      r.on({
        id: `sk1.scenario.control.${event}`,
        event,
        handler: (ctx, e) => {
          if (event === 'piece.tagged' && !CONTROL_TAGS.some((t) => t in (e.payload as { tags: Record<string, unknown> }).tags)) return;
          updateControl(ctx);
        },
      });
    }

    // "Win immediately": a Control condition worded so ends the game the moment Control changes
    // to satisfy it, before the other side gets to shoot back in the same phase.
    r.on({
      id: 'sk1.vc.immediate-control',
      event: 'sk1.control',
      handler(ctx) {
        if (ctx.state.result) return;
        for (const vc of statics(ctx).scenario.victory) {
          if ((vc.kind === 'controlHexes' || vc.kind === 'controlBuildings') && vc.immediate && achieved(ctx, vc)) {
            ctx.endGame({ winner: vc.side, reason: 'sudden death' });
            return;
          }
        }
      },
    });
    // "Win immediately" (e.g. "wins immediately upon Exiting ≥ 7 VP"): any such condition ends the game the moment it
    // holds, not when the phase ends, so the rest of the phase is never played. Checked when the next decision is asked,
    // like annihilation below, so the move or attack that met it is over first (a stack exiting together counts whole).
    r.on({
      id: 'sk1.vc.immediate',
      event: 'decision.pushed',
      handler(ctx) {
        if (ctx.state.result || ctx.state.phase === 'setup') return;
        const winner = immediateWinner(ctx);
        if (winner !== null) ctx.endGame({ winner, reason: 'sudden death' });
      },
    });
    // A side with no units left ends the game at once where every victory condition is then settled, and the VC decide
    // it as they stand. A condition the other side could still meet by playing on (an exit, Control) keeps the game going
    // to its end: wiping out the enemy wins only where the VC say so. Checked when the next decision is asked, so the
    // attack that did it, and anything it brings (a crew surviving its tank, Leader Loss), is over first.
    r.on({
      id: 'sk1.vc.annihilation',
      event: 'decision.pushed',
      handler(ctx) {
        if (ctx.state.result || ctx.state.phase === 'setup') return;
        const sc = statics(ctx).scenario;
        const sides = sc.sides.map((s) => s.side);
        // Only a side the card gives a force to can be wiped out.
        const gone = sides.filter((side) => sc.forces.some((f) => f.side === side) && !hasUnitsLeft(ctx, side));
        if (gone.length !== 1 || !sc.victory.every((vc) => settledWithout(vc, gone[0]!, ctx))) return;
        ctx.proc<GameSettleEndFn>(GAME_SETTLE_END)(ctx);
        ctx.endGame({ winner: evaluateVictory(ctx), reason: 'annihilation' });
      },
    });
    // A side with nothing left in play (its units all exited or eliminated, none to come) can no longer change
    // anything. Where every victory condition is then settled (the tallies of units lost and exited, a "no enemy in"
    // condition now true for good), the game ends at once and the VC decide it as they stand: playing on to the last
    // turn changes nothing. A condition the other side could still meet by playing on (Control, its own exits) keeps
    // the game going. Checked when the next decision is asked, like annihilation.
    r.on({
      id: 'sk1.vc.nothing-left',
      event: 'decision.pushed',
      handler(ctx) {
        if (ctx.state.result || ctx.state.phase === 'setup') return;
        const sc = statics(ctx).scenario;
        const sides = sc.sides.map((s) => s.side);
        const out = sides.filter((side) => sc.forces.some((f) => f.side === side) && hasUnitsLeft(ctx, side) && !hasUnitsInPlay(ctx, side));
        if (out.length !== 1 || !sc.victory.every((vc) => settledWithout(vc, out[0]!, ctx))) return;
        ctx.proc<GameSettleEndFn>(GAME_SETTLE_END)(ctx);
        ctx.endGame({ winner: evaluateVictory(ctx), reason: 'nothing left to play' });
      },
    });
    // Casualty VP once lost stay lost, so a CVP cap broken ("provided the Germans do not amass >= 9 CVP") or a CVP
    // goal reached settles that condition for the rest of the game. Where that fixes the game-end result whatever is
    // still to be played, the game ends at once with the result as the VC give it. Checked when the next decision is
    // asked, like annihilation, so the attack that did it is over first.
    r.on({
      id: 'sk1.vc.decided',
      event: 'decision.pushed',
      handler(ctx) {
        if (ctx.state.result || ctx.state.phase === 'setup') return;
        const decided = decidedResult(ctx);
        if (decided === undefined) return;
        ctx.proc<GameSettleEndFn>(GAME_SETTLE_END)(ctx);
        ctx.endGame({ winner: evaluateVictory(ctx), reason: 'result decided' });
      },
    });
    // A combined scenario's parts are recorded as it ends, and a side that won every part has a decisive ("double") victory.
    r.event<VictoryResult>({
      type: 'sk1.vc.result',
      apply(d, p) {
        d.ext[VC_RESULT] = p;
      },
    });
    r.procedure<ScenarioEndFn>(SCENARIO_END, (next) => (ctx) => {
      if (!statics(ctx).scenario.victoryParts?.length) return next!(ctx);
      ctx.proc<GameSettleEndFn>(GAME_SETTLE_END)(ctx);
      const res = victoryResult(ctx);
      ctx.emit('sk1.vc.result', res);
      ctx.endGame({ winner: ctx.query('game.winner', { reason: 'end of game' }, null), reason: res.decisive ? 'double victory' : 'scenario end' });
    });
    r.contribute({
      id: 'sk1.vc.winner',
      query: 'game.winner',
      layer: 0,
      apply: (_v, _c, env) => evaluateVictory(env),
    });
    r.contribute({
      id: 'sk1.vc.sudden-death',
      query: 'game.suddenDeath',
      layer: 0,
      apply(v, { phase }, env) {
        if (v) return v;
        // Only a condition the card words "win immediately" ends the game early; the rest wait for game end.
        const immediate = immediateWinner(env);
        if (immediate !== null) return immediate;
        for (const vc of statics(env).scenario.victory) {
          if (vc.kind === 'vpTally') continue;
          // "At the end of any of his MPh": judged as that phase of the side's own Player Turn ends.
          if (atEndOfPhase(vc) === phase && env.state.attacker === vc.side && achieved(env, vc)) return vc.side;
          // "At the end of any Player Turn": judged as the last phase of each Player Turn ends, either side's.
          if (atEndOfPlayerTurn(vc)) {
            const phases = env.query('turn.phases', {}, []);
            if (phase === phases[phases.length - 1] && achieved(env, vc)) return vc.side;
          }
          // "Win automatically at the end of Game Turn 4": judged as the second player's last phase of that turn ends.
          const t = atEndOfTurn(vc);
          if (t !== undefined && t === env.state.turn && env.state.attacker !== statics(env).scenario.firstSide) {
            const phases = env.query('turn.phases', {}, []);
            if (phase === phases[phases.length - 1] && achieved(env, vc)) return vc.side;
          }
        }
        return null;
      },
    });
  },
};

/** A force's setup step: 0 unless numbered, 'last' after every numbered step (`ScenarioForce.setupStage`). */
const setupStepOf = (force: ScenarioForce | undefined): number => (force?.setupStage === 'last' ? Number.MAX_SAFE_INTEGER : (force?.setupStage ?? 0));

/**
 * Players with units still to place get setup decisions: step by step (`ScenarioForce.setupStage`), and within a step the
 * setupFirst side first; a side's "set up last" forces wait in a decision of their own below every numbered step. Run as
 * the game is created, and as each later CG Date's setup begins.
 */
export function pushSetupDecisions(ctx: Ctx) {
  const sc = statics(ctx).scenario;
  const order = [...sc.sides].sort((a, b) => Number(!!b.setupFirst) - Number(!!a.setupFirst)).map((s) => s.side);
  const steps = [...new Set(sc.forces.map(setupStepOf))].sort((a, b) => a - b);
  const rounds = steps.flatMap((step) => order.map((side) => ({ side, step })));
  // A stack: the last round is pushed first.
  for (const { side, step } of [...rounds].reverse()) {
    // An entry queue is set up offboard in its side's setup step, after the side's units on the map (`setup.queue`).
    const queues = sc.forces.filter((f) => f.side === side && f.setup.kind === 'enter' && f.setup.queue && setupStepOf(f) === step);
    if (queues.length) ctx.pushDecision({ kind: OFFBOARD_SETUP_DECISION, owner: side, deadlineClass: 'setup', data: { phase: 'setup', queue: true } });
    if (unplaced(ctx, side, step).length === 0) continue;
    const stage = step === Number.MAX_SAFE_INTEGER ? 'last' : 'first';
    ctx.pushDecision({ kind: SETUP_DECISION, owner: side, deadlineClass: 'setup', data: { phase: 'setup', stage, ...(step > 0 && stage === 'first' ? { step } : {}) } });
  }
}

/** A side's units still to set up: all of them, or only those of one setup step (`setupStepOf`). */
function unplaced(env: QueryEnv, side: SideId, step?: number) {
  return Object.values(env.state.pieces)
    .filter((p) => p.side === side && p.loc.kind === 'offboard' && p.loc.edge === 'setup' && (step === undefined || pieceStepOf(env, p) === step))
    .sort(byId);
}

/** The setup step a setup decision places. */
const decisionStep = (d: Decision): number => (d.data?.['stage'] === 'last' ? Number.MAX_SAFE_INTEGER : ((d.data?.['step'] as number | undefined) ?? 0));

/**
 * "Simultaneous Set Up": while either side still has a setup step to place, a unit the other side has placed on the map is
 * not shown to it (ASLRB A2.9). Its counters waiting to be placed stay in view: the Order of Battle is printed on the card.
 */
export function hiddenBySimultaneousSetup(env: QueryEnv, piece: Piece, viewer: string | null): boolean {
  if (!statics(env).scenario.simultaneousSetup || viewer === null || viewer === piece.side) return false;
  if (!env.state.decisions.some((d) => d.kind === SETUP_DECISION)) return false;
  const at = piece.loc.kind === 'guarded' ? env.state.pieces[piece.loc.by] : piece;
  return !!at && locOf(env.state, at) !== null;
}

const CONTROL_TAGS = ['broken', 'wreck'];

/** Update hex/building Control: Good Order MMC in a location with no enemy units (SK1 2.0). */
export function updateControl(ctx: Ctx) {
  const prev = storedControl(ctx);
  const { next, changed } = nextControl(ctx, prev);
  if (changed) ctx.emit('sk1.control', { state: next });
  ctx.proc<ControlUpdatedFn>(CONTROL_UPDATED)(ctx);
}

/** Called after every Control update (`updateControl`), whether or not Control changed. Default: nothing. */
export const CONTROL_UPDATED = 'sk1.control.updated';
export type ControlUpdatedFn = (ctx: Ctx) => void;

/**
 * Control after the units' present positions act on `prev` (A26.11-A26.14; SK1 2.0), with `changed` when it differs.
 * `counts` limits the units that gain or deny Control (a side's view of it, A26.15); by default every unit counts.
 */
export function nextControl(ctx: QueryEnv, prev: ControlState, counts: (p: Piece) => boolean = () => true): { next: ControlState; changed: boolean } {
  let next: ControlState = { hexes: prev.hexes, buildings: { ...prev.buildings } };
  // Hex Control is copied on the first change only: the map of hexes held grows all game.
  let hexesChanged = false;
  const setHex = (h: HexId, side: SideId | undefined) => {
    if (side === undefined ? !(h in next.hexes) : next.hexes[h] === side) return;
    if (!hexesChanged) {
      next.hexes = { ...next.hexes };
      hexesChanged = true;
    }
    if (side === undefined) delete next.hexes[h];
    else next.hexes[h] = side;
  };
  const map = statics(ctx).map;
  // Sides present anywhere in a hex; Good Order MMC at its ground level (Hex Control, A26.13), at any non-rooftop
  // level (Building Control, A26.14), and per upper-level Location (A26.11).
  const bySide = new Map<HexId, Set<SideId>>();
  const goodMmc = new Map<HexId, Set<SideId>>();
  const goodInBuilding = new Map<HexId, Set<SideId>>();
  const upperSides = new Map<LocId, Set<SideId>>();
  const upperGood = new Map<LocId, Set<SideId>>();
  // Full ASL: the ground Location apart from the hex (A26.11, A26.13): who is in it, who may gain it.
  const groundApart = ctx.query('control.groundApart', {}, false);
  const groundSides = new Map<HexId, Set<SideId>>();
  const groundGood = new Map<HexId, Set<SideId>>();
  const add = <K>(m: Map<K, Set<SideId>>, k: K, side: SideId) => m.set(k, (m.get(k) ?? new Set()).add(side));
  // Full ASL: "Control cannot be gained via Bypass" (ASLRB A26.11): units in Bypass (or broken or pinned there) gain it
  // only once the MPh is over and they are in the obstacle (A4.32, A4.33).
  const bypassing = movingInBypass(ctx);
  // A hex in Close Combat keeps its Control until the CC there is over: simultaneous attacks are applied one after the
  // other (SK1 3.8), and a side wiped out first must not hand Control to units the other attack is about to eliminate.
  // The CC counter coming off re-evaluates it on whoever is left (a `hex.marker` event).
  const inCc = (h: HexId) => !!ctx.state.hexMarkers[h]?.['cc'];
  // Who denies Control: every Personnel unit and vehicle by default (S: "without the presence of an enemy unit"), an
  // armed one in full ASL (`'control.denies'`). Who gains it: a Good Order MMC not in Bypass (`'control.gains'`). A
  // building's units are counted apart (`inBuilding`): full ASL leaves a hex rubbled from the ground out of its building.
  const inBuilding = new Map<HexId, Set<SideId>>();
  for (const p of Object.values(ctx.state.pieces)) {
    if (p.loc.kind !== 'hex' || !counts(p)) continue;
    const personnel = !!(mmc(ctx, p) || smc(ctx, p));
    if (!personnel && !(isVehicleDef(defOf(ctx, p)) && p.tags['wreck'] !== true)) continue;
    const h = p.loc.hex;
    const ground = !p.loc.level && !p.loc.sub;
    const good = controlGainer(ctx, p, bypassing);
    if (controlDenies(ctx, p, 'hex', bypassing)) add(bySide, h, p.side);
    if (good && ground && controlGains(ctx, p, 'hex', bypassing)) add(goodMmc, h, p.side);
    if (map.hex(h)?.buildingId) {
      if (controlDenies(ctx, p, 'building', bypassing)) add(inBuilding, h, p.side);
      if (good && p.loc.sub !== 'roof' && controlGains(ctx, p, 'building', bypassing)) add(goodInBuilding, h, p.side);
    }
    if (ground && groundApart) {
      if (controlDenies(ctx, p, 'location', bypassing)) add(groundSides, h, p.side);
      if (good && controlGains(ctx, p, 'location', bypassing)) add(groundGood, h, p.side);
    }
    if (!ground) {
      const loc = locKey(p.loc);
      if (controlDenies(ctx, p, 'location', bypassing)) add(upperSides, loc, p.side);
      if (good && controlGains(ctx, p, 'location', bypassing)) add(upperGood, loc, p.side);
    }
  }
  for (const [h, sides] of goodMmc) {
    if (sides.size === 1 && (bySide.get(h)?.size ?? 0) === 1 && !inCc(h)) setHex(h, [...sides][0]!);
  }
  // An AFV Controls the hex it presently occupies if no Good Order enemy unit is there; Control reverts
  // to its former condition when the AFV leaves (SK4 Definitions). Infantry Control above outranks it. Full ASL: an armed
  // vehicle, blocked by an armed enemy unit, and the hex only where its Location is the hex's only one (A26.12).
  const afv: Record<HexId, SideId | null> = {};
  const vehicleSides = new Map<HexId, Set<SideId>>();
  for (const p of Object.values(ctx.state.pieces)) {
    if (p.loc.kind !== 'hex' || !isVehicleDef(defOf(ctx, p)) || p.tags['wreck'] === true || !counts(p)) continue;
    vehicleSides.set(p.loc.hex, (vehicleSides.get(p.loc.hex) ?? new Set()).add(p.side));
  }
  const infantryHeld = (h: HexId) => (goodMmc.get(h)?.size ?? 0) === 1 && (bySide.get(h)?.size ?? 0) === 1;
  for (const [h, sides] of vehicleSides) {
    if (sides.size !== 1 || inCc(h)) continue;
    const side = [...sides][0]!;
    const blocked = Object.values(ctx.state.pieces).some((p) => p.side !== side && p.loc.kind === 'hex' && p.loc.hex === h && !!(mmc(ctx, p) || smc(ctx, p)) && counts(p) && controlDenies(ctx, p, 'afv', bypassing));
    if (blocked || infantryHeld(h) || !ctx.query('control.afvHex', { hex: h }, true)) continue;
    afv[h] = prev.afv?.[h] !== undefined ? prev.afv[h]! : (next.hexes[h] ?? null);
    setHex(h, side);
  }
  for (const [h, former] of Object.entries(prev.afv ?? {})) {
    if (afv[h] !== undefined || inCc(h as HexId)) {
      if (afv[h] === undefined) afv[h] = former;
      continue;
    }
    // The AFV has gone (or Infantry took over): back to what it was, unless Infantry hold it now.
    if (infantryHeld(h as HexId)) continue;
    setHex(h as HexId, former ?? undefined);
  }
  if (Object.keys(afv).length) next.afv = afv;
  // Full ASL: a ground Location held by one side's Good Order MMC with no enemy unit in it is that side's, whoever holds the
  // hex (A26.11); recorded only where it differs from the hex, which a ground-level MMC with the hex to itself took with it.
  if (groundApart && (prev.ground || groundGood.size)) {
    const ground = { ...(prev.ground ?? {}) };
    for (const [h, sides] of groundGood) if (sides.size === 1 && (groundSides.get(h)?.size ?? 0) === 1 && !inCc(h)) ground[h] = [...sides][0]!;
    for (const h of Object.keys(ground)) if (ground[h] === next.hexes[h]) delete ground[h];
    if (Object.keys(ground).length) next.ground = ground;
  }
  // Buildings: controlled by a side with a Good Order MMC inside and no enemy units anywhere inside.
  for (const [b, hexes] of buildingHexes(map)) {
    if (hexes.some(inCc)) continue;
    const occupants = new Set(hexes.flatMap((h) => [...(inBuilding.get(h) ?? [])]));
    const good = new Set(hexes.flatMap((h) => [...(goodInBuilding.get(h) ?? [])]));
    if (good.size === 1 && occupants.size === 1) next.buildings[b] = [...good][0]!;
  }
  // Upper-level Locations: a Good Order MMC there with no enemy unit in the Location (A26.11).
  const locations = { ...(prev.locations ?? {}) };
  for (const [loc, sides] of upperGood) if (sides.size === 1 && (upperSides.get(loc)?.size ?? 0) === 1 && !inCc(hexOfLoc(loc))) locations[loc] = [...sides][0]!;
  if (Object.keys(locations).length) next.locations = locations;
  // Rules beyond the Starter Kit's may amend what the units' positions gave (full ASL: Control forfeited by Fire,
  // ASLRB A26.16; a building reduced to rubble, B24.1). The default leaves it as it is.
  const adjusted = ctx.query('control.adjust', { next, prev }, next);
  if (adjusted !== next) {
    hexesChanged = hexesChanged || !sameRecord(adjusted.hexes, prev.hexes);
    next = adjusted;
  }
  return { next, changed: hexesChanged || !sameControl(next, prev) };
}

/** A Good Order Infantry MMC not in Bypass: one that may gain Control where `'control.gains'` lets it (A26.11; SK1 2.0). */
function controlGainer(env: QueryEnv, p: Piece, bypassing?: Set<PieceId> | null): boolean {
  return !!mmc(env, p) && isGoodOrder(env, p) && !isBroken(p) && !bypassing?.has(p.id);
}

/** Whether `p` may gain Control at `scope` (A26.11-A26.14; SK1 2.0): a Good Order MMC not in Bypass, as the rules allow. */
export function controlGains(env: QueryEnv, p: Piece, scope: ControlScope, bypassing: Set<PieceId> | null = movingInBypass(env)): boolean {
  return controlGainer(env, p, bypassing) && env.query('control.gains', { unit: p.id, scope }, true);
}

/**
 * Whether `p` keeps the other side from gaining Control at `scope`, or an enemy AFV from Controlling its Location (`afv`).
 * By default any Personnel unit or non-wreck vehicle ("without the presence of an enemy unit", SK1/SK4 Definitions
 * "Control"; ASLRB A26.11 "A non-bypassing armed vehicle ... prevents the opponent from gaining Control"); against an AFV, a
 * Good Order MMC at ground level or a Good Order SMC ("devoid of Good Order enemy units", SK4 Definitions).
 */
export function controlDenies(env: QueryEnv, p: Piece, scope: ControlScope | 'afv', bypassing: Set<PieceId> | null = movingInBypass(env)): boolean {
  if (p.loc.kind !== 'hex') return false;
  const personnel = !!(mmc(env, p) || smc(env, p));
  const base =
    scope === 'afv'
      ? personnel && (smc(env, p) ? isGoodOrder(env, p) : !p.loc.level && !p.loc.sub && controlGainer(env, p, bypassing))
      : personnel || (isVehicleDef(defOf(env, p)) && p.tags['wreck'] !== true);
  return env.query('control.denies', { unit: p.id, scope }, base);
}

/** The units in Bypass in the move under way (or stopped there in it), which gain no Control (A26.11). */
function movingInBypass(env: QueryEnv): Set<PieceId> | null {
  const ms = moveState(env);
  return ms?.bypass ? new Set([...ms.units, ...Object.keys(ms.stoppedBypass ?? {})]) : null;
}

const buildingsOf = new WeakMap<GameMap, Map<string, HexId[]>>();
/** Each building's hexes (once per map: Control is re-evaluated after every piece event). */
/**
 * Control at scenario start: "a side gains Control of all hexes/buildings within its set-up area (except for those
 * within both sides' set-up areas), as well as all hexes/buildings on a board if that side is the only side which may
 * set up on that board" (SK4 Definitions "Control"; ASLRB A26.11). A force that enters, or appears later, sets up
 * nowhere at the start; one scattered around a hex chosen in play (`scatter`) may set up anywhere, so it denies the
 * other side every whole board. A building is Controlled with its hexes only when all of them are the side's.
 * Upper-level Locations follow their hex until a unit gains one (A26.11 Locations are not seeded).
 */
export function setupAreaControl(env: QueryEnv): ControlState {
  const sc = statics(env).scenario;
  const map = statics(env).map;
  const area = new Map<SideId, Set<HexId>>();
  const boards = new Map<SideId, Set<string>>();
  const everywhere = new Set<SideId>();
  for (const f of sc.forces) {
    if (f.setup.kind === 'enter') continue;
    if (f.setup.kind === 'scatter') {
      everywhere.add(f.side);
      continue;
    }
    for (const h of f.setup.hexes) {
      const hex = map.hex(h);
      if (!hex) continue;
      if (!area.has(f.side)) area.set(f.side, new Set());
      area.get(f.side)!.add(hex.id);
      if (!boards.has(f.side)) boards.set(f.side, new Set());
      boards.get(f.side)!.add(hex.board);
    }
  }
  const sides = [...new Set([...area.keys(), ...everywhere])];
  const hexes: Record<HexId, SideId> = {};
  for (const h of map.hexes()) {
    const owners = sides.filter((s) => area.get(s)?.has(h.id));
    if (owners.length === 1) hexes[h.id] = owners[0]!;
    else if (owners.length === 0) {
      const alone = sides.filter((s) => everywhere.has(s) || boards.get(s)?.has(h.board));
      if (alone.length === 1 && !everywhere.has(alone[0]!)) hexes[h.id] = alone[0]!;
    }
  }
  const buildings: Record<string, SideId> = {};
  for (const [b, bh] of buildingHexes(map)) {
    const side = hexes[bh[0]!];
    if (side && bh.every((h) => hexes[h] === side)) buildings[b] = side;
  }
  return { hexes, buildings };
}

function buildingHexes(map: GameMap): Map<string, HexId[]> {
  let buildings = buildingsOf.get(map);
  if (!buildings) {
    buildings = new Map();
    for (const h of map.hexes()) if (h.buildingId) buildings.set(h.buildingId, [...(buildings.get(h.buildingId) ?? []), h.id]);
    buildingsOf.set(map, buildings);
  }
  return buildings;
}

// Key order counts, as it did under the JSON comparison: an extra sk1.control event shifts decision ids.
const sameRecord = <T>(a: Record<string, T> | undefined, b: Record<string, T> | undefined): boolean => {
  const ka = a ? Object.keys(a) : [];
  const kb = b ? Object.keys(b) : [];
  return ka.length === kb.length && ka.every((k, i) => k === kb[i] && a![k] === b![k]);
};
/** Whether Control other than the hexes' is unchanged, as `JSON.stringify` equality would say. */
const sameControl = (a: ControlState, b: ControlState): boolean =>
  sameRecord(a.buildings, b.buildings) && sameRecord(a.afv, b.afv) && sameRecord(a.locations, b.locations) && sameRecord(a.ground, b.ground) && ('afv' in a) === ('afv' in b) && ('locations' in a) === ('locations' in b) && ('ground' in a) === ('ground' in b);

/** CVP `side` has lost: the sum of its casualty ledger. */
export function casualtyVp(env: QueryEnv, side: SideId): number {
  return casualties(env, side).reduce((a, c) => a + c.vp, 0);
}

/**
 * One row of the exit tally: a unit that left the map and the VP it scored for `side`. Full ASL adds the rows of prisoners
 * that left with their Guard (`prisoner`, credited to the captor, ASLRB A26.23), and a second row of each as the scenario
 * ends (`double`: "double exit VP at scenario end", A26.222).
 */
export interface ExitRow {
  unit: PieceId;
  side: SideId;
  vp: number;
  /** A prisoner exited with its Guard `guard` (full ASL). */
  prisoner?: true;
  guard?: PieceId;
  /** The end-of-scenario doubling of a prisoner's row. */
  double?: true;
  /** The hex the unit left the map from, the Game Turn and the side whose Player Turn it was (victory conditions that name exit hexes or a Player Turn). */
  from?: HexId;
  turn?: number;
  attacker?: SideId;
  /** A vehicle's MA was functioning as it exited (neither malfunctioned nor disabled). */
  ma?: boolean;
}

/** The exit row of a unit leaving the map from `from` now. */
export function exitRowOf(env: QueryEnv, unit: PieceId, side: SideId, from?: HexId): ExitRow {
  const p = env.state.pieces[unit];
  const at = from ?? (p?.loc.kind === 'hex' ? p.loc.hex : undefined);
  const ma = p ? env.query('vehicle.maFunctioning', { unit }, null as boolean | null) : null;
  return { unit, side, vp: env.query('vp.exit', { unit }, 0), ...(at ? { from: at } : {}), turn: env.state.turn, attacker: env.state.attacker, ...(ma !== null ? { ma } : {}) };
}

/** The exit rows credited to `side` (every side when omitted), in the order they were scored. */
export const exitRows = (env: QueryEnv, side?: SideId): ExitRow[] => ((env.state.ext[EXITED] as ExitRow[] | undefined) ?? []).filter((e) => side === undefined || e.side === side);

export function exitVp(env: QueryEnv, side: SideId): number {
  return exitRows(env, side).reduce((a, e) => a + e.vp, 0);
}

/** Exit VP a side has scored with its vehicles. */
export function vehicleExitVp(env: QueryEnv, side: SideId): number {
  return exitRows(env, side).filter((e) => env.state.pieces[e.unit] && defOf(env, env.state.pieces[e.unit]!).kind === 'vehicle').reduce((a, e) => a + e.vp, 0);
}

/** Whether an exit VP condition is met: the VP, and the part of them the card wants from AFV. */
export function exitVpMet(env: QueryEnv, vc: VictoryCondition & { kind: 'exitVp' }): boolean {
  // "Exiting ≥ 20 VP (excluding prisoners)": the rows of prisoners exited with their Guard (ASLRB A26.23) count nothing.
  const vp = vc.excludePrisoners ? exitRows(env, vc.side).filter((e) => !e.prisoner).reduce((a, e) => a + e.vp, 0) : exitVp(env, vc.side);
  return vp >= vc.vp && (vc.afvVpAtLeast === undefined || vehicleExitVp(env, vc.side) >= vc.afvVpAtLeast);
}

/** Pieces of a side that have left the map. */
export function exitedPieces(env: QueryEnv, side: SideId): Piece[] {
  return Object.values(env.state.pieces).filter((p) => p.side === side && p.loc.kind === 'offboard' && p.loc.edge === 'exited');
}

/** Half-squad equivalents (squad 2, half-squad 1) and leaders among a set of pieces. */
export function infantryCount(env: QueryEnv, pieces: Piece[]): { hs: number; smc: number } {
  let hs = 0;
  let leaders = 0;
  for (const p of pieces) {
    const m = mmc(env, p);
    if (m) hs += m.kind === 'squad' ? 2 : 1;
    else if (smc(env, p)) leaders++;
  }
  return { hs, smc: leaders };
}

/** The exits a side's victory conditions allow: an exit VP or AFV exit edge (or its stretch), an AFV VP race's exit hexes. */
function vcExitRules(sc: ScenarioDef, side: SideId): { side: SideId; edge?: string; hexes?: HexId[]; fromTurn?: number; infantryOnly?: boolean }[] {
  const out: { side: SideId; edge?: string; hexes?: HexId[]; fromTurn?: number; infantryOnly?: boolean }[] = [];
  for (const v of victoryLeaves(sc)) {
    if ((v.kind === 'exitVp' || v.kind === 'exitAfv') && v.side === side) out.push({ side, edge: v.edge, ...(v.hexes ? { hexes: v.hexes } : {}) });
    if (v.kind === 'afvVpRace' && v.exits[side]?.length) out.push({ side, hexes: v.exits[side] });
  }
  return out;
}

/** Every hex a side may ever exit from in a scenario, whatever the turn (for drawing the offboard hexes beyond them). */
export function exitHexesEver(sc: ScenarioDef, map: GameMap, side: SideId): Set<HexId> {
  const out = new Set<HexId>();
  const rules = [
    ...(sc.exits ?? []).filter((e) => e.side === side),
    ...vcExitRules(sc, side),
  ];
  for (const r of rules) {
    if (r.edge && !r.hexes?.length) for (const h of map.edge(r.edge)) out.add(h);
    for (const h of r.hexes ?? []) out.add(h);
  }
  return out;
}

/**
 * Hexes a side may exit from this turn: null when the scenario never lets it exit, an empty set
 * when its exit rules have not come into effect yet. An exitVp condition allows its edge.
 */
export function exitHexes(env: QueryEnv, side: SideId, unit?: PieceId): Set<HexId> | null {
  const sc = statics(env).scenario;
  const map = statics(env).map;
  const rules = [
    ...(sc.exits ?? []).filter((e) => e.side === side),
    ...vcExitRules(sc, side),
  ];
  if (!rules.length) return null;
  const out = new Set<HexId>();
  for (const r of rules) {
    if ((r.fromTurn ?? 1) > env.state.turn) continue;
    // An Infantry-only stretch is closed to a vehicle.
    if (r.infantryOnly && unit && defOf(env, pieceOf(env, unit)).kind === 'vehicle') continue;
    // An edge rule with hexes is limited to that stretch of the edge.
    if (r.edge && !r.hexes?.length) for (const h of map.edge(r.edge)) out.add(h);
    for (const h of r.hexes ?? []) out.add(h);
  }
  return out;
}

/** Why `unit` (of `side`) may not leave the map now: the MPh, a moving Good Order unit on an exit hex with the MF to step off. */
function exitRefusal(env: QueryEnv, side: SideId, unit: PieceId): string | null {
  if (env.state.phase !== 'MPh') return 'Units exit during the MPh';
  const ms = moveState(env);
  if (!ms || !ms.units.includes(unit)) return 'Only a moving unit can exit';
  const p = env.state.pieces[unit];
  if (!p || p.side !== side || p.loc.kind !== 'hex') return 'Not your unit on the map';
  if (!isGoodOrder(env, p)) return 'Only Good Order units may exit';
  const allowed = exitHexes(env, side, unit);
  if (allowed === null) return 'This scenario does not allow exiting';
  if (allowed.size === 0) return 'Exiting is not allowed yet this turn';
  if (!allowed.has(p.loc.hex)) return `Units exit from ${describeExits(env, side)}`;
  // Leaving the map costs the MF of entering the offboard hex (SK4 3.x).
  const { cost, left } = exitMf(env, ms, unit, p.loc.hex);
  if (cost > left) return `Exiting costs ${cost} MF (${left} left)`;
  return null;
}

function describeExits(env: QueryEnv, side: SideId): string {
  const sc = statics(env).scenario;
  const parts: string[] = [];
  for (const r of sc.exits ?? []) {
    if (r.side !== side) continue;
    if (r.edge) parts.push(`the ${r.edge} edge`);
    if (r.hexes?.length) parts.push(r.hexes.map(hexNamer(env)).join(', '));
  }
  for (const v of sc.victory) {
    if (v.kind !== 'exitVp' || v.side !== side) continue;
    const stretch = v.hexes?.length ? ` between ${hexName(v.hexes[0]!)} and ${hexName(v.hexes[v.hexes.length - 1]!)}` : '';
    parts.push(`the ${v.edge} edge${stretch}`);
  }
  return parts.join(' or ') || 'the map edge';
}

/** Whether a condition currently holds. Composite conditions recurse; `custom` never holds here. */
export function achieved(env: QueryEnv, vc: VictoryCondition): boolean {
  const ctl = controlState(env);
  switch (vc.kind) {
    case 'controlBuildings': {
      if (vc.moreThanEnemy) {
        const mine = vc.buildings.filter((b) => ctl.buildings[b] === vc.side).length;
        const theirs = vc.buildings.filter((b) => ctl.buildings[b] === otherSide(env.state, vc.side)).length;
        return mine > theirs && mine >= vc.atLeast;
      }
      const needed = vc.atLeast + (vc.perEnemyExit ? exitedMmc(env, otherSide(env.state, vc.side)) * vc.perEnemyExit : 0);
      return vc.buildings.filter((b) => ctl.buildings[b] === vc.side).length >= needed;
    }
    case 'controlHexes': {
      // Hex Control only: "an armed Good Order Infantry MMC ... can gain Control of the hex it occupies"
      // (ASLRB A26.13). Control of a building (A26.14, SK1 2.0) does not hand over its other hexes: in S3
      // ("Control ≥ 25 building hexes") each hex must be entered. Hex ids are taken by their map name (a
      // half hex shared by two boards has two).
      // B: "A hex containing a Melee is controlled by neither player"; D: "all stone building locations" (`allLocations`).
      return controlHexesHeld(env, vc) >= vc.atLeast;
    }
    case 'eliminateCvp':
      return casualtyVp(env, otherSide(env.state, vc.side)) >= cvpGoal(env, vc);
    case 'cvpBelow':
      return casualtyVp(env, vc.side) < vc.cvp;
    case 'exitVp':
      return exitVpMet(env, vc);
    case 'vpTally':
      return vpTally(env, vc).total >= vc.vp;
    case 'exitForce': {
      const mine = infantryCount(env, exitedFrom(env, vc.side, vc.from));
      const theirs = vc.perEnemyHsExit ? infantryCount(env, exitedFrom(env, otherSide(env.state, vc.side), vc.from)).hs * vc.perEnemyHsExit : 0;
      return mine.hs >= vc.hsEquivalents + theirs && mine.smc >= vc.smc;
    }
    case 'noGoodOrderEnemyIn': {
      const map = statics(env).map;
      const ids = new Set(vc.buildings ? vc.hexes.map((h) => map.hex(h)?.buildingId).filter((b): b is string => !!b) : []);
      const area = new Set(vc.hexes.map((h) => map.hex(h)?.id ?? h));
      for (const h of map.hexes()) if (h.buildingId && ids.has(h.buildingId)) area.add(h.id);
      const counts = (p: Piece) =>
        p.loc.kind === 'hex' && area.has(hexOfLoc(p.loc.hex)) && !!(mmc(env, p) || (!vc.mmcOnly && smc(env, p))) && (vc.allUnits || (vc.unbroken ? !isBroken(p) : isGoodOrder(env, p)));
      const holding = Object.values(env.state.pieces).filter((p) => p.side !== vc.side && counts(p));
      // B: "If only one player has an unbroken unit in the building": the side must have one there itself.
      if (vc.ownPresent && !Object.values(env.state.pieces).some((p) => p.side === vc.side && counts(p))) return false;
      return holding.length <= (vc.atMost ?? 0);
    }
    case 'clearAreas':
      return clearAreasTally(env, vc).clear >= vc.atLeast;
    case 'fewerLosses':
      return squadEquivalentsLost(env, vc.side) < squadEquivalentsLost(env, otherSide(env.state, vc.side));
    case 'losFirepower': {
      if (!vc.versus) return losFirepower(env, vc).total >= vc.fp;
      const map = statics(env).map;
      const controlled = [...new Set(vc.hexes.map((h) => map.hex(h)?.id ?? h))].filter((h) => ctl.hexes[h] === vc.side).length;
      return losFirepowerVersus(env, vc, otherSide(env.state, vc.side), controlled).met;
    }
    case 'goodOrderVp': {
      const t = areaVp(env, vc);
      return t.total >= vc.vp && t.units.filter((u) => !!smc(env, pieceOf(env, u.unit))).length >= (vc.leaders ?? 0);
    }
    case 'forcesInBuilding':
      return buildingWithForces(env, vc) !== null;
    case 'fewerMmcLost':
      return mmcLost(env, vc.side).length < mmcLost(env, otherSide(env.state, vc.side)).length;
    case 'all':
      return vc.of.every((c) => achieved(env, c));
    case 'any':
      return vc.of.some((c) => achieved(env, c));
    case 'squadEquivalentsIn':
      return squadEquivalentsInArea(env, vc).total >= vc.atLeast;
    case 'controlSwing': {
      const t = controlSwingTally(env, vc);
      return t.taken - t.lost >= vc.margin;
    }
    case 'squadRatio':
      return squadRatioMet(env, vc);
    case 'cvpLead': {
      const t = cvpLeadTally(env, vc);
      return t.amassed - t.lost >= vc.margin;
    }
    case 'roadPath':
      return roadPathMet(env, vc);
    case 'exitAfv':
    case 'afvVpRace':
    case 'gunsSilenced':
    case 'gunsEliminatedOrCaptured':
    case 'occupyGunHexes':
    case 'afvLead':
    case 'mobileAfv':
    case 'custom':
      // Decided by the rule pack that knows Guns (sk2.guns) or vehicles (sk3); never holds without it.
      return env.query('vc.achieved', { vc }, null) ?? false;
  }
}

/**
 * The tally of a `squadEquivalentsIn` condition: the side's unbroken MMC in the area as squad equivalents, plus `afvSe`
 * for each AFV there that is mobile with a functioning MA (the vehicle rules answer `area.armedMobileAfv`).
 */
export function squadEquivalentsInArea(env: QueryEnv, vc: Extract<VictoryCondition, { kind: 'squadEquivalentsIn' }>): { mmc: number; afv: number; total: number } {
  const map = statics(env).map;
  const area = new Set(vc.hexes.map((h) => map.hex(h)?.id ?? h));
  const units = Object.values(env.state.pieces).filter((p) => p.side === vc.side && p.loc.kind === 'hex' && area.has(p.loc.hex) && !!mmc(env, p) && !isBroken(p));
  const se = squadEquivalents(env, units);
  const afv = vc.afvSe ? env.query('area.armedMobileAfv', { side: vc.side, hexes: [...area] }, 0) : 0;
  return { mmc: se, afv, total: se + afv * (vc.afvSe ?? 0) };
}

/** The Game Turn at whose end a condition is judged ("win automatically at the end of Game Turn 4"), if the card sets one. */
export const atEndOfTurn = (vc: VictoryCondition): number | undefined => (vc.kind === 'controlHexes' ? vc.atEndOfTurn : undefined);

/** The phase of its own side's Player Turn at whose end a condition is judged ("at the end of any of his MPh"), if any. */
export const atEndOfPhase = (vc: VictoryCondition): string | undefined => (vc.kind === 'all' || vc.kind === 'any' ? vc.atEndOfPhase : undefined);

/** "Win at the end of any Player Turn if ...": judged as each Player Turn ends, either side's. */
export const atEndOfPlayerTurn = (vc: VictoryCondition): boolean => (vc.kind === 'all' || vc.kind === 'any') && vc.atEndOfPlayerTurn === true;

/** The side a condition the card words "win immediately" has already won for, or null. */
export function immediateWinner(env: QueryEnv): SideId | null {
  for (const vc of statics(env).scenario.victory) {
    // An immediate VP tally counts its game-end sources (Control at game end) only when the game ends.
    if (vc.kind === 'vpTally') {
      if (vc.immediate && vpTally(env, vc, { midGame: true }).total >= vc.vp) return vc.side;
      continue;
    }
    if (isImmediate(vc) && achieved(env, vc)) return vc.side;
  }
  return null;
}

/** A condition the card words "win immediately". */
export const isImmediate = (vc: VictoryCondition): boolean => 'immediate' in vc && vc.immediate === true;

/** Enemy MMC (squads and half-squads, each counting one) that have exited. */
function exitedMmc(env: QueryEnv, side: SideId): number {
  return exitedPieces(env, side).filter((p) => !!mmc(env, p)).length;
}

/** A place on the map a victory condition is about, for drawing on the board. */
export interface ObjectiveArea {
  /** The side that wins by taking/holding/exiting here. */
  side: SideId;
  /** A single objective hex (marked with a star) or a multi-hex region (a building, an exit edge). */
  kind: 'hex' | 'region';
  hexes: HexId[];
  /** Short caption, e.g. "Building N5" or "Exit E edge". */
  label: string;
  /** Index of the victory condition this belongs to (areas of one condition share a colour). */
  group: number;
}

const hexName = (id: HexId) => id.replace(BOARD_PREFIX_RE, '');

/**
 * The map objectives of a scenario's victory conditions: each listed hex, expanded to
 * its whole building where the condition is about buildings; exit edges as a region.
 */
export function objectiveAreas(scenario: ScenarioDef, map: GameMap): ObjectiveArea[] {
  const out: ObjectiveArea[] = [];
  const byBuilding = new Map<string, HexId[]>();
  for (const h of map.hexes()) if (h.buildingId) byBuilding.set(h.buildingId, [...(byBuilding.get(h.buildingId) ?? []), h.id]);
  const seen = new Set<string>();
  const push = (a: ObjectiveArea) => {
    const key = [...a.hexes].sort().join(',');
    if (a.hexes.length === 0 || seen.has(key)) return;
    seen.add(key);
    out.push(a);
  };
  const building = (side: SideId, group: number, id: string, at?: HexId) => {
    const hexes = byBuilding.get(id) ?? [];
    push({ side, kind: hexes.length > 1 ? 'region' : 'hex', hexes, label: `Building ${at ? hexName(at) : id}`, group });
  };
  const exitsOf = (side: SideId): HexId[] => (scenario.exits ?? []).filter((e) => e.side === side).flatMap((e) => [...(e.edge ? map.edge(e.edge) : []), ...(e.hexes ?? [])]);
  const walk = (vc: VictoryCondition, group: number) => {
    switch (vc.kind) {
      case 'all':
      case 'any':
        for (const c of vc.of) walk({ ...c, side: vc.side } as VictoryCondition, group);
        break;
      case 'exitForce':
        push({ side: vc.side, kind: 'region', hexes: exitsOf(vc.side), label: 'Exit', group });
        break;
      case 'controlHexes':
        // A few named hexes get a star each; a whole area ("≥ 25 building hexes on board z") is one tinted region.
        if (vc.hexes.length > 6) push({ side: vc.side, kind: 'region', hexes: vc.hexes.map((h) => map.hex(h)?.id ?? h), label: `Control ${vc.atLeast} of ${vc.hexes.length} ${vc.hexesLabel ?? 'hexes'}`, group });
        else for (const h of vc.hexes) push({ side: vc.side, kind: 'hex', hexes: [h], label: `Control ${hexName(h)}`, group });
        break;
      case 'controlBuildings':
        for (const b of vc.buildings) building(vc.side, group, b);
        break;
      case 'noGoodOrderEnemyIn':
        // A whole area ("≤ 7 hexes from S6") is one tinted region, as for controlHexes.
        if (!vc.buildings && vc.hexes.length > 6) {
          push({ side: vc.side, kind: 'region', hexes: vc.hexes.map((h) => map.hex(h)?.id ?? h), label: `Clear ${vc.hexesLabel ?? `${vc.hexes.length} hexes`}`, group });
          break;
        }
        for (const h of vc.hexes) {
          const b = vc.buildings ? map.hex(h)?.buildingId : undefined;
          if (b) building(vc.side, group, b, h);
          else push({ side: vc.side, kind: 'hex', hexes: [h], label: `Clear ${hexName(h)}`, group });
        }
        break;
      case 'clearAreas':
        // Each area (a hill) is its own tinted region.
        for (const a of vc.areas) push({ side: vc.side, kind: 'region', hexes: a.hexes.map((h) => map.hex(h)?.id ?? h), label: `Clear ${a.label}`, group });
        break;
      case 'exitVp':
        push({ side: vc.side, kind: 'region', hexes: vc.hexes?.length ? vc.hexes : map.edge(vc.edge), label: `Exit ${vc.edge} edge`, group });
        break;
      case 'losFirepower':
        push({ side: vc.side, kind: 'region', hexes: vc.hexes.map((h) => map.hex(h)?.id ?? h), label: `LOS + ${vc.fp} FP: ${vc.hexesLabel ?? `${vc.hexes.length} hexes`}`, group });
        break;
      case 'vpTally':
        // Each hex that scores (S32: the building hexes within 6 of vN9) gets its own mark.
        for (const src of vc.sources) if (src.kind === 'controlledHexes') for (const h of src.hexes) push({ side: vc.side, kind: 'hex', hexes: [map.hex(h)?.id ?? h], label: `+${src.vp} VP: ${hexName(h)}`, group });
        break;
      case 'goodOrderVp':
        push({ side: vc.side, kind: 'region', hexes: vc.hexes.map((h) => map.hex(h)?.id ?? h), label: `${vc.vp} VP of Good Order units: ${vc.hexesLabel ?? `${vc.hexes.length} hexes`}`, group });
        break;
      case 'squadEquivalentsIn':
        push({ side: vc.side, kind: 'region', hexes: vc.hexes.map((h) => map.hex(h)?.id ?? h), label: `${vc.atLeast} squad equivalents: ${vc.hexesLabel ?? `${vc.hexes.length} hexes`}`, group });
        break;
      case 'controlSwing':
        for (const b of [...vc.taken, ...vc.held]) building(vc.side, group, b);
        break;
      case 'roadPath':
        push({ side: vc.side, kind: 'region', hexes: vc.from.map((h) => map.hex(h)?.id ?? h), label: `Road from ${vc.fromLabel ?? 'here'}`, group });
        push({ side: vc.side, kind: 'region', hexes: vc.to.map((h) => map.hex(h)?.id ?? h), label: `Road to ${vc.toLabel ?? 'here'}`, group });
        break;
      case 'exitAfv':
        push({ side: vc.side, kind: 'region', hexes: vc.hexes?.length ? vc.hexes : map.edge(vc.edge), label: `Exit AFV ${vc.edge} edge`, group });
        break;
      case 'afvVpRace':
        for (const [side, hexes] of Object.entries(vc.exits)) if (hexes?.length) push({ side, kind: 'region', hexes, label: 'AFV exit', group });
        break;
      default:
        break;
    }
  };
  scenario.victory.forEach(walk);
  return out;
}

/**
 * End-of-game evaluation. Each VC names the side that wins by achieving it; if none
 * is achieved, the side whose VC is defensive (i.e. the other side) wins.
 */
export function evaluateVictory(env: QueryEnv): SideId | null {
  return victoryResult(env).winner;
}

/** The game-end result: the winner (null for a draw) and, for a combined scenario won in every part, `decisive` ("double" victory). */
export interface VictoryResult {
  winner: SideId | null;
  decisive?: true;
  /** A combined scenario's parts, each with its own result. */
  parts?: { label: string; winner: SideId | null }[];
}

/** The result of a list of conditions judged as one scenario at game end (`ties`, `defaultWinner`: the card's "any other result"). */
function judge(env: QueryEnv, list: VictoryCondition[], ties?: 'draw', defaultWinner?: SideId): SideId | null {
  const sc = statics(env).scenario;
  // A condition judged at the end of an earlier Game Turn has had its moment (see the trigger in scenarioModule).
  // One judged at the end of a phase (LMA5: "at the end of any of his MPh") is never judged at game end.
  const met = list.filter((vc) => !(atEndOfTurn(vc) !== undefined && atEndOfTurn(vc) !== sc.turns) && atEndOfPhase(vc) === undefined && achieved(env, vc));
  if (met.length) {
    // B: "Any other result is a draw": conditions of both sides met at once.
    if (ties === 'draw' && new Set(met.map((v) => v.side)).size > 1) return null;
    return met[0]!.side;
  }
  // I: "Any other result is an American victory."
  if (defaultWinner) return defaultWinner;
  // Nobody achieved their VC: the side without an offensive VC wins.
  const offensive = new Set(list.map((v) => v.side));
  const defenders = sc.sides.map((s) => s.side).filter((s) => !offensive.has(s));
  return defenders.length === 1 ? defenders[0]! : null;
}

/**
 * The game-end result. A combined scenario (`victoryParts`, C: "If each side fulfills one Victory Condition, the game is a
 * draw. If a player fulfills one Victory Condition and draws the other, he wins. A decisive or 'double' victory is achieved
 * when a player fulfills both") judges each part as a scenario of its own: the side with more parts won wins. A draw may be
 * broken by an agreed special rule (`vc.drawBreak`).
 */
export function victoryResult(env: QueryEnv): VictoryResult {
  const sc = statics(env).scenario;
  let out: VictoryResult;
  if (sc.victoryParts?.length) {
    const parts = sc.victoryParts.map((pt) => ({ label: pt.label, winner: judge(env, pt.of.map((i) => sc.victory[i]!).filter(Boolean), pt.ties, pt.defaultWinner) }));
    const wins = new Map<SideId, number>();
    for (const pt of parts) if (pt.winner) wins.set(pt.winner, (wins.get(pt.winner) ?? 0) + 1);
    const ranked = [...wins.entries()].sort((a, b) => b[1] - a[1]);
    const winner = ranked.length && (ranked.length === 1 || ranked[0]![1] > ranked[1]![1]) ? ranked[0]![0] : null;
    out = { winner, ...(winner && parts.every((pt) => pt.winner === winner) ? { decisive: true as const } : {}), parts };
  } else out = { winner: judge(env, sc.victory, sc.victoryTies, sc.defaultWinner) };
  if (out.winner === null) {
    const broken = env.query('vc.drawBreak', {}, null);
    if (broken) out = { ...out, winner: broken };
  }
  return out;
}

/** Casualty VP that can never be lost again: eliminations and Casualty Reductions, not prisoners (released, A26.222). */
function lastingCvp(env: QueryEnv, side: SideId): number {
  return casualties(env, side).reduce((a, c) => a + (c.kind === 'eliminated' || c.kind === 'reduced' ? c.vp : 0), 0);
}

/** Whether a condition will hold at game end whatever happens until then: a CVP goal already reached. */
function heldForGood(env: QueryEnv, vc: VictoryCondition): boolean {
  switch (vc.kind) {
    case 'eliminateCvp':
      return lastingCvp(env, otherSide(env.state, vc.side)) >= cvpGoal(env, vc);
    case 'all':
      return vc.of.every((c) => heldForGood(env, c));
    case 'any':
      return vc.of.some((c) => heldForGood(env, c));
    default:
      return false;
  }
}

/** Whether a condition can no longer hold at game end: a CVP cap already reached. */
function lostForGood(env: QueryEnv, vc: VictoryCondition): boolean {
  switch (vc.kind) {
    case 'cvpBelow':
      return lastingCvp(env, vc.side) >= vc.cvp;
    case 'all':
      return vc.of.some((c) => lostForGood(env, c));
    case 'any':
      return vc.of.every((c) => lostForGood(env, c));
    default:
      return false;
  }
}

/**
 * The game-end winner (`evaluateVictory`) if nothing still to be played can change it, else undefined. Conditions are
 * judged in card order as `evaluateVictory` does: each must be lost for good until one is held for good, or all are lost
 * (the side without an offensive VC wins). Only conditions judged at game end count; one judged at the end of a turn or a
 * phase keeps the game going.
 */
export function decidedResult(env: QueryEnv): SideId | null | undefined {
  const sc = statics(env).scenario;
  // A combined scenario, or one where both sides' conditions met make a draw, is judged as it ends.
  if (sc.victoryParts?.length || sc.victoryTies) return undefined;
  for (const vc of sc.victory) {
    if (atEndOfTurn(vc) !== undefined || atEndOfPhase(vc) !== undefined) return undefined;
    // A condition worded "win immediately" ends the game by its own rule (game.suddenDeath).
    if (heldForGood(env, vc)) return isImmediate(vc) ? undefined : vc.side;
    if (!lostForGood(env, vc)) return undefined;
  }
  if (sc.defaultWinner) return sc.defaultWinner;
  const offensive = new Set(sc.victory.map((v) => v.side));
  const defenders = sc.sides.map((s) => s.side).filter((s) => !offensive.has(s));
  return defenders.length === 1 ? defenders[0]! : undefined;
}

/**
 * Whether a side has a unit left: personnel or a vehicle that is not a wreck, on the map, waiting
 * offboard, aboard a vehicle or exited; or reinforcements still to be rolled for. Weapons do not count.
 */
/**
 * Whether a side still has a unit that may act: as `hasUnitsLeft`, less the units that have left the map for good
 * (exited for victory points, SK1 3.3).
 */
export function hasUnitsInPlay(env: QueryEnv, side: SideId): boolean {
  for (const p of Object.values(env.state.pieces)) {
    if (p.side !== side || p.loc.kind === 'eliminated' || p.tags['wreck'] === true) continue;
    if (hasLeftMap(p)) continue;
    if (p.tags['entryRoll'] === 'ssr' && p.tags['entryTurn'] === 0) continue;
    const d = defOf(env, p);
    if (isPersonnelDef(d) || isVehicleDef(d)) return true;
  }
  return env.query('side.reinforcementsPending', { side }, false);
}

/**
 * Whether a victory condition can no longer change once side `out` has nothing left in play: the tallies of
 * units lost and exited (nobody is left to lose, kill or exit them), `out`'s own exits, and a "no enemy in" or
 * "clear of the enemy" condition of the other side, now true for good. Control, the other side's exits and the
 * like may still change, so they are not settled. Given the position (`env`), the other side's exits already enough are
 * settled too: exited units never come back, and `out` exits no more (SK1 3.3). So is an "any" with a part met for good.
 * `out`'s own "no enemy in" or "clear of the enemy" condition, unmet as things stand, is settled as well: with no
 * `out` unit left to break or eliminate them, the other side's units holding it could give it up only by leaving of
 * their own accord. Met as things stand, it is not: the other side may still move in. An "all" with a part unmet for
 * good is settled, as it can never hold.
 */
export function settledWithout(vc: VictoryCondition, out: SideId, env?: QueryEnv): boolean {
  switch (vc.kind) {
    case 'afvLead':
    case 'fewerLosses':
    case 'fewerMmcLost':
    case 'eliminateCvp':
    case 'cvpBelow':
      return true;
    case 'exitVp':
    case 'exitForce':
      return vc.side === out || (!!env && achieved(env, vc));
    case 'noGoodOrderEnemyIn':
    case 'clearAreas':
      return vc.side !== out || (!!env && !achieved(env, vc));
    case 'any':
      if (env && atEndOfPhase(vc) === undefined && vc.of.some((c) => settledWithout(c, out, env) && achieved(env, c))) return true;
      return vc.of.every((c) => settledWithout(c, out, env));
    case 'all':
      if (env && vc.of.some((c) => settledWithout(c, out, env) && !achieved(env, c))) return true;
      return vc.of.every((c) => settledWithout(c, out, env));
    default:
      return false;
  }
}

export function hasUnitsLeft(env: QueryEnv, side: SideId): boolean {
  for (const p of Object.values(env.state.pieces)) {
    if (p.side !== side || p.loc.kind === 'eliminated' || p.tags['wreck'] === true) continue;
    // A unit only a special rule may still bring in (LMA5's replacement leader) is not one the side has.
    if (p.tags['entryRoll'] === 'ssr' && p.tags['entryTurn'] === 0) continue;
    const d = defOf(env, p);
    if (isPersonnelDef(d) || isVehicleDef(d)) return true;
  }
  return env.query('side.reinforcementsPending', { side }, false);
}
