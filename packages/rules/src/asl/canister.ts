import type { Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, defOf, isPersonnelDef, statics } from '../common/pieces';
import { cornerHexes, cornerPoint } from '../common/hexCorners';
import { hexOfLoc, levelOfLoc, locExists, locId, locOf, locationsOf, parseLoc, type LocId } from '../common/location';
import { hexPixel } from '../common/map';
import type { IftResult } from '../common/statics';
import { FP, fireTargetsAt, iftColumn, type ApplyResultFn, type AttackResolvedFn, type BeforeApplyFn, type FireAttackCtx, type FireMode } from '../sk1/fire';
import { T, drmNotes, inMelee, isPinned, pieceOf } from '../sk1/status';
import { targetHexHindrance, type LosTrace } from '../sk1/terrain';
import { knownEnemyAt } from '../sk1/known';
import { pillboxAt, pillboxLoc } from './fortifications';
import { inPillboxCa } from './pillboxes';
import { isNight } from './night';
import { inCoveredArc } from '../sk2/arc';
import { heightOf } from '../sk2/elevation';
import { OP, shotContext, type CanisterFireInfo, type CanisterFn, type OrdnanceShot, type ShotCtx } from '../sk2/ordnance';
import { coveredArc, isHidden } from '../sk2/status';
import { vehicle } from '../sk3/status';
import { vulnerablePrcOf } from './prc';
import { isConcealed } from '../sk4/status';

/*
 * Canister (ASLRB C8.4–C8.42), full ASL only: the Starter Kit counters carry no Canister.
 * - "A To Hit DR is not required for Canister": the shot (`targetType: 'CAN'`) is fired at "a common vertex and elevation
 *   shared by three hexes which is two hexsides distant (excluding the firing hex)" — the nearest of the three at range 2,
 *   all three in the (new) Covered Arc, so five vertices per CA as the C8.4 EX draws them — or "at any three contiguous
 *   levels of a building hex by firing at the middle level, provided it is two hexes away". The target Location gives the
 *   attack's elevation (Q&A to C8.4: at a board-edge vertex the firer states the level).
 * - "The IFT DR also serves as the Ammo Depletion, armament breakdown, and ROF checks" (`sk2/ordnance.ts` fireCanister).
 * - FP by Gun size (C8.4 table and the Canister FP chart: 37mm 12, 57mm 16, 75mm 20, 105mm 24; a size between rows takes the
 *   row at or below it), "halved as Area Fire (or quartered if both Motion and Bounding Fire penalties apply)" for Bounding
 *   (First) Fire, a firer in Motion/Non-Stopped, Infantry that moved to and manned the Gun in the MPh firing it in the AFPh,
 *   Intensive Fire, and HIP/"?" targets; a pinned manning unit fires it halved (A7.81). Each halving is cumulative (A7.23).
 * - It "affects all occupants of all hexes per A7.4 at that elevation (and in the firer's LOS) although LOS Hindrances and the
 *   individual TEM of each Location may vary the results": each Location is attacked on the one IFT DR with its own LOS,
 *   Hindrance and TEM (Q&A [An97]), plus the CA change; no leadership DRM. "Ineffective vs armored targets (but not their
 *   Vulnerable PRC)": Personnel, unarmored vehicles and a CE vehicle's crew. Defensive First Fire affects only the moving
 *   units (Q&A to A8.1 & C8.4). An obstacle "in the first hex of the cluster" blocks the LOS to the Locations beyond it.
 * - C8.41: "no effect on units in the firer's hex, but if firing at a same-level target, it attacks units in the hex adjacent
 *   to the firer along the LOS as Area Fire with no doubling for PBF. If the LOS in the adjacent hex is traced exactly along
 *   a hexside, the fire affects both adjacent hexes but is quartered instead of halved."
 * - C8.42: no rubble, no Fire, no Wire cleared (the attack is `by: 'other'`); a KIA destroys SW as a HE KIA would (the
 *   engine has no HE-only SW rule, so nothing differs).
 * - It is no Fire Group with anything (A7.5), makes no Snap Shot (A8.15) and never cowers (A7.9): it is resolved apart from
 *   the fire procedure. No Residual FP (A8.25), and the Gun's acquisition is lost (C6.5).
 * - The other two Locations of the vertex out of LOS by NVR alone are attacked halved when the firer sees a Known enemy unit
 *   in one of them (`canisterSight`); a pillbox Location is attacked only from its CA, halved (B30.112, B30.113).
 * Not here: the SMOKE/LV half of that out-of-LOS rule (the engine's SMOKE never blocks a LOS; no LV); the PTO +3 Depletion of
 * U.S. Note C (no full ASL PTO scenario yet).
 */

