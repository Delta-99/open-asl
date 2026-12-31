import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, ccAttackPreview, piecesModule, turnModule, type CounterDef, type ScenarioDef } from '../../src';
import { ccUnits, declarationOptions } from '../../src/sk1/closeCombat';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS as BASE, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Riders and Passengers in Close Combat (ASLRB A11.611, D6.1, D6.22, D6.61, D6.72): Riders a target group of their own at
 * -1, attacking at +1 (half FP from an AFV in Motion); Passengers never targets, attacking at +2 from a truck, +1 from a CE
 * armored halftrack, not at all from a BU one. The Germans are the ATTACKER; yO5 is Open Ground.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GE_RU: Partial<ScenarioDef> = { date: 'June 1944', firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const COUNTERS: Record<string, CounterDef> = {
  'ru.T34M43': { ...BASE['ru.T34M43']!, riders: 'class' } as CounterDef,
  'ge.spw2511': { ...BASE['ge.spw2511']!, riders: 'smcOnly' } as CounterDef,
};

function game(pieces: PieceSpec[], aboard: Record<string, { by: string; as?: 'rider' }>, dice: number[] = []) {
  const { engine, state } = makeEngine({ scenario: GE_RU, modules: ASL, counters: COUNTERS, startPhase: 'APh', pieces, dice, hexMarkers: { yO5: { cc: true } } });
  const ps = { ...state.pieces };
  for (const [u, l] of Object.entries(aboard)) ps[u] = { ...ps[u]!, loc: { kind: 'aboard', by: l.by, ...(l.as ? { as: l.as } : {}) } };
  return { engine, s: { ...state, pieces: ps } as GameState };
}
const ge = (id: string, def = 'ge.467', tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def, side: 'ge', hex: 'yO5', tags: { advancedInto: 'yO5', ...tags } });
const ru = (id: string, def = 'ru.447', tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def, side: 'ru', hex: 'yO5', tags });

function toDeclare(engine: Engine, s0: GameState): GameState {
  let s = s0.phase === 'CCPh' ? s0 : act(engine, s0, { type: 'endPhase' }).state;
  for (let i = 0; i < 10 && s.phase === 'CCPh' && engine.currentDecision(s)?.kind !== 'ccDeclare'; i++) {
    const d = engine.currentDecision(s)!;
    const pick = engine.legalActions(s, d.owner).find((a) => a.type === 'cc.announced' || a.type === 'cc.arranged' || a.type === 'cc.chooseHex');
    if (!pick) break;
    s = act(engine, s, pick).state;
  }
  return s;
}

describe('A11.611: Riders in CC', () => {
  const pieces = [ge('g1'), ru('t34', 'ru.T34M43', { vca: 0, ca: 0 }), ru('r1')];

  it('a Rider is a CC unit of the Location; attacks on it go apart from the units on the ground, at -1', () => {
    const { engine, s: s0 } = game(pieces, { r1: { by: 't34', as: 'rider' } });
    const s = toDeclare(engine, s0);
    expect(ccUnits(engine.env(s), 'yO5', 'ru').map((p) => p.id)).toEqual(['r1', 't34']);
    const opts = declarationOptions(engine.env(s), 'yO5', 'ge');
    expect(opts).toContainEqual({ attackers: ['g1'], targets: ['r1'] });
    const pv = ccAttackPreview(engine.env(s), 'yO5', 'ge', { attackers: ['g1'], targets: ['r1'] });
    expect(pv.drm).toBe(-1);
    expect(pv.drmNotes.map((n) => n.label)).toContain('-1 vs Riders');
  });

  it('Riders and the units on the ground are never one target group', () => {
    const { engine, s: s0 } = game([...pieces, ru('r2')], { r1: { by: 't34', as: 'rider' } });
    const s = toDeclare(engine, s0);
    expect(ccAttackPreview(engine.env(s), 'yO5', 'ge', { attackers: ['g1'], targets: ['r1', 'r2'] }).illegal).toMatch(/attacked separately/);
    expect(declarationOptions(engine.env(s), 'yO5', 'ge').every((o) => !(o.targets.includes('r1') && o.targets.includes('r2')))).toBe(true);
  });

  it('a Rider attacks at +1, with half its FP from an AFV in Motion (D6.22)', () => {
    const { engine, s: s0 } = game([ge('g1'), ru('t34', 'ru.T34M43', { vca: 0, ca: 0, motion: true }), ru('r1')], { r1: { by: 't34', as: 'rider' } });
    const s = toDeclare(engine, s0);
    const pv = ccAttackPreview(engine.env(s), 'yO5', 'ru', { attackers: ['r1'], targets: ['g1'] });
    expect(pv.drmNotes.map((n) => n.label)).toContain('+1 Riders attacking');
    expect(pv.attackFp).toBe(2);
  });

  it('the attack on the Rider is resolved (DR 4 -1 under the Kill Number 5): it is eliminated; the next Player Turn begins with the tank in place', () => {
    const { engine, s: s0 } = game(pieces, { r1: { by: 't34', as: 'rider' } }, [2, 2]);
    let s = toDeclare(engine, s0);
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g1'], targets: ['r1'] }] }).state;
    s = act(engine, s, { type: 'cc.declare', attacks: [] }).state;
    expect(s.pieces['r1']!.loc.kind).toBe('eliminated');
    const next = playTo(engine, s, 'ru', 'MPh');
    expect(next.pieces['t34']!.loc).toMatchObject({ kind: 'hex', hex: 'yO5' });
  });
});

