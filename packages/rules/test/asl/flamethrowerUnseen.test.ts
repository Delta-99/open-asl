import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ5_DEF, CZ5_DEF_ID, CZ_DEF, CZ_DEF_ID, FT_CONCEALED_VEHICLE, FT_HIDDEN_VEHICLE, aslConcealmentModules, aslCoreModules, hiddenUnitsModule, piecesModule, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { makeEngine, type PieceSpec } from '../fixtures';
import { seatStream, seatView, testFire } from './helpers';

/*
 * A FT predesignating a vehicle the firer cannot see (ASLRB A22.34 with its Q&A; A12.2, A12.3, A12.1 footnote 18):
 * - "Can a concealed AFV be pre-designated as a target for a FT attack against it? Yes" (Q&A [K33] to A22.34): the firer names
 *   the 5/8" "?" stack by its Location. The TK DR is made with Case K's +2 (C7.344, C6.2); a vehicle beneath loses its "?" as to a hit (Concealment
 *   Table Case A) and takes the attempt; a 5/8" Dummy stack is removed (A12.11); anything else is unharmed.
 * - "Can a FT firing at a location state that it's targeting a possible HIP vehicle, so to be able to affect and kill it? Yes"
 *   (Q&A [Øydis Wik Maxe] to A22.34): offered at every Location where the card could still let the enemy hold a hidden
 *   vehicle, the TK DR made whether or not one is there; a hidden vehicle is revealed only if affected ("Not unless CE and the
 *   Collateral Attack against the PRC gives a PTC or better"; a kill).
 * Twins: what the German, the Russian and a spectator receive is the same whether or not the vehicle is there, until the
 * attack affects it (A12.1 footnote 18: the referee "reports to the opponent only those moves and attacks which he judges
 * the opponent will be able to see").
 *
 * Board z is Open Ground but for the woods set here. The card lets the Russians hide the T-34 in zK5 or zK3.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, hiddenUnitsModule, testFire];
const scenario = (hide = true) => ({
  firstSide: 'ge',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
  ],
  forces: [{ id: 'ru', side: 'ru', units: [{ def: 'ru.T34M43', count: 1 }], setup: { kind: 'area', description: 'test', hexes: ['zK5', 'zK3'] } }],
  ssr: hide ? [{ module: 'hidden-units', params: { side: 'ru', quota: 1 }, text: 'HIP' }] : [],
});
const woods = (...hexes: string[]): Record<string, HexTerrainSpec> => Object.fromEntries(hexes.map((h) => [h, { terrain: 'woods' }]));
const GE: PieceSpec[] = [
  { id: 'sq', def: 'ge.228c', side: 'ge', hex: 'zK6' },
  { id: 'ft', def: 'ge.FT', side: 'ge', heldBy: 'sq' },
];
const t34 = (hex: string, tags: PieceSpec['tags'] = {}): PieceSpec => ({ id: 't34', def: 'ru.T34M43', side: 'ru', hex, tags: { vca: 3, ca: 3, ...tags } });
const bed = (pieces: PieceSpec[], o: { dice?: number[]; hide?: boolean } = {}) =>
  makeEngine({
    board: 'z',
    scenario: scenario(o.hide) as never,
    modules: ASL,
    startPhase: 'PFPh',
    counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF },
    terrain: woods('zK5', 'zK3'),
    pieces: [...GE, ...pieces],
    seed: 'ftUnseen',
    ...(o.dice ? { dice: o.dice } : {}),
  });
const go = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.submit(s, { side: d.owner, decisionId: d.id, ...a } as Action);
};
const of = (t: { events: unknown[] }, type: string) => (t.events as LoggedEvent[]).filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const atHidden = { units: [], sw: ['ft'], target: 'zK5', vsVehicle: FT_HIDDEN_VEHICLE };
const fireLegal = (engine: Engine, s: GameState) => JSON.stringify(engine.legalActions(s, 'ge').filter((a) => a.type === 'fire').map((a) => a['decl']));
const SEATS = ['ge', 'ru', null] as const;

describe('a FT at a possible hidden vehicle (Q&A to A22.34)', () => {
  it('offered at the card\'s hiding places in range, there or not, never elsewhere; not once the vehicle is accounted for', () => {
    const there = bed([t34('zK5', { hip: true })]);
    const away = bed([t34('zK3', { hip: true })]);
    for (const { engine, state } of [there, away]) {
      expect(engine.validate(state, { type: 'fire', side: 'ge', decisionId: engine.currentDecision(state)!.id, decl: atHidden } as never)).toBeNull();
      // zK3 is three hexes off: beyond the FT's Long Range. zK7 is no hiding place.
      expect(engine.validate(state, { type: 'fire', side: 'ge', decisionId: engine.currentDecision(state)!.id, decl: { ...atHidden, target: 'zK7' } } as never)).toBe('The predesignated vehicle is not in the target hex');
      expect(fireLegal(engine, state)).toContain(JSON.stringify(atHidden));
    }
    expect(fireLegal(there.engine, there.state)).toBe(fireLegal(away.engine, away.state));
    // The T-34 in plain view: the card's one vehicle is accounted for.
    const seen = bed([t34('zK3')]);
    expect(fireLegal(seen.engine, seen.state)).not.toContain(FT_HIDDEN_VEHICLE);
    // No card rule to hide one: never.
    const none = bed([], { hide: false });
    expect(fireLegal(none.engine, none.state)).not.toContain(FT_HIDDEN_VEHICLE);
  });

  it('twins: a TK DR that does not affect it tells no seat anything; the same streams and views whether or not it is there', () => {
    // TK 8 front (VCA 3 faces zK6) +2 Case K: DR 5+4 = 9, +2 = 11: no effect; Buttoned Up, no Collateral.
    const A = bed([t34('zK5', { hip: true })], { dice: [5, 4] });
    const B = bed([t34('zK3', { hip: true })], { dice: [5, 4] });
    const ta = go(A.engine, A.state, { type: 'fire', decl: atHidden });
    const tb = go(B.engine, B.state, { type: 'fire', decl: atHidden });
    for (const seat of SEATS.filter((s) => s !== 'ru')) {
      expect(seatStream(A.engine, A.state, ta.events, seat), String(seat)).toBe(seatStream(B.engine, B.state, tb.events, seat));
      expect(seatView(A.engine, ta.state, seat), String(seat)).toBe(seatView(B.engine, tb.state, seat));
    }
    expect(ta.state.pieces['t34']!.tags['hip']).toBe(true);
    expect(of(ta, 'sk3.toKill')).toEqual([]);
    expect(of(ta, 'asl.ft.unseen')).toEqual([{ ft: 'ft', target: 'zK5', kind: 'hidden' }]);
    // The FT has fired either way, its DR made.
    for (const t of [ta, tb]) expect([t.state.pieces['ft']!.tags['fire'], of(t, 'dice.rolled').length]).toEqual(['prep', 1]);
    // The Russian's own view differs only in where his T-34 is.
    expect(seatStream(A.engine, A.state, ta.events, 'ru')).toBe(seatStream(B.engine, B.state, tb.events, 'ru'));
  });

  it('affected, it is revealed: a kill (TK 8 +2 Case K on the DR), or a CE crew hit by the Collateral Attack', () => {
    const kill = bed([t34('zK5', { hip: true })], { dice: [3, 3] });
    const t = go(kill.engine, kill.state, { type: 'fire', decl: atHidden });
    expect(of(t, 'sk2.hip.unitRevealed')).toMatchObject([{ unit: 't34', reason: 'ft' }]);
    expect(of(t, 'sk3.toKill')[0]).toMatchObject({ target: 't34', finalTk: 8, dr: [3, 3], drm: 2, result: 'kill' });
    expect(t.state.pieces['t34']!.tags['wreck']).toBe(true);
    // DR 5+4 = 9 (+2: no effect); CE: 9 + 2 on the 24 column hits the crew.
    const ce = bed([t34('zK5', { hip: true, ce: true })], { dice: [5, 5, 1, 1] });
    const u = go(ce.engine, ce.state, { type: 'fire', decl: atHidden });
    expect(of(u, 'sk3.collateral')).toHaveLength(1);
    expect(of(u, 'sk2.hip.unitRevealed')).toHaveLength(1);
    expect(u.state.pieces['t34']!.tags['hip']).toBeUndefined();
  });
});

describe('a FT predesignating a concealed AFV (Q&A [K33] to A22.34)', () => {
  const cz5 = (id: string, hex: string, tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def: CZ5_DEF_ID, side: 'ru', hex, tags });
  /** A 5/8" Dummy stack's "?" claiming a vehicle placed with the T-34's VCA (A12.11; Q&A [K33] to A2.9, A12.3 & C3.2). */
  const claim = { czClaim: 'vehicle', czCa: 3 };
  const TWINS: Record<string, PieceSpec[]> = {
    vehicle: [cz5('q1', 'zK5'), t34('zK5', { concealed: true })],
    dummy: [cz5('q1', 'zK5', claim), cz5('q2', 'zK5', claim)],
  };
  const fireAtCz = { units: [], sw: ['ft'], target: 'zK5', vsVehicle: FT_CONCEALED_VEHICLE };

  it('the 5/8" "?" is offered and may be named, by its Location; identical to every seat until the TK DR is resolved', () => {
    const A = bed(TWINS['vehicle']!, { hide: false, dice: [5, 4] });
    const B = bed(TWINS['dummy']!, { hide: false, dice: [5, 4] });
    expect(fireLegal(A.engine, A.state)).toContain(JSON.stringify(fireAtCz));
    expect(fireLegal(A.engine, A.state)).toBe(fireLegal(B.engine, B.state));
    for (const seat of SEATS.filter((s) => s !== 'ru')) expect(seatView(A.engine, A.state, seat)).toBe(seatView(B.engine, B.state, seat));
    const ta = go(A.engine, A.state, { type: 'fire', decl: fireAtCz });
    const tb = go(B.engine, B.state, { type: 'fire', decl: fireAtCz });
    const head = (e: Engine, s: GameState, t: { events: LoggedEvent[] }, seat: string | null) => {
      const all = JSON.parse(seatStream(e, s, t.events, seat)) as { type: string }[];
      return JSON.stringify(all.slice(0, all.findIndex((x) => x.type === 'dice.rolled') + 1));
    };
    for (const seat of SEATS.filter((s) => s !== 'ru')) expect(head(A.engine, A.state, ta, seat)).toBe(head(B.engine, B.state, tb, seat));
    // The vehicle loses its "?" to the attempt (Case A) and takes it: TK 8 front +2 Case K: 9 + 2 = 11, no effect.
    expect(of(ta, 'sk3.toKill')[0]).toMatchObject({ target: 't34', drm: 2, result: 'none' });
    expect(ta.state.pieces['t34']!.tags['concealed']).toBeUndefined();
    // The Dummy stack is removed.
    expect(of(tb, 'asl.cz.dummyRemoved')).toHaveLength(1);
    expect(tb.state.pieces['q1']?.loc.kind ?? 'gone').not.toBe('hex');
  });

  it('beneath the "?" no vehicle (Infantry): unharmed, the FT spent', () => {
    const { engine, state } = bed([cz5('q1', 'zK5'), { id: 'r', def: 'ru.447', side: 'ru', hex: 'zK5', tags: { concealed: true } }], { hide: false, dice: [2, 2] });
    const t = go(engine, state, { type: 'fire', decl: fireAtCz });
    expect(of(t, 'asl.cz.noVehicle')).toHaveLength(1);
    expect(of(t, 'sk3.toKill')).toEqual([]);
    expect(t.state.pieces['r']!.tags['broken']).toBeUndefined();
    expect(t.state.pieces['ft']!.tags['fire']).toBe('prep');
  });
});

