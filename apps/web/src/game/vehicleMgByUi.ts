import type { Piece, PieceId, QueryEnv } from '@asl/engine';
import type { FireMode } from '@asl/rules';
import { defOf, isHeroLike, pieceLabel, secondaryAamgs, swHeldBy, vehicleMgUnavailable, vehicleMgs } from '@asl/rules';
import { t } from '../i18n';
import { ruleCite } from './ruleCites';

/*
 * Full ASL: a vehicle MG fired by someone other than its crew (`FireDeclaration.vehicleMgBy`): a Good Order Passenger fires
 * a secondary AAMG (ASLRB U.S. Multi-Applicable Vehicle Note E), a hero Rider the AFV's AAMG (A15.23). One wheel entry per
 * such MG and unit aboard, "AAMG 2: fired by 4-6-7", greyed with the engine's reason; the target is then clicked on the map.
 */

export interface VehicleMgByEntry {
  label: string;
  hint: string;
  disabled?: true;
  mg: PieceId;
  by: PieceId;
}

const name = (env: QueryEnv, p: Piece | undefined) => pieceLabel(env, p).replace(/^\S+ /, '');

/**
 * The entries for vehicle `v`'s AAMG fired by a unit aboard it in `mode`. In Bounding First Fire the entry is offered on the
 * hex clicked and fires there at once (`atHex`): its hint says so.
 */
export function vehicleMgByEntries(env: QueryEnv, v: Piece, mode: FireMode, atHex = false): VehicleMgByEntry[] {
  const out: VehicleMgByEntry[] = [];
  const ma = vehicleMgs(env, v.id).aamg;
  const secondaries = secondaryAamgs(env, v.id);
  const aboard = Object.values(env.state.pieces)
    .filter((p) => p.loc.kind === 'aboard' && p.loc.by === v.id && p.loc.as !== 'crew' && defOf(env, p).kind !== 'sw' && defOf(env, p).kind !== 'gun')
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  for (const p of aboard) {
    const rider = p.loc.kind === 'aboard' && p.loc.as === 'rider';
    // Note E: a Passenger fires a secondary AAMG; A15.23: a hero Rider the AAMG (its secondary ones too).
    const mgs = rider ? (isHeroLike(env, p) ? [...(ma ? [ma] : []), ...secondaries] : []) : secondaries;
    for (const w of mgs) {
      if (w.tags['fire'] || w.tags['malf'] || w.tags['mgDisabled'] || swHeldBy(env.state, v.id).every((x) => x.id !== w.id)) continue;
      const fp = (defOf(env, w) as { fp: number }).fp;
      const why = vehicleMgUnavailable(env, w.id, p.id, mode);
      out.push({
        label: t('screen.vehicleMgBy.entry', { fp, unit: name(env, p) }),
        hint: why ?? t(rider ? (atHex ? 'screen.vehicleMgBy.heroBffHint' : 'screen.vehicleMgBy.heroHint') : atHex ? 'screen.vehicleMgBy.bffHint' : 'screen.vehicleMgBy.hint', { rule: ruleCite(rider ? 'heroAamg' : 'secondaryAamg', true) }),
        ...(why ? { disabled: true as const } : {}),
        mg: w.id,
        by: p.id,
      });
    }
  }
  return out;
}
