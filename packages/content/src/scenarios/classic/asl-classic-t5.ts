import type { ScenarioDef, ScenarioForce } from '@asl/rules';
import { multiHexBuildingsWhere } from '../areas';
import { TURNED, cardMap } from './common';

/*
 * ASL Scenario T5, The Pouppeville Exit (Pouppeville, France, 6 June 1944). Board 3 north of board 5, both turned (their
 * numbers top right): in the boards' own frame board 5 lies above board 3, and the card's north is their south. The Germans set up in the hexes the card names; the Americans on or adjacent to 5CC8, 5BB8 and 3BB6.
 */

// SSR 2's Marsh is drawn over the hills (and the building in I10, and hill 547's 3D3-C4 cliff) by the scenario overlay t5-marsh.
const T5_BOARDS: ScenarioDef['boards'] = [
  { board: '3', position: '0,1', art: { overlays: ['t5-marsh'] } },
  { board: '5', position: '0,0' },
];
const T5_MAP = cardMap(T5_BOARDS, TURNED);

/** "On/adjacent-to hexes 5CC8, 5BB8, and/or 3BB6". */
export const T5_US_SETUP = [...new Set(['5CC8', '5BB8', '3BB6'].flatMap((h) => [h, ...T5_MAP.neighbors(h)]))].sort();
/** "The three multi-hex stone buildings on Board 3". */
export const T5_STONE_BUILDINGS = multiHexBuildingsWhere('3', { terrain: 'building-stone' });
/** SSR 2: a hex of each of hills 534 and 547 (every hex joined to it at a level above the ground goes flat). */
export const T5_HILLS = ['3I8', '3F3'];

const GE_GROUP = 'Elements of Battalion III, Infanterie Regiment 1058';
const at = (hex: string, units: ScenarioForce['units'], level?: number): ScenarioForce => ({
  id: `ge-${hex.toLowerCase()}`,
  group: GE_GROUP,
  side: 'ge',
  units,
  setup: { kind: 'hexes', hexes: [`3${hex}`], description: `Set up in 3${hex}${level ? ' (2nd Level)' : ''}`, ...(level ? { level } : {}) },
});

export const T5_GE_FORCES: ScenarioForce[] = [
  at('U2', [{ def: 'ge.228c', count: 1, withSw: ['ge.AA37L8'] }]),
  at('N7', [{ def: 'ge.228c', count: 1, withSw: ['ge.AA37L8'] }]),
  at('M7', [{ def: 'ge.447', count: 1, withSw: ['ge.LMG'] }]),
  at('T1', [{ def: 'ge.447', count: 1, withSw: ['ge.LMG'] }]),
  at('M3', [{ def: 'ge.kfz12', count: 1 }]),
  at('M2', [{ def: 'ge.447', count: 1, withSw: ['ge.MMG'] }, { def: 'ge.L91', count: 1 }], 2),
  at('R3', [{ def: 'ge.436', count: 1 }, { def: 'ge.L61', count: 1 }]),
  at('R5', [{ def: 'ge.436', count: 1 }, { def: 'ge.L80', count: 1 }]),
  at('R6', [{ def: 'ge.436', count: 1 }]),
  at('S3', [{ def: 'ge.436', count: 1 }]),
];

