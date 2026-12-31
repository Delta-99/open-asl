import type { HexId, QueryEnv, RuleModule } from '@asl/engine';
import { statics } from '../common/pieces';
import { gun, pieceOf } from '../sk1/status';
import { hasFeature, terrainOf } from '../sk1/terrain';
import { weatherOf } from '../sk1/weather';
import { onPlowedRoad } from './winterGround';
import { vehicle } from '../sk3/status';
import { towedGunOf } from './towing';

/*
 * The vehicle-borne Bog Check DRM of the ASLRB D8.21 table that the Starter Kit's chart lacks (SK4 7.6 lists only ground
 * pressure, not fully-tracked, higher terrain and the half-MP entries):
 * - "+1 Vehicle is towing ordnance¹ or trailer", footnote 1 "NA if ordnance is 76-107mm MTR". A Gun in tow lies in its
 *   vehicle (`asl/towing.ts`); trailers are not in the engine.
 * - "+1 Vehicle has Truck-type MP expenditure" (D1.15, the Listing's truck movement type).
 * Neither is a DRM of the terrain entered, so each applies to a Bog DR for crossing a hexside (B9.4) as well.
 * - "+1 Ground is specified as soft², mud², or snow-covered³" and "+1 Ground is covered with Deep-Snow³/vehicle is crossing a
 *   Drift (E3.752)" (the Q&A: both lines apply in Deep Snow), footnote 2 "NA if on paved road or in building", footnote 3 "NA
 *   if in building or on plowed road". "Soft" ground comes only by SSR (`soft-ground`); in Mud or snow the one line is theirs. A Drift crossing
 *   adds the Deep Snow line in `asl/drifts.ts`.
 */

const inBuilding = (env: QueryEnv, hex: HexId) => !!statics(env).map.hex(hex)?.buildingId || terrainOf(env, hex).id.startsWith('building');
/** The SSR that makes the ground "soft" (D8.21 "Ground is specified as soft"): `{ module: 'soft-ground' }`. */
export const SOFT_GROUND_MODULE = 'soft-ground';
const softGround = (env: QueryEnv) => statics(env).scenario.ssr.some((s) => s.module === SOFT_GROUND_MODULE);

/** D8.21 "soft²" / "mud²" / "snow-covered³": the ground line for `hex`, or none (one line: they are one +1). */
function groundLine(env: QueryEnv, hex: HexId): 'soft' | 'mud' | 'snow' | null {
  const g = weatherOf(env).ground;
  if (inBuilding(env, hex)) return null;
  if (g === 'normal') return softGround(env) && !hasFeature(env, hex, 'road:paved') ? 'soft' : null;
  if (g === 'mud') return hasFeature(env, hex, 'road:paved') ? null : 'mud';
  return onPlowedRoad(env, hex) ? null : 'snow';
}

/** Whether `caliber` mm ordnance of `type` is a 76-107mm mortar (D8.21 footnote 1). */
const mortar76to107 = (type: string, caliber: number) => type === 'MTR' && caliber >= 76 && caliber <= 107;

export const aslBogDrmModule: RuleModule = {
  id: 'asl.bogDrm',
  ref: 'ASLRB D8.21',
  summary: 'Bog Check DRM: +1 towing ordnance (not a 76-107mm mortar), +1 Truck-type MP expenditure.',
  requires: ['asl.towing'],
  install(r) {
    r.contribute({
      id: 'asl.bog.towing',
      query: 'vehicle.bogDrm',
      ref: 'ASLRB D8.21',
      label: '+1 towing ordnance',
      when: ({ vehicle: id }, env) => {
        const g = towedGunOf(env, id);
        const gd = g && gun(env, g);
        return !!gd && !mortar76to107(gd.type, gd.caliber);
      },
      apply: (v) => v + 1,
    });
    r.contribute({
      id: 'asl.bog.truck',
      query: 'vehicle.bogDrm',
      ref: 'ASLRB D8.21, D1.15',
      label: '+1 Truck-type MP expenditure',
      when: ({ vehicle: id }, env) => vehicle(env, pieceOf(env, id))?.movementType === 'truck',
      apply: (v) => v + 1,
    });
    r.contribute({
      id: 'asl.bog.ground',
      query: 'vehicle.bogDrm',
      ref: 'ASLRB D8.21, E3.61, E3.7332',
      label: (c, env) => ({ soft: '+1 Ground is soft', mud: '+1 Ground is mud', snow: '+1 Ground is snow-covered' })[groundLine(env, c.hex)!],
      when: ({ hex, crossing }, env) => !crossing && groundLine(env, hex) !== null,
      apply: (v) => v + 1,
    });
    r.contribute({
      id: 'asl.bog.deepSnow',
      query: 'vehicle.bogDrm',
      ref: 'ASLRB D8.21, E3.7332',
      label: '+1 Ground is covered with Deep Snow',
      when: ({ hex, crossing }, env) => !crossing && weatherOf(env).ground === 'deepSnow' && groundLine(env, hex) === 'snow',
      apply: (v) => v + 1,
    });
  },
};
