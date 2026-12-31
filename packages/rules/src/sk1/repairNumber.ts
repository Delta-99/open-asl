import type { PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { statics } from '../common/pieces';
import { T, setTags } from './status';

/*
 * A weapon whose repair number a special rule sets by how often it has malfunctioned (one number following its first
 * malfunction, another following later ones). A weapon on its first malfunction has never been repaired; once repaired
 * (the `repairedOnce` tag, kept for the game), any later malfunction is a subsequent one. A repair dr of 6 still
 * eliminates it where its counter says so.
 */

export const REPAIR_NUMBER_MODULE = 'repair-number';
export const REPAIRED_ONCE_TAG = 'repairedOnce';

export interface RepairNumberParams {
  /** Counter defs the rule names. */
  defs: string[];
  /** The repair number following the weapon's first malfunction. */
  first: number;
  /** The repair number following each later malfunction. */
  later: number;
  rule?: string;
}

const paramsFor = (env: QueryEnv, def: string): RepairNumberParams | null => {
  for (const s of statics(env).scenario.ssr) if (s.module === REPAIR_NUMBER_MODULE && (s.params as unknown as RepairNumberParams).defs.includes(def)) return s.params as unknown as RepairNumberParams;
  return null;
};

export const repairNumberModule: RuleModule = {
  id: 'ssr.repair-number',
  summary: 'A weapon repairs on one number after its first malfunction and another after later ones (SSR).',
  requires: ['sk1.rally'],
  install(r) {
    r.contribute({
      id: 'ssr.repair-number.value',
      query: 'sw.repairNumber',
      layer: 10,
      label: 'SSR repair number',
      apply(v, { sw }, env) {
        const p = env.state.pieces[sw];
        const q = p ? paramsFor(env, p.defId) : null;
        if (!p || !q || v === null) return v;
        return p.tags[REPAIRED_ONCE_TAG] ? q.later : q.first;
      },
    });
    // A malfunction cleared is a repair: every malfunction after it is a subsequent one.
    r.on<{ id: PieceId; tags: Record<string, unknown> }>({
      id: 'ssr.repair-number.repaired',
      event: 'piece.tagged',
      handler(ctx, ev) {
        if (!(T.malf in ev.payload.tags) || ev.payload.tags[T.malf]) return;
        const p = ctx.state.pieces[ev.payload.id];
        if (!p || p.tags[REPAIRED_ONCE_TAG] || !paramsFor(ctx, p.defId) || ctx.state.phase === 'setup') return;
        setTags(ctx, p.id, { [REPAIRED_ONCE_TAG]: true });
      },
    });
  },
};
