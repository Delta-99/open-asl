// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { COUNTERS } from '@asl/content';
import { LMA_5 } from '../../../packages/content/src/scenarios/lma/lma5';
import { makeEngine } from '../../../packages/rules/test/fixtures';
import { StackPeek } from '../src/board/StackPeek';
import { StackInspector } from '../src/panels/StackInspector';
import { vcGroupOf } from '../src/game/vcGroup';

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

const force = (id: string) => LMA_5.forces.findIndex((f) => f.id === id);

/** LMA5: a 7-4-7 of Easy Company and one of Item Company in one hex, a Bazooka with the Item squad, a German squad. */
const env = () => {
  const { engine, state } = makeEngine({
    scenario: LMA_5,
    counters: COUNTERS,
    pieces: [
      { id: 'easy', def: 'am.747', side: 'am', hex: 'yK2', tags: { force: force('am-easy') } },
      { id: 'item', def: 'am.747', side: 'am', hex: 'yK2', tags: { force: force('am-item') } },
      { id: 'baz', def: 'am.BAZ44', side: 'am', heldBy: 'item', tags: { force: force('am-item') } },
      { id: 'speirs', def: 'am.L102', side: 'am', hex: 'yJ2', tags: { force: force('am-speirs') } },
      { id: 'ge', def: 'ge.467', side: 'ge', hex: 'yK5', tags: { force: force('ge-village') } },
    ],
  });
  return engine.env(state);
};

describe('the company a unit counts for in LMA5’s victory conditions is shown', () => {
  it('names the group of forces of each MMC and SMC, none for a weapon or a side without groups', () => {
    const e = env();
    const of = (id: string) => vcGroupOf(e, e.state.pieces[id]!);
    expect([of('easy'), of('item'), of('speirs'), of('baz'), of('ge')]).toEqual(['Easy Company', 'Item Company', 'Easy Company', null, null]);
  });

  it('on the stack card and in the stack inspector, so two squads of one hex can be told apart', () => {
    const e = env();
    act(() => root.render(createElement(StackPeek, { env: e, hex: 'yK2', at: { x: 10, y: 10 }, bounds: { w: 800, h: 600 } })));
    expect([...host.querySelectorAll('.peek-vc-group')].map((x) => x.textContent)).toEqual([' · Item Company', ' · Easy Company']);
    act(() => root.render(createElement(StackInspector, { env: e, hex: 'yK2', selected: new Set<string>(), onToggle: () => {}, actingSide: 'am' })));
    const groups = [...host.querySelectorAll('.vc-group')];
    expect(groups.map((x) => x.textContent).sort()).toEqual([' · Easy Company', ' · Item Company']);
    expect(groups[0]!.getAttribute('title')).toMatch(/^Counts for (Easy|Item) Company in the victory conditions$/);
  });
});
