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
 * - German Vehicle Note 30: the PzKpfw VIE's mine dischargers ("M7" on the counter back) are "used (in CC/melee only) just
 *   like a sN, but with 12 FP and no smoke placement ability" (`cc.cdwsWeapon`): the same attack on the 12 column (the 6
 *   halved), Usage Number 7. They are no smoke dispenser, so they neither use nor are barred by the sD's Player Turn use
 *   (D13.2); the Tiger may dispense smoke in its MPh and fire them in the CCPh.
 * - D13.2/D13.34: it is the dispenser's use for the Player Turn; Q&A A11.622 & D7.213: not during CC Reaction Fire.
 * - "A Close Defense Weapon System attack cannot be combined with any other form of FP": it is an attack of its own, not the
 *   vehicle's only one. A11.622's example has the PzIVJ fire its sN, then attack again with its CMG in the same CCPh
 *   (A11.62: CMG, RMG and AAMG FP in one or more CC attacks), so the Starter Kit's bar on any other attack is lifted
 *   (`cc.cdwsEndsVehicleCc`).
 */

export { CDWS_ARMED, CDWS_EVENT, CDWS_FIRED, cdwsIllegal, cdwsTargets, cdwsUsage, cdwsWeapon, type CdwsAction, type CdwsEvent, type CdwsWeapon } from '../sk3/snCc';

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
  ref: 'ASLRB A11.622, D13.34; German Vehicle Note 30',
  summary: 'The Close Defense Weapon System (sN) in full ASL: armed by an attack on its Personnel Escort too; every unarmored unit and Vulnerable PRC in its Location; halved vs concealed units; the Tiger’s mine dischargers (German Vehicle Note 30) fire the same way with 12 FP.',
  install(r) {
    // German Vehicle Note 30: mine dischargers where the counter has no sN.
    r.contribute({
      id: 'asl.cdws.mineDischargers',
      query: 'cc.cdwsWeapon',
      ref: 'German Vehicle Note 30',
      apply(v, { vehicle: id }, env) {
        const p = env.state.pieces[id];
        const n = p && vehicle(env, p)?.mineDischargers;
        return v ?? (n ? { kind: 'M' as const, usage: n, fp: 12, dispenser: false } : null);
      },
    });
    r.contribute({ id: 'asl.cdws.otherAttacks', query: 'cc.cdwsEndsVehicleCc', ref: 'ASLRB A11.622 EX, A11.62', apply: () => false });
    r.contribute({ id: 'asl.cdws.targets', query: 'cc.snTargets', ref: 'ASLRB A11.622', apply: (_v, { vehicle: id }, env) => unarmoredInLocation(env, id) });
    r.contribute({
      id: 'asl.cdws.concealed',
      query: 'cc.snColumn',
      ref: 'Q&A to ASLRB A11.622',
      // Halved: the sN's 16 FP to the 8 column, the mine dischargers' 12 (German Vehicle Note 30) to the 6.
      apply: (v, { unit }, env) => (env.state.pieces[unit] && isConcealed(env.state.pieces[unit]!) ? v / 2 : v),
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
