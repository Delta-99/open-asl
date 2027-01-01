import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { BATTLEFIELD_INTEGRITY_MODULE, INTEGRITY_REGAIN_DECISION, battlefieldIntegrityIllegal, bestGoodOrderLeadership, checkCases, redactState, regainCases, startingSquadEquivalents, unopposedArmor, type IntegrityCheckEvent, type ScenarioDef } from '@asl/rules';
import { slow } from '../../../testing/slow';
import { ALL_SCENARIOS, ASL_SCENARIOS, COUNTERS, applyBalance, fixtureActions, fixturesFor, newGame, balanceSidesOf, optionOff, optionalRuleOn, optionalRulesOf, rulesetFor, scenarioById, staticsFor } from '../src';
import { withoutSnipers } from './snipers';

/*
 * Battlefield Integrity's data (ASLRB A16, A1.4): every MMC of the full ASL counter set has a BPV, each card's bracket is
 * the MMC BPV of its starting OB (the Q&A's scenario errata move it only with the at-start OB), both sides begin with at
 * least ten squad-equivalents (A16 preamble), and the rule may be left out before play (A.4).
 */

const t14 = () => scenarioById('asl-testbed-integrity')!;
/**
 * Brackets a card prints above its MMC's BPV: J's German [220] for 21 squads of 4-6-7 (210), G's Russian [202] for eight
 * 6-2-8 and ten 4-4-7 (166), kept as printed since the card is the scenario's source (A16.1 bases the check on the bracket,
 * not on a recount). And one below: E's German [176] leaves out the 2-4-7 HS (BPV 4) its SPW 251/sMG brings as an inherent
 * Passenger (German Vehicle Note 58; Q&A to D5.341), a unit the card's OB does not print.
 */
const PRINTED_OVER: Record<string, Record<string, number>> = { 'asl-classic-j': { ge: 10 }, 'asl-classic-g': { ru: 36 }, 'asl-classic-e': { ge: -4 } };
const bracketOf = (sc: ScenarioDef) => (sc.ssr.find((s) => s.module === BATTLEFIELD_INTEGRITY_MODULE)?.params as { bpv: Record<string, number> } | undefined)?.bpv;

describe('A1.4: BPV', () => {
  it('every squad, HS and crew of the full ASL counter set has a BPV (the Unarmed counters excepted), the SS 6-5-8 15 and 3-4-8 7', () => {
    const counters = staticsFor(t14()).counters;
    const missing = Object.values(counters).filter((d) => (d.kind === 'squad' || d.kind === 'hs' || d.kind === 'crew') && !(d as { unarmed?: true }).unarmed && (d as { bpv?: number }).bpv === undefined && d.nationality !== 'ja');
    expect(missing.map((d) => d.id)).toEqual([]);
    expect(counters['ge.658.s']).toMatchObject({ bpv: 15, quality: 'E' });
    expect(counters['ge.348h.s']).toMatchObject({ bpv: 7, quality: 'E' });
  });
});

describe('the bracket and the ten squad-equivalents (A16 preamble, A16.1)', () => {
  it('each card with Battlefield Integrity prints the MMC BPV of its starting OB and starts both sides with ten squad-equivalents or more', () => {
    const withBi = ALL_SCENARIOS.filter((s) => bracketOf(s));
    expect(withBi.map((s) => s.id)).toContain('asl-testbed-integrity');
    for (const sc of withBi) {
      const counters = staticsFor(sc).counters;
      const inBracket = (sc.ssr.find((r) => r.module === BATTLEFIELD_INTEGRITY_MODULE)!.params as { inBracket?: Record<string, string[]> }).inBracket ?? {};
      for (const [side, n] of Object.entries(bracketOf(sc)!)) {
        const counted = sc.forces.filter((f) => f.side === side && (f.setup.kind !== 'enter' || (inBracket[side] ?? []).includes(f.id ?? '')));
        const atStart = counted.flatMap((f) => f.units).reduce((a, u) => a + ((counters[u.def] as { bpv?: number }).bpv ?? 0) * u.count, 0);
        expect(atStart + (PRINTED_OVER[sc.id]?.[side] ?? 0), `${sc.id} ${side}`).toBe(n);
      }
      for (const s of sc.sides) expect(startingSquadEquivalents(sc, s.side, counters), `${sc.id} ${s.side}`).toBeGreaterThanOrEqual(10);
      expect(battlefieldIntegrityIllegal(sc, counters)).toBeNull();
    }
  });

  it('TB14: Russian [82] (base 9), German [97] (base 10), eleven and ten squads; the reinforcements are not in the bracket', () => {
    const sc = t14();
    expect(ASL_SCENARIOS).toContain(sc);
    expect(bracketOf(sc)).toEqual({ ru: 82, ge: 97 });
    expect(startingSquadEquivalents(sc, 'ru', COUNTERS)).toBe(11.5);
    expect(startingSquadEquivalents(sc, 'ge', COUNTERS)).toBe(10);
  });

  it('a card with fewer than ten squad-equivalents on a side may not use it', () => {
    const t1 = scenarioById('asl-testbed')!;
    const bad: ScenarioDef = { ...t1, ssr: [...t1.ssr, { module: BATTLEFIELD_INTEGRITY_MODULE, params: { bpv: { ru: 60 } }, text: '' }] };
    expect(battlefieldIntegrityIllegal(bad, COUNTERS)).toMatch(/fewer than ten/);
    expect(() => rulesetFor(bad)).toThrow(/fewer than ten/);
  });
});

