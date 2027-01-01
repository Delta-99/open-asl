import { describe, expect, it } from 'vitest';
import type { Action, GameState } from '@asl/engine';
import { evaluateVictory, isLax, isStealthy, moveState } from '@asl/rules';
import { applyBalance, newGame, scenarioById, staticsFor } from '../../src';
import { T5_HILLS, T5_STONE_BUILDINGS, T5_US_SETUP } from '../../src/scenarios/classic/asl-classic-t5';
import { at, obTotals, setUp, until } from './helpers';

/*
 * ASL Scenario T5, The Pouppeville Exit: board 3 north of board 5, both turned; the Germans in the hexes the card names, the
 * Americans on/adjacent to 5CC8, 5BB8 and 3BB6. Hills 534 and 547 are ground-level Marsh and the building in 3I10 does not
 * exist (ASLRB B16); the two 37L AA Guns may not move (C10.26); the Americans are Stealthy and the Germans Lax (A11.17, A11.18).
 * The Americans win at the end of any Player Turn holding two of the three multi-hex stone buildings of board 3, provided
 * neither AA Gun is functioning and possessed by a Good Order crew.
 */
const T5 = scenarioById('asl-classic-t5')!;

describe('asl-classic-t5 The Pouppeville Exit', () => {
  it('turns boards 5 and 3 (board 3 north on the card); the Americans move first, 8 turns', () => {
    const map = staticsFor(T5).map;
    expect(map.edge('N').some((h) => h.startsWith('3'))).toBe(true);
    expect(map.edge('S').some((h) => h.startsWith('5'))).toBe(true);
    expect([T5.turns, T5.firstSide, T5.ec, T5.month]).toEqual([8, 'am', 'moist', 6]);
    expect(T5.sides.map((s) => [s.side, s.elr, s.san, !!s.setupFirst])).toEqual([['ge', 2, 2, true], ['am', 5, 2, false]]);
  });

  it('sets the Germans up in the card’s hexes, the 4-4-7, 9-1 and MMG of 3M2 on its 2nd Level', () => {
    const { engine, state } = newGame(T5, 't5-setup');
    const s: GameState = setUp(engine, state);
    const where = (def: string) => Object.values(s.pieces).filter((p) => p.defId === def && p.loc.kind === 'hex').map((p) => (p.loc as { hex: string; level?: number }).hex).sort();
    expect(where('ge.228c')).toEqual(['3N7', '3U2']);
    expect(where('ge.kfz12')).toEqual(['3M3']);
    expect(where('ge.436')).toEqual(['3R3', '3R5', '3R6', '3S3']);
    expect(where('ge.L61')).toEqual(['3R3']);
    const m2 = Object.values(s.pieces).find((p) => p.defId === 'ge.L91')!;
    expect(m2.loc).toMatchObject({ kind: 'hex', hex: '3M2', level: 2 });
    expect(T5_US_SETUP).toEqual(expect.arrayContaining(['5CC8', '5BB8', '3BB6', '5CC9', '3BB5']));
    expect(T5_US_SETUP).not.toContain('5Z8');
    expect(obTotals(T5, 'am')).toEqual({ 'am.747': 6, 'am.L102': 1, 'am.L91': 1, 'am.L80': 1, 'am.MMG': 1, 'am.BAZ44': 1, 'am.DC': 1 });
  });

  it('SSR 2: hills 534 and 547 are ground-level Marsh, the other hills of board 3 stand, and 3I10 is no building', () => {
    const t = staticsFor(T5).map;
    for (const h of [...T5_HILLS, '3E3', '3G1', '3J7', '3L6', '3I10']) expect([h, t.hex(h)?.terrain, t.hex(h)?.elevation ?? 0]).toEqual([h, 'marsh', 0]);
    expect(t.hex('3I10')?.buildingId).toBeUndefined();
    // Hills 522 (W6) and 498 (DD2) keep their levels.
    expect(t.hex('3W6')?.elevation).toBeGreaterThan(0);
    expect(t.hex('3DD2')?.elevation).toBeGreaterThan(0);
    expect(T5.ssr.some((r) => r.module === 'kindling-na')).toBe(true);
  });

  it('SSR 2 takes the 3D3-C4 cliff with hill 547: both hexes are at ground level, so the hexside is no cliff (B11.1)', () => {
    const t = staticsFor(T5).map;
    expect([t.hex('3C4')?.elevation ?? 0, t.hex('3D3')?.elevation ?? 0]).toEqual([0, 0]);
    expect(t.cliffSides!()).toEqual([]);
    expect((t.hexside?.('3C4', '3D3') ?? []).some((s) => s.kind === 'cliff')).toBe(false);
    // No B11.21 Blind Hex at the old cliff's foot for a viewer across it.
    for (const from of ['3E3', '3E4', '3F3']) {
      const r = t.losAt!({ hex: from, height: 0 }, { hex: '3C4', height: 0 });
      expect([from, r.obstacle?.terrain === 'cliff' || !!r.obstacle?.blind]).toEqual([from, false]);
    }
  });

  it('SSR 2: a squad in 3C4 steps across the old cliff into the Marsh of 3D3 for its whole MF (B16.4), and plays on', () => {
    const { engine, state } = newGame(T5, 't5-cliff');
    let s = until(engine, setUp(engine, state), (x) => x.phase === 'MPh' && x.attacker === 'am');
    const sq = Object.values(s.pieces).find((p) => p.defId === 'am.747' && p.loc.kind === 'hex')!.id;
    s = { ...s, pieces: { ...s.pieces, [sq]: { ...s.pieces[sq]!, loc: { kind: 'hex', hex: '3C4' } } } };
    const act = (a: Record<string, unknown>) => {
      const d = engine.currentDecision(s)!;
      const full = { side: 'am', decisionId: d.id, ...a } as Action;
      expect(engine.validate(s, full), JSON.stringify(a)).toBeNull();
      s = engine.submit(s, full).state;
    };
    act({ type: 'move.start', units: [sq] });
    act({ type: 'move.step', to: '3D3' });
    // Any window the step opens (Defensive First Fire, a stack's "?") is passed.
    for (let d = engine.currentDecision(s); d && !moveState(engine.env(s))?.hex?.startsWith('3D3') && d.kind !== 'phase'; d = engine.currentDecision(s)) {
      const legal = engine.legalActions(s, d.owner);
      s = engine.submit(s, { ...(legal.find((a) => /pass|decline|no/i.test(a.type)) ?? legal[0]!), side: d.owner, decisionId: d.id } as Action).state;
    }
    const ms = moveState(engine.env(s));
    expect([ms?.hex, ms?.spent[sq]]).toEqual(['3D3', ms?.allowance[sq]]);
    // Into the Germans' Player Turn: the squad stands in the Marsh at ground level.
    s = until(engine, s, (x) => x.attacker === 'ge' && x.phase === 'MPh');
    expect([s.attacker, (s.pieces[sq]!.loc as { hex: string; level?: number }).hex, (s.pieces[sq]!.loc as { level?: number }).level ?? 0]).toEqual(['ge', '3D3', 0]);
  });

  it('SSR 3 and 4: the AA Guns are NM; Americans Stealthy, Germans Lax', () => {
    const { engine, state } = newGame(T5, 't5-ssr');
    const env = engine.env(state);
    expect((env.statics as { counters: Record<string, { nm?: boolean }> }).counters['ge.AA37L8']!.nm).toBe(true);
    const us = Object.values(state.pieces).find((p) => p.defId === 'am.747')!;
    const ge = Object.values(state.pieces).find((p) => p.defId === 'ge.436')!;
    expect([isStealthy(env, us), isLax(env, us), isStealthy(env, ge), isLax(env, ge)]).toEqual([true, false, false, true]);
  });

  it('VC: two of the three stone buildings with both Guns silenced; a manned Gun or one building short is not enough', () => {
    expect(T5_STONE_BUILDINGS.sort()).toEqual(['3-B14', '3-B15', '3-B6']);
    const two = { buildings: { '3-B6': 'am', '3-B14': 'am' } };
    const gun = (crewed: boolean) => [
      { id: 'g', def: 'ge.AA37L8', side: 'ge', hex: '3U2' },
      ...(crewed ? [{ id: 'c', def: 'ge.228c', side: 'ge', hex: '3U2' }] : []),
    ];
    expect(evaluateVictory(at(T5, gun(false), two).env)).toBe('am');
    expect(evaluateVictory(at(T5, gun(false), { buildings: { '3-B6': 'am' } }).env)).toBe('ge');
    // The Gun possessed by its Good Order crew keeps the Americans from winning.
    const manned = at(T5, gun(true), two);
    const g = manned.state.pieces['g']!;
    const state = { ...manned.state, pieces: { ...manned.state.pieces, g: { ...g, loc: { kind: 'held' as const, by: 'c' } } } };
    expect(evaluateVictory(newGame(T5, 'x').engine.env(state))).toBe('ge');
  });

  it('the condition is judged at the end of each Player Turn: play runs into Turn 2 with no result', () => {
    const { engine, state } = newGame(T5, 't5-turn');
    const s = until(engine, setUp(engine, state), (x) => x.turn === 2 && x.phase === 'RPh');
    expect([s.turn, s.result]).toEqual([2, null]);
  });

  it('balance: each 4-3-6 becomes a 4-4-7; a Hero for the Americans', () => {
    const ge = obTotals(applyBalance(T5, ['ge']), 'ge');
    expect([ge['ge.436'] ?? 0, ge['ge.447']]).toEqual([0, 7]);
    expect(obTotals(applyBalance(T5, ['am']), 'am')['am.hero']).toBe(1);
    for (const side of ['ge', 'am']) expect(() => newGame(applyBalance(T5, [side]), 'b')).not.toThrow();
  });
});
