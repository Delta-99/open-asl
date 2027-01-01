import type { ScenarioDef } from '@asl/rules';
import { hexesWhere, multiHexBuildingsWhere } from './areas';

/** The multi-hex stone buildings of board u's village (hexrows I-P): I3-I5, K4-K5, L3-M3, L5-M5, L8-M9, M7-N7, P2-P3. */
export const TESTBED_VC_BUILDINGS = multiHexBuildingsWhere('u', { rows: ['I', 'P'], terrain: 'building-stone' });
/** Board u's Level 1 hill hexes (hexrows C-H). */
export const TESTBED_HILL_HEXES = hexesWhere('u', { elevation: 1 });

/**
 * Open ASL's own development scenario for the Full ASL ruleset (not an MMP scenario and no real
 * battle): it is only offered in the Full ASL lobby, which is itself behind the development gate.
 * Board u has every terrain the Chapter A work starts with (stone and wooden buildings with upper
 * levels, a level-1 hill, woods, brush, orchards, roads).
 *
 * The Russians hold the hill and the stone village west of hexrow Q; the Germans set up in the woods
 * and brush east of hexrow R and attack across the open ground, so the fighting reaches the
 * multi-level buildings, the orchards and the hill that the later Chapter A steps (levels, Bypass,
 * LOS heights, fortified buildings) are tested on. Every force and rule here is test-bed data, written
 * for the purpose; nothing is taken from a scenario card. Dev fixtures that jump to set positions in
 * this scenario are in `packages/content/src/fixtures.ts`. Both sides have ELR 1 and SAN 7 so that ELR failures
 * and sniper activations come up often in play tests.
 */
export const ASL_TESTBED_SCENARIO: ScenarioDef = {
  id: 'asl-testbed',
  ruleset: 'full-asl',
  product: 'demo',
  number: 'TB1',
  title: 'TB1 Full ASL Test Bed',
  place: 'Training ground, Eastern Front',
  boards: [{ board: 'u', position: '0,0' }],
  turns: 5,
  halfFinalTurn: false,
  month: 8,
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 1, san: 7, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 1, san: 7 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced. Its forces and rules change as the Chapter A work lands.',
    'Each side has a SAN of 7 and places its Sniper counter before play, the DEFENDER first (A14.2). A TH, MC, TC, IFT or Entrenching DR of 7 made in a fire phase or the MPh calls for the other side\'s Sniper dr, whose 1 or 2 its owner may forfeit to reposition the counter (A14.1, A14.2), else a Random Location DR from the counter finds the target (A14.2, A14.21) and the dr resolves the attack: a 1 eliminates a SMC or the enemy Sniper, breaks a MMC or STUNs a CE crew; a 2 wounds a SMC, pins a MMC or the enemy Sniper, or Stuns a CE crew; every broken unit there is DM (A14.3, A14.31, A10.62). Then the side attacked may make a Sniper Check with its unpinned Good Order units there that have not fired or moved: they become TI, and a Final DR of 2 or less eliminates the Sniper (its SAN one lower), a 3 pins it (A14.4).',
  ],
  forces: [
    {
      id: 'ru',
      side: 'ru',
      units: [
        { def: 'ru.L91', count: 1 },
        { def: 'ru.L70', count: 1 },
        { def: 'ru.458', count: 1, withSw: ['ru.MMG'] },
        { def: 'ru.458', count: 1 },
        { def: 'ru.447', count: 1, withSw: ['ru.HMG'] },
        { def: 'ru.447', count: 1, withSw: ['ru.LMG'] },
        { def: 'ru.447', count: 1 },
        { def: 'ru.527', count: 1 },
        { def: 'ru.426', count: 2 },
      ],
      setup: { kind: 'area', description: 'set up on/between hexrows C and P', hexes: hexesWhere('u', { rows: ['C', 'P'] }) },
    },
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L92', count: 1 },
        { def: 'ge.L80', count: 1 },
        { def: 'ge.838', count: 1, withSw: ['ge.FT', 'ge.DC'] },
        { def: 'ge.548', count: 1 },
        { def: 'ge.467', count: 1, withSw: ['ge.HMG'] },
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 1, withSw: ['ge.LMG'] },
        { def: 'ge.447', count: 2 },
      ],
      setup: { kind: 'area', description: 'set up on/between hexrows S and GG', hexes: hexesWhere('u', { rows: ['S', 'GG'] }) },
    },
  ],
  victoryText:
    'Test bed victory: the Germans win at game end if they Control at least four of the seven multi-hex stone buildings on/between hexrows I and P, and at least two Level 1 hill hexes.',
  victory: [
    {
      kind: 'all',
      side: 'ge',
      of: [
        { kind: 'controlBuildings', side: 'ge', buildings: TESTBED_VC_BUILDINGS, atLeast: 4 },
        { kind: 'controlHexes', side: 'ge', hexes: TESTBED_HILL_HEXES, atLeast: 2, hexesLabel: 'Level 1 hill hexes' },
      ],
    },
  ],
  ssr: [
    {
      module: 'fortified-buildings',
      params: { side: 'ru', count: 4, unit: 'location', exact: true, within: 'setup' },
      text: 'Before setting up, the Russian player secretly designates exactly four building Locations in hexes of the Russian setup area as Fortified Building Locations (B23.911); an upper level may be fortified only above a fortified ground level (B23.912).',
    },
    {
      module: 'hidden-units',
      params: { side: 'ru', quota: 1, notOpenGround: true, rule: 'SSR 2' },
      text: 'One Russian squad (or its equivalent) may set up using HIP (A12.3) in a hex that is not Open Ground.',
    },
    {
      module: 'fortifications',
      params: { side: 'ru', foxholes: 3, trenches: 2, wire: 2, roadblocks: 1, pillboxes: [{ capacity: 1, ca: 3, nca: 5 }], mines: { factors: 12, known: 6, dummies: 1, at: true }, within: 'setup', rule: 'SSR 3' },
      text: 'The Russians receive 3 squads of foxhole capacity, two trenches, two Wire counters, 12 A-P minefield factors (which may be exchanged for A-T mines, B28.5), 6 Known minefield factors with one Dummy Minefield counter, one roadblock and one 1+3+5 pillbox. They are set up in the Russian setup area with the Russian units, hidden or open per A12.33; minefields are recorded (B28.1).',
    },
  ],
};

/**
 * The test bed with fires already burning (full ASL B25) and the conditions a fire needs: EC Very Dry, a Mild Breeze
 * blowing north-east (hexside 5 of the hex grid), a Blaze in M3 (stone, ground), a Flame in L3 and burning woods at T2,
 * and K4 already stone rubble. Everything else is the test bed. Dev fixtures for spreading fire, collapse and Flame
 * clearance start here, where no die is needed to get a fire going.
 */
export const ASL_TESTBED_FIRE_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-fire',
  number: 'TB2',
  title: 'TB2 Full ASL Test Bed: Fire',
  ec: 'veryDry',
  weather: { wind: { from: 'SW', force: 'breeze', dir: 5 } },
  notes: [...ASL_TESTBED_SCENARIO.notes!, 'Fires burn at the start: a Blaze in M3 and the T2 woods, a Flame in L3, rubble in K4; the EC are Very Dry and a Mild Breeze blows north-east, so that Fire spreads fast.'],
  ssr: [
    ...ASL_TESTBED_SCENARIO.ssr,
    {
      module: 'fires',
      params: { blazes: ['uM3', 'uT2'], flames: ['uL3'], rubble: [{ hex: 'uK4', kind: 'stone' }] },
      text: 'M3 and the T2 woods are ablaze and L3 holds a Flame at the start; K4 is stone rubble. Environmental Conditions are Very Dry and a Mild Breeze blows toward the north-east.',
    },
  ],
};

/**
 * The test bed for minefields (full ASL B28): the Germans add a PzKpfw IVF2 and a PSW 234/1; the Russians have more
 * minefield factors (18 recorded, 24 Known: room for a Known belt, B28.46) and Booby Trap capability Level A on board u
 * (B28.9), Russians set up in P10 or O10 begin broken (for rout through and round minefields); the Known minefield the Russians put in N9 has a Trail Break from its O9 hexside to its M10 one, as if cleared. The German 8-3-8s are Sappers
 * (B28.8, A1.5).
 */
export const ASL_TESTBED_MINES_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-mines',
  number: 'TB3',
  title: 'TB3 Full ASL Test Bed: Minefields',
  forces: ASL_TESTBED_SCENARIO.forces.map((f) => (f.side === 'ge' ? { ...f, units: [...f.units, { def: 'ge.pzivf2', count: 1 }, { def: 'ge.psw2341', count: 1 }] } : f)),
  notes: [...ASL_TESTBED_SCENARIO.notes!, 'Minefields: the Germans add two AFV; the Russians have more mines, Booby Traps on board u and a Trail Break through N9; the German 8-3-8s are Sappers.'],
  ssr: [
    ...ASL_TESTBED_SCENARIO.ssr.map((r) =>
      r.module === 'fortifications'
        ? {
            ...r,
            params: { ...r.params, mines: { factors: 18, known: 24, dummies: 1, at: true } },
            text: 'The Russians receive 3 squads of foxhole capacity, two trenches, two Wire counters, 18 A-P minefield factors (which may be exchanged for A-T mines, B28.5), 24 Known minefield factors with one Dummy Minefield counter, one roadblock and one 1+3+5 pillbox. They are set up in the Russian setup area with the Russian units, hidden or open per A12.33; minefields are recorded (B28.1).',
          }
        : r,
    ),
    {
      module: 'booby-traps',
      params: { side: 'ru', boards: ['u'], level: 'A', rule: 'SSR 4' },
      text: 'The Russians have Booby Trap capability Level A on board u (B28.9): a German Task Check of an Original 11 or 12 on board u causes Casualty Reduction to a unit of its Location.',
    },
    {
      module: 'trail-breaks',
      params: { tbs: [{ hex: 'uN9', sides: [2, 5] }] },
      text: 'N9 holds a Trail Break across its O9 and M10 hexsides (B24.74, B28.61).',
    },
    {
      module: 'set-up-broken',
      params: { side: 'ru', hexes: ['uP10', 'uO10'] },
      text: 'Russian units set up in P10 or O10 begin play broken, under DM.',
    },
    {
      module: 'special-status',
      params: { side: 'ge', defs: ['ge.838'], status: ['sapper'] },
      text: 'German 8-3-8 squads (and their 3-3-8 HS) are Sappers (B28.8): -2 to a mine, Set DC or Wire Clearance DR for each such squad, -1 for each such HS.',
    },
  ],
};

/**
 * The test bed for pillboxes (full ASL B30): the Germans add a PzKpfw IVF2 and a PSW 234/1 (ordnance against a pillbox),
 * the Russians a 45L AT Gun with its crew (a Gun in a pillbox, B30.45); Russians set up in O6 begin broken (a broken unit
 * inside a pillbox, B30.5). The fortification counters are the test bed's.
 */
export const ASL_TESTBED_PILLBOX_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-pillbox',
  number: 'TB4',
  title: 'TB4 Full ASL Test Bed: Pillboxes',
  forces: ASL_TESTBED_SCENARIO.forces.map((f) =>
    f.side === 'ge'
      ? { ...f, units: [...f.units, { def: 'ge.pzivf2', count: 1 }, { def: 'ge.psw2341', count: 1 }, { def: 'ge.468', count: 1, withSw: ['ge.MTR'] }] }
      : { ...f, units: [...f.units, { def: 'ru.228c', count: 1, withSw: ['ru.AT45L'] }] },
  ),
  notes: [...ASL_TESTBED_SCENARIO.notes!, 'Pillboxes: the Germans add two AFV and the Russians a 45L AT Gun with its crew; Russians set up in O6 begin broken.'],
  ssr: [
    ...ASL_TESTBED_SCENARIO.ssr,
    {
      module: 'set-up-broken',
      params: { side: 'ru', hexes: ['uO6'] },
      text: 'Russian units set up in O6 (inside a pillbox there too) begin play broken, under DM.',
    },
  ],
};

/**
 * The test bed for vehicles and the fortification counters (full ASL B27.43, B27.51, B27.52, B9.32, B9.36, C10.3): the
 * Russians add a T-34 M41, which may set up beneath a trench (Hull Down, never moving), and a 45L AT Gun with its crew (to
 * push, and to fire at armor behind the roadblock); the Germans a PzKpfw IVF2, a PSW 234/1 (an Armored Car, slowed by a
 * foxhole), a 4-6-8 with a 50mm Mortar (Area Target Type fire at a hex holding a stopped AFV: SK4 7.11, ASLRB C3.33) and a
 * 2-2-8 crew with an 81mm Mortar (dismantled it is a five PP SW, ASLRB A9.8, C9.2). The fortification counters are the test bed's.
 */
export const ASL_TESTBED_VEHICLES_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-vehicles',
  number: 'TB5',
  title: 'TB5 Full ASL Test Bed: Vehicles and fortifications',
  forces: ASL_TESTBED_SCENARIO.forces.map((f) =>
    f.side === 'ge'
      ? { ...f, units: [...f.units, { def: 'ge.pzivf2', count: 1 }, { def: 'ge.psw2341', count: 1 }, { def: 'ge.468', count: 1, withSw: ['ge.MTR'] }, { def: 'ge.228c', count: 1, withSw: ['ge.MTR81s'] }] }
      : { ...f, units: [...f.units, { def: 'ru.T34M41', count: 1 }, { def: 'ru.228c', count: 1, withSw: ['ru.AT45L'] }] },
  ),
  notes: [...ASL_TESTBED_SCENARIO.notes!, 'Vehicles and fortifications: the Russians add a T-34 M41 (it may set up beneath a trench) and a 45L AT Gun with its crew; the Germans a PzKpfw IVF2, a PSW 234/1, a 4-6-8 with a 50mm Mortar and a 2-2-8 crew with an 81mm Mortar (it may be dismantled, A9.8).'],
};

/**
 * The test bed for Deployment and Recombination (full ASL A1.31, A1.32, A2.9, A2.52, A25.2): the Russians add two 2-2-6 HS
 * (to Recombine, A25.2: Russian squads never Deploy, their HS still Recombine), and the Germans a reinforcement group of an
 * 8-1 and three 4-6-7 entering on Turn 2 along the east edge (A2.9: one of the three may be Deployed at their offboard
 * setup; A2.52: the rest may Deploy offboard under the 8-1 in the German RPh). Everything else is the test bed.
 */
export const ASL_TESTBED_DEPLOY_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-deploy',
  number: 'TB6',
  title: 'TB6 Full ASL Test Bed: Deploy',
  forces: [
    ...ASL_TESTBED_SCENARIO.forces.map((f) => (f.side === 'ru' ? { ...f, units: [...f.units, { def: 'ru.226h', count: 2 }] } : f)),
    {
      id: 'ge-reinforcements',
      side: 'ge',
      group: 'Reinforcements',
      units: [
        { def: 'ge.L81', count: 1 },
        { def: 'ge.467', count: 3 },
      ],
      setup: { kind: 'enter', turn: 2, edge: 'E', description: 'enter on Turn 2 along the east edge' },
    },
  ],
  notes: [...ASL_TESTBED_SCENARIO.notes!, 'Deploy and Recombine: the Russians add two 2-2-6 half-squads; a German 8-1 with three 4-6-7 enters on Turn 2 along the east edge.'],
};

/**
 * The test bed for the movement options (full ASL A4.134 Minimum Move, A4.5 Double Time during the move, A4.63 Dash, A4.15
 * Infantry OVR and A8.312 mandatory TPBF): the Russian 9-1 holds the LMG himself (an armed leader who must TPBF when
 * overrun) and the 4-4-7 that held it goes without; the Germans add a 4-6-7 carrying a HMG and two LMG (6 PP: one MF,
 * so a woods or building hex is a Minimum Move). The setups decide the rest: a leader alone in a building next to the
 * German line is overrun, the road through N8 is Dashed across (dev fixtures in `packages/content/src/fixtures.ts`).
 */
export const ASL_TESTBED_MOVEMENT_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-movement',
  number: 'TB7',
  title: 'TB7 Full ASL Test Bed: Movement',
  forces: ASL_TESTBED_SCENARIO.forces.map((f) =>
    f.side === 'ru'
      ? { ...f, units: f.units.map((u) => (u.def === 'ru.L91' ? { ...u, withSw: ['ru.LMG'] } : u.withSw?.includes('ru.LMG') ? { def: u.def, count: u.count } : u)) }
      : { ...f, units: [...f.units, { def: 'ge.467', count: 1, withSw: ['ge.HMG', 'ge.LMG', 'ge.LMG'] }] },
  ),
  notes: [...ASL_TESTBED_SCENARIO.notes!, 'Movement: the Russian 9-1 carries the LMG; the Germans add a 4-6-7 with a HMG and two LMG (one MF: a Minimum Move into woods or a building).'],
};

/**
 * TB7H: the movement test bed with board u's orchards drawn as shellholes (ASLRB B2), for the shellhole entry options:
 * Infantry pay one MF to enter one as Open Ground (FFMO there during that MPh, no shellhole TEM) or two MF to be in the
 * shellhole (+1 TEM) (B2.4, B1.13), and the same choice in the RtPh: a Russian unit set up in D4 begins broken, beside the E5
 * shellhole on its way to the F4 or E6 building (B2.4: "it may be subject to FFMO (or Interdiction in the RtPh)"). Dev
 * fixtures in `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_SHELLHOLES_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_MOVEMENT_SCENARIO,
  id: 'asl-testbed-shellholes',
  number: 'TB7H',
  title: 'TB7H Full ASL Test Bed: Shellholes',
  notes: [...ASL_TESTBED_MOVEMENT_SCENARIO.notes!, 'Shellholes: every orchard of board u is a shellhole hex instead (B2); Russians set up in D4 begin broken.'],
  ssr: [
    ...ASL_TESTBED_MOVEMENT_SCENARIO.ssr,
    {
      module: 'redraw-terrain',
      params: { terrain: { orchard: 'shellholes' } },
      text: 'Orchards are shellholes: +1 TEM for Infantry not Manhandling, 2 MF to enter, or 1 MF entered as Open Ground (B2.3, B2.4).',
    },
    {
      module: 'set-up-broken',
      params: { side: 'ru', hexes: ['uD4'] },
      text: 'Russian units set up in D4 begin play broken, under DM: their rout to the F4 or E6 building may cross the E5 shellhole hex.',
    },
  ],
};

/**
 * The test bed for overstacking (full ASL A5.1, A5.5, A5.11, A5.12, A5.131, A4.72, A10.51, A10.62): the Germans add an 8-0,
 * a 7-0 and a 9-1 (five SMC in one Location count as a HS, A5.5), a 2-2-8 crew and a 2-4-7 HS (the A5.11 EX: two squads
 * and a crew, then a squad or a HS entering); Russians set up in O6 or O10 begin broken (a rout to an overstacked
 * building, a DM kept in an overstacked woods). The setups decide the rest (dev fixtures in `packages/content/src/fixtures.ts`).
 */
export const ASL_TESTBED_STACKING_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-stacking',
  number: 'TB8',
  title: 'TB8 Full ASL Test Bed: Stacking',
  forces: ASL_TESTBED_SCENARIO.forces.map((f) =>
    f.side === 'ge'
      ? { ...f, units: [...f.units, { def: 'ge.L80', count: 1 }, { def: 'ge.L70', count: 1 }, { def: 'ge.L91', count: 1 }, { def: 'ge.228c', count: 1 }, { def: 'ge.247h', count: 1 }] }
      : f,
  ),
  notes: [...ASL_TESTBED_SCENARIO.notes!, 'Stacking: the Germans add an 8-0, a 7-0, a 9-1, a 2-2-8 crew and a 2-4-7 half-squad; Russians set up in O6 or O10 begin broken.'],
  ssr: [
    ...ASL_TESTBED_SCENARIO.ssr,
    {
      module: 'set-up-broken',
      params: { side: 'ru', hexes: ['uO6', 'uO10'] },
      text: 'Russian units set up in O6 or O10 begin play broken, under DM.',
    },
  ],
};

/**
 * The test bed with British against Germans (full ASL A7.9, A25.45, A1.123, A19.33, A8.31, A7.353, C2.29): Cowering spares
 * British Elite and 1st Line units and every Infantry crew (the 4-5-8, the 4-5-7, the 2-2-8 crew) but not the 2nd Line 4-4-7
 * or the Green 4-3-6, whose presence in a Fire Group doubles the shift. The crew mans a 40mm AA Gun whose IFE it must fire as
 * FPF; the Germans bring a 2-4-7 half-squad with a LMG (FPF with the LMG alone). Board u as the test bed, no fortifications.
 */
