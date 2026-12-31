import { Layer, type PieceId, type QueryEnv, type RuleModule } from '@asl/engine';
import type { VehicleDef } from '../common/statics';
import { pieceOf } from '../sk1/status';
import { terrainOf } from '../sk1/terrain';
import { isCe, moverDef } from '../sk3/status';

/*
 * Vehicle MP by movement type (ASLRB D2.1, D2.16, D1.14, D1.15; the Terrain Chart's MP Entrance Cost columns). Full ASL only:
 * every Starter Kit vehicle is Fully Tracked or an Armored Car, and keeps those two columns.
 * - D2.1: a vehicle moves "in accordance with the COT entered, as listed on the pertinent MP Entrance Cost column of the
 *   Terrain Chart". The chart's columns Armored Car / Fully Tracked / Halftrack / Truck for the terrain of boards t–z:
 *   Open Ground 3/1/1/4, orchard 3R/1R/1R/4R, grain 4/1/1/5, brush 4R/2R/2R/6R, shellholes 2+COT/COT/COT/4+COT (B2.4: a
 *   shellhole is placed in Open Ground, orchard, brush or grain; its COT is taken at the Open Ground rate, which orchard
 *   shares), woods ALL for all but Fully Tracked, buildings and rubble Fully Tracked only, road ½ [BU: 1] for all.
 *   A halftrack (D1.14, the circle-oval) and a truck (D1.15, the figure eight) read their own columns; an Armored Car keeps
 *   the Starter Kit's. The palm and kunai of the Starter Kit's PTO terrain go as orchard and brush.
 * - Runway 3R/1R/1R/4R and PFZ Open Ground cost as Open Ground; walls, hedges, gullies and streams have their own columns
 *   (hedge 3+COT B/1+COT/2+COT B/NA, wall NA/1+COT/NA/NA, gully 4+COT/2+COT/3+COT/6+COT BB) but none is on boards t–z.
 * - D2.16: "The ½ MP rate for a motorized vehicle crossing a road hexside is doubled to one MP if the vehicle is a BU (5.2)
 *   AFV": an unarmored vehicle, which is never Buttoned Up nor an AFV, pays ½ MP along the road.
 * - Offboard (A2.51) and along a road where the road rate does not apply, the vehicle pays its Open Ground rate.
 * - D12.1 Horse Drawn (a wagon or sledge, MF not MP): Open Ground 1, orchard 1, grain 1½, brush 2, shellholes 2, road 1,
 *   woods ALL with a Bog DR, buildings and rubble NA (the Armored Car's answers), wall and hedge NA, foxhole 1 + COT, trench NA.
 * - B27.43 foxholes by column (Terrain Chart row 27: AC 2 + COT, Fully Tracked COT, Halftrack COT, Truck 4 + COT) are in
 *   `asl/entrenchments.ts` (`foxholeVehicleMp`); Wire's (row 26: 2 + COT Fully Tracked, 4 + COT the rest) in `asl/wire.ts`.
 */

export type VehicleColumn = 'tracked' | 'ac' | 'halftrack' | 'truck' | 'horseDrawn';

/** The Terrain Chart MP column a vehicle moves by (ASLRB D1.13-D1.15; D12.1 the Horse Drawn MF column of a wagon or sledge). */
export const vehicleColumn = (d: Pick<VehicleDef, 'tracked' | 'movementType'> & { vehicleClass?: VehicleDef['vehicleClass'] }): VehicleColumn =>
  d.tracked ? 'tracked' : d.movementType === 'halftrack' || d.movementType === 'truck' ? d.movementType : d.movementType === 'horseDrawn' || d.vehicleClass === 'wagon' ? 'horseDrawn' : 'ac';

