// @vitest-environment jsdom
import { act as reactAct, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { FixtureBuilder, TESTBED_FORTIFIED, fixtureActions, newGame, scenarioById } from '@asl/content';
import { HD_CREST, HD_SETUP_DECISION, HD_SIDES_DECISION, isInexperienced } from '@asl/rules';
import type { Session } from '../src/game/session';
import { HD_SHIFT, digInHint, hdChits, hdCounter, hdManeuverHint, hdSetupUi, hdSidesUi } from '../src/game/hdUi';

/*
 * Full ASL Hull Down on a Crest Line (ASLRB D4.22, D4.221) in the client: the MPh wheel entry "Hull Down Maneuver (2 MP)"
 * greyed with the engine's reason until the vehicle has just entered its Crest-Line hex or changed VCA there; the owner's
 * map handles for the HD hexsides; the setup attempts; the HD counter turned to its hexsides.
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

const scenario = scenarioById('asl-testbed-vehicles')!;

async function mount(engine: Engine, state: GameState) {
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
      check: (a) => {
        const dd = engine.currentDecision(st)!;
        return engine.validate(st, { ...a, side: dd.owner, decisionId: dd.id } as Action);
      },
      act: () => null,
    };
    return <GameScreen scenario={scenario} session={session} viewKey="hd" onQuit={() => {}} />;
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

/** The T-34 M41 set up on board u's hill rim in D5 (lower Crest Line hexsides 1-4), the Germans as the bed has them. */
function bed(seed: string) {
  const { engine, state } = newGame(scenario, seed, { los: 'grid' });
  const f = new FixtureBuilder(engine, state);
  const t34 = Object.values(f.state.pieces).find((p) => p.defId === 'ru.T34M41')!.id;
  f.fortify(TESTBED_FORTIFIED);
  f.setup('ru', { [t34]: 'uD5' }, {}, { noCz: 'all' });
  for (let i = 0; i < 20 && f.decision.kind !== 'setup'; i++) f.pass();
  f.setup('ge', {}, {}, { noCz: 'all' });
  return { f, t34 };
}

const wheelOf = async (host: HTMLElement) => {
  await reactAct(() => [...host.querySelectorAll('button')].find((b) => b.textContent === 'Map menu')!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true })));
  return [...host.querySelectorAll<HTMLButtonElement>('.aw-item')].map((b) => ({ label: b.querySelector('.aw-label')?.textContent ?? '', disabled: b.disabled || b.getAttribute('aria-disabled') === 'true', title: b.title || b.getAttribute('data-hint') || '' }));
};

it('the setup attempts: the T-34 on the rim is offered, with Done', () => {
  const { f, t34 } = bed('hd-ui-setup');
  for (let i = 0; i < 20 && f.decision.kind !== HD_SETUP_DECISION; i++) f.pass();
  const ui = hdSetupUi(f.engine.env(f.state), f.decision, 'ru');
  expect(ui?.vehicles).toEqual([{ id: t34, hex: 'uD5' }]);
  expect(hdSetupUi(f.engine.env(f.state), f.decision, 'ge')).toBeNull();
});

