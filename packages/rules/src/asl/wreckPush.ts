import type { Action, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, vehiclesAt } from '../common/pieces';
import { locOf } from '../common/location';
import { PHASE_DECISION } from '../common/turn';
import { moveInternals } from '../sk1/movement';
import { isAbandoned, isMobile, isRecalled, isWreck, vehicle } from '../sk3/status';
import { movingVehicle, spendVehicle } from '../sk3/vehicleMove';

/*
 * Pushing a wreck aside (ASLRB D10.42): "A wreck is removed at the end of the MPh by any tracked AFV (whose weight is ≥ 90% of
 * the wreck's weight) which remains mobile while expending half of its MP allotment (in addition to any MP cost for entry
 * ...) in that wreck's Location solely for that purpose."
 * - `vmove.pushWreck {wreck}`: the moving AFV, Stopped or not, spends half its printed MP allotment (FRU) in place in the
 *   wreck's Location. Fully tracked or a halftrack (D1 "tracked"); its weight and the wreck's are Chapter H WGT: a vehicle
 *   with no WGT neither pushes nor is pushed, as the 90% cannot be told.
 * - It may then spend any MP it has left and leave (the text asks only that the MP be spent there "solely for that purpose"
 *   and that the AFV remain mobile). At the end of the MPh the wreck is removed if the pusher is still Mobile: bogged,
 *   immobilized, Abandoned or wrecked later in the phase, it is not.
 * - Only a wreck is pushed: an Abandoned vehicle cannot be (Q&A [K33] to D5.4 & D10.42).
 * - The record (`asl.wreckPush`) is set by the push and cleared at the end of that MPh.
 * Not here: a One-Lane Bridge wreck (Q&A [K33] to B6.431 & D10.42: COT plus 4 MP); no such bridge on boards t-z.
 */

export const WRECK_PUSH_EXT = 'asl.wreckPush';
export const WRECK_PUSH_EVENT = 'asl.wreck.push';
export const WRECK_PUSHED_EVENT = 'asl.wreck.pushed';
export type PushWreckAction = Action & { type: 'vmove.pushWreck'; wreck: PieceId };
export interface WreckPushRecord {
  pushes: { pusher: PieceId; wreck: PieceId }[];
}
export interface WreckPushedEvent {
  pusher: PieceId;
  wreck: PieceId;
  /** False: the pusher did not stay Mobile, so the wreck stays. */
  removed: boolean;
}

export const wreckPushes = (env: QueryEnv): WreckPushRecord['pushes'] => (env.state.ext[WRECK_PUSH_EXT] as WreckPushRecord | undefined)?.pushes ?? [];
/** The MP a push costs `pusher`: half its printed MP allotment, fractions rounded up (D10.42). */
export const wreckPushCost = (env: QueryEnv, pusher: PieceId): number => Math.ceil((vehicle(env, env.state.pieces[pusher]!)?.mp ?? 0) / 2);

/** The wrecks in the moving vehicle's Location (each a candidate the wheel lists, greyed with its reason). */
export function wrecksBeside(env: QueryEnv): PieceId[] {
  const m = movingVehicle(env);
  if (!m || m.p.loc.kind !== 'hex') return [];
  const at = locOf(env.state, m.p);
  return at ? vehiclesAt(env, at).filter((p) => p.id !== m.p.id && (isWreck(p) || isAbandoned(p))).sort(byId).map((p) => p.id) : [];
}

