import { cubeNeighbors, type Ctx, type Cube, type HexId, type Piece, type PieceId, type QueryEnv, type RuleModule } from '@asl/engine';
import { hexPixel } from '../common/map';
import { cornerPoint, mod6 } from '../common/hexCorners';
import { hexOfLoc, locOf, type LocId } from '../common/location';
import { personnelAt, statics, vehiclesAt } from '../common/pieces';
import { moveState } from '../sk1/movement';
import { setTags } from '../sk1/status';
import { directorsOf, partLoc, type FireAttackCtx, type FireLosDecl } from '../sk1/fire';
import type { LosPoint, LosTrace } from '../sk1/terrain';
import { caChangeDrm, inCoveredArc, SPINES } from '../sk2/arc';
import { acquisitionOf } from '../sk2/status';
import type { ShotCtx } from '../sk2/ordnance';
import { isWreck, tcaOf, vehicle } from '../sk3/status';
import type { Facing } from '../sk3/facing';
import { turretDrm, vehicleMgOf } from '../sk3/vehicleMg';
import { VBM, vbmOf, vbmRear, type VbmPos } from './vbm';
import { prcIntoObstacle } from './bypass';

/*
 * Fire to and from a vehicle in Bypass (ASLRB D2.32-D2.37, C5.5, C6.15, D9.4), full ASL only.
 *
 * - D2.32, D2.37: all fire to and from it is traced to its CAFP, not the hex centre (also in Reverse, Q&A to D2.32); the
 *   obstacle of its own hex may block that LOS before the CAFP (`los.trace` with `fromAt`/`toAt` at the vertex). A wall
 *   hexside of its own hex does not block (the map's hexside rule). Fire on a Location holding it and other units: the
 *   LOS to the CAFP for it and its riders, to the centre for the rest (A7.308 EXC: out of the firer's LOS it is not
 *   affected); both in Bypass of one hex, the LOS is between the CAFPs (C5.5).
 * - D2.32 Bypass VCA: the hex ahead of the CAFP, the two hexrows converging on it and all between (a Covered Arc from that
 *   hex pointing on along the hexside). It doubles as the front Target Facing; the rear Target Facing is the same from the
 *   hex behind the other end of the hexside; the rest, the two hexes it straddles among them, is side. The Target Facing
 *   of a hit is by the firer's hex (C.5B: a firer at a CAFP fires from its hex, C.5C); a turret hit by where the TCA
 *   points (Q&A to D2.32 & D3.2).
 * - D2.321 Bypass TCA: four points, front, rear and the two sides, each covering its Target Facing. A turret hexspine maps
 *   to a point (the hull's own, its opposite, the two on either hand). Case A counts Target Facings moved, plus one to or
 *   through a side (`arc.change`), and firing within a side TCA pays one facing's Case A even without a change, except at
 *   a target the weapon has acquired (the EX), or for a CMG/IFE/Canister at the same Known target in the same Target Facing
 *   as last fired on (the EXC, `VBM_LAST_FIRED`). Not doubled in woods/building: it is in the Open Ground part (D2.38).
 * - D2.35: bow-mounted weapons fire only within the Bypass VCA (the front Target Facing: the hull spine's arc).
 * - C5.5: Case E is not doubled for a firer in Bypass. C6.15: continuity is traced to and from each CAFP of a VBM path
 *   (`move.trailPoint`, `vehicle.losPoint`). D9.4: a vehicle or wreck in Bypass hinders only a LOS that touches its
 *   hexside.
 */

/** The point a vehicle in Bypass is fired on and fires from (its CAFP), or null for a vehicle not in Bypass. */
/**
 * D2.36, D6.5: PRC that unload, Abandon, Survive or Bail Out of a vehicle in Bypass during their MPh are in the terrain of
 * its CAFP for the Defensive First Fire at that expenditure, and fire at them is traced to the CAFP; "immediately after all
 * such First Fire is resolved" they are in the obstacle. The tag holds the vehicle and the move it was placed in (`vbmPrc`:
 * "vehicle|key"); the next change of the move (an MP or MF spent, another unit starting, the MPh ending) clears it.
 */
