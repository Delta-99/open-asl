import type { Ctx, PieceId, RuleModule } from '@asl/engine';
import { pieceOf } from '../sk1/status';
import { vehicle } from '../sk3/status';

/*
 * The Wreck Check dr (ASLRB D12.4 galloping wagons, D15.46 motorcycles, D17.22 Aerosans): a dr at or above the counter's
 * "Wrk Chk" number wrecks the vehicle (D12.4: "If it rolls a 6, the wagon is eliminated"; a wagon's counter prints 6). This
 * helper makes the dr and reports it (`WRECK_CHECK_EVENT`); what a failed check does is the caller's rule (D12.4: the wagon
 * eliminated, its Passengers broken and SW malfunctioned).
 */

/** Why a Wreck Check is made. */
export type WreckCheckCause = 'gallop' | 'motorcycle' | 'aerosan';

export const WRECK_CHECK_EVENT = 'asl.wreckCheck';
export interface WreckCheckEvent {
  vehicle: PieceId;
  cause: WreckCheckCause;
  dr: number;
  /** The dr that wrecks it (the counter's Wreck Check number). */
  need: number;
  wrecked: boolean;
  /** Where it was made. */
  hex?: string;
}

/** Makes `vehicle`'s Wreck Check dr now; null when none is made (no such vehicle, or its counter prints no Wreck Check number). */
export function wreckCheck(ctx: Ctx, vehicleId: PieceId, cause: WreckCheckCause): { dr: number; wrecked: boolean } | null {
  const p = ctx.state.pieces[vehicleId];
  const d = p && vehicle(ctx, p);
  if (!p || !d || d.wreckCheck === undefined) return null;
  const dr = ctx.roll(`Wreck Check dr for ${vehicleId}`, 1).total;
  const wrecked = dr >= d.wreckCheck;
  const loc = pieceOf(ctx, vehicleId).loc;
  ctx.emit(WRECK_CHECK_EVENT, { vehicle: vehicleId, cause, dr, need: d.wreckCheck, wrecked, ...(loc.kind === 'hex' ? { hex: loc.hex } : {}) } satisfies WreckCheckEvent);
  return { dr, wrecked };
}

export const aslWreckCheckModule: RuleModule = {
  id: 'asl.wreckCheck',
  ref: 'ASLRB D12.4, D15.46, D17.22',
  summary: 'The Wreck Check dr of a galloping wagon, a motorcycle or an Aerosan.',
  install(r) {
    r.event<WreckCheckEvent>({ type: WRECK_CHECK_EVENT, apply() {} });
  },
};
