import { Layer, type Ctx, type HexId, type Piece, type PieceId, type QueryEnv, type RuleModule } from '@asl/engine';
import { hexOfLoc, isGroundLoc, locId, locOf, parseLoc, type LocId } from '../common/location';
import { defOf, isPersonnelDef, statics } from '../common/pieces';
import { isDepressionHex, isPrintedBridgeHex } from '../common/depressions';
import type { SwDef } from '../common/statics';
import type { FireAttackCtx } from '../sk1/fire';
import { MOVE_ENTERED, moveState, type MoveEnteredFn, type MoveState } from '../sk1/movement';
import { moveLoc } from '../sk1/moveState';
import { T, isBroken, pieceOf, setTags } from '../sk1/status';
import { terrainOf } from '../sk1/terrain';
import { levelOf } from '../sk2/elevation';
import { moverDef } from '../sk3/status';
import { BERSERK } from './heatOfBattle';
import { vehicleColumn, type VehicleColumn } from './vehicleColumns';

/*
 * Gullies, streams and the printed bridges over them (ASLRB B19, B20, B6; the Terrain Chart rows 19, 20, 6; D4.3, D8.2,
 * D8.21). Full ASL only: no Starter Kit board has a Depression. Their LOS (A6.3, B19.2, B19.21, B20.2, B6.2) is the map's
 * (`common/depressions.ts`, `HexGridMap.losAt`).
 *
 * Gullies and streams
 * - B19.1: "A gully hex is treated as a gully regardless of the other terrain in the hex": the hex keeps its other terrain
 *   (woods, brush) and carries the feature `gully` or `stream`. B19.2, B20.2: "usually a level -1 Depression hex": the hex's
 *   level (-1 on boards 5 and 22), so a unit IN it is one level lower.
 * - B20.4: "If undefined by SSR, a stream is considered to be shallow"; the `stream` SSR (`StreamParams`) sets dry, shallow or
 *   deep. B20.41: a dry stream "is considered a gully for all purposes". B20.7: a frozen stream "is treated as a dry stream
 *   regardless of depth". B20.4's DYO dr is for scenarios that do not define it, which every scenario here does by its SSR
 *   or by the B20.4 default.
 * - B19.4: "Infantry move INTO a gully hex at a cost of two MF regardless of whether the move is made through a gully hexside
 *   or not. Movement costs for entry INTO a gully hex containing other terrain types are cumulative (i.e., it costs four MF to
 *   enter a gully-woods hex)"; the Terrain Chart: "2* ... +COT if not Open Ground". B20.42: shallow three MF, B20.43: deep
 *   four MF, "regardless of whether the move is through a stream hexside or not"; B20.4 ("The depth of water in a stream is
 *   the only thing which distinguishes it from a gully hex") adds the other terrain's COT as for a gully. Cavalry pay as
 *   Infantry (chart: Cavalry 2* and *2/3/4).
 * - B19.4, B20.45: "There is no cost for leaving a gully hex other than the doubling of MF (or the increase of four MP) when
 *   moving to a higher elevation [EXC: Abrupt Elevation Change]": the Crest Line rules of the hex's level (`sk2/elevation.ts`,
 *   `asl/abruptElevation.ts`).
 * - B20.43: a deep stream makes the Infantry entering it CX "[EXC: broken/Berserk units] (A4.72 would apply to an advance
 *   entry)—regardless of ... whether the unit was previously CX or not": the MPh entry marks it CX; an advance makes it CX by
 *   A4.72 (four MF), and A4.72's "EXC: ... Deep Stream Entry, B20.43" lets a unit already CX advance in.
 * - B19.3, B20.3: "Barring other terrain in the hex, a gully is considered Open Ground for TEM and Rout purposes": the hex's
 *   other terrain is its terrain; a gully hex with none is Open Ground.
 * - B20.6: "Only the inherent FP of Infantry, their LATW, inherent SW, DC, LMG, or FT may be used while IN a shallow or deep
 *   stream and is resolved as Area Fire. The only other weapons which may fire IN such a hex must be vehicular-mounted": a
 *   MMG, HMG, mortar or Gun IN the stream may not fire; Infantry FP from there is halved as Area Fire.
 * - Vehicles (Terrain Chart rows 19, 20; B20.46): into a gully or (non-dry) stream "4 + COT" Armored Car and motorcycle,
 *   "2 + COT" Fully Tracked, "3 + COT" Halftrack, "6 + COT" Truck, the COT added only "if not Open Ground"; Horse Drawn ALL
 *   (its whole MF allotment); "Motorcycles may not drive into a deep stream". "Vehicles transit a stream hex as if it were a
 *   gully, regardless of water depth".
 * - Bog "BB" (D8.2: "The Bog effect always takes place in the Bog hex, whether the vehicle is attempting to enter or (in the
 *   case of vehicles leaving a stream or trucks leaving a gully; B20.46) leave it"; B20.46 "All vehicles leaving a stream hex
 *   via a higher elevation hexside are subject to Bog in that stream hex"): leaving to a higher hex is a hexside crossing of its
 *   own (`asl/hexsideTerrain.ts`, kind `depression`): the uphill MP spent in the Depression hex with the Bog DR there (only
 *   the vehicle's own DRM, D8.2 EX: "If it passes the first in the stream hex (0 DRM)", plus D8.21 "+1 Exiting a Deep Stream
 *   & vehicle is neither amphibious nor water-proofed"), then the entry. A truck leaving a gully, every vehicle leaving a
 *   shallow or deep stream (a dry one is a gully).
 * - D4.3: "As an AFV ... exits a gully/stream, DEFENDING ordnance ... may ... attempt an Underbelly Hit ... after the AFV
 *   expends the MP to ... exit-the-gully but before it enters the next hex" (`asl/underbelly.ts`, the same crossing).
 *
 * Printed bridges (B6) over a Depression (5Y8, 5Z9, 5EE2, 22K2, 22R7)
 * - B6.1, B19.1: "Units on bridges ... are considered in a separate Location from other units in that hex not on the bridge";
 *   "units in a gully bridge hex ... are assumed to be on the bridge and not IN the gully unless they are beneath a bridge
 *   counter". The hex's ground Location is on the bridge, at the level of the road it carries (B6.2: "Non-pontoon bridges are
 *   always at the same level as the road they connect to"): the Depression's level plus one. Beneath it is a Location of its
 *   own, `hex:beneath` (B6.4: "at the level being spanned by the bridge (usually -1 for a Depression ...)"), IN the
 *   Depression.
 * - B6.4: "Entrance of/exit from a bridge Location can occur only by crossing a road hexside on that bridge [EXC: by Scaling
 *   (23.424) and using a Climbing counter in the bridge hex]": onto and off the bridge only by its road hexsides, for every
 *   unit; beneath it by any hexside, as any Depression hex. Along the road the move is level (no Crest Line doubling, no
 *   uphill MP, out of the Depression and back).
 * - Vehicles too have both Locations (B6.1: "Units on bridges ... are considered in a separate Location from other units in
 *   that hex not on the bridge"; B6.4 "A unit beneath a bridge ... is at the level being spanned by the bridge"): a vehicle
 *   drives beneath the bridge along the Depression, entering it as a gully/stream hex by the chart's column (rows 19, 20;
 *   B20.46 "Vehicles transit a stream hex as if it were a gully") from IN the adjacent Depression hex or down the bank
 *   across any non-road hexside, and leaves it the same way: up the bank its uphill MP are the crossing of `depressionExit`
 *   with the Bog DR in the hex beneath the bridge where the chart's BB applies, never the bridge's road rate. Beneath it
 *   is IN the Depression for LOS (A6.3), sees nothing on the bridge (B6.2), and takes the +1 against Indirect Fire (B6.32).
 *   Only an attack or Overrun on its own Location reaches it (A2.8). D2.14's extra MP per vehicle or wreck counts every one
 *   "in a hex", on and beneath the bridge alike. Stone bridges never collapse (B6.42 is for wooden ones) and the printed
 *   ones are two-lane (B6.1), so no One-Lane rule (B6.431) applies.
 * - B6.2: "All bridges block LOS between units on the bridge and units beneath the bridge."
 * - B6.3, B6.31: Direct Fire at a target on the bridge "traced only through the road depiction of that bridge hex" is fire in
 *   Open Ground; any other has "a TEM of +1 regardless of bridge construction type" (no FFMO then: the chart gives the bridge "FFMO: -1" along the road, "+1" otherwise).
 *   Traced only through the road depiction: the firer is on the hex row the road leaves the bridge hex by. A Fire Group with
 *   any firer off it takes the +1. B6.32: "Indirect Fire against a non-pontoon bridge/targets on or beneath that bridge has a
 *   TEM of +1 regardless of the LOF".
 * - B6.6: no entrenchment or mine on the bridge (`asl/fortifications.ts`: none in a bridge hex at all).
 */