export const VBM_PRC = 'vbmPrc';
/** The First Fire at the CAFP over, PRC unit `id` is in the obstacle: what hides there is found (A12.151, D6.5). */
function intoObstacle(ctx: Ctx, id: PieceId) {
  setTags(ctx, id, { [VBM_PRC]: null });
  const p = ctx.state.pieces[id];
  if (p?.loc.kind === 'hex' && !p.loc.level) prcIntoObstacle(ctx, p.loc.hex);
}
const prcVehicle = (p: Piece | undefined): PieceId | null => (typeof p?.tags[VBM_PRC] === 'string' ? (p.tags[VBM_PRC] as string).split('|')[0]! : null);
const moveKey = (env: QueryEnv): string => {
  const ms = moveState(env);
  if (!ms) return '';
  return `${ms.units.join(',')}/${ms.stopped?.join(',') ?? ''}/${Object.values(ms.spent).reduce((a, b) => a + b, 0)}/${ms.trail?.length ?? 0}`;
};

export function vbmLosPoint(env: QueryEnv, p: Piece | undefined): LosPoint | null {
  // D2.36: Infantry embarking (the boarding stack, `move.board`) are fired on at the CAFP too.
  const ms = p ? moveState(env) : null;
  const prc = prcVehicle(p) ?? (ms?.board && ms.units.includes(p!.id) ? ms.board : null);
  const carrier = prc ? env.state.pieces[prc] : p?.loc.kind === 'aboard' ? env.state.pieces[p.loc.by] : p;
  if (prc && carrier && p?.loc.kind === 'hex' && (carrier.loc.kind !== 'hex' || carrier.loc.hex !== p.loc.hex)) return null;
  const pos = vbmOf(env.state, carrier);
  return pos ? { vertex: pos.cafp } : null;
}

// ------------------------------------------------------------------------------------------------ geometry

const sub = (a: { x: number; y: number }, b: { x: number; y: number }) => ({ x: a.x - b.x, y: a.y - b.y });
const cross = (a: { x: number; y: number }, b: { x: number; y: number }) => a.x * b.y - a.y * b.x;
const dot = (a: { x: number; y: number }, b: { x: number; y: number }) => a.x * b.x + a.y * b.y;

interface BypassGeometry {
  pos: VbmPos;
  /** The hex ahead of the CAFP (the first hex of the front Target Facing) and the hex behind the rear vertex. */
  ahead: Cube;
  behind: Cube;
  /** The Covered Arc hexspine pointing on along the hexside past the CAFP. */
  spine: number;
  cafp: { x: number; y: number };
  dir: { x: number; y: number };
  /** The sign of `cross(dir, ·)` on the side of hexspines `spine + 1`, `spine + 2`. */
  plus: number;
}

export type BypassPoint = 'front' | 'side+' | 'rear' | 'side-';
const POINTS: BypassPoint[] = ['front', 'side+', 'rear', 'side-'];

export function bypassGeometry(env: QueryEnv, pos: VbmPos): BypassGeometry | null {
  const h = statics(env).map.hex(pos.hex);
  if (!h) return null;
  const c = h.cube;
  const cafp = cornerPoint(c, pos.cafp);
  const rear = cornerPoint(c, vbmRear(pos));
  const dir = sub(cafp, rear);
  const len = Math.hypot(dir.x, dir.y) || 1;
  const n = cubeNeighbors(c);
  const nearest = (pt: { x: number; y: number }) => n.reduce((a, b) => (Math.hypot(...Object.values(sub(hexPixel(b), pt))) < Math.hypot(...Object.values(sub(hexPixel(a), pt))) ? b : a));
  const ahead = nearest({ x: cafp.x + dir.x, y: cafp.y + dir.y });
  const behind = nearest({ x: rear.x - dir.x, y: rear.y - dir.y });
  const spineVec = (k: number) => sub({ x: hexPixel(n[mod6(k)]!).x + hexPixel(n[mod6(k + 1)]!).x, y: hexPixel(n[mod6(k)]!).y + hexPixel(n[mod6(k + 1)]!).y }, { x: 2 * hexPixel(c).x, y: 2 * hexPixel(c).y });
  let spine = 0;
  for (let k = 1; k < SPINES; k++) if (dot(spineVec(k), dir) > dot(spineVec(spine), dir)) spine = k;
  return { pos, ahead, behind, spine, cafp, dir: { x: dir.x / len, y: dir.y / len }, plus: Math.sign(cross(dir, spineVec(spine + 1))) };
}

