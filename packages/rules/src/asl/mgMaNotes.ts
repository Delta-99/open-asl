import type { HexId, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { hexOf, statics } from '../common/pieces';
import { hexOfLoc, locOf, type LocId } from '../common/location';
import { pieceCovers } from '../sk2/arc';
import { heightOf } from '../sk2/elevation';
import { vehicleIfe } from '../sk1/status';
import { vcaOf, vehicle } from '../sk3/status';
import { vehicleMgOf } from '../sk3/vehicleMg';

/*
 * The counter notes of a vehicle whose Main Armament is a battery of MG (U.S. Vehicle Note 38, the M16 MGMC: "four .50-cal MG
 * mounted coaxially on an electrically-powered Maxson turret"). Each is read from a counter field, so any vehicle printing the
 * same note follows it.
 *
 * - "4 TK DR" (`VehicleDef.tkDrCount`): "Make four To Kill DR when using the 12.7 column of the AP To Kill Table; only one DR
 *   (firer's choice) is used." The firer takes the lowest Final DR: on the AP To Kill Table a lower DR never does less (a DR
 *   below the Final TK# eliminates, burning at ≤ half, A9.61; equal Stuns; an Original 12 is a Dud, C7.35), so no other choice
 *   betters it. The hit itself is a MG To Hit on the Vehicle Target Type (A9.6, A9.61; the "All MG" row, black numbers).
 * - "[16]TH" (`ma.maxRange`, from Chapter H): "Maximum range for To Hit purposes (A9.61) is 16 hexes"; the IFE (C2.29) keeps
 *   the IFT's Normal Range of 16 and its long range.
 * - "VCA ≤ level NA" (`VehicleDef.vcaLevelNa`, U.S. Multi-Applicable Vehicle Note V): "Neither the MA nor CMG may fire at a
 *   target that lies within the VCA and is also at the same or a lower level than the firer [EXC: during CC]." Its IFE on
 *   the IFT, a To Hit shot by the MA, and its CMG's fire are refused alike; the level is the Location's height (base level
 *   plus building level). The firer's own hex lies within its VCA. Close Combat is not fire and is untouched. Q&A to U.S.
 *   Vehicle Note V: "Can such a weapon ... attack in OVR? A. No." (`asl/vehicleOvr.ts`).
 * - "CE: +1SRT" (`VehicleDef.ceTurretSideRearDrm`): the crew's CE DRM is +1 "when being fired on through the turret's side/rear
 *   Target Facing" (D5.31; `asl/ceFacing.ts`).
 * - "MA: AA" (`VehicleDef.maAa`, Note AA): the MA has AA capability, so C2.6 lets it fire at a higher target at any range
 *   (`asl/levels.ts`).
 * - Note V also makes the MA one weapon for malfunction and repair (the MA's own B#) and not removable ("MA: Rmvl NA",
 *   `maNotRemovable`); the IFE fires with the MA's ROF as any IFE MA (C2.29, `vehicleIfe`).
 */

/** Why `v` (with "VCA ≤ level NA") may not fire its MA or CMG from `from` at `target`, or null. */
export function vcaLevelRefusal(env: QueryEnv, v: Piece, target: LocId, what: string): string | null {
  const d = vehicle(env, v);
  const from = locOf(env.state, v);
  const at = hexOf(env.state, v);
  if (!d?.vcaLevelNa || !from || !at) return null;
  const map = statics(env).map;
  const toHex: HexId = hexOfLoc(target);
  const me = map.hex(at);
  const to = map.hex(toHex);
  if (!me || !to) return null;
  const inVca = at === toHex || pieceCovers(env, v.id, me.cube, vcaOf(v), to.cube, toHex);
  if (!inVca || heightOf(env, target) > heightOf(env, from)) return null;
  return `${what} may not fire at a target within the VCA at the same or a lower level (U.S. Vehicle Note V: "VCA ≤ level NA")`;
}

/** The vehicle firing its own MA (the vehicle piece itself) or its CMG among `sw`, with what to call the weapon. */
function noteVWeapons(env: QueryEnv, sw: PieceId[]): { v: Piece; what: string }[] {
  const out: { v: Piece; what: string }[] = [];
  for (const id of sw) {
    const p = env.state.pieces[id];
    if (!p) continue;
    if (vehicle(env, p) && vehicleIfe(env, p)) out.push({ v: p, what: 'The MA (IFE)' });
    const mg = vehicleMgOf(env, id);
    if (mg?.kind === 'cmg' && env.state.pieces[mg.vehicle]) out.push({ v: env.state.pieces[mg.vehicle]!, what: 'The CMG' });
  }
  return out;
}

export const aslMgMaNotesModule: RuleModule = {
  id: 'asl.mgMaNotes',
  ref: 'ASLRB A9.61, C2.29, D5.31; U.S. Vehicle Notes 38, V, AA',
  summary: 'A MG MA\'s counter notes: several To Kill DR with the best used ("4 TK DR"), a To Hit range limit ("[16]TH"), no MA/CMG fire within the VCA at the same or a lower level ("VCA ≤ level NA").',
  // No `requires`: it is one of the full ASL core modules, which a ruleset without SK3 vehicles (an infantry-only test
  // bed) also installs; its contributions only answer queries that `sk3.toKill` and `sk3.vehicleFire` ask.
  install(r) {
    r.contribute({
      id: 'asl.mgMa.tkDrCount',
      query: 'ordnance.tkDrCount',
      ref: 'U.S. Vehicle Note 38',
      apply(v, sc, env) {
        const p = env.state.pieces[sc.weapon];
        const d = p && vehicle(env, p);
        // The MA (the vehicle piece fires it) on the AP To Kill Table.
        return d?.tkDrCount && sc.ammo === 'AP' ? Math.max(v, d.tkDrCount) : v;
      },
    });
    r.contribute({
      id: 'asl.mgMa.vcaLevel.fire',
      query: 'fire.illegal',
      ref: 'U.S. Vehicle Note V',
      apply(v, { decl }, env) {
        if (v) return v;
        for (const { v: veh, what } of noteVWeapons(env, decl.sw)) {
          const why = vcaLevelRefusal(env, veh, decl.target, what);
          if (why) return why;
        }
        return null;
      },
    });
    r.contribute({
      id: 'asl.mgMa.vcaLevel.ordnance',
      query: 'ordnance.illegal',
      ref: 'U.S. Vehicle Note V',
      apply(v, { shot }, env) {
        if (v) return v;
        const p = env.state.pieces[shot.weapon];
        return p && vehicle(env, p) ? vcaLevelRefusal(env, p, shot.target, 'The MA') : null;
      },
    });
  },
};
