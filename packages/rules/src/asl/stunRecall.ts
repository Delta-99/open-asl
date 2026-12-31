import type { PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId } from '../common/pieces';
import { setTags } from '../sk1/status';
import { T3, isAbandoned, isWreck, vehicle } from '../sk3/status';

/*
 * Russian Multi-Applicable Vehicle Note Q ("Stun=Recall & CE/FP NA"; `VehicleDef.stunRecall`, the NKL-26): "If Stunned it
 * may not regain CE status, may not fire any weapon, and is Recalled (D5.341)". Its first Stun is taken as a STUN (the Recall
 * of SK4 7.10 and D5.341), and the tag `stunNoFire` (lasting: for the rest of its time on board; off if it is wrecked or
 * Abandoned) bars CE and all its fire.
 */

/** Vehicle tag: a Note Q vehicle has been Stunned: no CE and no fire for the rest of the game. */
export const STUN_NO_FIRE = 'stunNoFire';

const owner = (env: QueryEnv, id: PieceId): PieceId | null => {
  const p = env.state.pieces[id];
  if (!p) return null;
  if (vehicle(env, p)) return p.id;
  const by = p.loc.kind === 'held' ? env.state.pieces[p.loc.by] : undefined;
  return by && vehicle(env, by) ? by.id : null;
};
const fireBar = (env: QueryEnv, ids: PieceId[]): string | null =>
  ids.some((id) => {
    const v = owner(env, id);
    return !!v && env.state.pieces[v]!.tags[STUN_NO_FIRE] === true;
  })
    ? 'Once Stunned it may not fire any weapon (Russian Vehicle Note Q)'
    : null;

export const aslStunRecallModule: RuleModule = {
  id: 'asl.stunRecall',
  ref: 'Russian Vehicle Note Q',
  summary: 'Note Q: a Stun Recalls the vehicle, which may never again go CE or fire.',
  requires: ['sk1.status'],
  install(r) {
    r.on<{ vehicle: PieceId; status: string }>({
      id: 'asl.stunRecall.stunned',
      event: 'sk3.vehicle.status',
      handler(ctx, ev) {
        const { vehicle: id, status } = ev.payload;
        const p = ctx.state.pieces[id];
        if ((status !== 'stun' && status !== 'STUN') || !p || !vehicle(ctx, p)?.stunRecall || isWreck(p)) return;
        setTags(ctx, id, { [T3.stunRecall]: true, [T3.recall]: true, [STUN_NO_FIRE]: true });
      },
    });
    r.afterAction({
      id: 'asl.stunRecall.clear',
      run(ctx) {
        for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags[STUN_NO_FIRE] !== undefined && (isWreck(x) || isAbandoned(x) || x.loc.kind === 'eliminated')).sort(byId))
          setTags(ctx, p.id, { [STUN_NO_FIRE]: null });
      },
    });
    r.contribute({
      id: 'asl.stunRecall.noCe',
      query: 'vehicle.cannotCe',
      ref: 'Russian Vehicle Note Q',
      apply: (v, { vehicle: id }, env) => v ?? (env.state.pieces[id]?.tags[STUN_NO_FIRE] === true ? 'Once Stunned it may not regain CE status (Russian Vehicle Note Q)' : null),
    });
    r.contribute({ id: 'asl.stunRecall.noFire', query: 'fire.illegal', ref: 'Russian Vehicle Note Q', apply: (v, { decl }, env) => fireBar(env, [...decl.units, ...decl.sw]) ?? v });
    r.contribute({ id: 'asl.stunRecall.noOrdnance', query: 'ordnance.illegal', ref: 'Russian Vehicle Note Q', apply: (v, { shot }, env) => fireBar(env, [shot.weapon]) ?? v });
    r.contribute({ id: 'asl.stunRecall.noMg', query: 'vehicle.mgFirerIllegal', ref: 'Russian Vehicle Note Q', apply: (v, { vehicle: id }, env) => fireBar(env, [id]) ?? v });
  },
};