export const STREAM_MODULE = 'stream';
/** A stream's depth (ASLRB B20.4). Flooded (B20.44: a level higher, a flooded pond) is not offered: no scenario uses it. */
export type StreamDepth = 'dry' | 'shallow' | 'deep';
/** The `stream` SSR's params (ASLRB B20.4, B20.7). */
export interface StreamParams {
  /** The streams it governs; every stream hex when absent. */
  hexes?: HexId[];
  depth?: StreamDepth;
  /** B20.7: frozen, treated as a dry stream. */
  frozen?: true;
}

/** The bridge Location's partner beneath a printed bridge over a Depression (ASLRB B6.4). */
export const BENEATH = 'beneath';
export const beneathLoc = (hex: HexId): LocId => locId(hex, 0, BENEATH);
export const isBeneathLoc = (loc: LocId): boolean => parseLoc(loc).sub === BENEATH;

const mapHex = (env: QueryEnv, hex: HexId) => statics(env).map.hex(hex);

/** The depth of the stream in `hex` (B20.4: shallow unless an SSR says otherwise; B20.7 frozen: dry), null if no stream. */
export function streamDepth(env: QueryEnv, hex: HexId): StreamDepth | null {
  if (!mapHex(env, hex)?.features.includes('stream')) return null;
  const p = statics(env)
    .scenario.ssr.filter((s) => s.module === STREAM_MODULE)
    .map((s) => (s.params ?? {}) as unknown as StreamParams)
    .find((x) => !x.hexes || x.hexes.includes(hex));
  return p?.frozen ? 'dry' : (p?.depth ?? 'shallow');
}

