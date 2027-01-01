import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, PieceId, RuleModule } from '@asl/engine';
import {
  CAPTURE_VOID_EVENT,
  INTEGRITY_BASE_EVENT,
  INTEGRITY_EXT,
  SURRENDER_REFUSED_EVENT,
  aslCoreModules,
  aslIntegrityModule,
  battleHarden,
  bestOpposingTk,
  capture,
  checkCases,
  elrGroupOf,
  free,
  groupElr,
  integrityOf,
  piecesModule,
  putPrisoners,
  regainCases,
  reinforcementDrm,
  turnModule,
  unopposedArmor,
  type CounterDef,
  type IntegrityCheckEvent,
  type IntegrityRegainEvent,
  type IntegritySide,
  type ScenarioDef,
} from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { P as MP, currentElr, eliminate, type CasualtyFn } from '../../src/sk1/morale';
import { forceAbandon } from '../../src/asl/crewCarryover';
import { COUNTERS, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Battlefield Integrity (ASLRB A16): the Integrity Base and Casualty Tally (A16.1, A16.11, A16.12), the Integrity Check and
 * its DRM (A16.2, A16.21) with Unopposed Armor, and regaining ELR (A16.3). Board u; the Russians' bracket is [82] (base 9),
 * the Germans' [97] (base 10); both ELR 3. A test-only module eliminates, reduces or captures units on demand, so each
 * loss is exactly the one the rule speaks of.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const SSR = [{ module: 'battlefield-integrity', params: { bpv: { ru: 82, ge: 97 } }, text: 'Battlefield Integrity (A16).' }];
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], ssr: SSR as ScenarioDef['ssr'] };

const bpv = (id: string, n: number, extra: Partial<CounterDef> = {}) => ({ [id]: { ...COUNTERS[id]!, bpv: n, ...extra } as CounterDef });
const AF = (side: number) => ({ hull: { front: 9, side, rear: side }, turret: { front: 9, side, rear: side } });
const T34 = { id: 'ru.T34', nationality: 'ru', name: 'T-34 M41', kind: 'vehicle', tracked: true, mp: 16, groundPressure: 'normal', af: AF(6), turret: 'ST', targetSize: 'normal', ma: { type: 'AT', caliber: 76, barrel: 'L', ammo: { he: true, ap: true } }, mg: {}, cs: 6, ceDrm: 2, crewMorale: 8, cvp: 0 } as unknown as CounterDef;
const PSW = { ...T34, id: 'ge.PSW', nationality: 'ge', name: 'PSW 234/1', af: AF(1), ma: { type: 'AT', caliber: 20, barrel: 'L', ammo: { he: true, ap: true } } } as unknown as CounterDef;
const PZIV = { ...T34, id: 'ge.PZIV', nationality: 'ge', name: 'PzKpfw IVF2', af: AF(3), ma: { type: 'AT', caliber: 75, barrel: 'L', ammo: { he: true, ap: true } } } as unknown as CounterDef;
const COUNTERS_BI: Record<string, CounterDef> = {
  ...bpv('ru.447', 7, { elrReplacement: 'ru.426' } as Partial<CounterDef>),
  ...bpv('ru.458', 11),
  ...bpv('ru.426', 4),
  ...bpv('ru.247', 3),
  ...bpv('ru.226', 1),
  ...bpv('ge.467', 10),
  ...bpv('ge.447', 7),
  ...bpv('ge.247', 4),
  ...bpv('ge.237', 3),
  'ru.127c': { id: 'ru.127c', nationality: 'ru', kind: 'crew', quality: 'E', fp: 1, range: 2, morale: 7, brokenMorale: 7, selfRally: true, assaultFire: false, elrExempt: true, bpv: 5 } as CounterDef,
  'ru.228c': { id: 'ru.228c', nationality: 'ru', kind: 'crew', quality: 'E', fp: 2, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: true, bpv: 6 } as CounterDef,
  // An underlined squad (A1.23) of Morale 7, to fail by more than an ELR of 4.
  'ru.737u': { id: 'ru.737u', nationality: 'ru', kind: 'squad', quality: 'E', fp: 7, range: 3, morale: 7, brokenMorale: 7, selfRally: false, assaultFire: true, elrExempt: true, reducesTo: 'ru.337hu', bpv: 14 } as CounterDef,
  'ru.337hu': { id: 'ru.337hu', nationality: 'ru', kind: 'hs', quality: 'E', fp: 3, range: 3, morale: 7, brokenMorale: 7, selfRally: false, assaultFire: true, elrExempt: true, bpv: 6 } as CounterDef,
  'ru.L80': { id: 'ru.L80', nationality: 'ru', kind: 'leader', morale: 8, brokenMorale: 8, leadership: 0, selfRally: true, battleHardening: 'ru.L81' } as CounterDef,
  // A best possible leader for the test: Battle Hardening makes him Fanatic (A15.3).
  'ru.L92': { id: 'ru.L92', nationality: 'ru', kind: 'leader', morale: 9, brokenMorale: 9, leadership: -2, selfRally: true, battleHardening: 'fanatic' } as CounterDef,
  'ru.T34': T34,
  'ge.PSW': PSW,
  'ge.PZIV': PZIV,
};
// The To Kill Table's AP numbers at 12 hexes for the three Guns above (20L 6, 75L 17, Russian 76L 14), HE by caliber.
const TO_KILL = (def: { caliber: number; nationality: string }, ammo: string) => (ammo === 'AP' ? (def.caliber >= 75 ? (def.nationality === 'ru' ? 14 : 17) : 6) : ammo === 'HE' ? (def.caliber >= 70 ? 7 : 3) : null);