it('the MPh wheel offers the HD Maneuver greyed with its reason after the Start MP, and open after a VCA change in the hex', async () => {
  const { f, t34 } = bed('hd-ui-wheel');
  for (let i = 0; i < 20 && f.decision.kind === HD_SETUP_DECISION; i++) f.act({ type: 'hdSetup.done' });
  for (let i = 0; i < 600 && !(f.state.phase === 'MPh' && f.state.attacker === 'ru' && f.decision.owner === 'ru' && f.decision.kind === 'phase'); i++) f.pass();
  f.act({ type: 'vmove.start', vehicle: t34 });
  for (let x = f.engine.currentDecision(f.state); x?.kind === 'firstFire'; x = f.engine.currentDecision(f.state)) f.state = f.engine.submit(f.state, { type: 'defPass', side: x.owner, decisionId: x.id } as Action).state;
  target.hex = 'uD5';
  let host = await mount(f.engine, f.state);
  let hd = (await wheelOf(host)).find((e) => /^Hull Down Maneuver/.test(e.label));
  expect(hd).toBeTruthy();
  expect(hd!.disabled).toBe(true);
  await cleanup?.();
  cleanup = undefined;
  const vca = Number(f.state.pieces[t34]!.tags['vca']);
  f.act({ type: 'vmove.turn', vca: (vca + 1) % 6 });
  for (let x = f.engine.currentDecision(f.state); x?.kind === 'firstFire'; x = f.engine.currentDecision(f.state)) f.state = f.engine.submit(f.state, { type: 'defPass', side: x.owner, decisionId: x.id } as Action).state;
  host = await mount(f.engine, f.state);
  hd = (await wheelOf(host)).find((e) => /^Hull Down Maneuver/.test(e.label));
  expect(hd!.disabled).toBe(false);
  // Its hint names this T-34's own dr modifiers (D4.22).
  expect(hd!.title).toBe(hdManeuverHint(f.engine.env(f.state), t34, 'ru'));
  expect(hd!.title).toContain('+2 CT Russian AFV');
  // The owner's pick of the HD hexsides after a dr allowing two: one map handle per contiguous choice (uD5's lower sides 1-4).
  const pick = { id: 'd', kind: HD_SIDES_DECISION, owner: 'ru', data: { vehicle: t34, hex: 'uD5', allowed: 2, windows: [(1 << 1) | (1 << 2), (1 << 2) | (1 << 3), (1 << 3) | (1 << 4)], setup: false } };
  const ui = hdSidesUi(f.engine.env(f.state), pick as never, 'ru', 0, (h) => h);
  expect(ui!.handles.length).toBe(3);
  expect(hdSidesUi(f.engine.env(f.state), pick as never, 'ge', 0, (h) => h)).toBeNull();
  expect(ui!.handles[0]!.hint).toMatch(/Hull Down behind the Crest Line toward u/);
});

it('after the HD Maneuver Attempt the Bounding First Fire entry is greyed with the must-Stop reason, as every other entry but Stop (D4.22)', async () => {
  const { f, t34 } = bed('hd-ui-wheel');
  for (let i = 0; i < 20 && f.decision.kind === HD_SETUP_DECISION; i++) f.act({ type: 'hdSetup.done' });
  for (let i = 0; i < 600 && !(f.state.phase === 'MPh' && f.state.attacker === 'ru' && f.decision.owner === 'ru' && f.decision.kind === 'phase'); i++) f.pass();
  const defPass = () => {
    for (let x = f.engine.currentDecision(f.state); x?.kind === 'firstFire'; x = f.engine.currentDecision(f.state)) f.state = f.engine.submit(f.state, { type: 'defPass', side: x.owner, decisionId: x.id } as Action).state;
  };
  f.act({ type: 'vmove.start', vehicle: t34 });
  defPass();
  const vca = Number(f.state.pieces[t34]!.tags['vca']);
  f.act({ type: 'vmove.turn', vca: (vca + 1) % 6 });
  defPass();
  target.hex = 'uD5';
  // Before the attempt the T-34 may Bounding First Fire.
  let host = await mount(f.engine, f.state);
  expect((await wheelOf(host)).find((e) => /^Bounding First Fire/.test(e.label))?.disabled).toBe(false);
  await cleanup?.();
  cleanup = undefined;
  f.act({ type: 'vmove.hdManeuver' });
  defPass();
  if (f.decision.kind === HD_SIDES_DECISION) f.act({ type: 'hd.sides', sides: (f.decision.data as { windows: number[] }).windows[0]! });
  defPass();
  host = await mount(f.engine, f.state);
  const wheel = await wheelOf(host);
  const bff = wheel.find((e) => /^Bounding First Fire/.test(e.label));
  expect(bff).toBeTruthy();
  expect(bff!.disabled).toBe(true);
  expect(bff!.title).toBe('The Hull Down Maneuver Attempt is made: the vehicle must now Stop (ASLRB D4.22)');
  expect(wheel.find((e) => /^Stop/.test(e.label))?.disabled).toBe(false);
});

