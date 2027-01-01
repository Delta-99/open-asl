import type { ScenarioDef } from '@asl/rules';
import { EC_MODERATE, NO_WIND } from './asl-classic-a';

/*
 * ASL Scenario T2, The Puma Prowls (Lepel, Russia, 28 June 1944). Board 22 north of board 4, both upright. The Russians enter
 * at 22GG1, the north-east corner, and exit west through 22A6/4A6; the Germans enter at 4A10, the south-west corner, and
 * exit east through 22GG6/4GG6.
 */

export const T2_RU_EXITS = ['22A6', '4A6'];
export const T2_GE_EXITS = ['22GG6', '4GG6'];

export const ASL_CLASSIC_T2: ScenarioDef = {
  id: 'asl-classic-t2',
  ruleset: 'full-asl',
  service: { theatre: 'eastern-front' },
  product: 'asl-classic',
  number: 'T2',
  title: 'T2 The Puma Prowls',
  place: 'Lepel, Russia',
  date: '28 June 1944',
  history:
    'During the destruction of Army Group Center, the German front became pierced at many points. As the battlefield situation became more fluid, reliable information was of crucial importance to both sides. In the midst of the fighting an unusual clash occured on the outskirts of Lepel— unusual in that both recon forces were commanded by seasoned, aggressive leaders.',
  aftermath:
    'Although the primary responsibility of both groups was to avoid contact and obtain battlefield intelligence, the aggressive nature of both commanders prevailed. A vicious firefight ensued and in the end the superior mobility and rapid firepower of the German vehicles prevailed, though not without significant loss to themselves.',
  victoryText:
    'The Germans win at game end by amassing more VP than the Russians. Both sides receive one VP for each enemy AFV eliminated/Immobilized/Abandoned. The Russians receive two VP for each friendly AFV with functioning MA exiting from 22A6 or 4A6. The Germans receive two VP for each friendly AFV with functioning MA exiting from 22GG6 or 4GG6.',
  photo: { src: 'scenarios/asl-classic-t2.jpg' },
  notes: ['Engine note: the Recon Elements of the 30th Guards Tank Corps are Elite for their Depletion Numbers (ASLRB A25.2, C8.2).'],
  boards: [
    { board: '22', position: '0,0' },
    { board: '4', position: '0,1' },
  ],
  turns: 6,
  halfFinalTurn: false,
  month: 6,
  ec: 'moderate',
  weather: NO_WIND,
  firstSide: 'ru',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 0 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 0 },
  ],
  forces: [
    {
      id: 'ru',
      group: 'Recon Elements, 30th Guards Tank Corps',
      side: 'ru',
      units: [{ def: 'ru.T70', count: 5 }],
      armorLeaders: ['ru.al102'],
      // SSR 2: "Russian AFV begin the MPh of Russian Player Turn 1 having already expended 7 MP."
      setup: { kind: 'enter', turn: 1, edge: 'N,E', hexes: ['22GG1'], mpSpent: 7, description: 'Enter on Turn 1 on 22GG1' },
    },
    {
      id: 'ge',
      group: 'Panzer Aufklaerung Abteilung 5, 5th Panzer Division',
      side: 'ge',
      units: [{ def: 'ge.psw2342', count: 4 }],
      armorLeaders: ['ge.al91'],
      setup: { kind: 'enter', turn: 1, edge: 'S,W', hexes: ['4A10'], description: 'Enter on Turn 1 on 4A10' },
    },
  ],
  exits: [
    { side: 'ru', hexes: T2_RU_EXITS },
    { side: 'ge', hexes: T2_GE_EXITS },
  ],
  // "The Germans win at game end by amassing more VP than the Russians": a tie is a Russian win.
  victory: [{ kind: 'afvVpRace', side: 'ge', perAfv: 1, perExit: 2, exits: { ru: T2_RU_EXITS, ge: T2_GE_EXITS } }],
  ssr: [
    { module: 'weather-rule', text: EC_MODERATE },
    { module: 'setup-rule', text: 'Russian AFV begin the MPh of Russian Player Turn 1 having already expended 7 MP.' },
    // "Recon Elements, 30th Guards Tank Corps": its AFV are Elite (ASLRB A25.2, C8.2).
    { module: 'elite-formation', params: { side: 'ru', defs: ['ru.T70'], formation: '30th Guards Tank Corps', rule: 'OB' }, part: true },
  ],
  balance: [
    { side: 'ru', text: 'Add one Russian 8-1 armor leader to the Russian OB.', changes: [{ op: 'addArmorLeader', force: 'ru', def: 'ru.al81' }] },
    { side: 'ge', text: 'In the German OB, replace the 9-1 armor leader with a 10-2 armor leader.', changes: [{ op: 'swapArmorLeader', force: 'ge', from: 'ge.al91', to: 'ge.al102' }] },
  ],
};
