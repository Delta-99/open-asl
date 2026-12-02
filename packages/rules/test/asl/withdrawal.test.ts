import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import {
  aslCoreModules,
  ccAttackPreview,
  ccDefensiveGroup,
  fortCounters,
  piecesModule,
  turnModule,
  withdrawCandidates,
  withdrawDestinations,
  type FortPlacement,
  type HexTerrainSpec,
  type ScenarioDef,
} from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Withdrawal from Melee, Infiltration and Ambush Withdrawal (ASLRB A11.2, A11.21, A11.22, A11.41, A11.16, A4.43, A10.4,
 * A19.12, B28.411), with the Comprehensive Example's K4, G5 and J2 Locations. Board u is Open Ground unless stated; the
 * Germans are the ATTACKER.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };

const testModule: RuleModule = {
  id: 'test.wd',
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

function game(pieces: PieceSpec[], opts: { dice?: number[]; startPhase?: string; terrain?: Record<string, HexTerrainSpec>; hexMarkers?: Record<string, Record<string, unknown>>; tables?: Parameters<typeof makeEngine>[0]['tables']; noQuarter?: boolean } = {}) {
  return makeEngine({
    board: 'u',
    // `noQuarter`: the Germans invoked No Quarter (A20.3): no Russian surrenders to them.
    scenario: opts.noQuarter ? { ...GE_RU, ssr: [{ module: 'no-quarter', params: { side: 'ge' }, text: 'No Quarter' }] } : GE_RU,
    modules: ASL,
    extra: [testModule],
    startPhase: opts.startPhase ?? 'APh',
    pieces,
    ...(opts.terrain ? { terrain: opts.terrain } : {}),
    ...(opts.dice ? { dice: opts.dice } : {}),
    ...(opts.hexMarkers ? { hexMarkers: opts.hexMarkers } : {}),
    ...(opts.tables ? { tables: opts.tables } : {}),
  });
}
const ge = (id: string, def = 'ge.467', hex = 'uO5', tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def, side: 'ge', hex, tags });
const ru = (id: string, def = 'ru.447', hex = 'uO5', tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def, side: 'ru', hex, tags });
const MELEE = { uO5: { melee: true } };
const ev = <T,>(events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as T);
const kind = (engine: Engine, s: GameState) => engine.currentDecision(s)?.kind;
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => engine.validate(s, { side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id, ...a } as never);

/** From the APh into the CCPh: the first decision there. */
const toCc = (engine: Engine, s: GameState) => act(engine, s, { type: 'endPhase' }).state;
/** Ends announcements and arrangements until a declaration (or another decision) is asked. */
function toDeclare(engine: Engine, s0: GameState): GameState {
  let s = s0;
  for (let i = 0; i < 10 && ['ccAnnounce', 'ccArrange', 'ccHex'].includes(kind(engine, s) ?? ''); i++) {
    const legal = engine.legalActions(s, engine.currentDecision(s)!.owner);
    s = act(engine, s, legal.find((a) => a.type === 'cc.announced' || a.type === 'cc.arranged' || a.type === 'cc.chooseHex')!).state;
  }
  return s;
}
/** Plays the rest of the Player Turn and the next one's opening phases, every choice the plain one, until `pred` holds. */
function playUntil(engine: Engine, s0: GameState, pred: (s: GameState) => boolean, prefer: string[] = []): GameState {
  let s = s0;
  for (let i = 0; i < 400 && !pred(s); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const pick =
      prefer.map((t) => legal.find((a) => a.type === t)).find(Boolean) ??
      legal.find((a) => ['defPass', 'move.end', 'endPhase', 'cc.announced', 'cc.arranged', 'cc.stay', 'rally.done', 'rout.volBreakDone', 'advance.done'].includes(a.type)) ??
      legal.find((a) => a.type === 'cc.declare' && (a['attacks'] as unknown[]).length === 0) ??
      legal[0]!;
    s = act(engine, s, pick).state;
  }
  return s;
}

