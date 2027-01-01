import { describe, expect, it } from 'vitest';
import type { GameState, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, moveState, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, RU_VS_GE } from '../fixtures';

/*
 * A berserk charge (A15.43, A15.431) in Bypass (A4.3). A4.32 bars only a *voluntary* end of the move in Bypass. A charging
 * unit "must use the remainder of its MPh to charge" by the shortest route: in Bypass with no route step it can pay for,
 * its move ends there involuntarily, as a stranded unit's does (A4.33). Before, the end was refused because an open hex
 * off the route was in reach, and the mover was left with no action but ending the whole phase.
 * Board u: woods S5, brush R5 and Q5 (2 MF, no Bypass), the rest open; the Russian goes from T4 round S5 to its R4 corner,
 * the German target in Q6 beyond the brush.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const O = { terrain: 'open' };
const terrain = { uT4: O, uS4: O, uR4: O, uQ4: O, uT5: O, uS5: { terrain: 'woods' }, uR5: { terrain: 'brush' }, uQ5: { terrain: 'brush' }, uQ6: O, uR6: O, uP5: O, uP6: O, uS6: O };
const game = () =>
  makeEngine({ board: 'u', terrain, scenario: { ...RU_VS_GE, turns: 3 }, modules: ASL, counters: { [CZ_DEF_ID]: CZ_DEF }, startPhase: 'MPh', seed: 'chargeBypass', pieces: [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uT4' }, { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uA1' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ6' }] });
type Eng = ReturnType<typeof game>['engine'];
const pass = (engine: Eng, x: GameState) => {
  let s = x;
  for (let d = engine.currentDecision(s); d && d.owner === 'ge'; d = engine.currentDecision(s)) s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
const check = (engine: Eng, s: GameState, a: Record<string, unknown>) => engine.validate(s, { side: 'ru', decisionId: engine.currentDecision(s)!.id, ...a } as never);

/** The Russian at S5's R4 corner in Bypass with one MF left; `charging`: berserk, charging the German in Q6. */
function atCorner(charging: boolean) {
  const { engine, state } = game();
  let s = act(engine, state, { type: 'move.start', units: ['r'] }).state;
  s = pass(engine, act(engine, s, { type: 'move.step', to: 'uS5', bypass: ['uS4'] }).state);
  s = pass(engine, act(engine, s, { type: 'move.step', to: 'uS5', bypass: ['uR4'] }).state);
  const ms = moveState(engine.env(s))!;
  expect(ms.bypass?.hex).toBe('uS5');
  // A15.431: eight MF, seven of them spent.
  const patched = charging ? { ...ms, allowance: { r: 8 }, spent: { r: 7 }, charge: { targets: ['uQ6'] } } : { ...ms, spent: { r: ms.allowance['r']! - 1 } };
  const pieces = charging ? { ...s.pieces, r: { ...s.pieces['r']!, tags: { ...s.pieces['r']!.tags, berserk: true, charging: true } } } : s.pieces;
  return { engine, s: { ...s, pieces, ext: { ...s.ext, 'sk1.move': patched } } as GameState };
}

describe('A berserk charge in Bypass (ASLRB A15.431, A4.32, A4.33)', () => {
  it('not charging, it may not end its move in Bypass while the open R4 is in reach (A4.32)', () => {
    const { engine, s } = atCorner(false);
    expect(check(engine, s, { type: 'move.end' })).toMatch(/A4\.32/);
    expect(check(engine, s, { type: 'move.step', to: 'uR4' })).toBeNull();
  });

  it('charging with no route step it can pay for, its move ends there: the end is legal and listed', () => {
    const { engine, s } = atCorner(true);
    expect(check(engine, s, { type: 'move.step', to: 'uR4' })).toBeTruthy();
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.step')).toBe(false);
    expect(check(engine, s, { type: 'move.end' })).toBeNull();
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.end')).toBe(true);
  });

  it('into the next Player Turn: the move ends in S5, the other Russian still moves, and the game goes on', () => {
    const { engine, s: s0 } = atCorner(true);
    let s = pass(engine, act(engine, s0, { type: 'move.end' }).state);
    expect(moveState(engine.env(s))).toBeFalsy();
    expect(s.pieces['r']!.loc).toMatchObject({ kind: 'hex', hex: 'uS5' });
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.start' && (a['units'] as string[]).includes('r2'))).toBe(true);
    for (let guard = 0; guard < 600 && !(s.turn === 2 && s.phase === 'MPh' && s.attacker === 'ru'); guard++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      const pick = ['rout.volBreakDone', 'cc.announced', 'defPass', 'move.end', 'endPhase'].map((t) => legal.find((a) => a.type === t)).find(Boolean) ?? legal[0]!;
      s = engine.submit(s, pick).state;
    }
    expect([s.turn, s.phase, s.attacker]).toEqual([2, 'MPh', 'ru']);
  });
});
