import type { HexId, PieceId, QueryEnv } from '@asl/engine';
import { gunCrewRefusal, gunHipIllegal, statics } from '@asl/rules';

/**
 * The Guns being set up that set up hidden (SK4 6.3–6.4, see example p. 22): each placed Gun that may use HIP where it stands, unless the
 * player chose to set it up in the open. Hidden is the default, as in the default placement: a Gun set up in the open
 * is seen by the enemy from the start of the game.
 */
export function setupHip(env: QueryEnv, guns: PieceId[], hexes: Record<PieceId, HexId>, open: ReadonlySet<PieceId>, assigned: Record<PieceId, PieceId> = {}): Set<PieceId> {
  return new Set(guns.filter((g) => !open.has(g) && !!hexes[g] && env.query('hip.allowed', { gun: g, hex: hexes[g]!, holder: assigned[g] }, false)));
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

/**
 * Whether a placed Gun may set up hidden where it stands, for its setup wheel entry: null if it may; the reason for a greyed
 * entry (full ASL, ASLRB A12.34: out of Concealment Terrain in the LOS of an enemy unit, or a crew holding a SW as the
 * setup assigns them); undefined where HIP is not on offer at all (a paved road, a special rule), which shows no entry.
 * Starter Kit requires a crew (SK4 6.3–6.4, see example p. 22). A Gun set up offboard (a reinforcement group placed
 * along its entry edge) is not on the map, where HIP is taken (A12.34): no entry.
 */
export function gunHipRefusal(env: QueryEnv, gun: PieceId, hex: HexId | undefined, assigned: Record<PieceId, PieceId>, fullAsl: boolean): string | null | undefined {
  if (!hex || !statics(env).map.hex(hex)) return undefined;
  const why = fullAsl ? gunHipIllegal(env, gun, hex, assigned) : gunCrewRefusal(env, gun, assigned[gun]);
  if (env.query('hip.allowed', { gun, hex, holder: assigned[gun] }, false)) return why;
  return why ?? undefined;
}
