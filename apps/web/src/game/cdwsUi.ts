import type { Action, HexId, PieceId, QueryEnv } from '@asl/engine';
import { cdwsWeapon, locOf, pieceLabel } from '@asl/rules';
import { t } from '../i18n';

/*
 * The Close Defense Weapon System, "sN" (SK4 Close Combat sidebar, 7.5; ASLRB A11.622), in the CC declaration: one button per own AFV in the Location
 * that has one, greyed with the engine's reason (not BU, not yet attacked, used this Player Turn). Full ASL: the Tiger's mine
 * dischargers (German Vehicle Note 30) are such a weapon, with 12 FP.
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
    .filter((p) => p.side === side && locOf(env.state, p) === hex && cdwsWeapon(env, p) !== null)
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .map((v) => {
      const w = cdwsWeapon(env, v)!;
      const m = w.kind === 'M';
      return {
        vehicle: v.id,
        label: t(m ? 'game.cdws.fireM' : 'game.cdws.fire', { vehicle: pieceLabel(env, v), n: String(w.usage) }),
        disabled: check({ type: 'cc.sN', vehicle: v.id }),
        hint: t(m ? 'game.cdws.hintM' : 'game.cdws.hint'),
      };
    });
}
