// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act as reactAct, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Action, Ctx, Engine, GameState, LoggedEvent, RuleModule, SideId } from '@asl/engine';
import { ASL_TESTBED_SCENARIO, FixtureBuilder, TESTBED_FORTIFIED, newGame } from '@asl/content';
import {
  CZ_DEF,
  CZ_DEF_ID,
  CZ_SIDE_KEY,
  CZ_WINDOW,
  FP,
  SNIPER_ATTACK,
  SNIPER_PLACED_EVENT,
  aslConcealmentModules,
  aslCoreModules,
  piecesModule,
  redactState,
  sk1CoreModules,
  sk2CoreModules,
  sk3CoreModules,
  turnModule,
  type FireDeclaration,
  type FireMode,
  type ResolveFireFn,
  type ScenarioDef,
  type SniperAttackFn,
} from '@asl/rules';
import { makeEngine, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { SNIPER_BEAT_MS, SniperTimeline, isSniperRoll, sniperBeatsOf, sniperTokenPlace, type SniperBeat, type SniperCard } from '../src/fx/sniperBeats';
import { DiceTray } from '../src/fx/DiceTray';
import type { DiceToast, GameFx } from '../src/fx/useGameFx';
import { useGameFx } from '../src/fx/useGameFx';
import { usePresentation } from '../src/game/presentation';
import { sniperHudMark, sniperOrderEntries } from '../src/game/sniper';

const played: string[] = [];
vi.mock('../src/audio/engine', () => ({ playSfx: (name: string) => played.push(name) }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/*
 * The Sniper's presentation (ASLRB A14.1–A14.4): the beats built from a seat's events in the rule's order, their lengths
 * (each its kind's alone), the Sniper card's lines, the toast marked as the SAN, the sounds, the board effects; the twins
 * that a seat which may not know what a "?", a hidden or an uninspected unit hides gets the same beats; the standing-order
 * toggles on the Sniper counters' wheel and the HUD's pinned mark.
 */

// ---------------------------------------------------------------- the beats from events

function placed() {
  const g = newGame(ASL_TESTBED_SCENARIO, 'sniper-beats');
  const f = new FixtureBuilder(g.engine, g.state);
  f.holdSnipers = true;
  f.fortify(TESTBED_FORTIFIED);
  f.setup('ru', {});
  f.setup('ge', {});
  f.placeSnipers();
  return { g, f };
}
const ev = (list: { type: string; payload: Record<string, unknown> }[]) => list.map((e, k) => ({ ...e, seq: k + 1 })) as LoggedEvent[];
const kinds = (bs: SniperBeat[]) => bs.map((b) => b.kind);
const lines = (bs: SniperBeat[]) => bs.flatMap((b) => (b.line ? [`${b.line.label}: ${b.line.text}`] : []));
const sounds = (bs: SniperBeat[]) => bs.map((b) => b.sounds.map((x) => x.name));

describe('the Sniper beats, built from the events in the rule\'s order (A14.2)', () => {
  it('an effective attack on a squad: SAN, dr, direction, distance, the move, the target, the result, the Check, each its own length', () => {
    const { g, f } = placed();
    const env = g.engine.env(f.state);
    const sq = Object.values(f.state.pieces).find((p) => p.side === 'ge' && p.loc.kind === 'hex' && p.defId === 'ge.467')!;
    const hex = (sq.loc as { hex: string }).hex;
    const bs = sniperBeatsOf(
      env,
      ev([
        { type: 'dice.rolled', payload: { label: 'Prep Fire', dice: [3, 4] } },
        { type: 'asl.sniper.activated', payload: { side: 'ru', by: 'ge', total: 7 } },
        { type: 'dice.rolled', payload: { label: 'Sniper dr', dice: [1] } },
        { type: 'asl.sniper.dr', payload: { side: 'ru', dr: 1, effective: true } },
        { type: 'dice.rolled', payload: { label: 'Random Location DR', dice: [3, 5] } },
        { type: 'asl.sniper.located', payload: { side: 'ru', from: 'uK8', dr: [3, 5], hexside: 5, hexes: 3, to: hex } },
        { type: 'asl.sniper.moved', payload: { side: 'ru', from: 'uK8', to: hex } },
        { type: 'asl.sniper.target', payload: { side: 'ru', loc: hex, targets: [sq.id] } },
        { type: 'piece.tagged', payload: { id: sq.id, tags: { broken: true } } },
        { type: 'asl.sniper.result', payload: { side: 'ru', dr: 1, loc: hex, target: sq.id, effect: 'broken', unit: sq.id } },
        { type: 'piece.tagged', payload: { id: sq.id, tags: { dm: true } } },
        { type: 'dice.rolled', payload: { label: 'Sniper Check DR', dice: [3, 1] } },
        { type: 'asl.sniper.check', payload: { side: 'ru', by: 'ge', loc: hex, dr: 4, drm: -2, final: 2, result: 'eliminated', units: [] } },
        { type: 'asl.sniper.eliminated', payload: { side: 'ru', by: 'ge', how: 'check', san: 6 } },
      ]),
    );
    expect(kinds(bs)).toEqual(['san', 'dr', 'direction', 'distance', 'move', 'target', 'result', 'check', 'end']);
    expect(bs.map((b) => b.length)).toEqual(kinds(bs).map((k) => SNIPER_BEAT_MS.full[k]));
    const L = lines(bs);
    expect(L[0]).toBe('Sniper dr: EFFECTIVE');
    expect(L[1]).toBe('Direction: hexside 5');
    expect(L[2]).toMatch(/^Distance: 3 hexes → /);
    expect(L[3]).toMatch(/^Target: .* · German 4.?-6-7$/);
    expect(L[4]).toMatch(/^Result: German 4.?-6-7: BROKEN · DM$/);
    expect(L[5]).toBe('Sniper Check: 4 − 2 = 2: SNIPER ELIMINATED · SAN now 6');
    // The colour die first, as the toasts read a DR.
    expect(bs.find((b) => b.kind === 'check')!.line!.dice).toEqual([{ value: 1, colored: true }, { value: 3, colored: false }]);
    // The SAN beat: the swell and the lift; the result: the shot.
    expect(sounds(bs)[0]).toEqual(['sniper.san']);
    expect(bs[0]!.fx).toEqual([expect.objectContaining({ kind: 'sniperLift', side: 'ru', on: true })]);
    expect(bs.find((b) => b.kind === 'result')!.sounds).toEqual([{ name: 'sniper.shot', delay: 0, params: { nation: 'ru' } }]);
    // The direction draws the line six hexes along the grain; the distance its length, with the target ring.
    const line = (k: string) => bs.find((b) => b.kind === k)!.fx.find((x) => x.kind === 'sniperLine') as Extract<SniperBeat['fx'][number], { kind: 'sniperLine' }>;
    expect(line('direction')).toMatchObject({ from: 'uK8', ring: false });
    expect(line('direction').path).toHaveLength(6);
    expect(line('distance')).toMatchObject({ ring: true });
    expect(line('distance').path).toHaveLength(3);
    expect(bs.find((b) => b.kind === 'target')!.fx).toEqual([expect.objectContaining({ kind: 'sniperRing', hex, piece: sq.id })]);
    expect(bs[bs.length - 1]).toMatchObject({ done: true, fx: [expect.objectContaining({ kind: 'sniperLift', on: false })] });
    // About eight seconds at Full, four at Fast, the Check included.
    const total = (lv: 'full' | 'fast') => kinds(bs).reduce((t, k) => t + SNIPER_BEAT_MS[lv][k], 0);
    expect(total('full')).toBe(9400);
    expect(total('fast')).toBe(4700);
  });

  it('a 3 to 6: the dr, a soft exhale, and the sequence ends (A14.2)', () => {
    const { g, f } = placed();
    const bs = sniperBeatsOf(g.engine.env(f.state), ev([{ type: 'asl.sniper.activated', payload: { side: 'ge', by: 'ru', total: 7 } }, { type: 'asl.sniper.dr', payload: { side: 'ge', dr: 4, effective: false } }]));
    expect(kinds(bs)).toEqual(['san', 'dr', 'end']);
    expect(lines(bs)).toEqual(['Sniper dr: NO ATTACK']);
    expect(sounds(bs)).toEqual([['sniper.san'], ['dice.roll', 'sniper.miss'], []]);
  });

  it('a forfeit: the dr, the forfeit, the counter repositioned, and the end (A14.2)', () => {
    const { g, f } = placed();
    const bs = sniperBeatsOf(
      g.engine.env(f.state),
      ev([
        { type: 'asl.sniper.activated', payload: { side: 'ru', by: 'ge', total: 7 } },
        { type: 'asl.sniper.dr', payload: { side: 'ru', dr: 2, effective: true } },
        { type: 'asl.sniper.forfeit', payload: { side: 'ru', dr: 2 } },
        { type: 'asl.sniper.moved', payload: { side: 'ru', from: 'uK8', to: 'uL8', reposition: true } },
      ]),
    );
    expect(kinds(bs)).toEqual(['san', 'dr', 'forfeit', 'move', 'end']);
    expect(lines(bs)).toEqual(['Sniper dr: EFFECTIVE', 'Forfeited: the Sniper repositions (A14.2)', 'Moved: to L8']);
  });

  it('a pinned Sniper forfeits the attack; a removed one makes none (A14.31, A14.1)', () => {
    const { g, f } = placed();
    const t = new SniperTimeline();
    const env = g.engine.env(f.state);
    const pin = t.feed(env, { type: 'asl.sniper.pinnedForfeit', payload: { side: 'ru', by: 'ge', total: 7 } }, 'full');
    expect(pin.card).toMatchObject({ side: 'ru', san: 7, title: 'RUSSIAN SNIPER' });
    expect(pin.beats.map((b) => [b.kind, b.line?.text, b.done])).toEqual([['note', 'forfeits the attack (A14.31)', true]]);
    t.feed(env, { type: 'asl.sniper.activated', payload: { side: 'ge', by: 'ru', total: 7 } }, 'full');
    const drop = t.feed(env, { type: 'asl.sniper.dropped', payload: { side: 'ge', by: 'ru', total: 7 } }, 'full');
    expect(drop.beats.map((b) => [b.kind, b.line?.text, b.done])).toEqual([['note', 'the counter is gone: no attack (A14.1)', true]]);
  });

  it('a sequence paused for the Sniper player\'s choice goes on in the next batch, on the same card', () => {
    const { g, f } = placed();
    const t = new SniperTimeline();
    const rec = f.state.ext['asl.sniper'] as Record<string, unknown>;
    const waiting = g.engine.env({ ...f.state, ext: { ...f.state.ext, 'asl.sniper': { ...rec, current: { side: 'ru', dr: 1, hex: 'uK4', step: 'location', choices: ['uK4', 'uK4:1'] } } } });
    const card = t.feed(waiting, { type: 'asl.sniper.activated', payload: { side: 'ru', by: 'ge', total: 7 } }, 'full').card!;
    t.feed(waiting, { type: 'asl.sniper.dr', payload: { side: 'ru', dr: 1, effective: true } }, 'full');
    expect(t.endBatch(waiting, 'full')).toBeNull();
    expect(t.playing).toBe(card);
    const env = g.engine.env(f.state);
    const next = t.feed(env, { type: 'asl.sniper.target', payload: { side: 'ru', loc: 'uK4:1', targets: ['u:1'] } }, 'full');
    expect(next.card).toBeUndefined();
    expect(next.beats.map((b) => b.card)).toEqual([card, card]);
    expect(next.beats[0]!.line!.text).toBe('K4 level 1 · unseen unit 1');
    expect(t.endBatch(env, 'full')).toMatchObject({ kind: 'end', done: true, card });
  });

  it('a step whose start this client never saw starts a card of its own (a reload while the Sniper player chose); its SAN beat takes no time', () => {
    const { g, f } = placed();
    const t = new SniperTimeline();
    const r = t.feed(g.engine.env(f.state), { type: 'asl.sniper.noTarget', payload: { side: 'ge', hex: 'uK5' } }, 'fast');
    expect(r).toMatchObject({ fresh: true, card: { side: 'ge', title: 'GERMAN SNIPER' } });
    expect(r.beats.map((b) => [b.kind, b.length])).toEqual([['san', 0], ['note', 450], ['end', 0]]);
  });

  it('the Sniper\'s own rolls are shown on its card, never as toasts', () => {
    for (const l of ['Sniper dr', 'Random Location DR', 'Sniper target Random Selection: concealed unit 1', 'Sniper Check DR']) expect(isSniperRoll(l), l).toBe(true);
    for (const l of ['Prep Fire', 'MC for German 4-6-7', 'Sniper target', 'Wound severity dr']) expect(isSniperRoll(l), l).toBe(false);
  });
});

// ---------------------------------------------------------------- twins: what a seat may not know changes no beat

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const SIDES: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 7 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 7 }] };
const testSniper: RuleModule = {
  id: 'test.sniper',
  install(r) {
    r.setup({ id: 'test.snipers', run: (ctx) => ctx.emit(SNIPER_PLACED_EVENT, { side: 'ru', hex: 'zP5', san: 7 }) });
    r.action<Action & { dr?: number }>({ type: 'test.sniper', decisionKinds: ['phase'], resolve: (ctx: Ctx, a) => ctx.proc<SniperAttackFn>(SNIPER_ATTACK)(ctx, { side: 'ru', dr: a.dr ?? 1 }) });
  },
};
const bed = (pieces: PieceSpec[], dice: number[] = [3, 4]) =>
  makeEngine({ board: 'z', scenario: SIDES, modules: ASL, extra: [testSniper], startPhase: 'PFPh', counters: { [CZ_DEF_ID]: CZ_DEF }, dice: [...dice, ...Array(40).fill(6)], seed: 'twins', pieces }) as { engine: Engine; state: GameState };
