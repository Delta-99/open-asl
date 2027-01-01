import type { AslCard, AslCell, AslItem, AslTable, AslText } from './model';

/*
 * Chapter B divider (and its copy at the back of the ASLRB): the B Terrain Chart, the B32 Railroad Movement Costs
 * Chart, the Original DR summaries and the Smoke summary printed on the divider's back, the terrain tables (fire,
 * rubble, clearance, sewers, cellars, entrenching, climbing, rivers) and the month and wind rows of the scenario aid card.
 *
 * The Terrain Chart is printed as one sheet; here it is split into terrain families, each a lookup grid with the same
 * columns, rows in the chart's order. A name in red is Concealment Terrain (A12.12), as printed; the printed underline
 * (a −1 Rally DRM, A10.61) is shown as "▲" after the name.
 */

const k = (key: AslText): AslCell => ({ k: key });
const red = (key: AslText): AslCell => ({ k: key, red: true });
const dash = '—';

/** The Terrain Chart's columns: Terrain, Example, LOS, TEM, 3 MF costs, 5 MP costs, Kindle/Spread, Fortifiable, Notes. */
const TC_HEAD: AslCell[][] = [
  [
    { v: '', span: 4 },
    { k: 'aslB.tc.h.mf', span: 3 },
    { k: 'aslB.tc.h.mp', span: 5 },
    { v: '', span: 3 },
  ],
  [
    k('aslB.tc.h.terrain'),
    k('aslB.tc.h.example'),
    k('aslB.tc.h.los'),
    k('aslB.tc.h.tem'),
    k('aslB.tc.h.infantry'),
    k('aslB.tc.h.cavalry'),
    k('aslB.tc.h.horse'),
    k('aslB.tc.h.motorcycle'),
    k('aslB.tc.h.ac'),
    k('aslB.tc.h.ft'),
    k('aslB.tc.h.ht'),
    k('aslB.tc.h.truck'),
    k('aslB.tc.h.kindle'),
    k('aslB.tc.h.fort'),
    k('aslB.tc.h.notes'),
  ],
];

/** One Terrain Chart row: the eight entrance costs are Infantry, Cavalry, Horse Drawn, Motorcycle, AC, FT, HT, Truck. */
function tr(
  name: AslCell,
  example: AslCell,
  los: AslCell,
  tem: string,
  costs: [AslCell, AslCell, AslCell, AslCell, AslCell, AslCell, AslCell, AslCell],
  kindle: string,
  fort: AslCell,
  note?: AslText,
): AslCell[] {
  return [name, example, los, tem, ...costs, kindle, fort, note ? k(note) : ''];
}

const tcTable = (rows: AslCell[][]): AslTable => ({
  head: TC_HEAD,
  rows,
  rowHead: true,
  crosshair: true,
});

