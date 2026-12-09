import { describe, expect, it } from 'vitest';
import type { Decision, GameEvent, GameState, LoggedEvent } from '@asl/engine';
import { CZ_DEF_ID, CZ_SIDE_KEY, CZ_WINDOW, DICE_BEAT_MS, SNIPER_BEAT_MS, type CzWindowData } from '@asl/rules';
import { ALL_SCENARIOS, newSk1Game } from '@asl/content';
import { PACES, WINDOW_SECONDS, allowanceMs } from '@asl/platform';
import { Timestamp } from 'firebase-admin/firestore';
import { actionTiming, atOnceChoice, closingChoice, windowAnswerRefusal } from '../src/lib/windows';

/** The full ASL concealment test bed with a Russian "?" stack and an open window of the given kind. */
function withWindow(data: CzWindowData): { engine: ReturnType<typeof newSk1Game>['engine']; state: GameState } {
  const g = newSk1Game(ALL_SCENARIOS.find((s) => s.id === 'asl-testbed-concealment')!, 'windows');
  const cz = (id: string) => ({ id, defId: CZ_DEF_ID, side: 'ru', loc: { kind: 'hex' as const, hex: 'uK5' }, tags: {} });
  const window: Decision = { id: 'dw', kind: CZ_WINDOW, owner: 'ru', deadlineClass: 'window', data: data as unknown as Record<string, unknown> };
  return { engine: g.engine, state: { ...g.state, pieces: { ...g.state.pieces, q1: cz('q1'), q2: cz('q2'), q3: cz('q3') }, decisions: [window] } };
}

describe('closing a window (A12.1 footnote 18: the same wait whatever the answer)', () => {
  const checks: CzWindowData = { window: 'checks', loc: 'uK5', stacks: ['uK5'], max: 2, fallback: { n: 2 } };

  it('plays the early answer given at this position, else the standing order, else the engine\'s own', () => {
    const { engine, state } = withWindow(checks);
    expect(closingChoice(engine, state, 7, { seq: 7, side: 'ru', choice: { n: 1 } }, undefined)).toEqual({ n: 1 });
    // An answer given at another position, by the other seat, or out of range is ignored.
    expect(closingChoice(engine, state, 7, { seq: 6, side: 'ru', choice: { n: 1 } }, undefined)).toEqual({ n: 2 });
    expect(closingChoice(engine, state, 7, { seq: 7, side: 'ge', choice: { n: 1 } }, undefined)).toEqual({ n: 2 });
    expect(closingChoice(engine, state, 7, { seq: 7, side: 'ru', choice: { n: 5 } }, undefined)).toEqual({ n: 2 });
    // "Rolls as N units" on any "?" of the stack.
    expect(closingChoice(engine, state, 7, undefined, { mode: 'auto', orders: { q2: { rollsAs: 1 } } })).toEqual({ n: 1 });
  });

  it('the standing orders\' defaults: strip on for a "?" stack, off for a hidden unit; no HIP given up to deny', () => {
    const strip = withWindow({ window: 'strip', loc: 'uK9', stacks: ['uK5'], units: [], fallback: { yes: true } });
    expect(closingChoice(strip.engine, strip.state, 1, undefined, undefined)).toEqual({ yes: true });
    expect(closingChoice(strip.engine, strip.state, 1, undefined, { orders: { q1: { strip: false } } })).toEqual({ yes: false });
    const hidden = withWindow({ window: 'strip', loc: 'uK9', stacks: [], units: ['h1'], fallback: { yes: false } });
    expect(closingChoice(hidden.engine, hidden.state, 1, undefined, undefined)).toEqual({ yes: false });
    expect(closingChoice(hidden.engine, hidden.state, 1, undefined, { orders: { h1: { strip: true } } })).toEqual({ yes: true });
    const deny = withWindow({ window: 'deny', units: ['h1', 'h2'], fallback: { units: [] } });
    expect(closingChoice(deny.engine, deny.state, 1, undefined, { orders: { h2: { deny: true } } })).toEqual({ units: ['h2'] });
  });

  it('a window lasts the same fixed time at every pace and is no clock\'s', () => {
    for (const p of PACES) expect(allowanceMs(p.id, 'window')).toBe(WINDOW_SECONDS * 1000);
  });
});

