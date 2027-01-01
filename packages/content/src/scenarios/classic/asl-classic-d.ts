import type { ScenarioDef } from '@asl/rules';
import { hexesWhere } from '../areas';
import { EC_MODERATE, NO_WIND } from './asl-classic-a';
import { cardMap } from './common';

/*
 * ASL Scenario D, The Hedgehog of Piepsk (Piepsk, Russia, 14 November 1941). Three boards stacked north to south: 4 turned
 * 180° (its number top right), 3 upright, 2 turned 180°. The card's north is the boards' map north, so its east edge is
 * board 3's hexrow GG and the hexrow A of boards 4 and 2.
 */

const BOARDS: ScenarioDef['boards'] = [
  { board: '4', position: '0,0', rotation: 180 },
  { board: '3', position: '0,1' },
  { board: '2', position: '0,2', rotation: 180 },
];

const MAP = cardMap(BOARDS);
const EAST_EDGE = MAP.edge('E');
const ALL_HEXES = [...MAP.hexes()].map((h) => h.id);

/** The hexes ≥ 11 hexes from the east edge, where the German units may set up using HIP (in Concealment Terrain). */
export const D_HIP_HEXES = ALL_HEXES.filter((h) => Math.min(...EAST_EDGE.map((e) => MAP.distance(h, e))) >= 11);

/** Every stone building hex of board 3 (M2, N1, N2, O5, R3, S3, R5, R6, T4). */
export const D_STONE_HEXES = hexesWhere('3', { terrain: 'building-stone' });

export const ASL_CLASSIC_D: ScenarioDef = {
  id: 'asl-classic-d',
  ruleset: 'full-asl',
  service: { theatre: 'eastern-front' },
  product: 'asl-classic',
  number: 'D',
  title: 'D The Hedgehog of Piepsk',
  place: 'Piepsk, Russia',
  date: '14 November 1941',
  history:
    'Despite a heavy beating, the Soviet Army was still holding the field and, in some areas, giving better than they got. However, the German ranks were thinning out as their manpower resources were called upon time and again to fight just one more battle. Very often, an entire section of the line would be held by occupying the main village in a region with remnants of a battle-weary company. With winter approaching, possession of these small towns became crucial, as they were often the only shelter for miles around. Piepsk was one such village garrisoned by Company A of the 3rd Battalion, 72nd Infantry Regiment. Knowing the German defenses were sparse, remnants of the Russian 169th Rifle Regiment were set to attack and overwhelm the hard-pressed defenders at dawn.',
  aftermath:
    'The Russians, despite overwhelming numbers, were unable to gain surprise and the first Russian attack was cut down by accurate long-range machine gun fire. Rather than regroup, the Russians committed troops piecemeal throughout the day against the village. The Russians were able to eventually gain a small foothold in the town, but were totally at a loss to support it. After taking nearly 70% casualties, they lost heart and faded back into the surrounding countryside.',
  victoryText: 'The Russians wins at game end if they Control all stone building locations on board 3.',
  photo: { src: 'scenarios/asl-classic-d.jpg' },
  boards: BOARDS,
  turns: 10,
  halfFinalTurn: false,
  month: 11,
  ec: 'moderate',
  weather: NO_WIND,
  firstSide: 'ru',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 4, san: 4, setupFirst: true },
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 2, san: 2 },
  ],
  notes: [
    'Engine note: the German setup instruction names no area, so the Germans may set up anywhere on the three boards; the units placed in Concealment Terrain ≥ 11 hexes from the east edge set up using HIP (A12.3), the others in the open.',
  ],
  forces: [
    {
      id: 'ge',
      group: 'Elements of Company A, 3rd Battalion, 72nd Infantry Regiment',
      side: 'ge',
      units: [
        { def: 'ge.467', count: 1, withSw: ['ge.HMG'] },
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 3, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 2 },
        { def: 'ge.L91', count: 1, withSw: ['ge.Radio'] },
        { def: 'ge.L91', count: 1 },
        { def: 'ge.L81', count: 1 },
        { def: 'ge.L80', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up using HIP if in Concealment Terrain ≥ 11 hexes from the east edge', hexes: ALL_HEXES },
    },
    {
      id: 'ru',
      group: 'Elements of 169th Rifle Regiment',
      side: 'ru',
      units: [
        { def: 'ru.447', count: 1, withSw: ['ru.MMG'] },
        { def: 'ru.447', count: 3, withSw: ['ru.LMG'] },
        { def: 'ru.447', count: 12 },
        { def: 'ru.426', count: 16 },
        { def: 'ru.L91', count: 1 },
        { def: 'ru.L80', count: 2 },
      ],
      setup: { kind: 'enter', turn: 1, edge: 'E', description: 'enter on Turn 1 along the east edge' },
    },
  ],
  victory: [{ kind: 'controlHexes', side: 'ru', hexes: D_STONE_HEXES, atLeast: D_STONE_HEXES.length, allLocations: true, hexesLabel: 'stone building hexes on board 3' }],
  ssr: [
    { module: 'weather-rule', text: EC_MODERATE },
    {
      module: 'oba',
      params: { rule: 'SSR 2', batteries: [{ id: 'ge-80', side: 'ge', caliber: 80, battalionMortar: true, ammo: 'scarce', smoke: true, radio: 'ge.Radio' }] },
      text: 'The Germans receive one module of 80+mm battalion mortar OBA (HE and Smoke) with Scarce Ammunition (C1.211).',
    },
    { module: 'hidden-units', params: { side: 'ge', forces: ['ge'], inConcealmentTerrain: true, hexes: D_HIP_HEXES, rule: 'German setup' }, part: true },
  ],
  balance: [
    { side: 'ge', text: 'Replace one 9-1 leader with a 9-2 leader.', changes: [{ op: 'swapUnits', force: 'ge', from: 'ge.L91', to: 'ge.L92', count: 1 }] },
    { side: 'ru', text: 'Replace eight 4-2-6 squads with eight 4-4-7 squads.', changes: [{ op: 'swapUnits', force: 'ru', from: 'ru.426', to: 'ru.447', count: 8 }] },
  ],
};
