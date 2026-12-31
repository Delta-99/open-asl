import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule } from '@asl/rules';
import { act, makeEngine } from '../../../packages/rules/test/fixtures';
import { passengerRecoverEntries } from '../src/game/prcFireUi';

/*
 * The MPh Recovery by a Passenger on its vehicle's wheel (ASLRB D6.31, A4.44, D6.5): a German SPW 251/1 (16 MP) in uQ5 with a
 * squad aboard and a LMG lying in it. Offered while the squad has a MF left of four during the halftrack's move; greyed with
 * the reason once the halftrack has used more than 3/4 of its MP.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCENARIO = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };

const bed = () =>
  makeEngine({
    board: 'u',
    scenario: SCENARIO as never,
    modules: ASL,
    startPhase: 'MPh',
    seed: 'pr',
    pieces: [
      { id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'uQ5' },
      { id: 'p', def: 'ge.467', side: 'ge', aboard: 'ht' },
      { id: 'lmg', def: 'ge.LMG', side: 'ge', aboard: 'ht' },
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9' },
    ],
  });
const step = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  let t = act(engine, s, a as never).state;
  for (let i = 0; i < 6 && engine.currentDecision(t)?.owner === 'ru'; i++) t = act(engine, t, { type: 'defPass' }).state;
  return t;
};

describe('D6.31: a Passenger\'s Recovery on the wheel', () => {
  it('is offered during the vehicle\'s move while the Passenger has a MF left, then greyed with the reason', () => {
    const { engine, state } = bed();
    // Before the halftrack is taken up: greyed, saying why (its Passengers' MF are spent during its move, D6.5).
    const [first] = passengerRecoverEntries(engine.env(state), state.pieces['ht']!);
    expect(first).toMatchObject({ disabled: true, hint: expect.stringMatching(/Take the vehicle up/) });
    let s = step(engine, state, { type: 'vmove.begin', vehicle: 'ht' });
    for (let i = 0; i < 12; i++) s = step(engine, s, { type: 'vmove.delay' });
    const [open] = passengerRecoverEntries(engine.env(s), s.pieces['ht']!);
    expect(open).toMatchObject({ action: { type: 'passenger.recover', unit: 'p', sw: 'lmg' } });
    expect(open!.disabled).toBeUndefined();
    s = step(engine, s, { type: 'vmove.delay' });
    const [shut] = passengerRecoverEntries(engine.env(s), s.pieces['ht']!);
    expect(shut).toMatchObject({ disabled: true, hint: expect.stringMatching(/No MF left/) });
  });
});
