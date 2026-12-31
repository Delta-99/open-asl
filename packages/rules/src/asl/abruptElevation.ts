import { Layer, type HexId, type QueryEnv, type RuleModule } from '@asl/engine';
import { hexOfLoc } from '../common/location';
import { defOf, isPersonnelDef, statics } from '../common/pieces';
import { moveState } from '../sk1/movement';
import { levelOf } from '../sk2/elevation';

/*
 * Abrupt Elevation Changes (ASLRB B10.5, B10.51; the Chapter D Vehicle Terrain Chart and the D8.21 Bog DRM; full ASL only).
 *
 * B10.5: "An Abrupt Elevation Change occurs when a unit enters two or more levels while crossing one non-cliff hexside."
 * B10.51: "the calculated terrain cost of each level entered becomes cumulative. Each intermediate level (i.e., each level
 * between the unit's initial and final levels occupied during the move) ascended costs two MF/four MP; each intermediate
 * level descended costs one MF/two MP. The last level entered costs both the normal terrain MF/MP amount for being entered
 * from a different level plus any extra MF/MP caused by Artificial Terrain in the hex." EX (A): a squad pays four MF up two
 * levels into Open Ground (2 + 2 doubled) and two back down (1 + 1); EX (C): a fully-tracked vehicle pays nine MP up two
 * levels into Open Ground (4 + 4 + 1), five down into a stream (2 + 3).
 * - Infantry (`move.cost`, after the Crest Line doubling of the last level): +2 MF per intermediate level up, +1 down.
 * - Vehicles (`vehicle.stepEntryCost`, on top of the +4 MP for higher terrain of the last level): +4 MP per intermediate
 *   level up, +2 down (D2 Vehicle Terrain Chart: "Intermediate Level of Abrupt Elevation Change: 4 MP to Ascend; 2 MP to
 *   Descend").
 * - D8.21: "+1 Making an Abrupt Elevation Change" to a Bog Check the entry calls for (not to a hexside crossing's check,
 *   which takes only the vehicle's own DRM; Q&A to D8.21 & D8.23: not to a secret Mud/Deep Snow check either).
 * No board in play has such a hexside (none t–z) and no cliffs are drawn, so every two-level step across a hexside is one.
 * Not built: Double-Crest hexsides (B10.52: crest lines of two levels; no data), Wagons (D12.1 EXC) and motorcycles (D15.46).
 */

/** The levels gained (positive) or lost (negative) crossing from `from` into `to`, when that is an Abrupt Elevation Change (B10.5), else 0. */
export function abruptChange(env: QueryEnv, from: HexId | null | undefined, to: HexId): number {
  const map = statics(env).map;
  if (!from || !map.hex(from) || !map.hex(to)) return 0;
  const d = levelOf(env, to) - levelOf(env, from);
  return Math.abs(d) >= 2 ? d : 0;
}
/** The extra MF (`mp` false) or MP of the intermediate levels of an Abrupt Elevation Change (B10.51). */
export const abruptExtra = (change: number, mp: boolean): number => (change === 0 ? 0 : (Math.abs(change) - 1) * (change > 0 ? 2 : 1) * (mp ? 2 : 1));

export const aslAbruptElevationModule: RuleModule = {
  id: 'asl.abruptElevation',
  ref: 'ASLRB B10.5, B10.51, D8.21',
  summary: 'Abrupt Elevation Changes: each intermediate level costs 2 MF/4 MP up, 1 MF/2 MP down; +1 to a Bog Check made so.',
  install(r) {
    r.contribute({
      id: 'asl.abrupt.mf',
      query: 'move.cost',
      ref: 'ASLRB B10.51',
      layer: Layer.Base + 60,
      label: ({ from, to }, env) => {
        const c = abruptChange(env, from, to);
        return `+${abruptExtra(c, false)} MF Abrupt Elevation Change, ${Math.abs(c) - 1} intermediate level${Math.abs(c) > 2 ? 's' : ''} ${c > 0 ? 'up' : 'down'} (B10.51)`;
      },
      when: ({ unit, from, to, loc }, env) => (!loc || hexOfLoc(loc) === to) && abruptChange(env, from, to) !== 0 && !!env.state.pieces[unit] && isPersonnelDef(defOf(env, env.state.pieces[unit]!)),
      apply: (v, { from, to }, env) => v + abruptExtra(abruptChange(env, from, to), false),
    });
    r.contribute({
      id: 'asl.abrupt.mp',
      query: 'vehicle.stepEntryCost',
      ref: 'ASLRB B10.51, D2 Vehicle Terrain Chart',
      when: ({ ms, to }, env) => abruptChange(env, ms.hex ?? null, to) !== 0,
      apply: (v, { ms, to }, env) => v + abruptExtra(abruptChange(env, ms.hex ?? null, to), true),
    });
    r.contribute({
      id: 'asl.abrupt.bog',
      query: 'vehicle.bogDrm',
      ref: 'ASLRB D8.21',
      label: '+1 making an Abrupt Elevation Change',
      when: ({ hex, crossing }, env) => {
        if (crossing) return false;
        const ms = moveState(env);
        return !!ms?.vehicle && ms.hex === hex && abruptChange(env, ms.from ?? null, hex) !== 0;
      },
      apply: (v) => v + 1,
    });
  },
};
