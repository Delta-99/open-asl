import type { Ctx, DiceRoll, HexId, Piece, PieceId, QueryEnv, RuleBuilder, SideId } from '@asl/engine';
import { hexOfLoc, locKey, locOf, type LocId } from '../common/location';
import { otherSide, statics } from '../common/pieces';
import { FP, type ResolveFireFn } from '../sk1/fire';
import { isKnownTo } from '../sk1/known';
import { MOVE_BEFORE_STEP, MOVE_ENTERED, MOVE_FINISH, moveInternals, moveState, type MoveEnteredFn, type MoveFinishFn, type MoveState, type MoveStepHoldFn, type StepAction } from '../sk1/movement';
import { fireMarker, isGoodOrder, mmc, setTags, smc } from '../sk1/status';
import { terrainOf } from '../sk1/terrain';
import { isHidden } from '../sk2/status';
import { dropConcealment } from '../sk4/concealment';
import { cloakKey, isCloakCz, isCloaked, isCz, removeDummyStack } from './concealment';
import { convoyLeadOf, isConvoyVehicle } from './convoy';
import { illuminated, isNight, majorityType, nightClass, nightExt, type NightClass } from './night';
import { uncloak } from './nightCloaking';
import { seesKnownEnemy } from './nightPlay';
import { downwind, hexsideForDr } from './wind';

/*
 * Straying and Jitter Fire (ASLRB E1.53-E1.55).
 *
 * - E1.53: a ground unit/stack about to leave its hex in its MPh first makes a Movement DR: a coloured 6 Strays a Lax stack,
 *   a Normal one only if the white dr is ≥ 3, a Stealthy one only if it is ≥ 5; the stack's side's Majority Squad Type
 *   decides (Q&A to E.4, E1.53 & E1.6). A Strayer makes a Straying DR, the coloured dr the Hex Grain Random Direction (B.8)
 *   it must move along until out of MF, as a stack (Q&A to E1.53); no Double Time or leader bonus (its MF are capped at its
 *   own). If it cannot Stray a hex in that direction (no MF for it, a non-enterable or Illuminated Location, off the map, a
 *   Water Obstacle to ford or swim, or a hex closer to a Known enemy unit), it becomes TI where it is.
 * - E1.531: no Movement DR while the stack is on or ADJACENT to a road, path, gully, stream or river bank or an Illuminated
 *   Location, or can see a Known enemy unit; it is made as soon as it is no longer so, if still moving. A unit entering
 *   from offboard makes it once on the board. Of a Convoy only the lead vehicle makes it (E11.6).
 * - E1.532: a Strayer entering a Location of a Good Order friendly unit no longer Strays.
 * - E1.533: a berserk unit does not Stray.
 * - E1.55: once a Gunflash has been placed for an attack vs an enemy unit, doubles on a Straying DR bring Jitter Fire: 2/4/6
 *   the Closest DEFENDER (unless Stealthy, 4; Stealthy or Normal, 6), 8/10/12 the moving units (unless Cloaked, Stealthy or
 *   Normal, 8; Cloaked or Stealthy, 10). E1.551: Good Order non-hidden units with FP in the nearest occupied hex, not heroes
 *   nor Final Fire-marked; a squad's inherent FP with one of its MG. A Dummy Cloaking counter that must Jitter Fire is
 *   eliminated. E1.552: the fire attacks nothing (its DR only for breakdown, ROF, Sniper and the markers, and the Gunflash
 *   and loss of Cloaking/"?" it brings); Jitter Fire by moving units ends their move.
 *
 * Not reached by any night card: trench/bunker and sewer exceptions, FFE Blast Areas and Known minefields (no night card
 * has Fortifications, OBA or mines); climbing and stairwells (a Strayer moves along the ground; no night board has a cliff).
 */

export const STRAY_EVENT = 'asl.night.stray';
export const JITTER_EVENT = 'asl.night.jitter';

type NightMove = MoveState & { night?: 'ok' | 'stray'; strayDir?: number };

const isInfantry = (env: QueryEnv, p: Piece) => !!mmc(env, p) || !!smc(env, p);

/** Whether a hex is on or has a road or path (a road/path hexside), a gully, a stream or a river bank (E1.531). */
function trackHex(env: QueryEnv, hex: HexId): boolean {
  const map = statics(env).map;
  if (map.neighbors(hex).some((n) => !!map.roadHexside?.(hex, n) || !!map.pathHexside?.(hex, n))) return true;
  const id = terrainOf(env, hex).id;
  return /gully|stream|river|road|path/.test(id);
}

