import { describe, expect, it } from 'vitest';
import type { QueryEnv } from '@asl/engine';
import { LOS_4 } from '../src/generated/los-4';
import boards from '../src/generated/boards.json';
import { buildMap, newGame, scenarioById, type BoardSource } from '../src';

/*
 * The rulebook's LOS examples on the geomorphic boards 1-4, traced by the full ASL rules (`'los.trace'`: the map's LOS between
 * Location heights, hexside walls and hedges, and LOS within a building):
 * - A6.4 EX (2J4 to H2/H1), A6.7 EX (4V3 to W10: seven grain hexes), A8.15 EX (1H5 to H7/I7), B10.2 and B10.21 EX (board 3),
 *   B23.421 EX (1W4 level 1 to X3);
 * - Chapter K's LOS course: 1Z5 at ground level, then into the Multi-Story Building 1Y8 at ground, level 1 and level 2 (K7-K8),
 *   4FF5, 4Z7 and 4P6 at ground and level 1 (K8-K9), and the level 3 hills 2M5 and 2J4 (K9-K10).
 * A Location is `hex` (ground level) or `hex:level` (a building's upper level, B23.421).
 */

type Case = [source: string, board: string, from: string, sees: string[], blocked: string[]];
const CASES: Case[] = [
  // K7: "Look up the road along the Z Hex Grain. We are in Z5." The building in Y5 is adjacent; the white dots decide the rest.
  ['K7 1Z5', '1', 'Z5', ['Z4', 'Z3', 'Z2', 'Z1', 'CC7', 'V7', 'Y5', 'X5', 'Y4', 'Z6', 'Y7', 'AA7', 'Y1', 'FF5'], ['DD7', 'U8', 'X2', 'X3', 'X4', 'W4', 'W5', 'Y3', 'Z7', 'BB7', 'Y2']],
  // K7: "Enter Y8 ... a stairwell hex": the adjacent ground levels only; Z6 and AA7 "blocked by the intervening rooms of Y7 and
  // Z7"; "you can see X7 but not beyond it along this Hex Grain ... through the X7 hex—to W5".
  ['K7 1Y8 ground', '1', 'Y8', ['Y7', 'Z7', 'X7', 'W5', 'Y8:1'], ['Y8:2', 'Y7:1', 'Y7:2', 'Z7:1', 'Z7:2', 'Z6', 'Z6:1', 'AA7', 'AA7:1', 'W7']],
  // K7: level 1 of Y8 sees up and down the stairwell, level 1 of Y7 and Z7, and past the one-level X7 to level 1 of T4, S5,
  // Q6 and N3; not past S5, a 1½-level Two Story House.
  ['K7 1Y8 level 1', '1', 'Y8:1', ['Y8', 'Y8:2', 'Y7:1', 'Z7:1', 'T4:1', 'S5:1', 'Q6:1', 'N3:1'], ['Y7', 'Y7:2', 'Z7', 'Z7:2', 'Z6', 'Z6:1', 'AA7:1', 'Q4:1']],
  // K7-K8: level 2 of Y8 sees past X7 and S5 to the second level of Q4, and the first ("A one level obstacle, or a 1½ level
  // obstacle in this case, never blocks LOS between a second level hex and a first level hex"); Blind Hexes W7, R4, Q4, BB9,
  // M8 and E8 (A6.4, A6.41); O8 behind the building in P7/P8.
  ['K8 1Y8 level 2', '1', 'Y8:2', ['Q4:2', 'Q4:1', 'V6', 'U6', 'T5', 'S5', 'S5:1', 'DD10', 'CC10', 'S8', 'Q8', 'K8'], ['Q4', 'W7', 'R4', 'BB9', 'O8', 'M8', 'E8']],
  // B23.421 EX: "The ground level of 1X3 is not in the LOS of the 1st level of W4" (B23.25: not ADJACENT Locations of one building).
  ['B23.421 EX', '1', 'W4:1', [], ['X3']],
  ['A8.15 EX', '1', 'H5', ['H7', 'I7'], []],
  ['A6.4 EX', '2', 'J4', [], ['H2', 'H1']],
  // K9-K10: 2M5, a third-level hill hex.
  ['K9 2M5', '2', 'M5', ['J4', 'K5', 'N5', 'O5', 'P5', 'Q6', 'M4', 'N4', 'P3', 'Q2', 'R2', 'U1', 'L4', 'K4', 'J3', 'I3', 'J2', 'I2'], ['O6', 'M3', 'M2', 'M1', 'S2', 'T1']],
  // K10: 2J4 along the six Hex Grains, and the questions about I3, F7 and E9.
  ['K10 2J4', '2', 'J4', ['I3', 'F1', 'E1', 'J6', 'G8', 'F8', 'C10', 'K6', 'K8', 'J9', 'J3', 'J2', 'J1', 'K4', 'L3', 'P1', 'Q1', 'K5', 'J5', 'J8', 'I5', 'H5', 'G6', 'F6', 'E7', 'D7', 'A9', 'I4', 'H3', 'G3', 'F2', 'D1'], ['H2', 'H7', 'D9', 'E8', 'D8', 'C9', 'B9', 'O2']],
  ['B10.2 EX', '3', 'F9', ['G10', 'G9', 'F8', 'H7', 'I8'], []],
  ['B10.21 EX', '3', 'E3', ['J7'], []],
  ['B10.21 EX', '3', 'L4:1', ['F7:1'], []],
  // K8-K9: 4FF5 "can see past the hedge on the FF5-FF6 hexside all the way to FF10 ... along the EE6-FF6 hexside to EE7, DD8,
  // and CC10 ... to DD5 because the DD5-EE6 hedge forms a hexside of DD5", not CC5, CC6, or DD7 (the EE6-EE7 hedge).
  ['K9 4FF5', '4', 'FF5', ['Y9', 'FF10', 'EE7', 'DD8', 'CC10', 'DD5'], ['X9', 'W1', 'CC5', 'CC6', 'DD7']],
  // K8: 4Z7 sights along Y7-Y8 to X7 and along AA7-AA8 to DD7 (B9.2); BB10 is blocked at the Z8-AA8-AA9 vertex (B9.1).
  ['K8 4Z7', '4', 'Z7', ['X7', 'DD7', 'CC8', 'BB8', 'AA9', 'V7', 'T7', 'R7'], ['BB10', 'BB9', 'DD9', 'EE7']],
  ['K9 4P6 ground', '4', 'P6', ['P8', 'CC6', 'S2', 'P1', 'Q2', 'CC7'], ['O9', 'Q1', 'R1', 'DD7']],
  ['K9 4P6 level 1', '4', 'P6:1', ['O9', 'O8', 'Q2', 'Q1', 'R1', 'CC7', 'DD7', 'P1', 'Y6'], []],
];


