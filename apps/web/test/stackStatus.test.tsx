// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { act as reactAct, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { UNKNOWN_DEF, UNKNOWN_DEF_ID, concealmentModule, moveState, redactState, sk2CoreModules, sk3CoreModules } from '@asl/rules';
import { GE_VS_BR, RU_VS_GE, makeEngine } from '../../../packages/rules/test/fixtures';
import type { Action, GameState } from '@asl/engine';
import { DEMO_VEHICLES_SCENARIO, fixtureActions, newGame, scenarioById } from '@asl/content';
import { StackPeek } from '../src/board/StackPeek';
import { StackInspector } from '../src/panels/StackInspector';
import { StunCase } from '../src/game/StunCase';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** The rendered element's root, for a test that looks at markup rather than text. */
function renderHost(el: ReturnType<typeof createElement>): HTMLElement {
  const host = document.createElement('div');
  const root = createRoot(host);
  reactAct(() => root.render(el));
  return host;
}

function render(el: ReturnType<typeof createElement>): string {
  const host = document.createElement('div');
  const root = createRoot(host);
  reactAct(() => root.render(el));
  const text = host.textContent ?? '';
  reactAct(() => root.unmount());
  return text;
}

describe('Gun status in the stack views', () => {
  it.each(['first', 'final'])('a crew that forfeited its own FP shows only its %s fire marker (#346)', (mode) => {
    const { engine, state } = makeEngine({
      scenario: GE_VS_BR, extra: sk2CoreModules,
      pieces: [{ id: 'c', def: 'ge.228c', side: 'ge', hex: 'yK5', tags: { firedSw: true, firedSwAs: mode, ownFpForfeit: true } }],
    });
    const card = render(createElement(StackPeek, { env: engine.env(state), hex: 'yK5', at: { x: 10, y: 10 }, bounds: { w: 800, h: 600 } }));
    expect(card).toContain(mode === 'first' ? 'First Fire' : 'Final Fire');
    expect(card).not.toContain('own FP may still fire');
    expect(card).not.toContain('Prep Fire');
  });

  it('shows the limited ammo a Gun has run out of (SK4 6.2) in the tray and the map card', () => {
    const { engine, state } = makeEngine({
      scenario: GE_VS_BR,
      extra: sk2CoreModules,
      pieces: [
        { id: 'c1', def: 'ge.228c', side: 'ge', hex: 'yK5' },
        { id: 'g75', def: 'ge.AT75L', side: 'ge', heldBy: 'c1', tags: { ca: 0, ammoOut: 'HEAT,APCR' } },
      ],
    });
    const env = engine.env(state);
    const tray = render(createElement(StackInspector, { env, hex: 'yK5', selected: new Set(), onToggle: () => {} }));
    expect(tray).toContain('Out of HEAT, APCR');
    const card = render(createElement(StackPeek, { env, hex: 'yK5', at: { x: 10, y: 10 }, bounds: { w: 800, h: 600 } }));
    expect(card).toContain('out of HEAT, APCR');
  });
});

describe('a Stunned vehicle in the stack views', () => {
  it('writes a Stun in title case, kept out of the capitals, and a STUN in capitals, in the map card and the tray (SK4 7.10; ASLRB D5.34)', () => {
    const { engine, state: s0 } = newGame(DEMO_VEHICLES_SCENARIO, 'stun', { los: 'grid' });
    const v = Object.values(s0.pieces).find((p) => p.defId === 'am.M4A3')!;
    // [tags, the label in the card and the tray, the words kept out of the capitals]
    const cases = [
      [{ stun: 'fresh' }, 'Stunned', ['Stunned']],
      [{ stun: 'plus1' }, 'Stun +1', ['Stun']],
      [{ stun: 'fresh', stunRecall: true, recall: true }, 'STUNNED', []],
      [{ stun: 'plus1', stunRecall: true, recall: true }, 'STUN +1', []],
    ] as const;
    for (const [tags, label, kept] of cases) {
      const stun = JSON.stringify(tags);
      const state: GameState = { ...s0, pieces: { ...s0.pieces, [v.id]: { ...v, loc: { kind: 'hex', hex: 'yP5' }, tags: { ...v.tags, vca: 0, ca: 0, ...tags } } } };
      const env = engine.env(state);
      const card = renderHost(createElement(StackPeek, { env, hex: 'yP5', at: { x: 10, y: 10 }, bounds: { w: 800, h: 600 } }));
      expect(card.querySelector('.peek-status')?.textContent?.split(' · '), stun).toContain(label);
      expect([...card.querySelectorAll('.peek-status .keep-case')].map((e) => e.textContent), stun).toEqual(kept);
      const tray = renderHost(createElement(StackInspector, { env, hex: 'yP5', selected: new Set(), onToggle: () => {} }));
      expect(tray.querySelector('.tag-stun')?.textContent, stun).toBe(label);
      expect([...tray.querySelectorAll('.tag-stun .keep-case')].map((e) => e.textContent), stun).toEqual(kept);
    }
  });

  it('keeps a title-case Stun out of the capitals inside a longer line, and leaves a STUN alone', () => {
    const words = (text: string) => [...renderHost(createElement(StunCase, { text })).querySelectorAll('.keep-case')].map((e) => e.textContent);
    expect(words('Stun')).toEqual(['Stun']);
    expect(words('Immobilized · Stun · crew Stunned')).toEqual(['Stun', 'Stunned']);
    expect(words('STUN')).toEqual([]);
    expect(words('STUNNED · STUN +1')).toEqual([]);
    expect(words('DESTROYED')).toEqual([]);
    expect(renderHost(createElement(StunCase, { text: 'Immobilized · Stun' })).textContent).toBe('Immobilized · Stun');
  });
});

