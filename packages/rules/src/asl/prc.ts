import type { Ctx, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { locOf } from '../common/location';
import { otherSide } from '../common/pieces';
import type { IftResult } from '../common/statics';
import { FP, applyIftResult, type ApplyResultFn, type FireAttackCtx } from '../sk1/fire';
import { pieceOf } from '../sk1/status';
import { T3, isWreck, vehicle } from '../sk3/status';
import { VS, type PrcCollateralFn, type PrcCollateralOpts } from '../sk3/vehicleStatus';
import { isRider, prcOf } from './passengers';
import { bailOutIfForced } from './riders';
import { resolvesAsUnarmored } from './trucks';

/*
 * Passengers and Riders as targets (ASLRB D.6, D.8, D5.311, D6.23, D6.7). Full ASL only: no Starter Kit vehicle carries
 * Personnel.
 * - D.6: "PRC can never be fired on separately by ordnance [EXC: motorcyclists] ... but if Vulnerable can still be affected
 *   Collaterally by such attacks (D.8)". Aboard units are in no rule's "units in a Location" (`isAt`), so no attack picks
 *   them as targets: they are reached only through their vehicle (`PRC.collateral`).
 * - "Vulnerable PRC" (D.8): the PRC an attack on their vehicle may reach. All PRC of an unarmored vehicle (D6.7 "its PRC are
 *   always Vulnerable"); a Rider (D6.23 "Riders are always Vulnerable to fire; i.e., they can never be BU like an AFV crew or
 *   halftrack Passenger"); the Passengers of an AFV attacked through an unarmored Target Facing/Aspect, or of an
 *   Open-Topped AFV whose crew's CE DRM the attack reduces below normal (D5.311 "Inherent crew and Passengers"). Armored
 *   halftracks' CE Passengers (D6.62) and Carriers' PRC (D6.84) are added by their own rules (`prc.vulnerable`). A SMC
 *   crewing the vehicle (A21.22) is its crew, not PRC: the crew's Collateral result is `crewTakesResult`'s, at each site.
 * - D.8: "A Collateral Attack (whether General or Specific) is resolved as a separate attack vs the vehicle's Vulnerable PRC
 *   immediately subsequent to the resolution of the attack vs the vehicle, using the attacking weapon's/ammo type's IFT FP
 *   ... and the same Original Effects DR ... [EXC: No Collateral Attack occurs if the vehicle is destroyed outright (5.6).
 *   If the crew/Passenger(s) are/become shocked (C7.42) or stunned (5.34), a Collateral Attack applies only to the
 *   vehicle's Riders (6.23).]" "... nor does it leave Residual FP (A8.2)": it is applied as results only.
 * - D.8A Specific: "The only DRM which applies is that for any applicable CE status" (`prc.collateralDrm`: none for a Rider,
 *   D6.23 "nor do they receive any CE benefit"). "No other unit in the same Location is affected."
 * - D.8B General: "modified normally for range, Hindrances, TEM/CE DRM, etc.—just as if the Vulnerable PRC were the only
 *   target being attacked": the attack's own Final DR, each unit's own DRM (`fire.unitDrm`; FFNAM/FFMO never, D.6).
 *   "Additionally, the Vulnerable PRC of any other vehicle in the same Location are also subject to the same General
 *   Collateral Attack": every vehicle of the Location goes through its own call (each site passes every vehicle it attacks).
 * - D6.23 "AFV Riders must Bail Out if pinned or broken" (`asl/riders.ts`): after the attack's results.
 * - A8.222: "Residual FP has no effect vs an AFV except Collaterally (D.8) vs any Vulnerable PRC". A BU AFV is immune to IFT
 *   fire (`fire.immune`), but not while the attack reaches Vulnerable PRC aboard it: a Residual FP attack (or a Fire Lane's)
 *   on a BU AFV with Riders is made, the AFV itself unaffected and its Riders taking the General Collateral Attack.
 */

declare module '@asl/engine' {
  interface QueryCatalog {
    /** Whether a Passenger/Rider `unit` is Vulnerable PRC (ASLRB D.8): open to attacks on its vehicle (`attack`: the attack). */
    'prc.vulnerable': { ctx: { unit: PieceId; attack?: FireAttackCtx }; value: boolean };
    /** The DRM a Vulnerable Passenger/Rider takes in a Collateral Attack (ASLRB D.8A: only a CE DRM; Riders none, D6.23). */
    'prc.collateralDrm': { ctx: { unit: PieceId; kind: 'general' | 'specific'; attack?: FireAttackCtx }; value: number };
  }
}

/** Procedures of the PRC rules. */
export const PRC = { collateral: VS.prcCollateral } as const;
export type { PrcCollateralFn, PrcCollateralOpts };

/** A Collateral Attack on a vehicle's Vulnerable PRC: who was attacked, on which column, with which Original DR. */
export const PRC_COLLATERAL_EVENT = 'asl.prc.collateral';
export interface PrcCollateralEvent {
  vehicle: PieceId;
  kind: 'general' | 'specific';
  column: number;
  dr: number;
  units: PieceId[];
  reason: string;
}

/** The FireAttackCtx fields a Collateral Attack on PRC carries (`collateralOf`: the vehicle; `prcCollateral`: its kind). */
export type PrcAttack = FireAttackCtx & { collateralOf?: PieceId; prcCollateral?: 'general' | 'specific' };

/** Who is Vulnerable PRC before any armored halftrack or Carrier rule adds its own (D6.7, D6.23, D5.311). */
function baseVulnerable(env: QueryEnv, unit: PieceId, attack?: FireAttackCtx): boolean {
  const p = env.state.pieces[unit];
  if (!p || p.loc.kind !== 'aboard' || p.loc.as === 'crew') return false;
  const v = env.state.pieces[p.loc.by];
  const d = v && vehicle(env, v);
  if (!v || !d) return false;
  if (isRider(p)) return true;
  if (d.unarmored) return true;
  if (!attack) return false;
  return resolvesAsUnarmored(env, attack, v.id) || env.query('vehicle.unarmoredAspect', { attack, vehicle: v.id }, false);
}

/** `prc.vulnerable` (D.8). */
export const prcVulnerable = (env: QueryEnv, unit: PieceId, attack?: FireAttackCtx): boolean =>
  env.query('prc.vulnerable', { unit, ...(attack ? { attack } : {}) }, baseVulnerable(env, unit, attack));

/** The Vulnerable PRC of `vehicle` an attack reaches now (D.8 EXC: only Riders while the vehicle is Shocked or Stunned). */
export function vulnerablePrcOf(env: QueryEnv, vehicleId: PieceId, attack?: FireAttackCtx): PieceId[] {
  const v = env.state.pieces[vehicleId];
  if (!v || isWreck(v)) return [];
  const dazed = v.tags[T3.shock] !== undefined || v.tags[T3.stun] !== undefined || v.tags[T3.stunRecall] !== undefined;
  return prcOf(env, vehicleId)
    .filter((p) => (!dazed || isRider(p)) && prcVulnerable(env, p.id, attack))
    .map((p) => p.id);
}

/** Resolve a Collateral Attack on a vehicle's Vulnerable PRC (D.8): `PRC.collateral`. */
export const prcCollateral = (ctx: Ctx, opts: PrcCollateralOpts): void => ctx.proc<PrcCollateralFn>(PRC.collateral)(ctx, opts);

/** The full ASL Collateral Attack on PRC (D.8, D.8A, D.8B). */
function resolveCollateral(ctx: Ctx, o: PrcCollateralOpts) {
  const v = ctx.state.pieces[o.vehicle];
  if (!v || v.loc.kind !== 'hex' || isWreck(v)) return;
  const units = vulnerablePrcOf(ctx, v.id, o.attack);
  if (!units.length) return;
  const loc = locOf(ctx.state, v);
  if (!loc) return;
  const dr = o.rollLabel ? ctx.roll(o.rollLabel).total : o.originalDr;
  ctx.emit(PRC_COLLATERAL_EVENT, { vehicle: v.id, kind: o.kind, column: o.column, dr: o.finalDr ?? dr, units, reason: o.reason } satisfies PrcCollateralEvent);
  const out: Record<PieceId, IftResult> = o.out ?? {};
  if (o.kind === 'general' && o.attack) {
    const attack: PrcAttack = { ...o.attack, targets: units, collateralOf: v.id, prcCollateral: 'general' };
    ctx.proc<ApplyResultFn>(FP.applyResult)(ctx, attack, o.column, o.finalDr ?? dr, out);
  } else {
    // Only a CE DRM (`prc.collateralDrm`): the bare IFT application to the PRC, no other attack's DRM.
    const attack: PrcAttack = { mode: 'final', side: otherSide(ctx.state, v.side), target: loc, parts: [], targets: units, hindrance: 0, collateralOf: v.id, prcCollateral: 'specific' };
    applyIftResult(ctx, attack, o.column, dr, out);
  }
  bailOutIfForced(ctx, units, o.reason);
}

export const aslPrcModule: RuleModule = {
  id: 'asl.prc',
  ref: 'ASLRB D.6, D.8, D5.311, D6.23, D6.7',
  summary: 'Passengers and Riders as targets: who is Vulnerable PRC, and Collateral Attacks on them.',
  requires: ['asl.passengers'],
  install(r) {
    r.event<PrcCollateralEvent>({ type: PRC_COLLATERAL_EVENT, apply() {} });
    r.procedure<PrcCollateralFn>(VS.prcCollateral, (next) => (ctx, o) => {
      next?.(ctx, o);
      resolveCollateral(ctx, o);
    });
    // A8.222, D.8: an attack that reaches Vulnerable PRC aboard a vehicle is not one no result of which can affect it.
    r.contribute({
      id: 'asl.prc.notImmune',
      query: 'fire.immune',
      ref: 'ASLRB A8.222, D.8',
      apply: (v, { attack, unit }, env) => v && !(env.state.pieces[unit] && vehicle(env, env.state.pieces[unit]!) && vulnerablePrcOf(env, unit, attack).length > 0),
    });
    // The DRM of a PRC in a Collateral Attack: its CE status alone in a Specific one (D.8A), on top of its other DRM in a
    // General one (D.8B). None for a Rider (D6.23).
    r.contribute({
      id: 'asl.prc.collateralDrm',
      query: 'fire.unitDrm',
      ref: 'ASLRB D.8A, D.8B',
      label: ({ unit, attack }, env) => {
        const n = env.query('prc.collateralDrm', { unit, kind: (attack as PrcAttack).prcCollateral!, attack }, 0);
        return `${n > 0 ? '+' : ''}${n} Crew Exposed`;
      },
      when: ({ attack, unit }, env) => !!(attack as PrcAttack).prcCollateral && env.state.pieces[unit]?.loc.kind === 'aboard' && env.query('prc.collateralDrm', { unit, kind: (attack as PrcAttack).prcCollateral!, attack }, 0) !== 0,
      apply: (v, { attack, unit }, env) => v + env.query('prc.collateralDrm', { unit, kind: (attack as PrcAttack).prcCollateral!, attack }, 0),
    });
  },
};