/** The B Terrain Chart's families, in the chart's row order. Exported for the engine-agreement test. */
export const TERRAIN_CHART_ROWS: AslCell[][][] = [
  // Open ground, roads, bridges, runways, sewers (B1-B8)
  [
    tr(
      k('aslB.tc.t.open'),
      '1B1',
      dash,
      'FFMO: −1*',
      ['1', '1', '1', '3', '3', '1', '1', '4'],
      dash,
      k('aslB.tc.f.yes'),
      'aslB.tc.n.open',
    ),
    tr(
      k('aslB.tc.t.shellholes'),
      '2U6',
      dash,
      '+1 ©*',
      ['1 or 2*', '2', '2', '2 + COT X', '2 + COT', 'COT', 'COT', '4 + COT'],
      dash,
      k('aslB.tc.f.yes'),
      'aslB.tc.n.shellholes',
    ),
    tr(
      k('aslB.tc.t.road'),
      '1Y10/1Z8',
      dash,
      'DOT*',
      ['1', '1', '1', '½', '½ [BU:1]', '½ [BU:1]', '½ [BU:1]', '½ [BU:1]'],
      dash,
      k('aslB.tc.f.pvNoEntHip'),
      'aslB.tc.n.road',
    ),
    tr(
      k('aslB.tc.t.sunkenRoad'),
      '14T3',
      k('aslB.tc.l.depression'),
      'FFMO: −1*',
      ['2 R', '2 R', 'NA R D', 'NA R', 'NA R D', 'NA R D', 'NA R D', 'NA R D'],
      dash,
      k('aslB.tc.f.noEntrench'),
      'aslB.tc.n.crest',
    ),
    tr(
      k('aslB.tc.t.elevatedRoad'),
      '13L5',
      k('aslB.tc.l.levelOne'),
      'FFMO: −1*',
      ['2 R', '2 R', 'NA R D', '6 X R P', 'NA R D', '5 R D', '5 R D', 'NA R D'],
      dash,
      k('aslB.tc.f.noEntrench'),
      'aslB.tc.n.haNa',
    ),
    tr(
      k('aslB.tc.t.bridge'),
      '5Y8',
      k('aslB.tc.l.hindrance'),
      'FFMO: −1*/+1',
      ['NA R', 'NA R', 'NA R', 'NA R', 'NA R D', 'NA R D', 'NA R D', 'NA R D'],
      dash,
      k('aslB.tc.f.noEntHip'),
      'aslB.tc.n.bridge',
    ),
    tr(
      k('aslB.tc.t.runway'),
      '14M6',
      dash,
      '−1*',
      ['1 R', '1 R', '1 R', '3 R', '3 R', '1 R', '1 R', '4 R'],
      dash,
      k('aslB.tc.f.wireRoadblock'),
      'aslB.tc.n.runway',
    ),
    tr(
      k('aslB.tc.t.sewer'),
      '1D5/1E4',
      '—*',
      '−2/NA',
      ['ALL@', 'NA', 'NA', 'NA', 'NA', 'NA', 'NA', 'NA'],
      dash,
      k('aslB.tc.f.no'),
      'aslB.tc.n.sewer',
    ),
  ],
  // Walls, hedges, bocage, hills, cliffs (B9-B11)
  [
    tr(
      k('aslB.tc.t.wall'),
      '2H1/2I1',
      k('aslB.tc.l.halfLevel'),
      '+2/+1 ©',
      ['1 + COT', '1 + COT', 'NA', 'NA P', 'NA', '1 + COT', 'NA', 'NA'],
      dash,
      dash,
    ),
    tr(
      k('aslB.tc.t.hedge'),
      '2T1/2U2',
      k('aslB.tc.l.halfLevel'),
      '+1/0 ©',
      ['1 + COT', '1 + COT', 'NA', 'NA P', '3 + COT B', '1 + COT', '2 + COT B', 'NA'],
      dash,
      dash,
    ),
    tr(
      k('aslB.tc.t.bocage'),
      '2T1/2U2',
      k('aslB.tc.l.levelOne'),
      '+2/+1 ©',
      ['2 + COT', 'NA', 'NA', 'NA', 'NA', 'Z + COT B', 'NA', 'NA'],
      dash,
      dash,
    ),
    tr(
      k('aslB.tc.t.hillsideWall'),
      '25X4-X5/25U3-U4',
      k('aslB.tc.l.halfLevel'),
      '+2 or +1* © / +1 or 0* ©',
      ['W', 'W', 'NA', 'W', 'W', 'W', 'W', 'NA'],
      dash,
      dash,
      'aslB.tc.n.hillsideWall',
    ),
    tr(
      k('aslB.tc.t.cactusHedge'),
      k('aslB.tc.e.ssr'),
      k('aslB.tc.l.halfLevel'),
      '+1/0 ©',
      ['Y', 'NA', 'NA', 'W', 'W', 'W', 'W', 'NA'],
      dash,
      dash,
      'aslB.tc.n.cactusHedge',
    ),
    tr(
      k('aslB.tc.t.hill'),
      '2E8',
      k('aslB.tc.l.levels14'),
      'DOT*',
      ['DOT h', 'DOT h', 'DOT h', 'DOT H', 'DOT H', 'DOT H', 'DOT H', 'DOT H'],
      dash,
      k('aslB.tc.f.yes'),
      'aslB.tc.n.hill',
    ),
    tr(
      k('aslB.tc.t.cliff'),
      '2W5/2V4',
      dash,
      '−2/NA*',
      [k('aslB.tc.climb'), 'NA', 'NA', 'NA', 'NA', 'NA', 'NA', 'NA'],
      dash,
      dash,
      'aslB.tc.n.cliff',
    ),
  ],
  // Vegetation, marsh, crags, graveyards (B12-B18, B35)
  [
    tr(
      red('aslB.tc.t.brush'),
      '12AA10',
      k('aslB.tc.l.hindrance'),
      '0',
      ['2 R', '2 R', '2 R', '4 R', '4 R', '2 R', '2 R', '6 R'],
      '9/6',
      k('aslB.tc.f.yes'),
      'aslB.tc.n.brush',
    ),
    tr(
      red('aslB.tc.t.vineyard'),
      k('aslB.tc.e.ssr'),
      k('aslB.tc.l.inhHindrance'),
      '0',
      ['2 R', '2 R', '2 R', '4 R', '4 B R', '2 B R', '2 B R', '6 B R'],
      '9/6',
      k('aslB.tc.f.yesF'),
    ),
    tr(
      red('aslB.tc.t.woods'),
      '1C9',
      k('aslB.tc.l.levelOne'),
      '+1/−1',
      ['2 R', '4 C R', 'ALL B R', 'NA P R', 'ALL B R', 'ALL B*/Z D R', 'ALL B R', 'ALL B R'],
      '9/7',
      k('aslB.tc.f.yes'),
      'aslB.tc.n.woods',
    ),
    tr(
      red('aslB.tc.t.orchard'),
      '6F5',
      k('aslB.tc.l.orchard'),
      '0',
      ['1', '1', '1', '3 R', '3 R', '1 R', '1 R', '4 R'],
      '11/9',
      k('aslB.tc.f.yes'),
      'aslB.tc.n.orchard',
    ),
    tr(
      red('aslB.tc.t.cactusPatch'),
      k('aslB.tc.e.ssr'),
      k('aslB.tc.l.inhHalfLevel'),
      '+1',
      ['3 R', '3 R', '3 R', '9 R', '9 R', '3 R', '3 R', '12 R'],
      '12/10',
      k('aslB.tc.f.yesF'),
      'aslB.tc.n.cactusPatch',
    ),
    tr(
      red('aslB.tc.t.oliveGrove'),
      k('aslB.tc.e.ssr'),
      k('aslB.tc.l.olive'),
      '+1',
      ['2 R', '2 R', '2 R', '6 R', '6 R', '2 R', '2 R', '8 R'],
      '11/9',
      k('aslB.tc.f.yesF'),
      'aslB.tc.n.oliveGrove',
    ),
    tr(
      red('aslB.tc.t.grain'),
      '3K9',
      k('aslB.tc.l.grain'),
      '0',
      ['1½', '1½', '1½', '4', '4', '1', '1', '5'],
      '10/6',
      dash,
      'aslB.tc.n.grain',
    ),
    tr(
      red('aslB.tc.t.marsh'),
      '7G2',
      k('aslB.tc.l.hindrance'),
      '0*',
      ['ALL@ [2]', 'ALL C [2]', 'NA', 'NA [P]', 'NA', 'NA', 'NA', 'NA'],
      dash,
      k('aslB.tc.f.no'),
      'aslB.tc.n.marsh',
    ),
    tr(
      k('aslB.tc.t.crag'),
      '15X9',
      k('aslB.tc.l.inhHindrance'),
      '+1',
      ['2', '4 C', 'NA', 'NA', 'NA', 'NA', 'NA', 'NA'],
      dash,
      k('aslB.tc.f.wireOnly'),
    ),
    tr(
      k('aslB.tc.t.graveyard'),
      '12W4',
      k('aslB.tc.l.inhHindrance'),
      '+1',
      ['1', '2 C', 'NA [1]', '4 [1]', 'NA [1]', 'Z B [1]', 'NA [1]', 'NA [1]'],
      dash,
      k('aslB.tc.f.yes'),
      'aslB.tc.n.graveyard',
    ),
    tr(
      red('aslB.tc.t.lightWoods'),
      k('aslB.tc.e.ssr'),
      k('aslB.tc.l.lightWoods'),
      '+1/−1',
      ['2 R', '4 C R', 'ALL B R', 'NA P R', 'ALL B R', 'ALL B**/z D R', 'ALL B**/z D R', 'ALL B R'],
      '9/7',
      k('aslB.tc.f.yes'),
      'aslB.tc.n.lightWoods',
    ),
  ],
  // Gullies, streams, water, valleys (B19-B22, B33)
  [
    tr(
      k('aslB.tc.t.gully'),
      '5Y3',
      k('aslB.tc.l.depression'),
      'DOT',
      ['2*', '2*', 'ALL', '4 + COT', '4 + COT', '2 + COT', '3 + COT', '6 + COT BB'],
      dash,
      k('aslB.tc.f.yes'),
      'aslB.tc.n.gully',
    ),
    tr(
      k('aslB.tc.t.stream'),
      '13N6',
      k('aslB.tc.l.depression'),
      'DOT',
      [
        '*2/3/4 ◆',
        '*2/3/4',
        'ALL BB',
        '4 + COT X ◆',
        '4 + COT BB',
        '2 + COT BB',
        '3 + COT BB',
        '6 + COT BB',
      ],
      dash,
      k('aslB.tc.f.mineWire'),
      'aslB.tc.n.stream',
    ),
    tr(
      k('aslB.tc.t.waterObstacle'),
      '7E2',
      k('aslB.tc.l.levelMinus1'),
      'FFMO: −1*',
      ['ALL*@', 'ALL*', 'ALL*', 'NA', 'NA', 'NA', 'NA', 'NA'],
      dash,
      k('aslB.tc.f.no'),
      'aslB.tc.n.waterObstacle',
    ),
    tr(
      k('aslB.tc.t.valley'),
      '24P8',
      k('aslB.tc.l.levelMinus1'),
      'DOT',
      ['DOT', 'DOT', 'DOT', 'DOT', 'DOT', 'DOT', 'DOT', 'DOT'],
      dash,
      k('aslB.tc.f.yes'),
      'aslB.tc.n.valley',
    ),
    tr(
      red('aslB.tc.t.streamWoods'),
      '47F6',
      k('aslB.tc.l.streamWoods'),
      '+1/−1* [FFMO: −1]',
      [
        '4/5/6 [2/3/4] ◆',
        '4/5/6 [2/3/4]',
        'M [ALL]',
        'NA P ◆ [7]',
        'M [7]',
        'M B/Z + 3 [3]',
        'M [4]',
        'M [10]',
      ],
      '9/7',
      k('aslB.tc.f.mineWire'),
      'aslB.tc.n.streamCrest',
    ),
    tr(
      red('aslB.tc.t.streamBrush'),
      'StMM11',
      k('aslB.tc.l.streamBrush'),
      '0* [FFMO: −1]',
      [
        '4/5/6 [2/3/4] ◆',
        '4/5/6 [2/3/4]',
        'M [ALL]',
        '11 ◆ [7]',
        '11 [7]',
        '5 [3]',
        '6 [4]',
        '16 [10]',
      ],
      '9/6',
      k('aslB.tc.f.mineWire'),
      'aslB.tc.n.streamCrest',
    ),
    tr(
      red('aslB.tc.t.streamOrchard'),
      'StLL14',
      k('aslB.tc.l.streamOrchard'),
      '0*** [FFMO: −1]',
      [
        '3/4/5 [2/3/4] ◆',
        '3/4/5 [2/3/4]',
        'M [ALL]',
        '10 ◆ [7]',
        '10 [7]',
        '4 [3]',
        '5 [4]',
        '14 [10]',
      ],
      '11/9',
      k('aslB.tc.f.mineWire'),
      'aslB.tc.n.streamOrchard',
    ),
  ],
  // Buildings, rubble, fire, fortifications, towers, debris, wrecks (B23-B30, B34, B36, B37, D10)
  [
    tr(
      red('aslB.tc.t.woodenBuilding'),
      '1C7',
      k('aslB.tc.l.building'),
      '+2(+1*)',
      ['2', 'NA', 'NA', 'NA P', 'NA', 'Z B', 'NA', 'NA'],
      '7/8',
      k('aslB.tc.f.minesOnly'),
      'aslB.tc.n.woodenBuilding',
    ),
    tr(
      red('aslB.tc.t.stoneBuilding'),
      '1J2',
      k('aslB.tc.l.building'),
      '+3(+1*)',
      ['2', 'NA', 'NA', 'NA P', 'NA', 'Z B', 'NA', 'NA'],
      '8/9',
      k('aslB.tc.f.minesOnly'),
      'aslB.tc.n.stoneBuilding',
    ),
    tr(
      red('aslB.tc.t.rubble'),
      k('aslB.tc.e.counter'),
      k('aslB.tc.l.inhHalfLevel'),
      '+2 or +3*',
      ['3', 'NA', 'NA', 'NA P', 'NA', 'Z B', 'NA', 'NA'],
      '*',
      k('aslB.tc.f.no'),
      'aslB.tc.n.rubble',
    ),
    tr(
      k('aslB.tc.t.blaze'),
      k('aslB.tc.e.counter'),
      k('aslB.tc.l.smoke'),
      'DOT*',
      ['NA', 'NA', 'NA', 'NA', 'NA', 'NA', 'NA', 'NA'],
      dash,
      dash,
      'aslB.tc.n.blaze',
    ),
    tr(
      k('aslB.tc.t.wire'),
      k('aslB.tc.e.counter'),
      dash,
      'DOT',
      ['COT', 'NA', 'NA', 'NA', '4 + COT B', '2 + COT B', '4 + COT B', '4 + COT B'],
      dash,
      dash,
      'aslB.tc.n.wire',
    ),
    tr(
      k('aslB.tc.t.entrenchment'),
      k('aslB.tc.e.counter'),
      dash,
      '+2/+4 ©',
      [
        'COT*',
        '1 + COT',
        '1 + COT [NA]',
        '2 + COT [NA]',
        '2 + COT [NA]',
        'COT [B]',
        'COT [NA]',
        '4 + COT [NA]',
      ],
      dash,
      dash,
      'aslB.tc.n.entrenchment',
    ),
    tr(
      k('aslB.tc.t.minefield'),
      k('aslB.tc.e.recorded'),
      dash,
      'DOT*',
      ['COT', 'COT', 'COT', 'COT', 'COT', 'COT', 'COT', 'COT'],
      dash,
      dash,
      'aslB.tc.n.minefield',
    ),
    tr(
      k('aslB.tc.t.roadblock'),
      k('aslB.tc.e.counter'),
      k('aslB.tc.l.halfLevel'),
      '+2/+1',
      ['1 + COT', '1 + COT', 'NA', 'NA', 'NA', 'NA', 'NA', 'NA'],
      dash,
      dash,
      'aslB.tc.n.roadblock',
    ),
    tr(
      red('aslB.tc.t.pillbox'),
      k('aslB.tc.e.counter'),
      dash,
      'LOS*',
      ['COT**', 'COT', 'COT', 'COT', 'COT', 'COT', 'COT', 'COT'],
      dash,
      dash,
      'aslB.tc.n.pillbox',
    ),
    tr(
      k('aslB.tc.t.tower'),
      'PB C9',
      k('aslB.tc.l.ssr'),
      'DOT [0*]',
      [k('aslB.tc.towerMf'), 'NA', 'NA', 'NA P', 'NA', 'Z B', 'NA', 'NA'],
      'DOT [7/8]',
      k('aslB.tc.f.minesOnlyNo'),
      'aslB.tc.n.tower',
    ),
    tr(
      red('aslB.tc.t.pfzVineyard'),
      k('aslB.tc.e.counter'),
      k('aslB.tc.l.inhHindrance'),
      '0',
      ['2 R', '2 R', '2 R', '4 R', '4 B R', '2 B R', '2 B R', '6 B R'],
      '9/6',
      k('aslB.tc.f.yesF'),
    ),
    tr(
      k('aslB.tc.t.pfzOpen'),
      k('aslB.tc.e.counter'),
      dash,
      'FFMO: −1*',
      ['1', '1', '1', '3', '3', '1', '1', '4'],
      dash,
      k('aslB.tc.f.yes'),
      'aslB.tc.n.open',
    ),
    tr(
      red('aslB.tc.t.debris'),
      k('aslB.tc.e.counter'),
      k('aslB.tc.l.inhHindrance'),
      '+1',
      ['2', 'NA', 'NA', 'NA P', 'NA', 'zz B', 'NA', 'NA'],
      dash,
      k('aslB.tc.f.yes'),
    ),
    tr(
      k('aslB.tc.t.wreck'),
      k('aslB.tc.e.counter'),
      k('aslB.tc.l.inhHindrance'),
      '+1 ©',
      ['COT', 'COT', 'DOT +1*', 'DOT', 'DOT +1*', 'DOT +1*', 'DOT +1*', 'DOT +1*'],
      dash,
      dash,
      'aslB.tc.n.wreck',
    ),
  ],
  // Railroads (B32)
  [
    [
      k('aslB.tc.t.railroads'),
      k('aslB.tc.e.overlays'),
      k('aslB.tc.l.railroads'),
      'FFMO: −1*',
      { k: 'aslB.tc.seeRr', span: 8 },
      dash,
      k('aslB.tc.f.noEntrench'),
      k('aslB.tc.n.railroads'),
    ],
    tr(
      red('aslB.tc.t.railCars'),
      k('aslB.tc.e.overlaysCounter'),
      k('aslB.tc.l.railCars'),
      '+2',
      ['2', 'NA', 'NA', 'NA P', 'NA', 'NA', 'NA', 'NA'],
      '8/9',
      k('aslB.tc.f.noEntrench'),
      'aslB.tc.n.railCars',
    ),
    tr(
      red('aslB.tc.t.wreckedRailCars'),
      k('aslB.tc.e.counter'),
      k('aslB.tc.l.inhHalfLevel'),
      '+2',
      ['3', 'NA', 'NA', 'NA P', 'NA', 'Z B', 'NA', 'NA'],
      '7/8',
      k('aslB.tc.f.no'),
      'aslB.tc.n.wreckedRailCars',
    ),
  ],
];

