// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, onTestFinished, vi } from 'vitest';
import { newGame, SK_S7 } from '@asl/content';
import { piecesToPlace, swHeldBy } from '@asl/rules';
import type { Session } from '../src/game/session';

interface Board {
  state: Session['state'];
  onHexContextMenu(hex: string, at: { x: number; y: number }): void;
  onHexHover(hex: string, at: { x: number; y: number }): void;
  overlay: { selectedPieces: Set<string>; controls?: { id: string; onClick(): void }[] };
  onHexClick(hex: string, event: { shift: boolean; ctrl: boolean }): void;
  onDropPiece(hex: string, id: string): void;
}
let board: Board;
vi.mock('../src/board/BoardView', () => ({
  BoardView: (props: Board) => { board = props; return null; },
}));
const { GameScreen } = await import('../src/GameScreen');
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

async function mountSetup(scenario = SK_S7) {
  const { engine, state } = newGame(scenario, 'inspect');
  const units = piecesToPlace(engine.env(state), engine.currentDecision(state)!);
  const sendFocus = vi.fn();
  const session: Session = {
    engine, state, mySide: units[0]!.side, sendFocus, log: [], actionCount: 0, replayError: null,
    undo: () => {}, canUndo: false, act: () => null, check: () => null,
  };
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  onTestFinished(async () => {
    await act(() => root.unmount());
    host.remove();
  });
  await act(() => root.render(<GameScreen scenario={scenario} session={session} viewKey="inspect" onQuit={() => {}} />));
  const click = (hex: string) => act(() => board.onHexClick(hex, { shift: false, ctrl: false }));
  const drop = (hex: string, id: string) => act(() => board.onDropPiece(hex, id));
  return { host, units, state, sendFocus, click, drop };
}

it('S7 keeps the inspected hex in sync with setup clicks, tray picks and drops without sharing focus', async () => {
  const { host, units, state, sendFocus, click, drop } = await mountSetup();
  const squad = units.find(p => swHeldBy(state, p.id).length)!;
  const lmg = swHeldBy(state, squad.id)[0]!;
  const inspected = () => host.querySelector('.inspector h3')?.textContent;
  click('zN7');
  expect(inspected()).toContain('N7');
  // A rejected LMG drop on an empty hex leaves the previous inspection alone.
  drop('zM7', lmg.id);
  expect(inspected()).toContain('N7');
  drop('zM7', squad.id);
  expect(inspected()).toContain('M7');
  click('zN7');
  drop('zM7', lmg.id);
  expect(inspected()).toContain('M7');
  click('zN7');
  expect(inspected()).toContain('N7');
  click('zM7');
  expect(inspected()).toContain('M7');
  expect(board.overlay.selectedPieces).toEqual(new Set([squad.id, lmg.id]));
  click('zM7'); // Cycle to the LMG, then clear the pickup.
  expect(board.overlay.selectedPieces).toEqual(new Set([lmg.id]));
  click('zM7');
  expect(board.overlay.selectedPieces.size).toBe(0);
  expect(inspected()).toContain('M7');
  click('zN7');
  expect(inspected()).toContain('N7');
  act(() => host.querySelector<HTMLButtonElement>('.tray-counter.placed')!.click());
  expect(inspected()).toContain('M7');
  click('zN7');
  expect(inspected()).toContain('N7');
  expect(sendFocus).toHaveBeenCalledWith(null);
  expect(sendFocus.mock.calls.every(([hex]) => hex === null)).toBe(true);
});

it('clears the setup vehicle highlight on Escape or when switching to another counter', async () => {
  const scenario = {
    ...SK_S7,
    forces: SK_S7.forces.map(f => f.side === 'ge' ? { ...f, units: [{ def: 'ge.pzivh', count: 1 }, { def: 'ge.468', count: 1 }] } : f),
  };
  const { host, units, click, drop } = await mountSetup(scenario);
  const tank = units.find(p => p.defId === 'ge.pzivh')!;
  const squad = units.find(p => p.defId === 'ge.468')!;
  for (const hex of ['zM7', 'zN7']) {
    drop(hex, tank.id);
    expect(board.overlay.selectedPieces.has(tank.id)).toBe(true);
    const face = board.overlay.controls!.find(c => c.id === 'face-2')!;
    expect(face).toBeDefined();
    if (hex === 'zN7') act(() => face.onClick());
    act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
    expect(board.overlay.selectedPieces.size).toBe(0);
    expect(board.overlay.controls?.some(c => c.id.startsWith('face-'))).toBeFalsy();
    expect(host.querySelector('.tray-counter.placed')).toBeTruthy();
  }
  // Continue setup without pressing Escape between the tank and the squad.
  drop('zM7', tank.id);
  act(() => board.overlay.controls!.find(c => c.id === 'face-2')!.onClick());
  act(() => host.querySelector<HTMLButtonElement>('.tray-counter:not(.placed)')!.click());
  expect(board.overlay.selectedPieces).toEqual(new Set([squad.id]));
  click('zN7');
  expect(board.overlay.selectedPieces.size).toBe(0);
  click('zM7');
  expect(board.overlay.selectedPieces).toEqual(new Set([tank.id]));
  click('zM6');
  click('zN7');
  expect(board.overlay.selectedPieces).toEqual(new Set([squad.id]));
  drop('zM7', tank.id);
  drop('zN6', squad.id);
  expect(board.overlay.selectedPieces.size).toBe(0);
});