describe('A11.2: the announcement, the Withdrawal DRM, the destination (the K4 example)', () => {
  // K4: the German 4-6-7 and 8-1 in Melee with the Russian 4-4-7 and 5-2-7 since the last Player Turn.
  const k4 = (dice: number[] = []) => game([ge('g'), ge('l', 'ge.L81'), ru('r1'), ru('r2', 'ru.527')], { dice, hexMarkers: MELEE });

  it('the ATTACKER announces first; the 8-1 withdraws with the 4-6-7 covering: -1 against him, 0 against the squad, in one 3:2 attack', () => {
    const { engine, state } = k4();
    let s = toCc(engine, state);
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'ccAnnounce', owner: 'ge' });
    s = act(engine, s, { type: 'cc.announce', unit: 'l', as: 'withdraw', keep: [] }).state;
    s = act(engine, s, { type: 'cc.announced' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'ccAnnounce', owner: 'ru' });
    s = toDeclare(engine, s);
    const env = engine.env(s);
    // "Since the leader is Withdrawing it cannot defend with the 4-6-7".
    expect(ccDefensiveGroup(env, 'g')).toEqual(['g']);
    expect(ccDefensiveGroup(env, 'l')).toEqual(['l']);
    // He makes no CC attack (A11.2).
    expect(check(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g', 'l'], targets: ['r1'] }] })).toMatch(/withdrawing: a withdrawing unit makes no CC attack/);
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['r1'] }] }).state;
    const both = ccAttackPreview(engine.env(s), 'uO5', 'ru', { attackers: ['r1', 'r2'], targets: ['g', 'l'] });
    expect([both.attackFp, both.defenseFp, both.odds, both.drm]).toEqual([9, 5, '3:2', 0]);
    expect(both.drmNotes.map((n) => n.label)).toEqual(['-2 vs Withdrawing, +1 covering (A11.2) (1 of the 2 targets)']);
    // "the Russian could have attacked them separately, 1:1 vs the squad and 4:1 vs the leader with the same DRM".
    expect(ccAttackPreview(engine.env(s), 'uO5', 'ru', { attackers: ['r1'], targets: ['g'] }).odds).toBe('1:1');
    const lone = ccAttackPreview(engine.env(s), 'uO5', 'ru', { attackers: ['r2'], targets: ['l'] });
    expect([lone.odds, lone.drmNotes.map((n) => n.label)]).toEqual(['4:1', ['-2 vs Withdrawing, +1 covering (A11.2)']]);
  });

  it('the attacks resolved, the 8-1 withdraws into a Location of his choice; the squads stay in Melee', () => {
    const { engine, state } = k4([6, 5, 6, 5]);
    let s = act(engine, toCc(engine, state), { type: 'cc.announce', unit: 'l', as: 'withdraw', keep: [] }).state;
    s = toDeclare(engine, act(engine, s, { type: 'cc.announced' }).state);
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['r1'] }] }).state;
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['r1', 'r2'], targets: ['g', 'l'] }] }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'ccWithdraw', owner: 'ge', data: { reason: 'end' } });
    // Every adjacent Location: none holds a Known enemy unit.
    expect(withdrawDestinations(engine.env(s), ['l']).map((d) => d.to)).toEqual(['uN4', 'uN5', 'uO4', 'uO6', 'uP4', 'uP5']);
    // Bound to go: no staying.
    expect(check(engine, s, { type: 'cc.stay' })).toMatch(/must withdraw \(ASLRB A11.2\)/);
    const t = act(engine, s, { type: 'cc.withdraw', unit: 'l', to: 'uO4' });
    expect(ev(t.events, 'asl.cc.withdrew')).toEqual([{ from: 'uO5', to: 'uO4', units: ['l'], reason: 'announced', outcome: 'withdrew' }]);
    expect(t.state.pieces['l']!.loc).toEqual({ kind: 'hex', hex: 'uO4' });
    expect(t.state.hexMarkers['uO5']?.['melee']).toBe(true);
  });

  it('refused, with the reason: pinned, Disrupted, advanced into this CC this Player Turn', () => {
    const { engine, state } = game([ge('g'), ge('gp', 'ge.467', 'uO5', { pinned: true }), ge('gn', 'ge.467', 'uO5', { advancedInto: 'uO5' }), ru('r'), ru('rd', 'ru.426', 'uO5', { broken: true, disrupted: true })], { hexMarkers: MELEE });
    const s = toCc(engine, state);
    expect(check(engine, s, { type: 'cc.announce', unit: 'gp', as: 'withdraw', keep: [] })).toBe('Pinned: may not Withdraw from Melee (ASLRB A11.2)');
    expect(check(engine, s, { type: 'cc.announce', unit: 'gn', as: 'withdraw', keep: [] })).toMatch(/Advanced into this CC this Player Turn/);
    expect(check(engine, s, { type: 'cc.announce', unit: 'g', as: 'withdraw', keep: [] })).toBeNull();
    const r = toDeclare(engine, act(engine, s, { type: 'cc.announced' }).state);
    void r;
    const s2 = act(engine, s, { type: 'cc.announced' }).state;
    expect(check(engine, s2, { type: 'cc.announce', unit: 'rd', as: 'withdraw', keep: [] })).toBe('Disrupted: may never Withdraw from Melee (ASLRB A11.2)');
  });

  it('a withdrawer carries no more than its IPC (A11.21): what it will not carry is dropped as it is announced (A4.43)', () => {
    const { engine, state } = game([ge('g'), ru('r'), { id: 'mmg', def: 'ru.MMG', side: 'ru', heldBy: 'r' }], { hexMarkers: MELEE });
    let s = act(engine, toCc(engine, state), { type: 'cc.announced' }).state;
    expect(engine.legalActions(s, 'ru').filter((a) => a.type === 'cc.announce' && a['as'] === 'withdraw')).toEqual([expect.objectContaining({ unit: 'r', keep: [] })]);
    expect(check(engine, s, { type: 'cc.announce', unit: 'r', as: 'withdraw', keep: ['mmg'] })).toMatch(/IPC \(3 PP here\)/);
    s = act(engine, s, { type: 'cc.announce', unit: 'r', as: 'withdraw', keep: [] }).state;
    const t = act(engine, s, { type: 'cc.announced' });
    expect(ev(t.events, 'asl.cc.announced')).toEqual([{ hex: 'uO5', side: 'ru', withdraw: ['r'], forced: [], solo: [], dropped: ['mmg'] }]);
    expect(t.state.pieces['mmg']!.loc).toEqual({ kind: 'hex', hex: 'uO5' });
  });

  it('never into a Location holding a Known enemy unit (A11.21)', () => {
    const { engine, state } = game([ge('g'), ge('g2', 'ge.467', 'uO4'), ru('r')], { hexMarkers: MELEE });
    const s = toCc(engine, state);
    expect(withdrawDestinations(engine.env(s), ['r']).map((d) => d.to)).not.toContain('uO4');
  });
});