const TC_TITLES: AslText[] = [
  'aslB.tc.fam.open',
  'aslB.tc.fam.hedges',
  'aslB.tc.fam.vegetation',
  'aslB.tc.fam.water',
  'aslB.tc.fam.buildings',
  'aslB.tc.fam.railroads',
];

const terrainChartCards: AslCard[] = TERRAIN_CHART_ROWS.map((rows, i) => ({
  title: TC_TITLES[i]!,
  ref: 'B',
  wide: true,
  blocks: [{ table: tcTable(rows) }],
}));

const KEY_CARD: AslCard = {
  title: 'aslB.key.title',
  ref: 'B',
  wide: true,
  blocks: [
    { note: 'aslB.key.red' },
    {
      bullets: [
        { lead: '▲', text: 'aslB.key.rally', ref: 'A10.61' },
        { lead: '†', text: 'aslB.key.indirect' },
        { lead: '*, **, ***', text: 'aslB.key.stars' },
        { lead: '■', text: 'aslB.key.inherent', ref: 'B.6' },
        { lead: '@', text: 'aslB.key.at' },
        { lead: '◆', text: 'aslB.key.deepStream' },
        { lead: '©', text: 'aslB.key.copy' },
        { lead: '[ ]', text: 'aslB.key.brackets' },
        { lead: 'B', text: 'aslB.key.b' },
        { lead: 'BB', text: 'aslB.key.bb' },
        { lead: 'C', text: 'aslB.key.c' },
        { lead: 'COT', text: 'aslB.key.cot' },
        { lead: 'D', text: 'aslB.key.d' },
        { lead: 'DOT', text: 'aslB.key.dot' },
        { lead: 'f', text: 'aslB.key.f', ref: 'F.1, F.1B' },
        { lead: 'FFMO', text: 'aslB.key.ffmo' },
        { lead: 'h', text: 'aslB.key.h' },
        { lead: 'H', text: 'aslB.key.hh' },
        { lead: 'M', text: 'aslB.key.m' },
        { lead: 'NA', text: 'aslB.key.na' },
        { lead: 'P', text: 'aslB.key.p' },
        { lead: 'Pv', text: 'aslB.key.pv' },
        { lead: 'R', text: 'aslB.key.r' },
        { lead: 'W', text: 'aslB.key.w' },
        { lead: 'X', text: 'aslB.key.x' },
        { lead: 'Y', text: 'aslB.key.y' },
        { lead: 'Z', text: 'aslB.key.zz1' },
        { lead: 'z', text: 'aslB.key.z' },
        { lead: 'zz', text: 'aslB.key.zz' },
      ],
    },
  ],
};