/** A full ASL game on the whole of one board in July (grain in season June to September, B15): the Factory test bed's sides and forces, the board swapped, no SSR. */
const envs = new Map<string, QueryEnv>();
function envOf(board: string): QueryEnv {
  let env = envs.get(board);
  if (!env) {
    const base = scenarioById('asl-testbed-factory')!;
    const g = newGame({ ...base, id: `los-examples-${board}`, month: 7, boards: [{ board, position: '0,0' }], ssr: [] }, 'los');
    env = g.engine.env(g.state);
    envs.set(board, env);
  }
  return env;
}
const loc = (board: string, l: string) => `${board}${l}`;
const trace = (board: string, from: string, to: string) =>
  envOf(board).query('los.trace', { from: loc(board, from), to: loc(board, to) }, { clear: true, hindrance: 0, parts: [] });
/** In LOS: not blocked, and short of the +6 Hindrance that blocks (A6.2). */
const sees = (board: string, from: string, to: string) => {
  const t = trace(board, from, to);
  return t.clear && t.hindrance < 6;
};

describe('the rulebook LOS examples on boards 1-4', () => {
  for (const [source, board, from, yes, no] of CASES) {
    describe(`${source}: ${board}${from}`, () => {
      for (const to of yes) it(`sees ${board}${to}`, () => expect(sees(board, from, to), trace(board, from, to).blockedBy).toBe(true));
      for (const to of no) it(`does not see ${board}${to}`, () => expect(sees(board, from, to)).toBe(false));
    });
  }

  it('A6.7 EX and K9: the grain hexes a LOS crosses (4V3 to W10 seven, 4Z7 to R7 three, none from level 1 of 4P6 to P1)', () => {
    const map = buildMap([{ board: '4', x: 0, y: 0 }]);
    const grain = (from: string, to: string, up = 0) =>
      map.losAt!({ hex: from, height: up }, { hex: to, height: 0 }).crossed.filter((c) => c.terrain === 'grain').map((c) => c.hex);
    expect(grain('4V3', '4W10')).toHaveLength(7);
    expect(grain('4Z7', '4R7')).toHaveLength(3);
    expect(grain('4P6', '4P1', 1)).toEqual([]);
    // K9: "you can now fire at P1 or Y6 with no Hindrance DRM"; from the ground R7 is behind three grain hexes, +3 (B.10).
    expect(trace('4', 'P6:1', 'P1').hindrance).toBe(0);
    expect(trace('4', 'P6:1', 'Y6').hindrance).toBe(0);
    expect(trace('4', 'Z7', 'R7').hindrance).toBe(3);
  });
});

