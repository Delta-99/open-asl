import type { PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { knownEnemyAt } from '../sk1/known';
import { moveState } from '../sk1/movement';
import { pieceOf } from '../sk1/status';
import { woodsBuildingOrRubble, type ShotCtx } from '../sk2/ordnance';
import { acquisitionOf, isMgOrdnance, shotWeaponOf } from '../sk2/status';
import { boundingDrm } from '../sk3/vehicleFire';
import { hexOfLoc } from '../common/location';
import { vehiclesInHex } from '../common/pieces';
import { smokeDrmAt } from '../sk1/terrain';
import { isWreck } from '../sk3/status';
import { standsAsTerrain } from '../sk3/wrecks';
import { hindranceExempt } from './dugIn';
import { isEntrenched } from './entrenchments';
import { WRECK_BURNING_TAG } from './mgVehicles';

/*
 * The lettered To Hit Cases of ASLRB C5 and C6 as full ASL reads them, over the Starter Kit's numbered chart cases.
 *
 * - Every To Hit DRM is named by its Case letter (C5, C6) in the shot preview and the log (`'ordnance.thCase'`).
 * - Case C (C5.3): a vehicle's Bounding First/Motion/Non-Stopped fire adds Case B's DRM to its Gun Type's, and Case B is
 *   +3 rather than +2 from a woods, building or rubble hex (C5.2, C5.3 EX): one more than the Starter Kit's flat values.
 * - Case E (C5.5, C5.51): any Gun may fire at a target within its own hex on the Infantry as well as the Vehicle Target
 *   Type, never the Area Target Type (C3.33), at +2 (doubled in woods/building/rubble); Cases J3 and J4 never apply to
 *   that shot. Its To Hit number is the chart's 0-6 hex band (C3). Its Covered Arc does not change, except in Defensive
 *   First Fire, when it turns only as much as it needs to take in the hexside the moving target came in by (Case A).
 *   A Support Weapon keeps the Starter Kit's rule (the Vehicle Target Type alone).
 * - Case N (C6.51, C6.52, C6.57): a ½" Acquired counter applies only to Known units, and Area Acquisition is never
 *   transferred to the Infantry or Vehicle Target Type against a concealed unit; a mortar never transfers its Area
 *   Acquisition to another Target Type at all. (A shot that uses no acquisition on its acquired Location loses it, as
 *   the Starter Kit's acquisition already does.)
 *
 * Case G (Deliberate Immobilization) is `asl/deliberateImmobilization.ts`, Case M (Bore Sighting) `asl/boreSight.ts`.
 */

/** The lettered Case of each To Hit DRM contribution (ASLRB C5, C6, and the rules that add to them). */
/** The Case R Hindrance of a shot within the firer's hex (C5.5). */
const CASE_E_HINDRANCE = 'asl.th.caseE.hindrance';

/** C5.5, D9.4: the Hindrance within the firer's own hex: a wreck/AFV other than firer and target (+1), and its SMOKE. */
function caseEHindrance(env: QueryEnv, sc: ShotCtx): { drm: number; what: string[] } {
  const hex = hexOfLoc(sc.loc ?? sc.hex);
  const hinder = vehiclesInHex(env, hex).filter(
    (v) => v.id !== sc.firerVehicle && v.id !== sc.targetVehicle && v.tags[WRECK_BURNING_TAG] !== true && !isEntrenched(v) && !hindranceExempt(env, v) && standsAsTerrain(env, v) && env.query('vehicle.isTerrain', { vehicle: v.id }, true),
  );
  const smoke = smokeDrmAt(env, sc.loc ?? sc.hex);
  const what = [...(hinder.length ? [hinder.some(isWreck) ? 'wreck' : 'AFV'] : []), ...(smoke ? ['SMOKE'] : [])];
  return { drm: (hinder.length ? 1 : 0) + smoke, what };
}

const CASE_OF: Record<string, string> = {
  [CASE_E_HINDRANCE]: 'R',
  'sk2.th.caChange': 'A',
  'sk3.th.maintain-ca': 'A',
  'sk2.th.afph': 'B',
  'sk3.th.bounding': 'C',
  'asl.th.caseC.woods': 'C',
  'sk2.th.latwAfph': 'C3',
  'asl.rcl.th.movedAfph': 'C3',
  'sk2.th.backblast': 'C3',
  'sk3.th.motionFire': 'C4',
  'sk2.th.pinned': 'D',
  'sk3.ot.th.pinned': 'D',
  'asl.smcGuns.pinnedHelper': 'D',
  'sk3.th.withinHex': 'E',
  'sk2.th.intensive': 'F',
  'asl.th.caseG': 'G',
  'sk2.th.captured': 'H',
  'sk2.th.nonQualified': 'H',
  'sk3.th.bu': 'I',
  'sk3.th.movingVehicle': 'J',
  'sk2.th.ffnam': 'J3',
  'sk2.th.ffmo': 'J4',
  'asl.bypass.th.ffmo': 'J4',
  'sk4.th.concealed-target': 'K',
  'sk2.th.hip-target': 'K',
  'sk3.th.pointBlank': 'L',
  'asl.th.caseL.itt': 'L',
  'asl.th.caseM': 'M',
  'sk2.th.acquired': 'N',
  'sk2.th.hazardous': 'O',
  'sk2.th.targetSize': 'P',
  'sk3.th.vehicleSize': 'P',
  'sk2.th.tem': 'Q',
  'sk2.th.heightAdvantage': 'Q',
  'sk2.th.emplacement': 'Q',
  'asl.ent.th': 'Q',
  'asl.pb.th': 'Q',
  'asl.roadblock.th': 'Q',
  'ssr.fortified.th': 'Q',
  'sk2.th.hindrance': 'R',
  'sk2.th.target-smoke': 'R',
  'asl.cz.afvHindranceTh': 'R',
  'ssr.range-hindrance.th': 'R',
};

/** Whether `def` is a Support Weapon (a LATW, an ATR or an Infantry MG fired as ordnance) rather than a Gun. */
const isSupportWeapon = (env: QueryEnv, weapon: PieceId): boolean => {
  const def = shotWeaponOf(env, pieceOf(env, weapon));
  return !def || !!def.latw || def.type === 'ATR' || isMgOrdnance(def);
};

/** Whether the shot's target Location holds a Known enemy unit (ASLRB C6.51: a ½" Acquired counter applies only to those). */
function knownTargetThere(env: QueryEnv, sc: ShotCtx): boolean {
  return knownEnemyAt(env, sc.target, sc.side).length > 0;
}

export const toHitCasesModule: RuleModule = {
  id: 'asl.toHitCases',
  ref: 'ASLRB C5, C6',
  summary: 'The lettered To Hit Cases: Case letters on every To Hit DRM, Case C in woods/buildings, Case E within the hex, Case N Bracketing limits.',
  requires: ['sk1.fire'],
  install(r) {
    r.contribute({ id: 'asl.th.caseLetters', query: 'ordnance.thCase', ref: 'ASLRB C5, C6', apply: (v, { id }) => CASE_OF[id] ?? v });

    // Case C (C5.3, C5.5 EX): Case B's +3 from a woods, building or rubble hex, where the Starter Kit's values hold +2.
    r.contribute({
      id: 'asl.th.caseC.woods',
      query: 'ordnance.thDrm',
      ref: 'ASLRB C5.2, C5.3',
      label: '+1 Case B from woods/building/rubble (Bounding/Motion fire)',
      when: (sc, env) => boundingDrm(sc, env) > 0 && woodsBuildingOrRubble(env, sc.hex),
      apply: (v) => v + 1,
    });

    // Case E (C5.5): a Gun fires the Infantry Target Type within its own hex too; never the Area Target Type (C3.33).
    r.contribute({
      id: 'asl.th.caseE.ownHex',
      query: 'ordnance.ownHex',
      ref: 'ASLRB C5.5, C3.33',
      apply(v, { weapon, targetType }, env) {
        if (targetType === 'ATT') return 'The Area Target Type cannot be used at a target within the firer\'s hex (ASLRB C3.33)';
        // A SW keeps the Vehicle Target Type alone within its hex.
        if (isSupportWeapon(env, weapon)) return targetType === 'VTT' ? v : (v ?? 'Cannot fire into own hex');
        return targetType === 'ITT' || targetType === 'VTT' ? null : v;
      },
    });
    // The 0-6 hex band of the C3 To Hit Table: the Starter Kit chart's 3-6 hex cell on the Infantry Target Type (its 1 and
    // 2 hex cells fold in Case L, never applicable within the hex) and its 1-6 hex cell on the Vehicle Target Type.
    r.contribute({
      id: 'asl.th.caseE.range',
      query: 'ordnance.thRange',
      ref: 'ASLRB C3, C5.5',
      when: (sc) => sc.range === 0 && !sc.def.latw,
      apply: (v, sc) => (sc.shot.targetType === 'ITT' ? 3 : sc.shot.targetType === 'VTT' ? 1 : v),
    });
    // C5.5: "The presence of a wreck/SMOKE/AFV other than the target or firer in the same hex adds to the applicable LOS
    // Hindrance (Case R)": +1 for one or more such wrecks/AFV, on the terms of D9.4 (not a burning wreck, a Moving Target or
    // an entrenched one), and the SMOKE of the Location.
    r.contribute({
      id: CASE_E_HINDRANCE,
      query: 'ordnance.thDrm',
      ref: 'ASLRB C5.5, D9.4',
      label: (sc, env) => `+${caseEHindrance(env, sc).drm} Hindrance within the hex (${caseEHindrance(env, sc).what.join(', ')})`,
      when: (sc, env) => sc.range === 0 && caseEHindrance(env, sc).drm > 0,
      apply: (v, sc, env) => v + caseEHindrance(env, sc).drm,
    });
    for (const target of ['sk2.th.ffnam', 'sk2.th.ffmo']) {
      r.suppress<'ordnance.thDrm'>({ id: `asl.th.caseE.no.${target}`, query: 'ordnance.thDrm', target, ref: 'ASLRB C5.5', label: 'Case E: no FFNAM/FFMO within the hex', when: (sc) => sc.range === 0 });
    }
    // C5.51: in Defensive First Fire the Covered Arc must take in the hexside the moving target came in by.
    r.contribute({
      id: 'asl.th.caseE.aim',
      query: 'ordnance.ownHexAim',
      ref: 'ASLRB C5.51',
      apply(v, { moving }, env) {
        const ms = moveState(env);
        if (!moving?.length || !ms || !ms.units.some((u) => moving.includes(u))) return v;
        return ms.from && ms.from !== ms.hex ? ms.from : v;
      },
    });

    // Case N (C6.51, C6.52, C6.57): no Acquisition DRM on the Infantry/Vehicle Target Type against a Location with no Known
    // enemy unit; a mortar never moves its Area Acquisition to another Target Type.
    r.suppress<'ordnance.thDrm'>({
      id: 'asl.th.caseN.concealed',
      query: 'ordnance.thDrm',
      target: 'sk2.th.acquired',
      ref: 'ASLRB C6.51, C6.52, C6.57',
      label: 'Case N: an Acquired counter applies only to Known units',
      when: (sc, env) => sc.shot.targetType !== 'ATT' && !knownTargetThere(env, sc),
    });
    r.suppress<'ordnance.thDrm'>({
      id: 'asl.th.caseN.mortar',
      query: 'ordnance.thDrm',
      target: 'sk2.th.acquired',
      ref: 'ASLRB C6.52',
      label: 'Case N: a mortar cannot transfer Area Acquisition to another Target Type',
      when: (sc, env) => sc.def.type === 'MTR' && sc.shot.targetType !== 'ATT' && acquisitionOf(pieceOf(env, sc.weapon))?.type === 'ATT',
    });
  },
};
