import type { Ctx, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { locOf } from '../common/location';
import type { VehicleDef } from '../common/statics';
import { mmc, setTags } from '../sk1/status';
import { isAbandoned, isWreck, vehicle } from '../sk3/status';

/*
 * Carriers (ASLRB D6.8-D6.84). Full ASL only: the Starter Kit has no Carrier.
 * - D6.8 "A Carrier is treated as a halftrack except as stated otherwise below" (`asl/halftracks.ts` reads `isCarrier`
 *   wherever an armored halftrack's rule applies to it). The counter back's "Always CE" (`alwaysCe`) on an APC marks one.
 * - D6.81 "A Carrier is a fully-tracked OT AFV" (counter data). "A Carrier without a mortar, FT, or 6 FP AAMG listed as MA
 *   on its counter has a Passenger capacity of four PP (as per 6.1) for SMC/SW/ammo": its #PP is 4, which no MMC (a HS is
 *   five PP) fits. "Any Carrier can also carry ≤ eight Rider PP (as per 6.2)" (`vehicle.riderCapacity`).
 * - D6.84 "A Carrier is never considered BU" (`vehicle.cannotBu`). "Its inherent HS/Crew/Passengers are always considered
 *   CE and Vulnerable to Small Arms Fire and Collateral Attacks in the same manner as a CE crew (5.31) [EXC: they remain CE
 *   if stunned or shocked, and are subject to the Collateral Attack that may result from that attack]" (`vehicle.staysCe`;
 *   its Passengers' Vulnerability is `asl/halftracks.ts`'s). "Even though always exposed to fire, the inherent Crew/HS of a
 *   Carrier must abide by 5.8": no inherent FP while inside (D5.8, as every crew).
 * - D6.82: "their inherent crews are really 2-4-7 HS ... that ... need not pass a TC nor have a leader present (A1.31-.32) to
 *   recombine after Dismounting, or to Deploy for the purpose of mounting their Carriers (after having been combined into
 *   squads) when dismounted [EXC: those Carriers armed with a FT or 76mm mortar or specified as towing ordnance, have
 *   inherent crews]" (Q&A [K33] to D6.82: a distinct unit type; only Carrier HS operate a Carrier normally). The crew
 *   counter is the nationality's 2-4-7 HS (`vehicleCrewDef`); British Note H's 3-in. mortar Carrier has an Infantry crew.
 *   The HS carries the lasting tag `carrierHs` from the moment it leaves its Carrier (Abandonment, Crew Survival), passes it
 *   to the squad it recombines into and to the HS that squad Deploys into (`asl/deploy.ts`), and re-enters a Carrier of its
 *   nationality as its own inherent crew, not a Temporary one (`asl/towing.ts`). A26.213: "Carrier HS are worth two VP when
 *   inherently present in a Carrier" (the vehicle's inherent-crew two VP, `asl/victory.ts`), one as a HS counter (A26.211).
 * - D6.83 (`asl/removal.ts`, `asl/towing.ts`): it abandons/re-occupies its Carrier with the MG/ATR/mortar as per D6.631.
 *   Its quick dismount ("may unload more quickly as per 6.5 but may not Remove any of the vehicle armament (6.631) or
 *   destroy the vehicle (5.411) if it does so") is `vehicle.abandon` with `quick`: during the Carrier's own move, while
 *   stopped, for a quarter of its MP as an unload.
 */

/** Unit tag: a Carrier HS, or a squad Carrier HS formed (ASLRB D6.82). */
export const CARRIER_HS = 'carrierHs';

/** A Carrier (ASLRB D6.8): an APC whose counter reads "Always CE". */
export const isCarrier = (d: Pick<VehicleDef, 'alwaysCe' | 'vehicleClass'> | null | undefined): boolean => !!d?.alwaysCe && (d.vehicleClass === undefined || d.vehicleClass === 'APC');
/** Whether piece `id` is a Carrier. */
export const isCarrierPiece = (env: QueryEnv, id: PieceId): boolean => {
  const p: Piece | undefined = env.state.pieces[id];
  return !!p && isCarrier(vehicle(env, p));
};

/**
 * Whether Carrier HS squad `squad` Deploys to mount a Carrier (D6.82): a squad formed of Carrier HS with a friendly
 * Abandoned Carrier in its Location (its own nationality, and not a wreck).
 */
export function carrierHsDeploys(env: QueryEnv, squad: PieceId): boolean {
  const p = env.state.pieces[squad];
  if (!p || p.tags[CARRIER_HS] !== true || mmc(env, p)?.kind !== 'squad' || p.loc.kind !== 'hex') return false;
  const at = locOf(env.state, p);
  return Object.values(env.state.pieces).some((v) => v.side === p.side && v.loc.kind === 'hex' && locOf(env.state, v) === at && isAbandoned(v) && !isWreck(v) && isCarrier(vehicle(env, v)));
}
/** Whether `unit` re-enters vehicle `v` as its own inherent crew as Carrier HS (D6.82). */
export const carrierHsCrews = (env: QueryEnv, unit: Piece, v: Piece): boolean =>
  unit.tags[CARRIER_HS] === true && mmc(env, unit)?.kind === 'hs' && isCarrier(vehicle(env, v)) && vehicle(env, v)!.nationality === mmc(env, unit)!.nationality;

/** D6.84's refusal of the BU entry. */
export const CARRIER_NEVER_BU = 'A Carrier is never Buttoned Up (ASLRB D6.84)';

export const aslCarriersModule: RuleModule = {
  id: 'asl.carriers',
  ref: 'ASLRB D6.8-D6.84',
  summary: 'Carriers: treated as halftracks, never Buttoned Up, their crews and Passengers always Crew Exposed; eight Rider PP.',
  install(r) {
    r.contribute({ id: 'asl.carriers.neverBu', query: 'vehicle.cannotBu', ref: 'ASLRB D6.84', apply: (v, { vehicle: id }, env) => v ?? (isCarrierPiece(env, id) ? CARRIER_NEVER_BU : null) });
    r.contribute({ id: 'asl.carriers.staysCe', query: 'vehicle.staysCe', ref: 'ASLRB D6.84', apply: (v, { vehicle: id }, env) => v || isCarrierPiece(env, id) });
    // D6.82: the HS that leaves its Carrier is a Carrier HS.
    const tagHs = (ctx: Ctx, vid: PieceId, crew: PieceId | undefined) => {
      const c = crew ? ctx.state.pieces[crew] : undefined;
      if (c && isCarrierPiece(ctx, vid) && mmc(ctx, c)?.kind === 'hs') setTags(ctx, c.id, { [CARRIER_HS]: true });
    };
    r.on<{ vehicle: PieceId; crew: PieceId }>({ id: 'asl.carriers.hsAbandon', event: 'asl.vehicle.abandon', handler: (ctx, ev) => tagHs(ctx, ev.payload.vehicle, ev.payload.crew) });
    r.on<{ vehicle: PieceId; crew?: PieceId }>({ id: 'asl.carriers.hsSurvival', event: 'asl.vehicle.crewSurvival', handler: (ctx, ev) => tagHs(ctx, ev.payload.vehicle, ev.payload.crew) });
    r.contribute({ id: 'asl.carriers.riders', query: 'vehicle.riderCapacity', ref: 'ASLRB D6.81', apply: (v, { vehicle: id }, env) => (isCarrierPiece(env, id) ? 8 : v) });
  },
};
