import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, CZ_WINDOW, FORTIFIED_MODULE, SNIPER_PLACED_EVENT, fortifiedModule, aslConcealmentModules, aslCoreModules, fortCounters, pendingSnipers, piecesModule, redactState, turnModule, type FortPlacement, type ScenarioDef } from '../../src';
import type { IftResult } from '../../src/common/statics';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, fixtureIft, makeEngine, type PieceSpec } from '../fixtures';
import { canon, seatView } from './helpers';

/*
 * A DR that can yield no game result other than a SAN is not made (ASLRB A14.1) [EXC: the DR of an attack negated by
 * blocked LOS, A6.11, tested with the Sniper's activation]. Judged on what the firer's side may know (Q&A [Torkelson] and
 * [K33] to A14.1). Board u: a German HS (2 FP, range 4) in N10 fires at N5, five hexes off: Long Range, 1 FP. The real
 * IFT's first columns: on the 1 column a Final DR of 5 is a PTC, 6 or more nothing; snake eyes cower it off the table.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const IFT: Record<number, string[]> = {
  1: ['1KIA', 'K/1', '1MC', '1MC', 'NMC', 'PTC'],
  2: ['2KIA', '1KIA', 'K/1', '1MC', '1MC', 'NMC', 'PTC'],
  4: ['2KIA', '1KIA', 'K/2', '2MC', '1MC', '1MC', 'NMC', 'PTC'],
  6: ['3KIA', '2KIA', '1KIA', 'K/2', '2MC', '1MC', '1MC', 'NMC', 'PTC'],
};
function realIft(column: number, dr: number): IftResult {
  const row = IFT[column];
  if (!row) return fixtureIft(column, dr);
  const cell = row[Math.max(0, dr)];
  if (!cell) return { kind: 'none' };
  const m = /^(\d+)KIA$/.exec(cell) ?? /^K\/(\d+)$/.exec(cell) ?? /^(\d+)MC$/.exec(cell);
  if (cell.endsWith('KIA')) return { kind: 'KIA', n: Number(m![1]) };
  if (cell.startsWith('K/')) return { kind: 'K', n: Number(m![1]) };
  if (cell.endsWith('MC') && m) return { kind: 'MC', n: Number(m[1]) };
  return { kind: cell as 'NMC' | 'PTC' };
}
const sides = (san?: number): Pick<ScenarioDef, 'firstSide' | 'sides'> => ({
  firstSide: 'ge',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, ...(san ? { san } : {}) },
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, ...(san ? { san } : {}) },
  ],
});
/** The card lets the Russian hide in N5 (A12.3). */
const HIP: Partial<ScenarioDef> = { forces: [{ id: 'ru', side: 'ru', units: [], setup: { kind: 'area', description: 'test', hexes: ['uN5'] } }], ssr: [{ module: 'hidden-units', params: { side: 'ru', quota: 1 }, text: 'HIP' }] } as Partial<ScenarioDef>;
const snipers: RuleModule = {
  id: 'test.snipers',
  install(r) {
    r.setup({ id: 'test.snipers', run(ctx) { ctx.emit(SNIPER_PLACED_EVENT, { side: 'ru', hex: 'uA1', san: 7 }); ctx.emit(SNIPER_PLACED_EVENT, { side: 'ge', hex: 'uGG10', san: 7 }); } });
  },
};
const testFort: RuleModule = {
  id: 'test.fort',
  install(r) {
    r.action<Action & { fortSide: string; counters: FortPlacement[] }>({
      type: 'test.fortPlace',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        const n = fortCounters(ctx).length;
        ctx.emit('asl.fort.placed', { side: a.fortSide, counters: a.counters.map((c, i) => ({ ...c, id: `${a.fortSide}.fort${n + i + 1}`, side: a.fortSide })) });
      },
    });
  },
};
function bed(o: { terrain?: string; pieces?: PieceSpec[]; modules?: RuleModule[]; scenario?: Partial<ScenarioDef>; dice?: number[]; san?: boolean; phase?: string }) {
  return makeEngine({
    board: 'u',
    scenario: { ...sides(o.san ? 7 : undefined), ...(o.scenario ?? {}) },
    modules: o.modules ?? ASL,
    extra: [testFort, ...(o.san ? [snipers] : [])],
    startPhase: o.phase ?? 'PFPh',
    terrain: { uN5: { terrain: o.terrain ?? 'building-stone' } },
    tables: { ift: realIft },
    counters: { [CZ_DEF_ID]: CZ_DEF },
    dice: [...(o.dice ?? []), ...Array(60).fill(6)],
    pieces: o.pieces ?? [hs(), ru('r')],
  }) as { engine: Engine; state: GameState };
}
const hs = (id = 'w', hex = 'uN10', extra: Partial<PieceSpec> = {}): PieceSpec => ({ id, def: 'ge.247', side: 'ge', hex, ...extra });
/** A German squad (4 FP, range 6) in N10, in Normal Range of N5. */
const sq = (): PieceSpec => ({ id: 'w', def: 'ge.467', side: 'ge', hex: 'uN10' });
const ru = (id: string, tags: PieceSpec['tags'] = {}, hex = 'uN5'): PieceSpec => ({ id, def: 'ru.447', side: 'ru', hex, tags });
const FIRE = { type: 'fire', decl: { units: ['w'], sw: [], target: 'uN5' } };
/** A Russian squad far off, so the game goes on. */
const far = ru('far', {}, 'uA1');
const of = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const rolled = (events: GameEvent[]) => of(events, 'dice.rolled').length > 0;

