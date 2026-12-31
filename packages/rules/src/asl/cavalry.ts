import { Layer, type Action, type Ctx, type Piece, type PieceId, type QueryEnv, type RuleModule } from '@asl/engine';
import { entrenchmentKnownTo } from './entrenchments';
import { PHASE_DECISION } from '../common/turn';
import { byId, defOf, isPersonnelDef, statics } from '../common/pieces';
import type { HorseDef } from '../common/statics';
import { hexOfLoc, isGroundLoc, locOf } from '../common/location';
import { moveState } from '../sk1/moveState';
import { MOVE_ENTER, moveInternals, ppCarried, type MoveEnterFn, type MoveState } from '../sk1/movement';
import { T, isBroken, isCx, pieceOf, setTags, smc } from '../sk1/status';
import { terrainOf, isWoodsRoad } from '../sk1/terrain';
import { abruptChange } from './abruptElevation';
import { wireKnownTo } from './wire';
import { revealFortification, shownCounter, wireAt } from './fortifications';
import { isWaterObstacle } from './water';
import { plowedHexside } from './winterGround';
import { weatherOf } from '../sk1/weather';

/*
 * Cavalry (ASLRB A13): a Personnel unit Riding a Horse. The mounted unit carries a lasting `cav.horse` tag naming its
 * Horse, which shares its Location and goes wherever its Riders go.
 *
 * Built here:
 * - A13.1 "Cavalry is any Personnel unit Riding a horse"; "The instant Cavalry dismounts it is treated as Infantry with a
 *   separate Horse counter"; any Personnel may mount (A13.1 "qualified Cavalry").
 * - A13.2 stacking as Infantry; Horses never count (`asl/overstacking.ts` counts Personnel only).
 * - A13.3 MF by the Cavalry column of the Terrain Chart (`move.cost`): Open Ground, orchard and road 1, grain 1½, brush and
 *   shellholes 2, woods 4 (1 along a road), buildings and rubble NA (Bypass along them stays open, A13.3, D.2), Wire NA
 *   (B26.42): Wire the moving side knows of is refused; Wire still hidden from it is found by the attempt (A12.33: the
 *   Cavalry at its edge is a Good Order enemy ground unit with a LOS to its Location), the step not taken and nothing
 *   spent. No leader MF bonus to Cavalry (`move.leaderBonusOk`); a Cavalry leader still gives it to Infantry (A4.12).
 * - A13.31 (dis)mounting during the MPh, never in the APh: one MF of the unit's basic 4-MF allotment, plus one per 25% of
 *   the horse's current allotment it used/lost this MPh (mounting) or while he rode it (dismounting, as the EX reads);
 *   the horse loses 25% of its allotment per MF the Infantry unit expended since its last (dis)mounting, that MF
 *   included. A horse that moved (or was dismounted) this MPh may not be mounted again in it (`horseMoved`).
 * - A13.32 capacity: a three-horse counter one squad-equivalent plus any SMC, two horses a HS-equivalent plus ≤ 4 SMC, one
 *   horse one or two SMC.
 * - A13.33 a mounted unit carries no more than its own IPC (so a Cavalry SMC lends none).
 * - A13.34 a Horse's 12 MF; A13.36 Gallop: +8 (20) declared before the stack spends any MF, +4 during the MPh, a CX
 *   counter on the Horse (`cavGallop`); not if the Horse was CX this turn (CX that came off as this MPh began included:
 *   Q&A to A4.5, A4.51 & A13.36). Galloping Cavalry may not Bypass, enter woods other than along a road, nor cross an
 *   Abrupt Elevation Change.
 * - A13.5 no Assault Movement mounted, nor after dismounting that Player Turn (`cavDismounted`); A4.5/A4.63 no Double
 *   Time or Dash mounted (the Gallop is Cavalry's).
 * - A13.7 no horse moves in the APh or RtPh (mounted units are offered no advance).
 * Fire, morale and the ★ Vehicle line for horses are `asl/cavalryFire.ts`; the Charge is `asl/cavalryCharge.ts`.
 */

export const CAV_HORSE = 'cav.horse';
export const HORSE_MOVED = 'horseMoved';
export const CAV_GALLOP = 'cavGallop';
export const CAV_DISMOUNTED = 'cavDismounted';
/** This MPh's (dis)mounting arithmetic (A13.31), by unit: Infantry MF used, and the horse MF already used when he mounted. */
export const CAV_MPH = 'asl.cav.mph';
export const CAV_MOUNT_EVENT = 'asl.cav.mount';
export const CAV_GALLOP_EVENT = 'asl.cav.gallop';
/** Cavalry that tried to enter a Wire Location hidden from its side (B26.42, A12.33): the Wire is revealed, the step not taken. */
export const CAV_WIRE_REFUSED_EVENT = 'asl.cav.wireRefused';
/** (ctx, units, horse) => PieceId: the Horse counter `units` actually ride when they mount `horse` (A13.32 splitting); `horse` by default. */
export const CAV_MOUNT_HORSE = 'asl.cav.mountHorse';
/** A13.31 "the basic 4-MF allotment of any Infantry unit". */
const BASIC_MF = 4;

