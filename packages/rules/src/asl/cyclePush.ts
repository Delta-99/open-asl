import type { Action, HexId, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, isPersonnelDef, defOf, statics } from '../common/pieces';
import { PHASE_DECISION } from '../common/turn';
import { MOVE_FINISH, moveInternals, moveState, ppCarried, type MoveFinishFn, type MoveState } from '../sk1/movement';
import { T, isCx, mmc, pieceOf, setTags, smc } from '../sk1/status';
import { isRoadHex, isWoodsRoad, terrainOf } from '../sk1/terrain';
import { weatherOf } from '../sk1/weather';
import { T2 } from '../sk2/status';
import { inMotion, isWreck, vehicle } from '../sk3/status';
import { cycleRiders, isMotorcycle } from './cycles';
import { plowedHexside } from './winterGround';

/*
 * Pushing a motorcycle (ASLRB D15.4): "To move they must be mounted (placed beneath) or Pushed by Infantry. A Motorcycle
 * counter may not be moved by an Infantry unit smaller than that which it can transport (excluding extra SMC). Each
 * Motorcycle counter contains an M#, and is Pushed as if it were a Gun (C10.3) [EXC: a SMC motorcycle can be Pushed by one
 * SMC, and one other SMC may help to Push it, giving a -1 DRM to its Manhandling DR (MMC Gun Pushing DRM apply normally)].
 * Motorcycles may not be moved, Pushed, mounted or dismounted during the APh."
 * - `move.pushCycle` {cycle, to}: a moving Infantry stack in the unmounted motorcycle's Location pushes it into an adjacent
 *   hex at double the MF cost (C10.3; the road rate across a road hexside into a road or Woods-Road hex, B3.4), on a
 *   Manhandling DR against its M#: below it both move and may push on; equal, both move and stop; above, neither moves and
 *   the stack's move is over. Once it has pushed, the stack moves only by pushing (it keeps the motorcycle with it).
 * - Pushers: Infantry carrying no PP (as Gun pushers, C10.3), at least one as large as the counter carries (a squad for a
 *   squad counter, a HS or crew for a HS counter, any for a single machine). No Assault Movement.
 * - The C10.3 DRM: + TEM of the hex entered (none along a road), + the MF spent, -2 across a road hexside (not in Mud or Deep
 *   Snow unless paved/plowed), +3 into/from Mud or Deep Snow (unless along a paved/plowed road), +1 CX, the helpers: -1 per
 *   other crew/HS, -2 per other squad (-1 if the only pushing MMC is a squad), at most -4; on a single machine one other SMC
 *   -1. Not built: Labor (B24.8) on a failed push, which Gun pushing keeps per Gun Location.
 * - Hazardous Movement (C10.3: -2 to fire at the stack, no FFMO/FFNAM), and TI for the pushers when the move ends (C10.3).
 * - A pushed motorcycle is marked moved: it is not mounted that MPh. It may be mounted later where it was pushed and
 *   ridden out (D15.45: restrictions apply only to entry).
 */

/** Piece tag on a motorcycle: the lead unit of the stack pushing it this MPh (D15.4); off as the MPh ends. */
export const CYCLE_PUSHER = 'cyclePushedBy';
const PROBE = 'cyclePushProbe';
export const CYCLE_PUSH_EVENT = 'asl.cycles.push';
export interface CyclePushEvent {
  cycle: PieceId;
  units: PieceId[];
  from: HexId;
  to: HexId;
  m: number;
  dr: number;
  drm: number;
  explain: { id: string; label: string }[];
  outcome: 'moved' | 'stopped' | 'failed';
}
export type CyclePushAction = Action & { type: 'move.pushCycle'; cycle: PieceId; to: HexId };

/** The motorcycle the moving stack pushes this MPh, if any. */
export function pushedCycle(env: QueryEnv, ms: MoveState): Piece | null {
  const lead = ms.units[0];
  if (!lead || ms.vehicle) return null;
  return Object.values(env.state.pieces).find((p) => p.tags[CYCLE_PUSHER] === lead && isMotorcycle(env, p.id)) ?? null;
}

