// @vitest-environment jsdom
import { act as reactAct, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import type { Action, GameState } from '@asl/engine';
import { newGame, scenarioById } from '@asl/content';
import { VBM } from '@asl/rules';
import type { Session } from '../src/game/session';

/*
 * Q&A to A2.9 & D2.34: a vehicle may set up in Bypass. Its wheel at setup offers "set up in Bypass"; the choice is then made
 * on the map: a B handle on each corner that may be its CAFP, then (where two hexsides meet there) a › handle on the far
 * end of each hexside it may straddle. The pick shows on the setup panel, the wheel then offers "not in Bypass", and the
 * confirmed setup puts the vehicle in Bypass. Picked, it is drawn on that hexside before the setup is confirmed. Hexes are
 * named as the log names them, with the board letter on a map of several boards.
 */

type Control = { id: string; onClick(): void; hint?: string };
type Overlay = { controls?: Control[] };
const board: { state: GameState | null; overlay: Overlay | null; drop: ((hex: string, id: string) => void) | null; menu: ((hex: string, at: { x: number; y: number }) => void) | null } = { state: null, overlay: null, drop: null, menu: null };
vi.mock('../src/board/BoardView', () => ({
  BoardView: (props: { state: GameState; overlay: Overlay; onDropPiece(hex: string, id: string): void; onHexContextMenu(hex: string, at: { x: number; y: number }): void }) => {
    board.state = props.state;
    board.overlay = props.overlay;
    board.drop = props.onDropPiece;
    board.menu = props.onHexContextMenu;
    return <div />;
  },
}));
const { GameScreen } = await import('../src/GameScreen');
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let cleanup: (() => Promise<void>) | undefined;
afterEach(async () => { await cleanup?.(); cleanup = undefined; });

it('set up in Bypass draws its CAFP and hexside handles on the map, and the setup puts the vehicle in Bypass', async () => {
  const scenario = scenarioById('asl-testbed-transports')!;
  const { engine, state: start } = newGame(scenario, 'setup-bypass-handles', { los: 'grid' });
  expect(engine.currentDecision(start)).toMatchObject({ kind: 'setup', owner: 'ge' });
  let latest: GameState = start;
  function Game() {
    const [state, setState] = useState(latest);
    const session: Session = {
      engine, state, log: [], undo: () => {}, canUndo: false, actionCount: 1, replayError: null,
      check: (a) => { const d = engine.currentDecision(state)!; return engine.validate(state, { ...a, side: d.owner, decisionId: d.id } as Action); },
      act: (a) => {
        const d = engine.currentDecision(state)!;
        latest = engine.submit(state, { ...a, side: d.owner, decisionId: d.id } as Action).state;
        setState(latest);
        return null;
      },
    };
    return <GameScreen scenario={scenario} session={session} viewKey="setup-bypass-handles" onQuit={() => {}} />;
  }
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  cleanup = async () => { await reactAct(() => root.unmount()); host.remove(); };
  await reactAct(() => root.render(<Game />));
  const spw = Object.values(start.pieces).filter((p) => p.defId === 'ge.spw2511').map((p) => p.id).sort()[0]!;
  // wM10 is woods on board w.
  await reactAct(() => board.drop!('wM10', spw));
  const wheel = () => [...host.querySelectorAll<HTMLButtonElement>('.aw-item')];
  const label = (b: HTMLButtonElement) => b.querySelector('.aw-label')?.textContent ?? '';
  await reactAct(() => board.menu!('wM10', { x: 420, y: 360 }));
  const entry = wheel().find((b) => /^Set up in Bypass/i.test(label(b)))!;
  expect(entry.disabled).toBe(false);
  await reactAct(() => entry.click());
  // The CAFP corners.
  const corners = board.overlay!.controls?.filter((c) => /^vbms-\d$/.test(c.id)) ?? [];
  expect(corners.length).toBeGreaterThan(0);
  await reactAct(() => corners[0]!.onClick());
  // Where two hexsides meet at that corner, a › handle for each, and the B at the corner chosen.
  const sides = board.overlay!.controls?.filter((c) => /^vbms-\d-\d$/.test(c.id)) ?? [];
  if (sides.length) {
    expect(board.overlay!.controls?.some((c) => c.id === 'vbms-at')).toBe(true);
    await reactAct(() => sides[0]!.onClick());
  }
  // Picked: the handles go and the wheel offers "not in Bypass".
  expect(board.overlay!.controls?.some((c) => c.id.startsWith('vbms-')) ?? false).toBe(false);
  // Drawn in Bypass already: the board's state has the pending vehicle on its hexside.
  expect(board.state!.pieces[spw]!.tags[VBM]).toMatch(/^wM10:\d:\d$/);
  await reactAct(() => board.menu!('wM10', { x: 420, y: 360 }));
  expect(wheel().some((b) => /^not in Bypass/i.test(label(b)))).toBe(true);
  // Confirmed with the rest auto-placed, the vehicle sets up in Bypass of wM10.
  await reactAct(() => wheel().find((b) => label(b) === 'Auto-place the rest')!.click());
  const confirm = [...host.querySelectorAll<HTMLButtonElement>('button')].find((b) => /^Confirm/.test(b.textContent ?? '') && !b.disabled);
  expect(confirm).toBeTruthy();
  await reactAct(() => confirm!.click());
  expect(latest.pieces[spw]!.tags[VBM]).toMatch(/^wM10:\d:\d$/);
});
