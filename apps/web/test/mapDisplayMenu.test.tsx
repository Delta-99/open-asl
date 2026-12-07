// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MapDisplayMenu } from '../src/hud/MapDisplayMenu';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root;
let host: HTMLDivElement;
afterEach(() => { act(() => root.unmount()); host.remove(); });
function Harness() {
  const [units, setUnits] = useState(false);
  const [markers, setMarkers] = useState(false);
  const [objectives, setObjectives] = useState(false);
  const [control, setControl] = useState(false);
  return <><MapDisplayMenu
    unitsHidden={units} onToggleUnits={() => setUnits(!units)}
    markersHidden={markers} onToggleMarkers={() => setMarkers(!markers)}
    objectivesHidden={objectives} onToggleObjectives={() => setObjectives(!objectives)}
    controlMarkersHidden={control} onToggleControlMarkers={() => setControl(!control)}
  /><button id="outside">Other control</button></>;
}
function mount() {
  host = document.createElement('div'); document.body.appendChild(host);
  root = createRoot(host); act(() => root.render(<Harness />));
  return host.querySelector('button')!;
}
const checks = () => [...document.querySelectorAll<HTMLInputElement>('.map-display-menu input')];
const click = (el: HTMLElement) => act(() => el.click());

describe('Markers display dropdown', () => {
  it('toggles all four choices independently, stays open and remembers them when reopened', () => {
    const button = mount();
    click(button);
    expect(checks().map((c) => c.checked)).toEqual([true, true, true, true]);
    click(checks()[3]!);
    expect(checks().map((c) => c.checked)).toEqual([true, true, true, false]);
    click(checks()[2]!);
    click(checks()[3]!);
    expect(checks().map((c) => c.checked)).toEqual([true, true, false, true]);
    click(checks()[0]!); click(checks()[1]!);
    expect(checks().map((c) => c.checked)).toEqual([false, false, false, true]);
    expect(button.textContent?.trim()).toBe('Markers');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    click(button); click(button);
    expect(checks().map((c) => c.checked)).toEqual([false, false, false, true]);
  });

  it('keeps the panel mounted while a touch on a label transfers focus to its checkbox', () => {
    const button = mount(); click(button);
    act(() => checks()[0]!.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null })));
    expect(document.querySelector('.map-display-menu')).not.toBeNull();
    click(document.querySelectorAll<HTMLLabelElement>('.map-display-menu label')[3]!);
    expect(checks().map((c) => c.checked)).toEqual([true, true, true, false]);
  });

  it('focuses the first checkbox and restores focus to the trigger on Escape', () => {
    const button = mount(); click(button);
    expect(document.activeElement).toBe(checks()[0]);
    act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    expect(document.querySelector('.map-display-menu')).toBeNull();
    expect(document.activeElement).toBe(button);
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('closes on an outside pointer press or when focus leaves, without changing choices', () => {
    const button = mount(); click(button);
    act(() => document.getElementById('outside')!.dispatchEvent(new Event('pointerdown', { bubbles: true })));
    expect(document.querySelector('.map-display-menu')).toBeNull();
    click(button);
    expect(checks().every((c) => c.checked)).toBe(true);
    act(() => document.getElementById('outside')!.focus());
    expect(document.querySelector('.map-display-menu')).toBeNull();
  });
});