export interface CavMph {
  inf: Record<PieceId, number>;
  base: Record<PieceId, number>;
}
export interface CavMountEvent {
  units: PieceId[];
  horse: PieceId;
  mounted: boolean;
  cost: number;
  horseLoss: number;
}
export type CavAction =
  | (Action & { type: 'cav.mount'; units: PieceId[]; horse: PieceId })
  | (Action & { type: 'cav.dismount'; units: PieceId[] })
  | (Action & { type: 'cav.gallop'; horse: PieceId });

/** The Horse `unit` rides, or null. */
export function horseOf(env: QueryEnv, unit: PieceId): PieceId | null {
  const h = env.state.pieces[unit]?.tags[CAV_HORSE];
  return typeof h === 'string' ? h : null;
}

/** Whether `unit` is Cavalry (ASLRB A13.1): Personnel Riding a Horse. */
export function isCavalry(env: QueryEnv, unit: PieceId): boolean {
  return horseOf(env, unit) !== null;
}

/** The units Riding `horse`. */
export function ridersOf(env: QueryEnv, horse: PieceId): PieceId[] {
  return Object.values(env.state.pieces)
    .filter((p) => p.tags[CAV_HORSE] === horse && p.loc.kind !== 'eliminated')
    .map((p) => p.id)
    .sort();
}

export const horseDef = (env: QueryEnv, id: PieceId): HorseDef | null => {
  const p = env.state.pieces[id];
  const d = p && defOf(env, p);
  return d && d.kind === 'horse' ? (d as HorseDef) : null;
};
export const isHorse = (env: QueryEnv, id: PieceId): boolean => !!horseDef(env, id);

/** The Horses in a Location (mounted or not). */
export const horsesAt = (env: QueryEnv, loc: string): Piece[] =>
  Object.values(env.state.pieces)
    .filter((p) => isHorse(env, p.id) && p.loc.kind === 'hex' && locOf(env.state, p) === loc)
    .sort(byId);

/** A Horse's current MF allotment: 12, or 16/20 Galloping (A13.34, A13.36). */
export function horseAllotment(env: QueryEnv, horse: PieceId): number {
  const d = horseDef(env, horse);
  const g = env.state.pieces[horse]?.tags[CAV_GALLOP];
  return (d?.mf ?? 12) + (typeof g === 'number' ? g : 0);
}
export const isGalloping = (p: Piece | undefined): boolean => typeof p?.tags[CAV_GALLOP] === 'number';

/** HS-equivalents of an MMC: a squad 2, a HS or crew 1. */
const mmcSize = (env: QueryEnv, p: Piece): number => {
  const d = defOf(env, p);
  return d.kind === 'squad' ? 2 : d.kind === 'hs' || d.kind === 'crew' ? 1 : 0;
};

/** Why `units` may not all Ride Horse `horse` (A13.32), or null. */
export function horseCapacityIllegal(env: QueryEnv, horse: PieceId, units: PieceId[]): string | null {
  const d = horseDef(env, horse);
  if (!d) return 'Not a Horse counter';
  const ps = units.map((u) => pieceOf(env, u));
  const mmcs = ps.filter((p) => !smc(env, p));
  const smcs = ps.length - mmcs.length;
  const size = mmcs.reduce((n, p) => n + mmcSize(env, p), 0);
  if (d.size === 3) return mmcs.length > 1 || size > 2 ? 'A squad Horse counter carries one squad-equivalent and any SMC (ASLRB A13.32)' : null;
  if (d.size === 2) return mmcs.length > 1 || size > 1 ? 'A HS Horse counter carries a HS-equivalent and up to four SMC (ASLRB A13.32)' : smcs > 4 ? 'A HS Horse counter carries up to four SMC (ASLRB A13.32)' : null;
  return mmcs.length ? 'A single horse carries only SMC (ASLRB A13.32)' : smcs > 2 ? 'A single horse carries one or two SMC (ASLRB A13.32)' : null;
}

const mph = (env: QueryEnv): CavMph => (env.state.ext[CAV_MPH] as CavMph | undefined) ?? { inf: {}, base: {} };

/** The Infantry MF `unit` has used of its basic 4 this MPh (A13.31). */
function infUsed(env: QueryEnv, ms: MoveState, unit: PieceId): number {
  const r = mph(env);
  if (isCavalry(env, unit)) return r.inf[unit] ?? 0;
  return r.inf[unit] ?? ms.spent[unit] ?? 0;
}

