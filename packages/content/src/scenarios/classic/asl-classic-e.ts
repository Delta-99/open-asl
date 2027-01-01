import type { ScenarioDef } from '@asl/rules';
import { hexesWhere } from '../areas';
import { NORTH_RIGHT, cardMap, edgeHexesOf, edgeRoadHexes, singleHexOptions, wholeHexes } from './common';

// ------------------------------------------------------------------ E Hill 621

/** Boards 2, 4 and 3 from west to east, their numbers bottom right: the card's north is the boards' east. */
const E_BOARDS: ScenarioDef['boards'] = [
  { board: '2', position: '0,0' },
  { board: '4', position: '0,1' },
  { board: '3', position: '0,2' },
];
const E_MAP = cardMap(E_BOARDS, NORTH_RIGHT);

/** "Any single road hex on the east edge of Board 3". */
export const E_RU_ENTRY = edgeRoadHexes(E_MAP, 'E', '3');
/** "Any single road hex on any edge of Board 2": its west, north and south edges (its east edge meets board 4). */
export const E_B2_ROAD_ENTRY = edgeRoadHexes(E_MAP, 'N,S,W', '2');
/** "Any single road hex on the north or south edge of Board 4". */
export const E_B4_ROAD_ENTRY = edgeRoadHexes(E_MAP, 'N,S', '4');
/** "Any single road hex on the west edge of board 2". */
export const E_B2_WEST_ROAD = edgeRoadHexes(E_MAP, 'W', '2');
/** "Along the west edge of Board 2". */
export const E_B2_WEST_EDGE = edgeHexesOf(E_MAP, 'W', '2');
/** The Level 3 hill hexes of board 2: the hexes the VC count. */
export const E_LEVEL3 = hexesWhere('2', { elevation: 3 });

const E_RU_ELITE = ['ru.T34M43', 'ru.SU152', 'ru.SU122'];