describe('A11.21: what a withdrawal meets', () => {
  it('into a hidden enemy unit (the G5 example): eliminated, and the hidden unit is placed on the map', () => {
    const { engine, state } = game([ge('g'), ru('r'), ru('hid', 'ru.447', 'uO4', { hip: true })], { dice: [6, 5, 6, 5], hexMarkers: MELEE });
    let s = act(engine, toCc(engine, state), { type: 'cc.announce', unit: 'g', as: 'withdraw', keep: [] }).state;
    s = toDeclare(engine, act(engine, s, { type: 'cc.announced' }).state);
    // The German does not know of it: the Location is lit for him.
    expect(withdrawDestinations(engine.env(s), ['g']).map((d) => d.to)).toContain('uO4');
    // The withdrawing German has no attack to declare (A11.2): the Russian declares.
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'ccDeclare', owner: 'ru' });
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['r'], targets: ['g'] }] }).state;
    const t = act(engine, s, { type: 'cc.withdraw', unit: 'g', to: 'uO4' });
    expect(t.state.pieces['g']!.loc.kind).toBe('eliminated');
    expect(t.state.pieces['hid']!.tags['hip']).toBeUndefined();
    expect(ev(t.events, 'asl.cc.withdrew')).toEqual([expect.objectContaining({ to: 'uO4', units: ['g'], outcome: 'hidden', revealed: ['hid'] })]);
  });

  it('mines attack a withdrawing unit entering a minefield hex (B28.411)', () => {
    // A 6 factor minefield in uO4; the German withdraws there after a quiet CC (6+5 each) and takes the attack: 6+6, no effect.
    const { engine, state } = game([ge('g'), ru('r')], { dice: [6, 5, 6, 5, 6, 6], hexMarkers: MELEE });
    let s = act(engine, state, { type: 'test.fortPlace', fortSide: 'ru', counters: [{ kind: 'mines', hex: 'uO4', hidden: true, mines: { ap: 6 } }] }).state;
    s = act(engine, toCc(engine, s), { type: 'cc.announce', unit: 'g', as: 'withdraw', keep: [] }).state;
    s = toDeclare(engine, act(engine, s, { type: 'cc.announced' }).state);
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['r'], targets: ['g'] }] }).state;
    const t = act(engine, s, { type: 'cc.withdraw', unit: 'g', to: 'uO4' });
    expect(ev<{ hex: string; way: string; units: string[] }>(t.events, 'asl.mines.attack')).toEqual([expect.objectContaining({ hex: 'uO4', way: 'enter', units: ['g'] })]);
    expect(t.state.pieces['g']!.loc).toEqual({ kind: 'hex', hex: 'uO4' });
  });
});

