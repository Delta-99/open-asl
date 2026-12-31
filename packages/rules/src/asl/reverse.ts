import type { Action, Ctx, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, defOf } from '../common/pieces';
import type { VehicleDef } from '../common/statics';
import { PHASE_DECISION } from '../common/turn';
import { MOVE_FINISH, moveState, type MoveFinishFn, type MoveState } from '../sk1/movement';
import { pieceOf, setTags } from '../sk1/status';
import { T3, inMotion, moverDef, moverVca, vehicle } from '../sk3/status';
import { startVehicle } from '../sk3/vehicleMove';
import { towedGunOf } from './towing';
import { isWagon } from './wagons';

/*
 * Reverse Movement (ASLRB D2.2-D2.24), full ASL only (the Starter Kit has none):
 * - D2.2 the only way to leave a hex without entering one of its VCA or turning first; "vehicles towing Guns or trailers,
 *   may not use Reverse Movement" (C10.1 [EXC: a 5/8" 76-107mm MTR]).
 * - D2.21 the entry cost of each hex is multiplied, every other penalty and multiplier included but the stop and start MP:
 *   ×4 tracked (halftracks too: D2.21 does not say whether a halftrack counts as tracked, and they are taken as tracked), ×3
 *   trucks, ×2 armored cars, or the counter's "REV × #" (`reverseCost`).
 * - D2.22 only the two hexes of the rear Target Facing it had before that move; once there it may turn at the normal cost.
 * - D2.23 Reverse is declared on the start MP (`vmove.reverse`), forward otherwise; switching direction costs a stop and
 *   another start.
 * - D2.24 Reverse Motion: a vehicle that ends its MPh in Motion while reversing is in Reverse Motion (`reverseMotion`, a
 *   lasting tag that goes with its Motion), carries on in Reverse next MPh without a start MP, and may make a Reverse
 *   Minimum Move; the Motion, Minimum Move and Reverse rules apply unchanged. A Motion attempt (D2.401) never yields
 *   Reverse Motion (Q&A to D2.401).
 */
export const REVERSE_MOTION = 'reverseMotion';

declare module '@asl/engine' {
  interface QueryCatalog {
    /** Why the vehicle may not use Reverse Movement (ASLRB D2.2, C10.1), or null. */
    'vehicle.cannotReverse': { ctx: { vehicle: PieceId }; value: string | null };
  }
}

/** The Reverse MP multiplier of a vehicle (ASLRB D2.21). */
export function reverseFactor(d: VehicleDef): number {
  if (d.reverseCost) return d.reverseCost;
  if (d.tracked || d.movementType === 'halftrack') return 4;
  return d.movementType === 'truck' ? 3 : 2;
}

/** Whether the moving vehicle is moving in Reverse. */
export const reversing = (ms: MoveState | null | undefined): boolean => !!ms?.vehicle?.reverse;

/** Why `id` may not start (or start again) in Reverse, or null (ASLRB D2.2, D2.23, C10.1). */
export function reverseIllegal(env: QueryEnv, id: PieceId): string | null {
  const p = env.state.pieces[id];
  if (!p || !vehicle(env, p)) return 'Not a vehicle';
  const ms = moveState(env);
  // In Motion and not yet moving, it carries on in its own direction: forward Motion stops first (D2.23).
  // D12.1: a wagon's start and stop cost nothing.
  const wagon = isWagon(vehicle(env, p));
  if (!ms && inMotion(p) && p.tags[REVERSE_MOTION] !== true) return wagon ? 'In Motion it goes on forward: stop and start again to reverse (both free for a wagon, ASLRB D2.23, D12.1)' : 'In Motion it goes on forward: stop (1 MP) and start again to reverse (ASLRB D2.23)';
  if (!ms && p.tags[REVERSE_MOTION] === true) return 'In Reverse Motion it carries on in Reverse without a start MP: use Carry on';
  // Moving forward, it pays a stop MP and another start MP to switch to Reverse (D2.23).
  if (ms?.vehicle && ms.units[0] === id && !ms.vehicle.stopped && !reversing(ms)) return wagon ? 'Moving forward, it stops and starts again to switch to Reverse (both free for a wagon, ASLRB D2.23, D12.1)' : 'Moving forward, it stops (1 MP) and starts again to switch to Reverse (ASLRB D2.23)';
  // Every reason it may not start at all bars a Reverse start too (a vehicle beneath a trench, B27.52; a Berserk charge first).
  return env.query('vehicle.cannotReverse', { vehicle: id }, null) ?? env.query('vehicle.cannotStart', { vehicle: id }, null);
}

/** The log's word that the moving vehicle goes in Reverse (D2.23), or carries on in Reverse Motion (D2.24). */
export const REVERSE_EVENT = 'asl.reverse.on';

