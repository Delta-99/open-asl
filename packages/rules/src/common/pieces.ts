import type {
  GameState,
  HexId,
  Location,
  Piece,
  PieceId,
  QueryEnv,
  QueryName,
  RuleModule,
  Scalar,
  SideId,
} from '@asl/engine';
import type { CounterDef, GunDef, MmcDef, SmcDef, Statics, SwDef, VehicleDef } from './statics';
import { locKey, locationAt, type LocId } from './location';
import { installDrOriginal } from './dice';
import { campaignStatics } from '../commercial/campaign/dated';

/** `GameState.ext` key: the side that won the die roll for who moves first (`ScenarioDef.firstSideRoll`, `sk1/firstSideRoll.ts`). */
export const FIRST_SIDE_EXT = 'sk1.firstSide';
const rolledViews = new WeakMap<Statics, Map<SideId, Statics>>();

/**
 * The game's statics. In a Campaign Game the scenario is the CG Date's in play (`campaign/dated.ts`): its length, first
 * side and special rules change from one date to the next within one game. A card that rolls for who moves first has that
 * side as `firstSide` once the roll is made (`FIRST_SIDE_EXT`).
 */
export const statics = (env: { statics: unknown; state?: GameState }): Statics => {
  const s = env.statics as Statics;
  const base = s.scenario?.campaign ? campaignStatics(s, env.state) : s;
  if (!base.scenario?.firstSideRoll) return base;
  const rolled = env.state?.ext[FIRST_SIDE_EXT] as SideId | undefined;
  if (rolled === undefined || rolled === base.scenario.firstSide) return base;
  let views = rolledViews.get(base);
  if (!views) rolledViews.set(base, (views = new Map()));
  let v = views.get(rolled);
  if (!v) views.set(rolled, (v = { ...base, scenario: { ...base.scenario, firstSide: rolled } }));
  return v;
};

/**
 * A refusal's or log line's rule reference: the Starter Kit's, or in a full ASL game the ASLRB's, so that a full ASL player is
 * never sent to a Starter Kit rule the ASLRB replaces.
 */
export const ruleRef = (env: { statics: unknown; state?: GameState }, sk: string, asl: string): string =>
  statics(env).scenario.ruleset === 'full-asl' ? asl : sk;

export function defOf(env: { statics: unknown }, piece: Piece): CounterDef {
  const d = statics(env).counters[piece.defId];
  if (!d) throw new Error(`Unknown counter def "${piece.defId}"`);
  return d;
}

/** Infantry (MMC and SMC); never a weapon or a vehicle. */
export const isPersonnelDef = (d: CounterDef): d is MmcDef | SmcDef => d.kind === 'squad' || d.kind === 'hs' || d.kind === 'crew' || d.kind === 'leader';
export const isVehicleDef = (d: CounterDef): d is VehicleDef => d.kind === 'vehicle';
export const isMmcDef = (d: CounterDef): d is MmcDef => d.kind === 'squad' || d.kind === 'hs' || d.kind === 'crew';
export const isSmcDef = (d: CounterDef): d is SmcDef => d.kind === 'leader';
export const isSwDef = (d: CounterDef): d is SwDef => d.kind === 'sw';
export const isGunDef = (d: CounterDef): d is GunDef => d.kind === 'gun';
/** Weapons (SK4 4.0): SW and Guns alike are possessed, transferred, recovered and destroyed the same way. */
export const isWeaponDef = (d: CounterDef): d is SwDef | GunDef => d.kind === 'sw' || d.kind === 'gun';
/** A vehicular MG (SK4 7.8): part of its vehicle, so never dropped, transferred or destroyed on its own. */
export const isFixedWeapon = (env: QueryEnv, p: Piece): boolean => {
  const d = defOf(env, p);
  return d.kind === 'sw' && !!d.fixed;
};

export const hexOf = (state: GameState, p: Piece): HexId | null => {
  if (p.loc.kind === 'hex') return p.loc.hex;
  if (p.loc.kind === 'held' || p.loc.kind === 'aboard') {
    const holder = state.pieces[p.loc.by];
    return holder ? hexOf(state, holder) : null;
  }
  return null;
};

export const isOnMap = (p: Piece) => p.loc.kind === 'hex';
/**
 * Whether a piece has left the map for good: exited (for VP, by an SSR or under Recall), or a Guard that escorted its
 * prisoners off a Friendly Board Edge (ASLRB A20.53, full ASL). Neither comes back, enters or counts as waiting offboard.
 */
