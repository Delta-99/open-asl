// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { FieldOfFireDialog } from '../src/game/FieldOfFireDialog';
import type { FieldOfFireChoice } from '../src/game/mgRules';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root;
afterEach(() => { act(() => root?.unmount()); });
const choices: FieldOfFireChoice[] = [{ weapon: 'mg', from: 'uP7', arcs: [
  { value: 0, hexes: ['uP6', 'uQ7'] }, { value: 1, hexes: ['uQ7', 'uQ8'] },
] }];
function render(options = choices) {
  const onFire = vi.fn();
  const onCancel = vi.fn();
  const decl = { units: ['squad'], sw: options.map((c) => c.weapon), target: 'uS6', snap: ['uS6', 'uR6'] as [string, string], mgCa: { other: 4 } };
  root = createRoot(document.createElement('div'));
  act(() => root.render(createElement(FieldOfFireDialog, { decl, choices: options, name: (id) => id, hexName: (h) => h.slice(1), onFire, onCancel })));
  const fire = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Fire')!;
  const radios = [...document.querySelectorAll<HTMLInputElement>('input[type=radio]')];
  return { onFire, onCancel, decl, fire, radios };
}

describe('Field of Fire confirmation', () => {
  it('waits for an explicit selection and submits the chosen arc with the original shot details', () => {
    const { onFire, decl, fire, radios } = render();
    expect(fire.disabled).toBe(true);
    expect(radios.every((r) => !r.checked)).toBe(true);
    act(() => fire.click());
    expect(onFire).not.toHaveBeenCalled();
    act(() => radios[1]!.click());
    expect(onFire).not.toHaveBeenCalled();
    expect(fire.disabled).toBe(false);
    act(() => fire.click());
    expect(onFire).toHaveBeenCalledExactlyOnceWith({ ...decl, mgCa: { other: 4, mg: 1 } });
  });

  it('requires a choice for every weapon in the fire group', () => {
    const { onFire, fire, radios } = render([...choices, { ...choices[0]!, weapon: 'second' }]);
    act(() => radios[1]!.click());
    expect(fire.disabled).toBe(true);
    act(() => radios[2]!.click());
    expect(fire.disabled).toBe(false);
    act(() => fire.click());
    expect(onFire.mock.calls[0]![0].mgCa).toEqual({ other: 4, mg: 1, second: 0 });
  });

  it('cancels without submitting a shot, including when Escape is pressed', () => {
    const { onFire, onCancel, radios } = render();
    act(() => radios[0]!.click());
    act(() => [...document.querySelectorAll('button')].find((b) => b.textContent === 'Cancel shot')!.click());
    expect(onCancel).toHaveBeenCalledTimes(1);
    act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(onFire).not.toHaveBeenCalled();
  });
});