/** The Canister FP chart (ASLRB C8.4), by Gun size. */
const CANISTER_FP: readonly (readonly [number, number])[] = [
  [105, 24],
  [75, 20],
  [57, 16],
  [37, 12],
];
/** A Gun's Canister FP (ASLRB C8.4): the chart row at or below its size. */
export const canisterFp = (caliber: number): number => CANISTER_FP.find(([c]) => caliber >= c)?.[1] ?? 12;

/** The Locations a Canister shot aims at, and the vertex (map pixels) or building hex its line runs to. */
export interface CanisterCluster {
  hexes: HexId[];
  locs: LocId[];
  elevation: number;
  aim: { x: number; y: number };
}

/** The Location of `hex` at absolute `elevation` (ground or a building level), if any. */
function locAtHeight(env: QueryEnv, hex: HexId, elevation: number): LocId | undefined {
  return locationsOf(env, hex).find((l) => !parseLoc(l).sub && heightOf(env, l) === elevation);
}

/** The three hexes (or levels) a Canister shot names, or null where it names none. */
export function canisterCluster(env: QueryEnv, shot: OrdnanceShot): CanisterCluster | null {
  const map = statics(env).map;
  const hex = hexOfLoc(shot.target);
  const h = map.hex(hex);
  if (!h || !locExists(env, shot.target)) return null;
  const elevation = heightOf(env, shot.target);
  const corner = shot.canister?.corner;
  if (corner !== undefined) {
    if (!Number.isInteger(corner) || corner < 0 || corner > 5) return null;
    const hexes = [hex, ...cornerHexes(map, hex, corner)];
    const locs = hexes.map((x) => locAtHeight(env, x, elevation)).filter((l): l is LocId => !!l);
    return { hexes, locs, elevation, aim: cornerPoint(h.cube, corner) };
  }
  const level = levelOfLoc(shot.target);
  const locs = [level - 1, level, level + 1].map((l) => locId(hex, l));
  if (level < 1 || parseLoc(shot.target).sub || !locs.every((l) => locExists(env, l))) return null;
  return { hexes: [hex], locs, elevation, aim: hexPixel(h.cube) };
}

/** Why a Canister shot may not go at its vertex (ASLRB C8.4), or null. */
export function canisterIllegal(env: QueryEnv, sc: ShotCtx): string | null {
  const { shot } = sc;
  if (shot.director !== undefined) return 'Canister takes no leadership DRM: no leader directs it (ASLRB C8.4)';
  if (!shot.canister) return 'Canister names the vertex it is fired at (ASLRB C8.4)';
  const cluster = canisterCluster(env, shot);
  const map = statics(env).map;
  if (shot.canister.corner === undefined) {
    if (!cluster || map.distance(sc.hex, hexOfLoc(shot.target)) !== 2) return 'Canister at a building is fired at the middle of three contiguous levels of a building hex two hexes away (ASLRB C8.4)';
    return null;
  }
  if (!cluster) return 'No such vertex';
  const ranges = cluster.hexes.map((x) => map.distance(sc.hex, x));
  if (Math.min(...ranges) !== 2) return 'Canister is fired at a vertex two hexsides away, not counting the firing hex (ASLRB C8.4)';
  const g = pieceOf(env, sc.weapon);
  const ca = shot.ca ?? coveredArc(g);
  const from = map.hex(sc.hex)!.cube;
  if (!sc.def.light && !cluster.hexes.every((x) => inCoveredArc(from, ca, map.hex(x)!.cube))) return shot.ca !== undefined ? 'All three hexes of the vertex must be in the new Covered Arc (ASLRB C8.4)' : 'All three hexes of the vertex must be in the Covered Arc (turn the Gun first; ASLRB C8.4)';
  return null;
}