describe('A11.16: broken units in Melee', () => {
  it('a broken unit is bound to Withdraw: entered at once, never stood down', () => {
    const { engine, state } = game([ge('g'), ru('r', 'ru.447', 'uO5', { broken: true })], { dice: [6, 5], hexMarkers: MELEE });
    const s = act(engine, toCc(engine, state), { type: 'cc.announced' }).state;
    expect(kind(engine, s)).toBe('ccDeclare');
    expect((s.ext['asl.cc'] as { ann: Record<string, { forced: string[] }> }).ann['uO5']!.forced).toEqual(['r']);
    // -2 broken, -2 Withdrawing (the J2 example's "-4").
    expect(ccAttackPreview(engine.env(s), 'uO5', 'ge', { attackers: ['g'], targets: ['r'] }).drmNotes.map((n) => n.label)).toEqual(['-2 vs broken', '-2 vs Withdrawing (A11.2)']);
    const t = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['r'] }] });
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: 'ccWithdraw', owner: 'ru' });
    const out = act(engine, t.state, { type: 'cc.withdraw', unit: 'r', to: 'uN5' }).state;
    expect(out.pieces['r']!.loc).toEqual({ kind: 'hex', hex: 'uN5' });
    expect(out.hexMarkers['uO5']?.['melee']).toBeUndefined();
  });

  it('with nowhere to go it stays, and is eliminated at the end of the CCPh for Failure to Rout', () => {
    const ring = ['uN4', 'uN5', 'uO4', 'uO6', 'uP4', 'uP5'].map((h, i) => ge(`e${i}`, 'ge.467', h));
    const { engine, state } = game([ge('g'), ...ring, ru('r', 'ru.447', 'uO5', { broken: true })], { dice: [6, 5], hexMarkers: MELEE });
    let s = act(engine, toCc(engine, state), { type: 'cc.announced' }).state;
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['r'] }] }).state;
    expect(s.phase).not.toBe('CCPh');
    expect(s.pieces['r']!.loc.kind).toBe('eliminated');
  });

  it('a broken unit first caught in CC this CCPh survives to the next (the J2 example), and must withdraw then', () => {
    const { engine, state } = game([ge('g', 'ge.467', 'uO5', { advancedInto: 'uO5' }), ru('r', 'ru.447', 'uO5', { broken: true })], { dice: [6, 5, 6, 5], hexMarkers: { uO5: { cc: true } } });
    let s = toDeclare(engine, toCc(engine, state));
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['r'] }] }).state;
    expect(s.phase).not.toBe('CCPh');
    expect(s.pieces['r']!.loc.kind).toBe('hex');
    expect(s.hexMarkers['uO5']?.['melee']).toBe(true);
    // It does not rout in the RtPh (Melee), and in the next CCPh it must withdraw.
    s = playUntil(engine, s, (x) => x.phase === 'CCPh' && x.attacker === 'ru');
    expect(s.pieces['r']!.loc).toMatchObject({ hex: 'uO5' });
    expect((s.ext['asl.cc'] as { ann: Record<string, { forced: string[] }> }).ann['uO5']!.forced).toEqual(['r']);
  });

  it('a Disrupted unit first caught in CC this CCPh is not eliminated at its end; one that began it in Melee is (A19.12, A11.16)', () => {
    // Facing No Quarter: else it would surrender to the German sharing its Location (A19.12, A20.3).
    const fresh = game([ge('g', 'ge.467', 'uO5', { advancedInto: 'uO5' }), ru('r', 'ru.426', 'uO5', { broken: true, disrupted: true })], { dice: [6, 5], hexMarkers: { uO5: { cc: true } }, noQuarter: true });
    let s = toDeclare(fresh.engine, toCc(fresh.engine, fresh.state));
    s = act(fresh.engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['r'] }] }).state;
    expect(s.pieces['r']!.loc.kind).toBe('hex');
    const old = game([ge('g'), ru('r', 'ru.426', 'uO5', { broken: true, disrupted: true })], { dice: [6, 5], hexMarkers: MELEE });
    s = toDeclare(old.engine, toCc(old.engine, old.state));
    s = act(old.engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['r'] }] }).state;
    expect(s.pieces['r']!.loc.kind).toBe('eliminated');
  });

  it('a broken withdrawer Reduced in the CCPh does not withdraw (A11.2 "not eliminated/reduced/captured"), and is eliminated at its end (A11.16)', () => {
    // The 4-6-7 attacks the broken 4-4-7 at 1:1 (kill 5) with -4: 6+3 = 9, -4 = 5, Casualty Reduction.
    const { engine, state } = game([ge('g'), ru('r', 'ru.447', 'uO5', { broken: true })], { dice: [6, 3], hexMarkers: MELEE });
    let s = act(engine, toCc(engine, state), { type: 'cc.announced' }).state;
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['r'] }] }).state;
    expect(s.phase).not.toBe('CCPh');
    expect(s.pieces['r']!.loc.kind).toBe('eliminated');
  });
});

