import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { moveState } from '../src';
import { act, makeEngine, RU_VS_GE } from './fixtures';

const pass = (engine: Engine, state: GameState) => {
  while (engine.currentDecision(state)?.kind === 'firstFire') state = act(engine, state, { type: 'defPass' }).state;
  return state;
};
/** Two squads with a 5 PP mortar each (4 MF - 2 PP over their IPC) and a leader: +2 MF each, and his one IPC for one of them. */
const start = () => {
  const { engine, state } = makeEngine({ board: 'z', terrain: {}, scenario: RU_VS_GE, startPhase: 'MPh', pieces: [
    { id: 'a', def: 'ru.447', side: 'ru', hex: 'zI4' },
    { id: 'am', def: 'am.MTR', side: 'ru', heldBy: 'a' },
    { id: 'b', def: 'ru.447', side: 'ru', hex: 'zI4' },
    { id: 'bm', def: 'am.MTR', side: 'ru', heldBy: 'b' },
    { id: 'l', def: 'ru.L81', side: 'ru', hex: 'zI4' },
    { id: 'g', def: 'ge.467', side: 'ge', hex: 'zZ5' },
  ] });
  return { engine, s: act(engine, state, { type: 'move.start', units: ['a', 'b', 'l'] }).state };
};
const step = (engine: Engine, s: GameState, to: string) => pass(engine, act(engine, s, { type: 'move.step', to }).state);
const at = (engine: Engine, s: GameState) => moveState(engine.env(s))!;

describe("a leader's IPC goes to the one MMC that moves on with him (SK1 4.0)", () => {
  it('counts for either squad when the stack parts, whichever goes on', () => {
    for (const [stays, goes] of [['a', 'b'], ['b', 'a']] as const)
      for (const type of ['move.stopUnits', 'move.split']) {
        const { engine, s: s0 } = start();
        expect(at(engine, s0).allowance).toEqual({ a: 5, b: 4, l: 6 });
        let s = step(engine, step(engine, step(engine, s0, 'zJ4'), 'zK4'), 'zL3');
        s = act(engine, s, { type, units: [stays] }).state;
        expect(at(engine, s)).toMatchObject({ units: [goes, 'l'], allowance: { [goes]: 5 } });
        s = step(engine, step(engine, s, 'zM4'), 'zN3');
        expect(s.pieces[goes]!.loc).toMatchObject({ hex: 'zN3' });
      }
  });

  it('is spent once the squad left behind has used the MF it gave', () => {
    const { engine, s: s0 } = start();
    // 'b' stops after four MF; 'a' uses its fifth, which his IPC gave it, then stops: nobody else gets it.
    let s = act(engine, s0, { type: 'move.split', units: ['b'] }).state;
    expect(at(engine, s)).toMatchObject({ units: ['a', 'l'], allowance: { a: 5 } });
    for (const h of ['zJ4', 'zK4', 'zL3', 'zM4', 'zN3']) s = step(engine, s, h);
    s = pass(engine, act(engine, s, { type: 'move.end' }).state);
    expect(at(engine, s)).toMatchObject({ units: ['b'], allowance: { b: 2 } });
  });
});
