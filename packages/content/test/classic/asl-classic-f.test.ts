import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { AFV_CLEAR, evaluateVictory, obaBatteries, winterCamoActive } from '@asl/rules';
import { applyBalance, newGame, scenarioById, staticsFor } from '../../src';
import { F_BOARD2, F_RU_ENTRY } from '../../src/scenarios/classic/asl-classic-f';
import { at, obTotals, setUp } from './helpers';

/*
 * ASL Scenario F, The Paw of the Tiger: boards 2, 4 and 5 from west to east (4 turned against the other two); eighteen
 * Russian tanks queue offboard in hexrows 5I/5Q/5Y before the Germans set up (SSR 3, ASLRB A2.51) and enter on Turn 1 on
 * 5I10/5Q10/5Y10; Snow with Ground Snow and Winter Camouflage for all (E3.7, E3.72, E3.712); a German 150+mm module (C1).
 * The Russians win at once on one AFV exited off the west edge with a functioning MA in a Player Turn with no mobile German
 * AFV on board 2, or on seven exited regardless.
 */
const F = scenarioById('asl-classic-f')!;
const key = (vc: { side: string; noEnemyMobileAfvIn?: string[] }) => `${vc.side}|${vc.noEnemyMobileAfvIn![0]}|${vc.noEnemyMobileAfvIn!.length}`;
const exit = (unit: string, turn: number) => ({ unit, side: 'ru', vp: 0, from: '2Q1', turn, attacker: 'ru', ma: true });
const tanks = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `t${i}`, def: 'ru.T34M43', side: 'ru', hex: 'exited' }));

describe('asl-classic-f The Paw of the Tiger', () => {
  it('lays boards 2, 4 (turned) and 5 west to east: the west edge is board 2’s row 1, the entry hexes on 5’s row 10', () => {
    expect(F.boards.map((b) => [b.board, b.rotation ?? 0])).toEqual([['2', 0], ['4', 180], ['5', 0]]);
    const map = staticsFor(F).map;
    expect(F_RU_ENTRY.every((h) => map.edge('E').includes(h))).toBe(true);
    expect(map.edge('W')).toEqual(expect.arrayContaining(['2I1', '2Q1', '2Y1']));
    expect(map.edge('W').every((h) => h.startsWith('2'))).toBe(true);
    expect(F_BOARD2.every((h) => h.startsWith('2'))).toBe(true);
    expect([F.turns, F.firstSide, F.month, F.ec, F.weather?.ground]).toEqual([10, 'ru', 1, 'snow', 'snow']);
  });

  it('OB: eighteen tanks queued; the Germans’ Tigers, Pz IIIs, AT Gun, Radio and a 9-1 Armor Leader', () => {
    expect(obTotals(F, 'ru')).toEqual({ 'ru.T43': 6, 'ru.T34M43': 6, 'ru.T34M41': 6 });
    expect(F.forces[0]!.setup).toMatchObject({ kind: 'enter', turn: 1, hexes: F_RU_ENTRY, queue: {} });
    expect(obTotals(F, 'ge')).toEqual({ 'ge.467': 3, 'ge.MMG': 1, 'ge.228c': 1, 'ge.AT37L': 1, 'ge.L92': 1, 'ge.Radio': 1, 'ge.L81': 1, 'ge.pzvie': 2, 'ge.pziiin': 2 });
    expect(F.forces[1]!.armorLeaders).toEqual(['ge.al91']);
    expect(F.ssr.find((r) => r.module === 'fortifications')!.params).toEqual({ side: 'ge', foxholes: 3, within: 'setup', rule: 'OB' });
  });

  it('SSR 3: the Russians queue offboard first, before the Germans set up', () => {
    const { engine, state } = newGame(F, 'f-queue');
    const seen: { owner: string; forces: number[] }[] = [];
    const s: GameState = setUp(engine, state, seen);
    expect(seen[0]).toMatchObject({ owner: 'ru', forces: [0] });
    expect(seen.some((x) => x.owner === 'ge')).toBe(true);
    const queued = Object.values(s.pieces).filter((p) => p.side === 'ru' && p.loc.kind !== 'held');
    expect(queued).toHaveLength(18);
    expect(queued.every((p) => p.loc.kind === 'offboard' && !!(p.loc as { hex?: string }).hex && typeof p.tags['queuePos'] === 'number')).toBe(true);
    // Each column's tanks enter on its own hex: 5I10, 5Q10 or 5Y10.
    expect(new Set(queued.map((p) => p.tags['entryHexes'])).size).toBeGreaterThan(1);
    expect(queued.every((p) => F_RU_ENTRY.includes(p.tags['entryHexes'] as string))).toBe(true);
  });

  it('SSR 1 and 2: Winter Camouflage for every unit; one 150+mm module with Smoke', () => {
    const { engine, state } = newGame(F, 'f-ssr');
    const env = engine.env(state);
    const ge = Object.values(state.pieces).find((p) => p.defId === 'ge.467')!;
    expect(winterCamoActive(env, ge.id)).toBe(true);
    expect(obaBatteries(env, 'ge').map((b) => [b.caliber, b.smoke])).toEqual([[150, true]]);
  });

  it('VC: one exit counts only in a Player Turn that began with board 2 clear of mobile German AFV; seven count anyway', () => {
    const vc = F.victory[0] as { side: string; noEnemyMobileAfvIn: string[] };
    const clear = { [AFV_CLEAR]: { [key(vc)]: ['3:ru'] } };
    expect(evaluateVictory(at(F, tanks(1), {}, [], { 'sk1.exited': [exit('t0', 3)], ...clear }).env)).toBe('ru');
    expect(evaluateVictory(at(F, tanks(1), {}, [], { 'sk1.exited': [exit('t0', 2)], ...clear }).env)).toBe('ge');
    const seven = Array.from({ length: 7 }, (_, i) => exit(`t${i}`, 2));
    expect(evaluateVictory(at(F, tanks(7), {}, [], { 'sk1.exited': seven }).env)).toBe('ru');
    expect(evaluateVictory(at(F, tanks(6), {}, [], { 'sk1.exited': seven.slice(0, 6) }).env)).toBe('ge');
  });

  it('balance: two and eight for the Germans; zero and six for the Russians, zero met by a clear Player Turn alone', () => {
    const ge = applyBalance(F, ['ge']);
    expect(ge.victory.map((v) => (v as { atLeast: number }).atLeast)).toEqual([2, 8]);
    const ru = applyBalance(F, ['ru']);
    expect(ru.victory.map((v) => (v as { atLeast: number }).atLeast)).toEqual([0, 6]);
    const vc = ru.victory[0] as { side: string; noEnemyMobileAfvIn: string[] };
    // Zero exits: not met until one of the Russian Player Turns begins with board 2 clear, then met at once.
    expect(evaluateVictory(at(ru, []).env)).toBe('ge');
    expect(evaluateVictory(at(ru, [], {}, [], { [AFV_CLEAR]: { [key(vc)]: ['4:ru'] } }).env)).toBe('ru');
    for (const side of ['ge', 'ru']) expect(() => newGame(applyBalance(F, [side]), 'b')).not.toThrow();
  });
});
