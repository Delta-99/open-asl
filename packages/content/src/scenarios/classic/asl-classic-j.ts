import type { ScenarioDef } from '@asl/rules';
import { hexesWhere } from '../areas';
import { NORTH_LEFT, cardMap, edgeRoadHexes, wholeHexes } from './common';

/*
 * ASL Scenario J, The Bitche Salient (Bitche, Germany, 14 January 1945). Boards 4 and 2 from west to east, their numbers top
 * left (turned clockwise): the card's east is the boards' row 1, its north their hexrow A. In the boards' own frame board 2
 * lies above board 4, so the half hexes they share (4B0 and the like) take board 2's names.
 */

const J_BOARDS: ScenarioDef['boards'] = [
  { board: '2', position: '0,0' },
  { board: '4', position: '0,1' },
];
const J_MAP = cardMap(J_BOARDS, NORTH_LEFT);

/** "On Board 4 in hexes numbered ≤ 5 in hexrows C–DD", by their names on the map. */
export const J_US_SETUP = [...new Set(hexesWhere('4', { rows: ['C', 'DD'], numbered: [0, 5] }).map((h) => J_MAP.hex(h)?.id ?? h))].sort();
/** The VC road's ends: the road hexes of board 2's east edge and of board 4's west edge. */
export const J_ROAD_FROM = edgeRoadHexes(J_MAP, 'E', '2');
export const J_ROAD_TO = edgeRoadHexes(J_MAP, 'W', '4');

const US_SSR4 = [
  { id: 'am-80', side: 'am', caliber: 80, ammo: 'normal', smoke: true, radio: 'am.Radio', contactFrom: { turn: 4, side: 'am' } },
  { id: 'am-100', side: 'am', caliber: 100, smoke: true, radio: 'am.Radio', contactFrom: { turn: 7, side: 'am' } },
];
const GE_SSR5 = { id: 'ge-80', side: 'ge', caliber: 80, battalionMortar: true, smoke: true, preRegistered: 1, radio: 'ge.Radio' };