const RR_CARD: AslCard = {
  title: 'aslB.rr.title',
  ref: 'B32',
  wide: true,
  blocks: [
    {
      table: {
        head: [
          [{ v: '' }, { k: 'aslB.tc.h.mf', span: 3 }, { k: 'aslB.tc.h.mp', span: 5 }],
          [
            k('aslB.tc.h.terrain'),
            k('aslB.tc.h.infantry'),
            k('aslB.tc.h.cavalry'),
            k('aslB.tc.h.horse'),
            k('aslB.tc.h.motorcycle'),
            k('aslB.tc.h.ac'),
            k('aslB.tc.h.ft'),
            k('aslB.tc.h.ht'),
            k('aslB.tc.h.truck'),
          ],
        ],
        rowHead: true,
        crosshair: true,
        rows: [
          [
            'GLRR',
            '1 [DOT]',
            '1 [1 + COT]',
            '2 [1 + COT]',
            '2 [1 + COT]',
            '3 [2 + COT]',
            '2 [1 + COT]',
            '2 [1 + COT]',
            '5 [5 + COT]',
          ],
          [
            'EmRR D',
            '1 [DOT]',
            '1 [1 + COT]',
            '2 [1 + COT]',
            '2 L [2 + COT]',
            '3 L [3 + COT]',
            '2 L [2 + COT]',
            '2 L [2 + COT]',
            '5 L [6 + COT]',
          ],
          [
            'ElRR D O',
            '1 [h]',
            '1 [h1]',
            '2 [h1]',
            '2 L [NA]',
            '3 L [NA]',
            '2 L [5 + COT B]',
            '2 L [5 + COT B1]',
            '5 L [NA]',
          ],
          [
            'SuRR D S',
            '1 [1 + COT]',
            '1 [2 + COT]',
            '2 [NA]',
            '2 [NA]',
            '3 [NA]',
            '2 [NA]',
            '2 [NA]',
            '5 [NA]',
          ],
        ],
      },
    },
    { note: 'aslB.rr.reading' },
    {
      bullets: [
        { lead: 'p', text: 'aslB.rr.p' },
        { lead: 'B', text: 'aslB.rr.b' },
        { lead: 'B1', text: 'aslB.rr.b1' },
        { lead: 'COT', text: 'aslB.key.cot' },
        { lead: 'D', text: 'aslB.rr.d' },
        { lead: 'DOT', text: 'aslB.rr.dot' },
        { lead: 'h', text: 'aslB.rr.h' },
        { lead: 'h1', text: 'aslB.rr.h1' },
        { lead: 'L', text: 'aslB.rr.l' },
        { lead: 'O', text: 'aslB.rr.o', ref: 'B6.4-.431' },
        { lead: 'S', text: 'aslB.rr.s', ref: 'B4.43' },
      ],
    },
  ],
};

