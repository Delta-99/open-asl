import type { Piece, PieceId, QueryEnv, SideId } from '@asl/engine';
import { byId, defOf, isUnarmedDef } from '@asl/rules';

/*
 * The setup composer's Set DC (full ASL, ASLRB A23.7, A23.72): a DC Set before play leaves the units' SW in the same setup
 * decision, and its detonator may be any Infantry unit of the side, placed yet or not.
 */

const INFANTRY = ['squad', 'hs', 'crew', 'leader', 'hero'];

/**
 * A unit of `side` to check a Set DC's Location with while its detonator is still to be chosen: a unit already shown on the
 * map first (`placed`), else any Infantry unit of the side still to set up, so the DC can be Set before any unit is placed.
 * Null when the side has no Infantry unit at all.
 */
export function provisionalDetonator(env: QueryEnv, side: SideId, placed: PieceId[]): PieceId | null {
  if (placed[0]) return placed[0];
  const p = Object.values(env.state.pieces)
    .filter((u: Piece) => u.side === side && u.loc.kind !== 'eliminated' && INFANTRY.includes(defOf(env, u).kind) && !isUnarmedDef(env, u))
    .sort(byId)[0];
  return p?.id ?? null;
}

/**
 * The setup's SW assignments (SW → unit) without the SW no longer held by a unit being set up: a DC once Set is a counter of
 * its own Location, no SW of the setup (A23.7), so Confirm setup must not carry it.
 */
export function liveSwAssignment(assign: Record<PieceId, PieceId>, swTodo: Piece[]): Record<PieceId, PieceId> {
  const live = new Set(swTodo.map((w) => w.id));
  return Object.keys(assign).every((id) => live.has(id)) ? assign : Object.fromEntries(Object.entries(assign).filter(([id]) => live.has(id)));
}