/** The Bypass Target Facing a hex lies in (D2.32): the front, the rear, or a side (with the side's hand). */
export function bypassArea(g: BypassGeometry, hex: Cube): BypassPoint {
  if (inCoveredArc(g.ahead, g.spine, hex)) return 'front';
  if (inCoveredArc(g.behind, mod6(g.spine + 3), hex)) return 'rear';
  return Math.sign(cross(g.dir, sub(hexPixel(hex), g.cafp))) === g.plus ? 'side+' : 'side-';
}

/** The Bypass TCA point a hexspine of a vehicle in Bypass stands for (D2.321). */
export const bypassPoint = (g: BypassGeometry, spine: number): BypassPoint => {
  const d = mod6(spine - g.spine);
  return d === 0 ? 'front' : d === 3 ? 'rear' : d <= 2 ? 'side+' : 'side-';
};
const facingsBetween = (a: BypassPoint, b: BypassPoint) => {
  const d = Math.abs(POINTS.indexOf(a) - POINTS.indexOf(b));
  return Math.min(d, 4 - d);
};
const isSide = (p: BypassPoint) => p === 'side+' || p === 'side-';
/** Case A of a Bypass TCA change (D2.321): Target Facings moved, and one more to or through a side Target Facing. */
export const bypassChange = (from: BypassPoint, to: BypassPoint): number => {
  const n = facingsBetween(from, to);
  return n === 0 ? 0 : n + (isSide(to) || n === 2 ? 1 : 0);
};

/** The vehicle in Bypass a weapon belongs to (the vehicle itself, or one holding it), with its geometry. */
function bypassOwner(env: QueryEnv, id: PieceId): { v: Piece; g: BypassGeometry } | null {
  const p = env.state.pieces[id];
  const v = p?.loc.kind === 'held' ? env.state.pieces[p.loc.by] : p;
  if (!v || !vehicle(env, v)) return null;
  const pos = vbmOf(env.state, v);
  const g = pos ? bypassGeometry(env, pos) : null;
  return g ? { v, g } : null;
}

const cubeOf = (env: QueryEnv, hex: HexId): Cube | undefined => {
  const map = statics(env).map;
  return (map.hex(hex) ?? map.offboardHex?.(hex))?.cube;
};

/** The Target Facing a hit on `v` in Bypass from `from` strikes (D2.32; Q&A to D2.32 & D3.2). */
export function bypassHitFacing(env: QueryEnv, v: Piece, from: HexId, location: 'hull' | 'turret'): Facing | null {
  const pos = vbmOf(env.state, v);
  const g = pos ? bypassGeometry(env, pos) : null;
  const at = cubeOf(env, from);
  if (!g || !at) return null;
  const area = bypassArea(g, at);
  if (location === 'hull' || vehicle(env, v)?.turret === 'NT') return isSide(area) ? 'side' : area === 'front' ? 'front' : 'rear';
  const t = bypassPoint(g, tcaOf(env, v));
  const d = facingsBetween(area, t);
  return d === 0 ? 'front' : d === 2 ? 'rear' : 'side';
}

// ------------------------------------------------------------------------------------------------ LOS

const NONE: LosTrace = { clear: true, hindrance: 0, parts: [] };
const trace = (env: QueryEnv, from: LocId, to: LocId, fromAt: LosPoint | null, toAt: LosPoint | null): LosTrace =>
  env.query('los.trace', { from, to, ...(fromAt ? { fromAt } : {}), ...(toAt ? { toAt } : {}) }, NONE);
/** LOS from every firing point to `toAt`: clear only when all are, with the worst Hindrance. */
function traceAll(env: QueryEnv, from: LocId, to: LocId, fromPts: (LosPoint | null)[], toAt: LosPoint | null): LosTrace {
  let worst: LosTrace | null = null;
  for (const f of fromPts) {
    const t = trace(env, from, to, f, toAt);
    if (!t.clear) return t;
    if (!worst || t.hindrance > worst.hindrance) worst = t;
  }
  return worst ?? NONE;
}
const same = (a: LosPoint | null, b: LosPoint | null) => (a?.vertex ?? -1) === (b?.vertex ?? -1);

/** The vehicles in Bypass in Location `loc` of other sides than `sides` (all when `sides` is empty), wrecks aside. */
function bypassVehiclesAt(env: QueryEnv, loc: LocId, sides: Set<string>): Piece[] {
  return vehiclesAt(env, loc).filter((v) => !isWreck(v) && !sides.has(v.side) && !!vbmOf(env.state, v));
}