describe('A11.22: Infiltration', () => {
  it("K4's Original 12: the Russian may withdraw either or both squads; the 4-4-7 goes and the 5-2-7 attacks at 1:1 with the same DRM", () => {
    // The German 4-6-7 rolls 6+6 against the 4-4-7; the 5-2-7 then rolls 5+5.
    const { engine, state } = game([ge('g'), ge('l', 'ge.L81'), ru('r1'), ru('r2', 'ru.527')], { dice: [6, 6, 5, 5], hexMarkers: MELEE });
    let s = act(engine, toCc(engine, state), { type: 'cc.announce', unit: 'l', as: 'withdraw', keep: [] }).state;
    s = toDeclare(engine, act(engine, s, { type: 'cc.announced' }).state);
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['r1'] }] }).state;
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['r1', 'r2'], targets: ['g', 'l'] }] }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'ccWithdraw', owner: 'ru', data: { reason: 'infiltration', dr: 12 } });
    expect(withdrawCandidates(engine.env(s), engine.currentDecision(s)).map((c) => c.unit)).toEqual(['r1', 'r2']);
    s = act(engine, s, { type: 'cc.withdraw', unit: 'r1', to: 'uO6' }).state;
    const t = act(engine, s, { type: 'cc.stay' });
    const attack = ev<{ side: string; odds: string; drm: number; targetDrm: Record<string, number>; attack: { attackers: string[] } }>(t.events, 'sk1.cc.attack').find((a) => a.side === 'ru')!;
    expect(attack).toMatchObject({ odds: '1:1', drm: 0, targetDrm: { l: -1 }, attack: { attackers: ['r2'] } });
  });

  it("an ATTACKER's Original 2 that eliminates every enemy: it withdraws without being attacked back, the Location still its Control", () => {
    // The 4-6-7 rolls 1+1 against the 4-4-7 (1:1): eliminated; the Leader Creation dr (6) creates no one.
    const { engine, state } = game([ge('g'), ge('g2', 'ge.467', 'uO5'), ru('r')], { dice: [1, 1, 6, 4, 4], hexMarkers: MELEE });
    let s = toDeclare(engine, toCc(engine, state));
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['r'] }] }).state;
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['r'], targets: ['g2'] }] }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'ccWithdraw', owner: 'ge', data: { reason: 'infiltration', dr: 2 } });
    expect(s.pieces['r']!.loc.kind).toBe('eliminated');
    expect(withdrawCandidates(engine.env(s), engine.currentDecision(s)).map((c) => c.unit)).toEqual(['g']);
    const t = act(engine, s, { type: 'cc.withdraw', unit: 'g', to: 'uO6' });
    // The Russian's attack was on g2 and still stands: rolled on 4+4, no effect; g was never its target.
    expect(ev<{ side: string }>(t.events, 'sk1.cc.attack').filter((a) => a.side === 'ru')).toHaveLength(1);
    expect(t.state.pieces['g']!.loc).toEqual({ kind: 'hex', hex: 'uO6' });
  });

  it('a unit attacked by an Original 12 but pinned may not withdraw (Q&A to A11.22)', () => {
    const { engine, state } = game([ge('g'), ru('r', 'ru.447', 'uO5', { pinned: true }), ru('r2')], { dice: [6, 6, 6, 5], hexMarkers: MELEE });
    let s = toDeclare(engine, toCc(engine, state));
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['r'] }] }).state;
    s = act(engine, s, { type: 'cc.declare', attacks: [] }).state;
    expect(withdrawCandidates(engine.env(s), engine.currentDecision(s)).map((c) => c.unit)).toEqual(['r2']);
  });

  it("in sequential CC too: the vehicle's Original 12 lets the Infantry it attacked withdraw (the H3 example)", () => {
    const { engine, state } = game([{ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uO5', tags: { vca: 0, ca: 0 } }, { id: 'pzc', def: 'ge.pzivf2.cmg', side: 'ge', heldBy: 'pz' }, ru('r')], { dice: [6, 6], hexMarkers: MELEE });
    let s = toDeclare(engine, toCc(engine, state));
    s = act(engine, s, { type: 'cc.declare', attacks: [] }).state;
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['pz'], targets: ['r'] }] }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'ccWithdraw', owner: 'ru', data: { reason: 'infiltration', dr: 12 } });
    const t = act(engine, s, { type: 'cc.withdraw', unit: 'r', to: 'uO6' });
    expect(t.state.pieces['r']!.loc).toEqual({ kind: 'hex', hex: 'uO6' });
  });
});

