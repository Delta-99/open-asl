import { describe, expect, it } from 'vitest';
import { evaluateVictory } from '@asl/rules';
import { applyBalance, newGame, scenarioById, staticsFor } from '../../src';
import { T4_EAST, T4_LINE, T4_VC_BUILDINGS, T4_WEST } from '../../src/scenarios/classic/asl-classic-t4';
import { at, hexesOfSide, obTotals, setUp } from './helpers';

/*
 * ASL Scenario T4, Shklov's Labors Lost: board 1 upright, the line L0-L5-J6-J8-I9-I10 between the setups; the Russian 10-0
 * a Commissar (A25.22), the German Armor Leaders with the StuG IIIB (D3.4); the Germans win by Controlling buildings N5,
 * M7, P3, P5 and P7 at game end.
 */
const T4 = scenarioById('asl-classic-t4')!;

describe('asl-classic-t4 Shklov’s Labors Lost', () => {
  it('is board 1 upright, 6 turns, Russians set up first, Germans move first', () => {
    expect(T4.boards).toEqual([{ board: '1', position: '0,0' }]);
    expect([T4.turns, T4.firstSide]).toEqual([6, 'ge']);
    expect(T4.sides.map((s) => [s.side, s.elr, s.san, !!s.setupFirst])).toEqual([['ru', 4, 4, true], ['ge', 4, 2, false]]);
  });

  it('fields the card’s order of battle, the Armor Leaders assigned to the AFV', () => {
    expect(obTotals(T4, 'ru')).toEqual({ 'ru.458': 7, 'ru.HMG': 1, 'ru.MMG': 1, 'ru.LMG': 1, 'ru.ATR': 1, 'ru.248h': 1, 'ru.L100c': 1, 'ru.L103': 1 });
    expect(obTotals(T4, 'ge')).toEqual({ 'ge.468': 9, 'ge.MMG': 2, 'ge.LMG': 4, 'ge.L103': 1, 'ge.L92': 1, 'ge.L81': 1, 'ge.stgiiib': 2 });
    expect(T4.forces.find((f) => f.id === 'ge')!.armorLeaders).toEqual(['ge.al91', 'ge.al81']);
    const counters = staticsFor(T4).counters;
    for (const id of ['ge.al91', 'ge.al81', 'ru.L100c', 'ru.248h', 'ge.stgiiib']) expect(counters[id], id).toBeDefined();
  });

  it('the line splits the board: its own hexes on neither side, K5 west of it and K7 east', () => {
    for (const h of T4_LINE) {
      expect(T4_EAST).not.toContain(h);
      expect(T4_WEST).not.toContain(h);
    }
    expect(T4_WEST).toEqual(expect.arrayContaining(['1K5', '1A1', '1H10', '1K1']));
    expect(T4_EAST).toEqual(expect.arrayContaining(['1K7', '1M1', '1J10', '1GG10', '1N5']));
    const { engine, state } = newGame(T4, 't4');
    const s = setUp(engine, state);
    for (const h of hexesOfSide(s, 'ru')) expect(T4_EAST, h).toContain(h);
    for (const h of hexesOfSide(s, 'ge')) expect(T4_WEST, h).toContain(h);
  });

  it('VC: all five buildings German-Controlled at game end; four is a Russian win', () => {
    expect(T4_VC_BUILDINGS).toHaveLength(5);
    const all = Object.fromEntries(T4_VC_BUILDINGS.map((b) => [b, 'ge']));
    expect(evaluateVictory(at(T4, [], { buildings: all }).env)).toBe('ge');
    expect(evaluateVictory(at(T4, [], { buildings: { ...all, [T4_VC_BUILDINGS[0]!]: 'ru' } }).env)).toBe('ru');
  });

  it('balance: a 4-5-8 and an ATR more for the Russians; 7 Game Turns for the Germans', () => {
    expect(obTotals(applyBalance(T4, ['ru']), 'ru')).toMatchObject({ 'ru.458': 8, 'ru.ATR': 2 });
    expect(applyBalance(T4, ['ge']).turns).toBe(7);
  });
});
