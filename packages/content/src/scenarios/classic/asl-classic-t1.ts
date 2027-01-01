import type { ScenarioDef } from '@asl/rules';
import { boardHexes } from '../../maps';
import { lineSplit } from '../areas';
import { EC_MODERATE, NO_WIND } from './asl-classic-a';

/*
 * ASL Scenario T1, Gavin Take (Chef-du-Pont, France, 6 June 1944). Board 3 upright. The Germans set up in the buildings
 * inside the loop of road N4-U3-Q8; the two American forces enter on Turn 1 and must exit off Q10.
 */

/** The road from N4 to U3, on to Q8 and back to N4, hex by hex along its road hexsides. */
export const T1_ROAD = ['3N4', '3O4', '3P3', '3Q3', '3R2', '3S2', '3T2', '3U3', '3U4', '3U5', '3T5', '3S6', '3S7', '3R7', '3Q8', '3P7', '3O7', '3N6', '3N5'];
const INSIDE = lineSplit([{ board: '3', x: 0, y: 0 }], T1_ROAD, '3R4').north;
/** The building hexes within the area the road bounds (O5, P4, P6, Q7, R3, S3, R5, R6, S5, T3, T4). */
export const T1_GE_HEXES = INSIDE.filter((h) => !!boardHexes('3')[h]?.buildingId);

export const ASL_CLASSIC_T1: ScenarioDef = {
  id: 'asl-classic-t1',
  ruleset: 'full-asl',
  service: { theatre: 'nw-europe', campaign: 'normandy' },
  product: 'asl-classic',
  number: 'T1',
  title: 'T1 Gavin Take',
  designer: 'Joe Suchar, John Mishcon',
  place: 'Chef-du-Pont, France',
  date: '6 June 1944',
  history:
    'One of the responsibilities of the Airborne troops was the seizure of several key bridges following the D-Day drop. One of these bridges was at Chef-du-Pont. Gavin organized a pickup force to take care of this bridge himself. With elements of the 507th split into two groups, he marched on Chef-du-Pont by closely parallel but different routes.',
  aftermath:
    'After sizing up the situation Gavin attacked. The combined forces flushed the Germans from the hamlet at the approaches to the bridge, but instead of giving up the Germans fell back onto the causeway with their machine guns. With the open ground denied by this heavy firepower the paratroopers were denied the bridge.',
  victoryText:
    'The Americans win at game end if they have exited ≥ one squad-equivalent and ≥ one Leader from Q10. For every German HS-equivalent that exits via Q10, increase the American exit requirement by one HS.',
  photo: { src: 'scenarios/asl-classic-t1.jpg' },
  boards: [{ board: '3', position: '0,0' }],
  turns: 6,
  halfFinalTurn: false,
  month: 6,
  ec: 'moderate',
  weather: NO_WIND,
  firstSide: 'am',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 4, san: 0, setupFirst: true },
    { side: 'am', name: 'American', nationality: 'am', elr: 5, san: 0 },
  ],
  forces: [
    {
      id: 'ge',
      group: 'Outpost of Grenadier Regiment 1057, 91st Air Landing Division',
      side: 'ge',
      units: [
        { def: 'ge.467', count: 2, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 2, withSw: ['ge.LMG'] },
        { def: 'ge.447', count: 1, withSw: ['ge.LMG'] },
        { def: 'ge.447', count: 2 },
        { def: 'ge.L91', count: 1 },
        { def: 'ge.L81', count: 1 },
        { def: 'ge.L80', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up in any buildings within the area bounded by the 3N4–U3–Q8 road', hexes: T1_GE_HEXES },
    },
    {
      id: 'am-gavin',
      group: 'Elements of 507th Parachute Regiment, 82nd Airborne Division — Gavin-Maloney Force',
      side: 'am',
      units: [
        { def: 'am.747', count: 6 },
        { def: 'am.L103', count: 1 },
        { def: 'am.L80', count: 1 },
      ],
      setup: { kind: 'enter', turn: 1, edge: 'N', hexes: ['3Y1'], description: 'enters on Turn 1 on hex 3Y1' },
    },
    {
      id: 'am-ostberg',
      group: 'Elements of 507th Parachute Regiment, 82nd Airborne Division — Ostberg Force',
      side: 'am',
      units: [
        { def: 'am.747', count: 4 },
        { def: 'am.L102', count: 1 },
      ],
      setup: { kind: 'enter', turn: 1, edge: 'N', hexes: ['3I1'], description: 'enters on Turn 1 on hex 3I1' },
    },
  ],
  exits: [
    { side: 'am', hexes: ['3Q10'] },
    { side: 'ge', hexes: ['3Q10'] },
  ],
  victory: [{ kind: 'exitForce', side: 'am', hsEquivalents: 2, smc: 1, perEnemyHsExit: 1, from: ['3Q10'] }],
  ssr: [
    { module: 'weather-rule', text: EC_MODERATE },
    { module: 'fires', params: { rubble: [{ hex: '3M2', kind: 'stone', from: 0 }] }, text: 'Prior to play, place a stone rubble counter at ground level in hex M2. Falling rubble (B24.12) is NA.' },
    { module: 'falling-rubble-na', part: true },
    { module: 'bore-sighting-na', text: 'Bore Sighting is NA.' },
  ],
  balance: [
    { side: 'ge', text: 'Add one German 4-4-7 to the German OB.', changes: [{ op: 'addUnits', force: 'ge', def: 'ge.447', count: 1 }] },
    { side: 'am', text: 'In the American OB, replace the 8-0 with an 8-1.', changes: [{ op: 'swapUnits', force: 'am-gavin', from: 'am.L80', to: 'am.L81', count: 1 }] },
  ],
};