/**
 * The vertices a weapon may fire Canister at from where it stands, each with the Covered Arc it fires in (its own, or the
 * fewest hexspines away), for the map and the wheel: `why` is the engine's refusal, null when it may fire there.
 */
export function canisterAims(env: QueryEnv, weapon: PieceId, mode: FireMode, side: SideId, moving?: PieceId[], extra: Pick<OrdnanceShot, 'intensive'> = {}): { shot: OrdnanceShot; hexes: HexId[]; why: string | null }[] {
  const g = env.state.pieces[weapon];
  const hex = g ? locOf(env.state, g.loc.kind === 'held' ? pieceOf(env, g.loc.by) : g) : null;
  if (!g || !hex) return [];
  const map = statics(env).map;
  const at = hexOfLoc(hex);
  const from = map.hex(at)?.cube;
  if (!from) return [];
  const out: { shot: OrdnanceShot; hexes: HexId[]; why: string | null }[] = [];
  const seen = new Set<string>();
  const ring = [...map.hexes()].filter((h) => map.distance(at, h.id) === 2).map((h) => h.id).sort();
  const elevation = heightOf(env, hex);
  for (const target of ring) {
    for (let k = 0; k < 6; k++) {
      const hexes = [target, ...cornerHexes(map, target, k)];
      if (Math.min(...hexes.map((x) => map.distance(at, x))) !== 2) continue;
      const key = [...hexes].sort().join('|');
      if (seen.has(key)) continue;
      seen.add(key);
      // The shot names the range-2 hex of the vertex holding a Location at the firer's elevation, else its ground level.
      const name = hexes.filter((x) => map.distance(at, x) === 2).sort().find((x) => locAtHeight(env, x, elevation)) ?? target;
      const loc = locAtHeight(env, name, elevation) ?? name;
      const corner = hexes[0] === name ? k : sameCornerOf(env, target, k, name);
      if (corner === null) continue;
      const base: OrdnanceShot = { weapon, target: loc, targetType: 'CAN', ammo: 'CANISTER', canister: { corner }, ...extra };
      const caNow = coveredArc(g);
      const inArc = (ca: number) => hexes.every((x) => inCoveredArc(from, ca, map.hex(x)!.cube));
      const spins = [0, 1, 5, 2, 4, 3].map((d) => (caNow + d) % 6);
      const ca = inArc(caNow) ? null : (spins.find(inArc) ?? null);
      const shot: OrdnanceShot = ca === null ? base : { ...base, ca };
      out.push({ shot, hexes, why: env.query('ordnance.illegal', { shot, mode, side, ...(moving ? { moving } : {}) }, null) });
    }
  }
  return out;
}

/** The corner of `hex` at the point of corner `k` of `other`. */
function sameCornerOf(env: QueryEnv, other: HexId, k: number, hex: HexId): number | null {
  const map = statics(env).map;
  const p = cornerPoint(map.hex(other)!.cube, k);
  const c = map.hex(hex)!.cube;
  for (let j = 0; j < 6; j++) {
    const q = cornerPoint(c, j);
    if (Math.hypot(p.x - q.x, p.y - q.y) < 2) return j;
  }
  return null;
}

/**
 * C8.41: the hex(es) adjacent to the firer the line to the aim point crosses: one, or two where it runs exactly along their
 * common hexside.
 */
