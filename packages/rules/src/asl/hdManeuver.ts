import type { Action, Ctx, Decision, GameEvent, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, statics } from '../common/pieces';
import { acrossSide, cornerPoint, mod6 } from '../common/hexCorners';
import { hexPixel } from '../common/map';
import { hexOfLoc, type LocId } from '../common/location';
import { PHASE_DECISION } from '../common/turn';
import { MOVE_ENTERED, moveInternals, moveState, type MoveEnteredFn } from '../sk1/movement';
import { pieceOf, setTags } from '../sk1/status';
import { heightOf } from '../sk2/elevation';
import { T3, isCe, isImmobile, isRecalled, isWreck, vehicle } from '../sk3/status';
import { movingVehicle, spendVehicle } from '../sk3/vehicleMove';
import type { VehicleDef } from '../common/statics';
import { vbmOf } from './vbm';

/*
 * The Hull Down Maneuver Attempt on a hill Crest Line (ASLRB D4.22-D4.222).
 *
 * D4.22: "A vehicle may become HD to Direct Fire from an elevation at least one level lower only by declaring a HD Maneuver
 * Attempt during setup, or during its MPh by expending two extra MP either upon entering a hill Crest-Line hex or after
 * changing VCA in such a hex. The vehicle's owner then makes a dr ... +2 if the vehicle is a CT Russian AFV; +1 if the vehicle
 * is BU; +x for that vehicle's Armor Leader modifier; and -1 if making the attempt during setup." The HD Maneuver Attempt
 * table: Final dr ≤1 up to three, 2 up to two, 3 one lower-level contiguous Crest Line hexside(s) of the hex, ≥4 no effect.
 * "The maximum number of HD hexsides allowed to a vehicle is never > either three hexsides or the number of contiguous,
 * completely-lower-level Crest Line hexsides in that hex (whichever is less). A vehicle in Bypass may only become HD behind
 * the hexside it straddles and the two adjoining hexsides."
 * - The Crest Line hexsides are read from the board art (`GameMap.crestSides`): a hexside all of whose ground beyond is lower
 *   than the hex. A hexside with a drop of two levels or more (a Double-Crest or Abrupt Elevation Change) or a cliff is never
 *   one to be HD behind (D4.222; Q&A [K33] to D4.22 & D4.222).
 * - The attempt is its own expenditure, right after the entry or the VCA change in the hex with no MP spent between ("the
 *   entrance and HD Maneuver expenditures are separate cases announced at different times", D4.22 EX): the entry or turn is
 *   noted (`asl.hdm.mark`) and the attempt must follow it at once.
 * - The dr is made, the HD counter placed on the owner's choice of hexsides (`hdSides` decision when there is a choice), then
 *   the two MP are spent: Defensive First Fire at that expenditure sees the outcome ("must await the outcome of the HD
 *   determination dr before being resolved"). A shot on the entry MP before the attempt sees none (D4.22 EX).
 * - "Regardless of the outcome ... the vehicle must then immediately end its MPh by expending a Stop MP if still Mobile": every
 *   other step, turn, Bounding First Fire and end of the move is refused until it stops; with no MP left to stop it ends its
 *   move in Motion (D2.4), and the Motion removes the counter (D4.221).
 * - D4.221: the counter (`hdCrest`: the HD hexsides as bits) is never moved (the TCA may turn) and comes off at once when the
 *   vehicle changes VCA, expends a Start MP without Stalling, goes into Motion, leaves its hex or is wrecked.
 *   "Any Direct Fire from an elevation at least one level lower that crosses one of these hexsides is considered against a HD
 *   target" (`crestHullDownTo`; a LOS through a vertex of a HD and a non-HD hexside is HD, Q&A [K33] to D4.22).
 * - Setup: "A vehicle being set up in a hill Crest Line hex must make a HD Maneuver attempt immediately after it sets up if
 *   it wishes to possibly start the game HD, and after that Attempt may not be 'reset-up' in another hex." Each side's
 *   attempts are made once the setup is over, before play (as Bore Sighting), when no unit may be set up again.
 * Not here: D4.2's "never HD vs a unit attacking its Aerial AF" (aircraft).
 */

export const HD_CREST = 'hdCrest';
export const HD_SIDES_DECISION = 'hdSides';
export const HD_SETUP_DECISION = 'asl.hdSetup';
export const HD_ATTEMPT_EVENT = 'asl.hdm.attempt';
export const HD_PLACED_EVENT = 'asl.hdm.placed';
export const HD_LOST_EVENT = 'asl.hdm.lost';
const MARK_EVENT = 'asl.hdm.mark';
const SETUP_EVENT = 'asl.hdm.setup';
const EXT = 'asl.hdm';

export type HdManeuverAction = Action & { type: 'vmove.hdManeuver' };
export type HdSidesAction = Action & { type: 'hd.sides'; sides: number };
export type HdSetupAttemptAction = Action & { type: 'hdSetup.attempt'; vehicle: PieceId };
export type HdSetupDoneAction = Action & { type: 'hdSetup.done' };

