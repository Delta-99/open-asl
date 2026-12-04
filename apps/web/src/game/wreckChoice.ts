import type { Action, HexId, Piece, PieceId } from '@asl/engine';

/**
 * The vehicles in a hex the owner may flip to their wreck side. "If two friendly AFV occupy the same hex at the end
 * of the MPh, the owner must flip one over to its wreck side" (SK4 3.3.2): the owner picks which, so every vehicle
 * there the rules accept is offered, the one that moved in and the one already there alike. `check` is the
 * session's validation (null when the action is legal).
 */
export function wreckChoices(vehicles: Piece[], check: (a: Omit<Action, 'side' | 'decisionId'>) => string | null): PieceId[] {
  return vehicles.filter((v) => check({ type: 'vmove.wreck', vehicle: v.id }) === null).map((v) => v.id);
}

/** Two friendly vehicles left in one hex with nothing else to resolve it: the owner is asked at once to wreck one. */
export interface ForcedWreck {
  hex: HexId;
  /** The vehicles there that may be flipped, in the order the rules list them. */
  choices: PieceId[];
  /** Another vehicle in the hex may still start and move on instead (its MPh move not yet made). */
  canMoveOn: boolean;
}

/**
 * Whether the owner must now flip a vehicle to its wreck side (SK4 3.3.2: "if two friendly AFV occupy the same hex at
 * the end of the MPh, the owner must flip one over to its wreck side"). The MPh cannot end until it is done, and the
 * wreck is otherwise only on the vehicle's wheel, so a player who does not know the rule sees a game that will not go
 * on. Asked when the owner's legal actions include the wreck and the vehicle in the hex is not in the middle of a move
 * it can still carry on with (a vehicle stopped there with MP left must move on, which ending the move says). `legal`
 * is the owner's legal actions, `moving` whether a move is under way.
 */
export function forcedWreck(legal: readonly Omit<Action, 'side' | 'decisionId'>[], pieces: Readonly<Record<PieceId, Piece>>, moving: boolean): ForcedWreck | null {
  const wrecks = legal.filter((a) => a.type === 'vmove.wreck').map((a) => a['vehicle'] as PieceId);
  if (!wrecks.length) return null;
  if (moving && legal.some((a) => a.type === 'move.step' || a.type === 'vmove.end' || a.type === 'vmove.start')) return null;
  const hexOf = (id: PieceId) => {
    const p = pieces[id];
    return p?.loc.kind === 'hex' ? p.loc.hex : null;
  };
  const hex = wrecks.map(hexOf).filter((h): h is HexId => !!h).sort()[0];
  if (!hex) return null;
  const canMoveOn = legal.some((a) => a.type === 'vmove.start' && hexOf(a['vehicle'] as PieceId) === hex);
  return { hex, choices: wrecks.filter((id) => hexOf(id) === hex), canMoveOn };
}
