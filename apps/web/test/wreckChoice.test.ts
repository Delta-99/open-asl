import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { sk2CoreModules, sk3CoreModules } from '@asl/rules';
import { act, makeEngine, RU_VS_GE } from '../../../packages/rules/test/fixtures';
import { moveState } from '@asl/rules';
import { forcedWreck, wreckChoices } from '../src/game/wreckChoice';

const check = (engine: Engine, state: GameState) => (a: Omit<Action, 'side' | 'decisionId'>) =>
  engine.validate(state, { ...a, side: 'ru', decisionId: engine.currentDecision(state)!.id } as Action);
const here = (state: GameState, hex: string) =>
  Object.values(state.pieces).filter((p) => p.loc.kind === 'hex' && p.loc.hex === hex && p.side === 'ru');

describe('the wreck choice for two friendly AFV in one hex (SK4 3.3.2: the owner flips one of them)', () => {
  it('a T-34 that moved in beside another may flip either, during its move or once it has ended', () => {
    // t34 in yM5 points at spine 0; whichever neighbour that is, t34b waits there.
    const { engine, state } = makeEngine({
      scenario: RU_VS_GE,
      extra: [...sk2CoreModules, ...sk3CoreModules],
      startPhase: 'MPh',
      pieces: [{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }],
    }) as { engine: Engine; state: GameState };
    let s = act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state;
    const ahead = (engine.legalActions(s, 'ru').find((a) => a.type === 'move.step') as { to: string } | undefined)!.to;
    // Put the second T-34 in the hex ahead, then drive in and stop.
    s = { ...s, pieces: { ...s.pieces, t34b: { ...s.pieces['t34']!, id: 't34b', tags: { vca: 0, ca: 0 }, loc: { kind: 'hex', hex: ahead } } } };
    s = act(engine, s, { type: 'move.step', to: ahead }).state;
    s = act(engine, s, { type: 'vmove.stop' }).state;
    expect(wreckChoices(here(s, ahead), check(engine, s)).sort()).toEqual(['t34', 't34b']);
    // Flip the one that was already there; the mover goes on.
    const r = act(engine, s, { type: 'vmove.wreck', vehicle: 't34b' }).state;
    expect(r.pieces['t34b']!.tags['wreck']).toBe(true);
    expect(wreckChoices(here(r, ahead), check(engine, r))).toEqual([]);
  });

  it('a vehicle alone in its hex is not offered the wreck', () => {
    const { engine, state } = makeEngine({
      scenario: RU_VS_GE,
      extra: [...sk2CoreModules, ...sk3CoreModules],
      startPhase: 'MPh',
      pieces: [{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }],
    }) as { engine: Engine; state: GameState };
    expect(wreckChoices(here(state, 'yM5'), check(engine, state))).toEqual([]);
  });
});

describe('the wreck asked for at once when two friendly AFV are left in one hex (SK4 3.3.2)', () => {
  const setup = (pieces: Parameters<typeof makeEngine>[0]['pieces']) =>
    makeEngine({ scenario: RU_VS_GE, extra: [...sk2CoreModules, ...sk3CoreModules], startPhase: 'MPh', pieces }) as { engine: Engine; state: GameState };
  const ask = (engine: Engine, state: GameState) => forcedWreck(engine.legalActions(state, 'ru'), state.pieces, !!moveState(engine.env(state)));

  it('two Immobilized T-34 in one hex: the owner must wreck one, and nothing else ends the phase', () => {
    const { engine, state } = setup([
      { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0, immob: true } },
      { id: 't34b', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0, immob: true } },
    ]);
    expect(ask(engine, state)).toEqual({ hex: 'yM5', choices: ['t34', 't34b'], canMoveOn: false });
    const r = act(engine, state, { type: 'vmove.wreck', vehicle: 't34' }).state;
    expect(ask(engine, r)).toBeNull();
  });

  it('one of them has not moved yet: it may move on instead, and the ask says so', () => {
    const { engine, state } = setup([
      { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0, immob: true } },
      { id: 't34b', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } },
    ]);
    expect(ask(engine, state)).toEqual({ hex: 'yM5', choices: ['t34', 't34b'], canMoveOn: true });
    // Once it starts it is a move under way that can go on: no ask while it drives.
    const s = act(engine, state, { type: 'vmove.start', vehicle: 't34b' }).state;
    expect(ask(engine, s)).toBeNull();
  });

  it('a T-34 that stops beside another with MP left is not asked: it may start again and move on', () => {
    const { engine, state } = setup([{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }]);
    let s = act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state;
    const ahead = (engine.legalActions(s, 'ru').find((a) => a.type === 'move.step') as { to: string } | undefined)!.to;
    s = { ...s, pieces: { ...s.pieces, t34b: { ...s.pieces['t34']!, id: 't34b', tags: { vca: 0, ca: 0 }, loc: { kind: 'hex', hex: ahead } } } };
    s = act(engine, s, { type: 'move.step', to: ahead }).state;
    s = act(engine, s, { type: 'vmove.stop' }).state;
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.wreck')).toBe(true);
    expect(ask(engine, s)).toBeNull();
  });

  it('a vehicle alone in its hex is never asked', () => {
    const { engine, state } = setup([{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0, immob: true } }]);
    expect(ask(engine, state)).toBeNull();
  });
});
