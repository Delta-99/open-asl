import type { PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { defOf, isPersonnelDef } from '../common/pieces';
import { isAt, locOf } from '../common/location';
import { pieceOf } from '../sk1/status';
import { isWreck, vehicle } from '../sk3/status';
import { isConcealed } from '../sk4/status';
import { vulnerablePrcOf } from './prc';

/*
 * The Close Defense Weapon System, "sN" (ASLRB A11.622, D13.34): the attack itself is the Starter Kit's (`sk3/snCc.ts`, the
 * SK4 Close Combat sidebar); full ASL widens it.
 * - A11.622: "only during the CCPh after the AFV or its Personnel Escort has been attacked in that CCPh (11.31)": a CC
 *   attack on a friendly Personnel unit in its Location arms it too (`cc.snArmedBy`). Q&A to A11.31 & A11.622: not when the
 *   other side declines to attack.
 * - "it must attack all unarmored units in its Location (including friendly Personnel/Vulnerable PRC/unarmored vehicle)"
 *   (`cc.snTargets`).
 * - Q&A to A11.622: no Armor Leader, Stun or CC DRM; 16 FP even in Motion; halved against concealed units, the 8 column
 *   (`cc.snColumn`).
 * - D13.2/D13.34: it is the dispenser's use for the Player Turn; Q&A A11.622 & D7.213: not during CC Reaction Fire.
 */

export { CDWS_ARMED, CDWS_EVENT, CDWS_FIRED, cdwsIllegal, cdwsTargets, cdwsUsage, type CdwsAction, type CdwsEvent } from '../sk3/snCc';

/** Every unarmored unit in the AFV's Location, friendly ones too, and every Vulnerable PRC there (A11.622). */
function unarmoredInLocation(env: QueryEnv, vehicleId: PieceId): PieceId[] {
  const loc = locOf(env.state, pieceOf(env, vehicleId));
  if (!loc) return [];
  const out = new Set<PieceId>();
  for (const p of Object.values(env.state.pieces)) {
    if (p.id === vehicleId || p.loc.kind !== 'hex' || !isAt(p, loc)) continue;
    if (isPersonnelDef(defOf(env, p))) out.add(p.id);
    else if (vehicle(env, p)?.unarmored && !isWreck(p)) out.add(p.id);
    if (vehicle(env, p) && !isWreck(p)) for (const u of vulnerablePrcOf(env, p.id)) out.add(u);
  }
  return [...out].sort();
}

export const aslCdwsModule: RuleModule = {
  id: 'asl.cdws',
  ref: 'ASLRB A11.622, D13.34',
  summary: 'The Close Defense Weapon System (sN) in full ASL: armed by an attack on its Personnel Escort too; every unarmored unit and Vulnerable PRC in its Location; halved vs concealed units.',
  install(r) {
    r.contribute({ id: 'asl.cdws.targets', query: 'cc.snTargets', ref: 'ASLRB A11.622', apply: (_v, { vehicle: id }, env) => unarmoredInLocation(env, id) });
    r.contribute({
      id: 'asl.cdws.concealed',
      query: 'cc.snColumn',
      ref: 'Q&A to ASLRB A11.622',
      apply: (v, { unit }, env) => (env.state.pieces[unit] && isConcealed(env.state.pieces[unit]!) ? Math.min(v, 8) : v),
    });
    r.contribute({
      id: 'asl.cdws.escort',
      query: 'cc.snArmedBy',
      ref: 'ASLRB A11.622, A11.31',
      apply: (v, { vehicle: id, target }, env) => {
        if (v) return true;
        const t = env.state.pieces[target];
        const veh = env.state.pieces[id];
        return !!t && !!veh && t.side === veh.side && isPersonnelDef(defOf(env, t));
      },
    });
  },
};
