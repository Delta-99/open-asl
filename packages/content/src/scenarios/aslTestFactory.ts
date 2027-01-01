import type { ScenarioDef } from '@asl/rules';
import { hexesWhere } from './areas';

/** The nine hexes of board 1's building X3 (W4, W5, X2-X5, Y3-Y5; stairwells X3 and X5): a 2½-level Factory by SSR. */
export const FACTORY_X3_HEXES = ['1W4', '1W5', '1X2', '1X3', '1X4', '1X5', '1Y3', '1Y4', '1Y5'];

/**
 * The Factory test bed (full ASL B23.74-B23.743): board 1, hexrows O-GG, building X3 a Factory by SSR. The Russians hold the
 * Factory; the Germans set up in the buildings around it with a PzKpfw IVH, and attack into it. Not an MMP scenario and not
 * balanced: development data only, hidden in production (`devOnly`).
 */
export const ASL_TESTBED_FACTORY_SCENARIO: ScenarioDef = {
  id: 'asl-testbed-factory',
  ruleset: 'full-asl',
  product: 'demo',
  number: 'TB36',
  title: 'TB36 Full ASL Test Bed: Factory',
  place: 'Training ground, Eastern Front',
  date: '6 October 1942',
  month: 10,
  boards: [{ board: '1', position: '0,0', columns: ['O', 'GG'] }],
  turns: 5,
  halfFinalTurn: false,
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 3, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Building X3 is a Factory (B23.74): one ground Location per hex, a LOS inside it traced within the building with a +1 Hindrance per hex, +1 TEM to fire from within, one MF between its hexes, an AFV moving inside at a quarter of its MP, and Vehicular-Sized Entrances at its stairwells and road hexsides.',
  ],
  forces: [
    {
      id: 'ru',
      side: 'ru',
      units: [
        { def: 'ru.L81', count: 1 },
        { def: 'ru.447', count: 4, withSw: ['ru.LMG'] },
        { def: 'ru.447', count: 2 },
      ],
      setup: { kind: 'area', description: 'set up in building X3', hexes: FACTORY_X3_HEXES },
    },
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L91', count: 1 },
        { def: 'ge.467', count: 5, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.pzivh', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on/east of hexrow AA', hexes: hexesWhere('1', { rows: ['AA', 'GG'] }) },
    },
  ],
  victoryText: 'The Germans win at game end if they Control at least five hexes of building X3.',
  victory: [{ kind: 'controlHexes', side: 'ge', hexes: FACTORY_X3_HEXES, atLeast: 5, hexesLabel: 'hexes of building X3' }],
  ssr: [{ module: 'factory', params: { buildings: ['1X3'] }, text: 'Building X3 is a Factory (B23.74).' }],
};

export const ASL_FACTORY_SCENARIOS: ScenarioDef[] = [ASL_TESTBED_FACTORY_SCENARIO];
// Development data: played on the emulators, never listed for players.
for (const sc of ASL_FACTORY_SCENARIOS) sc.devOnly = true;