const ge = (id: string, hex: string, tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex, tags });
const submit = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.submit(s, { ...a, side: d.owner, decisionId: d.id } as Action);
};
/** The beats a seat plays for a transition: built from its own redacted stream and view. */
function seatBeats(engine: Engine, before: GameState, t: { state: GameState; events: LoggedEvent[] }, viewer: SideId | null) {
  const stream = engine.redactTransition(viewer, (x) => redactState(engine, x, viewer), before, t.events);
  const env = engine.env(redactState(engine, t.state, viewer));
  return JSON.stringify(sniperBeatsOf(env, stream).map((b) => ({ kind: b.kind, length: b.length, line: b.line, fx: b.fx, sounds: b.sounds, open: b.open, done: b.done })));
}
const VIEWERS = ['ru', null] as const;

describe('Sniper beat twins: a seat that may not know what lies beneath plays the same beats, of the same lengths', () => {
  it('a German hidden squad in the target hex, or none (A14.22)', () => {
    const A = bed([{ id: 'rw', def: 'ru.447', side: 'ru', hex: 'zA1' }, ge('g1', 'zP10')]);
    const B = bed([{ id: 'rw', def: 'ru.447', side: 'ru', hex: 'zA1' }, ge('g1', 'zP10'), ge('h1', 'zP8', { hip: true })]);
    const ta = submit(A.engine, A.state, { type: 'test.sniper', dr: 1 });
    const tb = submit(B.engine, B.state, { type: 'test.sniper', dr: 1 });
    for (const v of VIEWERS) expect(seatBeats(A.engine, A.state, ta, v)).toBe(seatBeats(B.engine, B.state, tb, v));
    expect(seatBeats(A.engine, A.state, ta, 'ru')).toMatch(/"kind":"result"/);
  });

  it('a concealed squad out of every Good Order LOS, pinned, or already pinned and left as it was (A14.3, A12.121 Case F)', () => {
    const BROKEN: PieceSpec = { id: 'rb', def: 'ru.447', side: 'ru', hex: 'zA1', tags: { broken: true } };
    const cz: PieceSpec = { id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'zP8' };
    const A = bed([BROKEN, cz, ge('c1', 'zP8', { concealed: true })]);
    const B = bed([BROKEN, cz, ge('c1', 'zP8', { concealed: true, pinned: true, pinnedThisTurn: true })]);
    const wa = submit(A.engine, A.state, { type: 'test.sniper', dr: 2 });
    const wb = submit(B.engine, B.state, { type: 'test.sniper', dr: 2 });
    expect(A.engine.currentDecision(wa.state)!.kind).toBe(CZ_WINDOW);
    // The whole attack is told before the Sniper Check window opens (A14.4: "after resolving ... an effective Sniper attack").
    const ta = submit(A.engine, wa.state, { type: 'cz.window', choice: { units: [] } });
    const tb = submit(B.engine, wb.state, { type: 'cz.window', choice: { units: [] } });
    for (const v of VIEWERS) {
      expect(seatBeats(A.engine, A.state, wa, v)).toBe(seatBeats(B.engine, B.state, wb, v));
      expect(seatBeats(A.engine, wa.state, ta, v)).toBe(seatBeats(B.engine, wb.state, tb, v));
    }
    expect(seatBeats(A.engine, A.state, wa, 'ru')).toContain('concealed unit 1: NO VISIBLE EFFECT');
    // Its owner alone reads what the dr did to his unit, named as it was hit.
    expect(seatBeats(A.engine, A.state, wa, 'ge')).toMatch(/German 4\S*-6-7: PINNED \(kept its \\"\?\\"\)/);
    expect(seatBeats(B.engine, B.state, wb, 'ge')).toMatch(/German 4\S*-6-7: NO EFFECT \(kept its \\"\?\\"\)/);
  });

  it('a stack the Sniper side may not inspect: the unit beneath by number, its place the stand-in (A12.16, A14.4)', () => {
    const BROKEN: PieceSpec = { id: 'rb', def: 'ru.447', side: 'ru', hex: 'zA1', tags: { broken: true } };
    const stack = (beneath: PieceSpec['tags']) => [BROKEN, ge('top', 'zP8', { broken: true, onTop: 1 }), ge('low', 'zP8', beneath)];
    const A = bed(stack({}), [3, 4, 6, 1]);
    const B = bed(stack({ moved: true }), [3, 4, 6, 1]);
    const wa = submit(A.engine, A.state, { type: 'test.sniper', dr: 1 });
    const wb = submit(B.engine, B.state, { type: 'test.sniper', dr: 1 });
    const ta = submit(A.engine, wa.state, { type: 'cz.window', choice: { units: [] } });
    const tb = submit(B.engine, wb.state, { type: 'cz.window', choice: { units: [] } });
    for (const v of VIEWERS) {
      expect(seatBeats(A.engine, A.state, wa, v)).toBe(seatBeats(B.engine, B.state, wb, v));
      expect(seatBeats(A.engine, wa.state, ta, v)).toBe(seatBeats(B.engine, wb.state, tb, v));
    }
    expect(seatBeats(A.engine, A.state, wa, 'ru')).toContain('unseen unit 1');
    // An unseen unit of the stack stands where the stack's stand-in does on the Sniper side's map.
    const ruEnv = A.engine.env(redactState(A.engine, ta.state, 'ru'));
    const place = sniperTokenPlace(ruEnv, 'ru', 'zP8', 'u:1');
    expect(place.hex).toBe('zP8');
    if (place.piece) expect(place.piece).toBe('?u:ge:zP8');
  });
});

