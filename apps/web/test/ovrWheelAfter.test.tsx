// @vitest-environment jsdom
import { act as reactAct, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { FixtureBuilder, fixtureActions, newGame, scenarioById } from '@asl/content';
import { moveState } from '@asl/rules';
import type { Session } from '../src/game/session';

/*
 * The wheel after and around a vehicular Overrun offers only what the engine accepts (ASLRB D7.13, C5.64, C5.33, D7.21):
 * - after an Overrun the vehicle's weapons fire only in another Overrun that MPh (Q&A to D7.13): its "Bounding First
 *   Fire…" entry is greyed with that reason, after an Overrun with all its weapons and after one with its FT only;
 * - a Gun marked No Fire after its OVR Prevention shot fires nothing more that Player Turn (C5.64): its entry is greyed;
 * - a vehicle's Bounding First Fire at a unit in its own Bypass hex turns its Gun to the hexside it came through, as the
 *   engine's legal shot does, and is made from the map (C5.33, D7.21).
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

/** The game screen over a live game (hotseat): each action it takes is submitted and recorded. */
async function mount(scenarioId: string, engine: Engine, state: GameState) {
  const acted: Record<string, unknown>[] = [];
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
        acted.push(a as Record<string, unknown>);
        setSt(engine.submit(st, full).state);
        setN((k) => k + 1);
        return null;
      },
    };
    return <GameScreen scenario={scenarioById(scenarioId)!} session={session} viewKey="ovr-wheel-after" onQuit={() => {}} />;
  }
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  cleanup = async () => {
    await reactAct(() => root.unmount());
    host.remove();
  };
  await reactAct(() => root.render(<Game />));
  return { host, acted };
}

const label = (b: HTMLButtonElement) => b.querySelector('.aw-label')?.textContent ?? '';
const items = (host: HTMLElement) => [...host.querySelectorAll<HTMLButtonElement>('.aw-item')];
const greyed = (b: HTMLButtonElement) => b.disabled || b.classList.contains('disabled');
async function openWheel(host: HTMLElement, hex: string) {
  target.hex = hex;
  await reactAct(() => [...host.querySelectorAll('button')].find((b) => b.textContent === 'Map menu')!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true })));
}
const entry = (host: HTMLElement, re: RegExp) => items(host).find((x) => re.test(label(x)));
async function pick(host: HTMLElement, re: RegExp) {
  const b = entry(host, re);
  expect(b, `${String(re)} among: ${items(host).map(label).join(' | ')}`).toBeTruthy();
  expect(greyed(b!), String(re)).toBe(false);
  await reactAct(() => b!.click());
}

/** A fixture's position, and a builder to play on from it. */
function fixture(scenarioId: string, id: string, seed = '') {
  const { engine, state } = newGame(scenarioById(scenarioId)!, `ovr-wheel-${id}${seed}`, { los: 'grid' });
  let s = state;
  for (const a of fixtureActions(engine, s, id)) s = engine.submit(s, a).state;
  return new FixtureBuilder(engine, s);
}
const hexOf = (s: GameState, id: string) => (s.pieces[id]!.loc as { hex: string }).hex;
/** The moving vehicle Overruns `hex` (its first Overrun way there, or the FT-only one), the DEFENDER passing everything. */
function overrun(f: FixtureBuilder, hex: string, ftOnly = false) {
  const side = f.decision.owner;
  const a = f.engine.legalActions(f.state, side).find((x) => x.type === 'move.step' && x['to'] === hex && x['vovr'] && !!(x['vovr'] as { ftOnly?: boolean }).ftOnly === ftOnly);
  if (!a) throw new Error(`no Overrun of ${hex}`);
  f.act({ type: 'move.step', to: hex, vovr: a['vovr'] });
  // The DEFENDER passes: OVR Prevention (C5.64), the "?" windows and every First Fire chance.
  for (let i = 0; i < 40 && f.decision.owner !== side; i++) {
    if (f.decision.kind === 'asl.ovr.prevention') f.act({ type: 'ovr.preventPass' });
    else f.pass();
  }
}

it('after an Overrun the tank\'s "Bounding First Fire…" entry is greyed with the D7.13 reason the engine gives', async () => {
  const f = fixture('asl-testbed-motion-overrun', 'ovr-open');
  const tank = f.unit('ge', 'ge.pzivh', 1);
  // Before: offered.
  f.act({ type: 'vmove.start', vehicle: tank });
  f.settle('ge');
  overrun(f, 'uU1');
  expect(f.state.pieces[tank]!.tags['ovrUsed']).toBe(true);
  // The engine refuses the MA's shots and its MGs' (Q&A to D7.13).
  const bff = f.engine.legalActions(f.state, 'ge').filter((a) => a.type === 'vmove.bff' || a.type === 'vmove.bffMg');
  expect(bff).toEqual([]);
  const { host } = await mount('asl-testbed-motion-overrun', f.engine, f.state);
  await openWheel(host, hexOf(f.state, tank));
  const g = entry(host, /^Bounding First Fire/);
  expect(g).toBeTruthy();
  expect(greyed(g!)).toBe(true);
  expect(g!.title).toMatch(/It has overrun this MPh: its weapons and PRC fire only in another Overrun \(ASLRB D7\.13\)/);
});

