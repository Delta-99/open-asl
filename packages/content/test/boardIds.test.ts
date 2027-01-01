import { describe, expect, it } from 'vitest';
import type { GameState, QueryEnv } from '@asl/engine';
import {
  BOARD_PREFIX_RE,
  HexGridMap,
  boardOfHex,
  cornerLabel,
  humanize,
  objectiveAreas,
  parseHexName,
  scenarioHexName,
  securityAreaOf,
  stripBoard,
  type ObaBatteryDef,
  type ScenarioDef,
} from '@asl/rules';
import { parseHex } from '../src/scenarios/areas';

/**
 * Board ids are lowercase letters (the Starter Kit boards y, z, a historical sheet's longer id) or a geomorphic board's number
 * (1, 22). A hex id is the board id, then the uppercase hexrow (A–GG), then the hex number: "22GG1" is board 22, hexrow GG,
 * hex 1, and "1X3" board 1, hexrow X, hex 3.
 */
describe('board ids of letters or numbers', () => {
  const cases: [string, string, string, number][] = [
    ['yN5', 'y', 'N', 5],
    ['abcA1', 'abc', 'A', 1],
    ['1X3', '1', 'X', 3],
    ['22GG1', '22', 'GG', 1],
    ['4AA10', '4', 'AA', 10],
    ['5B0', '5', 'B', 0],
  ];

  it('parse a hex id into board, hexrow and number', () => {
    for (const [id, board, col, row] of cases) {
      expect(parseHexName(id), id).toEqual({ board, col, row });
      expect(boardOfHex(id), id).toBe(board);
      expect(stripBoard(id), id).toBe(`${col}${row}`);
      expect(id.replace(BOARD_PREFIX_RE, ''), id).toBe(`${col}${row}`);
      expect(parseHex(id), id).toMatchObject({ board, row: col, n: row });
    }
    expect(parseHex('22GG1')!.col).toBe(33);
    expect(parseHex('4AA10')!.col).toBe(27);
  });

  it('read the board of a Location id too', () => {
    expect(boardOfHex('22GG1:1')).toBe('22');
    expect(stripBoard('22GG1:1')).toBe('GG1:1');
    expect(stripBoard('uK4:pb')).toBe('K4:pb');
  });

  it('take nothing from what is not a hex id', () => {
    for (const s of ['N5', 'GG1', '22', 'x', '']) {
      expect(boardOfHex(s), s).toBeNull();
      expect(stripBoard(s), s).toBe(s);
    }
    expect(parseHexName('22gg1')).toBeNull();
    expect(parseHex('N5')).toBeNull();
  });
});

const flat = () => 'none' as const;
/** Boards 1 and 22 side by side: board 22's hexrow A shares its half hexes with board 1's GG. */
const twoBoards = () =>
  new HexGridMap({
    boards: [
      { board: '1', x: 0, y: 0 },
      { board: '22', x: 1, y: 0 },
    ],
    losEffect: flat,
  });

describe('a map of numbered boards', () => {
  it('names its hexes and off-map hexes by board number', () => {
    const map = twoBoards();
    expect(map.hex('1X3')?.board).toBe('1');
    expect(map.hex('22GG1')?.board).toBe('22');
    expect(map.hex('22A5')).toBeDefined();
    expect(map.distance('1A1', '22GG1')).toBe(64);
    // The off-map hexes beyond the north edge carry the board of the hexrow they sit above.
    const north = map.offboard('N').map((h) => h.id);
    expect(north).toContain('1A0');
    expect(north.every((id) => boardOfHex(id) === '1' || boardOfHex(id) === '22')).toBe(true);
  });

  it('writes a corner without the board number, off-map hexes included', () => {
    const map = twoBoards();
    const labels = [0, 1, 2, 3, 4, 5].map((k) => cornerLabel(map, '1A1', k));
    for (const l of labels) expect(l).not.toMatch(/(^|-)1[A-Z]/);
    expect(labels.some((l) => l.startsWith('A1-'))).toBe(true);
  });
});

const scenario = (boards: string[], extra: Partial<ScenarioDef> = {}): ScenarioDef =>
  ({ boards: boards.map((board, i) => ({ board, position: `${i},0` })), ...extra }) as unknown as ScenarioDef;

describe('hex names for people', () => {
  it('drop a numbered board on a one-board map and keep it on a map of several', () => {
    expect(scenarioHexName(scenario(['1']), '1X3')).toBe('X3');
    expect(scenarioHexName(scenario(['22']), '22GG1:1')).toBe('GG1 level 1');
    expect(scenarioHexName(scenario(['1', '22']), '22GG1')).toBe('22GG1');
    expect(scenarioHexName(scenario(['y']), 'yN5')).toBe('N5');
  });

  it('rewrite numbered-board hexes in engine text, and only boards of the scenario', () => {
    const env = (boards: string[]) => ({ statics: { scenario: scenario(boards) }, state: { pieces: {} } as unknown as GameState });
    expect(humanize(env(['1']), 'Fire on 1X3, then 1X3:1.')).toBe('Fire on X3, then X3 level 1.');
    // "2HS1" is no hex of a scenario on board 1 alone.
    expect(humanize(env(['1']), 'a 2HS1 and 22GG1')).toBe('a 2HS1 and 22GG1');
    expect(humanize(env(['1', '22']), 'into 22GG1')).toBe('into 22GG1');
    expect(humanize(env(['y']), 'into yN5')).toBe('into N5');
  });

  it('label an objective hex without its board number', () => {
    const map = new HexGridMap({ boards: [{ board: '3', x: 0, y: 0 }], losEffect: flat });
    const sc = scenario(['3'], { victory: [{ kind: 'controlHexes', side: 'am', hexes: ['3X3'] } as unknown as ScenarioDef['victory'][number]], exits: [] });
    expect(objectiveAreas(sc, map).map((a) => a.label)).toEqual(['Control X3']);
  });
});

describe('a Field Phone Security Area across numbered boards (C1.23)', () => {
  it('runs along its numbered hex row to a west Friendly Board Edge, over both boards of that row', () => {
    const map = twoBoards();
    const env = { statics: { map, scenario: scenario(['1', '22']) }, state: { pieces: {} } } as unknown as QueryEnv;
    const area = securityAreaOf(env, { side: 'ge', edge: 'W' } as unknown as ObaBatteryDef, '22E5');
    expect(area[0]).toBe('22E5');
    expect(area).toContain(map.hex('22A5')!.id); // the shared half hex, named once
    expect(area).toContain('1A5');
    expect(area.every((h) => parseHexName(h)!.row === 5)).toBe(true);
  });
});
