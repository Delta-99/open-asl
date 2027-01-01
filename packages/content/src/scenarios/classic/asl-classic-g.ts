import type { ScenarioDef } from '@asl/rules';
import { cardMap, edgeHexesOf, edgeRoadHexes, singleHexOptions } from './common';

// ------------------------------------------------------------------ G Hube's Pocket

/** Boards 4, 2 and 5 from north to south, all upright (their numbers bottom left). */
const G_BOARDS: ScenarioDef['boards'] = [
  { board: '4', position: '0,0' },
  { board: '2', position: '0,1' },
  { board: '5', position: '0,2' },
];
const G_MAP = cardMap(G_BOARDS);

/** "Along the west edge of boards 2/5". */
export const G_GE_ENTRY = [...edgeHexesOf(G_MAP, 'W', '2'), ...edgeHexesOf(G_MAP, 'W', '5')];
/** "Along the north edge": board 4's. */
export const G_RU_ENTRY = G_MAP.edge('N');
/** SSR 4: "any single road hex along the east edge" (the first vehicle to enter fixes the Convoy's hex, ASLRB E11.7). */
export const G_CONVOY_ENTRY = edgeRoadHexes(G_MAP, 'E');
/** SSR 3: every hex of board 4. */
export const G_BOARD4 = [...G_MAP.hexes()].map((h) => h.id).filter((h) => h.startsWith('4')).sort();

/** The 10th SS Panzer Division's AFV: Elite for their Depletion Numbers (ASLRB A25.11, C8.2). */
const G_GE_ELITE = ['ge.pzvg', 'ge.pzivh', 'ge.spw251mg', 'ge.spw2501'];

