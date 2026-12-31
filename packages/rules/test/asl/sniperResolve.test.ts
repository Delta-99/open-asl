import { describe, expect, it } from 'vitest';
import type { Action, Ctx, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import {
  AL_EXT,
  armorLeaderOf,
  CZ_DEF,
  CZ_DEF_ID,
  CZ_WINDOW,
  DR_ORIGINAL,
  SNIPER_ACTIVATED_EVENT,
  SNIPER_ATTACK,
  SNIPER_PLACED_EVENT,
  aslConcealmentModules,
  aslCoreModules,
  locationTargets,
  pendingSnipers,
  piecesModule,
  sniperHex,
  sniperPinned,
  sniperState,
  turnModule,
  type DrOriginalFn,
  type ScenarioDef,
  type SniperAttackFn,
} from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';
import { declineSniperChecks, testFire } from './helpers';

/*
 * The resolution of a Sniper attack (ASLRB A14.3, A14.31, A14.32; A10.62, A10.2, A12.121, A17.11). Board z, open ground.
 * A test action starts an effective Russian Sniper attack (its dr given) from the Russian counter in P5: the dice that
 * follow are the Random Location DR (white 3, coloured 4: three hexes south, to P8), any Random Selection drs, then the
 * dice of the effects (a wound severity dr, a LLMC).
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const SIDES: Partial<ScenarioDef> = {
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 7 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 7 },
  ],
};
const testSniper = (at: Record<string, string>, san: Record<string, number>): RuleModule => ({
  id: 'test.sniper',
  install(r) {
    r.setup({
      id: 'test.snipers',
      run(ctx) {
        for (const [side, hex] of Object.entries(at)) ctx.emit(SNIPER_PLACED_EVENT, { side, hex, san: san[side] ?? 7 });
      },
    });
    // An effective Sniper attack, with (optionally) an attack of the other side already called for before it (A14.1).
    r.action<Action & { sniper: string; dr: number; queued?: string }>({
      type: 'test.sniper',
      decisionKinds: ['phase'],
      resolve(ctx: Ctx, a) {
        if (a.queued) ctx.emit(SNIPER_ACTIVATED_EVENT, { side: a.queued, by: a.sniper, total: 7 });
        ctx.proc<SniperAttackFn>(SNIPER_ATTACK)(ctx, { side: a.sniper, dr: a.dr });
      },
    });
    // An Original MC DR made by `by` (A14.1).
    r.action<Action & { by: string; total: number }>({
      type: 'test.dr',
      decisionKinds: ['phase'],
      resolve(ctx: Ctx, a) {
        ctx.proc<DrOriginalFn>(DR_ORIGINAL)(ctx, { kind: 'MC', by: a.by, total: a.total, label: 'test MC' });
      },
    });
  },
});
interface Bed {
  dice?: number[];
  pieces: PieceSpec[];
  at?: Record<string, string>;
  san?: Record<string, number>;
  hexMarkers?: Record<string, Record<string, unknown>>;
  phase?: string;
}
function bed(o: Bed) {
  return makeEngine({
    board: 'z',
    scenario: SIDES,
    modules: ASL,
    extra: [testFire, testSniper(o.at ?? { ru: 'zP5', ge: 'zGG10' }, o.san ?? {})],
    startPhase: o.phase ?? 'PFPh',
    hexMarkers: o.hexMarkers,
    counters: { [CZ_DEF_ID]: CZ_DEF },
    dice: [...(o.dice ?? [3, 4]), ...Array(60).fill(6)],
    seed: 'sniper-resolve',
    pieces: o.pieces,
  }) as { engine: Engine; state: GameState };
}
const ge = (id: string, hex: string, extra: Partial<PieceSpec> = {}): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex, ...extra });
const ru = (id: string, hex: string, extra: Partial<PieceSpec> = {}): PieceSpec => ({ id, def: 'ru.447', side: 'ru', hex, ...extra });
/** A Russian squad far off with a LOS over the open board: a Good Order enemy LOS to P8 (A12.121), and inspection (A12.16). */
const WATCH = ru('rw', 'zA1');
const of = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const types = (events: GameEvent[]) => events.map((e) => e.type);
// The Sniper Check (A14.4) is declined here: its own tests are in sniperCheck.test.ts.
const snipe = (engine: Engine, state: GameState, dr = 1, queued?: string) => declineSniperChecks(engine, act(engine, state, { type: 'test.sniper', sniper: 'ru', dr, ...(queued ? { queued } : {}) }));
const choose = (engine: Engine, state: GameState, choice: string) => declineSniperChecks(engine, act(engine, state, { type: 'sniper.choose', choice }));
const result = (events: GameEvent[]) => of(events, 'asl.sniper.result');
const tags = (s: GameState, id: string) => s.pieces[id]!.tags;
const gone = (s: GameState, id: string) => !s.pieces[id] || s.pieces[id]!.loc.kind !== 'hex';

describe('A14.3: no modifications; the same dr resolves it', () => {
  it('"resolved by the same 1 or 2 dr that caused it": no IFT attack, no FP, no Residual FP, no Collateral Attack, no DRM', () => {
    const { engine, state } = bed({ pieces: [WATCH, ge('g1', 'zP8')] });
    const t = snipe(engine, state);
    expect(result(t.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP8', target: 'g1', effect: 'broken', unit: 'g1', def: 'ge.467' }]);
    for (const type of ['sk1.fire.attack', 'sk1.residual.placed', 'sk3.collateral']) expect(types(t.events)).not.toContain(type);
    expect(Object.keys(t.state.hexMarkers['zP8'] ?? {}).filter((k) => /residual/i.test(k))).toEqual([]);
  });
});

describe('A14.3 dr 1', () => {
  it('"Eliminates SMC": the leader is eliminated, and his LLMC follows (A10.2)', () => {
    // Random Selection: the 9-1 5, the squad 2. The squad's LLMC: 3 3 (+1 for the 9-1's -1) = 7, passed.
    const { engine, state } = bed({ dice: [3, 4, 5, 2, 3, 3], pieces: [WATCH, { id: 'a1', def: 'ge.L91', side: 'ge', hex: 'zP8' }, ge('g1', 'zP8')] });
    const t = snipe(engine, state);
    expect(result(t.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP8', target: 'a1', effect: 'eliminated', unit: 'a1', def: 'ge.L91' }]);
    expect(gone(t.state, 'a1')).toBe(true);
    expect(of(t.events, 'piece.eliminated')).toEqual([{ id: 'a1', reason: 'Sniper (ASLRB A14.3)' }]);
    const llmc = of(t.events, 'sk1.check').filter((c) => c['unit'] === 'g1');
    expect(llmc).toHaveLength(1);
    expect(llmc[0]).toMatchObject({ reason: 'LLMC' });
    expect(tags(t.state, 'g1')['broken']).toBeUndefined();
  });

  it('a LLMC DR equal to the SAN calls for another Sniper attack, made after this one (A14.1)', () => {
    // The squad's LLMC: 3 4 = 7, the Russian SAN (8 with the +1: failed, broken). Then that attack's Sniper dr, a 5.
    const { engine, state } = bed({ dice: [3, 4, 5, 2, 3, 4, 5], pieces: [WATCH, { id: 'a1', def: 'ge.L91', side: 'ge', hex: 'zP8' }, ge('g1', 'zP8')] });
    const t = snipe(engine, state);
    const ev = types(t.events);
    expect(of(t.events, 'asl.sniper.activated')).toEqual([{ side: 'ru', by: 'ge', total: 7 }]);
    expect(ev.indexOf('asl.sniper.result')).toBeLessThan(ev.indexOf('asl.sniper.activated'));
    expect(of(t.events, 'asl.sniper.dr')).toEqual([{ side: 'ru', dr: 5, effective: false }]);
    expect(ev.indexOf('asl.sniper.dr')).toBeGreaterThan(ev.lastIndexOf('sk1.check'));
    expect(tags(t.state, 'g1')['broken']).toBe(true);
    expect(pendingSnipers(engine.env(t.state))).toEqual([]);
  });

  it('"breaks MMC (or Reduces MMC that does not break)": a squad breaks (DM); a broken squad is Reduced; a broken HS eliminated', () => {
    const a = bed({ pieces: [WATCH, ge('g1', 'zP8')] });
    const ta = snipe(a.engine, a.state);
    expect(tags(ta.state, 'g1')).toMatchObject({ broken: true, dm: true });
    const b = bed({ pieces: [WATCH, ge('g1', 'zP8', { tags: { broken: true } })] });
    const tb = snipe(b.engine, b.state);
    expect(result(tb.events)[0]).toMatchObject({ effect: 'reduced' });
    expect(tb.state.pieces['g1']!.defId).toBe('ge.247');
    const c = bed({ pieces: [WATCH, ge('h1', 'zP8', { def: 'ge.247', tags: { broken: true } })] });
    const tc = snipe(c.engine, c.state);
    expect(result(tc.events)[0]).toMatchObject({ effect: 'eliminated', unit: 'h1' });
    expect(gone(tc.state, 'h1')).toBe(true);
  });

  it('a berserk MMC cannot be broken: Reduced instead (A7.301, A15.42)', () => {
    const { engine, state } = bed({ pieces: [WATCH, ge('g1', 'zP8', { tags: { berserk: true } })] });
    const t = snipe(engine, state);
    expect(result(t.events)[0]).toMatchObject({ effect: 'reduced' });
    expect(t.state.pieces['g1']!.defId).toBe('ge.247');
    expect(tags(t.state, 'g1')['broken']).toBeUndefined();
  });

  it('"Stuns and Recalls CE crew": a CE AFV is STUNned, with Recall (D5.34)', () => {
    const { engine, state } = bed({ pieces: [WATCH, { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'zP8', tags: { ce: true, vca: 0 } }] });
    const t = snipe(engine, state);
    expect(result(t.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP8', target: 'tk', effect: 'STUN', unit: 'tk', def: 'ge.pzivf2' }]);
    expect(tags(t.state, 'tk')).toMatchObject({ stun: 'fresh', stunRecall: true, recall: true });
    expect(tags(t.state, 'tk')['ce']).toBeUndefined();
  });
});

describe('A14.3 dr 2', () => {
  it('"Wounds SMC": a wound with its severity dr (A17.11); a 5 is mortal, and causes a LLMC (A10.2)', () => {
    // Severity dr 2: wounded.
    const a = bed({ dice: [3, 4, 2], pieces: [WATCH, { id: 'a1', def: 'ge.L91', side: 'ge', hex: 'zP8' }] });
    const ta = snipe(a.engine, a.state, 2);
    expect(result(ta.events)).toEqual([{ side: 'ru', dr: 2, loc: 'zP8', target: 'a1', effect: 'wounded', unit: 'a1', def: 'ge.L91' }]);
    expect(tags(ta.state, 'a1')['wounds']).toBe(1);
    // A 9-1 and a squad: Random Selection 5 2; severity dr 5: eliminated; the squad's LLMC 2 2 +1 passes.
    const b = bed({ dice: [3, 4, 5, 2, 5, 2, 2], pieces: [WATCH, { id: 'a1', def: 'ge.L91', side: 'ge', hex: 'zP8' }, ge('g1', 'zP8')] });
    const tb = snipe(b.engine, b.state, 2);
    expect(result(tb.events)[0]).toMatchObject({ effect: 'eliminated', unit: 'a1' });
    expect(of(tb.events, 'sk1.check').filter((c) => c['unit'] === 'g1' && c['reason'] === 'LLMC')).toHaveLength(1);
  });

  it('"pins MMC not immune to Pin results": a squad pinned; a berserk squad is immune', () => {
    const a = bed({ pieces: [WATCH, ge('g1', 'zP8')] });
    const ta = snipe(a.engine, a.state, 2);
    expect(result(ta.events)[0]).toMatchObject({ effect: 'pinned', unit: 'g1' });
    expect(tags(ta.state, 'g1')['pinned']).toBe(true);
    const b = bed({ pieces: [WATCH, ge('g1', 'zP8', { tags: { berserk: true } })] });
    const tb = snipe(b.engine, b.state, 2);
    expect(result(tb.events)[0]).toMatchObject({ effect: 'none', unit: 'g1' });
    expect(tags(tb.state, 'g1')['pinned']).toBeUndefined();
  });

  it('"Stuns CE crew": a Stun; on an AFV already Stunned, a STUN (D5.34)', () => {
    const a = bed({ pieces: [WATCH, { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'zP8', tags: { ce: true, vca: 0 } }] });
    const ta = snipe(a.engine, a.state, 2);
    expect(result(ta.events)[0]).toMatchObject({ effect: 'stun' });
    expect(tags(ta.state, 'tk')).toMatchObject({ stun: 'fresh' });
    expect(tags(ta.state, 'tk')['stunRecall']).toBeUndefined();
    const b = bed({ pieces: [WATCH, { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'zP8', tags: { ce: true, vca: 0, stun: 'plus1' } }] });
    const tb = snipe(b.engine, b.state, 2);
    expect(result(tb.events)[0]).toMatchObject({ effect: 'STUN' });
    expect(tags(tb.state, 'tk')).toMatchObject({ stunRecall: true });
  });

  it('a CE AFV with an Armor Leader is Stunned and he is unaffected; a dr 1 STUN with Recall eliminates him (Q&A to A14.3, D3.4 & D5.34; D5.341)', () => {
    const withAl = (st: GameState): GameState => ({ ...st, ext: { ...st.ext, [AL_EXT]: { records: [{ id: '1:1', side: 'ge', def: 'ge.L91', force: 1, vehicle: 'tk' }] } } });
    const a = bed({ pieces: [WATCH, { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'zP8', tags: { ce: true, vca: 0 } }] });
    const ta = snipe(a.engine, withAl(a.state), 2);
    expect(result(ta.events)[0]).toMatchObject({ effect: 'stun', unit: 'tk' });
    expect(of(ta.events, 'asl.armorLeader.eliminated')).toHaveLength(0);
    expect(armorLeaderOf(a.engine.env(ta.state), 'tk')).toMatchObject({ drm: -1, quasi: false });
    const b = bed({ pieces: [WATCH, { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'zP8', tags: { ce: true, vca: 0 } }] });
    const tb = snipe(b.engine, withAl(b.state), 1);
    expect(result(tb.events)[0]).toMatchObject({ effect: 'STUN' });
    expect(of(tb.events, 'asl.armorLeader.eliminated')).toEqual([expect.objectContaining({ vehicle: 'tk', cause: 'recall' })]);
  });

  it('"Eliminates Dummy stack": a Dummy stack chosen is gone (A14.23), and the result says so', () => {
    const { engine, state } = bed({ dice: [3, 4], pieces: [WATCH, { id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'zP8' }, { id: 'q2', def: CZ_DEF_ID, side: 'ge', hex: 'zP8' }] });
    const t = snipe(engine, state, 2);
    expect(result(t.events)).toEqual([{ side: 'ru', dr: 2, loc: 'zP8', target: 'cz', effect: 'dummy' }]);
    expect(gone(t.state, 'q1')).toBe(true);
  });
});

describe('A10.62: DM on all broken enemy units in the attack Location', () => {
  it('"not just the attacked unit": every broken German in the Location, none elsewhere, no Russian', () => {
    // Random Selection: g1 5, g2 2: g1 is pinned; g2 (broken) becomes DM; g3 (broken, next hex) and the Russian do not.
    const pieces = [WATCH, ge('g1', 'zP8'), ge('g2', 'zP8', { tags: { broken: true } }), ge('g3', 'zP9', { tags: { broken: true } }), ru('r1', 'zA3', { tags: { broken: true } })];
    const { engine, state } = bed({ dice: [3, 4, 5, 2], pieces });
    const t = snipe(engine, state, 2);
    expect(result(t.events)[0]).toMatchObject({ target: 'g1', effect: 'pinned' });
    expect(tags(t.state, 'g2')['dm']).toBe(true);
    expect(tags(t.state, 'g3')['dm']).toBeUndefined();
    expect(tags(t.state, 'r1')['dm']).toBeUndefined();
  });

  it('Q&A [Tactiques #6] to A14.3: a dr 2 vs an already broken MMC makes it DM', () => {
    const { engine, state } = bed({ pieces: [WATCH, ge('g1', 'zP8', { tags: { broken: true } })] });
    const t = snipe(engine, state, 2);
    expect(result(t.events)[0]).toMatchObject({ effect: 'none' });
    expect(tags(t.state, 'g1')).toMatchObject({ broken: true, dm: true });
  });

  it('an attack on a Dummy stack or on the enemy Sniper counter is effective too: broken units in that Location are DM', () => {
    const { engine, state } = bed({ at: { ru: 'zP5', ge: 'zP8' }, pieces: [WATCH, ge('g1', 'zK2')] });
    const t = snipe(engine, state, 2);
    expect(result(t.events)[0]).toMatchObject({ target: 'sniper', effect: 'pinned' });
  });
});

describe('Q&A [K33] to A10.2 & A14.1: the LLMC comes before the other tied targets\' new Sniper dr', () => {
  it('a 9-1 and a squad tie: the 9-1 eliminated, the squad\'s LLMC, then its new Sniper dr', () => {
    // Random Selection 4 4: a tie. The Sniper takes the leader: eliminated. The squad's LLMC 2 2 (+1) passes; its new dr 2.
    const { engine, state } = bed({ dice: [3, 4, 4, 4, 2, 2, 2], pieces: [WATCH, { id: 'a1', def: 'ge.L91', side: 'ge', hex: 'zP8' }, ge('g1', 'zP8')] });
    const t = snipe(engine, state);
    const m = choose(engine, t.state, 'a1');
    const ev = types(m.events);
    expect(ev.indexOf('piece.eliminated')).toBeLessThan(ev.indexOf('sk1.check'));
    expect(ev.indexOf('sk1.check')).toBeLessThan(ev.indexOf('asl.sniper.tieDr'));
    expect(result(m.events).map((r) => [r['target'], r['dr'], r['effect']])).toEqual([
      ['a1', 1, 'eliminated'],
      ['g1', 2, 'pinned'],
    ]);
  });
});

describe('A14.32: Melee', () => {
  it('"without also possibly harming the friendly unit(s)": only the Germans are targets; a leader lost in Melee causes no LLMC (A10.2)', () => {
    const pieces = [WATCH, { id: 'a1', def: 'ge.L91', side: 'ge', hex: 'zP8' }, ge('g1', 'zP8'), ru('r1', 'zP8')];
    // Random Selection: the 9-1 5, the squad 2.
    const { engine, state } = bed({ dice: [3, 4, 5, 2], pieces, hexMarkers: { zP8: { melee: true } } });
    expect(locationTargets(engine.env(state), 'ru', 'zP8')).toEqual(['a1', 'g1']);
    const t = snipe(engine, state);
    expect(result(t.events)[0]).toMatchObject({ target: 'a1', effect: 'eliminated' });
    expect(of(t.events, 'sk1.check')).toEqual([]);
    expect(t.state.pieces['r1']!.tags).toEqual(state.pieces['r1']!.tags);
  });
});

describe('A12.121 Cases A, E, F: "?" loss', () => {
  const cz = (hex: string) => ({ id: 'q1', def: CZ_DEF_ID, side: 'ge', hex });
  it('Case A/E: "is attacked by a Sniper dr" in a Good Order enemy LOS: the unit attacked loses its "?" first, then is pinned', () => {
    const { engine, state } = bed({ pieces: [WATCH, cz('zP8'), ge('c1', 'zP8', { tags: { concealed: true } })] });
    const t = snipe(engine, state, 2);
    expect(of(t.events, 'sk4.concealment.lost')).toEqual([{ units: ['c1'], hex: 'zP8', side: 'ge', reason: 'sniper' }]);
    expect(result(t.events)).toEqual([{ side: 'ru', dr: 2, loc: 'zP8', target: 'cz:1', effect: 'pinned', unit: 'c1', def: 'ge.467' }]);
    expect(tags(t.state, 'c1')).toMatchObject({ pinned: true });
    expect(tags(t.state, 'c1')['concealed']).toBeUndefined();
  });

  it('Q&A [Gen25.6; An95w; An96] to A12.14: only the unit attacked loses its "?", not the rest of its stack', () => {
    // Two concealed squads: Random Selection 5 2 takes the first.
    const { engine, state } = bed({ dice: [3, 4, 5, 2], pieces: [WATCH, cz('zP8'), ge('c1', 'zP8', { tags: { concealed: true } }), ge('c2', 'zP8', { tags: { concealed: true } })] });
    const t = snipe(engine, state, 2);
    expect(result(t.events)[0]).toMatchObject({ target: 'cz:1', unit: 'c1' });
    expect(tags(t.state, 'c1')['concealed']).toBeUndefined();
    expect(tags(t.state, 'c2')['concealed']).toBe(true);
  });

  it('out of every Good Order LOS: a pin leaves the "?" (the result unseen); a break costs it (Case F)', () => {
    const a = bed({ pieces: [ru('rb', 'zA1', { tags: { broken: true } }), cz('zP8'), ge('c1', 'zP8', { tags: { concealed: true } })] });
    const ta = snipe(a.engine, a.state, 2);
    expect(of(ta.events, 'sk4.concealment.lost')).toEqual([]);
    // Its owner alone is told the true result (`own`, redacted for every other viewer).
    expect(result(ta.events)).toEqual([{ side: 'ru', dr: 2, loc: 'zP8', target: 'cz:1', effect: 'unseen', own: { unit: 'c1', def: 'ge.467', effect: 'pinned' } }]);
    expect(tags(ta.state, 'c1')).toMatchObject({ pinned: true, concealed: true });
    const b = bed({ pieces: [ru('rb', 'zA1', { tags: { broken: true } }), cz('zP8'), ge('c1', 'zP8', { tags: { concealed: true } })] });
    const tb = snipe(b.engine, b.state, 1);
    expect(of(tb.events, 'sk4.concealment.lost')).toEqual([{ units: ['c1'], hex: 'zP8', side: 'ge', reason: 'broken' }]);
    expect(result(tb.events)[0]).toMatchObject({ target: 'cz:1', effect: 'broken', unit: 'c1' });
  });

  it('A12.14: a concealed leader Wounded out of every Good Order LOS loses its "?" all the same ("regardless of ... LOS")', () => {
    // dr 2 on a SMC: Casualty Reduction, a wound (A14.3, A17.1); his wound severity dr 2 leaves him alive (A17.11).
    const { engine, state } = bed({ dice: [3, 4, 2], pieces: [ru('rb', 'zA1', { tags: { broken: true } }), cz('zP8'), { id: 'c1', def: 'ge.L91', side: 'ge', hex: 'zP8', tags: { concealed: true } }] });
    const t = snipe(engine, state, 2);
    expect(result(t.events)[0]).toMatchObject({ target: 'cz:1', effect: 'wounded', unit: 'c1' });
    expect(of(t.events, 'sk4.concealment.lost')).toEqual([{ units: ['c1'], hex: 'zP8', side: 'ge', reason: 'wounded' }]);
    expect(tags(t.state, 'c1')['concealed']).toBeUndefined();
  });
});

describe('A14.31: vs the enemy Sniper', () => {
  const both = (o: Partial<Bed> = {}) => bed({ at: { ru: 'zP5', ge: 'zP8' }, pieces: [WATCH, ge('g1', 'zK2')], ...o });

  it('dr 2 pins it: its counter turned to its red-on-white side; a DR equal to its SAN that Player Turn calls for nothing', () => {
    const { engine, state } = both();
    const t = snipe(engine, state, 2);
    expect(of(t.events, 'asl.sniper.pinned')).toEqual([{ side: 'ge', by: 'ru', how: 'attack' }]);
    expect(sniperPinned(engine.env(t.state), 'ge')).toBe(true);
    expect(sniperState(engine.env(t.state))!.sides['ge']).toEqual({ san: 7, hex: 'zP8', pinned: true });
    const r = act(engine, t.state, { type: 'test.dr', by: 'ru', total: 7 });
    expect(of(r.events, 'asl.sniper.pinnedForfeit')).toEqual([{ side: 'ge', by: 'ru', total: 7 }]);
    expect(of(r.events, 'asl.sniper.activated')).toEqual([]);
    expect(of(r.events, 'asl.sniper.dr')).toEqual([]);
  });

  it('Q&A [Kiri Naiman] to A14.1: an attack called for before the pin is still made, but with no repositioning (A14.31)', () => {
    // The German attack was called for first; the Russian pins the German Sniper; the German Sniper dr 1 then attacks from
    // where its counter is, with no forfeit window: its Random Location DR 1 3 (one hex, south-east) finds the Russian in Q9.
    const { engine, state } = both({ dice: [3, 4, 1, 1, 3], pieces: [WATCH, ge('g1', 'zK2'), ru('r1', 'zQ9')] });
    const t = snipe(engine, state, 2, 'ge');
    expect(of(t.events, 'asl.sniper.pinned')).toEqual([{ side: 'ge', by: 'ru', how: 'attack' }]);
    expect(of(t.events, 'asl.sniper.dr')).toEqual([{ side: 'ge', dr: 1, effective: true }]);
    expect(engine.currentDecision(t.state)?.kind).not.toBe(CZ_WINDOW);
    expect(of(t.events, 'asl.sniper.forfeit')).toEqual([]);
    expect(of(t.events, 'asl.sniper.located').filter((l) => l['side'] === 'ge')).toMatchObject([{ from: 'zP8' }]);
    expect(result(t.events).map((r) => [r['side'], r['target'], r['effect']])).toEqual([
      ['ru', 'sniper', 'pinned'],
      ['ge', 'r1', 'broken'],
    ]);
  });

  it('dr 1 eliminates it: that side\'s SAN goes down by one (A14.4), the counter stays', () => {
    const { engine, state } = both();
    const t = snipe(engine, state, 1);
    expect(of(t.events, 'asl.sniper.eliminated')).toEqual([{ side: 'ge', by: 'ru', how: 'attack', san: 6 }]);
    expect(sniperState(engine.env(t.state))!.sides['ge']).toEqual({ san: 6, hex: 'zP8' });
    // The German Sniper now answers a 6, no longer a 7.
    expect(of(act(engine, t.state, { type: 'test.dr', by: 'ru', total: 7 }).events, 'asl.sniper.activated')).toEqual([]);
    expect(of(act(engine, t.state, { type: 'test.dr', by: 'ru', total: 6 }).events, 'asl.sniper.activated')).toEqual([{ side: 'ge', by: 'ru', total: 6 }]);
  });

  it('a SAN reduced to 1 removes the counter: no further Sniper attacks (A14.1, A14.4)', () => {
    const { engine, state } = both({ san: { ge: 2 } });
    const t = snipe(engine, state, 1);
    expect(sniperState(engine.env(t.state))!.sides['ge']).toEqual({ san: 1, hex: null });
    expect(sniperHex(engine.env(t.state), 'ge')).toBeNull();
    expect(of(act(engine, t.state, { type: 'test.dr', by: 'ru', total: 1 }).events, 'asl.sniper.activated')).toEqual([]);
    expect(of(act(engine, t.state, { type: 'test.dr', by: 'ru', total: 2 }).events, 'asl.sniper.activated')).toEqual([]);
  });

  it('A14.1 "no (further) Sniper attacks": an attack of its own called for in the same action, before the SAN fell to 1, is not made', () => {
    // German SAN 2, its attack called for first. The Russian dr 1 eliminates the German Sniper (SAN 1, removed). The German
    // attack reaches the head of the queue with no counter: dropped, with no Sniper dr.
    const { engine, state } = both({ san: { ge: 2 }, dice: [3, 4, 1, 1, 3], pieces: [WATCH, ge('g1', 'zK2'), ru('r1', 'zQ9')] });
    const t = snipe(engine, state, 1, 'ge');
    expect(of(t.events, 'asl.sniper.eliminated')).toEqual([{ side: 'ge', by: 'ru', how: 'attack', san: 1 }]);
    expect(of(t.events, 'asl.sniper.dropped')).toEqual([{ side: 'ge', by: 'ru', total: 7 }]);
    expect(of(t.events, 'asl.sniper.dr')).toEqual([]);
    expect(result(t.events).map((r) => r['side'])).toEqual(['ru']);
    expect(t.state.pieces['r1']!.tags).toEqual(state.pieces['r1']!.tags);
    expect(pendingSnipers(engine.env(t.state))).toEqual([]);
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: 'phase', owner: 'ge' });
    expect(sniperState(engine.env(t.state))!.sides['ge']).toEqual({ san: 1, hex: null });
  });
});

describe('the moving stack (A10.1, A7.8, A8.14)', () => {
  /** `units` move from P7 into P8 (the Sniper's target hex); r1 in P10 may fire on them, and passes. */
  function moving(units: string[], dice: number[]) {
    const { engine, state } = bed({ phase: 'MPh', dice, pieces: [WATCH, ge('g1', 'zP7'), ge('g2', 'zP7'), ru('r1', 'zP10')] });
    let s = act(engine, state, { type: 'move.start', units }).state;
    s = act(engine, s, { type: 'move.step', to: 'zP8' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    s = act(engine, s, { type: 'defPass' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'phase', owner: 'ge' });
    return { engine, s };
  }

  it('a mover broken by a Sniper attack moves no further: the rest of the stack goes on without it', () => {
    // Random Selection: g1 6, g2 1.
    const { engine, s: s0 } = moving(['g1', 'g2'], [3, 4, 6, 1]);
    let s = snipe(engine, s0).state;
    expect(tags(s, 'g1')['broken']).toBe(true);
    expect((s.ext['sk1.move'] as { units: string[] }).units).toEqual(['g2']);
    s = act(engine, s, { type: 'move.step', to: 'zP9' }).state;
    expect([s.pieces['g1']!.loc, s.pieces['g2']!.loc]).toMatchObject([{ hex: 'zP8' }, { hex: 'zP9' }]);
  });

  it('a lone mover broken by a Sniper attack is halted where it stands: the DEFENDER has his First Fire there, then its move is over', () => {
    const { engine, s: s0 } = moving(['g1'], [3, 4]);
    let s = snipe(engine, s0).state;
    expect(tags(s, 'g1')['broken']).toBe(true);
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ru', data: { hex: 'zP8', units: ['g1'] } });
    s = act(engine, s, { type: 'defPass' }).state;
    expect(s.ext['sk1.move']).toBeUndefined();
    expect(tags(s, 'g1')['moved']).toBe(true);
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'phase', owner: 'ge' });
    expect(engine.validate(s, { type: 'move.start', units: ['g2'], side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action)).toBeNull();
  });
});

describe('across turns (A14.31, A10.62)', () => {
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

  it('the German Sniper pinned and a German squad pinned in the German PFPh: in the Russian Player Turn both are back, and the Sniper attacks on a 7', () => {
    // The Russian attack (dr 2) takes the German Sniper by its pick over the squad; a second (dr 2) pins the squad.
    const { engine, state } = bed({ at: { ru: 'zP5', ge: 'zP8' }, dice: [3, 4, 3, 4], pieces: [WATCH, ge('g1', 'zP8'), ru('r1', 'zK8')] });
    let s = choose(engine, snipe(engine, state, 2).state, 'sniper').state;
    expect(sniperPinned(engine.env(s), 'ge')).toBe(true);
    s = act(engine, s, { type: 'test.sniper', sniper: 'ru', dr: 2 }).state;
    s = choose(engine, s, 'random').state;
    expect(tags(s, 'g1')['pinned']).toBe(true);
    // Still the German Player Turn: a Russian DR of 7 calls for nothing.
    expect(of(act(engine, s, { type: 'test.dr', by: 'ru', total: 7 }).events, 'asl.sniper.pinnedForfeit')).toHaveLength(1);
    s = until(engine, s, 'PFPh', 'ru');
    expect(sniperPinned(engine.env(s), 'ge')).toBe(false);
    expect(sniperState(engine.env(s))!.sides['ge']).toEqual({ san: 7, hex: 'zP8' });
    expect(tags(s, 'g1')['pinned']).toBeUndefined();
    expect(pendingSnipers(engine.env(s))).toEqual([]);
    // The German Sniper answers a Russian 7 again; the German squad fires in its DFPh.
    expect(of(act(engine, s, { type: 'test.dr', by: 'ru', total: 7 }).events, 'asl.sniper.activated')).toEqual([{ side: 'ge', by: 'ru', total: 7 }]);
    s = until(engine, s, 'MPh', 'ru');
    s = act(engine, s, { type: 'move.start', units: ['r1'] }).state;
    const step = act(engine, s, { type: 'move.step', to: 'zK9' });
    expect(engine.legalActions(step.state, 'ge').some((a) => a.type === 'defFire')).toBe(true);
  });

  it('a squad broken by a Sniper in the German PFPh is DM through its RtPh, and nothing of the attack is left in the Russian Player Turn', () => {
    const { engine, state } = bed({ pieces: [WATCH, ge('g1', 'zP8'), ru('r1', 'zP10')] });
    let s = snipe(engine, state, 1).state;
    expect(tags(s, 'g1')).toMatchObject({ broken: true, dm: true });
    s = until(engine, s, 'RtPh', 'ge');
    expect(tags(s, 'g1')).toMatchObject({ broken: true, dm: true });
    s = until(engine, s, 'RPh', 'ru');
    expect(pendingSnipers(engine.env(s))).toEqual([]);
    expect(sniperState(engine.env(s))!.current).toBeUndefined();
    expect(sniperState(engine.env(s))!.sides['ru']).toEqual({ san: 7, hex: 'zP8' });
  });
});