/** A Depression hex: gully or stream (B19.1, B20.1). */
export const isDepression = (env: QueryEnv, hex: HexId): boolean => isDepressionHex(mapHex(env, hex));
/** A gully hex, or a dry stream, which is one (B20.41). */
export const isGully = (env: QueryEnv, hex: HexId): boolean => !!mapHex(env, hex)?.features.includes('gully') || streamDepth(env, hex) === 'dry';
/** A printed bridge over a Depression (B6.1, B19.1): its ground Location is the bridge. */
export const isBridgeOverDepression = (env: QueryEnv, hex: HexId): boolean => {
  const h = mapHex(env, hex);
  return isDepressionHex(h) && isPrintedBridgeHex(h);
};
/** Whether `loc` is IN its Depression (A.6): the hex's ground, or beneath its bridge (B6.4, B19.1). */
export const inDepression = (env: QueryEnv, loc: LocId): boolean => {
  const hex = hexOfLoc(loc);
  if (!isDepression(env, hex)) return false;
  return isBridgeOverDepression(env, hex) ? isBeneathLoc(loc) : isGroundLoc(loc);
};
/** Whether `loc` is on a printed bridge over a Depression (its hex's ground Location, B19.1). */
export const onBridge = (env: QueryEnv, loc: LocId): boolean => isGroundLoc(loc) && isBridgeOverDepression(env, hexOfLoc(loc));

