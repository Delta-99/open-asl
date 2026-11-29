import type { HexId, PieceId, QueryEnv } from '@asl/engine';

/**
 * The Guns being set up that set up hidden (SK4 6.4): each placed Gun that may use HIP where it stands, unless the
 * player chose to set it up in the open. Hidden is the default, as in the default placement: a Gun set up in the open
 * is seen by the enemy from the start of the game.
 */
export function setupHip(env: QueryEnv, guns: PieceId[], hexes: Record<PieceId, HexId>, open: ReadonlySet<PieceId>): Set<PieceId> {
  return new Set(guns.filter((g) => !open.has(g) && !!hexes[g] && env.query('hip.allowed', { gun: g, hex: hexes[g]! }, false)));
}

/**
 * The units being set up that a hidden-units special rule hides, with their weapons: each placed unit `hideable` where
 * it stands, by default or flipped from it by the player. Where the rule sets no allowance (S23 SSR 1: "All British units
 * ... may set up hidden in non-Open Ground hexes") hidden is the default, as for a Gun: a unit set up in the open is seen
 * from the start of the game and gains nothing by it. Where it allows only so many (SK4 8.1.8.5: 10% of the OB) the
 * player picks them, and open is the default.
 */
export function setupHidden(units: PieceId[], hideable: (id: PieceId) => boolean, flipped: ReadonlySet<PieceId>, byDefault: boolean): PieceId[] {
  return units.filter((id) => hideable(id) && flipped.has(id) !== byDefault).sort();
}