const roadRate = (env: QueryEnv, ms: MoveState, to: HexId) => moveInternals.roadSideTo(env, ms, to) && (isRoadHex(env, to) || isWoodsRoad(env, to));
/** The MF a push into `to` costs: double the normal MF (C10.3). */
export function cyclePushCost(env: QueryEnv, ms: MoveState, to: HexId): number {
  const viaRoad = roadRate(env, ms, to);
  return Math.max(...ms.units.map((u) => env.query('move.cost', { unit: u, from: ms.hex, to, viaRoad }, 1))) * 2;
}

/** The C10.3 Manhandling DRM of pushing `cycle` with `units` from `from` into `to` at `cost` MF, item by item. */
export function cyclePushDrm(env: QueryEnv, cycle: PieceId, units: PieceId[], from: HexId, to: HexId, cost: number, viaRoad: boolean): { id: string; label: string; drm: number }[] {
  const out: { id: string; label: string; drm: number }[] = [];
  const tem = viaRoad ? 0 : env.query('hex.tem', { hex: to }, 0);
  if (tem > 0) out.push({ id: 'tem', label: `+${tem} TEM of ${terrainOf(env, to).name}`, drm: tem });
  if (cost > 0) out.push({ id: 'mf', label: `+${cost} MF to enter`, drm: cost });
  const ground = weatherOf(env).ground;
  const mud = (ground === 'mud' || ground === 'deepSnow') && !(ground === 'mud' ? pavedPush(env, from, to) : plowedHexside(env, from, to));
  if (mud) out.push({ id: 'mud', label: '+3 pushing into/from Mud or Deep Snow (ASLRB C10.3)', drm: 3 });
  else if (statics(env).map.roadHexside?.(from, to)) out.push({ id: 'road', label: '-2 crossing a road hexside', drm: -2 });
  if (units.some((u) => isCx(pieceOf(env, u)))) out.push({ id: 'cx', label: '+1 CX (ASLRB A4.51)', drm: 1 });
  const h = helpers(env, cycle, units);
  if (h < 0) out.push({ id: 'helpers', label: `${h} additional pushing units (ASLRB C10.3, D15.4)`, drm: h });
  return out;
}
const pavedPush = (env: QueryEnv, from: HexId, to: HexId) => {
  const map = statics(env).map;
  const paved = (h: HexId) => map.hex(h)?.features.includes('road:paved') ?? false;
  return !!map.roadHexside?.(from, to) && paved(from) && paved(to);
};

const sizeOf = (env: QueryEnv, cycle: PieceId) => vehicle(env, pieceOf(env, cycle))?.motorcycle?.size ?? 3;
/** Whether `p` is as large as a motorcycle of `size` carries (D15.4). */
const bigEnough = (env: QueryEnv, p: Piece, size: number): boolean => {
  const m = mmc(env, p);
  if (size === 3) return m?.kind === 'squad';
  if (size === 2) return !!m;
  return !!m || !!smc(env, p);
};
/** The pusher (the one the counter needs) among `units`: the first large enough. */
const pusherOf = (env: QueryEnv, cycle: PieceId, units: PieceId[]): PieceId | undefined => {
  const size = sizeOf(env, cycle);
  return [...units].sort().find((u) => bigEnough(env, pieceOf(env, u), size));
};
/** The helpers row: other MMC as for a Gun (-1 crew/HS, -2 squad, -1 if the only pushing MMC is a squad), at most -4; a single machine: one other SMC -1. */
function helpers(env: QueryEnv, cycle: PieceId, units: PieceId[]): number {
  const pusher = pusherOf(env, cycle, units);
  let d = 0;
  const mmcs = units.filter((u) => !!mmc(env, pieceOf(env, u)));
  for (const u of mmcs) {
    if (u === pusher) continue;
    d -= mmc(env, pieceOf(env, u))!.kind === 'squad' ? 2 : 1;
  }
  if (pusher && mmc(env, pieceOf(env, pusher))?.kind === 'squad' && mmcs.length === 1) d -= 1;
  if (sizeOf(env, cycle) === 1 && pusher && smc(env, pieceOf(env, pusher)) && units.some((u) => u !== pusher && !!smc(env, pieceOf(env, u)))) d -= 1;
  return Math.max(-4, d);
}

