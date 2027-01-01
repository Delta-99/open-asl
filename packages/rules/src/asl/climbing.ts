import { type Action, type Ctx, type HexId, type Piece, type PieceId, type QueryEnv, type RuleModule, type SideId } from '@asl/engine';
import { byId, defOf, isPersonnelDef, statics } from '../common/pieces';
import { hexOfLoc, locKey, locOf, parseLoc, type LocId } from '../common/location';
import { losEndPoint } from '../common/map';
import { PHASE_DECISION } from '../common/turn';
import { AP, type AdvanceEnterFn } from '../sk1/advance';
import type { FireAttackCtx } from '../sk1/fire';
import { eliminate } from '../sk1/morale';
import { MOVE_FINISH, afterMfExpenditure, moveInternals, ppCarried, spendInPlace, stackCap, type MoveFinishFn } from '../sk1/movement';
import { moveState } from '../sk1/moveState';
import { T, inherentOf, isCx, mmc, pieceOf, setTags, smc, squadEquivalents, wounds } from '../sk1/status';
import { weatherOf } from '../sk1/weather';
import { levelOf } from '../sk2/elevation';
import { BERSERK } from './heatOfBattle';

/*
 * Climbing a cliff hexside (ASLRB B11.4-B11.434; boards 2 and 3 carry cliffs, `HexGridMap.cliffSides`). Full ASL only.
 *
 * The Climb counter is a Location of its own in the hex on the lower side of the cliff hexside (B11.43: "placed on an
 * appropriate ... Climb counter on the lower side of the cliff hexside"; "Normal stacking limits apply to each level of the
 * cliff surface"): `X:climb<j><v>_<level>`, `j` the lower hex's hexside toward the cliff, `v` which of its two vertices the
 * counter's arrow touches (B11.42: "the correct Climbing vertex is designated by placing the Climb counter so that the arrow
 * touches the vertex"; the player chooses it), `level` the unit's height on the cliff (B11.43).
 *
 * - B11.4: "Only Good Order Infantry may cross a cliff hexside, and only in the act of Climbing": a cliff hexside is still
 *   refused to every step, advance and rout (`asl/cliffs.ts`); the crossing is the `move.climb` action of a moving stack.
 * - B11.43: "Climbing requires ALL of a unit's MF allotment": `move.climb` is the stack's whole MPh, before any MF is spent
 *   (B11.43 EX: a squad that moved to 15T5 "cannot Climb because Climbing requires all of a unit's MF"). A unit on the
 *   ground beside the cliff is placed on the Climb counter at its present height (ascending: the lower hex's level;
 *   descending: the upper hex's), a unit already Climbing goes on from its counter, up or down. The MF are spent there,
 *   so the DEFENDER may First Fire at it (A8.1) before its Falling DR; the stack's move ends with that DR.
 * - B11.41: each unit's Falling DR: Final DR <= 9 it moves one level up or down (onto the next Climb counter); 10 or 11 it
 *   stays where it is, still Climbing; >= 12 the unit and the SW it possesses are eliminated. "+1 DRM ... if rain, snow of
 *   any kind, or heavy winds": +1 for each (Falling Snow or Ground/Deep Snow is snow; heavy winds or gusts are heavy winds).
 *   B11.433 Commandos (`unit.commando`, none on any card here) are stopped only by a 12 and eliminated only by a 13+.
 * - B11.41: "A broken/wounded unit may not Climb. A Climbing unit may portage only its CX IPC": the stack must carry no more
 *   than its IPC less one (A4.52).
 * - B11.4: "A Climbing unit may not use, transfer, recover, (un)dm, or repair a SW, Prep Fire, or perform any other form of
 *   movement or advance [EXC: 11.432]. A Climbing unit is not subject to Pinning": `unit.actionIllegal` outside its own
 *   MPh, AFPh and APh; in them the climb itself, fire limits (B11.431) and the B11.432 advance are the only acts.
 * - B11.42: Hazardous Movement (A4.62: -2 to attacks on it, no FFMO/FFNAM); "a LOS may not be drawn to a Climbing unit through
 *   the cliff hexside it is Climbing unless the firer is occupying a hex formed by that cliff hexside. All fire to a
 *   Climbing unit must be traced to a vertex of the hexside being Climbed": the counter's Location is traced at its vertex
 *   (`los.trace`), and a thread from the upper side of the cliff line (a firer in neither hex) is blocked. "Climbing units
 *   never receive a favorable TEM (even Height Advantage) but Hindrances do apply": no hex TEM above 0, no Height
 *   Advantage. "Any unit that becomes broken, wounded, or berserk while Climbing is eliminated, but Climbing units need not
 *   take any type of MC that is not directly dictated by the IFT (including LLMC/LLTC)". "Climbing units at a level higher
 *   than the base level of the hex are immune to Indirect Fire unless the attack crosses the lower-elevation hexside
 *   opposite the cliff when being placed in that target hex": a mortar's LOF from its hex, OBA's from the middle of its
 *   side's friendly board edge (the road at hexrow Q / A5-6 / GG5-6 the text names is that edge's middle).
 * - B11.43: "Unpossessed equipment on a Climb counter is eliminated."
 * - B11.431: "Climbing units may fire only during their AFPh and never beyond their Normal Range ..., and trace their LOS
 *   from their Climbing vertex": inherent FP only (no SW is used, B11.4), in their own AFPh, within Normal Range.
 * - B11.432: no Climbing in the APh; a unit whose Climb counter is at the height of the upper hex may advance across into it,
 *   one at the lower hex's level may advance off into it (B11.43 EX: off the Level 0 counter "and thus forsake Climbing").
 *   "Never restricted by the A4.72 APh rules": no CX cost refuses it. B11.434: CX while on the counter, "Once the Climbing
 *   unit advances off the Climb counter it is marked with a CX counter".
 * Not built: B23.424 Scaling of a building or bridge, for Commandos named by SSR or DYO purchase only (no scenario here
 * names one); the B28.41 minefield attack on a unit that starts to Climb out of a minefield hex (no scenario here has a
 * minefield beside a cliff).
 */