export interface HdAttemptEvent {
  vehicle: PieceId;
  hex: HexId;
  dr: number;
  drm: number;
  explain: { id: string; label: string }[];
  final: number;
  /** HD hexsides the result allows in this hex (0: no effect). */
  allowed: number;
  setup?: true;
}

/**
 * The move a record belongs to is named by its number (`MoveState.stack`) in a field called `moveStack`: a view of the game
 * shows that number keyed (as it shows `MoveState.stack`), so a view's own legality checks still match the move.
 */
interface HdmState {
  /** The moving vehicle's latest expenditure was an entry into, or VCA change in, this crest hex (D4.22). */
  last?: { moveStack: number | string; n: number; hex: HexId; vehicle: PieceId };
  /** The vehicle that made its attempt this move and must now Stop (D4.22). */
  stop?: { moveStack: number | string; vehicle: PieceId };
  /** Setup attempts made (`tried`) and the sides done with them. */
  setup?: { tried: PieceId[]; done: SideId[] };
}

declare module '@asl/engine' {
  interface QueryCatalog {
    /**
     * The drm of a vehicle's HD Maneuver Attempt dr (ASLRB D4.22): +2 CT Russian AFV, +1 BU, its Armor Leader's modifier,
     * -1 during setup.
     */
    'vehicle.hdManeuverDrm': { ctx: { vehicle: PieceId; setup: boolean }; value: number };
  }
}

const stateOf = (env: QueryEnv): HdmState => (env.state.ext[EXT] as HdmState | undefined) ?? {};

/** The HD hexsides a successful attempt's Final dr allows (D4.22 table): 3, 2, 1, or 0 for no effect. */
export const hdHexsidesAllowed = (final: number): number => (final <= 1 ? 3 : final === 2 ? 2 : final === 3 ? 1 : 0);

/** The bits set in a hexside mask. */
const sidesOf = (mask: number): number[] => [0, 1, 2, 3, 4, 5].filter((k) => mask & (1 << k));
const count = (mask: number) => sidesOf(mask).length;

/** The longest run of adjoining hexsides in a mask, round the hex (all six: 6). */
export function longestRun(mask: number): number {
  if ((mask & 63) === 63) return 6;
  let best = 0;
  for (let k = 0; k < 6; k++) {
    let n = 0;
    while (n < 6 && mask & (1 << mod6(k + n))) n++;
    best = Math.max(best, n);
  }
  return best;
}

/** Whether the hexsides of a mask adjoin one another (one run round the hex). */
export const contiguous = (mask: number): boolean => count(mask) > 0 && longestRun(mask) >= count(mask);

/** Every run of exactly `n` adjoining hexsides within `mask` (each a mask). */
export function hdWindows(mask: number, n: number): number[] {
  if (n <= 0) return [];
  const out = new Set<number>();
  for (let k = 0; k < 6; k++) {
    let w = 0;
    let ok = true;
    for (let i = 0; i < n && ok; i++) {
      if (mask & (1 << mod6(k + i))) w |= 1 << mod6(k + i);
      else ok = false;
    }
    if (ok) out.add(w);
  }
  return [...out].sort((a, b) => a - b);
}

/** The lower-level Crest Line hexsides of a hill hex (D4.22): the map's reading of the art, else lower hexes across. */
export function crestSidesOf(env: QueryEnv, hex: HexId): number {
  const map = statics(env).map;
  if (map.crestSides) return map.crestSides(hex);
  const h = map.hex(hex);
  const level = h?.elevation ?? 0;
  if (!h || level < 1) return 0;
  let mask = 0;
  for (let k = 0; k < 6; k++) {
    const nb = acrossSide(map, hex, k);
    if (nb && (map.hex(nb)?.elevation ?? 0) < level) mask |= 1 << k;
  }
  return mask;
}

/** D4.222: a hexside a vehicle is never HD behind by Height Advantage: a cliff, or a drop of two levels or more. */
export function noHdAcross(env: QueryEnv, hex: HexId, k: number): boolean {
  const map = statics(env).map;
  const nb = acrossSide(map, hex, k);
  if (!nb) return true;
  if (map.hexside?.(hex, nb)?.some((s) => s.kind === 'cliff')) return true;
  return (map.hex(hex)?.elevation ?? 0) - (map.hex(nb)?.elevation ?? 0) >= 2;
}

/** The hexsides `v` could be HD behind in its hex (D4.22, D4.222): the Crest Line ones, in Bypass only the straddled hexside and its two neighbours. */
export function hdCandidates(env: QueryEnv, v: Piece): number {
  if (v.loc.kind !== 'hex') return 0;
  const hex = v.loc.hex;
  let mask = crestSidesOf(env, hex);
  for (let k = 0; k < 6; k++) if (mask & (1 << k) && noHdAcross(env, hex, k)) mask &= ~(1 << k);
  const vbm = vbmOf(env.state, v);
  if (vbm) mask &= (1 << mod6(vbm.side)) | (1 << mod6(vbm.side + 1)) | (1 << mod6(vbm.side - 1));
  return mask;
}

