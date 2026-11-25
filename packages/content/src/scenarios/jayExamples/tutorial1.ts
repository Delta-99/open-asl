import type { ScenarioDef } from '@asl/rules';
import { boardHexes, buildMap } from '../../maps';
import { buildingAt, buildingHexesWhere, buildingsWhere, edgeHexesWhere, hexesWhere, hexesWithin, multiHexBuildingsWhere } from '../areas';

export const JAY_EXAMPLE_1: ScenarioDef = {
  id: 'jay-example-1',
  product: 'jay-examples',
  number: 'JAY1',
  title: 'Jay Example 1',
  designer: 'Jay Richardson',
  credit: 'Design: Jay Richardson, imported for Open ASL by Delta99',
  place: 'Carentan, France',
  date: 'June 1944',
  history: 'These example missions were written by Jay Richardson to illustrate the ASLSK rules. They are not intended to be historically accurate, but they do provide a good introduction to the game. The PDF can be downloaded from this forum post https://boardgamegeek.com/filepage/40482/jay-richardsons-asl-starter-kit-tutorials-properly. See pg 9 of the PDF for the start of this example scenario. This scenario is also used for the Rematch scenario as described starting on pg 15.',
  aftermath: 'n/a',
  victoryText: 'To win this scenario, the Americans must capture hex zF5 by the end of their player turn, otherwise the Germans win. This means that the Americans must either eliminate the German squad and leader, or break them and force them to rout away, and then move an American squad into zF5 to gain control of the hex.',
  notes: ['pg 9 of PDF'],
  boards: [{ board: 'z', position: '0,0' }],
  turns: 1,
  halfFinalTurn: true,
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