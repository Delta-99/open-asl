import type { HexId } from '@asl/engine';
import type { ScenarioDef, ScenarioForce } from '@asl/rules';
import { boardHexes, buildMap } from '../../maps';
import { hexesOf, hexrowIndex } from '../areas';

/*
 * Shared helpers for the classic ASL scenario cards (A-J, T1-T6) on the geomorphic boards 1-5 and 22. A card's board
 * diagram gives each board's orientation by where its number sits (beside hex A10): bottom left is upright, top right
 * turned 180°, bottom right turned a quarter counterclockwise (the card's north is the boards' east), top left a quarter
 * clockwise (the card's north is the boards' west).
 */

/** The card's north arrow points to the boards' east (board numbers bottom right). */
export const NORTH_RIGHT = { N: 'E', E: 'S', S: 'W', W: 'N' } as const;
/** The card's north arrow points to the boards' west (board numbers top left). */
export const NORTH_LEFT = { N: 'W', E: 'N', S: 'E', W: 'S' } as const;
/** The boards are turned 180° (board numbers top right). */
export const TURNED = { N: 'S', E: 'W', S: 'N', W: 'E' } as const;

/**
 * "Any whole hex of board 3": the board's hexes less its half hexes, the hexrows A and GG along its ends and the 0 and 10
 * hexes of the even-lettered hexrows (B, D, ... FF) along its long edges.
 */
export function wholeHexes(board: string): HexId[] {
  const first = hexesOf(board).filter((h) => h.row === 'B').map((h) => h.n);
  // The hexrows that hold a hex 0 have half hexes at 0 and 10.
  const halfAtEnds = (col: number) => (col % 2 === hexrowIndex('B') % 2) === first.includes(0);
  return hexesOf(board)
    .filter((h) => h.col > hexrowIndex('A') && h.col < hexrowIndex('GG') && !(halfAtEnds(h.col) && (h.n === 0 || h.n === 10)))
    .map((h) => h.id);
}

/** The map a card's boards make (for its edges, distances and road hexes). */
export function cardMap(boards: ScenarioDef['boards'], compass?: ScenarioDef['compass']) {
  return buildMap(
    boards.map((b) => ({ board: b.board, x: Number(b.position.split(',')[0]), y: Number(b.position.split(',')[1]), ...(b.columns ? { columns: b.columns } : {}), ...(b.rows ? { rows: b.rows } : {}), ...(b.rotation ? { rotation: b.rotation } : {}) })),
    { los: 'grid', ...(compass ? { compass } : {}) },
  );
}

/**
 * The road hexes along an edge of the playing area (card directions), of one board when `board` is given: a hex the printed
 * road runs through (ASLRB B3), the half hexes where a road meets the board's short edge (A5/A6, GG5/GG6) included.
 */
export function edgeRoadHexes(map: ReturnType<typeof cardMap>, edge: string, board?: string): HexId[] {
  const onRoad = (h: HexId) => (boardHexes(boardOf(h))[h]?.features ?? []).some((f) => f.startsWith('road')) || map.neighbors(h).some((n) => map.roadHexside(h, n));
  return map.edge(edge).filter((h) => (!board || boardOf(h) === board) && onRoad(h));
}

/** The board a hex id names ('22' of '22A6'). */
export const boardOf = (hex: HexId): string => hex.match(/^(\d+|[a-z]+)[A-Z]/)![1]!;

/** The hexes along an edge of the playing area (card directions) that belong to one board. */
export function edgeHexesOf(map: ReturnType<typeof cardMap>, edge: string, board: string): HexId[] {
  return map.edge(edge).filter((h) => boardOf(h) === board);
}

/** One option per hex, for a card's "enter on any single road hex": the `entry-stretch` rule's choices. */
export const singleHexOptions = (hexes: HexId[]) => hexes.map((h) => ({ label: h, hexes: [h] }));

/** A card's stack set up "as indicated" in one hex: the hex once for each counter, so the setup is fixed (no choice). */
export function stackAt(hex: HexId, units: ScenarioForce['units'], extra: Partial<Extract<ScenarioForce['setup'], { kind: 'hexes' }>> = {}): ScenarioForce['setup'] {
  const n = units.reduce((a, u) => a + u.count, 0);
  return { kind: 'hexes', hexes: Array.from({ length: n }, () => hex), description: `Set up in ${hex}`, ...extra };
}
