import type { HexId, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { hexOfLoc, isGroundLoc, type LocId } from '../common/location';
import { defOf, statics } from '../common/pieces';
import type { VehicleDef } from '../common/statics';
import { moveLoc } from '../sk1/moveState';
import { hasFeature, terrainOf } from '../sk1/terrain';
import { weatherOf } from '../sk1/weather';
import { iftColumn } from '../sk1/fire';
import { isSmokeAmmo } from '../sk2/ammo';
import { levelOf } from '../sk2/elevation';
import { isWaterObstacle } from './water';
import { smokeInsideBuilding } from './wind';
import { hexName } from '../labels';
import { mod6, sideToward } from '../common/hexCorners';
import type {} from './fire';

/*
 * Mud and snow on the ground (ASLRB E3.6 Mud, E3.72 Ground Snow, E3.73 Deep Snow), and where SMOKE may not be placed (A24.1
 * water, E3.734 Mud and Deep Snow). E3: weather is the scenario's (`Weather.ground`), never the EC: an EC of "Mud" or
 * "Snow" activates none of these rules.
 *
 * Movement (E3.9: "Any extra MF or MP costs due to weather are added per hexside crossed (or Bypassed), after calculating
 * total cost"; E3.8: none between two Locations of one building across a building hexside; A2.51 Q&A: offboard too):
 * - E3.64 Mud: +½ MF (vehicles +1 MP) per hexside into Open Ground (E3.65) [EXC: entering non-Open Ground terrain]. On
 *   unpaved roads the road bonus is NA and the Open Ground COT applies (vehicles: their Open Ground rate). Paved roads are
 *   unaffected (and a paved road hex entered across an Open Ground hexside pays the penalty: Q&A to D8.23 & E3.64-.65).
 * - E3.723 Ground Snow (and Deep Snow, E3.733): Infantry/Cavalry +1 MF per level changed (not via a stairwell or along a
 *   plowed road); the road bonus only along plowed roads. E3.724: the minimum road entry cost is 1 MP; every non-tracked
 *   vehicle [EXC: sledges] +1 MP (or MF) per hexside, even on plowed roads (halftracks are not tracked).
 * - E3.733 Deep Snow: Infantry/Cavalry +½ MF per hexside more [EXC: entering woods/building/rubble, or crossing a plowed
 *   road hexside]. E3.7331: tracked vehicles +1 MP, non-tracked +2 (along a plowed road: tracked none, non-tracked +1),
 *   sledges none; the road rate stays along unplowed roads (E3.65 makes them Open Ground only for 3.62, 3.64, 3.731),
 *   never below 1 MP. "In addition, Deep Snow transforms brush into Open Ground" (B12.6).
 * - Roads are plowed only by SSR (`plowed-roads`, E3.733).
 * Other effects: Entrenching +1 in Mud (E3.63), +2 in Ground/Deep Snow (E3.722); HE attacks in Open Ground +1 TEM in Mud and
 *   Deep Snow (E3.62, E3.731) [EXC: mines, Air Bursts, Direct Fire ordnance vs a vehicle (To Kill, not the IFT); HE
 *   Equivalency is no HE]; minefields in Deep Snow (E3.732, `asl/mines.ts`); manhandling (C10.3, `asl/manhandle.ts`); EC by
 *   ground (`asl/wind.ts`); Bog (D8.21, D8.23: `asl/bogDrm.ts`, `asl/secretBog.ts`). E3.62's Residual FP one column lower:
 *   no HE attack in the game leaves Residual FP (A8.2: ordnance and OBA leave none).
 */

export const PLOWED_ROADS_MODULE = 'plowed-roads';

const groundOf = (env: QueryEnv) => weatherOf(env).ground;

/** The hexes the `plowed-roads` SSR names (E3.733). */
function plowedHexes(env: QueryEnv): Set<HexId> {
  const out = new Set<HexId>();
  for (const s of statics(env).scenario.ssr) if (s.module === PLOWED_ROADS_MODULE) for (const h of (s.params as { hexes?: HexId[] } | undefined)?.hexes ?? []) out.add(h);
  return out;
}

/** Whether the hexside `a`-`b` is crossed by a plowed road (ASLRB E3.733: a road hexside between two hexes the SSR names). */
export function plowedHexside(env: QueryEnv, a: HexId | null | undefined, b: HexId): boolean {
  if (!a) return false;
  const p = plowedHexes(env);
  return p.has(a) && p.has(b) && !!statics(env).map.roadHexside?.(a, b);
}

/** Whether `hex` is on a plowed road (ASLRB D8.21 footnote 3, C10.3: "unless paved/plowed"). */
export const onPlowedRoad = (env: QueryEnv, hex: HexId): boolean => plowedHexes(env).has(hex);

/** Whether the hexside `a`-`b` is crossed by a paved road (ASLRB E3.6). */
export function pavedHexside(env: QueryEnv, a: HexId | null | undefined, b: HexId): boolean {
  return !!a && !!statics(env).map.roadHexside?.(a, b) && hasFeature(env, a, 'road:paved') && hasFeature(env, b, 'road:paved');
}

const isBuildingHex = (env: QueryEnv, hex: HexId) => !!statics(env).map.hex(hex)?.buildingId || terrainOf(env, hex).id.startsWith('building');
const WOODS = new Set(['woods', 'jungle', 'jungle-light', 'bamboo']);

/**
 * Whether `hex` (entered from `via`) is Open Ground for Mud and Deep Snow (ASLRB E3.65): Open Ground hexes, shellholes and
 * plowed fields (not grain), "regardless of LOS Hindrances, hexside TEM, entrenchments, or height", and roads that are unpaved
 * (Mud) or unplowed (Deep Snow), entered along them (orchards are not, an unpaved orchard road is: Q&A to E3.65).
 */
export function weatherOpenGround(env: QueryEnv, hex: HexId, via?: HexId | null): boolean {
  const map = statics(env).map;
  if (!map.hex(hex)) return !!map.offboardHex(hex);
  const t = terrainOf(env, hex).id;
  if (t === 'open' || t === 'plowed' || t === 'shellholes') return true;
  const g = groundOf(env);
  const alongRoad = !!via && !!map.roadHexside?.(via, hex) && (hasFeature(env, hex, 'road') || hasFeature(env, hex, 'woods-road') || hasFeature(env, hex, 'orchard-road'));
  if (alongRoad && g === 'mud') return !pavedHexside(env, via, hex);
  if (alongRoad && g === 'deepSnow') return !plowedHexside(env, via, hex);
  return false;
}

/** Whether a move from `from` to `to` stays inside one building across a building hexside (ASLRB E3.8: weather "Clear"). */
function sameBuilding(env: QueryEnv, from: HexId | null | undefined, to: HexId): boolean {
  if (!from) return false;
  const map = statics(env).map;
  const a = map.hex(from)?.buildingId;
  return !!a && a === map.hex(to)?.buildingId;
}

/**
 * The extra MF a Personnel unit (Infantry or Cavalry) pays for the ground's weather to enter `to` from `from` (per hexside,
 * E3.9; `hexsides` more than one for a Bypass), after its COT. Exported for the other movers that pay by MF.
 */
export function personnelWeatherMf(env: QueryEnv, from: HexId | null | undefined, to: HexId, hexsides = 1): number {
  const g = groundOf(env);
  if (g === 'normal' || sameBuilding(env, from, to)) return 0;
  let extra = 0;
  const plowed = plowedHexside(env, from, to);
  if ((g === 'snow' || g === 'deepSnow') && !plowed && from) extra += Math.abs(levelOf(env, to) - levelOf(env, from));
  if (g === 'deepSnow' && !plowed) {
    const t = terrainOf(env, to).id;
    if (!WOODS.has(t) && !isBuildingHex(env, to) && !t.startsWith('rubble')) extra += 0.5 * hexsides;
  }
  if (g === 'mud' && weatherOpenGround(env, to, from) && !pavedHexside(env, from, to)) extra += 0.5 * hexsides;
  return extra;
}

/** The extra MP `vehicle` pays for the ground's weather to enter `to` from `from` (per hexside, E3.9). */
export function vehicleWeatherMp(env: QueryEnv, vehicle: PieceId, from: HexId | null | undefined, to: HexId, hexsides = 1): number {
  const g = groundOf(env);
  const p = env.state.pieces[vehicle];
  if (g === 'normal' || !p) return 0;
  const d = defOf(env, p) as VehicleDef;
  if (d.kind !== 'vehicle' || d.sledge) return 0;
  if (g === 'mud') return weatherOpenGround(env, to, from) && !pavedHexside(env, from, to) ? hexsides : 0;
  if (g === 'snow') return d.tracked ? 0 : hexsides;
  // Deep Snow.
  if (plowedHexside(env, from, to)) return d.tracked ? 0 : hexsides;
  return (d.tracked ? 1 : 2) * hexsides;
}

/**
 * Whether the hexside between ground Locations `from` and `to` crosses a symbol of one of `kinds` (terrain ids, a prefix
 * for buildings): a hex of that terrain whose depiction reaches the hexside. Woods and buildings reach it unless the Bypass
 * mask leaves that side open; whole-hex terrain (brush, grain, orchard) always does.
 */
function hexsideCrosses(env: QueryEnv, from: HexId, to: HexId, kinds: string[]): boolean {
  const map = statics(env).map;
  const k = sideToward(map, from, to);
  const reaches = (hex: HexId, side: number | null) => {
    const t = terrainOf(env, hex).id;
    if (!kinds.some((x) => t === x || t.startsWith(`${x}-`))) return false;
    if (side === null || !map.bypassSides || !(t === 'woods' || t.startsWith('building'))) return true;
    return (map.bypassSides(hex) & (1 << side)) === 0;
  };
  return reaches(from, k) || reaches(to, k === null ? null : mod6(k + 3));
}

/**
 * Whether a Blaze may spread across the hexside `from`-`to` in this weather (ASLRB E3.6 Mud: "only if the connecting hexside
 * crosses a building/woods/brush/grain/orchard" symbol; E3.721 Ground/Deep Snow: "a building/woods/brush symbol [EXC: brush
 * NA in Deep Snow]"). Gusts (B25.651) are not asked.
 */
export function fireSpreadsAcross(env: QueryEnv, from: HexId, to: HexId): boolean {
  const g = groundOf(env);
  if (g === 'normal' || from === to) return true;
  const kinds = g === 'mud' ? ['building', 'woods', 'brush', 'grain', 'orchard'] : g === 'snow' ? ['building', 'woods', 'brush'] : ['building', 'woods'];
  return hexsideCrosses(env, from, to, kinds);
}

/** Whether the ground is Mud or Deep Snow (ASLRB E3.734: the weather in which SMOKE exists only inside a building). */
export const smokelessGround = (env: QueryEnv): boolean => {
  const g = weatherOf(env).ground;
  return g === 'mud' || g === 'deepSnow';
};

/** Whether HE attacks resolved in `hex` take the cushioning +1 TEM (ASLRB E3.62 Mud, E3.731 Deep Snow). */
export const cushionedHe = (env: QueryEnv, hex: HexId): boolean => smokelessGround(env) && weatherOpenGround(env, hex);

/** A-P minefield FP in Deep Snow (ASLRB E3.732: "resolved with half FP"), as the IFT column it attacks on. */
export function deepSnowMineColumn(env: QueryEnv, ap: number): number {
  if (groundOf(env) !== 'deepSnow') return ap;
  return iftColumn(env, ap / 2) ?? 0;
}
/** The DRM on minefield attack and Clearance DR in Deep Snow (ASLRB E3.732). */
export const deepSnowMineDrm = (env: QueryEnv): number => (groundOf(env) === 'deepSnow' ? 1 : 0);
/** The A-T mine factors a hex acts with in Deep Snow (ASLRB E3.732: one less than normal). */
export const deepSnowAtFactors = (env: QueryEnv, at: number): number => (groundOf(env) === 'deepSnow' ? Math.max(0, at - 1) : at);

/**
 * Why SMOKE may not be placed in `to` (from the Location `from`, where the placer is), or null:
 * - A24.1: not in a Water Obstacle [EXC: bridges], sewer or marsh hex, by a squad or by ordnance;
 * - E3.734: during Mud or Deep Snow the only SMOKE that can exist is that placed entirely inside a building (E3.8), that
 *   is (Q&A to A24.6 & E3.73) into a building Location from that Location or an ADJACENT Location of the same building
 *   across a building hexside, or emanating from a Blaze (not placed by anyone, so never asked here).
 */
export function smokeIllegalIn(env: QueryEnv, to: HexId | LocId, from?: HexId | LocId): string | null {
  const hex = hexOfLoc(to as LocId);
  if (isWaterObstacle(env, hex)) return `${hexName(env, hex)} is a Water Obstacle: no SMOKE may be placed in it (ASLRB A24.1)`;
  if (/marsh|sewer/.test(terrainOf(env, hex).id)) return `No SMOKE may be placed in a marsh or sewer hex (ASLRB A24.1)`;
  if (smokelessGround(env) && !(from && smokeInsideBuilding(env, from as LocId, to as LocId))) {
    const g = weatherOf(env).ground === 'mud' ? 'Mud' : 'Deep Snow';
    return `No SMOKE in ${g} outside a building (ASLRB E3.734)`;
  }
  return null;
}

const GROUND_LABEL: Record<string, string> = { mud: 'Mud', snow: 'Ground Snow', deepSnow: 'Deep Snow' };

export const aslWinterGroundModule: RuleModule = {
  id: 'asl.winterGround',
  ref: 'ASLRB E3.6, E3.72, E3.73, A24.1',
  summary: 'Mud and snow on the ground: movement costs, road bonus and rate, Entrenching, HE cushioning, brush under Deep Snow; no SMOKE in water, nor in Mud or Deep Snow outside a building.',
  requires: ['sk1.movement', 'sk1.terrain', 'sk1.weather', 'asl.wind', 'asl.water'],
  install(r) {
    r.contribute({ id: 'asl.winter.fireSpread', query: 'fire.spreadAcross', ref: 'ASLRB E3.6, E3.721', apply: (v, { from, to }, env) => v && fireSpreadsAcross(env, hexOfLoc(from), hexOfLoc(to)) });
    // ---------------------------------------------------------------- B12.6, E3.73: Deep Snow makes brush Open Ground
    r.contribute({
      id: 'asl.winter.brush',
      query: 'hex.terrain',
      ref: 'ASLRB E3.73, B12.6',
      layer: 40,
      when: ({ hex }, env) => groundOf(env) === 'deepSnow' && statics(env).map.hex(hex)?.terrain === 'brush',
      apply: (v) => (v === 'brush' ? 'open' : v),
    });

    // ---------------------------------------------------------------- Infantry/Cavalry movement
    r.contribute({
      id: 'asl.winter.mf',
      query: 'move.stepCost',
      ref: 'ASLRB E3.64, E3.723, E3.733, E3.9',
      layer: 80,
      label: ({ ms, to, bypass }, env) => `+${personnelWeatherMf(env, ms.off ?? ms.hex, hexOfLoc(to), bypass?.length || 1)} MF ${GROUND_LABEL[groundOf(env)] ?? ''} (E3.9)`,
      when: ({ ms, to }, env) => !ms.vehicle && groundOf(env) !== 'normal' && isGroundLoc(to) && personnelWeatherMf(env, ms.off ?? ms.hex, hexOfLoc(to)) > 0,
      apply: (v, { ms, to, bypass }, env) => v + personnelWeatherMf(env, ms.off ?? ms.hex, hexOfLoc(to), bypass?.length || 1),
    });
    r.contribute({
      id: 'asl.winter.roadBonus',
      query: 'move.roadBonusStep',
      ref: 'ASLRB E3.6, E3.723, E3.733',
      apply(v, { ms, to }, env) {
        if (!v) return v;
        const g = groundOf(env);
        if (g === 'mud') return pavedHexside(env, ms.hex, hexOfLoc(to));
        if (g === 'snow' || g === 'deepSnow') return plowedHexside(env, ms.hex, hexOfLoc(to));
        return v;
      },
    });

    // ---------------------------------------------------------------- vehicles
    r.contribute({
      id: 'asl.winter.mp',
      query: 'vehicle.extraMp',
      ref: 'ASLRB E3.64, E3.724, E3.7331, E3.9',
      label: ({ vehicle, hex, from }, env) => `+${vehicleWeatherMp(env, vehicle, from, hex)} MP ${GROUND_LABEL[groundOf(env)] ?? ''} (E3.9)`,
      when: ({ vehicle, hex, from }, env) => groundOf(env) !== 'normal' && vehicleWeatherMp(env, vehicle, from, hex) > 0,
      apply: (v, { vehicle, hex, from }, env) => v + vehicleWeatherMp(env, vehicle, from, hex),
    });
    // Offboard movement pays the weather too (A2.51 Q&A).
    r.contribute({
      id: 'asl.winter.mpOffboard',
      query: 'vehicle.columnMp',
      ref: 'ASLRB E3.9, A2.51',
      layer: 80,
      when: ({ kind }, env) => kind === 'offboard' && groundOf(env) !== 'normal',
      apply: (v, { vehicle, hex }, env) => v + vehicleWeatherMp(env, vehicle, null, hex),
    });
    r.contribute({
      id: 'asl.winter.road',
      query: 'vehicle.columnMp',
      ref: 'ASLRB E3.6, E3.724, E3.7331',
      layer: 60,
      when: ({ kind }, env) => kind === 'road' && groundOf(env) !== 'normal',
      apply(v, { vehicle, hex }, env) {
        if (groundOf(env) === 'mud') {
          if (hasFeature(env, hex, 'road:paved')) return v;
          const d = defOf(env, env.state.pieces[vehicle]!) as VehicleDef;
          return env.query('vehicle.columnMp', { vehicle, hex, kind: 'roadOg' }, d.tracked ? 1 : 3);
        }
        return Math.max(1, v);
      },
    });

    // ---------------------------------------------------------------- E3.63, E3.722: Entrenching
    r.contribute({
      id: 'asl.winter.entrench',
      query: 'entrench.drm',
      ref: 'ASLRB E3.63, E3.722',
      label: (_c, env) => (groundOf(env) === 'mud' ? '+1 Mud (E3.63)' : '+2 snow (E3.722)'),
      when: (_c, env) => groundOf(env) !== 'normal',
      apply: (v, _c, env) => v + (groundOf(env) === 'mud' ? 1 : 2),
    });

    // ---------------------------------------------------------------- E3.62, E3.731: HE cushioned in Open Ground
    const cushioned = (env: QueryEnv, target: LocId, o: { ammo?: string; airBurst?: boolean } | undefined, mine = false) =>
      !!o && !o.airBurst && (o.ammo === undefined || o.ammo === 'HE') && !mine && cushionedHe(env, hexOfLoc(target));
    r.contribute({
      id: 'asl.winter.heCushion',
      query: 'fire.drm',
      ref: 'ASLRB E3.62, E3.731',
      label: (_c, env) => `+1 ${groundOf(env) === 'mud' ? 'Mud' : 'Deep Snow'} cushions HE in Open Ground (E3.62, E3.731)`,
      when: ({ attack }, env) => cushioned(env, attack.target, attack.ordnance, !!attack.mine),
      apply: (v) => v + 1,
    });
    // E3.62 "The Residual FP of such an attack is reduced by one IFT column (A8.26)"; E3.731 the same in Deep Snow.
    r.contribute({
      id: 'asl.winter.heCushionResidual',
      query: 'fire.residualBonus',
      ref: 'ASLRB E3.62, E3.731',
      when: ({ target, attack, ordnance }, env) => cushioned(env, target, attack?.ordnance ?? ordnance, !!attack?.mine),
      apply: (v) => v - 1,
    });

    // ---------------------------------------------------------------- A24.1, E3.734: SMOKE
    r.contribute({
      id: 'asl.winter.smokeGrenades',
      query: 'move.smokeIllegal',
      ref: 'ASLRB A24.1, E3.734',
      apply: (v, { ms, loc }, env) => v ?? smokeIllegalIn(env, loc, moveLoc(ms) ?? undefined),
    });
    // Ordnance SMOKE and WP (A24.1 "and neither may ordnance", E3.734).
    r.contribute({
      id: 'asl.winter.smokeOrdnance',
      query: 'ordnance.ammoRangeIllegal',
      ref: 'ASLRB A24.1, E3.734',
      apply: (v, sc, env) => v ?? (isSmokeAmmo(sc.ammo) ? smokeIllegalIn(env, sc.target) : null),
    });
  },
};
