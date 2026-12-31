// @vitest-environment jsdom
import { act as reactAct, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { fixtureActions, newGame, scenarioById } from '@asl/content';
import { statics } from '@asl/rules';
import type { Session } from '../src/game/session';

/*
 * U.S. Vehicle Note Z with D3.3: the moving M3A1's crew gives its inherent BAZ counter form from the "Bounding First Fire…"
 * wheel and fires it there. From inside a vehicle a BAZ fires only with the Desperation penalty (C13.8, C13.81), so the
 * entry is "take the Backblast", its hint says the Backblast falls on the firing Location (not "from a building"), and the
 * shot sent carries `backblast: true`. A BAZ has no ROF, so once fired its shots are greyed for the rest of the MPh (D3.3,
 * C2.24).
 */
const target = { hex: '' };
vi.mock('../src/board/BoardView', () => ({
  BoardView: ({ onHexContextMenu, onHexClick }: { onHexContextMenu(hex: string, at: { x: number; y: number }): void; onHexClick?(hex: string, e: unknown): void }) => (
    <>
      <button onContextMenu={() => onHexContextMenu(target.hex, { x: 420, y: 360 })}>Map menu</button>
      <button onClick={() => onHexClick?.(target.hex, { screen: { x: 420, y: 360 } })}>Map click</button>
    </>
  ),
}));
const { GameScreen } = await import('../src/GameScreen');
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let cleanup: (() => Promise<void>) | undefined;
afterEach(async () => {
  await cleanup?.();
  cleanup = undefined;
});

const scenario = scenarioById('asl-testbed-transports-1943')!;
const sent: Record<string, unknown>[] = [];

function submit(engine: Engine, s: GameState, a: Record<string, unknown>): GameState {
  const d = engine.currentDecision(s)!;
  const full = { ...a, side: d.owner, decisionId: d.id } as Action;
  const err = engine.validate(s, full);
  if (err) throw new Error(`${String(a['type'])}: ${err}`);
  let n = engine.submit(s, full).state;
  for (let x = engine.currentDecision(n); x?.kind === 'firstFire'; x = engine.currentDecision(n)) n = engine.submit(n, { type: 'defPass', side: x.owner, decisionId: x.id } as Action).state;
  return n;
}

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
        sent.push(a as Record<string, unknown>);
        const dd = engine.currentDecision(st)!;
        const err = engine.validate(st, { ...a, side: dd.owner, decisionId: dd.id } as Action);
        if (err) return err;
        setSt(submit(engine, st, a as Record<string, unknown>));
        setN((k) => k + 1);
        return null;
      },
    };
    return <GameScreen scenario={scenario} session={session} viewKey="inherent-sw-bff" onQuit={() => {}} />;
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
const button = (host: HTMLElement, text: string) => [...host.querySelectorAll('button')].find((b) => b.textContent === text)!;
async function openWheel(host: HTMLElement, hex: string) {
  target.hex = hex;
  await reactAct(() => button(host, 'Map menu').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true })));
}
async function pick(host: HTMLElement, re: RegExp) {
  const b = items(host).find((x) => re.test(label(x)));
  expect(b, `${String(re)} in ${items(host).map(label).join(' | ')}`).toBeTruthy();
  expect(b!.disabled, `${String(re)}: ${b!.title}`).toBe(false);
  await reactAct(() => b!.click());
  return b!;
}
const hexOf = (s: GameState, id: string) => (s.pieces[id]!.loc as { hex: string }).hex;

it('the moving M3A1 forms its inherent BAZ from the BFF wheel and fires it with the Backblast (Note Z, D3.3, C13.81)', async () => {
  // A seed whose Mechanical Reliability DR at the start does not end the move.
  const moving = (seed: string) => {
    const { engine, state: s0 } = newGame(scenario, seed, { los: 'grid' });
    let s: GameState = s0;
    for (const a of fixtureActions(engine, s, 'note-z-bazooka')) s = engine.submit(s, a).state;
    // The PFPh ends (the BAZ is inherent again); the M3A1 starts its move.
    while (s.phase !== 'MPh') s = submit(engine, s, { type: 'endPhase' });
    const ht = Object.values(s.pieces).find((p) => p.defId === 'am.M3A1ht')!.id;
    s = submit(engine, s, { type: 'vmove.start', vehicle: ht });
    return s.ext['sk1.move'] ? { engine, s, ht } : null;
  };
  const found = ['inherent-sw-bff', 'inherent-sw-bff-2', 'inherent-sw-bff-3', 'inherent-sw-bff-4', 'inherent-sw-bff-5'].map(moving).find((x) => x)!;
  const { engine, ht } = found;
  let s = found.s;
  const at = hexOf(s, ht);
  // A German squad in a building within the BAZ's range (C13.4: HEAT at Infantry in a building): the shot's target hex.
  const map = statics(engine.env(s)).map;
  const near = new Set([at]);
  for (let r = 0; r < 4; r++) for (const h of [...near]) for (const x of map.neighbors(h)) near.add(x);
  const enemy = [...near].sort().find((h) => h !== at && (map.hex(h)?.buildingId || String(map.hex(h)?.terrain ?? '').startsWith('building')))!;
  expect(enemy).toBeTruthy();
  const squad = Object.values(s.pieces).find((p) => p.side === 'ge' && p.loc.kind === 'hex' && /\.[0-9]{3}$/.test(p.defId))!;
  s = { ...s, pieces: { ...s.pieces, [squad.id]: { ...squad, loc: { kind: 'hex', hex: enemy } } } };

  sent.length = 0;
  const host = await mount(engine, s);
  await openWheel(host, at);
  await pick(host, /^Bounding First Fire/);
  await pick(host, /inherent BAZ/);
  expect(sent.at(-1)).toMatchObject({ type: 'inherentSw.form', vehicle: ht });

  await openWheel(host, at);
  await pick(host, /^Bounding First Fire/);
  const entry = await pick(host, /^BAZ\S* · HEAT · take the Backblast$/);
  expect(entry.title).not.toMatch(/^Firing from a building/);
  expect(entry.title).toMatch(/C13\.81/);
  target.hex = enemy;
  await reactAct(() => button(host, 'Map click').click());
  const shot = sent.find((a) => a['type'] === 'vmove.bff') as { shot: { backblast?: boolean } } | undefined;
  expect(shot, JSON.stringify(sent) + (host.textContent ?? '').slice(400, 2400)).toBeTruthy();
  expect(shot!.shot.backblast).toBe(true);
  expect(host.textContent).not.toMatch(/only with the Desperation penalty/);

  // A BAZ has no ROF (D3.3, C2.24): the BFF wheel no longer offers its shots, but one greyed BAZ entry with the reason.
  target.hex = at;
  await openWheel(host, at);
  await pick(host, /^Bounding First Fire/);
  const labels = items(host).map(label);
  expect(labels.some((l) => /^BAZ\S* · HEAT/.test(l)), labels.join(' | ')).toBe(false);
  const greyed = items(host).find((b) => /^BAZ\S*$/.test(label(b)));
  expect(greyed, labels.join(' | ')).toBeTruthy();
  expect(greyed!.getAttribute('aria-disabled')).toBe('true');
  expect(greyed!.title).toMatch(/no ROF/);
});
