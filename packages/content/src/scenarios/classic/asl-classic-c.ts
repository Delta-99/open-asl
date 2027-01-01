import type { ScenarioDef, ScenarioForce } from '@asl/rules';
import { A_GE_FORCES, A_RU_FORCES, A_VICTORY, EC_MODERATE, NO_WIND, heroBalance, sewerBalance } from './asl-classic-a';
import { B_GE_FORCES, B_RU_295, B_RU_308, B_SSR, B_VICTORY } from './asl-classic-b';

/*
 * ASL Scenario C, The Streets of Stalingrad: Scenarios A and B as one game on the whole of board 1 (upright). SSR 2: the
 * forces of A set up first, as in A (Germans, then Russians), then those of B in B's sequence (308th, Germans, 295th).
 * Victory is judged as A and as B, each a scenario of its own.
 */

const SOVIET_ARMOR: ScenarioForce = {
  id: 'c-ru-armor',
  group: 'Soviet Armor Support',
  side: 'ru',
  units: [
    { def: 'ru.T34M43', count: 1 },
    { def: 'ru.T34M41', count: 3 },
  ],
  setup: { kind: 'enter', turn: 2, edge: 'N', hexes: ['1I1'], description: 'enter on Turn 2 on hex I1' },
};

/** SSR 5: "German armor may delay entry one game turn and thereafter enter on any southern or eastern mapboard edge hex". */
const GERMAN_ARMOR: ScenarioForce = {
  id: 'c-ge-armor',
  group: 'German Armor Support',
  side: 'ge',
  units: [
    { def: 'ge.stgiiig', count: 3 },
    { def: 'ge.stgiiib', count: 2 },
  ],
  setup: { kind: 'enter', turn: 3, edge: 'S,E', hexes: ['1Y10', '1GG5', '1GG6'], description: 'enter on Turn 3 on hex Y10 and/or GG5-GG6', delayEntry: { turns: 1, edges: ['S', 'E'] } },
};

export const ASL_CLASSIC_C: ScenarioDef = {
  id: 'asl-classic-c',
  ruleset: 'full-asl',
  service: { theatre: 'eastern-front', battle: 'stalingrad' },
  product: 'asl-classic',
  number: 'C',
  title: 'C The Streets of Stalingrad',
  place: 'Stalingrad, Russia',
  date: '6 October 1942',
  history:
    'This scenario joins ASL Scenario A and ASL Scenario B together as one combined game. In addition to the normal two-player game, this scenario makes for an excellent team game for four players.',
  aftermath:
    'Both the German and Soviet attacks jumped off at about the same time, and the entire area erupted in bloody street fighting. Utilizing overwhelming numbers, the Soviets overran the strung out German defenders, but at so high a cost that by the time they reached the Tractor Works their reinforcement value was much abated. The German assault engineers, meanwhile, had done their work and another section of the factory was cleared, but they too had taken heavy casualties and their attack soon fizzled in the face of a die-hard group of Russians still hanging onto a corner of the Works. The overall result was that the Russians had recaptured a few city blocks, but were still being slowly eroded in the factory complex. Neither side, despite desperate efforts with mounting casualties, was able to achieve a decisive result that day. In essence, it was a draw—with both sides pouring fresh troops into those same few blocks where so many more men would die in the days ahead.',
  victoryText:
    'Victory is based upon satisfying the Victory Conditions of ASL Scenarios A and B. If each side fulfills one Victory Condition, the game is a draw. If a player fulfills one Victory Condition and draws the other, he wins. A decisive or “double” victory is achieved when a player fulfills both Victory Conditions.',
  photo: { src: 'scenarios/asl-classic-c.jpg' },
  boards: [{ board: '1', position: '0,0' }],
  turns: 7,
  halfFinalTurn: false,
  month: 10,
  ec: 'moderate',
  weather: NO_WIND,
  firstSide: 'ru',
  firstSideRoll: true,
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 4, san: 6, setupFirst: true },
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 6 },
  ],
  // Sequential Set Up: A's Germans, A's Russians, B's 308th, B's Germans, B's 295th.
  forces: [
    ...A_GE_FORCES.map((f) => ({ ...f, setupStage: 1 })),
    ...A_RU_FORCES.map((f) => ({ ...f, setupStage: 2 })),
    { ...B_RU_308, setupStage: 3 },
    ...B_GE_FORCES.map((f) => ({ ...f, setupStage: 4 })),
    { ...B_RU_295, setupStage: 5 },
    SOVIET_ARMOR,
    GERMAN_ARMOR,
  ],
  victory: [A_VICTORY, ...B_VICTORY],
  victoryParts: [
    { label: 'Scenario A', of: [0] },
    { label: 'Scenario B', of: [1, 2], ties: 'draw' },
  ],
  ssr: [
    { module: 'weather-rule', text: EC_MODERATE },
    {
      module: 'setup-rule',
      text: 'Use the exact Order of Battle and Set Up restrictions provided in ASL Scenarios A and B. Set up the forces of Scenario A prior to placing the units of Scenario B.',
    },
    ...B_SSR,
    { module: 'setup-rule', text: 'German armor may delay entry one game turn and thereafter enter on any southern or eastern mapboard edge hex.' },
    {
      module: 'draw-break',
      params: { loser: 'ru', unless: { kind: 'squadRatio', side: 'ru', ratio: 3, measure: 'squads' }, rule: 'SSR 6' },
      text: 'Prior to play, both players may agree that if the game is a draw by the standard victory conditions above, then the Russian loses unless he has a favorable 3:1 ratio of unbroken squads at the end of play.',
    },
  ],
  balance: [sewerBalance('Allow Sewer Movement by Russian units.'), heroBalance([...A_GE_FORCES, ...B_GE_FORCES].map((f) => f.id!))],
};