export const ASL_TESTBED_BRITISH_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-british',
  number: 'TB9',
  title: 'TB9 Full ASL Test Bed: British',
  place: 'Training ground, Normandy',
  sides: [
    { side: 'br', name: 'British', nationality: 'br', elr: 3, san: 7, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 7 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'British Elite and 1st Line units and crews never cower (A25.45, A1.123); the 4-4-7 and the Green 4-3-6 do.',
  ],
  forces: [
    {
      id: 'br',
      side: 'br',
      units: [
        { def: 'br.L91', count: 1 },
        { def: 'br.L80', count: 1 },
        { def: 'br.458', count: 1, withSw: ['br.MMG'] },
        { def: 'br.457', count: 1, withSw: ['br.LMG'] },
        { def: 'br.457', count: 1 },
        { def: 'br.447', count: 2 },
        { def: 'br.436', count: 1 },
        { def: 'br.228c', count: 1, withSw: ['br.AA40L'] },
      ],
      setup: { kind: 'area', description: 'set up on/between hexrows C and P', hexes: hexesWhere('u', { rows: ['C', 'P'] }) },
    },
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L92', count: 1 },
        { def: 'ge.L80', count: 1 },
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 1, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 1 },
        { def: 'ge.247h', count: 1, withSw: ['ge.LMG'] },
        { def: 'ge.447', count: 2 },
      ],
      setup: { kind: 'area', description: 'set up on/between hexrows S and GG', hexes: hexesWhere('u', { rows: ['S', 'GG'] }) },
    },
  ],
  ssr: [],
};

/**
 * The test bed for the Morale rules (full ASL A10.41, A10.8, A19.12, A19.13, A19.131, A1.23): TB1's board and forces with a
 * Russian 6+1 leader, no fortifications. Both sides have ELR 1, so Disruption (the 4-2-6 and the 6+1 end their Replacement
 * chains) and the underscored German 8-3-8 (ELR 5) come up often; the Russian 4-5-8s are Fanatic and the Germans suffer
 * Ammunition Shortage by SSR.
 */
export const ASL_TESTBED_MORALE_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-morale',
  number: 'TB10',
  title: 'TB10 Full ASL Test Bed: Morale',
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Voluntary Break (A10.41), Disruption (A19.12), the underscored-Morale Replacement (A19.13), Fanaticism (A10.8) and Ammunition Shortage (A19.131) in play.',
  ],
  forces: ASL_TESTBED_SCENARIO.forces.map((f) => (f.side === 'ru' ? { ...f, units: [...f.units, { def: 'ru.L61', count: 1 }] } : f)),
  ssr: [
    {
      module: 'hidden-units',
      params: { side: 'ru', quota: 1, notOpenGround: true, rule: 'SSR 1' },
      text: 'One Russian squad (or its equivalent) may set up using HIP (A12.3) in a hex that is not Open Ground.',
    },
    {
      module: 'fanatic',
      params: { side: 'ru', defs: ['ru.458'], rule: 'SSR 2' },
      text: 'The Russian 4-5-8s are Fanatic (A10.8).',
    },
    {
      module: 'ammo-shortage',
      params: { side: 'ge', rule: 'SSR 3' },
      text: 'The Germans suffer from Ammunition Shortage (A19.131). The circled B# of Guns and vehicles (D3.71) is not in play.',
    },
  ],
};

/**
 * The test bed for Close Combat (full ASL A11.13–A11.41, A19.36): TB1's board and forces, a German 8-1 added, no
 * fortifications. The setup areas touch (the Russians on/between hexrows C and P, the Germans Q and GG), so a CC can
 * start in the first APh. The German 8-3-8 is Stealthy and the Russian 4-5-8s are Lax (Ambush drm -1 and +1); a Russian
 * unit set up in P3 begins broken (a broken unit caught in CC, then bound to Withdraw from Melee), and two German squads
 * may set up hidden (unseen, they force no rout; a Withdrawal into their Location is eliminated).
 */
export const ASL_TESTBED_CC_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-cc',
  number: 'TB11',
  title: 'TB11 Full ASL Test Bed: Close Combat',
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Close Combat in full: Withdrawal from Melee (A11.2), Infiltration (A11.22), the Ambush drm with Stealth and Lax (A11.4, A11.17, A11.18), Ambush Withdrawal (A11.41) and broken units in Melee (A11.16).',
  ],
  forces: ASL_TESTBED_SCENARIO.forces.map((f) =>
    f.side === 'ru'
      ? { ...f, setup: { kind: 'area', description: 'set up on/between hexrows C and P', hexes: hexesWhere('u', { rows: ['C', 'P'] }) } }
      : { ...f, units: [...f.units, { def: 'ge.L81', count: 1 }], setup: { kind: 'area', description: 'set up on/between hexrows Q and GG', hexes: hexesWhere('u', { rows: ['Q', 'GG'] }) } },
  ),
  ssr: [
    {
      module: 'stealthy',
      params: { side: 'ge', defs: ['ge.838'], rule: 'SSR 1' },
      text: 'The German 8-3-8 is Stealthy (A11.17).',
    },
    {
      module: 'lax',
      params: { side: 'ru', defs: ['ru.458'], rule: 'SSR 2' },
      text: 'The Russian 4-5-8s are Lax (A11.18).',
    },
    {
      module: 'set-up-broken',
      params: { side: 'ru', hexes: ['uP3'] },
      text: 'Russian units set up in P3 begin play broken, under DM.',
    },
    {
      module: 'hidden-units',
      params: { side: 'ge', quota: 2, notOpenGround: true, rule: 'SSR 4' },
      text: 'Two German squads (or their equivalent) may set up using HIP (A12.3) in hexes that are not Open Ground.',
    },
  ],
};

/**
 * The test bed for Prisoners (full ASL A20): TB11's touching setup areas, so that broken units meet the enemy early and
 * surrender, and CC comes in the first APh. The Russians add two 4-2-6 Conscripts (Inexperienced: -1 to a capture attempt,
 * A19.35); the Germans a 4-3-6 Conscript, an SS 6-5-8 (never surrenders to Russians, A25.11; may Massacre, A20.4) and a
 * second 4-6-7. The game is won on Casualty VP, prisoners counted as A26.222 and A20.1 say.
 */
export const ASL_TESTBED_PRISONERS_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-prisoners',
  number: 'TB12',
  title: 'TB12 Full ASL Test Bed: Prisoners',
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Prisoners: surrender in the RtPh and No Quarter (A20.21, A20.3), capture in CC (A20.22), Guards and Unarmed units (A20.5), Massacre (A20.4), escape (A20.55), rearming and scrounging (A20.551, A20.552).',
  ],
  forces: ASL_TESTBED_SCENARIO.forces.map((f) =>
    f.side === 'ru'
      ? { ...f, units: [...f.units, { def: 'ru.426', count: 2 }], setup: { kind: 'area', description: 'set up on/between hexrows C and P', hexes: hexesWhere('u', { rows: ['C', 'P'] }) } }
      : {
          ...f,
          units: [...f.units, { def: 'ge.436', count: 1 }, { def: 'ge.658.s', count: 1 }, { def: 'ge.467', count: 1 }],
          setup: { kind: 'area', description: 'set up on/between hexrows Q and GG', hexes: hexesWhere('u', { rows: ['Q', 'GG'] }) },
        },
  ),
  victoryText: 'The Germans win at game end if they have amassed at least 12 Casualty VP; prisoners count when captured, double if still under guard at the end (A26.222, A20.1).',
  victory: [{ kind: 'eliminateCvp', side: 'ge', cvp: 12 }],
  ssr: [
    {
      module: 'set-up-broken',
      params: { side: 'ru', hexes: ['uP9', 'uP10'] },
      text: 'Russian units set up in P9 or P10 begin play broken, under DM.',
    },
    {
      module: 'set-up-broken',
      params: { side: 'ru', hexes: ['uP5'], disrupted: true },
      text: 'Russian units set up in P5 begin play broken and Disrupted (A19.12), under DM.',
    },
    {
      module: 'set-up-broken',
      params: { side: 'ge', hexes: ['uR3'] },
      text: 'German units set up in R3 begin play broken, under DM.',
    },
    {
      module: 'set-up-prisoners',
      params: { side: 'ru', hexes: ['uP1'], guardHex: 'uR3', rule: 'SSR 4' },
      text: 'Russian units set up in P1 begin play as prisoners (A20.5) of a German unit set up in R3.',
    },
    {
      module: 'set-up-prisoners',
      params: { side: 'ge', hexes: ['uQ1'], guardHex: 'uP2', rule: 'SSR 5' },
      text: 'German units set up in Q1 begin play as prisoners (A20.5) of a Russian unit set up in P2.',
    },
    {
      module: 'set-up-prisoners',
      params: { side: 'ge', hexes: ['uQ6'], abandoned: true, rule: 'SSR 6' },
      text: 'German units set up in Q6 begin play as Unarmed units abandoned by the Russians (A20.53).',
    },
  ],
};

/**
 * The test bed for Heat of Battle (full ASL A15, A17): TB1's board and forces with TB11's touching setup areas, so fire,
 * charges and CC come in the first Player Turns. The Russians (Heat of Battle DRM +2) add a 4-2-6 Conscript and a 9-1;
 * the Germans an 8-1, a hero (1-4-9), an SS 6-5-8 (berserk instead of surrendering to Russians, A15.5) and a 4-3-6 with
 * two PSK (a hero may fire one alone, A15.23). The
 * Russian 4-5-8s are Fanatic (a Surrender result is Berserk for them, A15.1). Units set up in given hexes begin berserk,
 * heroic or wounded, so a charge (A15.43), the heroic leader's DRM (A15.24) and carrying a wounded man (A17.2) can be
 * played from the first Player Turn; P2 and P3 are a Fortified Building for a berserk charge to stop beside (B23.922).
 * The game is won on Casualty VP.
 */
export const ASL_TESTBED_HOB_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-hob',
  number: 'TB13',
  title: 'TB13 Full ASL Test Bed: Heat of Battle',
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Heat of Battle: the DR after an Original 2 on a MC or a leader\'s Rally DR (A15.1), heroes and heroic leaders (A15.2-A15.24; two German PSK for a hero firing one alone, A15.23), Battle Hardening (A15.3), berserk units and their charge (A15.4-A15.46), Heat of Battle Surrender (A15.5), wounds and carrying a wounded man (A17).',
  ],
  forces: ASL_TESTBED_SCENARIO.forces.map((f) =>
    f.side === 'ru'
      ? { ...f, units: [...f.units, { def: 'ru.426', count: 1 }, { def: 'ru.L91', count: 1 }], setup: { kind: 'area', description: 'set up on/between hexrows C and P', hexes: hexesWhere('u', { rows: ['C', 'P'] }) } }
      : {
          ...f,
          units: [...f.units, { def: 'ge.L81', count: 1 }, { def: 'ge.hero', count: 1 }, { def: 'ge.658.s', count: 1 }, { def: 'ge.436', count: 1, withSw: ['ge.PSK', 'ge.PSK'] }],
          setup: { kind: 'area', description: 'set up on/between hexrows Q and GG', hexes: hexesWhere('u', { rows: ['Q', 'GG'] }) },
        },
  ),
  victoryText: 'The Germans win at game end if they have amassed at least 12 Casualty VP (A26.2).',
  victory: [{ kind: 'eliminateCvp', side: 'ge', cvp: 12 }],
  ssr: [
    {
      module: 'fortified-buildings',
      params: { side: 'ru', count: 2, unit: 'location', exact: true, within: 'setup' },
      text: 'Before setting up, the Russian player secretly designates exactly two building Locations in hexes of the Russian setup area as Fortified Building Locations (B23.911); an upper level may be fortified only above a fortified ground level (B23.912).',
    },
    {
      module: 'fanatic',
      params: { side: 'ru', defs: ['ru.458'], rule: 'SSR 2' },
      text: 'The Russian 4-5-8s are Fanatic (A10.8).',
    },
    {
      module: 'heroic',
      params: { side: 'ge', defs: ['ge.L92'], rule: 'SSR 3' },
      text: 'The German 9-2 is heroic (A15.21), marked with a Hero counter.',
    },
    {
      module: 'set-up-berserk',
      params: { side: 'ru', hexes: ['uO7', 'uO10'], rule: 'SSR 4' },
      text: 'Russian units set up in O7 or O10 begin play berserk (A15.4).',
    },
    {
      module: 'set-up-berserk',
      params: { side: 'ge', hexes: ['uQ4'], rule: 'SSR 5' },
      text: 'German units set up in Q4 begin play berserk (A15.4).',
    },
    {
      module: 'set-up-wounded',
      params: { side: 'ge', hexes: ['uU4'], rule: 'SSR 6' },
      text: 'German leaders set up in U4 begin play wounded (A17.1).',
    },
  ],
};

/**
 * The test bed for Battlefield Integrity (full ASL A16): both sides start with at least ten squad-equivalents (A16
 * preamble), the card's brackets are the starting OB's MMC BPV (Russian [82], base 9; German [97], base 10), ELR 3 so a
 * drop shows and Replacement still happens. A German reinforcement group (an 8-1, three 4-6-7 and a PzKpfw IVF2) enters
 * on Turn 2 along the east edge: 30 BPV raise the base to 13 (A16.12) and open a regain attempt (A16.3). The Russian T-34
 * M41 starts as Unopposed Armor (the PSW 234/1's 20L AP TK# 6 at 12 hexes less its side AF 6 is 0 < 5) until the PzKpfw
 * IV arrives (75L AP 17 - 6 = 11). Board, setup areas and victory as TB1.
 */
export const ASL_TESTBED_INTEGRITY_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-integrity',
  number: 'TB14',
  title: 'TB14 Full ASL Test Bed: Battlefield Integrity',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 7, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 7 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Battlefield Integrity (A16): the Integrity Base and Casualty Tally, the Integrity Check that lowers a side\'s ELR, Unopposed Armor, and regaining ELR after reinforcements or a leader\'s Battle Hardening.',
  ],
  forces: [
    {
      id: 'ru',
      side: 'ru',
      units: [
        { def: 'ru.L91', count: 1 },
        { def: 'ru.L70', count: 1 },
        { def: 'ru.L61', count: 1 },
        { def: 'ru.458', count: 1, withSw: ['ru.MMG'] },
        { def: 'ru.458', count: 1 },
        { def: 'ru.447', count: 1, withSw: ['ru.HMG'] },
        { def: 'ru.447', count: 1, withSw: ['ru.LMG'] },
        { def: 'ru.447', count: 2 },
        { def: 'ru.527', count: 2 },
        { def: 'ru.426', count: 3 },
        { def: 'ru.228c', count: 1, withSw: ['ru.AT45L'] },
        { def: 'ru.T34M41', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on/between hexrows C and P', hexes: hexesWhere('u', { rows: ['C', 'P'] }) },
    },
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L92', count: 1 },
        { def: 'ge.L80', count: 1 },
        { def: 'ge.838', count: 1, withSw: ['ge.FT', 'ge.DC'] },
        { def: 'ge.548', count: 1 },
        { def: 'ge.467', count: 1, withSw: ['ge.HMG'] },
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 1, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 1 },
        { def: 'ge.447', count: 4 },
        { def: 'ge.psw2341', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on/between hexrows S and GG', hexes: hexesWhere('u', { rows: ['S', 'GG'] }) },
    },
    {
      id: 'ge-reinforcements',
      side: 'ge',
      group: 'Reinforcements',
      units: [
        { def: 'ge.L81', count: 1 },
        { def: 'ge.467', count: 3 },
        { def: 'ge.pzivf2', count: 1 },
      ],
      setup: { kind: 'enter', turn: 2, edge: 'E', description: 'enter on Turn 2 along the east edge' },
    },
  ],
  ssr: [
    {
      module: 'battlefield-integrity',
      params: { bpv: { ru: 82, ge: 97 } },
      text: 'Battlefield Integrity (A16) is in effect for both sides: Russian [82], German [97].',
    },
  ],
};

/**
 * The test bed for concealment (full ASL A12.1-A12.16): OB "?" for both sides (8 Russian, 4 German, 2 more with the German
 * reinforcements), so Dummy stacks, Detection, the Concealment Table's ranges and gain by Cases I, J and K come up. The
 * Russians add a 2-2-8 crew with an emplaced 45L AT Gun and one squad-equivalent set up HIP; a roadblock and 6 A-P mine
 * factors give B9.324 and A12.11's mine showing their ground. The Russian 4-5-8s are Stealthy and the German 4-4-7s Lax, so
 * the A12.122 drm come up. ELR 3, SAN 7, August; the test bed's Victory Conditions.
 */
export const ASL_TESTBED_CONCEALMENT_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-concealment',
  number: 'TB15',
  title: 'TB15 Full ASL Test Bed: Concealment',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 7, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 7 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Concealment (A12): OB "?" counters and Dummy stacks, Detection, loss and gain by the Concealment Table, Right of Inspection.',
  ],
  forces: [
    {
      id: 'ru',
      side: 'ru',
      units: [
        { def: 'ru.L91', count: 1 },
        { def: 'ru.L80', count: 1 },
        { def: 'ru.458', count: 1, withSw: ['ru.MMG'] },
        { def: 'ru.458', count: 1 },
        { def: 'ru.447', count: 1, withSw: ['ru.LMG'] },
        { def: 'ru.447', count: 1, withSw: ['ru.HMG'] },
        { def: 'ru.447', count: 2 },
        { def: 'ru.426', count: 2 },
        { def: 'ru.228c', count: 1, withSw: ['ru.AT45L'] },
      ],
      concealment: 8,
      setup: { kind: 'area', description: 'set up on/between hexrows C and P', hexes: hexesWhere('u', { rows: ['C', 'P'] }) },
    },
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L92', count: 1 },
        { def: 'ge.L81', count: 1 },
        { def: 'ge.838', count: 1, withSw: ['ge.DC'] },
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 1, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 1 },
        { def: 'ge.447', count: 3 },
        { def: 'ge.psw2341', count: 1 },
      ],
      concealment: 4,
      setup: { kind: 'area', description: 'set up on/between hexrows S and GG', hexes: hexesWhere('u', { rows: ['S', 'GG'] }) },
    },
    {
      id: 'ge-reinforcements',
      side: 'ge',
      group: 'Reinforcements',
      units: [
        { def: 'ge.L80', count: 1 },
        { def: 'ge.467', count: 2 },
      ],
      concealment: 2,
      setup: { kind: 'enter', turn: 2, edge: 'E', description: 'enter on Turn 2 along the east edge' },
    },
  ],
  ssr: [
    {
      module: 'hidden-units',
      params: { side: 'ru', quota: 1, notOpenGround: true, rule: 'SSR 1' },
      text: 'One Russian squad (or its equivalent) may set up using HIP (A12.3) in a hex that is not Open Ground.',
    },
    {
      module: 'fortifications',
      params: { side: 'ru', roadblocks: 1, mines: { factors: 6 }, within: 'setup', rule: 'SSR 2' },
      text: 'The Russians receive one roadblock and 6 A-P minefield factors, set up in the Russian setup area, hidden or open per A12.33; minefields are recorded (B28.1).',
    },
    { module: 'stealthy', params: { side: 'ru', defs: ['ru.458'] }, text: 'The Russian 4-5-8 squads are Stealthy (A11.17).' },
    { module: 'lax', params: { side: 'ge', defs: ['ge.447'] }, text: 'The German 4-4-7 squads are Lax (A11.18).' },
  ],
};

/**
 * The test bed for Searching and Mopping Up (full ASL A12.152-A12.154): TB15's forces, setup areas, "?" and Victory
 * Conditions, with what a Search or a Mopping Up finds: two Russian squad-equivalents HIP, one Fortified Building Location,
 * 12 A-P minefield factors and 24 Known factors with a Dummy Minefield counter, a Wire counter and a roadblock (hidden or
 * open per A12.33), Booby Trap capability Level C on board u (so the Search Casualty dr is always open to the Russians), and
 * Russian units set up in I4 beginning broken (a broken unit in a building to surrender when it is secured). The Russian
 * 4-5-8s are Stealthy and the German 4-4-7s Lax, so the Search and Search Casualty drm come up.
 */
