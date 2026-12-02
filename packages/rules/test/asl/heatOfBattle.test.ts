import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, hobDrm, hobExempt, piecesModule, turnModule, type CounterDef, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, type PieceSpec } from '../fixtures';

/* Heat of Battle (ASLRB A15.1, A15.3): the DR after an Original 2, its DRM, and Battle Hardening. */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const RU_GE: Partial<ScenarioDef> = { ...GE_RU, firstSide: 'ru' };

/** The Battle Hardening exchange of the fixture counters a test uses (A15.3; the content set carries the real table). */
const BH: Record<string, CounterDef> = {
  'ru.426': { ...COUNTERS['ru.426']!, battleHardening: 'ru.527' } as CounterDef,
  'ru.447': { ...COUNTERS['ru.447']!, battleHardening: 'ru.458' } as CounterDef,
  'ru.527': { ...COUNTERS['ru.527']!, battleHardening: 'ru.628' } as CounterDef,
  'ru.628': { id: 'ru.628', nationality: 'ru', kind: 'squad', quality: 'E', fp: 6, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: true, elrExempt: false, battleHardening: 'fanatic' },
  'ru.458': { ...COUNTERS['ru.458']!, battleHardening: 'fanatic' } as CounterDef,
  'ru.L81': { ...COUNTERS['ru.L81']!, battleHardening: 'ru.L91' } as CounterDef,
  'ru.L91': { ...COUNTERS['ru.L91']!, battleHardening: 'ru.L92' } as CounterDef,
  'ru.L92': { ...COUNTERS['ru.L92']!, battleHardening: 'ru.L102' } as CounterDef,
  'ru.L102': { id: 'ru.L102', nationality: 'ru', kind: 'leader', morale: 10, brokenMorale: 10, leadership: -2, selfRally: true, battleHardening: 'ru.L103' },
  'ru.L103': { id: 'ru.L103', nationality: 'ru', kind: 'leader', morale: 10, brokenMorale: 10, leadership: -3, selfRally: true, battleHardening: 'fanatic', elrReplacement: 'ru.L102' },
  'ru.228c': { id: 'ru.228c', nationality: 'ru', kind: 'crew', quality: 'E', fp: 2, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: true },
  'br.458': { ...COUNTERS['br.458']!, battleHardening: 'fanatic' } as CounterDef,
  'it.346': { id: 'it.346', nationality: 'it', kind: 'squad', quality: '1', fp: 3, range: 4, morale: 6, brokenMorale: 6, selfRally: false, assaultFire: false, elrExempt: false, battleHardening: 'it.447' },
  'ru.hero': { id: 'ru.hero', nationality: 'ru', kind: 'leader', morale: 9, brokenMorale: 9, leadership: 0, selfRally: true, hero: { fp: 1, range: 4 } },
  'ge.hero': { id: 'ge.hero', nationality: 'ge', kind: 'leader', morale: 9, brokenMorale: 9, leadership: 0, selfRally: true, hero: { fp: 1, range: 4 } },
};

export const game = (pieces: PieceSpec[], opts: { dice?: number[]; startPhase?: string; scenario?: Partial<ScenarioDef>; modules?: RuleModule[] } = {}) =>
  makeEngine({ board: 'u', scenario: opts.scenario ?? GE_RU, modules: opts.modules ?? ASL, startPhase: opts.startPhase ?? 'PFPh', pieces, counters: BH, ...(opts.dice ? { dice: opts.dice } : {}) });

