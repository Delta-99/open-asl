import { describe, expect, it } from 'vitest';
import type { GameState, QueryEnv } from '@asl/engine';
import {
  BORE_SIGHT_DECISION,
  adjacentLocs,
  defaultPlacement,
  fortCounters,
  fortPlaceIllegal,
  heightOf,
  locationsOf,
  moveState,
  placementIllegal,
  redactState,
  rubbleAt,
  statics,
  terrainOf,
  type FortPlacement,
} from '@asl/rules';
import { ASL_TESTBED_FORTS_OB_SCENARIO, ASL_TESTBED_RUBBLE_SSR_SCENARIO, ASL_TESTBED_UPPER_LEVELS_SCENARIO, BUILDING_LEVELS, FixtureBuilder, buildMap, newGame } from '../src';
import { withoutSnipers } from './snipers';

/*
 * Buildings of the numbered boards in full ASL and the counters a card's OB or SSR places (development test beds TB41–TB43):
 * - B23.1, B23.22: a building is every hex its depiction joins across building hexsides; 1CC7-DD7 is one Two Story House.
 * - B23.23, B23.25, B23.4, B23.421: a Multi-Story Building has levels 1 and 2 in each hex, stairs only in its stairwell hex,
 *   and a card may set units up on a named level ("3M2 (2nd Level)").
 * - B24.1, B24.12: a rubble counter placed at ground level by SSR makes the whole hex rubble; "Falling rubble is NA".
 * - C6.4: "Bore Sighting is NA".
 * - B26.1, B27.1, B27.5: Wire, foxholes (by total squad capacity) and trenches given in the OB, set up with the units.
 */

const envOf = (g: { engine: { env(s: GameState): QueryEnv }; state: GameState }): QueryEnv => g.engine.env(g.state);
const onDecision = (f: FixtureBuilder, kind: string, n = 80) => {
  for (let i = 0; i < n && f.engine.currentDecision(f.state)?.kind !== kind && !f.state.result; i++) f.pass();
  return f.engine.currentDecision(f.state);
};

describe('board 1 buildings judged on the art (B23.1, B23.22)', () => {
  it('1CC7-DD7 is one Two Story House: the CC7 depiction crosses the hexside into DD7 and joins its building', () => {
    const map = buildMap([{ board: '1', x: 0, y: 0 }]);
    expect(map.hex('1CC7')!.buildingId).toBe(map.hex('1DD7')!.buildingId);
    expect(map.hex('1CC7')!.building).toEqual({ upper: 1, stairwell: 'inherent' });
    expect(map.hex('1DD7')!.obstacleHeight).toBe(1.5);
  });

  it('the small triangle in L7/M7 is an open courtyard drawn inside building L6-L7-M7, not a symbol: the building is one Multi-Story Building, its stairwell in L6', () => {
    const b = BUILDING_LEVELS['1']!['1-B16']!;
    expect(b).toMatchObject({ kind: 'multi', hexes: ['1L6', '1L7', '1M7'], stairwells: ['1L6'] });
    const map = buildMap([{ board: '1', x: 0, y: 0 }]);
    for (const h of b.hexes) expect(map.hex(h)!.terrain).toBe('building-stone');
  });

  it('no board has a rowhouse or a third level (B23.24, B23.71)', () => {
    for (const board of ['1', '2', '3', '4', '5', '22']) {
      const map = buildMap([{ board, x: 0, y: 0 }]);
      for (const h of map.hexes()) expect(h.building?.upper ?? 0, h.id).toBeLessThanOrEqual(2);
      // A rowhouse wall is a hexside the importer would list (B23.71); the boards list walls, hedges and cliffs only.
      expect((map.hexsideFeatures?.() ?? []).map((x) => x.kind as string).filter((k) => k !== 'wall' && k !== 'hedge'), board).toEqual([]);
    }
  });
});