const setReverse = (ctx: Ctx, on: boolean) => {
  const ms = moveState(ctx);
  if (!ms?.vehicle || reversing(ms) === on) return;
  ctx.emit('sk1.move.state', { state: { ...ms, vehicle: { ...ms.vehicle, reverse: on } } });
  if (on) ctx.emit(REVERSE_EVENT, { vehicle: ms.units[0]!, motion: ctx.state.pieces[ms.units[0]!]?.tags[REVERSE_MOTION] === true });
};

export const aslReverseModule: RuleModule = {
  id: 'asl.reverse',
  ref: 'ASLRB D2.2-D2.24',
  summary: 'Reverse Movement: into the rear Target Facing at a multiple of the entry cost, declared on the start MP; Reverse Motion.',
  requires: ['sk1.status'],
  install(r) {
    r.event<{ vehicle: PieceId; motion: boolean }>({ type: REVERSE_EVENT, apply() {} });
    // C10.1: no Reverse while towing a Gun [EXC: a 5/8" 76-107mm MTR].
    r.contribute({
      id: 'asl.reverse.towing',
      query: 'vehicle.cannotReverse',
      ref: 'ASLRB D2.2, C10.1',
      apply: (v, { vehicle: id }, env) => {
        if (v) return v;
        const gun = towedGunOf(env, id);
        if (!gun) return null;
        const g = defOf(env, gun) as { type?: string; caliber?: number };
        return g.type === 'MTR' && (g.caliber ?? 0) >= 76 && (g.caliber ?? 0) <= 107 ? null : 'A vehicle towing a Gun may not use Reverse Movement (ASLRB D2.2, C10.1)';
      },
    });

    // D2.22: the two hexes of the rear Target Facing.
    r.contribute({
      id: 'asl.reverse.spine',
      query: 'vehicle.moveSpine',
      ref: 'ASLRB D2.22',
      when: ({ ms }) => reversing(ms),
      apply: (v, { ms }, env) => (moverVca(env, pieceOf(env, ms.units[0]!)) + 3) % 6,
    });
    // D2.21: the whole entry cost, multiplied.
    r.contribute({
      id: 'asl.reverse.cost',
      query: 'vehicle.stepEntryCost',
      ref: 'ASLRB D2.21',
      layer: 200,
      when: ({ ms }) => reversing(ms),
      apply: (v, { ms }, env) => v * reverseFactor(moverDef(env, pieceOf(env, ms.units[0]!))!),
    });

    // D2.23: every start is forward unless it is the Reverse one; carrying on in Motion keeps the direction it had (D2.24).
    r.on<{ vehicle: PieceId; kind: string; mp: number }>({
      id: 'asl.reverse.start',
      event: 'sk3.vehicle.move',
      handler(ctx, ev) {
        const { vehicle: id, kind, mp } = ev.payload;
        if (kind !== 'start' && kind !== 'restart') return;
        setReverse(ctx, kind === 'start' && mp === 0 && ctx.state.pieces[id]?.tags[REVERSE_MOTION] === true);
      },
    });
    r.action<Action & { type: 'vmove.reverse'; vehicle: PieceId }>({
      type: 'vmove.reverse',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh') return [];
        const ms = moveState(env);
        const ids = ms ? (ms.vehicle ? [ms.units[0]!] : []) : Object.values(env.state.pieces).filter((p) => p.side === env.state.attacker && vehicle(env, p)).sort(byId).map((p) => p.id);
        return ids.filter((id) => !reverseIllegal(env, id)).map((id) => ({ type: 'vmove.reverse' as const, vehicle: id }));
      },
      validate: (env, a) => reverseIllegal(env, a.vehicle),
      resolve(ctx, a) {
        startVehicle(ctx, a.vehicle);
        const ms = moveState(ctx);
        if (ms?.vehicle?.started) setReverse(ctx, true);
      },
    });

    // D2.24: ending the MPh in Motion while reversing is Reverse Motion.
    r.procedure<MoveFinishFn>(MOVE_FINISH, (next) => (ctx) => {
      const ms = moveState(ctx);
      const id = ms?.vehicle ? ms.units[0] : undefined;
      const back = reversing(ms);
      next?.(ctx);
      const p = id ? ctx.state.pieces[id] : undefined;
      if (!p) return;
      const on = back && inMotion(p);
      if (on !== (p.tags[REVERSE_MOTION] === true)) setTags(ctx, p.id, { [REVERSE_MOTION]: on ? true : null });
    });
    // Reverse Motion goes with the Motion (a stop, a Bog, Immobilization, a wreck).
    r.on<{ id: PieceId; tags: Record<string, unknown> }>({
      id: 'asl.reverse.motionOff',
      event: 'piece.tagged',
      handler(ctx, ev) {
        const p: Piece | undefined = ctx.state.pieces[ev.payload.id];
        if (p?.tags[REVERSE_MOTION] === true && !inMotion(p)) setTags(ctx, p.id, { [REVERSE_MOTION]: null });
      },
    });
  },
};

/** Whether `p` is in Reverse Motion (ASLRB D2.24). */
export const inReverseMotion = (p: Piece): boolean => p.tags[REVERSE_MOTION] === true && p.tags[T3.motion] === true;