// ---------------------------------------------------------------- the toast, the card and the board, played

const testFire: RuleModule = {
  id: 'test.fire',
  install(r) {
    r.action<Action & { decl: FireDeclaration; mode: FireMode }>({ type: 'test.fire', decisionKinds: ['phase'], resolve: (ctx: Ctx, a) => ctx.proc<ResolveFireFn>(FP.resolve)(ctx, a.decl, a.mode) });
  },
};
const firePlaced: RuleModule = {
  id: 'test.snipers',
  install(r) {
    r.setup({ id: 'test.snipers', run: (ctx) => { ctx.emit(SNIPER_PLACED_EVENT, { side: 'ru', hex: 'zK8', san: 7 }); ctx.emit(SNIPER_PLACED_EVENT, { side: 'ge', hex: 'zGG1', san: 3 }); } });
  },
};

let seen: GameFx | null = null;
/** The decision the screen shows (it follows the presentation: what the beats have revealed). */
let shownDecision: string | null = null;
function Screen({ engine, state, log, viewer, level = 'full' }: { engine: Engine; state: GameState; log: LoggedEvent[]; viewer: SideId | null; level?: 'full' | 'fast' | 'off' }) {
  const present = usePresentation(engine, state, log, level === 'off', 0);
  const d = engine.currentDecision(present.state);
  shownDecision = d ? `${d.kind}${d.kind === CZ_WINDOW ? `:${(d.data as { window: string }).window}` : ''}` : null;
  seen = useGameFx(engine.env(state), log, d, level, viewer, present, 0);
  return null;
}
let root: Root | null = null;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] });
  root = createRoot(document.createElement('div'));
  played.length = 0;
});
afterEach(() => {
  reactAct(() => root?.unmount());
  root = null;
  seen = null;
  vi.useRealTimers();
});

