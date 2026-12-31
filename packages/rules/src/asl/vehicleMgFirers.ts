import type { Ctx, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { defOf } from '../common/pieces';
import { FP, type FireDeclaration, type FireMode, type FireResolvedFn } from '../sk1/fire';
import { T, isGoodOrder, pieceOf, setTags, smc } from '../sk1/status';
import { T3, vehicleMgs } from '../sk3/status';
import { vehicleMgOf } from '../sk3/vehicleMg';
import { isHeroLike } from './heatOfBattle';
import { prcFireRefusal } from './prcFire';

/*
 * Who fires a vehicle's MG besides its crew (`FireDeclaration.vehicleMgBy`, `vehicle.mgFirerIllegal`). Full ASL only.
 * - ASLRB A15.23: "A hero is the only unit which may fire an AFV AAMG while a Rider"; D1.83: "a BU AFV cannot use its AAMG
 *   FP (although a Hero could do so in either case; A15.23)". He uses it as a MG (at full FP) with +1, his heroic -1 applying
 *   at Normal Range (A15.24), and forfeits his own FP for the phase (`asl/heroes.ts`). As a Rider his status and his
 *   vehicle's bar his fire as they bar any Rider's (`prc.fireRefusal`: D2.4, D.3, D3.3); the AAMG fires as the vehicle's MG,
 *   with its arcs, fire phase and Bounding/Motion halving (D1.83, D3.5).
 * - U.S. Multi-Applicable Vehicle Note E: "The Inherent crew may fire only the .50-cal MA unless it is malfunctioned or
 *   disabled, in which case the Inherent crew may fire a secondary AAMG instead. Otherwise, only a Good Order Passenger may
 *   use a secondary AAMG ... If such a Passenger is a lone SMC, it can fire one secondary AAMG; if ≥ two SMC or a MMC, all
 *   secondary AAMG can be fired. ... the MA AAMG and any/all secondary AAMG may be fired together as a FG or at separate
 *   targets (as per D3.5 ...). Each secondary AAMG, when being fired by a Passenger, counts as use of a SW by that
 *   Passenger" (the SW-use count is `sk1/fire.ts`'s, which reads `vehicleMgBy`). The Passenger's own status and its
 *   vehicle's bar it as any Passenger fire is barred (`prc.fireRefusal`: Good Order, D2.4, D.3, D3.3, BU, Shock).
 * - The fire of a MG by a Passenger or hero Rider is that unit's (it "counts as use of a SW by that Passenger"; Q&A A7.9:
 *   Passenger fire is not vehicular fire): the MG is tagged with its firer (`MG_FIRED_BY`, `vehicle.mgFiredByOther`) so
 *   that its fire counter does not mark the vehicle as having fired (D2.401: no Motion attempt "if already marked with a
 *   First Fire ... counter"). It is still one of the vehicle's MGs for D3.5: the same fire phase as the vehicle's other
 *   weapons "or that of its PRC", and Mandatory FG with them at one target. The tag comes off when the next Player Turn
 *   begins.
 * - D3.7: "Repair of an AAMG requires a CE crew or Hero Rider": a Good Order hero Rider may make the Rally Phase repair attempt
 *   of its vehicle's malfunctioned AAMG, whatever the crew's state (`vehicle.repairByIllegal`; the attempt is the
 *   `vehicle.repair` action's, once per weapon each RPh). Nobody else aboard repairs a vehicle's weapon.
 * - Notes H and I make each AAMG a MG of its own (`SwDef.secondaryAamg`): it malfunctions, is repaired, Disabled and Removed
 *   on its own (`asl/removal.ts`: the .50-cal as a dm HMG, the .30-cal as a dm MMG).
 */

/** A vehicle MG fired this Player Turn by a unit aboard other than its crew: that unit's id. */
export const MG_FIRED_BY = 'mgFiredBy';

/** Whether a vehicle's MA AAMG is malfunctioned or disabled (U.S. Vehicle Note E). */
function maAamgOut(env: QueryEnv, v: Piece): boolean {
  const ma = vehicleMgs(env, v.id).aamg;
  return !ma || ma.tags[T.malf] !== undefined || ma.tags[T3.mgDisabled] !== undefined || v.tags[T3.maDisabled] !== undefined;
}

const isSecondary = (env: QueryEnv, mg: PieceId): boolean => {
  const d = defOf(env, pieceOf(env, mg));
  return d.kind === 'sw' && !!d.secondaryAamg;
};

/** Why `firer` may not fire MG `mg` of vehicle `vid` (in `mode`), or null (A15.23, U.S. Vehicle Note E). */
export function vehicleMgFirerIllegal(env: QueryEnv, vid: PieceId, firer: PieceId, mg: PieceId, mode?: FireMode): string | null {
  const secondary = isSecondary(env, mg);
  if (firer === vid) {
    if (secondary && !maAamgOut(env, pieceOf(env, vid))) return 'The crew fires only the MA AAMG while it works: a Good Order Passenger fires the secondary AAMG (ASLRB U.S. Vehicle Note E)';
    return null;
  }
  const p = env.state.pieces[firer];
  if (!p || p.loc.kind !== 'aboard' || p.loc.by !== vid) return 'Only a unit aboard the vehicle fires its MG for its crew (ASLRB A15.23, U.S. Vehicle Note E)';
  if (p.loc.as === 'crew') return 'A SMC manning the vehicle is its crew';
  const kind = vehicleMgOf(env, mg)?.kind;
  if (p.loc.as === 'rider') {
    if (kind !== 'aamg' || !isHeroLike(env, p)) return 'A hero is the only unit which may fire an AFV AAMG while a Rider (ASLRB A15.23)';
  } else if (!secondary) return 'A Passenger fires only a secondary AAMG; the crew fires the vehicle\'s other MGs (ASLRB U.S. Vehicle Note E)';
  if (!isGoodOrder(env, p) && p.tags['berserk'] !== true) return `${firer} is not in Good Order`;
  return mode ? prcFireRefusal(env, firer, mode) : null;
}

/** The hero Riders on vehicle `vid` (A15.23), who may repair its AAMG (D3.7). */
export const heroRiders = (env: QueryEnv, vid: PieceId): Piece[] =>
  Object.values(env.state.pieces)
    .filter((p) => p.loc.kind === 'aboard' && p.loc.by === vid && p.loc.as === 'rider' && isHeroLike(env, p))
    .sort((a, b) => (a.id < b.id ? -1 : 1));

/** Why `by`, aboard vehicle `vid` but not its crew, may not try to repair `weapon` in the RPh (D3.7), or null. */
export function heroRiderRepairIllegal(env: QueryEnv, vid: PieceId, weapon: PieceId | 'ma', by: PieceId): string | null {
  const p = env.state.pieces[by];
  if (!p || p.loc.kind !== 'aboard' || p.loc.by !== vid || p.loc.as !== 'rider' || !isHeroLike(env, p)) return 'Only its crew, or a hero Rider for its AAMG, repairs a vehicle\'s weapon (ASLRB D3.7)';
  if (weapon === 'ma' || vehicleMgOf(env, weapon)?.kind !== 'aamg') return 'A hero Rider repairs only the AAMG (ASLRB D3.7)';
  if (!isGoodOrder(env, p)) return `${by} is not in Good Order`;
  return null;
}

/** U.S. Vehicle Note E: a lone SMC Passenger fires one secondary AAMG, ≥ two SMC or a MMC all of them. */
function loneSmcIllegal(env: QueryEnv, decl: FireDeclaration): string | null {
  const byVehicle = new Map<PieceId, PieceId[]>();
  for (const [mg, by] of Object.entries(decl.vehicleMgBy ?? {})) {
    const p = env.state.pieces[by];
    if (!p || p.loc.kind !== 'aboard' || p.loc.as !== undefined || !isSecondary(env, mg)) continue;
    byVehicle.set(p.loc.by, [...(byVehicle.get(p.loc.by) ?? []), mg]);
  }
  for (const [vid, mgs] of byVehicle) {
    if (mgs.length < 2) continue;
    const pax = Object.values(env.state.pieces).filter((x) => x.loc.kind === 'aboard' && x.loc.by === vid && x.loc.as === undefined && isGoodOrder(env, x));
    if (pax.every((x) => !!smc(env, x)) && pax.length < 2) return 'A lone SMC Passenger fires only one secondary AAMG (ASLRB U.S. Vehicle Note E)';
  }
  return null;
}

export const aslVehicleMgFirersModule: RuleModule = {
  id: 'asl.vehicleMgFirers',
  ref: 'ASLRB A15.23, D1.83; U.S. Multi-Applicable Vehicle Notes E, H, I',
  summary: 'A hero Rider fires and repairs his AFV\'s AAMG; a Good Order Passenger fires a secondary AAMG, which the crew fires only with the MA AAMG out of action.',
  requires: ['asl.prcFire', 'asl.heroes'],
  install(r) {
    r.contribute({
      id: 'asl.vehicleMgFirers.who',
      query: 'vehicle.mgFirerIllegal',
      ref: 'ASLRB A15.23; U.S. Vehicle Note E',
      apply: (_v, { vehicle, firer, mg, mode }, env) => vehicleMgFirerIllegal(env, vehicle, firer, mg, mode),
    });
    r.contribute({
      id: 'asl.vehicleMgFirers.heroRepair',
      query: 'vehicle.repairByIllegal',
      ref: 'ASLRB D3.7',
      apply: (_v, { vehicle, weapon, by }, env) => heroRiderRepairIllegal(env, vehicle, weapon, by),
    });
    r.contribute({ id: 'asl.vehicleMgFirers.loneSmc', query: 'fire.illegal', ref: 'U.S. Vehicle Note E', apply: (v, { decl }, env) => v ?? loneSmcIllegal(env, decl) });
    r.contribute({ id: 'asl.vehicleMgFirers.firedByOther', query: 'vehicle.mgFiredByOther', ref: 'U.S. Vehicle Note E; A15.23', apply: (v, { mg }, env) => v || env.state.pieces[mg]?.tags[MG_FIRED_BY] !== undefined });
    r.procedure<FireResolvedFn>(FP.fireResolved, (next) => (ctx, info) => {
      next?.(ctx, info);
      for (const [mg, by] of Object.entries(info.attack.vehicleMgBy ?? {}).sort(([a], [b]) => (a < b ? -1 : 1)))
        if (ctx.state.pieces[mg] && by !== (ctx.state.pieces[mg]!.loc as { by?: PieceId }).by) setTags(ctx, mg, { [MG_FIRED_BY]: by });
    });
    r.on({
      id: 'asl.vehicleMgFirers.clear',
      event: 'turn.playerTurn',
      handler(ctx: Ctx) {
        for (const p of Object.values(ctx.state.pieces).sort((a, b) => (a.id < b.id ? -1 : 1))) if (p.tags[MG_FIRED_BY] !== undefined) setTags(ctx, p.id, { [MG_FIRED_BY]: null });
      },
    });
  },
};
