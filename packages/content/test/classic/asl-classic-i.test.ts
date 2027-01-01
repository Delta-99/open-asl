import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { evaluateVictory, isDismantled } from '@asl/rules';
import { applyBalance, newGame, scenarioById, staticsFor } from '../../src';
import { I_DUE_EAST } from '../../src/scenarios/classic/asl-classic-i';
import { at, obTotals, until } from './helpers';

/*
 * ASL Scenario I, Buchholz Station: boards 4 (north) and 3, both turned; Simultaneous Set Up of every unit in the hex the card
 * names, so play begins at once. The American vehicles start in Motion facing due east (SSR 2) and the dm .50-cal HMG sits in
 * the Jeep as a Passenger (SSR 3, ASLRB A9.8, D6.4). Either side wins at once on 13 CVP; the Germans also on 9 Exit VP off the
 * south edge of board 3 through 3Q1 or 3Y1; any other result is an American victory.
 */
const I = scenarioById('asl-classic-i')!;

describe('asl-classic-i Buchholz Station', () => {
  it('turns boards 3 and 4: the card’s south edge of board 3 is its row 1; due east is the boards’ west', () => {
    const map = staticsFor(I).map;
    expect(map.edge('S')).toEqual(expect.arrayContaining(['3Q1', '3Y1']));
    expect(map.edge('N').some((h) => h.startsWith('4'))).toBe(true);
    // Hexspine 4 lies between the SW and NW hexsides: it points at the hex due west in the boards' frame (3P7 to 3N7).
    expect(I_DUE_EAST).toBe(4);
    expect([I.turns, I.firstSide, I.simultaneousSetup, I.defaultWinner]).toEqual([10, 'ge', true, 'am']);
  });

  it('every unit sets up in its card hex: no setup decision, Turn 1 begins at once', () => {
    const { engine, state } = newGame(I, 'i-setup');
    expect(state.turn).toBe(1);
    expect(engine.currentDecision(state)?.kind).not.toBe('setup');
    const at3 = (def: string) => Object.values(state.pieces).filter((p) => p.defId === def).map((p) => (p.loc.kind === 'hex' ? p.loc.hex : p.loc.kind)).sort();
    expect(at3('ge.838')).toEqual(['4AA8', '4Z8', '4Z9']);
    expect(at3('am.346h')).toEqual(['3R5', '3R5', '3R5', '3R6']);
    expect(at3('am.L92')).toEqual(['3R6']);
    expect(obTotals(I, 'ge')).toMatchObject({ 'ge.467': 5, 'ge.447': 2, 'ge.838': 3, 'ge.247h': 2, 'ge.LMG': 8, 'ge.MMG': 1, 'ge.HMG': 1 });
    expect(obTotals(I, 'am')).toMatchObject({ 'am.666': 9, 'am.346h': 4, 'am.MMG': 3, 'am.BAZ44': 3, 'am.ton212': 2, 'am.Jeep': 1, 'am.M3ht': 1, 'am.HMG50': 1 });
  });

  it('SSR 2: the American vehicles start in Motion with their VCA due east', () => {
    const { state } = newGame(I, 'i-motion');
    for (const def of ['am.ton212', 'am.Jeep', 'am.M3ht'])
      for (const v of Object.values(state.pieces).filter((p) => p.defId === def)) expect([def, v.tags['motion'], v.tags['vca']]).toEqual([def, true, I_DUE_EAST]);
  });

  it('SSR 3: the dm .50-cal HMG starts aboard the Jeep, dismantled; play carries it into Turn 2', () => {
    const { engine, state } = newGame(I, 'i-jeep');
    const jeep = Object.values(state.pieces).find((p) => p.defId === 'am.Jeep')!;
    const hmg = Object.values(state.pieces).find((p) => p.defId === 'am.HMG50')!;
    expect(hmg.loc).toEqual({ kind: 'aboard', by: jeep.id });
    expect(isDismantled(hmg)).toBe(true);
    const s: GameState = until(engine, state, (x) => x.turn === 2 && x.phase === 'RPh');
    expect(s.turn).toBe(2);
    expect(s.pieces[hmg.id]!.loc.kind === 'aboard' || s.pieces[hmg.id]!.loc.kind === 'hex' || s.pieces[hmg.id]!.loc.kind === 'eliminated').toBe(true);
  });

  it('VC: 13 CVP wins either side at once; 9 Exit VP through 3Q1/3Y1 wins the Germans; otherwise the Americans', () => {
    expect(I.victory[0]).toMatchObject({ kind: 'eliminateCvp', side: 'am', cvp: 13, immediate: true });
    expect(I.victory[1]).toMatchObject({ kind: 'any', side: 'ge', immediate: true });
    const rows = (n: number, from: string) => Array.from({ length: n }, (_, i) => ({ unit: `g${i}`, side: 'ge', vp: 2, from, turn: 4, attacker: 'ge' }));
    const squads = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `g${i}`, def: 'ge.467', side: 'ge', hex: 'exited' }));
    expect(evaluateVictory(at(I, squads(5), {}, [], { 'sk1.exited': rows(5, '3Q1') }).env)).toBe('ge');
    expect(evaluateVictory(at(I, squads(4), {}, [], { 'sk1.exited': rows(4, '3Y1') }).env)).toBe('am');
    expect(evaluateVictory(at(I, []).env)).toBe('am');
  });

  it('Battlefield Integrity from the chart’s brackets: American [115], German [120]', () => {
    expect(I.ssr.find((r) => r.module === 'battlefield-integrity')!.params).toEqual({ bpv: { am: 115, ge: 120 } });
  });

  it('balance: the U.S. ELR to 4; the German ELR to 4', () => {
    expect(applyBalance(I, ['am']).sides.map((s) => s.elr)).toEqual([3, 4]);
    expect(applyBalance(I, ['ge']).sides.map((s) => s.elr)).toEqual([4, 3]);
    for (const side of ['am', 'ge']) expect(() => newGame(applyBalance(I, [side]), 'b')).not.toThrow();
  });
});
