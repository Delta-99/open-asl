import { describe, expect, it } from 'vitest';
import { BORE_SIGHTING_NA_MODULE, FALLING_RUBBLE_NA_MODULE, achieved, evaluateVictory, rubbleAt, type VictoryCondition } from '@asl/rules';
import { applyBalance, newGame, scenarioById } from '../../src';
import { T1_GE_HEXES } from '../../src/scenarios/classic/asl-classic-t1';
import { at, hexesOfSide, obTotals, setUp } from './helpers';

/*
 * ASL Scenario T1, Gavin Take: board 3 upright; the Germans in the buildings inside the loop of the N4-U3-Q8 road; the
 * Americans exit ≥ one squad-equivalent and ≥ one leader off Q10, one HS more for each German HS-equivalent exited there;
 * stone rubble in M2 from the start with Falling Rubble NA (B24.12), and Bore Sighting NA (C6.4).
 */
const T1 = scenarioById('asl-classic-t1')!;

describe('asl-classic-t1 Gavin Take', () => {
  it('is board 3 upright, 6 turns, Germans set up first, Americans move first', () => {
    expect(T1.boards).toEqual([{ board: '3', position: '0,0' }]);
    expect([T1.turns, T1.firstSide, T1.compass]).toEqual([6, 'am', undefined]);
    expect(T1.sides.map((s) => [s.side, s.elr, s.san])).toEqual([['ge', 4, 0], ['am', 5, 0]]);
  });

  it('fields the card’s order of battle; the two forces enter on 3Y1 and 3I1', () => {
    expect(obTotals(T1, 'ge')).toEqual({ 'ge.467': 4, 'ge.447': 3, 'ge.MMG': 2, 'ge.LMG': 3, 'ge.L91': 1, 'ge.L81': 1, 'ge.L80': 1 });
    expect(obTotals(T1, 'am')).toEqual({ 'am.747': 10, 'am.L103': 1, 'am.L80': 1, 'am.L102': 1 });
    expect(T1.forces.find((f) => f.id === 'am-gavin')!.setup).toMatchObject({ kind: 'enter', turn: 1, hexes: ['3Y1'] });
    expect(T1.forces.find((f) => f.id === 'am-ostberg')!.setup).toMatchObject({ kind: 'enter', turn: 1, hexes: ['3I1'] });
  });

  it('the Germans set up only in the buildings inside the road loop', () => {
    expect([...T1_GE_HEXES].sort()).toEqual(['3O5', '3P4', '3P6', '3Q7', '3R3', '3R5', '3R6', '3S3', '3S5', '3T3', '3T4']);
    const { engine, state } = newGame(T1, 't1');
    const s = setUp(engine, state);
    for (const h of hexesOfSide(s, 'ge')) expect(T1_GE_HEXES, h).toContain(h);
    // SSR 2: M2 is stone rubble from the ground up when play begins.
    expect(rubbleAt(engine.env(s), '3M2')).toBeTruthy();
    expect(T1.ssr.map((r) => r.module)).toEqual(['weather-rule', 'fires', FALLING_RUBBLE_NA_MODULE, BORE_SIGHTING_NA_MODULE]);
  });

  it('VC: exits from Q10 only, one HS more per German HS-equivalent exited there; at game end', () => {
    const vc = T1.victory[0] as Extract<VictoryCondition, { kind: 'exitForce' }>;
    expect(vc).toMatchObject({ kind: 'exitForce', side: 'am', hsEquivalents: 2, smc: 1, perEnemyHsExit: 1, from: ['3Q10'] });
    expect(vc.immediate).toBeUndefined();
    expect(T1.exits).toEqual([{ side: 'am', hexes: ['3Q10'] }, { side: 'ge', hexes: ['3Q10'] }]);
    const row = (unit: string, side: string, vp: number) => ({ unit, side, vp, from: '3Q10', turn: 3, attacker: side });
    const am = [{ id: 'a1', def: 'am.747', side: 'am', hex: 'exited' }, { id: 'l1', def: 'am.L102', side: 'am', hex: 'exited' }];
    const won = at(T1, am, {}, [], { 'sk1.exited': [row('a1', 'am', 2), row('l1', 'am', 1)] });
    expect(achieved(won.env, vc)).toBe(true);
    expect(evaluateVictory(won.env)).toBe('am');
    const raised = at(T1, [...am, { id: 'g1', def: 'ge.247h', side: 'ge', hex: 'exited' }], {}, [], { 'sk1.exited': [row('a1', 'am', 2), row('l1', 'am', 1), row('g1', 'ge', 1)] });
    expect(evaluateVictory(raised.env)).toBe('ge');
  });

  it('balance: a German 4-4-7 more; the American 8-0 becomes an 8-1', () => {
    expect(obTotals(applyBalance(T1, ['ge']), 'ge')['ge.447']).toBe(4);
    expect(obTotals(applyBalance(T1, ['am']), 'am')).toMatchObject({ 'am.L81': 1 });
    expect(obTotals(applyBalance(T1, ['am']), 'am')['am.L80']).toBeUndefined();
  });
});