/** E1.531: why the moving stack makes no Movement DR from its hex now, or null. */
export function strayExempt(env: QueryEnv, ms: MoveState): string | null {
  const hex = ms.hex!;
  const first = env.state.pieces[ms.units[0]!];
  if (!first) return 'no unit';
  if (ms.units.some((u) => env.state.pieces[u]?.tags['berserk'] === true)) return 'berserk';
  // E11.6: only the lead vehicle of a Convoy.
  const veh = ms.units.find((u) => isConvoyVehicle(env, u));
  if (veh && convoyLeadOf(env, veh) !== veh) return 'convoy';
  const map = statics(env).map;
  for (const h of [hex, ...map.neighbors(hex)]) {
    if (!map.hex(h)) continue;
    if (trackHex(env, h)) return 'track';
    if (illuminated(env, h)) return 'illuminated';
  }
  const loc = locOf(env.state, first);
  if (loc && seesKnownEnemy(env, first.side, loc)) return 'knownEnemy';
  return null;
}

/** E1.53: whether a Movement DR Strays a stack of class `cls`. */
export const strays = (cls: NightClass, white: number, coloured: number): boolean => coloured === 6 && (cls === 'lax' || (cls === 'normal' && white >= 3) || (cls === 'stealthy' && white >= 5));

const knownEnemyHexes = (env: QueryEnv, side: SideId): HexId[] => {
  const enemy = otherSide(env.state, side);
  return Object.values(env.state.pieces)
    .filter((e) => e.side === enemy && e.loc.kind === 'hex' && !isHidden(e) && !isCz(e) && isKnownTo(env, e, side) && (isInfantry(env, e) || !!(statics(env).counters[e.defId] as { kind?: string } | undefined)?.kind))
    .map((e) => hexOfLoc(locOf(env.state, e)!));
};

/** E1.53: the hex the Strayer must enter next, or why it cannot (`mf`: no MF left for it; `ti`: it becomes TI). */
export function strayNext(env: QueryEnv, ms: NightMove): { to: HexId } | { stop: 'mf' | 'ti'; why: string } {
  const hex = ms.hex!;
  // E1.31 EXC: a Strayer whose Location Illumination reaches (a DEFENDER's Starshell in First Fire) becomes TI.
  if (illuminated(env, hex)) return { stop: 'ti', why: 'its Location is Illuminated' };
  const to = downwind(env, hex, ms.strayDir!);
  if (!to || !statics(env).map.hex(to)) return { stop: 'ti', why: 'off the map' };
  if (illuminated(env, to)) return { stop: 'ti', why: 'an Illuminated Location' };
  if (/water|pond|river|stream|ocean|marsh/.test(terrainOf(env, to).id) && !/frozen/.test(terrainOf(env, to).id)) return { stop: 'ti', why: 'a Water Obstacle' };
  const side = env.state.pieces[ms.units[0]!]?.side;
  if (side) {
    const map = statics(env).map;
    const enemies = knownEnemyHexes(env, side);
    if (enemies.some((e) => map.distance(to, e) < map.distance(hex, e))) return { stop: 'ti', why: 'closer to a Known enemy unit' };
  }
  const refusal = moveInternals.stepRefusal(env, ms, to);
  if (refusal) {
    const cost = moveInternals.stepCost(env, ms, to);
    const left = Math.min(...ms.units.map((u) => moveInternals.remaining(ms, u)));
    return Number.isFinite(cost) && cost > left ? { stop: 'mf', why: refusal } : { stop: 'ti', why: refusal };
  }
  return { to };
}

/** The units that Jitter Fire, by their class (E1.55, E1.551). */
function jitterFirers(env: QueryEnv, units: Piece[], exempt: (p: Piece) => boolean): Piece[] {
  return units.filter((p) => {
    if (!isInfantry(env, p) || !isGoodOrder(env, p) || isHidden(p) || exempt(p)) return false;
    if ((statics(env).counters[p.defId] as { hero?: unknown }).hero) return false;
    if (fireMarker(p) === 'final') return false;
    const fp = (mmc(env, p)?.fp ?? 0) + Object.values(env.state.pieces).filter((w) => w.loc.kind === 'held' && w.loc.by === p.id && (statics(env).counters[w.defId] as { type?: string } | undefined)?.type?.endsWith('MG')).length;
    return fp > 0;
  });
}