declare module '@asl/engine' {
  interface QueryCatalog {
    /** Whether a unit is a Commando (ASLRB B11.433, B23.424: by SSR or DYO purchase); none by default. */
    'unit.commando': { ctx: { unit: PieceId }; value: boolean };
  }
}
declare module '../sk1/movement' {
  interface MoveState {
    /** Full ASL: the stack is Climbing a cliff hexside this MPh (ASLRB B11.43): its Falling DR ends its move. */
    climb?: { dir: 'up' | 'down' };
  }
}

export const CLIMB_EVENT = 'asl.climb.start';
export const CLIMB_DR_EVENT = 'asl.climb.dr';
export type ClimbAction = { type: 'move.climb'; lower: HexId; upper: HexId; v: 0 | 1; dir: 'up' | 'down' };
export type ClimbDr = { unit: PieceId; dr: [number, number]; drm: number; final: number; from: LocId; to: LocId | null; result: 'moved' | 'stuck' | 'fell' };

/** A Climb counter's Location: its lower hex, hexside, vertex and level. */
export interface ClimbPos {
  lower: HexId;
  upper: HexId;
  /** The lower hex's hexside toward the cliff (0-5). */
  j: number;
  v: 0 | 1;
  level: number;
}

const RE = /^climb([0-5])([01])_(-?\d+)$/;
export const climbLoc = (lower: HexId, j: number, v: 0 | 1, level: number): LocId => `${lower}:climb${j}${v}_${level}`;
const cliffs = (env: QueryEnv) => statics(env).map.cliffSides?.() ?? [];

/** The cliff hexside between two adjacent hexes, lower hex first, with the lower hex's hexside `j` toward it; null if none. */
export function cliffBetween(env: QueryEnv, a: HexId, b: HexId): { lower: HexId; upper: HexId; j: number } | null {
  const c = cliffs(env).find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
  return c ? { lower: c.b, upper: c.a, j: (c.k + 3) % 6 } : null;
}

/** The Climb counter a Location is, or null. */
export function climbOf(env: QueryEnv, loc: LocId | null | undefined): ClimbPos | null {
  if (!loc) return null;
  const { hex, sub } = parseLoc(loc);
  const m = sub ? RE.exec(sub) : null;
  if (!m) return null;
  const j = Number(m[1]);
  const c = cliffs(env).find((x) => x.b === hex && (x.k + 3) % 6 === j);
  return c ? { lower: hex, upper: c.a, j, v: Number(m[2]) as 0 | 1, level: Number(m[3]) } : null;
}
export const isClimbLoc = (loc: LocId | null | undefined): boolean => !!loc && RE.test(parseLoc(loc).sub ?? '');
/** The Climb counter a piece is on, or null. */
export const climbingAt = (env: QueryEnv, p: Piece | undefined): ClimbPos | null => (p ? climbOf(env, locOf(env.state, p)) : null);
export const isClimbing = (env: QueryEnv, id: PieceId): boolean => !!climbingAt(env, env.state.pieces[id]);
/** The vertex of the lower hex the counter's arrow touches (B11.42). */
export const climbVertex = (pos: ClimbPos): number => (pos.j + pos.v) % 6;

/** The lower hex and the corner of it the Climb's counter touches (B11.42), for the map's vertex handles. */
export function climbCorner(env: QueryEnv, a: Pick<ClimbAction, 'lower' | 'upper' | 'v'>): { hex: HexId; corner: number } | null {
  const c = cliffBetween(env, a.lower, a.upper);
  return c ? { hex: c.lower, corner: (c.j + a.v) % 6 } : null;
}

