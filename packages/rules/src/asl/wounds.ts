import type { Action, Ctx, Decision, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { Layer } from '@asl/engine';
import { byId, swHeldBy } from '../common/pieces';
import { locOf } from '../common/location';
import { moveState } from '../sk1/moveState';
import { ppCarried } from '../sk1/movement';
import { PHASE_DECISION } from '../common/turn';
import { T, isBroken, isGoodOrder, isPinned, mmc, setTags, smc, wounds } from '../sk1/status';

/**
 * Carrying a wounded man (ASLRB A17.2): "A Good Order wounded man who is not portaging a SW may be carried by any Good
 * Order MMC at a cost of five PP. A wounded leader's two MF bonus for accompaniment throughout the MPh still applies."
 *
 * Declared on the wounded SMC in his side's MPh before either has moved (`wound.carry`): he is tagged `carriedBy` the MMC
 * of his Location. The pair then moves as one stack: neither may start a move without the other, the MMC's portage is five
 * PP more (A4.42: a MF less for each PP over its IPC), and the carried man moves on the MMC's MF, not his own three. The
 * tag comes off as the MPh ends (playerTurn), or as soon as either is broken, pinned, eliminated or no longer in the
 * other's Location, or he stops being wounded. "carried by any form of conveyance (... 4 MF)" is for vehicles and boats.
 */

export const CARRIED_BY = 'carriedBy';
export const CARRY_EVENT = 'asl.wound.carry';
export const CARRY_PP = 5;
export type CarryAction = Action & { type: 'wound.carry'; unit: PieceId; by: PieceId };

export const carrierOf = (env: QueryEnv, unit: PieceId): PieceId | null => (env.state.pieces[unit]?.tags[CARRIED_BY] as PieceId | undefined) ?? null;
export const carriedBy = (env: QueryEnv, carrier: PieceId): PieceId[] =>
  Object.values(env.state.pieces)
    .filter((p) => p.tags[CARRIED_BY] === carrier && p.loc.kind === 'hex')
    .map((p) => p.id)
    .sort();

/** Why `unit` may not be carried by `by` now, or null (A17.2). */
export function carryIllegal(env: QueryEnv, side: string, unit: PieceId, by: PieceId): string | null {
  if (env.state.phase !== 'MPh' || env.state.attacker !== side) return 'A wounded man is carried in his side\'s MPh (ASLRB A17.2)';
  if (moveState(env)) return 'Declared before a stack starts moving (ASLRB A17.2)';
  const p = env.state.pieces[unit];
  const c = env.state.pieces[by];
  if (!p || p.side !== side || p.loc.kind !== 'hex' || !smc(env, p)) return `${unit} is not your SMC`;
  if (wounds(p) === 0) return `${unit} is not wounded (ASLRB A17.2)`;
  if (!isGoodOrder(env, p) || isPinned(p)) return `${unit} is not in Good Order (ASLRB A17.2)`;
  if (swHeldBy(env.state, unit).length) return `${unit} possesses a SW (ASLRB A17.2)`;
  if (p.tags[T.moved]) return `${unit} has moved`;
  if (carrierOf(env, unit)) return `${unit} is already carried`;
  if (!c || c.side !== side || c.loc.kind !== 'hex' || !mmc(env, c)) return `${by} is not your MMC`;
  if (locOf(env.state, c) !== locOf(env.state, p)) return `${by} is not in his Location`;
  if (isBroken(c)) return `${by} is broken (ASLRB A17.2)`;
  if (!isGoodOrder(env, c)) return `${by} is not in Good Order (ASLRB A17.2)`;
  if (isPinned(c)) return `${by} is pinned`;
  if (c.tags[T.moved]) return `${by} has moved`;
  if (carriedBy(env, by).length) return `${by} already carries a wounded man`;
  return null;
}

/** The carry declarations open to `side`: each Good Order wounded SMC with each Good Order MMC of his Location. */
export function carryOptions(env: QueryEnv, side: string): { unit: PieceId; by: PieceId }[] {
  const out: { unit: PieceId; by: PieceId }[] = [];
  for (const p of Object.values(env.state.pieces).filter((x) => x.side === side && x.loc.kind === 'hex' && smc(env, x) && wounds(x) > 0).sort(byId)) {
    const loc = locOf(env.state, p);
    for (const c of Object.values(env.state.pieces).filter((x) => x.side === side && x.loc.kind === 'hex' && mmc(env, x) && locOf(env.state, x) === loc).sort(byId)) {
      if (!carryIllegal(env, side, p.id, c.id)) out.push({ unit: p.id, by: c.id });
    }
  }
  return out;
}

/** Drop the tag where the pair no longer qualifies (A17.2: Good Order, unpinned, together, wounded). */
function sweep(ctx: Ctx) {
  for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags[CARRIED_BY] !== undefined).sort(byId)) {
    const c = ctx.state.pieces[p.tags[CARRIED_BY] as PieceId];
    const moving = !!moveState(ctx);
    const ok = p.loc.kind === 'hex' && !!c && c.loc.kind === 'hex' && (moving || locOf(ctx.state, c) === locOf(ctx.state, p)) && wounds(p) > 0 && !isBroken(p) && !isBroken(c) && !isPinned(p) && !isPinned(c) && isGoodOrder(ctx, c);
    if (!ok) setTags(ctx, p.id, { [CARRIED_BY]: null });
  }
}