/** The Infantry/Cavalry MF of the Depression entered (B19.4 two; B20.42 three; B20.43 four). */
export function depressionMf(env: QueryEnv, hex: HexId): number {
  const d = streamDepth(env, hex);
  return d === 'shallow' ? 3 : d === 'deep' ? 4 : 2;
}

const OPEN = new Set(['open', 'plowed']);
/** Whether the hex has no other terrain than its Depression (B19.3: then Open Ground). */
const openDepression = (env: QueryEnv, hex: HexId) => OPEN.has(terrainOf(env, hex).id);

/** Terrain Chart rows 19 and 20: the vehicle MP into a gully or stream before the COT ("+COT if not Open Ground"). */
const VEHICLE_MP: Record<Exclude<VehicleColumn, 'horseDrawn'>, number> = { tracked: 2, ac: 4, halftrack: 3, truck: 6 };

/** The MP for `vehicle` to enter the Depression `hex`, given `cot` the hex's other terrain's MP (Terrain Chart rows 19, 20). */
export function vehicleDepressionMp(env: QueryEnv, vehicle: PieceId, hex: HexId, cot: number): number {
  const d = moverDef(env, pieceOf(env, vehicle));
  if (!d) return cot;
  const col = vehicleColumn(d);
  // Horse Drawn: "ALL", the whole MF allotment.
  if (col === 'horseDrawn') return d.mp;
  return VEHICLE_MP[col] + (openDepression(env, hex) ? 0 : cot);
}

/**
 * The hexside crossing of a vehicle leaving the Depression `from` for the higher `to` (B19.4, B20.45, B20.46, D8.2, D4.3): the
 * uphill MP, spent in `from`, and whether it takes a Bog DR there ("BB": every vehicle out of a shallow or deep stream, a
 * truck out of a gully). Null when the step leaves no Depression upward. In a bridge hex only a vehicle beneath the bridge
 * leaves the Depression (B6.4).
 */
export function depressionExit(env: QueryEnv, p: Piece, from: HexId, to: HexId): { mp: number; bog: boolean } | null {
  if (!isDepression(env, from) || !mapHex(env, to)) return null;
  // In a bridge hex only from beneath the bridge (B6.4): on it the vehicle is at the road's level.
  if (isBridgeOverDepression(env, from)) {
    const loc = p.loc.kind === 'hex' ? locOf(env.state, p) : null;
    if (!loc || !isBeneathLoc(loc)) return null;
  }
  const levels = levelOf(env, to) - levelOf(env, from);
  if (levels <= 0) return null;
  const d = moverDef(env, p);
  if (!d) return null;
  const mp = env.query('vehicle.uphillMp', { vehicle: p.id, cost: 0, levels, road: false }, 4);
  const exempt = env.query('vehicle.bogExempt', { vehicle: p.id }, false);
  const bog = !exempt && (isGully(env, from) ? vehicleColumn(d) === 'truck' : true);
  return { mp, bog };
}

/** B20.6: the SW types a unit IN a shallow or deep stream may fire (LATW, inherent SW, DC, LMG, FT). */
const STREAM_SW = new Set<SwDef['type']>(['LMG', 'FT', 'DC', 'BAZ', 'PSK', 'PIAT', 'ATR', 'PF', 'MOLP']);
/** Whether `p` is IN a shallow or deep stream (B20.6). */
export function inWetStream(env: QueryEnv, p: Piece | undefined): boolean {
  if (!p) return false;
  const loc = locOf(env.state, p);
  if (!loc || !inDepression(env, loc)) return false;
  const d = streamDepth(env, hexOfLoc(loc));
  return d === 'shallow' || d === 'deep';
}

/** The neighbour of `hex` on the straight hex row from `hex` toward `from`, or null when `from` is on none. */
function rowToward(env: QueryEnv, hex: HexId, from: HexId): HexId | null {
  const map = statics(env).map;
  const a = map.hex(hex);
  const b = map.hex(from);
  if (!a || !b || a.id === b.id) return null;
  for (const n of map.neighbors(hex)) {
    const c = map.hex(n)!.cube;
    const d = { q: c.q - a.cube.q, r: c.r - a.cube.r, s: c.s - a.cube.s };
    const m = map.distance(hex, from);
    if (b.cube.q === a.cube.q + d.q * m && b.cube.r === a.cube.r + d.r * m && b.cube.s === a.cube.s + d.s * m) return n;
  }
  return null;
}