/** The Infantry MF a (dis)mounting costs `unit` (A13.31): one, plus one per 25% of the horse's allotment counted. */
function mountCost(env: QueryEnv, ms: MoveState, unit: PieceId, horse: PieceId, mounting: boolean): { cost: number; horseLoss: number } {
  const allot = horseAllotment(env, horse);
  const quarter = allot / 4;
  // Mounting: the horse MF used/lost this MPh; dismounting: those it expended while he rode it (the A13.31 EX).
  const counted = mounting ? horseUsed(env, horse) : Math.max(0, (ms.spent[unit] ?? 0) - (mph(env).base[unit] ?? 0));
  const loss = Math.ceil(counted / quarter - 1e-9);
  // The horse loses 25% per Infantry MF expended since the last (dis)mounting, this one included.
  const sinceInf = mounting ? infUsed(env, ms, unit) - (mph(env).inf[unit] ?? 0) : 0;
  return { cost: 1 + loss, horseLoss: quarter * (sinceInf + 1) };
}

/** The MF Horse `horse` used or lost this MPh (A13.31): its Riders' spent MF while it moves, else its record. */
function horseUsed(env: QueryEnv, horse: PieceId): number {
  const ms = moveState(env);
  const riders = ridersOf(env, horse);
  if (ms && riders.length && riders.every((u) => ms.units.includes(u))) return Math.max(...riders.map((u) => ms.spent[u] ?? 0));
  const used = env.state.pieces[horse]?.tags[HORSE_MOVED];
  return typeof used === 'number' ? used : 0;
}

/** Why `units` of the moving stack may not mount `horse` now (A13.31, A13.32, A13.33), or null. */
export function mountIllegal(env: QueryEnv, units: PieceId[], horse: PieceId): string | null {
  if (env.state.phase !== 'MPh') return env.state.phase === 'APh' ? 'No (dis)mounting in the APh (ASLRB A13.31)' : 'Horses are mounted in the MPh (ASLRB A13.31)';
  const ms = moveState(env);
  if (!ms || ms.vehicle || !ms.hex) return 'Mount as part of a stack\'s move';
  if (!units.length || units.some((u) => !ms.units.includes(u))) return 'Only units of the moving stack mount';
  const h = env.state.pieces[horse];
  if (!h || !isHorse(env, horse)) return 'Not a Horse counter';
  if (h.side !== env.state.attacker) return 'Not your Horse';
  if (h.loc.kind !== 'hex' || locOf(env.state, h) !== locOf(env.state, pieceOf(env, units[0]!))) return 'The Horse is not in the stack\'s Location';
  if (h.tags[HORSE_MOVED] !== undefined) return 'A horse that moved this MPh may not be mounted (ASLRB A13.31)';
  for (const u of units) {
    const p = pieceOf(env, u);
    if (!isPersonnelDef(defOf(env, p))) return 'Only Personnel mount a Horse (ASLRB A13.1)';
    if (isCavalry(env, u)) return 'Already mounted';
    if (isBroken(p)) return 'A broken unit may not mount';
    if (ppCarried(env, u) > env.query('unit.ipc', { unit: u }, 0)) return 'Cavalry carries no more than its IPC (ASLRB A13.33)';
  }
  const cap = horseCapacityIllegal(env, horse, [...ridersOf(env, horse), ...units]);
  if (cap) return cap;
  for (const u of units) {
    const { cost } = mountCost(env, ms, u, horse, true);
    if (infUsed(env, ms, u) + cost > BASIC_MF) return `Mounting costs ${cost} MF of the basic four: not enough left (ASLRB A13.31)`;
  }
  return null;
}

/** Why `units` of the moving stack may not dismount now (A13.31), or null. */
export function dismountIllegal(env: QueryEnv, units: PieceId[]): string | null {
  if (env.state.phase !== 'MPh') return env.state.phase === 'APh' ? 'No (dis)mounting in the APh (ASLRB A13.31)' : 'Horses are dismounted in the MPh (ASLRB A13.31)';
  const ms = moveState(env);
  if (!ms || ms.vehicle || !ms.hex) return 'Dismount as part of a stack\'s move';
  if (!units.length || units.some((u) => !ms.units.includes(u))) return 'Only units of the moving stack dismount';
  if (!isGroundLoc(locOf(env.state, pieceOf(env, units[0]!))!)) return 'Dismount at ground level';
  for (const u of units) {
    const horse = horseOf(env, u);
    if (!horse) return 'Not mounted';
    const { cost, horseLoss } = mountCost(env, ms, u, horse, false);
    if (infUsed(env, ms, u) + cost > BASIC_MF) return `Dismounting costs ${cost} MF of the basic four: not enough left (ASLRB A13.31)`;
    if (horseUsed(env, horse) + horseLoss > horseAllotment(env, horse)) return `Dismounting costs the horse ${horseLoss} MF it no longer has (ASLRB A13.31)`;
  }
  return null;
}

/** Terrain a Galloping horse may not enter, nor declare a Gallop in (A13.36): matched by terrain id. */
const GALLOP_NA = ['marsh', 'crag', 'graveyard', 'stream-deep', 'deep-stream'];

