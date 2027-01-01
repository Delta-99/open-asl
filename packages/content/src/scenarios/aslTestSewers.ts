import type { ScenarioDef } from '@asl/rules';
import { hexesWhere } from './areas';

/** Board 1's Manhole buildings in the middle of the board, the test bed's objective. */
export const SEWER_OBJECTIVES = ['1K5', '1L7', '1N4', '1Q3', '1Q6'];

/**
 * The Sewers test bed (full ASL B8.1-B8.5): board 1, sewers usable by SSR with the Russians granted Sewer Movement (the
 * provision classic cards A, B and C offer as balance), the Germans able to enter only behind a leader passing a 4TC. The
 * Russians hold the Manhole buildings in hexrows H-Q; the Germans attack from hexrow W eastward. Not an MMP scenario and
 * not balanced: development data only, hidden in production (`devOnly`).
 */
export const ASL_TESTBED_SEWERS_SCENARIO: ScenarioDef = {
  id: 'asl-testbed-sewers',
  ruleset: 'full-asl',
  product: 'demo',
  number: 'TB44',
  title: 'TB44 Full ASL Test Bed: Sewers',
  place: 'Training ground, Eastern Front',
  date: '6 October 1942',
  month: 10,
  boards: [{ board: '1', position: '0,0' }],
  turns: 5,
  halfFinalTurn: false,
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 3, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Sewers are usable (B8.1): every black-circle hex and every paved road hex with three road hexsides is a Manhole. The Russians may use Sewer Movement; a German stack enters only behind a leader passing a 4TC (B8.4).',
  ],
  forces: [
    {
      id: 'ru',
      side: 'ru',
      units: [
        { def: 'ru.L81', count: 1 },
        { def: 'ru.447', count: 3, withSw: ['ru.LMG'] },
        { def: 'ru.447', count: 3 },
      ],
      setup: { kind: 'area', description: 'set up in hexrows H-Q', hexes: hexesWhere('1', { rows: ['H', 'Q'] }) },
    },
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L91', count: 1 },
        { def: 'ge.L81', count: 1 },
        { def: 'ge.467', count: 5, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
      ],
      setup: { kind: 'area', description: 'set up on/east of hexrow W', hexes: hexesWhere('1', { rows: ['W', 'GG'] }) },
    },
  ],
  victoryText: 'The Germans win at game end if they Control at least three of the buildings K5, L7, N4, Q3 and Q6.',
  victory: [{ kind: 'controlHexes', side: 'ge', hexes: SEWER_OBJECTIVES, atLeast: 3, hexesLabel: 'Manhole buildings' }],
  ssr: [{ module: 'sewers', params: { sides: ['ru'] }, text: 'Sewers are usable; the Russians have Sewer Movement capability (B8.1, B8.4).' }],
};

export const ASL_SEWERS_SCENARIOS: ScenarioDef[] = [ASL_TESTBED_SEWERS_SCENARIO];
// Development data: played on the emulators, never listed for players.
for (const sc of ASL_SEWERS_SCENARIOS) sc.devOnly = true;