describe('a concealed enemy stack', () => {
  it('reads as one "?" over the number of counters beneath it, not as a count of "?" counters (SK4 8.3, ASLRB A12.1)', () => {
    const { engine, state } = makeEngine({
      scenario: { ...RU_VS_GE, ssr: [{ module: 'concealment', params: {}, text: 'Concealment' }] },
      extra: [...sk2CoreModules, ...sk3CoreModules, concealmentModule],
      counters: { [UNKNOWN_DEF_ID]: UNKNOWN_DEF },
      terrain: { yK5: { terrain: 'building-stone', buildingId: 'b' } },
      pieces: [
        { id: 'a', def: 'ru.447', side: 'ru', hex: 'yK5', tags: { concealed: true } },
        { id: 'b', def: 'ru.447', side: 'ru', hex: 'yK5', tags: { concealed: true } },
        { id: 'g', def: 'ge.467', side: 'ge', hex: 'yK8' },
      ],
    });
    const env = engine.env(redactState(engine, state, 'ge'));
    const card = render(createElement(StackPeek, { env, hex: 'yK5', at: { x: 10, y: 10 }, bounds: { w: 800, h: 600 } }));
    expect(card).toContain('one "?" over 2 counters');
    // The card's count is the stack's height at the table: the "?" and the two beneath it.
    expect(card).toContain('3 counters');
    expect(card).not.toMatch(/stack of \d+ counter/);
    const tray = render(createElement(StackInspector, { env, hex: 'yK5', selected: new Set(), onToggle: () => {} }));
    expect(tray).toContain('one "?" over 2 counters');
  });
});

describe('mixed concealment (#351)', () => {
  it('limits the inspection warning to the concealed portion and still lists the visible squad', () => {
    const { engine, state } = makeEngine({
      scenario: { ...RU_VS_GE, ssr: [{ module: 'concealment', params: {}, text: 'Concealment' }] },
      extra: [...sk2CoreModules, ...sk3CoreModules, concealmentModule], counters: { [UNKNOWN_DEF_ID]: UNKNOWN_DEF },
      pieces: [
        { id: 'hidden', def: 'ru.447', side: 'ru', hex: 'yK5', tags: { concealed: true } },
        { id: 'visible', def: 'ru.458', side: 'ru', hex: 'yK5' },
        { id: 'enemy', def: 'ge.467', side: 'ge', hex: 'yK8' },
      ],
    });
    const env = engine.env(redactState(engine, state, 'ge'));
    const card = render(createElement(StackPeek, { env, hex: 'yK5', at: { x: 10, y: 10 }, bounds: { w: 800, h: 600 } }));
    expect(card).toContain('4-5-8');
    expect(card).not.toContain('4-4-7');
    expect(card).toContain('concealed part of stack: one "?" over 1 counter');
    expect(card).toContain('only counters beneath "?" cannot be inspected');
  });
});

