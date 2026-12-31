import type { Piece, PieceId, QueryEnv } from '@asl/engine';
import { afvRidersOf, defOf, heroRiders, pieceLabel, swHeldBy } from '@asl/rules';
import { t } from '../i18n';

/*
 * Full ASL: a hero Rider repairs its vehicle's malfunctioned AAMG in the RPh, whatever the crew's state (ASLRB D3.7). One
 * wheel entry per malfunctioned AAMG and hero Rider, greyed with the engine's reason (a broken hero, not the RPh). Every other
 * Rider has its entry greyed with D3.7's reason, so the player sees why it may not.
 */

export interface HeroRepairEntry {
  label: string;
  hint: string;
  disabled?: true;
  action: { type: 'vehicle.repair'; vehicle: PieceId; weapon: PieceId; by: PieceId };
}

/** A counter's name without its nationality (the wheel's vehicle already says whose it is). */
const bare = (env: QueryEnv, p: Piece) => pieceLabel(env, p).replace(/^\S+ /, '');

/** The crew's repair entry of vehicle `v`'s weapon `w`: the vehicle, then the weapon, the nationality said once. */
export const crewRepairLabel = (env: QueryEnv, v: Piece, w: Piece): string => `${pieceLabel(env, v)} ${bare(env, w)}`;

/** The hero-Rider repair entries of vehicle `v`; none outside full ASL. `check` gives the engine's refusal, or null. */
export function heroRepairEntries(env: QueryEnv, v: Piece, fullAsl: boolean, check: (a: HeroRepairEntry['action']) => string | null): HeroRepairEntry[] {
  if (!fullAsl || v.tags['wreck']) return [];
  const out: HeroRepairEntry[] = [];
  for (const w of swHeldBy(env.state, v.id)) {
    const wd = defOf(env, w);
    if (!w.tags['malf'] || wd.kind !== 'sw' || wd.type !== 'AAMG') continue;
    const heroes = heroRiders(env, v.id);
    for (const hero of heroes) {
      const action = { type: 'vehicle.repair' as const, vehicle: v.id, weapon: w.id, by: hero.id };
      const err = check(action);
      out.push({ label: t('screen.vehicle.repairByHero', { weapon: bare(env, w), hero: bare(env, hero) }), hint: err ?? t('screen.vehicle.repairByHeroHint'), action, ...(err ? { disabled: true as const } : {}) });
    }
    for (const rider of afvRidersOf(env, v.id).filter((r) => !heroes.some((h) => h.id === r.id))) {
      const action = { type: 'vehicle.repair' as const, vehicle: v.id, weapon: w.id, by: rider.id };
      const err = check(action) ?? t('screen.vehicle.repairByRiderNo');
      out.push({ label: t('screen.vehicle.repairByRider', { weapon: bare(env, w), rider: bare(env, rider) }), hint: err, action, disabled: true });
    }
  }
  return out;
}