/** ASL G Hube's Pocket (near Buchach, Southern Russia, 6 April 1944). */
export const ASL_CLASSIC_G: ScenarioDef = {
  id: 'asl-classic-g',
  ruleset: 'full-asl',
  service: { theatre: 'eastern-front' },
  product: 'asl-classic',
  number: 'G',
  title: 'G Hube’s Pocket',
  place: 'Near Buchach, Southern Russia',
  date: '6 April 1944',
  history:
    'The March Russian offensive to drive the Germans back to the Carpathian Mountains had been successful. Partially due to Hitler’s “stand fast” order, many large German formations were encircled. Among them was the entire First Panzer Army of General Hube. Determined not to be part of another Stalingrad debacle, Hube and Manstein planned a daring breakout. Avoiding the favorable terrain to the south, Hube drove west across forested hills. The terrain was more difficult, and hence was less likely to be the move the Russians would expect. Elements of the elite 2nd SS Panzer Corps would drive eastward to aid in the breakout with a linkup expected in the vicinity of Buchach.',
  aftermath:
    'The westward thrust caught Zhukov by surprise and he desperately threw anything available in the path of Hube’s panzers. His first blocking force, a gaggle from the 1st Tank Army, was swept aside by the 10th SSPanzer Division Frundsberg—now little more than a kampfgruppe. Hube, with his 200,000 men, was able to pull out and escape the trap—this time.',
  victoryText: 'The Germans win immediately by exiting ≥ 10 vehicles off the west edge in either one or two Convoys (see SSR 4).',
  photo: { src: 'scenarios/asl-classic-g.jpg' },
  notes: [
    'Engine note: the Turn Record Chart runs to box 10 and restarts at box 1 for Turn 11; the game ends after Turn 14 (the second pass through box 4, “END”). The Germans’ 1st Panzer Army enters in one Convoy (ASLRB E11.1); its first vehicle to enter fixes the road hex the rest of that Convoy enters by (E11.7). The SPW 251/sMG’s HS Passenger (German Vehicle Note 58) is the SS 3-4-8 of SSR 2. The 10th SS Panzer Division’s AFV are Elite for their Depletion Numbers (ASLRB A25.11, C8.2).',
  ],
  boards: G_BOARDS,
  turns: 14,
  halfFinalTurn: false,
  month: 4,
  ec: 'moderate',
  weather: { wind: { from: 'W', force: 'calm' } },
  firstSide: 'ge',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 4, san: 2 },
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 2 },
  ],
  forces: [
    {
      id: 'ge',
      group: 'Elements of 10th SS Panzer Division Frundsberg',
      side: 'ge',
      units: [
        { def: 'ge.658.s', count: 1, withSw: ['ge.HMG'] },
        { def: 'ge.658.s', count: 4, withSw: ['ge.LMG'] },
        { def: 'ge.658.s', count: 2, withSw: ['ge.PSK'] },
        { def: 'ge.658.s', count: 2, withSw: ['ge.DC'] },
        { def: 'ge.658.s', count: 2 },
        { def: 'ge.348h.s', count: 1 },
        { def: 'ge.L102', count: 1 },
        { def: 'ge.L91', count: 1 },
        { def: 'ge.L81', count: 2 },
        { def: 'ge.pzvg', count: 1 },
        { def: 'ge.pzivh', count: 3 },
        { def: 'ge.spw251mg', count: 1 },
        { def: 'ge.spw2501', count: 3 },
      ],
      dm: ['ge.HMG'],
      armorLeaders: ['ge.al91'],
      setup: { kind: 'enter', turn: 1, edge: 'W', hexes: G_GE_ENTRY, description: 'Enter on Turn 1 along the west edge of boards 2/5 (see SSR 3)' },
    },
    {
      id: 'ge-convoy',
      group: 'Elements of 1st Panzer Army',
      side: 'ge',
      units: [
        { def: 'ge.nag4500', count: 6 },
        { def: 'ge.opel', count: 6 },
        { def: 'ge.sdkfz7', count: 4 },
      ],
      setup: { kind: 'enter', turn: 5, orLater: true, edge: 'E', hexes: G_CONVOY_ENTRY, description: 'Enter per SSR 4' },
    },
    {
      id: 'ru',
      group: 'Advance elements of 5th Tank Corps',
      side: 'ru',
      units: [
        { def: 'ru.628', count: 8 },
        { def: 'ru.447', count: 3, withSw: ['ru.LMG'] },
        { def: 'ru.447', count: 7 },
        { def: 'ru.L91', count: 1 },
        { def: 'ru.L81', count: 1 },
        { def: 'ru.L80', count: 1 },
        { def: 'ru.T3485', count: 3 },
        { def: 'ru.T34M43', count: 6 },
      ],
      setup: { kind: 'enter', turn: 1, edge: 'N', hexes: G_RU_ENTRY, description: 'Enter on Turn 1 along the north edge' },
    },
  ],
  exits: [{ side: 'ge', edge: 'W' }],
  victory: [{ kind: 'any', side: 'ge', immediate: true, of: [{ kind: 'custom', side: 'ge', module: 'convoy-exit', params: { count: 10, convoys: 2, edge: 'W' } }] }],
  ssr: [
    { module: 'weather-rule', text: 'EC are Moderate, with no wind at start.' },
    { module: 'crew-morale', params: { side: 'ge', morale: 9, rule: 'SSR 2' }, text: 'The SPW 251/sMG inherent HS is a 3-4-8. German inherent crews have a morale level of 9.' },
    { module: 'no-entry-before', params: { side: 'ge', hexes: G_BOARD4, turn: 2, label: 'board 4', rule: 'SSR 3' }, text: 'No German unit may enter any hex of board 4 prior to Turn 2.' },
    {
      module: 'convoy',
      params: { side: 'ge', forces: ['ge-convoy'], rule: 'SSR 4' },
      text: 'All units of the 1st Panzer Army must enter in Convoy (E11.) on/after Turn 5 (some, none, or all may enter each Turn) along any single road hex along the east edge.',
    },
    // "Elements of 10th SS Panzer Division": its AFV are Elite (ASLRB A25.11, C8.2).
    { module: 'elite-formation', params: { side: 'ge', defs: G_GE_ELITE, formation: '10th SS Panzer Division Frundsberg', rule: 'OB' }, part: true },
    // SSR 4's "any single road hex": the Germans pick it as the Convoy is first due (ASLRB E11.7: one road hex for it all).
    { module: 'entry-stretch', params: { side: 'ge', forces: ['ge-convoy'], options: singleHexOptions(G_CONVOY_ENTRY), rule: 'SSR 4', when: 'entry' }, part: true },
    // The Turn Record Chart's bracketed BPV (ASLRB A16, optional); both sides' Turn 1 groups are their starting OB.
    { module: 'battlefield-integrity', params: { bpv: { ge: 172, ru: 202 }, inBracket: { ge: ['ge'], ru: ['ru'] } }, part: true },
  ],
  balance: [
    {
      side: 'ge',
      text: 'In the German Turn 1 OB, add one 6-5-8 and replace the 9-1 armor leader with a 10-2 armor leader.',
      changes: [
        { op: 'addUnits', force: 'ge', def: 'ge.658.s', count: 1 },
        { op: 'swapArmorLeader', force: 'ge', from: 'ge.al91', to: 'ge.al102' },
      ],
    },
    {
      side: 'ru',
      text: 'In the German Turn 1 OB, delete two 6-5-8s and the 10-2.',
      changes: [
        { op: 'removeUnits', force: 'ge', def: 'ge.658.s', count: 2 },
        { op: 'removeUnits', force: 'ge', def: 'ge.L102', count: 1 },
        // The Germans then begin with fewer than ten squad-equivalents: Battlefield Integrity is not used (ASLRB A16).
        { op: 'removeSsr', index: 6 },
      ],
    },
  ],
};