export const hasLeftMap = (p: Pick<Piece, 'loc'>) => p.loc.kind === 'offboard' && (p.loc.edge === 'exited' || p.loc.edge === 'escorted');
export const isAlive = (p: Piece) => p.loc.kind !== 'eliminated';

/*
 * Occupants of a Location (ASLRB A2.8). At ground level a Location id is the hex id, so in the Starter Kit
 * (always at ground level) these are the occupants of the hex. The `…InHex` variants take every Location
 * of a hex, for the rules that speak of the hex as a whole (one vehicle per hex, Hex Control).
 */

/**
 * The pieces of a state grouped by where they stand: directly in a Location (`at`), in any Location of a hex (`inHex`), held
 * by a piece (`held`), each list in the order of `Object.values(pieces)`. A state's pieces never change (a new state has a
 * new record), so it is worked out once per record.
 */
interface PieceIndex {
  at: Map<LocId, Piece[]>;
  inHex: Map<HexId, Piece[]>;
  held: Map<PieceId, Piece[]>;
}
const pieceIndexes = new WeakMap<Record<PieceId, Piece>, PieceIndex>();
const NO_PIECES: readonly Piece[] = Object.freeze([]);
function pieceIndex(pieces: Record<PieceId, Piece>): PieceIndex {
  let ix = pieceIndexes.get(pieces);
  if (ix) return ix;
  ix = { at: new Map(), inHex: new Map(), held: new Map() };
  const push = <K>(m: Map<K, Piece[]>, k: K, p: Piece) => {
    const l = m.get(k);
    if (l) l.push(p);
    else m.set(k, [p]);
  };
  for (const p of Object.values(pieces)) {
    if (p.loc.kind === 'hex') {
      push(ix.at, locKey(p.loc), p);
      push(ix.inHex, p.loc.hex, p);
    } else if (p.loc.kind === 'held') push(ix.held, p.loc.by, p);
  }
  pieceIndexes.set(pieces, ix);
  return ix;
}
/** The pieces standing directly in a Location (as `isAt` tells), in `Object.values` order. */
const piecesAt = (state: GameState, loc: LocId): readonly Piece[] => pieceIndex(state.pieces).at.get(loc) ?? NO_PIECES;
/** The pieces standing in any Location of a hex, in `Object.values` order. */
const piecesInHex = (state: GameState, hex: HexId): readonly Piece[] => pieceIndex(state.pieces).inHex.get(hex) ?? NO_PIECES;

const personnelIn = (env: QueryEnv, among: readonly Piece[], side?: SideId): Piece[] => among.filter((p) => (side === undefined || p.side === side) && isPersonnelDef(defOf(env, p)));
const vehiclesIn = (env: QueryEnv, among: readonly Piece[], side?: SideId, mobileOnly = false): Piece[] =>
  among.filter((p) => (side === undefined || p.side === side) && isVehicleDef(defOf(env, p)) && (!mobileOnly || p.tags['wreck'] !== true));

/** All personnel (MMC/SMC) directly in a Location. */
export const personnelAt = (env: QueryEnv, loc: LocId, side?: SideId): Piece[] => personnelIn(env, piecesAt(env.state, loc), side);
/** All personnel in every Location of a hex. */
export const personnelInHex = (env: QueryEnv, hex: HexId, side?: SideId): Piece[] => personnelIn(env, piecesInHex(env.state, hex), side);

/** Vehicles directly in a Location (wrecks included unless `mobileOnly`). */
export const vehiclesAt = (env: QueryEnv, loc: LocId, side?: SideId, mobileOnly = false): Piece[] => vehiclesIn(env, piecesAt(env.state, loc), side, mobileOnly);
/** Vehicles anywhere in a hex. */
export const vehiclesInHex = (env: QueryEnv, hex: HexId, side?: SideId, mobileOnly = false): Piece[] => vehiclesIn(env, piecesInHex(env.state, hex), side, mobileOnly);