export const ASL_TESTBED_SEARCH_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_CONCEALMENT_SCENARIO,
  id: 'asl-testbed-search',
  number: 'TB16',
  title: 'TB16 Full ASL Test Bed: Search',
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Searching and Mopping Up (A12.152-A12.154): hidden units, a Fortified Location, hidden and Dummy minefields, Wire and Booby Traps to find; broken Russians in I4 to surrender.',
  ],
  ssr: [
    {
      module: 'hidden-units',
      params: { side: 'ru', quota: 2, notOpenGround: true, rule: 'SSR 1' },
      text: 'Two Russian squads (or their equivalent) may set up using HIP (A12.3) in hexes that are not Open Ground.',
    },
    {
      module: 'fortified-buildings',
      params: { side: 'ru', count: 1, unit: 'location', exact: true, within: 'setup' },
      text: 'Before setting up, the Russian player secretly designates exactly one building Location in a hex of the Russian setup area as a Fortified Building Location (B23.911).',
    },
    {
      module: 'fortifications',
      params: { side: 'ru', wire: 1, roadblocks: 1, mines: { factors: 12, known: 24, dummies: 1 }, within: 'setup', rule: 'SSR 3' },
      text: 'The Russians receive one Wire counter, one roadblock, 12 A-P minefield factors and 24 Known minefield factors with one Dummy Minefield counter, set up in the Russian setup area, hidden or open per A12.33; minefields are recorded (B28.1).',
    },
    {
      module: 'booby-traps',
      params: { side: 'ru', boards: ['u'], level: 'C', rule: 'SSR 4' },
      text: 'The Russians have Booby Trap capability Level C on board u (B28.9).',
    },
    {
      module: 'set-up-broken',
      params: { side: 'ru', hexes: ['uI4'] },
      text: 'Russian units set up in I4 begin play broken, under DM.',
    },
    { module: 'stealthy', params: { side: 'ru', defs: ['ru.458'] }, text: 'The Russian 4-5-8 squads are Stealthy (A11.17).' },
    { module: 'lax', params: { side: 'ge', defs: ['ge.447'] }, text: 'The German 4-4-7 squads are Lax (A11.18).' },
  ],
};

/**
 * The test bed for concealed vehicles and Guns (full ASL A12.2, A12.11, A12.12, A12.121 vehicle row, A12.3-A12.34): TB15's
 * forces, setup areas, "?" and Victory Conditions, with what the vehicle / unemplaced Gun row of the Concealment Table needs.
 * The Russians add a T-34 M41 and a second 45L AT Gun with its crew; one squad-equivalent and the T-34 may set up HIP in
 * Concealment Terrain (A12.3, the full ASL default; a woods-road or orchard-road hex counts for the T-34, A12.2), and either
 * Gun may set up hidden by A12.34 (out of Concealment Terrain only out of every German LOS). The Germans add a PzKpfw IVF2
 * (with its Smoke Dispenser) and a 2-2-8 crew with a 50L AT Gun, which loses its Emplacement once pushed (C10.3, C11.2). Any
 * OB "?" of either side may be 5/8" (A12.2). Board u's woods-road hexes CC4, DD4, EE5 lie in the German setup area, its
 * orchard-road hexes J5-J8, K8, M6, N5, O5, P4 in the Russian one.
 */
export const ASL_TESTBED_CONCEALMENT_VEHICLES_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_CONCEALMENT_SCENARIO,
  id: 'asl-testbed-concealment-vehicles',
  number: 'TB17',
  title: 'TB17 Full ASL Test Bed: Concealed vehicles and Guns',
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Concealed vehicles and Guns (A12.2): 5/8" "?" and 5/8" Dummy stacks, the vehicle row of the Concealment Table (Cases A, B, D, H, J, K), a hidden T-34 and hidden Guns (A12.3, A12.34).',
  ],
  forces: ASL_TESTBED_CONCEALMENT_SCENARIO.forces.map((f) =>
    f.id === 'ru'
      ? { ...f, units: [...f.units, { def: 'ru.T34M41', count: 1 }, { def: 'ru.228c', count: 1, withSw: ['ru.AT45L'] }] }
      : f.id === 'ge'
        ? { ...f, units: [...f.units, { def: 'ge.pzivf2', count: 1 }, { def: 'ge.228c', count: 1, withSw: ['ge.AT50L'] }] }
        : f,
  ),
  ssr: [
    {
      module: 'hidden-units',
      params: { side: 'ru', quota: 1, rule: 'SSR 1' },
      text: 'One Russian squad (or its equivalent) and the T-34 may set up using HIP in Concealment Terrain (A12.3; a woods-road or orchard-road hex is Concealment Terrain for a vehicle setting up, A12.2). Either Russian Gun may set up hidden per A12.34.',
    },
    ...ASL_TESTBED_CONCEALMENT_SCENARIO.ssr.filter((r) => r.module !== 'hidden-units'),
  ],
};

/**
 * The test bed for Flamethrowers and Molotov Cocktails (full ASL A22): TB5's forces, the Russians with a 2-2-6 half-squad more
 * and MOL capability by special rule (A22.6, A22.61), EC Moderate and no wind, so a Flame from a FT or a MOL's coloured dr
 * neither spreads at once nor is stopped by wet ground. The German 8-3-8 carries the FT and the DC; the PzKpfw IVF2, the
 * Open-Topped PSW 234/1 and the Russian T-34 M41 are the AFVs a FT or a MOL may predesignate (A22.34, A22.612).
 */
export const ASL_TESTBED_FLAME_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_VEHICLES_SCENARIO,
  id: 'asl-testbed-flame',
  number: 'TB18',
  title: 'TB18 Full ASL Test Bed: Flame',
  ec: 'moderate',
  forces: ASL_TESTBED_VEHICLES_SCENARIO.forces.map((f) => (f.side === 'ru' ? { ...f, units: [...f.units, { def: 'ru.226h', count: 1 }] } : f)),
  notes: [
    ...ASL_TESTBED_VEHICLES_SCENARIO.notes!,
    'Flame: the Russians have Molotov Cocktails (A22.6): any Russian Personnel unit may make a MOL Check in a PBF or TPBF attack, adding 4 FP, or vs an AFV a MOL To Kill DR; the German 8-3-8 has the FT and the DC (A22, A23). The Russians add a 2-2-6 half-squad; EC Moderate, no wind.',
  ],
  ssr: [...ASL_TESTBED_VEHICLES_SCENARIO.ssr, { module: 'molotov', params: { side: 'ru', rule: 'SSR 4' }, text: 'The Russians have MOL capability (A22.6).' }],
};

/**
 * The test bed for the Thrown and Set Demolition Charge (full ASL A23.6, A23.7): TB5's forces and fortification counters, with
 * a DC for throwers of each size on both sides (the Germans a 4-6-7 and a 2-4-7 half-squad, the Russians a 4-4-7, two 2-2-6
 * half-squads and an 8-1 leader whose only weapon is a DC, beside the German 8-3-8's DC), and the Russians' Set DC by special rule (A23.7, A23.72): two of their
 * DC set up before play, open or hidden, each with its detonator recorded. EC Moderate, no wind. The added units are forces
 * of their own, so the TB5 units keep their order (and the fixtures' names for them).
 */
export const ASL_TESTBED_DEMOLITION_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_VEHICLES_SCENARIO,
  id: 'asl-testbed-demolition',
  number: 'TB19',
  title: 'TB19 Full ASL Test Bed: Demolition',
  ec: 'moderate',
  forces: [
    ...ASL_TESTBED_VEHICLES_SCENARIO.forces,
    { ...ASL_TESTBED_VEHICLES_SCENARIO.forces.find((f) => f.side === 'ru')!, id: 'ru-dc', units: [{ def: 'ru.447', count: 1, withSw: ['ru.DC'] }, { def: 'ru.226h', count: 2, withSw: ['ru.DC'] }, { def: 'ru.L81', count: 1, withSw: ['ru.DC'] }] },
    { ...ASL_TESTBED_VEHICLES_SCENARIO.forces.find((f) => f.side === 'ge')!, id: 'ge-dc', units: [{ def: 'ge.467', count: 1, withSw: ['ge.DC'] }, { def: 'ge.247h', count: 1, withSw: ['ge.DC'] }] },
  ],
  notes: [
    ...ASL_TESTBED_VEHICLES_SCENARIO.notes!,
    'Demolition: a DC may be Thrown into an ADJACENT Location in LOS in any friendly fire phase or Defensive First Fire, attacking its target at +2 and the thrower\'s own Location at +3 (A23.6); or Set with all of a unit\'s MF and detonated from a subsequent Player Turn by that unit, 2–6 hexes away in LOS, on a NTC: 36 FP at -3, no TEM (A23.7, A23.71). The Germans add a 4-6-7 and a 2-4-7 half-squad, each with a DC; the Russians a 4-4-7, two 2-2-6 half-squads and an 8-1 leader, each with a DC. EC Moderate, no wind.',
  ],
  ssr: [
    ...ASL_TESTBED_VEHICLES_SCENARIO.ssr,
    { module: 'set-dc', params: { side: 'ru', count: 2, hidden: true, rule: 'SSR 4' }, text: 'The Russians may Set two of their DC before play, in Locations of their setup area, each with a detonator recorded on their side record; either may set up hidden (A23.7, A23.72).' },
  ],
};

/**
 * The test bed for SMOKE and White Phosphorus (full ASL A24, A25.34): Americans in 1945 against TB5's German force under OB
 * "?" counters (A12.11), so that WP comes from every source the rules give it. Every U.S. squad may place Smoke or WP
 * grenades at its option, WP one exponent lower (A24.3, A25.34): the two 7-4-7 and the 6-6-6 at WP 2, the 5-4-6 at WP 1,
 * and the Green 5-3-6, its exponent lowered to 1 by special rule, at WP 0 (refused); the 60mm mortar has WP from 1945 (WP7) and the 81mm mortar, crewed by a 2-2-7, WP8 (A24.31,
 * C8.6). The German 81mm mortar and the PzKpfw IVF2 fire Smoke, the PzKpfw has its Smoke Dispenser. EC Dry (a WP Fire is
 * possible, at -1: A24.32) and a Mild Breeze stated, blowing toward the north-east, so SMOKE drifts and the three upwind
 * hexes refuse a grenade (A24.1, A24.61). The Germans set up first, east of hexrow S; the Americans on/between hexrows C
 * and R, and move first.
 */
export const ASL_TESTBED_SMOKE_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_VEHICLES_SCENARIO,
  id: 'asl-testbed-smoke',
  number: 'TB20',
  title: 'TB20 Full ASL Test Bed: Smoke',
  place: 'Training ground, Rhineland',
  date: '15 March 1945',
  month: 3,
  firstSide: 'am',
  ec: 'dry',
  weather: { wind: { from: 'SW', force: 'breeze', dir: 5 } },
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 7, setupFirst: true },
    { side: 'am', name: 'American', nationality: 'am', elr: 3, san: 7 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Smoke and WP (A24): the Americans place Smoke or WP grenades at their option (A25.34), WP one exponent lower (A24.3); every unit in a WP Location takes a NMC (A24.31); WP in Burnable Terrain may start a Fire at the end of the placer\'s MPh (A24.32). Their 60mm mortar fires WP7 and their 81mm mortar WP8; the German 81mm mortar and PzKpfw IVF2 fire Smoke. EC Dry; a Mild Breeze blows toward the north-east: original SMOKE drifts (A24.61) and no grenade may be placed in the three hexes upwind of its placer (A24.1).',
  ],
  forces: [
    {
      id: 'am',
      side: 'am',
      units: [
        { def: 'am.L92', count: 1 },
        { def: 'am.L81', count: 1 },
        { def: 'am.747', count: 2 },
        { def: 'am.666', count: 1 },
        { def: 'am.546', count: 1, withSw: ['am.MTR'] },
        { def: 'am.536', count: 1 },
        { def: 'am.227c', count: 1, withSw: ['am.MTR81s'] },
      ],
      setup: { kind: 'area', description: 'set up on/between hexrows C and R', hexes: hexesWhere('u', { rows: ['C', 'R'] }) },
    },
    { ...ASL_TESTBED_VEHICLES_SCENARIO.forces.find((f) => f.side === 'ge')!, concealment: 4 },
  ],
  ssr: [
    {
      module: 'hidden-units',
      params: { side: 'ge', quota: 1, notOpenGround: true, rule: 'SSR 1' },
      text: 'One German squad (or its equivalent) may set up using HIP (A12.3) in a hex that is not Open Ground.',
    },
    { module: 'smoke-exponent', params: { def: 'am.536', add: -1 }, text: 'The American 5-3-6 has a SMOKE Placement Exponent of 1, so a WP exponent of 0 (A24.3).' },
  ],
};

/**
 * The test bed for the Russian Nationality Distinctions (full ASL A25.2–A25.234) and the SS facing them (A25.11): September
 * 1942, inside A25.22's window, so the Russian player may exchange an 8-0 for a 9-0 Commissar or an 8-1 for a 10-0 Commissar
 * at setup (five leaders: one exchange is legal, both are not, as the scenario may not begin with more Commissars than other
 * leaders); the 8+1 Commissar comes in the OB (A25.224). Germans defend the stone village west of hexrow R; the Russians set up
 * east of it and attack across the open ground, where a chain of three or more hexes with two MMC a hex may go in as a
 * Human Wave (A25.23). A T-34 M41 under Early War Doctrine (A25.212) must move before any Russian Infantry. The Germans: a
 * 9-1 and a lone 8-0 (an automatic Infantry OVR, A25.232), two SS 6-5-8 and a SS 3-4-8 (never Disrupted or surrendering
 * facing Russians, A25.11; no Assault Fire before 1944), two 4-6-7 with the MMG and the LMG, a 8-3-8 (ELR 5, A1.23), OB "?"
 * counters and one squad hidden. ELR 2 both sides, so Replacement comes up; broken Russians set up in DD4 (and the 8+1 in
 * EE4) begin play broken, for the Commissar's rally.
 */
export const ASL_TESTBED_RUSSIANS_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-russians',
  number: 'TB21',
  title: 'TB21 Full ASL Test Bed: Russians',
  place: 'Training ground, Eastern Front',
  date: '20 September 1942',
  month: 9,
  turns: 5,
  firstSide: 'ru',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 2, san: 3, setupFirst: true },
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 2, san: 3 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Russians (A25.2-A25.234): at setup the Russian player may exchange one 8-0 for a 9-0 Commissar and/or one 8-1 for a 10-0 Commissar, as long as the Commissars do not outnumber the other leaders (A25.22); the 8+1 is a Commissar from the start (A25.224). A Commissar raises the Morale of the Infantry in his Location, checks first, must rally the broken units there (a failure is Replaced or eliminated) and must Self-Rally when broken (A25.221, A25.222). In the Russian MPh a leader with a chain of three or more ADJACENT hexes of two MMC a hex may declare a Human Wave at an enemy in LOS within eight hexes (A25.23). Early War Doctrine: a Russian AFV that is to move must do so before any Russian Infantry moves (A25.212). The SS are never Disrupted and never surrender in the RtPh facing Russians (A25.11).',
  ],
  forces: [
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L91', count: 1 },
        { def: 'ge.L80', count: 1 },
        { def: 'ge.658.s', count: 2 },
        { def: 'ge.348h.s', count: 1 },
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 1, withSw: ['ge.LMG'] },
        { def: 'ge.838', count: 1 },
      ],
      concealment: 4,
      setup: { kind: 'area', description: 'set up on/between hexrows C and Q', hexes: hexesWhere('u', { rows: ['C', 'Q'] }) },
    },
    {
      id: 'ru',
      side: 'ru',
      units: [
        { def: 'ru.L91', count: 1 },
        { def: 'ru.L81', count: 1 },
        { def: 'ru.L80', count: 2 },
        { def: 'ru.L8p1c', count: 1 },
        { def: 'ru.447', count: 1, withSw: ['ru.MMG'] },
        { def: 'ru.447', count: 1, withSw: ['ru.LMG'] },
        { def: 'ru.447', count: 5 },
        { def: 'ru.426', count: 3 },
        { def: 'ru.226h', count: 2 },
        { def: 'ru.228c', count: 1 },
        { def: 'ru.T34M41', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on/between hexrows R and GG', hexes: hexesWhere('u', { rows: ['R', 'GG'] }) },
    },
  ],
  victoryText: 'The Russians win at game end if they Control at least three of the seven multi-hex stone buildings on/between hexrows I and P.',
  victory: [{ kind: 'controlBuildings', side: 'ru', buildings: TESTBED_VC_BUILDINGS, atLeast: 3 }],
  ssr: [
    { module: 'early-war-doctrine', params: { side: 'ru', rule: 'SSR 1' }, text: 'Russian Early War Doctrine (A25.212) is in effect.' },
    {
      module: 'hidden-units',
      params: { side: 'ge', quota: 1, notOpenGround: true, rule: 'SSR 2' },
      text: 'One German squad (or its equivalent) may set up using HIP (A12.3) in a hex that is not Open Ground.',
    },
    {
      module: 'set-up-broken',
      params: { side: 'ru', hexes: ['uDD4'], defs: ['ru.447', 'ru.426', 'ru.226h', 'ru.228c', 'ru.L80'] },
      text: 'Russian MMC and 8-0 leaders set up in DD4 begin play broken, under DM.',
    },
    {
      module: 'set-up-broken',
      params: { side: 'ru', hexes: ['uEE4'], defs: ['ru.L8p1c'] },
      text: 'The Russian 8+1 Commissar begins play broken, under DM, if set up in EE4.',
    },
  ],
};

/**
 * The test bed for the British, Italian and Allied Minor Nationality Distinctions (full ASL A25.43, A25.44, A25.6–A25.64,
 * A25.9): 1943, British with a Greek contingent (one side, British and Allied Minor counters, `minorNation` Greek) against an
 * all-Italian OB. The British 4-5-7s are Gurkhas (Hand-to-Hand CC at their option, Commandos: ELR 5 and Stealthy, never
 * Disrupted or surrendering in the RtPh, A25.43), the 4-4-7s ANZAC (Stealthy unless Green, A25.44), the 4-3-6 Green; the
 * Greek squads' broken Morale is one higher against the all-Italian OB (A25.9). The Italians: an elite 4-4-7 (neither Lax
 * nor spared the capture +1), and non-elite 3-4-7s, 3-4-6s and 3-3-6 Conscripts, always Lax (A25.64), never escaping once
 * captured and without the capture +1 against them (A25.63). The setup areas touch, so CC comes in the first APh; British
 * and Greek units set up in X3 begin play broken.
 */
