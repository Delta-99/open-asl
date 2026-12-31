import type { HexId, Piece, QueryEnv, SideId } from '@asl/engine';
import { hexOf, inherentFormIllegal, inherentSwOf, pieceLabel } from '@asl/rules';
import { t } from '../i18n';
import { ruleCite } from './ruleCites';

/*
 * The fire wheel's inherent SW entry (U.S. Vehicle Note Z, German Vehicle Note 65): "Fire the inherent BAZ" on a vehicle that
 * carries one, in a fire phase of its side or Defensive First Fire. Chosen, the SW takes counter form (the engine's
 * `inherentSw.form`) and is then fired from the wheel's Gun entries as any SW. Greyed with the engine's reason: no unused PP,
 * the normal armament fired this Player Turn, the crew Stunned or Shocked, before the SW's date.
 */

export interface InherentSwEntry {
  label: string;
  hint: string;
  disabled?: true;
  vehicle: string;
}

const name = (env: QueryEnv, p: Piece) => pieceLabel(env, p).replace(/^\S+ /, '');

/** The inherent SW entries for `side`'s vehicles in `hex`. */
export function inherentSwEntries(env: QueryEnv, side: SideId, hex: HexId): InherentSwEntry[] {
  const rule = ruleCite('inherentSw', true);
  return Object.values(env.state.pieces)
    .filter((v) => v.side === side && v.loc.kind === 'hex' && hexOf(env.state, v) === hex && !v.tags['wreck'] && v.tags['inherentFormSw'] === undefined && inherentSwOf(env, v))
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .map((v) => {
      const why = inherentFormIllegal(env, v.id, side, env.state.decisions[env.state.decisions.length - 1]);
      const label = t('game.inherentSw.fire', { vehicle: name(env, v), sw: inherentSwOf(env, v)! });
      return { label, hint: why ?? t('game.inherentSw.hint', { rule }), vehicle: v.id, ...(why ? { disabled: true as const } : {}) };
    });
}