it.each([false, true])('Escape dismisses the setup wheel and stack card before releasing the counter (pinned %s)', async (pinned) => {
  const { host, units, drop, click } = await mountSetup();
  const id = units.find(p => p.defId === 'ge.468')?.id ?? units[0]!.id;
  drop('zM7', id);
  click('zM7');
  const escape = () => act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
  const at = { x: 300, y: 300 };
  act(() => board.onHexContextMenu('zM7', at));
  expect(document.querySelector('.aw-backdrop')).toBeTruthy();
  escape();
  expect(document.querySelector('.aw-backdrop')).toBeNull();
  expect(board.overlay.selectedPieces.has(id)).toBe(true);
  vi.useFakeTimers();
  try {
    act(() => board.onHexHover('zM7', at));
    act(() => { vi.advanceTimersByTime(1000); });
    expect(host.querySelector('.stack-peek')).toBeTruthy();
    if (pinned) {
      act(() => { host.querySelector('.stack-peek li button')!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true })); });
      expect(document.querySelector('.aw-backdrop')).toBeTruthy();
    }
    escape();
    expect(host.querySelector('.stack-peek')).toBeNull();
    expect(board.overlay.selectedPieces.has(id)).toBe(true);
    escape();
    expect(board.overlay.selectedPieces.size).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});

it.each([false, true])('changing levels moves only ticked squads here and releases the entire pickup (second hex %s)', async (secondHex) => {
  const scenario = {
    ...SK_S7, ruleset: 'full-asl' as const,
    forces: SK_S7.forces.map(f => f.side === 'ge' ? { ...f, units: [{ def: 'ge.468', count: secondHex ? 4 : 3 }] } : f),
  };
  const { host, units, drop, click } = await mountSetup(scenario);
  if (secondHex) drop('zM6', units[3]!.id);
  for (const unit of units.slice(0, 3)) drop('zM7', unit.id);
  const boxes = host.querySelectorAll<HTMLInputElement>('.inspector .piece input');
  expect(boxes).toHaveLength(3);
  act(() => boxes[0]!.click());
  act(() => boxes[2]!.click());
  expect([...boxes].map(b => b.checked)).toEqual([true, false, true]);
  expect(board.overlay.selectedPieces.size).toBe(2);
  if (secondHex) {
    const other = [...host.querySelectorAll<HTMLButtonElement>('.tray-counter.placed')].find(b => b.textContent?.includes('M6'));
    act(() => other!.click());
    expect(board.overlay.selectedPieces.size).toBe(3);
  }
  act(() => board.onHexContextMenu('zM7', { x: 300, y: 300 }));
  const upstairs = [...document.querySelectorAll<HTMLButtonElement>('.aw-item')].find(b => b.textContent?.includes('▲'));
  expect(upstairs).toBeDefined();
  act(() => upstairs!.click());
  expect(host.querySelectorAll('.inspector .upper .piece')).toHaveLength(2);
  expect(host.querySelectorAll('.inspector .ground .piece')).toHaveLength(1);
  expect(board.overlay.selectedPieces.size).toBe(0);
  expect(host.querySelectorAll('.tray-counter.picked')).toHaveLength(0);
  click('zN7');
  expect(host.querySelectorAll('.inspector .piece')).toHaveLength(0);
  if (secondHex) {
    click('zM6');
    expect(host.querySelectorAll('.inspector .ground .piece')).toHaveLength(1);
    expect(host.querySelectorAll('.inspector .upper .piece')).toHaveLength(0);
  }
});