/** How many hexsides a Final dr gives `v` in its hex: the table's number, never more than three or its longest run of candidates. */
export const hdAllowedFor = (env: QueryEnv, v: Piece, final: number): number => Math.min(hdHexsidesAllowed(final), 3, longestRun(hdCandidates(env, v)));

/** The HD hexsides of a vehicle (D4.221), as bits. */
export const hdCrestOf = (p: Piece | undefined): number => (typeof p?.tags[HD_CREST] === 'number' ? (p.tags[HD_CREST] as number) : 0);

/** The hexsides of `hex` a straight line from its centre to `to`'s centre crosses (both at a vertex). */
export function sidesCrossedToward(env: QueryEnv, hex: HexId, to: HexId): number {
  const map = statics(env).map;
  const b = map.hex(to) ?? map.offboardHex(to);
  if (!map.hex(hex) || !b || hex === to) return 0;
  return sidesCrossedFrom(env, hex, hexPixel(b.cube));
}

/**
 * The hexsides of `hex` that fire from map point `from` crosses on its way to the hex's corner `cafp` (D4.221 with D2.32: fire
 * at a vehicle in Bypass is traced to its CAFP, not the hex centre). A hexside that does not end at the CAFP is crossed as a
 * segment is; of the two that end there, the one whose far side the fire comes from: from the sector of the hex across
 * hexside `cafp` that hexside, from the sector across hexside `cafp - 1` that one, along the hexspine between them both (a
 * line through a vertex of two hexsides crosses both, Q&A [K33] to D4.22), and from within the hex itself neither.
 */
export function sidesCrossedTowardCafp(env: QueryEnv, hex: HexId, cafp: number, from: { x: number; y: number }): number {
  const a = statics(env).map.hex(hex);
  if (!a) return 0;
  const v = cornerPoint(a.cube, cafp);
  const sub = (p: { x: number; y: number }, q: { x: number; y: number }) => ({ x: p.x - q.x, y: p.y - q.y });
  const cross = (p: { x: number; y: number }, q: { x: number; y: number }) => p.x * q.y - p.y * q.x;
  const eps = 1e-6;
  let mask = 0;
  const atV = [mod6(cafp), mod6(cafp - 1)];
  for (let k = 0; k < 6; k++) {
    if (atV.includes(k)) continue;
    const c = cornerPoint(a.cube, k);
    const r = sub(v, from);
    const sd = sub(cornerPoint(a.cube, k + 1), c);
    const den = cross(r, sd);
    if (Math.abs(den) < 1e-9) continue;
    const t = cross(sub(c, from), sd) / den;
    const u = cross(sub(c, from), r) / den;
    if (t >= -eps && t <= 1 + eps && u >= -eps && u <= 1 + eps) mask |= 1 << k;
  }
  const d = sub(from, v);
  if (Math.hypot(d.x, d.y) < 1e-6) return mask;
  const alongSide = sub(cornerPoint(a.cube, cafp + 1), v);
  const alongPrev = sub(cornerPoint(a.cube, cafp - 1), v);
  const out = { x: -(alongSide.x + alongPrev.x), y: -(alongSide.y + alongPrev.y) };
  // `d` within the wedge from `p` to `q` (less than 180°), its edges included.
  const within = (p: { x: number; y: number }, q: { x: number; y: number }) => {
    const sign = Math.sign(cross(p, q));
    return sign * cross(p, d) >= -eps * Math.hypot(d.x, d.y) && sign * cross(d, q) >= -eps * Math.hypot(d.x, d.y);
  };
  const scale = Math.hypot(d.x, d.y);
  const inside = Math.sign(cross(alongSide, alongPrev)) * cross(alongSide, d) > eps * scale && Math.sign(cross(alongSide, alongPrev)) * cross(d, alongPrev) > eps * scale;
  if (inside) return mask;
  if (within(alongSide, out)) mask |= 1 << mod6(cafp);
  if (within(out, alongPrev)) mask |= 1 << mod6(cafp - 1);
  return mask;
}

/**
 * D4.221: whether `vehicleId`'s HD counter makes it HD to Direct Fire from Location `from`. A vehicle in Bypass is fired on at
 * its CAFP (D2.32, D2.37), so the hexsides crossed are those of the LOS to that vertex; `fromCafp` is the firer's own CAFP
 * when it is itself a vehicle in Bypass (or rides one), the point its fire is traced from.
 */