export function canisterAdjacent(env: QueryEnv, firerHex: HexId, aim: { x: number; y: number }): HexId[] {
  const map = statics(env).map;
  const c0 = hexPixel(map.hex(firerHex)!.cube);
  const nbs = map.neighbors(firerHex).map((id) => ({ id, p: hexPixel(map.hex(id)!.cube) }));
  const hit = new Set<HexId>();
  let along = false;
  for (let i = 1; i < 200; i++) {
    const t = i / 200;
    const x = c0.x + (aim.x - c0.x) * t;
    const y = c0.y + (aim.y - c0.y) * t;
    const own = Math.hypot(x - c0.x, y - c0.y);
    const ds = nbs.map((n) => ({ id: n.id, d: Math.hypot(x - n.p.x, y - n.p.y) })).sort((a, b) => a.d - b.d);
    const best = ds[0];
    if (!best || best.d >= own) continue;
    if (ds[1] && Math.abs(ds[1].d - best.d) < 0.75) {
      along = true;
      hit.add(best.id);
      hit.add(ds[1].id);
    } else hit.add(best.id);
  }
  const out = [...hit].sort();
  return along || out.length <= 1 ? out : out.slice(0, 1);
}

/** Units a Canister attack reaches in a Location: Personnel, unarmored vehicles, a CE vehicle's crew and Vulnerable PRC (ASLRB C8.4, A7.4, D.8). */
function canisterTargets(env: QueryEnv, sc: ShotCtx, loc: LocId, moving?: PieceId[]): Piece[] {
  // A7.4: "affecting all those enemy (or Melee) units in the target Location"; a vertex may hold friendly units too.
  const melee = inMelee(env, loc);
  return fireTargetsAt(env, loc, sc.side, false)
    .filter((p) => melee || p.side !== sc.side)
    .filter((p) => {
      if (isPersonnelDef(defOf(env, p))) return true;
      const v = vehicle(env, p);
      if (!v || p.tags['wreck'] === true) return false;
      // Or one carrying Vulnerable PRC (its Riders, D.8 table: a General Collateral Attack, `asl/prc.ts`).
      return !!v.unarmored || env.query('ordnance.ittCrew', { vehicle: p.id, target: loc, from: sc.loc ?? sc.hex }, false) || vulnerablePrcOf(env, p.id).length > 0;
    })
    .filter((p) => !moving || moving.includes(p.id))
    .sort(byId);
}

/** The halvings of a Canister attack's FP that come from the firer (ASLRB C8.4, A7.81), each a log note. */
function firerHalvings(env: QueryEnv, sc: ShotCtx, mode: FireMode): string[] {
  const out: string[] = [];
  const manner = env.state.pieces[sc.firer];
  const motion = env.query('ordnance.thExtra', { sc, dice: [1, 1] as [number, number] }, 0) > 0;
  if (mode === 'bounding') out.push('½ Bounding Fire (ASLRB C8.4)');
  if (motion) out.push('½ firer in Motion/Non-Stopped (ASLRB C8.4)');
  if (mode === 'advancing' && manner && !sc.def.vehicle && manner.tags[T.moved]) out.push('½ manned after moving in the MPh, fired in the AFPh (ASLRB C8.4)');
  if (sc.shot.intensive) out.push('½ Intensive Fire (ASLRB C8.4)');
  if (manner && !sc.def.vehicle && isPinned(manner)) out.push('½ pinned manning unit (ASLRB A7.81)');
  return out;
}

const halve = (fp: number, n: number) => fp / 2 ** n;

interface CanisterPlan {
  loc: LocId;
  /** Halvings of this Location's own (C8.41 adjacent hexes, B30.112 a pillbox). */
  area: number;
  note?: string;
  /** One of the three Locations of the vertex (C8.4), not an adjacent hex (C8.41). */
  cluster?: true;
}

/**
 * The Locations a Canister shot attacks (C8.4, C8.41): the cluster's; a pillbox among them only from within its CA, halved
 * (B30.112; NA through its NCA, B30.113); and at the firer's own elevation the adjacent hex(es) along the line.
 */