export const ASL_CLASSIC_T5: ScenarioDef = {
  id: 'asl-classic-t5',
  ruleset: 'full-asl',
  service: { theatre: 'nw-europe', campaign: 'normandy' },
  product: 'asl-classic',
  number: 'T5',
  title: 'T5 The Pouppeville Exit',
  place: 'Pouppeville, France',
  date: '6 June 1944',
  history:
    'With the invasion at Normandy underway, the first Allied troops to see fighting were the men of the airborne divisions. Most of these early encounters for the 101st Airborne Division occurred at the many German strongpoints and scattered villages located behind the invasion beaches. In helping to secure the southern beach exits for the troops on Utah Beach, a small combat group from the 3rd Battalion of the 501st Regiment set out to clear the village of Pouppeville at beach Exit #1. By 0800, Colonel Ewell and his men had reached the village and begun their attack.',
  aftermath:
    'With numerically inferior troops, the American paratroopers fought their way through the village in heavy house-to-house fighting. But with the garrison losing contact with their battalion headquarters in St. Come-du-Mont, German resistance soon faltered and the local commander surrendered. Later that day, first contact between seaborne and airborne troops was made at the village of Pouppeville between Colonel Ewell’s men and the 2nd Battalion, 8th Infantry Regiment of the U.S. 4th Infantry Division.',
  victoryText:
    'Provided that neither German Gun is functioning and possessed by a Good Order 2-2-8, the Americans win at the end of any Player Turn if they Control ≥ two of the three multi-hex stone buildings on Board 3.',
  photo: { src: 'scenarios/asl-classic-t5.jpg' },
  boards: T5_BOARDS,
  compass: TURNED,
  turns: 8,
  halfFinalTurn: false,
  month: 6,
  ec: 'moist',
  weather: { wind: { from: 'W', force: 'calm' } },
  firstSide: 'am',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 2, san: 2, setupFirst: true },
    { side: 'am', name: 'American', nationality: 'am', elr: 5, san: 2 },
  ],
  forces: [
    ...T5_GE_FORCES,
    {
      id: 'am',
      group: 'Elements of the 3rd Battalion, 501st Parachute Regiment',
      side: 'am',
      units: [
        { def: 'am.747', count: 1, withSw: ['am.MMG'] },
        { def: 'am.747', count: 1, withSw: ['am.BAZ44'] },
        { def: 'am.747', count: 1, withSw: ['am.DC'] },
        { def: 'am.747', count: 3 },
        { def: 'am.L102', count: 1 },
        { def: 'am.L91', count: 1 },
        { def: 'am.L80', count: 1 },
      ],
      setup: { kind: 'area', description: 'Set up on/adjacent-to hexes 5CC8, 5BB8, and/or 3BB6', hexes: T5_US_SETUP },
    },
  ],
  victory: [
    {
      kind: 'all',
      side: 'am',
      atEndOfPlayerTurn: true,
      of: [
        { kind: 'gunsSilenced', side: 'am', of: 'ge', defs: ['ge.AA37L8'] },
        { kind: 'controlBuildings', side: 'am', buildings: T5_STONE_BUILDINGS, atLeast: 2, buildingsLabel: 'multi-hex stone buildings on Board 3' },
      ],
    },
  ],
  ssr: [
    { module: 'weather-rule', text: 'EC are Moist, with no wind at start.' },
    {
      module: 'flat-hills',
      params: { hexes: T5_HILLS, terrain: 'marsh' },
      text: 'All hexes of hills 534 and 547 are ground-level Marsh (B16.); the building in hex 3I10 does not exist. Kindling is NA.',
    },
    { module: 'no-building', params: { hexes: ['3I10'] }, part: true },
    { module: 'kindling-na', part: true },
    { module: 'no-movement-guns', params: { defs: ['ge.AA37L8'] }, text: 'The German 37L AA guns may not be moved from their initial Locations, but they may change CA.' },
    { module: 'stealthy', params: { side: 'am', rule: 'SSR 4' }, text: 'All American units are Stealthy; all German units are Lax.' },
    { module: 'lax', params: { side: 'ge', rule: 'SSR 4' }, part: true },
  ],
  balance: [
    { side: 'ge', text: 'In the German OB, replace each German 4-3-6 with a German 4-4-7.', changes: T5_GE_FORCES.filter((f) => f.units.some((u) => u.def === 'ge.436')).map((f) => ({ op: 'swapUnits' as const, force: f.id!, from: 'ge.436', to: 'ge.447', count: 1 })) },
    { side: 'am', text: 'Add one Hero to the American OB.', changes: [{ op: 'addUnits', force: 'am', def: 'am.hero', count: 1 }] },
  ],
};
