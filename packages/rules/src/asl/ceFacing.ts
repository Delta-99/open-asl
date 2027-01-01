import type { HexId, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { hexOf, statics } from '../common/pieces';
import type { FireAttackCtx } from '../sk1/fire';
import { scenarioDate } from '../sk2/ammo';
import { facingOf, type Facing } from '../sk3/facing';
import { isWreck, tcaOf, vcaOf, vehicle } from '../sk3/status';
import { elevationOverRange } from './halftracks';

/*
 * The CE DRM by Target Facing (ASLRB D5.31): "A CE crew is normally entitled to a +2 DRM due to the partial protection
 * afforded by the AFV but some AFV receive (according to their Vehicle Notes) more protection (or less) depending upon the
 * Target-Facing/Aspect (C3.9) through which they are fired on. ... Non-Fire Lane Residual FP attacks receive the CE DRM that
 * applies to the Side Target Facing."
 *
 * - German Vehicle Note G: "Gunshield yields +3 DRM against incoming fire through vehicle's front Target Facing instead of the
 *   normal +2 DRM for CE status. This is shown on the counter by 'CE: +3' on the reverse side. This Note does not apply to
 *   pre-1943 scenarios for the Marder IIIH." The counter's "CE: +3F" is `VehicleDef.ceFrontDrm`.
 * - The Target Facing: an ordnance hit's (C3.9, the facing its To Kill used); an IFT attack's, that of every firing hex (a
 *   Fire Group whose parts lie in different Target Facings takes the normal CE DRM); a Fire Lane's Residual FP, the MG's hex
 *   (A9.222); other Residual FP, the Side Target Facing; a Thrown DC or a MOL, the thrower's.
 * - Fire from the AFV's own hex comes through no Target Facing: the normal CE DRM.
 * - U.S. Vehicle Note 38 (the M16 MGMC): "Due to the height of the gun mount, the crew's CE DrM is only +1 when being fired on
 *   through the turret's side/rear Target Facing—as signified by 'CE: +1SrT' on the counter" (`ceTurretSideRearDrm`). The
 *   turret Target Facing is read from the TCA as a turret hit's (C3.9), for every firing hex as above; an ordnance hit on the
 *   turret gives it, a hull hit is read from the firer's hex.

 * - The facing is the vehicle's hull Target Facing (its VCA; D1.31 "Target Facing"), or by its Bypass VCA (D2.32,
 *   `vehicle.hitFacing`).
 *
 * An Open-Topped AFV's CE DRM and Elevation Effects (D5.31): "An OT AFV's normal (usually +2) CE DRM can be reduced by
 * Elevation Effects as per 6.61, and by Air Bursts (B13.3); see 5.311." D6.61: "the +2 CE DRM applies but is reduced by one
 * for each full level elevation advantage > the range (to a minimum CE DRM of 0)". D5.311: "If an OT AFV's crew would receive
 * a CE DRM reduced by Elevation-Effects/Air-Bursts to < its normal CE DRM, that AFV is instead treated as unarmored and the
 * attack vs it—but not vs its PRC—is resolved ... as per A7.308 (for non-ordnance/Indirect-Fire-HE)". Every firer of the
 * attack must have that advantage (`elevationOverRange` takes the least). The Air Burst case is `asl/trucks.ts`'s
 * (`airBurstOt`); this adds the elevation case for non-ordnance fire, its crew attacked with the reduced CE DRM.
 *
 * Dud Collateral (ASLRB D.8 Collateral Attack table note 4): "Collateral Attack is NA if hit results in Dud (C7.35)". The
 * Starter Kit makes no such exception (SK4 7.12), so it is full ASL only.
 */

const MARDER_IIIH = /^Marder III(\(t\))?H\b/;

/** The CE DRM through the front Target Facing at the scenario date (Note G), or null when the vehicle has no such note. */
function frontCeDrm(env: QueryEnv, v: Piece): number | null {
  const d = vehicle(env, v);
  if (!d?.ceFrontDrm) return null;
  const { year } = scenarioDate(env);
  if (year !== undefined && year < 1943 && MARDER_IIIH.test(d.name ?? '')) return null;
  return d.ceFrontDrm;
}

/** An Open-Topped AFV (not an unarmored vehicle, not a wreck). */
function otArmored(env: QueryEnv, p: Piece): boolean {
  const d = vehicle(env, p);
  return !!d?.openTopped && !d.unarmored && !isWreck(p);
}

/** The hull Target Facing of `v` that fire from `from` comes through, or null from its own hex. */
function facingFrom(env: QueryEnv, v: Piece, from: HexId): Facing | null {
  const at = hexOf(env.state, v);
  const map = statics(env).map;
  const a = at && map.hex(at);
  const f = map.hex(from);
  if (!a || !f || at === from) return null;
  const d = vehicle(env, v)!;
  return env.query('vehicle.hitFacing', { vehicle: v.id, from, location: 'hull' }, facingOf(a.cube, vcaOf(v), f.cube, d.af.hull));
}

/** The turret Target Facing of `v` that fire from `from` comes through (C3.9: by the TCA), or null from its own hex. */
function turretFacingFrom(env: QueryEnv, v: Piece, from: HexId): Facing | null {
  const at = hexOf(env.state, v);
  const map = statics(env).map;
  const a = at && map.hex(at);
  const f = map.hex(from);
  if (!a || !f || at === from) return null;
  const d = vehicle(env, v)!;
  return env.query('vehicle.hitFacing', { vehicle: v.id, from, location: 'turret' }, facingOf(a.cube, tcaOf(env, v), f.cube, d.af.turret));
}

/** The turret Target Facing an attack on `v` comes through (U.S. Vehicle Note 38), or null when none or not one alone. */
export function turretCeFacing(env: QueryEnv, v: Piece, at: { attack?: FireAttackCtx; from?: HexId; facing?: Facing; location?: 'hull' | 'turret' }): Facing | null {
  if (at.facing && at.location === 'turret') return at.facing;
  const a = at.attack;
  if (a) {
    if (a.residual && a.parts.length === 0) return a.laneFrom ? turretFacingFrom(env, v, a.laneFrom) : 'side';
    const all = [...new Set(a.parts.map((p) => turretFacingFrom(env, v, p.hex)))];
    return all.length === 1 ? all[0]! : null;
  }
  return at.from ? turretFacingFrom(env, v, at.from) : null;
}

/** The Target Facing an attack on `v` comes through (D5.31), or null when none or not one alone. */
export function ceFacing(env: QueryEnv, v: Piece, at: { attack?: FireAttackCtx; from?: HexId; facing?: Facing }): Facing | null {
  if (at.facing) return at.facing;
  const a = at.attack;
  if (a) {
    if (a.residual && a.parts.length === 0) return a.laneFrom ? facingFrom(env, v, a.laneFrom) : 'side';
    const all = [...new Set(a.parts.map((p) => facingFrom(env, v, p.hex)))];
    return all.length === 1 ? all[0]! : null;
  }
  return at.from ? facingFrom(env, v, at.from) : null;
}

export const aslCeFacingModule: RuleModule = {
  id: 'asl.ceFacing',
  ref: 'ASLRB D5.31, D5.311, D6.61, D.8; German Vehicle Note G; U.S. Vehicle Note 38',
  summary: 'The CE DRM by the Target Facing fired through (the Marder III(t)H +3 through its front from 1943); Residual FP not of a Fire Lane takes the Side Facing\'s; an Open-Topped AFV fired on from an elevation advantage greater than the range is attacked as unarmored, its crew with the reduced CE DRM; no Collateral Attack on a Dud.',
  install(r) {
    r.contribute({
      id: 'asl.ce.facing',
      query: 'vehicle.ceDrm',
      ref: 'ASLRB D5.31; German Vehicle Note G',
      apply: (v, at, env) => {
        const p = env.state.pieces[at.vehicle];
        const front = p ? frontCeDrm(env, p) : null;
        return front !== null && ceFacing(env, p!, at) === 'front' ? front : v;
      },
    });
    r.contribute({
      id: 'asl.ce.turretSideRear',
      query: 'vehicle.ceDrm',
      ref: 'ASLRB D5.31; U.S. Vehicle Note 38',
      apply: (v, at, env) => {
        const p = env.state.pieces[at.vehicle];
        const drm = p ? vehicle(env, p)?.ceTurretSideRearDrm : undefined;
        if (drm === undefined) return v;
        const f = turretCeFacing(env, p!, at);
        return f === 'side' || f === 'rear' ? drm : v;
      },
    });
    r.contribute({
      id: 'asl.ce.otElevation',
      query: 'vehicle.ceDrm',
      ref: 'ASLRB D5.31, D6.61',
      apply: (v, { vehicle: id, attack }, env) => {
        const p = env.state.pieces[id];
        if (!p || !attack || !otArmored(env, p)) return v;
        return Math.max(0, v - elevationOverRange(env, attack, p));
      },
    });
    // Attacked as unarmored even if BU (so the AFV is not immune to the IFT attack), its crew Vulnerable.
    for (const query of ['vehicle.resolveAsUnarmored', 'vehicle.unarmoredAspect'] as const)
      r.contribute({
        id: `asl.ce.otElevationUnarmored.${query}`,
        query,
        ref: 'ASLRB D5.311, D5.31, D6.61',
        apply: (v: boolean, { vehicle: id, attack }: { vehicle: PieceId; attack: FireAttackCtx }, env: QueryEnv) => {
          if (v || attack.ordnance) return v;
          const p = env.state.pieces[id];
          return !!p && otArmored(env, p) && elevationOverRange(env, attack, p) > 0;
        },
      });
    r.contribute({
      id: 'asl.dud.noCollateral',
      query: 'vehicle.dudCollateral',
      ref: 'ASLRB D.8 table note 4, C7.35',
      apply: () => false,
    });
  },
};