/** A German 4-6-7 in uJ6 fires at uJ4 (4 FP, two hexes): an attack DR of 3 is a 2MC, 5 a NMC, 6 a PTC (fixture IFT). */
const fireAt = (engine: Engine, s: GameState, units = ['g']) => act(engine, s, { type: 'fire', decl: { units, sw: [], target: 'uJ4' } });
const hobOf = (t: { events: { type: string; payload: unknown }[] }) => t.events.filter((e) => e.type === 'asl.hob').map((e) => e.payload as { unit: string; dr: number; drm: number; final: number; results: string[] });
const answer = (engine: Engine, s: GameState, accept: boolean) => act(engine, s, { type: 'hob.harden', accept, side: engine.currentDecision(s)!.owner });
/** Answers every Battle Hardening question (A15.3) the transition left, accepting unless told otherwise. */
const settle = (engine: Engine, t: ReturnType<typeof act>, accept = true) => {
  while (engine.currentDecision(t.state)?.kind === 'asl.hobHarden') t = answer(engine, t.state, accept);
  return t;
};

describe('A15.1: the Heat of Battle DR', () => {
  it('follows an Original 2 on a NMC, after the MC; not on a PTC; never in the Starter Kit', () => {
    const pieces: PieceSpec[] = [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uJ4' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uJ6' }];
    // NMC (attack DR 5); the MC on 1+1; the HoB DR 1+3 +2 Russian = 6: a hero and Battle Hardening.
    const { engine, state } = game(pieces, { dice: [2, 3, 1, 1, 1, 3] });
    const t = settle(engine, fireAt(engine, state));
    const mc = t.events.findIndex((e) => e.type === 'sk1.check');
    const hob = t.events.findIndex((e) => e.type === 'asl.hob');
    expect(mc).toBeGreaterThan(-1);
    expect(hob).toBeGreaterThan(mc);
    expect(hobOf(t)[0]).toMatchObject({ unit: 'r', dr: 4, drm: 2, final: 6, results: ['hero', 'harden'] });
    // A PTC (attack DR 6) on 1+1: no Heat of Battle.
    const ptc = game(pieces, { dice: [3, 3, 1, 1] });
    expect(hobOf(fireAt(ptc.engine, ptc.state))).toEqual([]);
    const sk = game(pieces, { dice: [2, 3, 1, 1], modules: SK });
    expect(hobOf(fireAt(sk.engine, sk.state))).toEqual([]);
  });

  it('its DRM: British elite -2, a broken Russian Conscript +4, a German leader -1, a Green squad with an unbroken leader 0', () => {
    const { engine, state } = game([
      { id: 'b', def: 'br.458', side: 'ru', hex: 'uB2' },
      { id: 'c', def: 'ru.426', side: 'ru', hex: 'uB4', tags: { broken: true } },
      { id: 'l', def: 'ge.L80', side: 'ge', hex: 'uG2' },
      { id: 'gr', def: 'ge.436', side: 'ge', hex: 'uG2' },
      { id: 'gr2', def: 'ge.436', side: 'ge', hex: 'uG6' },
    ]);
    const env = engine.env(state);
    const drm = (id: string) => hobDrm(env, state.pieces[id]!, false).value;
    expect(drm('b')).toBe(-2);
    expect(drm('c')).toBe(4);
    expect(drm('l')).toBe(-1);
    expect(drm('gr')).toBe(0);
    // Without a leader the Green squad is Inexperienced (A19.3): +1.
    expect(drm('gr2')).toBe(1);
  });

  it('crews and Unarmed units roll none (A15.1)', () => {
    const { engine, state } = game([{ id: 'c', def: 'ru.228c', side: 'ru', hex: 'uB2' }, { id: 'u', def: 'x.unarmed', side: 'ru', hex: 'uB4' }]);
    const env = engine.env(state);
    expect(hobExempt(env, state.pieces['c']!)).toMatch(/crew/);
    expect(hobExempt(env, state.pieces['u']!)).toMatch(/Unarmed/);
  });

  it('a broken unit eliminated by the MC it failed on its Original 2 rolls none (Q&A to A10.3 & A15.)', () => {
    // A broken Russian 2-2-6 HS (broken Morale 6) on a 2MC... made to fail: its broken Morale 3 here.
    const weak = { ...COUNTERS['ru.226']!, brokenMorale: 3 } as CounterDef;
    const { engine, state } = makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, startPhase: 'PFPh', counters: { ...BH, 'ru.226': weak }, dice: [1, 2, 1, 1], pieces: [{ id: 'h', def: 'ru.226', side: 'ru', hex: 'uJ4', tags: { broken: true } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uJ6' }] });
    const t = fireAt(engine, state);
    expect(t.state.pieces['h']!.loc.kind).toBe('eliminated');
    expect(hobOf(t)).toEqual([]);
  });

  it('follows a leader\'s Rally DR of 2, not a Self-Rally\'s', () => {
    // The Russian RPh: the Wind Change DR (3+4); the 8-1 rallies the 4-4-7 on 1+1; HoB DR 3+4 +2 = 9: berserk, but no
    // Known enemy in LOS (none on the map): Battle Hardening instead (A15.44), accepted.
    const { engine, state } = game([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uB2', tags: { broken: true } }, { id: 'l', def: 'ru.L81', side: 'ru', hex: 'uB2' }], { scenario: RU_GE, startPhase: 'RPh', dice: [3, 4, 1, 1, 3, 4] });
    let t = act(engine, state, { type: 'rally.rally', unit: 'r', leader: 'l' });
    expect(engine.currentDecision(t.state)!.kind).toBe('asl.hobHarden');
    t = answer(engine, t.state, true);
    expect(hobOf(t)[0]).toMatchObject({ unit: 'r', final: 10, results: ['harden'] });
    expect(t.state.pieces['r']).toMatchObject({ defId: 'ru.458' });
    expect(t.state.pieces['r']!.tags['broken']).toBeUndefined();
    const self = game([{ id: 'r', def: 'ru.458', side: 'ru', hex: 'uB2', tags: { broken: true } }], { scenario: RU_GE, startPhase: 'RPh', dice: [3, 4, 1, 1, 6] });
    expect(hobOf(act(self.engine, self.state, { type: 'rally.selfRally', unit: 'r' }))).toEqual([]);
  });
});

describe('A15.3: Battle Hardening', () => {
  const nmc = (def: string, hob: [number, number], tags: Record<string, true> = {}) => {
    // NMC (attack DR 5) at the unit in uJ4; its MC on 1+1; then the Heat of Battle DR.
    const { engine, state } = game([{ id: 'r', def, side: 'ru', hex: 'uJ4', tags }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uJ6' }], { dice: [2, 3, 1, 1, ...hob] });
    return { engine, t: fireAt(engine, state) };
  };

  it('is the owner\'s question as the result comes; the attack waits; accepted, an elite squad becomes Fanatic', () => {
    // A Russian 4-5-8: -1 elite +2 Russian; 3+3 +1 = 7.
    const { engine, t } = nmc('ru.458', [3, 3]);
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: 'asl.hobHarden', owner: 'ru', data: { unit: 'r', from: 'ru.458', to: 'fanatic' } });
    expect(engine.legalActions(t.state, 'ru').map((a) => (a as { accept?: boolean }).accept)).toEqual([true, false]);
    const done = answer(engine, t.state, true);
    expect(done.state.pieces['r']).toMatchObject({ defId: 'ru.458', tags: { fanatic: true } });
    expect(done.events.find((e) => e.type === 'asl.hob.hardened')!.payload).toMatchObject({ unit: 'r', to: 'fanatic', accepted: true });
  });

  it('can be refused: nothing changes', () => {
    const { engine, t } = nmc('ru.458', [3, 3]);
    const done = answer(engine, t.state, false);
    expect(done.state.pieces['r']!.tags['fanatic']).toBeUndefined();
    expect(done.events.find((e) => e.type === 'asl.hob.hardened')!.payload).toMatchObject({ accepted: false });
  });

  it('the timeout accepts', () => {
    // A Russian 4-4-7: +2; 2+4 +2 = 8.
    const { engine, t } = nmc('ru.447', [2, 4]);
    const done = engine.timeout(t.state)!;
    expect(done.state.pieces['r']!.defId).toBe('ru.458');
  });

  it('leaders go a grade up: a 10-2 to a 10-3, a 10-3 Fanatic', () => {
    // -1 elite (SMC) +2 Russian: 3+3 +1 = 7.
    const a = nmc('ru.L102', [3, 3]);
    expect(answer(a.engine, a.t.state, true).state.pieces['r']!.defId).toBe('ru.L103');
    const b = nmc('ru.L103', [3, 3]);
    expect(answer(b.engine, b.t.state, true).state.pieces['r']).toMatchObject({ defId: 'ru.L103', tags: { fanatic: true } });
  });

  it('a broken unit is exchanged for an unbroken, unpinned one: its DM and Disruption gone (A15.3)', () => {
    // Broken: +1 more; 1+3 +3 = 7.
    const g = game([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uJ4', tags: { broken: true, dm: true, disrupted: true } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uJ6' }], { dice: [2, 3, 1, 1, 1, 3] });
    const done = answer(g.engine, fireAt(g.engine, g.state).state, true);
    expect(done.state.pieces['r']!.defId).toBe('ru.458');
    for (const k of ['broken', 'dm', 'disrupted', 'pinned']) expect(done.state.pieces['r']!.tags[k], k).toBeUndefined();
  });

  it('a leader Battle Hardened mid-attack lends his new DRM to the units checking after him (Q&A to A15.1 & A15.41)', () => {
    // 2MC (attack DR 3) at a Russian 9-1 and 4-4-7. The 9-1 passes on 1+1; HoB 3+3 +1 = 7: Battle Hardening to a 9-2.
    // The 4-4-7 then checks on 3+3 +2: with the 9-2's -2, 6 (passed); refused, the 9-1's -1, 7 (pinned).
    const run = (accept: boolean) => {
      const { engine, state } = game([{ id: 'l', def: 'ru.L91', side: 'ru', hex: 'uJ4' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uJ4' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uJ6' }], { dice: [1, 2, 1, 1, 3, 3, 3, 3] });
      const done = answer(engine, fireAt(engine, state).state, accept);
      return done.events.filter((e) => e.type === 'sk1.check').map((e) => e.payload as { unit: string; outcome: string; final: number }).find((c) => c.unit === 'r')!;
    };
    expect(run(true)).toMatchObject({ outcome: 'passed', final: 6 });
    expect(run(false)).toMatchObject({ outcome: 'pinned', final: 7 });
  });
});

describe('A15.2, A15.21: heroes and heroic leaders', () => {
  const hit = (pieces: PieceSpec[], dice: number[]) => {
    const { engine, state } = game([...pieces, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uJ6' }], { dice });
    return { engine, t: settle(engine, fireAt(engine, state)) };
  };
  const created = (t: ReturnType<typeof act>) => (t.events.find((e) => e.type === 'asl.hob.hero')?.payload as { hero: string | null } | undefined)?.hero;

  it('a MMC on a Final 5 creates a hero and Battle Hardens; the hero shares its CX and fire marker, not its pin', () => {
    // NMC; MC 1+1; HoB 1+2 +2 Russian = 5.
    const { t } = hit([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uJ4', tags: { cx: true, fire: 'first', pinned: true } }], [2, 3, 1, 1, 1, 2]);
    const h = created(t)!;
    expect(t.state.pieces[h]).toMatchObject({ defId: 'ru.hero', side: 'ru', loc: { kind: 'hex', hex: 'uJ4' }, tags: { cx: true, fire: 'first' } });
    expect(t.state.pieces[h]!.tags['pinned']).toBeUndefined();
    expect(t.state.pieces['r']!.defId).toBe('ru.458');
  });

  it('a hero from a Fanatic MMC is Fanatic; not when the same DR\'s Battle Hardening makes the MMC Fanatic (Q&A to A15.21 & A18.2)', () => {
    // A 4-5-8: -1 elite +2: 2+2 +1 = 5.
    const a = hit([{ id: 'r', def: 'ru.458', side: 'ru', hex: 'uJ4' }], [2, 3, 1, 1, 2, 2]);
    expect(a.t.state.pieces['r']!.tags['fanatic']).toBe(true);
    expect(a.t.state.pieces[created(a.t)!]!.tags['fanatic']).toBeUndefined();
    const b = hit([{ id: 'r', def: 'ru.458', side: 'ru', hex: 'uJ4', tags: { fanatic: true } }], [2, 3, 1, 1, 2, 2]);
    expect(b.t.state.pieces[created(b.t)!]!.tags['fanatic']).toBe(true);
  });

  it('a leader becomes heroic: rallied, his leadership kept, Morale at least 9; a 10-2 heroic has 10, 9 wounded', () => {
    // A broken 8-1: -1 elite +2 +1 broken = +2; NMC; MC 1+1; HoB 1+2 +2 = 5 (heroic; Battle Hardening refused below).
    const { engine, state } = game([{ id: 'l', def: 'ru.L81', side: 'ru', hex: 'uJ4', tags: { broken: true, dm: true } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uJ6' }], { dice: [2, 3, 1, 1, 1, 2] });
    const t = settle(engine, fireAt(engine, state), false);
    expect(t.state.pieces['l']).toMatchObject({ defId: 'ru.L81', tags: { heroic: true } });
    expect(t.state.pieces['l']!.tags['broken']).toBeUndefined();
    const env = engine.env(t.state);
    expect(env.query('unit.morale', { unit: 'l' }, 0)).toBe(9);
    expect(env.query('unit.leadership', { unit: 'l' }, -1)).toBe(-1);
    const big = game([{ id: 'l', def: 'ru.L102', side: 'ru', hex: 'uB2', tags: { heroic: true } }, { id: 'w', def: 'ru.L102', side: 'ru', hex: 'uB4', tags: { heroic: true, wounds: 1 } }]);
    expect(big.engine.env(big.state).query('unit.morale', { unit: 'l' }, 0)).toBe(10);
    expect(big.engine.env(big.state).query('unit.morale', { unit: 'w' }, 0)).toBe(9);
  });

  it('a hero failing a MC is wounded (1-3-8), failing again eliminated; never broken, never pinned by a PTC', () => {
    // NMC; MC 5+5 = 10 > 9: wounded on a Wound Severity dr of 1.
    const a = hit([{ id: 'h', def: 'ru.hero', side: 'ru', hex: 'uJ4' }], [2, 3, 5, 5, 1]);
    expect(a.t.state.pieces['h']!.tags).toMatchObject({ wounds: 1 });
    expect(a.t.state.pieces['h']!.tags['broken']).toBeUndefined();
    expect(a.engine.env(a.t.state).query('unit.morale', { unit: 'h' }, 0)).toBe(8);
    // Wounded: 5+4 = 9 > 8, eliminated.
    const b = hit([{ id: 'h', def: 'ru.hero', side: 'ru', hex: 'uJ4', tags: { wounds: 1 } }], [2, 3, 5, 4]);
    expect(b.t.state.pieces['h']!.loc.kind).toBe('eliminated');
    // A PTC (attack DR 6) failed on 6+5: no pin.
    const c = hit([{ id: 'h', def: 'ru.hero', side: 'ru', hex: 'uJ4' }], [3, 3, 6, 5]);
    expect(c.t.state.pieces['h']!.tags['pinned']).toBeUndefined();
  });

  it('his loss causes no Leader Loss check; a heroic leader\'s does; he is worth no CVP (A15.21, A26.211)', () => {
    const { engine, state } = game([{ id: 'h', def: 'ru.hero', side: 'ru', hex: 'uB2' }, { id: 'l', def: 'ru.L81', side: 'ru', hex: 'uB2', tags: { heroic: true } }]);
    const env = engine.env(state);
    expect(env.query('leaderLoss.only', { unit: 'h' }, null)).toEqual([]);
    expect(env.query('leaderLoss.only', { unit: 'l' }, null)).toBeNull();
    expect(env.query('vp.casualty', { unit: 'h' }, 1)).toBe(0);
  });

  it('fires his 1 FP; any FG he is part of takes -1, not contingent on his Location; he directs nothing (A15.24, Q&A to A7.531 & A15.24)', () => {
    // The German hero in uJ7 and 4-6-7 in uJ6 fire at uJ4 (5 FP, the 4 column).
    const { engine, state } = game([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uJ4' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uJ6' }, { id: 'h', def: 'ge.hero', side: 'ge', hex: 'uJ7' }, { id: 'h2', def: 'ge.hero', side: 'ge', hex: 'uJ6' }, { id: 'l', def: 'ge.L81', side: 'ge', hex: 'uJ6' }], { dice: [6, 6] });
    const t = act(engine, state, { type: 'fire', decl: { units: ['g', 'h'], sw: [], target: 'uJ4' } });
    const at = t.events.find((e) => e.type === 'sk1.fire.attack')!.payload as { drm: number; explain: { label?: string }[]; fp: number };
    expect(at.explain.map((x) => x.label)).toContain('-1 heroic');
    expect(engine.validate(state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uJ4', directors: ['h2'] }, side: 'ge', decisionId: engine.currentDecision(state)!.id } as never)).toMatch(/not a leader/);
    // The 8-1 with the squad cannot direct a FG that includes the hero ADJACENT (no leader in his Location).
    expect(engine.validate(state, { type: 'fire', decl: { units: ['g', 'h'], sw: [], target: 'uJ4', directors: ['l'] }, side: 'ge', decisionId: engine.currentDecision(state)!.id } as never)).not.toBeNull();
  });
});

describe('A15.5: Heat of Battle Surrender', () => {
  /** The German 4-6-7 fires at uJ4 from `from`; NMC; the MC on 1+1; then the HoB DR. */
  const hob = (target: PieceSpec[], from: string, dice: number[], scenario?: Partial<ScenarioDef>) => {
    const { engine, state } = game([...target, { id: 'g', def: 'ge.467', side: 'ge', hex: from }], { dice, ...(scenario ? { scenario } : {}) });
    return { engine, t: settle(engine, fireAt(engine, state)) };
  };

  it('>= 12 ADJACENT to a Good Order enemy: broken, Disrupted, and the captor is asked (accept or refuse)', () => {
    // From uJ5 (ADJACENT, 8 FP: the 8 column) an attack DR of 8 (not doubles: no Cowering) is a NMC; MC 1+1; HoB 5+5 +2 = 12.
    const { engine, t } = hob([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uJ4' }], 'uJ5', [3, 5, 1, 1, 5, 5]);
    expect(t.state.pieces['r']!.tags).toMatchObject({ broken: true, disrupted: true, dm: true });
    const d = engine.currentDecision(t.state)!;
    expect(d).toMatchObject({ kind: 'asl.surrender', owner: 'ge', data: { why: 'heatOfBattle', units: ['r'] } });
    const legal = engine.legalActions(t.state, 'ge').map((a) => a.type);
    expect(legal).toContain('surrender.accept');
    expect(legal).toContain('surrender.refuse');
  });

  it('no enemy ADJACENT: only broken and Disrupted, under DM (Q&A to A10.62, A15. & E1.54)', () => {
    const { engine, t } = hob([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uJ4' }], 'uJ6', [2, 3, 1, 1, 5, 5]);
    expect(t.state.pieces['r']!.tags).toMatchObject({ broken: true, disrupted: true, dm: true });
    expect(engine.currentDecision(t.state)!.kind).not.toBe('asl.surrender');
  });

  it('a Fanatic unit goes berserk instead (A15.5 "Treat as Berserk")', () => {
    // A Fanatic 4-5-8: -1 elite +2: 6+6 +1 = 13.
    const { t } = hob([{ id: 'r', def: 'ru.458', side: 'ru', hex: 'uJ4', tags: { fanatic: true } }], 'uJ6', [2, 3, 1, 1, 6, 6]);
    expect(t.state.pieces['r']!.tags).toMatchObject({ berserk: true });
    expect(t.state.pieces['r']!.tags['disrupted']).toBeUndefined();
    expect(hobOf(t)[0]).toMatchObject({ results: ['berserk'] });
  });

  it('a non-elite Italian surrenders on a Final 10 (A15.4); a 9-1 leader is Disrupted (A19.12)', () => {
    const it = hob([{ id: 'i', def: 'it.346', side: 'ru', hex: 'uJ4' }], 'uJ6', [2, 3, 1, 1, 3, 4]);
    expect(hobOf(it.t)[0]).toMatchObject({ final: 10, results: ['surrender'] });
    expect(it.t.state.pieces['i']!.tags).toMatchObject({ disrupted: true });
    // A 9-1: -1 +2: 6+6 +1 = 13.
    const l = hob([{ id: 'l', def: 'ru.L91', side: 'ru', hex: 'uJ4' }], 'uJ6', [2, 3, 1, 1, 6, 6]);
    expect(l.t.state.pieces['l']!.tags).toMatchObject({ broken: true, disrupted: true });
  });
});

describe('A15.4, A15.41, A15.42: berserk', () => {
  const B = (tags: Record<string, unknown> = {}) => ({ berserk: true, ...tags });
  it('Morale 10, never lowered; not Good Order; no leadership received; no ELR, PAATC or Leader Loss check', () => {
    const { engine, state } = game([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uB2', tags: B({ wounds: 1 }) }, { id: 'l', def: 'ru.L91', side: 'ru', hex: 'uB2' }]);
    const env = engine.env(state);
    expect(env.query('unit.morale', { unit: 'r' }, 0)).toBe(10);
    expect(env.query('unit.leadership', { unit: 'l', for: 'r' }, -1)).toBe(0);
    expect(env.query('unit.leadership', { unit: 'l' }, -1)).toBe(-1);
    expect(env.query('paatc.exempt', { unit: 'r' }, false)).toBe(true);
    expect(env.query('leaderLoss.exempt', { unit: 'r' }, false)).toBe(true);
  });

  it('a failed MC is Casualty Reduction, the HS staying berserk (the A8.41 EX); never pinned', () => {
    // 2MC (attack DR 3); 6+5 +2 = 13 > 10: Reduced.
    const { engine, state } = game([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uJ4', tags: B() }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uJ6' }], { dice: [1, 2, 6, 5] });
    const t = fireAt(engine, state);
    expect(t.state.pieces['r']).toMatchObject({ defId: 'ru.247', tags: { berserk: true } });
    expect(t.state.pieces['r']!.tags['broken']).toBeUndefined();
    // 2MC; 4+4 +2 = 10: exactly its Morale, no pin.
    const p = game([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uJ4', tags: B() }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uJ6' }], { dice: [1, 2, 4, 4] });
    expect(fireAt(p.engine, p.state).state.pieces['r']!.tags['pinned']).toBeUndefined();
  });

  it('going berserk: rallied, CX and pin lost; a berserk leader\'s TCs, the official Q&A to A15.41 chain', () => {
    // A broken, CX 4-4-7 with a German in LOS: NMC; MC 1+1; HoB 3+4 +2 +1 broken = 10: berserk.
    const a = game([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uJ4', tags: { broken: true, dm: true, cx: true } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uJ6' }], { dice: [2, 3, 1, 1, 3, 4] });
    const ta = fireAt(a.engine, a.state);
    expect(ta.state.pieces['r']!.tags).toMatchObject({ berserk: true });
    for (const k of ['broken', 'dm', 'cx']) expect(ta.state.pieces['r']!.tags[k], k).toBeUndefined();
    // NMC: the 9-1 checks first (6+1), then the 8-1 on 1+1 goes berserk (HoB 4+4 +1 = 9), then the 4-4-7 (3+3 -1). After
    // the attack's checks: the 9-1 takes his NTC with the 8-1's -1 (3+3 -1 = 5 <= 9: berserk), then the 4-4-7 with -1 (both
    // leaders' best): 4+4 -1 = 7 <= 7, berserk.
    const b = game([{ id: 'l', def: 'ru.L81', side: 'ru', hex: 'uJ4' }, { id: 'k', def: 'ru.L91', side: 'ru', hex: 'uJ4' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uJ4' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uJ6' }], { dice: [2, 3, 6, 1, 1, 1, 4, 4, 3, 3, 3, 3, 4, 4] });
    const tb = settle(b.engine, fireAt(b.engine, b.state));
    const tcs = tb.events.filter((e) => e.type === 'asl.berserk.tc').map((e) => e.payload as { unit: string; drm: number; passed: boolean });
    expect(tcs).toEqual([expect.objectContaining({ unit: 'k', drm: -1, passed: true }), expect.objectContaining({ unit: 'r', drm: -1, passed: true })]);
    expect(tb.state.pieces['r']!.tags['berserk']).toBe(true);
  });

  it('a leader gone berserk lends his DRM to the attack\'s later checks until his TCs, then forfeits it (A15.41, Q&A to A15.1 & A15.41)', () => {
    // NMC: the 8-1 passes on 1+1, HoB 4+4 +1 = 9: berserk. The 4-4-7 then checks on 4+4 with his -1: 7, not broken. The TC
    // follows (6+6 -1 = 11: fails); after it the 8-1 gives no DRM.
    const { engine, state } = game([{ id: 'l', def: 'ru.L81', side: 'ru', hex: 'uJ4' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uJ4' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uJ6' }], { dice: [2, 3, 1, 1, 4, 4, 4, 4, 6, 6] });
    const t = fireAt(engine, state);
    const mc = t.events.filter((e) => e.type === 'sk1.check').map((e) => e.payload as { unit: string; final: number }).find((c) => c.unit === 'r')!;
    expect(mc.final).toBe(7);
    expect(t.state.pieces['r']!.tags['broken']).toBeUndefined();
    expect(t.events.some((e) => e.type === 'asl.berserk.tc')).toBe(true);
    expect(engine.env(t.state).query('unit.leadership', { unit: 'l', for: 'r' }, -1)).toBe(0);
  });

  it('never fires in its PFPh, never in a multi-Location FG, never directed', () => {
    const { engine, state } = game([{ id: 'r', def: 'ge.467', side: 'ge', hex: 'uJ6', tags: B() }, { id: 'r2', def: 'ge.467', side: 'ge', hex: 'uJ7' }, { id: 'l', def: 'ge.L91', side: 'ge', hex: 'uJ6' }, { id: 'x', def: 'ru.447', side: 'ru', hex: 'uJ4' }]);
    const v = (decl: object) => engine.validate(state, { type: 'fire', decl, side: 'ge', decisionId: engine.currentDecision(state)!.id } as never);
    expect(v({ units: ['r'], sw: [], target: 'uJ4' })).toMatch(/PFPh/);
  });
});

describe('A15.21: a heroic leader in CC uses his leadership or his heroic DRM', () => {
  it('the attack preview shows what the attack names (ccAttackPreview)', async () => {
    const { ccAttackPreview } = await import('../../src/sk1/closeCombat');
    const { engine, state } = game([{ id: 'l', def: 'ru.L92', side: 'ru', hex: 'uJ4', tags: { heroic: true } }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uJ4' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uJ4' }], { startPhase: 'CCPh' });
    const env = engine.env(state);
    const lead = ccAttackPreview(env, 'uJ4', 'ru', { attackers: ['l', 'r'], targets: ['g'] });
    const hero = ccAttackPreview(env, 'uJ4', 'ru', { attackers: ['l', 'r'], targets: ['g'], heroic: ['l'] });
    expect([lead.drm, hero.drm]).toEqual([-2, -1]);
  });
});