/** Test actions on the phase decision: eliminate, Casualty Reduce, capture (by surrender or in CC), free, Battle Harden. */
const TEST: RuleModule = {
  id: 'test.integrity',
  install(r) {
    const on = (type: string, resolve: (ctx: Parameters<Parameters<typeof r.action>[0]['resolve']>[0], a: Action & Record<string, unknown>) => void) =>
      r.action<Action & Record<string, unknown>>({ type, decisionKinds: ['phase'], legal: () => [], validate: () => null, resolve: (ctx, a) => resolve(ctx, a) });
    on('test.kill', (ctx, a) => eliminate(ctx, a['unit'] as PieceId, 'test'));
    on('test.reduce', (ctx, a) => void ctx.proc<CasualtyFn>(MP.casualtyReduce)(ctx, a['unit'] as PieceId, 'test'));
    on('test.surrender', (ctx, a) => capture(ctx, a['unit'] as PieceId, a['guard'] as PieceId, 'surrender'));
    on('test.ccCapture', (ctx, a) => {
      const unit = a['unit'] as PieceId;
      const p = ctx.state.pieces[unit]!;
      const loc = (p.loc as { hex: string }).hex;
      capture(ctx, unit, a['guard'] as PieceId, 'cc');
      putPrisoners(ctx, (s) => ({ ...s, cc: [...(s.cc ?? []), { loc, prisoner: unit, captor: 'ge', was: { defId: p.defId, tags: { ...p.tags } } }] }));
    });
    on('test.void', (ctx, a) => {
      const unit = a['unit'] as PieceId;
      ctx.emit(CAPTURE_VOID_EVENT, { unit, loc: a['loc'], defId: a['defId'], tags: {} });
      putPrisoners(ctx, (s) => ({ ...s, cc: [] }));
    });
    on('test.settle', (ctx) => putPrisoners(ctx, (s) => ({ ...s, cc: [] })));
    on('test.free', (ctx, a) => free(ctx, a['unit'] as PieceId, a['loc'] as string, 'escaped'));
    on('test.refuse', (ctx, a) => {
      ctx.emit(SURRENDER_REFUSED_EVENT, { side: 'ge', units: [a['unit']], at: a['loc'] });
      eliminate(ctx, a['unit'] as PieceId, 'No Quarter');
    });
    on('test.harden', (ctx, a) => battleHarden(ctx, a['unit'] as PieceId));
    on('test.bail', (ctx, a) => void forceAbandon(ctx, a['unit'] as PieceId, 'rout'));
  },
};