/** One MG held by `unit`, if any (E1.551: "both the squad's inherent FP and that of one of its MG"). */
const oneMg = (env: QueryEnv, unit: PieceId): PieceId | undefined =>
  Object.values(env.state.pieces)
    .filter((w) => w.loc.kind === 'held' && w.loc.by === unit && (statics(env).counters[w.defId] as { type?: string } | undefined)?.type?.endsWith('MG') && w.tags['malf'] !== true)
    .map((w) => w.id)
    .sort()[0];

function jitterFire(ctx: Ctx, firers: Piece[], target: LocId, mode: 'first' | 'prep') {
  if (!firers.length) return;
  const units = firers.filter((p) => (mmc(ctx, p)?.fp ?? 0) > 0).map((p) => p.id);
  const sw = firers.map((p) => oneMg(ctx, p.id)).filter((w): w is PieceId => !!w);
  if (!units.length && !sw.length) return;
  ctx.emit(JITTER_EVENT, { units: firers.map((p) => p.id).sort(), mode });
  // E1.552: attacks nothing; its DR for breakdown, ROF and Sniper only. Each Location fires as its own attack (E1.75).
  const byLoc = new Map<LocId, { units: PieceId[]; sw: PieceId[] }>();
  for (const p of firers) {
    const l = locOf(ctx.state, p)!;
    const g = byLoc.get(l) ?? { units: [], sw: [] };
    if (units.includes(p.id)) g.units.push(p.id);
    const w = oneMg(ctx, p.id);
    if (w) g.sw.push(w);
    byLoc.set(l, g);
  }
  for (const [l, g] of [...byLoc].sort(([a], [b]) => (a < b ? -1 : 1))) {
    ctx.proc<ResolveFireFn>(FP.resolve)(ctx, { units: g.units, sw: g.sw, target }, mode, { noTarget: 'Jitter Fire attacks nothing (ASLRB E1.552)' });
    // E1.552: "attendant loss of Cloaking/concealment".
    const fired = [...g.units, ...g.sw.map((w) => { const p = ctx.state.pieces[w]; return p?.loc.kind === 'held' ? p.loc.by : w; })];
    const side = ctx.state.pieces[fired[0]!]!.side;
    for (const key of [...new Set(fired.map((u) => ctx.state.pieces[u]).filter(isCloaked).map((p) => cloakKey(p)!))].sort()) uncloak(ctx, side, l, 'attack', key);
    dropConcealment(ctx, fired, 'fire', [hexOfLoc(l)]);
  }
}

/** E1.55: Jitter Fire on a doubles Straying DR. Returns true when the moving stack's move is cancelled. */
function jitter(ctx: Ctx, ms: NightMove, total: number): boolean {
  const mover = ctx.state.pieces[ms.units[0]!]!;
  const side = mover.side;
  const map = statics(ctx).map;
  const cls = (p: Piece) => nightClass(ctx, p);
  if (total <= 6) {
    const enemy = otherSide(ctx.state, side);
    const exempt = (p: Piece) => (total >= 4 && cls(p) === 'stealthy') || (total >= 6 && cls(p) === 'normal');
    const cand = Object.values(ctx.state.pieces).filter((p) => p.side === enemy && p.loc.kind === 'hex' && !isHidden(p) && isInfantry(ctx, p) && isGoodOrder(ctx, p));
    if (!cand.length) return false;
    const d = (p: Piece) => map.distance(ms.hex!, hexOfLoc(locOf(ctx.state, p)!));
    const near = Math.min(...cand.map(d));
    // The nearest occupied hex (equidistant hexes: the first by id stands for the ATTACKER's choice).
    const hex = cand.filter((p) => d(p) === near).map((p) => hexOfLoc(locOf(ctx.state, p)!)).sort()[0]!;
    jitterFire(ctx, jitterFirers(ctx, cand.filter((p) => hexOfLoc(locOf(ctx.state, p)!) === hex), exempt), ms.hex!, 'first');
    return false;
  }
  const exempt = (p: Piece) => (total <= 10 && (isCloaked(p) || cls(p) === 'stealthy')) || (total <= 8 && cls(p) === 'normal');
  const moving = ms.units.map((u) => ctx.state.pieces[u]).filter((p): p is Piece => !!p);
  // A Dummy Cloaking counter subject to Jitter Fire by its side's Majority Squad Type is eliminated (E1.551).
  const real = moving.filter((p) => !isCz(p));
  if (!real.length && moving.some(isCloakCz)) {
    const mst = majorityType(ctx, side);
    const subject = total === 12 || (total === 10 && mst !== 'stealthy') || (total === 8 && mst === 'lax');
    if (subject) {
      ctx.emit(JITTER_EVENT, { units: [], mode: 'prep', dummy: true });
      removeDummyStack(ctx, locKey({ kind: 'hex', hex: ms.hex! } as never), side, 'jitter');
      return true;
    }
    return false;
  }
  const firers = jitterFirers(ctx, real, exempt);
  if (!firers.length) return false;
  const enemy = otherSide(ctx.state, side);
  const targets = Object.values(ctx.state.pieces).filter((p) => p.side === enemy && p.loc.kind === 'hex');
  const target = targets.length ? targets.map((p) => hexOfLoc(locOf(ctx.state, p)!)).sort((a, b) => map.distance(ms.hex!, a) - map.distance(ms.hex!, b) || (a < b ? -1 : 1))[0]! : ms.hex!;
  jitterFire(ctx, firers, target, 'prep');
  return true;
}

