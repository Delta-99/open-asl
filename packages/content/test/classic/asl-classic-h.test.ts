import { describe, expect, it } from 'vitest';
import { cloaksOf, evaluateVictory, isNight, majorityType, nightClass, nightHipQuota, nightParams, scenarioAttacker, winterCamoActive } from '@asl/rules';
import { applyBalance, newGame, scenarioById, staticsFor } from '../../src';
import { H_RU_SETUP } from '../../src/scenarios/classic/asl-classic-h';
import { at, obTotals } from './helpers';

/*
 * ASL Scenario H, Escape from Velikiye Luki: boards 4, 2 (turned) and 3 west to east; a night scenario (E1) in Snow with
 * Ground Snow and Winter Camouflage for all (E3.7, E3.72, E3.712). The Russians set up on boards 2/3 as the Scenario
 * Defender (HIP for 25% of their squads, E1.2); the Germans, the Scenario Attacker, enter on Turn 1 along the east edge as
 * Cloaking counters, two per squad (E1.411). Germans Stealthy, Russians Lax. The Germans win at once on 8 VP exited off
 * the west edge. 9½ Game Turns.
 */
const H = scenarioById('asl-classic-h')!;

describe('asl-classic-h Escape from Velikiye Luki', () => {
  it('lays boards 4, 2 (turned) and 3 west to east: the west edge is board 4, the Russian setup boards 2 and 3', () => {
    expect(H.boards.map((b) => [b.board, b.position, b.rotation ?? 0])).toEqual([['4', '0,0', 0], ['2', '0,1', 180], ['3', '0,2', 0]]);
    const map = staticsFor(H).map;
    expect(map.edge('W').every((h) => h.startsWith('4'))).toBe(true);
    expect(map.edge('E').every((h) => h.startsWith('3'))).toBe(true);
    expect(H_RU_SETUP.every((h) => h.startsWith('2') || h.startsWith('3'))).toBe(true);
    expect(H_RU_SETUP.some((h) => h.startsWith('2')) && H_RU_SETUP.some((h) => h.startsWith('3'))).toBe(true);
    expect([H.turns, H.halfFinalTurn, H.firstSide, H.month, H.ec, H.weather?.ground]).toEqual([10, true, 'ge', 1, 'snow', 'snow']);
    expect(H.sides.find((s) => s.side === 'ru')).toMatchObject({ elr: 3, san: 4, setupFirst: true });
    expect(H.sides.find((s) => s.side === 'ge')).toMatchObject({ elr: 4, san: 2 });
  });

  it('OB as printed', () => {
    expect(obTotals(H, 'ru')).toEqual({ 'ru.447': 13, 'ru.MMG': 1, 'ru.LMG': 3, 'ru.L91': 1, 'ru.L80': 1 });
    expect(obTotals(H, 'ge')).toEqual({ 'ge.467': 5, 'ge.LMG': 4, 'ge.L102': 1, 'ge.L91': 1, 'ge.L81': 1 });
    expect(H.forces[1]!.setup).toMatchObject({ kind: 'enter', turn: 1, edge: 'E' });
  });

  it('SSR 1: night, Base NVR 6, the Germans the Scenario Attacker with two Cloaking counters per squad; Stealthy and Lax', () => {
    const { engine, state } = newGame(H, 'h-night');
    const env = engine.env(state);
    expect(isNight(env)).toBe(true);
    expect(nightParams(env)).toMatchObject({ baseNvr: 6, cloud: 'none', moon: 'none', attacker: 'ge', cloakPerSquad: 2 });
    expect(scenarioAttacker(env)).toBe('ge');
    // Five squads, two each (E1.411's EXC).
    expect(cloaksOf(env, 1)).toBe(10);
    // E1.2: HIP for 25% of the Defender's thirteen squads, rounded up.
    expect(nightHipQuota(env)).toBe(4);
    const ge = Object.values(state.pieces).find((p) => p.defId === 'ge.467')!;
    const ru = Object.values(state.pieces).find((p) => p.defId === 'ru.447')!;
    expect(nightClass(env, ge)).toBe('stealthy');
    expect(nightClass(env, ru)).toBe('lax');
    expect([majorityType(env, 'ge'), majorityType(env, 'ru')]).toEqual(['normal', 'normal']);
  });

  it('SSR 2: Winter Camouflage for every unit', () => {
    const { engine, state } = newGame(H, 'h-camo');
    const env = engine.env(state);
    for (const def of ['ge.467', 'ru.447']) expect(winterCamoActive(env, Object.values(state.pieces).find((p) => p.defId === def)!.id)).toBe(true);
  });

  it('VC: 8 VP exited off the west edge wins at once; 7 does not', () => {
    expect(H.victory[0]).toMatchObject({ kind: 'exitVp', side: 'ge', edge: 'W', vp: 8, immediate: true });
    const exit = (unit: string, vp: number) => ({ unit, side: 'ge', vp, from: '4Q1', turn: 3, attacker: 'ge' });
    const units = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `s${i}`, def: 'ge.467', side: 'ge', hex: 'exited' }));
    expect(evaluateVictory(at(H, units(4), {}, [], { 'sk1.exited': [0, 1, 2, 3].map((i) => exit(`s${i}`, 2)) }).env)).toBe('ge');
    expect(evaluateVictory(at(H, units(4), {}, [], { 'sk1.exited': [exit('s0', 2), exit('s1', 2), exit('s2', 2), exit('s3', 1)] }).env)).toBe('ru');
  });

  it('balance: two more Russian HIP squad-equivalents; two more German Cloaking counters', () => {
    const ru = newGame(applyBalance(H, ['ru']), 'h-b-ru');
    expect(nightHipQuota(ru.engine.env(ru.state))).toBe(6);
    const ge = newGame(applyBalance(H, ['ge']), 'h-b-ge');
    expect(cloaksOf(ge.engine.env(ge.state), 1)).toBe(12);
  });
});
