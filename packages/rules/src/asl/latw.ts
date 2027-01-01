import type { PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { hexOfLoc, locOf, parseLoc, type LocId } from '../common/location';
import { statics } from '../common/pieces';
import type { GunDef } from '../common/statics';
import { opportunityFirer } from '../sk1/fire';
import { pieceOf } from '../sk1/status';
import { terrainOf } from '../sk1/terrain';
import { heightOf } from '../sk2/elevation';
import type { OrdnanceShot } from '../sk2/ordnance';
import { ordnanceOf } from '../sk2/status';
import { isCaveLoc } from '../sk4/caves';
import type { PfShot } from '../sk3/panzerfaust';
import { isRubbled } from './rubble';

import { factoryBuildingHex } from './factory';

/*
 * Light Anti-Tank Weapons fired from restrictive terrain, and their height limits (ASLRB C13.8, C13.81, C13.61, C5.34, C12.23):
 *
 * - C13.8: "a PF/PFk, BAZ, PSK, or RCL may not be fired from inside a vehicle, rubble, pillbox, cave, sewer, or building [EXC:
 *   Factory and rooftop] without a Desperation (13.81) penalty. [EXC: Non-Desperation fire from ground-level rubble or the ground
 *   floor of a building (but not from pillbox, sewer, or vehicle) is allowed by unpinned units using Opportunity fire or applying
 *   the Case C3 To Hit DRM (5.34) ...]". So `ordnance.backblastAt` answers: the ground floor of a building or ground-level rubble,
 *   the choice of Case C3's +2 or the Desperation attack (as the Starter Kit's building hex); an upper building level or a cave,
 *   the Desperation attack only (a pillbox: `asl/pillboxes.ts`); a rooftop or an unrubbled Factory Location (B23.74), no
 *   Backblast penalty at all. No sewer or Passenger is in play. A PTO hut keeps the Starter Kit answer (SK4 8.2.1).
 * - C5.34: an Opportunity Firer takes neither the +2 nor the Desperation attack from the ground floor; a pinned one may not
 *   (the exception is for "unpinned units"), so Desperation is its only way. The +2 for both conditions (+4) stays as the
 *   Starter Kit has it; predesignated Desperation waives the building's +2 alone.
 * - C12.23 [EXC: "the US 57mm RCL may fire as per 13.8"]: the 57mm brings Backblast (`ordnance.hasBackblast`) and so fires from a
 *   building, rubble, pillbox or cave by these rules (`asl/rcl.ts`); the MOL-Projector "has no backblast" (C13.51).
 * - C13.8: "These weapons also may not fire at a target two or more levels higher in an adjacent hex, or directly above them in
 *   the same hex": refused for the BAZ, PSK and PF (a RCL is held to C2.6 already, which covers both).
 * - C13.61: "A PIAT cannot be fired at a target one or more levels lower in the same or an adjacent hex": by Location height
 *   (building levels and hills), the Starter Kit's adjacent-one-level-lower test being one case of it.
 */

export const LATW_TOO_HIGH = 'A PF, BAZ, PSK or RCL may not fire at a target two or more levels higher in an adjacent hex, nor at one above it in its own hex (ASLRB C13.8)';
export const PIAT_TOO_LOW = 'A PIAT may not fire at a target one or more levels lower in its own or an adjacent hex (ASLRB C13.61)';

/** The U.S. 57mm RCL, which fires "as per 13.8" (ASLRB C12.23). */
export const isRcl57 = (d: GunDef): boolean => d.type === 'RCL' && !!d.light && d.nationality === 'am' && d.caliber === 57;

/** The Backblast a Location gives a weapon with one (ASLRB C13.8), or `v` where these rules do not decide. */
export function latwBackblastAt(env: QueryEnv, loc: LocId, v: 'choice' | 'desperation' | null): 'choice' | 'desperation' | null {
  const { level, sub } = parseLoc(loc);
  if (sub === 'roof') return null;
  if (isCaveLoc(loc)) return 'desperation';
  if (sub) return v;
  const hex = statics(env).map.hex(hexOfLoc(loc));
  // "[EXC: Factory and rooftop]": no Backblast penalty in an unrubbled Factory Location (C13.8; B23.74).
  if (level === 0 && factoryBuildingHex(env, hexOfLoc(loc))) return null;
  const building = !!hex?.buildingId || terrainOf(env, loc).id.startsWith('building');
  if (level > 0 && (building || isRubbled(env, loc))) return 'desperation';
  if (level === 0 && (isRubbled(env, loc) || terrainOf(env, loc).id.startsWith('rubble'))) return v ?? 'choice';
  return v;
}

/** Why a weapon with Backblast, or a PIAT, may not fire from `from` at `to` for its height (ASLRB C13.8, C13.61), or null. */
export function latwHeightIllegal(env: QueryEnv, kind: 'backblast' | 'piat', from: LocId, to: LocId): string | null {
  const range = statics(env).map.distance(hexOfLoc(from), hexOfLoc(to));
  if (range > 1) return null;
  const diff = heightOf(env, to) - heightOf(env, from);
  if (kind === 'piat') return diff < 0 ? PIAT_TOO_LOW : null;
  return (range === 1 && diff >= 2) || (range === 0 && diff > 0) ? LATW_TOO_HIGH : null;
}

const weaponDef = (env: QueryEnv, weapon: PieceId): GunDef | null => {
  const w = env.state.pieces[weapon];
  return w ? ordnanceOf(env, w) : null;
};
const backblastWeapon = (env: QueryEnv, d: GunDef) => env.query('ordnance.hasBackblast', { def: d }, !!d.latw && d.type !== 'PIAT');

/** Why an ordnance shot is too high or too low for its LATW (ASLRB C13.8, C13.61), or null. */
function shotHeightIllegal(env: QueryEnv, shot: OrdnanceShot): string | null {
  const d = weaponDef(env, shot.weapon);
  const w = env.state.pieces[shot.weapon];
  const from = w ? locOf(env.state, w) : null;
  if (!d || !from || d.vehicle) return null;
  if (d.type === 'PIAT') return latwHeightIllegal(env, 'piat', from, shot.target);
  // A RCL is held to C2.6 already (`asl/levels.ts`); the BAZ, PSK and PF here.
  if (d.type !== 'RCL' && backblastWeapon(env, d)) return latwHeightIllegal(env, 'backblast', from, shot.target);
  return null;
}

export const aslLatwModule: RuleModule = {
  id: 'asl.latw',
  ref: 'ASLRB C13.8, C13.81, C13.61, C5.34',
  summary: 'LATW Backblast in full ASL: Desperation only from an upper building level or a cave, none from a rooftop, no penalty for an Opportunity Firer; the U.S. 57mm RCL as a Backblast weapon; the C13.8 and PIAT height limits.',
  install(r) {
    r.contribute({
      id: 'asl.latw.hasBackblast',
      query: 'ordnance.hasBackblast',
      ref: 'ASLRB C12.23, C13.8, C13.51',
      apply: (v, { def }) => (isRcl57(def) ? true : def.type === 'MOLP' ? false : v),
    });
    r.contribute({
      id: 'asl.latw.backblastAt',
      query: 'ordnance.backblastAt',
      ref: 'ASLRB C13.8',
      apply: (v, { loc }, env) => latwBackblastAt(env, loc, v),
    });
    // C5.34: "unless the firer ... is using Opportunity Fire".
    r.suppress<'ordnance.thDrm'>({
      id: 'asl.latw.oppNoBackblast',
      query: 'ordnance.thDrm',
      target: 'sk2.th.backblast',
      ref: 'ASLRB C5.34, C13.8',
      when: (sc, env) => opportunityFirer(env, sc.weapon) || opportunityFirer(env, sc.firer),
    });
    r.contribute({ id: 'asl.latw.height', query: 'ordnance.illegal', ref: 'ASLRB C13.8, C13.61', apply: (v, { shot }, env) => v ?? shotHeightIllegal(env, shot) });
    r.contribute({
      id: 'asl.latw.pfHeight',
      query: 'pf.illegal',
      ref: 'ASLRB C13.8',
      apply(v, { pf }: { pf: PfShot }, env) {
        if (v) return v;
        const from = locOf(env.state, pieceOf(env, pf.unit));
        return from ? latwHeightIllegal(env, 'backblast', from, pf.target) : null;
      },
    });
  },
};