describe('the SAN toast and the Sniper card in play: the crosshair and the card, one timeline for every seat', () => {
  /** The German squad's Prep Fire DR is 7, the Russian SAN; the Russian Sniper's dr is 3 or 1. */
  function fire(sniperDr: number, viewer: SideId | null) {
    const { engine, state } = makeEngine({
      board: 'z',
      scenario: { firstSide: 'ge', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 7 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3 }] },
      modules: [...ASL, testFire, firePlaced],
      startPhase: 'PFPh',
      pieces: [ge('g1', 'zK5'), { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK4' }],
      counters: { [CZ_DEF_ID]: CZ_DEF },
      dice: [3, 4, 2, 2, sniperDr, ...Array(40).fill(6)],
    });
    const created = engine.createGame({ scenarioId: 'test', sides: state.sides, attacker: state.attacker, seed: 'test' });
    reactAct(() => root!.render(createElement(Screen, { engine, state, log: created.events, viewer })));
    let t = submit(engine, state, { type: 'test.fire', decl: { units: ['g1'], sw: [], target: 'zK4' }, mode: 'prep' });
    const log = [...created.events, ...t.events];
    // The forfeit window (an effective dr) answered by its standing order: attack. Every Sniper Check is declined.
    while (engine.currentDecision(t.state)?.kind === CZ_WINDOW) {
      const w = engine.currentDecision(t.state)!;
      t = submit(engine, t.state, { type: 'cz.window', choice: (w.data as { window: string }).window === 'sniperForfeit' ? { yes: false } : (w.data as { fallback: unknown }).fallback });
      log.push(...t.events);
    }
    reactAct(() => root!.render(createElement(Screen, { engine, state: t.state, log, viewer })));
    return { engine, t };
  }
  const sanToast = () => seen!.history.find((h) => h.sniper) ?? seen!.toasts.find((h) => h.sniper);

  it('a 3: the IFT toast is marked as the SAN and held; the card takes the dr; the toast fades once it is complete', () => {
    fire(3, 'ge');
    reactAct(() => vi.advanceTimersByTime(300));
    const toast = seen!.toasts.find((x) => x.sniper)!;
    expect(toast).toBeTruthy();
    expect(toast.dice).toEqual([3, 4]);
    expect(toast.sniper).toMatchObject({ side: 'ru', san: 7, title: 'RUSSIAN SNIPER', live: false, lines: [] });
    expect(toast.held).toBe(true);
    reactAct(() => vi.advanceTimersByTime(20_000));
    expect(toast.sniper!.lines.map((l) => `${l.label}: ${l.text}`)).toEqual(['Sniper dr: NO ATTACK']);
    expect(toast.sniper!.done).toBe(true);
    expect(toast.held).toBe(false);
    expect(played).toEqual(expect.arrayContaining(['sniper.san', 'sniper.miss']));
    expect(played).not.toContain('sniper.shot');
    reactAct(() => vi.advanceTimersByTime(20_000));
    expect(seen!.toasts.some((x) => x.sniper)).toBe(false);
    // The dice log keeps the card.
    expect(sanToast()!.sniper!.lines).toHaveLength(1);
  });

  it('a 1: the lift, the Random Location DR\'s line, the shot; every seat plays the same beats', () => {
    const cards: string[] = [];
    for (const viewer of ['ge', 'ru', null] as const) {
      reactAct(() => root?.unmount());
      root = createRoot(document.createElement('div'));
      played.length = 0;
      fire(1, viewer);
      const toast = () => sanToast()!;
      reactAct(() => vi.advanceTimersByTime(4800));
      // The SAN beat has played: the card is live, the counter lifted.
      expect(toast().sniper!.live || toast().sniper!.done).toBe(true);
      expect(seen!.boardFx.some((x) => x.kind === 'sniperLift' && x.on)).toBe(true);
      reactAct(() => vi.advanceTimersByTime(30_000));
      expect(seen!.boardFx.map((x) => x.kind)).toEqual(expect.arrayContaining(['sniperLift', 'sniperLine']));
      expect(played[0]).not.toBe('sniper.shot');
      expect(played).toEqual(expect.arrayContaining(['sniper.san']));
      expect(toast().sniper!.lines[0]).toMatchObject({ label: 'Sniper dr', text: 'EFFECTIVE' });
      expect(toast().sniper!.lines[1]).toMatchObject({ label: 'Direction' });
      cards.push(JSON.stringify(toast().sniper!.lines.slice(0, 3)));
    }
    expect(new Set(cards).size).toBe(1);
  });
});

