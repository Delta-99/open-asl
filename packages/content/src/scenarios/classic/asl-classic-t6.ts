import type { ScenarioDef } from '@asl/rules';
import { TURNED, cardMap } from './common';

/*
 * ASL Scenario T6, The Dead of Winter (northwest of Staritsa, Russia, 29 December 1941). Board 4 turned (its number top
 * right), hexrows R-GG only: the card's east edge is hexrow R, its south edge the boards' row 1.
 */

const T6_BOARDS: ScenarioDef['boards'] = [{ board: '4', position: '0,0', columns: ['R', 'GG'] }];
const T6_MAP = cardMap(T6_BOARDS, TURNED);

/** "Off the south edge on/between hexes 4AA1–4GG1". */
export const T6_EXIT = T6_MAP.edge('S').filter((h) => /^4(AA|BB|CC|DD|EE|FF|GG)\d+$/.test(h)).sort();
/** "Set up on Board 4": its playable hexrows. */
export const T6_GE_SETUP = [...T6_MAP.hexes()].map((h) => h.id).sort();

export const ASL_CLASSIC_T6: ScenarioDef = {
  id: 'asl-classic-t6',
  ruleset: 'full-asl',
  service: { theatre: 'eastern-front' },
  product: 'asl-classic',
  number: 'T6',
  title: 'T6 The Dead of Winter',
  place: 'Northwest of Staritsa, Russia',
  date: '29 December 1941',
  history:
    'The German army was frozen in place. Bitter cold and deep snow made the thinly-clad Wehrmacht dig in and fight first for warmth, then the Russians. The Siberians were well equipped for war in the snow, but the Soviet High Command still threw them piecemeal at the German strongpoints. The much-heralded Soviet winter counteroffensive was in fact a series of small-unit actions amongst the white and evergreen of the Russian winter. The raid on the crossroads northwest of Staritsa was just one of many.',
  aftermath:
    'To protect the critical crossroads, the Germans had cut a maze of trenchworks through the snow. If not in comfort, at least in cover, sentries peered into the snowy distance. Deep silence. Then, the sound of tank engines. The white, boxy shapes of T-34s with their snowmen-like supporting troops emerged from the east heading straight for the crossroads. The Germans were momentarily stunned until their emplaced panzer took the advancing tanks under fire. The German infantry ran from one fire position to another. The Siberians advanced in line abreast, some clinging to the sides of the slewing T-34s. Within minutes it was over. The panzer had been destroyed by Russian infantry assault and a number of the German troops had died. However, all three T-34s were smoking and there were no moving Siberians to be seen. The Germans were to learn that this by no means meant they were all dead. But, the Russians had been thrown back for another day.',
  victoryText: 'The Russians win immediately by Exiting ≥ 20 VP (excluding prisoners) off the south edge on/between hexes 4AA1–4GG1.',
  photo: { src: 'scenarios/asl-classic-t6.jpg' },
  notes: ['(Only hexrows R-GG are playable)'],
  boards: T6_BOARDS,
  compass: TURNED,
  turns: 5,
  halfFinalTurn: true,
  month: 12,
  ec: 'snow',
  weather: { ground: 'deepSnow', wind: { from: 'W', force: 'calm' } },
  firstSide: 'ru',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 4, san: 3, setupFirst: true },
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 2 },
  ],
  forces: [
    {
      id: 'ge',
      group: 'Elements of Infanterie Regiment 18, Infanterie Division 26',
      side: 'ge',
      units: [
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 1, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 1, withSw: ['ge.DC'] },
        { def: 'ge.228c', count: 1, withSw: ['ge.AT37L'] },
        { def: 'ge.L92', count: 1 },
        { def: 'ge.L81', count: 1 },
        { def: 'ge.pzive', count: 1 },
      ],
      setup: { kind: 'area', description: 'Set up on Board 4', hexes: T6_GE_SETUP },
    },
    {
      id: 'ru',
      group: 'Siberians of the 31st Soviet Army',
      side: 'ru',
      units: [
        { def: 'ru.628', count: 6 },
        { def: 'ru.L81', count: 1 },
        { def: 'ru.L80', count: 1 },
        { def: 'ru.T34M40', count: 3 },
      ],
      setup: { kind: 'enter', turn: 1, edge: 'E', description: 'Enter on Turn 1 along the east edge' },
    },
  ],
  victory: [{ kind: 'exitVp', side: 'ru', edge: 'S', hexes: T6_EXIT, vp: 20, immediate: true, excludePrisoners: true }],
  ssr: [
    { module: 'weather-rule', text: 'EC are Snow (E3.7), with Deep Snow (E3.73), and no wind at start. Extreme Winter (E3.74) is in effect.' },
    { module: 'extreme-winter', params: {}, part: true },
    { module: 'dig-in', params: { side: 'ge', thDrm: 1, defs: ['ge.pzive'], rule: 'SSR 2' }, text: 'The German AFV is dug-in (D9.54).' },
    { module: 'winter-camouflage', params: { side: 'ru' }, text: 'Russian units have Winter Camouflage (E3.712).' },
    // The OB's six Trench counters (ASLRB B27.5), set up with the German units.
    { module: 'fortifications', params: { side: 'ge', trenches: 6, within: 'setup', rule: 'OB' }, part: true },
  ],
  balance: [
    { side: 'ge', text: 'Lower Russian ELR to 2.', changes: [{ op: 'setElr', side: 'ru', elr: 2 }] },
    { side: 'ru', text: 'Lower German ELR to 3.', changes: [{ op: 'setElr', side: 'ge', elr: 3 }] },
  ],
};