describe('A11.611, D6.1, D6.61, D6.72: Passengers in CC', () => {
  it('a truck Passenger attacks at +2 and is a target only of a capture attempt (A11.611, A11.52)', () => {
    const { engine, s: s0 } = game([ru('r1'), { id: 'tr', def: 'ge.truck', side: 'ge', hex: 'yO5', tags: { vca: 0 } }, ge('h', 'ge.247')], { h: { by: 'tr' } });
    const s = toDeclare(engine, s0);
    const pv = ccAttackPreview(engine.env(s), 'yO5', 'ge', { attackers: ['h'], targets: ['r1'] });
    expect(pv.drm).toBe(2);
    expect(ccAttackPreview(engine.env(s), 'yO5', 'ru', { attackers: ['r1'], targets: ['h'] }).illegal).toMatch(/attacked only to capture them/);
    const vsPax = declarationOptions(engine.env(s), 'yO5', 'ru').filter((o) => o.targets.includes('h'));
    expect(vsPax.length).toBeGreaterThan(0);
    expect(vsPax.every((o) => o.capture === true)).toBe(true);
  });

  it('a BU armored halftrack\'s Passengers may not attack; CE ones attack at +1', () => {
    // Not CE, a crew inside: its Passengers are BU with it (D6.62).
    const bu = game([ru('r1'), { id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'yO5', tags: { vca: 0 } }, ge('h', 'ge.247')], { h: { by: 'ht' } });
    const s = toDeclare(bu.engine, bu.s);
    expect(ccAttackPreview(bu.engine.env(s), 'yO5', 'ge', { attackers: ['h'], targets: ['r1'] }).illegal).toMatch(/Buttoned Up halftrack may not attack/);
    expect(declarationOptions(bu.engine.env(s), 'yO5', 'ge').some((o) => o.attackers.includes('h'))).toBe(false);
    const open = game([ru('r1'), { id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'yO5', tags: { vca: 0, ce: true } }, ge('h', 'ge.247')], { h: { by: 'ht' } });
    const t = toDeclare(open.engine, open.s);
    const pv2 = ccAttackPreview(open.engine.env(t), 'yO5', 'ge', { attackers: ['h'], targets: ['r1'] });
    expect(pv2.illegal).toBeNull();
    expect(pv2.drmNotes.map((n) => n.label)).toContain('+1 Passengers attacking from their vehicle');
  });

  it('each Passenger by its own CE status (D6.62: one beneath its own BU counter may not attack); none of a Shocked AFV (C7.42)', () => {
    const own = game([ru('r1'), { id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'yO5', tags: { vca: 0, ce: true } }, ge('h', 'ge.247', { paxBu: true }), ge('h2', 'ge.247')], { h: { by: 'ht' }, h2: { by: 'ht' } });
    const s = toDeclare(own.engine, own.s);
    expect(ccAttackPreview(own.engine.env(s), 'yO5', 'ge', { attackers: ['h'], targets: ['r1'] }).illegal).toMatch(/Buttoned Up halftrack may not attack/);
    expect(ccAttackPreview(own.engine.env(s), 'yO5', 'ge', { attackers: ['h2'], targets: ['r1'] }).illegal).toBeNull();
    const shocked = game([ru('r1'), { id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'yO5', tags: { vca: 0, ce: true, shock: true } }, ge('h', 'ge.247')], { h: { by: 'ht' } });
    const t = toDeclare(shocked.engine, shocked.s);
    expect(ccAttackPreview(shocked.engine.env(t), 'yO5', 'ge', { attackers: ['h'], targets: ['r1'] }).illegal).toMatch(/Shocked AFV/);
  });
});