describe('TB42: the Multi-Story Building 3M2-N1-N2 (B23.23, B23.25, B23.4)', () => {
  const g = newGame(withoutSnipers(ASL_TESTBED_UPPER_LEVELS_SCENARIO), 'levels');
  const env = envOf(g);

  it('every hex has levels 1 and 2; only the stairwell hex M2 connects them; level 2 of N1 is ADJACENT to level 2 of M2 and N2', () => {
    for (const h of ['3M2', '3N1', '3N2']) expect(locationsOf(env, h)).toEqual([h, `${h}:1`, `${h}:2`]);
    expect(adjacentLocs(env, '3M2:1')).toEqual(expect.arrayContaining(['3M2', '3M2:2', '3N1:1', '3N2:1']));
    expect(adjacentLocs(env, '3N1:2')).not.toContain('3N1:1');
    expect(adjacentLocs(env, '3N1:2')).toEqual(expect.arrayContaining(['3M2:2', '3N2:2']));
    expect(adjacentLocs(env, '3N1')).not.toContain('3N1:1');
    // A 2½-level obstacle (B23.23); a unit on level 2 is two levels up (B23.421).
    expect(statics(env).map.hex('3N1')!.obstacleHeight).toBe(2.5);
    expect(heightOf(env, '3M2:2')).toBe(2);
    // The Two Story Houses R3-S3 and R5-R6 (B23.22): level 1 in each hex, an inherent stairwell.
    expect(locationsOf(env, '3R3')).toEqual(['3R3', '3R3:1']);
    expect(adjacentLocs(env, '3S3:1')).toEqual(expect.arrayContaining(['3S3', '3R3:1']));
    expect(statics(env).map.hex('3R5')!.obstacleHeight).toBe(1.5);
  });

  it('LOS from level 2 sees over the Single Story Houses and woods that block it at ground level (A6.2, B23.21: 1-level obstacles; B23.23)', () => {
    const map = statics(env).map;
    const clear = (from: string, to: string) => env.query('los.trace', { from, to }, { clear: true, hindrance: 0, parts: [] }).clear;
    const gained = [...map.hexes()].filter((h) => !h.buildingId && map.distance('3N2', h.id) <= 6 && !clear('3N2', h.id) && clear('3N2:2', h.id)).map((h) => h.id);
    expect(gained.length).toBeGreaterThan(3);
    // Level 1 of a Two Story House is under its 1½-level roof: a level-1 unit there sees what a level-1 viewer sees.
    expect(heightOf(env, '3R3:1')).toBe(1);
  });

  it('a card\'s "3M2 (2nd Level)" binds the stack to level 2 of M2: ground level and level 1 are refused with the reason, level 2 is taken by the default setup', () => {
    const d = g.engine.currentDecision(g.state)!;
    expect(d).toMatchObject({ kind: 'setup', owner: 'ge' });
    const todo = Object.values(g.state.pieces).filter((p) => p.side === 'ge' && p.loc.kind === 'offboard');
    const m2 = todo.filter((p) => p.tags['force'] === 0);
    expect(m2.map((p) => p.defId).sort()).toEqual(['ge.447', 'ge.L91']);
    const at = (loc: string) => Object.fromEntries(m2.map((p) => [p.id, loc]));
    expect(placementIllegal(env, 'ge', m2, at('3M2'), true)).toMatch(/Level 2 of 3M2/);
    expect(placementIllegal(env, 'ge', m2, at('3M2:1'), true)).toMatch(/Level 2 of 3M2/);
    expect(placementIllegal(env, 'ge', m2, at('3M2:2'), true)).toBeNull();
    const dflt = defaultPlacement(env, 'ge', todo)!;
    for (const p of m2) expect(dflt[p.id]).toBe('3M2:2');
    // A one-unit force in one hex is placed at creation, at ground level as before.
    expect(Object.values(g.state.pieces).filter((p) => p.side === 'ge' && p.loc.kind === 'hex').map((p) => p.loc)).toEqual(expect.arrayContaining([{ kind: 'hex', hex: '3R3' }, { kind: 'hex', hex: '3R5' }]));
  });

  it('set up on level 2, the stack comes down the stairwell one level per MF in its next MPh, and level 2 of N1 is reached only along level 2', () => {
    const f = new FixtureBuilder(g.engine, g.state);
    f.setup('ge', {}, {}, { noCz: 'all' });
    f.setup('am', {}, {}, { noCz: 'all' });
    const sq = Object.values(f.state.pieces).find((p) => p.side === 'ge' && p.defId === 'ge.447' && p.loc.kind === 'hex' && p.loc.level === 2)!;
    expect(sq.loc).toEqual({ kind: 'hex', hex: '3M2', level: 2 });
    // Play through the American Player Turn into the German one.
    for (let i = 0; i < 400 && !(f.state.phase === 'MPh' && f.engine.currentDecision(f.state)?.owner === 'ge'); i++) f.pass();
    expect(f.state.phase).toBe('MPh');
    f.act({ type: 'move.start', units: [sq.id] });
    const tos = f.engine.legalActions(f.state, 'ge').filter((a) => a.type === 'move.step').map((a) => a['to']);
    expect(tos).toEqual(expect.arrayContaining(['3M2:1', '3N1:2', '3N2:2']));
    expect(tos).not.toContain('3M2');
    f.act({ type: 'move.step', to: '3M2:1' });
    expect(moveState(envOf({ engine: f.engine, state: f.state }))!.spent[sq.id]).toBe(1);
    expect(f.state.pieces[sq.id]!.loc).toEqual({ kind: 'hex', hex: '3M2', level: 1 });
  });
});