it('after an Overrun with its FT only, the Crocodile\'s MA and CMG are greyed too (D7.13)', async () => {
  const f = fixture('asl-testbed-transports', 'ovr-crocodile');
  const croc = f.unit('br', 'br.churcroc');
  f.act({ type: 'vmove.start', vehicle: croc });
  f.settle('br');
  overrun(f, 'wM10', true);
  if (moveState(f.engine.env(f.state))?.units[0] !== croc) return expect.unreachable('the Crocodile is no longer moving');
  const { host } = await mount('asl-testbed-transports', f.engine, f.state);
  await openWheel(host, hexOf(f.state, croc));
  const g = entry(host, /^Bounding First Fire/);
  expect(g).toBeTruthy();
  expect(greyed(g!)).toBe(true);
  expect(g!.title).toMatch(/D7\.13/);
});

it('a Gun marked No Fire after its OVR Prevention shot has its fire entry greyed with the C5.64 reason', async () => {
  // A seed whose crew passes the NMC on its To Hit DR (C5.64), so the Gun's own No Fire is what bars it.
  let f!: FixtureBuilder;
  let gun = '';
  for (let k = 0; k < 30; k++) {
    f = fixture('asl-testbed-motion-overrun', 'ovr-prevention', k ? `-${k}` : '');
    gun = f.sw('ru', 'ru.AT45L');
    // A Gun that has already fired (First Fire): its OVR Prevention shot is Intensive Fire, and it is marked No Fire (C5.64).
    f.state = { ...f.state, pieces: { ...f.state.pieces, [gun]: { ...f.state.pieces[gun]!, tags: { ...f.state.pieces[gun]!.tags, fire: 'first' } } } };
    f.settle('ge');
    // A seed whose dice end the fixture otherwise (the tank bogged, say) is no use here.
    const step = f.decision.owner === 'ge' ? f.engine.legalActions(f.state, 'ge').find((x) => x.type === 'move.step' && x['to'] === 'uU1' && x['vovr']) : undefined;
    if (!step) continue;
    f.act({ type: 'move.step', to: 'uU1', vovr: step['vovr'] as object });
    // The "?" window of the entry first (A12.1 fn 18), then OVR Prevention.
    for (let i = 0; i < 10 && f.decision.kind !== 'asl.ovr.prevention'; i++) f.pass();
    if (f.decision.kind !== 'asl.ovr.prevention') continue;
    f.act({ type: 'ovr.prevent', gun });
    const g = f.state.pieces[gun]!;
    const crew = g.loc.kind === 'held' ? f.state.pieces[g.loc.by] : undefined;
    if (crew && !crew.tags['broken'] && !crew.tags['pinned']) break;
  }
  expect(f.state.pieces[gun]?.tags['noFire']).toBe(true);
  // On to the next Defensive First Fire chance the Russian has in this MPh.
  for (let i = 0; i < 20 && !(f.decision.owner === 'ru' && f.decision.kind === 'firstFire'); i++) f.pass();
  expect(f.decision.owner).toBe('ru');
  const { host } = await mount('asl-testbed-motion-overrun', f.engine, f.state);
  await openWheel(host, 'uU1');
  const g = items(host).filter((b) => /45L AT Gun/.test(label(b)));
  expect(g.length).toBeGreaterThan(0);
  for (const b of g) expect(greyed(b), label(b)).toBe(true);
  expect(g.map((b) => b.title).join(' | ')).toMatch(/No Fire.*\(ASLRB C5\.64\)/);
  expect(g.map((b) => label(b)).join(' | ')).not.toMatch(/again \(Intensive\)/);
});

it('a tank in Motion in Bypass fires Bounding First Fire at the squad in its own hex from the map: the Gun turns as the engine\'s legal shot does (C5.33, D7.21)', async () => {
  const f = fixture('asl-testbed-motion', 'ovr-duel-ccrf');
  const env = f.engine.env(f.state);
  const tank = moveState(env)!.units[0]!;
  const at = hexOf(f.state, tank);
  const legal = f.engine.legalActions(f.state, 'ge').filter((a) => a.type === 'vmove.bff' && (a['shot'] as { target: string; targetType: string; ammo?: string }).target === at && (a['shot'] as { targetType: string }).targetType === 'ITT' && !(a['shot'] as { ammo?: string }).ammo);
  expect(legal).toHaveLength(1);
  const ca = (legal[0]!['shot'] as { ca?: number }).ca;
  expect(ca).toBeTypeOf('number');
  const { host, acted } = await mount('asl-testbed-motion', f.engine, f.state);
  await openWheel(host, at);
  await pick(host, /^Bounding First Fire/);
  await pick(host, / · Infantry · HE$/);
  // The squad's own hex, right-clicked: the lined-up shot is offered there.
  await openWheel(host, at);
  await pick(host, /^(Turn the (Gun|turret) and fire|Fire here)/);
  const shot = acted.find((a) => a['type'] === 'vmove.bff');
  expect(shot, 'the shot was made').toBeTruthy();
  expect(shot!['shot']).toMatchObject({ target: at, targetType: 'ITT', ca });
});