/** The Climb counter Locations in use, by hex (`hex.locations`). */
const memo = new WeakMap<object, Map<HexId, LocId[]>>();
function climbLocsByHex(env: QueryEnv): Map<HexId, LocId[]> {
  let m = memo.get(env.state.pieces);
  if (!m) {
    m = new Map();
    for (const p of Object.values(env.state.pieces)) {
      if (p.loc.kind !== 'hex' || !p.loc.sub || !RE.test(p.loc.sub)) continue;
      const loc = locKey(p.loc);
      const list = m.get(p.loc.hex) ?? [];
      if (!list.includes(loc)) list.push(loc);
      m.set(p.loc.hex, list.sort());
    }
    memo.set(env.state.pieces, m);
  }
  return m;
}

/** B11.41: the Falling DR's DRM: +1 each for rain, snow of any kind and heavy winds. */
export function fallingDrm(env: QueryEnv): { drm: number; notes: string[] } {
  const w = weatherOf(env);
  const notes: string[] = [];
  if (w.sky === 'rain') notes.push('+1 rain');
  if (w.sky === 'fallingSnow' || w.ground === 'snow' || w.ground === 'deepSnow') notes.push('+1 snow');
  if (w.wind.force === 'heavy' || w.wind.force === 'gusts') notes.push('+1 heavy winds');
  return { drm: notes.length, notes };
}

/** B11.41: a unit portages no more than its CX IPC while Climbing. */
const cxIpc = (env: QueryEnv, unit: PieceId) => Math.max(0, env.query('unit.ipc', { unit }, 0) - (isCx(pieceOf(env, unit)) ? 0 : 1));

/** The Climbs the moving stack may make now (`move.climb`), legal or not: from the ground beside a cliff, or from its counter. */
export function climbOptions(env: QueryEnv): ClimbAction[] {
  const ms = moveState(env);
  if (!ms?.hex || ms.vehicle) return [];
  const here = locId0(ms);
  const pos = climbOf(env, here);
  const out: ClimbAction[] = [];
  if (pos) {
    for (const dir of ['up', 'down'] as const) out.push({ type: 'move.climb', lower: pos.lower, upper: pos.upper, v: pos.v, dir });
    return out;
  }
  if (ms.level || ms.sub) return [];
  for (const c of cliffs(env)) {
    if (c.b === ms.hex) for (const v of [0, 1] as const) out.push({ type: 'move.climb', lower: c.b, upper: c.a, v, dir: 'up' });
    if (c.a === ms.hex) for (const v of [0, 1] as const) out.push({ type: 'move.climb', lower: c.b, upper: c.a, v, dir: 'down' });
  }
  return out;
}
const locId0 = (ms: { hex: HexId | null; level?: number; sub?: string }): LocId => (ms.sub ? `${ms.hex}:${ms.sub}` : ms.level ? `${ms.hex}:${ms.level}` : ms.hex!);

/** Where the stack's Climb starts: its counter, or the counter it is placed on from the ground (B11.43). */
function startLoc(env: QueryEnv, a: ClimbAction): LocId | null {
  const ms = moveState(env)!;
  const here = locId0(ms);
  const c = cliffBetween(env, a.lower, a.upper);
  if (!c || c.lower !== a.lower) return null;
  const pos = climbOf(env, here);
  if (pos) return here;
  return climbLoc(a.lower, c.j, a.v, levelOf(env, ms.hex === a.lower ? a.lower : a.upper));
}