function canisterPlans(env: QueryEnv, sc: ShotCtx, cluster: CanisterCluster, adjNote: string): CanisterPlan[] {
  const from = sc.loc ?? sc.hex;
  const plans: CanisterPlan[] = cluster.locs.map((loc) => ({ loc, area: 0, cluster: true }));
  for (const loc of cluster.locs) {
    const pb = pillboxAt(env, hexOfLoc(loc));
    if (!pb?.pillbox || levelOfLoc(loc) !== 0 || !inPillboxCa(env, pb, sc.hex)) continue;
    plans.push({ loc: pillboxLoc(hexOfLoc(loc)), area: 1, note: '½ vs a pillbox through its Covered Arc (ASLRB B30.112)', cluster: true });
  }
  if (cluster.elevation === heightOf(env, from)) {
    const adj = canisterAdjacent(env, sc.hex, cluster.aim);
    for (const hex of adj) {
      const loc = locAtHeight(env, hex, cluster.elevation);
      if (loc) plans.push({ loc, area: adj.length > 1 ? 2 : 1, note: adj.length > 1 ? '¼ adjacent hex along a hexside (ASLRB C8.41)' : adjNote });
    }
  }
  return plans;
}

/**
 * The firer's LOS to a planned Location, or null when the Location is not attacked. C8.4: "If the firer has LOS to both the
 * vertex aiming point and a Known enemy unit in one of the three hexes, then (only) vulnerable units in the other two
 * Locations which are out of LOS due solely to ... NVR are attacked with halved FP" (`note`). The vertex is taken as seen
 * when a Location of it with a Known enemy unit is (the engine's SMOKE never blocks a LOS; there is no LV).
 */
function canisterSight(env: QueryEnv, sc: ShotCtx, cluster: CanisterCluster, plan: CanisterPlan): { los: LosTrace; note?: string } | null {
  const from = sc.loc ?? sc.hex;
  const trace = (to: LocId, ignoreNvr = false) => env.query('los.trace', { from, to, ...(ignoreNvr ? { ignoreNvr } : {}) }, { clear: true, hindrance: 0, parts: [] } as LosTrace);
  const los = trace(plan.loc);
  if (los.clear) return { los };
  if (!plan.cluster || !isNight(env)) return null;
  const dark = trace(plan.loc, true);
  if (!dark.clear) return null;
  const seen = cluster.locs.some((l) => l !== plan.loc && trace(l).clear && knownEnemyAt(env, l, sc.side).length > 0);
  return seen ? { los: dark, note: '½ out of LOS by NVR alone (ASLRB C8.4)' } : null;
}