export function crestHullDownTo(env: QueryEnv, vehicleId: PieceId, from: LocId, fromCafp?: number): boolean {
  const v = env.state.pieces[vehicleId];
  const mask = hdCrestOf(v);
  if (!v || !mask || v.loc.kind !== 'hex') return false;
  const hex = v.loc.hex;
  const fromHex = hexOfLoc(from);
  if (fromHex === hex) return false;
  // "from an elevation at least one level lower".
  if (heightOf(env, from) > heightOf(env, hex) - 1) return false;
  const vbm = vbmOf(env.state, v);
  if (!vbm && fromCafp === undefined) return (sidesCrossedToward(env, hex, fromHex) & mask) !== 0;
  const map = statics(env).map;
  const fh = map.hex(fromHex) ?? map.offboardHex(fromHex);
  if (!fh) return false;
  const fromPt = fromCafp === undefined ? hexPixel(fh.cube) : cornerPoint(fh.cube, fromCafp);
  if (vbm) return (sidesCrossedTowardCafp(env, hex, vbm.cafp, fromPt) & mask) !== 0;
  // A firer at a CAFP of its own toward a target at its hex centre: the hexsides that line crosses.
  return (sidesCrossedFrom(env, hex, fromPt) & mask) !== 0;
}

/** The hexsides of `hex` that the line from map point `from` to the hex centre crosses (as `sidesCrossedToward`). */
function sidesCrossedFrom(env: QueryEnv, hex: HexId, from: { x: number; y: number }): number {
  const a = statics(env).map.hex(hex);
  if (!a) return 0;
  const p = hexPixel(a.cube);
  const cross = (ox: number, oy: number, ux: number, uy: number) => ox * uy - oy * ux;
  let mask = 0;
  for (let k = 0; k < 6; k++) {
    const c = cornerPoint(a.cube, k);
    const d = cornerPoint(a.cube, k + 1);
    const rx = from.x - p.x;
    const ry = from.y - p.y;
    const sx = d.x - c.x;
    const sy = d.y - c.y;
    const den = cross(rx, ry, sx, sy);
    if (Math.abs(den) < 1e-9) continue;
    const t = cross(c.x - p.x, c.y - p.y, sx, sy) / den;
    const u = cross(c.x - p.x, c.y - p.y, rx, ry) / den;
    const eps = 1e-6;
    if (t >= -eps && t <= 1 + eps && u >= -eps && u <= 1 + eps) mask |= 1 << k;
  }
  return mask;
}

/** Made in a Russian factory (D4.22 "CT Russian AFV"; Q&A [K33] to D4.22: not a Lend-Lease M4/76(a)): the name's (a), (b)... else the nationality. */
const russianBuilt = (d: VehicleDef): boolean => {
  const letter = /\(([atrbgfi])\)/.exec(d.name ?? '')?.[1];
  return letter ? letter === 'r' : d.nationality === 'ru';
};

/** Why the moving vehicle may not make a HD Maneuver Attempt now, or null (D4.22). */
export function hdManeuverIllegal(env: QueryEnv): string | null {
  if (env.state.phase !== 'MPh') return 'Not the Movement Phase';
  const m = movingVehicle(env);
  if (!m) return 'No vehicle is moving';
  const { ms, p } = m;
  if (ms.halted || ms.vehicle.ending) return 'The vehicle has ended its move';
  if (isImmobile(p) || !vehicle(env, p)) return 'Only a Mobile vehicle may attempt a Hull Down Maneuver (ASLRB D4.22)';
  // D5.341: a Recalled AFV exits by the shortest route in MP using Motion status; the attempt's two MP and Stop are neither.
  if (isRecalled(p)) return 'A Recalled AFV heads for its Friendly Board Edge by the shortest route, in Motion (ASLRB D5.341)';
  if (!ms.hex || crestSidesOf(env, ms.hex) === 0) return 'Not in a hill Crest-Line hex (ASLRB D4.22)';
  if (hdCandidates(env, p) === 0) return vbmOf(env.state, p) ? 'No lower-level Crest Line hexside at the hexside it straddles (ASLRB D4.22)' : 'No lower-level Crest Line hexside to be Hull Down behind (ASLRB D4.22, D4.222)';
  const st = stateOf(env);
  if (st.stop && st.stop.moveStack === ms.stack) return 'The Hull Down Maneuver Attempt is made: it must now Stop (ASLRB D4.22)';
  const last = st.last;
  if (!last || last.moveStack !== ms.stack || last.vehicle !== p.id || last.hex !== ms.hex || last.n !== (ms.trail?.length ?? 0)) return 'Only right after entering this hex or changing VCA in it, before spending any other MP (ASLRB D4.22)';
  if (moveInternals.remaining(ms, p.id) < 2) return 'A Hull Down Maneuver Attempt costs two MP (ASLRB D4.22)';
  return null;
}