/** The firing points at `from` of a declaration's units and SW (their vehicles' CAFPs), null for the centre. */
function firingPoints(env: QueryEnv, from: LocId, decl: FireLosDecl): (LosPoint | null)[] {
  const out: (LosPoint | null)[] = [];
  for (const id of [...(decl.units ?? []), ...(decl.sw ?? [])]) {
    const p = env.state.pieces[id];
    if (!p) continue;
    const firer = p.loc.kind === 'held' ? env.state.pieces[p.loc.by] : p;
    if (!firer || locOf(env.state, firer) !== from) continue;
    const pt = vbmLosPoint(env, firer);
    if (!out.some((x) => same(x, pt))) out.push(pt);
  }
  return out.length ? out : [null];
}

const sidesAt = (env: QueryEnv, loc: LocId, decl: FireLosDecl): Set<string> => {
  const own = [...(decl.units ?? []), ...(decl.sw ?? [])].map((id) => env.state.pieces[id]?.side).filter((s): s is string => !!s);
  if (own.length) return new Set(own);
  return new Set([...personnelAt(env, loc), ...vehiclesAt(env, loc)].map((p) => p.side));
};

/** Whether the target `t` of an attack rides or is a vehicle in Bypass: its CAFP, else null. */
const targetPoint = (env: QueryEnv, t: PieceId): LosPoint | null => vbmLosPoint(env, env.state.pieces[t]);

/**
 * D2.321 EXC: the last IFT attack of a turret CMG, or of the vehicle's own IFE or Canister, while in Bypass:
 * "vbm|point|target|units" (its Bypass position, Bypass TCA point, target Location and the enemy units there). A lasting
 * tag of the weapon (the vehicle for IFE/Canister): stale once the vehicle has moved or turned, as it then matches nothing.
 */
export const VBM_LAST_FIRED = 'vbmLastFired';

/** The vehicle in Bypass whose turret weapon `id` is (its CMG, or the vehicle itself for IFE/Canister), or null. */
function turretWeaponInBypass(env: QueryEnv, id: PieceId): { v: Piece; g: BypassGeometry } | null {
  const mg = vehicleMgOf(env, id);
  const p = env.state.pieces[id];
  const vid = mg ? (mg.kind === 'cmg' ? mg.vehicle : null) : p && vehicle(env, p) ? id : null;
  const o = vid ? bypassOwner(env, vid) : null;
  return o && vehicle(env, o.v)?.turret !== 'NT' ? o : null;
}

/** Whether `weapon` last fired, from where the vehicle is now in Bypass and through the same TCA point, on these targets. */
function sameLastTarget(env: QueryEnv, weapon: PieceId, v: Piece, point: BypassPoint, target: LocId, targets: PieceId[]): boolean {
  const rec = env.state.pieces[weapon]?.tags[VBM_LAST_FIRED];
  if (typeof rec !== 'string' || !targets.length) return false;
  const [pos, pt, loc, units] = rec.split('|');
  if (pos !== String(v.tags[VBM]) || pt !== String(point) || loc !== target) return false;
  const was = new Set((units ?? '').split(',').filter(Boolean));
  return targets.every((t) => was.has(t));
}

// ------------------------------------------------------------------------------------------------ D9.4

/** Whether segment ab touches segment pq. */
function touches(a: { x: number; y: number }, b: { x: number; y: number }, p: { x: number; y: number }, q: { x: number; y: number }): boolean {
  const eps = 0.5;
  const d1 = cross(sub(b, a), sub(p, a));
  const d2 = cross(sub(b, a), sub(q, a));
  const d3 = cross(sub(q, p), sub(a, p));
  const d4 = cross(sub(q, p), sub(b, p));
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const lpq = Math.hypot(q.x - p.x, q.y - p.y) || 1;
  return (d1 / len) * (d2 / len) <= eps && (d3 / lpq) * (d4 / lpq) <= eps;
}

// ------------------------------------------------------------------------------------------------ module