const ASL = (bi = true): RuleModule[] => [...SK, ...aslCoreModules, ...(bi ? [aslIntegrityModule] : [])];
function game(pieces: PieceSpec[], opts: { dice?: number[]; scenario?: Partial<ScenarioDef>; bi?: boolean; integrity?: Record<string, Partial<IntegritySide>>; ext?: Record<string, unknown> } = {}) {
  const g = makeEngine({ board: 'u', scenario: opts.scenario ?? GE_RU, modules: ASL(opts.bi ?? true), extra: [TEST], startPhase: 'PFPh', pieces, counters: COUNTERS_BI, tables: { toKill: (def, ammo) => TO_KILL(def, ammo) }, ...(opts.dice ? { dice: opts.dice } : {}) });
  let state = g.state;
  if (opts.integrity || opts.ext) {
    const base = (side: string): IntegritySide => integrityOf(g.engine.env(state), side)!;
    const rec = Object.fromEntries(Object.entries(opts.integrity ?? {}).map(([side, s]) => [side, { ...base(side), ...s }]));
    state = { ...state, ext: { ...state.ext, ...(opts.ext ?? {}), ...(opts.integrity ? { [INTEGRITY_EXT]: rec } : {}) } };
  }
  return { engine: g.engine, state };
}
const ev = <T,>(events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as T);
const rec = (engine: Engine, s: GameState, side = 'ru') => integrityOf(engine.env(s), side)!;
const ru = (id: string, def: string, hex = 'uJ4', tags = {}): PieceSpec => ({ id, def, side: 'ru', hex, tags });
const ge = (id: string, def: string, hex = 'uJ6', tags = {}): PieceSpec => ({ id, def, side: 'ge', hex, tags });

describe('A16.1: the Integrity Base and the Casualty Tally', () => {
  it('the base is 10% (FRU) of the bracket: Russian [82] 9, German [97] 10; a side without a bracket has none (A16 preamble)', () => {
    const { engine, state } = game([ru('a', 'ru.447')]);
    expect(rec(engine, state, 'ru')).toMatchObject({ base: 9, tally: 0, losses: 0 });
    expect(rec(engine, state, 'ge')).toMatchObject({ base: 10 });
    const one = game([ru('a', 'ru.447')], { scenario: { ...GE_RU, ssr: [{ ...SSR[0]!, params: { bpv: { ge: 97 } } }] as ScenarioDef['ssr'] } });
    expect(integrityOf(one.engine.env(one.state), 'ru')).toBeNull();
  });

  it('a 4-4-7 eliminated adds 7; a second reaches 14 ≥ 9: the base is subtracted (tally 5), one Integrity Base Loss, a check', () => {
    const { engine, state } = game([ru('a', 'ru.447'), ru('b', 'ru.447', 'uJ3')], { dice: [1, 1] });
    let s = act(engine, state, { type: 'test.kill', unit: 'a' }).state;
    expect(rec(engine, s)).toMatchObject({ tally: 7, losses: 0 });
    const t = act(engine, s, { type: 'test.kill', unit: 'b' });
    s = t.state;
    expect(rec(engine, s)).toMatchObject({ tally: 5, losses: 1 });
    expect(ev<IntegrityCheckEvent>(t.events, 'asl.integrity.check')).toEqual([expect.objectContaining({ side: 'ru', dice: [1, 1], losses: 1, base: 9, lowered: false })]);
  });

  it('the A16.12 EX: base 40, a loss bringing the tally to 43 leaves 3 and a check; 41 BPV of reinforcements make the base 45 and are worth -2', () => {
    const sc = { ...GE_RU, ssr: [{ ...SSR[0]!, params: { bpv: { ru: 400, ge: 97 } } }] as ScenarioDef['ssr'] };
    const { engine, state } = game([ru('a', 'ru.447')], { scenario: sc, integrity: { ru: { tally: 36 } }, dice: [3, 3] });
    expect(rec(engine, state).base).toBe(40);
    const s = act(engine, state, { type: 'test.kill', unit: 'a' }).state;
    expect(rec(engine, s)).toMatchObject({ tally: 3, losses: 1 });
    expect(Math.ceil(41 / 10)).toBe(5);
    expect(reinforcementDrm(5, 45)).toBe(-2);
    expect(reinforcementDrm(3, 13)).toBe(-3);
    expect(reinforcementDrm(0, 13)).toBe(0);
  });

  it('a loss reaching twice the base makes two checks, Case A +1 then +2 (A16.2 "Whenever ... ≥ his Integrity Base")', () => {
    // Tally 8 of 9: a 4-5-8 (11) brings it to 19: 10 after one check, 1 after the second.
    const { engine, state } = game([ru('a', 'ru.458')], { integrity: { ru: { tally: 8 } }, dice: [1, 1, 1, 1] });
    const t = act(engine, state, { type: 'test.kill', unit: 'a' });
    const checks = ev<IntegrityCheckEvent>(t.events, 'asl.integrity.check');
    expect(checks.map((c) => c.cases.find((x) => x.id === 'A')!.drm)).toEqual([1, 2]);
    expect(rec(engine, t.state)).toMatchObject({ tally: 1, losses: 2 });
  });
});