/** Whether the vehicle, its attempt made, must Stop before anything else (D4.22). */
const mustStop = (env: QueryEnv, vehicleId?: PieceId): boolean => {
  const st = stateOf(env).stop;
  const ms = moveState(env);
  return !!st && !!ms && st.moveStack === ms.stack && (!vehicleId || st.vehicle === vehicleId);
};
const MUST_STOP = 'The Hull Down Maneuver Attempt is made: the vehicle must now Stop (ASLRB D4.22)';
/** Why `vehicleId`, its attempt made, may do nothing but Stop (D4.22), or null. */
export const hdMustStopIllegal = (env: QueryEnv, vehicleId: PieceId): string | null => (mustStop(env, vehicleId) ? MUST_STOP : null);

/** The vehicles of `side` that may make a setup attempt: on the map in a hill Crest-Line hex with a hexside to be HD behind. */
export function hdSetupCandidates(env: QueryEnv, side: SideId): Piece[] {
  const tried = stateOf(env).setup?.tried ?? [];
  return Object.values(env.state.pieces)
    .filter((p) => p.side === side && p.loc.kind === 'hex' && !!vehicle(env, p) && !isWreck(p) && !tried.includes(p.id) && p.tags[T3.dugIn] !== true && !p.loc.pos?.ent && !hdCrestOf(p) && hdCandidates(env, p) !== 0)
    .sort(byId);
}

function askSetup(ctx: Ctx): boolean {
  const done = stateOf(ctx).setup?.done ?? [];
  for (const side of ctx.state.sides) {
    if (done.includes(side)) continue;
    if (!hdSetupCandidates(ctx, side).length) continue;
    ctx.pushDecision({ kind: HD_SETUP_DECISION, owner: side, deadlineClass: 'turn', data: {} });
    return true;
  }
  return false;
}

/** Roll the attempt (D4.22) and place the counter, or ask the owner where it goes. True when the owner is asked. */
function attempt(ctx: Ctx, v: Piece, setup: boolean): boolean {
  const hex = (v.loc as { hex: HexId }).hex;
  const roll = ctx.roll(`HD Maneuver Attempt by ${v.id}`, 1);
  const res = ctx.explain('vehicle.hdManeuverDrm', { vehicle: v.id, setup }, 0);
  const final = roll.total + res.value;
  const allowed = hdAllowedFor(ctx, v, final);
  const ev: HdAttemptEvent = { vehicle: v.id, hex, dr: roll.total, drm: res.value, explain: res.trace.filter((t) => !t.suppressedBy && t.label && t.before !== t.after).map((t) => ({ id: t.id, label: t.label! })), final, allowed, ...(setup ? { setup: true as const } : {}) };
  ctx.emit(HD_ATTEMPT_EVENT, ev);
  if (!allowed) return false;
  const windows = hdWindows(hdCandidates(ctx, v), allowed);
  if (windows.length === 1) {
    place(ctx, v.id, windows[0]!);
    return false;
  }
  ctx.pushDecision({ kind: HD_SIDES_DECISION, owner: v.side, deadlineClass: 'interrupt', data: { vehicle: v.id, hex, allowed, windows, setup } });
  return true;
}

function place(ctx: Ctx, vehicleId: PieceId, sides: number) {
  setTags(ctx, vehicleId, { [HD_CREST]: sides });
  ctx.emit(HD_PLACED_EVENT, { vehicle: vehicleId, sides });
}

/** The MPh attempt's two MP, once the dr and the counter are settled: Defensive First Fire sees the outcome (D4.22). */
function spendAttempt(ctx: Ctx) {
  const m = movingVehicle(ctx);
  if (!m) return;
  ctx.emit(MARK_EVENT, { stop: { moveStack: m.ms.stack!, vehicle: m.p.id } });
  spendVehicle(ctx, m.ms, 2, {});
  moveInternals.afterMfExpenditure(ctx);
}

