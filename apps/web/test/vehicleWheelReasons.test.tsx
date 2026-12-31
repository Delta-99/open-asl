// @vitest-environment jsdom
import { act as reactAct, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { fixtureActions, newGame, scenarioById } from '@asl/content';
import type { Session } from '../src/game/session';

/*
 * A vehicle's move entries that the rules refuse stay on the wheel, greyed with the reason:
 * - Turn hull for a vehicle that has begun its MPh without starting: the start MP comes first (ASLRB D2.12; SK4 3.3);
 * - Start in Reverse while moving forward: a stop MP and another start MP switch direction (ASLRB D2.23).
 */
const target = { hex: '' };
vi.mock('../src/board/BoardView', () => ({
  BoardView: ({ onHexContextMenu }: { onHexContextMenu(hex: string, at: { x: number; y: number }): void }) => <button onContextMenu={() => onHexContextMenu(target.hex, { x: 420, y: 360 })}>Map menu</button>,
}));
const { GameScreen } = await import('../src/GameScreen');
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let cleanup: (() => Promise<void>) | undefined;
afterEach(async () => { await cleanup?.(); cleanup = undefined; });

const submit = (engine: Engine, s: GameState, a: Record<string, unknown>): GameState => {
  const d = engine.currentDecision(s)!;
  return engine.submit(s, { ...a, side: d.owner, decisionId: d.id } as Action).state;
};
const passFirstFire = (engine: Engine, s: GameState): GameState => {
  for (let x = engine.currentDecision(s); x?.kind === 'firstFire'; x = engine.currentDecision(s)) s = engine.submit(s, { type: 'defPass', side: x.owner, decisionId: x.id } as Action).state;
  return s;
};

async function wheelAt(fixture: string, prep: (engine: Engine, s: GameState) => { state: GameState; hex: string }) {
  const scenario = scenarioById('asl-testbed-motion')!;
  const { engine, state: s0 } = newGame(scenario, 'vehicle-wheel', { los: 'grid' });
  let s: GameState = s0;
  for (const a of fixtureActions(engine, s, fixture)) s = engine.submit(s, a).state;
  const { state, hex } = prep(engine, s);
  target.hex = hex;
  function Game() {
    const [st] = useState(state);
    const session: Session = {
      engine, state: st, log: [], undo: () => {}, canUndo: false, actionCount: 1, replayError: null,
      check: (a) => { const dd = engine.currentDecision(st)!; return engine.validate(st, { ...a, side: dd.owner, decisionId: dd.id } as Action); },
      act: () => null,
    };
    return <GameScreen scenario={scenario} session={session} viewKey="vehicle-wheel" onQuit={() => {}} />;
  }
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  cleanup = async () => { await reactAct(() => root.unmount()); host.remove(); };
  await reactAct(() => root.render(<Game />));
  await reactAct(() => [...host.querySelectorAll('button')].find((b) => b.textContent === 'Map menu')!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true })));
  const items = [...host.querySelectorAll<HTMLButtonElement>('.aw-item')];
  const label = (b: HTMLButtonElement) => b.querySelector('.aw-label')?.textContent ?? '';
  return { find: (re: RegExp) => items.find((b) => re.test(label(b))), labels: items.map(label) };
}
const greyed = (b: HTMLButtonElement | undefined) => !!b && (b.disabled || b.classList.contains('disabled'));
const hexOf = (s: GameState, id: string) => (s.pieces[id]!.loc as { hex: string }).hex;

it('Turn hull is greyed with the start-MP reason for a vehicle that stays put', async () => {
  const w = await wheelAt('motion-russian', (engine, s) => {
    const m3 = Object.values(s.pieces).find((p) => p.defId === 'am.M3MT')!;
    s = submit(engine, s, { type: 'vmove.begin', vehicle: m3.id });
    return { state: s, hex: hexOf(s, m3.id) };
  });
  const hull = w.find(/^Turn hull/);
  expect(hull, w.labels.join(' | ')).toBeTruthy();
  expect(greyed(hull)).toBe(true);
  expect(hull!.title).toMatch(/Start the vehicle first.*D2\.12/);
});

it('Turn hull stays open once the vehicle has started', async () => {
  const w = await wheelAt('motion-russian', (engine, s) => {
    const m3 = Object.values(s.pieces).find((p) => p.defId === 'am.M3MT')!;
    s = passFirstFire(engine, submit(engine, s, { type: 'vmove.start', vehicle: m3.id }));
    return { state: s, hex: hexOf(s, m3.id) };
  });
  const hull = w.find(/^Turn hull/);
  expect(hull).toBeTruthy();
  expect(greyed(hull)).toBe(false);
});

it('Start in Reverse is greyed with the D2.23 reason while the vehicle moves forward', async () => {
  const w = await wheelAt('motion-russian', (engine, s) => {
    const m3 = Object.values(s.pieces).find((p) => p.defId === 'am.M3MT')!;
    s = passFirstFire(engine, submit(engine, s, { type: 'vmove.start', vehicle: m3.id }));
    return { state: s, hex: hexOf(s, m3.id) };
  });
  const rev = w.find(/in Reverse/i);
  expect(rev, w.labels.join(' | ')).toBeTruthy();
  expect(greyed(rev)).toBe(true);
  expect(rev!.title).toMatch(/stops \(1 MP\) and starts again.*D2\.23/);
});

it('the Marder in N1 is offered Start in Reverse, greyed or not, before it moves', async () => {
  const w = await wheelAt('motion-start', (engine, s) => {
    const marder = Object.values(s.pieces).find((p) => p.defId === 'ge.mardiiih')!;
    return { state: s, hex: hexOf(s, marder.id) };
  });
  const rev = w.find(/in Reverse/i);
  expect(rev, w.labels.join(' | ')).toBeTruthy();
  if (greyed(rev)) expect(rev!.title).not.toBe('');
});
