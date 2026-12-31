import type { Piece, QueryEnv, RuleModule } from '@asl/engine';
import { byId } from '../common/pieces';
import { T3, isWreck, vehicle } from '../sk3/status';
import { applyVehicleEffect } from '../sk3/vehicleStatus';
import { isUnarmedVehicle } from './inherentDriver';
import { PORTEE } from './towing';

/*
 * An immobilized unarmed vehicle (ASLRB D8.1): "After all Passengers/Riders/SW/Guns have been unloaded/unhooked, an unarmed
 * and unarmored immobilized vehicle is flipped over to its Wreck side (or removed if it has no wreck side)."
 * - Unarmed as D5.1 has it (`isUnarmedVehicle`: no armament at all; no wagon or motorcycle), unarmored, and Immobilized (a
 *   bogged vehicle is Immobile but not immobilized: it may yet be freed, D8.3).
 * - Checked after every action: once nothing is aboard (no Passenger or Rider, no weapon lying in it, no Gun in tow, nor one
 *   carried en portee, C10.52), it becomes a wreck. Its Inherent Driver has no Crew Survival (D5.1: no crew).
 * - It counts for Casualty VP once flipped (Q&A [K33] to A26.221 & D8.1), as the wreck's casualty record does.
 * - Every vehicle counter here has a wreck side: none is removed instead.
 */

const occupied = (env: QueryEnv, v: Piece): boolean =>
  Object.values(env.state.pieces).some((p) => ((p.loc.kind === 'aboard' || p.loc.kind === 'held') && p.loc.by === v.id) || (p.tags[PORTEE] === v.id && p.loc.kind !== 'eliminated'));

/** The unarmed, unarmored, immobilized vehicles with nothing aboard: each to be flipped to its wreck (D8.1). */
export function unarmedWrecksDue(env: QueryEnv): Piece[] {
  return Object.values(env.state.pieces)
    .filter((p) => p.tags[T3.immob] === true && p.loc.kind === 'hex' && !isWreck(p))
    .filter((p) => {
      const d = vehicle(env, p);
      return !!d && !!d.unarmored && isUnarmedVehicle(d) && !occupied(env, p);
    })
    .sort(byId);
}

export const aslUnarmedWreckModule: RuleModule = {
  id: 'asl.unarmedWreck',
  ref: 'ASLRB D8.1',
  summary: 'An unarmed, unarmored immobilized vehicle is flipped to its wreck once nothing is aboard or in tow.',
  requires: ['asl.towing'],
  install(r) {
    r.afterAction({
      id: 'asl.unarmedWreck.flip',
      run(ctx) {
        for (const p of unarmedWrecksDue(ctx)) applyVehicleEffect(ctx, p.id, 'wreck', 'Immobilized unarmed vehicle with nothing aboard (ASLRB D8.1)', { noSurvival: true });
      },
    });
  },
};