describe('A11.41: Ambush Withdrawal', () => {
  // The German advanced into the woods; his Ambush dr 1 against the Russian 6.
  const g5 = (dice: number[]) => game([ge('g', 'ge.247', 'uO5', { advancedInto: 'uO5' }), ru('r')], { dice, terrain: { uO5: { terrain: 'woods' } }, hexMarkers: { uO5: { cc: true } } });

  it('the G5 example: the ambusher declines CC altogether by withdrawing at once; nobody attacks it', () => {
    const { engine, state } = g5([1, 6]);
    const s = toDeclare(engine, toCc(engine, state));
    expect(s.ext['sk1.cc']).toMatchObject({ ambusher: 'ge', step: 'ambusher' });
    const t = act(engine, s, { type: 'cc.withdraw', unit: 'g', to: 'uP5' });
    expect(ev(t.events, 'asl.cc.withdrew')).toEqual([expect.objectContaining({ reason: 'ambush', units: ['g'], to: 'uP5' })]);
    expect(ev(t.events, 'sk1.cc.attack')).toEqual([]);
    expect(t.state.phase).not.toBe('CCPh');
  });

  it('or after resolving its CC, before Melee; the ambushed side may not', () => {
    const { engine, state } = g5([1, 6, 6, 5, 6, 5]);
    let s = toDeclare(engine, toCc(engine, state));
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['r'] }] }).state;
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['r'], targets: ['g'] }] }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'ccWithdraw', owner: 'ge', data: { reason: 'end' } });
    expect(withdrawCandidates(engine.env(s), engine.currentDecision(s))).toEqual([expect.objectContaining({ unit: 'g', must: false, reason: 'ambush' })]);
    const t = act(engine, s, { type: 'cc.stay' });
    expect(t.state.hexMarkers['uO5']?.['melee']).toBe(true);
  });
});