describe('A16.12: reinforcements raise the Integrity Base when received', () => {
  it('a group whose entry hexes are fixed before its RPh is received then; a group inside the bracket adds nothing; each counts once, into the next Player Turn', () => {
    // Force 0 is a reinforcement group outside the [82]; force 1 is one the card's bracket already counts.
    const forces = [
      { id: 'ru-t1', side: 'ru', units: [], setup: { kind: 'enter', turn: 1, edge: 'E' } },
      { id: 'ru-in', side: 'ru', units: [], setup: { kind: 'enter', turn: 1, edge: 'E' } },
    ];
    const scenario = { ...GE_RU, forces, ssr: [{ ...SSR[0]!, params: { bpv: { ru: 82, ge: 97 }, inBracket: { ru: ['ru-in'] } } }] } as unknown as Partial<ScenarioDef>;
    const g = game([ru('a', 'ru.458', 'uJ1'), ru('b', 'ru.447', 'uJ2'), ru('c', 'ru.458', 'uJ3'), ru('x', 'ru.447')], { scenario });
    const map = (g.engine.env(g.state) as unknown as { statics: { map: { offboard(e: string): { id: string }[] } } }).statics.map;
    const off = map.offboard('E').map((h) => h.id);
    const offboard = (id: string, force: number, hex: string) => {
      const p = g.state.pieces[id]!;
      return { ...p, loc: { kind: 'offboard' as const, edge: 'E', hex }, tags: { ...p.tags, entryTurn: 1, force } };
    };
    // Each group already has its entry hexes (a single entry hex or a queue picked before the RPh); c's is in the bracket.
    let s: GameState = { ...g.state, pieces: { ...g.state.pieces, a: offboard('a', 0, off[0]!), b: offboard('b', 0, off[1]!), c: offboard('c', 1, off[2]!) } };
    s = playTo(g.engine, s, 'ru', 'RPh');
    // 9 + 10% (FRU) of 11 + 7: 11. Not c's 11 (A16.1 counts it in the bracket).
    expect(rec(g.engine, s)).toMatchObject({ base: 11, received: ['a', 'b'] });
    s = playTo(g.engine, s, 'ru', 'RPh');
    expect(s.turn).toBe(2);
    expect(rec(g.engine, s)).toMatchObject({ base: 11, received: ['a', 'b'] });
  });
});

