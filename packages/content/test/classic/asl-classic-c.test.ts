import { describe, expect, it } from 'vitest';
import { delayedEntry, victoryResult } from '@asl/rules';
import { applyBalance, newGame, optionOn, optionalRulesOf, scenarioById } from '../../src';
import { A_GERMAN_BUILDINGS } from '../../src/scenarios/classic/asl-classic-a';
import { B_X3_HEXES } from '../../src/scenarios/classic/asl-classic-b';
import { at, obTotals, setUp } from './helpers';

/*
 * ASL Scenario C, The Streets of Stalingrad: A and B on the whole of board 1, A's forces set up before B's (SSR 2), armor
 * entering on Turns 2 and 3 (the German armor may come a Game Turn late on the south or east edge, SSR 5), each scenario's
 * Victory Conditions judged as a part of its own, and the agreed draw rule of SSR 6 off unless the players turn it on.
 */
const A = scenarioById('asl-classic-a')!;
const B = scenarioById('asl-classic-b')!;
const C = scenarioById('asl-classic-c')!;

describe('asl-classic-c The Streets of Stalingrad', () => {
  it('is the whole of board 1, 7 turns, the first side rolled', () => {
    expect(C.boards).toEqual([{ board: '1', position: '0,0' }]);
    expect([C.turns, C.firstSideRoll]).toEqual([7, true]);
  });

  it('fields the exact orders of battle of A and B, and the armor', () => {
    for (const side of ['ge', 'ru']) {
      const sum: Record<string, number> = { ...obTotals(A, side) };
      for (const [k, n] of Object.entries(obTotals(B, side))) sum[k] = (sum[k] ?? 0) + n;
      if (side === 'ru') Object.assign(sum, { 'ru.T34M43': 1, 'ru.T34M41': 3 });
      else Object.assign(sum, { 'ge.stgiiig': 3, 'ge.stgiiib': 2 });
      expect(obTotals(C, side)).toEqual(sum);
    }
    const ru = C.forces.find((f) => f.id === 'c-ru-armor')!.setup;
    expect(ru).toMatchObject({ kind: 'enter', turn: 2, hexes: ['1I1'] });
    const ge = C.forces.find((f) => f.id === 'c-ge-armor')!.setup;
    expect(ge).toMatchObject({ kind: 'enter', turn: 3, hexes: ['1Y10', '1GG5', '1GG6'], delayEntry: { turns: 1, edges: ['S', 'E'] } });
  });

  it('SSR 2: A’s Germans, A’s Russians, then B’s 308th, Germans and 295th, each in its own area', () => {
    const { engine, state } = newGame(C, 'c-setup');
    const seen: { owner: string; forces: number[] }[] = [];
    const s = setUp(engine, state, seen);
    const ids = C.forces.map((f) => f.id!);
    const steps = seen.filter((x) => x.forces.length).map((x) => [x.owner, x.forces.map((i) => ids[i]!)]);
    expect(steps.slice(0, 5)).toEqual([
      ['ge', ['a-ge-f5', 'a-ge-k5', 'a-ge-i7', 'a-ge-m7', 'a-ge-m9']],
      ['ru', ['a-ru-n4', 'a-ru-j2', 'a-ru-m2', 'a-ru-n2', 'a-ru-guards']],
      ['ru', ['b-ru-308']],
      ['ge', ['b-ge-engineers', 'b-ge-stahler', 'b-ge-tienham']],
      ['ru', ['b-ru-295']],
    ]);
    // The German armor waits offboard, able to come a Game Turn late.
    const stug = Object.values(s.pieces).find((p) => p.defId === 'ge.stgiiib')!;
    expect(stug.loc.kind).toBe('offboard');
    expect(delayedEntry(engine.env(s), stug)).not.toBeNull();
  });

  it('VC: A and B judged apart; one won and one drawn wins, one each is a draw, both a decisive victory', () => {
    // As every game starts: the optional SSR 6 not agreed.
    const C0 = applyBalance(C, []);
    // A: the Russians take two German buildings; B: neither side holds six hexes of X3 nor is alone in it.
    const aWon = { buildings: { [A_GERMAN_BUILDINGS[0]!]: 'ru', [A_GERMAN_BUILDINGS[1]!]: 'ru' } };
    const bDrawn = Object.fromEntries(B_X3_HEXES.map((h, i) => [h, i < 4 ? 'ru' : 'ge']));
    const bRu = Object.fromEntries(B_X3_HEXES.map((h) => [h, 'ru']));
    const bGe = Object.fromEntries(B_X3_HEXES.map((h) => [h, 'ge']));
    expect(victoryResult(at(C0, [], { ...aWon, hexes: bDrawn }).env)).toMatchObject({ winner: 'ru' });
    expect(victoryResult(at(C0, [], { ...aWon, hexes: bGe }).env)).toMatchObject({ winner: null });
    expect(victoryResult(at(C0, [], { ...aWon, hexes: bRu }).env)).toMatchObject({ winner: 'ru', decisive: true });
    // A not met is a German win of A.
    expect(victoryResult(at(C0, [], { hexes: bDrawn }).env)).toMatchObject({ winner: 'ge' });
    expect(victoryResult(at(C0, [], { hexes: bGe }).env)).toMatchObject({ winner: 'ge', decisive: true });
  });

  it('SSR 6: the agreed draw rule is optional and off; agreed, a draw is a German win unless the Russians have 3:1 in squads', () => {
    expect(optionalRulesOf(C).map((o) => o.id)).toEqual(['draw-break']);
    const aWon = { buildings: { [A_GERMAN_BUILDINGS[0]!]: 'ru', [A_GERMAN_BUILDINGS[1]!]: 'ru' } };
    const draw = { ...aWon, hexes: Object.fromEntries(B_X3_HEXES.map((h) => [h, 'ge'])) };
    expect(victoryResult(at(applyBalance(C, []), [], draw).env).winner).toBeNull();
    const agreed = applyBalance(C, [optionOn('draw-break')]);
    expect(victoryResult(at(agreed, [], draw).env).winner).toBe('ge');
    const squads = [1, 2, 3].map((i) => ({ id: `r${i}`, def: 'ru.447', side: 'ru', hex: '1F3' }));
    // A leader and half-squads are no squads: 3 squads to one.
    expect(victoryResult(at(agreed, [...squads, { id: 'g1', def: 'ge.467', side: 'ge', hex: '1AA4' }], draw).env).winner).toBeNull();
  });

  it('balance: as A and B, the Hero going with any German group of either', () => {
    const hero = applyBalance(C, ['ge']);
    expect(hero.forces[hero.forces.length - 1]!.units).toEqual([{ def: 'ge.hero', count: 1 }]);
    expect(C.balance![1]!.changes[0]).toMatchObject({ forces: ['a-ge-f5', 'a-ge-k5', 'a-ge-i7', 'a-ge-m7', 'a-ge-m9', 'b-ge-engineers', 'b-ge-stahler', 'b-ge-tienham'] });
    expect(applyBalance(C, ['ru']).ssr.some((r) => r.module === 'sewers')).toBe(true);
  });
});
