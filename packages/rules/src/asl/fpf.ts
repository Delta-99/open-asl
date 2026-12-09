import type { RuleModule } from '@asl/engine';
import { FP, type FpfCasualtyFn } from '../sk1/fire';
import { P as MP, type RandomSelectFn } from '../sk1/morale';

export { fpfCapabilityIllegal, usableMgIfe } from '../sk1/movement';

/**
 * Final Protective Fire in full ASL (ASLRB A8.31), beyond what it shares with the Starter Kit.
 *
 * - Shared (`sk1/fire.ts` basicIllegal and `simpleDeclarations`, `sk1/movement.ts` fpfCapabilityIllegal): A7.353, "use of
 *   full SW/Gun capability during such attacks can negate inherent FP in the normal manner", in SFF, FPF and Final Fire vs
 *   an adjacent unit; A8.31, "All usable MG/IFE possessed by that unit (up to the unit's normal operation capabilities;
 *   7.35-.353) must be fired"; A8.3, a unit using SFF is marked Final Fire with all its SW, fired or not (`markFirers`),
 *   which leaves them FPF alone for the rest of the Player Turn; C2.29, a crew manning a Gun with IFE fires the IFE, alone.
 * - Here: A8.31, "Whenever a Casualty MC (10.31) ... applies to this NMC and ≥ 2 units are involved, use Random Selection
 *   to determine which unit is affected": the others take the NMC, which an Original 12 fails.
 */
export const aslFpfModule: RuleModule = {
  id: 'asl.fpf',
  ref: 'ASLRB A8.31',
  summary: 'FPF: Random Selection of the Casualty MC.',
  requires: ['sk1.fire', 'sk1.movement', 'sk1.morale'],
  install(r) {
    r.procedure<FpfCasualtyFn>(FP.fpfCasualty, () => (ctx, users) =>
      users.length >= 2 ? ctx.proc<RandomSelectFn>(MP.randomSelect)(ctx, users, 1, 'FPF Casualty MC', { ties: true }) : users,
    );
  },
};