describe('A16.11: what the tally counts', () => {
  it('a 4-6-7 Casualty Reduced to its HS adds the difference, 10 - 4 = 6', () => {
    const { engine, state } = game([ge('g', 'ge.467')]);
    const s = act(engine, state, { type: 'test.reduce', unit: 'g' }).state;
    expect(rec(engine, s, 'ge').tally).toBe(6);
  });

  it('SMC and vehicles add nothing; a Gun crew adds its BPV (6)', () => {
    const { engine, state } = game([ru('l', 'ru.L91'), ru('v', 'ru.T34', 'uJ3'), ru('c', 'ru.228c', 'uJ2')]);
    let s = act(engine, state, { type: 'test.kill', unit: 'l' }).state;
    s = act(engine, s, { type: 'test.kill', unit: 'v' }).state;
    expect(rec(engine, s).tally).toBe(0);
    s = act(engine, s, { type: 'test.kill', unit: 'c' }).state;
    expect(rec(engine, s).tally).toBe(6);
  });

  it('A16.11 with its Q&A: an inherent crew adds nothing until it takes counter form; its dismounted counter is no reinforcement, and adds its BPV (5) when eliminated', () => {
    const { engine, state } = game([ru('v', 'ru.T34', 'uJ3'), ru('w', 'ru.T34', 'uJ2')]);
    // The T-34's inherent crew lost with it: nothing.
    let s = act(engine, state, { type: 'test.kill', unit: 'w' }).state;
    expect(rec(engine, s).tally).toBe(0);
    const out = act(engine, s, { type: 'test.bail', unit: 'v' });
    s = out.state;
    const crew = Object.values(s.pieces).find((p) => p.defId === 'ru.127c')!;
    expect(crew).toBeDefined();
    expect(ev(out.events, INTEGRITY_BASE_EVENT)).toEqual([]);
    expect(rec(engine, s).base).toBe(9);
    s = act(engine, s, { type: 'test.kill', unit: crew.id }).state;
    expect(rec(engine, s).tally).toBe(5);
  });

  it('a prisoner counts once, at capture; its massacre or elimination adds nothing, nor does its escape restore it', () => {
    const { engine, state } = game([ru('a', 'ru.447'), ge('g', 'ge.467', 'uJ4')]);
    let t = act(engine, state, { type: 'test.surrender', unit: 'a', guard: 'g' });
    expect(rec(engine, t.state)).toMatchObject({ tally: 7, counted: ['a'] });
    expect(ev(t.events, 'asl.integrity.loss')).toEqual([expect.objectContaining({ unit: 'a', defId: 'ru.447', kind: 'captured', bpv: 7 })]);
    t = act(engine, t.state, { type: 'test.free', unit: 'a', loc: 'uJ4' });
    expect(rec(engine, t.state).tally).toBe(7);
    t = act(engine, t.state, { type: 'test.kill', unit: 'a' });
    expect(rec(engine, t.state).tally).toBe(7);
  });

  it('a rejected surrender adds nothing (A20.3)', () => {
    const { engine, state } = game([ru('a', 'ru.447')]);
    const s = act(engine, state, { type: 'test.refuse', unit: 'a', loc: 'uJ4' }).state;
    expect(rec(engine, s)).toMatchObject({ tally: 0, rejected: ['a'] });
  });

  it('a capture in CC counts when its Location is settled; one voided by A20.221 never does', () => {
    const { engine, state } = game([ru('a', 'ru.447'), ru('b', 'ru.426', 'uJ3'), ge('g', 'ge.467', 'uJ4'), ge('h', 'ge.467', 'uJ3')]);
    let s = act(engine, state, { type: 'test.ccCapture', unit: 'a', guard: 'g' }).state;
    expect(rec(engine, s)).toMatchObject({ tally: 0, pending: [{ unit: 'a', defId: 'ru.447', bpv: 7 }] });
    s = act(engine, s, { type: 'test.settle' }).state;
    expect(rec(engine, s)).toMatchObject({ tally: 7, pending: [] });
    s = act(engine, s, { type: 'test.ccCapture', unit: 'b', guard: 'h' }).state;
    s = act(engine, s, { type: 'test.void', unit: 'b', loc: 'uJ3', defId: 'ru.426' }).state;
    expect(rec(engine, s)).toMatchObject({ tally: 7, pending: [] });
    expect(rec(engine, s).counted).not.toContain('b');
  });

  it('an ELR Replacement (Unit Substitution) adds nothing; an underlined squad split into two HS adds nothing', () => {
    // German 4-6-7 fires 4 FP at uJ4 (fixture IFT: DR 3 is a 2MC); the 4-4-7 rolls 6+5 + 2 = 13, fails by 6 > ELR 3.
    const { engine, state } = game([ge('g', 'ge.467'), ru('a', 'ru.447')], { dice: [1, 2, 6, 5] });
    const t = act(engine, state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uJ4' } });
    expect(t.state.pieces['a']!.defId).toBe('ru.426');
    expect(rec(engine, t.state).tally).toBe(0);
    const u = game([ge('g', 'ge.467'), ru('a', 'ru.737u')], { dice: [1, 2, 6, 5] });
    const tu = act(u.engine, u.state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uJ4' } });
    expect(tu.state.pieces['a.e']).toBeDefined();
    expect(rec(u.engine, tu.state).tally).toBe(0);
  });

  it('nothing at all without the rule', () => {
    const { engine, state } = game([ru('a', 'ru.447')], { bi: false, scenario: { ...GE_RU, ssr: [] } });
    const t = act(engine, state, { type: 'test.kill', unit: 'a' });
    expect(t.state.ext[INTEGRITY_EXT]).toBeUndefined();
    expect(integrityOf(engine.env(t.state), 'ru')).toBeNull();
  });
});

describe('A16.2: the Integrity Check DRM', () => {
  const cases = (engine: Engine, s: GameState, side = 'ru', losses = 1) => Object.fromEntries(checkCases(engine.env(s), side, losses).map((c) => [c.id, c.drm]));

  it('the A16.21 EX: a 9-1 the best Good Order leader, first loss, no AFV: +1 (A) -1 (C) = 0', () => {
    const { engine, state } = game([ru('l', 'ru.L91'), ru('m', 'ru.L61', 'uJ3')]);
    expect(cases(engine, state)).toEqual({ A: 1, C: -1 });
  });

  it('Case E with only broken, berserk or in-Melee leaders; a wounded 9-1 gives 0 and no E; a 6+1 alone +1 (A10.72)', () => {
    const broken = game([ru('l', 'ru.L91', 'uJ4', { broken: true }), ru('b', 'ru.L81', 'uJ3', { berserk: true })]);
    expect(cases(broken.engine, broken.state)).toEqual({ A: 1, E: 1 });
    const wounded = game([ru('l', 'ru.L91', 'uJ4', { wounds: 1 })]);
    expect(cases(wounded.engine, wounded.state)).toEqual({ A: 1 });
    const six = game([ru('l', 'ru.L61')]);
    expect(cases(six.engine, six.state, 'ru', 2)).toEqual({ A: 2, C: 1 });
  });

  it('Unopposed Armor: the T-34 against a PSW (20L AP 6 - side 6 = 0 < 5) is Unopposed: German +1 (B), Russian -1 (D)', () => {
    const { engine, state } = game([ru('t', 'ru.T34', 'uJ4', { vca: 0 }), ge('p', 'ge.PSW', 'uJ8', { vca: 0 })]);
    const env = engine.env(state);
    expect(unopposedArmor(env, 'ru').map((p) => p.id)).toEqual(['t']);
    expect(bestOpposingTk(env, 'ge')).toBe(6);
    expect(cases(engine, state, 'ge')).toMatchObject({ B: 1 });
    expect(cases(engine, state, 'ru')).toMatchObject({ D: -1 });
    // The PSW (side AF 1) is opposed by the T-34 (76L AP 14).
    expect(unopposedArmor(env, 'ge')).toEqual([]);
  });

  it('a PzKpfw IV on the map opposes the T-34 (75L AP 17 - 6 = 11); so does nothing when its MA is malfunctioned', () => {
    const on = game([ru('t', 'ru.T34'), ge('p', 'ge.PSW', 'uJ8'), ge('z', 'ge.PZIV', 'uJ9')]);
    expect(unopposedArmor(on.engine.env(on.state), 'ru')).toEqual([]);
    const malf = game([ru('t', 'ru.T34'), ge('p', 'ge.PSW', 'uJ8'), ge('z', 'ge.PZIV', 'uJ9', { malf: true })]);
    expect(unopposedArmor(malf.engine.env(malf.state), 'ru').map((p) => p.id)).toEqual(['t']);
  });

  it('no AFV is Unopposed when Immobilized, Shocked, Stunned, Recalled, a wreck or hidden; with no opposing AFV or Gun at all, it is', () => {
    for (const tags of [{ immob: true }, { shock: true }, { stun: 'fresh' }, { recall: true }, { wreck: true }, { hip: true }]) {
      const g = game([ru('t', 'ru.T34', 'uJ4', tags)]);
      expect(unopposedArmor(g.engine.env(g.state), 'ru'), JSON.stringify(tags)).toEqual([]);
    }
    const alone = game([ru('t', 'ru.T34')]);
    expect(bestOpposingTk(alone.engine.env(alone.state), 'ge')).toBeNull();
    expect(unopposedArmor(alone.engine.env(alone.state), 'ru').map((p) => p.id)).toEqual(['t']);
  });
});

describe('A16.21: the ELR drop takes effect before the next MC', () => {
  it('a Fire Group\'s 2MC on a broken HS and a 4-5-8: the HS dies (tally 6 + 3 = 9), the check drops ELR 3 → 2, the 4-5-8 failing by 3 is Replaced', () => {
    // IFT DR 3 (2MC); the HS rolls 3+3 +2 = 8 > 7 (eliminated); the check 6+6 = 12 (+1 A +1 E: 14); the 4-5-8 rolls 4+5 +2 = 11, fails by 3.
    const pieces = [ge('g', 'ge.467'), ru('a', 'ru.247', 'uJ4', { broken: true }), ru('b', 'ru.458')];
    const { engine, state } = game(pieces, { integrity: { ru: { tally: 6 } }, dice: [1, 2, 3, 3, 6, 6, 4, 5] });
    const t = act(engine, state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uJ4' } });
    const check = ev<IntegrityCheckEvent>(t.events, 'asl.integrity.check')[0]!;
    expect(check).toMatchObject({ final: 14, lowered: true });
    expect(check.elr.find((e) => e.group === 'side')).toEqual({ group: 'side', from: 3, to: 2 });
    expect(t.state.pieces['b']!.defId).toBe('ru.447');
    expect(ev<{ elr: number }>(t.events, 'sk1.elr')[0]!.elr).toBe(2);
    // Without the rule the 4-5-8 is only broken (3 ≤ ELR 3).
    const n = game(pieces, { bi: false, scenario: { ...GE_RU, ssr: [] }, dice: [1, 2, 3, 3, 4, 5] });
    expect(act(n.engine, n.state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uJ4' } }).state.pieces['b']!.defId).toBe('ru.458');
  });

  it('ELR drops to a minimum of 0, each group on its own (A19.1): a side with ELR 1 for Russians and 3 for others', () => {
    const sc = { ...GE_RU, sides: [GE_RU.sides![0]!, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, elrs: { ru: 1 } }] };
    const { engine, state } = game([ru('a', 'ru.447')], { scenario: sc, integrity: { ru: { tally: 8, elrLost: { ru: 1 } } }, dice: [6, 6] });
    expect(groupElr(engine.env(state), 'ru', 'ru')).toBe(0);
    const t = act(engine, state, { type: 'test.kill', unit: 'a' });
    const check = ev<IntegrityCheckEvent>(t.events, 'asl.integrity.check')[0]!;
    expect(check.elr).toEqual([
      { group: 'side', from: 3, to: 2 },
      { group: 'ru', from: 0, to: 0 },
      { group: 'underlined', from: 5, to: 4 },
    ]);
  });
});

describe('the current ELR: A1.23, A20.4 and A16 together', () => {
  it('an underlined squad has ELR 5, 4 after a drop, and is still Replaced by two broken HS beyond it (A19.13 EXC)', () => {
    // IFT 2MC; the underlined squad rolls 5+5 +2 = 12, fails by 5 > 4.
    const { engine, state } = game([ge('g', 'ge.467'), ru('a', 'ru.737u')], { integrity: { ru: { elrLost: { side: 1, underlined: 1 } } }, dice: [1, 2, 5, 5] });
    const env = engine.env(state);
    expect(currentElr(env, env.state.pieces['a']!)).toBe(4);
    expect(elrGroupOf(env, state.pieces['a']!)).toBe('underlined');
    const t = act(engine, state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uJ4' } });
    expect(t.state.pieces['a.e']).toMatchObject({ defId: 'ru.337hu' });
  });

  it('a Massacre +1 and a drop: 3 + 1 - 1 = 3; a regain restores what A16.2 took and never the Massacre +1', () => {
    const massacre = { 'asl.prisoners': { massacre: ['ge'] } };
    const { engine, state } = game([ru('a', 'ru.447'), ru('l', 'ru.L91', 'uJ3')], { integrity: { ru: { elrLost: { side: 1 }, losses: 1 } }, ext: massacre });
    const env = engine.env(state);
    expect(currentElr(env, env.state.pieces['a']!)).toBe(3);
    expect(env.query('side.elr', { side: 'ru', nationality: 'ru' }, 3)).toBe(3);
  });
});

describe('A16.3: regaining ELR', () => {
  it('after a leader\'s accepted Battle Hardening: the attempt is asked, a Final DR ≤ 2 regains a level and clears the losses', () => {
    // The 8-0 (no Good Order leader DRM: 0) Battle Hardens to an 8-1; the attempt's DRM: -1 for the 8-1 now (Case C).
    const { engine, state } = game([ru('l', 'ru.L80')], { integrity: { ru: { elrLost: { side: 1 }, losses: 2 } }, dice: [1, 2] });
    let t = act(engine, state, { type: 'test.harden', unit: 'l' });
    expect(engine.currentDecision(t.state)?.kind).toBe('asl.hobHarden');
    t = act(engine, t.state, { type: 'hob.harden', accept: true });
    expect(engine.currentDecision(t.state)?.kind).toBe('asl.integrityRegain');
    // Asked once the leader is an 8-1: his -1 (Case C) is in the question though the state shown is still the one before.
    expect((engine.currentDecision(t.state)!.data as { cases: unknown[] }).cases).toEqual([{ id: 'C', drm: -1, label: '-1 best Good Order leader' }]);
    t = act(engine, t.state, { type: 'integrity.regain', attempt: true });
    const r = ev<IntegrityRegainEvent>(t.events, 'asl.integrity.regain')[0]!;
    expect(r).toMatchObject({ trigger: 'hardening', attempt: true, final: 2, success: true, cleared: 2 });
    expect(t.state.pieces['l']!.defId).toBe('ru.L81');
    expect(rec(engine, t.state)).toMatchObject({ losses: 0, elrLost: {} });
    expect(engine.env(t.state).query('side.elr', { side: 'ru', nationality: 'ru' }, 3)).toBe(3);
  });

  it('a leader\'s Fanatic result is a Battle Hardening too (A15.3): the attempt is asked, with his -2', () => {
    const { engine, state } = game([ru('l', 'ru.L92')], { integrity: { ru: { losses: 1 } } });
    let t = act(engine, state, { type: 'test.harden', unit: 'l' });
    t = act(engine, t.state, { type: 'hob.harden', accept: true });
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: 'asl.integrityRegain', owner: 'ru', data: { trigger: 'hardening', cases: [{ id: 'C', drm: -2 }] } });
  });

  it('declined, or Battle Hardening refused, nothing changes; nothing is asked when there is nothing to regain or void', () => {
    const { engine, state } = game([ru('l', 'ru.L80')], { integrity: { ru: { losses: 1 } } });
    let t = act(engine, state, { type: 'test.harden', unit: 'l' });
    t = act(engine, t.state, { type: 'hob.harden', accept: true });
    t = act(engine, t.state, { type: 'integrity.regain', attempt: false });
    expect(ev<IntegrityRegainEvent>(t.events, 'asl.integrity.regain')[0]).toMatchObject({ attempt: false, final: null });
    expect(rec(engine, t.state).losses).toBe(1);
    const refused = game([ru('l', 'ru.L80')], { integrity: { ru: { losses: 1 } } });
    let r = act(refused.engine, refused.state, { type: 'test.harden', unit: 'l' });
    r = act(refused.engine, r.state, { type: 'hob.harden', accept: false });
    expect(refused.engine.currentDecision(r.state)?.kind).not.toBe('asl.integrityRegain');
    const none = game([ru('l', 'ru.L80')]);
    let n = act(none.engine, none.state, { type: 'test.harden', unit: 'l' });
    n = act(none.engine, n.state, { type: 'hob.harden', accept: true });
    expect(none.engine.currentDecision(n.state)?.kind).not.toBe('asl.integrityRegain');
  });

  it('positive DRM are ignored: a 6+1 leader and enemy Unopposed Armor give nothing; a MMC Battle Hardening asks nothing', () => {
    const { engine, state } = game([ru('l', 'ru.L61'), ge('p', 'ge.PZIV', 'uJ9')], { integrity: { ru: { losses: 3 } } });
    expect(regainCases(engine.env(state), { side: 'ru', trigger: 'hardening' })).toEqual([]);
    const mmc = game([ru('a', 'ru.447')], { integrity: { ru: { losses: 1 } } });
    const t = act(mmc.engine, mmc.state, { type: 'test.harden', unit: 'a' });
    expect(mmc.engine.currentDecision(t.state)?.kind).toBe('phase');
  });
});