/** Personnel and non-wreck vehicles in a Location: the units a side has there. */
export function unitsAt(env: QueryEnv, loc: LocId, side?: SideId): Piece[] {
  return [...personnelAt(env, loc, side), ...vehiclesAt(env, loc, side, true)];
}
/** Personnel and non-wreck vehicles in every Location of a hex. */
export function unitsInHex(env: QueryEnv, hex: HexId, side?: SideId): Piece[] {
  return [...personnelInHex(env, hex, side), ...vehiclesInHex(env, hex, side, true)];
}

/** Weapons (SW and Guns) lying unpossessed in a Location. */
export function unpossessedWeaponsAt(env: QueryEnv, loc: LocId): Piece[] {
  return piecesAt(env.state, loc).filter((p) => isWeaponDef(defOf(env, p)));
}
/** Weapons lying unpossessed in every Location of a hex. */
export function unpossessedWeaponsInHex(env: QueryEnv, hex: HexId): Piece[] {
  return piecesInHex(env.state, hex).filter((p) => isWeaponDef(defOf(env, p)));
}
/** @deprecated Use `unpossessedWeaponsAt` (it has always meant every weapon lying in the hex). */
export const unpossessedSwAt = unpossessedWeaponsAt;

export function swHeldBy(state: GameState, holder: PieceId): Piece[] {
  return [...(pieceIndex(state.pieces).held.get(holder) ?? NO_PIECES)];
}

export function personnelOf(env: QueryEnv, side: SideId): Piece[] {
  return Object.values(env.state.pieces).filter(
    (p) => p.side === side && isAlive(p) && isPersonnelDef(defOf(env, p)),
  );
}

export const otherSide = (state: GameState, side: SideId) => state.sides.find((s) => s !== side)!;

export const tag = <T extends Scalar>(p: Piece, key: string): T | undefined =>
  p.tags[key] as T | undefined;

/** Stable piece ordering for deterministic iteration. */
export const byId = (a: Piece, b: Piece) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export interface PieceEvents {
  'piece.created': { piece: Piece };
  'piece.moved': { id: PieceId; loc: Location };
  /** null removes a tag. */
  'piece.tagged': { id: PieceId; tags: Record<string, Scalar> };
  /** Swap the counter (Casualty Reduction, ELR replacement, flips that change stats). `from` is the counter it was. */
  /** `reason`: 'elr' for an ELR replacement (SK1 5.1), 'cr' for Casualty Reduction. */
  'piece.replaced': { id: PieceId; defId: string; from?: string; reason?: 'elr' | 'cr' | 'commissar' | 'commissar-sub' | 'ssr' | 'deploy' | 'step' | 'rally' | 'recombine' | 'bh' | 'bolted' | 'cycle' };
  'piece.eliminated': { id: PieceId; reason: string };
  /** null removes the marker. */
  /**
   * `residual`: for a Residual FP counter, how its size was found (ASLRB A8.26): the IFT column of the attack, the
   * points of positive DRM from outside the target hex, and any columns added back (Air Bursts). For the log only.
   */
  'hex.marker': { hex: HexId; key: string; value: Scalar; residual?: { column: number; outside: number; bonus: number } };
}

/** Generic piece/marker events shared by every ruleset. */
/** The queries every ruleset declares pure (`RuleBuilder.pure`). */
export const PURE_QUERIES: QueryName[] = [
  'piece.visibleTo',
  'piece.knownTo',
  'piece.fireTarget',
  'loc.height',
  'hex.locations',
  'hex.terrain',
  'loc.adjacent',
  'los.trace',
  'rout.enemyNear',
  'rout.enemyNode',
  'control.gains',
  'control.denies',
];

