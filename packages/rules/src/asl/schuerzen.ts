import type { Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { hexOfLoc, type LocId } from '../common/location';
import { statics } from '../common/pieces';
import { MOVE_ENTER, type MoveEnterFn } from '../sk1/movement';
import { setTags } from '../sk1/status';
import { scenarioDate } from '../sk2/ammo';
import type { Facing } from '../sk3/facing';
import { isWreck, vehicle } from '../sk3/status';
import { rubbleAt, tbThrough } from './rubble';
import { vbmTag } from './vbm';
import { woodsTbThrough } from './woodsTb';

/*
 * Schuerzen (ASLRB D11.2-D11.23), full ASL only, by SSR.
 * - D11.2: "A turreted AFV with Schuerzen has them on its hull sides and turret sides and rear. A non-turreted AFV with
 *   Schuerzen has them only on the sides of both its hull and superstructure."
 * - D11.21: "Only the following AFV can have Schuerzen, and not before July 1943 ... symbolized on the reverse of their
 *   counters by the notation 'Sz'" (`VehicleDef.schuerzen`). "These AFV are considered to have Schuerzen only if so
 *   designated by SSR": the `schuerzen` SSR names a side and (optionally) the counters. Before July 1943 none has them.
 *   The optional availability DR (D11.211, H1.42) is not built.
 * - D11.22: "All Schuerzen are automatically lost if the AFV enters rubble or a building/woods obstacle unless on a
 *   previously placed TB or while crossing a road hexside": an entry into such a hex outright (not in Bypass of it; a
 *   vehicle in Bypass has not entered the obstacle) takes them off for the rest of the game (`szLost`). Setting up in such
 *   a hex is no entry.
 * - D11.23: "Any HEAT round (including all SCW) hitting a Target Facing protected by Schuerzen causes a doubling of the
 *   lower dr on the resulting To Kill DR" (`vehicle.tkDice`). An ATR fires no HEAT: no effect. A Dud stays judged on the
 *   dice rolled.
 */

export const SCHUERZEN_MODULE = 'schuerzen';
export interface SchuerzenParams {
  side: SideId;
  /** The counters with Schuerzen; every "Sz" counter of the side when absent. */
  defs?: string[];
  /** The card's name for the rule, e.g. 'SSR 3'. */
  rule?: string;
}
/** A vehicle whose Schuerzen are lost (D11.22). Lasting. */
export const SZ_LOST = 'szLost';
export const SZ_LOST_EVENT = 'asl.sz.lost';
export interface SzLostEvent {
  vehicle: PieceId;
  hex: string;
}

const paramsOf = (env: QueryEnv): SchuerzenParams[] =>
  statics(env)
    .scenario.ssr.filter((s) => s.module === SCHUERZEN_MODULE && s.params)
    .map((s) => s.params as unknown as SchuerzenParams);

/** D11.21: not before July 1943. */
export function schuerzenDated(env: QueryEnv): boolean {
  const { year, month } = scenarioDate(env);
  return year === undefined || year > 1943 || (year === 1943 && month >= 7);
}

/** Whether `p` carries Schuerzen now: a "Sz" counter the SSR fits them to, on a scenario from July 1943, not yet lost. */
export function hasSchuerzen(env: QueryEnv, p: Piece | undefined): boolean {
  if (!p || p.tags[SZ_LOST] === true || isWreck(p)) return false;
  return fitted(env, p);
}

/** Whether the SSR fits Schuerzen to `p` (lost or not). */
export function fitted(env: QueryEnv, p: Piece): boolean {
  const d = vehicle(env, p);
  if (!d?.schuerzen || !schuerzenDated(env)) return false;
  return paramsOf(env).some((q) => q.side === p.side && (!q.defs || q.defs.includes(p.defId)));
}

/** D11.2: the Target Facings Schuerzen protect: hull sides; turret sides and rear (turreted) or superstructure sides (NT). */
export function szProtects(turreted: boolean, location: 'hull' | 'turret', facing: Facing): boolean {
  if (facing === 'side') return true;
  return turreted && location === 'turret' && facing === 'rear';
}

/** D11.22: whether entering `to` from `from` strips the Schuerzen: rubble or a building/woods obstacle, not along a prior TB or a road hexside. */
export function szLostEntering(env: QueryEnv, from: string | null, to: LocId): boolean {
  const map = statics(env).map;
  const hex = hexOfLoc(to);
  const h = map.hex(hex);
  if (!h) return false;
  const obstacle = h.terrain === 'woods' || h.terrain.startsWith('building') || h.terrain.startsWith('rubble') || !!rubbleAt(env, hex);
  if (!obstacle) return false;
  if (from && map.roadHexside?.(from, hex)) return false;
  if (tbThrough(env, from, hex) || woodsTbThrough(env, hex, from)) return false;
  return true;
}

export const aslSchuerzenModule: RuleModule = {
  id: 'asl.schuerzen',
  ref: 'ASLRB D11.2-D11.23',
  summary: 'Schuerzen by SSR: a HEAT To Kill DR against a protected Target Facing doubles its lower dr; lost on entering rubble, woods or a building.',
  requires: ['sk3.toKill', 'sk1.movement'],
  install(r) {
    r.event<SzLostEvent>({ type: SZ_LOST_EVENT, apply() {} });
    r.contribute({
      id: 'asl.sz.tkDice',
      query: 'vehicle.tkDice',
      ref: 'ASLRB D11.23',
      apply(v, { vehicle: id, ammo, location, facing }, env): [number, number] {
        if (ammo !== 'HEAT') return v;
        const p = env.state.pieces[id];
        const d = p && vehicle(env, p);
        if (!d || !hasSchuerzen(env, p) || !szProtects(d.turret !== 'NT', location, facing)) return v;
        return v[0] <= v[1] ? [v[0] * 2, v[1]] : [v[0], v[1] * 2];
      },
    });
    // D11.22: lost on entering the obstacle outright; the decision is taken on the board as it was before the entry.
    r.procedure<MoveEnterFn>(MOVE_ENTER, (next) => (ctx, ms, to, cost, woods, extra) => {
      const id = ms.vehicle ? ms.units[0] : undefined;
      const p = id ? ctx.state.pieces[id] : undefined;
      const lose = !!p && hasSchuerzen(ctx, p) && szLostEntering(ctx, ms.hex, to);
      next?.(ctx, ms, to, cost, woods, extra);
      if (!lose || !id) return;
      const now = ctx.state.pieces[id];
      if (!now || now.loc.kind !== 'hex' || now.loc.hex !== hexOfLoc(to)) return;
      if (vbmTag(now)?.hex === hexOfLoc(to)) return;
      setTags(ctx, id, { [SZ_LOST]: true });
      ctx.emit(SZ_LOST_EVENT, { vehicle: id, hex: hexOfLoc(to) } satisfies SzLostEvent);
    });
  },
};