/** Why `horse`'s Riders may not declare a Gallop now (A13.36), or null. */
export function gallopIllegal(env: QueryEnv, horse: PieceId): string | null {
  if (env.state.phase !== 'MPh') return 'A Gallop is declared in the MPh (ASLRB A13.36)';
  const h = env.state.pieces[horse];
  if (!h || !isHorse(env, horse)) return 'Not a Horse counter';
  if (h.side !== env.state.attacker) return 'Not your Horse';
  const riders = ridersOf(env, horse);
  if (!riders.length) return 'Only Cavalry Gallops (ASLRB A13.36)';
  if (isGalloping(h)) return 'Already Galloping (ASLRB A13.36)';
  if (isCx(h) || h.tags['cxPrev'] !== undefined) return 'The horse was CX this turn: no Gallop (ASLRB A13.36; Q&A to A4.5, A4.51 & A13.36)';
  if (h.loc.kind === 'hex' && (isWaterObstacle(env, h.loc.hex) || GALLOP_NA.some((n) => terrainOf(env, (h.loc as { hex: string }).hex).id.startsWith(n)))) return 'No Gallop declared in a marsh, deep stream or fordable Water Obstacle (ASLRB A13.36)';
  // E3.733: "Gallop is allowed only if used entirely across plowed road hexsides": with none out of its hex, a Gallop could
  // never be used.
  if (h.loc.kind === 'hex' && weatherOf(env).ground === 'deepSnow') {
    const at = h.loc.hex;
    if (!statics(env).map.neighbors(at).some((n) => plowedHexside(env, at, n))) return 'In Deep Snow Cavalry Gallops only across plowed road hexsides (ASLRB E3.733)';
  }
  const ms = moveState(env);
  if (ms && riders.some((u) => ms.units.includes(u))) {
    // D2.7: after an entry that took ALL its MF (a Drift crossing, E3.752) "further movement is NA even if ... Gallop is
    // declared".
    const all = riders.map((u) => env.query('move.allCostEntered', { unit: u }, null)).find((x) => !!x);
    return all ? `ALL MF spent (${all}): no further movement, even by a Gallop (ASLRB D2.7, E3.752)` : null;
  }
  if (ms) return 'Finish moving the current stack first';
  if (h.tags[HORSE_MOVED] !== undefined || riders.some((u) => pieceOf(env, u).tags[T.moved])) return 'Its Riders have already moved this MPh';
  return null;
}

/** Why the moving stack's Cavalry may not step into `to` (A13.3, A13.36, B26.42), or null. */
function cavalryStepIllegal(env: QueryEnv, ms: MoveState, to: string): string | null {
  const riders = ms.units.filter((u) => isCavalry(env, u));
  if (!riders.length || !ms.hex) return null;
  const hex = hexOfLoc(to);
  if (!isGroundLoc(to)) return 'Cavalry stays at ground level (ASLRB A13.3)';
  if (wireKnownTo(env, hex, env.state.attacker)) return 'Cavalry may not enter a Wire Location (ASLRB B26.42)';
  if (riders.some((u) => isGalloping(pieceOf(env, horseOf(env, u)!)))) {
    const road = statics(env).map.roadHexside?.(ms.hex, hex) ?? false;
    if (terrainOf(env, hex).id.startsWith('woods') && !(road && isWoodsRoad(env, hex))) return 'Galloping Cavalry enters woods only along a road (ASLRB A13.36)';
    if (isWaterObstacle(env, hex) || GALLOP_NA.some((n) => terrainOf(env, hex).id.startsWith(n))) return 'Galloping Cavalry may not enter a marsh, crag, graveyard, deep stream or fordable Water Obstacle (ASLRB A13.36)';
    if (Math.abs(abruptChange(env, ms.hex, hex)) >= 2) return 'Galloping Cavalry may not cross an Abrupt Elevation Change (ASLRB A13.36)';
    if (weatherOf(env).ground === 'deepSnow' && !plowedHexside(env, ms.hex, hex)) return 'In Deep Snow Cavalry Gallops only across plowed road hexsides (ASLRB E3.733)';
  }
  return null;
}

/** A13.3 Cavalry column MF to enter `to` (Infantry's where the chart reads the same), or null to keep Infantry's. */
function cavalryCost(env: QueryEnv, to: string, viaRoad: boolean): number | null {
  const t = terrainOf(env, to);
  if (viaRoad && isWoodsRoad(env, to)) return 1;
  if (t.building || t.id.startsWith('building') || t.id.startsWith('rubble')) return Infinity;
  if (t.id === 'woods') return 4;
  return null;
}

/** Put the moving stack's allowance and spent MF of `units` (a move-state patch). */
function patchUnits(ctx: Ctx, set: Record<PieceId, { allowance?: number; spent?: number }>) {
  const ms = moveState(ctx)!;
  const allowance = { ...ms.allowance };
  const spent = { ...ms.spent };
  for (const [u, v] of Object.entries(set)) {
    if (v.allowance !== undefined) allowance[u] = v.allowance;
    if (v.spent !== undefined) spent[u] = v.spent;
  }
  ctx.emit('sk1.move.state', { state: { ...ms, allowance, spent } });
}

