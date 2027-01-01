import { describe, expect, it } from 'vitest';
import { evaluateVictory } from '@asl/rules';
import { applyBalance, newGame, scenarioById, staticsFor } from '../../src';
import { T3_VC_HEXES } from '../../src/scenarios/classic/asl-classic-t3';
import { at, hexesOfSide, obTotals, setUp } from './helpers';

/*
 * ASL Scenario T3, Ranger Stronghold: board 2 turned 180°, the Germans on/between hexrows W-FF, the Rangers on/between B-U;
 * the Germans win if no unbroken American unit is in a hex numbered ≤ 5 on/between hexrows H-P at game end.
 */
const T3 = scenarioById('asl-classic-t3')!;

describe('asl-classic-t3 Ranger Stronghold', () => {
  it('is board 2 turned 180°: the card’s north is the board’s hexrow-10 side; Germans set up and move first, 6 turns', () => {
    expect(T3.compass).toEqual({ N: 'S', E: 'W', S: 'N', W: 'E' });
    expect([T3.turns, T3.firstSide]).toEqual([6, 'ge']);
    expect(T3.sides.map((s) => [s.side, s.elr, s.san, !!s.setupFirst])).toEqual([['ge', 3, 2, true], ['am', 5, 4, false]]);
    // The card's east edge is the board's hexrow A.
    expect(staticsFor(T3).map.edge('E').every((h) => h.startsWith('2A'))).toBe(true);
  });

  it('fields the card’s order of battle', () => {
    expect(obTotals(T3, 'ge')).toEqual({ 'ge.467': 6, 'ge.447': 6, 'ge.MMG': 1, 'ge.LMG': 5, 'ge.L92': 1, 'ge.L81': 1, 'ge.L80': 1, 'ge.L70': 1, 'ge.pzivf2': 2 });
    expect(obTotals(T3, 'am')).toEqual({ 'am.747': 5, 'am.MMG': 2, 'am.BAZ43': 4, 'am.337h': 1, 'am.L102': 1, 'am.L80': 1 });
  });

  it('sets up the Germans on W-FF and the Americans on B-U', () => {
    const { engine, state } = newGame(T3, 't3');
    const s = setUp(engine, state);
    const col = (h: string) => h.slice(1).replace(/\d+$/, '');
    const order = (c: string) => (c.length === 1 ? c.charCodeAt(0) - 64 : 26 + c.charCodeAt(1) - 64);
    for (const h of hexesOfSide(s, 'ge')) expect(order(col(h)), h).toBeGreaterThanOrEqual(order('W'));
    for (const h of hexesOfSide(s, 'am')) expect(order(col(h)), h).toBeLessThanOrEqual(order('U'));
    expect(hexesOfSide(s, 'am').length).toBeGreaterThan(0);
  });

  it('VC: no unbroken American unit in hexes numbered ≤ 5 on/between H-P (Hill 621\'s crest among them); at game end', () => {
    expect(T3_VC_HEXES).toEqual(expect.arrayContaining(['2J4', '2K5', '2M5', '2N5', '2O5', '2P5', '2H0', '2I1']));
    expect(T3_VC_HEXES).not.toContain('2Q6');
    expect(T3_VC_HEXES).not.toContain('2M6');
    const ranger = { id: 'a1', def: 'am.747', side: 'am', hex: '2M5' };
    expect(evaluateVictory(at(T3, []).env)).toBe('ge');
    expect(evaluateVictory(at(T3, [ranger]).env)).toBe('am');
    expect(evaluateVictory(at(T3, [{ ...ranger, tags: { broken: true } }]).env)).toBe('ge');
    expect(evaluateVictory(at(T3, [{ ...ranger, hex: '2M6' }]).env)).toBe('ge');
    // A leader is an American unit too.
    expect(evaluateVictory(at(T3, [{ id: 'l1', def: 'am.L80', side: 'am', hex: '2K5' }]).env)).toBe('am');
  });

  it('balance: 8 Game Turns; the German 9-2 becomes a 9-1', () => {
    expect(applyBalance(T3, ['ge']).turns).toBe(8);
    expect(obTotals(applyBalance(T3, ['am']), 'ge')).toMatchObject({ 'ge.L91': 1 });
    expect(obTotals(applyBalance(T3, ['am']), 'ge')['ge.L92']).toBeUndefined();
  });
});
