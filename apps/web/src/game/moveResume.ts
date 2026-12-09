import type { HexId, PieceId } from '@asl/engine';

type Mover = { units: PieceId[]; hex?: HexId | null };

/**
 * The units that have just taken over the move from another stack without a "Move" order of their own, or null: a
 * subgroup left waiting when its stack broke up (SK1 3.3), which moves next with the MF it has left once the group that
 * went on has ended its move. The board selects them and the orders panel says so, since the player gave no order that
 * started them (their next click on a hex moves them; "End move" ends them for the phase).
 */
export function resumedSubgroup(before: Mover | null | undefined, after: Mover | null | undefined): PieceId[] | null {
  if (!before || !after || !after.units.length) return null;
  return after.units.some((u) => before.units.includes(u)) ? null : after.units;
}
