import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { evaluateVictory, extremeWinter, winterCamoActive } from '@asl/rules';
import { applyBalance, newGame, scenarioById, staticsFor } from '../../src';
import { T6_EXIT, T6_GE_SETUP } from '../../src/scenarios/classic/asl-classic-t6';
import { at, obTotals, setUp } from './helpers';

/*
 * ASL Scenario T6, The Dead of Winter: board 4 turned, hexrows R-GG only; the Germans set up on it with a dug-in PzKpfw IVE
 * (ASLRB D9.54) and six Trenches, the Siberians enter along the east edge (hexrow R) in Snow with Deep Snow and Extreme Winter
 * (E3.7, E3.73, E3.74) and Winter Camouflage (E3.712); they win at once on 20 Exit VP (prisoners excluded) off the south edge
 * on/between 4AA1-4GG1. 4½ turns: the Russians alone play Turn 5.
 */
const T6 = scenarioById('asl-classic-t6')!;

describe('asl-classic-t6 The Dead of Winter', () => {
  it('cuts board 4 to hexrows R-GG and turns it: the card’s east edge is hexrow R, its south edge row 1', () => {
    const map = staticsFor(T6).map;
    expect(map.edge('E').every((h) => h.startsWith('4R'))).toBe(true);
    expect(T6_EXIT).toEqual(['4AA1', '4BB0', '4CC1', '4DD0', '4EE1', '4FF0', '4GG1']);
    expect(T6_GE_SETUP.some((h) => h.startsWith('4Q'))).toBe(false);
    expect(T6_GE_SETUP).toEqual(expect.arrayContaining(['4R5', '4GG5']));
    expect([T6.turns, T6.halfFinalTurn, T6.firstSide, T6.month, T6.ec, T6.weather?.ground]).toEqual([5, true, 'ru', 12, 'snow', 'deepSnow']);
  });

  it('OB: the card’s counters; the Siberians enter on Turn 1 along the east edge', () => {
    expect(obTotals(T6, 'ge')).toEqual({ 'ge.467': 3, 'ge.MMG': 1, 'ge.LMG': 1, 'ge.DC': 1, 'ge.228c': 1, 'ge.AT37L': 1, 'ge.L92': 1, 'ge.L81': 1, 'ge.pzive': 1 });
    expect(obTotals(T6, 'ru')).toEqual({ 'ru.628': 6, 'ru.L81': 1, 'ru.L80': 1, 'ru.T34M40': 3 });
    expect(T6.forces[1]!.setup).toMatchObject({ kind: 'enter', turn: 1, edge: 'E' });
    expect(T6.ssr.find((r) => r.module === 'fortifications')!.params).toMatchObject({ side: 'ge', trenches: 6 });
  });

  it('SSR 1-3: Extreme Winter; the PzKpfw IVE is dug in; the Russians alone have Winter Camouflage', () => {
    const { engine, state } = newGame(T6, 't6-ssr');
    const s: GameState = setUp(engine, state);
    const env = engine.env(s);
    expect(extremeWinter(env)).toBe(true);
    const pz = Object.values(s.pieces).find((p) => p.defId === 'ge.pzive')!;
    expect(pz.tags['dugIn']).toBe(true);
    const ru = Object.values(s.pieces).find((p) => p.defId === 'ru.628')!;
    const ge = Object.values(s.pieces).find((p) => p.defId === 'ge.467')!;
    expect([winterCamoActive(env, ru.id), winterCamoActive(env, ge.id)]).toEqual([true, false]);
  });

  it('VC: 20 Exit VP off the south edge between AA1 and GG1, prisoners not counted', () => {
    const vc = T6.victory[0]!;
    expect(vc).toMatchObject({ kind: 'exitVp', side: 'ru', vp: 20, immediate: true, excludePrisoners: true });
    const rows = (n: number, prisoner = false) => Array.from({ length: n }, (_, i) => ({ unit: `u${i}`, side: 'ru', vp: 2, from: '4CC1', turn: 3, attacker: 'ru', ...(prisoner ? { prisoner: true } : {}) }));
    const squads = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `u${i}`, def: 'ru.628', side: 'ru', hex: 'exited' }));
    expect(evaluateVictory(at(T6, squads(10), {}, [], { 'sk1.exited': rows(10) }).env)).toBe('ru');
    expect(evaluateVictory(at(T6, squads(9), {}, [], { 'sk1.exited': rows(9) }).env)).toBe('ge');
    expect(evaluateVictory(at(T6, squads(10), {}, [], { 'sk1.exited': [...rows(9), { ...rows(10, true)[9]! }] }).env)).toBe('ge');
  });

  it('balance: the German option lowers the Russian ELR to 2; the Russian one the German ELR to 3', () => {
    expect(applyBalance(T6, ['ge']).sides.find((s) => s.side === 'ru')!.elr).toBe(2);
    expect(applyBalance(T6, ['ru']).sides.find((s) => s.side === 'ge')!.elr).toBe(3);
    expect(T6.sides.map((s) => s.elr)).toEqual([4, 3]);
  });
});
