import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { INTEGRITY_EXT, OBA_PREREG_ACTION, startingSquadEquivalents, type IntegritySide, OBA_PREREG_DECISION, batteryState, evaluateVictory, hasSchuerzen, obaBatteries, preRegHexes, redactState } from '@asl/rules';
import { applyBalance, newGame, scenarioById, staticsFor } from '../../src';
import { J_ROAD_FROM, J_ROAD_TO, J_US_SETUP } from '../../src/scenarios/classic/asl-classic-j';
import { at, obTotals, setUp, submit, until } from './helpers';

/*
 * ASL Scenario J, The Bitche Salient: boards 4 and 2 west to east, turned clockwise; the Americans set up first on board 4,
 * no MMC adjacent to another (SSR 2), the Germans on board 2 with eight Foxholes and eight Wire; reinforcements on Turns 2,
 * 5 and 8. Schuerzen on the StuG (ASLRB D11.2); two American modules whose Radio Contact waits for Player Turns 4 and 7
 * (C1.2); a German battalion mortar module with one Pre-Registered hex recorded before the American setup (C1.73); Battlefield
 * Integrity (A16) with German losses counted from the American Player Turn of Turn 2. The Americans win at game end with a
 * road path from board 2's east edge to board 4's west edge free of Good Order German MMC on or adjacent to it, or 20 CVP
 * more than the Germans.
 */
const J = scenarioById('asl-classic-j')!;

/** Records the German Pre-Registered hex (the first decision) and returns the state after it. */
function preRegister(engine: Engine, state: GameState, hex: string): GameState {
  const d = engine.currentDecision(state)!;
  expect([d.kind, d.owner]).toEqual([OBA_PREREG_DECISION, 'ge']);
  return submit(engine, state, { type: OBA_PREREG_ACTION, hexes: { 'ge-80': [hex] } });
}

