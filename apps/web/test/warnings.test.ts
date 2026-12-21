// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Warnings } from '../src/match/Warnings';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Two warnings at once (a refused move and a refused undo, say) share one column, so neither covers the other.
describe('Warnings', () => {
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
  });

  it('puts every warning shown in one column, in order', () => {
    act(() => root.render(createElement(Warnings, { items: ['Refused: not your move', null, false, 'Undo refused'] })));
    const columns = host.querySelectorAll('.save-warnings');
    expect(columns).toHaveLength(1);
    expect([...columns[0]!.querySelectorAll('.save-warning')].map((e) => e.textContent)).toEqual(['Refused: not your move', 'Undo refused']);
  });

  it('draws nothing when there is no warning', () => {
    act(() => root.render(createElement(Warnings, { items: [null, undefined, false, ''] })));
    expect(host.innerHTML).toBe('');
  });
});