const COLORED_DR_CARD: AslCard = {
  title: 'aslB.cdr.title',
  wide: true,
  blocks: [
    { note: 'aslB.cdr.reading' },
    {
      table: {
        rowHead: true,
        rows: [
          [{ v: '≤ 0', red: true }, k('aslB.cdr.le0'), 'B23.41'],
          ['1', k('aslB.cdr.d1'), 'D3.2, A9.2, C2.24, A22.6111, B26.53, A11.13'],
          ['2', k('aslB.cdr.d2'), 'D3.2, A9.2, C2.24'],
          ['3', k('aslB.cdr.d3'), 'D3.2, A9.2, C2.24'],
          ['4', k('aslB.cdr.d4'), 'D3.2'],
          ['5', k('aslB.cdr.d5'), 'D3.2, A12.34'],
          ['6', k('aslB.cdr.d6'), 'D3.2, A22.6111, B23.41, A24.31, A12.34'],
          ['1-6', k('aslB.cdr.d16'), 'C12.31, C13.81'],
          [{ v: '≥ 7', red: true }, k('aslB.cdr.ge7'), 'B24.12'],
        ],
      },
    },
  ],
};

const ORIGINAL_DR_CARD: AslCard = {
  title: 'aslB.odr.title',
  blocks: [
    { sub: 'aslB.odr.twelve' },
    {
      bullets: [
        { text: 'aslB.odr.12.redMp', ref: 'D2.51' },
        { text: 'aslB.odr.12.atmm', ref: 'C13.74' },
        { text: 'aslB.odr.12.collapse', ref: 'B25.66' },
        { text: 'aslB.odr.12.ccDefWithdraw', ref: 'A11.22' },
        { text: 'aslB.odr.12.ccVehicle', ref: 'A11.621' },
        { text: 'aslB.odr.12.climbers', ref: 'B11.41' },
        { text: 'aslB.odr.12.dud', ref: 'A23.4, C7.35' },
        { text: 'aslB.odr.12.flail', ref: 'B28.71' },
        { text: 'aslB.odr.12.gusts', ref: 'B25.651' },
        { text: 'aslB.odr.12.boobyC', ref: 'B28.9' },
        { text: 'aslB.odr.12.clearance', ref: 'B24.74' },
        { text: 'aslB.odr.12.ammo', ref: 'A19.131' },
        { text: 'aslB.odr.12.mc', ref: 'A10.31' },
        { text: 'aslB.odr.12.ovr', ref: 'D7.17' },
        { text: 'aslB.odr.12.pf', ref: 'C13.36' },
        { text: 'aslB.odr.12.rally', ref: 'A10.64' },
      ],
    },
    { sub: 'aslB.odr.eleven' },
    {
      bullets: [
        { text: 'aslB.odr.11.russian' },
        { text: 'aslB.odr.11.flail', ref: 'B28.72' },
        { text: 'aslB.odr.11.booby', ref: 'B28.9' },
        { text: 'aslB.odr.11.clearance', ref: 'B24.74' },
        { text: 'aslB.odr.11.rcl', ref: 'C12.4' },
        { text: 'aslB.odr.11.pf', ref: 'C13.36' },
      ],
    },
    { sub: 'aslB.odr.two' },
    {
      bullets: [
        { text: 'aslB.odr.2.ccWithdraw', ref: 'A11.22' },
        { text: 'aslB.odr.2.ch', ref: 'C3.7' },
        { text: 'aslB.odr.2.phone', ref: 'C1.23' },
        { text: 'aslB.odr.2.improbable', ref: 'C3.6' },
        { text: 'aslB.odr.2.leader', ref: 'A18.12, A18.11' },
        { text: 'aslB.odr.2.hob', ref: 'A15.1' },
        { text: 'aslB.odr.2.scrounge', ref: 'A20.552' },
        { text: 'aslB.odr.2.unlikely', ref: 'A7.309, A11.501' },
        { text: 'aslB.odr.2.wind', ref: 'B25.65' },
      ],
    },
    { sub: 'aslB.odr.doubles' },
    {
      bullets: [
        { text: 'aslB.odr.dbl.cower', ref: 'A7.9' },
        { text: 'aslB.odr.dbl.multiple', ref: 'C3.8' },
        { text: 'aslB.odr.dbl.bombardment', ref: 'C1.82' },
      ],
    },
  ],
};