describe('a window no secret can shape closes at once online (ASLRB A14.2; A12.1 footnote 18 for the rest)', () => {
  const forfeit: CzWindowData = { window: 'sniperForfeit', loc: 'uK5', fallback: { yes: false } };

  it('the Sniper\'s forfeit, answered by its standing order, is played at once; asked each time, it waits for the answer', () => {
    const { engine, state } = withWindow(forfeit);
    expect(atOnceChoice(engine, state, 3, undefined)).toEqual({ yes: false });
    expect(atOnceChoice(engine, state, 3, { mode: 'auto', orders: { [CZ_SIDE_KEY]: { sniperForfeit: true } } })).toEqual({ yes: true });
    expect(atOnceChoice(engine, state, 3, { mode: 'ask' })).toBeNull();
  });

  it('every window whose owner may hold a secret keeps its fixed wait, whatever the standing orders', () => {
    const kept: CzWindowData[] = [
      { window: 'sniperReveal', loc: 'uK5', stacks: ['uK5'], forts: [], fallback: { forts: [] } },
      { window: 'sniperCheck', loc: 'uK5', units: [], fallback: { units: [] } },
      { window: 'strip', loc: 'uK9', stacks: ['uK5'], units: [], fallback: { yes: true } },
      { window: 'searchCasualty', loc: 'uK5', fallback: { yes: true } },
      { window: 'checks', loc: 'uK5', stacks: ['uK5'], max: 2, fallback: { n: 2 } },
    ];
    for (const w of kept) {
      const { engine, state } = withWindow(w);
      for (const prefs of [undefined, { mode: 'auto' as const }, { mode: 'auto' as const, orders: { [CZ_SIDE_KEY]: { sniperReveal: true, sniperCheck: true, searchCasualty: false } } }]) expect(atOnceChoice(engine, state, 3, prefs), w.window).toBeNull();
    }
  });

  it('twins: an enemy hidden squad, or an eligible unit of the owner\'s, present or not: the same wait and the same answer', () => {
    const hidden = (s: GameState, side: string, hex: string): GameState => ({ ...s, pieces: { ...s.pieces, h1: { id: 'h1', defId: side === 'ge' ? 'ge.467' : 'ru.447', side, loc: { kind: 'hex', hex }, tags: { hip: true } } } });
    const a = withWindow(forfeit);
    for (const [side, hex] of [['ge', 'uK6'], ['ru', 'uK4']] as const) {
      const b = { engine: a.engine, state: hidden(a.state, side, hex) };
      for (const prefs of [undefined, { mode: 'ask' as const }, { orders: { [CZ_SIDE_KEY]: { sniperForfeit: true } } }]) expect(atOnceChoice(b.engine, b.state, 3, prefs)).toEqual(atOnceChoice(a.engine, a.state, 3, prefs));
    }
    // The Sniper Check: its owner's eligible units differ (a hidden squad, or none); it keeps the wait in both.
    const none = withWindow({ window: 'sniperCheck', loc: 'uK5', units: [], fallback: { units: [] } });
    const one = withWindow({ window: 'sniperCheck', loc: 'uK5', units: ['h1'], fallback: { units: [] } });
    const prefs = { orders: { [CZ_SIDE_KEY]: { sniperCheck: true } } };
    expect([atOnceChoice(none.engine, none.state, 3, prefs), atOnceChoice(one.engine, hidden(one.state, 'ru', 'uK5'), 3, prefs)]).toEqual([null, null]);
  });
});

describe('an action is timed on its public events (ASLRB A14.2-A14.4; A12.1 footnote 18)', () => {
  const check: CzWindowData = { window: 'sniperCheck', loc: 'uK5', units: [], fallback: { units: [] } };
  const ev = (type: string, payload: Record<string, unknown> = {}): GameEvent => ({ type, payload });
  const shown = [ev('dice.rolled', { label: 'Prep Fire', dice: [3, 4] }), ev('asl.sniper.dr', { side: 'ge', dr: 1, effective: true }), ev('asl.sniper.located'), ev('asl.sniper.target'), ev('asl.sniper.result')];

  it('the public step\'s events: each roll, each Sniper beat', () => {
    const { engine, state } = withWindow(check);
    const t = { state, events: [] as LoggedEvent[] };
    const F = SNIPER_BEAT_MS.full;
    expect(actionTiming(engine, state, t, shown).revealMs).toBe(DICE_BEAT_MS.full + F.san + F.dr + F.direction + F.distance + F.target);
    expect(actionTiming(engine, state, t, shown).queueMs).toBe(DICE_BEAT_MS.full + F.san + F.dr + F.direction + F.distance + F.target + F.result);
    // No public step (a private match): the transition redacted for no side.
    expect(actionTiming(engine, state, t)).toEqual({ queueMs: 0, revealMs: 0 });
  });
});

describe('an answer to a window refused (A12.1 footnote 18): too late is told as time up', () => {
  const at = 1_000_000;
  const deadline = { at: Timestamp.fromMillis(at), class: 'window' as const, side: 'ge', seq: 13 };
  const open = { actionCount: 13, deadline };

  it('while the window is open: counted by its deadline, refused as time up after it', () => {
    expect(windowAnswerRefusal(13, open, at)).toBeNull();
    expect(windowAnswerRefusal(13, open, at + 403)).toBe('time-up');
  });

  it('the window closed meanwhile (the action after it is its close): time up, not a position moved on', () => {
    const closed = { actionCount: 14, deadline: { ...deadline, at: Timestamp.fromMillis(at + 600_000), class: 'turn' as const, seq: 14 } };
    expect(windowAnswerRefusal(13, closed, at + 403, { type: 'cz.window' })).toBe('time-up');
    // Any other answer for a position that is not the window's: moved on.
    expect(windowAnswerRefusal(13, closed, at + 403, { type: 'fire' })).toBe('stale');
    expect(windowAnswerRefusal(15, closed, at)).toBe('stale');
    expect(windowAnswerRefusal(14, closed, at)).toBe('stale');
    expect(windowAnswerRefusal('13', closed, at, { type: 'cz.window' })).toBe('stale');
  });
});
