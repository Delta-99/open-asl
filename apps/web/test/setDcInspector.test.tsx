// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { sk2CoreModules, sk3CoreModules } from '@asl/rules';
import { COUNTERS as CARDBOARD } from '@asl/content';
import { COUNTERS, GE_VS_BR, makeEngine } from '../../../packages/rules/test/fixtures';
import { StackInspector } from '../src/panels/StackInspector';

/* The stack card shows a Set DC on its Set side, the flipped DC counter (ASLRB A23.7), as the map and the stack peek do. */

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
});

COUNTERS['ge.DC'] = CARDBOARD['ge.DC']!;
const { engine, state } = makeEngine({
  scenario: GE_VS_BR,
  extra: [...sk2CoreModules, ...sk3CoreModules],
  pieces: [
    { id: 'set', def: 'ge.DC', side: 'ge', hex: 'yK5', tags: { dcSet: true } },
    { id: 'sq', def: 'ge.467', side: 'ge', hex: 'yK6' },
    { id: 'dc', def: 'ge.DC', side: 'ge', heldBy: 'sq' },
  ],
});
const env = engine.env(state);
const art = (hex: string) => {
  act(() => root.render(createElement(StackInspector, { env, hex, selected: new Set(), onToggle: () => {}, actingSide: 'ge' })));
  return [...host.querySelectorAll('li.piece img')].map((i) => i.getAttribute('src') ?? '');
};

describe('a Set DC in the stack card (ASLRB A23.7)', () => {
  it('shows the DC counter\'s back; a DC still carried shows its front', () => {
    expect(art('yK5')).toEqual([expect.stringMatching(/geDCb\.webp/)]);
    expect(art('yK6')).toContainEqual(expect.stringMatching(/geDC\.webp/));
  });
});