describe('a window is put once what led to it has been shown (ASLRB A14.2: the forfeit is chosen knowing the dr)', () => {
  function opened(viewer: SideId | null, level: 'full' | 'off' = 'full') {
    const { engine, state } = makeEngine({
      board: 'z',
      scenario: { firstSide: 'ge', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 7 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3 }] },
      modules: [...ASL, testFire, firePlaced],
      startPhase: 'PFPh',
      pieces: [ge('g1', 'zK5'), { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK4' }],
      counters: { [CZ_DEF_ID]: CZ_DEF },
      dice: [3, 4, 2, 2, 1, ...Array(40).fill(6)],
    });
    const created = engine.createGame({ scenarioId: 'test', sides: state.sides, attacker: state.attacker, seed: 'test' });
    reactAct(() => root!.render(createElement(Screen, { engine, state, log: created.events, viewer, level })));
    const t = submit(engine, state, { type: 'test.fire', decl: { units: ['g1'], sw: [], target: 'zK4' }, mode: 'prep' });
    expect(engine.currentDecision(t.state)?.kind).toBe(CZ_WINDOW);
    reactAct(() => root!.render(createElement(Screen, { engine, state: t.state, log: [...created.events, ...t.events], viewer, level })));
    return seen!;
  }

  it('the forfeit window shows only after the SAN and the dr have played, for the Sniper player and for every other viewer alike', () => {
    for (const viewer of ['ru', 'ge', null] as const) {
      reactAct(() => root?.unmount());
      root = createRoot(document.createElement('div'));
      opened(viewer);
      // The fire's own roll and the Sniper's first beats are still to play: the window is not shown yet.
      expect(shownDecision).not.toBe(`${CZ_WINDOW}:sniperForfeit`);
      reactAct(() => vi.advanceTimersByTime(1000));
      expect(shownDecision).not.toBe(`${CZ_WINDOW}:sniperForfeit`);
      reactAct(() => vi.advanceTimersByTime(20_000));
      expect(shownDecision).toBe(`${CZ_WINDOW}:sniperForfeit`);
      const card = seen!.toasts.find((x) => x.sniper)!.sniper!;
      expect(card.lines.map((l) => `${l.label}: ${l.text}`)).toEqual(['Sniper dr: EFFECTIVE']);
      // The window holds the sequence open: its toast stays up.
      expect(card.done).toBe(false);
    }
  });

  it('effects off: the toast and its card are up at once, filled, with the window', () => {
    opened('ru', 'off');
    expect(shownDecision).toBe(`${CZ_WINDOW}:sniperForfeit`);
    const toast = seen!.toasts.find((x) => x.sniper)!;
    expect(toast).toBeTruthy();
    expect(toast.sniper!.lines.map((l) => l.label)).toEqual(['Sniper dr']);
  });
});

