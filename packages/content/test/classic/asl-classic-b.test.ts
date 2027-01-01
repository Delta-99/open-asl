import { describe, expect, it } from 'vitest';
import { FANATIC_HERE, evaluateVictory, isFactoryHex } from '@asl/rules';
import { applyBalance, newGame, scenarioById, staticsFor } from '../../src';
import { buildingHexesOf } from '../../src/scenarios/areas';
import { B_X3_HEXES } from '../../src/scenarios/classic/asl-classic-b';
import { at, obTotals, setUp } from './helpers';

/*
 * ASL Scenario B, The Tractor Works: board 1 hexrows O-GG, Sequential Set Up (308th, Germans, 295th), the first side rolled;
 * building X3 a Factory (B23.74) where the Russians are Fanatic (A10.8); "undisputed control" of six of its hexes, or the
 * only unbroken units in it, wins; anything else is a draw.
 */
const B = scenarioById('asl-classic-b')!;

describe('asl-classic-b The Tractor Works', () => {
  it('is board 1 upright, hexrows O-GG, 8 turns, the first side rolled', () => {
    expect(B.boards).toEqual([{ board: '1', position: '0,0', columns: ['O', 'GG'] }]);
    expect([B.turns, B.halfFinalTurn, B.firstSideRoll]).toEqual([8, false, true]);
    expect(B.sides.map((s) => [s.side, s.elr, s.san])).toEqual([['ru', 3, 6], ['ge', 4, 6]]);
  });

  it('fields the card’s order of battle, with 18 and 12 "?"', () => {
    expect(obTotals(B, 'ru')).toEqual({ 'ru.447': 12, 'ru.L92': 1, 'ru.HMG': 1, 'ru.MMG': 2, 'ru.LMG': 7, 'ru.527': 26, 'ru.L91': 1, 'ru.L80': 2 });
    expect(obTotals(B, 'ge')).toEqual({ 'ge.838': 6, 'ge.L103': 1, 'ge.LMG': 4, 'ge.FT': 2, 'ge.DC': 4, 'ge.467': 13, 'ge.L92': 1, 'ge.L81': 1, 'ge.MMG': 3, 'ge.L102': 1, 'ge.L91': 1, 'ge.L80': 1, 'ge.HMG': 1 });
    expect(B.forces.find((f) => f.id === 'b-ru-308')?.concealment).toBe(18);
    expect(B.forces.find((f) => f.id === 'b-ge-stahler')?.concealment).toBe(12);
  });

  it('sets up in sequence: the 308th in X3, then the Germans, then the 295th, each in its own buildings', () => {
    expect(B_X3_HEXES.sort()).toEqual(['1W4', '1W5', '1X2', '1X3', '1X4', '1X5', '1Y3', '1Y4', '1Y5']);
    const { engine, state } = newGame(B, 'b-setup');
    const seen: { owner: string; forces: number[] }[] = [];
    const s = setUp(engine, state, seen);
    const ids = B.forces.map((f) => f.id);
    expect(seen.filter((x) => x.forces.length).map((x) => [x.owner, x.forces.map((i) => ids[i])])).toEqual([
      ['ru', ['b-ru-308']],
      ['ge', ['b-ge-engineers', 'b-ge-stahler', 'b-ge-tienham']],
      ['ru', ['b-ru-295']],
    ]);
    const where = (id: string, hexes: string[]) => {
      const fi = ids.indexOf(id);
      const allowed = new Set(hexes.flatMap((h) => buildingHexesOf('1', `1${h}`)));
      for (const p of Object.values(s.pieces)) if (p.tags['force'] === fi && p.loc.kind === 'hex') expect(allowed.has(p.loc.hex), `${id} ${p.loc.hex}`).toBe(true);
    };
    where('b-ru-308', ['X3']);
    where('b-ru-295', ['P8', 'P5', 'Q4', 'R1']);
    where('b-ge-engineers', ['AA4', 'CC3', 'Y8']);
    where('b-ge-stahler', ['U3', 'T4', 'R7', 'T7']);
    where('b-ge-tienham', ['Y8', 'CC7', 'AA4']);
    // SSR 2: the Russians set up in X3 are Fanatic there.
    const inX3 = Object.values(s.pieces).filter((p) => p.side === 'ru' && p.loc.kind === 'hex' && B_X3_HEXES.includes(p.loc.hex) && /^ru\.\d{3}$/.test(p.defId));
    expect(inX3.length).toBeGreaterThan(0);
    for (const p of inX3) expect(p.tags[FANATIC_HERE]).toBe(true);
  });

  it('SSR 3: building X3 is a Factory, its neighbours not', () => {
    const { engine, state } = newGame(B, 'b-factory');
    const env = engine.env(state);
    for (const h of B_X3_HEXES) expect(isFactoryHex(env, h), h).toBe(true);
    expect(isFactoryHex(env, '1AA4')).toBe(false);
    expect(B.ssr.map((r) => r.module)).toEqual(['weather-rule', 'fanatic', 'factory']);
  });

  it('VC: six hexes of X3 in undisputed control (a Melee hex nobody’s); the only unbroken units in it; else a draw', () => {
    // Control of every hex of X3 is given: at the start the Russians Control their setup area (A26.11).
    const split = (ru: number) => ({ hexes: Object.fromEntries(B_X3_HEXES.map((h, i) => [h, i < ru ? 'ru' : 'ge'])) });
    expect(evaluateVictory(at(B, []).env)).toBe('ru');
    expect(evaluateVictory(at(B, [], split(6)).env)).toBe('ru');
    expect(evaluateVictory(at(B, [], split(6), [B_X3_HEXES[0]!]).env)).toBeNull();
    expect(evaluateVictory(at(B, [], split(3)).env)).toBe('ge');
    expect(evaluateVictory(at(B, [], split(4)).env)).toBeNull();
    const ru = { id: 'r1', def: 'ru.447', side: 'ru', hex: '1X3' };
    expect(evaluateVictory(at(B, [ru], split(4)).env)).toBe('ru');
    expect(evaluateVictory(at(B, [ru, { id: 'g1', def: 'ge.838', side: 'ge', hex: '1Y5' }], split(4)).env)).toBeNull();
    // A broken unit alone in the building wins nothing.
    expect(evaluateVictory(at(B, [{ ...ru, tags: { broken: true } }], split(4)).env)).toBeNull();
  });

  it('balance: Sewer Movement for the Russians; a Hero with any German group', () => {
    expect(applyBalance(B, ['ru']).ssr.find((r) => r.module === 'sewers')?.params).toEqual({ sides: ['ru'] });
    const hero = applyBalance(B, ['ge']);
    const added = hero.forces[hero.forces.length - 1]!;
    expect(added.units).toEqual([{ def: 'ge.hero', count: 1 }]);
    expect(() => staticsFor(hero)).not.toThrow();
  });
});
