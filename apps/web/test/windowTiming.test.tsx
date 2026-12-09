// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act as reactAct, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Action, Engine, GameState, LoggedEvent } from '@asl/engine';
import { ASL_TESTBED_HOB_SCENARIO, ASL_TESTBED_SCENARIO, newSk1Game } from '@asl/content';
import { presentationMs, redactState, type ScenarioDef } from '@asl/rules';
import { useGameFx } from '../src/fx/useGameFx';
import { usePresentation } from '../src/game/presentation';
import pickTwo from './fixtures/sniperPickTwo.json';
import chain from './fixtures/sniperChain.json';

vi.mock('../src/audio/engine', () => ({ playSfx: () => {} }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/*
 * A window's fixed wait begins once every screen at Full has shown what led to it (ASLRB A12.1 footnote 18, A14.2-A14.4):
 * the server times each action on its public events (`presentationMs`) and queues them as the screens do. These games,
 * played online, are fed to the screen at the times their actions were committed; the screen must reveal each action's
 * last event (the window it opens) when the server's clock says, never later.
 */

interface Recorded {
  scenarioId: string;
  seed: string;
  /** The screen opened on the position after this action (nothing before it is played). */
  loadedAt: number;
  actions: { seq: number; at?: number; action: Action }[];
}
const SCENARIOS: Record<string, ScenarioDef> = { [ASL_TESTBED_SCENARIO.id]: ASL_TESTBED_SCENARIO, [ASL_TESTBED_HOB_SCENARIO.id]: ASL_TESTBED_HOB_SCENARIO };

/** When the board first showed each event seq (ms on the fake clock). */
const shown: { seq: number; at: number }[] = [];
function Screen({ engine, state, log }: { engine: Engine; state: GameState; log: LoggedEvent[] }) {
  const present = usePresentation(engine, state, log, false, 0);
  if (shown[shown.length - 1]?.seq !== present.state.seq) shown.push({ seq: present.state.seq, at: performance.now() });
  useGameFx(engine.env(state), log, engine.currentDecision(present.state), 'full', 'ru', present, 0);
  return null;
}
let root: Root | null = null;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance', 'Date'] });
  root = createRoot(document.createElement('div'));
  shown.length = 0;
});
afterEach(() => {
  reactAct(() => root?.unmount());
  root = null;
  vi.useRealTimers();
});

/** Fine steps, so each reveal renders when it is made. */
function advance(ms: number) {
  for (let t = 0; t < ms; t += 20) reactAct(() => vi.advanceTimersByTime(Math.min(20, ms - t)));
}

/**
 * Play a recorded game to the screen: each action arrives at its commit time. Returns, for each action, when the server's
 * presentation clock says its last event is shown and when the screen showed it.
 */
function play(rec: Recorded): { seq: number; model: number; screen: number }[] {
  const { engine, state: s0 } = newSk1Game(SCENARIOS[rec.scenarioId]!, rec.seed);
  let state = s0;
  let log: LoggedEvent[] = [];
  const later: { seq: number; at: number; events: LoggedEvent[]; state: GameState; pub: LoggedEvent[] }[] = [];
  for (const a of rec.actions) {
    const t = engine.submit(state, a.action);
    if (a.seq > rec.loadedAt) later.push({ seq: a.seq, at: a.at!, events: t.events, state: t.state, pub: engine.redactTransition(null, (x) => redactState(engine, x, null), state, t.events) });
    else log = [...log, ...t.events];
    state = t.state;
  }
  const opened = rec.actions.reduce((s, a) => (a.seq <= rec.loadedAt ? engine.submit(s, a.action).state : s), s0);
  reactAct(() => root!.render(createElement(Screen, { engine, state: opened, log })));
  const base = performance.now();
  // The server's queue (`presentationClock`): an action starts at the later of its commit and the end of those before it.
  let playbackEnd = 0;
  const out: { seq: number; model: number; screen: number }[] = [];
  for (const b of later) {
    const now = performance.now() - base;
    if (b.at > now) advance(b.at - now);
    log = [...log, ...b.events];
    reactAct(() => root!.render(createElement(Screen, { engine, state: b.state, log })));
    const t = presentationMs(b.pub);
    const start = Math.max(playbackEnd, b.at);
    playbackEnd = start + t.queueMs;
    out.push({ seq: b.state.seq, model: start + t.revealMs, screen: NaN });
  }
  advance(30_000);
  for (const o of out) o.screen = shown.find((x) => x.seq >= o.seq)!.at - base;
  return out;
}

describe('the screen shows each action as the server\'s presentation clock says (A12.1 footnote 18, A14.2-A14.4)', () => {
  it('a Sniper attack on two picked targets with a new Sniper dr, on a screen opened while the Sniper player chose (A14.2)', () => {
    // The card of a sequence the screen joined midway takes no beat of its own: the Check window after the attack
    // opens when it does on every screen that saw the start.
    const r = play(pickTwo as Recorded);
    expect(r).toHaveLength(2);
    for (const o of r) expect(Math.abs(o.screen - o.model), `seq ${o.seq}`).toBeLessThanOrEqual(25);
  });

  it('a chain of orders sent back to back, through two Sniper attacks and their windows', () => {
    const r = play(chain as Recorded);
    for (const o of r) expect(Math.abs(o.screen - o.model), `seq ${o.seq}`).toBeLessThanOrEqual(25);
  });

  it('timers that fire late (a busy screen) put the windows back by that much, never more along the chain', () => {
    // Every beat is scheduled from its batch's start, the batches from the queue's end: a late callback delays only itself.
    const late = 150;
    const set = window.setTimeout;
    vi.spyOn(window, 'setTimeout').mockImplementation(((f: () => void, ms?: number) => set(f, (ms ?? 0) + late)) as typeof window.setTimeout);
    const r = play(chain as Recorded);
    for (const o of r) expect(o.screen - o.model, `seq ${o.seq}`).toBeLessThanOrEqual(late + 25);
  });
});