export const ASL_TESTBED_COMMONWEALTH_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-commonwealth',
  number: 'TB22',
  title: 'TB22 Full ASL Test Bed: British and Italians',
  place: 'Training ground, Sicily',
  date: '20 July 1943',
  month: 7,
  turns: 5,
  firstSide: 'br',
  sides: [
    { side: 'it', name: 'Italian', nationality: 'it', elr: 2, san: 3, setupFirst: true },
    { side: 'br', name: 'British', nationality: 'br', nationalities: ['br', 'al'], minorNation: 'greek', elr: 3, san: 3 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'British, Greeks and Italians (A25.43, A25.44, A25.6-A25.64, A25.9): the British 4-5-7s are Gurkhas: a CC in which they ATTACK or Ambush may be made Hand-to-Hand at the British player\'s option, with -1 to their attacks; they are Commandos (ELR 5, Stealthy) and never Disrupted or surrendering in the RtPh. The 4-4-7s are ANZAC: Stealthy unless Green. The Greek squads fight an all-Italian OB, so their broken Morale is one higher (A25.9). Non-elite Italians are always Lax (A25.64); a capture attempt against them has no +1 and, once captured, they never escape (A25.63).',
  ],
  forces: [
    {
      id: 'it',
      side: 'it',
      units: [
        { def: 'it.L91', count: 1 },
        { def: 'it.L80', count: 1 },
        { def: 'it.447', count: 1, withSw: ['it.LMG'] },
        { def: 'it.347', count: 2 },
        { def: 'it.346', count: 2 },
        { def: 'it.336', count: 2 },
      ],
      setup: { kind: 'area', description: 'set up on/between hexrows Q and GG', hexes: hexesWhere('u', { rows: ['Q', 'GG'] }) },
    },
    {
      id: 'br',
      side: 'br',
      units: [
        { def: 'br.L91', count: 1 },
        { def: 'br.L81', count: 1 },
        { def: 'br.457', count: 2, withSw: ['br.LMG'] },
        { def: 'br.447', count: 2 },
        { def: 'br.436', count: 1 },
        { def: 'al.L81', count: 1 },
        { def: 'al.458', count: 1 },
        { def: 'al.457', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on/between hexrows C and P', hexes: hexesWhere('u', { rows: ['C', 'P'] }) },
    },
  ],
  victoryText: 'The British win at game end if they have amassed at least 10 Casualty VP (A26.2).',
  victory: [{ kind: 'eliminateCvp', side: 'br', cvp: 10 }],
  ssr: [
    { module: 'gurkha', params: { side: 'br', defs: ['br.457'], rule: 'SSR 1' }, text: 'The British 4-5-7s are Gurkhas (A25.43).' },
    { module: 'anzac', params: { side: 'br', defs: ['br.447'], rule: 'SSR 2' }, text: 'The British 4-4-7s are ANZAC (A25.44).' },
    {
      module: 'set-up-broken',
      params: { side: 'br', hexes: ['uE3'] },
      text: 'British and Greek units set up in E3 begin play broken, under DM.',
    },
  ],
};

/**
 * The test bed for the Late War German Nationality Distinctions and the Americans facing them (full ASL A25.01, A25.1–A25.13,
 * A25.3, A25.31, A25.9): January 1945. The Germans are Late War SS by SSR (A25.111: the SS progression both ways, never
 * underscored, a SS Conscript no longer SS) with a SS 6-5-8, 5-4-8, 4-6-8 and 4-4-7, a SS 8-3-8 Assault Engineer (keeps its
 * underscore), two Volksgrenadier 5-3-7 (A25.13: Battle Harden to Fanatic, Replaced by a 4-3-6) and a 8-3-8 (ELR 5); the SS
 * squads have Assault Fire in 1945 (A25.11), and their PzKpfw IVJ belongs to a SS formation (Depletion Numbers +1, A25.11).
 * German ELR 1. The Americans: 7-4-7 Paratroops (ELR 5 at the side's ELR 2, A25.31), a 7-4-7 Assault Engineer (its printed
 * SMOKE exponent not raised, A25.01), 6-6-6s, every American squad's SMOKE exponent raised by one by SSR; a Polish 4-5-8 (the
 * eagle: broken Morale and Assault Fire on the counter, A25.9) on their side. The Germans hold the village and the hill west of
 * hexrow Q; the Americans attack from the east.
 */
export const ASL_TESTBED_LATE_WAR_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-late-war',
  number: 'TB23',
  title: 'TB23 Full ASL Test Bed: Late War',
  place: 'Training ground, Ardennes',
  date: '10 January 1945',
  month: 1,
  turns: 5,
  firstSide: 'am',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 1, san: 3, setupFirst: true },
    { side: 'am', name: 'American', nationality: 'am', nationalities: ['am', 'al'], minorNation: 'polish', elr: 2, san: 3 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Late War (A25.01, A25.11-A25.13, A25.31, A25.9): the German SS are Late War SS: Replaced down 6-5-8 to 5-4-8 to 4-4-7 to 4-3-6 (4-6-8 to 4-4-7), never underscored, Battle Hardening up the same chain (a 4-4-7 to a 4-6-8); a SS Conscript is no longer SS (A25.111). The SS squads have Assault Fire in 1945 (A25.11). Volksgrenadiers Battle Harden to Fanatic and are Replaced by Conscripts (A25.13). The SS PzKpfw IVJ belongs to a SS formation: its Depletion Numbers are one higher (A25.11). American 7-4-7s have ELR 5 (A25.31); the Assault Engineer\'s SMOKE exponent stays at its printed 5 while the SSR raises the other squads\' by one (A25.01). The Polish 4-5-8 prints its broken Morale and Assault Fire (A25.9).',
  ],
  forces: [
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L91', count: 1 },
        { def: 'ge.L81', count: 1 },
        { def: 'ge.658.s', count: 1 },
        { def: 'ge.548.s', count: 1 },
        { def: 'ge.468.s', count: 1, withSw: ['ge.LMG'] },
        { def: 'ge.447.s', count: 1 },
        { def: 'ge.838.sae', count: 1 },
        { def: 'ge.537', count: 2 },
        { def: 'ge.838', count: 1 },
        { def: 'ge.pzivj', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on/between hexrows C and P', hexes: hexesWhere('u', { rows: ['C', 'P'] }) },
    },
    {
      id: 'am',
      side: 'am',
      units: [
        { def: 'am.L91', count: 1 },
        { def: 'am.L81', count: 1 },
        { def: 'am.747', count: 2, withSw: ['am.MMG'] },
        { def: 'am.747.ae', count: 1 },
        { def: 'am.666', count: 2, withSw: ['am.BAZ44'] },
        { def: 'al.458.po', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on/between hexrows Q and GG', hexes: hexesWhere('u', { rows: ['Q', 'GG'] }) },
    },
  ],
  victoryText: 'The Americans win at game end if they Control at least two Level 1 hill hexes and have amassed at least 8 Casualty VP.',
  victory: [
    {
      kind: 'all',
      side: 'am',
      of: [
        { kind: 'controlHexes', side: 'am', hexes: TESTBED_HILL_HEXES, atLeast: 2, hexesLabel: 'Level 1 hill hexes' },
        { kind: 'eliminateCvp', side: 'am', cvp: 8 },
      ],
    },
  ],
  ssr: [
    { module: 'late-war-ss', params: { side: 'ge', rule: 'SSR 1' }, text: 'The German SS are Late War SS (A25.111).' },
    { module: 'elite-formation', params: { side: 'ge', defs: ['ge.pzivj'], formation: 'SS Panzer formation', rule: 'SSR 2' }, text: 'The PzKpfw IVJ belongs to a SS formation: its Depletion Numbers are one higher (A25.11, C8.2).' },
    { module: 'smoke-exponent', params: { def: ['am.747', 'am.747.ae', 'am.666'], add: 1 }, text: 'Every American squad has its SMOKE Placement Exponent increased by one (an Assault Engineer\'s stays as printed, A25.01).' },
  ],
};

/**
 * TB24 Full ASL Test Bed: Victory and capture (ASLRB A26.211-A26.23, A20.53, A21.13). TB1's board, forces and setup areas
 * (the Russians on/between hexrows C and P, the Germans on/between S and GG), the Germans moving first. Each side adds
 * an AFV, two crews with an AT Gun and a mortar of 81/82mm, and a leader (the Germans a second 8-0, so two SMC can man a
 * Gun, A21.13). The Germans must exit VP off the west edge, prisoners leaving with their Guard counting (A26.23), while
 * keeping their Casualty VP losses low, captured German Guns counting (A26.222): the German VP tally is Exit VP and the
 * Russian one Casualty VP. Russian units set up in P1 begin play as prisoners of a German unit set up in S1, and those set
 * up in P10 of one set up in GG10 (on the German Friendly Board Edge, the east edge, A20.53), so an exit or an escort with
 * prisoners needs no Close Combat first. The Russians have two "?" and one squad HIP, for Control by hidden units and
 * Dummies at the end of the scenario (A26.15).
 */
export const ASL_TESTBED_VICTORY_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-victory',
  number: 'TB24',
  title: 'TB24 Full ASL Test Bed: Victory and capture',
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Victory Points (A26.21-A26.213): a squad or crew two, a HS one, a leader one plus one per negative leadership modifier, a non-vehicular Gun two (even dismantled), a vehicle one plus one for a MA not malfunctioned or disabled, plus one per multiple of five of its strongest AF (FRU), plus two for its inherent crew. Capture (A26.222): a Gun Recovered by the enemy is captured, its CVP to the captor at once, lost if its owner Recovers it back, double at the end of the scenario; destroyed while captured, the captor keeps its normal CVP. A captured crew is two CVP by side record (A20.5).',
    'Vehicles (A21.2-A21.22, A26.222): each side\'s AFV may be Abandoned and captured by the enemy, its CVP counting as a captured weapon\'s.',
    'Exit with prisoners (A26.23, A20.53): prisoners leaving the map with their Guard through the exit area are Exit VP of the captor, normal during play and double at the end. A Guard with prisoners on a hex of its Friendly Board Edge may escort them off the map in its MPh or APh: it is not eliminated, and its prisoners stay captured (their CVP double at the end).',
  ],
  forces: ASL_TESTBED_SCENARIO.forces.map((f) =>
    f.side === 'ru'
      ? { ...f, units: [...f.units, { def: 'ru.L81', count: 1 }, { def: 'ru.228c', count: 1, withSw: ['ru.AT45L'] }, { def: 'ru.228c', count: 1, withSw: ['ru.MTR82s'] }, { def: 'ru.T34M41', count: 1 }], concealment: 2 }
      : { ...f, units: [...f.units, { def: 'ge.L80', count: 1 }, { def: 'ge.228c', count: 1, withSw: ['ge.AT50L'] }, { def: 'ge.228c', count: 1, withSw: ['ge.MTR81s'] }, { def: 'ge.pzivf2', count: 1 }, { def: 'ge.228c', count: 1, withSw: ['ge.AA20L4'] }] },
  ),
  victoryText:
    'The Germans win at game end if they have amassed at least 12 Exit VP off the west edge, prisoners exited with their Guard counting (A26.23), provided they have lost fewer than 15 Casualty VP, a German Gun captured by the Russians counting (A26.222). Otherwise the Russians win.',
  victory: [
    {
      kind: 'all',
      side: 'ge',
      of: [
        { kind: 'exitVp', side: 'ge', edge: 'W', vp: 12 },
        { kind: 'cvpBelow', side: 'ge', cvp: 15 },
      ],
    },
  ],
  ssr: [
    {
      module: 'set-up-prisoners',
      params: { side: 'ru', hexes: ['uP1'], guardHex: 'uS1', rule: 'SSR 1' },
      text: 'Russian units set up in P1 begin play as prisoners (A20.5) of a German unit set up in S1.',
    },
    {
      module: 'set-up-prisoners',
      params: { side: 'ru', hexes: ['uP10'], guardHex: 'uGG10', rule: 'SSR 2' },
      text: 'Russian units set up in P10 begin play as prisoners (A20.5) of a German unit set up in GG10, on the German Friendly Board Edge (A20.53).',
    },
    {
      module: 'hidden-units',
      params: { side: 'ru', quota: 1, notOpenGround: true, rule: 'SSR 3' },
      text: 'One Russian squad (or its equivalent) may set up using HIP (A12.3) in a hex that is not Open Ground.',
    },
    {
      module: 'heroic',
      params: { side: 'ge', hexes: ['uV6'], rule: 'SSR 4' },
      text: 'A German leader set up in V6 is heroic (A15.21), marked with a Hero counter.',
    },
  ],
};