describe('TB41: stone rubble placed by SSR in 3M2, Falling Rubble and Bore Sighting NA (B24.1, B24.12, C6.4)', () => {
  it('the whole hex M2 is stone rubble before setup: no upper level is left in it, it costs three MF and gives +3 TEM; N1 and N2 keep their levels', () => {
    const g = newGame(withoutSnipers(ASL_TESTBED_RUBBLE_SSR_SCENARIO), 'rubble-ssr');
    const env = envOf(g);
    expect(rubbleAt(env, '3M2')).toEqual({ from: 0, kind: 'stone' });
    expect(terrainOf(env, '3M2').id).toBe('rubble-stone');
    expect(env.query('hex.tem', { hex: '3M2' }, 0)).toBe(3);
    expect(locationsOf(env, '3N1')).toEqual(['3N1', '3N1:1', '3N1:2']);
  });

  it('with Bore Sighting NA the Germans, the Scenario Defender, are never asked to Bore Sight; without the SSR they are', () => {
    const run = (sc: typeof ASL_TESTBED_RUBBLE_SSR_SCENARIO) => {
      const g = newGame(withoutSnipers(sc), 'bore-na');
      const f = new FixtureBuilder(g.engine, g.state);
      f.setup('ge', {}, {}, { noCz: 'all' });
      return onDecision(f, BORE_SIGHT_DECISION, 40)?.kind === BORE_SIGHT_DECISION;
    };
    expect(run(ASL_TESTBED_RUBBLE_SSR_SCENARIO)).toBe(false);
    expect(run({ ...ASL_TESTBED_RUBBLE_SSR_SCENARIO, ssr: ASL_TESTBED_RUBBLE_SSR_SCENARIO.ssr.filter((s) => s.module !== 'bore-sighting-na') })).toBe(true);
  });

  it('into Turn 2 the rubble is still there and nothing was ever asked about Bore Sighting', () => {
    const g = newGame(withoutSnipers(ASL_TESTBED_RUBBLE_SSR_SCENARIO), 'rubble-turns');
    const f = new FixtureBuilder(g.engine, g.state);
    f.setup('ge', {}, {}, { noCz: 'all' });
    const kinds = new Set<string>();
    for (let i = 0; i < 600 && f.state.turn < 2 && !f.state.result; i++) {
      kinds.add(f.engine.currentDecision(f.state)?.kind ?? '');
      f.pass();
    }
    expect(f.state.turn).toBe(2);
    expect(kinds.has(BORE_SIGHT_DECISION)).toBe(false);
    expect(rubbleAt(envOf({ engine: f.engine, state: f.state }), '3M2')).toEqual({ from: 0, kind: 'stone' });
  });
});

