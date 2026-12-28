// @vitest-environment jsdom
import { act as reactAct, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import type { Action, Piece, QueryEnv } from '@asl/engine';
import { concealmentModule, onceDrModule, sk2CoreModules, sk3CoreModules, type Statics } from '@asl/rules';
import { act, makeEngine } from '../../../packages/rules/test/fixtures';
import type { Session } from '../src/game/session';

vi.mock('../src/board/BoardView', () => ({
  BoardView: ({ onHexContextMenu, onHexHover }: {
    onHexContextMenu(hex: string, at: { x: number; y: number }): void;
    onHexHover(hex: string, at: { x: number; y: number }): void;
  }) => <button onContextMenu={() => onHexContextMenu('yK5', { x: 420, y: 360 })} onMouseOver={() => onHexHover('yK5', { x: 420, y: 360 })}>K5</button>,
}));
vi.mock('../src/board/StackPeek', async (original) => ({
  ...await original<typeof import('../src/board/StackPeek')>(),
  StackPeek: ({ env, interactive }: { env: QueryEnv; interactive?: { onChitContextMenu(p: Piece, at: { x: number; y: number }): void } }) =>
    <button onContextMenu={() => interactive?.onChitContextMenu(env.state.pieces['mg']!, { x: 420, y: 360 })}>MG counter</button>,
}));
const { GameScreen } = await import('../src/GameScreen');
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let cleanup: (() => Promise<void>) | undefined;
afterEach(async () => { await cleanup?.(); cleanup = undefined; localStorage.clear(); });

async function mountGame() {
  const { engine, state } = makeEngine({
    // The same interrupt as S64 SSR 3, made available in turn 1 to keep the fixture small.
    scenario: {
      firstSide: 'ja',
      sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 5 }, { side: 'ja', name: 'Japanese', nationality: 'ja', elr: 4 }],
      ssr: [{ module: 'once-dr', params: { side: 'am', phase: 'RPh', phaseOf: 'ja', fromTurn: 1, effect: { kind: 'leaderHalt', side: 'ja', leader: 'ja.L101' }, rule: 'SSR 3' }, text: 'The American player may attempt to halt the Japanese 10-1 leader’s stack.' }],
    },
    extra: [...sk2CoreModules, ...sk3CoreModules, concealmentModule, onceDrModule],
    startPhase: 'RPh',
    pieces: [
      { id: 'squad', def: 'am.747', side: 'am', hex: 'yK5' },
      { id: 'mg', def: 'am.MMG', side: 'am', heldBy: 'squad', tags: { malf: true } },
      { id: 'enemy', def: 'ja.447', side: 'ja', hex: 'yA1' },
    ],
    dice: [1],
  });
  let latest = state;
  let send!: (a: Omit<Action, 'side' | 'decisionId'>) => void;
  const orders: string[] = [];
  function Game() {
    const [current, setCurrent] = useState(latest);
    send = (a) => { orders.push(a.type as string); latest = act(engine, current, a).state; setCurrent(latest); };
    const session: Session = {
      state: current, engine, log: [], undo: () => {}, canUndo: false, actionCount: 1, replayError: null, mySide: 'am',
      check: (a) => { const d = engine.currentDecision(current)!; return engine.validate(current, { ...a, side: d.owner, decisionId: d.id } as Action); },
      act: (a) => { send(a); return null; },
    };
    return <GameScreen scenario={(engine.statics as Statics).scenario} session={session} viewKey="once-dr-orders" onQuit={() => {}} />;
  }
  localStorage.setItem('asl.sideCollapsed', '1');
  const host = document.createElement('div'); document.body.appendChild(host);
  const root = createRoot(host);
  cleanup = async () => { await reactAct(() => root.unmount()); host.remove(); };
  await reactAct(() => root.render(<Game />));
  const button = (label: string) => [...host.querySelectorAll('button')].find(b => b.textContent === label)!;
  const wheel = (label: string) => [...host.querySelectorAll<HTMLButtonElement>('.aw-item')].find(b => b.querySelector('.aw-label')?.textContent === label)!;
  const context = async (label: string) => reactAct(() => button(label).dispatchEvent(new MouseEvent('contextmenu', { bubbles: true })));
  return { host, engine, state: () => latest, send: (a: Omit<Action, 'side' | 'decisionId'>) => reactAct(() => send(a)), orders, button, wheel, context };
}

it('directs the hex menu to the pending SSR, then permits repair when the American Rally actions begin (#373)', async () => {
  const g = await mountGame();
  expect(g.engine.currentDecision(g.state())).toMatchObject({ kind: 'onceDr', owner: 'am' });
  expect(document.documentElement.classList.contains('side-collapsed')).toBe(false);
  await g.context('K5');
  expect(g.wheel('Resolve SSR 3 first')).toBeDefined();
  expect(g.wheel('Repair…')).toBeUndefined();
  expect(g.host.textContent).not.toContain('cannot answer');
  await reactAct(() => g.wheel('Resolve SSR 3 first').click());
  expect(g.orders).toEqual([]);
  expect(g.host.textContent).toContain('Answer this choice before continuing the phase.');
  await reactAct(() => g.button('Not this turn').click());
  expect(g.engine.currentDecision(g.state())).toMatchObject({ kind: 'phase', owner: 'ja' });
  await g.send({ type: 'endPhase' });
  expect(g.engine.currentDecision(g.state())).toMatchObject({ kind: 'phase', owner: 'am' });
  await g.context('K5');
  const repair = g.wheel('Repair…');
  expect(repair).toBeDefined();
  await reactAct(() => repair.click());
  const choice = g.host.querySelector<HTMLButtonElement>('.aw-item')!;
  expect(choice.disabled).toBe(false);
  await reactAct(() => choice.click());
  expect(g.orders.at(-1)).toBe('rally.repair');
  expect(g.state().pieces['mg']!.tags['malf']).toBeUndefined();
});

it('toggles counter Fade with F, while ignoring typing and modified shortcuts', async () => {
  const g = await mountGame();
  const fade = g.host.querySelector<HTMLButtonElement>('[aria-label="Toggle counter transparency"]')!;
  const press = (key: string, options: KeyboardEventInit = {}) => reactAct(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...options }));
  });

  expect(fade.getAttribute('aria-pressed')).toBe('false');
  press('f');
  expect(fade.getAttribute('aria-pressed')).toBe('true');
  press('F');
  expect(fade.getAttribute('aria-pressed')).toBe('false');

  press('f', { ctrlKey: true });
  press('f', { metaKey: true });
  press('f', { altKey: true });
  expect(fade.getAttribute('aria-pressed')).toBe('false');

  const input = document.createElement('input');
  g.host.append(input);
  reactAct(() => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', bubbles: true })));
  expect(fade.getAttribute('aria-pressed')).toBe('false');
});

it('directs the individual MG counter menu to the same pending SSR', async () => {
  const g = await mountGame();
  await reactAct(async () => {
    g.button('K5').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    await new Promise(resolve => setTimeout(resolve, 550));
  });
  await g.context('MG counter');
  expect(g.wheel('Resolve SSR 3 first')).toBeDefined();
  expect(g.wheel('Repair')).toBeUndefined();
  expect(g.host.textContent).not.toContain('cannot answer');
});
