import type { Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { hexOfLoc, isGroundLoc } from '../common/location';
import { sideToward } from '../common/hexCorners';
import { defOf, isPersonnelDef, statics } from '../common/pieces';
import { MOVE_ENTER, MOVE_ENTERED, moveInternals, moveState, type MoveEnterFn, type MoveEnteredFn, type MoveState } from '../sk1/movement';
import { pieceOf } from '../sk1/status';
import { isWoodsRoad, terrainOf } from '../sk1/terrain';
import { isImmobile, isWreck, vehicle } from '../sk3/status';
import { bogCheck } from '../sk3/vehicleMove';
import { minefieldAt } from './fortifications';
import { TB_ON_EXT, tbVehicleIllegal, useTb } from './mines';
import { trailBreaksAt } from './rubble';

/*
 * Woods Trail Breaks made by fully-tracked AFV (ASLRB B13.421, B13.4211, B13.4212; full ASL only).
 *
 * - B13.421: a fully-tracked AFV entering a woods hex "without benefit of Bypass or a road/TB hexside" places a partial TB
 *   across the hexside it entered by (`asl.woodsTb.partial`), once its Bog Check is passed (Q&A to B13.4211: a vehicle that
 *   bogs leaves none). When it leaves by another hexside the partial TB becomes a full TB across the two (the `asl.tb` record
 *   rubble and minefield TBs share); leaving back across the hexside it came in by, turning back or in Reverse, removes the
 *   partial TB (Q&A to B13.421-.4211, B13.421 & D2.2). A partial TB serves no other vehicle (Q&A to B13.421: a second AFV
 *   entering across it places its own).
 * - "Thereafter, any fully-tracked vehicle may use the TB to traverse those hexsides at half its MP allotment without
 *   threat of Bog": the entry across a TB hexside makes no Bog Check (`vehicle.bogIn`); the woods entry already costs half
 *   the allotment. The vehicle stands on that TB (`asl.tb.on`, B13.4211 "placed beneath the TB counter it used") and leaves
 *   free of Bog only across that TB's other hexside: by any other hexside "it must first undergo a Bog DR for exiting the
 *   woods without using a TB", taken in the woods hex (D8.2) as an entry at half MP. Use of a TB is one-way as a One-Lane
 *   bridge (B13.4212, B6.431: `tbVehicleIllegal`); a vehicle the TB is closed to enters as through virgin woods.
 * - "A TB cannot be created or used by non-fully tracked vehicles."
 * - "Any vehicle that enters a woods hex via a road must take a Bog Check when exiting the hex via a non-road hexside as it
 *   enters the woods portion of the hex": a vehicle that came into a Woods-Road hex along the road and leaves it across a
 *   non-road hexside checks in that hex (not at half MP: the woods portion costs nothing more, Q&A to B13.421).
 * - B13.4211: a wreck or Immobile vehicle on a TB removes that TB; a partial TB goes with its vehicle once that is Immobile,
 *   a wreck or gone (Q&A to B13.421). No two TBs mark the exact same hexsides.
 * - B13.4212: Infantry enter woods across a TB hexside for 1½ MF and then take the -1 Defensive First Fire DRM (the rubble
 *   module's `asl.tb.dff` reads the `tb` mark), declinable (`noTb`). A TB alters no LOS or TEM.
 * A minefield in the woods hex keeps its own TB handling (`asl/mines.ts`, B28.61): no partial TB is placed here for it.
 * Not built: Light Woods (B35, no terrain), Cavalry (3 MF), the woods portion of a Woods-Road hex for a vehicle set up there.
 */

export const WOODS_PARTIAL_EXT = 'asl.woodsTb.partial';
/** Vehicles that came into their Woods-Road hex along the road (B13.421): they check for Bog leaving it across a non-road hexside. */
export const WOODS_ROAD_IN_EXT = 'asl.woodsTb.roadIn';

export interface WoodsPartialTb {
  /** The hexside entered by (`sideToward` numbering). */
  side: number;
  vehicle: PieceId;
}

export const woodsPartials = (env: QueryEnv): Record<HexId, WoodsPartialTb[]> => (env.state.ext[WOODS_PARTIAL_EXT] as Record<HexId, WoodsPartialTb[]> | undefined) ?? {};
export const woodsPartialsAt = (env: QueryEnv, hex: HexId): WoodsPartialTb[] => woodsPartials(env)[hex] ?? [];
const isInfantry = (env: QueryEnv, p: Piece) => isPersonnelDef(defOf(env, p));
const roadIn = (env: QueryEnv): Record<PieceId, HexId> => (env.state.ext[WOODS_ROAD_IN_EXT] as Record<PieceId, HexId> | undefined) ?? {};
/**
 * Whether vehicle `vid` is on the road of Woods-Road hex `hex`: it came in along the road (B13.421) and is still there. One
 * that came in across a non-road hexside is in the woods portion; so is one set up there (no record of its road position).
 */
export const onWoodsRoad = (env: QueryEnv, vid: PieceId, hex: HexId): boolean => roadIn(env)[vid] === hex && isWoodsRoad(env, hex);
const tbOn = (env: QueryEnv) => (env.state.ext[TB_ON_EXT] as Record<PieceId, { hex: HexId; tb: [number, number] }> | undefined) ?? {};

/** A woods hex in the sense of B13.421: woods, not a Woods-Road hex (where a vehicle is on the road, B13.31). */
export const isTbWoods = (env: QueryEnv, hex: HexId): boolean => !!statics(env).map.hex(hex) && terrainOf(env, hex).id === 'woods' && !isWoodsRoad(env, hex);

/** A fully-tracked vehicle (B13.421: the only kind that makes or uses a TB). */
const fullyTracked = (env: QueryEnv, p: Piece | undefined): boolean => !!p && !!vehicle(env, p)?.tracked;
/** A fully-tracked AFV: makes a TB. */
const trackedAfv = (env: QueryEnv, p: Piece | undefined): boolean => fullyTracked(env, p) && !vehicle(env, p!)!.unarmored;

/** The hexside of `hex` toward `from`. */
const sideOf = (env: QueryEnv, hex: HexId, from: HexId | null | undefined): number | null => (from ? sideToward(statics(env).map, hex, from) : null);

/** The full TB of woods hex `hex` crossing its hexside toward `from`, if any (B13.421). */
export function woodsTbThrough(env: QueryEnv, hex: HexId, from: HexId | null | undefined): [number, number] | null {
  if (!isTbWoods(env, hex)) return null;
  const k = sideOf(env, hex, from);
  return k === null ? null : (trailBreaksAt(env, hex).find((t) => t.includes(k)) ?? null);
}

/** The TB a fully-tracked vehicle stepping from `from` into woods hex `hex` may use (B13.421; one-way, B13.4212), or null. */
export function woodsTbFor(env: QueryEnv, vid: PieceId, hex: HexId, from: HexId | null | undefined): [number, number] | null {
  if (!fullyTracked(env, env.state.pieces[vid])) return null;
  const tb = woodsTbThrough(env, hex, from);
  return tb && !tbVehicleIllegal(env, hex, tb, vid) ? tb : null;
}

const samePair = (a: [number, number], b: [number, number]) => (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);

function setPartials(ctx: Ctx, hex: HexId, tbs: WoodsPartialTb[]) {
  ctx.emit('asl.woodsTb.partial', { hex, tbs });
}
/** Drop the TB `pair` of `hex` (B13.4211). */
function dropTb(ctx: Ctx, hex: HexId, pair: [number, number], why: string) {
  const tbs = trailBreaksAt(ctx, hex);
  const keep = tbs.filter((t) => !samePair(t, pair));
  if (keep.length !== tbs.length) {
    ctx.emit('asl.woodsTb.removed', { hex, tb: pair, why });
    ctx.emit('asl.tb', { hex, tbs: keep });
  }
}

/**
 * B13.4211: a wreck or Immobile vehicle on a woods TB removes it; a partial TB goes once its vehicle is Immobile, a wreck or
 * no longer in the hex (Q&A to B13.421).
 */
function prune(ctx: Ctx) {
  for (const [vid, on] of Object.entries(tbOn(ctx))) {
    const p = ctx.state.pieces[vid];
    if (!p || p.loc.kind !== 'hex' || p.loc.hex !== on.hex || !isTbWoods(ctx, on.hex)) continue;
    if (isWreck(p) || isImmobile(p)) dropTb(ctx, on.hex, on.tb, `${vid} is ${isWreck(p) ? 'a wreck' : 'Immobile'} on it (ASLRB B13.4211)`);
  }
  for (const [hex, list] of Object.entries(woodsPartials(ctx))) {
    const keep = list.filter((t) => {
      const p = ctx.state.pieces[t.vehicle];
      return !!p && p.loc.kind === 'hex' && p.loc.hex === hex && !isWreck(p) && !isImmobile(p);
    });
    if (keep.length !== list.length) setPartials(ctx, hex, keep);
  }
  for (const [vid, hex] of Object.entries(roadIn(ctx))) {
    const p = ctx.state.pieces[vid];
    if (!p || p.loc.kind !== 'hex' || p.loc.hex !== hex) ctx.emit('asl.woodsTb.roadIn', { vehicle: vid, hex: null });
  }
}

/** Why the moving vehicle leaving woods hex `from` across its hexside toward `to` must first check for Bog (B13.421), or null. */
export function exitBogReason(env: QueryEnv, ms: MoveState, to: HexId): string | null {
  const vid = ms.units[0]!;
  const from = ms.hex;
  if (!ms.vehicle || !from || from === to || !statics(env).map.hex(from)) return null;
  // A 5/8" Dummy stack driven as a vehicle has no vehicle to bog (A12.11).
  const p = env.state.pieces[vid];
  if (!p || !vehicle(env, p)) return null;
  const k = sideOf(env, from, to);
  if (k === null) return null;
  const on = tbOn(env)[vid];
  if (on && on.hex === from && isTbWoods(env, from) && !on.tb.includes(k) && !minefieldAt(env, from)) return 'leaving the woods off the Trail Break it came in along (ASLRB B13.421)';
  if (roadIn(env)[vid] === from && isWoodsRoad(env, from) && !(statics(env).map.roadHexside?.(from, to) ?? false)) return 'leaving a Woods-Road hex it entered along the road across a non-road hexside (ASLRB B13.421)';
  return null;
}

export const aslWoodsTbModule: RuleModule = {
  id: 'asl.woodsTb',
  ref: 'ASLRB B13.421, B13.4211, B13.4212',
  summary: 'Woods Trail Breaks: a fully-tracked AFV leaves a partial TB entering woods and a TB leaving; fully-tracked vehicles follow it free of Bog; Infantry 1½ MF.',
  requires: ['asl.rubble', 'asl.mines'],
  install(r) {
    r.event<{ hex: HexId; tbs: WoodsPartialTb[] }>({
      type: 'asl.woodsTb.partial',
      apply(d, p) {
        const all = { ...((d.ext[WOODS_PARTIAL_EXT] as Record<HexId, WoodsPartialTb[]> | undefined) ?? {}) };
        if (p.tbs.length) all[p.hex] = p.tbs;
        else delete all[p.hex];
        if (Object.keys(all).length) d.ext[WOODS_PARTIAL_EXT] = all;
        else delete d.ext[WOODS_PARTIAL_EXT];
      },
    });
    r.event<{ vehicle: PieceId; hex: HexId | null }>({
      type: 'asl.woodsTb.roadIn',
      apply(d, p) {
        const all = { ...((d.ext[WOODS_ROAD_IN_EXT] as Record<PieceId, HexId> | undefined) ?? {}) };
        if (p.hex) all[p.vehicle] = p.hex;
        else delete all[p.vehicle];
        if (Object.keys(all).length) d.ext[WOODS_ROAD_IN_EXT] = all;
        else delete d.ext[WOODS_ROAD_IN_EXT];
      },
    });
    r.event<{ hex: HexId; tb: [number, number]; vehicle?: PieceId }>({ type: 'asl.woodsTb.made', apply() {} });
    r.event<{ hex: HexId; tb: [number, number]; why: string }>({ type: 'asl.woodsTb.removed', apply() {} });

    // "without threat of Bog": no Bog Check entering along a TB. Low layer, so Wire (B26.43) still calls for one.
    r.contribute({
      id: 'asl.woodsTb.noBog',
      query: 'vehicle.bogIn',
      layer: -10,
      ref: 'ASLRB B13.421',
      apply(v, { vehicle: vid, hex, turn }, env) {
        if (!v || turn) return v;
        const ms = moveState(env);
        return ms?.vehicle && ms.units[0] === vid && ms.hex === hex && woodsTbFor(env, vid, hex, ms.from) ? false : v;
      },
    });

    // Leaving: a partial TB becomes a TB or is removed; leaving off a TB (or a Woods-Road hex off its road) checks for Bog.
    r.procedure<MoveEnterFn>(MOVE_ENTER, (next) => (ctx, ms, to, cost, woods, extra) => {
      const toHex = hexOfLoc(to);
      if (!ms.vehicle || !ms.hex || toHex === ms.hex || !isGroundLoc(to)) return next?.(ctx, ms, to, cost, woods, extra);
      const vid = ms.units[0]!;
      const from = ms.hex;
      const k = sideOf(ctx, from, toHex);
      const why = exitBogReason(ctx, ms, toHex);
      if (why) {
        const p = pieceOf(ctx, vid);
        ctx.emit('asl.woodsTb.exitBog', { vehicle: vid, hex: from, to: toHex, why });
        // As an entry of the woods at half MP for the TB case (B13.421); the Woods-Road's woods portion at no extra MP.
        if (bogCheck(ctx, p, from, !roadIn(ctx)[vid], 'exit')) {
          const now = moveState(ctx) ?? ms;
          ctx.emit('sk1.move.state', { state: { ...now, vehicle: { ...now.vehicle!, stopped: true, started: false, freeStop: false } } });
          moveInternals.spendInPlace(ctx, moveState(ctx) ?? ms, cost, { halted: true });
          moveInternals.afterMfExpenditure(ctx);
          const after = moveState(ctx);
          if (after && ctx.state.decisions[ctx.state.decisions.length - 1]?.kind !== 'firstFire') {
            moveInternals.finishStack(ctx);
            moveInternals.reAskMover(ctx);
          }
          return;
        }
      }
      // Its own partial TB: through and out by another hexside makes a TB; back out across it removes it.
      const own = woodsPartialsAt(ctx, from).find((t) => t.vehicle === vid);
      if (own && k !== null) {
        setPartials(ctx, from, woodsPartialsAt(ctx, from).filter((t) => t !== own));
        if (k !== own.side) {
          const pair: [number, number] = [Math.min(own.side, k), Math.max(own.side, k)];
          if (!trailBreaksAt(ctx, from).some((t) => samePair(t, pair))) {
            ctx.emit('asl.tb', { hex: from, tbs: [...trailBreaksAt(ctx, from), pair] });
            ctx.emit('asl.woodsTb.made', { hex: from, tb: pair, vehicle: vid });
          }
        }
      }
      // Out along the TB it stood on: travel toward that hexside, for the One-Lane rule (B13.4212, B6.431).
      const on = tbOn(ctx)[vid];
      if (on && on.hex === from && k !== null && on.tb.includes(k) && isTbWoods(ctx, from) && !minefieldAt(ctx, from)) useTb(ctx, from, on.tb, on.tb[0] === k ? on.tb[1] : on.tb[0]);
      return next?.(ctx, ms, to, cost, woods, extra);
    });

    // Entering: along a TB (stand on it), or into virgin woods (a partial TB once the Bog Check is passed).
    r.procedure<MoveEnteredFn>(MOVE_ENTERED, (next) => (ctx, ms) => {
      const from = ms.from ?? null;
      const vid = ms.units[0];
      const hex = ms.hex;
      // Decided before the entry's own Bog Check, which the TB spares.
      const tb = ms.vehicle && hex && vid && !ms.bypass && !ms.viaRoad ? woodsTbFor(ctx, vid, hex, from) : null;
      next?.(ctx, ms);
      if (!ms.vehicle || !hex || !vid) return;
      const p = ctx.state.pieces[vid];
      if (!p || p.loc.kind !== 'hex' || p.loc.hex !== hex) return;
      if (ms.viaRoad && isWoodsRoad(ctx, hex) && terrainOf(ctx, hex).id === 'woods') ctx.emit('asl.woodsTb.roadIn', { vehicle: vid, hex });
      if (!isTbWoods(ctx, hex) || ms.bypass || ms.viaRoad || minefieldAt(ctx, hex)) return;
      const side = sideOf(ctx, hex, from);
      if (side === null) return;
      if (tb) {
        useTb(ctx, hex, tb, side);
        ctx.emit('asl.tb.on', { vehicle: vid, on: { hex, tb } });
        return;
      }
      if (!trackedAfv(ctx, p) || isImmobile(p) || isWreck(p)) return;
      setPartials(ctx, hex, [...woodsPartialsAt(ctx, hex).filter((t) => t.vehicle !== vid), { side, vehicle: vid }]);
    });

    for (const event of ['piece.moved', 'piece.eliminated', 'piece.tagged', 'asl.tb'])
      r.on({
        id: `asl.woodsTb.prune.${event}`,
        event,
        handler: (ctx) => (ctx.state.ext[TB_ON_EXT] || ctx.state.ext[WOODS_PARTIAL_EXT] || ctx.state.ext[WOODS_ROAD_IN_EXT] ? prune(ctx) : undefined),
      });
    r.event<{ vehicle: PieceId; hex: HexId; to: HexId; why: string }>({ type: 'asl.woodsTb.exitBog', apply() {} });

    // B13.4212: Infantry enter woods across a TB hexside for 1½ MF (a minefield hex's TB is the mines module's).
    r.contribute({
      id: 'asl.woodsTb.infantry',
      query: 'move.cost',
      ref: 'ASLRB B13.4212',
      layer: 3,
      label: 'Trail Break into woods: 1½ MF (B13.4212)',
      when: ({ unit, from, to, loc, noTb }, env) => !noTb && !loc && !!from && isInfantry(env, pieceOf(env, unit)) && !minefieldAt(env, to) && !!woodsTbThrough(env, to, from),
      apply: (v) => Math.min(v, 1.5),
    });
    r.contribute({
      id: 'asl.woodsTb.decline',
      query: 'move.stepVariants',
      ref: 'ASLRB B13.4212',
      apply(v, { ms, to }, env) {
        if (ms.vehicle || !ms.hex || !isGroundLoc(to) || minefieldAt(env, hexOfLoc(to)) || !woodsTbThrough(env, hexOfLoc(to), ms.hex)) return v;
        return [...v, { type: 'move.step' as const, to, noTb: true as const }];
      },
    });
    // The -1 Defensive First Fire DRM: the `tb` mark on an Infantry entry at the reduced cost.
    r.procedure<MoveEnterFn>(MOVE_ENTER, (next) => (ctx, ms, to, cost, woods, extra) => {
      const toHex = hexOfLoc(to);
      const used = !ms.vehicle && !!ms.hex && isGroundLoc(to) && !extra?.noTb && !minefieldAt(ctx, toHex) && !!woodsTbThrough(ctx, toHex, ms.hex);
      next?.(ctx, ms, to, cost, woods, used ? { ...extra, tb: true } : extra);
    });
  },
};