/** Open Ground, grain and brush by column (Terrain Chart rows 1, 12, 15). */
const COLUMNS: Record<VehicleColumn, { og: number; grain: number; brush: number; shellholes: number }> = {
  tracked: { og: 1, grain: 1, brush: 2, shellholes: 1 },
  ac: { og: 3, grain: 4, brush: 4, shellholes: 2 + 3 },
  halftrack: { og: 1, grain: 1, brush: 2, shellholes: 1 },
  truck: { og: 4, grain: 5, brush: 6, shellholes: 4 + 4 },
  // D12.1: a wagon's MF by the Horse Drawn column: Open Ground and orchard 1, grain 1½, brush 2, shellholes 2 (no + COT).
  horseDrawn: { og: 1, grain: 1.5, brush: 2, shellholes: 2 },
};
const OPEN_LIKE = new Set(['open', 'orchard', 'palm', 'plowed', 'runway']);

/** The Terrain Chart's MP to enter `hex`'s terrain for `d`'s column, or null where the column does not differ (woods, buildings, rubble). */
export function columnTerrainMp(env: QueryEnv, d: Pick<VehicleDef, 'tracked' | 'movementType'> & { vehicleClass?: VehicleDef['vehicleClass'] }, hex: string): number | null {
  const c = COLUMNS[vehicleColumn(d)];
  const t = terrainOf(env, hex).id;
  if (OPEN_LIKE.has(t)) return c.og;
  if (t === 'grain') return c.grain;
  if (t === 'brush' || t === 'kunai') return c.brush;
  if (t === 'shellholes') return c.shellholes;
  return null;
}

const defOf = (env: QueryEnv, id: PieceId) => moverDef(env, pieceOf(env, id));
/** A vehicle moving by a column the Starter Kit does not have, or an Armored Car in shellholes (2 + COT). */
const ownColumn = (env: QueryEnv, id: PieceId) => {
  const d = defOf(env, id);
  return !!d && (!!d.movementType || d.vehicleClass === 'wagon') && !d.tracked;
};

export const aslVehicleColumnsModule: RuleModule = {
  id: 'asl.vehicleColumns',
  ref: 'ASLRB D2.1, D2.16, Terrain Chart',
  summary: 'Halftracks and trucks pay their own Terrain Chart MP columns; an unarmored vehicle pays ½ MP along a road.',
  requires: ['sk1.status'],
  install(r) {
    r.contribute({
      id: 'asl.vehicle.column.terrain',
      query: 'vehicle.terrainMp',
      layer: 0,
      ref: 'ASLRB D2.1, Terrain Chart',
      when: ({ vehicle, hex }, env) => (ownColumn(env, vehicle) || (!!defOf(env, vehicle) && terrainOf(env, hex).id === 'shellholes')) && columnTerrainMp(env, defOf(env, vehicle)!, hex) !== null,
      apply: (_v, { vehicle, hex }, env) => columnTerrainMp(env, defOf(env, vehicle)!, hex)!,
    });
    r.contribute({
      id: 'asl.vehicle.column.offRoad',
      query: 'vehicle.columnMp',
      // The column's rate is the base: the weather's road and offboard changes (asl/winterGround, layers 60 and 80) apply to it.
      layer: Layer.Base,
      ref: 'ASLRB D2.1, A2.51',
      when: ({ vehicle, kind }, env) => kind !== 'road' && ownColumn(env, vehicle),
      apply: (_v, { vehicle }, env) => COLUMNS[vehicleColumn(defOf(env, vehicle)!)].og,
    });
    // D2.16: only a Buttoned Up AFV pays 1 MP along the road; an unarmored vehicle is never one. A wagon pays one MF per road
    // hexside (D12.1 "entry of a road hexside costs one MF—not 1/2 MP": `asl/wagons.ts`).
    r.contribute({
      id: 'asl.vehicle.column.road',
      query: 'vehicle.columnMp',
      layer: Layer.Base,
      ref: 'ASLRB D2.16',
      when: ({ vehicle, kind }, env) => kind === 'road' && !!defOf(env, vehicle)?.unarmored && !isCe(pieceOf(env, vehicle)) && vehicleColumn(defOf(env, vehicle)!) !== 'horseDrawn',
      apply: () => 0.5,
    });
  },
};
