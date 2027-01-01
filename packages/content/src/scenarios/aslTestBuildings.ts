import type { ScenarioDef } from '@asl/rules';
import { buildingHexesWhere, hexesWhere } from './areas';

/*
 * Full ASL test beds for the numbered boards' buildings and the fortifications an OB gives (development only, never
 * offered in production). Every force and rule here is test-bed data written for the purpose.
 *
 * - TB41: board 3 with stone rubble placed at ground level in M2 before play (B24.1: the whole hex rubble, its levels gone)
 *   and the SSRs "Falling rubble (B24.12) is NA" and "Bore Sighting is NA" (C6.4). The Germans hold the village, the
 *   Americans enter on Turn 1 at Y1 and I1 and move first.
 * - TB42: board 3 with a German stack set up on Level 2 of the Multi-Story Building M2-N1-N2 (B23.23, B23.421: a card's
 *   "3M2 (2nd Level)"), and the Two Story Houses R3-S3 and R5-R6 (B23.22).
 * - TB43: board 2 with the foxholes and Wire a German OB gives (B27.1: foxholes by total squad capacity; B26.1) and
 *   trenches (B27.5), set up anywhere on board 2; the Russians enter along the east edge.
 */

const BASE = {
  ruleset: 'full-asl',
  product: 'demo',
  place: 'Training ground, Normandy',
  date: '6 June 1944',
  month: 6,
  turns: 5,
  halfFinalTurn: false,
} as const;

const NOTE = 'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.';

export const ASL_TESTBED_RUBBLE_SSR_SCENARIO: ScenarioDef = {
  ...BASE,
  id: 'asl-testbed-rubble-ssr',
  number: 'TB41',
  title: 'TB41 Full ASL Test Bed: Rubble by SSR',
  boards: [{ board: '3', position: '0,0' }],
  firstSide: 'am',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 2, setupFirst: true },
    { side: 'am', name: 'American', nationality: 'am', elr: 5, san: 2 },
  ],
  notes: [NOTE, 'Stone rubble lies at ground level in M2 from the start: the whole hex is rubble and its upper levels are gone (B24.1). Falling Rubble (B24.12) and Bore Sighting (C6.4) are NA.'],
  forces: [
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L91', count: 1 },
        { def: 'ge.467', count: 2, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 1 },
        { def: 'ge.447', count: 2 },
      ],
      setup: { kind: 'area', description: 'set up in any building on/between hexrows N and U', hexes: buildingHexesWhere('3', { rows: ['N', 'U'] }) },
    },
    { id: 'am-y', side: 'am', units: [{ def: 'am.L91', count: 1 }, { def: 'am.747', count: 4 }], setup: { kind: 'enter', turn: 1, edge: 'N', hexes: ['3Y1'], description: 'enter on Turn 1 on hex 3Y1' } },
    { id: 'am-i', side: 'am', units: [{ def: 'am.747', count: 3 }], setup: { kind: 'enter', turn: 1, edge: 'N', hexes: ['3I1'], description: 'enter on Turn 1 on hex 3I1' } },
  ],
  victoryText: 'The Americans win at game end if they Control at least three building hexes on/between hexrows N and U.',
  victory: [{ kind: 'controlHexes', side: 'am', hexes: buildingHexesWhere('3', { rows: ['N', 'U'] }), atLeast: 3, hexesLabel: 'building hexes on/between hexrows N and U' }],
  ssr: [
    { module: 'fires', params: { rubble: [{ hex: '3M2', kind: 'stone' }] }, text: 'Prior to play, place a stone rubble counter at ground level in hex M2.' },
    { module: 'falling-rubble-na', text: 'Falling rubble (B24.12) is NA.' },
    { module: 'bore-sighting-na', text: 'Bore Sighting is NA.' },
  ],
};

