import type { Piece, QueryEnv, SideId } from '@asl/engine';
import type { LocId } from '../common/location';
import { unitsAt } from '../common/pieces';

/** Piece tags of the SK4 chapter 8 rules. Each is listed in `TAG_LIFECYCLE`. */
export const T4 = {
  /** Under a concealment counter (SK4 8.3): on the Infantry unit, and on the Gun it mans. Lasting. */
  concealed: 'concealed',
  /** The units an operably Placed DC attacks as Area Fire, space-separated: concealed when it became operably Placed (8.3.2). Player Turn. */
  dcVsConcealed: 'dcVsConcealed',
  /** A HIP Emplaced Gun that fired this Player Turn: its "?" goes only on a colored dr of 5–6 (8.3.3). Player Turn. */
  hipFired: 'hipFired',
  /** Part of a Banzai Charge this Player Turn (SK4 8.1.8.6): 'charging' while it still moves, 'done' after. Player Turn. */
  banzai: 'banzai',
} as const;

export const isConcealed = (p: Piece) => p.tags[T4.concealed] === true;

/** The concealed pieces of `side` in a Location (units and the Guns they man). */
export const concealedAt = (env: QueryEnv, loc: LocId, side: SideId): Piece[] => unitsAt(env, loc, side).filter(isConcealed);

/**
 * The movement markers a concealed stack's "?" shows the other side: `moved` once every unit under it has finished its
 * move this MPh, `advanced` once every one has advanced this APh. The opponent watched the "?" move (SK4 8.3 hides what
 * the counters are, not where they went), so the board may draw a finished "?" dimmed like any other finished stack.
 */
export function standInDoneTags(stack: Piece[]): Record<string, true> {
  if (!stack.length) return {};
  return {
    ...(stack.every((q) => q.tags['moved'] === true) ? { moved: true as const } : {}),
    ...(stack.every((q) => q.tags['advanced'] === true) ? { advanced: true as const } : {}),
  };
}