const SMOKE_CARD: AslCard = {
  title: 'aslB.smoke.title',
  ref: 'A24',
  wide: true,
  blocks: [
    {
      table: {
        head: [
          [
            k('aslB.smoke.h.type'),
            k('aslB.smoke.h.use'),
            k('aslB.smoke.h.mild'),
            k('aslB.smoke.h.heavy'),
          ],
        ],
        rowHead: true,
        rows: [
          [k('aslB.smoke.t.smoke3'), k('aslB.smoke.u.smoke3'), 'A', 'B'],
          [k('aslB.smoke.t.disp2'), k('aslB.smoke.u.disp2'), 'C', 'B'],
          [k('aslB.smoke.t.gray2'), k('aslB.smoke.u.gray2'), dash, 'D'],
          [k('aslB.smoke.t.wp2'), k('aslB.smoke.u.wp2'), 'E', 'B'],
          [k('aslB.smoke.t.dispWp1'), k('aslB.smoke.u.dispWp1'), 'F', 'B'],
          [k('aslB.smoke.t.grayWp1'), k('aslB.smoke.u.grayWp1'), dash, 'D'],
          [k('aslB.smoke.t.grenades'), k('aslB.smoke.u.grenades'), 'G', 'H'],
          [k('aslB.smoke.t.blaze'), k('aslB.smoke.u.blaze'), 'I, K', 'J'],
        ],
      },
    },
    {
      bullets: [
        { lead: '1', text: 'aslB.smoke.n1', ref: 'A24.4' },
        { lead: '2', text: 'aslB.smoke.n2', ref: 'A24.4' },
        { lead: '3', text: 'aslB.smoke.n3', ref: 'A24.61' },
        { lead: '4', text: 'aslB.smoke.n4', ref: 'A24.11' },
        { lead: '5', text: 'aslB.smoke.n5', ref: 'A24.31' },
        { lead: 'A', text: 'aslB.smoke.a', ref: 'A24.61' },
        { lead: 'B', text: 'aslB.smoke.b', ref: 'A24.6' },
        { lead: 'C', text: 'aslB.smoke.c', ref: 'A24.61' },
        { lead: 'D', text: 'aslB.smoke.d', ref: 'A24.6' },
        { lead: 'E', text: 'aslB.smoke.e', ref: 'A24.61' },
        { lead: 'F', text: 'aslB.smoke.f', ref: 'A24.61' },
        { lead: 'G', text: 'aslB.smoke.g', ref: 'A24.1' },
        { lead: 'H', text: 'aslB.smoke.h', ref: 'A24.6' },
        { lead: 'I', text: 'aslB.smoke.i', ref: 'B25.2' },
        { lead: 'J', text: 'aslB.smoke.j', ref: 'B25.63' },
        { lead: 'K', text: 'aslB.smoke.k', ref: 'A24.4' },
      ],
    },
  ],
};