/** A Canister shot's attacks (`OP.canister`). */
function resolveCanister(ctx: Ctx, sc: ShotCtx, info: CanisterFireInfo, results: Record<PieceId, IftResult>): void {
  const cluster = canisterCluster(ctx, sc.shot);
  if (!cluster) return;
  const { mode } = info;
  const from = sc.loc ?? sc.hex;
  const firerHalves = firerHalvings(ctx, sc, mode);
  const base = canisterFp(sc.def.caliber);
  const plans = canisterPlans(ctx, sc, cluster, '½ adjacent hex, Area Fire (ASLRB C8.41)');
  const total = info.dice[0] + info.dice[1];
  const part = { piece: sc.weapon, firer: sc.firer, kind: 'ordnance' as const, hex: sc.hex, range: 99, dist: sc.range };
  for (const plan of plans) {
    const sight = canisterSight(ctx, sc, cluster, plan);
    if (!sight) continue;
    const { los } = sight;
    if (sight.note) plan.area += 1;
    if (sight.note) plan.note = plan.note ? `${plan.note} · ${sight.note}` : sight.note;
    const units = canisterTargets(ctx, sc, plan.loc, info.moving);
    // DFF reaches only the moving units: a Location without one is not attacked.
    if (info.moving && units.length === 0) continue;
    const th = targetHexHindrance(los, hexOfLoc(plan.loc));
    const attackOf = (targets: PieceId[], vsConcealed: boolean): FireAttackCtx => ({
      mode,
      side: sc.side,
      target: plan.loc,
      parts: [part],
      targets,
      hindrance: los.hindrance,
      ...(th ? { targetHindrance: th } : {}),
      ...(info.movingInfo ? { moving: info.movingInfo } : {}),
      ...(sc.spines > 0 ? { caChange: { weapon: sc.weapon, spines: sc.spines, mount: sc.def.mount } } : {}),
      ...(vsConcealed ? { vsConcealed: true } : {}),
      // The firing vehicle's Armor Leader directing the MA's canister (Q&A to D3.44).
      ...(sc.shot.armorLeader ? { armorLeader: true as const } : {}),
    });
    const notes = [...firerHalves, ...(plan.note ? [plan.note] : [])];
    const halves = firerHalves.length + plan.area;
    const fpFull = halve(base, halves);
    const fpArea = halve(base, halves + 1);
    // Known units at full FP; units beneath a "?" and hidden units as Area Fire, halved again (C8.4 "HIP/'?' units", A12.13).
    // Hidden units are attacked unseen, as a hidden unit is by any fire (A12.13 EX): only what the firer sees is reported.
    const unseen = (p: Piece) => isConcealed(p) || isHidden(p);
    const known = units.filter((p) => !unseen(p)).map((p) => p.id);
    const qs = units.filter((p) => isConcealed(p) && !isHidden(p)).map((p) => p.id);
    const hip = units.filter((p) => isHidden(p)).map((p) => p.id);
    const shownFull = known.length > 0 || qs.length === 0;
    const shownFp = shownFull ? fpFull : fpArea;
    const shownColumn = iftColumn(ctx, shownFp);
    const groups: { targets: PieceId[]; fp: number; vsConcealed: boolean }[] = [
      ...(known.length ? [{ targets: known, fp: fpFull, vsConcealed: false }] : []),
      ...(qs.length || hip.length ? [{ targets: [...qs, ...hip].sort(), fp: fpArea, vsConcealed: true }] : []),
    ];
    const shownAttack = attackOf(shownFull ? known : qs, !shownFull);
    const drmRes = ctx.explain('fire.drm', { attack: shownAttack }, 0);
    ctx.emit('sk1.fire.attack', {
      attack: { mode, target: plan.loc, parts: [sc.weapon] },
      from: [from],
      fp: shownFp,
      fpExplain: [{ id: 'asl.canister.fp', label: `Canister ${base} FP (ASLRB C8.4)` }, ...notes.map((label, i) => ({ id: `asl.canister.half${i}`, label })), ...(shownFull ? [] : [{ id: 'asl.canister.concealed', label: '½ Area Fire vs HIP/"?" units (ASLRB C8.4)' }])],
      ...(shownFull && qs.length ? { area: { targets: qs, fp: fpArea, column: iftColumn(ctx, fpArea), fpExplain: [{ id: 'asl.canister.concealed', label: '½ Area Fire vs HIP/"?" units (ASLRB C8.4)' }] } } : {}),
      column: shownColumn,
      dr: info.dice,
      drm: drmRes.value,
      cowered: false,
      explain: drmNotes(drmRes),
    });
    for (const grp of groups) {
      const column = iftColumn(ctx, grp.fp);
      if (column === null) continue;
      const attack = attackOf(grp.targets, grp.vsConcealed);
      const drm = ctx.query('fire.drm', { attack }, 0);
      // C8.42: no rubble, no Fire, no Wire cleared — not an HE attack.
      const blocked = ctx.proc<BeforeApplyFn>(FP.beforeApply)(ctx, { target: plan.loc, by: 'other', column, originalDr: total, caliber: sc.def.caliber, side: sc.side, from: sc.hex });
      if (!blocked) ctx.proc<ApplyResultFn>(FP.applyResult)(ctx, attack, column, total + drm, results);
      ctx.proc<AttackResolvedFn>(FP.attackResolved)(ctx, {
        target: plan.loc,
        by: 'other',
        result: statics(ctx).tables.ift(column, total + drm).kind,
        malfunctioned: false,
        from: sc.hex,
        side: sc.side,
        originalResult: statics(ctx).tables.ift(column, total).kind,
        originalDr: total,
      });
    }
  }
}