it('the Connection counts units even with a weapon picked first and refuses an oversized group', async () => {
  // Two caves give the Connection room for four squad-equivalents (ASLRB G11.4).
  const connection = 'connection';
  const { host, units, state } = await mountSetup({
    ...SK_S7,
    product: 'sk4',
    forces: SK_S7.forces.map(f => f.side === 'ge' ? {
      ...f,
      units: [{ def: 'ge.468', count: 1, withSw: ['ge.LMG'] }, { def: 'ge.468', count: 4 }],
      setup: { kind: 'area', description: 'Caves and Connection', hexes: ['zK7', 'zK8', connection] },
    } : f),
    ssr: [{ module: 'caves', params: { side: 'ge', connection, caves: ['zK7', 'zK8'] }, text: 'Two connected caves' }],
  });
  const counters = [...host.querySelectorAll<HTMLButtonElement>('[data-setup-tray] .tray-counter')];
  const weapon = counters.find(b => b.title.includes('LMG'))!;
  const squads = counters.filter(b => b !== weapon);
  const button = () => host.querySelector<HTMLButtonElement>('.connection-box button');
  act(() => weapon.click());
  expect(button()).toBeNull();
  act(() => squads[0]!.click());
  expect(button()?.disabled).toBe(false);
  for (const squad of squads.slice(1)) act(() => squad.click());
  expect(button()?.textContent).toBe('Set up 5 units here');
  expect(button()?.disabled).toBe(true);
  expect(button()?.title).toContain('4');
  expect(board.overlay.selectedPieces.size).toBe(6);
  act(() => squads[4]!.click());
  expect(button()?.textContent).toBe('Set up 4 units here');
  act(() => button()!.click());
  expect(host.querySelectorAll('.connection-box li')).toHaveLength(4);
  const lmg = units.flatMap(p => swHeldBy(state, p.id))[0]!;
  const loc = board.state.pieces[lmg.id]!.loc;
  expect(loc.kind).toBe('held');
  if (loc.kind === 'held') expect(board.state.pieces[loc.by]!.loc).toMatchObject({ kind: 'hex', hex: connection });
  expect(board.overlay.selectedPieces.size).toBe(0);
});

it.each(['foxhole', 'wire'])('changing %s cover affects only ticked squads here and releases the entire pickup', async (kind) => {
  const { host, units, drop, click } = await mountSetup({
    ...SK_S7,
    ruleset: 'full-asl',
    forces: SK_S7.forces.map(f => f.side === 'ge' ? { ...f, units: [{ def: 'ge.468', count: 4 }] } : f),
    ssr: [{
      module: 'fortifications',
      params: { side: 'ge', within: 'setup', ...(kind === 'foxhole' ? { foxholes: 2 } : { wire: 1 }) },
      text: 'German setup cover',
    }],
  });
  act(() => host.querySelector<HTMLButtonElement>('.fort-tile')!.click());
  click('zK7');
  for (const unit of units.slice(0, 3)) drop('zK7', unit.id);
  drop('zK8', units[3]!.id);

  for (const beneath of [true, false]) {
    const tray = [...host.querySelectorAll<HTMLButtonElement>('.tray-counter.placed')];
    const here = tray.filter(b => b.textContent?.includes('K7'));
    for (const button of [here[0]!, here[2]!, tray.find(b => b.textContent?.includes('K8'))!]) {
      act(() => button.click());
    }
    const picked = new Set(board.overlay.selectedPieces);
    expect(picked.size).toBe(3);
    act(() => board.onHexContextMenu('zK7', { x: 300, y: 300 }));
    const action = [...document.querySelectorAll<HTMLButtonElement>('.aw-item')].find(b => b.textContent?.includes(beneath ? '▾' : '▴'));
    expect(action).toBeDefined();
    act(() => action!.click());
    expect(board.overlay.selectedPieces.size).toBe(0);
    expect(host.querySelectorAll('.tray-counter.picked')).toHaveLength(0);
    click('zL9');
    for (const unit of units) {
      const loc = board.state.pieces[unit.id]!.loc;
      expect(loc).toMatchObject({ kind: 'hex', hex: unit === units[3] ? 'zK8' : 'zK7' });
      const covered = loc.kind === 'hex' && (kind === 'foxhole' ? loc.pos?.ent === 'foxhole' : loc.pos?.wire === 'beneath');
      expect(covered).toBe(beneath && picked.has(unit.id) && unit !== units[3]);
    }
  }
});