/** B6.3: Direct Fire from `firer` at the bridge in `hex` is traced only through its road depiction: along a road hex row. */
export function alongBridgeRoad(env: QueryEnv, firer: HexId, hex: HexId): boolean {
  const n = rowToward(env, hex, firer);
  return !!n && !!statics(env).map.roadHexside?.(hex, n);
}

/** B6.31/B6.32: the bridge's +1 TEM against this attack at its target, or 0. */
export function bridgeTem(env: QueryEnv, attack: FireAttackCtx): number {
  const hex = hexOfLoc(attack.target);
  if (!isBridgeOverDepression(env, hex)) return 0;
  if (attack.ordnance?.indirect) return onBridge(env, attack.target) || isBeneathLoc(attack.target) ? 1 : 0;
  if (!onBridge(env, attack.target) || attack.residual) return 0;
  return attack.parts.some((p) => !alongBridgeRoad(env, p.hex, hex)) ? 1 : 0;
}

/** Why the moving stack may not step to `to` here (B6.4, B20.46), or null. */
export function depressionStepIllegal(env: QueryEnv, ms: MoveState, to: LocId): string | null {
  const map = statics(env).map;
  const from = ms.hex;
  if (!from) return null;
  const toHex = hexOfLoc(to);
  if (toHex === from) return null;
  const fromOnBridge = isBridgeOverDepression(env, from) && !ms.level && ms.sub !== BENEATH;
  const toOnBridge = onBridge(env, to);
  if (fromOnBridge || toOnBridge) {
    // The other end is a ground Location across one of the bridge's road hexsides.
    const otherGround = fromOnBridge ? isGroundLoc(to) : !ms.level && !ms.sub;
    if (!map.roadHexside?.(from, toHex) || !otherGround) return toOnBridge ? 'A bridge is entered only across its road hexside (ASLRB B6.4)' : 'A bridge is left only across its road hexside (ASLRB B6.4)';
  }
  if (ms.vehicle && inDepression(env, to) && streamDepth(env, toHex) === 'deep') {
    const d = moverDef(env, pieceOf(env, ms.units[0]!));
    if (d?.movementType === 'motorcycle') return 'Motorcycles may not drive into a deep stream (ASLRB B20.46)';
  }
  return null;
}

/**
 * The Locations of `to` a vehicle may drive into from `from` (beneath the bridge there when `fromBeneath`), by B6.4 alone:
 * a bridge over a Depression only across its road hexside from a ground Location, and beneath it across any hexside, from
 * the Depression or down its bank (the MP and other limits are the move's own). Any other hex: its ground.
 */
export function vehicleWaysInto(env: QueryEnv, from: HexId, fromBeneath: boolean, to: HexId): LocId[] {
  if (!isBridgeOverDepression(env, to)) return [to];
  const road = !fromBeneath && !!statics(env).map.roadHexside?.(from, to);
  return road ? [to, beneathLoc(to)] : [beneathLoc(to)];
}

/** Whether the unit is on the bridge in `hex` now (its ground Location there), for a move out of it along the road. */
const unitOnBridge = (env: QueryEnv, unit: PieceId, hex: HexId | null): boolean => {
  if (!hex || !isBridgeOverDepression(env, hex)) return false;
  const p = env.state.pieces[unit];
  const loc = p ? locOf(env.state, p) : null;
  // Before it is placed (a move preview from off the hex), the ground Location: the bridge.
  return !loc || hexOfLoc(loc) !== hex || isGroundLoc(loc);
};