const SPREAD_CARD: AslCard = {
  title: 'aslB.spread.title',
  ref: 'B25.6',
  blocks: [
    {
      table: {
        head: [[k('aslB.spread.h.dr'), k('aslB.spread.h.terrain')]],
        rowHead: true,
        rows: [
          ['≥ 10', k('aslB.spread.t10')],
          ['≥ 9', k('aslB.spread.t9')],
          ['≥ 8', k('aslB.spread.t8')],
          ['≥ 7', k('aslB.spread.t7')],
          ['≥ 6', k('aslB.spread.t6')],
        ],
      },
    },
    { note: 'aslB.spread.once' },
    { sub: 'aslB.spread.drmTitle' },
    {
      drm: [
        { v: '+1', label: 'aslB.spread.higher' },
        { v: '−1', label: 'aslB.spread.lower' },
        { v: '−2', label: 'aslB.spread.notAttached' },
        { v: '−1', label: 'aslB.spread.fortified', note: 'aslB.spread.flameOnly' },
        { v: '+x', label: 'aslB.spread.ec', ref: 'B25.5', note: 'aslB.spread.flameOnly' },
        { v: '+y', label: 'aslB.spread.wind', ref: 'B25.64' },
      ],
    },
  ],
};

const KINDLING_CARD: AslCard = {
  title: 'aslB.kindle.title',
  ref: 'B25.11',
  blocks: [
    { bullets: [{ text: 'aslB.kindle.flame' }, { text: 'aslB.kindle.prep' }] },
    {
      drm: [
        { v: '+x', label: 'aslB.kindle.ec', ref: 'B25.5' },
        { v: '−1', label: 'aslB.kindle.hs' },
        { v: '−2', label: 'aslB.kindle.smc' },
        { v: '+2', label: 'aslB.kindle.mol' },
      ],
    },
    { sub: 'aslB.kindle.numbers' },
    {
      table: {
        head: [[k('aslB.kindle.h.k'), k('aslB.kindle.h.terrain')]],
        rowHead: true,
        rows: [
          ['7', k('aslB.kindle.k7')],
          ['8', k('aslB.kindle.k8')],
          ['9', k('aslB.kindle.k9')],
          ['10', k('aslB.kindle.k10')],
          ['11', k('aslB.kindle.k11')],
          ['12', k('aslB.kindle.k12')],
        ],
      },
    },
    {
      drm: [
        { v: '−1', label: 'aslB.kindle.fortified' },
        { v: '−x', label: 'aslB.kindle.leadership' },
      ],
    },
    { note: 'aslB.kindle.ecNa' },
  ],
};

const FIRES_CARD: AslCard = {
  title: 'aslB.fires.title',
  ref: 'B25.12-.13',
  blocks: [
    {
      bullets: [
        { leadText: 'aslB.fires.ftLead', text: 'aslB.fires.ft', ref: 'B25.12' },
        { leadText: 'aslB.fires.heLead', text: 'aslB.fires.he', ref: 'B25.13' },
      ],
    },
  ],
};

const EC_CARD: AslCard = {
  title: 'aslB.ec.title',
  ref: 'B25.5',
  blocks: [
    {
      table: {
        head: [[k('aslB.ec.h.dr'), k('aslB.ec.h.ec'), k('aslB.ec.h.drm')]],
        rowHead: true,
        rows: [
          ['≤ 0', k('aslB.ec.snow'), '−3'],
          ['1', k('aslB.ec.mud'), '−3'],
          ['2', k('aslB.ec.wet'), '−2'],
          ['3', k('aslB.ec.moist'), '−1'],
          ['4', k('aslB.ec.moderate'), '0'],
          ['5', k('aslB.ec.dry'), '+1'],
          ['≥ 6', k('aslB.ec.veryDry'), '+2'],
        ],
      },
    },
    { sub: 'aslB.ec.monthTitle' },
    {
      table: {
        head: [
          [
            k('aslB.ec.h.month'),
            k('aslB.ec.m.jan'),
            k('aslB.ec.m.feb'),
            k('aslB.ec.m.mar'),
            k('aslB.ec.m.apr'),
            k('aslB.ec.m.may'),
            k('aslB.ec.m.jun'),
            k('aslB.ec.m.jul'),
            k('aslB.ec.m.aug'),
            k('aslB.ec.m.sep'),
            k('aslB.ec.m.oct'),
            k('aslB.ec.m.nov'),
            k('aslB.ec.m.dec'),
          ],
        ],
        rowHead: true,
        crosshair: true,
        rows: [
          [
            k('aslB.ec.h.monthDrm'),
            '−3',
            '−3',
            '−2',
            '−1',
            '0',
            '+1',
            '+2',
            '+2',
            '+1',
            '0',
            '−1',
            '−2',
          ],
          [
            k('aslB.ec.h.seasonal'),
            'Ø',
            'Ø',
            'Ø',
            'P O',
            'P O',
            'G O',
            'G O',
            'G O',
            'G O',
            'O',
            'Ø',
            'Ø',
          ],
        ],
      },
    },
    { note: 'aslB.ec.seasonalKey' },
  ],
};

const WIND_FORCE_CARD: AslCard = {
  title: 'aslB.wind.title',
  ref: 'B25.63',
  blocks: [
    {
      table: {
        head: [[k('aslB.wind.h.dr'), k('aslB.wind.h.force')]],
        rowHead: true,
        rows: [
          ['1-3', k('aslB.wind.none')],
          ['4-5', k('aslB.wind.mild')],
          ['6', k('aslB.wind.heavy')],
        ],
      },
    },
    {
      bullets: [
        { leadText: 'aslB.wind.mildLead', text: 'aslB.wind.mildEffect', ref: 'B25.64' },
        { leadText: 'aslB.wind.heavyLead', text: 'aslB.wind.heavyEffect', ref: 'B25.63' },
        { leadText: 'aslB.wind.gustsLead', text: 'aslB.wind.gustsEffect', ref: 'B25.651' },
      ],
    },
    { sub: 'aslB.wind.aidTitle' },
    {
      bullets: [
        { leadText: 'aslB.wind.noneLead', text: 'aslB.wind.aidNone' },
        { leadText: 'aslB.wind.mildLead', text: 'aslB.wind.aidMild', ref: 'A24.4' },
        { leadText: 'aslB.wind.heavyLead', text: 'aslB.wind.aidHeavy', ref: 'E3.75' },
      ],
    },
    { note: 'aslB.wind.aidChange' },
  ],
};

