import { describe, expect, it } from 'vitest';
import type { Decision, GameEvent, LoggedEvent } from '@asl/engine';
import { ASL_TESTBED_SCENARIO, fixtureActions, newGame } from '@asl/content';
import { CZ_WINDOW } from '@asl/rules';
import { describeEvents } from '../src/game/describe';
import { czWindowBadge, czWindowBar } from '../src/game/czWindowsModel';

describe('the log of a Sniper attack called for (ASLRB A14.1)', () => {
  it('the SAN line follows the line of the DR that rolled it, and comes before the Sniper dr', () => {
    const g = newGame(ASL_TESTBED_SCENARIO, 'fixture-test');
    let state = g.state;
    const events: GameEvent[] = [];
    for (const a of fixtureActions(g.engine, g.state, 'sniper-forfeit-ask')) {
      const t = g.engine.submit(state, a);
      state = t.state;
      events.push(...t.events);
    }
    const lines = describeEvents(g.engine.env(state), events.map((e, k) => ({ ...e, seq: k + 1 })) as LoggedEvent[]).map((l) => l.text);
    const san = lines.findIndex((l) => /^SAN 7: a \w+ Sniper attack is called for \(A14\.1\)$/.test(l));
    const dr = lines.findIndex((l, i) => i > san && /Sniper dr \d: effective/.test(l));
    expect(san).toBeGreaterThan(0);
    expect(dr).toBeGreaterThan(san);
    // The line just above it (or the entry it ends) is the one that told the DR of 7.
    const entry = lines.slice(0, san).reverse().find((l) => !l.startsWith(' '))!;
    expect(entry).toMatch(/7/);
    expect(entry).not.toMatch(/Sniper/);
  });
});

describe('the Sniper windows\' badge and match bar (ASLRB A14.2, A14.21, A14.4)', () => {
  const w = (window: string): Decision => ({ id: 'd', kind: CZ_WINDOW, owner: 'ru', deadlineClass: 'window', data: { window, fallback: {} } });
  it('no "?" wording for a Sniper window; a "?" window keeps it', () => {
    for (const k of ['sniperForfeit', 'sniperReveal', 'sniperCheck']) {
      expect(czWindowBadge(w(k), true)).not.toMatch(/\?/);
      expect(czWindowBadge(w(k), false)).not.toMatch(/\?/);
    }
    expect(czWindowBar(w('sniperCheck'), false)).toBe("A fixed wait for the other side's Sniper choice");
    expect(czWindowBar(w('sniperForfeit'), true)).toBe('A fixed wait for your Sniper choice');
    expect(czWindowBadge(w('checks'), true)).toMatch(/^\? /);
    expect(czWindowBar(w('strip'), false)).toBe('A fixed wait for a choice about "?"');
  });
});
