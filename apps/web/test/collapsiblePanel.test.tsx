// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CollapsiblePanel } from '../src/panels/CollapsiblePanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | null = null;
let host: HTMLDivElement | null = null;

beforeEach(() => {
  localStorage.clear();
  host = document.createElement('div');
});

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  host?.remove();
  host = null;
});

describe('CollapsiblePanel', () => {
  it('opens by default, remembers being folded, and shows its peek while folded', () => {
    root = createRoot(host!);
    act(() => root!.render(
      <CollapsiblePanel storageKey="test.panel" title={<h3>Victory</h3>} peek="Americans win with no Good Order" >
        Full victory conditions
      </CollapsiblePanel>,
    ));

    const button = () => host!.querySelector<HTMLButtonElement>('.victory-head')!;
    expect(button().getAttribute('aria-expanded')).toBe('true');
    expect(host!.textContent).toContain('Full victory conditions');

    act(() => button().click());
    expect(button().getAttribute('aria-expanded')).toBe('false');
    expect(host!.textContent).toContain('Americans win with no Good Order');
    expect(host!.textContent).not.toContain('Full victory conditions');

    act(() => root!.unmount());
    root = createRoot(host!);
    act(() => root!.render(
      <CollapsiblePanel storageKey="test.panel" title={<h3>Victory</h3>} peek="Americans win with no Good Order">
        Full victory conditions
      </CollapsiblePanel>,
    ));
    expect(button().getAttribute('aria-expanded')).toBe('false');
    expect(host!.textContent).toContain('Americans win with no Good Order');
  });
});