export const aslHdManeuverModule: RuleModule = {
  id: 'asl.hdManeuver',
  ref: 'ASLRB D4.22-D4.222',
  summary: 'HD Maneuver Attempt on a hill Crest Line at setup or for two MP: a dr places the HD counter on up to three lower Crest Line hexsides; the vehicle then Stops.',
  requires: ['sk1.scenario'],
  install(r) {
    const write = (d: { ext: Record<string, unknown> }, f: (st: HdmState) => HdmState) => {
      const next = f((d.ext[EXT] as HdmState | undefined) ?? {});
      if (!next.last && !next.stop && !next.setup) delete d.ext[EXT];
      else d.ext[EXT] = next;
    };
    r.event<HdAttemptEvent>({ type: HD_ATTEMPT_EVENT, apply() {} });
    r.event<{ vehicle: PieceId; sides: number }>({ type: HD_PLACED_EVENT, apply() {} });
    r.event<{ vehicle: PieceId; why: 'vca' | 'start' | 'motion' | 'moved' | 'wreck' | 'bypass' }>({ type: HD_LOST_EVENT, apply() {} });
    r.event<{ last?: HdmState['last'] | null; stop?: HdmState['stop'] | null }>({
      type: MARK_EVENT,
      apply: (d, p) =>
        write(d, (st) => {
          const out = { ...st };
          if (p.last !== undefined) {
            if (p.last) out.last = p.last;
            else delete out.last;
          }
          if (p.stop !== undefined) {
            if (p.stop) out.stop = p.stop;
            else delete out.stop;
          }
          return out;
        }),
    });
    r.event<{ tried?: PieceId; done?: SideId }>({
      type: SETUP_EVENT,
      apply: (d, p) =>
        write(d, (st) => {
          const s = st.setup ?? { tried: [], done: [] };
          return { ...st, setup: { tried: p.tried ? [...s.tried, p.tried].sort() : s.tried, done: p.done ? [...s.done, p.done].sort() : s.done } };
        }),
    });

    // ------------------------------------------------------------------ the drm (D4.22)
    r.contribute({ id: 'asl.hdm.bu', query: 'vehicle.hdManeuverDrm', ref: 'ASLRB D4.22', label: '+1 BU', apply: (v, { vehicle: id }, env) => v + (isCe(pieceOf(env, id)) ? 0 : 1) });
    r.contribute({
      id: 'asl.hdm.russianCt',
      query: 'vehicle.hdManeuverDrm',
      ref: 'ASLRB D4.22',
      label: '+2 CT Russian AFV',
      apply: (v, { vehicle: id }, env) => {
        const d = vehicle(env, pieceOf(env, id));
        return v + (d && !d.openTopped && russianBuilt(d) ? 2 : 0);
      },
    });
    r.contribute({ id: 'asl.hdm.setup', query: 'vehicle.hdManeuverDrm', ref: 'ASLRB D4.22', label: '-1 attempt during setup', apply: (v, { setup }) => v - (setup ? 1 : 0) });

    // ------------------------------------------------------------------ the entry or VCA change it must follow at once
    const markIfCrest = (ctx: Ctx) => {
      const m = movingVehicle(ctx);
      if (!m || !m.ms.hex || m.ms.stack === undefined) return;
      const crest = hdCandidates(ctx, m.p) !== 0;
      const st = stateOf(ctx).last;
      if (crest) ctx.emit(MARK_EVENT, { last: { moveStack: m.ms.stack, n: m.ms.trail?.length ?? 0, hex: m.ms.hex, vehicle: m.p.id } });
      else if (st) ctx.emit(MARK_EVENT, { last: null });
    };
    r.procedure<MoveEnteredFn>(MOVE_ENTERED, (next) => (ctx, ms) => {
      next?.(ctx, ms);
      if (ms.vehicle) markIfCrest(ctx);
    });
    r.on<{ vehicle: PieceId; kind: string }>({
      id: 'asl.hdm.turned',
      event: 'sk3.vehicle.move',
      handler(ctx, ev) {
        if (ev.payload.kind === 'turn') markIfCrest(ctx);
      },
    });

    // ------------------------------------------------------------------ the MPh attempt
    r.action<HdManeuverAction>({
      type: 'vmove.hdManeuver',
      decisionKinds: [PHASE_DECISION],
      legal: (env) => (hdManeuverIllegal(env) ? [] : [{ type: 'vmove.hdManeuver' }]),
      validate: (env) => hdManeuverIllegal(env),
      resolve(ctx) {
        const m = movingVehicle(ctx)!;
        ctx.emit(MARK_EVENT, { last: null });
        if (attempt(ctx, m.p, false)) return;
        spendAttempt(ctx);
      },
    });
    r.action<HdSidesAction>({
      type: 'hd.sides',
      decisionKinds: [HD_SIDES_DECISION],
      legal: (_env, d: Decision) => ((d.data as { windows: number[] }).windows ?? []).map((sides) => ({ type: 'hd.sides' as const, sides })),
      validate(_env, a, d: Decision) {
        const data = d.data as { windows: number[]; allowed: number };
        if (!contiguous(a.sides)) return 'The HD hexsides adjoin one another (ASLRB D4.22)';
        if (count(a.sides) > data.allowed) return `At most ${data.allowed} HD hexside${data.allowed === 1 ? '' : 's'} (ASLRB D4.22)`;
        return data.windows.some((w) => (w & a.sides) === a.sides) ? null : 'Only lower-level Crest Line hexsides of its hex (ASLRB D4.22)';
      },
      resolve(ctx, a, d: Decision) {
        const data = d.data as { vehicle: PieceId; setup: boolean };
        place(ctx, data.vehicle, a.sides);
        ctx.popDecision(d.id);
        if (data.setup) return;
        spendAttempt(ctx);
      },
    });
    // Time out: the first window (all hexsides the result gives are the same to the owner but for the art).
    r.autoResolver({ id: 'asl.hdm.sides.timeout', decisionKind: HD_SIDES_DECISION, resolve: (_env, d, reason) => (reason === 'timeout' ? { type: 'hd.sides', sides: (d.data as { windows: number[] }).windows[0]! } : null) });

    // Then a Stop MP, nothing else (D4.22).
    r.contribute({ id: 'asl.hdm.stopStep', query: 'vehicle.stepIllegal', ref: 'ASLRB D4.22', apply: (v, { ms }, env) => v ?? (mustStop(env, ms.units[0]) ? MUST_STOP : null) });
    r.contribute({ id: 'asl.hdm.stopTurn', query: 'vehicle.cannotTurn', ref: 'ASLRB D4.22', apply: (v, { vehicle: id }, env) => v ?? (env.state.phase === 'MPh' && mustStop(env, id) ? MUST_STOP : null) });
    r.contribute({ id: 'asl.hdm.stopTurnMph', query: 'vehicle.turnRefusal', ref: 'ASLRB D4.22', apply: (v, { vehicle: id }, env) => v ?? (mustStop(env, id) ? MUST_STOP : null) });
    r.contribute({ id: 'asl.hdm.stopBffMg', query: 'fire.illegal', ref: 'ASLRB D4.22', apply: (v, { decl, mode }, env) => v ?? (mode === 'bounding' && decl.sw.some((w) => mustStop(env, holderVehicle(env, w))) ? MUST_STOP : null) });
    r.contribute({ id: 'asl.hdm.stopSmoke', query: 'vehicle.mphSmokeIllegal', ref: 'ASLRB D4.22', apply: (v, { vehicle: id }, env) => v ?? (mustStop(env, id) ? MUST_STOP : null) });
    r.contribute({ id: 'asl.hdm.stopEndInMotion', query: 'vehicle.endIllegal', ref: 'ASLRB D4.22', apply: (v, { ms }, env) => v ?? (mustStop(env, ms.units[0]) && moveInternals.remaining(ms, ms.units[0]!) >= 1 ? MUST_STOP : null) });
    r.contribute({
      id: 'asl.hdm.stopPhaseEnd',
      query: 'phase.endBlocked',
      ref: 'ASLRB D4.22',
      apply: (v, _c, env) => {
        if (v || env.state.phase !== 'MPh') return v;
        const ms = moveState(env);
        return ms && mustStop(env, ms.units[0]) && moveInternals.remaining(ms, ms.units[0]!) >= 1 ? MUST_STOP : null;
      },
    });
    r.contribute({ id: 'asl.hdm.stopBff', query: 'ordnance.illegal', ref: 'ASLRB D4.22', apply: (v, { shot, mode }, env) => v ?? (mode === 'bounding' && mustStop(env, holderVehicle(env, shot.weapon)) ? MUST_STOP : null) });
    // The Stop the attempt requires overrides any other rule's demand to move on (an AFV Recalled during the move, D5.341):
    // otherwise neither a step nor the Stop would be left to it.
    r.contribute({ id: 'asl.hdm.stopOverMoveOn', query: 'vehicle.mustMoveOn', layer: 901, ref: 'ASLRB D4.22', apply: (v, { ms }, env) => (v && mustStop(env, ms.units[0]) ? null : v) });
    r.contribute({ id: 'asl.hdm.stopEnd', query: 'move.endIllegal', ref: 'ASLRB D4.22', apply: (v, { ms }, env) => v ?? (mustStop(env, ms.units[0]) && moveInternals.remaining(ms, ms.units[0]!) >= 1 ? MUST_STOP : null) });
    // The Stop (or the end of the move) settles it.
    r.on<{ vehicle: PieceId; kind: string }>({
      id: 'asl.hdm.stopped',
      event: 'sk3.vehicle.move',
      handler(ctx, ev) {
        if ((ev.payload.kind !== 'stop' && ev.payload.kind !== 'end' && ev.payload.kind !== 'motion') || !mustStop(ctx, ev.payload.vehicle)) return;
        ctx.emit(MARK_EVENT, { stop: null });
        // "End its MPh by expending a Stop MP": the Stop ends its move; no Start, Delay, Bounding First Fire or ESB after it.
        const ms = moveState(ctx);
        if (ev.payload.kind === 'stop' && ms && !ms.halted) ctx.emit('sk1.move.state', { state: { ...ms, halted: true } });
      },
    });
    r.on({
      id: 'asl.hdm.phaseEnd',
      event: 'turn.phaseStarted',
      handler(ctx) {
        const st = stateOf(ctx);
        if (st.last || st.stop) ctx.emit(MARK_EVENT, { last: null, stop: null });
      },
    });

    // ------------------------------------------------------------------ D4.221: the counter comes off
    const lost = (id: PieceId, why: 'vca' | 'start' | 'motion' | 'moved' | 'wreck' | 'bypass'): GameEvent[] => [
      { type: 'piece.tagged', payload: { id, tags: { [HD_CREST]: null } } } as GameEvent,
      { type: HD_LOST_EVENT, payload: { vehicle: id, why } } as GameEvent,
    ];
    r.replace<{ id: PieceId; tags: Record<string, unknown> }>({
      id: 'asl.hdm.lostByTag',
      event: 'piece.tagged',
      when: (env, ev) => !!hdCrestOf(env.state.pieces[ev.payload.id]) && !(HD_CREST in ev.payload.tags),
      replace(env, ev) {
        const p = env.state.pieces[ev.payload.id]!;
        const t = ev.payload.tags;
        const why = t[T3.vca] !== undefined && t[T3.vca] !== null && t[T3.vca] !== p.tags[T3.vca] ? 'vca' : t[T3.motion] === true ? 'motion' : t[T3.wreck] === true ? 'wreck' : 'vbm' in t && t['vbm'] !== p.tags['vbm'] ? 'bypass' : null;
        return why ? [ev, ...lost(p.id, why)] : [ev];
      },
    });
    r.replace<{ id: PieceId; loc: { kind: string; hex?: HexId } }>({
      id: 'asl.hdm.lostByMove',
      event: 'piece.moved',
      when: (env, ev) => !!hdCrestOf(env.state.pieces[ev.payload.id]),
      replace(env, ev) {
        const p = env.state.pieces[ev.payload.id]!;
        const moved = ev.payload.loc.kind !== 'hex' || (p.loc.kind === 'hex' && ev.payload.loc.hex !== p.loc.hex);
        return moved ? [ev, ...lost(p.id, 'moved')] : [ev];
      },
    });
    // A Start MP without Stalling (D4.221): a vehicle that may stall (Russian Vehicle Note M) keeps it until its DR is known.
    const clearStart = (ctx: Ctx, id: PieceId) => {
      if (!hdCrestOf(ctx.state.pieces[id])) return;
      for (const e of lost(id, 'start')) ctx.emit(e.type, e.payload);
    };
    r.on<{ vehicle: PieceId; kind: string }>({
      id: 'asl.hdm.start',
      event: 'sk3.vehicle.move',
      handler(ctx, ev) {
        if (ev.payload.kind !== 'start' && ev.payload.kind !== 'restart') return;
        const d = vehicle(ctx, pieceOf(ctx, ev.payload.vehicle));
        if (!(d?.redMp && d.stallOn11)) clearStart(ctx, ev.payload.vehicle);
      },
    });
    r.on<{ vehicle: PieceId; result: string }>({
      id: 'asl.hdm.startReliability',
      event: 'sk3.vehicle.reliability',
      handler(ctx, ev) {
        const ms = moveState(ctx);
        if (ev.payload.result !== 'stall' && ms?.units[0] === ev.payload.vehicle && ms.vehicle?.started) clearStart(ctx, ev.payload.vehicle);
      },
    });

    // ------------------------------------------------------------------ setup attempts (D4.221)
    r.procedure<(c: Ctx) => void>('sk1.scenario.begin', (next) => (ctx) => {
      if (askSetup(ctx)) return;
      next?.(ctx);
    });
    r.action<HdSetupAttemptAction>({
      type: 'hdSetup.attempt',
      decisionKinds: [HD_SETUP_DECISION],
      legal: (env, d: Decision) => hdSetupCandidates(env, d.owner).map((p) => ({ type: 'hdSetup.attempt' as const, vehicle: p.id })),
      validate: (env, a, d: Decision) => (hdSetupCandidates(env, d.owner).some((p) => p.id === a.vehicle) ? null : 'Only a vehicle of yours set up in a hill Crest-Line hex, once (ASLRB D4.22, D4.221)'),
      resolve(ctx, a) {
        ctx.emit(SETUP_EVENT, { tried: a.vehicle });
        attempt(ctx, pieceOf(ctx, a.vehicle), true);
      },
    });
    r.action<HdSetupDoneAction>({
      type: 'hdSetup.done',
      decisionKinds: [HD_SETUP_DECISION],
      legal: () => [{ type: 'hdSetup.done' }],
      validate: () => null,
      resolve(ctx, _a, d: Decision) {
        ctx.emit(SETUP_EVENT, { done: d.owner });
        ctx.popDecision(d.id);
        if (ctx.state.decisions.length) return;
        if (askSetup(ctx)) return;
        ctx.proc<(c: Ctx) => void>('sk1.scenario.begin')(ctx);
      },
    });
    r.autoResolver({ id: 'asl.hdm.setup.timeout', decisionKind: HD_SETUP_DECISION, resolve: (_env, _d, reason) => (reason === 'timeout' ? { type: 'hdSetup.done' } : null) });
  },
};

/** The vehicle a weapon piece belongs to (itself for its MA). */
function holderVehicle(env: QueryEnv, weapon: PieceId): PieceId | undefined {
  const w = env.state.pieces[weapon];
  if (!w) return undefined;
  return w.loc.kind === 'held' ? w.loc.by : w.id;
}
