import { describe, expect, it } from 'vitest';
import { buildingLocationsOf, compulsoryHidden, evaluateVictory, hideIllegal } from '@asl/rules';
import { applyBalance, newGame, scenarioById, staticsFor } from '../../src';
import { D_HIP_HEXES, D_STONE_HEXES } from '../../src/scenarios/classic/asl-classic-d';
import { at, obTotals } from './helpers';

/*
 * ASL Scenario D, The Hedgehog of Piepsk: boards 4 (turned), 3 and 2 (turned) north to south; the Germans set up using HIP
 * where in Concealment Terrain ≥ 11 hexes from the east edge (A12.3), the Russians enter along that edge; a module of 80+mm
 * battalion mortar OBA with Scarce Ammunition (C1.211); the Russians must Control every stone building Location of board 3.
 */
const D = scenarioById('asl-classic-d')!;

describe('asl-classic-d The Hedgehog of Piepsk', () => {
  it('stacks boards 4 (turned), 3 and 2 (turned); its east edge is 3GG and the A hexrows of 4 and 2', () => {
    expect(D.boards).toEqual([
      { board: '4', position: '0,0', rotation: 180 },
      { board: '3', position: '0,1' },
      { board: '2', position: '0,2', rotation: 180 },
    ]);
    const east = staticsFor(D).map.edge('E');
    expect(east).toEqual(expect.arrayContaining(['4A5', '3GG5', '2A5']));
    expect(east.some((h) => h.startsWith('3A'))).toBe(false);
    expect([D.turns, D.firstSide]).toEqual([10, 'ru']);
    expect(D.sides.map((s) => [s.side, s.elr, s.san, !!s.setupFirst])).toEqual([['ge', 4, 4, true], ['ru', 2, 2, false]]);
  });

  it('fields the card’s order of battle; the Russians enter on Turn 1 along the east edge', () => {
    expect(obTotals(D, 'ge')).toEqual({ 'ge.467': 7, 'ge.HMG': 1, 'ge.MMG': 1, 'ge.LMG': 3, 'ge.L91': 2, 'ge.Radio': 1, 'ge.L81': 1, 'ge.L80': 1 });
    expect(obTotals(D, 'ru')).toEqual({ 'ru.447': 16, 'ru.426': 16, 'ru.MMG': 1, 'ru.LMG': 3, 'ru.L91': 1, 'ru.L80': 2 });
    expect(D.forces[1]!.setup).toMatchObject({ kind: 'enter', turn: 1, edge: 'E' });
  });

  it('HIP only in Concealment Terrain ≥ 11 hexes from the east edge; placed there, a German unit hides by itself', () => {
    expect(D_HIP_HEXES).toContain('3T4');
    expect(D_HIP_HEXES).not.toContain('3W4');
    const { engine, state } = newGame(D, 'd-hip');
    const env = engine.env(state);
    const squad = Object.values(state.pieces).find((p) => p.defId === 'ge.467')!;
    // Board 3 woods: G7 far from the east edge, X9 within 10 hexes of it; T4 a stone building, Q1 Open Ground.
    expect(hideIllegal(env, squad.id, '3M9')).toBeNull();
    expect(hideIllegal(env, squad.id, '3T4')).toBeNull();
    expect(hideIllegal(env, squad.id, '3X9')).toMatch(/special rule/);
    expect(hideIllegal(env, squad.id, '3Q1')).toMatch(/Concealment Terrain/);
    expect(compulsoryHidden(env, [squad.id], { [squad.id]: '3M9' })).toEqual([squad.id]);
    expect(compulsoryHidden(env, [squad.id], { [squad.id]: '3X9' })).toEqual([]);
  });

  it('SSR 2: one 80+mm battalion mortar battery, Scarce Ammunition, HE and Smoke, on the German radio', () => {
    const oba = D.ssr.find((r) => r.module === 'oba')!.params as { batteries: Record<string, unknown>[] };
    expect(oba.batteries).toEqual([{ id: 'ge-80', side: 'ge', caliber: 80, battalionMortar: true, ammo: 'scarce', smoke: true, radio: 'ge.Radio' }]);
  });

  it('VC: every stone building Location of board 3 Russian-Controlled at game end, upper levels too (A26.11); one short is a German win', () => {
    expect(D_STONE_HEXES.sort()).toEqual(['3M2', '3N1', '3N2', '3O5', '3R3', '3R5', '3R6', '3S3', '3T4']);
    expect(D.victory[0]).toMatchObject({ kind: 'controlHexes', allLocations: true, atLeast: 9 });
    const all = Object.fromEntries(D_STONE_HEXES.map((h) => [h, 'ru']));
    const env0 = at(D, []).env;
    const upper = D_STONE_HEXES.flatMap((h) => buildingLocationsOf(env0, h)).filter((l) => l.includes(':'));
    // Two Multi-Story Buildings' levels 1 and 2 (M2, N1, N2) and the Two Story Houses' level 1 (R3, R5, R6, S3).
    expect(upper.sort()).toEqual(['3M2:1', '3M2:2', '3N1:1', '3N1:2', '3N2:1', '3N2:2', '3R3:1', '3R5:1', '3R6:1', '3S3:1']);
    const locations = Object.fromEntries(upper.map((l) => [l, 'ru']));
    expect(evaluateVictory(at(D, [], {}, [], { 'sk1.control': { hexes: all, buildings: {}, locations } }).env)).toBe('ru');
    // Every hex, but one upper level never entered: still the Germans' from the start (A26.11).
    expect(evaluateVictory(at(D, [], { hexes: all }).env)).toBe('ge');
    expect(evaluateVictory(at(D, [], {}, [], { 'sk1.control': { hexes: all, buildings: {}, locations: { ...locations, '3N1:2': 'ge' } } }).env)).toBe('ge');
    expect(evaluateVictory(at(D, [], {}, [], { 'sk1.control': { hexes: { ...all, '3T4': 'ge' }, buildings: {}, locations } }).env)).toBe('ge');
    // At the start the Germans, the only side setting up, Control the boards (A26.11).
    expect(evaluateVictory(env0)).toBe('ge');
  });

  it('balance: a 9-1 becomes a 9-2; eight 4-2-6 become 4-4-7', () => {
    expect(obTotals(applyBalance(D, ['ge']), 'ge')).toMatchObject({ 'ge.L91': 1, 'ge.L92': 1, 'ge.Radio': 1 });
    expect(obTotals(applyBalance(D, ['ru']), 'ru')).toMatchObject({ 'ru.447': 24, 'ru.426': 8 });
  });
});
