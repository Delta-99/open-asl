import type { Ctx, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId } from '../common/pieces';
import { isAbandoned, isBogged, isRecalled, isWreck, vehicle, vehicleHasCrew, T3 } from '../sk3/status';
import { friendlyEdges, recallDistances, recallMustMoveOn } from '../sk3/recall';
import { moveState, type MoveState, type VehicleMoveState } from '../sk1/movement';
import { NO_RECREW, forceAbandon } from './crewCarryover';
import { prcOf, unloadIllegal } from './passengers';

/*
 * Recall in full ASL (ASLRB D5.341).
 *
 * - The shortest route: "exit ... via the shortest route (in MP) using Motion status". Q&A D5.341: it must "go CE to use
 *   road bonus, travel through hexes that contain enemy units, and bog hexes (even if avoidable normally)? Yes to all";
 *   Q&A D3.7 & D5.341: Reverse Movement and the CE road rate "if that is the quickest way off the board". The route
 *   (`sk3/recall.ts`) is priced through enemy-held hexes, at the CE road rate where the crew may go CE.
 * - "A bogged/immobilized Recalled AFV must be Abandoned instead; its crew is no longer obliged to leave the board, but may
 *   not re-crew that AFV": at once, as soon as it is both (Recall placed on an immobile AFV, or a Recalled AFV bogged or
 *   Immobilized on its way out), once any move of it has ended. The crew takes counter form beneath it with the
 *   vehicle's Stun "+1" (D5.34) and `noRecrew`; no weapon is Removed or destroyed (D5.5, D5.411: not voluntary). Q&A
 *   D3.7 & D5.341: so too an Immobilized AFV holding enemy Infantry in Melee.
 * - Q&A D3.7 & D5.341: when it cannot exit, "they would go as far as they can and then have to Abandon the AFV": a
 *   Recalled AFV of the side that moved, standing where no route leads to its edge as its MPh ends, is Abandoned.
 * - "If the AFV is carrying any Passenger(s)/Rider(s) it may Stop (or remain Stopped) long enough to unload them, but must
 *   unload them as soon as possible after the Recall occurs": once a Recalled AFV is taken up in its MPh, while its PRC may
 *   unload (once Stopped) it neither enters a hex nor ends its move (`vehicle.stepIllegal`, `vehicle.endIllegal`): it Stops
 *   and unloads them first. One in Motion, or set going, may Stop for them though Recall otherwise keeps it moving
 *   (`vehicle.mustMoveOn`).
 */

/** Why the Recalled vehicle `vid` must unload before it starts (D5.341), or null. */
export function recallUnloadFirst(env: QueryEnv, vid: PieceId): string | null {
  const v = env.state.pieces[vid];
  if (!v || !isRecalled(v) || env.state.phase !== 'MPh' || v.side !== env.state.attacker) return null;
  const prc = prcOf(env, vid).map((p) => p.id);
  if (!prc.length) return null;
  // Taken up but not yet stopped, it may Stop to unload them (D5.341): only that reason is no excuse.
  const why = unloadIllegal(env, vid, prc);
  if (why && !/must be stopped/.test(why)) return null;
  return 'A Recalled AFV must first Stop and unload its Passengers/Riders (ASLRB D5.341)';
}

/** Abandon every Recalled vehicle that must be (D5.341): bogged/immobilized, or (`stranded`) with no way to its edge. */
function abandonRecalled(ctx: Ctx, stranded: boolean) {
  const ms = moveState(ctx);
  const due = Object.values(ctx.state.pieces)
    .filter((p) => p.loc.kind === 'hex' && isRecalled(p) && !isWreck(p) && !isAbandoned(p) && !!vehicle(ctx, p) && vehicleHasCrew(ctx, p.id))
    .filter((p) => !(ms && ms.units.includes(p.id)))
    .filter((p) => {
      if (p.tags[T3.immob] === true || isBogged(p)) return ctx.query('vehicle.recallImmobile', { vehicle: p.id }, 'unbog') === 'abandon';
      // No friendly board edge known at all: nowhere to be Recalled to, nothing to judge.
      return stranded && p.side === ctx.state.attacker && p.loc.kind === 'hex' && friendlyEdges(ctx, p.side).length > 0 && !recallDistances(ctx, p).has(p.loc.hex);
    })
    .sort(byId);
  for (const v of due) forceAbandon(ctx, v.id, 'recall', { [NO_RECREW]: v.id });
}

export const aslRecallFullModule: RuleModule = {
  id: 'asl.recallFull',
  ref: 'ASLRB D5.341',
  summary: 'A Recalled AFV takes the shortest route through enemy-held hexes at the CE road rate; bogged, immobilized or with no way out, it is Abandoned and its crew may not re-crew it.',
  requires: ['sk1.movement', 'asl.crewCarryover'],
  install(r) {
    r.contribute({ id: 'asl.recall.route', query: 'vehicle.recallRoute', ref: 'ASLRB D5.341', apply: () => ({ throughEnemy: true, ceRoad: true }) });
    r.contribute({ id: 'asl.recall.unloadFirst', query: 'vehicle.stepIllegal', ref: 'ASLRB D5.341', apply: (v, { ms }, env) => v ?? (ms.vehicle ? recallUnloadFirst(env, ms.units[0]!) : null) });
    r.contribute({ id: 'asl.recall.unloadBeforeEnd', query: 'vehicle.endIllegal', ref: 'ASLRB D5.341', apply: (v, { ms }, env) => v ?? (ms.vehicle ? recallUnloadFirst(env, ms.units[0]!) : null) });
    // "it may Stop (or remain Stopped) long enough to unload them": in Motion on its way out, it may Stop for them.
    r.contribute({
      id: 'asl.recall.stopToUnload',
      query: 'vehicle.mustMoveOn',
      layer: 950,
      ref: 'ASLRB D5.341',
      apply(v, { ms }, env) {
        if (!v || !ms.vehicle || !recallUnloadFirst(env, ms.units[0]!)) return v;
        const p = env.state.pieces[ms.units[0]!];
        return p && v === recallMustMoveOn(env, ms as MoveState & { vehicle: VehicleMoveState }, p) ? null : v;
      },
    });
    r.contribute({ id: 'asl.recall.immobile', query: 'vehicle.recallImmobile', ref: 'ASLRB D5.341', apply: () => 'abandon' as const });
    r.afterAction({ id: 'asl.recall.abandon', run: (ctx) => abandonRecalled(ctx, false) });
    r.on<{ phase: string }>({
      id: 'asl.recall.stranded',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase === 'MPh') abandonRecalled(ctx, true);
      },
    });
  },
};