describe('B9.2: a wall/hedge lying lengthwise along a LOS', () => {
  // Board 4 with its hedges, plus or minus one: FF5 sights along the EE6-FF6 hedge to DD8, past the EE6-EE7 hedge at the far
  // vertex EE6-FF6-EE7 (two of its three hexspines hedged).
  const json = (boards as unknown as Record<string, Omit<BoardSource, 'raster'>>)['4']!;
  const printed = (json.hexsides ?? []).filter((s): s is [string, string, 'wall' | 'hedge'] => s[2] === 'hedge' || s[2] === 'wall');
  const mapWith = (sides: typeof printed) => buildMap([{ board: '4', x: 0, y: 0 }], { sources: { '4': { ...json, raster: LOS_4, hexsideTerrain: sides } } });
  const see = (m: ReturnType<typeof buildMap>, a: string, b: string) => m.losAt!({ hex: a, height: 0 }, { hex: b, height: 0 }).clear;
  const isSide = (s: (typeof printed)[number], a: string, b: string) => (s[0] === a && s[1] === b) || (s[0] === b && s[1] === a);

  it('as printed: the hexspine touches the viewing hex and its far vertex has hedges on two hexspines, so FF5 sees DD8 and CC10', () => {
    const m = mapWith(printed);
    expect(see(m, '4FF5', '4DD8')).toBe(true);
    expect(see(m, '4FF5', '4CC10')).toBe(true);
    expect(see(m, '4DD8', '4FF5')).toBe(true);
  });

  it('with the third hexspine at that vertex hedged (FF6-EE7), the vertex blocks', () => {
    const m = mapWith([...printed, ['4EE7', '4FF6', 'hedge']]);
    expect(see(m, '4FF5', '4DD8')).toBe(false);
    expect(see(m, '4FF5', '4CC10')).toBe(false);
  });

  it('without the lengthwise hedge (EE6-FF6), the EE6-EE7 hedge blocks at its vertex (B9.1 "inclusive of vertices")', () => {
    const m = mapWith(printed.filter((s) => !isSide(s, '4EE6', '4FF6')));
    expect(see(m, '4FF5', '4DD8')).toBe(false);
  });

  it('a lengthwise hedge touching neither end hex blocks: X7 to DD7 along AA7-AA8', () => {
    // Without the AA8-Z7 and AA7-BB7 hedges, which the thread would also meet at a vertex, only the hexspine is left.
    const m = mapWith(printed.filter((s) => !isSide(s, '4AA8', '4Z7') && !isSide(s, '4AA7', '4BB7')));
    const r = m.losAt!({ hex: '4X7', height: 0 }, { hex: '4DD7', height: 0 });
    expect(r.clear).toBe(false);
    expect(r.obstacle?.hexside?.slice().sort()).toEqual(['4AA7', '4AA8']);
    // With the AA7-AA8 hedge gone too, the thread meets no hedge it is not allowed past.
    expect(see(mapWith(printed.filter((s) => !isSide(s, '4AA8', '4Z7') && !isSide(s, '4AA7', '4BB7') && !isSide(s, '4AA7', '4AA8'))), '4X7', '4DD7')).toBe(true);
  });

  it('a hedge is a Half-Level obstacle to same-level LOS only (A6.21): two ends above it see past every hedge between', () => {
    const m = mapWith(printed);
    expect(m.losAt!({ hex: '4FF5', height: 1 }, { hex: '4DD7', height: 1 }).clear).toBe(true);
  });
});

