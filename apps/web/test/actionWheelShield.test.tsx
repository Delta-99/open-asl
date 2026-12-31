// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { ActionWheel, action } from '../src/board/ActionWheel';

vi.mock('../src/audio/engine', () => ({ playSfx: () => {} }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/**
 * While the action wheel is up, a press anywhere else only closes it: the click that dismisses the wheel must never
 * also reach the map, a counter or a button under it and give an order there.
 */
let root: Root | null = null;
let host: HTMLDivElement | null = null;
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = host = null;
});

function mount(props: { onClose(): void; onSelect?(): void; items?: boolean }) {
  host = document.createElement('div');
  document.body.appendChild(host);
  // Something under the wheel that acts on a press: the map canvas listens to raw pointer events, the HUD to clicks.
  const map = document.createElement('canvas');
  const button = document.createElement('button');
  document.body.append(map, button);
  const hits: string[] = [];
  for (const type of ['pointerdown', 'pointerup', 'click', 'contextmenu']) map.addEventListener(type, () => hits.push(`map:${type}`));
  button.addEventListener('click', () => hits.push('button:click'));
  root = createRoot(host);
  act(() =>
    root!.render(
      createElement(ActionWheel, { at: { x: 100, y: 100 }, title: 'yM5', items: props.items === false ? [] : [action('Fire', props.onSelect ?? (() => {}))], onClose: props.onClose }),
    ),
  );
  const fire = (el: Element, type: string, init: EventInit = {}) => {
    const e = new Event(type, { bubbles: true, cancelable: true, ...init });
    act(() => {
      el.dispatchEvent(e);
    });
    return e;
  };
  const press = (el: Element) => ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach((t) => fire(el, t));
  return { map, button, hits, fire, press };
}

describe('the action wheel shields what lies under it', () => {
  it('a click on the map closes the wheel and reaches nothing else', () => {
    const onClose = vi.fn();
    const { map, hits, press } = mount({ onClose });
    press(map);
    expect(hits).toEqual([]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('a click on a button outside the board closes the wheel and does not press the button', () => {
    const onClose = vi.fn();
    const { button, hits, press } = mount({ onClose });
    press(button);
    expect(hits).toEqual([]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('a right click elsewhere closes it and opens no other menu', () => {
    const onClose = vi.fn();
    const { map, hits, fire } = mount({ onClose });
    fire(map, 'pointerdown');
    const e = fire(map, 'contextmenu');
    expect(e.defaultPrevented).toBe(true);
    expect(hits).toEqual([]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('an entry on the wheel is still chosen', () => {
    const onClose = vi.fn();
    const onSelect = vi.fn();
    const { press } = mount({ onClose, onSelect });
    press(document.querySelector('.aw-item')!);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('the release of the press that opened the wheel (a long press) still reaches the map, and the wheel stays', () => {
    const onClose = vi.fn();
    const { map, hits, fire } = mount({ onClose });
    fire(map, 'pointerup');
    fire(map, 'click');
    expect(hits).toEqual(['map:pointerup', 'map:click']);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('a context menu the map already swallowed (a touch screen long-press) leaves the wheel open', () => {
    const onClose = vi.fn();
    const { map } = mount({ onClose });
    // The map's own window listener, registered before the wheel's, cancels the browser's long-press menu.
    const e = new Event('contextmenu', { bubbles: true, cancelable: true });
    e.preventDefault();
    act(() => {
      map.dispatchEvent(e);
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('the "nothing to do" note shields the same way', () => {
    const onClose = vi.fn();
    const { map, hits, press } = mount({ onClose, items: false });
    press(map);
    expect(hits).toEqual([]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('the "nothing to do" note goes on its own though the screen under it re-renders (a new onClose each time)', () => {
    // The game screen re-renders every second (a clock) and hands the note a fresh closure each time: had each render
    // restarted the note's timer, it would stay up for good, and its shield would swallow the next click on the panel.
    vi.useFakeTimers();
    try {
      host = document.createElement('div');
      document.body.appendChild(host);
      root = createRoot(host);
      let closed = 0;
      const render = () => act(() => root!.render(createElement(ActionWheel, { at: { x: 100, y: 100 }, title: 'uC1', items: [], onClose: () => (closed += 1) })));
      render();
      for (let i = 0; i < 5; i++) {
        act(() => {
          vi.advanceTimersByTime(1000);
        });
        render();
      }
      expect(closed).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });
});