/**
 * TB26 Full ASL Test Bed: Ordnance (ASLRB C2–C6, C13). Board u, September 1944. The Germans set up on/between hexrows C and P
 * with a Gun of every class the counter set has, each with its 2-2-8 crew (a 75L and a 50L AT Gun, a 75mm INF Gun, a 105mm
 * ART Gun, a 20L and a 37L AA Gun with their IFE, an 81mm mortar, the 75mm and 105mm recoilless rifles), a light mortar, the
 * LATW (PSK, ATR, PF), and three AFVs: the PzKpfw IVJ (Closed-Topped, Slow Traverse turret), the PSW 234/1 (Open-Topped) and
 * the StuH 42 (non-turreted). The Americans enter wholly along the east edge on Turn 1 with an M4A3 and an M5A1 (Closed-Topped)
 * and an M8 Armored Car (Open-Topped), a BAZ44, a MMG, a 60mm light mortar, and the 57mm (with a squad) and 75mm (with a
 * crew) recoilless rifle SW (C12). A side setting up on the map against one entering wholly from
 * offboard makes the Germans the Scenario Defender (Index "Scenario Attacker/Defender"), so they may Bore Sight (C6.41).
 * Every force and rule here is test-bed data, written for the purpose. Two German transports (an Opel 6700 truck and a
 * SdKfz 7 tractor, with a HS and LMG to carry) and an American 2½-ton truck carry Passengers (D6). The counter set has no
 * PIAT for these sides, so none is here. Dev fixtures that jump to To Hit positions are in `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_ORDNANCE_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-ordnance',
  number: 'TB26',
  title: 'TB26 Full ASL Test Bed: Ordnance',
  place: 'Training ground, Lorraine',
  date: '15 September 1944',
  month: 9,
  turns: 5,
  firstSide: 'am',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3, setupFirst: true },
    { side: 'am', name: 'American', nationality: 'am', elr: 3, san: 3 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Ordnance (C2-C6, C12, C13): a Gun of every class (AT, INF, ART, AA with IFE, mortar, recoilless rifle), a light mortar, the U.S. recoilless rifles, the PSK, ATR and PF, Closed- and Open-Topped AFVs and a non-turreted one, and trucks and a tractor that carry Passengers (D6). The Germans are the Scenario Defender (the Americans enter wholly from offboard), so each German Gun, AFV Main Armament, MMG/HMG and light mortar may Bore Sight one Location at setup (C6.4-C6.42).',
  ],
  forces: [
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L91', count: 1 },
        { def: 'ge.L81', count: 1 },
        { def: 'ge.228c', count: 1, withSw: ['ge.AT75L'] },
        { def: 'ge.228c', count: 1, withSw: ['ge.AT50L'] },
        { def: 'ge.228c', count: 1, withSw: ['ge.INF75'] },
        { def: 'ge.228c', count: 1, withSw: ['ge.AR105'] },
        { def: 'ge.228c', count: 1, withSw: ['ge.AA20L4'] },
        { def: 'ge.228c', count: 1, withSw: ['ge.AA37L8'] },
        { def: 'ge.228c', count: 1, withSw: ['ge.MTR81s'] },
        { def: 'ge.468', count: 1, withSw: ['ge.MTR'] },
        { def: 'ge.467', count: 1, withSw: ['ge.PSK'] },
        { def: 'ge.467', count: 1, withSw: ['ge.ATR', 'ge.MMG'] },
        { def: 'ge.447', count: 1, withSw: ['ge.PF'] },
        { def: 'ge.pzivj', count: 1 },
        { def: 'ge.psw2341', count: 1 },
        { def: 'ge.stuh42', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on/between hexrows C and P', hexes: hexesWhere('u', { rows: ['C', 'P'] }) },
    },
    {
      id: 'am',
      side: 'am',
      units: [
        { def: 'am.L91', count: 1 },
        { def: 'am.L81', count: 1 },
        { def: 'am.666', count: 1, withSw: ['am.BAZ44'] },
        { def: 'am.747', count: 1, withSw: ['am.MMG'] },
        { def: 'am.666', count: 1, withSw: ['am.MTR'] },
        { def: 'am.666', count: 1 },
        { def: 'am.M4A3', count: 1 },
        { def: 'am.M5A1', count: 1 },
        { def: 'am.M8AC', count: 1 },
        { def: 'am.666', count: 1, withSw: ['am.RCL57'] },
        { def: 'am.228c', count: 1, withSw: ['am.RCL75'] },
      ],
      setup: { kind: 'enter', turn: 1, edge: 'E', description: 'enter on Turn 1 along the east edge' },
    },
    {
      // The recoilless rifle Guns (ASLRB C12), a force of their own so the crews above keep their numbers.
      id: 'ge-rcl',
      side: 'ge',
      units: [
        { def: 'ge.228c', count: 1, withSw: ['ge.RCL75s'] },
        { def: 'ge.228c', count: 1, withSw: ['ge.RCL105'] },
      ],
      setup: { kind: 'area', description: 'set up on/between hexrows C and P', hexes: hexesWhere('u', { rows: ['C', 'P'] }) },
    },
    {
      // Trucks and an unarmored tractor (ASLRB D1.5, D6.7): Passengers board, ride and unload (D6.4, D6.5); attacks on
      // them use the ★ Vehicle line and the Unarmored To Kill line (A7.308, D6.71). A force of its own so the ids above stay.
      id: 'ge-transport',
      side: 'ge',
      units: [
        { def: 'ge.opel', count: 1 },
        { def: 'ge.sdkfz7', count: 1 },
        { def: 'ge.247h', count: 1, withSw: ['ge.LMG'] },
      ],
      setup: { kind: 'area', description: 'set up on/between hexrows C and P', hexes: hexesWhere('u', { rows: ['C', 'P'] }) },
    },
    {
      id: 'am-transport',
      side: 'am',
      units: [{ def: 'am.ton212', count: 1 }],
      setup: { kind: 'enter', turn: 1, edge: 'E', description: 'enter on Turn 1 along the east edge' },
    },
  ],
  victoryText: 'The Americans win at game end if they Control at least two Level 1 hill hexes and have amassed at least 8 Casualty VP.',
  victory: [
    {
      kind: 'all',
      side: 'am',
      of: [
        { kind: 'controlHexes', side: 'am', hexes: TESTBED_HILL_HEXES, atLeast: 2, hexesLabel: 'Level 1 hill hexes' },
        { kind: 'eliminateCvp', side: 'am', cvp: 8 },
      ],
    },
  ],
  ssr: [
    {
      module: 'heroic',
      params: { side: 'ge', hexes: ['uP1'], rule: 'SSR 1' },
      text: 'A German leader set up in P1 is heroic (A15.21), marked with a Hero counter: as a Rider he may fire his AFV\'s AAMG (A15.23).',
    },
  ],
};

/**
 * The test bed for Gun movement (full ASL C10): limbering, towing, unhooking and En Portee, set in 1942 so the 3.7cm PaK
 * 35/36 may ride en portee on the Opel truck (German Ordnance Note P: 1941 to 8/43). The Germans move first from the west
 * half of board u with a Gun of each kind the rules treat differently: the QSU PaK, the non-QSU 7.5cm INF Gun, the circled-M#
 * 10.5cm ART (only the SdKfz 7 and 11, T4 and T6, may tow it; the Opel's T7 is too high), and the 2cm FlaK with Limbered
 * Fire; the Russians hold the east half with a horse-drawn 76mm ART that no truck may tow. Dev fixtures are in
 * `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_TOWING_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-towing',
  number: 'TB28',
  title: 'TB28 Full ASL Test Bed: Towing and Portee',
  place: 'Training ground, Eastern Front',
  date: '10 June 1942',
  month: 6,
  turns: 5,
  firstSide: 'ge',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3 },
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 3, setupFirst: true },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Gun movement (C10): a Gun is limbered or unlimbered by its crew (a crew, a HS or five SMC, C10.111) in a fire phase (C10.2), pushed with the Manhandling DRM of C10.3, hooked up and unhooked by a Stopped truck or tractor for half (two-thirds for a circled M#) of its MP (C10.11, C10.12), towed at +1 MP a hex (C10.1), and the 3.7cm PaK carried en portee on an Opel truck (C10.5). The SPW 251/1 may also be abandoned by its crew and retaken (D5.41, D5.42); the unarmed trucks have only a Driver, who never leaves them (D5.1).',
  ],
  forces: [
    {
      id: 'ru',
      side: 'ru',
      units: [
        { def: 'ru.L81', count: 1 },
        { def: 'ru.447', count: 3, withSw: ['ru.LMG'] },
        { def: 'ru.228c', count: 1, withSw: ['ru.AR76s'] },
        { def: 'ru.228c', count: 1, withSw: ['ru.AT45L'] },
        { def: 'ru.ZIS5', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on/between hexrows S and GG', hexes: hexesWhere('u', { rows: ['S', 'GG'] }) },
    },
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L91', count: 1 },
        { def: 'ge.228c', count: 1, withSw: ['ge.AT37L'] },
        { def: 'ge.228c', count: 1, withSw: ['ge.INF75'] },
        { def: 'ge.228c', count: 1, withSw: ['ge.AR105'] },
        { def: 'ge.228c', count: 1, withSw: ['ge.AA20L4'] },
        { def: 'ge.467', count: 2 },
        { def: 'ge.opel', count: 2 },
        { def: 'ge.sdkfz7', count: 1 },
        { def: 'ge.sdkfz11', count: 1 },
        // An armed halftrack: its Inherent crew may abandon it and retake it (D5.41, D5.42); the unarmed trucks' Drivers never leave them (D5.1).
        { def: 'ge.spw2511', count: 1 },
        // With the 9-1, five SMC: a crew for a Gun's movement (C10.111).
        { def: 'ge.L80', count: 4 },
      ],
      setup: { kind: 'area', description: 'set up on/between hexrows A and H', hexes: hexesWhere('u', { rows: ['A', 'H'] }) },
    },
  ],
  victoryText: 'The Germans win at game end if they Control at least two Level 1 hill hexes.',
  victory: [{ kind: 'controlHexes', side: 'ge', hexes: TESTBED_HILL_HEXES, atLeast: 2, hexesLabel: 'Level 1 hill hexes' }],
  ssr: [],
};

/**
 * The test bed for vehicles in motion (full ASL D1, D2, D3, D4, D7, D8, D10, D14): board v north of board u, June 1944. A
 * German panzer company (three PzKpfw IVH as a platoon, one with its optional AAMG, a StuG IIIG, a PzKpfw IIIN, a Marder
 * III(t)H and a PzKpfw III(Fl), with grenadiers) sets up on board v's hexrows numbered 1-4 and moves first; the Russians
 * hold board u's village and hill with T-34s (one with an Inexperienced Crew), a KV-1, a T-34/85, a Lend-Lease M3
 * Medium and Sherman III (both Stabilized, in secret), a 45mm AT Gun with a ZIS-5 truck to tow it, and infantry; the
 * Germans also field a SPW 251/1. Infantry beneath their AFV may Armored Assault with it (D9.31). Each side has a 9-1 Armor Leader; the
 * PzKpfw IVH, PzKpfw IIIN and StuG IIIG have Schuerzen. The level-1 hills of both boards (Hull Down), u's buildings and
 * orchards (Bypass, Bog) and the roads (road rate, Reverse) are what the Chapter D movement rules are tried on; boards u
 * and v have no walls, gullies or two-level drops, so Abrupt Elevation and Underbelly hits (D4.3) are tried in unit tests
 * only. Dev fixtures are in `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_MOTION_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-motion',
  number: 'TB29',
  title: 'TB29 Full ASL Test Bed: Vehicles in Motion',
  place: 'Training ground, Eastern Front',
  date: '15 June 1944',
  boards: [
    { board: 'v', position: '0,0' },
    { board: 'u', position: '0,1' },
  ],
  month: 6,
  turns: 6,
  firstSide: 'ge',
  sides: [
    // The Russians' Lend-Lease M3 Medium is the U.S. counter: not a captured vehicle.
    { side: 'ru', name: 'Russian', nationality: 'ru', nationalities: ['ru', 'am'], elr: 3, san: 3, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Vehicles in Motion (D2-D10, D14): the tank platoons, hills, buildings, orchards and roads of boards u and v for Reverse movement, Vehicular Bypass, Excessive Speed Breakdown, Overrun, Hull Down, Bog and wrecks as those rules land.',
  ],
  forces: [
    {
      id: 'ru',
      side: 'ru',
      units: [
        { def: 'ru.L91', count: 1 },
        { def: 'ru.L80', count: 1 },
        { def: 'ru.447', count: 1, withSw: ['ru.MMG'] },
        { def: 'ru.447', count: 1, withSw: ['ru.LMG'] },
        { def: 'ru.447', count: 2 },
        { def: 'ru.228c', count: 1, withSw: ['ru.AT45L'] },
        { def: 'ru.T34M41', count: 2 },
        { def: 'ru.KV1M41', count: 1 },
        { def: 'ru.T3485', count: 1 },
        // A Lend-Lease M3 Medium (Russian Vehicle Note 49) on its U.S. counter: the 37LL MA and the bow 75 SA (ASLRB D1.34).
        { def: 'am.M3MT', count: 1 },
        // A Lend-Lease M4A2 Sherman, its "G" Gyrostabilizer in use (Russian Vehicle Note; ASLRB D11.1).
        { def: 'ru.ShermanIII', count: 1 },
        // An unarmed ZIS-5 truck to tow the 45mm AT Gun (ASLRB C10.1); its Driver never leaves it (D5.1).
        { def: 'ru.ZIS5', count: 1 },
      ],
      // A 9-1 Armor Leader (ASLRB D3.4), assigned to one of the Russian AFV after setup.
      armorLeaders: ['ru.al91'],
      setup: { kind: 'area', description: 'set up on board u', hexes: hexesWhere('u', { numbered: [1, 10] }) },
    },
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L91', count: 1 },
        { def: 'ge.L81', count: 1 },
        { def: 'ge.467', count: 3 },
        { def: 'ge.pzivh', count: 2 },
        // One PzKpfw IVH with its optional AAMG (ASLRB D1.84; German Vehicle Listing "Opt2", 1944-45).
        { def: 'ge.pzivh', count: 1, withSw: ['ge.pzivh.aamg'] },
        { def: 'ge.stgiiig', count: 1 },
        { def: 'ge.pziiin', count: 1 },
        // A partially armored Marder III(t)H (ASLRB D1.22, ★T) and a PzKpfw III(Fl) whose MA is a turret FT (D1.3, D1.8).
        { def: 'ge.mardiiih', count: 1 },
        { def: 'ge.pziiifl', count: 1 },
        // An armed halftrack (ASLRB D1.1): its crew may Abandon it (D5.41), and Infantry may Armored Assault only with an AFV (D9.31).
        { def: 'ge.spw2511', count: 1 },
      ],
      armorLeaders: ['ge.al91'],
      setup: { kind: 'area', description: 'set up on board v hexes numbered 1-4', hexes: hexesWhere('v', { numbered: [1, 4] }) },
    },
  ],
  victoryText: 'The Germans win at game end if they Control at least three of the seven multi-hex stone buildings of board u on/between hexrows I and P.',
  victory: [{ kind: 'controlBuildings', side: 'ge', buildings: TESTBED_VC_BUILDINGS, atLeast: 3 }],
  ssr: [
    {
      module: 'gyrostabilizers',
      params: { side: 'ru', defs: ['am.M3MT', 'ru.ShermanIII'], secret: true, rule: 'SSR 1' },
      text: 'The Russian M3 Medium and Sherman III have functioning Gyrostabilizers (D11.1), secretly recorded and revealed when first used.',
    },
    {
      module: 'inexperienced-crews',
      params: { side: 'ru', defs: ['ru.T34M41'], count: 1, rule: 'SSR 2' },
      text: 'One Russian T-34 M41 has an Inexperienced Crew (D3.45).',
    },
    {
      module: 'schuerzen',
      params: { side: 'ge', defs: ['ge.pzivh', 'ge.pziiin', 'ge.stgiiig'], rule: 'SSR 3' },
      text: 'The German PzKpfw IVH, PzKpfw IIIN and StuG IIIG have Schuerzen (D11.2).',
    },
    // Start states the dice would otherwise have to give, for play tests: each applies only to what is set up in its hexes.
    {
      module: 'set-up-vehicle-state',
      params: { side: 'ge', hexes: ['vB2'], state: 'crew-broken', rule: 'SSR 4' },
      text: 'A German vehicle set up in vB2 begins play with its Inherent crew broken inside it (D5.311).',
    },
    {
      module: 'set-up-vehicle-state',
      params: { side: 'ge', hexes: ['vD3'], state: 'recalled-bogged', rule: 'SSR 5' },
      text: 'A German AFV set up in vD3 begins play bogged and Recalled (D8.2, D5.34): it is Abandoned at once (D5.341).',
    },
    {
      module: 'set-up-vehicle-state',
      params: { side: 'ru', hexes: ['uY1'], state: 'burning-wreck', rule: 'SSR 6' },
      text: 'A Russian vehicle set up in uY1 begins play a burning wreck (C7.6, B25.14).',
    },
    {
      module: 'set-up-vehicle-state',
      params: { side: 'ge', hexes: ['vF2'], state: 'wreck', rule: 'SSR 7' },
      text: 'A German vehicle set up in vF2 begins play a wreck (D10.1).',
    },
    {
      module: 'set-up-prisoners',
      params: { side: 'ge', hexes: ['vF1'], abandoned: true, rule: 'SSR 8' },
      text: 'German units set up in vF1 begin play as Unarmed units abandoned by the Russians (A20.53).',
    },
    {
      module: 'set-up-vehicle-state',
      params: { side: 'ru', hexes: ['uC3'], state: 'bogged', rule: 'SSR 9' },
      text: 'A Russian vehicle set up in uC3 begins play bogged (D8.2).',
    },
    {
      module: 'set-up-immobilized',
      params: { side: 'ru', hexes: ['uI2'] },
      text: 'A Russian vehicle set up in uI2 begins play Immobilized (D8.5).',
    },
  ],
};

/**
 * TB29D: TB29 with entrenched armor (full ASL D9.3-D9.54, B27.52). The Germans may elect to dig in a PzKpfw IVH at setup
 * (Dug-In, D9.5: it never moves and its hull is below ground), and the Russians receive a trench that a T-34 may set up
 * beneath (B27.52, D9.3: an entrenched AFV creates no Hindrance, D9.4). The Germans also have an Armored Cupola (D9.5-D9.53):
 * a PzKpfw IVH turret (75L, CMG) with AF 8 all round, manned by an Infantry crew, set up as a pillbox would be. Dev fixtures are in
 * `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_MOTION_DUG_IN_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_MOTION_SCENARIO,
  id: 'asl-testbed-motion-dug-in',
  number: 'TB29D',
  title: 'TB29D Full ASL Test Bed: Entrenched Armor',
  notes: [
    ...(ASL_TESTBED_MOTION_SCENARIO.notes ?? []),
    'Entrenched armor (D9.3-D9.54): a Dug-In PzKpfw IVH and a T-34 beneath a trench, for their To Hit, TEM, Hindrance and wreck rules.',
    'Armored Cupola (D9.5-D9.53): an Immobile, always BU turret with a small Target Size, not HD, manned by an Infantry crew; it leaves no wreck.',
  ],
  forces: ASL_TESTBED_MOTION_SCENARIO.forces.map((f) => (f.side === 'ge' ? { ...f, units: [...f.units, { def: 'ge.cupola.pzivh', count: 1 }] } : f)),
  ssr: [
    ...(ASL_TESTBED_MOTION_SCENARIO.ssr ?? []),
    {
      module: 'dig-in',
      params: { side: 'ge', thDrm: 1, rule: 'SSR 11' },
      text: 'The German player may elect at setup to dig in a PzKpfw IVH (D9.5): it may never move from its setup hex or change its VCA.',
    },
    {
      module: 'fortifications',
      params: { side: 'ru', trenches: 1, within: 'setup', rule: 'SSR 12' },
      text: 'The Russians receive one trench, set up in the Russian setup area; a T-34 may set up beneath it (B27.52).',
    },
    {
      module: 'armored-cupola',
      params: { side: 'ge', count: 1, turretOf: 'ge.pzivh', af: { front: 8, side: 8, rear: 8 }, crew: 'ge.228c', rule: 'SSR 13' },
      text: 'The German Armored Cupola (D9.5) has the turret armament and turret type of a PzKpfw IVH (75L MA, CMG), AF 8 on every aspect, and an inherent German Infantry crew.',
    },
  ],
};

/**
 * TB21R: TB21 for Radioless AFV and Platoon Movement (full ASL D14). 20 September 1942: Russian Note C leaves the T-34 M41
 * without a radio "in scenarios set prior to 1943" (D14.1). The Russians have three T-34 M41 onboard (two or three may set up
 * as a platoon, D14.2; one left alone takes a NTC to move, D14.23) and two more entering on Turn 2 along the east edge (an
 * offboard radioless AFV uses Platoon Movement if possible, D14.212; radioless AFV may enter on different turns, Q&A to
 * D14.2), with no Early War Doctrine, so a Human Wave may move with a T-34 by Armored Assault (A25.212, D14.332). The Germans
 * add a 50L AT Gun with a 2-2-8 crew, the Gun of the D14.22 EX 2. Dev fixtures are in `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_RADIOLESS_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_RUSSIANS_SCENARIO,
  id: 'asl-testbed-radioless',
  number: 'TB21R',
  title: 'TB21R Full ASL Test Bed: Radioless Armor',
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Radioless armor (D14): the T-34 M41 has no radio before 1943 (Russian Note C). Two or three Russian AFV may form a platoon at setup or at the start of their MPh and then move by Impulses (D14.2, D14.21, D14.3); a radioless AFV alone (or breaking off) at the start of its MPh must pass a NTC to move (D14.23). The Russians may use Human Waves (A25.23) with a T-34 in Armored Assault (D14.332); Early War Doctrine is not in effect.',
  ],
  forces: ASL_TESTBED_RUSSIANS_SCENARIO.forces.flatMap((f) =>
    f.id === 'ge'
      ? [{ ...f, units: [...f.units, { def: 'ge.228c', count: 1, withSw: ['ge.AT50L'] }] }]
      : [
          { ...f, units: [...f.units.filter((u) => u.def !== 'ru.T34M41'), { def: 'ru.T34M41', count: 3 }] },
          {
            id: 'ru-tanks',
            side: 'ru',
            units: [{ def: 'ru.T34M41', count: 2 }],
            setup: { kind: 'enter', turn: 2, edge: 'E', description: 'enter on Turn 2 along the east edge' },
          },
        ],
  ),
  ssr: (ASL_TESTBED_RUSSIANS_SCENARIO.ssr ?? []).filter((r) => r.module !== 'early-war-doctrine'),
};

/**
 * TB29O: TB29 for vehicular Overrun (full ASL D7, A9.74, A12.41, B27.3, C5.64). The Russians also receive three foxholes in
 * their setup area (a foxhole is +4 TEM against an Overrun, B27.3) and may set up one squad (or its equivalent) HIP (an
 * Overrun of a Location with no Known enemy waits for the combined PAATC, A12.41). The PzKpfw IVH platoon (base FP 4), the
 * SPW 251/1 (2) and the PzKpfw III(Fl) (FT only) overrun; the 45mm AT Gun has OVR Prevention. Dev fixtures are in
 * `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_MOTION_OVERRUN_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_MOTION_SCENARIO,
  id: 'asl-testbed-motion-overrun',
  number: 'TB29O',
  title: 'TB29O Full ASL Test Bed: Overrun',
  notes: [
    ...(ASL_TESTBED_MOTION_SCENARIO.notes ?? []),
    'Overrun (D7): the German armor overruns Russian infantry in the open, in foxholes and hidden; the Russians answer with OVR Prevention (C5.64) and Reaction Fire (D7.2).',
  ],
  ssr: [
    ...(ASL_TESTBED_MOTION_SCENARIO.ssr ?? []),
    {
      module: 'fortifications',
      params: { side: 'ru', foxholes: 3, within: 'setup', rule: 'SSR 11' },
      text: 'The Russians receive three 1-squad foxholes, set up in the Russian setup area (B27.1).',
    },
    {
      module: 'hidden-units',
      params: { side: 'ru', quota: 1, notOpenGround: true, rule: 'SSR 12' },
      text: 'One Russian squad (or its equivalent) may set up using HIP (A12.3) in a hex that is not Open Ground.',
    },
  ],
};

/**
 * The test bed for transporting personnel (full ASL D6, D15, and PRC in A7, A8, A11): board w north of board x, June
 * 1944. The Germans set up on board w with armored halftracks (two SPW 251/1, a SPW 251/sMG with its 2-4-7 HS Passenger
 * by German Vehicle Note 58, a SPW 250/1, a SPW 251/10), an Opel truck and a PzKpfw IVH to carry Riders (a 4-6-7 and an
 * 8-1 may set up on it, D6.2); the British hold board x with Universal Carriers (two Carrier A, a Carrier B, a Carrier
 * C, a Carrier MMG A, a Carrier 3-in MTR), a Churchill VII Crocodile with its fuel trailer, a 15-cwt truck, a 2pdr AT
 * Gun and infantry. The British move first. A start-state SSR puts a halftrack's Passengers under a BU counter. Dev
 * fixtures are in `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_TRANSPORTS_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-transports',
  number: 'TB30',
  title: 'TB30 Full ASL Test Bed: Transports',
  place: 'Training ground, Normandy',
  date: '20 June 1944',
  boards: [
    { board: 'w', position: '0,0' },
    { board: 'x', position: '0,1' },
  ],
  month: 6,
  turns: 6,
  firstSide: 'br',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3, setupFirst: true },
    { side: 'br', name: 'British', nationality: 'br', elr: 3, san: 3 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Transports (D6): Passengers in armored halftracks and Carriers, Riders on tanks and trucks, and the fire at and from them (PRC) as those rules land.',
  ],
  forces: [
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L91', count: 1 },
        { def: 'ge.L80', count: 1 },
        { def: 'ge.467', count: 2, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 3 },
        { def: 'ge.L81', count: 1 },
        { def: 'ge.spw2511', count: 2 },
        // German Vehicle Note 58: it starts play with a 2-4-7 HS Passenger (set up aboard it, ASLRB D6.1).
        { def: 'ge.spw251mg', count: 1 },
        { def: 'ge.247h', count: 1 },
        { def: 'ge.spw2501', count: 1 },
        // A 37L-armed halftrack with a removable AAMG (German Vehicle Note 65; ASLRB D6.631).
        { def: 'ge.spw25110', count: 1 },
        { def: 'ge.opel', count: 1 },
        { def: 'ge.pzivh', count: 1 },
        // A captured British 15-cwt truck, for a SMC Temporary Driver (ASLRB A21.21, SSR 3).
        { def: 'br.cwt15', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on board w', hexes: hexesWhere('w', { numbered: [1, 10] }) },
    },
    {
      id: 'br',
      side: 'br',
      units: [
        { def: 'br.L91', count: 1 },
        { def: 'br.L80', count: 1 },
        { def: 'br.458', count: 2, withSw: ['br.LMG'] },
        { def: 'br.458', count: 1, withSw: ['br.PIAT'] },
        { def: 'br.458', count: 1 },
        { def: 'br.228c', count: 1, withSw: ['br.AT40L'] },
        { def: 'br.carra', count: 2 },
        // Carrier B (an ATR MA, British Vehicle Note Q) and Carrier C (a PIAT from 7/43, British Vehicle Note 64).
        { def: 'br.carrb', count: 1 },
        { def: 'br.carrc', count: 1 },
        { def: 'br.carrmmga', count: 1 },
        // Its armored fuel trailer for the FT (British Vehicle Note 39; ASLRB C10.4, C10.41).
        { def: 'br.churcroc', count: 1 },
        { def: 'br.carr3in', count: 1 },
        { def: 'br.cwt15', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on board x', hexes: hexesWhere('x', { numbered: [1, 10] }) },
    },
  ],
  victoryText: 'The British win at game end if they Control at least ten hexes of board w numbered 1-5.',
  victory: [{ kind: 'controlHexes', side: 'br', hexes: hexesWhere('w', { numbered: [1, 5] }), atLeast: 10, hexesLabel: 'board w hexes numbered 1-5' }],
  ssr: [
    // Start states the dice would otherwise have to give, for play tests: each applies only to what is set up in its hexes.
    {
      module: 'set-up-vehicle-state',
      params: { side: 'ge', hexes: ['wA2'], state: 'passengers-bu', rule: 'SSR 1' },
      text: 'A German armored halftrack set up in wA2 begins play with its Passengers beneath a BU counter (D6.62).',
    },
    {
      module: 'set-up-vehicle-state',
      params: { side: 'ge', hexes: ['wC2'], state: 'crew-abandoned-removed', rule: 'SSR 2' },
      text: 'A German vehicle set up in wC2 begins play Abandoned, its crew beneath it holding the armament it Removed (D5.4, D6.631).',
    },
    {
      module: 'set-up-vehicle-state',
      params: { side: 'ge', hexes: ['wE2'], state: 'smc-crew', rule: 'SSR 3' },
      text: 'A German vehicle set up in wE2 with a German SMC begins play manned by that SMC as its Temporary crew or Driver (A21.21, A21.22).',
    },
  ],
};

/**
 * TB30TR: TB30 with a German 75mm PaK 40 and its crew added, for shots at the Churchill Crocodile's armored fuel trailer
 * (ASLRB C10.41; British Vehicle Notes 38, 39): a trailer is a separate To Hit target at +3, but only through a side Target
 * Facing of the towing vehicle; a rear hull hit, or a miss by one followed by a dr of 1, strikes it too. Dev fixtures are in
 * `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_TRANSPORTS_TRAILER_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_TRANSPORTS_SCENARIO,
  id: 'asl-testbed-transports-trailer',
  number: 'TB30TR',
  title: 'TB30TR Full ASL Test Bed: Shots at a Trailer',
  notes: [
    ...(ASL_TESTBED_TRANSPORTS_SCENARIO.notes ?? []),
    'A German 75mm PaK 40 may fire at the Churchill Crocodile\'s fuel trailer as its own target (+3 To Hit) when it sees the Churchill\'s side (C10.41); a rear hull hit or a miss by one (then a dr of 1) strikes the trailer as well.',
  ],
  forces: [
    { ...ASL_TESTBED_TRANSPORTS_SCENARIO.forces[0]!, units: [...ASL_TESTBED_TRANSPORTS_SCENARIO.forces[0]!.units, { def: 'ge.228c', count: 1, withSw: ['ge.AT75L'] }] },
    ASL_TESTBED_TRANSPORTS_SCENARIO.forces[1]!,
  ],
};

/**
 * TB30D: Riders and Lend-Lease transports in 1943 (full ASL D6.2, D6.22, D6.64; U.S. Multi-Applicable Vehicle Notes E and
 * Z): board w north of board x, July 1943. The Russians set up on board x with two T-34 M43 to carry Riders (any
 * nationality may use AFV Riders from 1943, D6.2) and a Lend-Lease M3A1 halftrack, whose Passengers may fire its secondary
 * AAMG (U.S. Note E) and whose crew carries an inherent Bazooka (U.S. Note Z); the Germans hold board w with a SPW 251/1
 * and infantry; a third T-34 and a squad enter on Turn 1 along the south edge, the squad as its Riders if the Russian player
 * wishes. The Russians move first. Dev fixtures are in `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_TRANSPORTS_1943_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_TRANSPORTS_SCENARIO,
  id: 'asl-testbed-transports-1943',
  number: 'TB30D',
  title: 'TB30D Full ASL Test Bed: Riders and Lend-Lease Transports',
  place: 'Training ground, Eastern Front',
  date: '12 July 1943',
  month: 7,
  turns: 6,
  firstSide: 'ru',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3, setupFirst: true },
    // The Lend-Lease M3A1 is the U.S. counter: not a captured vehicle.
    { side: 'ru', name: 'Russian', nationality: 'ru', nationalities: ['ru', 'am'], elr: 3, san: 3 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Riders (D6.2-D6.24) on T-34s in 1943, and a Lend-Lease M3A1 halftrack (U.S. Vehicle Notes E and Z) with its Passengers.',
  ],
  forces: [
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L81', count: 1 },
        { def: 'ge.467', count: 1, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 2 },
        { def: 'ge.spw2511', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on board w', hexes: hexesWhere('w', { numbered: [1, 10] }) },
    },
    {
      id: 'ru',
      side: 'ru',
      units: [
        { def: 'ru.L91', count: 1 },
        { def: 'ru.L81', count: 1 },
        { def: 'ru.447', count: 1, withSw: ['ru.LMG'] },
        { def: 'ru.447', count: 3 },
        { def: 'ru.T34M43', count: 2 },
        { def: 'am.M3A1ht', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on board x', hexes: hexesWhere('x', { numbered: [1, 10] }) },
    },
    // An entering force whose squad may come on as Riders of its T-34 (D6.2, D6.3).
    {
      id: 'ru-entry',
      side: 'ru',
      units: [
        { def: 'ru.447', count: 1 },
        { def: 'ru.T34M43', count: 1 },
      ],
      setup: { kind: 'enter', turn: 1, edge: 'S', description: 'enter on Turn 1 along the south edge, the squad aboard the T-34 if you wish' },
    },
  ],
  victoryText: 'The Russians win at game end if they Control at least six hexes of board w numbered 1-5.',
  victory: [{ kind: 'controlHexes', side: 'ru', hexes: hexesWhere('w', { numbered: [1, 5] }), atLeast: 6, hexesLabel: 'board w hexes numbered 1-5' }],
  ssr: [],
};

/**
 * The test bed for horse-drawn transport and Cavalry (full ASL D12, A13): board x north of board t, flat open grain and
 * roads, August 1941. The Russians set up on board t with two horse-drawn wagons (one to tow the 45mm AT Gun) and
 * infantry, the Germans on board x with a PzKpfw 35(t), MGs and infantry; the Germans move first. The Horse counters (A13)
 * join with the Cavalry rules. Dev fixtures are in `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_CAVALRY_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-cavalry',
  number: 'TB31',
  title: 'TB31 Full ASL Test Bed: Horse and Cavalry',
  place: 'Training ground, Eastern Front',
  date: '10 August 1941',
  boards: [
    { board: 'x', position: '0,0' },
    { board: 't', position: '0,1' },
  ],
  month: 8,
  turns: 6,
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 3, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Horse-drawn transport (D12) and Cavalry (A13): the wagons spend MF by the Horse Drawn column, may Gallop, and two may combine to tow one Gun (D12.1-D12.4); the Horse counters join with the Cavalry rules.',
  ],
  forces: [
    {
      id: 'ru',
      side: 'ru',
      units: [
        { def: 'ru.L91', count: 1 },
        { def: 'ru.L81', count: 1 },
        { def: 'ru.447', count: 1, withSw: ['ru.MMG'] },
        { def: 'ru.447', count: 3 },
        { def: 'ru.228c', count: 1, withSw: ['ru.AT45L'] },
        { def: 'x.wagon', count: 2 },
      ],
      setup: { kind: 'area', description: 'set up on board t', hexes: hexesWhere('t', { numbered: [1, 10] }) },
    },
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L81', count: 1 },
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 2, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 1 },
        { def: 'ge.pz35t', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on board x hexes numbered 1-4', hexes: hexesWhere('x', { numbered: [1, 4] }) },
    },
  ],
  victoryText: 'The Germans win at game end if they Control at least ten hexes of board t.',
  victory: [{ kind: 'controlHexes', side: 'ge', hexes: hexesWhere('t', { numbered: [1, 10] }), atLeast: 10, hexesLabel: 'board t hexes' }],
  ssr: [],
};

/**
 * The test bed for Cavalry (full ASL A13): board x north of board t, flat open grain and roads, August 1941. The Russians set
 * up on board t with squads, a HS and leaders beside their Horse counters (a squad Horse per squad, a HS Horse, a SMC Horse per
 * leader), the Germans on board x hexes numbered 1-8 with MGs; the Russians move first. A unit mounts in its MPh (A13.31).
 */
