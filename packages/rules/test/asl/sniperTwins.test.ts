import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, CZ_SIDE_KEY, CZ_WINDOW, SNIPER_PLACED_EVENT, czClosesAtOnce, type CzPrefs, SNIPER_REPOSITION_DECISION, aslConcealmentModules, aslCoreModules, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { makeEngine, type PieceSpec } from '../fixtures';
import { seatStream, seatView, testBegin, testFire } from './helpers';

/*
 * Non-interference twins for the Sniper's placement (ASLRB A14.2 with A12.3 and A12.1 footnote 18): the legal hexes are
 * worked out from what the placer can see, so positions that differ only in a secret of the other side must give the
 * placer the same view, the same legal list and the same refusals; and the placement window must tell the other seat
 * nothing of the placer's own secrets.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, testBegin];
const ge = (id: string, hex: string, tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex, tags });
const ru = (id: string, hex: string, tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def: 'ru.447', side: 'ru', hex, tags });
const BASE = [ge('g1', 'zK3'), ge('g2', 'zK4'), ge('g3', 'zK5'), ge('g4', 'zL4'), ge('g5', 'zM4'), ru('r1', 'zA10')];
const bed = (pieces: PieceSpec[]) =>
  makeEngine({
    board: 'z',
    scenario: { firstSide: 'ge', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 7 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 7 }] },
    modules: ASL,
    startPhase: 'setup',
    pieces,
    counters: { [CZ_DEF_ID]: CZ_DEF },
    terrain: { zM5: { terrain: 'woods' }, zC5: { terrain: 'woods' } },
    seed: 'twins',
  });
const step = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.submit(s, { ...a, side: d.owner, decisionId: d.id } as Action);
};
const legalOf = (engine: Engine, s: GameState, side: string) => JSON.stringify(engine.legalActions(s, side).map(({ decisionId: _d, ...a }) => a));
const PROBES = ['zM5', 'zC5', 'zK3', 'zN6', 'zA1', 'zP8'];

describe('Sniper placement twins (A14.2): the placer cannot tell an enemy hidden unit is there', () => {
  it('a German hidden squad in a woods hex the Russian could choose, or none: same view, legal list and refusals', () => {
    const A = bed(BASE);
    const B = bed([...BASE, ge('h1', 'zM5', { hip: true })]);
    const sa = step(A.engine, A.state, { type: 'test.begin' }).state;
    const sb = step(B.engine, B.state, { type: 'test.begin' }).state;
    expect(A.engine.currentDecision(sa)!.owner).toBe('ru');
    // The placement waits alike (its deadline is the turn's) and shows the Russian and a spectator the same.
    expect([A.engine.currentDecision(sa)!.deadlineClass, B.engine.currentDecision(sb)!.deadlineClass]).toEqual(['turn', 'turn']);
    for (const v of ['ru', null]) expect(seatView(A.engine, sa, v)).toBe(seatView(B.engine, sb, v));
    expect(legalOf(A.engine, sa, 'ru')).toBe(legalOf(B.engine, sb, 'ru'));
    for (const hex of PROBES) {
      const a = { type: 'sniper.place', hex, side: 'ru', decisionId: A.engine.currentDecision(sa)!.id } as Action;
      const b = { ...a, decisionId: B.engine.currentDecision(sb)!.id };
      expect(A.engine.validate(sa, a), hex).toBe(B.engine.validate(sb, b));
    }
    // Placed in the hidden squad's very hex: the same events and view for the Russian.
    const ta = step(A.engine, sa, { type: 'sniper.place', hex: 'zM5' });
    const tb = step(B.engine, sb, { type: 'sniper.place', hex: 'zM5' });
    for (const v of ['ru', null]) {
      expect(seatStream(A.engine, sa, ta.events, v)).toBe(seatStream(B.engine, sb, tb.events, v));
      expect(seatView(A.engine, ta.state, v)).toBe(seatView(B.engine, tb.state, v));
    }
  });

  it('a German "?" over a squad or a Dummy stack: the same for the Russian (each is an enemy "?")', () => {
    const A = bed([...BASE, { id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'zM5' }, ge('c1', 'zM5', { concealed: true })]);
    const B = bed([...BASE, { id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'zM5' }, { id: 'q2', def: CZ_DEF_ID, side: 'ge', hex: 'zM5' }]);
    const sa = step(A.engine, A.state, { type: 'test.begin' }).state;
    const sb = step(B.engine, B.state, { type: 'test.begin' }).state;
    expect(legalOf(A.engine, sa, 'ru')).toBe(legalOf(B.engine, sb, 'ru'));
    for (const hex of PROBES) {
      const a = { type: 'sniper.place', hex, side: 'ru', decisionId: A.engine.currentDecision(sa)!.id } as Action;
      expect(A.engine.validate(sa, a), hex).toBe(B.engine.validate(sb, { ...a, decisionId: B.engine.currentDecision(sb)!.id }));
    }
  });
});

describe('Sniper placement twins (A14.2): the window tells the other seat nothing of the placer\'s own hidden units', () => {
  it('a Russian hidden squad or none: the German and a spectator see the same window and the same placement', () => {
    const A = bed(BASE);
    const B = bed([...BASE, ru('h1', 'zC5', { hip: true })]);
    const sa = step(A.engine, A.state, { type: 'test.begin' }).state;
    const sb = step(B.engine, B.state, { type: 'test.begin' }).state;
    for (const viewer of ['ge', null]) expect(seatView(A.engine, sa, viewer)).toBe(seatView(B.engine, sb, viewer));
    // The Russian places where both twins allow; the German's view of the placement is the same.
    const ta = step(A.engine, sa, { type: 'sniper.place', hex: 'zN6' });
    const tb = step(B.engine, sb, { type: 'sniper.place', hex: 'zN6' });
    for (const viewer of ['ge', null]) {
      expect(seatStream(A.engine, sa, ta.events, viewer)).toBe(seatStream(B.engine, sb, tb.events, viewer));
      expect(seatView(A.engine, ta.state, viewer)).toBe(seatView(B.engine, tb.state, viewer));
    }
    // Then the German's own window, with its legal list, is the same in both.
    expect(legalOf(A.engine, ta.state, 'ge')).toBe(legalOf(B.engine, tb.state, 'ge'));
  });
});

/*
 * The forfeit window and the repositioning (A14.2): the window opens on every effective Sniper dr (public dice), and the
 * hexes the Sniper player may move to are worked out from his own view, so neither tells a seat of a secret of the other.
 * The German squad in K5 fires at the Russian squad in K4 (IFT DR 7, the Russian SAN); the Russian Sniper's dr is a 1.
 */
