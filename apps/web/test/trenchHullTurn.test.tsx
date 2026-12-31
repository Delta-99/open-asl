// @vitest-environment jsdom
import { act as reactAct } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import type { Action, GameState } from '@asl/engine';
import { fixtureActions, newGame, scenarioById } from '@asl/content';
import type { Session } from '../src/game/session';

/*
 * B27.52: "Any vehicle beneath a trench counter ... may not change its VCA or expend a Start MP." Its greyed "Turn hull
 * toward…" entry gives that reason, not "Start the vehicle first", which it never may.
 */
const target = { hex: '' };
vi.mock('../src/board/BoardView', () => ({
  BoardView: ({ onHexContextMenu }: { onHexContextMenu(hex: string, at: { x: number; y: number }): void }) => (
    <button onContextMenu={() => onHexContextMenu(target.hex, { x: 420, y: 360 })}>Map menu</button>
  ),
}));
const { GameScreen } = await import('../src/GameScreen');
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let cleanup: (() => Promise<void>) | undefined;
afterEach(async () => {
  await cleanup?.();
  cleanup = undefined;
});

const scenario = scenarioById('asl-testbed-motion')!;

it('a T-34 beneath a trench, taken up without its Start MP: "Turn hull toward…" is greyed with the B27.52 reason', async () => {
  const { engine, state: s0 } = newGame(scenario, 'trench-hull', { los: 'grid' });
  let s: GameState = s0;
  for (const a of fixtureActions(engine, s, 'motion-russian')) s = engine.submit(s, a).state;
  const t34 = Object.values(s.pieces).filter((p) => p.defId === 'ru.T34M41').sort((a, b) => (a.id < b.id ? -1 : 1))[0]!;
  const loc = t34.loc as Extract<typeof t34.loc, { kind: 'hex' }>;
  // Beneath a trench, as set up there (B27.51).
  s = { ...s, pieces: { ...s.pieces, [t34.id]: { ...t34, loc: { ...loc, pos: { ...(loc.pos ?? {}), ent: 'trench' } } as typeof t34.loc } } };
  const d = engine.currentDecision(s)!;
  expect(engine.validate(s, { type: 'vmove.start', vehicle: t34.id, side: d.owner, decisionId: d.id } as Action)).toMatch(/B27.52/);
  s = engine.submit(s, { type: 'vmove.begin', vehicle: t34.id, side: d.owner, decisionId: d.id } as Action).state;
  for (let x = engine.currentDecision(s); x?.kind === 'firstFire'; x = engine.currentDecision(s))
    s = engine.submit(s, { type: 'defPass', side: x.owner, decisionId: x.id } as Action).state;
  const st = s;
  const session: Session = {
    engine,
    state: st,
    log: [],
    undo: () => {},
    canUndo: false,
    actionCount: 1,
    replayError: null,
    check: (a) => {
      const dd = engine.currentDecision(st)!;
      return engine.validate(st, { ...a, side: dd.owner, decisionId: dd.id } as Action);
    },
    act: () => null,
  };
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  cleanup = async () => {
    await reactAct(() => root.unmount());
    host.remove();
  };
  await reactAct(() => root.render(<GameScreen scenario={scenario} session={session} viewKey="trench-hull" onQuit={() => {}} />));
  target.hex = loc.hex;
  await reactAct(() => [...host.querySelectorAll('button')].find((b) => b.textContent === 'Map menu')!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true })));
  const turn = [...host.querySelectorAll<HTMLButtonElement>('.aw-item')].find((b) => /^Turn hull toward/.test(b.querySelector('.aw-label')?.textContent ?? ''));
  expect(turn).toBeTruthy();
  expect(turn!.disabled || turn!.getAttribute('aria-disabled') === 'true').toBe(true);
  const hint = turn!.title || turn!.getAttribute('data-hint') || '';
  expect(hint).toBe('Beneath the trench: no VCA change (ASLRB B27.52)');
});
