import type { ScenarioDef } from '@asl/rules';
import { hexesWhere } from '../areas';
import { EC_MODERATE, NO_WIND } from './asl-classic-a';
import { TURNED } from './common';

/*
 * ASL Scenario T3, Ranger Stronghold (Lattari Mountains, Italy, 14 September 1943). Board 2 turned 180° (its number top
 * right): the card's north is the board's hexrow-10 side. The Germans attack from hexrows W-FF into Hill 621.
 */

/** "hexes numbered ≤ 5 on/between hexrows H-P" (the half hexes numbered 0 included). */
export const T3_VC_HEXES = hexesWhere('2', { rows: ['H', 'P'], numbered: [0, 5] });

export const ASL_CLASSIC_T3: ScenarioDef = {
  id: 'asl-classic-t3',
  ruleset: 'full-asl',
  service: { theatre: 'mediterranean' },
  product: 'asl-classic',
  number: 'T3',
  title: 'T3 Ranger Stronghold',
  designer: 'Joe Suchar, John Mishcon',
  place: 'Lattari Mountains, NW of Salerno, Italy',
  date: '14 September 1943',
  history:
    'The First and Fourth Rangers, under the command of Bill Darby, landed at Maiori, west of Salerno on 9 September 1943. They then moved 10km inland to block the road to Naples. Once established in the hills, they became the major obstacle to German moves to retake Salerno from the west. Knowing that the Rangers lacked armor and heavy weapons, the XIV Panzer Corps was ordered to dislodge them.',
  aftermath:
    'The Germans attacked repeatedly, slowly driving the Rangers back. However, by 15 September, the Germans had lost more than 45 tanks without having cleared the area. Faced with growing supply problems and increasing Allied strength, the Germans withdrew on 22 September, allowing the Rangers to advance. German reports at the time spoke highly of the combat prowess of the Ranger Division, unaware that there were never more than three Ranger battalions involved!',
  victoryText: 'The Germans win at game end if there are no unbroken American units in hexes numbered ≤ 5 on/between hexrows H–P.',
  photo: { src: 'scenarios/asl-classic-t3.jpg' },
  boards: [{ board: '2', position: '0,0' }],
  compass: TURNED,
  turns: 6,
  halfFinalTurn: false,
  month: 9,
  ec: 'moderate',
  weather: NO_WIND,
  firstSide: 'ge',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 2, setupFirst: true },
    { side: 'am', name: 'American', nationality: 'am', elr: 5, san: 4 },
  ],
  forces: [
    {
      id: 'ge',
      group: 'Kampfgruppe of the 16th Panzer Division',
      side: 'ge',
      units: [
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 5, withSw: ['ge.LMG'] },
        { def: 'ge.447', count: 6 },
        { def: 'ge.L92', count: 1 },
        { def: 'ge.L81', count: 1 },
        { def: 'ge.L80', count: 1 },
        { def: 'ge.L70', count: 1 },
        { def: 'ge.pzivf2', count: 2 },
      ],
      setup: { kind: 'area', description: 'set up on/between hexrows W–FF', hexes: hexesWhere('2', { rows: ['W', 'FF'] }) },
    },
    {
      id: 'am',
      group: 'Elements of the First Ranger Battalion',
      side: 'am',
      units: [
        { def: 'am.747', count: 2, withSw: ['am.MMG', 'am.BAZ43'] },
        { def: 'am.747', count: 2, withSw: ['am.BAZ43'] },
        { def: 'am.747', count: 1 },
        { def: 'am.337h', count: 1 },
        { def: 'am.L102', count: 1 },
        { def: 'am.L80', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on/between hexrows B–U', hexes: hexesWhere('2', { rows: ['B', 'U'] }) },
    },
  ],
  victory: [{ kind: 'noGoodOrderEnemyIn', side: 'ge', hexes: T3_VC_HEXES, unbroken: true, hexesLabel: 'hexes numbered ≤ 5 on/between hexrows H–P' }],
  ssr: [{ module: 'weather-rule', text: EC_MODERATE }],
  balance: [
    { side: 'ge', text: 'Increase game length to 8 Game Turns.', changes: [{ op: 'setTurns', turns: 8, halfFinalTurn: false }] },
    { side: 'am', text: 'In the German OB, replace the 9-2 with a 9-1.', changes: [{ op: 'swapUnits', force: 'ge', from: 'ge.L92', to: 'ge.L91', count: 1 }] },
  ],
};