export const ASL_TESTBED_CAVALRY_CHARGE_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_CAVALRY_SCENARIO,
  id: 'asl-testbed-cavalry-charge',
  number: 'TB31C',
  title: 'TB31C Full ASL Test Bed: Cavalry',
  firstSide: 'ru',
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Cavalry (A13): a unit mounts its Horse in the MPh (A13.31) and then moves on 12 MF by the Cavalry column, may Gallop (A13.36) and Charge a Known enemy Location three hexes or more away (A13.6). Mounted, it fires at half FP and is attacked with -2; its Horse is attacked on the ★ Vehicle line (A13.4-A13.511).',
  ],
  forces: [
    {
      id: 'ru',
      side: 'ru',
      units: [
        { def: 'ru.L91', count: 1 },
        { def: 'ru.L81', count: 1 },
        { def: 'ru.447', count: 4 },
        { def: 'ru.237h', count: 1 },
        { def: 'x.horse3', count: 4 },
        { def: 'x.horse2', count: 1 },
        { def: 'x.horse1', count: 2 },
      ],
      setup: { kind: 'area', description: 'set up on board t, each unit with its Horse counter', hexes: hexesWhere('t', { numbered: [1, 10] }) },
    },
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L81', count: 1 },
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 1, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 2 },
      ],
      setup: { kind: 'area', description: 'set up on board x hexes numbered 1-8', hexes: hexesWhere('x', { numbered: [1, 8] }) },
    },
  ],
  victoryText: 'The Russians win at game end if they Control at least six hexes of board x numbered 1-4.',
  victory: [{ kind: 'controlHexes', side: 'ru', hexes: hexesWhere('x', { numbered: [1, 4] }), atLeast: 6, hexesLabel: 'board x hexes numbered 1-4' }],
  ssr: [],
};

/**
 * The test bed for motorcycles and bicycles (full ASL D15): board x north of board t, flat open ground, grain and roads,
 * August 1941. The Germans set up on board t hexes numbered 3-10 with two squad cycles and a squad sidecar beside their
 * motorcycle troops and a squad on foot; the Russians on board t hexes numbered 1-2 with a squad holding a squad bicycle, its
 * leader beside it, and two squads in the open. The Germans move first. Dev fixtures are in `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_CYCLES_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-cycles',
  number: 'TB30M',
  title: 'TB30M Full ASL Test Bed: Motorcycles and Bicycles',
  place: 'Training ground, Eastern Front',
  date: '10 August 1941',
  boards: [
    { board: 'x', position: '0,0' },
    { board: 't', position: '0,1' },
  ],
  month: 8,
  turns: 6,
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 3, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Motorcycles (D15-D15.7): a unit mounts in its MPh for one MF and ¼ of the machine\'s MP (D15.41), rides by the Motorcycle column, may be Pushed off the road (D15.4); a sidecar may Overrun, a cycle only ride through (D15.43); Riders take the fire, not the machine (D15.5). Bicycles (D15.8-D15.85): mounted at no cost, ridden only across road hexsides at half MF; a bicyclist is not locked in Melee (A11.15, A11.71).',
  ],
  forces: [
    {
      id: 'ru',
      side: 'ru',
      units: [
        { def: 'ru.L81', count: 1 },
        { def: 'ru.447', count: 1, withSw: ['x.bicycle3'] },
        { def: 'ru.447', count: 1 },
        { def: 'ru.447', count: 1, withSw: ['ru.LMG'] },
      ],
      setup: { kind: 'area', description: 'set up on board t hexes numbered 1-2', hexes: hexesWhere('t', { numbered: [1, 2] }) },
    },
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L91', count: 1 },
        { def: 'ge.L81', count: 1 },
        { def: 'ge.467', count: 1 },
        // A sidecar carries three PP of SW if squad size; a cycle none (D15.2).
        { def: 'ge.467', count: 1, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 2 },
        { def: 'x.cycle3', count: 2 },
        { def: 'x.sidecar3', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on board t hexes numbered 3-10', hexes: hexesWhere('t', { numbered: [3, 10] }) },
    },
  ],
  victoryText: 'The Germans win at game end if they Control at least six hexes of board t numbered 1-2.',
  victory: [{ kind: 'controlHexes', side: 'ge', hexes: hexesWhere('t', { numbered: [1, 2] }), atLeast: 6, hexesLabel: 'board t hexes numbered 1-2' }],
  ssr: [],
};

/** The scenarios that play under the Full ASL ruleset. */
/**
 * The test bed for Offboard Artillery (full ASL C1): two boards stacked, v on top and u below. The Germans set up on board
 * v's hexes numbered 1-8 (Friendly Board Edge north), the Russians on board u (south); the Germans move first. Each side has
 * a battery called by a leader with a radio: a German 105mm battery (Normal ammunition, 8B/3R, with WP) and a Russian 122mm battery
 * with Scarce ammunition (5B/2R plus a red: 5B/3R; the 1942 Russian radio has Contact 7). The Germans also have an 81mm
 * battalion mortar battery Pre-Registered (8B/3R plus a black) on a Field Phone that a leader may set up hidden; the
 * Russians a 76mm battery with Plentiful ammunition called by an Offboard Observer at Level 2 of GG5 (6B/2R; Contact and
 * Maintenance automatic). Targets stand in the stone and wooden buildings, woods and open ground between. Dev fixtures
 * are in `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_ARTILLERY_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-artillery',
  number: 'TB27',
  title: 'TB27 Full ASL Test Bed: Artillery',
  place: 'Training ground, Eastern Front',
  date: '20 September 1942',
  boards: [
    { board: 'v', position: '0,0' },
    { board: 'u', position: '0,1' },
  ],
  month: 9,
  turns: 6,
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 3, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Offboard Artillery (C1): at the start of his PFPh, or of the DFPh, each side may call each of its batteries: the leader possessing its radio or Field Phone, in Good Order, makes a Radio Contact DR (Maintenance DR, -1, if he held Contact from a preceding phase; -2 for battalion mortar OBA). Contact made, a Battery Access chit is drawn from that battery\'s Draw Pile in front of both players: black gives Access, red does not, and the second red drawn loses the battery for the scenario (C1.2-C1.22). An Original 12 breaks a radio down; a Field Phone is eliminated by its X12, or by a cut line (C1.23). The Observer may do nothing else that phase, nor move in the next MPh after using it in the PFPh (C1.6).',
  ],
  forces: [
    {
      id: 'ru',
      side: 'ru',
      units: [
        { def: 'ru.L91', count: 1, withSw: ['ru.Radio'] },
        { def: 'ru.L81', count: 1 },
        { def: 'ru.447', count: 1, withSw: ['ru.MMG'] },
        { def: 'ru.447', count: 1, withSw: ['ru.LMG'] },
        { def: 'ru.447', count: 4 },
        { def: 'ru.426', count: 2 },
      ],
      setup: { kind: 'area', description: 'set up on board u', hexes: hexesWhere('u', { numbered: [1, 10] }) },
    },
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L92', count: 1, withSw: ['ge.Radio'] },
        { def: 'ge.L81', count: 1, withSw: ['ge.Phone'] },
        { def: 'ge.L80', count: 1 },
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 1, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 4 },
      ],
      setup: { kind: 'area', description: 'set up on board v hexes numbered 1-8', hexes: hexesWhere('v', { numbered: [1, 8] }) },
    },
  ],
  victoryText: 'The Russians win at game end if they Control at least three of the seven multi-hex stone buildings of board u on/between hexrows I and P.',
  victory: [{ kind: 'controlBuildings', side: 'ru', buildings: TESTBED_VC_BUILDINGS, atLeast: 3 }],
  ssr: [
    {
      module: 'oba',
      params: {
        rule: 'SSR 1',
        batteries: [
          { id: 'ge-105', side: 'ge', caliber: 105, ammo: 'normal', radio: 'ge.Radio', wp: true },
          { id: 'ge-81', side: 'ge', caliber: 81, battalionMortar: true, preRegistered: true, radio: 'ge.Phone', edge: 'N' },
          { id: 'ru-122', side: 'ru', caliber: 122, ammo: 'scarce', radio: 'ru.Radio' },
          { id: 'ru-76', side: 'ru', caliber: 76, ammo: 'plentiful', offboard: { hex: 'uGG5', level: 2 } },
        ],
      },
      text: 'German OBA: one 100+mm battery (Normal ammunition; it has WP, C1.71) on the radio, and one 80+mm battalion mortar battery (Pre-Registered) on the Field Phone. Russian OBA: one 120+mm battery (Scarce ammunition) on the radio, and one 70+mm battery (Plentiful ammunition) called by an Offboard Observer at Level 2 of GG5 (C1.63).',
    },
    {
      module: 'hidden-units',
      params: { side: 'ge', quota: 1, rule: 'SSR 2' },
      text: 'One German squad, and any leader with it (the Field Phone\'s, say: C1.23), may set up using HIP (A12.3).',
    },
  ],
};

/**
 * TB27B: TB27's boards and forces with the two SSR/DYO-only OBA rules. The German player is entitled to a pre-game
 * Bombardment (C1.8) of board u, or of two adjacent halfboards; the Russian radio calls a 120+mm Rocket OBA battery (C1.9)
 * instead of TB27's 120+mm howitzers. Dev fixtures are in `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_BOMBARDMENT_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_ARTILLERY_SCENARIO,
  id: 'asl-testbed-bombardment',
  number: 'TB27B',
  title: 'TB27B Full ASL Test Bed: Bombardment and Rocket OBA',
  notes: [
    ...(ASL_TESTBED_ARTILLERY_SCENARIO.notes ?? []),
    'Bombardment (C1.8): after setup the German player designates board u or v, or two adjacent halfboards; six dr spare the rows they name, and every other hex of the area takes its checks: buildings rubbled, vehicles and weapons knocked out, every unit a 2MC with its TEM as a negative DRM.',
    'Rocket OBA (C1.9): no SR, no Accuracy dr (Error is automatic), no Correction; one HE Fire Mission, with Harassing Fire\'s Blast Area at full FP.',
  ],
  ssr: [
    {
      ...ASL_TESTBED_ARTILLERY_SCENARIO.ssr![0]!,
      params: {
        rule: 'SSR 1',
        batteries: [
          { id: 'ge-105', side: 'ge', caliber: 105, ammo: 'normal', radio: 'ge.Radio', wp: true },
          { id: 'ge-81', side: 'ge', caliber: 81, battalionMortar: true, preRegistered: true, radio: 'ge.Phone', edge: 'N' },
          { id: 'ru-rkt', side: 'ru', caliber: 120, rocket: true, radio: 'ru.Radio' },
          { id: 'ru-76', side: 'ru', caliber: 76, ammo: 'plentiful', offboard: { hex: 'uGG5', level: 2 } },
        ],
      },
      text: 'German OBA: one 100+mm battery (Normal ammunition; it has WP, C1.71) on the radio, and one 80+mm battalion mortar battery (Pre-Registered) on the Field Phone. Russian OBA: one 120+mm Rocket OBA battery (C1.9) on the radio, and one 70+mm battery (Plentiful ammunition) called by an Offboard Observer at Level 2 of GG5 (C1.63).',
    },
    ASL_TESTBED_ARTILLERY_SCENARIO.ssr![1]!,
    { module: 'bombardment', params: { firer: 'ge', rule: 'SSR 3' }, text: 'The German player is entitled to a pre-game Bombardment (C1.8).' },
  ],
};

/**
 * TB27C: TB27's boards with Barrages (E12). The German 105mm battery records two Pre-Registered hexes, each of which may be
 * made Barrage-capable (E12.2: two hexes adjacent to it, not to each other, the same alignment for both), and has WP for
 * a WP Barrage (E12.6); the Germans, the Scenario Attacker entering from the north, also have a 105mm Creeping Barrage
 * (E12.7) recorded before all setup and Correcting itself south toward its Aiming Hex on the south edge. The Russians keep
 * their 122mm battery and the Offboard Observer's 76mm battery. Dev fixtures are in `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_BARRAGE_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_ARTILLERY_SCENARIO,
  id: 'asl-testbed-barrage',
  number: 'TB27C',
  title: 'TB27C Full ASL Test Bed: Barrages',
  notes: [
    ...(ASL_TESTBED_ARTILLERY_SCENARIO.notes ?? []),
    'Barrage (E12): before setup the German player records two Pre-Registered hexes for his 105mm battery and may make each Barrage-capable by recording two hexes adjacent to it and not to each other. A FFE placed directly on such a hex may be a Barrage: nine hexes in a line along that Hex Grain on the Barrage column, a +1 Hindrance; or a SMOKE or WP Barrage.',
    'Observation Plane (E7.6): the German 150mm battery\'s Observer is a plane just off the north edge. At the start of his PFPh/DFPh, before its Contact DR, it must pass a Sighting TC (Morale Level 8, with the E7.3 DRM) vs an enemy unit in the seven-hex Blast Area it plans, seen from any north edge hex he names; an Original 12 Recalls it, a Final DR of 12 or more gives the Russian player a Mistaken Attack with it vs the nearest German unit.',
    'Creeping Barrage (E12.7): before all setup the German player secretly records a Pre-Registered hex, its Barrage alignment parallel to the north edge, an Aiming Hex on the south edge, PFPh-only or PFPh-and-DFPh Corrections, and how many Game Turns it is used. It falls in pre-Game Turns, then Corrects two hexes toward the Aiming Hex in each German PFPh (and DFPh), without Observer or radio, until it Lifts.',
  ],
  forces: [
    ASL_TESTBED_ARTILLERY_SCENARIO.forces[0]!,
    {
      ...ASL_TESTBED_ARTILLERY_SCENARIO.forces[1]!,
      units: [
        { def: 'ge.L92', count: 1, withSw: ['ge.Radio'] },
        { def: 'ge.L81', count: 1 },
        { def: 'ge.L80', count: 1 },
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 1, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 4 },
      ],
    },
  ],
  ssr: [
    {
      ...ASL_TESTBED_ARTILLERY_SCENARIO.ssr![0]!,
      params: {
        rule: 'SSR 1',
        batteries: [
          { id: 'ge-105', side: 'ge', caliber: 105, ammo: 'normal', radio: 'ge.Radio', wp: true, preRegistered: 2 },
          { id: 'ge-cb', side: 'ge', caliber: 105, creeping: { edge: 'N' } },
          { id: 'ge-plane', side: 'ge', caliber: 150, ammo: 'normal', plane: { contact: 8 } },
          { id: 'ru-122', side: 'ru', caliber: 122, ammo: 'scarce', radio: 'ru.Radio' },
          { id: 'ru-76', side: 'ru', caliber: 76, ammo: 'plentiful', offboard: { hex: 'uGG5', level: 2 } },
        ],
      },
      text: 'German OBA: one 100+mm battery (Normal ammunition; it has WP, C1.71) on the radio with two Pre-Registered hexes, which may be Barrage-capable (E12.2); one 100+mm Creeping Barrage (E12.7) entering from the north edge; and one 150+mm battery observed by an Observation Plane (E7.6: inherent radio, Contact 8) from any hex of the north edge. Russian OBA: one 120+mm battery (Scarce ammunition) on the radio, and one 70+mm battery (Plentiful ammunition) called by an Offboard Observer at Level 2 of GG5 (C1.63).',
    },
    ASL_TESTBED_ARTILLERY_SCENARIO.ssr![1]!,
  ],
};

/**
 * TB27N: TB27 at night (E1, Base NVR 3). The German 81mm battalion mortar battery has IR (E1.93) and the Russians man an
 * 82mm mortar that has IR listed (C8.7): IR is fired at the start of a PFPh/DFPh once its firer sees an enemy unit or a
 * Gunflash has been placed (E1.91), and Illuminates six hexes until the end of the Player Turn. Dev fixtures are in
 * `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_NIGHT_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_ARTILLERY_SCENARIO,
  id: 'asl-testbed-night',
  number: 'TB27N',
  title: 'TB27N Full ASL Test Bed: Artillery at Night',
  notes: [
    ...(ASL_TESTBED_ARTILLERY_SCENARIO.notes ?? []),
    'Night (E1), Base NVR 3: a unit sees no farther than three hexes, except Illuminated Locations and Gunflashes. Every unit that fires reveals its Location as a Gunflash to any unit with a LOS to it (First/Final Fire until the end of the AFPh, other fire until the end of the Player Turn); fire at a Gunflash beyond the firer\'s NVR is as vs a concealed target.',
    'IR (E1.93): at the start of his PFPh or DFPh a mortar with IR makes a Usage dr (4 or less), then a To Hit DR for malfunction only, and places its IR in a Gunflash/Known enemy hex in its LOS or along that LOS (white Extent of Error halved), or exactly 6, 12, ... hexes away; OBA with IR declares an IR Fire Mission with its Contact attempt and fires its IR as a SR. An IR Illuminates six hexes until the end of the Player Turn.',
  ],
  forces: [
    { ...ASL_TESTBED_ARTILLERY_SCENARIO.forces[0]!, units: [...ASL_TESTBED_ARTILLERY_SCENARIO.forces[0]!.units, { def: 'ru.228c', count: 1, withSw: ['ru.MTR82s'] }] },
    ASL_TESTBED_ARTILLERY_SCENARIO.forces[1]!,
  ],
  ssr: [
    {
      ...ASL_TESTBED_ARTILLERY_SCENARIO.ssr![0]!,
      params: {
        rule: 'SSR 1',
        batteries: [
          { id: 'ge-105', side: 'ge', caliber: 105, ammo: 'normal', radio: 'ge.Radio', wp: true },
          { id: 'ge-81', side: 'ge', caliber: 81, battalionMortar: true, preRegistered: true, radio: 'ge.Phone', edge: 'N', ir: true },
          { id: 'ru-122', side: 'ru', caliber: 122, ammo: 'scarce', radio: 'ru.Radio' },
          { id: 'ru-76', side: 'ru', caliber: 76, ammo: 'plentiful', offboard: { hex: 'uGG5', level: 2 } },
        ],
      },
      text: 'German OBA: one 100+mm battery (Normal ammunition; it has WP, C1.71) on the radio, and one 80+mm battalion mortar battery (Pre-Registered; it has IR, E1.93) on the Field Phone. Russian OBA: one 120+mm battery (Scarce ammunition) on the radio, and one 70+mm battery (Plentiful ammunition) called by an Offboard Observer at Level 2 of GG5 (C1.63). The Russian 82mm mortar has IR (C8.7).',
    },
    ...ASL_TESTBED_ARTILLERY_SCENARIO.ssr!.slice(1),
    { module: 'night', params: { baseNvr: 3 }, text: 'Night (E1): the Base NVR is three hexes. Night rules apply as far as Open ASL implements them: the NVR, Gunflashes and Illumination by IR.' },
  ],
};

export const ASL_SCENARIOS: ScenarioDef[] = [ASL_TESTBED_SCENARIO, ASL_TESTBED_FIRE_SCENARIO, ASL_TESTBED_MINES_SCENARIO, ASL_TESTBED_PILLBOX_SCENARIO, ASL_TESTBED_VEHICLES_SCENARIO, ASL_TESTBED_DEPLOY_SCENARIO, ASL_TESTBED_MOVEMENT_SCENARIO, ASL_TESTBED_SHELLHOLES_SCENARIO, ASL_TESTBED_STACKING_SCENARIO, ASL_TESTBED_BRITISH_SCENARIO, ASL_TESTBED_MORALE_SCENARIO, ASL_TESTBED_CC_SCENARIO, ASL_TESTBED_PRISONERS_SCENARIO, ASL_TESTBED_HOB_SCENARIO, ASL_TESTBED_INTEGRITY_SCENARIO, ASL_TESTBED_CONCEALMENT_SCENARIO, ASL_TESTBED_SEARCH_SCENARIO, ASL_TESTBED_CONCEALMENT_VEHICLES_SCENARIO, ASL_TESTBED_FLAME_SCENARIO, ASL_TESTBED_DEMOLITION_SCENARIO, ASL_TESTBED_SMOKE_SCENARIO, ASL_TESTBED_RUSSIANS_SCENARIO, ASL_TESTBED_RADIOLESS_SCENARIO, ASL_TESTBED_COMMONWEALTH_SCENARIO, ASL_TESTBED_LATE_WAR_SCENARIO, ASL_TESTBED_VICTORY_SCENARIO, ASL_TESTBED_ORDNANCE_SCENARIO, ASL_TESTBED_ARTILLERY_SCENARIO, ASL_TESTBED_BOMBARDMENT_SCENARIO, ASL_TESTBED_BARRAGE_SCENARIO, ASL_TESTBED_NIGHT_SCENARIO, ASL_TESTBED_TOWING_SCENARIO, ASL_TESTBED_MOTION_SCENARIO, ASL_TESTBED_MOTION_DUG_IN_SCENARIO, ASL_TESTBED_MOTION_OVERRUN_SCENARIO, ASL_TESTBED_TRANSPORTS_SCENARIO, ASL_TESTBED_TRANSPORTS_1943_SCENARIO, ASL_TESTBED_TRANSPORTS_TRAILER_SCENARIO, ASL_TESTBED_CYCLES_SCENARIO, ASL_TESTBED_CAVALRY_SCENARIO, ASL_TESTBED_CAVALRY_CHARGE_SCENARIO];

/**
 * The test bed for Water Obstacles (full ASL B21, D16): board y, March 1945, with every grain hex a pond one level beneath
 * the ground (B21.2; SSR redraw at Level -1, drawn with board y's water art). The Germans set up east of hexrow P along
 * the ponds' banks; the Americans set up west of hexrow M and move first, their amphibians entering along the west edge on
 * Turn 1 (D16.8). Dev fixtures are in `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_WATER_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-water',
  number: 'TB32',
  title: 'TB32 Full ASL Test Bed: Amphibious',
  place: 'Training ground, Rhineland',
  date: '20 March 1945',
  boards: [{ board: 'y', position: '0,0', art: { overlays: ['grain-water'] } }],
  month: 3,
  turns: 6,
  firstSide: 'am',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3, setupFirst: true },
    { side: 'am', name: 'American', nationality: 'am', elr: 3, san: 3 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Water Obstacles (B21): every grain hex is a pond, one level beneath the surrounding ground (B21.2): a Crest Line where it meets the bank, so a unit IN the water sees only the first hex of each level above it, and a unit on the bank sees INTO the pond only across no other hexside of its level. Only an amphibian enters a pond (B21.4); no Bypass along a pond hexside (A4.3); no rout into it (A10.51); no SMOKE (A24.1) and no Fortification (B21.5) in it.',
  ],
  forces: [
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L80', count: 1 },
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 2 },
        { def: 'ge.228c', count: 1, withSw: ['ge.AT75L'] },
        { def: 'ge.kfz120', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on/east of hexrow Q', hexes: hexesWhere('y', { rows: ['Q', 'GG'] }) },
    },
    {
      id: 'am',
      side: 'am',
      units: [
        { def: 'am.L81', count: 1 },
        { def: 'am.666', count: 3 },
        { def: 'am.666', count: 1, withSw: ['am.BAZ45'] },
        { def: 'am.LVT4', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on/west of hexrow L', hexes: hexesWhere('y', { rows: ['A', 'L'] }) },
    },
    {
      id: 'am-swim',
      side: 'am',
      units: [
        { def: 'am.M4dd', count: 2 },
        { def: 'am.DUKW', count: 2 },
      ],
      setup: { kind: 'enter', turn: 1, edge: 'W', description: 'enter on Turn 1 along the west edge (D16.8)' },
    },
  ],
  victoryText: 'The Americans win at game end if they Control at least six hexes on/east of hexrow X.',
  victory: [{ kind: 'controlHexes', side: 'am', hexes: hexesWhere('y', { rows: ['X', 'GG'] }), atLeast: 6, hexesLabel: 'hexes on/east of hexrow X' }],
  ssr: [
    { module: 'redraw-terrain', params: { terrain: { grain: 'pond' }, elevation: -1 }, text: 'Every grain hex is a pond (B21.13), one level beneath the surrounding terrain (B21.2).' },
    { module: 'water', params: {}, text: 'The ponds are not fordable (B21.13): a vehicle eliminated in one leaves no wreck.' },
  ],
};

/** Board t's road from C3 to N3, along the north edge of the board: plowed in the Deep Snow variant (E3.733). */
export const T33_PLOWED_ROAD = ['tC3', 'tD2', 'tE2', 'tF1', 'tG2', 'tH1', 'tI1', 'tJ1', 'tK2', 'tL2', 'tM3', 'tN3'];

