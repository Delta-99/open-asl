import type { ScenarioDef } from '@asl/rules';
import { boardHexes, buildMap } from '../maps';
import { buildingAt, buildingHexesWhere, buildingsWhere, edgeHexesWhere, hexesWhere, hexesWithin, multiHexBuildingsWhere } from './areas';

export const TUTORIAL_1_SCENARIO: ScenarioDef = {
  id: 'tutorial-1',
  product: 'sk-dl',
  number: 'Tutorial1',
  title: 'Tutorial 1',
  designer: 'Jay Richardson',
  credit: 'Design: Jay Richardson, imported for Open ASL by Delta99',
  place: 'Carentan, France',
  date: 'June 1944',
  history: 'History text here',
  aftermath: 'Aftermath text here',
  victoryText: 'Vicotry text here',
  notes: ['Looks like we can have a notes array', 'Notes array item 2'],
  boards: [{ board: 'z', position: '0,0' }],
  turns: 1,
  halfFinalTurn: false,
  month: 7,
  firstSide: 'am',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, setupFirst: true },
    { side: 'am', name: 'American', nationality: 'am', elr: 3 },
  ],
  forces: [
    {
      side: 'ge',
      units: [{ def: 'ge.L91', count: 1 }, { def: 'ge.467', count: 1 }],
      setup: { kind: 'hexes', hexes: ['zF5', 'zF5'] },
    },
    {
      side: 'am',
      units: [{ def: 'am.666', count: 3 }],
      setup: { kind: 'hexes', hexes: ['zF7', 'zG7', 'zH6'] },
    },
  ],
  victory: [
    {
      kind: 'all',
      side: 'am',
      of: [{ kind: 'controlHexes', side: 'am', hexes: ['zF5'], atLeast: 1 }],
    },
  ],
  ssr: [],
};