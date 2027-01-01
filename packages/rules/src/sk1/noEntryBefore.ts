import type { HexId, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { hexOfLoc, type LocId } from '../common/location';
import { statics } from '../common/pieces';

/*
 * "No German unit may enter any hex of board 4 prior to Turn 2" (SSR): before Game Turn `turn`, a unit of `side` may not
 * enter any of `hexes` by any means: a move step (Infantry or vehicle), an advance, or a rout step. Units set up there
 * are not moved out; only entering is refused. `label` names the area the card's way ("board 4").
 */

export const NO_ENTRY_BEFORE_MODULE = 'no-entry-before';
export interface NoEntryBeforeParams {
  side: SideId;
  hexes: HexId[];
  turn: number;
  label?: string;
  rule?: string;
}

const paramsOf = (env: QueryEnv): NoEntryBeforeParams[] =>
  statics(env)
    .scenario.ssr.filter((s) => s.module === NO_ENTRY_BEFORE_MODULE && s.params)
    .map((s) => s.params as unknown as NoEntryBeforeParams);

/** Why a unit of `side` may not enter `to` now under a "may not enter ... prior to Turn N" rule, or null. */
export function entryBarred(env: QueryEnv, side: SideId | undefined, to: LocId): string | null {
  if (!side) return null;
  const map = statics(env).map;
  const hex = map.hex(hexOfLoc(to))?.id;
  if (!hex) return null;
  for (const q of paramsOf(env)) {
    if (q.side !== side || env.state.turn >= q.turn) continue;
    if (q.hexes.some((h) => (map.hex(h)?.id ?? h) === hex)) return `No unit of this side may enter ${q.label ?? 'that hex'} before Turn ${q.turn} (${q.rule ?? 'SSR'})`;
  }
  return null;
}

const sideOf = (env: QueryEnv, unit: PieceId | undefined) => (unit ? env.state.pieces[unit]?.side : undefined);

export const noEntryBeforeModule: RuleModule = {
  id: 'ssr.no-entry-before',
  summary: 'A side may not enter listed hexes before a given Game Turn (SSR).',
  requires: ['sk1.movement'],
  install(r) {
    r.contribute({ id: 'ssr.no-entry-before.move', query: 'move.stepIllegal', layer: 10, apply: (v, { ms, to }, env) => v ?? entryBarred(env, sideOf(env, ms.units[0]), to) });
    r.contribute({ id: 'ssr.no-entry-before.vehicle', query: 'vehicle.stepIllegal', layer: 10, apply: (v, { ms, to }, env) => v ?? entryBarred(env, sideOf(env, ms.units[0]), to) });
    r.contribute({ id: 'ssr.no-entry-before.advance', query: 'advance.illegal', layer: 10, apply: (v, { side, to }, env) => v ?? entryBarred(env, side, to) });
    r.contribute({ id: 'ssr.no-entry-before.rout', query: 'rout.stepIllegal', layer: 10, apply: (v, { unit, to }, env) => v ?? entryBarred(env, sideOf(env, unit), to) });
  },
};
