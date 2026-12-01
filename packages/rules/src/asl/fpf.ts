import type { PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { swHeldBy } from '../common/pieces';
import { FP, type FireDeclaration, type FireMode, type FpfCasualtyFn } from '../sk1/fire';
import { P as MP, type RandomSelectFn } from '../sk1/morale';
import { firstFireTargets, moveState } from '../sk1/moveState';
import { shotsLeft } from '../sk1/movement';
import { gun, isBroken, isMalf, mmc, pieceOf, smc, sw } from '../sk1/status';

/**
 * Final Protective Fire and its Subsequent First Fire sibling in full ASL (ASLRB A8.31, A8.3, A7.353, A8.311, C2.29).
 *
 * - A7.353: SFF, FPF and Final Fire vs an adjacent unit "retain halved inherent FP for those attacks (regardless of how they
 *   were used during First Fire)—although use of full SW/Gun capability during such attacks can negate inherent FP in the
 *   normal manner" (A7.351, A7.352): a squad firing two SW, or a HS/crew/SMC firing one, adds no FP of its own there. The
 *   Starter Kit lets the unit fire its own FP with the SW (SK1 4.0, 3.3.1).
 * - A8.31: "All usable MG/IFE possessed by that unit (up to the unit's normal operation capabilities; 7.35-.353) must be
 *   fired": a squad fires up to two of them (and its own FP only beside one), a HS or crew one and no FP of its own (the
 *   official Q&A to A7.353 & A8.31: a HS "must use its LMG and cannot use its inherent FP"). Usable: every MG or IFE the
 *   unit holds that could make this attack alone (not malfunctioned or disabled, in its Covered Arc, no Fire Lane in place,
 *   a shot left at this expenditure), a captured one included. A crew manning a Gun with IFE fires the IFE, alone (C2.29:
 *   "not considered ordnance" when using IFE, so A8.311's "Infantry manning ordnance cannot fire it" does not reach it;
 *   C2.29 again: IFE forms no FG); a crew whose Gun has none fires its own FP (A8.311).
 * - A8.31: "Whenever a Casualty MC (10.31) ... applies to this NMC and ≥ 2 units are involved, use Random Selection to
 *   determine which unit is affected": the others take the NMC, which an Original 12 fails.
 * - A8.3: "Whenever a unit uses Subsequent First Fire, it must use all MG/IFE in its possession (up to the unit's normal
 *   operation capabilities ...) as Subsequent First Fire or forfeit their use for the remainder of that Player Turn (barring
 *   FPF); a squad may not split its usable inherent FP from that of its MG/IFE during Subsequent First Fire unless it opts to
 *   not use the remaining FP/SW at all". Already so: a unit using SFF is marked Final Fire with all its SW, fired or not
 *   (`markFirers`, SK1 3.3.1 says the same), which leaves them FPF alone for the rest of the Player Turn; A7.353 above
 *   keeps a SFF attack within the unit's capability.
 */

/** The SW a unit may fire in one phase: a squad two, any other unit one (ASLRB A7.351, A7.352, A9.12). */
const capability = (env: QueryEnv, holder: PieceId): number => (mmc(env, pieceOf(env, holder))?.kind === 'squad' ? 2 : 1);

/** An Infantry MG of a unit, or a Gun with IFE it mans (ASLRB A8.31 "MG/IFE"). */
const isMgOrIfe = (env: QueryEnv, id: PieceId): boolean => {
  const p = pieceOf(env, id);
  if (['LMG', 'MMG', 'HMG'].includes(sw(env, p)?.type ?? '')) return true;
  return !!gun(env, p)?.ife;
};

/** The MG/IFE `holder` could fire at the moving stack now, alone, in `mode` (ASLRB A8.31, A8.3 "usable"). */
export function usableMgIfe(env: QueryEnv, holder: PieceId, target: FireDeclaration['target'], mode: FireMode, side: SideId): PieceId[] {
  const ms = moveState(env);
  const moving = ms ? firstFireTargets(env, ms) : undefined;
  return swHeldBy(env.state, holder)
    .filter((w) => isMgOrIfe(env, w.id) && !isMalf(w) && !w.tags['mgDisabled'] && (!ms || shotsLeft(env, ms, w.id) > 0))
    .filter((w) => !env.query('fire.illegal', { decl: { units: [], sw: [w.id], target }, mode, side, ...(moving ? { moving } : {}) }, null))
    .map((w) => w.id)
    .sort();
}

/** Whether `holder` could add its own FP to an attack at `target` now (ASLRB A8.3, A8.31). */
function ownFpUsable(env: QueryEnv, holder: PieceId, target: FireDeclaration['target'], mode: FireMode, side: SideId): boolean {
  const p = pieceOf(env, holder);
  if (!mmc(env, p) || isBroken(p)) return false;
  const ms = moveState(env);
  if (ms && shotsLeft(env, ms, holder) <= 0) return false;
  const moving = ms ? firstFireTargets(env, ms) : undefined;
  return !env.query('fire.illegal', { decl: { units: [holder], sw: [], target }, mode, side, ...(moving ? { moving } : {}) }, null);
}

/** Why a FPF declaration does not fire `holder`'s usable MG/IFE up to its capability (ASLRB A8.31, A7.353), or null. */
export function fpfCapabilityIllegal(env: QueryEnv, decl: FireDeclaration, holder: PieceId, side: SideId): string | null {
  const usable = usableMgIfe(env, holder, decl.target, 'fpf', side);
  const fired = usable.filter((id) => decl.sw.includes(id));
  const need = Math.min(capability(env, holder), usable.length);
  const mine = swHeldBy(env.state, holder).map((w) => w.id).filter((id) => decl.sw.includes(id)).length;
  if (fired.length < need) {
    const left = usable.filter((id) => !decl.sw.includes(id));
    return need < usable.length
      ? `${holder} is using FPF: it must fire ${need} of its usable MG/IFE (${usable.join(', ')}) (ASLRB A8.31, A7.353)`
      : `${holder} is using FPF: it must fire its usable MG/IFE (${left.join(', ')} missing) (ASLRB A8.31)`;
  }
  // Its own FP too when the weapons leave it any (a squad firing one SW; any unit firing none), and none may be negated.
  const p = pieceOf(env, holder);
  const ownLeft = !!mmc(env, p) && (mmc(env, p)!.kind === 'squad' ? mine < 2 : mine === 0);
  if (ownLeft && !decl.units.includes(holder) && !smc(env, p) && ownFpUsable(env, holder, decl.target, 'fpf', side)) {
    return `${holder} is using FPF: it must fire all its FP${mine ? ' with its MG' : ''} (ASLRB A8.31)`;
  }
  return null;
}

export const aslFpfModule: RuleModule = {
  id: 'asl.fpf',
  ref: 'ASLRB A8.31, A8.3, A7.353, A8.311, C2.29',
  summary: 'FPF: every usable MG/IFE up to the unit\'s capability, full capability negating its own FP; Random Selection of the Casualty MC.',
  requires: ['sk1.fire', 'sk1.movement', 'sk1.morale'],
  install(r) {
    r.contribute({ id: 'asl.fpf.negates', query: 'fire.swNegatesOwnFp', ref: 'ASLRB A7.353', apply: () => true });
    r.contribute({
      id: 'asl.fpf.capability',
      query: 'fire.fpfIllegal',
      ref: 'ASLRB A8.31, A7.353',
      layer: 900,
      apply: (_v, { decl, holder, side }, env) => fpfCapabilityIllegal(env, decl, holder, side),
    });
    r.procedure<FpfCasualtyFn>(FP.fpfCasualty, () => (ctx, users) =>
      users.length >= 2 ? ctx.proc<RandomSelectFn>(MP.randomSelect)(ctx, users, 1, 'FPF Casualty MC', { ties: true }) : users,
    );
  },
};