/*
 * Chapter K answers this board art does not bear out. The LOS is traced by A6.1 (a thread from centre dot to centre dot; an
 * obstacle blocks only if the thread crosses its depiction) with Blind Hexes by A6.4, A6.42 and B10.23, and these cases keep
 * that answer:
 * - K10's 2J4 lesson was measured on another printing of board 2: it calls level 2 hill hex F7 "seven hexes away" from J4,
 *   and here it is five, so its Blind Hex counts do not fit this board. Traced here, E9 (which K sees over F8's Crest Line)
 *   is a Blind Hex behind the F7 Crest Line, and the threads to G2 (K: behind the I3 woods), I7 (K: behind the J6 woods)
 *   and A10 (K: in the D8 woods' shadow) cross no obstacle that blocks them. K itself warns "these things have been known
 *   to vary slightly from one board to another".
 * - K9's 2M5 lesson: "you can see all the level-two hexes from N4 to R2". The thread from M5 to O3 crosses the woods in N3,
 *   a level 3 obstacle on its level 2 hill, and O3 is a Blind Hex behind it (A6.4).
 * - K7's 1Z5 lesson: "Can you see CC8? ... the LOS passes through AA7, it doesn't pass through the building itself", and
 *   "AA3? ... The LOS barely cuts the corner of the building in AA4, but because the building is not visible on both sides of
 *   the thread the LOS is not blocked". On the board art (the VASL scan and the high-resolution redraw alike) the thread
 *   runs 2.5 px (CC8, the AA7 building) and 7.75 px (AA3, the AA4 building) inside those depictions, with building art on
 *   both sides of it, so A6.1 blocks it.
 */
describe('Chapter K text discrepancies: the A6.1 thread on this board art decides', () => {
  const OURS: [source: string, board: string, from: string, to: string, sees: boolean, k: boolean][] = [
    ['K10 2J4', '2', 'J4', 'E9', false, true],
    ['K10 2J4', '2', 'J4', 'G2', true, false],
    ['K10 2J4', '2', 'J4', 'I7', true, false],
    ['K10 2J4', '2', 'J4', 'A10', true, false],
    ['K9 2M5', '2', 'M5', 'O3', false, true],
    ['K7 1Z5', '1', 'Z5', 'CC8', false, true],
    ['K7 1Z5', '1', 'Z5', 'AA3', false, true],
  ];
  for (const [source, board, from, to, yes, k] of OURS) {
    it(`${source}: ${board}${from} ${yes ? 'sees' : 'does not see'} ${board}${to} (Chapter K: ${k ? 'sees' : 'does not see'})`, () =>
      expect(sees(board, from, to), trace(board, from, to).blockedBy).toBe(yes));
  }
  it('K10 counts level 2 hill hex 2F7 seven hexes from 2J4; on this board it is five', () => {
    expect(buildMap([{ board: '2', x: 0, y: 0 }]).distance('2J4', '2F7')).toBe(5);
  });
});
