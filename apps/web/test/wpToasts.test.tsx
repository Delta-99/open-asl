// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act as reactAct, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { aslConcealmentModules, aslCoreModules, piecesModule, turnModule } from '@asl/rules';
import { sk1CoreModules } from '../../../packages/rules/src/sk1';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../../packages/rules/src/sk3';
import { act, makeEngine } from '../../../packages/rules/test/fixtures';
import { usePresentation } from '../src/game/presentation';
import { useGameFx, type BoardFx, type DiceToast, type GameFx } from '../src/fx/useGameFx';
import { describeEvents } from '../src/game/describe';

vi.mock('../src/audio/engine', () => ({ playSfx: () => {} }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/*
 * A WP grenade's NMC shown as an ordnance WP hit is (ASLRB A24.3, A24.31): the placement dr's toast says the WP is placed
 * and who takes a NMC; each unit's check on its own toast with its TEM, the colored die ringed on a colored 6 (Critical Hit,
 * TEM added); WP flashes over the Location; the log has the same lines.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];

let seen: GameFx | null = null;
const fxSeen: BoardFx[] = [];
function Screen({ engine, state, log }: { engine: Engine; state: GameState; log: LoggedEvent[] }) {
  const present = usePresentation(engine, state, log, false, 0);
  seen = useGameFx(engine.env(state), log, engine.currentDecision(present.state), 'full', 'am', present, 0);
  fxSeen.push(...seen.boardFx);
  return null;
}
let root: Root | null = null;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] });
  root = createRoot(document.createElement('div'));
  fxSeen.length = 0;
});
afterEach(() => {
  reactAct(() => root?.unmount());
  root = null;
  seen = null;
  vi.useRealTimers();
});

/** A U.S. 7-6-8 in zK4 throws WP into the woods of zK5, where a German 4-6-7 stands: the toasts and log it makes. */
function throwWp(nmcDice: number[]): { toasts: DiceToast[]; log: string[] } {
  const { engine, state } = makeEngine({
    board: 'z',
    terrain: { zK5: { terrain: 'woods' } },
    modules: ASL,
    startPhase: 'MPh',
    pieces: [
      { id: 'a1', def: 'am.768', side: 'am', hex: 'zK4' },
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
    ],
    dice: [1, ...nmcDice, ...Array(40).fill(4)],
  }) as { engine: Engine; state: GameState };
  const created = engine.createGame({ scenarioId: 'test', sides: state.sides, attacker: state.attacker, seed: 'test' });
  const s = act(engine, state, { type: 'move.start', units: ['a1'] });
  const t = act(engine, s.state, { type: 'move.smoke', unit: 'a1', target: 'zK5', wp: true } as never);
  const base = created.events.length + s.events.length;
  const events = (t.events as LoggedEvent[]).map((e, i) => ({ ...e, seq: base + i + 1 }));
  reactAct(() => root!.render(createElement(Screen, { engine, state: s.state, log: [...created.events, ...(s.events as LoggedEvent[])] })));
  reactAct(() => root!.render(createElement(Screen, { engine, state: t.state, log: [...created.events, ...(s.events as LoggedEvent[]), ...events] })));
  reactAct(() => vi.advanceTimersByTime(30000));
  const log = describeEvents(engine.env(t.state), events).map((l) => `${l.text} | ${l.detail ?? ''}`);
  return { toasts: seen!.history, log };
}

describe('the WP NMC toast (ASLRB A24.31)', () => {
  it('the placement toast says where the WP went and who takes the NMC; a colored 6 rings the colored die', () => {
    const { toasts, log } = throwWp([2, 6]);
    const placed = toasts.find((x) => x.results.some((r) => /WP placed in .*K5 \(\+1\)/.test(r)))!;
    expect(placed).toBeDefined();
    expect(placed.results.some((r) => /^WP in .*K5: German 4.?-6-7 take a NMC$/.test(r))).toBe(true);
    const nmc = toasts.find((x) => x.dice.join() === '2,6')!;
    expect(nmc.ringColored).toMatch(/colored 6: Critical Hit, TEM added/);
    expect(nmc.detail).toMatch(/\+1 TEM \(colored 6: Critical Hit: TEM added\)/);
    expect(fxSeen.some((f) => f.kind === 'text' && f.text === 'WP')).toBe(true);
    // The log carries the same: the WP placed, the NMC set, the check with its TEM.
    expect(log.some((l) => /WP placed \(\+1\)/.test(l))).toBe(true);
    expect(log.some((l) => /WP in .*K5: .*take a NMC, TEM subtracted/.test(l))).toBe(true);
    expect(log.some((l) => /^ {2}MC German .*broken \| WP NMC, \+1 TEM \(colored 6: Critical Hit: TEM added\)/.test(l))).toBe(true);
  });

  it('a white 6 is no Critical Hit: the TEM is subtracted and no die is ringed', () => {
    const { toasts } = throwWp([6, 2]);
    const nmc = toasts.find((x) => x.dice.join() === '6,2')!;
    expect(nmc.ringColored).toBeUndefined();
    expect(nmc.detail).toMatch(/-1 TEM/);
  });
});

const run = (engine: Engine, state: GameState, events: [string, object][]) => {
  const created = engine.createGame({ scenarioId: 'test', sides: state.sides, attacker: state.attacker, seed: 'test' }).events;
  const show = (log: LoggedEvent[]) => reactAct(() => root!.render(createElement(Screen, { engine, state, log })));
  show(created);
  const at = created.length ? created[created.length - 1]!.seq : 0;
  show([...created, ...events.map(([type, payload], i) => ({ seq: at + i + 1, type, payload }) as LoggedEvent)]);
  reactAct(() => vi.advanceTimersByTime(5000));
  return [...seen!.history, ...seen!.toasts];
};

describe('the titles and lines of a WP NMC and a WP Flame DR toast (ASLRB A24.31, A24.32)', () => {
  it('a check is titled with the unit that took it, though ELR replaces it in the same batch (A19.13)', () => {
    // The state in hand is after the batch: the 4-6-7 is a 4-4-7 by now.
    const { engine, state } = makeEngine({ startPhase: 'MPh', pieces: [{ id: 'ge.g1', def: 'ge.447', side: 'ge', hex: 'yO5', tags: { broken: true } }] });
    const toasts = run(engine, state, [
      ['dice.rolled', { label: 'WP NMC: MC for ge.g1', dice: [5, 6] }],
      ['sk1.check', { unit: 'ge.g1', kind: 'MC', outcome: 'broken', dr: 11, final: 11, target: 7 }],
      ['piece.replaced', { id: 'ge.g1', defId: 'ge.447', from: 'ge.467', reason: 'elr' }],
    ]);
    const t = toasts.find((x) => /WP NMC/.test(x.label))!;
    expect(t.label).toBe('WP NMC: MC for German 4¹-6-7');
  });

  it('a Flame DR shows its DRM and its Final DR against the Kindling Number', () => {
    const { engine, state } = makeEngine({ startPhase: 'MPh', pieces: [{ id: 'a1', def: 'am.747', side: 'am', hex: 'yN5' }] });
    const toasts = run(engine, state, [
      ['dice.rolled', { label: 'Flame DR in yS3', dice: [5, 3] }],
      ['asl.fire.attackFlame', { loc: 'yS3', source: 'wp', dr: [5, 3], drm: -1, needed: 9, flame: false, explain: [] }],
    ]);
    expect(toasts.find((x) => /Flame DR/.test(x.label))!.results).toEqual(['Flame in S3: DR 8 -1 → Final 7, needs 9: no fire']);
  });
});