/** Why the moving stack may not make Climb `a` now (B11.4-B11.43), or null. */
export function climbIllegal(env: QueryEnv, a: ClimbAction): string | null {
  if (env.state.phase !== 'MPh') return 'Climbing is attempted only in the MPh (ASLRB B11.432)';
  const ms = moveState(env);
  if (!ms?.hex || ms.off) return 'No stack is moving on the map';
  if (ms.vehicle) return 'Only Good Order Infantry may Climb (ASLRB B11.4)';
  if (ms.manhandle) return 'A Gun is never taken up a cliff (ASLRB B11.4: only Infantry Climb)';
  const c = cliffBetween(env, a.lower, a.upper);
  if (!c || c.lower !== a.lower) return 'No cliff hexside there (ASLRB B11.1)';
  const here = locId0(ms);
  const pos = climbOf(env, here);
  if (pos) {
    if (pos.lower !== a.lower || pos.upper !== a.upper || pos.v !== a.v) return 'A Climbing unit goes on up or down its own Climb counter (ASLRB B11.43)';
    if (a.dir === 'up' && pos.level >= levelOf(env, a.upper)) return 'Already at the top of the cliff: advance onto it in the APh (ASLRB B11.432)';
    if (a.dir === 'down' && pos.level <= levelOf(env, a.lower)) return 'Already at the foot of the cliff: advance off the Climb counter in the APh (ASLRB B11.432)';
  } else {
    if (ms.level || ms.sub) return 'A Climb starts on the ground beside the cliff (ASLRB B11.43)';
    if (a.dir === 'up' && ms.hex !== a.lower) return 'A Climb up starts in the hex below the cliff (ASLRB B11.43)';
    if (a.dir === 'down' && ms.hex !== a.upper) return 'A Climb down starts in the hex above the cliff (ASLRB B11.43)';
  }
  if (ms.units.length === 0) return 'No unit is still moving';
  if (ms.hexesEntered > 0 && !pos) return 'Climbing requires ALL of a unit\'s MF: the stack has moved (ASLRB B11.43)';
  for (const u of ms.units) {
    const p = pieceOf(env, u);
    if (!mmc(env, p) && !smc(env, p)) return `${u}: only Infantry Climb (ASLRB B11.4)`;
    if ((ms.spent[u] ?? 0) > 0) return `${u} has spent MF: Climbing requires ALL of a unit's MF (ASLRB B11.43)`;
    if (wounds(p) > 0) return `${u} is wounded: a broken/wounded unit may not Climb (ASLRB B11.41)`;
    if (ppCarried(env, u) > cxIpc(env, u)) return `${u} carries more than its CX IPC: a Climbing unit portages only its CX IPC (ASLRB B11.41, A4.52)`;
  }
  // B11.43: "Normal stacking limits apply to each level of the cliff surface" (both vertices of the hexside).
  const to = startLoc(env, a)!;
  if (!pos) {
    const tp = climbOf(env, to)!;
    const side = pieceOf(env, ms.units[0]!).side;
    const already = Object.values(env.state.pieces).filter((p) => p.side === side && !ms.units.includes(p.id) && isPersonnelDef(defOf(env, p)) && sameLevel(climbingAt(env, p), tp));
    const limit = stackCap(env, to, side);
    const all = [...already, ...ms.units.map((u) => pieceOf(env, u))];
    if (limit && squadEquivalents(env, all) > limit.se) return `Stacking limit on that level of the cliff: ${limit.se} squad-equivalents (ASLRB B11.43)`;
    if (limit && all.filter((p) => smc(env, p)).length > limit.smc) return `Stacking limit on that level of the cliff: ${limit.smc} SMC (ASLRB B11.43)`;
  }
  return null;
}
const sameLevel = (a: ClimbPos | null, b: ClimbPos) => !!a && a.lower === b.lower && a.j === b.j && a.level === b.level;

/** Resolve `move.climb`: onto (or on along) the Climb counter, all MF spent there, Hazardous Movement (B11.42, B11.43). */
function climb(ctx: Ctx, a: ClimbAction) {
  const ms = moveState(ctx)!;
  const to = startLoc(ctx, a)!;
  const cost = Math.max(...ms.units.map((u) => moveInternals.remaining(ms, u)), 1);
  for (const u of ms.units) if (!isCx(pieceOf(ctx, u))) setTags(ctx, u, { [T.cx]: true });
  ctx.emit(CLIMB_EVENT, { units: [...ms.units].sort(), loc: to, dir: a.dir });
  if (to === locId0(ms)) {
    spendInPlace(ctx, ms, cost, { hazardous: true, halted: true, climb: { dir: a.dir } });
    afterMfExpenditure(ctx);
  } else {
    moveInternals.enter(ctx, ms, to, cost, { hazardous: true, halted: true, climb: { dir: a.dir } });
  }
}

/** B11.41: each Climbing unit's Falling DR as its move ends. */
function fallingDrs(ctx: Ctx, dir: 'up' | 'down', units: PieceId[]) {
  const { drm } = fallingDrm(ctx);
  for (const u of [...units].sort()) {
    const p = ctx.state.pieces[u];
    const from = p ? locOf(ctx.state, p) : null;
    const pos = climbOf(ctx, from);
    if (!p || !pos || !from) continue;
    const roll = ctx.roll(`Falling DR for ${u}`);
    const commando = ctx.query('unit.commando', { unit: u }, false);
    const final = roll.total + drm;
    const fell = commando ? final >= 13 : final >= 12;
    const moved = commando ? final <= 11 : final <= 9;
    const next = moved ? climbLoc(pos.lower, pos.j, pos.v, pos.level + (dir === 'up' ? 1 : -1)) : null;
    ctx.emit(CLIMB_DR_EVENT, { unit: u, dr: roll.dice as [number, number], drm, final, from, to: next, result: fell ? 'fell' : moved ? 'moved' : 'stuck' } satisfies ClimbDr);
    if (fell) {
      for (const w of Object.values(ctx.state.pieces).filter((x) => x.loc.kind === 'held' && x.loc.by === u).sort(byId)) ctx.emit('piece.eliminated', { id: w.id, reason: 'fell from the cliff (ASLRB B11.41)' });
      eliminate(ctx, u, 'fell from the cliff (ASLRB B11.41)');
    } else if (next) {
      ctx.emit('piece.moved', { id: u, loc: { kind: 'hex', hex: pos.lower, sub: parseLoc(next).sub } });
    }
  }
}