/** Why the moving stack may not push motorcycle `cycleId` into `to` now (D15.4, C10.3), or null. */
export function cyclePushIllegal(env: QueryEnv, cycleId: PieceId, to: HexId): string | null {
  if (env.state.phase !== 'MPh') return 'A motorcycle is Pushed only in the MPh (ASLRB D15.4)';
  const ms = moveState(env);
  if (!ms || ms.vehicle || !ms.hex) return 'A moving Infantry stack in the motorcycle\'s Location pushes it (ASLRB D15.4)';
  const v = env.state.pieces[cycleId];
  if (!v || !isMotorcycle(env, cycleId)) return 'Not a motorcycle';
  if (v.side !== env.state.attacker) return 'An enemy motorcycle must be Recovered first, as a SW (ASLRB D15.7)';
  if (v.loc.kind !== 'hex' || v.loc.hex !== ms.hex || ms.level) return 'The motorcycle is not in the moving stack\'s Location';
  const pushing = pushedCycle(env, ms);
  if (pushing && pushing.id !== cycleId) return 'The stack is already pushing another motorcycle';
  if (!pushing && v.tags[T.moved]) return 'The motorcycle has already moved this MPh';
  if (cycleRiders(env, cycleId).length) return 'A mounted motorcycle is ridden, not Pushed (ASLRB D15.4)';
  if (isWreck(v) || inMotion(v)) return 'Only a stopped motorcycle is Pushed';
  if (ms.halted) return 'The stack has ended its movement';
  if (ms.assault) return 'A pushing unit cannot use Assault Movement (ASLRB C10.3)';
  if (ms.manhandle || ms.dash || ms.bypass) return 'This stack cannot push a motorcycle now';
  for (const u of ms.units) {
    const p = pieceOf(env, u);
    if (!isPersonnelDef(defOf(env, p))) return `${u} is not Infantry: only Infantry push a motorcycle (ASLRB D15.4)`;
    if (ppCarried(env, u) > 0) return `${u} cannot carry any PP while pushing (drop its SW first; ASLRB C10.3)`;
  }
  if (!pusherOf(env, cycleId, ms.units)) {
    const size = sizeOf(env, cycleId);
    return size === 3 ? 'A squad motorcycle is Pushed only by a squad (ASLRB D15.4)' : 'A HS motorcycle is Pushed only by a HS, crew or squad (ASLRB D15.4)';
  }
  if (!statics(env).map.neighbors(ms.hex).includes(to)) return 'Must push it into an adjacent hex';
  // The step rules as for any push (the marker lets the push itself through `asl.cyclePush.stepOnlyPush`).
  const base = moveInternals.stepIllegal(env, { ...ms, [PROBE]: true } as MoveState, to);
  if (base) return base;
  const cost = cyclePushCost(env, ms, to);
  for (const u of ms.units) {
    const left = moveInternals.remaining(ms, u);
    if (cost > left) return `${u} lacks the MF (${left}) to push the motorcycle in (${cost})`;
  }
  return null;
}