/** E1.53: MF capped at each unit's own: no Double Time or leader bonus while Straying. */
function capAllowance(ctx: Ctx, ms: NightMove): Record<PieceId, number> {
  const out: Record<PieceId, number> = { ...ms.allowance };
  for (const u of ms.units) out[u] = Math.min(out[u] ?? 0, ctx.query('unit.mf', { unit: u, stack: [u], doubleTime: false }, out[u] ?? 0));
  return out;
}

function stopTi(ctx: Ctx, ms: NightMove, why: string) {
  for (const u of ms.units) if (ctx.state.pieces[u] && ctx.state.pieces[u]!.tags['ti'] !== true && !isCz(ctx.state.pieces[u])) setTags(ctx, u, { ti: true });
  ctx.emit(STRAY_EVENT, { units: ms.units.filter((u) => !isCz(ctx.state.pieces[u])).sort(), hex: ms.hex, ti: true, why });
}

export function installStraying(r: RuleBuilder) {
  r.event<{ units: PieceId[]; hex: HexId; dir?: number; dr?: number[]; ti?: true; why?: string }>({ type: STRAY_EVENT, apply() {} });
  r.event<{ units: PieceId[]; mode: string; dummy?: true }>({ type: JITTER_EVENT, apply() {} });
  r.redact({
    id: 'asl.night.strayRedact',
    events: [STRAY_EVENT, JITTER_EVENT],
    redactEvent: (ev, viewer, env) => {
      const p = ev.payload as { units: PieceId[] };
      const units = p.units.filter((u) => { const q = env.state.pieces[u]; return !q || q.side === viewer || !(q.tags['concealed'] === true || isHidden(q)); });
      return { ...ev, payload: { ...p, units } };
    },
  });

  r.procedure<MoveStepHoldFn>(MOVE_BEFORE_STEP, (next) => (ctx, a: StepAction) => {
    const ms = moveState(ctx) as NightMove | null;
    if (!isNight(ctx) || ctx.state.phase !== 'MPh' || !ms || !ms.hex || ms.off || hexOfLoc(a.to) === ms.hex || ms.night === 'ok' || ms.night === 'stray') return next?.(ctx, a) ?? false;
    if (strayExempt(ctx, ms)) return next?.(ctx, a) ?? false;
    const side = ctx.state.pieces[ms.units[0]!]!.side;
    const roll: DiceRoll = ctx.roll('Movement DR (E1.53)');
    const [white, coloured] = roll.dice as [number, number];
    if (!strays(majorityType(ctx, side), white, coloured)) {
      ctx.emit('sk1.move.state', { state: { ...ms, night: 'ok' } });
      return next?.(ctx, a) ?? false;
    }
    const sroll = ctx.roll('Straying DR (E1.53)');
    const [w2, c2] = sroll.dice as [number, number];
    const dir = hexsideForDr(c2);
    const straying: NightMove = { ...ms, night: 'stray', strayDir: dir, doubleTime: false, leaderBonus: [], allowance: capAllowance(ctx, ms) };
    ctx.emit('sk1.move.state', { state: straying });
    ctx.emit(STRAY_EVENT, { units: ms.units.filter((u) => !isCz(ctx.state.pieces[u])).sort(), hex: ms.hex, dir: c2, dr: [white, coloured, w2, c2] });
    // E1.55: Jitter Fire on doubles, once an attack vs an enemy unit has placed a Gunflash.
    if (w2 === c2 && (nightExt(ctx).trigger?.length ?? 0) > 0) {
      if (jitter(ctx, straying, w2 + c2)) {
        if (moveState(ctx)) moveInternals.endStack(ctx);
        return true;
      }
    }
    const now = moveState(ctx) as NightMove | null;
    if (!now) return true;
    const n = strayNext(ctx, now);
    if ('to' in n) {
      // A plain entry of the hex downwind: none of the declared step's Bypass, woods or other choices carry over.
      moveInternals.step(ctx, { type: 'move.step', side: a.side, decisionId: a.decisionId, to: n.to, ...(a.type === 'move.step' && a.units ? { units: a.units } : {}) } as StepAction);
      return true;
    }
    if (n.stop === 'ti') stopTi(ctx, now, n.why);
    moveInternals.endStack(ctx);
    return true;
  });

  // E1.53: a Strayer goes on in its direction; it may not end its move while it can.
  r.contribute({
    id: 'asl.night.strayStep',
    query: 'move.stepIllegal',
    ref: 'ASLRB E1.53',
    apply(v, { ms, to }, env) {
      if (v) return v;
      const m = ms as NightMove;
      if (m.night !== 'stray' || !m.hex || hexOfLoc(to) === m.hex) return null;
      // The direction only: `strayNext` itself asks this query of the hex downwind.
      return downwind(env, m.hex, m.strayDir!) === hexOfLoc(to) ? null : 'A Straying stack moves only in its Straying direction (ASLRB E1.53)';
    },
  });
  r.contribute({
    id: 'asl.night.strayEnd',
    query: 'move.endIllegal',
    ref: 'ASLRB E1.53',
    apply(v, { ms }, env) {
      if (v) return v;
      const m = ms as NightMove;
      if (m.night !== 'stray' || !m.hex) return null;
      return 'to' in strayNext(env, m) ? 'A Straying stack moves on in its Straying direction until out of MF (ASLRB E1.53)' : null;
    },
  });
  // A4.32 bars only a voluntary end in Bypass: a Strayer in Bypass whose Straying direction is barred (or out of its MF)
  // may go nowhere else (E1.53), so its move ends there involuntarily, as a stranded unit's does (A4.33). `strayNext`
  // asks the Bypass rules, which ask this query again: the inner call answers as if not Straying.
  let strayBypassOpen = false;
  r.contribute({
    id: 'asl.night.strayBypassEnd',
    query: 'bypass.mayEndIn',
    ref: 'ASLRB E1.53, A4.32, A4.33',
    apply(v, { ms }, env) {
      const m = ms as NightMove;
      if (v || strayBypassOpen || m.night !== 'stray' || !m.hex) return v;
      strayBypassOpen = true;
      try {
        return !('to' in strayNext(env, m));
      } finally {
        strayBypassOpen = false;
      }
    },
  });
  // E1.532: friendly contact ends Straying.
  r.procedure<MoveEnteredFn>(MOVE_ENTERED, (next) => (ctx, ms) => {
    next?.(ctx, ms);
    const m = moveState(ctx) as NightMove | null;
    if (!m || m.night !== 'stray' || !m.hex) return;
    const side = ctx.state.pieces[m.units[0]!]?.side;
    const here = Object.values(ctx.state.pieces).some((p) => p.side === side && !m.units.includes(p.id) && p.loc.kind === 'hex' && p.loc.hex === m.hex && isInfantry(ctx, p) && isGoodOrder(ctx, p));
    if (here) ctx.emit('sk1.move.state', { state: { ...m, night: 'ok' } });
  });
  // E1.53: a Strayer whose next hex is barred (not merely out of MF) becomes TI where it stops.
  r.procedure<MoveFinishFn>(MOVE_FINISH, (next) => (ctx) => {
    const m = moveState(ctx) as NightMove | null;
    const n = m && m.night === 'stray' && m.hex ? strayNext(ctx, m) : null;
    if (m && n && 'stop' in n && n.stop === 'ti' && !m.units.some((u) => ctx.state.pieces[u]?.tags['ti'] === true)) stopTi(ctx, m, n.why);
    next?.(ctx);
  });
}