/** B11.42: a unit hit while Climbing that is broken, wounded or berserk is eliminated, with the SW it holds. */
function dropOff(ctx: Ctx, id: PieceId, why: string) {
  for (const w of Object.values(ctx.state.pieces).filter((x) => x.loc.kind === 'held' && x.loc.by === id).sort(byId)) ctx.emit('piece.eliminated', { id: w.id, reason: why });
  eliminate(ctx, id, why);
}

/** Whether `point`'s side of the line through the cliff hexside is the upper hex's (B11.42), strictly. */
function beyondCliff(env: QueryEnv, pos: ClimbPos, hex: HexId): boolean {
  const map = statics(env).map;
  const lo = map.hex(pos.lower);
  const h = map.hex(hex);
  if (!lo || !h) return false;
  const p = losEndPoint(lo, { hex: pos.lower, height: 0, vertex: pos.j });
  const q = losEndPoint(lo, { hex: pos.lower, height: 0, vertex: (pos.j + 1) % 6 });
  const side = (z: { x: number; y: number }) => (q.x - p.x) * (z.y - p.y) - (q.y - p.y) * (z.x - p.x);
  const c = losEndPoint(lo, { hex: pos.lower, height: 0 });
  const f = losEndPoint(h, { hex, height: 0 });
  const sf = side(f);
  return Math.abs(sf) > 1e-6 && Math.sign(sf) !== Math.sign(side(c));
}

/** The hexside of `hex` that the segment from point `o` to its centre crosses (B11.42 Indirect Fire). */
function hexsideEntered(env: QueryEnv, hex: HexId, o: { x: number; y: number }): number | null {
  const h = statics(env).map.hex(hex);
  if (!h) return null;
  const c = losEndPoint(h, { hex, height: 0 });
  const cross = (a: { x: number; y: number }, b: { x: number; y: number }, d: { x: number; y: number }) => (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x);
  for (let s = 0; s < 6; s++) {
    const p = losEndPoint(h, { hex, height: 0, vertex: s });
    const q = losEndPoint(h, { hex, height: 0, vertex: (s + 1) % 6 });
    const d1 = cross(o, c, p);
    const d2 = cross(o, c, q);
    const d3 = cross(p, q, o);
    const d4 = cross(p, q, c);
    if (d1 * d2 <= 0 && d3 * d4 < 0) return s;
  }
  return null;
}

/** The point an Indirect Fire attack's LOF starts from (B11.42): a mortar's hex, OBA the middle of its side's friendly edge. */
function lofOrigin(env: QueryEnv, attack: FireAttackCtx): { x: number; y: number } | null {
  const map = statics(env).map;
  const part = attack.parts[0];
  if (part && !attack.ordnance?.oba) {
    const h = map.hex(part.hex);
    return h ? losEndPoint(h, { hex: part.hex, height: 0 }) : null;
  }
  const edges = friendlyEdgesOf(env, attack.side);
  const hexes = edges.flatMap((e) => map.edge(e));
  const mid = hexes[Math.floor(hexes.length / 2)];
  const h = mid ? map.hex(mid) : undefined;
  return h ? losEndPoint(h, { hex: h.id, height: 0 }) : null;
}
/** A side's friendly board edges: where its forces enter, else the edge nearest its set-up (ASLRB A20.53 reading). */
function friendlyEdgesOf(env: QueryEnv, side: SideId): string[] {
  const sc = statics(env).scenario;
  const entered = [...new Set(sc.forces.filter((f) => f.side === side && f.setup.kind === 'enter').map((f) => (f.setup as { edge: string }).edge))];
  if (entered.length) return entered.flatMap((e) => e.split(','));
  const map = statics(env).map;
  const mine = Object.values(env.state.pieces).filter((p) => p.side === side && p.loc.kind === 'hex').map((p) => (p.loc as { hex: HexId }).hex);
  let best = 'N';
  let bestD = Infinity;
  for (const e of ['N', 'E', 'S', 'W']) {
    const edge = map.edge(e);
    if (!edge.length || !mine.length) continue;
    const d = mine.reduce((s, h) => s + Math.min(...edge.map((x) => map.distance(h, x))), 0);
    if (d < bestD) [best, bestD] = [e, d];
  }
  return [best];
}

/** B11.42: whether an Indirect Fire attack cannot reach the Climbing unit (above the hex's base level, not from below). */
export function climbIndirectImmune(env: QueryEnv, attack: FireAttackCtx, pos: ClimbPos): boolean {
  if (pos.level <= levelOf(env, pos.lower)) return false;
  const o = lofOrigin(env, attack);
  if (!o) return true;
  return hexsideEntered(env, pos.lower, o) !== (pos.j + 3) % 6;
}

