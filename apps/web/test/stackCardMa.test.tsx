// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { act as reactAct, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { COUNTERS as CONTENT } from '@asl/content';
import { AL_EXT, GYRO_EXT, aslCoreModules, vehicleFtDefs, piecesModule, redactState, sk2CoreModules, sk3CoreModules, turnModule } from '@asl/rules';
import { sk1CoreModules } from '../../../packages/rules/src/sk1';
import { makeEngine } from '../../../packages/rules/test/fixtures';
import { StackPeek } from '../src/board/StackPeek';
import { StackInspector } from '../src/panels/StackInspector';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function render(el: ReturnType<typeof createElement>): string {
  const host = document.createElement('div');
  const root = createRoot(host);
  reactAct(() => root.render(el));
  const text = host.textContent ?? '';
  reactAct(() => root.unmount());
  return text;
}

/*
 * The hover card's MA row (ASLRB D1.3: "Each armed vehicle has one MA ... shown as ... the appropriate acronym for its MA MG,
 * FT or ATR"; SK4 3.2): a vehicle whose MA is one of its MGs names that MG, not "none".
 */
const SIDES = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'br', name: 'British', nationality: 'br', elr: 3 }], forces: [] };
const card = (def: string, asl: boolean) => {
  const { engine, state } = makeEngine({
    board: 'u',
    scenario: { ...SIDES, ...(asl ? { ruleset: 'full-asl' } : {}) } as never,
    modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...(asl ? aslCoreModules : [])],
    counters: { [def]: CONTENT[def]!, ...Object.fromEntries(Object.entries(CONTENT).filter(([k]) => k.startsWith(`${def}.`))), ...Object.fromEntries(vehicleFtDefs(CONTENT[def] as never).map((f) => [f.id, f])) },
    pieces: [{ id: 'v', def, side: def.split('.')[0]!, hex: 'uO5', tags: { vca: 0, ca: 0 } }],
  });
  return render(createElement(StackPeek, { env: engine.env(state), hex: 'uO5', at: { x: 10, y: 10 }, bounds: { w: 800, h: 600 } }));
};

describe('the MA row of a vehicle card', () => {
  it('a MG that is the MA is named: the Mk VIB\'s CMG', () => {
    const text = card('br.mkvib', false);
    expect(text).toMatch(/MAits CMG/);
    expect(text).not.toMatch(/MAnone/);
  });

  it('a FT that is the MA is named with its FP, range and X#, and counted for VP: the PzKpfw III(Fl) is worth six (A26.212)', () => {
    const text = card('ge.pziiifl', true);
    expect(text).toMatch(/MAturret FT · 30 FP · range 1 · X11/);
    expect(text).toMatch(/worth 6 VP: 1 \+ MA 1 \+ AF 2 \+ crew 2/);
  });
});

describe('the crew row of a vehicle card with an Armor Leader (ASLRB D3.42)', () => {
  it("shows his Morale to his owner and the printed crew Morale to an opponent who does not know of him", () => {
    const def = 'ge.pzivf2';
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: { ...SIDES, ruleset: 'full-asl' } as never,
      modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
      counters: { 'ge.al91': { id: 'ge.al91', nationality: 'ge', kind: 'leader', morale: 9, brokenMorale: 9, leadership: -1, selfRally: true, noBrokenSide: true, armorLeader: true } as never },
      pieces: [{ id: 'v', def, side: 'ge', hex: 'uO5', tags: { vca: 0, ca: 0 } }],
    });
    const s = { ...state, ext: { ...state.ext, [AL_EXT]: { records: [{ id: '0:1', side: 'ge', def: 'ge.al91', force: 0, vehicle: 'v' }] } } };
    const printed = (CONTENT[def] as unknown as { crewMorale: number }).crewMorale;
    const at = (view: typeof s) => render(createElement(StackPeek, { env: engine.env(view), hex: 'uO5', at: { x: 10, y: 10 }, bounds: { w: 800, h: 600 } }));
    expect(at(redactState(engine, s, 'ge'))).toContain('morale 9');
    expect(at(redactState(engine, s, 'br'))).toContain(`morale ${printed}`);
    expect(at(redactState(engine, s, 'br'))).not.toContain('morale 9');
  });
});

describe('the tray tag of a Gyrostabilized vehicle (ASLRB D11.1)', () => {
  it('reads "Gyro", not a lone letter that could be taken for the vehicle\'s own letter', () => {
    const def = 'ge.pzivf2';
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: { ...SIDES, ruleset: 'full-asl' } as never,
      modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
      pieces: [{ id: 'v', def, side: 'ge', hex: 'uO5', tags: { vca: 0, ca: 0 } }],
    });
    const s = { ...state, ext: { ...state.ext, [GYRO_EXT]: { v: { side: 'ge' } } } };
    const host = document.createElement('div');
    const root = createRoot(host);
    reactAct(() => root.render(createElement(StackInspector, { env: engine.env(s), hex: 'uO5', selected: new Set(), onToggle: () => {} })));
    expect(host.querySelector('.tag-gyro')?.textContent).toBe('Gyro');
    reactAct(() => root.unmount());
  });
});
