// @vitest-environment jsdom
import { act as reactAct, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import type { Action, GameState } from '@asl/engine';
import { fixtureActions, newGame, scenarioById } from '@asl/content';
import { saPieceOf } from '@asl/rules';
import type { Session } from '../src/game/session';

/*
 * The M3 Medium's bow 75 Secondary Armament (ASLRB D1.34, D3.3) is on its Bounding First Fire menu beside the MA and the
 * MGs: its shots listed as the MA's, or one entry greyed with the engine's reason while its Bounding First Fire is refused
 * (the entry is not left out).
 */
const target = { hex: '' };
vi.mock('../src/board/BoardView', () => ({
  BoardView: ({ onHexContextMenu }: { onHexContextMenu(hex: string, at: { x: number; y: number }): void }) => <button onContextMenu={() => onHexContextMenu(target.hex, { x: 420, y: 360 })}>Map menu</button>,
}));
const { GameScreen } = await import('../src/GameScreen');
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let cleanup: (() => Promise<void>) | undefined;
afterEach(async () => { await cleanup?.(); cleanup = undefined; });

async function bffEntries(edit: (s: GameState, m3: string, sa: string) => GameState = (s) => s) {
  const scenario = scenarioById('asl-testbed-motion')!;
  const { engine, state: s0 } = newGame(scenario, 'bff-sa', { los: 'grid' });
  let s: GameState = s0;
  for (const a of fixtureActions(engine, s, 'motion-russian')) s = engine.submit(s, a).state;
  const m3 = Object.values(s.pieces).find((p) => p.defId === 'am.M3MT')!;
  const d = engine.currentDecision(s)!;
  s = engine.submit(s, { type: 'vmove.start', vehicle: m3.id, side: d.owner, decisionId: d.id } as Action).state;
  for (let x = engine.currentDecision(s); x?.kind === 'firstFire'; x = engine.currentDecision(s)) s = engine.submit(s, { type: 'defPass', side: x.owner, decisionId: x.id } as Action).state;
  target.hex = (s.pieces[m3.id]!.loc as { hex: string }).hex;
  const state = edit(s, m3.id, saPieceOf(engine.env(s), m3.id)!.id);
  function Game() {
    const [st] = useState(state);
    const session: Session = {
      engine, state: st, log: [], undo: () => {}, canUndo: false, actionCount: 1, replayError: null,
      check: (a) => { const dd = engine.currentDecision(st)!; return engine.validate(st, { ...a, side: dd.owner, decisionId: dd.id } as Action); },
      act: () => null,
    };
    return <GameScreen scenario={scenario} session={session} viewKey="bff-sa" onQuit={() => {}} />;
  }
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  cleanup = async () => { await reactAct(() => root.unmount()); host.remove(); };
  await reactAct(() => root.render(<Game />));
  await reactAct(() => [...host.querySelectorAll('button')].find((b) => b.textContent === 'Map menu')!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true })));
  const wheel = () => [...host.querySelectorAll<HTMLButtonElement>('.aw-item')];
  const group = wheel().find((b) => /^Bounding First Fire/.test(label(b)))!;
  expect(group).toBeTruthy();
  await reactAct(() => group.click());
  return wheel().filter((b) => label(b).startsWith('SA B75'));
}
const label = (b: HTMLButtonElement) => b.querySelector('.aw-label')?.textContent ?? '';
const greyed = (b: HTMLButtonElement) => b.disabled || b.classList.contains('disabled');

it('the SA\'s Bounding First Fire shots are listed in the group, enabled, one per target type', async () => {
  const sa = await bffEntries();
  expect(sa.length).toBeGreaterThan(0);
  for (const b of sa) expect(label(b)).toMatch(/^SA B75 · /);
  expect(sa.some((b) => !greyed(b))).toBe(true);
});

it('once the SA has fired with no MP spent since, it is one entry greyed with the engine\'s reason (C2.24)', async () => {
  const sa = await bffEntries((s, _m3, saId) => {
    const ms = s.ext['sk1.move'] as { trail?: unknown[]; vehicle: Record<string, unknown> };
    return { ...s, ext: { ...s.ext, 'sk1.move': { ...ms, vehicle: { ...ms.vehicle, weaponBffAt: { [saId]: ms.trail?.length ?? 0 } } } } };
  });
  expect(sa).toHaveLength(1);
  expect(label(sa[0]!)).toBe('SA B75');
  expect(greyed(sa[0]!)).toBe(true);
  expect(sa[0]!.title).toMatch(/Spend another MP before firing the Secondary Armament again/);
});