describe('A11.51, D6.61: Riders and Passengers as the escort of a vehicle attacked in CC', () => {
  const escort = (engine: Engine, s: GameState, target: string) =>
    ccAttackPreview(engine.env(s), 'yO5', 'ge', { attackers: ['g1'], targets: [target] }).drmNotes.map((n) => n.label).find((l) => !!l?.includes('escort')) ?? null;

  it('a Rider squad gives its tank +2; a truck Passenger HS gives +1 (they are not BU)', () => {
    const a = game([ge('g1'), ru('t34', 'ru.T34M43', { vca: 0, ca: 0 }), ru('r1')], { r1: { by: 't34', as: 'rider' } });
    expect(escort(a.engine, toDeclare(a.engine, a.s), 't34')).toBe('+2 escort (A11.51)');
    const b = game([ru('r1'), { id: 'tr', def: 'ge.truck', side: 'ge', hex: 'yO5', tags: { vca: 0 } }, ge('h', 'ge.247')], { h: { by: 'tr' } });
    const t = toDeclare(b.engine, b.s);
    expect(ccAttackPreview(b.engine.env(t), 'yO5', 'ru', { attackers: ['r1'], targets: ['tr'] }).drmNotes.map((n) => n.label)).toContain('+1 escort (A11.51)');
  });

  it('a BU armored halftrack\'s Passengers give no escort DRM; CE ones do', () => {
    const ht = (tags: PieceSpec['tags']): PieceSpec => ({ id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'yO5', tags: { vca: 0, ...tags } });
    const ruNow = (id: string): PieceSpec => ({ id, def: 'ru.447', side: 'ru', hex: 'yO5', tags: { advancedInto: 'yO5' } });
    const geOwn = (id: string, def = 'ge.467'): PieceSpec => ({ id, def, side: 'ge', hex: 'yO5' });
    const att = (engine: Engine, s: GameState) => ccAttackPreview(engine.env(s), 'yO5', 'ru', { attackers: ['r1'], targets: ['ht'] }).drmNotes.map((n) => n.label).find((l) => !!l?.includes('escort')) ?? null;
    const bu = game([ruNow('r1'), ht({}), geOwn('h')], { h: { by: 'ht' } });
    expect(att(bu.engine, toDeclare(bu.engine, bu.s))).toBeNull();
    const ce = game([ruNow('r1'), ht({ ce: true }), geOwn('h')], { h: { by: 'ht' } });
    expect(att(ce.engine, toDeclare(ce.engine, ce.s))).toBe('+2 escort (A11.51)');
  });
});

describe('A11.611, D6.9: a vehicle eliminated in CC with Riders aboard', () => {
  it('its Riders share its fate: eliminated with no Survival DR and no Bail Out; the next Player Turn begins with the wreck and the attackers free', () => {
    // The T-34 is attacked alone; its Rider makes no attack. DR 1,1 kills it.
    const { engine, s: s0 } = game([ge('g1'), ru('t34', 'ru.T34M43', { vca: 0, ca: 0 }), ru('r1')], { r1: { by: 't34', as: 'rider' } }, [1, 1]);
    let s = toDeclare(engine, s0);
    const first = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g1'], targets: ['t34'] }] });
    s = first.state;
    // The Rider does not withdraw (A11.2) and makes no attack.
    const events: { type: string; payload: unknown }[] = [...first.events];
    for (let i = 0; i < 4 && ['ccWithdraw', 'ccDeclare'].includes(engine.currentDecision(s)?.kind ?? ''); i++) {
      const r = act(engine, s, engine.currentDecision(s)!.kind === 'ccWithdraw' ? { type: 'cc.stay' } : { type: 'cc.declare', attacks: [] });
      events.push(...r.events);
      s = r.state;
    }
    const r = { events };
    expect(s.pieces['t34']!.tags['wreck']).toBe(true);
    expect(s.pieces['r1']!.loc.kind).toBe('eliminated');
    const survival = r.events.filter((e) => e.type === 'asl.passengers.survival').map((e) => e.payload);
    expect(survival).toEqual([expect.objectContaining({ vehicle: 't34', unit: 'r1', survived: false, reason: 'cc' })]);
    expect(r.events.some((e) => e.type === 'asl.riders.bailOut')).toBe(false);
    expect(r.events.some((e) => e.type === 'sk1.roll' && String((e.payload as { why?: string }).why ?? '').includes('Survival'))).toBe(false);
    const next = playTo(engine, s, 'ru', 'MPh');
    expect([next.attacker, next.turn]).toEqual(['ru', s.turn]);
    expect(next.pieces['g1']!.loc).toMatchObject({ kind: 'hex', hex: 'yO5' });
    expect(Object.keys(next.pieces['g1']!.tags).filter((k) => k !== 'advancedInto' && k !== 'moved')).toEqual([]);
  });
});