/**
 * The test bed for snow and Aerosans (full ASL E3.72, D17, D12.5): board x north of board t (TB31's geometry), January 1943,
 * Ground Snow under an overcast sky (drawn with the winter art). The Germans hold board x with a foxhole, a trench and a
 * Wire counter; the Russians set up on board t and move first. Variants: TB33D Deep Snow with a plowed road and two Drifts,
 * TB33M Mud, TB33X Extreme Winter. Dev fixtures are in `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_SNOW_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-snow',
  number: 'TB33',
  title: 'TB33 Full ASL Test Bed: Winter Aerosans',
  place: 'Training ground, Eastern Front',
  date: '20 January 1943',
  boards: [
    { board: 'x', position: '0,0' },
    { board: 't', position: '0,1' },
  ],
  month: 1,
  turns: 6,
  firstSide: 'ru',
  weather: { sky: 'overcast', ground: 'snow', wind: { from: 'NW', force: 'breeze' } },
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3, setupFirst: true },
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 3 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Ground Snow (E3.72): EC are Wet; Infantry pay one more MF per level changed and have no road bonus; vehicles pay at least one MP per road hex, and every non-tracked vehicle one more MP per hexside; Blazes spread only across building and woods symbols; Entrenching +2; Water Obstacles freeze (B21.6).',
  ],
  forces: [
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L80', count: 1 },
        { def: 'ge.467', count: 1, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 3 },
        { def: 'ge.228c', count: 1, withSw: ['ge.AT37L'] },
        { def: 'ge.pziiin', count: 1 },
        { def: 'ge.opel', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on board x', hexes: hexesWhere('x', { numbered: [1, 10] }) },
    },
    {
      id: 'ru',
      side: 'ru',
      units: [
        { def: 'ru.L81', count: 1 },
        { def: 'ru.447', count: 4 },
        { def: 'ru.NKL26', count: 2 },
        { def: 'ru.RF8GAZ98', count: 1 },
        { def: 'x.sledge', count: 2 },
      ],
      setup: { kind: 'area', description: 'set up on board t', hexes: hexesWhere('t', { numbered: [1, 10] }) },
    },
  ],
  victoryText: 'The Russians win at game end if they Control at least six hexes of board x.',
  victory: [{ kind: 'controlHexes', side: 'ru', hexes: hexesWhere('x', { numbered: [1, 10] }), atLeast: 6, hexesLabel: 'board x hexes' }],
  ssr: [
    {
      module: 'fortifications',
      params: { side: 'ge', foxholes: 2, trenches: 1, wire: 1, within: 'setup', rule: 'SSR 1' },
      text: 'The Germans receive two squads of foxhole capacity, one trench and one Wire counter, set up in the German setup area, hidden or open per A12.33.',
    },
  ],
};

/** TB33D: TB33 in Deep Snow (E3.73), with board t's north road plowed and two Drifts on board x (E3.75). */
export const ASL_TESTBED_DEEP_SNOW_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SNOW_SCENARIO,
  id: 'asl-testbed-deep-snow',
  number: 'TB33D',
  title: 'TB33D Full ASL Test Bed: Deep Snow and Drifts',
  weather: { sky: 'overcast', ground: 'deepSnow', wind: { from: 'NW', force: 'breeze' } },
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Deep Snow (E3.73): EC are Snow; Infantry pay ½ MF more per hexside (not into woods, buildings or rubble, nor across a plowed road hexside) besides Ground Snow\'s level-change MF; the road bonus only along plowed roads; brush is Open Ground; HE attacks in Open Ground +1 TEM, their Residual FP one column lower; minefields +1, A-P at half FP, A-T one factor less; tracked vehicles pay one MP more per hexside, non-tracked two (one along a plowed road), at least one MP per road hex; no SMOKE outside buildings (E3.734); a vehicle entering a hex off a plowed road chances the secret Bog DR (D8.23).',
    'Drifts (E3.75): crossing a Drift hexside takes all a unit\'s MF/MP, and a vehicle a Bog Check with the Deep Snow DRM (bogged, it stays in the hex with the Drift counter); a Drift is a hedge hexside and is never Bypassed.',
  ],
  ssr: [
    ...ASL_TESTBED_SNOW_SCENARIO.ssr,
    { module: 'plowed-roads', params: { hexes: T33_PLOWED_ROAD }, text: 'The road of board t from C3 to N3 is plowed (E3.733).' },
    { module: 'drifts', params: { hexsides: [['xCC4', 'xCC5'], ['xFF5', 'xFF6']] }, text: 'Drifts lie on the CC4-CC5 and FF5-FF6 hexsides of board x (E3.75).' },
  ],
};

/**
 * TB33DW: TB33D with a third Drift on the CC4-DD4 hexside, beside board x's wooden building in DD4. A Drift is a hedge for
 * Wall Advantage (E3.752, B9.32), and a unit in a building (TEM +2, more than the hedge's +1) claims WA over it by choice
 * rather than by force (B9.323): TB33D's Drift hexes are all Open Ground, where WA is mandatory.
 */
export const ASL_TESTBED_DEEP_SNOW_WA_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_DEEP_SNOW_SCENARIO,
  id: 'asl-testbed-deep-snow-wa',
  number: 'TB33DW',
  title: 'TB33DW Full ASL Test Bed: Wall Advantage at a Drift',
  notes: [
    ...(ASL_TESTBED_DEEP_SNOW_SCENARIO.notes ?? []),
    'A third Drift lies on the CC4-DD4 hexside, beside the wooden building of DD4: a unit there may claim Wall Advantage over the Drift (a hedge, E3.752) in its RPh, but need not (B9.32, B9.323).',
  ],
  ssr: [
    ...ASL_TESTBED_SNOW_SCENARIO.ssr,
    { module: 'plowed-roads', params: { hexes: T33_PLOWED_ROAD }, text: 'The road of board t from C3 to N3 is plowed (E3.733).' },
    { module: 'drifts', params: { hexsides: [['xCC4', 'xCC5'], ['xFF5', 'xFF6'], ['xCC4', 'xDD4']] }, text: 'Drifts lie on the CC4-CC5, FF5-FF6 and CC4-DD4 hexsides of board x (E3.75).' },
  ],
};

/** TB33M: TB33 in Mud (E3.6), March 1943. Aerosans move only on snow (D17.2). */
export const ASL_TESTBED_MUD_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SNOW_SCENARIO,
  id: 'asl-testbed-mud',
  number: 'TB33M',
  title: 'TB33M Full ASL Test Bed: Mud',
  date: '20 March 1943',
  month: 3,
  weather: { sky: 'overcast', ground: 'mud', wind: { from: 'NW', force: 'breeze' } },
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Mud (E3.6): EC are Mud; ½ MF (one MP) more per Open Ground hexside; no road bonus on unpaved roads, which are Open Ground; HE attacks in Open Ground +1 TEM, their Residual FP one column lower; Entrenching +1; Manhandling +3; no SMOKE outside buildings (E3.734); Blazes spread only across building, woods, brush, grain or in-season orchard symbols; a vehicle entering a hex chances the secret Bog DR (D8.23).',
  ],
};

/**
 * TB33X: TB33 in Extreme Winter (E3.74) with Ground Snow, January 1942, without the Aerosans. The German weapons' B#/X# are
 * two less (E3.741), German Personnel outside a building suffer Casualty Reduction on an Original Rally DR of 11 (12 already does)
 * (E3.742), no foxholes are dug (E3.743), and each German vehicle set up onboard not in Motion is Immobilized on a dr of 6
 * before its first Start (E3.744). The German ELR is one less (E3.741's note).
 */
export const ASL_TESTBED_EXTREME_WINTER_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SNOW_SCENARIO,
  id: 'asl-testbed-extreme-winter',
  number: 'TB33X',
  title: 'TB33X Full ASL Test Bed: Extreme Winter',
  date: '20 January 1942',
  month: 1,
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 2, san: 3, setupFirst: true },
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 3 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Extreme Winter (E3.74) with Ground Snow: EC are Snow. Before April 1942 the Axis weapons\' B#/X# are two less (Russians before April 1941: one less) [EXC: DC]; Axis Personnel (Russians before April 1941) outside a building or pillbox suffer Casualty Reduction on an Original Rally DR of 11 (12 already does); no foxholes may be dug; the Axis Scenario Defender makes a dr for each motorized vehicle set up onboard and not in Motion before its first Start MP: on a 6 it is Immobilized.',
  ],
  forces: [
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L80', count: 1 },
        { def: 'ge.467', count: 1, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 2 },
        { def: 'ge.228c', count: 1, withSw: ['ge.AT37L'] },
        { def: 'ge.pz35t', count: 1 },
        { def: 'ge.opel', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on board x', hexes: hexesWhere('x', { numbered: [1, 10] }) },
    },
    {
      id: 'ru',
      side: 'ru',
      units: [
        { def: 'ru.L81', count: 1 },
        { def: 'ru.447', count: 1, withSw: ['ru.LMG'] },
        { def: 'ru.447', count: 4 },
        { def: 'x.sledge', count: 2 },
      ],
      // Entering from offboard makes the Germans the Scenario Defender (Index), whom E3.744 names.
      setup: { kind: 'enter', turn: 1, edge: 'S', description: 'enter on Turn 1 along the south edge of board t' },
    },
  ],
  ssr: [
    {
      module: 'fortifications',
      params: { side: 'ge', trenches: 1, wire: 1, within: 'setup', rule: 'SSR 1' },
      text: 'The Germans receive one trench and one Wire counter, set up in the German setup area, hidden or open per A12.33.',
    },
    { module: 'extreme-winter', params: {}, text: 'Extreme Winter (E3.74) is in effect.' },
  ],
};

/**
 * TB31G: TB31C with German Cavalry and a German Gun. The Germans hold board x with two squads and a leader beside their squad
 * Horses (A13.1: they may set up mounted, and a mounted squad Deploys in their RPh, A13.32) and a 37mm AT Gun with its
 * crew, whose Infantry must use OVR Prevention against Cavalry entering its hex (A13.351, C5.64).
 */
export const ASL_TESTBED_CAVALRY_GERMAN_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_CAVALRY_CHARGE_SCENARIO,
  id: 'asl-testbed-cavalry-german',
  number: 'TB31G',
  title: 'TB31G Full ASL Test Bed: German Cavalry and Gun',
  notes: [
    ...(ASL_TESTBED_CAVALRY_CHARGE_SCENARIO.notes ?? []),
    'The Germans have Cavalry too: a mounted squad may Deploy in the RPh, the new HS taking a HS Horse of its own (A1.31, A13.32). A Gun\'s crew uses OVR Prevention against Cavalry entering its Location (A13.351, C5.64).',
  ],
  forces: [
    ASL_TESTBED_CAVALRY_CHARGE_SCENARIO.forces[0]!,
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L81', count: 1 },
        { def: 'ge.L91', count: 1 },
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 1, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 4 },
        { def: 'ge.228c', count: 1, withSw: ['ge.AT37L'] },
        { def: 'x.horse3', count: 2 },
      ],
      setup: { kind: 'area', description: 'set up on board x hexes numbered 1-8, each Cavalry unit with its Horse counter', hexes: hexesWhere('x', { numbered: [1, 8] }) },
    },
  ],
};

/**
 * TB32L: TB32 with cargo for the amphibians. The Americans add a 57mm AT Gun with its crew and a Jeep to load on the LVT4 (U.S.
 * Vehicle Note 51), and a squad entering with the swimming force to ride a DUKW in as its Passenger (D16.8, D6.1).
 */
export const ASL_TESTBED_WATER_CARGO_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_WATER_SCENARIO,
  id: 'asl-testbed-water-cargo',
  number: 'TB32L',
  title: 'TB32L Full ASL Test Bed: Amphibious Cargo',
  notes: [
    ...(ASL_TESTBED_WATER_SCENARIO.notes ?? []),
    'Cargo: the LVT4 carries a Gun or a Jeep as well as Personnel (U.S. Vehicle Note 51), and a DUKW swims in with a squad aboard as its Passenger.',
  ],
  forces: [
    ASL_TESTBED_WATER_SCENARIO.forces[0]!,
    { ...ASL_TESTBED_WATER_SCENARIO.forces[1]!, units: [...ASL_TESTBED_WATER_SCENARIO.forces[1]!.units, { def: 'am.228c', count: 1, withSw: ['am.AT57L'] }, { def: 'am.Jeep', count: 1 }] },
    { ...ASL_TESTBED_WATER_SCENARIO.forces[2]!, units: [...ASL_TESTBED_WATER_SCENARIO.forces[2]!.units, { def: 'am.666', count: 1 }] },
  ],
};

/**
 * TB27T: TB27's boards in late 1944 with an OP tank on each side (ASLRB H1.46, C1.6 EXC). The German PzKpfw IV OP (a PzKpfw IVJ,
 * H1.462) carries the radio of a 150mm battery and Observes Buttoned Up with no penalty; the British Cromwell OP (H1.4641) the
 * radio of an 88mm (25-pounder) battery, +1 to its Accuracy dr while BU, its MA a 4 FP CMG with ROF 1 and no 75mm Gun, plus
 * its BMG and a 4 FP AAMG (H1.464). Each tank's inherent Observer may leave it as an 8-0 leader and re-enter it (H1.461).
 */
