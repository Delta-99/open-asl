import type { PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { defOf, isPersonnelDef, statics } from '../common/pieces';
import { SETUP_PLACED, type SetupAction, type SetupPlacedFn } from '../sk1/scenario';
import { isBroken, setTags } from '../sk1/status';
import { CAV_HORSE, horseCapacityIllegal, isHorse } from './cavalry';

/*
 * Setting up mounted (ASLRB A13.1): "Cavalry ... is symbolized by placing the Personnel Counter directly atop the Horse
 * Counter". A setup action names the units of the setup that start atop a Horse counter of the same setup placed in their
 * hex (`mounted`), within its capacity (A13.32): they start as Cavalry. Only on the map (a unit entering offboard mounts
 * after it enters).
 */

export type MountedSetupAction = SetupAction & {
  /** Units that start Riding a Horse of the same setup in their hex (A13.1): unit → Horse. */
  mounted?: Record<PieceId, PieceId>;
};

/** Why `action`'s `mounted` entries are illegal for `side`, or null. */
export function setupMountedIllegal(env: QueryEnv, side: SideId, action: MountedSetupAction): string | null {
  const mounted = action.mounted ?? {};
  const where = (id: PieceId) => {
    const p = env.state.pieces[id];
    return action.placements[id] ?? (p?.loc.kind === 'hex' ? p.loc.hex : undefined);
  };
  const byHorse = new Map<PieceId, PieceId[]>();
  for (const [uid, horse] of Object.entries(mounted).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const u = env.state.pieces[uid];
    const h = env.state.pieces[horse];
    if (!u || u.side !== side || !isPersonnelDef(defOf(env, u))) return `${uid}: only your Personnel set up mounted (ASLRB A13.1)`;
    if (!h || h.side !== side || !isHorse(env, horse)) return `${uid}: ${horse} is not one of your Horse counters (ASLRB A13.1)`;
    if (isBroken(u)) return `${uid}: a broken unit may not set up mounted (ASLRB A13.51)`;
    const at = where(uid);
    if (!at || at !== where(horse)) return `${uid}: a unit sets up mounted only on a Horse counter in its own hex (ASLRB A13.1)`;
    if (!statics(env).map.hex(at.split(':')[0]!)) return `${uid}: units set up mounted on the map; entering units mount after they enter (ASLRB A13.1, A13.31)`;
    byHorse.set(horse, [...(byHorse.get(horse) ?? []), uid]);
  }
  for (const [horse, units] of [...byHorse].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const why = horseCapacityIllegal(env, horse, units);
    if (why) return why;
  }
  return null;
}

export const aslCavalrySetupModule: RuleModule = {
  id: 'asl.cavalrySetup',
  ref: 'ASLRB A13.1, A13.32',
  summary: 'Setting up mounted: a unit placed atop a Horse counter of the same setup in its hex starts as Cavalry.',
  requires: ['sk1.scenario', 'asl.cavalry'],
  install(r) {
    r.contribute({ id: 'asl.cavSetup.illegal', query: 'setup.illegal', ref: 'ASLRB A13.1, A13.32', apply: (v, { side, action }, env) => v ?? setupMountedIllegal(env, side, action as MountedSetupAction) });
    r.procedure<SetupPlacedFn>(SETUP_PLACED, (next) => (ctx, action, decision) => {
      next?.(ctx, action, decision);
      for (const [uid, horse] of Object.entries((action as MountedSetupAction).mounted ?? {}).sort(([a], [b]) => (a < b ? -1 : 1))) {
        const u = ctx.state.pieces[uid];
        if (!u || !ctx.state.pieces[horse] || u.loc.kind !== 'hex') continue;
        setTags(ctx, uid, { [CAV_HORSE]: horse });
      }
    });
  },
};
