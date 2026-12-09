import { describe, expect, it } from 'vitest';
import type { Action, Ctx, Engine, GameEvent, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import {
  czClosesAtOnce,
  CZ5_DEF,
  CZ5_DEF_ID,
  CZ_DEF,
  CZ_DEF_ID,
  CZ_WINDOW,
  FORTIFICATIONS_MODULE,
  SNIPER_ATTACK,
  SNIPER_PLACED_EVENT,
  aslConcealmentModules,
  aslCoreModules,
  piecesModule,
  redactState,
  turnModule,
  type HexTerrainSpec,
  type ScenarioDef,
  type SniperAttackFn,
  windowLeadMs,
  SNIPER_BEAT_MS,
} from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { makeEngine, type PieceSpec } from '../fixtures';
import { canon, seatStream, seatView } from './helpers';

/*
 * Non-interference twins for the Sniper's target (ASLRB A14.2, A14.21, A14.22, A14.23 with A12.1 footnote 18): positions
 * that differ only in a secret of the target side give the Sniper player and a spectator the same views, events, decisions
 * and legal lists, until the rules make the secret public (the declared number, the announcement, a reveal).
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const SIDES: Partial<ScenarioDef> = {
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 7 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 7 },
  ],
};
const testSniper = (foxholes: string[]): RuleModule => ({
  id: 'test.sniper',
  install(r) {
    r.setup({
      id: 'test.snipers',
      run(ctx) {
        ctx.emit(SNIPER_PLACED_EVENT, { side: 'ru', hex: 'zP5', san: 7 });
        // The Germans place their Fortifications (none, in some twins) before play, as the special rule's setup does.
        ctx.emit('asl.fort.placed', { side: 'ge', counters: foxholes.map((hex, k) => ({ id: `ge.fort${k + 1}`, side: 'ge', kind: 'foxhole', hex, hidden: true, capacity: 1 })) });
      },
    });
    r.action<Action & { dr?: number }>({
      type: 'test.sniper',
      decisionKinds: ['phase'],
      resolve(ctx: Ctx, a) {
        ctx.proc<SniperAttackFn>(SNIPER_ATTACK)(ctx, { side: 'ru', dr: a.dr ?? 1 });
      },
    });
  },
});
function bed(pieces: PieceSpec[], o: { dice?: number[]; terrain?: Record<string, HexTerrainSpec>; foxholes?: string[]; ssr?: ScenarioDef['ssr'] } = {}) {
  return makeEngine({
    board: 'z',
    scenario: { ...SIDES, ...(o.ssr ? { ssr: o.ssr } : {}) },
    modules: ASL,
    extra: [testSniper(o.foxholes ?? [])],
    startPhase: 'PFPh',
    terrain: o.terrain,
    counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF },
    dice: [...(o.dice ?? [3, 4]), ...Array(40).fill(6)],
    seed: 'twins',
    pieces,
  }) as { engine: Engine; state: GameState };
}
const ge = (id: string, hex: string, tags: PieceSpec['tags'] = {}, def = 'ge.467'): PieceSpec => ({ id, def, side: 'ge', hex, tags });
const WATCH: PieceSpec = { id: 'rw', def: 'ru.447', side: 'ru', hex: 'zA1' };
const snipe = (engine: Engine, s: GameState, dr = 1) => {
  const d = engine.currentDecision(s)!;
  return engine.submit(s, { type: 'test.sniper', dr, side: d.owner, decisionId: d.id } as Action);
};
const legalOf = (engine: Engine, s: GameState, side: string) => JSON.stringify(engine.legalActions(s, side).map(({ decisionId: _d, ...a }) => a));
/** `viewer`'s events of a transition, canonical, one per event, so two streams can be compared up to a point. */
const streamOf = (engine: Engine, before: GameState, events: LoggedEvent[], viewer: string | null) =>
  engine.redactTransition(viewer, (x) => redactState(engine, x, viewer), before, events).map((e) => canon({ type: e.type, payload: e.payload }));
const upTo = (stream: string[], type: string) => stream.slice(0, stream.findIndex((e) => e.includes(`"type":"${type}"`)) + 1);
const VIEWERS = ['ru', null] as const;

describe('Sniper target twins (A14.22: hidden units are no target)', () => {
  it('a German hidden squad in the target hex, or none: the Sniper player and a spectator see the same attack', () => {
    const A = bed([WATCH, ge('g1', 'zP10')]);
    const B = bed([WATCH, ge('g1', 'zP10'), ge('h1', 'zP8', { hip: true })]);
    const ta = snipe(A.engine, A.state);
    const tb = snipe(B.engine, B.state);
    for (const v of VIEWERS) {
      expect(seatStream(A.engine, A.state, ta.events as LoggedEvent[], v)).toBe(seatStream(B.engine, B.state, tb.events as LoggedEvent[], v));
      expect(seatView(A.engine, ta.state, v)).toBe(seatView(B.engine, tb.state, v));
    }
    expect((ta.events as GameEvent[]).some((e) => e.type === 'asl.sniper.result')).toBe(true);
  });
});

describe('Sniper target twins (A14.23: a concealed stack declares its number only)', () => {
  it('a "?" over a squad or a Dummy stack: the same up to the declared number', () => {
    const A = bed([WATCH, { id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'zP8' }, ge('c1', 'zP8', { concealed: true })]);
    const B = bed([WATCH, { id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'zP8' }, { id: 'q2', def: CZ_DEF_ID, side: 'ge', hex: 'zP8' }]);
    for (const v of VIEWERS) expect(seatView(A.engine, A.state, v)).toBe(seatView(B.engine, B.state, v));
    const ta = snipe(A.engine, A.state);
    const tb = snipe(B.engine, B.state);
    for (const v of VIEWERS) {
      const a = streamOf(A.engine, A.state, ta.events as LoggedEvent[], v);
      const b = streamOf(B.engine, B.state, tb.events as LoggedEvent[], v);
      const ua = upTo(a, 'asl.sniper.declared');
      expect(ua.length).toBeGreaterThan(1);
      // Everything before the declaration is the same; the declaration itself tells the number (1, or 0 for Dummies).
      expect(ua.slice(0, -1)).toEqual(upTo(b, 'asl.sniper.declared').slice(0, -1));
    }
  });

  it('two concealed squads or a squad and the Dummies: the same tie choice, "concealed unit 1/2", for the Sniper player', () => {
    // Random Selection 4, 4: a tie of the stack's two targets.
    const A = bed([WATCH, { id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'zP8' }, ge('c1', 'zP8', { concealed: true }), ge('c2', 'zP8', { concealed: true })], { dice: [3, 4, 4, 4] });
    const B = bed([WATCH, { id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'zP8' }, { id: 'q2', def: CZ_DEF_ID, side: 'ge', hex: 'zP8' }, ge('c1', 'zP8', { concealed: true })], { dice: [3, 4, 4, 4] });
    const ta = snipe(A.engine, A.state);
    const tb = snipe(B.engine, B.state);
    // The Dummies chosen among the tied are removed at once, which shows; the choice offered is the same.
    expect(legalOf(A.engine, ta.state, 'ru')).toBe(legalOf(B.engine, tb.state, 'ru'));
    for (const v of VIEWERS) {
      const a = streamOf(A.engine, A.state, ta.events as LoggedEvent[], v);
      const b = streamOf(B.engine, B.state, tb.events as LoggedEvent[], v);
      expect(upTo(a, 'asl.sniper.selection')).toEqual(upTo(b, 'asl.sniper.selection'));
    }
  });
});

describe('Sniper target twins (A14.22, A14.23: a real stack with no eligible target is announced)', () => {
  it('a 5/8" "?" over a Buttoned Up AFV or a 5/8" Dummy stack: the same up to the announcement or the removal', () => {
    const terrain: Record<string, HexTerrainSpec> = { zP8: { terrain: 'woods' } };
    const A = bed([WATCH, { id: 'q1', def: CZ5_DEF_ID, side: 'ge', hex: 'zP8' }, { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'zP8', tags: { concealed: true, vca: 0 } }, ge('g1', 'zP10')], { terrain });
    const B = bed([WATCH, { id: 'q1', def: CZ5_DEF_ID, side: 'ge', hex: 'zP8' }, { id: 'q2', def: CZ5_DEF_ID, side: 'ge', hex: 'zP8' }, ge('g1', 'zP10')], { terrain });
    const ta = snipe(A.engine, A.state);
    const tb = snipe(B.engine, B.state);
    for (const v of VIEWERS) {
      const a = streamOf(A.engine, A.state, ta.events as LoggedEvent[], v);
      const b = streamOf(B.engine, B.state, tb.events as LoggedEvent[], v);
      const ua = upTo(a, 'asl.sniper.noEligible');
      const ub = upTo(b, 'asl.sniper.declared');
      expect(ua.length).toBeGreaterThan(1);
      expect(ua.slice(0, -1)).toEqual(ub.slice(0, -1));
    }
  });
});

describe('Sniper target twins (A14.21: the reveal window opens on a public condition)', () => {
  const ssr = [{ module: FORTIFICATIONS_MODULE, params: { side: 'ge', foxholes: 2, within: ['zP10', 'zP6'] } }];
  it('a hidden foxhole in an equidistant hex, or none: the window opens and waits alike; nothing revealed, the same choice of hexes', () => {
    const A = bed([ge('g1', 'zP10'), ge('g2', 'zP6')], { ssr, foxholes: ['zP10'] });
    const B = bed([ge('g1', 'zP10'), ge('g2', 'zP6')], { ssr });
    for (const v of VIEWERS) expect(seatView(A.engine, A.state, v)).toBe(seatView(B.engine, B.state, v));
    const ta = snipe(A.engine, A.state);
    const tb = snipe(B.engine, B.state);
    const da = A.engine.currentDecision(ta.state)!;
    const db = B.engine.currentDecision(tb.state)!;
    expect([da.kind, db.kind]).toEqual([CZ_WINDOW, CZ_WINDOW]);
    expect([da.deadlineClass, db.deadlineClass]).toEqual(['window', 'window']);
    // Online it keeps the fixed wait in both, in either mode (A12.1 footnote 18).
    for (const prefs of [undefined, { mode: 'ask' as const }]) expect([czClosesAtOnce(da, prefs), czClosesAtOnce(db, prefs)]).toEqual([false, false]);
    // Its fixed wait begins once the screens have shown the Random Location DR: put back alike in both, by the public events.
    const lead = (engine: Engine, before: GameState, events: GameEvent[]) => windowLeadMs(engine.redactTransition(null, (x) => redactState(engine, x, null), before, events as LoggedEvent[]));
    expect(lead(A.engine, A.state, ta.events)).toBe(lead(B.engine, B.state, tb.events));
    expect(lead(A.engine, A.state, ta.events)).toBeGreaterThanOrEqual(SNIPER_BEAT_MS.full.direction + SNIPER_BEAT_MS.full.distance);
    for (const v of VIEWERS) {
      expect(seatView(A.engine, ta.state, v)).toBe(seatView(B.engine, tb.state, v));
      expect(seatStream(A.engine, A.state, ta.events as LoggedEvent[], v)).toBe(seatStream(B.engine, B.state, tb.events as LoggedEvent[], v));
    }
    expect(legalOf(A.engine, ta.state, 'ru')).toBe(legalOf(B.engine, tb.state, 'ru'));
    // Each keeps everything hidden: the same events and the same choice for the Sniper player.
    const ma = A.engine.submit(ta.state, { type: 'cz.window', choice: { forts: [] }, side: 'ge', decisionId: da.id } as Action);
    const mb = B.engine.submit(tb.state, { type: 'cz.window', choice: { forts: [] }, side: 'ge', decisionId: db.id } as Action);
    for (const v of VIEWERS) {
      expect(seatStream(A.engine, ta.state, ma.events as LoggedEvent[], v)).toBe(seatStream(B.engine, tb.state, mb.events as LoggedEvent[], v));
      expect(seatView(A.engine, ma.state, v)).toBe(seatView(B.engine, mb.state, v));
    }
    expect(legalOf(A.engine, ma.state, 'ru')).toBe(legalOf(B.engine, mb.state, 'ru'));
  });
});

describe('Sniper result twins (A14.3, A12.121 Case F: a concealed unit out of every Good Order LOS)', () => {
  it('a concealed squad pinned, or one already pinned that the dr 2 leaves as it was: the Sniper player and a spectator see the same', () => {
    // No Good Order Russian unit has a LOS to P8 (the only Russian is broken), so the squad keeps its "?" (A12.121).
    const BROKEN: PieceSpec = { id: 'rb', def: 'ru.447', side: 'ru', hex: 'zA1', tags: { broken: true } };
    const cz: PieceSpec = { id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'zP8' };
    const A = bed([BROKEN, cz, ge('c1', 'zP8', { concealed: true })]);
    const B = bed([BROKEN, cz, ge('c1', 'zP8', { concealed: true, pinned: true, pinnedThisTurn: true })]);
    for (const v of VIEWERS) expect(seatView(A.engine, A.state, v)).toBe(seatView(B.engine, B.state, v));
    const wa = snipe(A.engine, A.state, 2);
    const wb = snipe(B.engine, B.state, 2);
    // The Sniper Check window (A14.4) opens alike over the "?" (a public condition): in A the pinned squad has no Check to
    // make; in B neither. Each makes none.
    const da = A.engine.currentDecision(wa.state)!;
    const db = B.engine.currentDecision(wb.state)!;
    expect([da.kind, (da.data as { window: string }).window]).toEqual([CZ_WINDOW, 'sniperCheck']);
    for (const v of VIEWERS) {
      expect(seatStream(A.engine, A.state, wa.events as LoggedEvent[], v)).toBe(seatStream(B.engine, B.state, wb.events as LoggedEvent[], v));
      expect(seatView(A.engine, wa.state, v)).toBe(seatView(B.engine, wb.state, v));
    }
    const ta = A.engine.submit(wa.state, { type: 'cz.window', choice: { units: [] }, side: 'ge', decisionId: da.id } as Action);
    const tb = B.engine.submit(wb.state, { type: 'cz.window', choice: { units: [] }, side: 'ge', decisionId: db.id } as Action);
    expect(ta.state.pieces['c1']!.tags['pinned']).toBe(true);
    // The attack was made and told before the window (A14.4: "after resolving ... an effective Sniper attack").
    expect((wa.events as GameEvent[]).find((e) => e.type === 'asl.sniper.result')!.payload).toMatchObject({ side: 'ru', dr: 2, loc: 'zP8', target: 'cz:1', effect: 'unseen' });
    for (const v of VIEWERS) {
      expect(seatStream(A.engine, wa.state, ta.events as LoggedEvent[], v)).toBe(seatStream(B.engine, wb.state, tb.events as LoggedEvent[], v));
      expect(seatView(A.engine, ta.state, v)).toBe(seatView(B.engine, tb.state, v));
    }
    expect(legalOf(A.engine, ta.state, 'ru')).toBe(legalOf(B.engine, tb.state, 'ru'));
  });
});

describe('the owner\'s own result and an eliminated target (A14.3, A12.14, A12.1 footnote 18)', () => {
  const BROKEN: PieceSpec = { id: 'rb', def: 'ru.447', side: 'ru', hex: 'zA1', tags: { broken: true } };
  const cz: PieceSpec = { id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'zP8' };
  const resultFor = (engine: Engine, before: GameState, events: GameEvent[], viewer: string | null) =>
    engine.redactTransition(viewer, (x) => redactState(engine, x, viewer), before, events as LoggedEvent[]).find((e) => e.type === 'asl.sniper.result')?.payload as Record<string, unknown> | undefined;

  it('a concealed squad pinned out of every Good Order LOS: its owner is told "pinned", the Sniper side and a spectator only "unseen"', () => {
    const A = bed([BROKEN, cz, ge('c1', 'zP8', { concealed: true })]);
    const t = snipe(A.engine, A.state, 2);
    expect(resultFor(A.engine, A.state, t.events, 'ge')).toEqual({ side: 'ru', dr: 2, loc: 'zP8', target: 'cz:1', effect: 'unseen', own: { unit: 'c1', def: 'ge.467', effect: 'pinned' } });
    for (const v of VIEWERS) expect(resultFor(A.engine, A.state, t.events, v)).toEqual({ side: 'ru', dr: 2, loc: 'zP8', target: 'cz:1', effect: 'unseen' });
  });

  it('a concealed leader eliminated out of every Good Order LOS is removed from play and named to all, as it was when hit', () => {
    const A = bed([BROKEN, cz, ge('c1', 'zP8', { concealed: true }, 'ge.L91')]);
    const t = snipe(A.engine, A.state, 1);
    expect(t.state.pieces['c1']?.loc.kind).not.toBe('hex');
    for (const v of [...VIEWERS, 'ge']) expect(resultFor(A.engine, A.state, t.events, v)).toEqual({ side: 'ru', dr: 1, loc: 'zP8', target: 'cz:1', effect: 'eliminated', unit: 'c1', def: 'ge.L91' });
  });
});

describe('Sniper choice twins (A14.2, A14.22: the Location and the pick are offered on what the Sniper player sees)', () => {
  const BUILDING: Record<string, HexTerrainSpec> = { zP8: { terrain: 'building-stone', buildingId: 'z-B1', building: { upper: 1, stairwell: 'inherent' }, obstacleHeight: 1.5 } };
  it('a German hidden squad on the upper level, or none: the same choice of Location, the same attack on the level chosen', () => {
    const base = [WATCH, ge('g1', 'zP8'), { ...ge('g2', 'zP8'), level: 1 } as PieceSpec];
    const A = bed(base, { terrain: BUILDING });
    const B = bed([...base, { ...ge('h1', 'zP8', { hip: true }), level: 1 } as PieceSpec], { terrain: BUILDING });
    const ta = snipe(A.engine, A.state);
    const tb = snipe(B.engine, B.state);
    expect(A.engine.currentDecision(ta.state)!.data).toMatchObject({ step: 'location', choices: ['zP8', 'zP8:1'] });
    expect(legalOf(A.engine, ta.state, 'ru')).toBe(legalOf(B.engine, tb.state, 'ru'));
    for (const v of VIEWERS) {
      expect(seatStream(A.engine, A.state, ta.events as LoggedEvent[], v)).toBe(seatStream(B.engine, B.state, tb.events as LoggedEvent[], v));
      expect(seatView(A.engine, ta.state, v)).toBe(seatView(B.engine, tb.state, v));
    }
    const choose = (e: Engine, s: GameState) => e.submit(s, { type: 'sniper.choose', choice: 'zP8:1', side: 'ru', decisionId: e.currentDecision(s)!.id } as Action);
    const ma = choose(A.engine, ta.state);
    const mb = choose(B.engine, tb.state);
    expect((ma.events as GameEvent[]).find((e) => e.type === 'asl.sniper.result')!.payload).toMatchObject({ loc: 'zP8:1', target: 'g2' });
    for (const v of VIEWERS) {
      expect(seatStream(A.engine, ta.state, ma.events as LoggedEvent[], v)).toBe(seatStream(B.engine, tb.state, mb.events as LoggedEvent[], v));
      expect(seatView(A.engine, ma.state, v)).toBe(seatView(B.engine, mb.state, v));
    }
  });

  it('a German hidden squad beside a CE AFV and a squad, or none: the same pick, and the same Random Selection pool', () => {
    // Random Location DR 3, 4; then the squad's dr 5 and the crew's 3.
    const base = [WATCH, ge('g1', 'zP8'), { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'zP8', tags: { ce: true, vca: 0 } } as PieceSpec];
    const A = bed(base, { dice: [3, 4, 5, 3] });
    const B = bed([...base, ge('h1', 'zP8', { hip: true })], { dice: [3, 4, 5, 3] });
    const ta = snipe(A.engine, A.state);
    const tb = snipe(B.engine, B.state);
    expect(A.engine.currentDecision(ta.state)!.data).toMatchObject({ step: 'pick', choices: ['tk', 'random'] });
    expect(legalOf(A.engine, ta.state, 'ru')).toBe(legalOf(B.engine, tb.state, 'ru'));
    for (const v of VIEWERS) expect(seatView(A.engine, ta.state, v)).toBe(seatView(B.engine, tb.state, v));
    const choose = (e: Engine, s: GameState) => e.submit(s, { type: 'sniper.choose', choice: 'random', side: 'ru', decisionId: e.currentDecision(s)!.id } as Action);
    const ma = choose(A.engine, ta.state);
    const mb = choose(B.engine, tb.state);
    expect((ma.events as GameEvent[]).find((e) => e.type === 'asl.sniper.selection')!.payload).toMatchObject({ rolls: [{ target: 'g1', dr: 5 }, { target: 'tk', dr: 3 }] });
    for (const v of VIEWERS) {
      expect(seatStream(A.engine, ta.state, ma.events as LoggedEvent[], v)).toBe(seatStream(B.engine, tb.state, mb.events as LoggedEvent[], v));
      expect(seatView(A.engine, ma.state, v)).toBe(seatView(B.engine, mb.state, v));
    }
  });
});

describe('Sniper twins (A12.16: a stack the Sniper side may not inspect shows its top counter and its height only)', () => {
  // No Russian ground unit is in Good Order, so no German stack may be inspected. The German stack in P8: a broken squad on
  // top, beneath it a Good Order squad that may make a Sniper Check (A) or one that has moved this Player Turn and may not (B). Random Location DR 3, 4; Random Selection: the top 6, the
  // unseen unit 1: the top squad, broken, is Casualty Reduced.
  const BROKEN: PieceSpec = { id: 'rb', def: 'ru.447', side: 'ru', hex: 'zA1', tags: { broken: true } };
  const stack = (beneath: PieceSpec['tags']) => [BROKEN, ge('top', 'zP8', { broken: true, onTop: 1 }), ge('low', 'zP8', beneath)];
  it('what is beneath the top counter stays unsaid: an unseen unit by number, the same attack, the same Sniper Check window', () => {
    const A = bed(stack({}), { dice: [3, 4, 6, 1] });
    const B = bed(stack({ moved: true }), { dice: [3, 4, 6, 1] });
    for (const v of VIEWERS) expect(seatView(A.engine, A.state, v)).toBe(seatView(B.engine, B.state, v));
    const ta = snipe(A.engine, A.state);
    const tb = snipe(B.engine, B.state);
    // A14.4: the window opens alike (the unit beneath might make the Check, as far as the Russian can tell).
    const da = A.engine.currentDecision(ta.state)!;
    const db = B.engine.currentDecision(tb.state)!;
    expect([da.kind, db.kind]).toEqual([CZ_WINDOW, CZ_WINDOW]);
    expect([da.deadlineClass, db.deadlineClass]).toEqual(['window', 'window']);
    // Online it keeps the fixed wait in both, in either mode (A12.1 footnote 18).
    for (const prefs of [undefined, { mode: 'ask' as const }]) expect([czClosesAtOnce(da, prefs), czClosesAtOnce(db, prefs)]).toEqual([false, false]);
    // Its fixed wait begins once the screens have shown the attack and its result: put back alike in both.
    const lead = (engine: Engine, before: GameState, events: GameEvent[]) => windowLeadMs(engine.redactTransition(null, (x) => redactState(engine, x, null), before, events as LoggedEvent[]));
    expect(lead(A.engine, A.state, ta.events)).toBe(lead(B.engine, B.state, tb.events));
    expect(lead(A.engine, A.state, ta.events)).toBeGreaterThanOrEqual(SNIPER_BEAT_MS.full.target + SNIPER_BEAT_MS.full.result);
    for (const v of VIEWERS) {
      expect(seatStream(A.engine, A.state, ta.events as LoggedEvent[], v)).toBe(seatStream(B.engine, B.state, tb.events as LoggedEvent[], v));
      expect(seatView(A.engine, ta.state, v)).toBe(seatView(B.engine, tb.state, v));
    }
    const ma = A.engine.submit(ta.state, { type: 'cz.window', choice: { units: [] }, side: 'ge', decisionId: da.id } as Action);
    const mb = B.engine.submit(tb.state, { type: 'cz.window', choice: { units: [] }, side: 'ge', decisionId: db.id } as Action);
    // The whole attack is told before the window opens: the unit beneath by number only.
    expect((ta.events as GameEvent[]).find((e) => e.type === 'asl.sniper.selection')!.payload).toMatchObject({ rolls: [{ target: 'top', dr: 6 }, { target: 'u:1', dr: 1 }], chosen: ['top'] });
    expect((da.data as { units: string[] }).units).toEqual(['low']);
    expect((db.data as { units: string[] }).units).toEqual([]);
    for (const v of VIEWERS) {
      expect(seatStream(A.engine, ta.state, ma.events as LoggedEvent[], v)).toBe(seatStream(B.engine, tb.state, mb.events as LoggedEvent[], v));
      expect(seatView(A.engine, ma.state, v)).toBe(seatView(B.engine, mb.state, v));
    }
    expect(legalOf(A.engine, ma.state, 'ru')).toBe(legalOf(B.engine, mb.state, 'ru'));
  });
});