export const ASL_TESTBED_OP_TANK_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_ARTILLERY_SCENARIO,
  id: 'asl-testbed-op-tank',
  number: 'TB27T',
  title: 'TB27T Full ASL Test Bed: OP Tanks',
  place: 'Training ground, North-West Europe',
  date: '20 September 1944',
  month: 9,
  sides: [
    { side: 'br', name: 'British', nationality: 'br', elr: 3, san: 3, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'OP tanks (H1.46): each side\'s battery is called by the inherent Observer of its OP tank, using the tank\'s radio as a radio SW that cannot be removed from it. The OP tank Observes Buttoned Up (C1.6 EXC); a non-German OP tank adds +1 to the Accuracy dr while BU. No Radio Contact while it is Stunned, Shocked or Recalled, nor in Motion in the PFPh; after a PFPh call it may not move in the MPh. Its Observer may leave it in its MPh as an 8-0 leader and re-enter it later; while he is out it cannot Observe. A hit on the CE OP tank falls on its Observer instead of the crew.',
  ],
  forces: [
    {
      id: 'br',
      side: 'br',
      units: [
        { def: 'br.cromivop', count: 1, withSw: ['br.Radio'] },
        { def: 'br.L91', count: 1 },
        { def: 'br.457', count: 1, withSw: ['br.LMG'] },
        { def: 'br.457', count: 2 },
        { def: 'br.447', count: 2 },
      ],
      setup: { kind: 'area', description: 'set up on board u', hexes: hexesWhere('u', { numbered: [1, 10] }) },
    },
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.pzivj', count: 1, withSw: ['ge.Radio'] },
        { def: 'ge.L91', count: 1 },
        { def: 'ge.467', count: 1, withSw: ['ge.MMG'] },
        { def: 'ge.467', count: 1, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 2 },
      ],
      setup: { kind: 'area', description: 'set up on board v hexes numbered 1-8', hexes: hexesWhere('v', { numbered: [1, 8] }) },
    },
  ],
  victoryText: 'The British win at game end if they Control at least three of the seven multi-hex stone buildings of board u on/between hexrows I and P.',
  victory: [{ kind: 'controlBuildings', side: 'br', buildings: TESTBED_VC_BUILDINGS, atLeast: 3 }],
  ssr: [
    {
      module: 'oba',
      params: {
        rule: 'SSR 1',
        batteries: [
          { id: 'ge-150', side: 'ge', caliber: 150, ammo: 'normal', radio: 'ge.Radio', opTank: true },
          { id: 'br-88', side: 'br', caliber: 88, ammo: 'normal', radio: 'br.Radio', opTank: true },
        ],
      },
      text: 'German OBA: one 150+mm battery (Normal ammunition) Observed by the PzKpfw IV OP (H1.462). British OBA: one 80+mm battery (Normal ammunition) Observed by the Cromwell OP (H1.4641).',
    },
  ],
};

ASL_SCENARIOS.push(ASL_TESTBED_WATER_SCENARIO, ASL_TESTBED_SNOW_SCENARIO, ASL_TESTBED_DEEP_SNOW_SCENARIO, ASL_TESTBED_DEEP_SNOW_WA_SCENARIO, ASL_TESTBED_MUD_SCENARIO, ASL_TESTBED_EXTREME_WINTER_SCENARIO, ASL_TESTBED_CAVALRY_GERMAN_SCENARIO, ASL_TESTBED_WATER_CARGO_SCENARIO, ASL_TESTBED_OP_TANK_SCENARIO);

/**
 * TB19W: TB19 with a German wreck to attack and Russian flame (ASLRB D10.1, A22, A22.6, A23.6, C7.346). A German vehicle set
 * up in uS5 begins play a wreck (not burning); the Russians have MOL capability and add a 4-4-7 with a FT, beside TB19's DC
 * holders. A wreck may be attacked as a vehicle: by a Thrown DC (A23.6) even with enemy units in its Location, by a FT and
 * by a MOL. Dev fixtures are in `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_DEMOLITION_WRECK_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_DEMOLITION_SCENARIO,
  id: 'asl-testbed-demolition-wreck',
  number: 'TB19W',
  title: 'TB19W Full ASL Test Bed: Flame and Demolition at a Wreck',
  forces: [
    ...ASL_TESTBED_DEMOLITION_SCENARIO.forces,
    { ...ASL_TESTBED_DEMOLITION_SCENARIO.forces.find((f) => f.side === 'ru')!, id: 'ru-ft', units: [{ def: 'ru.447', count: 1, withSw: ['ru.FT'] }] },
  ],
  notes: [
    ...ASL_TESTBED_DEMOLITION_SCENARIO.notes!,
    'A wreck (D10.1) in uS5, not burning, attacked as a vehicle: by a Thrown DC (A23.6, C7.346), a FT (A22) or a MOL (A22.6). The Russians add a 4-4-7 with a FT and have MOL capability.',
  ],
  ssr: [
    ...ASL_TESTBED_DEMOLITION_SCENARIO.ssr,
    { module: 'molotov', params: { side: 'ru', rule: 'SSR 5' }, text: 'The Russians have MOL capability (A22.6).' },
    {
      module: 'set-up-vehicle-state',
      params: { side: 'ge', hexes: ['uS5'], state: 'wreck', rule: 'SSR 6' },
      text: 'A German vehicle set up in uS5 begins play a wreck (D10.1).',
    },
  ],
};

/**
 * TB30DP: TB30D with Passengers at work (ASLRB A23.6, C1.6, D6.62; U.S. Vehicle Note Z). The Germans add a 4-6-7 with a DC,
 * to throw from the SPW 251/1 as its Passenger, and a 9-1 with a radio for a 100+mm battery, to observe from it while it is
 * CE (C1.6). The Russians add a 2-3-7 half-squad, which with a 4-4-7 fills the M3A1 halftrack's 15 PP (D6.1): no room is
 * left for its inherent BAZ to take counter form. Dev fixtures are in `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_TRANSPORTS_PASSENGERS_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_TRANSPORTS_1943_SCENARIO,
  id: 'asl-testbed-transports-1943-pax',
  number: 'TB30DP',
  title: 'TB30DP Full ASL Test Bed: Passengers at Work',
  notes: [
    ...(ASL_TESTBED_TRANSPORTS_1943_SCENARIO.notes ?? []),
    'Passengers at work: a German 4-6-7 may Throw its DC from the SPW 251/1 (A23.6), and a German 9-1 with a radio may call his battery from it while its Passengers are CE (C1.6, D6.62). A Russian 4-4-7 and a 2-3-7 fill the M3A1\'s 15 PP, leaving no room for its inherent BAZ in counter form (U.S. Vehicle Note Z).',
  ],
  forces: [
    ...ASL_TESTBED_TRANSPORTS_1943_SCENARIO.forces,
    {
      ...ASL_TESTBED_TRANSPORTS_1943_SCENARIO.forces.find((f) => f.side === 'ge')!,
      id: 'ge-pax',
      units: [
        { def: 'ge.467', count: 1, withSw: ['ge.DC'] },
        { def: 'ge.L91', count: 1, withSw: ['ge.Radio'] },
      ],
    },
    { ...ASL_TESTBED_TRANSPORTS_1943_SCENARIO.forces.find((f) => f.side === 'ru')!, id: 'ru-pax', units: [{ def: 'ru.237h', count: 1 }] },
  ],
  ssr: [
    ...ASL_TESTBED_TRANSPORTS_1943_SCENARIO.ssr,
    {
      module: 'oba',
      params: { rule: 'SSR 1', batteries: [{ id: 'ge-105', side: 'ge', caliber: 105, ammo: 'normal', radio: 'ge.Radio' }] },
      text: 'German OBA: one 100+mm battery (Normal ammunition) on the radio.',
    },
  ],
};

/**
 * TB32LA: TB32L with AFV cargo (U.S. Vehicle Note 51; British Vehicle Note I). The Americans add a Carrier A (4 tons: an LVT4
 * carries a vehicle of ≤ 4 tons, for 30 PP) and two M5(a) halftracks (8.5 tons, too heavy for it), one set up with its
 * optional MA, a U.S. .30-cal MMG as its AAMG, the other without: armed, it has an Inherent crew; bare, only a Driver
 * (D1.84, D5.1). Dev fixtures are in `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_WATER_CARGO_AFV_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_WATER_CARGO_SCENARIO,
  id: 'asl-testbed-water-cargo-afv',
  number: 'TB32LA',
  title: 'TB32LA Full ASL Test Bed: AFV Cargo',
  // The Carrier and the M5(a) are British counters in the American force: not captured vehicles.
  sides: ASL_TESTBED_WATER_CARGO_SCENARIO.sides.map((s) => (s.side === 'am' ? { ...s, nationalities: ['am', 'br'] } : s)),
  notes: [
    ...(ASL_TESTBED_WATER_CARGO_SCENARIO.notes ?? []),
    'AFV cargo: the LVT4 carries the 4-ton Carrier A (30 PP), but not an M5(a) (8.5 tons; U.S. Vehicle Note 51). One M5(a) has its optional MA, an AAMG with an Inherent crew; the other has none and only a Driver (British Vehicle Note I, D5.1).',
  ],
  forces: [
    ...ASL_TESTBED_WATER_CARGO_SCENARIO.forces,
    {
      ...ASL_TESTBED_WATER_CARGO_SCENARIO.forces.find((f) => f.id === 'am')!,
      id: 'am-afv',
      units: [
        { def: 'br.carra', count: 1 },
        // British Vehicle Note I: the OB gives this one its optional MA (D1.84).
        { def: 'br.m5a', count: 1, withSw: ['br.m5a.aamg'] },
        { def: 'br.m5a', count: 1 },
      ],
    },
  ],
};

/**
 * TB33DC: TB33D with Russian Cavalry (ASLRB A13, B26.42, E3.752, A23.6). Two Russian 4-4-7 (one with a DC) set up mounted on
 * squad Horses on board x, among the Germans: a Drift crossing takes all of a Horse's MF, so no Gallop may follow it (D2.7,
 * E3.752); Cavalry may not enter a Wire Location (B26.42); a mounted squad may Throw its DC (A23.6). Dev fixtures are in
 * `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_DEEP_SNOW_CAVALRY_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_DEEP_SNOW_SCENARIO,
  id: 'asl-testbed-deep-snow-cavalry',
  number: 'TB33DC',
  title: 'TB33DC Full ASL Test Bed: Cavalry in Deep Snow',
  notes: [
    ...(ASL_TESTBED_DEEP_SNOW_SCENARIO.notes ?? []),
    'Cavalry (A13): two Russian 4-4-7, one with a DC, set up mounted on squad Horses on board x hexes numbered 5-10. A Drift crossing takes all their MF (no Gallop after it, D2.7); they may not enter a Wire Location (B26.42); a mounted squad may Throw its DC (A23.6).',
  ],
  forces: [
    ...ASL_TESTBED_DEEP_SNOW_SCENARIO.forces,
    {
      id: 'ru-cavalry',
      side: 'ru',
      units: [
        { def: 'ru.447', count: 1, withSw: ['ru.DC'] },
        { def: 'ru.447', count: 1 },
        { def: 'x.horse3', count: 2 },
      ],
      setup: { kind: 'area', description: 'set up mounted on board x hexes numbered 5-10', hexes: hexesWhere('x', { numbered: [5, 10] }) },
    },
  ],
};

ASL_SCENARIOS.push(ASL_TESTBED_DEMOLITION_WRECK_SCENARIO, ASL_TESTBED_TRANSPORTS_PASSENGERS_SCENARIO, ASL_TESTBED_WATER_CARGO_AFV_SCENARIO, ASL_TESTBED_DEEP_SNOW_CAVALRY_SCENARIO);

/**
 * The test bed for Convoys (full ASL E11): board 4 alone, the Germans' five trucks and halftracks entering in Convoy on/after
 * Turn 1 by the road hex 4GG5 on the east edge (some, none or all each Turn), the Russians holding the west half with an
 * ATR and a LMG. The Germans win at once by exiting four vehicles off the west edge in one or two Convoys (E11.8).
 */
export const ASL_TESTBED_CONVOY_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-convoy',
  number: 'TB35',
  title: 'TB35 Full ASL Test Bed: Convoy',
  place: 'Training ground, Eastern Front',
  date: '6 April 1944',
  boards: [{ board: '4', position: '0,0' }],
  month: 4,
  turns: 5,
  firstSide: 'ge',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 4, san: 2 },
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 2, setupFirst: true },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Convoys (E11): the vehicles move by Impulses as one multi-hex stack, one MP more per hex, at least one MP per road hex, no Start after a Stop, no Reverse or Overrun, the D2.14 vehicle costs doubled; a vehicle leaves its Convoy only with a Known enemy (or a lost or attacked Convoy vehicle) in LOS; a Gap splits the Convoy, the lead part moving first; Convoy vehicles carry no Passengers and hinder LOS even while moving.',
  ],
  forces: [
    {
      id: 'ru',
      side: 'ru',
      units: [
        { def: 'ru.L81', count: 1 },
        { def: 'ru.447', count: 1, withSw: ['ru.ATR'] },
        { def: 'ru.447', count: 1, withSw: ['ru.LMG'] },
        { def: 'ru.447', count: 1 },
      ],
      setup: { kind: 'area', description: 'set up on board 4 hexrows A-P', hexes: hexesWhere('4', { rows: ['A', 'P'] }) },
    },
    {
      id: 'ge-convoy',
      side: 'ge',
      units: [
        { def: 'ge.opel', count: 2 },
        { def: 'ge.nag4500', count: 1 },
        { def: 'ge.sdkfz7', count: 2 },
      ],
      setup: { kind: 'enter', turn: 1, orLater: true, edge: 'E', hexes: ['4GG5'], description: 'enter in Convoy on/after Turn 1 by road hex 4GG5 (SSR 1)' },
    },
  ],
  exits: [{ side: 'ge', edge: 'W' }],
  victoryText: 'The Germans win immediately by exiting at least four vehicles off the west edge in one or two Convoys (SSR 1). Otherwise the Russians win.',
  victory: [{ kind: 'any', side: 'ge', immediate: true, of: [{ kind: 'custom', side: 'ge', module: 'convoy-exit', params: { count: 4, convoys: 2, edge: 'W' } }] }],
  ssr: [
    {
      module: 'convoy',
      params: { side: 'ge', forces: ['ge-convoy'], rule: 'SSR 1' },
      text: 'All German units must enter in Convoy (E11.) on/after Turn 1 (some, none, or all may enter each Turn) along the road hex 4GG5 on the east edge.',
    },
  ],
};

ASL_SCENARIOS.push(ASL_TESTBED_CONVOY_SCENARIO);

/**
 * The test bed for a night scenario (full ASL E1) in snow (E3.72, E3.712): board 4 alone, Base NVR 6, no Cloud, No Moon.
 * The Russians, the Scenario Defender, set up on board 4 hexrows P-Y with HIP for 25% of their squads (E1.2, one more by
 * SSR) and the rest concealed anywhere, every unit on No Move until it gains Freedom of Movement (E1.21). The Germans, the
 * Scenario Attacker, enter on Turn 1 along the east edge as Cloaking counters, two per squad and two more (E1.4, E1.411).
 * Germans Stealthy, Russians Lax, the Majority Squad Type of both Normal (E1.6); every unit has Winter Camouflage.
 */
export const ASL_TESTBED_NIGHT_SNOW_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_SCENARIO,
  id: 'asl-testbed-night2',
  number: 'TB34',
  title: 'TB34 Full ASL Test Bed: Night Breakout',
  place: 'Training ground, Eastern Front',
  date: '12 January 1943',
  boards: [{ board: '4', position: '0,0' }],
  month: 1,
  turns: 6,
  firstSide: 'ge',
  weather: { sky: 'clear', ground: 'snow', wind: { from: 'NW', force: 'calm' } },
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 4, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 4, san: 2 },
  ],
  notes: [
    'Development test bed for the Full ASL rules: not a historical scenario, and not balanced.',
    'Night (E1): a unit sees no farther than the NVR (six hexes; an NVR Change DR may move it between two and nine in snow) except Illuminated Locations and Gunflashes. +1 to every IFT and To Hit DR beyond the firer\'s own hex; no multi-Location Fire Groups; SAN two more; the ATTACKER ambushes on a dr two less; +1 MF into Concealment Terrain; broken units are never forced to rout and rout one hex by Low Crawl.',
    'Cloaking (E1.4): the Germans enter as Cloaking counters, each a "?" moving with six MF whatever it holds; Dummy Cloaking counters are single "?". Any attack ends Cloaking.',
    'Freedom of Movement (E1.21): each Russian unit sets up on No Move and may not move or advance until attacked or it sees a Known enemy unit; once the Germans have attacked, the best Russian leader on No Move may try for it at the start of each Russian MPh (dr < ELR).',
  ],
  forces: [
    {
      id: 'ru',
      side: 'ru',
      units: [
        { def: 'ru.L91', count: 1 },
        { def: 'ru.L80', count: 1 },
        { def: 'ru.447', count: 1, withSw: ['ru.MMG'] },
        { def: 'ru.447', count: 2, withSw: ['ru.LMG'] },
        { def: 'ru.447', count: 5 },
      ],
      setup: { kind: 'area', description: 'set up on board 4 hexrows P-Y', hexes: hexesWhere('4', { rows: ['P', 'Y'] }) },
    },
    {
      id: 'ge',
      side: 'ge',
      units: [
        { def: 'ge.L102', count: 1 },
        { def: 'ge.L81', count: 1 },
        { def: 'ge.467', count: 2, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 1 },
      ],
      setup: { kind: 'enter', turn: 1, edge: 'E', description: 'enter on Turn 1 along the east edge' },
    },
  ],
  victoryText: 'The Germans win immediately by exiting at least 4 VP off the west edge. Otherwise the Russians win.',
  victory: [{ kind: 'exitVp', side: 'ge', edge: 'W', vp: 4, immediate: true }],
  ssr: [
    {
      module: 'night',
      params: { baseNvr: 6, cloud: 'none', moon: 'none', attacker: 'ge', majority: { ge: 'normal', ru: 'normal' }, cloakPerSquad: 2, extraCloaks: 2, extraHip: 1 },
      text: 'Night rules (E1.) are in effect. Base NVR is 6 with no Cloud cover and No Moon. The Germans are the Scenario Attacker [EXC: the Germans receive two Cloaking counters per squad instead of one; E1.411], plus two more. The Russians are the Scenario Defender, and may use HIP for one more squad-equivalent than E1.2 grants. The Majority Squad Type of both sides is Normal.',
    },
    { module: 'stealthy', params: { side: 'ge' }, text: 'All German units are Stealthy.' },
    { module: 'lax', params: { side: 'ru' }, text: 'All Russian units are Lax.' },
    { module: 'winter-camouflage', params: {}, text: 'EC are Snow (E3.7), with Ground Snow (E3.72) and no wind at start. All units have Winter Camouflage (E3.712).' },
  ],
};

ASL_SCENARIOS.push(ASL_TESTBED_NIGHT_SNOW_SCENARIO);

/**
 * TB29U: TB29 with a bogged low-ground-pressure car beside German Infantry (German Multi-Applicable Vehicle Note L: "when
 * this vehicle is bogged, one (only) CX squad ... on foot expending ≥ four MF in the vehicle's hex Location (and declared to
 * be assisting its unbogging) thereby allows the owning player to subtract 2 (1 per crew/HS) from the colored dr of its
 * immediately subsequent unbogging DR"). The Germans add a Kfz 1, which begins play bogged if set up in vH3 (D8.2). Dev
 * fixtures are in `packages/content/src/fixtures.ts`.
 */
export const ASL_TESTBED_MOTION_UNBOG_SCENARIO: ScenarioDef = {
  ...ASL_TESTBED_MOTION_SCENARIO,
  id: 'asl-testbed-motion-unbog',
  number: 'TB29U',
  title: 'TB29U Full ASL Test Bed: Infantry Unbogging',
  notes: [
    ...(ASL_TESTBED_MOTION_SCENARIO.notes ?? []),
    'Infantry unbogging (German Vehicle Note L): a CX squad on foot spending four MF in the bogged Kfz 1\'s Location gives its next Bog Removal DR -2 (a crew or HS -1).',
  ],
  forces: ASL_TESTBED_MOTION_SCENARIO.forces.map((f) => (f.side === 'ge' ? { ...f, units: [...f.units, { def: 'ge.kfz12', count: 1 }] } : f)),
  ssr: [
    ...(ASL_TESTBED_MOTION_SCENARIO.ssr ?? []),
    {
      module: 'set-up-vehicle-state',
      params: { side: 'ge', hexes: ['vH3'], state: 'bogged', rule: 'SSR 11' },
      text: 'A German vehicle set up in vH3 begins play bogged (D8.2).',
    },
  ],
};
ASL_SCENARIOS.push(ASL_TESTBED_MOTION_UNBOG_SCENARIO);

// The test beds are for development: played on the emulators, never listed for players (`devOnly`). Every bed above is
// in ASL_SCENARIOS by now, the derived ones included.
for (const s of ASL_SCENARIOS) s.devOnly = true;
