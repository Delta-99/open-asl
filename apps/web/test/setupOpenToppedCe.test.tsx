// @vitest-environment jsdom
import { act as reactAct, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import type { Action, GameState } from '@asl/engine';
import { newGame, scenarioById } from '@asl/content';
import type { Session } from '../src/game/session';

/*
 * An Open-Topped AFV "is CE unless beneath a BU, Shock, or Stun counter" (SK4 7.13; ASLRB D5.3). At setup it is placed CE,
 * as the setup panel says; "make BU" sets it up Buttoned Up, which the confirmed setup keeps.
 */
const board: { drop: ((hex: string, id: string) => void) | null; menu: ((hex: string, at: { x: number; y: number }) => void) | null } = { drop: null, menu: null };
vi.mock('../src/board/BoardView', () => ({
  BoardView: (props: { onDropPiece(hex: string, id: string): void; onHexContextMenu(hex: string, at: { x: number; y: number }): void }) => {
    board.drop = props.onDropPiece;
    board.menu = props.onHexContextMenu;
    return <div />;
  },
}));
const { GameScreen } = await import('../src/GameScreen');
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let cleanup: (() => Promise<void>) | undefined;
afterEach(async () => { await cleanup?.(); cleanup = undefined; });

async function setUp(buttonUp: boolean): Promise<{ s: GameState; spws: string[]; at: string }> {
  const scenario = scenarioById('asl-testbed-transports')!;
  const { engine, state: start } = newGame(scenario, 'setup-ot-ce', { los: 'grid' });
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
    return <GameScreen scenario={scenario} session={session} viewKey="setup-ot-ce" onQuit={() => {}} />;
  }
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  cleanup = async () => { await reactAct(() => root.unmount()); host.remove(); };
  await reactAct(() => root.render(<Game />));
  const map = (engine.env(start) as unknown as { statics: { map: { hex(h: string): { terrain: string; features: string[] } | undefined } } }).statics.map;
  const at = ['wE5', 'wE6', 'wF6', 'wG6', 'wD6', 'wC6', 'wE7', 'wF7'].find((h) => map.hex(h)?.terrain === 'open' && !map.hex(h)!.features.length)!;
  expect(at).toBeTruthy();
  const spws = Object.values(start.pieces).filter((p) => p.defId === 'ge.spw2511').map((p) => p.id).sort();
  await reactAct(() => board.drop!(at, spws[0]!));
  // The hex wheel offers the CE/BU switch: an Open-Topped vehicle starts CE, so it offers Button Up (SK4 7.7).
  const wheel = () => [...host.querySelectorAll<HTMLButtonElement>('.aw-item')];
  const label = (b: HTMLButtonElement) => b.querySelector('.aw-label')?.textContent ?? '';
  await reactAct(() => board.menu!(at, { x: 420, y: 360 }));
  const bu = wheel().find((b) => /Button Up$/.test(label(b)));
  expect(bu).toBeTruthy();
  if (buttonUp) {
    await reactAct(() => bu!.click());
    await reactAct(() => board.menu!(at, { x: 420, y: 360 }));
    expect(wheel().some((b) => /Go Crew Exposed$/.test(label(b)))).toBe(true);
  }
  await reactAct(() => board.menu!(at, { x: 420, y: 360 }));
  const auto = [...host.querySelectorAll<HTMLButtonElement>('.aw-item')].find((b) => b.querySelector('.aw-label')?.textContent === 'Auto-place the rest')!;
  await reactAct(() => auto.click());
  const confirm = [...host.querySelectorAll<HTMLButtonElement>('button')].find((b) => /^Confirm/.test(b.textContent ?? '') && !b.disabled)!;
  await reactAct(() => confirm.click());
  return { s: latest, spws, at };
}

it('an Open-Topped halftrack sets up CE by default', async () => {
  const { s, spws } = await setUp(false);
  expect(s.pieces[spws[0]!]!.tags['ce']).toBe(true);
});

it('and Buttoned Up when the player makes it BU', async () => {
  const { s, spws, at } = await setUp(true);
  expect(s.pieces[spws[0]!]!.loc).toMatchObject({ hex: at });
  expect(s.pieces[spws[0]!]!.tags['ce']).toBeFalsy();
});
