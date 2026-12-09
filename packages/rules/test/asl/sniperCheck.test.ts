import { describe, expect, it } from 'vitest';
import type { Action, Ctx, Decision, Engine, GameEvent, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import {
  CZ_DEF,
  CZ_DEF_ID,
  CZ_SIDE_KEY,
  CZ_WINDOW,
  czClosesAtOnce,
  SNIPER_ATTACK,
  SNIPER_PLACED_EVENT,
  aslConcealmentModules,
  aslCoreModules,
  czStandingChoice,
  hiddenUnitsModule,
  piecesModule,
  redactState,
  sniperCheckDrm,
  sniperCheckIllegal,
  sniperCheckers,
  sniperPinned,
  sniperState,
  turnModule,
  type CounterDef,
  type HexTerrainSpec,
  type ScenarioDef,
  type SniperAttackFn,
} from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';
import { seatStream, seatView } from './helpers';

/*
 * The Sniper Check (ASLRB A14.4; A12.141 Case C, A4.8). Board z, open ground. A test action starts an effective Russian
 * Sniper attack (its dr given) from the Russian counter in P5: the Random Location DR (white 3, coloured 4) puts the target
 * hex at P8; then any Random Selection drs (one per possible target, in id order), the dice of the effects, and the Sniper
 * Check DR. The German Sniper is far off in GG10, so a Check DR equal to its SAN would show if it called for an attack.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, hiddenUnitsModule];
const SIDES: Partial<ScenarioDef> = {
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 7 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 7 },
  ],
};
/** A HIP card for the Germans in P8 (A12.3): the Location where they may hold a hidden unit, public. */
const HIP: Partial<ScenarioDef> = {
  forces: [{ id: 'ge', side: 'ge', units: [], setup: { kind: 'hexes', hexes: ['zP8'] } }] as never,
  ssr: [{ module: 'hidden-units', params: { side: 'ge', rule: 'SSR 1' }, text: 'SSR 1' }] as never,
};
const COUNTERS: Record<string, CounterDef> = {
  [CZ_DEF_ID]: CZ_DEF,
  'ge.L61': { id: 'ge.L61', nationality: 'ge', kind: 'leader', morale: 6, brokenMorale: 6, leadership: 1, selfRally: true } as CounterDef,
  'ge.hero': { id: 'ge.hero', nationality: 'ge', kind: 'leader', morale: 9, brokenMorale: 9, leadership: 0, selfRally: true, hero: { fp: 1, range: 4 } } as CounterDef,
  'ge.228c': { id: 'ge.228c', nationality: 'ge', kind: 'crew', quality: 'E', fp: 2, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: true } as CounterDef,
};
const testSniper = (san: Record<string, number>): RuleModule => ({
  id: 'test.sniper',
  install(r) {
    r.setup({
      id: 'test.snipers',
      run(ctx) {
        ctx.emit(SNIPER_PLACED_EVENT, { side: 'ru', hex: 'zP5', san: san['ru'] ?? 7 });
        ctx.emit(SNIPER_PLACED_EVENT, { side: 'ge', hex: 'zGG10', san: san['ge'] ?? 7 });
      },
    });
    r.action<Action & { dr: number }>({
      type: 'test.sniper',
      decisionKinds: ['phase'],
      resolve(ctx: Ctx, a) {
        ctx.proc<SniperAttackFn>(SNIPER_ATTACK)(ctx, { side: 'ru', dr: a.dr });
      },
    });
  },
});
interface Bed {
  dice?: number[];
  pieces: PieceSpec[];
  san?: Record<string, number>;
  scenario?: Partial<ScenarioDef>;
  terrain?: Record<string, HexTerrainSpec>;
  hexMarkers?: Record<string, Record<string, unknown>>;
}
function bed(o: Bed) {
  return makeEngine({
    board: 'z',
    scenario: { ...SIDES, ...(o.scenario ?? {}) },
    modules: ASL,
    extra: [testSniper(o.san ?? {})],
    startPhase: 'PFPh',
    terrain: o.terrain,
    hexMarkers: o.hexMarkers,
    counters: COUNTERS,
    dice: [...(o.dice ?? [3, 4]), ...Array(60).fill(6)],
    seed: 'sniper-check',
    pieces: o.pieces,
  }) as { engine: Engine; state: GameState };
}
const ge = (id: string, hex: string, extra: Partial<PieceSpec> = {}): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex, ...extra });
const ru = (id: string, hex: string, extra: Partial<PieceSpec> = {}): PieceSpec => ({ id, def: 'ru.447', side: 'ru', hex, ...extra });
/** A Russian squad with a LOS over the open board to P8: a Good Order enemy LOS within 16 hexes (A12.121). */
const WATCH = ru('rw', 'zA1');
const of = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const types = (events: GameEvent[]) => events.map((e) => e.type);
const snipe = (engine: Engine, state: GameState, dr = 2) => act(engine, state, { type: 'test.sniper', dr });
const windowOf = (engine: Engine, s: GameState): Decision | undefined => {
  const d = engine.currentDecision(s);
  return d?.kind === CZ_WINDOW && (d.data as { window?: string }).window === 'sniperCheck' ? d : undefined;
};
const answer = (engine: Engine, s: GameState, units: string[]) => {
  const d = windowOf(engine, s)!;
  return engine.submit(s, { type: 'cz.window', choice: { units }, side: d.owner, decisionId: d.id } as Action);
};
const ti = (s: GameState, id: string) => s.pieces[id]!.tags['ti'] === true;

