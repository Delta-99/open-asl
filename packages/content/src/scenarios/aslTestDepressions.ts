import type { ScenarioDef } from '@asl/rules';
import { hexesWhere } from './areas';

/** Board 5's three stone bridges over its gully, the test bed's objective (ASLRB B6). */
export const DEPRESSION_OBJECTIVES = ['5Y8', '5Z9', '5EE2'];

/**
 * The Depressions test bed (full ASL A6.3, B6, B19, B20): board 5's gully and its three stone bridges, board 22's stream
 * below it, deep by SSR. The Russians hold the gully; the Germans, with tanks, a halftrack and a truck, attack across the
 * stream from board 22. Not an MMP scenario and not balanced: development data only, hidden in production (`devOnly`).
 */
export const ASL_TESTBED_DEPRESSIONS_SCENARIO: ScenarioDef = {
  id: 'asl-testbed-depressions',
  ruleset: 'full-asl',
  product: 'demo',
  number: 'TB45',
  title: 'TB45 Full ASL Test Bed: Gullies, Streams and Bridges',
  place: 'Training ground, Eastern Front',
  date: '20 June 1942',
  month: 6,
  boards: [
    { board: '5', position: '0,0' },
    { board: '22', position: '0,1' },
  ],
  turns: 5,
  halfFinalTurn: false,
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 3, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Depressions (A6.3, B19, B20): board 5 gully and its bridges (B6), board 22 stream, deep by SSR (B20.43): Infantry entering it become CX; a vehicle leaving it takes a Bog DR (B20.46, D8.21) and may suffer Underbelly Hits (D4.3).',
  ],
  forces: [
    {
      id: 'ru',
      side: 'ru',
      units: [
        { def: 'ru.L91', count: 1 },
        { def: 'ru.L80', count: 1 },
        { def: 'ru.447', count: 2, withSw: ['ru.LMG'] },
        { def: 'ru.447', count: 1, withSw: ['ru.MMG'] },
        { def: 'ru.447', count: 3 },
      ],
      setup: { kind: 'area', description: 'set up on board 5 hexrows R-GG', hexes: hexesWhere('5', { rows: ['R', 'GG'] }) },
    },
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L91', count: 1 },
        { def: 'ge.L81', count: 1 },
        { def: 'ge.467', count: 4, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 2 },
        { def: 'ge.pziiin', count: 2 },
        { def: 'ge.spw2511', count: 1 },
        { def: 'ge.opel', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on board 22', hexes: hexesWhere('22', {}) },
    },
  ],
  victoryText: 'The Germans win at game end if they Control at least two of the bridge hexes 5Y8, 5Z9 and 5EE2.',
  victory: [{ kind: 'controlHexes', side: 'ge', hexes: DEPRESSION_OBJECTIVES, atLeast: 2, hexesLabel: 'bridge hexes' }],
  ssr: [{ module: 'stream', params: { depth: 'deep' }, text: 'The stream is deep (B20.43).' }],
};

/** Board 2's two cliff-ringed Level 2 hilltops, the cliff test bed's objective (ASLRB B11). */
export const CLIFF_OBJECTIVES = ['2T6', '2U4'];

/**
 * The Cliffs test bed (full ASL B11, B11.4 Climbing): board 2's Level 2 hills at 2R2, 2S7, 2T6, 2U4 and 2W5, ringed by
 * cliff hexsides. The Russians hold the hilltops; the Germans start at the foot of the cliffs and Climb. Not an MMP scenario
 * and not balanced: development data only, hidden in production (`devOnly`).
 */
export const ASL_TESTBED_CLIFFS_SCENARIO: ScenarioDef = {
  id: 'asl-testbed-cliffs',
  ruleset: 'full-asl',
  product: 'demo',
  number: 'TB45CL',
  title: 'TB45CL Full ASL Test Bed: Cliffs and Climbing',
  place: 'Training ground, Eastern Front',
  date: '20 June 1942',
  month: 6,
  boards: [{ board: '2', position: '0,0' }],
  turns: 5,
  halfFinalTurn: false,
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 3, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Cliffs (B11): only Good Order Infantry cross a cliff hexside, by Climbing (B11.4): all MF, a Falling DR each MPh (B11.41), Hazardous Movement (B11.42), fire only in the AFPh (B11.431), the advance off the Climb counter in the APh (B11.432).',
  ],
  forces: [
    {
      id: 'ru',
      side: 'ru',
      units: [
        { def: 'ru.L80', count: 1 },
        { def: 'ru.447', count: 1, withSw: ['ru.LMG'] },
        { def: 'ru.447', count: 2 },
      ],
      setup: { kind: 'area', description: 'set up on the hilltops 2R2, 2S7, 2T6, 2U4, 2W5', hexes: ['2R2', '2S7', '2T6', '2U4', '2W5'] },
    },
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L81', count: 1 },
        { def: 'ge.467', count: 3, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 3 },
      ],
      setup: { kind: 'area', description: 'set up at the foot of the cliffs', hexes: ['2R1', '2S2', '2S3', '2R7', '2S8', '2T7', '2T5', '2U6', '2U7', '2U3', '2U5', '2V3', '2V4', '2V5', '2W4'] },
    },
  ],
  victoryText: 'The Germans win at game end if they Control at least one of the hilltops 2T6 and 2U4.',
  victory: [{ kind: 'controlHexes', side: 'ge', hexes: CLIFF_OBJECTIVES, atLeast: 1, hexesLabel: 'hilltops' }],
  ssr: [],
};

export const ASL_DEPRESSION_SCENARIOS: ScenarioDef[] = [ASL_TESTBED_DEPRESSIONS_SCENARIO, ASL_TESTBED_CLIFFS_SCENARIO];
// Development data: played on the emulators, never listed for players.
for (const sc of ASL_DEPRESSION_SCENARIOS) sc.devOnly = true;