export const aslVbmFireModule: RuleModule = {
  id: 'asl.vbmFire',
  ref: 'ASLRB D2.32-D2.37, C5.5, C6.15, D3.2, D6.5, D9.4',
  summary: 'Fire to and from a vehicle in Bypass: traced to its CAFP, the Bypass VCA and Target Facings, the four-point Bypass TCA and its Case A; its PRC leaving or boarding it at the CAFP.',
  requires: ['asl.vbm', 'asl.los'],
  install(r) {
    r.contribute({ id: 'asl.vbm.losPoint', query: 'vehicle.losPoint', ref: 'ASLRB D2.32', apply: (v, { vehicle: id }, env) => v ?? vbmLosPoint(env, env.state.pieces[id]) });
    r.contribute({
      id: 'asl.vbm.trailPoint',
      query: 'move.trailPoint',
      ref: 'ASLRB C6.15',
      apply(v, { unit, hex }, env) {
        if (v !== null) return v;
        const pos = vbmOf(env.state, env.state.pieces[unit]);
        return pos && pos.hex === hex ? pos.cafp : null;
      },
    });

    // ---------------------------------------------------------------- D2.32, D2.37: LOS to and from the CAFP
    r.contribute({
      id: 'asl.vbm.fire-los',
      query: 'fire.los',
      layer: 300,
      ref: 'ASLRB D2.32, D2.37, C5.5',
      apply(v, { from, decl }, env) {
        if (decl.snap || decl.at?.[hexOfLoc(from)]) return v;
        const fromPts = firingPoints(env, from, decl);
        const enemy = bypassVehiclesAt(env, decl.target, sidesAt(env, from, decl));
        const prc = personnelAt(env, decl.target).filter((p) => !sidesAt(env, from, decl).has(p.side) && p.loc.kind === 'hex' && targetPoint(env, p.id));
        const toPts = [...enemy, ...prc].map((x) => vbmLosPoint(env, x)!).filter((pt, i, a) => a.findIndex((y) => same(y, pt)) === i);
        if (!toPts.length && fromPts.every((p) => p === null)) return v;
        // Units of the target Location not in Bypass are seen at the centre (and the vehicle's at its CAFP, `targetsSeen`).
        const others = [...personnelAt(env, decl.target), ...vehiclesAt(env, decl.target)].some((p) => !enemy.includes(p) && !targetPoint(env, p.id) && !sidesAt(env, from, decl).has(p.side));
        const options: (LosPoint | null)[] = toPts.length && !others ? toPts : [null, ...toPts];
        let first: LosTrace | null = null;
        for (const to of options) {
          const t = to === null && fromPts.every((p) => p === null) ? v : traceAll(env, from, decl.target, fromPts, to);
          if (t.clear) return t;
          first ??= t;
        }
        return first ?? v;
      },
    });
    // A7.308 EXC: a vehicle in Bypass out of the firer's LOS (its CAFP) is not affected, nor its riders; the rest of the
    // Location only by a firer seeing the centre.
    // D6.65: "The leader cannot direct fire to a target out of his LOS even if the target is in LOS of other units in the
    // hex—a situation that can occur when the leader's halftrack is in Bypass (because his LOS must be traced from the
    // vehicle's CAFP and can be blocked by the obstacle in its own hex)."
    r.contribute({
      id: 'asl.vbm.director-los',
      query: 'fire.illegal',
      ref: 'ASLRB D6.65, D2.32',
      apply(v, { decl }, env) {
        if (v || decl.at !== undefined) return v;
        for (const id of directorsOf(decl)) {
          const l = env.state.pieces[id];
          const at = l?.loc.kind === 'aboard' ? vbmLosPoint(env, l) : null;
          const from = l ? locOf(env.state, l) : null;
          if (at && from && !trace(env, from, decl.target, at, null).clear) return `${id} may not direct: the target is out of his LOS from his vehicle's CAFP in Bypass (ASLRB D6.65)`;
        }
        return v;
      },
    });
    r.contribute({
      id: 'asl.vbm.targets-seen',
      query: 'fire.targetsSeen',
      ref: 'ASLRB A7.308, D2.32',
      apply(v, { attack }, env) {
        if (attack.residual || attack.ordnance?.indirect || attack.snap) return v;
        if (!v.some((t) => targetPoint(env, t)) || attack.parts.length === 0) return v;
        const sees = (to: LosPoint | null) =>
          attack.parts.some((part) => {
            const from = partLoc(env, part);
            return trace(env, from, attack.target, vbmLosPoint(env, env.state.pieces[part.firer]), to).clear;
          });
        const cache = new Map<number, boolean>();
        return v.filter((t) => {
          const pt = targetPoint(env, t);
          const k = pt?.vertex ?? -1;
          if (!cache.has(k)) cache.set(k, sees(pt));
          return cache.get(k)!;
        });
      },
    });
    r.contribute({
      id: 'asl.vbm.ordnance-los',
      query: 'ordnance.los',
      layer: 300,
      ref: 'ASLRB D2.32, D2.37, C5.5',
      apply(v, { from, shot }, env) {
        if (shot.at !== undefined) return v;
        const g = env.state.pieces[shot.weapon];
        const firer = g?.loc.kind === 'held' ? env.state.pieces[g.loc.by] : g;
        const fromAt = firer && locOf(env.state, firer) === from ? vbmLosPoint(env, firer) : null;
        let toAt: LosPoint | null = null;
        if (shot.targetType === 'VTT') {
          const t = shot.targetUnit !== undefined ? env.state.pieces[shot.targetUnit] : undefined;
          const vs = t ? [t] : vehiclesAt(env, shot.target).filter((x) => !isWreck(x) && x.side !== firer?.side);
          if (vs.length && vs.every((x) => vbmOf(env.state, x))) toAt = vbmLosPoint(env, vs[0]);
        }
        if (!fromAt && !toAt) return v;
        return trace(env, from, shot.target, fromAt, toAt);
      },
    });

    // ---------------------------------------------------------------- D9.4: Bypass Hindrance
    // ---------------------------------------------------------------- D2.36, D6.5: PRC leaving a vehicle in Bypass
    r.on<{ vehicle: PieceId; units: PieceId[] }>({
      id: 'asl.vbm.prc-out',
      event: 'asl.passengers.unloaded',
      handler(ctx, ev) {
        const v = ctx.state.pieces[ev.payload.vehicle];
        if (!vbmOf(ctx.state, v) || ctx.state.phase !== 'MPh') return;
        for (const u of ev.payload.units) setTags(ctx, u, { [VBM_PRC]: `${v!.id}|` });
      },
    });
    // D6.24 "See 6.5 for Bailing Out while in Bypass": Riders Bailing Out of a vehicle in Bypass likewise.
    r.on<{ vehicle: PieceId; units: PieceId[] }>({
      id: 'asl.vbm.bail-out',
      event: 'asl.riders.bailOut',
      handler(ctx, ev) {
        const v = ctx.state.pieces[ev.payload.vehicle];
        if (!vbmOf(ctx.state, v) || ctx.state.phase !== 'MPh') return;
        for (const u of ev.payload.units) setTags(ctx, u, { [VBM_PRC]: `${v!.id}|` });
      },
    });
    // A crew Abandoning it in its MPh (D5.41) likewise.
    r.on<{ vehicle: PieceId; crew: PieceId }>({
      id: 'asl.vbm.crew-out',
      event: 'asl.vehicle.abandon',
      handler(ctx, ev) {
        const v = ctx.state.pieces[ev.payload.vehicle];
        if (!vbmOf(ctx.state, v) || ctx.state.phase !== 'MPh' || !ctx.state.pieces[ev.payload.crew]) return;
        setTags(ctx, ev.payload.crew, { [VBM_PRC]: `${v!.id}|` });
      },
    });
    // The key is the move as it stands once the unloading MP are spent; any later change ends the First Fire chance.
    r.on<{ state: unknown }>({
      id: 'asl.vbm.prc-in',
      event: 'sk1.move.state',
      handler(ctx) {
        const key = moveKey(ctx);
        for (const p of Object.values(ctx.state.pieces)) {
          const t = p.tags[VBM_PRC];
          if (typeof t !== 'string') continue;
          const [vid, was] = t.split('|');
          if (was === '' && key) setTags(ctx, p.id, { [VBM_PRC]: `${vid}|${key}` });
          else if (was !== key) intoObstacle(ctx, p.id);
        }
      },
    });
    r.on({
      id: 'asl.vbm.prc-phase',
      event: 'turn.phaseEnded',
      handler(ctx) {
        for (const p of Object.values(ctx.state.pieces)) if (p.tags[VBM_PRC] !== undefined) intoObstacle(ctx, p.id);
      },
    });
    // Their TEM is the CAFP's terrain (the hex across the Bypassed hexside), not the obstacle's; FFMO only from an unarmored
    // conveyance there in Open Ground (D6.5).
    const prcTerrain = (env: QueryEnv, attack: FireAttackCtx, unit: PieceId): HexId | null => {
      const p = env.state.pieces[unit];
      const vid = prcVehicle(p);
      if (!vid || !attack.moving || attack.residual || p?.loc.kind !== 'hex' || p.loc.hex !== attack.target || !targetPoint(env, unit)) return null;
      const pos = vbmOf(env.state, env.state.pieces[vid]);
      const h = pos && statics(env).map.hex(pos.hex);
      if (!pos || !h) return null;
      const c = cubeNeighbors(h.cube)[mod6(pos.side + 2)]!;
      return statics(env).map.neighbors(pos.hex).find((n) => { const x = statics(env).map.hex(n)?.cube; return !!x && x.q === c.q && x.r === c.r; }) ?? null;
    };
    r.contribute({
      id: 'asl.vbm.prc-tem',
      query: 'fire.unitDrm',
      ref: 'ASLRB D2.36, D6.5',
      label: 'at the CAFP: its terrain\'s TEM (ASLRB D6.5)',
      when: ({ attack, unit }, env) => prcTerrain(env, attack, unit) !== null,
      apply(v, { attack, unit }, env) {
        const across = prcTerrain(env, attack, unit)!;
        const delta = env.query('hex.tem', { hex: across }, 0) - env.query('hex.tem', { hex: attack.target }, 0);
        const vid = prcVehicle(env.state.pieces[unit])!;
        const ffmo = !!env.state.pieces[vid] && !!vehicle(env, env.state.pieces[vid]!)?.unarmored && env.query('hex.openGround', { hex: across }, false) && !attack.moving?.noFfnamFfmo;
        return v + delta - (ffmo ? 1 : 0);
      },
    });

    r.contribute({
      id: 'asl.vbm.hinders',
      query: 'vehicle.hindersLos',
      ref: 'ASLRB D9.4',
      apply(v, { vehicle: id, los }, env) {
        if (!v) return v;
        const pos = vbmOf(env.state, env.state.pieces[id]);
        if (!pos) return v;
        const map = statics(env).map;
        const end = (loc: LocId, at?: LosPoint) => {
          const h = map.hex(hexOfLoc(loc));
          if (!h) return null;
          return at?.vertex !== undefined ? cornerPoint(h.cube, at.vertex) : hexPixel(h.cube);
        };
        const a = end(los.from, los.fromAt);
        const b = end(los.to, los.toAt);
        const c = map.hex(pos.hex)!.cube;
        if (!a || !b) return v;
        return touches(a, b, cornerPoint(c, pos.side), cornerPoint(c, pos.side + 1));
      },
    });

    // ---------------------------------------------------------------- D2.32: Target Facing by the firer's hex
    r.contribute({
      id: 'asl.vbm.hit-facing',
      query: 'vehicle.hitFacing',
      ref: 'ASLRB D2.32, D3.2',
      apply: (v, { vehicle: id, from, location }, env) => {
        const p = env.state.pieces[id];
        return (p && bypassHitFacing(env, p, from, location)) ?? v;
      },
    });

    // ---------------------------------------------------------------- D2.32, D2.321, D2.35: the Bypass arcs
    r.contribute({
      id: 'asl.vbm.arc',
      query: 'arc.covers',
      ref: 'ASLRB D2.32, D2.321, D2.35, C.5B',
      apply(v, { piece, spine, target }, env) {
        const o = bypassOwner(env, piece);
        const at = o ? cubeOf(env, target) : undefined;
        if (!o || !at) return v;
        const area = bypassArea(o.g, at);
        const point = bypassPoint(o.g, spine);
        return area === point;
      },
    });
    r.contribute({
      id: 'asl.vbm.arc-change',
      query: 'arc.change',
      ref: 'ASLRB D2.321',
      apply(v, { piece, from, to }, env) {
        const o = bypassOwner(env, piece);
        return o ? bypassChange(bypassPoint(o.g, from), bypassPoint(o.g, to)) : v;
      },
    });
    // D2.321: within a side TCA Case A applies though the TCA does not change, but at an acquired target (the EX).
    const sideTcaDrm = (sc: ShotCtx, env: QueryEnv): number => {
      if (sc.spines > 0 || sc.mode === 'bounding') return 0;
      const o = bypassOwner(env, sc.weapon);
      if (!o || sc.def.mount === 'NT' || !sc.def.vehicle) return 0;
      if (!isSide(bypassPoint(o.g, sc.shot.ca ?? tcaOf(env, o.v)))) return 0;
      if (acquisitionOf(env.state.pieces[sc.weapon]!)?.hex === hexOfLoc(sc.target)) return 0;
      return caChangeDrm(sc.def.mount, 1);
    };
    // The same on the IFT for the turret's CMG and the MA's IFE or Canister, but "in the case of a CMG/IFE/Canister, vs the
    // same Known target in the same Target Facing as last fired on" (D2.321 EXC): `VBM_LAST_FIRED` records that.
    const sideTcaIft = (attack: FireAttackCtx, env: QueryEnv): number => {
      if (attack.mode === 'bounding' || attack.tca !== undefined || attack.vca !== undefined || (attack.caChange && attack.caChange.spines > 0)) return 0;
      for (const part of attack.parts) {
        const o = turretWeaponInBypass(env, part.piece);
        if (!o) continue;
        const point = bypassPoint(o.g, tcaOf(env, o.v));
        if (!isSide(point)) continue;
        if (sameLastTarget(env, part.piece, o.v, point, attack.target, attack.targets)) continue;
        return turretDrm(env, o.v, 1);
      }
      return 0;
    };
    // Recorded as a CMG, IFE or Canister of a vehicle in Bypass fires on the IFT: its Bypass position, TCA point, target
    // Location and the enemy units there.
    r.on<{ attack: { target: LocId; parts: PieceId[] } }>({
      id: 'asl.vbm.last-fired',
      event: 'sk1.fire.attack',
      handler(ctx, ev) {
        const { target, parts } = ev.payload.attack;
        for (const id of parts) {
          const o = turretWeaponInBypass(ctx, id);
          if (!o) continue;
          const point = bypassPoint(o.g, tcaOf(ctx, o.v));
          const units = [...personnelAt(ctx, target), ...vehiclesAt(ctx, target)].filter((u) => u.side !== o.v.side).map((u) => u.id).sort();
          const rec = `${o.v.tags[VBM]}|${point}|${target}|${units.join(',')}`;
          if (ctx.state.pieces[id]?.tags[VBM_LAST_FIRED] !== rec) setTags(ctx, id, { [VBM_LAST_FIRED]: rec });
        }
      },
    });
    r.contribute({
      id: 'asl.vbm.ift.side-tca',
      query: 'fire.drm',
      ref: 'ASLRB D2.321',
      label: ({ attack }, env) => `+${sideTcaIft(attack, env)} Case A: firing within a Bypass side TCA`,
      when: ({ attack }, env) => sideTcaIft(attack, env) > 0,
      apply: (v, { attack }, env) => v + sideTcaIft(attack, env),
    });
    r.contribute({
      id: 'asl.vbm.th.side-tca',
      query: 'ordnance.thDrm',
      ref: 'ASLRB D2.321',
      label: (sc, env) => `+${sideTcaDrm(sc, env)} Case A: firing within a Bypass side TCA`,
      when: (sc, env) => sideTcaDrm(sc, env) > 0,
      apply: (v, sc, env) => v + sideTcaDrm(sc, env),
    });
  },
};

/** For the web and tests: the Bypass Target Facing of each listed hex around `v` (front, rear or side). */
export function bypassFacings(env: QueryEnv, v: Piece, hexes: HexId[]): Record<HexId, BypassPoint> {
  const pos = vbmOf(env.state, v);
  const g = pos ? bypassGeometry(env, pos) : null;
  const out: Record<HexId, BypassPoint> = {};
  if (!g) return out;
  for (const h of hexes) {
    const c = cubeOf(env, h);
    if (c) out[h] = bypassArea(g, c);
  }
  return out;
}

/** The turret hexspine a vehicle in Bypass points at, as a Bypass TCA point (D2.321). */
export function bypassTca(env: QueryEnv, v: Piece): BypassPoint | null {
  const pos = vbmOf(env.state, v);
  const g = pos ? bypassGeometry(env, pos) : null;
  return g ? bypassPoint(g, tcaOf(env, v)) : null;
}
