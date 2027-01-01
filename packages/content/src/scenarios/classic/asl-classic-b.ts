import type { ScenarioDef, ScenarioForce, VictoryCondition } from '@asl/rules';
import { buildingHexesOf } from '../areas';
import { EC_MODERATE, NO_WIND, heroBalance, sewerBalance } from './asl-classic-a';

/*
 * ASL Scenario B, The Tractor Works (Stalingrad, 6 October 1942). Board 1 upright, hexrows O-GG only. Sequential set up:
 * the 308th first in building X3, then the Germans, then the 295th; a die roll decides who moves first.
 */

/** Every hex of the hexes the card names, as one area ("set up in buildings P8, P5, Q4, and R1"). */
const inBuildings = (description: string, hexes: string[]) => ({ kind: 'area' as const, description, hexes: [...new Set(hexes.flatMap((h) => buildingHexesOf('1', `1${h}`)))] });

/** The nine hexes of building X3 (W4, W5, X2-X5, Y3-Y5), a Factory by SSR (B23.74). */
export const B_X3_HEXES = buildingHexesOf('1', '1X3');

/** The forces of B (C SSR 2 sets them up as in B); `setupStage` gives the card's sequential set up. */
export const B_RU_308: ScenarioForce = {
  id: 'b-ru-308',
  group: 'Elements of the 308th Rifle Division',
  side: 'ru',
  units: [
    { def: 'ru.447', count: 1, withSw: ['ru.HMG'] },
    { def: 'ru.447', count: 2, withSw: ['ru.MMG'] },
    { def: 'ru.447', count: 3, withSw: ['ru.LMG'] },
    { def: 'ru.447', count: 6 },
    { def: 'ru.L92', count: 1 },
  ],
  concealment: 18,
  setup: inBuildings('set up first in building X3', ['X3']),
};
export const B_GE_FORCES: ScenarioForce[] = [
  {
    id: 'b-ge-engineers',
    group: 'Company A, Assault Engineer Battalion 50',
    side: 'ge',
    units: [
      { def: 'ge.838', count: 2, withSw: ['ge.FT', 'ge.DC'] },
      { def: 'ge.838', count: 2, withSw: ['ge.LMG', 'ge.DC'] },
      { def: 'ge.838', count: 2 },
      { def: 'ge.L103', count: 1 },
    ],
    setup: inBuildings('set up in buildings AA4, CC3, and/or Y8', ['AA4', 'CC3', 'Y8']),
  },
  {
    id: 'b-ge-stahler',
    group: 'Kampfgruppe Stahler',
    side: 'ge',
    units: [
      { def: 'ge.467', count: 2, withSw: ['ge.MMG'] },
      { def: 'ge.467', count: 2, withSw: ['ge.LMG'] },
      { def: 'ge.467', count: 3 },
      { def: 'ge.L92', count: 1 },
      { def: 'ge.L81', count: 1 },
    ],
    concealment: 12,
    setup: inBuildings('set up in buildings U3, T4, R7, and/or T7', ['U3', 'T4', 'R7', 'T7']),
  },
  {
    id: 'b-ge-tienham',
    group: 'Kampfgruppe Tienham',
    side: 'ge',
    units: [
      { def: 'ge.467', count: 1, withSw: ['ge.HMG'] },
      { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
      { def: 'ge.467', count: 4 },
      { def: 'ge.L102', count: 1 },
      { def: 'ge.L91', count: 1 },
      { def: 'ge.L80', count: 1 },
    ],
    setup: inBuildings('set up in buildings Y8, CC7, and/or AA4', ['Y8', 'CC7', 'AA4']),
  },
];
export const B_RU_295: ScenarioForce = {
  id: 'b-ru-295',
  group: 'Elements of the 295th Rifle Division',
  side: 'ru',
  units: [
    { def: 'ru.527', count: 4, withSw: ['ru.LMG'] },
    { def: 'ru.527', count: 22 },
    { def: 'ru.L91', count: 1 },
    { def: 'ru.L80', count: 2 },
  ],
  setup: inBuildings('set up last in buildings P8, P5, Q4, and R1', ['P8', 'P5', 'Q4', 'R1']),
};

export const B_VICTORY_TEXT =
  'At game end, the player with undisputed control of at least six hexes of building 1X3 wins. A hex containing a Melee is controlled by neither player. If only one player has an unbroken unit in the building at game end, that player is the winner. Any other result is a draw.';

/** Each side's two ways to win; both sides meeting one, or neither, is a draw (`victoryTies`, no side without a condition). */
const sideWins = (side: string): VictoryCondition => ({
  kind: 'any',
  side,
  of: [
    { kind: 'controlHexes', side, hexes: B_X3_HEXES, atLeast: 6, meleeNeutral: true, hexesLabel: 'hexes of building 1X3' },
    { kind: 'noGoodOrderEnemyIn', side, hexes: B_X3_HEXES, buildings: true, unbroken: true, ownPresent: true, hexesLabel: 'building 1X3' },
  ],
});
export const B_VICTORY: VictoryCondition[] = [sideWins('ru'), sideWins('ge')];

/** B SSR 2 and 3 (C SSR 3 and 4): Fanatic in X3 (A10.8), X3 a Factory (B23.74). */
export const B_FANATIC_TEXT = 'Each non-prisoner Russian unit is Fanatic (A10.8) while in building X3.';
export const B_FACTORY_TEXT = 'Building X3 is a Factory (B23.74).';
export const B_SSR: ScenarioDef['ssr'] = [
  { module: 'fanatic', params: { side: 'ru', hexes: B_X3_HEXES }, text: B_FANATIC_TEXT },
  { module: 'factory', params: { buildings: ['1X3'] }, text: B_FACTORY_TEXT },
];

export const ASL_CLASSIC_B: ScenarioDef = {
  id: 'asl-classic-b',
  ruleset: 'full-asl',
  service: { theatre: 'eastern-front', battle: 'stalingrad' },
  product: 'asl-classic',
  number: 'B',
  title: 'B The Tractor Works',
  place: 'Stalingrad, Russia',
  date: '6 October 1942',
  history:
    'While pushing into the industrial area of the city, advancing elements of the 389th Infantry Division isolated a contingent of the 308th Rifle Division in the crucial Dzerhezinsky Tractor Works. The German command decided to crush this island of resistance and to help, brought up a crack team of assault engineers. However, the Russians had noted a critical weakness in the ring around the Tractor Works and had decided to launch a major counterattack to relieve their garrison there.',
  victoryText: B_VICTORY_TEXT,
  photo: { src: 'scenarios/asl-classic-b.jpg' },
  notes: ['(Only hexrows O-GG are playable)'],
  boards: [{ board: '1', position: '0,0', columns: ['O', 'GG'] }],
  turns: 8,
  halfFinalTurn: false,
  month: 10,
  ec: 'moderate',
  weather: NO_WIND,
  // "Roll Die to Determine Who Moves First": the match's creation rolls it.
  firstSide: 'ru',
  firstSideRoll: true,
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 6, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 4, san: 6 },
  ],
  forces: [
    { ...B_RU_308, setupStage: 1 },
    ...B_GE_FORCES.map((f) => ({ ...f, setupStage: 2 })),
    { ...B_RU_295, setupStage: 3 },
  ],
  victory: B_VICTORY,
  victoryTies: 'draw',
  ssr: [{ module: 'weather-rule', text: EC_MODERATE }, ...B_SSR],
  balance: [sewerBalance('Allow Sewer Movement by the Russians.'), heroBalance(B_GE_FORCES.map((f) => f.id!))],
};
