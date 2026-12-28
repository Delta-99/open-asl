// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useCounterFade } from '../src/fx/settings';
import { SettingsPanel } from '../src/settings/SettingsPanel';
import { ShortcutsDialog } from '../src/panels/Shortcuts';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;
let current: ReturnType<typeof useCounterFade>;

function Harness() {
  current = useCounterFade();
  return null;
}

beforeEach(() => {
  localStorage.clear();
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() => root.render(createElement(Harness)));
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  localStorage.clear();
});

describe('counter transparency setting', () => {
  it('defaults to 20% transparency with the toggle off', () => {
    expect(current[0]).toBe(false);
    expect(current[2]).toBe(20);
  });

  it('persists the toggle and selected transparency from 20% through 100%', () => {
    act(() => current[1](true));
    act(() => current[3](100));
    expect(current[0]).toBe(true);
    expect(current[2]).toBe(100);
    expect(localStorage.getItem('asl.counterFade')).toBe('on');
    expect(localStorage.getItem('asl.counterTransparency')).toBe('100');
    act(() => current[3](20));
    expect(current[2]).toBe(20);
  });

  it('clamps values so transparency cannot be less than 20% or more than 100%', () => {
    act(() => current[3](0));
    expect(current[2]).toBe(20);
    act(() => current[3](120));
    expect(current[2]).toBe(100);
  });

  it('reads a saved transparency value and converts the previous opacity setting', () => {
    act(() => root.unmount());
    localStorage.setItem('asl.counterTransparency', '75');
    root = createRoot(host);
    act(() => root.render(createElement(Harness)));
    expect(current[2]).toBe(75);

    act(() => root.unmount());
    localStorage.removeItem('asl.counterTransparency');
    localStorage.setItem('asl.counterOpacity', '60');
    root = createRoot(host);
    act(() => root.render(createElement(Harness)));
    expect(current[2]).toBe(40);
  });

  it('shows a 20–100% transparency slider in Visuals settings', () => {
    act(() => root.render(createElement(SettingsPanel, {
      fx: 'full', onFx: () => {}, weatherFx: true, onWeatherFx: () => {},
      callStrip: true, onCallStrip: () => {}, stackCard: true, onStackCard: () => {},
      followAction: true, onFollowAction: () => {}, counterFadeAmount: 20,
      onCounterFadeAmount: () => {}, onClose: () => {},
    })));
    act(() => document.querySelector<HTMLButtonElement>('#settings-tab-Visuals')!.click());
    const slider = document.querySelector<HTMLInputElement>('#settings-panel-Visuals input[aria-label="Counter transparency"]')!;
    expect([slider.min, slider.max, slider.value]).toEqual(['20', '100', '20']);
  });

  it('lists F as the counter transparency shortcut', () => {
    act(() => root.render(createElement(ShortcutsDialog, { onClose: () => {} })));
    const row = [...document.querySelectorAll('tr')].find((tr) => tr.querySelector('kbd')?.textContent === 'F');
    expect(row?.textContent).toContain('Toggle counter transparency');
  });
});