/** Why the moving vehicle may not push `wreckId` aside now, or null (D10.42). */
export function pushWreckIllegal(env: QueryEnv, wreckId: PieceId): string | null {
  if (env.state.phase !== 'MPh') return 'Not the Movement Phase';
  const m = movingVehicle(env);
  if (!m) return 'No vehicle is moving';
  const { ms, p } = m;
  const w = env.state.pieces[wreckId];
  if (!w || !vehicle(env, w)) return 'No such wreck';
  if (!isWreck(w)) return isAbandoned(w) ? 'An Abandoned vehicle is not a wreck and cannot be pushed (ASLRB D10.42)' : 'Only a wreck may be pushed aside (ASLRB D10.42)';
  if (ms.halted || ms.vehicle.ending) return 'The vehicle has ended its move';
  if (!ms.hex || p.loc.kind !== 'hex' || locOf(env.state, w) !== locOf(env.state, p)) return "Only in the wreck's Location (ASLRB D10.42)";
  if (!isMobile(p)) return 'Only a Mobile AFV may push a wreck (ASLRB D10.42)';
  const d = vehicle(env, p)!;
  if (d.unarmored || (!d.tracked && d.movementType !== 'halftrack')) return 'Only a tracked AFV may push a wreck (ASLRB D10.42)';
  if (isRecalled(p)) return 'A Recalled AFV heads for its Friendly Board Edge by the shortest route (ASLRB D5.341)';
  const wd = vehicle(env, w)!;
  if (d.weight === undefined) return 'Its weight is not listed, so it cannot be told to be at least 90% of the wreck’s (ASLRB D10.42)';
  if (wd.weight === undefined) return 'The wreck’s weight is not listed, so it cannot be pushed (ASLRB D10.42)';
  if (d.weight < 0.9 * wd.weight) return `It weighs ${d.weight} tons, under 90% of the wreck’s ${wd.weight} (ASLRB D10.42)`;
  if (wreckPushes(env).some((x) => x.wreck === wreckId)) return 'That wreck is already being pushed aside this phase (ASLRB D10.42)';
  const cost = wreckPushCost(env, p.id);
  if (moveInternals.remaining(ms, p.id) < cost) return `Pushing a wreck aside costs half its MP allotment: ${cost} MP (ASLRB D10.42)`;
  return env.query('vehicle.mustMoveOn', { ms }, null);
}

export const aslWreckPushModule: RuleModule = {
  id: 'asl.wreckPush',
  ref: 'ASLRB D10.42',
  summary: 'A tracked AFV of at least 90% the weight spends half its MP in a wreck’s Location: the wreck is removed at the MPh end if it stays Mobile.',
  requires: ['sk1.movement'],
  install(r) {
    r.event<{ pusher: PieceId; wreck: PieceId; mp: number } | { clear: true }>({
      type: WRECK_PUSH_EVENT,
      apply(d, p) {
        if ('clear' in p) {
          delete d.ext[WRECK_PUSH_EXT];
          return;
        }
        const st = (d.ext[WRECK_PUSH_EXT] as WreckPushRecord | undefined) ?? { pushes: [] };
        d.ext[WRECK_PUSH_EXT] = { pushes: [...st.pushes, { pusher: p.pusher, wreck: p.wreck }] } satisfies WreckPushRecord;
      },
    });
    r.event<WreckPushedEvent>({ type: WRECK_PUSHED_EVENT, apply() {} });

    r.action<PushWreckAction>({
      type: 'vmove.pushWreck',
      decisionKinds: [PHASE_DECISION],
      legal: (env) => wrecksBeside(env).filter((w) => !pushWreckIllegal(env, w)).map((wreck) => ({ type: 'vmove.pushWreck' as const, wreck })),
      validate: (env, a) => pushWreckIllegal(env, a.wreck),
      resolve(ctx, a) {
        const m = movingVehicle(ctx)!;
        const mp = wreckPushCost(ctx, m.p.id);
        ctx.emit(WRECK_PUSH_EVENT, { pusher: m.p.id, wreck: a.wreck, mp });
        spendVehicle(ctx, m.ms, mp, {});
        moveInternals.afterMfExpenditure(ctx);
      },
    });

    // At the end of the MPh the wreck goes, if the pusher is still Mobile (D10.42).
    r.on<{ phase: string }>({
      id: 'asl.wreckPush.phaseEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        const pushes = wreckPushes(ctx);
        if (!pushes.length) return;
        if (ev.payload.phase === 'MPh') {
          for (const x of pushes) {
            const w = ctx.state.pieces[x.wreck];
            const pusher = ctx.state.pieces[x.pusher];
            if (!w || w.loc.kind !== 'hex' || !isWreck(w)) continue;
            const removed = !!pusher && pusher.loc.kind === 'hex' && !!vehicle(ctx, pusher) && isMobile(pusher);
            ctx.emit(WRECK_PUSHED_EVENT, { pusher: x.pusher, wreck: x.wreck, removed } satisfies WreckPushedEvent);
            if (removed) ctx.emit('piece.eliminated', { id: x.wreck, reason: 'Wreck pushed aside (ASLRB D10.42)', cvp: { side: w.side, vp: 0 } });
          }
        }
        ctx.emit(WRECK_PUSH_EVENT, { clear: true });
      },
    });
  },
};
