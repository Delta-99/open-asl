// @vitest-environment jsdom
import { act as reactAct, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import type { Action } from '@asl/engine';
import { newGame, scenarioById } from '@asl/content';
import { defaultPlacement, defaultSwAssignment, piecesToPlace, vehicle } from '@asl/rules';
import type { Session } from '../src/game/session';

/*
 * Setup: a vehicle just placed opens its facing ring (its Vehicle Covered Arc, SK4 3.2.4) on the map. The ring reaches
 * over the centres of the neighbouring hexes, so while it is open a click there turns the vehicle instead of placing
 * the next counter, and the map shows only the ring, not where the next counter may go. Taking the next counter from
 * the tray puts the ring away: the map shows its green hexes and draws no facing handles.
 */

type Overlay = { controls?: { id: string }[]; highlights?: Map<string, number> };
const board: { overlay: Overlay | null; drop: ((hex: string, id: string) => void) | null } = { overlay: null, drop: null };
vi.mock('../src/board/BoardView', () => ({
  BoardView: (props: { overlay: Overlay; onDropPiece(hex: string, id: string): void }) => {
    board.overlay = props.overlay;
    board.drop = props.onDropPiece;
    return <div />;
  },
}));
const { GameScreen } = await import('../src/GameScreen');
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let cleanup: (() => Promise<void>) | undefined;
afterEach(async () => { await cleanup?.(); cleanup = undefined; });

it('taking the next counter from the tray closes the facing ring and shows its green hexes', async () => {
  const scenario = scenarioById('lma-4')!;
  const { engine, state: start } = newGame(scenario, 'setup-facing-ring', { los: 'grid' });
  // The Germans set up first (defaults, the AT Gun and the AFVs facing hexspine 0).
  const d = engine.currentDecision(start)!;
  const env = engine.env(start);
  const units = piecesToPlace(env, d);
  const sw = defaultSwAssignment(env, units, {});
  const placements = defaultPlacement(env, d.owner, units, {}, sw)!;
  const guns = Object.fromEntries(Object.values(start.pieces).filter((p) => p.side === 'ge' && p.defId === 'ge.AT50L').map((p) => [p.id, { ca: 0 }]));
  const vehicles = Object.fromEntries(units.filter((p) => ['ge.stgiiig', 'ge.pzviel', 'ge.psw2342'].includes(p.defId)).map((p) => [p.id, { vca: 0, ...(p.defId === 'ge.stgiiig' ? {} : { tca: 0 }) }]));
  const state = engine.submit(start, { type: 'setup.place', placements, sw, guns, vehicles, side: d.owner, decisionId: d.id } as unknown as Action).state;
  expect(engine.currentDecision(state)).toMatchObject({ kind: 'setup', owner: 'am' });
  function Game() {
    const [s] = useState(state);
    const session: Session = {
      engine, state: s, log: [], undo: () => {}, canUndo: false, actionCount: 1, replayError: null,
      check: () => null,
      act: () => null,
    };
    return <GameScreen scenario={scenario} session={session} viewKey="setup-facing-ring" onQuit={() => {}} />;
  }
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  cleanup = async () => { await reactAct(() => root.unmount()); host.remove(); };
  await reactAct(() => root.render(<Game />));
  const tanks = Object.values(state.pieces).filter((p) => p.side === 'am' && vehicle(engine.env(state), p)).map((p) => p.id).sort();
  expect(tanks).toHaveLength(6);
  for (const [i, h] of ['uS8', 'uT8', 'uU8', 'uV7', 'uW8'].entries()) await reactAct(() => board.drop!(h, tanks[i]!));
  // The fifth tank's ring is open (W8): facing handles only, no green hex.
  expect(board.overlay!.controls?.some((c) => c.id.startsWith('face-'))).toBe(true);
  expect(board.overlay!.highlights?.has('uX8') ?? false).toBe(false);
  const next = [...host.querySelectorAll<HTMLButtonElement>('.tray-counter')].find((b) => !b.classList.contains('placed') && /M4A2|Sherman/.test(b.title))!;
  await reactAct(() => next.click());
  expect(board.overlay!.controls?.some((c) => c.id.startsWith('face-')) ?? false).toBe(false);
  for (const h of ['uX8', 'uY9', 'uY10']) expect(board.overlay!.highlights?.has(h)).toBe(true);
});