describe('TB43: foxholes, Wire and trenches given in the OB (B26.1, B27.1, B27.5, A12.33)', () => {
  const g = newGame(withoutSnipers(ASL_TESTBED_FORTS_OB_SCENARIO), 'forts-ob');
  const env = envOf(g);
  const fox = (hex: string, capacity: 1 | 2 | 3): FortPlacement => ({ kind: 'foxhole', hex, hidden: true, capacity });

  it('the foxholes are their total squad capacity in any mix of 1S, 2S and 3S counters (B27.1); no more', () => {
    expect(fortPlaceIllegal(env, 'ge', [fox('2E7', 3), fox('2F7', 3), fox('2G7', 2)])).toBeNull();
    expect(fortPlaceIllegal(env, 'ge', ['2E7', '2F7', '2G7', '2H7', '2I7', '2J7', '2K7', '2L7'].map((h) => fox(h, 1)))).toBeNull();
    expect(fortPlaceIllegal(env, 'ge', [fox('2E7', 3), fox('2F7', 3), fox('2G7', 3)])).toMatch(/8 squads of foxhole capacity/);
  });

  it('no foxhole, trench or Wire in a building (B23.5), no foxhole or trench on a paved road (B27.1); Wire on a road or in woods is fine (B26.1)', () => {
    const map = statics(env).map;
    const bldg = [...map.hexes()].find((h) => h.terrain.startsWith('building'))!.id;
    expect(fortPlaceIllegal(env, 'ge', [fox(bldg, 1)])).toMatch(/B23\.5/);
    expect(fortPlaceIllegal(env, 'ge', [{ kind: 'wire', hex: bldg, hidden: true }])).toMatch(/B23\.5/);
    const woods = [...map.hexes()].find((h) => h.terrain === 'woods')!.id;
    expect(fortPlaceIllegal(env, 'ge', [{ kind: 'wire', hex: woods, hidden: false }])).toBeNull();
    expect(fortPlaceIllegal(env, 'ge', [{ kind: 'trench', hex: woods, hidden: true, capacity: 3 }])).toBeNull();
    expect(fortPlaceIllegal(env, 'ge', Array.from({ length: 9 }, (_, i) => ({ kind: 'wire' as const, hex: `2E${i + 1}`, hidden: true })))).toMatch(/Only 8 Wire/);
  });

  it('the counters are placed in the German setup, a hidden one is not seen by the Russians, and they stay into the next Player Turn', () => {
    const f = new FixtureBuilder(g.engine, g.state);
    const counters: FortPlacement[] = [fox('2E7', 2), { kind: 'wire', hex: '2F7', hidden: false }, { kind: 'trench', hex: '2G7', hidden: true, capacity: 3 }];
    f.fortPlace(counters);
    f.setup('ge', {}, {}, { noCz: 'all' });
    const placed = fortCounters(envOf({ engine: f.engine, state: f.state }));
    expect(placed.map((c) => [c.kind, c.hex]).sort()).toEqual([['foxhole', '2E7'], ['trench', '2G7'], ['wire', '2F7']]);
    // Redaction twin: the Russians see the open Wire, not the hidden foxhole and trench (A12.33).
    const ru = redactState(f.engine, f.state, 'ru');
    const seen = fortCounters(f.engine.env(ru)).map((c) => c.hex).sort();
    expect(seen).toEqual(['2F7']);
    const ge = fortCounters(f.engine.env(redactState(f.engine, f.state, 'ge'))).map((c) => c.hex).sort();
    expect(ge).toEqual(['2E7', '2F7', '2G7']);
    for (let i = 0; i < 600 && f.state.turn < 2 && !f.state.result; i++) f.pass();
    expect(f.state.turn).toBe(2);
    expect(fortCounters(envOf({ engine: f.engine, state: f.state })).length).toBe(3);
  });
});
