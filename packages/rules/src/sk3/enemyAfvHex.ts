import type { Piece, QueryEnv } from '@asl/engine';
import { defOf, statics, swHeldBy, vehiclesInHex } from '../common/pieces';
import type { GunDef } from '../common/statics';
import type { MoveState } from '../sk1/movement';
import { mgAsOrdnance, ordnanceOf } from '../sk2/status';
import { facingOf } from './facing';
import { T3, isWreck, tcaOf, vcaOf, vehicle } from './status';
import { tkNumber, type TkAmmo } from './toKill';

/*
 * Stopping in an enemy AFV's hex (SK4 3.3.2; ASLRB D2.6): "A vehicle may enter a hex occupied by an enemy unit, however, it
 * cannot voluntarily stop or end its MPh in Motion in an enemy AFV's hex unless it is, at the moment of entry and position of
 * entry into that hex, capable of destroying or shocking the AFV with an original TK or IFT DR of 5 while using a
 * non-depletable ammo type available to the attacking vehicle."
 * - The To Hit possibility is of no concern, only the TK calculation with a non-Depletable ammo type; no Critical Hit TK#, and
 *   a Possible Shock is not enough (Q&A [K33] to D2.6). The weapon is the vehicle's MA (a vehicular MG never attempts To Kill
 *   unless it is the MA, D3.54).
 * - Position of entry: the target facing is the one the hexside it came in by strikes (hull by the VCA, turret by the TCA). A
 *   Final TK# above 5 on either aspect destroys on a DR of 5; on a turret hit a Final TK# of 5 Shocks (a MG's Stuns), and with
 *   HE one of 4 as well (SK4 7.10).
 * - A vehicle with no MP left, or none to enter any hex, ends in Motion there all the same: "It must end its MPh non-stopped
 *   in the other vehicle's Location" (Q&A [K33] to D2.3 & D2.6). Only a voluntary stop or end is barred.
 * - Not yet here: the IFT DR of 5 (an Area Target Type attack), and full ASL's Bypass out of that AFV's LOS and ESB (D2.6).
 */

/** The enemy AFVs (not wrecks, not unarmored vehicles) in `hex` for `p`'s side. */
function enemyAfvsIn(env: QueryEnv, hex: string, p: Piece): Piece[] {
  return vehiclesInHex(env, hex).filter((v) => v.side !== p.side && !isWreck(v) && !vehicle(env, v)?.unarmored);
}

/** The vehicle's Main Armament as a weapon able to fire now: its ordnance, or its MA MG; null when it has none or it is out of action. */
function mainArmament(env: QueryEnv, p: Piece): GunDef | null {
  const d = vehicle(env, p);
  if (!d) return null;
  if (d.ma) return p.tags[T3.maDisabled] || p.tags['malf'] ? null : ordnanceOf(env, p);
  if (d.maMg) {
    const mg = swHeldBy(env.state, p.id).find((w) => defOf(env, w).id === `${d.id}.${d.maMg!.mg}`);
    return mg && !mg.tags[T3.mgDisabled] && !mg.tags['malf'] ? mgAsOrdnance(env, mg) : null;
  }
  return null;
}

/** Whether `p`'s MA, from the hex it entered by (`from`), could destroy or Shock `target` with an Original TK DR of 5. */
export function canKillOrShockOnFive(env: QueryEnv, p: Piece, target: Piece, from: string | null): boolean {
  const def = mainArmament(env, p);
  const td = vehicle(env, target);
  if (!def || !td || target.loc.kind !== 'hex') return false;
  const map = statics(env).map;
  const at = map.hex(target.loc.hex)!.cube;
  const fromCube = from ? (map.hex(from) ?? map.offboardHex?.(from))?.cube : undefined;
  const mg = def.type === 'MG';
  const kinds: TkAmmo[] = [...(def.ammo.ap ? (['AP'] as const) : []), ...(def.ammo.he && !mg ? (['HE'] as const) : [])];
  for (const ammo of kinds) {
    const tk = tkNumber(env, def, ammo, 0);
    if (tk === null) continue;
    for (const aspect of ['hull', 'turret'] as const) {
      const afs = aspect === 'turret' ? td.af.turret : td.af.hull;
      const spine = aspect === 'turret' ? tcaOf(env, target) : vcaOf(target);
      // With no hexside of entry known, the facing least favourable to the attacker.
      const facings = fromCube ? [facingOf(at, spine, fromCube, afs)] : (['front', 'side', 'rear'] as const);
      const final = Math.min(...facings.map((f) => tk + (f === 'rear' ? 1 : 0) - afs[f]));
      if (5 < final) return true;
      if (aspect === 'turret' && !mg && (final === 5 || (ammo === 'HE' && final === 4))) return true;
    }
  }
  return false;
}

/**
 * Why the moving vehicle may not voluntarily stop or end its MPh in Motion where it stands (SK4 3.3.2; ASLRB D2.6), or null:
 * only in a hex it entered during this move that holds an enemy AFV it could not destroy or Shock on an Original TK DR of 5.
 */
export function enemyAfvStopBar(env: QueryEnv, ms: MoveState, p: Piece): string | null {
  if (!ms.hex || !ms.hexesEntered) return null;
  const afvs = enemyAfvsIn(env, ms.hex, p);
  if (!afvs.length) return null;
  const from = ms.from ?? null;
  if (afvs.every((t) => canKillOrShockOnFive(env, p, t, from))) return null;
  return 'A vehicle may not stop or end its MPh in Motion in an enemy AFV\'s hex unless, from where it entered, it could destroy or Shock that AFV with an Original To Kill DR of 5 using non-depletable ammunition (SK4 3.3.2)';
}