describe('the DR not made (A14.1)', () => {
  it('"Any such DR that can yield no game result other than a SAN is not made": 1 FP at a squad in a stone building', () => {
    const { engine, state } = bed({});
    const t = act(engine, state, FIRE);
    expect(rolled(t.events)).toBe(false);
    expect(of(t.events, 'sk1.fire.attack')).toEqual([]);
    expect(of(t.events, 'sk1.fire.noDr')).toEqual([expect.objectContaining({ attack: expect.objectContaining({ mode: 'prep', target: 'uN5', parts: ['w'] }), fp: 1, column: 1, drm: 3 })]);
    // The attack is still made: the HS has fired (Prep Fire), may not fire again, and the squad is untouched.
    expect(t.state.pieces['w']!.tags['fire']).toBe('prep');
    expect(engine.validate(t.state, { ...FIRE, side: 'ge', decisionId: engine.currentDecision(t.state)!.id } as Action)).toMatch(/already fired/);
    expect(t.state.pieces['r']!.tags).toEqual({});
  });

  it('a PTC is possible against a Good Order squad in a wooden building (Final DR 5): the DR is made', () => {
    const { engine, state } = bed({ terrain: 'building-wood' });
    const t = act(engine, state, FIRE);
    expect(rolled(t.events)).toBe(true);
    expect(of(t.events, 'sk1.fire.attack')).toHaveLength(1);
    expect(of(t.events, 'sk1.fire.noDr')).toEqual([]);
  });

  it('a PTC on a unit not required to take one is no game result (Q&A [K33] to A14.1): no DR at a broken squad there', () => {
    const { engine, state } = bed({ terrain: 'building-wood', pieces: [hs(), ru('r', { broken: true })] });
    const t = act(engine, state, FIRE);
    expect(rolled(t.events)).toBe(false);
    expect(of(t.events, 'sk1.fire.noDr')).toHaveLength(1);
    // Nor is it placed under DM: the attack could not inflict a NMC (A10.62).
    expect(t.state.pieces['r']!.tags['dm']).toBeUndefined();
  });

  it('a weapon\'s Breakdown possibility is a game result (Q&A [K33] to A14.1): with the LMG the DR is made, at an empty Location too', () => {
    const lmg: PieceSpec = { id: 'mg', def: 'ge.LMG', side: 'ge', heldBy: 'w' };
    const empty = bed({ pieces: [hs(), lmg, far] });
    const t = act(empty.engine, empty.state, { type: 'fire', decl: { units: [], sw: ['mg'], target: 'uN5' } });
    expect(rolled(t.events)).toBe(true);
    // Without it, the HS's own shot at the empty Location makes no DR.
    const bare = bed({ pieces: [hs(), far] });
    expect(rolled(act(bare.engine, bare.state, FIRE).events)).toBe(false);
  });

  it('Area Fire at a "?": the 1 FP halved below the first column, no DR; a squad\'s 4 FP halved to 2 still could, and makes it', () => {
    const q = (id: string): PieceSpec => ({ id, def: CZ_DEF_ID, side: 'ru', hex: 'uN5' });
    const hsBed = bed({ terrain: 'building-wood', pieces: [hs(), q('q1'), ru('c1', { concealed: true })] });
    expect(rolled(act(hsBed.engine, hsBed.state, FIRE).events)).toBe(false);
    const sqBed = bed({ terrain: 'building-wood', pieces: [{ id: 'w', def: 'ge.467', side: 'ge', hex: 'uN10' }, q('q1'), ru('c1', { concealed: true })] });
    expect(rolled(act(sqBed.engine, sqBed.state, FIRE).events)).toBe(true);
  });

  it('a Location where the side may still hold a hidden unit: the firer "may roll on the IFT regardless" (Q&A [Torkelson], [K33] to A14.1)', () => {
    // A squad's 4 FP, Area Fire against what may hide there: 2 FP, a MC on a 3 with the +2 and a FT possessor's -1 (A22.4).
    const { engine, state } = bed({ terrain: 'building-wood', scenario: HIP, pieces: [sq(), far] });
    expect(rolled(act(engine, state, FIRE).events)).toBe(true);
  });

  it('the Starter Kit makes every DR: the same hopeless shot rolls', () => {
    const { engine, state } = bed({ modules: SK });
    const t = act(engine, state, FIRE);
    expect(rolled(t.events)).toBe(true);
    expect(of(t.events, 'sk1.fire.attack')).toHaveLength(1);
  });

  it('no Sniper can be called for by a DR not made: the queue stays empty with both SAN 7', () => {
    const { engine, state } = bed({ san: true, dice: [3, 4] });
    const t = act(engine, state, FIRE);
    expect(rolled(t.events)).toBe(false);
    expect(of(t.events, 'asl.sniper.activated')).toEqual([]);
    expect(pendingSnipers(engine.env(t.state))).toEqual([]);
  });
});

