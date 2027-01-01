import { expect, it } from 'vitest';
import { pickHex } from '../src/board/BoardView';

/*
 * A staging hex (`<hex>~`) shares its centre with the map hex under it. The click goes to the staging hex only while that
 * map hex is out of play (S36 once its secret game length shrinks the area; a card's playing area from the start); while
 * the map hex is in play, the click is on it.
 */

const centers = [
  { id: 'aA1', x: 0, y: 0 },
  { id: 'aB1', x: 100, y: 0 },
  { id: 'aA1~', x: 0, y: 0 },
];

it('picks the staging hex over an out-of-play map hex at the same centre', () => {
  expect(pickHex(centers, 0, 0, (h) => h !== 'aA1')).toBe('aA1~');
});

it('keeps the map hex while it is in play', () => {
  expect(pickHex(centers, 0, 0, () => true)).toBe('aA1');
  expect(pickHex(centers, 100, 0, () => false)).toBe('aB1');
});

it('picks nothing far from every hex', () => {
  expect(pickHex(centers, 5000, 5000, () => true)).toBeNull();
});
