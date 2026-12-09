// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { act, createElement, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { Decision } from '@asl/engine';
import { CZ_WINDOW } from '@asl/rules';
import { boardShown, playBar, type ShownReport } from '../src/match/matchBar';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/*
 * The bar under an online board follows the board (ASLRB A12.1 footnote 18): the board reports what it shows once it has
 * drawn a position, so the render that brings a new position must not read that position's decision and clock before the
 * board has reported on it. Otherwise every seat would see, for a moment, the window that follows (and its whole lead)
 * before the beats that lead to it.
 */

const turn: Decision = { id: 'd1', kind: 'phase', owner: 'ge', deadlineClass: 'turn', data: {} };
const sniperCheck: Decision = { id: 'd2', kind: CZ_WINDOW, owner: 'ru', deadlineClass: 'window', data: { window: 'sniperCheck', fallback: {} } };
const NAMES: Record<string, string> = { ru: 'alice', ge: 'carol' };

/** The board: reports after drawing, as `GameScreen` does. */
function Board({ seq, resolving, owner, onShown }: { seq: number; resolving: boolean; owner: string | null; onShown(x: ShownReport): void }) {
  useEffect(() => onShown({ resolving, owner, seq }), [resolving, owner, seq, onShown]);
  return null;
}

const bars: string[] = [];
/** The match page: the bar from the board's report and the latest position, as `OnlineMatchBody` builds it. */
function Page({ seq, latest, left, board }: { seq: number; latest: Decision; left: number; board: { resolving: boolean; owner: string | null } }) {
  const [report, setReport] = useState<ShownReport | null>(null);
  const onShown = useCallback((x: ShownReport) => setReport(x), []);
  const shown = boardShown(report, seq);
  bars.push(playBar({ resolving: shown.resolving, shownOwner: shown.owner, mySide: 'ru', decision: latest, left, window: latest.kind === CZ_WINDOW, seatName: (s) => NAMES[s]!, sideName: (s) => s }));
  return createElement(Board, { seq, onShown, ...board });
}

describe('the bar never reads a new position before the board has reported on it (A12.1 footnote 18, A14.4)', () => {
  it('an attack that opens a Check window: "Waiting for carol" while its beats play, then the window with the time left to act', () => {
    const root = createRoot(document.createElement('div'));
    act(() => root.render(createElement(Page, { seq: 10, latest: turn, left: 590_000, board: { resolving: false, owner: 'ge' } })));
    bars.length = 0;
    // The attack and the window it opens arrive: the board starts on the beats (its report follows its first draw).
    act(() => root.render(createElement(Page, { seq: 20, latest: sniperCheck, left: 16_000, board: { resolving: true, owner: 'ge' } })));
    expect(bars.length).toBeGreaterThan(1);
    expect(new Set(bars)).toEqual(new Set(['Waiting for carol']));
    bars.length = 0;
    // The beats have played: the window is on the board.
    act(() => root.render(createElement(Page, { seq: 20, latest: sniperCheck, left: 5_900, board: { resolving: false, owner: 'ru' } })));
    expect(bars[bars.length - 1]).toBe('A fixed wait for your Sniper choice · 6s');
    act(() => root.unmount());
  });

  it('a report about an earlier position is read as still revealing; none yet, likewise', () => {
    expect(boardShown({ resolving: false, owner: 'ge', seq: 10 }, 20)).toEqual({ resolving: true, owner: 'ge' });
    expect(boardShown({ resolving: false, owner: 'ru', seq: 20 }, 20)).toEqual({ resolving: false, owner: 'ru' });
    expect(boardShown(null, 20)).toEqual({ resolving: true, owner: null });
  });
});
