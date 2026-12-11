import type { Piece, QueryEnv, SideId } from '@asl/engine';
import { defOf, isWeaponDef, wallSidesOf } from '@asl/rules';

/*
 * The units of a hex that get a "Claim / Forfeit Wall Advantage" entry on its wheel (ASLRB B9.32, B9.322): the side's own
 * units beside a wall hexside of the hex. A SW or Gun counter there (a Set DC, a dropped weapon) and a wreck are no units, so
 * they get no entry.
 */
export function waUnitsHere(env: QueryEnv, pieces: Piece[], owner: SideId | null): Piece[] {
  return pieces.filter((p) => p.side === owner && p.loc.kind === 'hex' && !isWeaponDef(defOf(env, p)) && p.tags['wreck'] !== true && wallSidesOf(env, p).length > 0);
}
