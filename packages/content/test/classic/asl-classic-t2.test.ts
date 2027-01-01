import { describe, expect, it } from 'vitest';
import { evaluateVictory } from '@asl/rules';
import { applyBalance, newGame, scenarioById, staticsFor } from '../../src';
import { T2_GE_EXITS, T2_RU_EXITS } from '../../src/scenarios/classic/asl-classic-t2';
import { at } from './helpers';

/*
 * ASL Scenario T2, The Puma Prowls: board 22 north of board 4; five T-70s and a 10-2 Armor Leader (ASLRB D3.4) enter at
 * 22GG1 having already spent 7 MP (SSR 2), four PSW 234/2 and a 9-1 at 4A10; one VP per enemy AFV eliminated, Immobilized or
 * Abandoned and two per own AFV exited with a functioning MA through the side's exit hexes, the Germans winning only on more.
 */
const T2 = scenarioById('asl-classic-t2')!;
const exited = (side: string, unit: string, from: string) => ({ unit, side, vp: 0, from, turn: 3, attacker: side, ma: true });

describe('asl-classic-t2 The Puma Prowls', () => {
  it('lays board 22 above board 4; the entry hexes are opposite corners and the exits the A6 and GG6 half hexes', () => {
    const map = staticsFor(T2).map;
    expect(map.edge('E')).toContain('22GG1');
    expect(map.edge('W')).toContain('4A10');
    expect(T2_RU_EXITS.every((h) => map.edge('W').includes(h))).toBe(true);
    expect(T2_GE_EXITS.every((h) => map.edge('E').includes(h))).toBe(true);
    expect([T2.turns, T2.firstSide, T2.month, T2.ec]).toEqual([6, 'ru', 6, 'moderate']);
    expect(T2.sides.map((s) => s.san)).toEqual([0, 0]);
  });

  it('OB: 5 T-70 with a 10-2 Armor Leader at 22GG1 with 7 MP spent; 4 PSW 234/2 with a 9-1 at 4A10', () => {
    const [ru, ge] = T2.forces;
    expect(ru).toMatchObject({ units: [{ def: 'ru.T70', count: 5 }], armorLeaders: ['ru.al102'], setup: { kind: 'enter', turn: 1, hexes: ['22GG1'], mpSpent: 7 } });
    expect(ge).toMatchObject({ units: [{ def: 'ge.psw2342', count: 4 }], armorLeaders: ['ge.al91'], setup: { kind: 'enter', turn: 1, hexes: ['4A10'] } });
    expect(ge!.setup).not.toHaveProperty('mpSpent');
    const { state } = newGame(T2, 't2-mp');
    const t70 = Object.values(state.pieces).find((p) => p.defId === 'ru.T70')!;
    expect(t70.tags['entryMfSpent']).toBe(7);
  });

  it('the Recon Elements of the 30th Guards Tank Corps are Elite (ASLRB C8.2)', () => {
    expect(T2.ssr.find((r) => r.module === 'elite-formation')!.params).toMatchObject({ side: 'ru', defs: ['ru.T70'] });
  });

  it('VC: one VP a kill and two an exit; the Germans win only on more VP', () => {
    // A German exit (2) against nothing: German win.
    const geExit = at(T2, [{ id: 'g1', def: 'ge.psw2342', side: 'ge', hex: 'exited' }], {}, [], { 'sk1.exited': [exited('ge', 'g1', '4GG6')] });
    expect(evaluateVictory(geExit.env)).toBe('ge');
    // A Russian exit (2) and a German exit (2): a tie, the Russians' win.
    const tie = at(T2, [{ id: 'g1', def: 'ge.psw2342', side: 'ge', hex: 'exited' }, { id: 'r1', def: 'ru.T70', side: 'ru', hex: 'exited' }], {}, [], {
      'sk1.exited': [exited('ge', 'g1', '4GG6'), exited('ru', 'r1', '22A6')],
    });
    expect(evaluateVictory(tie.env)).toBe('ru');
    // An exit through a hex that is not the side's own scores nothing.
    const wrong = at(T2, [{ id: 'g1', def: 'ge.psw2342', side: 'ge', hex: 'exited' }], {}, [], { 'sk1.exited': [exited('ge', 'g1', '4GG5')] });
    expect(evaluateVictory(wrong.env)).toBe('ru');
  });

  it('balance: an 8-1 Armor Leader for the Russians; the German 9-1 becomes a 10-2', () => {
    expect(applyBalance(T2, ['ru']).forces[0]!.armorLeaders).toEqual(['ru.al102', 'ru.al81']);
    expect(applyBalance(T2, ['ge']).forces[1]!.armorLeaders).toEqual(['ge.al102']);
    expect(T2.forces[1]!.armorLeaders).toEqual(['ge.al91']);
    for (const side of ['ru', 'ge']) expect(() => newGame(applyBalance(T2, [side]), 'b')).not.toThrow();
  });
});
