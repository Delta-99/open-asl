// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { FULL_ASL_RELEASED, rulesetsFor } from '@asl/platform';

vi.mock('../src/lobby-v2/ruleset', () => ({ useRulesets: () => rulesetsFor(false) }));
const { RulesetGate } = await import('../src/lobby-v2/RulesetGate');

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | null = null;
afterEach(() => {
  act(() => root?.unmount());
  root = null;
});

describe('the ruleset gate once Full ASL is released', () => {
  it('shows Full ASL as available now, not in development', () => {
    expect(FULL_ASL_RELEASED).toBe(true);
    sessionStorage.clear();
    const host = document.createElement('div');
    root = createRoot(host);
    act(() => root!.render(createElement(MemoryRouter, null, createElement(RulesetGate))));
    const fullAsl = [...host.querySelectorAll('.ruleset-option')].find((b) => b.textContent?.includes('Full ASL'));
    expect(fullAsl).toBeTruthy();
    expect((fullAsl as HTMLButtonElement).disabled).toBe(false);
    expect(fullAsl!.querySelector('.ruleset-option__status')!.textContent).toBe('Available now');
    expect(host.textContent).not.toMatch(/in development/i);
  });
});
