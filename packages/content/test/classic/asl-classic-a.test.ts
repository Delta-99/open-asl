import { describe, expect, it } from 'vitest';
import { evaluateVictory, weatherOf, type ScenarioForce } from '@asl/rules';
import { applyBalance, newGame, scenarioById, staticsFor } from '../../src';
import { buildingHexesOf } from '../../src/scenarios/areas';
import { A_GERMAN_BUILDINGS, A_RUSSIAN_STONE_BUILDINGS } from '../../src/scenarios/classic/asl-classic-a';
import { at, hexesOfSide, obTotals, setUp } from './helpers';

/*
 * ASL Scenario A, The Guards Counterattack: board 1 hexrows A-P, every group in the building the card names, the Russians
 * winning on a Control swing of ≥ 2 buildings or a 3:1 ratio of unbroken squad-equivalents (A26), judged at game end.
 */
const A = scenarioById('asl-classic-a')!;

describe('asl-classic-a The Guards Counterattack', () => {
  it('is board 1 upright, hexrows A-P; Germans set up first, Russians move first, 5 turns, EC Moderate and no wind', () => {
    expect(A.ruleset).toBe('full-asl');
    expect(A.devOnly).toBeUndefined();
    expect(A.boards).toEqual([{ board: '1', position: '0,0', columns: ['A', 'P'] }]);
    expect([A.turns, A.halfFinalTurn, A.firstSide]).toEqual([5, false, 'ru']);
    expect(A.sides.find((s) => s.setupFirst)?.side).toBe('ge');
    expect(A.sides.map((s) => [s.side, s.elr, s.san])).toEqual([['ge', 4, 6], ['ru', 3, 6]]);
    const { engine, state } = newGame(A, 'a');
    const w = weatherOf(engine.env(state));
    expect(w.wind.force).toBe('calm');
    expect(A.ec).toBe('moderate');
  });

  it('fields the card’s order of battle (the 9-0 a Commissar)', () => {
    expect(obTotals(A, 'ge')).toEqual({ 'ge.467': 13, 'ge.L91': 1, 'ge.L80': 1, 'ge.L92': 1, 'ge.L81': 2, 'ge.LMG': 6, 'ge.MMG': 1, 'ge.HMG': 1 });
    expect(obTotals(A, 'ru')).toEqual({ 'ru.447': 9, 'ru.L90c': 1, 'ru.L91': 1, 'ru.MMG': 1, 'ru.628': 12, 'ru.L102': 1 });
  });

  it('sets every group up in its own building only', () => {
    const where: Record<string, string> = { 'a-ge-f5': '1F5', 'a-ge-k5': '1K5', 'a-ge-i7': '1I7', 'a-ge-m7': '1M7', 'a-ge-m9': '1M9', 'a-ru-n4': '1N4', 'a-ru-j2': '1J2', 'a-ru-m2': '1M2', 'a-ru-n2': '1N2', 'a-ru-guards': '1F3' };
    for (const f of A.forces) expect([...(f.setup as { hexes: string[] }).hexes].sort(), f.id).toEqual(buildingHexesOf('1', where[f.id!]!).sort());
    const { engine, state } = newGame(A, 'a-setup');
    const s = setUp(engine, state);
    const allowed = new Set(Object.values(where).flatMap((h) => buildingHexesOf('1', h)));
    for (const side of ['ge', 'ru']) for (const h of hexesOfSide(s, side)) expect(allowed.has(h), h).toBe(true);
    expect(hexesOfSide(s, 'ru').length).toBeGreaterThan(20);
  });

  it('VC: a swing of two buildings taken over those lost, or 3:1 in unbroken squad-equivalents; else the Germans; at game end', () => {
    const [g1, g2, g3] = A_GERMAN_BUILDINGS;
    const [r1] = A_RUSSIAN_STONE_BUILDINGS;
    expect(A_GERMAN_BUILDINGS).toHaveLength(5);
    // N2 is wooden: four Russian stone buildings.
    expect(A_RUSSIAN_STONE_BUILDINGS).toHaveLength(4);
    expect(evaluateVictory(at(A, [], { buildings: { [g1!]: 'ru', [g2!]: 'ru' } }).env)).toBe('ru');
    expect(evaluateVictory(at(A, [], { buildings: { [g1!]: 'ru', [g2!]: 'ru', [r1!]: 'ge' } }).env)).toBe('ge');
    expect(evaluateVictory(at(A, [], { buildings: { [g1!]: 'ru', [g2!]: 'ru', [g3!]: 'ru', [r1!]: 'ge' } }).env)).toBe('ru');
    const ru = [1, 2, 3].map((i) => ({ id: `r${i}`, def: 'ru.628', side: 'ru', hex: '1F3' }));
    expect(evaluateVictory(at(A, [...ru, { id: 'g1', def: 'ge.467', side: 'ge', hex: '1F5' }]).env)).toBe('ru');
    expect(evaluateVictory(at(A, [...ru, { id: 'g1', def: 'ge.467', side: 'ge', hex: '1F5' }, { id: 'g2', def: 'ge.247h', side: 'ge', hex: '1F5' }]).env)).toBe('ge');
    expect(A.victory.every((v) => !('immediate' in v) || !v.immediate)).toBe(true);
  });

  it('balance: a Hero with any German group; Sewer Movement for the Russians (B8.1)', () => {
    const hero = applyBalance(A, ['ge']);
    const added = hero.forces[hero.forces.length - 1]! as ScenarioForce;
    expect(added.units).toEqual([{ def: 'ge.hero', count: 1 }]);
    expect(staticsFor(hero).counters['ge.hero']).toBeDefined();
    const area = new Set(added.setup.kind === 'area' ? added.setup.hexes : []);
    for (const b of ['1F5', '1K5', '1I7', '1M7', '1M9']) for (const h of buildingHexesOf('1', b)) expect(area.has(h)).toBe(true);
    const sewers = applyBalance(A, ['ru']);
    expect(sewers.ssr.find((r) => r.module === 'sewers')?.params).toEqual({ sides: ['ru'] });
    expect(A.ssr.some((r) => r.module === 'sewers')).toBe(false);
    expect(() => staticsFor(sewers)).not.toThrow();
  });
});