describe('Across turns', () => {
  it('a Withdrawal: the leader that withdrew moves, fires and is fired on next Player Turn; no CC record is left', () => {
    const { engine, state } = game([ge('g'), ge('l', 'ge.L81'), ru('r1'), ru('r2', 'ru.527'), ru('far', 'ru.447', 'uO2')], { dice: [6, 5, 6, 5], hexMarkers: MELEE });
    let s = act(engine, toCc(engine, state), { type: 'cc.announce', unit: 'l', as: 'withdraw', keep: [] }).state;
    s = toDeclare(engine, act(engine, s, { type: 'cc.announced' }).state);
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['r1'] }] }).state;
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['r1', 'r2'], targets: ['g', 'l'] }] }).state;
    s = act(engine, s, { type: 'cc.withdraw', unit: 'l', to: 'uO4' }).state;
    expect(s.ext['sk1.cc']).toBeUndefined();
    expect(s.ext['asl.cc']).toBeUndefined();
    // The Russian Player Turn: the leader in uO3 may be fired on; the next German MPh he moves.
    s = playUntil(engine, s, (x) => x.attacker === 'ru' && x.phase === 'PFPh');
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'fire' && (a['decl'] as { target: string }).target === 'uO4')).toBe(true);
    s = playUntil(engine, s, (x) => x.attacker === 'ge' && x.phase === 'MPh');
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.start' && (a['units'] as string[]).includes('l'))).toBe(true);
    for (const p of Object.values(s.pieces)) expect(p.tags['streetFrom']).toBeUndefined();
  });

  it('a broken unit forced out of Melee routs normally in the next RtPh', () => {
    // Facing No Quarter, so it routs rather than surrendering to the German ADJACENT (A20.3, A20.21).
    const { engine, state } = game([ge('g'), ru('r', 'ru.447', 'uO5', { broken: true }), ru('far', 'ru.447', 'uA1')], { dice: [6, 5], hexMarkers: MELEE, noQuarter: true });
    let s = act(engine, toCc(engine, state), { type: 'cc.announced' }).state;
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['r'] }] }).state;
    s = act(engine, s, { type: 'cc.withdraw', unit: 'r', to: 'uO4' }).state;
    // ADJACENT to the unbroken German, it must rout in the Russian RtPh (A10.5).
    s = playUntil(engine, s, (x) => x.attacker === 'ru' && x.phase === 'RtPh');
    expect(engine.legalActions(s, 'ru').some((a) => (a.type === 'rout.step' || a.type === 'rout.designate') && a['unit'] === 'r')).toBe(true);
  });

  it('an Infiltration: the squad that withdrew is an ordinary unit next Player Turn', () => {
    const { engine, state } = game([ge('g'), ru('r'), ru('far', 'ru.447', 'uA1')], { dice: [6, 6, 6, 5], hexMarkers: MELEE });
    let s = toDeclare(engine, toCc(engine, state));
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['r'] }] }).state;
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['r'], targets: ['g'] }] }).state;
    s = act(engine, s, { type: 'cc.withdraw', unit: 'r', to: 'uO6' }).state;
    expect(s.hexMarkers['uO5']?.['melee']).toBeUndefined();
    expect(s.ext['asl.cc']).toBeUndefined();
    s = playUntil(engine, s, (x) => x.attacker === 'ru' && x.phase === 'PFPh');
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'fire' && (a['decl'] as { units: string[] }).units.includes('r'))).toBe(true);
  });
});