export const aslCanisterModule: RuleModule = {
  id: 'asl.canister',
  ref: 'ASLRB C8.4-C8.42',
  summary: 'Canister: fired at a vertex two hexsides away (or three building levels) with no To Hit DR, on the IFT at every Location there.',
  install(r) {
    r.contribute({ id: 'asl.canister.illegal', query: 'ordnance.canisterIllegal', ref: 'ASLRB C8.4', apply: (_v, { sc }, env) => canisterIllegal(env, sc) });
    // A vertex is no Location of friendly units: Canister affects only the enemy there (A7.4), so it may be fired at one.
    r.contribute({ id: 'asl.canister.friendly', query: 'ordnance.friendlyTargetOk', ref: 'ASLRB C8.4, A7.4', apply: (v, shot) => v || shot.targetType === 'CAN' });
    r.procedure<CanisterFn>(OP.canister, (next) => (ctx, sc, info, results) => {
      resolveCanister(ctx, sc, info, results);
      next?.(ctx, sc, info, results);
    });
  },
};

/** A Canister shot's reading for the composer: its FP, and each Location it would attack with its DRM (ASLRB C8.4). */
export function canisterOutlook(env: QueryEnv, shot: OrdnanceShot, mode: FireMode, side: SideId, moving?: PieceId[]): { illegal: string | null; fp: number; halvings: string[]; locs: { loc: LocId; fp: number; column: number | null; drm: number; los: boolean; note?: string }[] } {
  const illegal = env.query('ordnance.illegal', { shot, mode, side, ...(moving ? { moving } : {}) }, null);
  const g = env.state.pieces[shot.weapon];
  const def = g ? defOf(env, g) : null;
  if (!g || !def || def.kind !== 'gun' && def.kind !== 'vehicle') return { illegal: illegal ?? 'Not a Gun', fp: 0, halvings: [], locs: [] };
  const sc = shotContext(env, shot, mode, side, moving ? { moving } : {});
  const cluster = canisterCluster(env, shot);
  const base = canisterFp(sc.def.caliber);
  const halvings = firerHalvings(env, sc, mode);
  if (!cluster) return { illegal, fp: base, halvings, locs: [] };
  const from = sc.loc ?? sc.hex;
  const plans = canisterPlans(env, sc, cluster, '½ adjacent hex (ASLRB C8.41)');
  const part = { piece: sc.weapon, firer: sc.firer, kind: 'ordnance' as const, hex: sc.hex, range: 99, dist: sc.range };
  const locs = plans.map((p) => {
    const sight = canisterSight(env, sc, cluster, p);
    const los = sight?.los ?? env.query('los.trace', { from, to: p.loc }, { clear: true, hindrance: 0, parts: [] });
    if (sight?.note) {
      p.area += 1;
      p.note = p.note ? `${p.note} · ${sight.note}` : sight.note;
    }
    const th = targetHexHindrance(los, hexOfLoc(p.loc));
    // Units beneath a "?" (never a hidden one: the firer does not know of it) take half again, as Area Fire (C8.4, A12.13).
    const units = canisterTargets(env, sc, p.loc, moving).filter((u) => !isHidden(u));
    const onlyConcealed = units.length > 0 && units.every((u) => isConcealed(u));
    const fp = halve(base, halvings.length + p.area + (onlyConcealed ? 1 : 0));
    const notes = [...(p.note ? [p.note] : []), ...(onlyConcealed ? ['½ vs "?", Area Fire (ASLRB C8.4)'] : units.some((u) => isConcealed(u)) ? [`"?" units ${halve(base, halvings.length + p.area + 1)} FP, Area Fire (ASLRB C8.4)`] : [])];
    const attack: FireAttackCtx = { mode, side, target: p.loc, parts: [part], targets: [], hindrance: los.hindrance, ...(th ? { targetHindrance: th } : {}), ...(sc.spines > 0 ? { caChange: { weapon: sc.weapon, spines: sc.spines, mount: sc.def.mount } } : {}) };
    return { loc: p.loc, fp, column: iftColumn(env, fp), drm: sight ? env.query('fire.drm', { attack }, 0) : 0, los: !!sight, ...(notes.length ? { note: notes.join(' · ') } : {}) };
  });
  return { illegal, fp: base, halvings, locs };
}
