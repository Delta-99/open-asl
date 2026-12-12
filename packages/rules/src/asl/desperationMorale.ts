import type { PieceId, RuleModule } from '@asl/engine';
import { byId } from '../common/pieces';
import { locOf } from '../common/location';
import { adjacentToKnownEnemy } from '../sk1/known';
import { T, hasDm, isBroken, setTags } from '../sk1/status';
import { T2 } from '../sk2/status';

/**
 * Desperation Morale in full ASL (ASLRB A10.62), the clauses the Starter Kit leaves out (SK1 3.1 g, 3.2.1 cover the rest):
 * - "any already broken unit which is subsequently attacked by CC" is DM: a broken target of a CC attack, whether or not
 *   the attacker was Known before (the shared rule already DMs a broken unit sharing its Location with a Known enemy).
 * - "automatically under DM whenever a Known armed enemy unit is ADJACENT to it": a hidden unit revealed ADJACENT (A12.3)
 *   becomes Known without moving, so the check runs on a reveal too.
 * - "any already broken unit which is subsequently attacked by ... WP" is DM: a broken unit taking a WP NMC (A24.31 "The
 *   NMC causes DM status"), from a grenade or ordnance (`asl.wp.nmc`, `asl/wp.ts`). A unit the NMC breaks is DM as any is.
 * A Sniper's DM ("An effective Sniper attack causes DM to all broken enemy units in the same Location") is the Sniper
 * resolution's (`asl/sniperResolve.ts`, A14.3).
 * Not in play: a non-Smoke FFE (C1); the RtPh-start Open Ground clause is A10.5's.
 */
export const aslDesperationMoraleModule: RuleModule = {
  id: 'asl.dm',
  ref: 'ASLRB A10.62',
  summary: 'DM: a broken unit attacked in CC or by a WP NMC, and a hidden enemy revealed ADJACENT.',
  requires: ['sk1.morale', 'sk1.cc'],
  install(r) {
    r.on<{ attack: { targets: PieceId[] } }>({
      id: 'asl.dm.cc',
      event: 'sk1.cc.attack',
      handler(ctx, ev) {
        for (const id of [...ev.payload.attack.targets].sort()) {
          const p = ctx.state.pieces[id];
          if (p && p.loc.kind === 'hex' && isBroken(p) && !hasDm(p)) setTags(ctx, id, { [T.dm]: true });
        }
      },
    });
    r.on<{ units: PieceId[] }>({
      id: 'asl.dm.wp',
      event: 'asl.wp.nmc',
      handler(ctx, ev) {
        for (const id of [...ev.payload.units].sort()) {
          const p = ctx.state.pieces[id];
          if (p && p.loc.kind === 'hex' && isBroken(p) && !hasDm(p)) setTags(ctx, id, { [T.dm]: true });
        }
      },
    });
    r.on<{ id: PieceId; tags: Record<string, unknown> }>({
      id: 'asl.dm.reveal',
      event: 'piece.tagged',
      handler(ctx, ev) {
        if (!(T2.hip in ev.payload.tags) || ev.payload.tags[T2.hip] !== null) return;
        for (const p of Object.values(ctx.state.pieces).filter((x) => x.loc.kind === 'hex' && isBroken(x) && !hasDm(x)).sort(byId)) {
          if (adjacentToKnownEnemy(ctx, p.side, locOf(ctx.state, p)!)) setTags(ctx, p.id, { [T.dm]: true });
        }
      },
    });
  },
};
