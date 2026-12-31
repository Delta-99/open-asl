import { describe, expect, it } from 'vitest';
import type { Decision, GameState, Piece } from '@asl/engine';
import { ALL_SCENARIOS, newSk1Game } from '@asl/content';
import { CZ_DEF_ID, CZ_WINDOW, type CzWindowData } from '@asl/rules';
import { czOrderEntries, czPromptChoices, czWindowTitle, standingChoice } from '../src/game/czWindowsModel';

const T15 = ALL_SCENARIOS.find((s) => s.id === 'asl-testbed-concealment')!;
const cz = (id: string, hex: string): Piece => ({ id, defId: CZ_DEF_ID, side: 'ru', loc: { kind: 'hex', hex }, tags: {} });

/** The concealment test bed with a Dummy stack of three "?" in uK5 and a hidden Russian squad in uM5. */
function bed(window?: CzWindowData) {
  const g = newSk1Game(T15, 'cz-ui');
  const hidden: Piece = { id: 'h1', defId: 'ru.447', side: 'ru', loc: { kind: 'hex', hex: 'uM5' }, tags: { hip: true } };
  const decisions: Decision[] = window ? [{ id: 'dw', kind: CZ_WINDOW, owner: 'ru', deadlineClass: 'window', data: window as unknown as Record<string, unknown> }] : g.state.decisions;
  const state: GameState = { ...g.state, phase: 'PFPh', pieces: { ...g.state.pieces, q1: cz('q1', 'uK5'), q2: cz('q2', 'uK5'), q3: cz('q3', 'uK5'), h1: hidden }, decisions };
  return { env: g.engine.env(state), state, engine: g.engine };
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
    expect(czPromptChoices(env, state.decisions[0]!, null).map((x) => [x.hex, x.tag, x.choice])).toEqual([
      ['uM5', 'DENY', { units: ['h1'] }],
      ['uM5', 'ALL STAY HIDDEN', { units: [] }],
    ]);
    expect(czPromptChoices(env, state.decisions[0]!, { units: ['h1'] }).map((x) => x.choice)).toEqual([{ units: [] }, { units: [] }]);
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
      ['Unmask to force out', true],
      ['Unmask to Interdict', false],
    ]);
    // A hidden unit's orders carry its name: two hidden units in a hex read apart.
    const n = czOrderEntries(env, 'uM5', 'ru', {}, ['h1'])[0]!.label.split(': ')[0]!;
    expect(czOrderEntries(env, 'uM5', 'ru', {}, ['h1']).map((e) => [e.label, e.active])).toEqual([
      [`${n}: Unmask to strip "?"`, false],
      [`${n}: Unmask to force out`, false],
      [`${n}: Unmask to Interdict`, false],
      [`${n}: Reveal to deny "?" gain`, false],
      [`${n}: Reveal rather than PAATC`, false],
    ]);
    expect(n).toMatch(/\d-\d-\d|leader|\d-\d/);
  });

  it('"Reveal rather than PAATC" on a hidden unit answers the PAATC window where it hides (A12.41, A12.3); a hidden vehicle has none', () => {
    const w = bed({ window: 'paatc', loc: 'uM5', stacks: [], units: ['h1'], fallback: { yes: false } });
    expect(standingChoice(w.env, w.state.decisions[0]!, {})).toEqual({ yes: false });
    const on = czOrderEntries(w.env, 'uM5', 'ru', {}, ['h1']).find((e) => e.label.endsWith('Reveal rather than PAATC'))!;
    expect(standingChoice(w.env, w.state.decisions[0]!, { orders: { [on.key]: on.patch } })).toEqual({ yes: true });
    const tank: Piece = { id: 't1', defId: 'ru.T34M43', side: 'ru', loc: { kind: 'hex', hex: 'uM5' }, tags: { hip: true } };
    const env = w.engine.env({ ...w.state, pieces: { ...w.state.pieces, t1: tank } });
    expect(czOrderEntries(env, 'uM5', 'ru', {}, ['t1']).map((e) => e.label).some((l) => l.endsWith('Reveal rather than PAATC'))).toBe(false);
  });

  it('a PAATC window opened with nothing of the owner\'s there tells the owner so, not "your \"?\" or hidden units" (A12.41, A12.1 footnote 18)', () => {
    const none = bed({ window: 'paatc', loc: 'uM5', stacks: [], units: [], fallback: { yes: false } });
    expect(czWindowTitle(none.state.decisions[0]!, 'owner')).toMatch(/nothing to answer \(ASLRB A12\.41\)/);
    expect(czWindowTitle(none.state.decisions[0]!, 'owner')).not.toMatch(/your "\?"/);
    const some = bed({ window: 'paatc', loc: 'uM5', stacks: [], units: ['h1'], fallback: { yes: false } });
    expect(czWindowTitle(some.state.decisions[0]!, 'owner')).toMatch(/your "\?" or hidden units/);
  });

  it('"Unmask to force out" answers the forceOut window: a stack by default, a hidden unit only when told (A12.14, A12.34)', () => {
    const stackWindow = bed({ window: 'forceOut', stacks: ['uK5'], units: [], fallback: { yes: true } });
    expect(standingChoice(stackWindow.env, stackWindow.state.decisions[0]!, {})).toEqual({ yes: true });
    const off = czOrderEntries(stackWindow.env, 'uK5', 'ru', {}, []).find((e) => e.label === 'Unmask to force out')!;
    expect(standingChoice(stackWindow.env, stackWindow.state.decisions[0]!, { orders: { [off.key]: off.patch } })).toEqual({ yes: false });
    const hiddenWindow = bed({ window: 'forceOut', stacks: [], units: ['h1'], fallback: { yes: false } });
    expect(standingChoice(hiddenWindow.env, hiddenWindow.state.decisions[0]!, {})).toEqual({ yes: false });
    expect(standingChoice(hiddenWindow.env, hiddenWindow.state.decisions[0]!, { orders: { h1: { forceOut: true } } })).toEqual({ yes: true });
  });

  it('the Interdict window offers each "?" stack and each hidden unit at its own hex; "Unmask to Interdict" on a hidden unit answers it (A10.533, A12.32)', () => {
    const w = bed({ window: 'interdict', loc: 'uM7', stacks: ['uK5'], units: ['h1'], fallback: { locs: [], units: [] } });
    const d = w.state.decisions[0]!;
    // Each choice is labelled for what it does, and declining (every "?" kept, every hidden unit hidden) is a choice of its own.
    expect(czPromptChoices(w.env, d, null).map((x) => [x.hex, x.tag, x.choice])).toEqual([
      ['uK5', 'UNMASK', { locs: ['uK5'], units: [] }],
      ['uM5', 'UNMASK', { locs: [], units: ['h1'] }],
      ['uM7', 'KEEP ALL', { locs: [], units: [] }],
    ]);
    expect(czPromptChoices(w.env, d, { locs: ['uK5'], units: ['h1'] }).map((x) => x.choice)).toEqual([{ locs: [], units: ['h1'] }, { locs: ['uK5'], units: [] }, { locs: [], units: [] }]);
    expect(czPromptChoices(w.env, d, null).every((x) => x.tag !== 'HULL')).toBe(true);
    expect(standingChoice(w.env, d, {})).toEqual({ locs: [], units: [] });
    const on = czOrderEntries(w.env, 'uM5', 'ru', {}, ['h1']).find((e) => e.label.endsWith('Unmask to Interdict'))!;
    expect(standingChoice(w.env, d, { orders: { [on.key]: on.patch } })).toEqual({ locs: [], units: ['h1'] });
  });

  it('a toggled order answers its window when nobody is asked', () => {
    const { env, state } = bed({ window: 'checks', loc: 'uK5', stacks: ['uK5'], max: 2, fallback: { n: 2 } });
    const rollsAs = czOrderEntries(env, 'uK5', 'ru', {}, []).find((e) => e.label.startsWith('Rolls as'))!;
    expect(standingChoice(env, state.decisions[0]!, { orders: { [rollsAs.key]: rollsAs.patch } })).toEqual({ n: 1 });
  });
});