function setMph(ctx: Ctx, f: (r: CavMph) => CavMph) {
  ctx.emit(CAV_MPH, { record: f(mph(ctx)) });
}

/** The Horse goes with its Riders (A13.1: the Personnel counter sits atop it). */
function followRiders(ctx: Ctx, unit: PieceId) {
  const p = ctx.state.pieces[unit];
  const horse = horseOf(ctx, unit);
  if (!p || !horse) return;
  const h = ctx.state.pieces[horse];
  if (!h || h.loc.kind === 'eliminated') return;
  if (p.loc.kind !== 'hex') return;
  // The whole Location, its sub-position too (a Horse sits beneath its Riders).
  if (JSON.stringify(h.loc) === JSON.stringify(p.loc)) return;
  ctx.emit('piece.moved', { id: horse, loc: { ...p.loc } });
}

/** Declare `horse`'s Gallop (A13.36; `gallopIllegal` checked by the caller): +8 MF before its Riders spend any, else +4; CX on the Horse. */
export function declareGallop(ctx: Ctx, horse: PieceId) {
  const ms = moveState(ctx);
  const moving = !!ms && ridersOf(ctx, horse).some((u) => ms.units.includes(u));
  const fresh = !moving || ridersOf(ctx, horse).every((u) => (ms!.spent[u] ?? 0) === 0);
  const add = fresh ? 8 : 4;
  // Declared after the stack started and before it spent any MF: taking the move back (`move.cancel`) takes the Gallop and
  // its CX back too.
  if (moving && ms!.cancel) {
    const h = pieceOf(ctx, horse);
    const was = { [CAV_GALLOP]: h.tags[CAV_GALLOP] ?? null, [T.cx]: h.tags[T.cx] ?? null, ...(ms!.cancel.tags[horse] ?? {}) };
    ctx.emit('sk1.move.state', { state: { ...ms!, cancel: { ...ms!.cancel, tags: { ...ms!.cancel.tags, [horse]: was } } } });
  }
  setTags(ctx, horse, { [CAV_GALLOP]: add, [T.cx]: true });
  ctx.emit(CAV_GALLOP_EVENT, { horse, add, riders: ridersOf(ctx, horse) });
  if (moving) patchUnits(ctx, Object.fromEntries(ridersOf(ctx, horse).filter((u) => ms!.units.includes(u)).map((u) => [u, { allowance: (ms!.allowance[u] ?? 0) + add }])));
}