export const ASL_TESTBED_UPPER_LEVELS_SCENARIO: ScenarioDef = {
  ...BASE,
  id: 'asl-testbed-upper-levels',
  number: 'TB42',
  title: 'TB42 Full ASL Test Bed: Upper levels',
  boards: [{ board: '3', position: '0,0' }],
  firstSide: 'am',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 2, setupFirst: true },
    { side: 'am', name: 'American', nationality: 'am', elr: 5, san: 2 },
  ],
  notes: [NOTE, 'A German squad, leader and MMG set up on Level 2 of the Multi-Story Building M2-N1-N2 (stairwell M2, B23.23); the Two Story Houses R3-S3 and R5-R6 have a Level 1 in every hex (B23.22).'],
  forces: [
    { id: 'ge-m2', side: 'ge', units: [{ def: 'ge.447', count: 1, withSw: ['ge.MMG'] }, { def: 'ge.L91', count: 1 }], setup: { kind: 'hexes', hexes: ['3M2'], level: 2, description: '3M2 (2nd Level)' } },
    { id: 'ge-r3', side: 'ge', units: [{ def: 'ge.447', count: 1 }], setup: { kind: 'hexes', hexes: ['3R3'] } },
    { id: 'ge-r5', side: 'ge', units: [{ def: 'ge.447', count: 1 }], setup: { kind: 'hexes', hexes: ['3R5'] } },
    { id: 'am', side: 'am', units: [{ def: 'am.L91', count: 1 }, { def: 'am.747', count: 4 }], setup: { kind: 'area', description: 'set up on/between hexrows X and CC', hexes: hexesWhere('3', { rows: ['X', 'CC'] }) } },
  ],
  victoryText: 'The Americans win at game end if they Control 3M2.',
  victory: [{ kind: 'controlHexes', side: 'am', hexes: ['3M2'], atLeast: 1 }],
  ssr: [],
};

export const ASL_TESTBED_FORTS_OB_SCENARIO: ScenarioDef = {
  ...BASE,
  id: 'asl-testbed-forts-ob',
  number: 'TB43',
  title: 'TB43 Full ASL Test Bed: Fortifications in the OB',
  place: 'Training ground, Vosges',
  date: '14 January 1945',
  month: 1,
  boards: [{ board: '2', position: '0,0' }],
  firstSide: 'ru',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 2, setupFirst: true },
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 2 },
  ],
  notes: [NOTE, 'The Germans receive 8 squads of foxhole capacity, 8 Wire counters and 2 trenches, set up anywhere on board 2 with their units, hidden or open per A12.33 (B26.1, B27.1, B27.5).'],
  forces: [
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L91', count: 1 },
        { def: 'ge.467', count: 2, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 4 },
      ],
      setup: { kind: 'area', description: 'set up on any whole hex of board 2', hexes: hexesWhere('2', { rows: ['A', 'GG'] }) },
    },
    { id: 'ru', side: 'ru', units: [{ def: 'ru.L91', count: 1 }, { def: 'ru.447', count: 10 }], setup: { kind: 'enter', turn: 1, edge: 'E', description: 'enter on Turn 1 along the east edge' } },
  ],
  victoryText: 'The Russians win at game end if they Control at least two of the level 3 hexes of Hill 621.',
  victory: [{ kind: 'controlHexes', side: 'ru', hexes: hexesWhere('2', { elevation: 3 }), atLeast: 2, hexesLabel: 'level 3 hexes of Hill 621' }],
  ssr: [
    {
      module: 'fortifications',
      params: { side: 'ge', foxholes: 8, wire: 8, trenches: 2, within: 'setup', rule: 'the OB' },
      text: 'The Germans receive 8 squads of foxhole capacity (any mix of 1S, 2S and 3S counters, B27.1), 8 Wire counters and 2 trenches; they are set up on board 2 with the German units, hidden or open per A12.33.',
    },
  ],
};

export const ASL_BUILDINGS_SCENARIOS: ScenarioDef[] = [ASL_TESTBED_RUBBLE_SSR_SCENARIO, ASL_TESTBED_UPPER_LEVELS_SCENARIO, ASL_TESTBED_FORTS_OB_SCENARIO];
for (const s of ASL_BUILDINGS_SCENARIOS) s.devOnly = true;