describe('A.4: an optional rule, left out before play', () => {
  it('in play by default; turned off by the creator through the balance list, which keeps its sides', () => {
    const sc = t14();
    expect(optionalRulesOf(sc).map((o) => o.id)).toEqual([BATTLEFIELD_INTEGRITY_MODULE]);
    expect(optionalRuleOn(applyBalance(sc, []), BATTLEFIELD_INTEGRITY_MODULE)).toBe(true);
    const off = applyBalance(sc, [optionOff(BATTLEFIELD_INTEGRITY_MODULE)]);
    expect(optionalRuleOn(off, BATTLEFIELD_INTEGRITY_MODULE)).toBe(false);
    expect(rulesetFor(off).modules.map((m) => m.id)).not.toContain('asl.integrity');
    expect(rulesetFor(applyBalance(sc, [])).modules.map((m) => m.id)).toContain('asl.integrity');
    expect(balanceSidesOf(['ge', optionOff(BATTLEFIELD_INTEGRITY_MODULE)])).toEqual(['ge']);
    expect(optionalRulesOf(scenarioById('asl-testbed')!)).toEqual([]);
  });
});

describe('Q4: what the other seat learns of a check (A12.3)', () => {
  it('a hidden leader in Case C and a hidden Gun opposing are never named or located in the check or the regain question', () => {
    const g = newGame(t14(), 'fixture-test');
    let s = g.state;
    for (const a of fixtureActions(g.engine, s, 'bi-unopposed')) s = g.engine.submit(s, a).state;
    // The Russian 9-1 and the 45L's crew under HIP (as a card's HIP rule would leave them).
    const leader = Object.values(s.pieces).find((p) => p.defId === 'ru.L91')!.id;
    const crew = Object.values(s.pieces).find((p) => p.defId === 'ru.228c')!.id;
    s = { ...s, pieces: { ...s.pieces, [leader]: { ...s.pieces[leader]!, tags: { ...s.pieces[leader]!.tags, hip: true } }, [crew]: { ...s.pieces[crew]!, tags: { ...s.pieces[crew]!.tags, hip: true } } } };
    const env = g.engine.env(s);
    const cases = checkCases(env, 'ru', 1);
    expect(cases.map((c) => c.id)).toEqual(['A', 'C', 'D']);
    const q = { side: 'ru', trigger: 'hardening' as const };
    const d = { id: 'dx', kind: INTEGRITY_REGAIN_DECISION, owner: 'ru', deadlineClass: 'interrupt' as const, data: { ...q, cases: regainCases(env, q) } };
    const withAsk: GameState = { ...s, decisions: [...s.decisions, d] };
    for (const viewer of ['ge', null]) {
      const json = JSON.stringify(redactState(g.engine, withAsk, viewer)) + JSON.stringify(cases);
      expect(json).not.toContain(leader);
      expect(json).not.toContain(crew);
      expect(json).toContain('best Good Order leader');
    }
  }, slow(30_000));
});

describe('the TB14 fixtures (each from a seed whose dice bring it where it stops)', () => {
  const build = (fixture: string, seed: string) => {
    const g = newGame(withoutSnipers(t14()), seed);
    let s = g.state;
    const events: { type: string; payload: unknown }[] = [];
    for (const a of fixtureActions(g.engine, s, fixture)) {
      const t = g.engine.submit(s, a);
      s = t.state;
      events.push(...t.events);
    }
    return { engine: g.engine, s, events, checks: events.filter((e) => e.type === 'asl.integrity.check').map((e) => e.payload as IntegrityCheckEvent) };
  };

  it('lists them', () => {
    expect(fixturesFor('asl-testbed-integrity').map((f) => f.id)).toEqual(['bi-check', 'bi-multi', 'bi-elr-drop', 'bi-regain-reinf', 'bi-regain-bh', 'bi-no-leader', 'bi-unopposed']);
  });

  it('bi-unopposed: the T-34 is Unopposed Armor (the PSW\'s 20L, TK# 6 at 12 hexes, less its side AF 6)', () => {
    const b = build('bi-unopposed', 'fixture-test');
    const env = b.engine.env(b.s);
    expect(unopposedArmor(env, 'ru').map((p) => p.defId)).toEqual(['ru.T34M41']);
    expect(unopposedArmor(env, 'ge')).toEqual([]);
    expect(checkCases(env, 'ge', 1).map((c) => c.id)).toEqual(['A', 'B', 'C']);
  }, slow(30_000));

  it('bi-check stops on the Russians\' first Integrity Check: +1 (A), -1 (C, the 9-1), -1 (D, the T-34)', () => {
    const b = build('bi-check', 'bi-2');
    expect(b.checks).toHaveLength(1);
    expect(b.checks[0]).toMatchObject({ side: 'ru', losses: 1, base: 9 });
    expect(b.checks[0]!.cases.map((c) => [c.id, c.drm])).toEqual([['A', 1], ['C', -1], ['D', -1]]);
  }, slow(60_000));

  it('bi-regain-bh stops on the question after a leader\'s Battle Hardening', () => {
    const b = build('bi-regain-bh', 'bi-14');
    expect(b.engine.currentDecision(b.s)).toMatchObject({ kind: INTEGRITY_REGAIN_DECISION, data: { trigger: 'hardening' } });
  }, slow(120_000));

  it('bi-no-leader stops where a side has no Good Order leader on the map: its next check takes Case E', () => {
    const b = build('bi-no-leader', 'bi-1');
    const side = b.s.sides.find((x) => bestGoodOrderLeadership(b.engine.env(b.s), x) === null)!;
    expect(side).toBeDefined();
    expect(checkCases(b.engine.env(b.s), side, 1).map((c) => c.id)).toContain('E');
  }, slow(120_000));
});
