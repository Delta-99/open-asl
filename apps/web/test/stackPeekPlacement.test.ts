// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { GE_VS_BR, makeEngine } from '../../../packages/rules/test/fixtures';
import { StackPeek, placeStackPeek } from '../src/board/StackPeek';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('placeStackPeek', () => {
  it('places the card to the right of the pointer when there is room', () => {
    const pos = placeStackPeek({ x: 300, y: 200 }, { w: 240, h: 160 }, { left: 0, top: 0, right: 920, bottom: 540 });
    expect(pos.left).toBe(310);
    expect(pos.top).toBe(188);
    expect(pos.maxHeight).toBe(532);
    expect(pos.maxWidth).toBe(912);
  });

  it('flips to the left of the pointer near the right edge', () => {
    const pos = placeStackPeek({ x: 865, y: 200 }, { w: 340, h: 200 }, { left: 0, top: 0, right: 920, bottom: 540 });
    expect(pos.left).toBe(515);
    expect(pos.left + 340).toBeLessThanOrEqual(916);
  });

  it('clamps above the bottom edge including match-strip clearance', () => {
    // 540px pane minus 46px --strip-clear leaves bottom = 494
    const pos = placeStackPeek({ x: 865, y: 470 }, { w: 340, h: 356 }, { left: 0, top: 0, right: 920, bottom: 494 });
    expect(pos.top).toBe(134);
    expect(pos.top + 356).toBeLessThanOrEqual(490);
    expect(pos.maxHeight).toBe(486);
  });

  it('caps maxHeight and pins top when the card is taller than the playing area', () => {
    const pos = placeStackPeek({ x: 400, y: 250 }, { w: 340, h: 600 }, { left: 0, top: 0, right: 920, bottom: 320 });
    expect(pos.top).toBe(4);
    expect(pos.maxHeight).toBe(312);
  });

  it('clamps horizontally inside a narrow pane without overflowing either edge', () => {
    const pos = placeStackPeek({ x: 80, y: 120 }, { w: 340, h: 180 }, { left: 0, top: 0, right: 300, bottom: 400 });
    expect(pos.left).toBe(4);
    expect(pos.maxWidth).toBe(292);
  });

  it('respects non-zero left/top offsets when the board pane is scrolled past the viewport edge', () => {
    const pos = placeStackPeek({ x: 50, y: 40 }, { w: 240, h: 160 }, { left: 120, top: 80, right: 920, bottom: 500 });
    expect(pos.left).toBe(124);
    expect(pos.top).toBe(84);
  });
});

describe('StackPeek DOM placement', () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    host = document.createElement('div');
    host.style.setProperty('--strip-clear', '46px');
    document.body.append(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  it('reads --strip-clear and applies maxHeight and clamped top/left styles', () => {
    const { engine, state } = makeEngine({
      scenario: GE_VS_BR,
      pieces: [{ id: 'a', def: 'ge.467', side: 'ge', hex: 'yK5' }],
    });
    act(() =>
      root.render(
        createElement(StackPeek, {
          env: engine.env(state),
          hex: 'yK5',
          at: { x: 780, y: 580 },
          bounds: { w: 800, h: 600 },
        }),
      ),
    );
    const card = host.querySelector<HTMLDivElement>('.stack-peek')!;
    expect(card).toBeTruthy();
    // 600 - 46 (--strip-clear) - 8 (top+bottom 4px edge) = 546px maxHeight
    expect(card.style.maxHeight).toBe('546px');
    expect(parseFloat(card.style.left)).toBeLessThanOrEqual(800 - 240 - 4);
    expect(parseFloat(card.style.top)).toBeLessThanOrEqual(600 - 46 - 4);
  });
});