it('the HD counter is turned to its hexsides: HD1 top at hexside 4, HD2 its first side clockwise, HD3 its middle', () => {
  expect(hdCounter(1 << 4)).toEqual({ marker: 'HD1', angle: 0 });
  expect(hdCounter(1 << 1)).toEqual({ marker: 'HD1', angle: 180 });
  expect(hdCounter((1 << 4) | (1 << 5))).toEqual({ marker: 'HD2', angle: 0 });
  expect(hdCounter((1 << 5) | (1 << 0))).toEqual({ marker: 'HD2', angle: 60 });
  expect(hdCounter((1 << 3) | (1 << 4) | (1 << 5))).toEqual({ marker: 'HD3', angle: 0 });
  expect(hdCounter(0)).toBeNull();
});

it('the HD counter beneath the AFV is drawn shifted out toward its hexsides, so its marked edge shows (D4.221)', () => {
  const { f, t34 } = bed('hd-shift');
  const p = f.state.pieces[t34]!;
  const env = f.engine.env(f.state);
  expect(hdChits(env, p)).toEqual([]);
  const hd = { ...p, tags: { ...p.tags, [HD_CREST]: 1 << 4 } };
  expect(hdChits(env, hd)).toEqual([{ marker: 'HD1', angle: 0, over: false, shift: HD_SHIFT }]);
  expect(HD_SHIFT).toBeGreaterThan(0.2);
});

it('the dig-in hint cites the Dug-In AFV of D9.54 in full ASL, and keeps the special rule\'s own +1 To Hit in the Starter Kit', () => {
  const full = digInHint(true, { thDrm: 1, rule: 'SSR 4' });
  expect(full).toContain('D9.54');
  expect(full).toContain('SSR 4');
  expect(full).toContain('HD to all Direct Fire');
  expect(full).not.toContain('hull hit is a miss');
  expect(digInHint(false, { thDrm: 1, rule: 'SSR 3' })).toBe('A dug-in AFV never moves from its setup hex or changes its VCA; +1 To Hit against it and any hull hit is a miss (SSR 3)');
});

it('the HD Maneuver hint lists the dr modifiers this vehicle has now, the Armor Leader only to his owner (D4.22, D3.41, D3.45)', () => {
  const motion = scenarioById('asl-testbed-motion')!;
  const { engine, state: s0 } = newGame(motion, 'hd-hint', { los: 'grid' });
  let s: GameState = s0;
  for (const a of fixtureActions(engine, s, 'motion-start')) s = engine.submit(s, a).state;
  const env = engine.env(s);
  const one = (def: string) => Object.values(s.pieces).filter((p) => p.defId === def).sort((a, b) => (a.id < b.id ? -1 : 1))[0]!;
  // The PzKpfw IIIN, Buttoned Up: +1 BU only, no CT Russian AFV.
  const iiin = hdManeuverHint(env, one('ge.pziiin').id, 'ge');
  expect(iiin).toContain('(+1 BU)');
  expect(iiin).not.toContain('Russian');
  expect(iiin).not.toContain('Armor Leader');
  // The first PzKpfw IVH holds the German 9-1 Armor Leader: his -1 for his owner, kept from the Russian.
  const ivh = one('ge.pzivh').id;
  expect(hdManeuverHint(env, ivh, 'ge')).toContain('-1 Armor Leader');
  expect(hdManeuverHint(env, ivh, 'ru')).not.toContain('Armor Leader');
  // A T-34 with an Inexperienced Crew: CT Russian AFV and the crew's +1, public (the SSR names it).
  const t34 = Object.values(s.pieces).find((p) => p.defId === 'ru.T34M41' && isInexperienced(p))!;
  for (const viewer of ['ru', 'ge']) {
    const h = hdManeuverHint(env, t34.id, viewer);
    expect(h).toContain('+2 CT Russian AFV');
    expect(h).toContain('+1 Inexperienced Crew');
  }
  // At setup the -1 is listed too.
  expect(hdManeuverHint(env, t34.id, 'ru', true)).toContain('-1 attempt during setup');
});