/** Whether a fire declaration's firers include a Climbing unit, and why it may not fire (B11.4, B11.431), or null. */
function climberFireIllegal(env: QueryEnv, units: PieceId[], sw: PieceId[], target: LocId): string | null {
  const map = statics(env).map;
  for (const w of sw) {
    const s = env.state.pieces[w];
    const holder = s?.loc.kind === 'held' ? env.state.pieces[s.loc.by] : undefined;
    if (holder && climbingAt(env, holder)) return `${holder.id} is Climbing: it may not use a SW (ASLRB B11.4)`;
  }
  for (const u of units) {
    const p = env.state.pieces[u];
    const pos = climbingAt(env, p);
    if (!p || !pos) continue;
    if (env.state.phase !== 'AFPh' || p.side !== env.state.attacker) return `${u} is Climbing: it may fire only in its AFPh (ASLRB B11.431)`;
    const range = inherentOf(env, p)?.range ?? 0;
    if (map.distance(pos.lower, hexOfLoc(target)) > range) return `${u} is Climbing: never beyond its Normal Range of ${range} (ASLRB B11.431)`;
  }
  return null;
}

export const aslClimbingModule: RuleModule = {
  id: 'asl.climbing',
  ref: 'ASLRB B11.4-B11.434',
  summary: 'Climbing a cliff hexside: Climb counters per level at a vertex, all MF, the Falling DR, Hazardous Movement, fire only in the AFPh, the advance off the counter.',
  requires: ['sk1.movement', 'sk1.fire', 'sk1.advance', 'asl.cliffs'],
  install(r) {
    r.event<{ units: PieceId[]; loc: LocId; dir: 'up' | 'down' }>({ type: CLIMB_EVENT, apply() {} });
    r.event<ClimbDr>({ type: CLIMB_DR_EVENT, apply() {} });

    // ---------------------------------------------------------------- the Climb counter's Location
    r.contribute({
      id: 'asl.climb.locations',
      query: 'hex.locations',
      ref: 'ASLRB B11.43',
      apply: (v, { hex }, env) => {
        const extra = climbLocsByHex(env).get(hex);
        return extra?.length ? [...v, ...extra.filter((l) => !v.includes(l))] : v;
      },
    });
    r.contribute({ id: 'asl.climb.height', query: 'loc.height', ref: 'ASLRB B11.43', layer: 50, apply: (v, { loc }, env) => climbOf(env, loc)?.level ?? v });
    // B11.432: from the counter, only off it into the lower hex or across into the upper one.
    r.contribute({
      id: 'asl.climb.adjacent',
      query: 'loc.adjacent',
      ref: 'ASLRB B11.432',
      layer: 50,
      apply: (v, { loc }, env) => {
        const pos = climbOf(env, loc);
        return pos ? [pos.lower, pos.upper] : v;
      },
    });
    // B11.42, B11.431: LOS to and from the Climbing vertex; none through the cliff from beyond it.
    r.contribute({
      id: 'asl.climb.los',
      query: 'los.trace',
      ref: 'ASLRB B11.42, B11.431',
      layer: 1,
      apply(v, c, env) {
        const from = climbOf(env, c.from);
        const to = climbOf(env, c.to);
        if (!from && !to) return v;
        for (const [pos, other] of [
          [from, c.to],
          [to, c.from],
        ] as const) {
          if (!pos) continue;
          const oh = hexOfLoc(other);
          if (oh !== pos.lower && oh !== pos.upper && beyondCliff(env, pos, oh)) return { clear: false, hindrance: 0, parts: [], blockedBy: 'the cliff face: no LOS to a Climbing unit through the hexside it Climbs (ASLRB B11.42)' };
        }
        const fromAt = from && c.fromAt === undefined ? { vertex: climbVertex(from) } : undefined;
        const toAt = to && c.toAt === undefined ? { vertex: climbVertex(to) } : undefined;
        if (!fromAt && !toAt) return v;
        return env.query('los.trace', { ...c, ...(fromAt ? { fromAt } : {}), ...(toAt ? { toAt } : {}) }, v);
      },
    });

    // ---------------------------------------------------------------- the Climb (B11.41, B11.43)
    r.action<Action & ClimbAction>({
      type: 'move.climb',
      decisionKinds: [PHASE_DECISION],
      legal: (env) => (env.state.phase === 'MPh' ? climbOptions(env).filter((a) => !climbIllegal(env, a)) : []),
      validate: (env, a) => climbIllegal(env, a),
      resolve: (ctx, a) => climb(ctx, a),
    });
    r.procedure<MoveFinishFn>(MOVE_FINISH, (next) => (ctx) => {
      const ms = moveState(ctx);
      if (ms?.climb) fallingDrs(ctx, ms.climb.dir, ms.units);
      next?.(ctx);
    });
    // A Climbing stack starts only as itself, and moves only by Climbing.
    r.contribute({
      id: 'asl.climb.start',
      query: 'move.cannotStart',
      ref: 'ASLRB B11.4, B11.43',
      apply(v, { units, doubleTime, manhandle }, env) {
        if (v) return v;
        const at = units.map((u) => locOf(env.state, pieceOf(env, u)));
        if (!at.some((l) => isClimbLoc(l))) return null;
        if (new Set(at).size > 1) return 'A Climbing unit moves only with the units on its Climb counter (ASLRB B11.4)';
        if (doubleTime || manhandle) return 'A Climbing unit only Climbs (ASLRB B11.4)';
        return null;
      },
    });
    r.contribute({
      id: 'asl.climb.step',
      query: 'move.stepIllegal',
      ref: 'ASLRB B11.4',
      layer: -6,
      apply: (v, { ms }) => (ms.sub && RE.test(ms.sub) ? 'A Climbing unit may perform no other form of movement: Climb up or down (ASLRB B11.4)' : v),
    });
    r.contribute({ id: 'asl.climb.smoke', query: 'move.smokeIllegal', ref: 'ASLRB B11.4', apply: (v, { ms }) => v ?? (ms.sub && RE.test(ms.sub) ? 'A Climbing unit may do nothing but Climb (ASLRB B11.4)' : null) });
    // B11.434: CX while on the counter, though the MPh takes the CX counter off.
    r.on<{ phase: string }>({
      id: 'asl.climb.cx',
      event: 'turn.phaseStarted',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'MPh') return;
        for (const p of Object.values(ctx.state.pieces).sort(byId)) if (p.side === ctx.state.attacker && !isCx(p) && climbingAt(ctx, p)) setTags(ctx, p.id, { [T.cx]: true });
      },
    });

    // ---------------------------------------------------------------- what a Climbing unit may not do (B11.4)
    r.contribute({
      id: 'asl.climb.busy',
      query: 'unit.actionIllegal',
      ref: 'ASLRB B11.4',
      apply(v, { unit }, env) {
        if (v) return v;
        const p = env.state.pieces[unit];
        if (!p || !climbingAt(env, p)) return null;
        const own = p.side === env.state.attacker;
        if (own && (env.state.phase === 'MPh' || env.state.phase === 'AFPh' || env.state.phase === 'APh')) return null;
        return `${unit} is Climbing: no Prep Fire, Defensive Fire or other act while on a Climb counter (ASLRB B11.4, B11.431)`;
      },
    });
    r.contribute({
      id: 'asl.climb.transfer',
      query: 'transfer.illegal',
      ref: 'ASLRB B11.4',
      apply: (v, { from, to }, env) => v ?? (isClimbing(env, from) || isClimbing(env, to) ? 'A Climbing unit may not transfer a SW (ASLRB B11.4)' : null),
    });
    r.contribute({ id: 'asl.climb.recover', query: 'recover.illegal', ref: 'ASLRB B11.4', apply: (v, { unit }, env) => v ?? (isClimbing(env, unit) ? 'A Climbing unit may not recover a SW (ASLRB B11.4)' : null) });
    r.contribute({
      id: 'asl.climb.morale',
      query: 'morale.exempt',
      ref: 'ASLRB B11.4, B11.42',
      apply: (v, { unit, kind }, env) => v || ((kind === 'pin' || kind === 'llmc' || kind === 'lltc') && isClimbing(env, unit)),
    });
    // B11.42: broken, wounded or berserk while Climbing: eliminated. B11.43: unpossessed equipment on a counter: eliminated.
    r.on<{ id: PieceId; tags: Record<string, unknown> }>({
      id: 'asl.climb.fallen',
      event: 'piece.tagged',
      handler(ctx, ev) {
        const { id, tags } = ev.payload;
        const p = ctx.state.pieces[id];
        if (!p || p.loc.kind !== 'hex' || !climbingAt(ctx, p)) return;
        if (tags[T.broken] === true || tags[BERSERK] === true || (typeof tags[T.wounds] === 'number' && (tags[T.wounds] as number) > 0)) dropOff(ctx, id, 'broken, wounded or berserk while Climbing (ASLRB B11.42)');
      },
    });
    r.on<{ id: PieceId }>({
      id: 'asl.climb.equipment',
      event: 'piece.moved',
      handler(ctx, ev) {
        const p = ctx.state.pieces[ev.payload.id];
        if (!p || p.loc.kind !== 'hex' || !p.loc.sub || !RE.test(p.loc.sub)) return;
        const d = defOf(ctx, p);
        if (d.kind === 'sw' || d.kind === 'gun') ctx.emit('piece.eliminated', { id: p.id, reason: 'unpossessed on a Climb counter (ASLRB B11.43)' });
      },
    });

    // ---------------------------------------------------------------- fire by Climbing units (B11.4, B11.431)
    r.contribute({ id: 'asl.climb.fire', query: 'fire.illegal', ref: 'ASLRB B11.4, B11.431', apply: (v, { decl }, env) => v ?? climberFireIllegal(env, decl.units, decl.sw, decl.target) });
    r.contribute({
      id: 'asl.climb.ordnance',
      query: 'ordnance.illegal',
      ref: 'ASLRB B11.4',
      apply(v, { shot }, env) {
        if (v) return v;
        const w = env.state.pieces[shot.weapon];
        const holder = w?.loc.kind === 'held' ? env.state.pieces[w.loc.by] : undefined;
        return holder && climbingAt(env, holder) ? `${holder.id} is Climbing: it may not use a SW (ASLRB B11.4)` : null;
      },
    });

    // ---------------------------------------------------------------- fire at Climbing units (B11.42)
    const atClimber = (env: QueryEnv, target: LocId) => isClimbLoc(target);
    r.suppress<'fire.drm'>({
      id: 'asl.climb.noTem',
      query: 'fire.drm',
      target: 'sk1.drm.tem',
      ref: 'ASLRB B11.42',
      label: 'Climbing: no favourable TEM (B11.42)',
      when: ({ attack }, env) => atClimber(env, attack.target) && env.query('hex.tem', { hex: attack.target }, 0) > 0,
    });
    r.suppress<'fire.drm'>({ id: 'asl.climb.noHa', query: 'fire.drm', target: 'sk2.drm.height-advantage', ref: 'ASLRB B11.42', when: ({ attack }, env) => atClimber(env, attack.target) });
    r.suppress<'fire.drm'>({ id: 'asl.climb.noFfmo', query: 'fire.drm', target: 'sk1.drm.ffmo', ref: 'ASLRB A4.62, B11.42', when: ({ attack }, env) => atClimber(env, attack.target) });
    r.suppress<'fire.drm'>({ id: 'asl.climb.noFfnam', query: 'fire.drm', target: 'sk1.drm.ffnam', ref: 'ASLRB A4.62, B11.42', when: ({ attack }, env) => atClimber(env, attack.target) });
    r.suppress<'ordnance.thDrm'>({ id: 'asl.climb.noTemTh', query: 'ordnance.thDrm', target: 'sk2.th.tem', ref: 'ASLRB B11.42', when: (sc, env) => atClimber(env, sc.target) && env.query('hex.tem', { hex: sc.target }, 0) > 0 });
    r.suppress<'ordnance.thDrm'>({ id: 'asl.climb.noHaTh', query: 'ordnance.thDrm', target: 'sk2.th.heightAdvantage', ref: 'ASLRB B11.42', when: (sc, env) => atClimber(env, sc.target) });
    r.contribute({
      id: 'asl.climb.hazardous',
      query: 'fire.unitDrm',
      ref: 'ASLRB A4.62, B11.42',
      label: '-2 Hazardous Movement (Climbing, ASLRB B11.42)',
      when: ({ unit }, env) => isClimbing(env, unit),
      apply: (v) => v - 2,
    });
    r.contribute({
      id: 'asl.climb.indirect',
      query: 'fire.immune',
      ref: 'ASLRB B11.42',
      apply(v, { attack, unit }, env) {
        if (v || !attack.ordnance?.indirect) return v;
        const pos = climbingAt(env, env.state.pieces[unit]);
        return !!pos && climbIndirectImmune(env, attack, pos);
      },
    });

    // ---------------------------------------------------------------- the advance off the counter (B11.432, B11.434)
    r.contribute({
      id: 'asl.climb.advance',
      query: 'advance.illegal',
      ref: 'ASLRB B11.432',
      layer: -5,
      apply(v, { units, to }, env) {
        const pos = climbingAt(env, env.state.pieces[units[0]!]);
        if (!pos) return v;
        if (to === pos.upper && pos.level === levelOf(env, pos.upper)) return v;
        if (to === pos.lower && pos.level === levelOf(env, pos.lower)) return v;
        return to === pos.upper ? 'Not yet at the top of the cliff: Climb on in the MPh (ASLRB B11.432)' : 'Not yet at the foot of the cliff: Climb on in the MPh (ASLRB B11.432)';
      },
    });
    r.contribute({ id: 'asl.climb.advanceCost', query: 'advance.cost', ref: 'ASLRB B11.432', layer: 900, apply: (v, { unit }, env) => (isClimbing(env, unit) ? 0 : v) });
    r.contribute({ id: 'asl.climb.advanceCx', query: 'advance.cx', ref: 'ASLRB B11.432', layer: 900, apply: (v, { unit }, env) => (isClimbing(env, unit) ? false : v) });
    r.procedure<AdvanceEnterFn>(AP.enter, (next) => (ctx, a) => {
      const off = a.units.filter((u) => isClimbing(ctx, u));
      next!(ctx, a);
      for (const u of off) {
        const p = ctx.state.pieces[u];
        if (p && p.loc.kind === 'hex' && !climbingAt(ctx, p) && !isCx(p)) setTags(ctx, u, { [T.cx]: true });
      }
    });
  },
};