describe('across turns', () => {
  /** Play on, each side ending its phase or passing, until `until` holds. */
  function playUntil(engine: Engine, state: GameState, until: (s: GameState) => boolean, steps = 300): GameState {
    let s = state;
    for (let i = 0; i < steps && !until(s); i++) {
      const d = engine.currentDecision(s)!;
      const options = engine.legalActions(s, d.owner);
      const pick = options.find((x) => x.type === 'endPhase') ?? options.find((x) => x.type === 'defPass') ?? options.find((x) => x.type === 'move.end') ?? options.find((x) => /pass|decline|no/i.test(String(x['answer'] ?? x.type))) ?? options[0]!;
      s = engine.submit(s, pick).state;
    }
    return s;
  }

  it('a FT spent on a possible hidden vehicle fires again in the next German Player Turn, where it is offered again; the T-34 stays hidden', () => {
    const { engine, state } = bed([t34('zK5', { hip: true })], { dice: [5, 4, ...Array(200).fill(3)] });
    const t = go(engine, state, { type: 'fire', decl: atHidden });
    expect(t.state.pieces['sq']!.tags['ftDcUsed']).toBe('ft');
    // Within the Player Turn the FT has fired: refused.
    expect(engine.validate(t.state, { type: 'fire', side: 'ge', decisionId: engine.currentDecision(t.state)!.id, decl: atHidden } as never)).not.toBeNull();
    const next = playUntil(engine, t.state, (s) => s.turn === 2 && s.attacker === 'ge' && s.phase === 'PFPh');
    expect([next.turn, next.attacker, next.phase]).toEqual([2, 'ge', 'PFPh']);
    for (const id of ['ft', 'sq']) expect([next.pieces[id]!.tags['fire'], next.pieces[id]!.tags['ftDcUsed'], next.pieces[id]!.tags['firedSw']], id).toEqual([undefined, undefined, undefined]);
    expect(next.pieces['t34']!.tags['hip']).toBe(true);
    expect(engine.validate(next, { type: 'fire', side: 'ge', decisionId: engine.currentDecision(next)!.id, decl: atHidden } as never)).toBeNull();
    expect(fireLegal(engine, next)).toContain(FT_HIDDEN_VEHICLE);
  });
});
