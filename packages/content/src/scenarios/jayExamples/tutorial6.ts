import type { ScenarioDef } from '@asl/rules';

export const JAY_EXAMPLE_6: ScenarioDef = {
  id: 'jay-example-6',
  service: { theatre: 'nw-europe', campaign: 'normandy' },
  product: 'jay-examples',
  number: 'JAY6',
  title: 'Jay Example 6',
  designer: 'Jay Richardson',
  credit: 'Design: Jay Richardson, imported for Open ASL by Delta99',
  place: 'Amfréville, France',
  date: 'November 1944',
  history:
    'This example battle by Jay Richardson demonstrates how a typical ASLSK scenario flows, with the Germans attacking Russian positions. See section 3.1 on pg 39 of the PDF for the setup. The PDF can be downloaded from https://boardgamegeek.com/filepage/40482/jay-richardsons-asl-starter-kit-tutorials-properly.',
  aftermath: '',
  victoryText:
    'The Germans win by capturing yU6. The Russians win by preventing the Germans from capturing yU6.',
  boards: [{ board: 'y', position: '0,0' }],
  turns: 6,
  halfFinalTurn: false,
  month: 11,
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
  ],
  forces: [
    {
      side: 'ru',
      units: [{ def: 'ru.447', count: 1 }],
      setup: { kind: 'hexes', hexes: ['yU3'] },
    },
    {
      side: 'ru',
      units: [{ def: 'ru.L70', count: 1 }],
      setup: { kind: 'hexes', hexes: ['yV6'] },
    },
    {
      side: 'ru',
      units: [{ def: 'ru.447', count: 1, withSw: ['ru.LMG'] }],
      setup: { kind: 'hexes', hexes: ['yW6'] },
    },
    {
      side: 'ru',
      units: [
        { def: 'ru.447', count: 1, withSw: ['ru.MMG'] },
        { def: 'ru.447', count: 1 },
        { def: 'ru.L81', count: 1 },
      ],
      setup: { kind: 'hexes', hexes: ['yZ7', 'yZ7', 'yZ7'] },
    },
    {
      side: 'ge',
      units: [{ def: 'ge.467', count: 1, withSw: ['ge.LMG'] }, { def: 'ge.L81', count: 1 }],
      setup: { kind: 'hexes', hexes: ['yDD1', 'yDD1'] },
    },
    {
      side: 'ge',
      units: [{ def: 'ge.467', count: 1 }],
      setup: { kind: 'hexes', hexes: ['yDD2'] },
    },
    {
      side: 'ge',
      units: [
        { def: 'ge.467', count: 1, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 1 },
        { def: 'ge.468', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.L92', count: 1 },
      ],
      setup: { kind: 'hexes', hexes: ['yDD3', 'yDD3', 'yDD3', 'yDD3'] },
    },
    {
      side: 'ge',
      units: [{ def: 'ge.467', count: 1 }],
      setup: { kind: 'hexes', hexes: ['yDD5'] },
    },
  ],
  victory: [
    {
      kind: 'all',
      side: 'ge',
      of: [{ kind: 'controlHexes', side: 'ge', hexes: ['yU6'], atLeast: 1 }],
    },
  ],
  notes: [
    'pg 39 of PDF',
    'Grain is not in season, so all grain hexes are treated as Open Ground. The road in yY10 exits the North edge of the map.',
  ],
  ssr: [],
};