describe('ordnance: "No IFT DR if there is nothing else to affect" (Q&A [K33] to C3.71 & C11.4; A14.1)', () => {
  function mortar(terrain: string, modules = ASL) {
    return makeEngine({
      board: 'u',
      scenario: sides(),
      modules,
      startPhase: 'PFPh',
      terrain: { uN7: { terrain } },
      // The test Mortar's HE attacks on a 3 column: here an Original 2 there is a KIA.
      tables: { ift: (column: number, dr: number) => (column === 3 && dr <= 2 ? { kind: 'KIA', n: 1 } : fixtureIft(column, dr)) },
      dice: [2, 3, ...Array(30).fill(6)],
      pieces: [
        { id: 'u', def: 'ge.467', side: 'ge', hex: 'uN10' },
        { id: 'm', def: 'ge.MTR', side: 'ge', heldBy: 'u' },
        { id: 'far', def: 'ru.447', side: 'ru', hex: 'uA1' },
      ],
    }) as { engine: Engine; state: GameState };
  }
  const SHOT = { type: 'fire.ordnance', shot: { weapon: 'm', target: 'uN7', targetType: 'ATT' } };
  const hitDice = (events: GameEvent[]) => of(events, 'dice.rolled').filter((d) => /^(Critical )?Hit on/.test(d['label'] as string));

  it('a hit on an empty Open Ground hex makes no IFT DR; the hit stands (Acquisition)', () => {
    const { engine, state } = mortar('open');
    const t = act(engine, state, SHOT);
    expect(of(t.events, 'sk2.ordnance.shot')[0]).toMatchObject({ outcome: 'hit' });
    expect(hitDice(t.events)).toEqual([]);
    expect(of(t.events, 'sk1.fire.noDr')).toEqual([expect.objectContaining({ attack: expect.objectContaining({ target: 'uN7', parts: ['m'] }) })]);
    expect(t.state.pieces['m']!.tags).toMatchObject({ acq: 'ATT', acqHex: 'uN7' });
  });

  it('an empty building hex: an Original KIA could rubble it (B24.11), so the IFT DR is made', () => {
    const { engine, state } = mortar('building-stone');
    expect(hitDice(act(engine, state, SHOT).events)).toHaveLength(1);
  });

  it('the Starter Kit makes it on the empty hex', () => {
    const { engine, state } = mortar('open', SK);
    expect(hitDice(act(engine, state, SHOT).events)).toHaveLength(1);
  });
});

/** `viewer`'s events of a transition from `before`, as the server sends them, up to (not including) the first of `stop`. */
function streamUntil(engine: Engine, before: GameState, events: LoggedEvent[], viewer: string | null, stop: string) {
  const out = engine.redactTransition(viewer, (x) => redactState(engine, x, viewer), before, events).map((e) => ({ type: e.type, payload: e.payload }));
  const end = out.findIndex((e) => e.type === stop);
  return canon(end < 0 ? out : out.slice(0, end));
}

