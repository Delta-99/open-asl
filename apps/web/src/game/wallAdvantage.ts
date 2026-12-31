import type { Piece, QueryEnv, SideId } from '@asl/engine';
import { defOf, driftsAt, isWeaponDef, pieceLabel, wallSidesOf } from '@asl/rules';
import { t } from '../i18n';

/*
 * The units of a hex that get a "Claim / Forfeit Wall Advantage" entry on its wheel (ASLRB B9.32, B9.322): the side's own
 * units beside a wall hexside of the hex. A SW or Gun counter there (a Set DC, a dropped weapon) and a wreck are no units, so
 * they get no entry.
 */
export function waUnitsHere(env: QueryEnv, pieces: Piece[], owner: SideId | null): Piece[] {
  return pieces.filter((p) => p.side === owner && p.loc.kind === 'hex' && !isWeaponDef(defOf(env, p)) && p.tags['wreck'] !== true && wallSidesOf(env, p).length > 0);
}

/**
 * The Claim or Forfeit entry of unit `p`: beside a Drift hexside it names the Drift, a hedge for WA and TEM (ASLRB E3.752,
 * B9.31).
 */
export function waEntryText(env: QueryEnv, p: Piece, forfeit: boolean): { label: string; hint: string } {
  const unit = pieceLabel(env, p).replace(/^\S+ /, '');
  const hex = p.loc.kind === 'hex' ? p.loc.hex : null;
  const driftIds = new Set(hex ? driftsAt(env, hex).map((d) => d.id) : []);
  if (wallSidesOf(env, p).some((o) => driftIds.has(o.id)))
    return forfeit ? { label: t('screen.wa.forfeitDrift', { unit }), hint: t('screen.wa.forfeitHint') } : { label: t('screen.wa.claimDrift', { unit }), hint: t('screen.wa.claimDriftHint') };
  return forfeit ? { label: t('screen.wa.forfeit', { unit }), hint: t('screen.wa.forfeitHint') } : { label: t('screen.wa.claim', { unit }), hint: t('screen.wa.claimHint') };
}
