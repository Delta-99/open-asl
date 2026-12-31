// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { aslCoreModules, armoredCupolaDef, sk2CoreModules, sk3CoreModules, vehicleMgDefs, type CounterDef } from '@asl/rules';
import { COUNTERS, makeEngine } from '../../../packages/rules/test/fixtures';
import { StackInspector } from '../src/panels/StackInspector';

/*
 * The stack card of an Armored Cupola (ASLRB D9.5, D9.53): the engine plays it as Dug-In for what makes it an Immobile tank,
 * but it is a fortification, not a Dug-In AFV (D9.54), so its row shows no "Dug In" tag; a Dug-In tank's does.
 */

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

const DEF = armoredCupolaDef({ side: 'ge', count: 1, turretOf: 'ge.pzivf2', af: { front: 8, side: 8, rear: 8 }, crew: 'ge.228c' }, COUNTERS as Record<string, CounterDef>)!;
const scenario = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };
const { engine, state } = makeEngine({
  board: 'u',
  scenario: scenario as never,
  extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
  counters: { [DEF.id]: DEF, ...Object.fromEntries(vehicleMgDefs(DEF).map((m) => [m.id, m])) },
  pieces: [
    { id: 'c', def: DEF.id, side: 'ge', hex: 'uK5', tags: { vca: 0, ca: 0, dugIn: true } },
    { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uK7', tags: { vca: 0, ca: 0, dugIn: true } },
  ],
});
const env = engine.env(state);
const tags = (hex: string) => {
  act(() => root.render(createElement(StackInspector, { env, hex, selected: new Set(), onToggle: () => {}, actingSide: 'ge' })));
  return [...host.querySelectorAll('.tag')].map((x) => x.className);
};

describe('Armored Cupola stack card', () => {
  it('shows no Dug In tag for the cupola (D9.53), and one for a Dug-In tank (D9.54)', () => {
    expect(tags('uK5').some((c) => /\btag-dugIn\b/.test(c))).toBe(false);
    expect(tags('uK7').some((c) => /\btag-dugIn\b/.test(c))).toBe(true);
  });
});