describe('Gun movement in the stack views (ASLRB C10.1, C10.2, C10.5)', () => {
  /** The towing test bed after a fixture, with a submit that answers the DEFENDER's First Fire asks with a pass. */
  function towBed(id: string) {
    const g = newGame(scenarioById('asl-testbed-towing')!, 'towing-view');
    let state = g.state;
    for (const a of fixtureActions(g.engine, state, id)) state = g.engine.submit(state, a).state;
    const submit = (s0: GameState, a: Record<string, unknown>) => {
      let s = s0;
      const d = g.engine.currentDecision(s)!;
      s = g.engine.submit(s, { ...a, side: d.owner, decisionId: d.id } as Action).state;
      for (let i = 0; i < 12 && g.engine.currentDecision(s)?.owner === 'ru'; i++) {
        const r = g.engine.currentDecision(s)!;
        s = g.engine.submit(s, { type: 'defPass', side: r.owner, decisionId: r.id } as Action).state;
      }
      return s;
    };
    const piece = (s: GameState, def: string, n = 1) => Object.values(s.pieces).filter((p) => p.defId === def).sort((a, b) => (a.id < b.id ? -1 : 1))[n - 1]!;
    return { g, state, submit, piece };
  }

  it('a limbered Gun shows its limbered side and "Limbered"; hooked up, "In tow" in place of "Passenger" (its crew still a Passenger)', () => {
    const { g, state, submit, piece } = towBed('tow-hook');
    const inf = piece(state, 'ge.INF75');
    const opel = piece(state, 'ge.opel', 2);
    const tray = (s: GameState) => renderHost(createElement(StackInspector, { env: g.engine.env(s), hex: 'uC4', selected: new Set(), onToggle: () => {} }));
    const before = tray(state);
    expect(before.textContent).toContain('Limbered');
    expect([...before.querySelectorAll('img')].map((i) => i.getAttribute('src')).some((src) => src?.endsWith('geINF75-l.webp'))).toBe(true);
    let s = submit(state, { type: 'vmove.begin', vehicle: opel.id });
    s = submit(s, { type: 'tow.hook', vehicle: opel.id, gun: inf.id, load: true });
    if (moveState(g.engine.env(s))) s = submit(s, { type: 'vmove.end' });
    expect(s.pieces[inf.id]!.tags['inTow']).toBe(true);
    const after = tray(s).textContent ?? '';
    expect(after).toContain('In tow');
    expect(after.split('Passenger').length - 1).toBe(1);
    const card = render(createElement(StackPeek, { env: g.engine.env(s), hex: 'uC4', at: { x: 10, y: 10 }, bounds: { w: 800, h: 600 } }));
    expect(card).toContain('in tow: moves and dies with its vehicle');
    expect(card).toContain('limbered: fires only if it has Limbered Fire');
  });

  it('a porteed Gun reads "En portee" in the tray and on the map card', () => {
    const { g, state, submit, piece } = towBed('tow-portee');
    const pak = piece(state, 'ge.AT37L');
    const crew = state.pieces[(pak.loc as { by: string }).by]!;
    const opel = piece(state, 'ge.opel', 1);
    let s = submit(state, { type: 'move.portee', crew: crew.id, vehicle: opel.id });
    if (moveState(g.engine.env(s))) s = submit(s, { type: 'move.end' });
    expect(s.pieces[pak.id]!.tags['portee']).toBe(opel.id);
    const tray = render(createElement(StackInspector, { env: g.engine.env(s), hex: 'uC5', selected: new Set(), onToggle: () => {} }));
    expect(tray).toContain('En portee');
    const card = render(createElement(StackPeek, { env: g.engine.env(s), hex: 'uC5', at: { x: 10, y: 10 }, bounds: { w: 800, h: 600 } }));
    expect(card).toContain('en portee: its CA turns with the vehicle');
  });
});

describe('a vehicle that fired Bounding First Fire with its MA and its MGs', () => {
  it('names each weapon that fired, and wears one Bounding Fire counter (no two marker images of one kind)', () => {
    const { engine, state } = makeEngine({
      scenario: RU_VS_GE,
      extra: [...sk2CoreModules, ...sk3CoreModules],
      pieces: [{ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yK5', tags: { vca: 0, ca: 0, bff: true } }],
    });
    const s: GameState = { ...state, pieces: Object.fromEntries(Object.entries(state.pieces).map(([id, p]) => [id, id.startsWith('pz.') ? { ...p, tags: { ...p.tags, fire: 'bff' } } : p])) };
    expect(Object.keys(s.pieces).filter((id) => id.startsWith('pz.')).length).toBeGreaterThanOrEqual(2);
    const errors: unknown[] = [];
    const was = console.error;
    console.error = (...a: unknown[]) => void errors.push(a);
    try {
      const host = renderHost(createElement(StackPeek, { env: engine.env(s), hex: 'yK5', at: { x: 10, y: 10 }, bounds: { w: 800, h: 600 } }));
      const srcs = [...host.querySelectorAll('.peek-markers img')].map((i) => i.getAttribute('src'));
      expect(srcs.length).toBeGreaterThan(0);
      expect(new Set(srcs).size).toBe(srcs.length);
      expect(host.textContent).toContain('BMG');
    } finally {
      console.error = was;
    }
    expect(errors.map(String).join('\n')).not.toMatch(/same key/);
  });
});