describe('A14.4: who may make the Sniper Check', () => {
  it('"any unpinned, non-TI, armed Good Order Infantry ... unit in the target Location which has not yet fired/moved during that Player Turn"', () => {
    const pieces: PieceSpec[] = [
      WATCH,
      { id: 'a1', def: 'ge.L81', side: 'ge', hex: 'zP8' },
      ge('g1', 'zP8'),
      ge('h1', 'zP8', { def: 'ge.247' }),
      ge('p1', 'zP8', { tags: { pinned: true } }),
      ge('t1', 'zP8', { tags: { ti: true } }),
      ge('f1', 'zP8', { tags: { fire: 'prep' } }),
      ge('m1', 'zP8', { tags: { moved: true } }),
      ge('v1', 'zP8', { tags: { advanced: true } }),
      ge('b1', 'zP8', { tags: { broken: true } }),
      ge('x1', 'zP8', { tags: { berserk: true } }),
      ge('u1', 'zP8', { def: 'x.unarmed' }),
      ge('s1', 'zP8'),
      { id: 's1m', def: 'ge.LMG', side: 'ge', heldBy: 's1', tags: { fire: 'prep' } },
      { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'zP8', tags: { ce: true, vca: 0 } },
      ge('n1', 'zP9'),
      ru('r1', 'zP8'),
    ];
    const { engine, state } = bed({ pieces });
    const env = engine.env(state);
    expect(sniperCheckers(env, 'ru', 'zP8')).toEqual(['a1', 'g1', 'h1']);
    const why = (id: string) => sniperCheckIllegal(env, 'ru', 'zP8', state.pieces[id]!);
    expect(why('p1')).toMatch(/pinned/);
    expect(why('t1')).toMatch(/TI/);
    expect(why('f1')).toMatch(/has fired/);
    expect(why('s1')).toMatch(/has fired/);
    expect(why('m1')).toMatch(/has moved/);
    expect(why('v1')).toMatch(/has moved/);
    expect(why('b1')).toMatch(/Good Order/);
    expect(why('x1')).toMatch(/Good Order/);
    expect(why('u1')).toMatch(/unarmed/);
    expect(why('tk')).toMatch(/not Infantry/);
    expect(why('n1')).toMatch(/target Location/);
    expect(why('r1')).toMatch(/not of the side attacked/);
  });

  it('"has not yet ... moved": a unit of the stack moving now has moved, before its move ends', () => {
    const { engine, state } = makeEngine({
      board: 'z',
      scenario: SIDES,
      modules: ASL,
      extra: [testSniper({})],
      startPhase: 'MPh',
      seed: 'sniper-check-move',
      pieces: [WATCH, ge('g1', 'zP7'), ge('g2', 'zP7'), ge('g3', 'zP8')],
    }) as { engine: Engine; state: GameState };
    let s = act(engine, state, { type: 'move.start', units: ['g1', 'g2'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zP8' }).state;
    const why = (id: string) => sniperCheckIllegal(engine.env(s), 'ru', 'zP8', s.pieces[id]!);
    expect([s.pieces['g1']!.tags['moved'], s.pieces['g2']!.tags['moved']]).toEqual([undefined, undefined]);
    expect(why('g1')).toMatch(/has moved/);
    expect(why('g2')).toMatch(/has moved/);
    expect(sniperCheckers(engine.env(s), 'ru', 'zP8')).toEqual(['g3']);
  });

  it('a unit held in Melee is not in Good Order (Index "Good Order")', () => {
    const { engine, state } = bed({ pieces: [WATCH, ge('g1', 'zP8'), ru('r1', 'zP8')], hexMarkers: { zP8: { melee: true } } });
    expect(sniperCheckIllegal(engine.env(state), 'ru', 'zP8', state.pieces['g1']!)).toMatch(/Good Order/);
  });
});

describe('A14.4: the DRM, "so as to maximize benefit" (the EX)', () => {
  const drm = (pieces: PieceSpec[]) => {
    const { engine, state } = bed({ pieces: [WATCH, ...pieces] });
    return sniperCheckDrm(engine.env(state), pieces.map((p) => p.id)).drm;
  };
  const L81 = { id: 'a1', def: 'ge.L81', side: 'ge', hex: 'zP8' };
  it('"An 8-1 leader making a Sniper Check would not qualify for any DRM because a leader cannot modify his own DR"', () => {
    expect(drm([L81])).toBe(0);
  });
  it('"An 8-1 leader with a HS would receive a -2 DRM"', () => {
    expect(drm([L81, ge('h1', 'zP8', { def: 'ge.247' })])).toBe(-2);
  });
  it('"An 8-1 leader, a squad, and a HS would receive a -4 DRM"', () => {
    expect(drm([L81, ge('g1', 'zP8'), ge('h1', 'zP8', { def: 'ge.247' })])).toBe(-4);
  });
  it('-1 per crew; one leader only; a +1 leader directs no one; -1 per hero, a heroic leader either directs or counts as a hero (A15.21)', () => {
    expect(drm([ge('c1', 'zP8', { def: 'ge.228c' })])).toBe(-1);
    expect(drm([L81, { id: 'a2', def: 'ge.L91', side: 'ge', hex: 'zP8' }, ge('g1', 'zP8')])).toBe(-3);
    expect(drm([{ id: 'a6', def: 'ge.L61', side: 'ge', hex: 'zP8' }, ge('g1', 'zP8')])).toBe(-2);
    expect(drm([{ id: 'hh', def: 'ge.hero', side: 'ge', hex: 'zP8' }])).toBe(-1);
    expect(drm([L81, { id: 'hh', def: 'ge.hero', side: 'ge', hex: 'zP8' }])).toBe(-2);
    expect(drm([{ ...L81, tags: { heroic: true } }])).toBe(-1);
    expect(drm([{ ...L81, tags: { heroic: true } }, ge('h1', 'zP8', { def: 'ge.247' })])).toBe(-2);
  });
});

describe('A14.4: the window, the DR and its result', () => {
  // An 8-1, a squad and a HS in P8. Random Selection 1 6 1 takes the squad, which the dr 2 pins: the 8-1 and the HS remain.
  const three = (check: number[], o: Partial<Bed> = {}) => bed({ dice: [3, 4, 1, 6, 1, ...check], pieces: [WATCH, { id: 'a1', def: 'ge.L81', side: 'ge', hex: 'zP8' }, ge('g1', 'zP8'), ge('h1', 'zP8', { def: 'ge.247' })], ...o });

  it('after the attack is resolved, the side attacked is asked: its own eligible units; the Sniper side sees only that a window is open there', () => {
    const { engine, state } = three([]);
    const t = snipe(engine, state);
    const d = windowOf(engine, t.state)!;
    expect(d).toMatchObject({ owner: 'ge', deadlineClass: 'window', data: { window: 'sniperCheck', loc: 'zP8', units: ['a1', 'h1'], fallback: { units: [] } } });
    expect(redactState(engine, t.state, 'ru').decisions.at(-1)!.data).toEqual({ window: 'sniperCheck', loc: 'zP8' });
    expect(engine.legalActions(t.state, 'ge').map((a) => (a as unknown as { choice: unknown }).choice)).toEqual([{ units: [] }, { units: ['a1', 'h1'] }, { units: ['a1'] }, { units: ['h1'] }]);
    expect(engine.validate(t.state, { type: 'cz.window', choice: { units: ['g1'] }, side: 'ge', decisionId: d.id } as Action)).toMatch(/Sniper Check/);
  });

  it('declined (the standing order, and a timeout): no DR, no TI', () => {
    const { engine, state } = three([]);
    const t = snipe(engine, state);
    const m = engine.timeout(t.state)!;
    expect(of(m.events as GameEvent[], 'asl.sniper.check')).toEqual([]);
    expect(['a1', 'h1'].some((u) => ti(m.state, u))).toBe(false);
    // The attack was made and shown before the window: its result is in the transition that opened it.
    expect(of(t.events as GameEvent[], 'asl.sniper.result')).toHaveLength(1);
    expect(sniperState(engine.env(t.state))?.awaiting).toEqual({ kind: 'check', side: 'ru', loc: 'zP8' });
    expect(sniperState(engine.env(m.state))?.awaiting).toBeUndefined();
    const d = windowOf(engine, t.state)!;
    expect(czStandingChoice(d, undefined, () => [])).toEqual({ units: [] });
    expect(czStandingChoice(d, { orders: { [CZ_SIDE_KEY]: { sniperCheck: true } } }, () => [])).toEqual({ units: ['a1', 'h1'] });
  });

  it('a Final DR ≤ 2 eliminates the Sniper: the SAN goes down by one; the participants become TI; the Check DR calls for no Sniper', () => {
    // 3 4 = 7 (the German SAN: no attack is called for, A14.1), -2: 5. Then 1 3 = 4, -2: 2.
    const a = three([3, 4]);
    const ta = answer(a.engine, snipe(a.engine, a.state).state, ['a1', 'h1']);
    expect(of(ta.events as GameEvent[], 'asl.sniper.check')).toEqual([{ side: 'ru', by: 'ge', loc: 'zP8', dr: 7, drm: -2, final: 5, result: 'none', units: ['a1', 'h1'] }]);
    expect(of(ta.events as GameEvent[], 'asl.sniper.activated')).toEqual([]);
    expect([ti(ta.state, 'a1'), ti(ta.state, 'h1'), ti(ta.state, 'g1')]).toEqual([true, true, false]);
    const b = three([1, 3]);
    const tb = answer(b.engine, snipe(b.engine, b.state).state, ['a1', 'h1']);
    expect(of(tb.events as GameEvent[], 'asl.sniper.check')[0]).toMatchObject({ dr: 4, final: 2, result: 'eliminated' });
    expect(of(tb.events as GameEvent[], 'asl.sniper.eliminated')).toEqual([{ side: 'ru', by: 'ge', how: 'check', san: 6 }]);
    expect(sniperState(b.engine.env(tb.state))!.sides['ru']).toEqual({ san: 6, hex: 'zP8' });
    expect(of(tb.events as GameEvent[], 'asl.sniper.result')).toEqual([]);
  });

  it('a Final DR of 3 pins the Sniper (A14.31); one alone, the HS takes -1', () => {
    const { engine, state } = three([2, 2]);
    const t = answer(engine, snipe(engine, state).state, ['h1']);
    expect(of(t.events as GameEvent[], 'asl.sniper.check')[0]).toMatchObject({ dr: 4, drm: -1, final: 3, result: 'pinned', units: ['h1'] });
    expect(of(t.events as GameEvent[], 'asl.sniper.pinned')).toEqual([{ side: 'ru', by: 'ge', how: 'check' }]);
    expect(sniperPinned(engine.env(t.state), 'ru')).toBe(true);
    expect(ti(t.state, 'a1')).toBe(false);
  });

  it('a SAN reduced to 1 removes the Sniper counter (A14.4, A14.1)', () => {
    const { engine, state } = three([1, 1], { san: { ru: 2 } });
    const t = answer(engine, snipe(engine, state).state, ['a1', 'h1']);
    expect(of(t.events as GameEvent[], 'asl.sniper.eliminated')).toEqual([{ side: 'ru', by: 'ge', how: 'check', san: 1 }]);
    expect(sniperState(engine.env(t.state))!.sides['ru']).toEqual({ san: 1, hex: null });
  });

  it('no window where the Sniper side can see that no unit could make the Check: the only unit is broken, no "?" and no hidden unit possible', () => {
    const { engine, state } = bed({ pieces: [WATCH, ge('g1', 'zP8')] });
    const t = snipe(engine, state, 1);
    expect(t.state.pieces['g1']!.tags['broken']).toBe(true);
    expect(windowOf(engine, t.state)).toBeUndefined();
    expect(engine.currentDecision(t.state)?.kind).toBe('phase');
  });

  it('Q&A [An92; An95w] to A14.4: the window comes only after every Sniper dr vs that Location and its LLMC', () => {
    // A 9-1, a squad and a HS: Random Selection 4 4 1, a tie: the Sniper takes the 9-1 (eliminated); the squad's and the HS's
    // LLMC (2 2 +1, passed), then the squad's new Sniper dr 2 (pinned). Then the Check, by the HS alone: 6 6, no effect.
    const { engine, state } = bed({ dice: [3, 4, 4, 4, 1, 2, 2, 2, 2, 2, 6, 6], pieces: [WATCH, { id: 'a1', def: 'ge.L91', side: 'ge', hex: 'zP8' }, ge('g1', 'zP8'), ge('h1', 'zP8', { def: 'ge.247' })] });
    const t = snipe(engine, state, 1);
    const c = act(engine, t.state, { type: 'sniper.choose', choice: 'a1' });
    expect(windowOf(engine, c.state)!.data).toMatchObject({ units: ['h1'] });
    const m = answer(engine, c.state, ['h1']);
    const ev = types([...c.events, ...m.events] as GameEvent[]);
    expect(ev.lastIndexOf('sk1.check')).toBeLessThan(ev.indexOf('asl.sniper.check'));
    expect(ev.lastIndexOf('asl.sniper.result')).toBeLessThan(ev.indexOf('asl.sniper.check'));
    expect(of(c.events as GameEvent[], 'asl.sniper.result').map((r) => [r['target'], r['effect']])).toEqual([
      ['a1', 'eliminated'],
      ['g1', 'pinned'],
    ]);
  });
});

describe('A12.141 Case C: a Sniper Check is a "?"-loss action', () => {
  it('a concealed participant in a Good Order enemy LOS loses its "?"', () => {
    // A visible squad and a "?" over a squad: Random Selection 6 1 takes the visible squad (pinned). The concealed one checks.
    const { engine, state } = bed({ dice: [3, 4, 6, 1, 6, 6], pieces: [WATCH, ge('g1', 'zP8'), { id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'zP8' }, ge('c1', 'zP8', { tags: { concealed: true } })] });
    const t = snipe(engine, state);
    expect(windowOf(engine, t.state)!.data).toMatchObject({ units: ['c1'] });
    const m = answer(engine, t.state, ['c1']);
    expect(of(m.events as GameEvent[], 'sk4.concealment.lost')).toEqual([{ units: ['c1'], hex: 'zP8', side: 'ge', reason: 'sniperCheck' }]);
    expect(of(m.events as GameEvent[], 'asl.sniper.check')[0]).toMatchObject({ units: ['c1'], drm: -2 });
  });
});

describe('A14.4 with A12.1 footnote 18: a participant the Sniper side does not see is named to its own side alone', () => {
  it('a concealed participant out of every Good Order enemy LOS keeps its "?"; its owner is told it made the Check, with the DRM', () => {
    const { engine, state } = bed({ dice: [3, 4, 6, 1, 6, 6], pieces: [ru('rb', 'zA1', { tags: { broken: true } }), ge('g1', 'zP8'), { id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'zP8' }, ge('c1', 'zP8', { tags: { concealed: true } })] });
    const t = snipe(engine, state);
    expect(windowOf(engine, t.state)!.data).toMatchObject({ units: ['c1'] });
    const m = answer(engine, t.state, ['c1']);
    expect(m.state.pieces['c1']!.tags['concealed']).toBe(true);
    const check = (viewer: 'ru' | 'ge' | null) => engine.redactTransition(viewer, (x) => redactState(engine, x, viewer), t.state, m.events).find((e) => e.type === 'asl.sniper.check')!.payload as Record<string, unknown>;
    expect(check('ge')).toMatchObject({ units: [], own: { units: ['c1'], drm: -2 } });
    for (const v of ['ru', null] as const) {
      expect(check(v)['own']).toBeUndefined();
      expect(check(v)).toMatchObject({ units: [] });
      expect(check(v)['drm']).toBeUndefined();
    }
  });
});

describe('A14.4 twins (A12.1 footnote 18: the window opens on a public condition)', () => {
  // P8 is woods (Concealment Terrain) where the card lets the Germans hide. A visible German squad there is broken by the
  // dr 1; in A a hidden German squad is there too, in B none.
  const WOODS: Record<string, HexTerrainSpec> = { zP8: { terrain: 'woods' } };
  const twin = (hidden: boolean) => bed({ scenario: HIP, terrain: WOODS, dice: [3, 4, 6, 6], pieces: [WATCH, ge('g1', 'zP8'), ...(hidden ? [ge('h1', 'zP8', { tags: { hip: true } })] : [])] });
  const VIEWERS = ['ru', null] as const;
  it('an eligible hidden unit in the target Location, or none: the window opens and waits alike; declined, the same to the end', () => {
    const A = twin(true);
    const B = twin(false);
    for (const v of VIEWERS) expect(seatView(A.engine, A.state, v)).toBe(seatView(B.engine, B.state, v));
    const ta = snipe(A.engine, A.state, 1);
    const tb = snipe(B.engine, B.state, 1);
    const da = windowOf(A.engine, ta.state)!;
    const db = windowOf(B.engine, tb.state)!;
    expect([da.deadlineClass, db.deadlineClass]).toEqual(['window', 'window']);
    // Online it keeps the fixed wait in both, under any standing order or mode (A12.1 footnote 18).
    for (const prefs of [undefined, { mode: 'auto' as const }, { mode: 'ask' as const }, { orders: { [CZ_SIDE_KEY]: { sniperCheck: true } } }]) expect([czClosesAtOnce(da, prefs), czClosesAtOnce(db, prefs)]).toEqual([false, false]);
    expect([(da.data as { units: string[] }).units, (db.data as { units: string[] }).units]).toEqual([['h1'], []]);
    for (const v of VIEWERS) {
      expect(seatView(A.engine, ta.state, v)).toBe(seatView(B.engine, tb.state, v));
      expect(seatStream(A.engine, A.state, ta.events as LoggedEvent[], v)).toBe(seatStream(B.engine, B.state, tb.events as LoggedEvent[], v));
    }
    const ma = answer(A.engine, ta.state, []);
    const mb = answer(B.engine, tb.state, []);
    for (const v of VIEWERS) {
      expect(seatStream(A.engine, ta.state, ma.events as LoggedEvent[], v)).toBe(seatStream(B.engine, tb.state, mb.events as LoggedEvent[], v));
      expect(seatView(A.engine, ma.state, v)).toBe(seatView(B.engine, mb.state, v));
    }
    expect(JSON.stringify(A.engine.legalActions(ma.state, 'ru'))).toBe(JSON.stringify(B.engine.legalActions(mb.state, 'ru')));
  });

  it('the hidden unit that does make it is placed beneath a "?" first, and loses it in the Good Order enemy LOS (A12.31, Case C)', () => {
    const A = twin(true);
    const m = answer(A.engine, snipe(A.engine, A.state, 1).state, ['h1']);
    expect(m.state.pieces['h1']!.tags['hip']).toBeUndefined();
    expect(m.state.pieces['h1']!.tags['concealed']).toBeUndefined();
    expect(of(m.events as GameEvent[], 'asl.sniper.check')[0]).toMatchObject({ units: ['h1'], drm: -2, result: 'none' });
    expect(m.state.pieces['h1']!.tags['ti']).toBe(true);
  });
});

describe('across turns (A4.8, A14.31)', () => {
  /** End each phase, every window taking its standing order, until `phase` of `attacker`'s Player Turn begins. */
  function until(engine: Engine, s0: GameState, phase: string, attacker: string): GameState {
    let s = s0;
    for (let guard = 0; guard < 300 && !(s.phase === phase && s.attacker === attacker); guard++) {
      const d = engine.currentDecision(s)!;
      if (d.kind === CZ_WINDOW) {
        s = act(engine, s, { type: 'cz.window', choice: (d.data as { fallback: unknown }).fallback } as never).state;
        continue;
      }
      const legal = engine.legalActions(s, d.owner);
      const pick = legal.find((a) => a.type === 'endPhase') ?? legal.find((a) => /pass|done|decline|skip|none/i.test(a.type)) ?? legal[0];
      if (!pick) throw new Error(`no way on from ${d.kind} in ${s.phase}`);
      s = engine.submit(s, pick).state;
    }
    expect([s.phase, s.attacker]).toEqual([phase, attacker]);
    return s;
  }

  it('the Check in the German PFPh pins the Russian Sniper: the TI units neither move nor fire that Player Turn; in the next, TI and the pin are gone', () => {
    // The 8-1 and the HS check: 2 2 = 4, -2: 2... a 3 is wanted: 2 3 = 5, -2: 3, pinned.
    const { engine, state } = bed({ dice: [3, 4, 1, 6, 1, 2, 3], pieces: [WATCH, { id: 'a1', def: 'ge.L81', side: 'ge', hex: 'zP8' }, ge('g1', 'zP8'), ge('h1', 'zP8', { def: 'ge.247' }), ru('r1', 'zP10')] });
    let s = answer(engine, snipe(engine, state).state, ['a1', 'h1']).state;
    expect(sniperPinned(engine.env(s), 'ru')).toBe(true);
    s = until(engine, s, 'MPh', 'ge');
    expect(engine.validate(s, { type: 'move.start', units: ['h1'], side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action)).toMatch(/TI/);
    s = until(engine, s, 'AFPh', 'ge');
    const fire = { type: 'fire', decl: { units: ['h1'], sw: [], target: 'zP10' }, side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action;
    expect(engine.validate(s, fire)).toMatch(/TI/);
    expect(ti(s, 'h1')).toBe(true);
    s = until(engine, s, 'RPh', 'ru');
    expect([ti(s, 'a1'), ti(s, 'h1')]).toEqual([false, false]);
    expect(sniperPinned(engine.env(s), 'ru')).toBe(false);
    expect(sniperState(engine.env(s))!.sides['ru']).toEqual({ san: 7, hex: 'zP8' });
    // The HS fires again: a Russian squad moving into its LOS may be fired on in the Russian MPh.
    s = until(engine, s, 'MPh', 'ru');
    s = act(engine, s, { type: 'move.start', units: ['r1'] }).state;
    const step = act(engine, s, { type: 'move.step', to: 'zP9' });
    expect(engine.legalActions(step.state, 'ge').some((a) => a.type === 'defFire' && JSON.stringify(a).includes('"h1"'))).toBe(true);
  });
});