const SNIPERS: RuleModule = {
  id: 'test.snipers',
  install(r) {
    r.setup({ id: 'test.snipers', run: (ctx) => { ctx.emit(SNIPER_PLACED_EVENT, { side: 'ru', hex: 'zK8', san: 7 }); ctx.emit(SNIPER_PLACED_EVENT, { side: 'ge', hex: 'zGG1', san: 3 }); } });
  },
};
const FIRE_BASE = [ge('g1', 'zK5'), ru('r1', 'zK4')];
const fireBed = (pieces: PieceSpec[]) =>
  makeEngine({
    board: 'z',
    scenario: { firstSide: 'ge', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 7 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3 }] },
    modules: [...ASL, testFire, SNIPERS],
    startPhase: 'PFPh',
    pieces,
    counters: { [CZ_DEF_ID]: CZ_DEF },
    terrain: { zM5: { terrain: 'woods' }, zC5: { terrain: 'woods' } },
    dice: [3, 4, 2, 2, 1, ...Array(40).fill(6)],
  });
const FIRE = { type: 'test.fire', decl: { units: ['g1'], sw: [], target: 'zK4' }, mode: 'prep' };

describe('Sniper forfeit twins (A14.2)', () => {
  it('a German hidden squad in a hex the Russian could move to, or none: the same window, legal hexes and refusals for the Russian', () => {
    const A = fireBed(FIRE_BASE);
    const B = fireBed([...FIRE_BASE, ge('h1', 'zM5', { hip: true })]);
    const wa = step(A.engine, A.state, FIRE);
    const wb = step(B.engine, B.state, FIRE);
    // The window opens on the public dr alike, and waits the fixed window time in both.
    expect(A.engine.currentDecision(wa.state)).toMatchObject({ kind: CZ_WINDOW, owner: 'ru', deadlineClass: 'window' });
    expect(B.engine.currentDecision(wb.state)).toMatchObject({ kind: CZ_WINDOW, owner: 'ru', deadlineClass: 'window' });
    // Online it closes at once under a standing order, and waits under "Ask each time", alike in both: the wait is worked
    // out from the window and the owner's settings, never from what is hidden (A14.2, A12.1 footnote 18).
    for (const prefs of [undefined, { mode: 'auto' }, { mode: 'ask' }, { orders: { [CZ_SIDE_KEY]: { sniperForfeit: true } } }] as (CzPrefs | undefined)[]) {
      const at = czClosesAtOnce(A.engine.currentDecision(wa.state)!, prefs);
      expect(czClosesAtOnce(B.engine.currentDecision(wb.state)!, prefs)).toBe(at);
      expect(at).toBe(prefs?.mode !== 'ask');
    }
    // The German's own view holds his hidden squad; the Russian's and a spectator's are the same.
    for (const viewer of ['ru', null]) {
      expect(seatView(A.engine, wa.state, viewer)).toBe(seatView(B.engine, wb.state, viewer));
      expect(seatStream(A.engine, A.state, wa.events, viewer)).toBe(seatStream(B.engine, B.state, wb.events, viewer));
    }
    const ra = step(A.engine, wa.state, { type: 'cz.window', choice: { yes: true } });
    const rb = step(B.engine, wb.state, { type: 'cz.window', choice: { yes: true } });
    expect(A.engine.currentDecision(ra.state)).toMatchObject({ kind: SNIPER_REPOSITION_DECISION, owner: 'ru' });
    expect(legalOf(A.engine, ra.state, 'ru')).toBe(legalOf(B.engine, rb.state, 'ru'));
    for (const v of ['ru', null]) expect(seatView(A.engine, ra.state, v)).toBe(seatView(B.engine, rb.state, v));
    for (const hex of ['zM5', 'zK8', 'zK3', 'zA1']) {
      const a = { type: 'sniper.reposition', hex, side: 'ru', decisionId: A.engine.currentDecision(ra.state)!.id } as Action;
      expect(A.engine.validate(ra.state, a), hex).toBe(B.engine.validate(rb.state, { ...a, decisionId: B.engine.currentDecision(rb.state)!.id }));
    }
    // Moved into the hidden squad's very hex: the same events and view for the Russian.
    const ma = step(A.engine, ra.state, { type: 'sniper.reposition', hex: 'zM5' });
    const mb = step(B.engine, rb.state, { type: 'sniper.reposition', hex: 'zM5' });
    for (const v of ['ru', null]) {
      expect(seatStream(A.engine, ra.state, ma.events, v)).toBe(seatStream(B.engine, rb.state, mb.events, v));
      expect(seatView(A.engine, ma.state, v)).toBe(seatView(B.engine, mb.state, v));
    }
  });

  it('a Russian hidden squad or none: the German and a spectator see the same window, repositioning and move', () => {
    const A = fireBed(FIRE_BASE);
    const B = fireBed([...FIRE_BASE, ru('h1', 'zC5', { hip: true })]);
    const wa = step(A.engine, A.state, FIRE);
    const wb = step(B.engine, B.state, FIRE);
    const ra = step(A.engine, wa.state, { type: 'cz.window', choice: { yes: true } });
    const rb = step(B.engine, wb.state, { type: 'cz.window', choice: { yes: true } });
    const ma = step(A.engine, ra.state, { type: 'sniper.reposition', hex: 'zK8' });
    const mb = step(B.engine, rb.state, { type: 'sniper.reposition', hex: 'zK8' });
    for (const viewer of ['ge', null]) {
      for (const [x, y] of [[wa, wb], [ra, rb], [ma, mb]] as const) expect(seatView(A.engine, x.state, viewer)).toBe(seatView(B.engine, y.state, viewer));
      expect(seatStream(A.engine, ra.state, ma.events, viewer)).toBe(seatStream(B.engine, rb.state, mb.events, viewer));
    }
  });
});