export const aslCyclePushModule: RuleModule = {
  id: 'asl.cyclePush',
  ref: 'ASLRB D15.4, C10.3',
  summary: 'Pushing a motorcycle as a Gun: double MF, the Manhandling DR against its M#, Hazardous Movement, TI.',
  requires: ['asl.cycles'],
  install(r) {
    r.event<CyclePushEvent>({ type: CYCLE_PUSH_EVENT, apply() {} });
    r.action<CyclePushAction>({
      type: 'move.pushCycle',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const ms = moveState(env);
        if (!ms || ms.vehicle || !ms.hex || env.state.phase !== 'MPh') return [];
        const cycles = Object.values(env.state.pieces).filter((p) => p.side === env.state.attacker && p.loc.kind === 'hex' && p.loc.hex === ms.hex && isMotorcycle(env, p.id)).sort(byId);
        return cycles.flatMap((c) => statics(env).map.neighbors(ms.hex!).filter((to) => !cyclePushIllegal(env, c.id, to)).map((to) => ({ type: 'move.pushCycle' as const, cycle: c.id, to })));
      },
      validate: (env, a) => cyclePushIllegal(env, a.cycle, a.to),
      resolve(ctx, a) {
        const ms = moveState(ctx)!;
        const from = ms.hex!;
        const v = pieceOf(ctx, a.cycle);
        const m = vehicle(ctx, v)!.motorcycle!.m;
        const cost = cyclePushCost(ctx, ms, a.to);
        const viaRoad = roadRate(ctx, ms, a.to);
        const items = cyclePushDrm(ctx, a.cycle, ms.units, from, a.to, cost, viaRoad);
        const drm = items.reduce((s, x) => s + x.drm, 0);
        const roll = ctx.roll(`Push ${a.cycle} into ${a.to} (ASLRB D15.4)`);
        const final = roll.total + drm;
        const outcome: CyclePushEvent['outcome'] = final < m ? 'moved' : final === m ? 'stopped' : 'failed';
        ctx.emit(CYCLE_PUSH_EVENT, { cycle: a.cycle, units: ms.units, from, to: a.to, m, dr: roll.total, drm, explain: items.map(({ id, label }) => ({ id, label })), outcome } satisfies CyclePushEvent);
        // Hazardous Movement (C10.3) from the first attempt; the cycle goes with this stack only.
        for (const u of ms.units) setTags(ctx, u, { [T2.manhandled]: true, [T2.hazardous]: true });
        setTags(ctx, a.cycle, { [CYCLE_PUSHER]: ms.units[0]!, [T.moved]: true });
        if (outcome === 'failed') {
          moveInternals.spendInPlace(ctx, ms, cost, { halted: true, hazardous: true });
          moveInternals.afterMfExpenditure(ctx);
          return;
        }
        for (const id of ms.units) ctx.emit('piece.moved', { id, loc: { kind: 'hex', hex: a.to } });
        ctx.emit('piece.moved', { id: a.cycle, loc: { kind: 'hex', hex: a.to } });
        const next: MoveState = {
          ...ms,
          from,
          hex: a.to,
          off: null,
          spent: Object.fromEntries(ms.units.map((u) => [u, (ms.spent[u] ?? 0) + cost])),
          hexesEntered: ms.hexesEntered + 1,
          roadOnly: false,
          viaRoad,
          mfHere: cost,
          firedHere: {},
          residualDrmHere: null,
          hazardous: true,
          ...(outcome === 'stopped' ? { halted: true } : {}),
        };
        ctx.emit('sk1.move.state', { state: next });
        moveInternals.afterMfExpenditure(ctx);
      },
    });
    // Once pushing, the stack moves only by pushing: it keeps its motorcycle with it.
    r.contribute({
      id: 'asl.cyclePush.stepOnlyPush',
      query: 'move.stepIllegal',
      ref: 'ASLRB D15.4',
      apply: (v, { ms }, env) => v ?? (!(ms as { [PROBE]?: true })[PROBE] && pushedCycle(env, ms) ? 'The stack is pushing a motorcycle: push it on (double MF, Manhandling DR)' : null),
    });
    // TI when the pushing has ended (C10.3).
    r.procedure<MoveFinishFn>(MOVE_FINISH, (next) => (ctx) => {
      const ms = moveState(ctx);
      const ids = ms && pushedCycle(ctx, ms) ? [...ms.units] : [];
      next?.(ctx);
      for (const id of ids.sort()) {
        const p = ctx.state.pieces[id];
        if (p && p.loc.kind !== 'eliminated' && p.tags['ti'] !== true) setTags(ctx, id, { ti: true });
      }
    });
    r.on<{ phase: string }>({
      id: 'asl.cyclePush.phaseEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'MPh') return;
        for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags[CYCLE_PUSHER] !== undefined).sort(byId)) setTags(ctx, p.id, { [CYCLE_PUSHER]: null });
      },
    });
  },
};
