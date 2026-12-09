import type { PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { statics, swHeldBy } from '../common/pieces';
import { FP, type CowerMarkedFn, type FireAttackCtx } from '../sk1/fire';
import { P as MP, type RandomSelectFn } from '../sk1/morale';
import { mmc, pieceOf } from '../sk1/status';
import type { NoCowerParams } from '../sk2/ssr';

/**
 * Cowering in full ASL (ASLRB A7.9, A9.12, A25.45, A1.123, A19.33).
 *
 * "Cowering affects all fire except that from a SMC, berserk or Fanatic unit, Fire Lane, IFE, Canister, Aircraft, British
 * Elite and First Line units, Finns ..., Sniper, ordnance, OBA, or any form of vehicular fire" (A7.9). The Starter Kit's
 * shift (`sk1.cower.base`: any MMC firer, no leader directing; two columns with an Inexperienced MMC, A19.33 "even in
 * conjunction with other troops") already leaves out SMC, IFE, ordnance, vehicles, Fire Lanes and Residual FP; this adds:
 * - British Elite and 1st Line MMC are immune (A25.45), Infantry crews being Elite (A1.123), but not the Free French
 *   (A25.45 EXC). A card's "do not cower" SSR still lists its own units (`ssr.no-cower`).
 * - A Fire Group cowers when any firer Cowering can affect takes part (the immune ones do not exempt it); "Random
 *   Selection is used to determine the unit(s) (and its SW) that becomes marked with a Prep or Final Fire counter", among
 *   those units only, ties all (A.9). Each selected unit is marked "as well as all of its SW regardless of whether it was
 *   using its inherent FP"; the other firers are marked as their own fire earns, their SW keeping ROF by the colored dr.
 * - "If a leader fires/uses a SW ... the SW is exempt from Cowering" (A9.12): a SW whose firer is a SMC is never selected
 *   and keeps its ROF by the colored dr.
 * - A Fanatic unit is immune (A10.8; `asl/fanatic.ts`).
 * Not in play: berserk, heroes (A15.24), Finns, Canister, Aircraft, the Chinese (G18.3). A Sniper attack has no FP to cower (A14.3,
 * `asl/sniperResolve.ts`).
 */

/** Whether Cowering can affect a firing MMC (ASLRB A7.9, A25.45, A1.123; a card's no-cower SSR). */
export function cowerExempt(env: QueryEnv, id: PieceId): boolean {
  const p = pieceOf(env, id);
  const m = mmc(env, p);
  if (!m) return true;
  // "a ... Fanatic unit" (A7.9, A10.8), a berserk one (A7.9, A15.42).
  if (p.tags['fanatic'] === true || p.tags['berserk'] === true) return true;
  const sc = statics(env).scenario;
  const freeFrench = sc.service?.armies?.[p.side] === 'free-french';
  if (m.nationality === 'br' && !freeFrench && (m.quality === 'E' || m.quality === '1' || m.kind === 'crew')) return true;
  return sc.ssr
    .filter((s) => s.module === 'no-cower')
    .map((s) => s.params as unknown as NoCowerParams)
    .some((q) => q.side === p.side && ((q.crews && m.kind === 'crew') || q.defs?.includes(p.defId) || q.qualities?.includes(m.quality)));
}

/** The firing units of an attack Cowering can affect: its MMC firers less the immune ones (ASLRB A7.9). */
export function cowerCandidates(env: QueryEnv, attack: FireAttackCtx): PieceId[] {
  return [...new Set(attack.parts.map((p) => p.firer))].filter((id) => env.state.pieces[id] && !cowerExempt(env, id)).sort();
}

export const COWER_EVENT = 'asl.cower.marked';
export interface CowerMarkedEvent {
  /** The units the Random Selection marked (all when one only could be), and their SW. */
  units: PieceId[];
  sw: PieceId[];
  /** The units it chose among. */
  among: PieceId[];
}

export const aslCoweringModule: RuleModule = {
  id: 'asl.cowering',
  ref: 'ASLRB A7.9, A9.12, A25.45',
  summary: 'Cowering: British Elite and 1st Line immune; Random Selection of the unit(s) marked, with all their SW.',
  requires: ['sk1.fire', 'sk1.morale'],
  install(r) {
    r.event<CowerMarkedEvent>({ type: COWER_EVENT, apply() {} });
    // No shift when every MMC firing is immune (A7.9, A25.45); the Inexperienced doubling stays the base's (A19.33).
    r.contribute({
      id: 'asl.cower.immune',
      query: 'fire.cowerShift',
      layer: 900,
      ref: 'ASLRB A7.9, A25.45',
      label: 'firers immune to Cowering',
      apply: (v, { attack }, env) => (v > 0 && cowerCandidates(env, attack).length === 0 ? 0 : v),
    });
    r.procedure<CowerMarkedFn>(FP.cowerMarked, () => (ctx, attack) => {
      const among = cowerCandidates(ctx, attack);
      const units = among.length > 1 ? ctx.proc<RandomSelectFn>(MP.randomSelect)(ctx, among, 1, 'Cowering', { ties: true }) : among;
      const sw = units.flatMap((u) => swHeldBy(ctx.state, u).map((w) => w.id)).sort();
      ctx.emit(COWER_EVENT, { units, sw, among } satisfies CowerMarkedEvent);
      return units;
    });
  },
};