export const aslCavalryModule: RuleModule = {
  id: 'asl.cavalry',
  ref: 'ASLRB A13-A13.36, A13.7',
  summary: 'Cavalry: Personnel Riding Horses, (dis)mounting by the A13.31 arithmetic, the Cavalry MF column, 12 MF and the Gallop.',
  requires: ['sk1.movement'],
  install(r) {
    r.event<{ record: CavMph | null }>({
      type: CAV_MPH,
      apply(d, { record }) {
        if (record && (Object.keys(record.inf).length || Object.keys(record.base).length)) d.ext[CAV_MPH] = record;
        else delete d.ext[CAV_MPH];
      },
    });
    r.event({ type: CAV_MOUNT_EVENT, apply() {} });
    r.event({ type: CAV_GALLOP_EVENT, apply() {} });
    r.procedure<(c: Ctx, units: PieceId[], horse: PieceId) => PieceId>(CAV_MOUNT_HORSE, () => (_c, _u, horse) => horse);

    const mounted = (env: QueryEnv, u: PieceId) => isCavalry(env, u);
    // A13.34/A13.36: a mounted unit moves on its Horse's allotment; no Double Time, wounds or portage change it.
    r.contribute({ id: 'asl.cav.mf', query: 'unit.mf', layer: 180, ref: 'ASLRB A13.34, A13.36', when: ({ unit }, env) => mounted(env, unit), apply: (_v, { unit }, env) => horseAllotment(env, horseOf(env, unit)!) });
    // A11.71: Cavalry that survive their initial round of CC are not required to remain in Melee: they may move out of the
    // Melee Location mounted in their next MPh (or dismount and stay).
    // A12.2: concealment applies to Cavalry and horses alike: a Horse is seen only when the units Riding it are (a "?" over
    // the Cavalry covers its Horse; a hidden Horse would tell the stack is Cavalry, and so real).
    r.contribute({
      id: 'asl.cav.horseSeen',
      query: 'piece.visibleTo',
      layer: 2,
      ref: 'ASLRB A12.2',
      apply(v, { piece, viewer }, env) {
        const p = env.state.pieces[piece];
        if (!v || !p || p.side === viewer || !isHorse(env, piece)) return v;
        return ridersOf(env, piece).every((u) => env.query('piece.visibleTo', { piece: u, viewer }, true));
      },
    });
    r.contribute({ id: 'asl.cav.meleeFree', query: 'move.meleeFree', ref: 'ASLRB A11.71', apply: (v, { unit }, env) => v || mounted(env, unit) });
    r.contribute({ id: 'asl.cav.noLeaderBonus', query: 'move.leaderBonusOk', ref: 'ASLRB A13.3', apply: (v, { unit }, env) => v && !mounted(env, unit) });
    // A13.3 Cavalry column, over the Infantry base cost (Smoke, crest and the other additions apply on top).
    r.contribute({
      id: 'asl.cav.cost',
      query: 'move.cost',
      layer: Layer.Base + 2,
      ref: 'ASLRB A13.3, B13.4, Terrain Chart',
      when: ({ unit }, env) => mounted(env, unit),
      apply: (v, { to, viaRoad, loc }, env) => (loc && !isGroundLoc(loc) ? Infinity : (cavalryCost(env, to, viaRoad) ?? v)),
    });
    // B27.43: foxholes "slow down other vehicles and Cavalry as per the Movement Costs Chart": 1 + COT MF for Cavalry
    // (row 27), a foxhole the mover knows of.
    r.contribute({
      id: 'asl.cav.foxhole',
      query: 'move.cost',
      layer: Layer.Add,
      ref: 'ASLRB B27.43, Terrain Chart',
      when: ({ unit }, env) => mounted(env, unit),
      apply: (v, { unit, to, loc }, env) => (Number.isFinite(v) && (!loc || isGroundLoc(loc)) && entrenchmentKnownTo(env, to, pieceOf(env, unit).side)?.kind === 'foxhole' ? v + 1 : v),
    });
    // B26.42 with A12.33: Cavalry entering Wire it cannot know of finds it there; the step is not taken and nothing is spent,
    // and the stack moves on knowing of it (as a vehicle does, `asl/wire.ts`).
    r.procedure<MoveEnterFn>(MOVE_ENTER, (next) => (ctx, ms, to, cost, woods, extra) => {
      const c = !ms.vehicle && isGroundLoc(to) && ms.units.some((u) => isCavalry(ctx, u)) ? wireAt(ctx, hexOfLoc(to)) : null;
      if (!c || shownCounter(c, ctx.state.attacker)) return next?.(ctx, ms, to, cost, woods, extra);
      revealFortification(ctx, c.id, 'attempt');
      ctx.emit(CAV_WIRE_REFUSED_EVENT, { units: ms.units.filter((u) => isCavalry(ctx, u)).sort(), hex: c.hex });
      moveInternals.reAskMover(ctx);
    });
    r.event<{ units: PieceId[]; hex: string }>({ type: CAV_WIRE_REFUSED_EVENT, apply() {} });
    r.contribute({
      id: 'asl.cav.stepIllegal',
      query: 'move.stepIllegal',
      layer: Layer.Clamp,
      ref: 'ASLRB A13.3, A13.36, B26.42',
      apply: (v, { ms, to }, env) => v ?? cavalryStepIllegal(env, ms, to),
    });
    // A13.36: no Bypass while Galloping (Q&A to A13.36: Galloping in woods to dismount there stays allowed).
    r.contribute({
      id: 'asl.cav.gallopBypass',
      query: 'move.bypassIllegal',
      layer: Layer.Clamp,
      ref: 'ASLRB A13.36',
      apply: (v, { ms, bypass }, env) => v ?? (bypass?.length && ms.units.some((u) => isCavalry(env, u) && isGalloping(env.state.pieces[horseOf(env, u)!])) ? 'Galloping Cavalry may not Bypass (ASLRB A13.36)' : null),
    });
    // ...nor is a Bypass step offered then.
    r.contribute({
      id: 'asl.cav.gallopBypassSteps',
      query: 'move.bypassSteps',
      layer: Layer.Clamp,
      ref: 'ASLRB A13.36',
      apply: (v, { ms }, env) => (v.length && ms.units.some((u) => isCavalry(env, u) && isGalloping(env.state.pieces[horseOf(env, u)!])) ? [] : v),
    });
    r.contribute({
      id: 'asl.cav.cannotStart',
      query: 'move.cannotStart',
      layer: Layer.Clamp,
      ref: 'ASLRB A13.3, A13.5, A4.5, A13.32',
      apply: (v, { units, doubleTime, dtUnits, assault }, env) => {
        if (v) return v;
        const cav = units.filter((u) => mounted(env, u));
        if (cav.length && doubleTime && (!dtUnits || dtUnits.some((u) => cav.includes(u)))) return 'Cavalry does not Double Time: it Gallops (ASLRB A13.36)';
        if (assault && cav.length) return 'Cavalry is not eligible for Assault Movement (ASLRB A13.5)';
        if (assault && units.some((u) => env.state.pieces[u]?.tags[CAV_DISMOUNTED] !== undefined)) return 'A unit that dismounted this Player Turn may not use Assault Movement (ASLRB A13.5)';
        for (const u of cav) {
          const horse = horseOf(env, u)!;
          if (ridersOf(env, horse).some((x) => !units.includes(x))) return 'The Riders of one Horse counter move together (ASLRB A13.32)';
          if (ppCarried(env, u) > env.query('unit.ipc', { unit: u }, 0)) return 'Cavalry carries no more than its IPC (ASLRB A13.33)';
        }
        return null;
      },
    });
    // The Riders of one Horse counter are offered as one start.
    r.contribute({
      id: 'asl.cav.startCompanions',
      query: 'move.startCompanions',
      ref: 'ASLRB A13.32',
      apply: (v, { unit }, env) => {
        const horse = mounted(env, unit) ? horseOf(env, unit) : null;
        return horse ? [...new Set([...v, ...ridersOf(env, horse).filter((u) => u !== unit)])].sort() : v;
      },
    });
    r.contribute({
      id: 'asl.cav.stopTogether',
      query: 'move.stopIllegal',
      layer: Layer.Clamp,
      ref: 'ASLRB A13.32',
      apply: (v, { ms, stopping }, env) => {
        if (v) return v;
        for (const u of stopping) {
          const horse = horseOf(env, u);
          if (horse && ridersOf(env, horse).some((x) => ms.units.includes(x) && !stopping.includes(x))) return 'The Riders of one Horse counter stop together (ASLRB A13.32)';
        }
        return null;
      },
    });
    // A13.7: no horse moves in the APh (Cavalry does not advance).
    r.contribute({ id: 'asl.cav.noAdvance', query: 'advance.illegal', layer: Layer.Clamp, ref: 'ASLRB A13.7, A13.31', apply: (v, { units }, env) => v ?? (units.some((u) => mounted(env, u)) ? 'Horses never move in the APh: Cavalry does not advance (ASLRB A13.7)' : null) });

    // The Horse follows its Riders.
    r.on<{ id: PieceId; loc: Piece['loc'] }>({
      id: 'asl.cav.follow',
      event: 'piece.moved',
      handler(ctx, ev) {
        if (horseOf(ctx, ev.payload.id)) followRiders(ctx, ev.payload.id);
      },
    });
    // A Rider no longer in his Horse's Location (eliminated, captured, removed) is no longer mounted.
    r.afterAction({
      id: 'asl.cav.consistent',
      priority: 50,
      run(ctx) {
        for (const p of Object.values(ctx.state.pieces).sort(byId)) {
          const horse = horseOf(ctx, p.id);
          if (!horse) continue;
          const h = ctx.state.pieces[horse];
          const ok = !!h && h.loc.kind === 'hex' && p.loc.kind === 'hex' && h.loc.hex === p.loc.hex;
          if (!ok) setTags(ctx, p.id, { [CAV_HORSE]: null });
        }
      },
    });

    // The MPh's bookkeeping ends with it.
    r.on<{ phase: string }>({
      id: 'asl.cav.mphEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'MPh') return;
        if (ctx.state.ext[CAV_MPH]) ctx.emit(CAV_MPH, { record: null });
        for (const p of Object.values(ctx.state.pieces).sort(byId)) {
          if (p.tags[HORSE_MOVED] !== undefined || p.tags[CAV_GALLOP] !== undefined) setTags(ctx, p.id, { [HORSE_MOVED]: null, [CAV_GALLOP]: null });
        }
      },
    });
    r.on({
      id: 'asl.cav.turnEnd',
      event: 'turn.playerTurn',
      handler(ctx) {
        for (const p of Object.values(ctx.state.pieces).sort(byId)) if (p.tags[CAV_DISMOUNTED] !== undefined) setTags(ctx, p.id, { [CAV_DISMOUNTED]: null });
      },
    });
    // A Horse whose Riders spent MF has moved: its MF used stay on record (no remounting a moved horse, A13.31).
    r.on<{ state: MoveState | null }>({
      id: 'asl.cav.horseMoved',
      event: 'sk1.move.state',
      handler(ctx, ev) {
        const ms = ev.payload.state;
        if (!ms) return;
        for (const u of ms.units) {
          const horse = horseOf(ctx, u);
          if (!horse) continue;
          const used = ms.spent[u] ?? 0;
          const h = ctx.state.pieces[horse];
          if (used > 0 && h && h.tags[HORSE_MOVED] !== used) setTags(ctx, horse, { [HORSE_MOVED]: used });
        }
      },
    });

    r.action<CavAction & { type: 'cav.mount' }>({
      type: 'cav.mount',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const ms = moveState(env);
        // A concealed moving stack's units are hidden from the other side's view (A12.1): nothing to mount there.
        if (!ms || ms.vehicle || !ms.hex || env.state.phase !== 'MPh' || !ms.units.length) return [];
        const loc = locOf(env.state, pieceOf(env, ms.units[0]!));
        if (!loc) return [];
        const out: CavAction[] = [];
        for (const h of horsesAt(env, loc).filter((x) => x.side === env.state.attacker)) {
          const foot = ms.units.filter((u) => !isCavalry(env, u) && !isBroken(pieceOf(env, u)));
          // Each MMC with the SMC of the stack, or each unit alone.
          for (const u of foot) if (!mountIllegal(env, [u], h.id)) out.push({ type: 'cav.mount', units: [u], horse: h.id } as CavAction);
          if (foot.length > 1 && !mountIllegal(env, foot, h.id)) out.push({ type: 'cav.mount', units: foot, horse: h.id } as CavAction);
        }
        return out;
      },
      validate: (env, a) => mountIllegal(env, a.units, a.horse),
      resolve(ctx, a) {
        const ms = moveState(ctx)!;
        const units = [...a.units].sort();
        // A13.32: a single unit on a Horse too large for it first splits it (`asl/cavalryHorses.ts`).
        a = { ...a, horse: ctx.proc<(c: Ctx, units: PieceId[], horse: PieceId) => PieceId>(CAV_MOUNT_HORSE)(ctx, units, a.horse) };
        const costs = Object.fromEntries(units.map((u) => [u, mountCost(ctx, ms, u, a.horse, true)]));
        const cost = Math.max(...units.map((u) => costs[u]!.cost));
        const horseLoss = Math.max(...units.map((u) => costs[u]!.horseLoss));
        const inf = Object.fromEntries(units.map((u) => [u, infUsed(ctx, ms, u) + costs[u]!.cost]));
        ctx.emit(CAV_MOUNT_EVENT, { units, horse: a.horse, mounted: true, cost, horseLoss } satisfies CavMountEvent);
        moveInternals.spendInPlace(ctx, ms, 1, {});
        const used = horseUsed(ctx, a.horse) + horseLoss;
        for (const u of units) setTags(ctx, u, { [CAV_HORSE]: a.horse });
        const allot = horseAllotment(ctx, a.horse);
        patchUnits(ctx, Object.fromEntries(units.map((u) => [u, { allowance: allot, spent: used }])));
        setMph(ctx, (r0) => ({ inf: { ...r0.inf, ...inf }, base: { ...r0.base, ...Object.fromEntries(units.map((u) => [u, used])) } }));
        setTags(ctx, a.horse, { [HORSE_MOVED]: used });
        moveInternals.afterMfExpenditure(ctx);
      },
    });

    r.action<CavAction & { type: 'cav.dismount' }>({
      type: 'cav.dismount',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const ms = moveState(env);
        if (!ms || ms.vehicle || env.state.phase !== 'MPh') return [];
        const cav = ms.units.filter((u) => isCavalry(env, u));
        const out: CavAction[] = [];
        if (cav.length && !dismountIllegal(env, cav)) out.push({ type: 'cav.dismount', units: cav } as CavAction);
        return out;
      },
      validate: (env, a) => dismountIllegal(env, a.units),
      resolve(ctx, a) {
        const ms = moveState(ctx)!;
        const units = [...a.units].sort();
        const set: Record<PieceId, { allowance: number; spent: number }> = {};
        const horses = new Map<PieceId, number>();
        let cost = 0;
        let horseLoss = 0;
        const infRec: Record<PieceId, number> = {};
        for (const u of units) {
          const horse = horseOf(ctx, u)!;
          const c = mountCost(ctx, ms, u, horse, false);
          cost = Math.max(cost, c.cost);
          horseLoss = Math.max(horseLoss, c.horseLoss);
          const inf = infUsed(ctx, ms, u) + c.cost;
          infRec[u] = inf;
          set[u] = { allowance: BASIC_MF, spent: inf };
          horses.set(horse, Math.max(horses.get(horse) ?? 0, horseUsed(ctx, horse) + c.horseLoss));
        }
        const horse0 = horseOf(ctx, units[0]!)!;
        ctx.emit(CAV_MOUNT_EVENT, { units, horse: horse0, mounted: false, cost, horseLoss } satisfies CavMountEvent);
        moveInternals.spendInPlace(ctx, ms, 1, {});
        for (const u of units) setTags(ctx, u, { [CAV_HORSE]: null, [CAV_DISMOUNTED]: true });
        for (const [h, used] of horses) setTags(ctx, h, { [HORSE_MOVED]: used });
        patchUnits(ctx, set);
        setMph(ctx, (r0) => {
          const base = { ...r0.base };
          for (const u of units) delete base[u];
          return { inf: { ...r0.inf, ...infRec }, base };
        });
        moveInternals.afterMfExpenditure(ctx);
      },
    });

    r.action<CavAction & { type: 'cav.gallop' }>({
      type: 'cav.gallop',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh') return [];
        const ms = moveState(env);
        const horses = new Set<PieceId>();
        for (const p of Object.values(env.state.pieces)) {
          const h = horseOf(env, p.id);
          if (h && p.side === env.state.attacker && (!ms || ms.units.includes(p.id))) horses.add(h);
        }
        return [...horses].sort().filter((h) => !gallopIllegal(env, h)).map((horse) => ({ type: 'cav.gallop', horse }) as CavAction);
      },
      validate: (env, a) => gallopIllegal(env, a.horse),
      resolve: (ctx, a) => declareGallop(ctx, a.horse),
    });
  },
};
