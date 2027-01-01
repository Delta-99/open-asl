import type { ScenarioDef } from '@asl/rules';
import { buildingAt, lineSplit } from '../areas';
import { EC_MODERATE, NO_WIND } from './asl-classic-a';

/*
 * ASL Scenario T4, Shklov's Labors Lost (Shklov, Russia, 11 July 1941). Board 1 upright. The line L0-L5-J6-J8-I9-I10 runs
 * hex to hex (L5 to J6 through K6); its own hexes are on neither side of it.
 */

export const T4_LINE = ['1L0', '1L1', '1L2', '1L3', '1L4', '1L5', '1K6', '1J6', '1J7', '1J8', '1I9', '1I10'];
const SPLIT = lineSplit([{ board: '1', x: 0, y: 0 }], T4_LINE, '1P5');
/** East of the line (the Russians), and west of it (the Germans). */
export const T4_EAST = SPLIT.north;
export const T4_WEST = SPLIT.south;
export const T4_VC_BUILDINGS = ['1N5', '1M7', '1P3', '1P5', '1P7'].map((h) => buildingAt('1', h));

export const ASL_CLASSIC_T4: ScenarioDef = {
  id: 'asl-classic-t4',
  ruleset: 'full-asl',
  service: { theatre: 'eastern-front' },
  product: 'asl-classic',
  number: 'T4',
  title: 'T4 Shklov’s Labors Lost',
  place: 'Shklov, Russia',
  date: '11 July 1941',
  history:
    'In the town of Shklov, the German advance was frustrated by the determined defense of a handful of young Soviets. Skillfully using every advantage, the young officer cadets, known as “Stalin Scholars”, were able to beat back the advance of the regular German forces. In order to break the deadlock the Germans ordered the crack Infantry Regiment “Grossdeutschland” to clear the town.',
  aftermath:
    'The young cadets had defended in depth and so were able to destroy several assault guns that had attempted to cut off their retreat. Unfortunately, this left their front line so weak that the Germans were able to capture the central buildings of the town. Desperate fighting occured in and around the buildings but the superior German firepower prevailed. Final Soviet attampts to rescue their comrades and teachers trapped in the town square were beat back by well-aimed machinegun fire. The remnants of the Stalin Scholar unit pulled back into the woods closely pursued by the Grossdeutchland troops, leaving behind dozens of the finest young men of both nations.',
  victoryText: 'The Germans win at game end if they Control buildings N5, M7, P3, P5, and P7.',
  photo: { src: 'scenarios/asl-classic-t4.jpg' },
  boards: [{ board: '1', position: '0,0' }],
  turns: 6,
  halfFinalTurn: false,
  month: 7,
  ec: 'moderate',
  weather: NO_WIND,
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 4, san: 4, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 4, san: 2 },
  ],
  forces: [
    {
      id: 'ru',
      group: '“Stalin Scholars” Officer Cadet Unit',
      side: 'ru',
      units: [
        { def: 'ru.458', count: 1, withSw: ['ru.HMG'] },
        { def: 'ru.458', count: 1, withSw: ['ru.MMG'] },
        { def: 'ru.458', count: 1, withSw: ['ru.LMG'] },
        { def: 'ru.458', count: 1, withSw: ['ru.ATR'] },
        { def: 'ru.458', count: 3 },
        { def: 'ru.248h', count: 1 },
        // The 10-0 is a Commissar (ASLRB A25.22).
        { def: 'ru.L100c', count: 1 },
        { def: 'ru.L103', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up east of the line formed by hexes L0–L5–J6–J8–I9–I10', hexes: T4_EAST },
    },
    {
      id: 'ge',
      group: 'Elements of Infantry Regiment Grossdeutschland',
      side: 'ge',
      units: [
        { def: 'ge.468', count: 2, withSw: ['ge.MMG'] },
        { def: 'ge.468', count: 4, withSw: ['ge.LMG'] },
        { def: 'ge.468', count: 3 },
        { def: 'ge.L103', count: 1 },
        { def: 'ge.L92', count: 1 },
        { def: 'ge.L81', count: 1 },
        { def: 'ge.stgiiib', count: 2 },
      ],
      armorLeaders: ['ge.al91', 'ge.al81'],
      setup: { kind: 'area', description: 'set up west of the line formed by hexes L0–L5–J6–J8–I9–I10', hexes: T4_WEST },
    },
  ],
  victory: [{ kind: 'controlBuildings', side: 'ge', buildings: T4_VC_BUILDINGS, atLeast: 5, buildingsLabel: 'buildings N5, M7, P3, P5, and P7' }],
  ssr: [{ module: 'weather-rule', text: EC_MODERATE }],
  balance: [
    {
      side: 'ru',
      text: 'Add one 4-5-8 and one Russian ATR to the Russian OB.',
      changes: [
        { op: 'addUnits', force: 'ru', def: 'ru.458', count: 1 },
        { op: 'addSw', force: 'ru', sw: 'ru.ATR', to: 'ru.458', count: 1 },
      ],
    },
    { side: 'ge', text: 'Increase the game length to 7 Game Turns.', changes: [{ op: 'setTurns', turns: 7, halfFinalTurn: false }] },
  ],
};
