// @vitest-environment jsdom
import { act as reactAct, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { fixtureActions, newGame, scenarioById } from '@asl/content';
import type { Session } from '../src/game/session';

/*
 * Bounding First Fire (SK4 3.3.2.2; ASLRB D3.3) is the moving vehicle's: a shot lined up from its "Bounding First Fire…"
 * wheel waits for a target hex only while that vehicle moves. Esc puts it down as the panel's Cancel does, and it is
 * gone once the vehicle's move is over or another vehicle moves, so a later click is never taken as its target.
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
/** Moves the mounted game on outside the screen (the engine, as the other seat's moves arrive). */
const drive: { to: ((f: (s: GameState) => GameState) => void) | null } = { to: null };
function submit(engine: Engine, s: GameState, a: Record<string, unknown>): GameState {
  const d = engine.currentDecision(s)!;
  const full = { ...a, side: d.owner, decisionId: d.id } as Action;
  const err = engine.validate(s, full);
  if (err) throw new Error(`${String(a['type'])}: ${err}`);
  return engine.submit(s, full).state;
}

/** The game screen over a live game: each action the screen takes is submitted, then the defender passes First Fire. */
async function mount(engine: Engine, state: GameState) {
  function Game() {
    const [st, setSt] = useState(state);
    const [n, setN] = useState(1);
    const session: Session = {
      engine,
      state: st,
      log: [],
      undo: () => {},
      canUndo: false,
      actionCount: n,
      replayError: null,
      check: (a) => {
        const dd = engine.currentDecision(st)!;
        return engine.validate(st, { ...a, side: dd.owner, decisionId: dd.id } as Action);
      },
      act: (a) => {
        const dd = engine.currentDecision(st)!;
        const full = { ...a, side: dd.owner, decisionId: dd.id } as Action;
        const err = engine.validate(st, full);
        if (err) return err;
        let s = engine.submit(st, full).state;
        for (let x = engine.currentDecision(s); x?.kind === 'firstFire'; x = engine.currentDecision(s))
          s = engine.submit(s, { type: 'defPass', side: x.owner, decisionId: x.id } as Action).state;
        setSt(s);
        setN((k) => k + 1);
        return null;
      },
    };
    drive.to = (f) => {
      setSt((x) => f(x));
      setN((k) => k + 1);
    };
    return <GameScreen scenario={scenario} session={session} viewKey="bff-targeting" onQuit={() => {}} />;
  }
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  cleanup = async () => {
    await reactAct(() => root.unmount());
    host.remove();
  };
  await reactAct(() => root.render(<Game />));
  return host;
}

const label = (b: HTMLButtonElement) => b.querySelector('.aw-label')?.textContent ?? '';
const items = (host: HTMLElement) => [...host.querySelectorAll<HTMLButtonElement>('.aw-item')];
async function openWheel(host: HTMLElement, hex: string) {
  target.hex = hex;
  await reactAct(() => [...host.querySelectorAll('button')].find((b) => b.textContent === 'Map menu')!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true })));
}
async function pick(host: HTMLElement, re: RegExp) {
  const b = items(host).find((x) => re.test(label(x)));
  expect(b, String(re)).toBeTruthy();
  expect(b!.disabled, String(re)).toBe(false);
  await reactAct(() => b!.click());
}
const lined = (host: HTMLElement) => !!host.querySelector('.gun-composer');
const hexOf = (s: GameState, id: string) => (s.pieces[id]!.loc as { hex: string }).hex;

/** The German Turn 1 MPh with the first PzKpfw IVH started, and the hexes of it and the second. */
function started() {
  const { engine, state: s0 } = newGame(scenario, 'bff-targeting', { los: 'grid' });
  let s: GameState = s0;
  for (const a of fixtureActions(engine, s, 'motion-start')) s = engine.submit(s, a).state;
  const [pz1, pz2] = Object.values(s.pieces)
    .filter((p) => p.defId === 'ge.pzivh')
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  const d = engine.currentDecision(s)!;
  s = engine.submit(s, { type: 'vmove.start', vehicle: pz1!.id, side: d.owner, decisionId: d.id } as Action).state;
  for (let x = engine.currentDecision(s); x?.kind === 'firstFire'; x = engine.currentDecision(s))
    s = engine.submit(s, { type: 'defPass', side: x.owner, decisionId: x.id } as Action).state;
  return { engine, s, pz1: pz1!.id, pz2: pz2!.id };
}

async function lineUpBff(host: HTMLElement, hex: string) {
  await openWheel(host, hex);
  await pick(host, /^Bounding First Fire/);
  await pick(host, / · Vehicle · AP$/);
  expect(lined(host)).toBe(true);
}

it('Esc puts down a lined-up Bounding First Fire shot, as the panel\'s Cancel does', async () => {
  const { engine, s, pz1 } = started();
  const host = await mount(engine, s);
  await lineUpBff(host, hexOf(s, pz1));
  await reactAct(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
  expect(lined(host)).toBe(false);
});

it('a lined-up Bounding First Fire shot stays through its vehicle\'s Stop, and is gone once its move ends', async () => {
  const { engine, s, pz1, pz2 } = started();
  const host = await mount(engine, s);
  await lineUpBff(host, hexOf(s, pz1));
  await openWheel(host, hexOf(s, pz1));
  await pick(host, /^Stop/);
  // Stopped, it may still fire Bounding First Fire (ASLRB D3.3): the shot stays lined up.
  expect(lined(host)).toBe(true);
  // Its move ended other than by this screen's own End entry (the game moved on as it arrived).
  await reactAct(() => drive.to!((st) => submit(engine, st, { type: 'vmove.end' })));
  expect(lined(host)).toBe(false);
  // The next vehicle's move does not bring it back: a click there is never taken as the first one's target.
  await reactAct(() => drive.to!((st) => submit(engine, st, { type: 'vmove.start', vehicle: pz2 })));
  expect(lined(host)).toBe(false);
});

it('a lined-up Bounding First Fire shot is gone once another vehicle moves', async () => {
  const { engine, s, pz1, pz2 } = started();
  const host = await mount(engine, s);
  await lineUpBff(host, hexOf(s, pz1));
  await reactAct(() => drive.to!((st) => submit(engine, submit(engine, submit(engine, st, { type: 'vmove.stop' }), { type: 'vmove.end' }), { type: 'vmove.start', vehicle: pz2 })));
  expect(lined(host)).toBe(false);
});

it('the MGs lined up for Bounding First Fire: Esc puts them down, and another vehicle\'s move never inherits them', async () => {
  const mgsLined = (host: HTMLElement) => (host.textContent ?? '').includes('Bounding First Fire with the MGs: click the target hex.');
  const { engine, s, pz1, pz2 } = started();
  const host = await mount(engine, s);
  const lineUp = async () => {
    await openWheel(host, hexOf(s, pz1));
    await pick(host, /^Bounding First Fire/);
    await pick(host, /^MGs \(/);
    expect(mgsLined(host)).toBe(true);
  };
  await lineUp();
  await reactAct(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
  expect(mgsLined(host)).toBe(false);
  await lineUp();
  await reactAct(() => drive.to!((st) => submit(engine, submit(engine, submit(engine, st, { type: 'vmove.stop' }), { type: 'vmove.end' }), { type: 'vmove.start', vehicle: pz2 })));
  expect(mgsLined(host)).toBe(false);
});
