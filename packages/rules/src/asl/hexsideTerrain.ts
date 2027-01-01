import type { Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { defOf, isVehicleDef, statics } from '../common/pieces';
import { sideToward } from '../common/hexCorners';
import { hexOfLoc, isGroundLoc } from '../common/location';
import type { HexsideObstacle } from '../common/statics';
import { MOVE_BEFORE_RESUME, MOVE_ENTER, moveInternals, moveState, type MoveEnterFn, type MoveHoldFn, type MoveState } from '../sk1/movement';
import { pieceOf, setTags } from '../sk1/status';
import { levelOf } from '../sk2/elevation';
import { T3, isImmobile, isWreck, moverDef } from '../sk3/status';
import { movingVehicle, spendVehicle } from '../sk3/vehicleMove';
import { reversing } from './reverse';
import { hasSchuerzen, SZ_LOST, SZ_LOST_EVENT, type SzLostEvent } from './schuerzen';
import { depressionExit } from './depressions';
import { vbmOf } from './vbm';
import { vehicleColumn } from './vehicleColumns';

/*
 * Printed walls, hedges and bocage (ASLRB B9; full ASL only). No board t–z has any: they exist on a map built with them
 * (`HexGridMapOptions.hexsideTerrain`), so these rules are reached only on such a map.
 *
 * - B9.1, B9.2, B9.3, B9.31–B9.36, B9.42: a wall (+2) or hedge (+1) is a hexside obstacle (`'los.hexsides'`), so the LOS, TEM,
 *   Wall Advantage and Hull Down rules written for the roadblock (a stone wall "in all respects", B29.3) read it too. A hedge
 *   gives no HD status (B9.36). Bocage (B9.5) is not in that list: its LOS (B9.52–B9.521, a one-level obstacle with its own
 *   Blind Hex and WA sight rules), TEM and concealment (B9.55) are not built, only its crossing below.
 * - B9.4: Infantry crossing a wall/hedge hexside pay one MF more than the COT (never doubled with it); B9.54 bocage two. Across a
 *   road hexside (the obvious gap the road makes) nothing more.
 * - B9.4, B9.54, Chapter B Terrain Chart rows 9, 9.5 (MP Entrance Cost columns Armored Car / Fully Tracked / Halftrack /
 *   Truck): a wall NA / 1 + COT / NA / NA; a hedge 3 + COT B / 1 + COT / 2 + COT B / NA; bocage NA / Z + COT B (half the MP
 *   allotment) / NA / NA, and only by a fully-tracked AFV (B9.54). "B" is a Bog DR for the crossing. "A vehicle failing a Bog
 *   Check for crossing a wall/hedge is Bogged in the hex it attempted to leave" (B9.4; B9.54 the same for bocage), with only
 *   the DRM of the vehicle itself (D8.21: ground pressure, not Fully Tracked), none of the terrain entered. Through a road
 *   hexside the wall is not crossed (B9.4 "by using the road if one exists"; D4.3 "not via a road").
 * - B9.54: an AFV crossing bocage cannot use Reverse movement, and loses its Schuerzen (D11.2). Riders (D6.2) are not built.
 * - The crossing is an MP expenditure of its own in the hex being left: the vehicle spends the hexside's MP and takes its Bog
 *   DR there; then the DEFENDER may Defensive First Fire at it (D4.3: "after the AFV expends the MP to cross-the-hexside ...
 *   but before it enters the next hex"), an AFV being open to Underbelly Hits then (`asl/underbelly.ts`); then it enters the
 *   hex for the COT, an expenditure of its own as any entry is. The open crossing is `ext['asl.crossing']`, set as the MP for
 *   the hexside is spent and cleared as the vehicle enters, or as its move ends in the crossing. The vehicle is a moving target
 *   from the crossing on: it is leaving its hex (C.8; D8.4 reads a vehicle as moving once it leaves its Bog hex).
 * - D4.31: "A vehicle immobilized or destroyed by a hit is left in the hex it was entering": a vehicle whose move ends while
 *   crossing (immobilized, destroyed, stopped by its crew's fate) is placed in the hex it was entering.
 * - B20.46, D8.2, D4.3: a vehicle leaving a gully or stream for a higher hex crosses the same way (kind `depression`,
 *   `asl/depressions.ts`): the uphill MP spent in the Depression hex, its Bog DR there when one is due, the DEFENDER's
 *   Defensive First Fire (an AFV open to Underbelly Hits), then the entry for the rest of the cost.
 * Not here: walls and Vehicular Bypass (D2.3 along or round a wall hexside, the D4.3 CAFP exception): a VBM step to a new hex
 * across a printed hexside is refused (`move.bypassIllegal`), and a step out of Bypass across one too. Fords (B20.8) come
 * only by SSR, and no scenario has one.
 */

/** `depression`: a vehicle leaving a gully or stream for a higher hex (ASLRB B20.46, D8.2, D4.3; `asl/depressions.ts`). */
export type HexsideKind = 'wall' | 'hedge' | 'bocage' | 'depression';
export const CROSSING_EXT = 'asl.crossing';
export const CROSS_EVENT = 'asl.crossing.cross';
export const CROSS_BOG_EVENT = 'asl.crossing.bog';
export const CROSS_LEFT_EVENT = 'asl.crossing.left';

/** A vehicle crossing a hexside obstacle: spent the MP for the hexside, not yet in the hex beyond (`ext['asl.crossing']`). */
export interface CrossingRecord {
  vehicle: PieceId;
  from: HexId;
  to: HexId;
  kind: HexsideKind;
  /** The MP for the hexside, spent in `from`, and the MP left to pay as it enters `to`. */
  mp: number;
  rest: number;
  woods: boolean;
  /** What the step asked of the entry besides (a minefield's TB, the Open Ground rate into shellholes). */
  extra?: Partial<MoveState>;
  /** An AFV: open to Underbelly Hits (D4.3). */
  afv: boolean;
  /** The vertex of the crossed hexside the ATTACKER chose for the Underbelly Hit LOS (a corner of `to`, D4.3), once chosen. */
  corner?: number;
}
export interface CrossEvent {
  vehicle: PieceId;
  from: HexId;
  to: HexId;
  kind: HexsideKind;
  mp: number;
}
export interface CrossBogEvent extends CrossEvent {
  dr: [number, number];
  drm: number;
  explain: { id: string; label: string }[];
  bogged: boolean;
}

export const crossingOf = (env: QueryEnv): CrossingRecord | null => (env.state.ext[CROSSING_EXT] as CrossingRecord | undefined) ?? null;

/** The printed hexside terrain between two adjacent hexes: bocage before a wall before a hedge; null when none. */
export function hexsideKindBetween(env: QueryEnv, a: HexId, b: HexId): HexsideKind | null {
  const sides = statics(env).map.hexside?.(a, b) ?? [];
  for (const k of ['bocage', 'wall', 'hedge'] as const) if (sides.some((s) => s.kind === k)) return k;
  return null;
}

/** The printed walls and hedges as hexside obstacles (B9.2, B9.3): `kind`, TEM +2 / +1, at the higher Base Level (B9.6). */
export function printedWallObstacles(env: QueryEnv): HexsideObstacle[] {
  const map = statics(env).map;
  const out: HexsideObstacle[] = [];
  for (const f of map.hexsideFeatures?.() ?? []) {
    if (f.kind === 'bocage' || !map.hex(f.a) || !map.hex(f.b)) continue;
    const k = sideToward(map, f.a, f.b);
    if (k === null) continue;
    const la = levelOf(env, f.a);
    const lb = levelOf(env, f.b);
    out.push({ id: `${f.kind}:${f.a}|${f.b}`, kind: f.kind, a: f.a, b: f.b, k, level: Math.max(la, lb), hillside: la !== lb, tem: f.kind === 'wall' ? 2 : 1, extension: [] });
  }
  return out.sort((x, y) => (x.id < y.id ? -1 : 1));
}

/** The Infantry MF to cross the hexside from `from` to `to` (B9.4: one; B9.54 bocage: two), 0 when none is crossed. */
export function infantryCrossingMf(env: QueryEnv, from: HexId, to: HexId): number {
  const kind = hexsideKindBetween(env, from, to);
  if (!kind || statics(env).map.roadHexside?.(from, to)) return 0;
  return kind === 'bocage' ? 2 : 1;
}

/** What crossing the hexside from `from` to `to` asks of a vehicle: the MP and a Bog DR, or why it may not; null when nothing is crossed. */
export type VehicleCrossing = { kind: HexsideKind; mp: number; bog: boolean } | { kind: HexsideKind; refusal: string };

const KIND_NAME: Record<HexsideKind, string> = { wall: 'wall', hedge: 'hedge', bocage: 'bocage', depression: 'Depression' };

export function vehicleCrossing(env: QueryEnv, p: Piece, from: HexId, to: HexId): VehicleCrossing | null {
  const kind = hexsideKindBetween(env, from, to);
  if (!kind) {
    // Out of a gully or stream up its bank: the uphill MP and any Bog DR in the Depression hex (B20.46, D8.2).
    const x = depressionExit(env, p, from, to);
    return x ? { kind: 'depression', ...x } : null;
  }
  // Through the road's gap the wall is not crossed (B9.4; D4.3 "not via a road").
  if (statics(env).map.roadHexside?.(from, to)) return null;
  const d = moverDef(env, p);
  if (!d) return null;
  const col = vehicleColumn(d);
  const na = (why: string) => ({ kind, refusal: why });
  if (kind === 'bocage') {
    // B9.54: "No other unit may cross a bocage hexside except a fully-tracked AFV."
    if (col !== 'tracked' || d.unarmored) return na('Only a fully-tracked AFV may cross a bocage hexside (ASLRB B9.54)');
    return { kind, mp: d.mp / 2, bog: true };
  }
  if (col === 'tracked') return { kind, mp: 1, bog: false };
  // Terrain Chart rows 9 (wall, hedge): Motorcycle "NA P", crossed only Pushed (ASLRB D15.4), never ridden; the Armored Car
  // column it otherwise shares (`asl/cycles.ts`) gives a hedge 3 + COT.
  if (d.movementType === 'motorcycle') return na(`A motorcycle crosses a ${KIND_NAME[kind]} hexside only Pushed, never ridden (ASLRB D15.4, Terrain Chart)`);
  if (kind === 'wall' || col === 'truck' || col === 'horseDrawn') return na(`A ${col === 'ac' ? 'wheeled vehicle' : col === 'halftrack' ? 'halftrack' : col === 'horseDrawn' ? 'wagon' : 'truck'} may not cross a ${KIND_NAME[kind]} hexside (ASLRB B9.4, D12.1, Terrain Chart)`);
  return { kind, mp: col === 'ac' ? 3 : 2, bog: true };
}

/** Why the moving vehicle may not cross into `to` (B9.4, B9.54), or null. */
export function crossingRefusal(env: QueryEnv, ms: MoveState, to: HexId): string | null {
  if (!ms.vehicle || !ms.hex || ms.hex === to) return null;
  const p = env.state.pieces[ms.units[0]!];
  if (!p) return null;
  const x = vehicleCrossing(env, p, ms.hex, to);
  if (!x) return null;
  if ('refusal' in x) return x.refusal;
  if (x.kind === 'bocage' && reversing(ms)) return 'An AFV may not use Reverse movement to cross a bocage hexside (ASLRB B9.54)';
  if (vbmOf(env.state, p)) return `Crossing a ${KIND_NAME[x.kind]} hexside out of Vehicular Bypass is not built (ASLRB D2.3, D4.3)`;
  return null;
}

/**
 * The hexside cost of the moving vehicle's step into `to`, or 0 (B9.4, B9.54; never in Bypass, refused there). A step to or
 * from a hex off the map (an exit beyond the board edge) crosses no printed hexside.
 */
function crossingMp(env: QueryEnv, ms: MoveState, to: HexId): number {
  const map = statics(env).map;
  if (!ms.vehicle || !ms.hex || ms.hex === to || !map.hex(ms.hex) || !map.hex(to) || map.distance(ms.hex, to) !== 1) return 0;
  const p = env.state.pieces[ms.units[0]!];
  if (!p || vbmOf(env.state, p)) return 0;
  const x = vehicleCrossing(env, p, ms.hex, to);
  // Leaving a Depression, the hexside's MP are the uphill MP the entry already counts.
  return x && 'mp' in x && x.kind !== 'depression' ? x.mp : 0;
}

/** The Bog DR of a crossing (B9.4, B9.54, D8.21): true when it bogs, the vehicle then in the hex it tried to leave. */
function crossingBog(ctx: Ctx, p: Piece, from: HexId, to: HexId, kind: HexsideKind, mp: number): boolean {
  const drmRes = ctx.explain('vehicle.bogDrm', { vehicle: p.id, hex: from, halfMp: false, crossing: to }, 0);
  const roll = ctx.roll(`Bog Check crossing ${from}-${to}`);
  const bogged = roll.total + drmRes.value >= 12;
  ctx.emit(CROSS_BOG_EVENT, {
    vehicle: p.id,
    from,
    to,
    kind,
    mp,
    dr: roll.dice as [number, number],
    drm: drmRes.value,
    explain: drmRes.trace.filter((t) => !t.suppressedBy && t.label).map((t) => ({ id: t.id, label: t.label! })),
    bogged,
  } satisfies CrossBogEvent);
  if (bogged) setTags(ctx, p.id, { [T3.bog]: 'bogged', [T3.motion]: null });
  return bogged;
}

/**
 * The MPh goes on after the DEFENDER has had his say on the crossing: the vehicle enters the hex for the rest of the step's
 * cost, or, its move ended in the crossing, is left in the hex it was entering (D4.31). True when it entered (the entry
 * gives the mover the decision back itself).
 */
function settleCrossing(ctx: Ctx): boolean {
  const rec = crossingOf(ctx);
  if (!rec) return false;
  const m = movingVehicle(ctx);
  const p = ctx.state.pieces[rec.vehicle];
  const here = !!p && p.loc.kind === 'hex' && p.loc.hex === rec.from;
  if (m && m.p.id === rec.vehicle && here && !m.ms.halted && !isImmobile(p!) && !isWreck(p!) && m.ms.hex === rec.from) {
    ctx.proc<MoveEnterFn>(MOVE_ENTER)(ctx, m.ms, rec.to, rec.rest, rec.woods, rec.extra);
    return true;
  }
  ctx.emit('asl.crossing.set', { record: null });
  if (!p || !here) return false;
  ctx.emit('piece.moved', { id: p.id, loc: { kind: 'hex', hex: rec.to } });
  ctx.emit(CROSS_LEFT_EVENT, { vehicle: p.id, from: rec.from, to: rec.to, kind: rec.kind, mp: rec.mp } satisfies CrossEvent);
  if (m && m.p.id === rec.vehicle) ctx.emit('sk1.move.state', { state: { ...m.ms, from: rec.from, hex: rec.to, halted: true, firedHere: {} } });
  return false;
}

export const aslHexsideTerrainModule: RuleModule = {
  id: 'asl.hexsideTerrain',
  ref: 'ASLRB B9.1-B9.54, D4.31',
  summary: 'Printed walls and hedges as hexside obstacles; crossing a wall, hedge or bocage hexside on foot and by vehicle, with its Bog DR, as an expenditure of its own before the entry.',
  requires: ['sk1.movement', 'asl.roadblocks'],
  install(r) {
    r.event<{ record: CrossingRecord | null }>({
      type: 'asl.crossing.set',
      apply(d, p) {
        if (p.record) d.ext[CROSSING_EXT] = p.record;
        else delete d.ext[CROSSING_EXT];
      },
    });
    r.event<CrossEvent>({ type: CROSS_EVENT, apply() {} });
    r.event<CrossBogEvent>({ type: CROSS_BOG_EVENT, apply() {} });
    r.event<CrossEvent>({ type: CROSS_LEFT_EVENT, apply() {} });

    r.contribute({ id: 'asl.walls.los', query: 'los.hexsides', ref: 'ASLRB B9.2, B9.3', apply: (v, _c, env) => (statics(env).map.hexsideFeatures?.().length ? [...v, ...printedWallObstacles(env)] : v) });

    // ---------------------------------------------------------------- Infantry (B9.4, B9.54)
    r.contribute({
      id: 'asl.walls.cross',
      query: 'move.cost',
      ref: 'ASLRB B9.4, B9.54',
      label: ({ from, to }, env) => (from && hexsideKindBetween(env, from, to) === 'bocage' ? '+2 MF crossing bocage (B9.54)' : '+1 MF crossing a wall/hedge (B9.4)'),
      when: ({ unit, from, to }, env) => {
        if (!from || from === to) return false;
        const p = env.state.pieces[unit];
        return !!p && !isVehicleDef(defOf(env, p)) && infantryCrossingMf(env, from, to) > 0;
      },
      apply: (v, { from, to }, env) => v + infantryCrossingMf(env, from!, to),
    });

    // ---------------------------------------------------------------- vehicles (B9.4, B9.54, Terrain Chart)
    r.contribute({
      id: 'asl.walls.vehicle.illegal',
      query: 'vehicle.stepIllegal',
      ref: 'ASLRB B9.4, B9.54',
      apply: (v, { ms, to }, env) => v ?? crossingRefusal(env, ms, to),
    });
    r.contribute({
      id: 'asl.walls.vehicle.mp',
      query: 'vehicle.stepEntryCost',
      ref: 'ASLRB B9.4, B9.54, Terrain Chart',
      when: ({ ms, to }, env) => crossingMp(env, ms, to) > 0,
      apply: (v, { ms, to }, env) => v + crossingMp(env, ms, to),
    });
    r.contribute({
      id: 'asl.walls.vbm',
      query: 'move.bypassIllegal',
      ref: 'ASLRB D2.3, B9.4',
      layer: 210,
      apply(v, { ms, to, bypass }, env) {
        if (v || !bypass || !ms.vehicle || !ms.hex) return v;
        const hex = hexOfLoc(to);
        if (hex === ms.hex || !hexsideKindBetween(env, ms.hex, hex)) return v;
        return 'Vehicular Bypass across a wall, hedge or bocage hexside is not built (ASLRB D2.3, B9.4)';
      },
    });

    // The crossing: the hexside's MP (and its Bog DR) in the hex being left, then Defensive First Fire, then the entry.
    r.procedure<MoveEnterFn>(MOVE_ENTER, (next) => (ctx, ms, to, cost, woods, extra) => {
      const rec = crossingOf(ctx);
      if (!ms.vehicle || !ms.hex || !isGroundLoc(to)) return next?.(ctx, ms, to, cost, woods, extra);
      const hex = hexOfLoc(to);
      if (rec && rec.vehicle === ms.units[0] && rec.to === hex && rec.from === ms.hex) {
        // The entry that completes the crossing.
        ctx.emit('asl.crossing.set', { record: null });
        return next?.(ctx, ms, to, cost, woods, extra);
      }
      const p = pieceOf(ctx, ms.units[0]!);
      const x = vbmOf(ctx.state, p) ? null : vehicleCrossing(ctx, p, ms.hex, hex);
      if (!x || 'refusal' in x) return next?.(ctx, ms, to, cost, woods, extra);
      const mp = Math.min(x.mp, cost);
      const m = { ...ms, vehicle: ms.vehicle } as MoveState & { vehicle: NonNullable<MoveState['vehicle']> };
      if (x.bog && crossingBog(ctx, p, ms.hex, hex, x.kind, mp)) {
        spendVehicle(ctx, m, mp, { stopped: true, started: false, freeStop: false }, { halted: true });
        moveInternals.afterMfExpenditure(ctx);
        return;
      }
      // Crossing: a moving target from now on; over bocage its Schuerzen are lost "as it crosses" (B9.54, D11.2).
      setTags(ctx, p.id, { [T3.movingTarget]: true });
      if (x.kind === 'bocage' && hasSchuerzen(ctx, p)) {
        setTags(ctx, p.id, { [SZ_LOST]: true });
        ctx.emit(SZ_LOST_EVENT, { vehicle: p.id, hex } satisfies SzLostEvent);
      }
      const afv = !moverDef(ctx, p)?.unarmored;
      ctx.emit('asl.crossing.set', { record: { vehicle: p.id, from: ms.hex, to: hex, kind: x.kind, mp, rest: cost - mp, woods: !!woods, ...(extra ? { extra } : {}), afv } satisfies CrossingRecord });
      ctx.emit(CROSS_EVENT, { vehicle: p.id, from: ms.hex, to: hex, kind: x.kind, mp } satisfies CrossEvent);
      spendVehicle(ctx, m, mp, {});
      moveInternals.afterMfExpenditure(ctx);
    });
    r.procedure<MoveHoldFn>(MOVE_BEFORE_RESUME, (next) => (ctx) => {
      if (next!(ctx)) return true;
      return settleCrossing(ctx);
    });
    // Never past the MPh: a crossing record left by a move that ended some other way.
    r.on({
      id: 'asl.crossing.phaseEnd',
      event: 'turn.phaseStarted',
      handler(ctx) {
        if (crossingOf(ctx)) ctx.emit('asl.crossing.set', { record: null });
      },
    });
  },
};

/** The two vertices (corners of the hex entered) of the hexside a crossing crosses (C.5C). */
export function crossingCorners(env: QueryEnv, rec: Pick<CrossingRecord, 'from' | 'to'>): [number, number] {
  const k = sideToward(statics(env).map, rec.to, rec.from) ?? 0;
  return [k, (k + 1) % 6];
}

/** The vehicle `id` is crossing now (between the MP for the hexside and its entry). */
export const crossingNow = (env: QueryEnv, id: PieceId): CrossingRecord | null => {
  const rec = crossingOf(env);
  const ms = moveState(env);
  return rec && rec.vehicle === id && ms?.vehicle && ms.units[0] === id && ms.hex === rec.from ? rec : null;
};