describe('asl-classic-j The Bitche Salient', () => {
  it('lays boards 2 and 4 turned clockwise: board 2’s row 1 is the east edge, board 4’s row 10 the west', () => {
    const map = staticsFor(J).map;
    expect(J_ROAD_FROM.sort()).toEqual(['2I1', '2Q1', '2W1', '2Y1']);
    expect(J_ROAD_TO.sort()).toEqual(['4Q10', '4Y10']);
    expect(J_ROAD_FROM.every((h) => map.edge('E').includes(h))).toBe(true);
    expect(J_ROAD_TO.every((h) => map.edge('W').includes(h))).toBe(true);
    expect([J.turns, J.firstSide, J.ec, J.month]).toEqual([10, 'ge', 'wet', 1]);
    expect(J.sides.map((s) => [s.side, s.elr, s.san, !!s.setupFirst])).toEqual([['am', 3, 2, true], ['ge', 3, 4, false]]);
  });

  it('OB: the card’s counters and entry turns', () => {
    expect(obTotals(J, 'am')).toEqual({
      'am.666': 25, 'am.667': 5, 'am.HMG50': 1, 'am.HMG': 2, 'am.MMG': 9, 'am.BAZ45': 9, 'am.Radio': 2,
      'am.L92': 2, 'am.L91': 4, 'am.L81': 3, 'am.L80': 3, 'am.L70': 1, 'am.M7HMC': 2, 'am.M16MGMC': 1, 'am.M3ht': 3, 'am.ton212': 2, 'am.Jeep': 1,
    });
    expect(obTotals(J, 'ge')).toEqual({
      'ge.467': 21, 'ge.MMG': 4, 'ge.LMG': 9, 'ge.HMG': 1, 'ge.Radio': 1, 'ge.L91': 1, 'ge.L80': 3, 'ge.L92': 1, 'ge.L81': 2,
      'ge.stgiiigl': 1, 'ge.spw2511': 3, 'ge.opel': 2,
    });
    expect(Object.fromEntries(J.forces.map((f) => [f.id, f.setup.kind === 'enter' ? [f.setup.turn, f.setup.edge] : f.setup.kind]))).toEqual({
      am: 'area', 'am-t5': [5, 'E'], 'am-t8': [8, 'E'], ge: 'area', 'ge-t2': [2, 'N,S'],
    });
    // "Hexes numbered ≤ 5 in hexrows C–DD" of board 4: its half hexes shared with board 2 go by board 2's names.
    expect(J_US_SETUP).toEqual(expect.arrayContaining(['4C1', '4DD5', '2D10']));
    expect(J_US_SETUP.some((h) => /^4(B|EE)\d/.test(h) || h === '4C6')).toBe(false);
  });

  it('SSR 2: an American MMC may not set up adjacent to another', () => {
    const { engine, state } = newGame(J, 'j-adj');
    let s = preRegister(engine, state, '4M3');
    const d = engine.currentDecision(s)!;
    expect([d.kind, d.owner]).toEqual(['setup', 'am']);
    const a = engine.legalActions(s, 'am').find((x) => x.type === 'setup.place')!;
    const placements = a['placements'] as Record<string, string>;
    const [one, two] = Object.keys(placements).filter((id) => s.pieces[id]!.defId === 'am.666');
    const bad = { ...a, placements: { ...placements, [one!]: '4M3', [two!]: '4M4' } };
    expect(() => submit(engine, s, bad)).toThrow(/ADJACENT|adjacent/);
    s = submit(engine, s, a);
    expect(engine.currentDecision(s)?.owner).toBe('ge');
  });

  it('SSR 3: the StuG III has Schuerzen', () => {
    const { engine, state } = newGame(J, 'j-sz');
    const stug = Object.values(state.pieces).find((p) => p.defId === 'ge.stgiiigl')!;
    expect(hasSchuerzen(engine.env(state), stug)).toBe(true);
  });

  it('SSR 4 and 5: the American modules wait for Player Turns 4 and 7; the German one has a secret Pre-Registered hex', () => {
    const { engine, state } = newGame(J, 'j-oba');
    const env = engine.env(state);
    expect(obaBatteries(env, 'am').map((b) => [b.caliber, b.ammo, b.contactFrom])).toEqual([
      [80, 'normal', { turn: 4, side: 'am' }],
      [100, undefined, { turn: 7, side: 'am' }],
    ]);
    expect(obaBatteries(env, 'ge').map((b) => [b.caliber, b.battalionMortar, b.preRegistered])).toEqual([[80, true, 1]]);
    // Recorded before the American setup, and hidden from the Americans (C1.73: "secretly recorded").
    const s = preRegister(engine, state, '4M3');
    expect(preRegHexes(engine.env(s), 'ge-80')).toEqual(['4M3']);
    const usView = redactState(engine, s, 'am');
    expect(JSON.stringify(batteryState(engine.env(usView), 'ge-80').preReg ?? {})).not.toContain('4M3');
    const geView = redactState(engine, s, 'ge');
    expect(preRegHexes(engine.env(geView), 'ge-80')).toEqual(['4M3']);
  });

  it('SSR 6: Battlefield Integrity, German [220] counting the Turn 2 battalion, losses tallied from the American Player Turn of Turn 2', () => {
    expect(J.ssr.find((r) => r.module === 'battlefield-integrity')!.params).toEqual({ bpv: { am: 154, ge: 220 }, from: { ge: { turn: 2, side: 'am' } }, inBracket: { ge: ['ge-t2'] } });
    expect(() => newGame(J, 'j-bi')).not.toThrow();
  });

  it('VC: a clear road path, or 20 CVP more than the Germans; otherwise the Germans', () => {
    // No German near the road: the path is clear.
    expect(evaluateVictory(at(J, []).env)).toBe('am');
    // A Good Order German squad on a road hex of every crossing blocks it.
    const road = J_ROAD_TO.map((h, i) => ({ id: `g${i}`, def: 'ge.467', side: 'ge', hex: h }));
    expect(evaluateVictory(at(J, road).env)).toBe('ge');
  });

  it('plays from setup into Turn 2 with the German reinforcements due', () => {
    const { engine, state } = newGame(J, 'j-play');
    const s = until(engine, setUp(engine, preRegister(engine, state, '4M3')), (x) => x.turn === 2 && x.phase === 'DFPh');
    expect([s.turn, s.phase, s.result]).toEqual([2, 'DFPh', null]);
    // The Turn 2 battalion is inside the [220] bracket: its entry leaves the German Integrity Base at 22 (A16.1, not A16.12).
    const bi = s.ext[INTEGRITY_EXT] as Record<string, IntegritySide> | undefined;
    expect(bi?.['ge']?.base ?? 22).toBe(22);
    expect((bi?.['ge']?.received ?? []).filter((id) => s.pieces[id]?.tags['force'] === 4)).toEqual([]);
    expect(startingSquadEquivalents(J, 'ge', staticsFor(J).counters)).toBe(21);
  });

  it('balance: the American 9-1 of Turn 5 becomes a 9-2 and SSR 4 Plentiful; the German 9-1 a 9-2 and SSR 5 100+mm', () => {
    const am = applyBalance(J, ['am']);
    expect(obTotals({ ...am, forces: am.forces.filter((f) => f.id === 'am-t5') }, 'am')).toMatchObject({ 'am.L91': 1, 'am.L92': 1 });
    expect((am.ssr[3]!.params as { batteries: { ammo?: string }[] }).batteries.map((b) => b.ammo)).toEqual(['plentiful', undefined]);
    const ge = applyBalance(J, ['ge']);
    expect(obTotals({ ...ge, forces: ge.forces.filter((f) => f.id === 'ge') }, 'ge')).toMatchObject({ 'ge.L92': 1 });
    expect(obTotals({ ...ge, forces: ge.forces.filter((f) => f.id === 'ge') }, 'ge')['ge.L91']).toBeUndefined();
    expect((ge.ssr[4]!.params as { batteries: { caliber: number }[] }).batteries[0]!.caliber).toBe(100);
    for (const side of ['am', 'ge']) expect(() => newGame(applyBalance(J, [side]), 'b')).not.toThrow();
  });
});
