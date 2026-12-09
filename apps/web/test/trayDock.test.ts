import { describe, expect, it } from 'vitest';
import { chooseTrayDock, sniperAvoidHexes, sniperAvoidWords } from '../src/fx/trayDock';
import type { BoardFx } from '../src/fx/useGameFx';

/*
 * The held Sniper toast and its card (ASLRB A14.2-A14.4) stand aside from the sequence they tell: the Sniper counter, the
 * target ring, the result word and the choice handles stay in view.
 */
const pane = { left: 0, top: 0, right: 1200, bottom: 800 };
const tray = { left: 14, top: 300, right: 334, bottom: 748 };

describe('chooseTrayDock', () => {
  it('stays on the left while nothing the sequence shows lies under it', () => {
    expect(chooseTrayDock('left', tray, pane, [{ x: 700, y: 200 }, { x: 900, y: 500 }])).toBe('left');
  });

  it('moves right when the target lies under it, and stays there while the right is clear', () => {
    expect(chooseTrayDock('left', tray, pane, [{ x: 200, y: 600 }])).toBe('right');
    const right = { left: 866, top: 300, right: 1186, bottom: 748 };
    expect(chooseTrayDock('right', right, pane, [{ x: 200, y: 600 }])).toBe('right');
  });

  it('a handle just outside its edge counts as covered (a ring or handle around it); covered on both sides, the fewer', () => {
    expect(chooseTrayDock('left', tray, pane, [{ x: 360, y: 500 }])).toBe('right');
    expect(chooseTrayDock('left', tray, pane, [{ x: 100, y: 400 }, { x: 150, y: 500 }, { x: 1000, y: 500 }])).toBe('right');
    expect(chooseTrayDock('left', tray, pane, [{ x: 100, y: 400 }, { x: 1000, y: 500 }])).toBe('left');
  });
});

describe('sniperAvoidHexes', () => {
  it('the Sniper counters, the line\'s ends, the ring, the words and the handles', () => {
    const fx: BoardFx[] = [
      { id: 1, kind: 'sniperLine', side: 'ru', from: 'uA1', hexside: 1, path: ['uA2', 'uA3', null], ring: true, color: 0, delay: 0 },
      { id: 2, kind: 'sniperRing', hex: 'uH5', color: 0, delay: 0 },
      { id: 3, kind: 'text', hex: 'uH4', text: 'PINNED', color: 0, delay: 0 },
      { id: 4, kind: 'burst', hex: 'uZ9', color: 0, delay: 0 },
    ];
    expect(sniperAvoidHexes({ sniperHexes: ['uK1', null], boardFx: fx, controls: [{ hex: 'uH6' }], highlights: ['uM1'] }).sort()).toEqual(['uA1', 'uA3', 'uH4', 'uH5', 'uH6', 'uK1', 'uM1']);
  });
});

describe('sniperAvoidWords', () => {
  it('a word on the board reaches out on both sides of its hex: the longer and the bigger, the further', () => {
    const fx: BoardFx[] = [
      { id: 1, kind: 'text', hex: 'uL10', text: 'NO TARGET → NEAREST', color: 0, delay: 0 },
      { id: 2, kind: 'text', hex: 'uP10', text: 'BROKEN', color: 0, delay: 0, big: true },
      { id: 3, kind: 'sniperRing', hex: 'uP10', color: 0, delay: 0 },
    ];
    const [a, b] = sniperAvoidWords(fx);
    expect(a!.hex).toBe('uL10');
    expect(a!.half).toBeGreaterThan(100);
    expect(b!.hex).toBe('uP10');
    expect(b!.half).toBeGreaterThan(50);
    expect(b!.rise).toBeGreaterThan(a!.rise);
  });

  it('with its ends counted, the word beside the tray\'s edge moves the tray, as the hex alone would not', () => {
    // The hex 80 px right of the tray's edge; its word reaches 120 px either side of it.
    const centre = { x: tray.right + 80, y: 600 };
    expect(chooseTrayDock('left', tray, pane, [centre])).toBe('left');
    expect(chooseTrayDock('left', tray, pane, [centre, { x: centre.x - 120, y: 570 }, { x: centre.x + 120, y: 570 }])).toBe('right');
  });
});
