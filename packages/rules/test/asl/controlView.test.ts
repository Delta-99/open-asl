import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { achieved, aslCoreModules, controlState, piecesModule, redactState, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine } from '../fixtures';

/** The DEFENDER lets every Defensive First Fire chance go. */
function passFirstFire(engine: Engine, s: GameState): GameState {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
}
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GE_FIRST = {
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
  ],
};
/** A two-hex stone building, K5 (zK5 and zK6), with a hidden Russian squad in zK6 and a German squad beside zK5. */
const bed = () =>
  makeEngine({
    board: 'z',
    scenario: GE_FIRST,
    modules: ASL,
    startPhase: 'MPh',
    terrain: { zK5: { terrain: 'building-stone', buildingId: 'K5' }, zK6: { terrain: 'building-stone', buildingId: 'K5' } },
    pieces: [
      { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK6', tags: { hip: true } },
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zJ4' },
    ],
  });

describe('A26.15 Control by a hidden unit need not be declared', () => {
  it('a German MMC entering a building with a hidden Russian elsewhere in it sees the building as German; the truth stays Russian', () => {
    const { engine, state } = bed();
    let s = act(engine, state, { type: 'move.start', units: ['g1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zK5' }).state;
    // The truth: an armed enemy unit in the building denies it (A26.14).
    expect(controlState(engine.env(s)).buildings['K5']).not.toBe('ge');
    // The German's view: no enemy he can see is in the building, so it reads as his until the hidden unit is revealed.
    const ge = redactState(engine, s, 'ge');
    expect(controlState(engine.env(ge)).buildings['K5']).toBe('ge');
    // The Russian's view is the truth.
    const ru = redactState(engine, s, 'ru');
    expect(controlState(engine.env(ru)).buildings['K5']).toBe(controlState(engine.env(s)).buildings['K5']);
  });
});

const achievedK5 = (engine: Engine, s: GameState) => achieved(engine.env(s), { kind: 'controlBuildings', side: 'ru', buildings: ['K5'], atLeast: 1 });

describe('A26.15 the Control view, further', () => {
  it('the hidden Russian revealed (the German tries to enter his hex, A12.15) verifies the building: the German view shows the truth', () => {
    const { engine, state } = bed();
    let s = act(engine, state, { type: 'move.start', units: ['g1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zK5' }).state;
    expect(controlState(engine.env(redactState(engine, s, 'ge'))).buildings['K5']).toBe('ge');
    s = passFirstFire(engine, s);
    s = act(engine, s, { type: 'move.step', to: 'zK6' }).state;
    expect(s.pieces['r1']!.tags['hip']).toBeUndefined();
    expect(controlState(engine.env(redactState(engine, s, 'ge'))).buildings['K5']).toBe(controlState(engine.env(s)).buildings['K5']);
    expect(controlState(engine.env(s)).buildings['K5']).toBe('ru');
  });

  it('a concealed Russian stack taking a German building is not declared: the German still reads it as his; victory is judged on the truth', () => {
    const { engine, state } = makeEngine({
      board: 'z',
      scenario: { ...GE_FIRST, firstSide: 'ru' },
      modules: ASL,
      startPhase: 'MPh',
      terrain: { zK5: { terrain: 'building-stone', buildingId: 'K5' } },
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zJ4', tags: { concealed: true } },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zM8' },
      ],
    });
    // The building is German to begin with (declared, known to each side and true alike).
    const ge = { hexes: { zK5: 'ge' }, buildings: { K5: 'ge' } };
    const held = engine.applyEvents(state, [
      { type: 'sk1.control', payload: { state: ge } },
      { type: 'asl.control.declared', payload: { state: ge, known: { ge, ru: ge } } },
    ]);
    let s = act(engine, held, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zK5' }).state;
    expect(controlState(engine.env(s)).buildings['K5']).toBe('ru');
    expect(controlState(engine.env(redactState(engine, s, 'ge'))).buildings['K5']).toBe('ge');
    expect(controlState(engine.env(redactState(engine, s, 'ru'))).buildings['K5']).toBe('ru');
    expect(controlState(engine.env(redactState(engine, s, null))).buildings['K5']).toBe('ge');
    // The "?" coming off verifies it (A26.15).
    expect(achievedK5(engine, s)).toBe(true);
  });
});
