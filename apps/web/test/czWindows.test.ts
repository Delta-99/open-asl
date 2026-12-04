import { describe, expect, it } from 'vitest';
import type { Decision, GameState, Piece } from '@asl/engine';
import { ALL_SCENARIOS, newSk1Game } from '@asl/content';
import { CZ_DEF_ID, CZ_WINDOW, type CzWindowData } from '@asl/rules';
import { czOrderEntries, czPromptChoices, standingChoice } from '../src/game/czWindowsModel';

const T15 = ALL_SCENARIOS.find((s) => s.id === 'asl-testbed-concealment')!;
const cz = (id: string, hex: string): Piece => ({ id, defId: CZ_DEF_ID, side: 'ru', loc: { kind: 'hex', hex }, tags: {} });

/** The concealment test bed with a Dummy stack of three "?" in uK5 and a hidden Russian squad in uM5. */
function bed(window?: CzWindowData) {
  const g = newSk1Game(T15, 'cz-ui');
  const hidden: Piece = { id: 'h1', defId: 'ru.447', side: 'ru', loc: { kind: 'hex', hex: 'uM5' }, tags: { hip: true } };
  const decisions: Decision[] = window ? [{ id: 'dw', kind: CZ_WINDOW, owner: 'ru', deadlineClass: 'window', data: window as unknown as Record<string, unknown> }] : g.state.decisions;
  const state: GameState = { ...g.state, phase: 'PFPh', pieces: { ...g.state.pieces, q1: cz('q1', 'uK5'), q2: cz('q2', 'uK5'), q3: cz('q3', 'uK5'), h1: hidden }, decisions };
  return { env: g.engine.env(state), state };
}

describe('the window prompt on the map (A12.1 footnote 18, A12.14)', () => {
  it('a Checks window offers 1 to N DRs at the stack, N its height less one', () => {
    const { env, state } = bed({ window: 'checks', loc: 'uK5', stacks: ['uK5'], max: 2, fallback: { n: 2 } });
    const c = czPromptChoices(env, state.decisions[0]!, null);
    expect(c.map((x) => [x.hex, x.glyph, x.choice])).toEqual([
      ['uK5', '1', { n: 1 }],
      ['uK5', '2', { n: 2 }],
    ]);
  });

  it('a Deny window offers each hidden unit at its own hex, toggled into the held answer', () => {
    const { env, state } = bed({ window: 'deny', units: ['h1'], fallback: { units: [] } });
    expect(czPromptChoices(env, state.decisions[0]!, null).map((x) => [x.hex, x.choice])).toEqual([['uM5', { units: ['h1'] }]]);
    expect(czPromptChoices(env, state.decisions[0]!, { units: ['h1'] }).map((x) => x.choice)).toEqual([{ units: [] }]);
  });
});

describe('standing orders on the wheel', () => {
  it('a Dummy stack lists "Unmask to strip", "Rolls as N units" and the three Q3 orders; a hidden unit its two', () => {
    const { env } = bed();
    const stack = czOrderEntries(env, 'uK5', 'ru', {}, []);
    expect(stack.map((e) => [e.label, e.active])).toEqual([
      ['Unmask to strip "?"', true],
      ['Rolls as 2 units', true],
      ['Reveal rather than PAATC', false],
      ['Show to keep WA', true],
      ['Unmask to Interdict', false],
    ]);
    expect(czOrderEntries(env, 'uM5', 'ru', {}, ['h1']).map((e) => [e.label, e.active])).toEqual([
      ['Unmask to strip "?"', false],
      ['Reveal to deny "?" gain', false],
    ]);
  });

  it('a toggled order answers its window when nobody is asked', () => {
    const { env, state } = bed({ window: 'checks', loc: 'uK5', stacks: ['uK5'], max: 2, fallback: { n: 2 } });
    const rollsAs = czOrderEntries(env, 'uK5', 'ru', {}, []).find((e) => e.label.startsWith('Rolls as'))!;
    expect(standingChoice(env, state.decisions[0]!, { orders: { [rollsAs.key]: rollsAs.patch } })).toEqual({ n: 1 });
  });
});