export const aslDepressionsModule: RuleModule = {
  id: 'asl.depressions',
  ref: 'ASLRB B6, B19, B20, D4.3, D8.2',
  summary: 'Gullies and streams: entry MF/MP, deep-stream CX, Bog leaving a stream, stream fire limits; printed bridges over them as Locations of their own with road-only access and their TEM.',
  requires: ['sk1.movement', 'sk1.fire', 'sk1.rout', 'asl.locations'],
  install(r) {
    // ---------------------------------------------------------------- Locations (B6.1, B6.4, B19.1)
    r.contribute({
      id: 'asl.bridge.locations',
      query: 'hex.locations',
      ref: 'ASLRB B6.1, B6.4',
      apply: (v, { hex }, env) => (isBridgeOverDepression(env, hex) && !v.includes(beneathLoc(hex)) ? [...v, beneathLoc(hex)] : v),
    });
    r.contribute({
      id: 'asl.bridge.adjacent',
      query: 'loc.adjacent',
      ref: 'ASLRB A.8, B6.4',
      layer: 40,
      apply(v, { loc }, env) {
        const map = statics(env).map;
        const hex = hexOfLoc(loc);
        if (isBeneathLoc(loc)) return map.neighbors(hex).map((n) => (isBridgeOverDepression(env, n) ? beneathLoc(n) : n));
        if (!isGroundLoc(loc)) return v;
        const extra = map.neighbors(hex).filter((n) => isBridgeOverDepression(env, n)).map(beneathLoc);
        return extra.length ? [...v, ...extra.filter((l) => !v.includes(l))] : v;
      },
    });
    r.contribute({
      id: 'asl.bridge.height',
      query: 'loc.height',
      ref: 'ASLRB B6.2',
      apply: (v, { loc }, env) => (onBridge(env, loc) ? levelOf(env, hexOfLoc(loc)) + 1 : v),
    });
    // B6.2: no LOS between the bridge and beneath it.
    r.contribute({
      id: 'asl.bridge.losBeneath',
      query: 'los.trace',
      ref: 'ASLRB B6.2',
      layer: 800,
      apply(v, { from, to }, env) {
        if (hexOfLoc(from) !== hexOfLoc(to) || !isBridgeOverDepression(env, hexOfLoc(from))) return v;
        return isBeneathLoc(from) !== isBeneathLoc(to) && (onBridge(env, from) || onBridge(env, to)) ? { clear: false, hindrance: 0, parts: [], blockedBy: 'the bridge (ASLRB B6.2)' } : v;
      },
    });

    // ---------------------------------------------------------------- movement (B6.4, B19.4, B20.42-B20.46)
    r.contribute({ id: 'asl.depression.step', query: 'move.stepIllegal', ref: 'ASLRB B6.4', layer: -5, apply: (v, { ms, to }, env) => v ?? depressionStepIllegal(env, ms, to) });
    r.contribute({
      id: 'asl.bridge.rout',
      query: 'rout.stepIllegal',
      ref: 'ASLRB B6.4',
      apply(v, { from, to }, env) {
        if (v || hexOfLoc(from) === hexOfLoc(to)) return v;
        if (!onBridge(env, from) && !onBridge(env, to)) return null;
        const road = statics(env).map.roadHexside?.(hexOfLoc(from), hexOfLoc(to)) && isGroundLoc(from) && isGroundLoc(to);
        return road ? null : onBridge(env, to) ? 'A bridge is entered only across its road hexside (ASLRB B6.4)' : 'A bridge is left only across its road hexside (ASLRB B6.4)';
      },
    });
    r.contribute({
      id: 'asl.depression.vehicleStep',
      query: 'vehicle.stepIllegal',
      ref: 'ASLRB B6.4, B20.46',
      apply: (v, { ms, to, loc }, env) => v ?? depressionStepIllegal(env, ms, loc ?? to),
    });
    // B6.1, B6.4: a vehicle may be beneath the bridge, as any unit.
    r.contribute({ id: 'asl.bridge.vehicleBeneath', query: 'vehicle.locAllowed', ref: 'ASLRB B6.1, B6.4', apply: (v, { to }) => v || isBeneathLoc(to) });
    // The ways beneath a neighbouring bridge it could still take (an end-of-move "next hex", SK4 3.3.2), apart from its MP.
    r.contribute({
      id: 'asl.bridge.vehicleBeneathCosts',
      query: 'vehicle.otherStepCosts',
      ref: 'ASLRB B6.4',
      apply(v, { ms, to }, env) {
        if (!ms.vehicle || !ms.hex) return v;
        const out: number[] = [];
        for (const n of statics(env).map.neighbors(ms.hex)) {
          if ((to !== undefined && n !== to) || !isBridgeOverDepression(env, n)) continue;
          const loc = beneathLoc(n);
          if (env.query('vehicle.stepIllegal', { ms, to: n, loc, ignoreMp: true }, null)) continue;
          out.push(env.query('move.stepCost', { ms, to: loc }, 1));
        }
        return out.length ? [...v, ...out] : v;
      },
    });
    r.contribute({
      id: 'asl.depression.mf',
      query: 'move.cost',
      ref: 'ASLRB B19.4, B20.42, B20.43',
      layer: Layer.Base + 10,
      label: ({ to }, env) => `${depressionMf(env, to)} MF into the ${isGully(env, to) ? 'gully' : 'stream'}${openDepression(env, to) ? '' : ' + the COT of the other terrain'} (B19.4, B20.4)`,
      when: ({ unit, to, loc }, env) => {
        const p = env.state.pieces[unit];
        return !!p && isPersonnelDef(defOf(env, p)) && inDepression(env, loc ?? to);
      },
      apply: (v, { to }, env) => depressionMf(env, to) + (openDepression(env, to) ? 0 : v),
    });
    // Along the road onto or off the bridge: one level, no Crest Line (B6.2: at the level of the road).
    r.suppress<'move.cost'>({
      id: 'asl.bridge.noCrest',
      query: 'move.cost',
      target: 'sk2.move.crest',
      ref: 'ASLRB B6.2, B6.4',
      when: ({ unit, from, loc }, env) => !loc && unitOnBridge(env, unit, from),
    });
    r.contribute({
      id: 'asl.bridge.noUphill',
      query: 'vehicle.uphillMp',
      ref: 'ASLRB B6.2, B6.4',
      layer: Layer.Clamp,
      when: ({ vehicle }, env) => {
        const ms = moveState(env);
        return !!ms?.vehicle && ms.units[0] === vehicle && !!ms.hex && isBridgeOverDepression(env, ms.hex) && ms.sub !== BENEATH;
      },
      apply: (_v, { cost }) => cost,
    });
    r.contribute({
      id: 'asl.depression.mp',
      query: 'vehicle.terrainMp',
      ref: 'ASLRB B20.46, Terrain Chart',
      layer: 20,
      when: ({ hex, loc }, env) => isDepression(env, hex) && (!isBridgeOverDepression(env, hex) || (!!loc && isBeneathLoc(loc))),
      apply: (v, { vehicle, hex }, env) => vehicleDepressionMp(env, vehicle, hex, v),
    });
    r.contribute({
      id: 'asl.depression.deepBog',
      query: 'vehicle.bogDrm',
      ref: 'ASLRB D8.21',
      label: '+1 exiting a deep stream',
      when: ({ vehicle, hex, crossing }, env) => !!crossing && streamDepth(env, hex) === 'deep' && !moverDef(env, pieceOf(env, vehicle))?.amphibious,
      apply: (v) => v + 1,
    });
    // A4.72 EXC: a CX unit may advance into a deep stream (B20.43).
    r.contribute({ id: 'asl.stream.deepAdvance', query: 'advance.cxAllowed', ref: 'ASLRB A4.72, B20.43', apply: (v, { to }, env) => v || deepStreamAdvance(env, to) });
    // B20.43: deep stream entry makes Infantry CX.
    r.procedure<MoveEnteredFn>(MOVE_ENTERED, (next) => (ctx, ms) => {
      next?.(ctx, ms);
      deepStreamCx(ctx, ms);
    });

    // ---------------------------------------------------------------- fire (B20.6, B6.3-B6.32)
    r.contribute({
      id: 'asl.stream.sw',
      query: 'fire.illegal',
      ref: 'ASLRB B20.6',
      apply(v, { decl }, env) {
        if (v) return v;
        for (const w of decl.sw) {
          const at = env.state.pieces[w];
          if (!at) continue;
          const holder = at.loc.kind === 'held' ? env.state.pieces[at.loc.by] : at;
          const d = defOf(env, at);
          if (d.kind === 'sw' && STREAM_SW.has((d as SwDef).type)) continue;
          if (d.kind === 'vehicle') continue;
          if (inWetStream(env, holder)) return `${holder!.id} is IN the stream: only its inherent FP, LATW, inherent SW, DC, LMG or FT may fire (ASLRB B20.6)`;
        }
        return null;
      },
    });
    r.contribute({
      id: 'asl.stream.ordnance',
      query: 'ordnance.illegal',
      ref: 'ASLRB B20.6',
      apply(v, { shot }, env) {
        if (v) return v;
        const g = env.state.pieces[shot.weapon];
        if (!g || defOf(env, g).kind !== 'gun') return v;
        return inWetStream(env, g) ? 'A Gun IN a shallow or deep stream may not fire (ASLRB B20.6)' : null;
      },
    });
    r.contribute({
      id: 'asl.stream.areaFire',
      query: 'fire.partFp',
      ref: 'ASLRB B20.6',
      label: 'x½ Area Fire: IN a stream (B20.6)',
      layer: 150,
      when: ({ part }, env) => (part.kind === 'inherent' || part.kind === 'sw') && isPersonnelDef(defOf(env, pieceOf(env, part.firer))) && inWetStream(env, env.state.pieces[part.firer]),
      apply: (v) => v / 2,
    });
    r.contribute({
      id: 'asl.bridge.tem',
      query: 'fire.drm',
      ref: 'ASLRB B6.31, B6.32',
      label: ({ attack }) => (attack.ordnance?.indirect ? '+1 TEM: Indirect Fire at a bridge (B6.32)' : '+1 TEM: on a bridge, not along its road (B6.31)'),
      when: ({ attack }, env) => attack.ordnance?.targetType !== 'ITT' && bridgeTem(env, attack) > 0,
      apply: (v) => v + 1,
    });
    r.suppress<'fire.drm'>({
      id: 'asl.bridge.noFfmo',
      query: 'fire.drm',
      target: 'sk1.drm.ffmo',
      ref: 'ASLRB B6.31',
      when: ({ attack }, env) => bridgeTem(env, attack) > 0,
    });
    r.contribute({
      id: 'asl.bridge.th',
      query: 'ordnance.thDrm',
      ref: 'ASLRB B6.31, C3.33',
      label: '+1 TEM: on a bridge, not along its road (B6.31)',
      when: (sc, env) => sc.shot.targetType === 'ITT' && onBridge(env, sc.target) && !alongBridgeRoad(env, sc.hex, hexOfLoc(sc.target)),
      apply: (v) => v + 1,
    });
  },
};

/** B20.43: the Infantry the stack brought IN a deep stream become CX (not broken or Berserk ones). */
function deepStreamCx(ctx: Ctx, ms: MoveState) {
  if (ms.vehicle || !ms.hex) return;
  const loc = moveLoc(ms);
  if (!loc || !inDepression(ctx, loc) || streamDepth(ctx, ms.hex) !== 'deep') return;
  for (const u of ms.units) {
    const p = ctx.state.pieces[u];
    if (!p || !isPersonnelDef(defOf(ctx, p)) || isBroken(p) || p.tags[BERSERK] === true || p.tags[T.cx] === true) continue;
    setTags(ctx, u, { [T.cx]: true });
  }
}

/** Whether `unit` may advance into `to` though already CX (A4.72 EXC: Deep Stream Entry, B20.43). */
export const deepStreamAdvance = (env: QueryEnv, to: LocId): boolean => inDepression(env, to) && streamDepth(env, hexOfLoc(to)) === 'deep';