export const piecesModule: RuleModule = {
  id: 'common.pieces',
  install(r) {
    // Pure functions of the state, asked many times over for each one: kept per state by the engine (`RuleBuilder.pure`).
    // A contribution to one reads only the state, the statics and its context.
    for (const q of PURE_QUERIES) r.pure(q);
    // Every hexside obstacle of the map, asked for each LOS traced: one frozen list per state, read by every caller.
    r.pure('los.hexsides', { shared: true });
    // Every ruleset has the shared `dr.original` procedure (a no-op until a rule such as A14.1 wraps it).
    installDrOriginal(r);
    r.event<PieceEvents['piece.created']>({
      type: 'piece.created',
      apply(d, p) {
        d.pieces[p.piece.id] = p.piece;
      },
    });
    r.event<PieceEvents['piece.moved']>({
      type: 'piece.moved',
      apply(d, p) {
        d.pieces[p.id]!.loc = p.loc;
      },
    });
    r.event<PieceEvents['piece.tagged']>({
      type: 'piece.tagged',
      apply(d, p) {
        const piece = d.pieces[p.id]!;
        for (const [k, v] of Object.entries(p.tags)) {
          if (v === null) delete piece.tags[k];
          else piece.tags[k] = v;
        }
      },
    });
    r.event<PieceEvents['piece.replaced']>({
      type: 'piece.replaced',
      apply(d, p) {
        d.pieces[p.id]!.defId = p.defId;
      },
    });
    r.event<PieceEvents['piece.eliminated']>({
      type: 'piece.eliminated',
      apply(d, p) {
        const piece = d.pieces[p.id]!;
        // Keep where it died so possessed SW can be left in that Location (its LocId: the hex id at ground level).
        // Full ASL: and its entrenchment position, so a dropped weapon stays beneath the foxhole (ASLRB B27.13).
        // A Passenger's: the vehicle it rode in, where its SW stay (ASLRB D6.31).
        piece.tags = piece.loc.kind === 'hex' ? { lastHex: locKey(piece.loc), ...(piece.loc.pos?.ent ? { lastEnt: piece.loc.pos.ent } : {}), ...(piece.loc.pos?.wire ? { lastWire: piece.loc.pos.wire } : {}) } : piece.loc.kind === 'aboard' ? { lastAboard: piece.loc.by } : {};
        piece.loc = { kind: 'eliminated' };
      },
    });
    r.event<PieceEvents['hex.marker']>({
      type: 'hex.marker',
      apply(d, p) {
        const markers = (d.hexMarkers[p.hex] ??= {});
        if (p.value === null) delete markers[p.key];
        else markers[p.key] = p.value;
        if (Object.keys(markers).length === 0) delete d.hexMarkers[p.hex];
      },
    });
    // Dropped SW stay in the location of a unit that was eliminated (SK1 4.0).
    r.on<PieceEvents['piece.eliminated']>({
      id: 'common.pieces.drop-sw-on-elimination',
      event: 'piece.eliminated',
      handler(ctx, ev) {
        const aboard = ctx.state.pieces[ev.payload.id]?.tags['lastAboard'] as PieceId | undefined;
        const inVehicle = aboard && ctx.state.pieces[aboard]?.loc.kind !== 'eliminated' ? aboard : null;
        // A vehicle's own weapons (its MA and vehicular MGs) are part of it, not SW: removed with it (a wreck pushed aside,
        // D10.42; one lost in a Blaze, D10.41; an Armored Cupola, D9.52), they leave nothing in its Location.
        const holder = ctx.state.pieces[ev.payload.id];
        const ownWeapons = !!holder && isVehicleDef(defOf(ctx, holder));
        for (const sw of swHeldBy(ctx.state, ev.payload.id).sort(byId)) {
          // A vehicular MG is part of its vehicle (SK4 7.8): it goes with it, never left in the hex for Infantry to take; so
          // does every weapon a vehicle removed from play holds as its own.
          if (ownWeapons || isFixedWeapon(ctx, sw)) {
            ctx.emit('piece.moved', { id: sw.id, loc: { kind: 'eliminated' } });
            continue;
          }
          if (inVehicle) {
            ctx.emit('piece.moved', { id: sw.id, loc: { kind: 'aboard', by: inVehicle } });
            continue;
          }
          const loc = lastLocOf(ctx.state, ev.payload.id);
          const ent = ctx.state.pieces[ev.payload.id]?.tags['lastEnt'] as 'foxhole' | 'trench' | 'ditch' | undefined;
          const wire = ctx.state.pieces[ev.payload.id]?.tags['lastWire'] as 'on' | 'beneath' | undefined;
          const pos = { ...(ent ? { ent } : {}), ...(wire ? { wire } : {}) };
          ctx.emit('piece.moved', {
            id: sw.id,
            loc: loc ? { ...locationAt(loc), ...(Object.keys(pos).length ? { pos } : {}) } : { kind: 'eliminated' },
          });
        }
      },
    });
  },
};

/** The Location a unit was eliminated in (the `lastHex` tag holds its LocId). */
function lastLocOf(state: GameState, id: PieceId): LocId | null {
  const p = state.pieces[id];
  if (!p) return null;
  return (p.tags['lastHex'] as LocId | undefined) ?? null;
}
