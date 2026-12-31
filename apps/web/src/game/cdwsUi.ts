import type { Action, HexId, PieceId, QueryEnv } from '@asl/engine';
import { cdwsUsage, locOf, pieceLabel } from '@asl/rules';
import { t } from '../i18n';

/*
 * The Close Defense Weapon System, "sN" (SK4 Close Combat sidebar, 7.5; ASLRB A11.622), in the CC declaration: one button per own AFV in the Location
 * that has one, greyed with the engine's reason (not BU, not yet attacked, used this Player Turn).
 */

export interface CdwsButton {
  vehicle: PieceId;
  label: string;
  disabled: string | null;
  hint: string;
}

/** The sN buttons of `side` in CC Location `hex`; `check` is the engine's validation of `cc.sN`. */
export function cdwsButtons(env: QueryEnv, hex: HexId, side: string | null | undefined, check: (a: Omit<Action, 'decisionId' | 'side'>) => string | null): CdwsButton[] {
  if (!side) return [];
  return Object.values(env.state.pieces)
    .filter((p) => p.side === side && locOf(env.state, p) === hex && cdwsUsage(env, p) !== null)
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .map((v) => ({
      vehicle: v.id,
      label: t('game.cdws.fire', { vehicle: pieceLabel(env, v), n: String(cdwsUsage(env, v)) }),
      disabled: check({ type: 'cc.sN', vehicle: v.id }),
      hint: t('game.cdws.hint'),
    }));
}
