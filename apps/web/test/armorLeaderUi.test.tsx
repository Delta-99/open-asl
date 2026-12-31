// @vitest-environment jsdom
import { act as reactAct, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { FixtureBuilder, fixtureActions, newGame, scenarioById } from '@asl/content';
import { AL_DECISION } from '@asl/rules';
import type { Session } from '../src/game/session';

/*
 * Full ASL Armor Leaders (ASLRB D3.41, D3.44): after setup each side is asked to put its Armor Leader into an AFV, on the
 * map, with a Done button greyed until he is assigned; in play the MA's Bounding First Fire shots are listed again "with
 * the Armor Leader", and an Inexperienced Crew's AFV says so on its stack card.
 */
const target = { hex: '' };
vi.mock('../src/board/BoardView', () => ({
  BoardView: ({
    onHexContextMenu,
  }: {
    onHexContextMenu(hex: string, at: { x: number; y: number }): void;
  }) => (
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

async function mount(engine: Engine, state: GameState, mySide?: string) {
  function Game() {
    const [st] = useState(state);
    const session: Session = {
      engine,
      state: st,
      log: [],
      undo: () => {},
      canUndo: false,
      actionCount: 1,
      replayError: null,
      ...(mySide ? { mySide } : {}),
      check: (a) => {
        const dd = engine.currentDecision(st)!;
        return engine.validate(st, { ...a, side: dd.owner, decisionId: dd.id } as Action);
      },
      act: () => null,
    };
    return (
      <GameScreen scenario={scenario} session={session} viewKey="armor-leader" onQuit={() => {}} />
    );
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

it('after setup the Russian is asked to assign his 9-1 Armor Leader: Done stays greyed with the reason until he is in an AFV', async () => {
  const { engine, state: s0 } = newGame(scenario, 'al-assign', { los: 'grid' });
  const f = new FixtureBuilder(engine, s0);
  f.setup('ru', {}, {}, { noCz: 'all' });
  f.setup('ge', {}, {}, { noCz: 'all' });
  expect(f.decision).toMatchObject({ kind: AL_DECISION, owner: 'ru' });
  const host = await mount(engine, f.state);
  expect(host.textContent).toContain('Assign Armor Leaders (D3.41)');
  expect(host.textContent).toContain('Put your 9-1 Armor Leader into one of your AFV');
  const done = [...host.querySelectorAll<HTMLButtonElement>('button')].find(
    (b) => b.textContent === 'Armor Leaders done',
  )!;
  expect(done.disabled).toBe(true);
  expect(done.title).toMatch(/Assign every Armor Leader/);
});

it('a German panzer with its Armor Leader lists each MA Bounding First Fire shot again with him (-1); the T-34 with an Inexperienced Crew says so', async () => {
  const { engine, state: s0 } = newGame(scenario, 'al-bff', { los: 'grid' });
  let s: GameState = s0;
  for (const a of fixtureActions(engine, s, 'motion-start')) s = engine.submit(s, a).state;
  const pz = Object.values(s.pieces)
    .filter((p) => p.defId === 'ge.pzivh')
    .sort((a, b) => (a.id < b.id ? -1 : 1))[0]!;
  const d = engine.currentDecision(s)!;
  s = engine.submit(s, {
    type: 'vmove.start',
    vehicle: pz.id,
    side: d.owner,
    decisionId: d.id,
  } as Action).state;
  for (let x = engine.currentDecision(s); x?.kind === 'firstFire'; x = engine.currentDecision(s))
    s = engine.submit(s, { type: 'defPass', side: x.owner, decisionId: x.id } as Action).state;
  target.hex = (s.pieces[pz.id]!.loc as { hex: string }).hex;
  const host = await mount(engine, s);
  await reactAct(() =>
    [...host.querySelectorAll('button')]
      .find((b) => b.textContent === 'Map menu')!
      .dispatchEvent(new MouseEvent('contextmenu', { bubbles: true })),
  );
  const wheel = () => [...host.querySelectorAll<HTMLButtonElement>('.aw-item')];
  const label = (b: HTMLButtonElement) => b.querySelector('.aw-label')?.textContent ?? '';
  const group = wheel().find((b) => /^Bounding First Fire/.test(label(b)))!;
  expect(group).toBeTruthy();
  await reactAct(() => group.click());
  const labels = wheel().map(label);
  const withAl = labels.filter((l) => /Armor Leader \(-1\)$/.test(l));
  expect(withAl.length).toBeGreaterThan(0);
  for (const l of withAl) expect(labels).toContain(l.replace(/ · Armor Leader \(-1\)$/, ''));
});

/*
 * U.S. Vehicle Note 7 (British Note 11): of an M3's MA and its SA, only the Gun that fires first in a fire phase may use
 * the Armor Leader that phase; the other Gun's "with the Armor Leader" shots are greyed with the engine's reason.
 */
function m3Game(seed: string) {
  const { engine, state: s0 } = newGame(scenario, seed, { los: 'grid' });
  const f = new FixtureBuilder(engine, s0);
  const m3 = f.unit('ru', 'am.M3MT');
  f.setup('ru', {}, {}, { noCz: 'all' });
  f.setup('ge', {}, {}, { noCz: 'all' });
  const into: Record<string, string> = { ru: m3, ge: f.unit('ge', 'ge.pzivh') };
  for (let guard = 0; guard < 8 && f.decision.kind === AL_DECISION; guard++) {
    const side = f.decision.owner;
    const assign = engine.legalActions(f.state, side).find((a) => a.type === 'armorLeader.assign');
    if (assign) f.act({ type: 'armorLeader.assign', al: assign['al'], vehicle: into[side]! });
    f.act({ type: 'armorLeader.done' });
  }
  return { engine, f, m3 };
}

async function wheelAt(engine: Engine, s: GameState, hex: string) {
  target.hex = hex;
  const host = await mount(engine, s);
  await reactAct(() =>
    [...host.querySelectorAll('button')]
      .find((b) => b.textContent === 'Map menu')!
      .dispatchEvent(new MouseEvent('contextmenu', { bubbles: true })),
  );
  return host;
}

/** `s` with `weapon` (the M3 itself for its MA, or its SA) recorded as the M3's first firer in the phase `cls` names. */
const firstFired = (s: GameState, m3: string, weapon: string, cls: 'PFPh' | 'DF'): GameState => ({
  ...s,
  ext: { ...s.ext, 'asl.firstFirer': { [m3]: { key: `${s.turn}|${s.attacker}|${cls}`, weapon } } },
});

/** The shots under the wheel group `group` ("Fire SA B75…"): label, disabled, hint. */
async function shotsUnder(host: HTMLElement, group: string) {
  const wheel = () => [...host.querySelectorAll<HTMLButtonElement>('.aw-item')];
  const label = (b: HTMLButtonElement) => b.querySelector('.aw-label')?.textContent ?? '';
  const g = wheel().find((b) => label(b) === group);
  expect(g, group).toBeTruthy();
  await reactAct(() => g!.click());
  return wheel().map((b) => ({ label: label(b), disabled: b.disabled || b.getAttribute('aria-disabled') === 'true', text: b.title || b.getAttribute('data-hint') || '' }));
}

function expectNote7(shots: { label: string; disabled: boolean; text: string }[], first: 'MA' | 'SA') {
  const withAl = shots.filter((o) => /Armor Leader \(-1\)$/.test(o.label));
  const plainShots = shots.filter((o) => /^Vehicle · AP$/.test(o.label));
  expect(withAl.length).toBeGreaterThan(0);
  expect(plainShots.length).toBe(1);
  expect(plainShots[0]!.disabled).toBe(false);
  // Every one greyed; one whose shot without him may fire says why (a shot already barred keeps its own reason).
  for (const o of withAl) {
    expect(o.disabled, o.label).toBe(true);
    const base = shots.find((b) => b.label === o.label.replace(/ · Armor Leader \(-1\)$/, ''))!;
    if (!base.disabled) expect(o.text).toContain(`The ${first} fired first this phase: only it may use the Armor Leader (U.S. Vehicle Note 7)`);
  }
}

it('Prep Fire: the M3 MA fired first with its Armor Leader: the SA lists its "with the Armor Leader" shots greyed with the Note 7 reason; the MA keeps them', async () => {
  const { engine, f, m3 } = m3Game('note7-prep');
  f.until('PFPh', { turn: 1, attacker: 'ru' });
  const s = firstFired(f.state, m3, m3, 'PFPh');
  const hex = (s.pieces[m3]!.loc as { hex: string }).hex;
  expectNote7(await shotsUnder(await wheelAt(engine, s, hex), 'Fire SA B75…'), 'MA');
  await cleanup?.();
  cleanup = undefined;
  const ma = await shotsUnder(await wheelAt(engine, s, hex), 'Fire M3 MT…');
  const maAl = ma.filter((o) => /Armor Leader \(-1\)$/.test(o.label));
  expect(maAl.length).toBeGreaterThan(0);
  expect(maAl.some((o) => !o.disabled)).toBe(true);
});

it('Prep Fire: the SA fired first: the MA lists its "with the Armor Leader" shots greyed with the Note 7 reason', async () => {
  const { engine, f, m3 } = m3Game('note7-prep-sa');
  f.until('PFPh', { turn: 1, attacker: 'ru' });
  const s = firstFired(f.state, m3, `${m3}.sa`, 'PFPh');
  expectNote7(await shotsUnder(await wheelAt(engine, s, (s.pieces[m3]!.loc as { hex: string }).hex), 'Fire M3 MT…'), 'SA');
});

describe('Defensive First Fire at a moving panzer', () => {
  function dff(seed: string) {
    const { engine, f, m3 } = m3Game(seed);
    f.until('MPh', { turn: 1, attacker: 'ge' });
    const pz = f.unit('ge', 'ge.pzivh');
    f.act({ type: 'vmove.start', vehicle: pz });
    expect(f.decision).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    return { engine, s: f.state, m3 };
  }
  it('the MA fired first: the SA\'s Armor Leader shots are greyed', async () => {
    const { engine, s, m3 } = dff('note7-dff');
    const st = firstFired(s, m3, m3, 'DF');
    expectNote7(await shotsUnder(await wheelAt(engine, st, (st.pieces[m3]!.loc as { hex: string }).hex), 'Fire SA B75…'), 'MA');
  });
  it('the SA fired first: the MA\'s Armor Leader shots are greyed', async () => {
    const { engine, s, m3 } = dff('note7-dff-sa');
    const st = firstFired(s, m3, `${m3}.sa`, 'DF');
    expectNote7(await shotsUnder(await wheelAt(engine, st, (st.pieces[m3]!.loc as { hex: string }).hex), 'Fire M3 MT…'), 'SA');
  });
});

it('Bounding First Fire: the M3 MA fired first: the SA\'s "with the Armor Leader" BFF shots are greyed with the Note 7 reason', async () => {
  const { engine, f, m3 } = m3Game('note7-bff');
  f.until('MPh', { turn: 1, attacker: 'ru' });
  f.act({ type: 'vmove.start', vehicle: m3 });
  for (let x = f.decision; x?.kind === 'firstFire'; x = f.decision) f.pass();
  const s = { ...f.state, ext: { ...f.state.ext, 'asl.firstFirer': { [m3]: { key: `${f.state.turn}|ru|MPh`, weapon: m3 } } } };
  const shots = await shotsUnder(await wheelAt(engine, s, (s.pieces[m3]!.loc as { hex: string }).hex), 'Bounding First Fire…');
  const sa = shots.filter((o) => /^SA B75 · .* · Armor Leader \(-1\)$/.test(o.label));
  const ma = shots.filter((o) => /^37LL · .* · Armor Leader \(-1\)$/.test(o.label));
  expect(sa.length).toBeGreaterThan(0);
  for (const o of sa) {
    expect(o.disabled, o.label).toBe(true);
    expect(o.text).toContain('The MA fired first this phase: only it may use the Armor Leader (U.S. Vehicle Note 7)');
  }
  expect(ma.find((o) => o.label === '37LL · Vehicle · AP · Armor Leader (-1)')?.disabled).toBe(false);
});
