import type { QueryEnv, SideId } from '@asl/engine';
import { blazeAt, defOf, fireNumbers, kindlers, kindlingNa, personnelAt, terrainOf, type LocId } from '@asl/rules';
import { t } from '../i18n';

/**
 * Why the side's units in `loc` may not Kindle now (ASLRB B25.11), or null: Kindling NA by SSR, not Burnable Terrain, already ablaze, no
 * Infantry able to, or an MMC with no leader able to direct it. A leader here who may not (spent as an Observer, C1.6;
 * broken; already fired) is named with the engine's own reason, not the "no leader" one. `check` is the session's
 * validation, its reason already in the player's words.
 */
export function kindleRefusal(env: QueryEnv, loc: LocId, owner: SideId, check: (a: Record<string, unknown>) => string | null): string | null {
  if (kindlingNa(env)) return t('screen.kindle.na');
  const n = fireNumbers(env, loc);
  if (!n) return t('screen.kindle.notBurnable', { terrain: terrainOf(env, loc).name });
  if (blazeAt(env, loc)) return t('screen.kindle.ablaze');
  const { leaders, smcs, mmcs } = kindlers(env, loc, owner);
  if ((leaders.length && mmcs.length) || smcs.length)
    return check({ type: 'fire.kindle', loc, attempts: mmcs.length && leaders.length ? mmcs.map((m) => ({ unit: m.id, director: leaders[0]!.id })) : [{ unit: smcs[0]!.id }] });
  if (!mmcs.length) return t('screen.kindle.noInfantry');
  const barred = personnelAt(env, loc, owner).find((p) => defOf(env, p).kind === 'leader');
  return (barred ? check({ type: 'fire.kindle', loc, attempts: [{ unit: mmcs[0]!.id, director: barred.id }] }) : null) ?? t('screen.kindle.needsLeader');
}
