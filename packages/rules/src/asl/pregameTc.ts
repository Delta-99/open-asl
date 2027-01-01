import type { Ctx, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, defOf, statics } from '../common/pieces';
import { locOf } from '../common/location';
import { P as MP, type UnitFn } from '../sk1/morale';
import { T, isBroken, isGoodOrder, setTags } from '../sk1/status';

/*
 * A pre-game Task Check (SSR): "After 'At Start' placement, each German infantry unit must take a TC. The only possible
 * consequence of failure is that the unit must begin the scenario broken. Those units which break during this pre-game TC
 * are not subject to Desperation Morale in the initial German RPh."
 *
 * As setup ends, before Player Turn 1 begins, each Infantry unit of `side` on the map takes a TC (ASLRB A14.1's "Task Check":
 * a DR against its Morale): leaders first, so that a leader who breaks lends no Leadership DRM (A10.7: an unbroken leader's
 * rating modifies the performance of other Personnel in his Location, never his own). A Final DR above its Morale breaks the
 * unit, and nothing else follows (no ELR replacement, no Casualty Reduction on a 12). A unit so broken carries no DM counter
 * and its DM DRM does not apply to its rally in that side's first RPh (tag `pregameTc`, removed as that RPh ends).
 */

export const PREGAME_TC_MODULE = 'pregame-tc';
export const PREGAME_TC_EVENT = 'asl.pregameTc';
/** The piece tag of a unit broken by the pre-game TC, until its side's first RPh ends. */
export const PREGAME_TC_TAG = 'pregameTc';
const DONE = 'asl.pregameTc';

export interface PregameTcParams {
  side: SideId;
  rule?: string;
}
export interface PregameTcRow {
  unit: PieceId;
  dr: [number, number];
  drm: number;
  morale: number;
  broken: boolean;
}
export interface PregameTcEvent {
  side: SideId;
  rule: string;
  rows: PregameTcRow[];
}

export const pregameTcParams = (env: QueryEnv): PregameTcParams[] =>
  statics(env)
    .scenario.ssr.filter((s) => s.module === PREGAME_TC_MODULE && s.params)
    .map((s) => s.params as unknown as PregameTcParams);

const isInfantry = (env: QueryEnv, p: Piece) => {
  const k = defOf(env, p).kind;
  return k === 'squad' || k === 'hs' || k === 'crew' || k === 'leader';
};

/** The best Leadership DRM of an unbroken leader of `side` in `loc` other than `unit` (A10.7: never his own). */
function leadershipFor(ctx: Ctx, unit: Piece, units: Piece[]): number {
  const loc = locOf(ctx.state, unit);
  let best = 0;
  for (const l of units) {
    if (l.id === unit.id || defOf(ctx, l).kind !== 'leader' || !isGoodOrder(ctx, ctx.state.pieces[l.id]!) || locOf(ctx.state, l) !== loc) continue;
    const d = defOf(ctx, l) as { leadership?: number };
    best = Math.min(best, ctx.query('unit.leadership', { unit: l.id }, d.leadership ?? 0));
  }
  return best;
}

function takeTcs(ctx: Ctx, q: PregameTcParams) {
  const rule = q.rule ?? 'SSR';
  const units = Object.values(ctx.state.pieces)
    .filter((p) => p.side === q.side && p.loc.kind === 'hex' && isInfantry(ctx, p) && !isBroken(p))
    .sort((a, b) => Number(defOf(ctx, b).kind === 'leader') - Number(defOf(ctx, a).kind === 'leader') || byId(a, b));
  const rows: PregameTcRow[] = [];
  for (const u of units) {
    const p = ctx.state.pieces[u.id]!;
    const d = defOf(ctx, p) as { morale?: number };
    const morale = ctx.query('unit.morale', { unit: p.id }, d.morale ?? 7);
    const drm = leadershipFor(ctx, p, units);
    const roll = ctx.roll(`${rule}: pre-game TC for ${p.id}`);
    const broken = roll.total + drm > morale;
    rows.push({ unit: p.id, dr: roll.dice as [number, number], drm, morale, broken });
    if (!broken) continue;
    ctx.proc<UnitFn>(MP.breakUnit)(ctx, p.id, `${rule}: pre-game TC`);
    setTags(ctx, p.id, { [T.dm]: null, [PREGAME_TC_TAG]: true });
  }
  ctx.emit(PREGAME_TC_EVENT, { side: q.side, rule, rows } satisfies PregameTcEvent);
}

export const aslPregameTcModule: RuleModule = {
  id: 'asl.pregameTc',
  ref: 'SSR; ASLRB A14.1, A10.62, A10.7',
  summary: 'A side’s Infantry take a TC after setup; those failing begin broken, without DM in their first RPh.',
  requires: ['sk1.morale', 'sk1.scenario'],
  install(r) {
    r.event<PregameTcEvent>({
      type: PREGAME_TC_EVENT,
      apply(state, ev) {
        state.ext[DONE] = [...((state.ext[DONE] as SideId[] | undefined) ?? []), ev.side];
      },
    });
    r.procedure<(c: Ctx) => void>('sk1.scenario.begin', (next) => (ctx) => {
      const done = (ctx.state.ext[DONE] as SideId[] | undefined) ?? [];
      for (const q of pregameTcParams(ctx)) if (!done.includes(q.side)) takeTcs(ctx, q);
      next?.(ctx);
    });
    // "Not subject to Desperation Morale in the initial ... RPh": no DM DRM on its rally, and no DM counter put on it then.
    r.suppress({
      id: 'asl.pregameTc.noDm',
      query: 'rally.drm',
      target: 'sk1.rally.dm',
      ref: 'SSR',
      label: 'no DM: broken by the pre-game TC',
      when: ({ unit }, env) => env.state.pieces[unit]?.tags[PREGAME_TC_TAG] === true,
    });
    r.on<{ phase: string }>({
      id: 'asl.pregameTc.rphStart',
      event: 'turn.phaseStarted',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'RPh') return;
        for (const p of Object.values(ctx.state.pieces).sort(byId)) {
          if (p.tags[PREGAME_TC_TAG] === true && p.side === ctx.state.attacker && p.tags[T.dm] === true) setTags(ctx, p.id, { [T.dm]: null });
        }
      },
    });
    // The tag lasts until the end of its side's first RPh (its first Player Turn's).
    r.on<{ phase: string }>({
      id: 'asl.pregameTc.rphEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'RPh') return;
        for (const p of Object.values(ctx.state.pieces).sort(byId)) {
          if (p.tags[PREGAME_TC_TAG] === true && p.side === ctx.state.attacker) setTags(ctx, p.id, { [PREGAME_TC_TAG]: null });
        }
      },
    });
  },
};