/** ASL E Hill 621 (near Minsk, Russia, 1 July 1944). */
export const ASL_CLASSIC_E: ScenarioDef = {
  id: 'asl-classic-e',
  ruleset: 'full-asl',
  service: { theatre: 'eastern-front' },
  product: 'asl-classic',
  number: 'E',
  title: 'E Hill 621',
  place: 'Near Minsk, Russia',
  date: '1 July 1944',
  history:
    'In late June 1944, the Soviets began what eventually would be known as the “Destruction of Army Group Center”. The key to this offensive was the city of Minsk. Should it be captured, numerous German formations would be hopelessly cut off. One of the vital routes for the German retreat was via Stolbtsky Highway which ran behind a series of low ridges and then crossed the Berezina River south of Minsk. On July 1st, the much overworked and understrength German 170th Infantry Division (in reality a large battalion) was overwhelmed by elements of Rotmistrov’s Fifth Guards Army. The survivors took to their heels and attempted to patch together a defense along the last line of ridges overlooking the escape route to Minsk. The Russians, in probing for a weakness in the German line, had managed to overrun the German-held village of Letornovski and were boiling towards the ridges. Hurriedly gathered German reinforcements were converging in an attempt to patch up the line and hold Hill 621, key to the defense.',
  aftermath:
    'The German defense briefly crystallized and held the Russian onslaught. Field Marshal Model formed a regimental Kampfgruppe from remnants of the 4th, 5th, and 12th Panzer Divisions to close the Russian breakthroughs; but there were too many breakthroughs and not enough Germans. Desperate, he sent in whatever armor remained for the last ditch fighting along the ridges that flanked the Stolbtks highway. Gradually, one ridge after another was cleared by the Russians. The remaining German mobile forces darted here and there in futile efforts to stem the tide. By July 2nd, both the ridges and the highway were Russian-held; and on July 3rd, the Soviets entered Minsk, former headquarters of Army Group Center.',
  victoryText: 'The Russians win at game end if they Control ≥ five Level 3 hill hexes on board 2.',
  photo: { src: 'scenarios/asl-classic-e.jpg' },
  notes: [
    'Engine note: each group that enters "on any single road hex" picks its hex in the Rally Phase of its entry turn, and every unit of the group enters there. The dm HMG and MMG of the OB start dismantled (ASLRB A9.8). The Fifth Guards Army\'s AFV are Elite for their Depletion Numbers (ASLRB A25.2, C8.2). The SPW 251/sMG brings the 2-4-7 HS Passenger of German Vehicle Note 58, not printed on the card nor in its [176].',
  ],
  boards: E_BOARDS,
  compass: NORTH_RIGHT,
  turns: 10,
  halfFinalTurn: false,
  month: 7,
  ec: 'moderate',
  weather: { wind: { from: 'W', force: 'calm' } },
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 4, san: 3, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 4 },
  ],
  forces: [
    {
      id: 'ru',
      group: 'Elements of Fifth Guards Army',
      side: 'ru',
      units: [
        { def: 'ru.447', count: 2, withSw: ['ru.MMG'] },
        { def: 'ru.447', count: 4, withSw: ['ru.LMG'] },
        { def: 'ru.447', count: 18 },
        { def: 'ru.527', count: 24 },
        { def: 'ru.L91', count: 1 },
        { def: 'ru.L80', count: 2 },
      ],
      setup: { kind: 'area', description: 'Initial forces set up on any whole hex of board 3', hexes: wholeHexes('3') },
    },
    {
      id: 'ru-t2',
      group: 'Elements of Fifth Guards Army',
      side: 'ru',
      units: [{ def: 'ru.T34M43', count: 6 }],
      setup: { kind: 'enter', turn: 2, edge: 'E', hexes: E_RU_ENTRY, description: 'Enter on Turn 2 on any single road hex on the east edge of Board 3' },
    },
    {
      id: 'ru-t5',
      group: 'Elements of Fifth Guards Army',
      side: 'ru',
      units: [
        { def: 'ru.628', count: 1, withSw: ['ru.HMG50'] },
        { def: 'ru.628', count: 7 },
        { def: 'ru.L92', count: 1 },
        { def: 'ru.SU152', count: 2 },
        { def: 'ru.SU122', count: 3 },
        { def: 'ru.ZIS5', count: 2 },
      ],
      dm: ['ru.HMG50'],
      setup: { kind: 'enter', turn: 5, edge: 'E', hexes: E_RU_ENTRY, description: 'Enter on Turn 5 on any single road hex on the east edge of Board 3' },
    },
    {
      id: 'ge',
      group: 'Letornovski Garrison',
      side: 'ge',
      units: [
        { def: 'ge.467', count: 1, withSw: ['ge.HMG'] },
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 3, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 3 },
        { def: 'ge.L92', count: 1, withSw: ['ge.Radio'] },
        { def: 'ge.L81', count: 1 },
      ],
      setup: { kind: 'area', description: 'Letornovski Garrison set up in any whole hex of Board 4', hexes: wholeHexes('4') },
    },
    {
      id: 'ge-t1',
      group: 'Retreating elements of 170th Infantry Division',
      side: 'ge',
      units: [
        { def: 'ge.228c', count: 1, withSw: ['ge.AT75L'] },
        { def: 'ge.spw2511', count: 1 },
      ],
      setup: { kind: 'enter', turn: 1, edge: 'N,S,W', hexes: E_B2_ROAD_ENTRY, description: 'Enter on Turn 1 on any single road hex on any edge of Board 2' },
    },
    {
      id: 'ge-t2',
      group: 'Retreating elements of 170th Infantry Division',
      side: 'ge',
      units: [{ def: 'ge.pzivh', count: 4 }],
      setup: { kind: 'enter', turn: 2, edge: 'N,S', hexes: E_B4_ROAD_ENTRY, description: 'Enter on Turn 2 on any single road hex on the north or south edge of Board 4' },
    },
    {
      id: 'ge-t4',
      group: 'Retreating elements of 170th Infantry Division',
      side: 'ge',
      units: [
        { def: 'ge.838', count: 1, withSw: ['ge.HMG'] },
        { def: 'ge.838', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.838', count: 2 },
        { def: 'ge.L103', count: 1, withSw: ['ge.Radio'] },
        { def: 'ge.L80', count: 1 },
        { def: 'ge.spw2511', count: 4 },
      ],
      dm: ['ge.HMG', 'ge.MMG'],
      setup: { kind: 'enter', turn: 4, edge: 'W', hexes: E_B2_WEST_ROAD, description: 'Enter on any single road hex on the west edge of board 2 on Turn 4' },
    },
    {
      id: 'ge-t5',
      group: 'Retreating elements of 170th Infantry Division',
      side: 'ge',
      units: [
        { def: 'ge.228c', count: 1, withSw: ['ge.AT50L'] },
        { def: 'ge.228c', count: 2 },
        { def: 'ge.pziiin', count: 1 },
        { def: 'ge.stgiiigl', count: 2 },
        { def: 'ge.spw251mg', count: 1 },
        // German Vehicle Note 58: the SPW 251/sMG "starts each scenario with an inherent crew plus a 2-4-7 HS Passenger"; the
        // card prints no HS counter and its [176] leaves the HS out, as an inherent Passenger (Q&A to D5.341).
        { def: 'ge.247h', count: 1 },
        { def: 'ge.spw2501', count: 1 },
      ],
      setup: { kind: 'enter', turn: 5, edge: 'N,S,W', hexes: E_B2_ROAD_ENTRY, description: 'Enter on Turn 5 on any single road hex along the north, south, or west edge of board 2' },
    },
    {
      id: 'ge-t8',
      group: 'Retreating elements of 170th Infantry Division',
      side: 'ge',
      units: [{ def: 'ge.stuh42', count: 1 }],
      setup: { kind: 'enter', turn: 8, edge: 'W', hexes: E_B2_WEST_EDGE, description: 'Enter on Turn 8 along the west edge of Board 2' },
    },
  ],
  victory: [{ kind: 'controlHexes', side: 'ru', hexes: E_LEVEL3, atLeast: 5, hexesLabel: 'Level 3 hill hexes on board 2' }],
  ssr: [
    { module: 'weather-rule', text: 'EC are Moderate, with no wind at start.' },
    {
      module: 'pregame-tc',
      params: { side: 'ge', rule: 'SSR 2' },
      text: 'After “At Start” placement, each German infantry unit must take a TC. The only possible consequence of failure is that the unit must begin the scenario broken. Those units which break during this pre-game TC are not subject to Desperation Morale in the initial German RPh.',
    },
    {
      module: 'oba',
      params: { rule: 'SSR 3', batteries: [{ id: 'ge-80', side: 'ge', caliber: 80, battalionMortar: true, smoke: true, radio: 'ge.Radio' }] },
      text: 'The Germans receive one module of 80+mm battalion mortar OBA (HE and Smoke) with the radio in the initial OB.',
    },
    {
      module: 'oba',
      params: { rule: 'SSR 4', batteries: [{ id: 'ge-100', side: 'ge', caliber: 100, smoke: true, radio: 'ge.Radio' }] },
      text: 'The Germans receive one module of 100+mm OBA (HE and Smoke) with the Turn 4 reinforcements.',
    },
    // The OB's "any single road hex": one pick per group, as its entry turn's RPh begins.
    { module: 'entry-stretch', params: { side: 'ru', forces: ['ru-t2'], options: singleHexOptions(E_RU_ENTRY), rule: 'Setup', when: 'entry' }, part: true },
    { module: 'entry-stretch', params: { side: 'ru', forces: ['ru-t5'], options: singleHexOptions(E_RU_ENTRY), rule: 'Setup', when: 'entry' }, part: true },
    { module: 'entry-stretch', params: { side: 'ge', forces: ['ge-t1'], options: singleHexOptions(E_B2_ROAD_ENTRY), rule: 'Setup', when: 'entry' }, part: true },
    { module: 'entry-stretch', params: { side: 'ge', forces: ['ge-t2'], options: singleHexOptions(E_B4_ROAD_ENTRY), rule: 'Setup', when: 'entry' }, part: true },
    { module: 'entry-stretch', params: { side: 'ge', forces: ['ge-t4'], options: singleHexOptions(E_B2_WEST_ROAD), rule: 'Setup', when: 'entry' }, part: true },
    { module: 'entry-stretch', params: { side: 'ge', forces: ['ge-t5'], options: singleHexOptions(E_B2_ROAD_ENTRY), rule: 'Setup', when: 'entry' }, part: true },
    // "Elements of Fifth Guards Army": its AFV are Elite (ASLRB A25.2, C8.2).
    { module: 'elite-formation', params: { side: 'ru', defs: E_RU_ELITE, formation: 'Fifth Guards Army', rule: 'OB' }, part: true },
    // The Turn Record Chart's bracketed BPV (ASLRB A16, optional): each counts the side's reinforcement MMC too.
    { module: 'battlefield-integrity', params: { bpv: { ru: 432, ge: 176 }, inBracket: { ru: ['ru-t5'], ge: ['ge-t1', 'ge-t4', 'ge-t5'] } }, part: true },
  ],
  balance: [
    { side: 'ru', text: 'Add one 8-1 leader to the initial OB.', changes: [{ op: 'addUnits', force: 'ru', def: 'ru.L81', count: 1 }] },
    {
      side: 'ge',
      text: 'In SSR 4 replace “100mm OBA” with “150mm OBA with Plentiful Ammunition (C1.211).”',
      changes: [{ op: 'patchSsr', index: 3, params: { batteries: [{ id: 'ge-150', side: 'ge', caliber: 150, ammo: 'plentiful', smoke: true, radio: 'ge.Radio' }] } }],
    },
  ],
};