const WIND_CHANGE_CARD: AslCard = {
  title: 'aslB.change.title',
  ref: 'B25.65',
  blocks: [
    { note: 'aslB.change.when' },
    {
      table: {
        head: [[k('aslB.change.h.dr'), k('aslB.change.h.result')]],
        rowHead: true,
        rows: [
          ['1', k('aslB.change.d1')],
          ['2', k('aslB.change.d2')],
          ['3', k('aslB.change.d3')],
          ['4', k('aslB.change.d4')],
          ['5', k('aslB.change.d5')],
          ['6', k('aslB.change.d6')],
        ],
      },
    },
    { note: 'aslB.change.note' },
  ],
};

const RUBBLE_CARD: AslCard = {
  title: 'aslB.rubble.title',
  ref: 'B24.11',
  blocks: [
    {
      bullets: [
        { text: 'aslB.rubble.allows' },
        { leadText: 'aslB.rubble.drLead', text: 'aslB.rubble.dr' },
        { leadText: 'aslB.rubble.lowerLead', text: 'aslB.rubble.lower' },
        { leadText: 'aslB.rubble.upperLead', text: 'aslB.rubble.upper', ref: 'B24.12' },
      ],
    },
  ],
};

const CLEARANCE_CARD: AslCard = {
  title: 'aslB.clear.title',
  ref: 'B24.7',
  blocks: [
    { note: 'aslB.clear.what' },
    {
      drm: [
        { v: '−1', label: 'aslB.clear.squad' },
        { v: '−1', label: 'aslB.clear.extra', note: 'aslB.clear.heroNote' },
        { v: '+y', label: 'aslB.clear.leader' },
        { v: '−2', label: 'aslB.clear.sapper', note: 'aslB.clear.mineOnly' },
        { v: '−5', label: 'aslB.clear.bulldozer', note: 'aslB.clear.dozerOnly' },
        { v: '+x', label: 'aslB.clear.labor' },
        { v: '+z', label: 'aslB.clear.ec', ref: 'B25.5', note: 'aslB.clear.flameOnly' },
      ],
    },
  ],
};

const SEWER_CARD: AslCard = {
  title: 'aslB.sewer.title',
  ref: 'B8.42',
  blocks: [
    {
      table: {
        head: [[k('aslB.sewer.h.dr'), k('aslB.sewer.h.action')]],
        rowHead: true,
        rows: [
          ['≤ 4', k('aslB.sewer.le4')],
          ['5-6', k('aslB.sewer.d56')],
          ['≥ 7', k('aslB.sewer.ge7')],
        ],
      },
    },
    {
      drm: [
        { v: '−1', label: 'aslB.sewer.friendly' },
        { v: '−1', label: 'aslB.sewer.noLos' },
        { v: '+1', label: 'aslB.sewer.lost' },
        { v: '+1', label: 'aslB.sewer.enemyMmc' },
        { v: '+1', label: 'aslB.sewer.adjacent' },
      ],
    },
  ],
};

const SMALL_TABLES_CARD: AslCard = {
  title: 'aslB.misc.title',
  blocks: [
    { sub: 'aslB.climb.title' },
    {
      table: {
        head: [[k('aslB.climb.h.dr'), k('aslB.climb.h.result')]],
        rowHead: true,
        rows: [
          ['10-11', k('aslB.climb.noMove')],
          ['≥ 12', k('aslB.climb.elim')],
        ],
      },
    },
    { drm: [{ v: '+1', label: 'aslB.climb.weather', ref: 'B11.41' }] },
    { sub: 'aslB.entrench.title' },
    {
      bullets: [{ text: 'aslB.entrench.when', ref: 'B27.11' }, { text: 'aslB.entrench.squad' }],
    },
    {
      drm: [
        { v: '+1', label: 'aslB.entrench.crew' },
        { v: '−1', label: 'aslB.entrench.russian' },
      ],
    },
    { sub: 'aslB.cellar.title' },
    {
      bullets: [
        { text: 'aslB.cellar.bog', ref: 'B23.41' },
        { text: 'aslB.cellar.rubbled' },
        { text: 'aslB.cellar.cellar' },
      ],
    },
  ],
};

const RIVER_CARD: AslCard = {
  title: 'aslB.river.title',
  ref: 'B21.121',
  blocks: [
    {
      table: {
        head: [[k('aslB.river.h.dr'), '≤ 1', '2-3', '4-5', '≥ 6']],
        rowHead: true,
        rows: [
          [
            k('aslB.river.force'),
            k('aslB.river.heavy'),
            { k: 'aslB.river.moderate', span: 2 },
            k('aslB.river.slow'),
          ],
          [
            k('aslB.river.depth'),
            k('aslB.river.flooded'),
            { k: 'aslB.river.deep', span: 2 },
            k('aslB.river.fordable'),
          ],
          [
            k('aslB.river.stream'),
            k('aslB.river.flooded'),
            k('aslB.river.deep'),
            k('aslB.river.shallow'),
            k('aslB.river.dry'),
          ],
        ],
      },
    },
    { note: 'aslB.river.ec' },
  ],
};

export const TERRAIN_CARDS: AslItem[] = [
  ...terrainChartCards,
  KEY_CARD,
  RR_CARD,
  EC_CARD,
  KINDLING_CARD,
  SPREAD_CARD,
  FIRES_CARD,
  WIND_FORCE_CARD,
  WIND_CHANGE_CARD,
  RUBBLE_CARD,
  CLEARANCE_CARD,
  SEWER_CARD,
  SMALL_TABLES_CARD,
  RIVER_CARD,
  SMOKE_CARD,
  COLORED_DR_CARD,
  ORIGINAL_DR_CARD,
];
