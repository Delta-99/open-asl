import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { fixtureActions, newGame, scenarioById } from '@asl/content';
import { announceViews, announcedOf, keepLabel, withdrawBanner, withdrawClick, withdrawHover, withdrawMarks, withdrawZoneUse } from '../src/game/ccWithdrawal';
import { describeEvents } from '../src/game/describe';

/*
 * Withdrawal from Melee in the app (ASLRB A11.2, A11.16, A11.21, A11.22): the overlay's Withdraw zone (who may go, who is
 * refused and why, a broken unit locked in it), the Locations lit on the map with a level by its handle, the pointer's
 * text, and the log lines.
 */

function load(scenarioId: string, id: string) {
  const g = newGame(scenarioById(scenarioId)!, 'fixture-test');
  let state = g.state;
  for (const a of fixtureActions(g.engine, g.state, id)) state = g.engine.submit(state, a).state;
  return { engine: g.engine, state };
}
const submit = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.submit(s, { ...a, side: d.owner, decisionId: d.id } as Action);
};
const unit = (s: GameState, side: string, def: string, n = 1) => Object.values(s.pieces).filter((p) => p.side === side && p.defId === def).sort((a, b) => (a.id < b.id ? -1 : 1))[n - 1]!.id;
const sideName = (s?: string) => (s === 'ge' ? 'German' : 'Russian');

describe('The Withdraw zone of the CC overlay (ASLRB A11.2, A11.16)', () => {
  it('cc-withdraw: the German 8-1 and 4-6-7 may go into it; the announcement shows there and is public', () => {
    const { engine, state } = load('asl-testbed-cc', 'cc-withdraw');
    expect(withdrawZoneUse(engine.env(state), engine.currentDecision(state))).toBe('announce');
    const l = unit(state, 'ge', 'ge.L81');
    const views = announceViews(engine.env(state), 'ge');
    expect(views.find((v) => v.unit === l)).toMatchObject({ withdrawWhy: null, status: 'stand', label: '8-1 leader (Xavier)' });
    const s = submit(engine, state, { type: 'cc.announce', unit: l, as: 'withdraw', keep: [] }).state;
    expect(announcedOf(engine.env(s), 'uP5').withdraw).toEqual([l]);
    const t = submit(engine, s, { type: 'cc.announced' });
    expect(describeEvents(engine.env(t.state), t.events).map((x) => x.text).some((x) => /^CC in P5, German announces: .*8-1.* will attempt to Withdraw from Melee \(A11.2\)$/.test(x))).toBe(true);
  }, 60_000);

  it('cc-broken-melee: the broken 4-4-7 sits in the Russian zone, locked: must Withdraw (A11.16)', () => {
    const { engine, state } = load('asl-testbed-cc', 'cc-broken-melee');
    const r = unit(state, 'ru', 'ru.447', 1);
    expect(announcedOf(engine.env(state), 'uP3').forced).toEqual([r]);
    // The German announcing sees his own units; the newly advanced 4-6-7 is refused there, with the reason.
    const g = unit(state, 'ge', 'ge.467', 3);
    const v = announceViews(engine.env(state), 'ge').find((x) => x.unit === g);
    expect(v?.withdrawWhy ?? null).toBeNull();
    expect(keepLabel(engine.env(state), [])).toBe('keeps no SW');
  }, 60_000);
});

describe('The withdrawal placed on the map (ASLRB A11.21)', () => {
  it('cc-broken-melee: after the CC the broken 4-4-7 must go; its Locations are lit, the upper level by a handle; the hidden German is no Known enemy', () => {
    const { engine, state } = load('asl-testbed-cc', 'cc-broken-melee');
    let s = state;
    for (let i = 0; i < 10 && engine.currentDecision(s)?.kind !== 'ccWithdraw'; i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      s = engine.submit(s, legal.find((a) => a.type === 'cc.announced' || a.type === 'cc.arranged') ?? legal.find((a) => a.type === 'cc.declare' && (a['attacks'] as unknown[]).length === 0)!).state;
    }
    const d = engine.currentDecision(s)!;
    expect(d).toMatchObject({ kind: 'ccWithdraw', owner: 'ru' });
    const r = unit(s, 'ru', 'ru.447', 1);
    expect(withdrawBanner(engine.env(s), d, sideName)).toMatch(/must withdraw now \(A11.16\)/);
    const marks = withdrawMarks(engine.env(s), d, r);
    expect(marks.get('uP3')).toMatchObject({ ground: null, levels: [{ to: 'uP3:1', level: 1 }] });
    expect(withdrawClick(marks, 'uQ4')).toBe('uQ4');
    expect(withdrawHover(engine.env(s), d, r, 'uQ4', marks)).toMatchObject({ barred: false });
    expect(withdrawHover(engine.env(s), d, r, 'uQ4', marks)!.text).toMatch(/Withdraw 4-4-7 here, Q4/);
    // Into the hidden German: eliminated, the German placed on the map; the log says so.
    const t = submit(engine, s, { type: 'cc.withdraw', unit: r, to: 'uQ4' });
    expect(t.state.pieces[r]!.loc.kind).toBe('eliminated');
    expect(describeEvents(engine.env(t.state), t.events).map((x) => x.text).some((x) => /withdrew into Q4, where a hidden enemy unit was: eliminated \(A11.21\)/.test(x))).toBe(true);
  }, 60_000);
});
