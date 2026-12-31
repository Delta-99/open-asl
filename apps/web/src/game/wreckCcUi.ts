import type { HexId, Piece, QueryEnv, SideId } from '@asl/engine';
import { hexOf, pieceLabel, wreckCcCandidates, wreckCcPending, type WreckCcPreAction } from '@asl/rules';
import { t } from '../i18n';
import { ruleCite } from './ruleCites';

/*
 * The wheel's entries for a Close Combat attack on a non-burning wreck (ASLRB D10.1: "may be attacked by either side"), on the
 * wreck's hex at a phase decision of the side's own before the CCPh: one per attacker group (one MMC, a SMC, or an MMC with a
 * SMC), declared ahead and resolved as the CCPh ends. Ticked while declared (choosing it again cancels it), greyed with the
 * engine's reason. Optional: nothing asks for it.
 */

export interface WreckCcEntry {
  label: string;
  hint: string;
  active: boolean;
  disabled?: true;
  action: Omit<WreckCcPreAction, 'side' | 'decisionId'>;
}

const name = (env: QueryEnv, p: Piece) => pieceLabel(env, p).replace(/^\S+ /, '');

/** The wreck CC entries for `side` in `hex`. */
export function wreckCcEntries(env: QueryEnv, side: SideId, hex: HexId): WreckCcEntry[] {
  const rule = ruleCite('wreckCc', true);
  const pending = wreckCcPending(env).filter((d) => d.side === side);
  return wreckCcCandidates(env, side)
    .filter((c) => hexOf(env.state, env.state.pieces[c.wreck]!) === hex)
    .map((c) => {
      const active = pending.some((d) => d.wreck === c.wreck && d.attackers.length === c.attackers.length && d.attackers.every((a) => c.attackers.includes(a)));
      const label = t('screen.wreckCc.attack', { attackers: c.attackers.map((a) => name(env, env.state.pieces[a]!)).join(' + '), wreck: name(env, env.state.pieces[c.wreck]!) });
      const hint = c.illegal ?? t(active ? 'screen.wreckCc.cancelHint' : 'screen.wreckCc.hint', { rule });
      return { label, hint, active, action: { type: 'cc.wreckPre', attackers: c.attackers, wreck: c.wreck }, ...(c.illegal ? { disabled: true as const } : {}) };
    });
}
