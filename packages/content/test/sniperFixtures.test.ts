import { describe, expect, it } from 'vitest';
import type { Action, Decision, GameEvent } from '@asl/engine';
import { CZ_WINDOW, SNIPER_CHOICE_DECISION, moveState, sniperPinned, sniperState } from '@asl/rules';
import { DEV_FIXTURES, fixtureActions, newGame, scenarioById } from '../src';
import { slow } from '../../../testing/slow';

/*
 * The Sniper dev fixtures (ASLRB A14.1-A14.4) reach the position each is about on these dice: a fixture plays ordinary
 * orders and runs the rules ahead on the game's own dice, so a given seed always gives the same game.
 */
function load(id: string, seed: string) {
  const fx = DEV_FIXTURES.find((f) => f.id === id)!;
  const g = newGame(scenarioById(fx.scenarioId)!, seed);
  let state = g.state;
  const events: GameEvent[] = [];
  for (const a of fixtureActions(g.engine, g.state, id)) {
    const t = g.engine.submit(state, a);
    state = t.state;
    events.push(...t.events);
  }
  const d = g.engine.currentDecision(state) as Decision;
  return { engine: g.engine, state, events, d, env: g.engine.env(state) };
}
const windowOf = (d: Decision | undefined) => (d?.kind === CZ_WINDOW ? (d.data as { window: string }).window : undefined);

describe('Sniper dev fixtures', () => {
  it('sniper-forfeit-ask: an effective Sniper dr, its forfeit window open for its owner, the dr already shown (A14.2)', () => {
    const { d, env, events } = load('sniper-forfeit-ask', 'fixture-test');
    expect(windowOf(d)).toBe('sniperForfeit');
    expect(sniperState(env)?.awaiting).toMatchObject({ kind: 'forfeit', side: d.owner });
    const dr = events.filter((e) => e.type === 'asl.sniper.dr').at(-1)!.payload as { side: string; effective: boolean };
    expect(dr).toMatchObject({ side: d.owner, effective: true });
    expect(sniperPinned(env, d.owner)).toBe(false);
  }, slow(120_000));

  for (const [id, result] of [['sniper-check-pin', 'pinned'], ['sniper-check-kill', 'eliminated']] as const) {
    it(`${id}: a Sniper Check by eligible units that will roll it (A14.4), at its window or just made`, () => {
      const { engine, state, d, events } = load(id, 'fixture-test');
      if (windowOf(d) === 'sniperCheck') {
        const units = (d.data as { units: string[] }).units;
        expect(units.length).toBeGreaterThan(0);
        for (const u of units) expect(state.pieces[u]!.loc).toMatchObject({ kind: 'hex' });
        const t = engine.submit(state, { type: 'cz.window', choice: { units }, side: d.owner, decisionId: d.id } as Action);
        expect(t.events.find((e) => e.type === 'asl.sniper.check')!.payload).toMatchObject({ by: d.owner, result });
      } else expect(events.filter((e) => e.type === 'asl.sniper.check').at(-1)!.payload).toMatchObject({ result });
    }, slow(120_000));
  }

  it('sniper-pinned: a side\'s Sniper pinned in its own Player Turn, the decision its own (A14.31)', () => {
    const { state, d, env } = load('sniper-pinned', 'fixture-test');
    expect(d).toMatchObject({ kind: 'phase', owner: state.attacker });
    expect(sniperPinned(env, state.attacker)).toBe(true);
    expect(sniperState(env)!.sides[state.attacker]!.hex).not.toBeNull();
  }, slow(120_000));

  for (const [id, step, seed] of [['sniper-step-location', 'location', 's2'], ['sniper-step-hex', 'hex', 'fixture-test'], ['sniper-step-pick', 'pick', 'fixture-test']] as const) {
    it(`${id}: the Sniper player's ${step} choice is pending (A14.2, A14.21)`, () => {
      const { d, env } = load(id, seed);
      expect(d).toMatchObject({ kind: SNIPER_CHOICE_DECISION, data: { step } });
      expect((d.data as { choices: string[] }).choices.length).toBeGreaterThan(1);
      expect(sniperState(env)?.current).toMatchObject({ step });
    }, slow(120_000));
  }

  it('sniper-mph: a Sniper attack called for in the MPh, its forfeit window open while the stack moves (A14.1)', () => {
    const { state, d, env } = load('sniper-mph', 'fixture-test');
    expect(state.phase).toBe('MPh');
    expect(windowOf(d)).toBe('sniperForfeit');
    expect(moveState(env)?.hex).toBeTruthy();
  }, slow(120_000));
});
