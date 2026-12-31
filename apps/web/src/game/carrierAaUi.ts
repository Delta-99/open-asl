import type { HexId, Piece, QueryEnv, SideId } from '@asl/engine';
import { carrierAaIllegal, carrierAaPending, hexOf, isCarrierA, pieceLabel } from '@asl/rules';
import { t } from '../i18n';
import { ruleCite } from './ruleCites';

/*
 * The fire wheel's AA counter entry for a Carrier A (British Vehicle Note 64): in a fire phase of its own side, "put the AA
 * counter on" (or "take it off") at the end of this phase, or call that off again. Greyed with the engine's reason (its BMG
 * fired this phase, its crew stunned, shocked, broken or in Melee).
 */

export interface CarrierAaEntry {
  label: string;
  hint: string;
  disabled?: true;
  vehicle: string;
}

const name = (env: QueryEnv, p: Piece) => pieceLabel(env, p).replace(/^\S+ /, '');

/** The AA entries for `side`'s Carriers A in `hex`. */
export function carrierAaEntries(env: QueryEnv, side: SideId, hex: HexId): CarrierAaEntry[] {
  const rule = ruleCite('carrierAa', true);
  return Object.values(env.state.pieces)
    .filter((v) => v.side === side && v.loc.kind === 'hex' && hexOf(env.state, v) === hex && !v.tags['wreck'] && isCarrierA(env, v))
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .map((v) => {
      const on = v.tags['aamgRemounted'] === true;
      const pending = carrierAaPending(env, v.id);
      const label = t(pending ? 'screen.carrierAa.cancel' : on ? 'screen.carrierAa.off' : 'screen.carrierAa.on', { vehicle: name(env, v) });
      const why = carrierAaIllegal(env, v.id, side);
      return { label, hint: why ?? t(pending ? 'screen.carrierAa.cancelHint' : 'screen.carrierAa.hint', { rule }), vehicle: v.id, ...(why ? { disabled: true as const } : {}) };
    });
}
