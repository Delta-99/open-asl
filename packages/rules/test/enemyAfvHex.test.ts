import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { moveState } from '../src/sk1/movement';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules } from '../src/sk3';
import { T3 } from '../src/sk3/status';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from './fixtures';

/*
 * SK4 3.3.2 (ASLRB D2.6): a vehicle "cannot voluntarily stop or end its MPh in Motion in an enemy AFV's hex unless it is, at
 * the moment of entry and position of entry into that hex, capable of destroying or shocking the AFV with an original TK
 * ... DR of 5 while using a non-depletable ammo type". The German armored car's 20L has an AP TK# of 11 in the hex (fixture
 * table). The T-34 in yM5 faces north (VCA and TCA 0): from the front (AF 11) a DR of 5 does nothing; from the rear (AF 6)
 * the Final TK# is 12 − 6 = 6, and a DR of 5 destroys it.
 */

const extra = [...sk2CoreModules, ...sk3CoreModules];
const t34: PieceSpec = { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } };
const psw = (hex: string, vca: number): PieceSpec => ({ id: 'psw', def: 'ge.psw2341', side: 'ge', hex, tags: { vca, ca: vca } });
const game = (pieces: PieceSpec[]) => makeEngine({ pieces, scenario: { ...RU_VS_GE, firstSide: 'ge' }, extra, startPhase: 'MPh', dice: [6, 6, 6, 6, 6, 6, 6, 6] });
const passDff = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' } as never).state;
  return s;
};
const play = (engine: Engine, state: GameState, ...actions: (Omit<Action, 'decisionId' | 'side'> & { side?: string })[]) => {
  let s = state;
  for (const a of actions) s = passDff(engine, act(engine, s, a).state);
  return s;
};
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => engine.validate(s, { ...a, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never);
const offered = (engine: Engine, s: GameState, type: string) => engine.legalActions(s, 'ge').some((a) => a.type === type);
const left = (engine: Engine, s: GameState) => {
  const ms = moveState(engine.env(s))!;
  return ms.allowance['psw']! - ms.spent['psw']!;
};

describe('stopping in an enemy AFV\'s hex (SK4 3.3.2; ASLRB D2.6)', () => {
  it('entered from the T-34\'s front, the armored car may not stop there: refused with the reason, and not offered', () => {
    const { engine, state } = game([t34, psw('yM3', 3)]);
    const s = play(engine, state, { type: 'vmove.start', vehicle: 'psw' }, { type: 'move.step', to: 'yM4' }, { type: 'move.step', to: 'yM5' });
    expect(s.pieces['psw']!.loc).toEqual({ kind: 'hex', hex: 'yM5' });
    expect(left(engine, s)).toBeGreaterThan(1);
    expect(check(engine, s, { type: 'vmove.stop' })).toMatch(/enemy AFV's hex/);
    expect(offered(engine, s, 'vmove.stop')).toBe(false);
    // It may drive on, out of the hex.
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.step')).toBe(true);
  });

  it('entered from its rear, where a DR of 5 destroys it, it may stop there', () => {
    const { engine, state } = game([t34, psw('yM7', 0)]);
    const s = play(engine, state, { type: 'vmove.start', vehicle: 'psw' }, { type: 'move.step', to: 'yM6' }, { type: 'move.step', to: 'yM5' });
    expect(s.pieces['psw']!.loc).toEqual({ kind: 'hex', hex: 'yM5' });
    expect(check(engine, s, { type: 'vmove.stop' })).toBeNull();
    expect(offered(engine, s, 'vmove.stop')).toBe(true);
  });

  it('with all its MP spent on entering, it ends its MPh in Motion there all the same, and play goes on into the next Player Turn', () => {
    const { engine, state } = game([t34, psw('yM3', 3)]);
    let s = play(engine, state, { type: 'vmove.start', vehicle: 'psw' }, { type: 'move.step', to: 'yM4' });
    s = play(engine, s, { type: 'move.step', to: 'yM5', declared: left(engine, s) });
    expect(left(engine, s)).toBe(0);
    expect(check(engine, s, { type: 'vmove.end' })).toBeNull();
    s = play(engine, s, { type: 'vmove.end' });
    expect(s.pieces['psw']!.tags[T3.motion]).toBe(true);
    for (let i = 0; i < 80 && !(s.attacker === 'ge' && s.phase === 'MPh' && s.turn > state.turn); i++) {
      const d = engine.currentDecision(s)!;
      s = act(engine, s, { type: d.kind === 'firstFire' ? 'defPass' : 'endPhase', side: d.owner } as never).state;
    }
    expect([s.attacker, s.phase]).toEqual(['ge', 'MPh']);
    // Still in Motion beside the T-34 as its next MPh begins, it may carry on.
    expect(s.pieces['psw']!.loc).toEqual({ kind: 'hex', hex: 'yM5' });
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'psw')).toBe(true);
  });
});