describe('twins: whether the DR is made never tells of a secret (A14.1 with A12.3, A12.33)', () => {
  it('a hidden squad in a Location the card lets the Russian hide in, or none: the DR is made alike, the German and a spectator see the same', () => {
    const A = bed({ terrain: 'building-wood', scenario: HIP, pieces: [sq(), far] });
    const B = bed({ terrain: 'building-wood', scenario: HIP, pieces: [sq(), far, ru('h', { hip: true })] });
    for (const viewer of ['ge', null]) expect(seatView(A.engine, A.state, viewer)).toBe(seatView(B.engine, B.state, viewer));
    const ta = act(A.engine, A.state, FIRE);
    const tb = act(B.engine, B.state, FIRE);
    expect(rolled(ta.events)).toBe(true);
    expect(rolled(tb.events)).toBe(true);
    for (const viewer of ['ge', null]) expect(streamUntil(A.engine, A.state, ta.events, viewer, 'sk1.fire.result')).toBe(streamUntil(B.engine, B.state, tb.events, viewer, 'sk1.fire.result'));
  });

  it('a squad in a wooden building, fortified or not (a secret +1, B23.9): a PTC is possible on what the German sees, so both make the DR', () => {
    // Wooden building +2: a 3 on the 1 column is a PTC. Fortified it would be +3 and nothing at all; the German has not been
    // shown it, so the DR is made all the same. (A hidden foxhole would be the same secret, but it is revealed by the firer's
    // own LOS before any shot, A12.33.)
    const run = (fortified: string) => {
      const g = makeEngine({
        board: 'u',
        scenario: { ...sides(), forces: [{ id: 'ru', side: 'ru', units: [], setup: { kind: 'area', description: 'the house', hexes: ['uN5', 'uO5'] } }], ssr: [{ module: FORTIFIED_MODULE, params: { side: 'ru', count: 1, unit: 'location', within: 'setup' }, text: 'SSR' }] } as Partial<ScenarioDef>,
        modules: ASL,
        extra: [fortifiedModule],
        startPhase: 'PFPh',
        terrain: { uN5: { terrain: 'building-wood', buildingId: 'u-B1' }, uO5: { terrain: 'building-wood', buildingId: 'u-B1' } },
        tables: { ift: realIft },
        dice: Array(60).fill(6),
        pieces: [hs(), ru('r')],
      }) as { engine: Engine; state: GameState };
      const s = act(g.engine, g.state, { type: 'fortify.designate', locations: [fortified] }).state;
      return { ...g, s, t: act(g.engine, s, FIRE) };
    };
    const A = run('uO5');
    const B = run('uN5');
    for (const viewer of ['ge', null]) expect(seatView(A.engine, A.s, viewer)).toBe(seatView(B.engine, B.s, viewer));
    expect(rolled(A.t.events)).toBe(true);
    expect(rolled(B.t.events)).toBe(true);
    for (const viewer of ['ge', null]) expect(streamUntil(A.engine, A.s, A.t.events, viewer, 'sk1.fire.result')).toBe(streamUntil(B.engine, B.s, B.t.events, viewer, 'sk1.fire.result'));
  });
});

describe('across turns (A14.1)', () => {
  /** End each phase, the other side declining, until `phase` of `attacker`'s Player Turn begins. */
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

  it('the HS that fired without a DR keeps its Prep Fire marker to the end of the Player Turn; in the Russian Player Turn it is unmarked, fires and is fired on', () => {
    const { engine, state } = bed({ san: true, pieces: [hs(), ru('r'), ru('r2', {}, 'uO9')] });
    let s = act(engine, state, FIRE).state;
    expect(s.pieces['w']!.tags['fire']).toBe('prep');
    s = until(engine, s, 'AFPh', 'ge');
    expect(s.pieces['w']!.tags['fire']).toBe('prep');
    s = until(engine, s, 'MPh', 'ru');
    expect(s.pieces['w']!.tags['fire']).toBeUndefined();
    expect(pendingSnipers(engine.env(s))).toEqual([]);
    // The Russian squad beside it moves into the open next to it; the HS fires on it, a DR made (a result is possible).
    s = act(engine, s, { type: 'move.start', units: ['r2'] }).state;
    const step = act(engine, s, { type: 'move.step', to: 'uN9' });
    const fired = act(engine, step.state, { type: 'defFire', decl: { units: ['w'], sw: [], target: 'uN9' } });
    expect(of(fired.events, 'sk1.fire.attack')).toHaveLength(1);
    expect(fired.state.pieces['w']!.tags['fire']).toBeDefined();
  });
});