describe('the SAN toast drawn', () => {
  it('the strip, the crosshair on the dice, the side\'s border and the card below; held while it plays', () => {
    const card: SniperCard = { id: 1, side: 'ru', title: 'RUSSIAN SNIPER', san: 7, color: '#d0a24e', nationality: 'ru', live: true, done: false, lines: [{ kind: 'dr', label: 'Sniper dr', dice: [{ value: 1, colored: false }], text: 'EFFECTIVE', tone: 'bad' }] };
    const toast: DiceToast = { id: 1, label: 'Prep Fire on K4', dice: [3, 4], firers: [], units: [], results: [], tone: 'neutral', hold: 7000, sniper: card, held: true };
    const el = document.createElement('div');
    const r = createRoot(el);
    reactAct(() => r.render(createElement(DiceTray, { toasts: [toast] })));
    const t = el.querySelector('.dice-toast')!;
    expect(t.className).toMatch(/\bsan\b/);
    expect(t.className).toMatch(/\bheld\b/);
    expect((t as HTMLElement).style.getPropertyValue('--sniper')).toBe('#d0a24e');
    expect(el.querySelector('.san-strip')!.textContent).toBe('◎ SAN 7 · RUSSIAN SNIPER');
    expect(el.querySelector('.dice .reticle')).toBeTruthy();
    expect(el.querySelector('.sniper-card .sc-head')!.textContent).toBe('◎ RUSSIAN SNIPERSAN 7');
    expect([...el.querySelectorAll('.sniper-card .sc-line')].map((x) => x.textContent)).toEqual(['Sniper drEFFECTIVE']);
    reactAct(() => r.unmount());
  });
});

