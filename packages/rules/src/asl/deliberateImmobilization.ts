import type { Ctx, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { statics } from '../common/pieces';
import { isKnownTo } from '../sk1/known';
import { OP, type ResolveHitFn, type ShotCtx } from '../sk2/ordnance';
import { T3, vehicle } from '../sk3/status';
import { hitLocationOf, type TkAmmo } from '../sk3/toKill';
import { applyVehicleEffect } from '../sk3/vehicleStatus';
import { shotHullDown } from './hullDown';
import { fullTkNumber } from './toKillTable';

/*
 * Case G, the Deliberate Immobilization attempt (ASLRB C5.7-C5.72).
 *
 * - The firer declares it with the shot (`OrdnanceShot.deliberateImmobilization`) and adds +5 to the To Hit DR.
 * - Only ordnance on the Vehicle Target Type at ≤ 6 hexes, never Indirect Fire, a MG/IFE or the Area Target Type; only
 *   when the Basic TK# of the ammunition chosen is greater than the target's lowest hull AF; never against a Hull Down or
 *   an Immobilized target (C5.71).
 * - Acquisition DRM do not apply to it, though the shot can gain Acquisition for a later normal shot (C5.71).
 * - A hit is not resolved on a To Kill Table, a Critical Hit included: a hull hit Immobilizes the target, any other hit
 *   has no effect (C5.72). No Collateral Attack follows, there being no To Kill DR.
 *
 * The Basic TK# is the number beneath the Gun's caliber on the To Kill Table, before the range modifications of Case D
 * (C7.24, C7.11): the 7-12 hex value, where every Case D row is 0 (the 3-6 hex band is +1 for APCR and AP of 25mm or less;
 * C7.24 EX: the 50L's Basic TK# 13).
 */

/** The Basic TK# of the shot's ammunition (ASLRB C7.11), or null when it has none (Smoke, WP). */
export function basicTk(env: QueryEnv, sc: ShotCtx): number | null {
  if (sc.ammo !== 'AP' && sc.ammo !== 'APCR' && sc.ammo !== 'APDS' && sc.ammo !== 'HEAT' && sc.ammo !== 'HE') return null;
  const tables = statics(env).tables;
  // The 7-12 hex band, where every Case D row is 0, and with the charts' own Basic TK# where the Starter Kit table differs.
  return fullTkNumber((r) => tables.toKill(sc.def, sc.ammo as TkAmmo, r), sc.def, sc.ammo, 7);
}

/** Why `sc` may not be a Deliberate Immobilization attempt (ASLRB C5.71), or null. */
export function deliberateImmobilizationIllegal(env: QueryEnv, sc: ShotCtx): string | null {
  if (sc.shot.targetType !== 'VTT') return 'Deliberate Immobilization uses the Vehicle Target Type (ASLRB C5.71)';
  if (sc.def.type === 'MG') return 'A MG cannot attempt Deliberate Immobilization (ASLRB C5.71)';
  if (sc.def.type === 'MTR') return 'A mortar\'s Indirect Fire cannot attempt Deliberate Immobilization (ASLRB C5.71)';
  if (sc.range > 6) return 'Deliberate Immobilization only at a range of six hexes or less (ASLRB C5.71)';
  // The attempt is judged on the target's Armor Factors, so the firer must know what it aims at: never a vehicle beneath a "?"
  // (nor a "?" with no vehicle beneath), the same answer whatever the "?" hides (ASLRB C5.71, A12.2).
  const target = sc.targetVehicle ? env.state.pieces[sc.targetVehicle] : undefined;
  const d = target ? vehicle(env, target) : null;
  if (!target || !d || !isKnownTo(env, target, sc.side)) return 'Deliberate Immobilization needs a Known vehicle target (ASLRB C5.7, C5.71)';
  if (target.tags[T3.immob] === true) return 'The target is already Immobilized (ASLRB C5.71)';
  if (shotHullDown(env, sc, target.id)) return 'The target is Hull Down (ASLRB C5.71)';
  const tk = basicTk(env, sc);
  const lowest = Math.min(d.af.hull.front, d.af.hull.side, d.af.hull.rear);
  if (tk === null) return 'This ammunition has no To Kill number (ASLRB C5.71)';
  if (tk <= lowest) return `The Basic TK# (${tk}) must exceed the target's lowest hull AF (${lowest}) (ASLRB C5.71)`;
  return null;
}

export interface DeliberateImmobilizationEvent {
  weapon: PieceId;
  target: PieceId;
  location: 'hull' | 'turret';
  immobilized: boolean;
}

export const deliberateImmobilizationModule: RuleModule = {
  id: 'asl.deliberateImmobilization',
  ref: 'ASLRB C5.7-C5.72',
  summary: 'Case G: a Deliberate Immobilization attempt at +5 To Hit; a hull hit Immobilizes the vehicle, nothing else has an effect.',
  requires: ['sk1.fire', 'asl.hullDown'],
  install(r) {
    r.event<DeliberateImmobilizationEvent>({ type: 'asl.caseG.hit', apply() {} });

    r.contribute({
      id: 'asl.caseG.legal',
      query: 'ordnance.deliberateImmobilization',
      ref: 'ASLRB C5.71',
      apply: (_v, { sc }, env) => deliberateImmobilizationIllegal(env, sc),
    });
    r.contribute({
      id: 'asl.th.caseG',
      query: 'ordnance.thDrm',
      ref: 'ASLRB C5.7',
      label: '+5 Deliberate Immobilization',
      when: (sc) => !!sc.shot.deliberateImmobilization,
      apply: (v) => v + 5,
    });
    r.suppress<'ordnance.thDrm'>({ id: 'asl.caseG.noCaseN', query: 'ordnance.thDrm', target: 'sk2.th.acquired', ref: 'ASLRB C5.71', label: 'no Acquisition DRM for Deliberate Immobilization', when: (sc) => !!sc.shot.deliberateImmobilization });

    // C5.72: the hit's Location decides it, a Critical Hit no different; no To Kill DR, no Collateral Attack, no Residual FP.
    r.procedure<ResolveHitFn>(OP.resolveHit, (next) => (ctx: Ctx, sc, hit, targets, results) => {
      if (!sc.shot.deliberateImmobilization || sc.shot.targetType !== 'VTT') return next!(ctx, sc, hit, targets, results);
      if (!hit.hit || !sc.targetVehicle || !ctx.state.pieces[sc.targetVehicle]) return [];
      const target = sc.targetVehicle;
      const location = hit.location ?? hitLocationOf(ctx, target, hit.dice, false, sc.loc ?? sc.hex);
      const immobilized = location === 'hull';
      ctx.emit('asl.caseG.hit', { weapon: sc.weapon, target, location, immobilized } satisfies DeliberateImmobilizationEvent);
      if (immobilized) applyVehicleEffect(ctx, target, 'immobilized', 'Deliberate Immobilization hull hit');
      return [];
    });
  },
};