it('leaving a foxhole clears cover only for the squad that moved, even after it returns', async () => {
  const { host, units, drop, click } = await mountSetup({
    ...SK_S7, ruleset: 'full-asl',
    forces: SK_S7.forces.map(f => f.side === 'ge' ? { ...f, units: [{ def: 'ge.468', count: 2 }] } : f),
    ssr: [{ module: 'fortifications', params: { side: 'ge', within: 'setup', foxholes: 2 }, text: 'Setup cover' }],
  });
  act(() => host.querySelector<HTMLButtonElement>('.fort-tile')!.click());
  click('zK7');
  for (const unit of units) drop('zK7', unit.id);
  act(() => board.onHexContextMenu('zK7', { x: 300, y: 300 }));
  act(() => [...document.querySelectorAll<HTMLButtonElement>('.aw-item')].find(b => b.textContent?.includes('▾'))!.click());
  const covered = () => units.map(u => {
    const loc = board.state.pieces[u.id]!.loc;
    return loc.kind === 'hex' && loc.pos?.ent === 'foxhole';
  });
  expect(covered()).toEqual([true, true]);
  drop('zK8', units[0]!.id);
  drop('zK7', units[0]!.id);
  expect(covered()).toEqual([false, true]);
  act(() => host.querySelector<HTMLElement>('.fort-row .tray-hex')!.click());
  act(() => host.querySelector<HTMLButtonElement>('.fort-tile')!.click());
  click('zK7');
  expect(covered()).toEqual([false, false]);
});

it('a draft 1S pillbox accepts one ticked squad, releases it and accepts its replacement (B30.111)', async () => {
  const { host, units, drop, click } = await mountSetup({
    ...SK_S7, ruleset: 'full-asl',
    forces: SK_S7.forces.map(f => f.side === 'ge' ? { ...f, units: [{ def: 'ge.468', count: 2 }] } : f),
    ssr: [{ module: 'fortifications', params: { side: 'ge', within: 'setup', pillboxes: [{ capacity: 1, ca: 3, nca: 5 }] }, text: 'Setup pillbox' }],
  });
  act(() => host.querySelector<HTMLButtonElement>('.fort-tile')!.click());
  click('zK7');
  act(() => board.overlay.controls!.find(c => c.id === 'pb-0')!.onClick());
  for (const unit of units) drop('zK7', unit.id);
  const tick = (i: number) => act(() => host.querySelectorAll<HTMLButtonElement>('[data-setup-tray] .tray-counter')[i]!.click());
  const wheel = (inside: boolean) => {
    act(() => board.onHexContextMenu('zK7', { x: 300, y: 300 }));
    return [...document.querySelectorAll<HTMLButtonElement>('.aw-item')].find(b => b.textContent?.includes(inside ? 'in the pillbox' : 'outside the pillbox'))!;
  };
  const inside = () => units.filter(u => {
    const loc = board.state.pieces[u.id]!.loc;
    return loc.kind === 'hex' && loc.sub === 'pb';
  }).map(u => u.id);
  tick(0);
  const first = [...board.overlay.selectedPieces];
  const enter = wheel(true);
  expect(enter.getAttribute('aria-disabled'), enter.title).not.toBe('true');
  act(() => enter.click());
  expect(inside()).toEqual(first);
  tick(1);
  expect(wheel(true).getAttribute('aria-disabled')).toBe('true');
  act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
  tick(1);
  tick(0);
  const leave = wheel(false);
  act(() => leave.click());
  expect(inside()).toEqual([]);
  tick(1);
  const second = [...board.overlay.selectedPieces];
  const replace = wheel(true);
  act(() => replace.click());
  expect(inside()).toEqual(second);
  act(() => host.querySelector<HTMLElement>('.fort-row .tray-hex')!.click());
  expect(host.querySelector('.fort-row')).toBeNull();
  expect(inside()).toEqual([]);
  for (const unit of units) expect(board.state.pieces[unit.id]!.loc).toMatchObject({ kind: 'hex', hex: 'zK7' });
});

it('keeps a tray group through wheel dismissal, cancels it on the next Escape and places a new group together', async () => {
  const scenario = {
    ...SK_S7,
    forces: SK_S7.forces.map(f => f.side === 'ge' ? { ...f, units: [{ def: 'ge.468', count: 3 }] } : f),
  };
  const { host, click } = await mountSetup(scenario);
  const pickPair = () => {
    const counters = host.querySelectorAll<HTMLButtonElement>('.tray-counter:not(.placed)');
    act(() => counters[0]!.click());
    act(() => counters[2]!.click());
  };
  const escape = () => act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
  pickPair();
  expect(board.overlay.selectedPieces.size).toBe(2);
  act(() => board.onHexContextMenu('zM7', { x: 300, y: 300 }));
  expect(document.querySelector('.aw-backdrop')).toBeTruthy();
  escape();
  expect(board.overlay.selectedPieces.size).toBe(2);
  escape();
  expect(board.overlay.selectedPieces.size).toBe(0);
  pickPair();
  click('zM7');
  expect(host.querySelectorAll('.inspector .piece')).toHaveLength(2);
  expect(host.querySelectorAll('.tray-counter:not(.placed)')).toHaveLength(1);
  expect(board.overlay.selectedPieces.size).toBe(0);
});