export const ASL_CLASSIC_J: ScenarioDef = {
  id: 'asl-classic-j',
  ruleset: 'full-asl',
  service: { theatre: 'nw-europe', campaign: 'ardennes-alsace' },
  product: 'asl-classic',
  number: 'J',
  title: 'J The Bitche Salient',
  place: 'Bitche, Germany',
  date: '14 January 1945',
  history:
    'Elements of the 29th Infantry Division had been ordered to continue closing the ring around German forces trapped near Bitche. However, due to poor radio security, the Germans were quite aware of this latest development and had planned a flanking attack by elements of the 11th Mountain Regiment in an attempt to ambush the advancing Americans.',
  aftermath:
    'The GIs were caught off-balance, and were hit by accurate artillery fire in conjunction with the flanking attack. To attempt to restore the situation, the Americans quickly committed the 2nd Battalion and elements of the 1st Battalion to support the hard-pressed 3rd Battalion. This American reaction forced the Germans to release their death-grip on the 3rd, but the American force had been badly mauled nonetheless; five companies had been effectively put out of action. As a result, the Americans pulled back the entire 175th for a much needed rest.',
  victoryText:
    'The Americans win at game end by clearing a path of contiguous road hexes from the east edge of Board 2 to the west edge of Board 4 free of Good Order German MMC on/ADJACENT-to any hex of the road, and/or amassing ≥ 20 CVP more than the Germans.',
  photo: { src: 'scenarios/asl-classic-j.jpg' },
  boards: J_BOARDS,
  compass: NORTH_LEFT,
  turns: 10,
  halfFinalTurn: false,
  month: 1,
  ec: 'wet',
  weather: { wind: { from: 'W', force: 'calm' } },
  firstSide: 'ge',
  sides: [
    { side: 'am', name: 'American', nationality: 'am', elr: 3, san: 2, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 4 },
  ],
  forces: [
    {
      id: 'am',
      group: 'Elements of 3rd Battalion, 175th Infantry Regiment',
      side: 'am',
      units: [
        { def: 'am.666', count: 1, withSw: ['am.HMG50'] },
        { def: 'am.666', count: 1, withSw: ['am.HMG'] },
        { def: 'am.666', count: 4, withSw: ['am.MMG'] },
        { def: 'am.666', count: 3, withSw: ['am.BAZ45'] },
        { def: 'am.666', count: 5 },
        { def: 'am.L92', count: 1, withSw: ['am.Radio'] },
        { def: 'am.L91', count: 1 },
        { def: 'am.L81', count: 2 },
        { def: 'am.L80', count: 1 },
      ],
      setup: { kind: 'area', description: 'Set up on Board 4 in hexes numbered ≤ 5 in hexrows C–DD', hexes: J_US_SETUP, constraints: [{ kind: 'notAdjacentMmc' }] },
    },
    {
      id: 'am-t5',
      group: 'Elements of 2nd Battalion, 175th Infantry Regiment',
      side: 'am',
      units: [
        { def: 'am.666', count: 4, withSw: ['am.MMG'] },
        { def: 'am.666', count: 4, withSw: ['am.BAZ45'] },
        { def: 'am.666', count: 3 },
        { def: 'am.L91', count: 2 },
        { def: 'am.L80', count: 1, withSw: ['am.Radio'] },
        { def: 'am.L80', count: 1 },
        { def: 'am.L70', count: 1 },
        { def: 'am.M7HMC', count: 2 },
        { def: 'am.M16MGMC', count: 1 },
        { def: 'am.M3ht', count: 3 },
      ],
      setup: { kind: 'enter', turn: 5, edge: 'E', description: 'Enter on Turn 5 along east edge' },
    },
    {
      id: 'am-t8',
      group: 'Elements of 1st Battalion, 175th Infantry Regiment',
      side: 'am',
      units: [
        { def: 'am.667', count: 1, withSw: ['am.HMG'] },
        { def: 'am.667', count: 1, withSw: ['am.MMG'] },
        { def: 'am.667', count: 2, withSw: ['am.BAZ45'] },
        { def: 'am.667', count: 1 },
        { def: 'am.L92', count: 1 },
        { def: 'am.L91', count: 1 },
        { def: 'am.L81', count: 1 },
        { def: 'am.ton212', count: 2 },
        { def: 'am.Jeep', count: 1 },
      ],
      setup: { kind: 'enter', turn: 8, edge: 'E', description: 'Enter on Turn 8 along east edge' },
    },
    {
      id: 'ge',
      group: 'Company 5, Jäger Bataillon I, Gebirgsjäger Regiment II',
      side: 'ge',
      units: [
        { def: 'ge.467', count: 2, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 3, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 1 },
        { def: 'ge.L91', count: 1, withSw: ['ge.Radio'] },
        { def: 'ge.L80', count: 2 },
      ],
      setup: { kind: 'area', description: 'Set up on any whole hexes of Board 2', hexes: wholeHexes('2') },
    },
    {
      id: 'ge-t2',
      group: 'Elements of Jäger Bataillon II, Gebirgsjäger Regiment II',
      side: 'ge',
      units: [
        { def: 'ge.467', count: 1, withSw: ['ge.HMG'] },
        { def: 'ge.467', count: 2, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 6, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 6 },
        { def: 'ge.L92', count: 1 },
        { def: 'ge.L81', count: 2 },
        { def: 'ge.L80', count: 1 },
        { def: 'ge.stgiiigl', count: 1 },
        { def: 'ge.spw2511', count: 3 },
        { def: 'ge.opel', count: 2 },
      ],
      setup: { kind: 'enter', turn: 2, edge: 'N,S', description: 'Enter on Turn 2 along either the north or south edge' },
    },
  ],
  victory: [
    {
      kind: 'any',
      side: 'am',
      of: [
        { kind: 'roadPath', side: 'am', from: J_ROAD_FROM, to: J_ROAD_TO, fromLabel: 'the east edge of Board 2', toLabel: 'the west edge of Board 4' },
        { kind: 'cvpLead', side: 'am', margin: 20 },
      ],
    },
  ],
  ssr: [
    { module: 'weather-rule', text: 'EC are Wet, with no wind at start.' },
    { module: 'setup-rule', text: 'No American MMC may set up ADJACENT to any other MMC.' },
    { module: 'schuerzen', params: { side: 'ge', defs: ['ge.stgiiigl'], rule: 'SSR 3' }, text: 'The StuG III is equipped with Schuerzen (D11.2).' },
    {
      module: 'oba',
      params: { rule: 'SSR 4', batteries: US_SSR4 },
      text: 'The Americans receive one module of 80+mm OBA (HE and Smoke) with Normal Ammunition [EXC: radio contact may not be attempted prior to American Player Turn 4] and one module of 100+mm OBA (HE and Smoke) [EXC: radio contact may not be attempted prior to American Player Turn 7].',
    },
    {
      module: 'oba',
      params: { rule: 'SSR 5', batteries: [GE_SSR5] },
      text: 'The Germans receive one module of 80+mm Battalion Mortar OBA (HE and Smoke) with one Pre-Registered hex (secretly recorded prior to American set-up).',
    },
    {
      module: 'battlefield-integrity',
      params: { bpv: { am: 154, ge: 220 }, from: { ge: { turn: 2, side: 'am' } }, inBracket: { ge: ['ge-t2'] } },
      text: 'If Battlefield Integrity is being used, it does not apply for German losses until the American Player Turn of Turn 2.',
    },
    // The OB's eight Foxholes (1S) and eight Wire (ASLRB B27.1, B26), set up with Company 5.
    { module: 'fortifications', params: { side: 'ge', foxholes: 8, wire: 8, within: 'setup', rule: 'OB' }, part: true },
  ],
  balance: [
    {
      side: 'am',
      text: 'In the American Turn 5 reinforcements, replace a 9-1 with a 9-2; in SSR 4, change “Normal” to “Plentiful.”',
      changes: [
        { op: 'swapUnits', force: 'am-t5', from: 'am.L91', to: 'am.L92', count: 1 },
        { op: 'patchSsr', index: 3, params: { batteries: [{ ...US_SSR4[0]!, ammo: 'plentiful' }, US_SSR4[1]!] } },
      ],
    },
    {
      side: 'ge',
      text: 'In the initial German OB, replace the 9-1 with a 9-2; in SSR 5, change “80+mm” to “100+mm.”',
      changes: [
        { op: 'swapUnits', force: 'ge', from: 'ge.L91', to: 'ge.L92', count: 1 },
        { op: 'patchSsr', index: 4, params: { batteries: [{ ...GE_SSR5, caliber: 100 }] } },
      ],
    },
  ],
};