export const aslWoundsModule: RuleModule = {
  id: 'asl.wounds',
  ref: 'ASLRB A17.2',
  summary: 'A Good Order MMC may carry a Good Order wounded man (five PP); the pair moves as one stack on the MMC\'s MF.',
  requires: ['sk1.movement'],
  install(r) {
    r.event<{ unit: PieceId; by: PieceId }>({ type: CARRY_EVENT, apply() {} });
    r.action<CarryAction>({
      type: 'wound.carry',
      decisionKinds: [PHASE_DECISION],
      legal: (env, d: Decision) => carryOptions(env, d.owner).map((o) => ({ type: 'wound.carry', ...o }) as CarryAction),
      validate: (env, a) => carryIllegal(env, a.side, a.unit, a.by),
      resolve(ctx, a) {
        setTags(ctx, a.unit, { [CARRIED_BY]: a.by });
        ctx.emit(CARRY_EVENT, { unit: a.unit, by: a.by });
      },
    });
    // The pair starts its move together (A17.2: he is carried).
    r.contribute({
      id: 'asl.wound.together',
      query: 'move.cannotStart',
      ref: 'ASLRB A17.2',
      apply(v, { units }, env) {
        if (v) return v;
        for (const u of units) {
          const c = carrierOf(env, u);
          if (c && !units.includes(c)) return `${u} is carried by ${c}: they move together (ASLRB A17.2)`;
          for (const w of carriedBy(env, u)) if (!units.includes(w)) return `${u} carries ${w}: they move together (ASLRB A17.2)`;
        }
        return null;
      },
    });
    // The carrier's portage: five PP more (A17.2, A4.42).
    r.contribute({
      id: 'asl.wound.carrierPortage',
      query: 'unit.mf',
      ref: 'ASLRB A17.2, A4.42',
      label: '-MF carrying a wounded man (5 PP)',
      layer: 171,
      when: ({ unit }, env) => carriedBy(env, unit).length > 0,
      apply(v, { unit }, env) {
        const ipc = env.query('unit.ipc', { unit }, 3);
        const pp = ppCarried(env, unit);
        return v - (Math.max(0, pp + CARRY_PP - ipc) - Math.max(0, pp - ipc));
      },
    });
    // The carried man moves on his carrier's MF.
    r.contribute({
      id: 'asl.wound.carriedMf',
      query: 'unit.mf',
      ref: 'ASLRB A17.2',
      label: 'carried',
      layer: Layer.Clamp,
      when: ({ unit, stack }, env) => !!carrierOf(env, unit) && stack.includes(carrierOf(env, unit)!),
      apply: (_v, { unit, stack, doubleTime }, env) => env.query('unit.mf', { unit: carrierOf(env, unit)!, stack, doubleTime }, 0),
    });
    // Not on each step of the pair's move (its units move one after the other within the step).
    for (const event of ['piece.tagged', 'piece.eliminated', 'piece.replaced', 'sk1.move.state']) {
      r.on({ id: `asl.wound.sweep.${event}`, event, handler: (ctx) => sweep(ctx) });
    }
    r.on<{ phase: string }>({
      id: 'asl.wound.mphEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'MPh') return;
        for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags[CARRIED_BY] !== undefined).sort(byId)) setTags(ctx, p.id, { [CARRIED_BY]: null });
      },
    });
  },
};
