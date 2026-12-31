import { describe, expect, it } from 'vitest';
import type { Decision } from '@asl/engine';
import { CZ_WINDOW } from '@asl/rules';
import { czWindowBadge, czWindowBar, czWindowTitle } from '../src/game/czWindowsModel';
import { playBar, type PlayBarInput } from '../src/match/matchBar';

/*
 * The bar under an online board follows what the board shows (ASLRB A12.1 footnote 18): a window is announced once its
 * choice is on the board, with the time left to act, and never while the results before it still play.
 */

const window = (w: string, owner = 'ru'): Decision => ({ id: 'd', kind: CZ_WINDOW, owner, deadlineClass: 'window', data: { window: w, fallback: {} } });
const turn: Decision = { id: 'd1', kind: 'phase', owner: 'ge', deadlineClass: 'turn', data: {} };
const NAMES: Record<string, string> = { ru: 'alice', ge: 'carol' };
const SIDE: Record<string, string> = { ru: 'Russian', ge: 'German' };
const bar = (o: Partial<PlayBarInput>) => playBar({ resolving: false, shownOwner: null, mySide: 'ru', decision: undefined, left: null, window: false, seatName: (s) => NAMES[s]!, sideName: (s) => SIDE[s]!, ...o });

describe('the match bar follows the board, not the latest position', () => {
  it('while the board still reveals the fire: whose move it shows, no clock; the same whether a window has opened or not', () => {
    const opened = bar({ resolving: true, shownOwner: 'ge', decision: window('sniperForfeit'), left: 9_000, window: true });
    const none = bar({ resolving: true, shownOwner: 'ge', decision: turn, left: 600_000, window: false });
    expect(opened).toBe('Waiting for carol');
    expect(none).toBe(opened);
    for (const mySide of ['ge', null]) expect(bar({ resolving: true, shownOwner: 'ge', mySide, decision: window('sniperForfeit'), left: 9_000, window: true })).toBe(bar({ resolving: true, shownOwner: 'ge', mySide, decision: turn, left: 600_000 }));
  });

  it('once the window is on the board: whose choice, and the time left to act; at its deadline "Time\'s up", as its badge reads', () => {
    expect(bar({ decision: window('sniperForfeit'), left: 4_200, window: true })).toBe('A fixed wait for your Sniper choice · 5s');
    expect(bar({ mySide: 'ge', decision: window('sniperForfeit'), left: 4_200, window: true })).toBe("A fixed wait for the other side's Sniper choice · 5s");
    expect(bar({ mySide: 'ge', decision: window('sniperForfeit'), left: -300, window: true })).toBe("A fixed wait for the other side's Sniper choice · Time's up");
    expect(bar({ decision: window('sniperCheck'), left: 0, window: true })).toBe("A fixed wait for your Sniper choice · Time's up");
    expect(bar({ decision: window('sniperCheck'), left: 1, window: true })).toBe('A fixed wait for your Sniper choice · 1s');
  });

  it('a spectator is told the side by name', () => {
    expect(bar({ mySide: null, decision: window('sniperCheck', 'ge'), left: 3_000, window: true })).toBe("A fixed wait for the German side's Sniper choice · 3s");
    expect(bar({ mySide: null, decision: window('strip', 'ru'), left: 3_000, window: true })).toBe('A fixed wait for the Russian side\'s choice about "?" · 3s');
    expect(bar({ mySide: null, decision: turn, left: 60_000 })).toMatch(/^Waiting for carol · /);
  });

  it('a turn\'s clock as before once the board has caught up', () => {
    expect(bar({ mySide: 'ge', decision: turn, left: -1 })).toBe('Your move · out of time');
    expect(bar({ mySide: 'ru', decision: turn, left: null })).toBe('Waiting for carol');
  });

  it('a setup says so, on its own clock', () => {
    const setup = { ...turn, deadlineClass: 'setup' } as typeof turn;
    expect(bar({ mySide: 'ge', decision: setup, left: 44 * 60_000 })).toBe('Your setup · 44:00');
    expect(bar({ mySide: 'ru', decision: setup, left: null })).toBe('carol is setting up');
  });
});

describe('a spectator\'s window words name each side (A14.2, A14.21, A14.4)', () => {
  const spectator = { owner: 'Russian', enemy: 'German' };
  it('the badge and the title', () => {
    expect(czWindowBadge(window('sniperForfeit'), spectator)).toBe('The Russian Sniper dr is effective');
    expect(czWindowBadge(window('sniperCheck'), spectator)).toBe('The German Sniper attack is resolved');
    expect(czWindowTitle(window('sniperReveal'), spectator)).toBe('The German Sniper compares the TEM of equidistant hexes: the Russian side may reveal hidden Fortifications there');
    expect(czWindowBadge(window('checks'), spectator)).toMatch(/^\? The Russian side's choice about "\?"/);
    for (const k of ['sniperForfeit', 'sniperReveal', 'sniperCheck']) expect(czWindowTitle(window(k), spectator)).not.toMatch(/enemy|other side|your/i);
  });
  it('the seats\' words are unchanged', () => {
    expect(czWindowBadge(window('sniperForfeit'), true)).toBe('The enemy Sniper dr is effective');
    expect(czWindowBadge(window('sniperForfeit'), 'owner')).toBe('Your Sniper dr is effective');
    expect(czWindowBar(window('sniperForfeit'), false, 'Russian')).toBe("A fixed wait for the Russian side's Sniper choice");
  });
});
