// @vitest-environment jsdom
import { act as reactAct, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import type { Action, GameState } from '@asl/engine';
import { fixtureActions, newGame, scenarioById } from '@asl/content';
import { cornerOffset } from '@asl/rules';
import type { Session } from '../src/game/session';
import { cornerTagOffset, insetSharedCorners, SHARED_CORNER_INSET } from '../src/board/cornerHandles';

/*
 * ASLRB D2.3: a vehicle may bypass the obstacle of the hex it enters along a hexside of that hex. Where two hexes meet
 * at the corner that would be the CAFP, the VBM step into each (bypassing its own obstacle) has its handle on that one
 * map point. Both must be choosable: each handle is drawn a little way in toward its own hex, with its MP tag further in
 * (out past the corner it would cover the other handle). The hints name the hexes as the log does, with the board letter.
 */

type Control = { id: string; hex: string; corner?: number; inset?: number; hint?: string; onClick(): void };
const board: { overlay: { controls?: Control[] } | null } = { overlay: null };
vi.mock('../src/board/BoardView', () => ({
  BoardView: (props: { overlay: { controls?: Control[] } }) => {
    board.overlay = props.overlay;
    return <div />;
  },
}));
const { GameScreen } = await import('../src/GameScreen');
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let cleanup: (() => Promise<void>) | undefined;
afterEach(async () => { await cleanup?.(); cleanup = undefined; });

it('handles of two hexes on one corner are each drawn in toward their own hex; others stay on their corner', () => {
  const at = (hex: string, k: number) => (hex === 'a' ? [{ x: 0, y: 0 }, { x: 10, y: 0 }][k]! : [{ x: 0, y: 0 }, { x: 20, y: 0 }][k]!);
  const out = insetSharedCorners(
    [
      { id: '1', hex: 'a', corner: 0, glyph: 'B', tone: 'turret', onClick() {} },
      { id: '2', hex: 'b', corner: 0, glyph: 'B', tone: 'turret', onClick() {} },
      { id: '3', hex: 'a', corner: 1, glyph: 'B', tone: 'turret', onClick() {} },
    ] as never,
    at as never,
  );
  expect(out.map((c) => c.inset)).toEqual([SHARED_CORNER_INSET, SHARED_CORNER_INSET, undefined]);
});

it('a shared-corner handle has its tag in toward its own hex; a lone one out past its corner', () => {
  for (let k = 0; k < 6; k++) {
    const off = cornerOffset(k);
    const along = (o: { x: number; y: number }) => o.x * off.x + o.y * off.y;
    expect(along(cornerTagOffset({ inset: SHARED_CORNER_INSET }, off, 11, 30, 1))).toBeLessThan(0);
    expect(along(cornerTagOffset({}, off, 11, 30, 1))).toBeGreaterThan(0);
  }
});

it('the KV-1 in uK1 may bypass vK10 or vJ10 round their shared corner: two handles, drawn apart', async () => {
  const scenario = scenarioById('asl-testbed-motion')!;
  const { engine, state: start } = newGame(scenario, 'vbm-shared-corner', { los: 'grid' });
  let s: GameState = start;
  for (const a of fixtureActions(engine, s, 'motion-russian')) s = engine.submit(s, a).state;
  const kv = Object.values(s.pieces).find((p) => p.defId === 'ru.KV1M41')!;
  expect(kv.loc).toMatchObject({ hex: 'uK1' });
  const d = engine.currentDecision(s)!;
  s = engine.submit(s, { type: 'vmove.start', vehicle: kv.id, side: d.owner, decisionId: d.id } as Action).state;
  for (let x = engine.currentDecision(s); x?.kind === 'firstFire'; x = engine.currentDecision(s)) s = engine.submit(s, { type: 'defPass', side: x.owner, decisionId: x.id } as Action).state;
  const legal = engine.legalActions(s, 'ru').filter((a) => a.type === 'move.step' && a['bypass']);
  expect(legal.map((a) => `${a['to']}/${(a['bypass'] as string[])[0]}`)).toEqual(expect.arrayContaining(['vK10/vJ10', 'vJ10/vK10']));
  const state = s;
  function Game() {
    const [st] = useState(state);
    const session: Session = {
      engine, state: st, log: [], undo: () => {}, canUndo: false, actionCount: 1, replayError: null,
      check: (a) => { const dd = engine.currentDecision(st)!; return engine.validate(st, { ...a, side: dd.owner, decisionId: dd.id } as Action); },
      act: () => null,
    };
    return <GameScreen scenario={scenario} session={session} viewKey="vbm-shared-corner" onQuit={() => {}} />;
  }
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  cleanup = async () => { await reactAct(() => root.unmount()); host.remove(); };
  await reactAct(() => root.render(<Game />));
  const vbm = (board.overlay!.controls ?? []).filter((c) => c.id.startsWith('vbm-'));
  const k10 = vbm.find((c) => c.id.startsWith('vbm-vK10-'))!;
  const j10 = vbm.find((c) => c.id.startsWith('vbm-vJ10-'))!;
  expect(k10).toBeTruthy();
  expect(j10).toBeTruthy();
  // Named with the board letter (boards u and v): "Bypass vJ10 along vJ10-vK10, CAFP at the vJ10-…-vK10 corner".
  expect(j10.hint).toMatch(/^Bypass vJ10 along vJ10-vK10, CAFP at the vJ10-v[A-Z]+\d+-v[A-Z]+\d+ corner/);
  expect(k10.hint).toMatch(/^Bypass vK10 along vK10-vJ10, CAFP at the vK10-v[A-Z]+\d+-v[A-Z]+\d+ corner/);
  // The same map point, each drawn in toward its own hex: two different points on the screen.
  expect(k10.inset).toBe(SHARED_CORNER_INSET);
  expect(j10.inset).toBe(SHARED_CORNER_INSET);
  const ok = cornerOffset(k10.corner!);
  const oj = cornerOffset(j10.corner!);
  expect(Math.hypot(ok.x * SHARED_CORNER_INSET - oj.x * SHARED_CORNER_INSET, ok.y * SHARED_CORNER_INSET - oj.y * SHARED_CORNER_INSET)).toBeGreaterThan(5);
});
