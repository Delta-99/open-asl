// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { SettingsPanel } from '../src/settings/SettingsPanel';
import { HEX_ROOM_MAX, setHexRoom, useHexRoom } from '../src/settings/hexRoom';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  act(() => setHexRoom(1));
  localStorage.clear();
});

/** The setting as a mounted component reads it. */
function shown(): () => number {
  let value = 0;
  const Probe = () => {
    value = useHexRoom();
    return null;
  };
  const probe = document.createElement('div');
  host.append(probe);
  const r = createRoot(probe);
  act(() => r.render(createElement(Probe)));
  return () => value;
}

describe('the Hex size setting', () => {
  it('is 100% until changed, moves in steps of 5% and stops at 150%', () => {
    const room = shown();
    expect(room()).toBe(1);
    act(() => setHexRoom(1.17));
    expect(room()).toBe(1.15);
    expect(localStorage.getItem('asl.hexRoom')).toBe('1.15');
    act(() => setHexRoom(9));
    expect(room()).toBe(HEX_ROOM_MAX);
    act(() => setHexRoom(0.4));
    expect(room()).toBe(1);
    act(() => setHexRoom(Number.NaN));
    expect(room()).toBe(1);
  });

  it('the Settings panel offers the slider and shows the value picked', () => {
    const room = shown();
    act(() =>
      root.render(
        createElement(SettingsPanel, {
          fx: 'full',
          onFx: () => {},
          weatherFx: true,
          onWeatherFx: () => {},
          callStrip: true,
          onCallStrip: () => {},
          stackCard: true,
          onStackCard: () => {},
          followAction: true,
          onFollowAction: () => {},
          onClose: () => {},
        }),
      ),
    );
    act(() => document.querySelector<HTMLButtonElement>('#settings-tab-Visuals')!.click());
    const slider = document.querySelector<HTMLInputElement>('#settings-panel-Visuals input[aria-label="Hex size"]')!;
    expect([slider.min, slider.max, slider.step, slider.value]).toEqual(['100', '150', '5', '100']);
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(slider, '130');
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(room()).toBe(1.3);
    expect(slider.value).toBe('130');
    expect(slider.nextElementSibling?.textContent).toBe('130%');
  });
});