// ---------------------------------------------------------------- the wheel toggles and the HUD

describe('the standing orders on the Sniper counters\' wheel and the HUD\'s pinned mark (A14.31)', () => {
  it('own counter: the forfeit order; enemy counter: the reveal (greyed without a hidden Fortification) and the Check; a spectator none', () => {
    const { g, f } = placed();
    const env = g.engine.env(f.state);
    const rec = (f.state.ext['asl.sniper'] as { sides: Record<string, { hex: string }> }).sides;
    const prefs = () => ({});
    const own = sniperOrderEntries(env, rec['ru']!.hex as never, ['ru'], prefs);
    expect(own.map((e) => [e.side, e.label, e.active, e.disabled])).toEqual([['ru', 'Forfeit an effective dr to reposition', false, null]]);
    expect(own[0]!.patch).toEqual({ sniperForfeit: true });
    expect(own[0]!.hint).toMatch(/^Off\. .*On: an effective Sniper dr \(1 or 2\) is forfeited .*Off: an effective Sniper dr attacks \(ASLRB A14\.2\)$/);
    const enemy = sniperOrderEntries(env, rec['ge']!.hex as never, ['ru'], () => ({ orders: { [CZ_SIDE_KEY]: { sniperCheck: true } } }));
    expect(enemy.map((e) => [e.side, e.label, e.active])).toEqual([
      ['ru', 'Reveal Fortifications for its Alternate Target', false],
      ['ru', 'Sniper Check with every eligible unit', true],
    ]);
    // Each order's tooltip leads with its state and tells both.
    expect(enemy.map((e) => e.hint.slice(0, 4))).toEqual(['Off.', 'On. ']);
    for (const e of [...own, ...enemy]) expect(e.hint).toMatch(/On: .*Off: /);
    // The test bed's Fortifications are the Russians' (fortified buildings): a reveal could count for them.
    const geSide = sniperOrderEntries(env, rec['ru']!.hex as never, ['ge'], prefs);
    expect(geSide.find((e) => e.label.startsWith('Reveal'))!.disabled).toMatch(/no hidden Fortification .*\(ASLRB A14\.21, A12\.33\)$/);
    expect(sniperOrderEntries(env, rec['ru']!.hex as never, [], prefs)).toEqual([]);
  });

  it('a pinned Sniper: its forfeit order greyed with the reason; the HUD marks it pinned', () => {
    const { g, f } = placed();
    const st = f.state.ext['asl.sniper'] as { sides: Record<string, { hex: string; san: number }> };
    const pinned = { ...f.state, ext: { ...f.state.ext, 'asl.sniper': { ...st, sides: { ...st.sides, ru: { ...st.sides['ru']!, pinned: true } } } } };
    const env = g.engine.env(pinned);
    const e = sniperOrderEntries(env, st.sides['ru']!.hex as never, ['ru'], () => ({}))[0]!;
    expect(e.disabled).toMatch(/^Pinned: .*\(ASLRB A14\.31\)/);
    expect(sniperHudMark(env, 'ru')).toEqual({ pinned: true, removed: false });
    expect(sniperHudMark(env, 'ge')).toEqual({ pinned: false, removed: false });
    const gone = g.engine.env({ ...f.state, ext: { ...f.state.ext, 'asl.sniper': { ...st, sides: { ...st.sides, ge: { san: 1, hex: null } } } } });
    expect(sniperHudMark(gone, 'ge')).toEqual({ pinned: false, removed: true });
  });
});
