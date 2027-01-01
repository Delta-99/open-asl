import type { ScenarioDef } from '@asl/rules';
import { NORTH_RIGHT, boardOf, cardMap } from './common';

/*
 * ASL Scenario F, The Paw of the Tiger (south of Leningrad, Russia, 12 January 1943). Boards 2, 4 and 5 from west to east:
 * 2 and 5 with their numbers bottom right (the card's north is their east), 4 the other way up (its number top left). The
 * card's west edge is board 2's row 1, its east edge board 5's row 10.
 */

const F_BOARDS: ScenarioDef['boards'] = [
  { board: '2', position: '0,0' },
  { board: '4', position: '0,1', rotation: 180 },
  { board: '5', position: '0,2' },
];
const F_MAP = cardMap(F_BOARDS, NORTH_RIGHT);

/** Every hex of board 2: the German setup area, and where a mobile German AFV keeps the one-AFV exit from counting. */
export const F_BOARD2 = [...F_MAP.hexes()].map((h) => h.id).filter((h) => boardOf(h) === '2').sort();
/** SSR 3: the three columns the Russians queue in, entering on 5I10/5Q10/5Y10. */
export const F_RU_ENTRY = ['5I10', '5Q10', '5Y10'];

export const ASL_CLASSIC_F: ScenarioDef = {
  id: 'asl-classic-f',
  ruleset: 'full-asl',
  service: { theatre: 'eastern-front' },
  product: 'asl-classic',
  number: 'F',
  title: 'F The Paw of the Tiger',
  place: 'South of Leningrad, Russia',
  date: '12 January 1943',
  history:
    'Throughout the winter of ‘42–‘43, the Soviets launched repeated attacks to relieve the siege of Leningrad. The hard-pressed Germans rebuffed one attack after another, but in so doing, their lines became progressively thinner. Finally, the Germans had to develop a trip wire defense of light local forces, backed by a “fire brigade” mobile force, which was quickly dispatched to the inevitable breakthrough sector. Such a fire brigade was 1st Company, schwere Panzer Battalion 502, with ace tanker Cpt. Hans Bolter, who was called upon to halt a major Russian armored incursion by a full battalion of the 122nd Tank Brigade.',
  aftermath:
    'The Tigers and their Pz III escort arrived just in time to bolster the feeble infantry positions. Though heavily outnumbered, the combination of Tiger superiority and Bolter’s superb gunnery carried the day, and the backbone of the Russian 122nd Tank Brigade was shattered.',
  victoryText:
    'The Russians win immediately by exiting ≥ one AFV with functioning MA off the west edge provided there are no mobile German AFV on board 2 during the Player Turn in which the Russian AFV exits or (regardless of the presence of mobile German AFV) by exiting ≥ seven AFV with functioning MA off the west edge.',
  photo: { src: 'scenarios/asl-classic-f.jpg' },
  boards: F_BOARDS,
  compass: NORTH_RIGHT,
  turns: 10,
  halfFinalTurn: false,
  month: 1,
  ec: 'snow',
  weather: { ground: 'snow', wind: { from: 'W', force: 'calm' } },
  firstSide: 'ru',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 0, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3 },
  ],
  forces: [
    {
      id: 'ru',
      group: 'Elements of 122nd Tank Brigade',
      side: 'ru',
      units: [
        { def: 'ru.T43', count: 6 },
        { def: 'ru.T34M43', count: 6 },
        { def: 'ru.T34M41', count: 6 },
      ],
      setup: { kind: 'enter', turn: 1, edge: 'E', hexes: F_RU_ENTRY, queue: {}, description: 'Enter on Turn 1 along the east edge on 5I10/5Q10/5Y10 (see SSR 3)' },
    },
    {
      id: 'ge',
      group: 'Elements of Co. 1, schwere Panzer Battalion 502',
      side: 'ge',
      units: [
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 2 },
        { def: 'ge.228c', count: 1, withSw: ['ge.AT37L'] },
        { def: 'ge.L92', count: 1, withSw: ['ge.Radio'] },
        { def: 'ge.L81', count: 1 },
        { def: 'ge.pzvie', count: 2 },
        { def: 'ge.pziiin', count: 2 },
      ],
      armorLeaders: ['ge.al91'],
      setup: { kind: 'area', description: 'Set up on board 2', hexes: F_BOARD2 },
    },
  ],
  victory: [
    { kind: 'exitAfv', side: 'ru', edge: 'W', atLeast: 1, immediate: true, noEnemyMobileAfvIn: F_BOARD2, boardLabel: 'board 2' },
    { kind: 'exitAfv', side: 'ru', edge: 'W', atLeast: 7, immediate: true },
  ],
  ssr: [
    { module: 'weather-rule', text: 'EC are Snow (E3.7), with Ground Snow (E3.72), and no wind at start. All units have Winter Camouflage (E3.712).' },
    { module: 'winter-camouflage', params: {}, part: true },
    {
      module: 'oba',
      params: { rule: 'SSR 2', batteries: [{ id: 'ge-150', side: 'ge', caliber: 150, smoke: true, radio: 'ge.Radio' }] },
      text: 'The Germans receive one module of 150+mm OBA (HE and Smoke).',
    },
    {
      module: 'setup-rule',
      text: 'Prior to German setup, the Russians must set up for entry from offmap along hexrows 5I/5Q/5Y in the order they will enter. All Russian units enter on Turn 1 on hexes 5I10/5Q10/5Y10 respectively.',
    },
    // The OB's three Foxholes (1S), set up with the Germans on board 2 (ASLRB B27.1).
    { module: 'fortifications', params: { side: 'ge', foxholes: 3, within: 'setup', rule: 'OB' }, part: true },
  ],
  balance: [
    {
      side: 'ge',
      text: 'In the Victory Conditions, increase the Russian AFV exit requirements from “one” and “seven” to “two” and “eight.”',
      changes: [
        { op: 'patchVictory', index: 0, params: { atLeast: 2 } },
        { op: 'patchVictory', index: 1, params: { atLeast: 8 } },
      ],
    },
    {
      side: 'ru',
      text: 'In the Victory Conditions, decrease the Russian AFV exit requirements from “one” and “seven” to “zero” and “six.”',
      changes: [
        { op: 'patchVictory', index: 0, params: { atLeast: 0 } },
        { op: 'patchVictory', index: 1, params: { atLeast: 6 } },
      ],
    },
  ],
};
