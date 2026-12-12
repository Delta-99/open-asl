import { describe, expect, it } from 'vitest';
import type { Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, SMOKE12, WP_FLAME_EXT, aslConcealmentModules, flamesAt, aslCoreModules, fortifiedModule, fortifiedRevealed, inCoveredArc, moveState, nearestSpine, piecesModule, smoke12Counters, smokeEntryIllegal, smokeTargets, statics, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * WP grenades and the WP NMC (ASLRB A24.3, A24.31, A25.34, A25.46; A10.62 DM; A12.14 Cases A and E; A12.11 Dummies;
 * A12.3 hidden units). Board z, open ground but for the woods and buildings named in each test; Americans against Germans,
 * the Americans moving.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules, ...aslConcealmentModules];
type Terrain = Record<string, HexTerrainSpec>;

function bed(pieces: PieceSpec[], opts: { dice?: number[]; terrain?: Terrain; asl?: boolean; date?: string; phase?: string; first?: string; extra?: RuleModule[]; sides?: { side: string; name: string; nationality: string; elr: number }[]; ec?: string } = {}) {
  return makeEngine({
    board: 'z',
    scenario: {
      firstSide: opts.first ?? 'am',
      ...(opts.ec ? { ec: opts.ec } : {}),
      ...(opts.date ? { date: opts.date } : {}),
      ...(opts.sides ? { sides: opts.sides } : {}),
    } as never,
    modules: opts.asl === false ? SK : ASL,
    startPhase: opts.phase ?? 'MPh',
    pieces,
    counters: { [CZ_DEF_ID]: CZ_DEF },
    terrain: opts.terrain ?? { zK5: { terrain: 'woods' } },
    ...(opts.dice ? { dice: opts.dice } : {}),
    ...(opts.extra ? { extra: opts.extra } : {}),
  });
}
const events = (t: { events: unknown[] }, type: string) => (t.events as LoggedEvent[]).filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const checks = (t: { events: unknown[] }) => Object.fromEntries(events(t, 'sk1.check').map((c) => [c['unit'] as string, c]));
const start = (engine: Engine, s: GameState, units: string[]) => act(engine, s, { type: 'move.start', units }).state;
const wp = (engine: Engine, s: GameState, throws: Record<string, unknown>[]) => act(engine, s, { type: 'move.smoke', throws } as never);
const pass = (engine: Engine, s: GameState) => {
  let x = s;
  for (let i = 0; i < 20 && engine.currentDecision(x)?.owner === 'ge' && engine.currentDecision(x)?.kind === 'firstFire'; i++) x = act(engine, x, { type: 'defPass' }).state;
  return x;
};
const validate = (engine: Engine, s: GameState, a: Record<string, unknown>) => engine.validate(s, { side: 'am', decisionId: engine.currentDecision(s)!.id, ...a } as never);
/** An American 7-6-8 (the test set's SMOKE exponent 3: WP 2). */
const am747 = (id = 'a1', hex = 'zK4'): PieceSpec => ({ id, def: 'am.768', side: 'am', hex });
const far: PieceSpec = { id: 'far', def: 'ge.467', side: 'ge', hex: 'zA10' };

describe('Who places WP grenades (ASLRB A24.3, A25.34, A25.46)', () => {
  it('a U.S. squad with its SMOKE exponent less one; a squad with exponent 1 has WP exponent 0 and is refused', () => {
    const { engine, state } = bed([am747(), { id: 'a2', def: 'am.666', side: 'am', hex: 'zK4' }, far]);
    const env = engine.env(state);
    expect(env.query('unit.wpExponent', { unit: 'a1' }, 0)).toBe(2);
    expect(env.query('unit.wpExponent', { unit: 'a2' }, 0)).toBe(0);
    const s = start(engine, state, ['a1', 'a2']);
    expect(validate(engine, s, { type: 'move.smoke', throws: [{ unit: 'a2', target: 'zK5', wp: true }] })).toMatch(/WP exponent 0/);
    expect(validate(engine, s, { type: 'move.smoke', throws: [{ unit: 'a1', target: 'zK5', wp: true }] })).toBeNull();
  });

  it('British squads only from a 1944 dateline; a German squad never', () => {
    const sides = [
      { side: 'br', name: 'British', nationality: 'br', elr: 3 },
      { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
    ];
    const pieces: PieceSpec[] = [{ id: 'b1', def: 'br.457', side: 'br', hex: 'zK4' }, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zA10' }];
    for (const [date, ok] of [['1 June 1943', false], ['6 June 1944', true], [undefined, false]] as const) {
      const { engine, state } = bed(pieces, { sides, first: 'br', ...(date ? { date } : {}) });
      const s = start(engine, state, ['b1']);
      const why = engine.validate(s, { side: 'br', decisionId: engine.currentDecision(s)!.id, type: 'move.smoke', throws: [{ unit: 'b1', target: 'zK5', wp: true }] } as never);
      if (ok) expect(why, date).toBeNull();
      else expect(why, date).toMatch(/British squads place WP grenades only from 1944 \(ASLRB A25\.46\)/);
    }
    const g = bed([{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK4' }, { id: 'a9', def: 'am.747', side: 'am', hex: 'zA10' }], { first: 'ge' });
    const gs = start(g.engine, g.state, ['g1']);
    expect(g.engine.validate(gs, { side: 'ge', decisionId: g.engine.currentDecision(gs)!.id, type: 'move.smoke', throws: [{ unit: 'g1', target: 'zK5', wp: true }] } as never)).toMatch(/Only U\.S\. squads/);
  });

  it('the Starter Kit has no WP grenades', () => {
    const { engine, state } = bed([am747(), far], { asl: false });
    expect(engine.env(state).query('unit.wpExponent', { unit: 'a1' }, 0)).toBe(0);
    const s = start(engine, state, ['a1']);
    expect(validate(engine, s, { type: 'move.smoke', throws: [{ unit: 'a1', target: 'zK5', wp: true }] })).toMatch(/No WP grenades/);
  });

  it('the "WP…" entry greys with the reason no mover may place WP; the targets carry it per Location', () => {
    const { engine, state } = bed([{ id: 'a2', def: 'am.666', side: 'am', hex: 'zK4' }, far]);
    const s = start(engine, state, ['a2']);
    const env = engine.env(s);
    const ms = moveState(env)!;
    expect(smokeEntryIllegal(env, ms)).toBeNull();
    expect(smokeEntryIllegal(env, ms, { wp: true })).toMatch(/WP exponent 0/);
    const check = (throws: Record<string, unknown>[]) => validate(engine, s, { type: 'move.smoke', throws });
    expect(smokeTargets(env, ms, 'a2', check as never, [], true).every((t) => /WP exponent 0/.test(t.why ?? ''))).toBe(true);
    expect(smokeTargets(env, ms, 'a2', check as never).some((t) => t.why === null)).toBe(true);
  });
});

describe('The WP attempt (ASLRB A24.3, A24.1, A24.11)', () => {
  it('needs a dr ≤ the exponent less one: a ½" +1 WP counter at the Location; a 3 places none', () => {
    const placed = bed([am747(), far], { dice: [2, 6, 6] });
    const t = wp(placed.engine, start(placed.engine, placed.state, ['a1']), [{ unit: 'a1', target: 'zK5', wp: true }]);
    expect(events(t, 'sk1.move.smoke')[0]).toMatchObject({ unit: 'a1', placed: true, wp: true });
    expect(smoke12Counters(t.state.hexMarkers['zK5'])).toEqual([{ kind: 'wp', level: 0 }]);
    const missed = bed([am747(), far], { dice: [3] });
    const m = wp(missed.engine, start(missed.engine, missed.state, ['a1']), [{ unit: 'a1', target: 'zK5', wp: true }]);
    expect(events(m, 'sk1.move.smoke')[0]).toMatchObject({ placed: false });
    expect(m.state.hexMarkers['zK5']?.[SMOKE12]).toBeUndefined();
  });

  it('one SMOKE attempt of either kind per MPh (A24.1; A.16: SMOKE is Smoke and WP)', () => {
    const { engine, state } = bed([am747(), far], { dice: [4] });
    const s = pass(engine, wp(engine, start(engine, state, ['a1']), [{ unit: 'a1', target: 'zK5', wp: true }]).state);
    expect(validate(engine, s, { type: 'move.smoke', throws: [{ unit: 'a1', target: 'zK5' }] })).toMatch(/already attempted Smoke/);
    expect(smokeEntryIllegal(engine.env(s), moveState(engine.env(s))!, { wp: true })).toMatch(/attempted Smoke/);
  });

  it('a stack throws Smoke with one squad and WP with another for the one MF expenditure (A4.2)', () => {
    const { engine, state } = bed([am747('a1'), am747('a2'), far], { dice: [1, 1] });
    const t = wp(engine, start(engine, state, ['a1', 'a2']), [{ unit: 'a1', target: 'zK5' }, { unit: 'a2', target: 'zK5', wp: true }]);
    expect(smoke12Counters(t.state.hexMarkers['zK5'])).toEqual([{ kind: 'smoke', level: 0 }, { kind: 'wp', level: 0 }]);
    expect(moveState(engine.env(t.state))!.spent['a1']).toBe(2);
  });
});

describe('The WP NMC (ASLRB A24.31)', () => {
  const target: PieceSpec[] = [
    { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
    { id: 'g2', def: 'ge.447', side: 'ge', hex: 'zK5', tags: { broken: true } },
  ];

  it('every unit in the WP Location takes a NMC with its TEM as a negative DRM, as it is placed and before Defensive First Fire', () => {
    const { engine, state } = bed([am747(), ...target, far], { dice: [1, 3, 3, 3, 2] });
    const t = wp(engine, start(engine, state, ['a1']), [{ unit: 'a1', target: 'zK5', wp: true }]);
    const c = checks(t);
    expect(Object.keys(c).sort()).toEqual(['g1', 'g2']);
    expect(c['g1']).toMatchObject({ kind: 'MC', dr: 6, final: 5, reason: 'WP NMC', outcome: 'passed' });
    expect((c['g1']!['explain'] as { label: string }[]).map((n) => n.label)).toEqual(['-1 TEM']);
    expect(events(t, 'asl.wp.nmc')[0]).toMatchObject({ loc: 'zK5', side: 'am', source: 'grenade', by: 'a1', units: ['g1', 'g2'] });
    // The NMC comes before the DEFENDER's chance to fire at the expenditure (Q&A [K33] to A8. & A24.1).
    const types = (t.events as LoggedEvent[]).map((e) => e.type);
    expect(types.indexOf('sk1.check')).toBeLessThan(types.lastIndexOf('decision.pushed') === -1 ? Infinity : types.lastIndexOf('decision.pushed'));
    expect(engine.currentDecision(t.state)?.kind).toBe('firstFire');
  });

  it('a broken unit taking it is DM (A10.62 "attacked by CC/WP")', () => {
    const { engine, state } = bed([am747(), ...target, far], { dice: [1, 3, 3, 3, 2] });
    const t = wp(engine, start(engine, state, ['a1']), [{ unit: 'a1', target: 'zK5', wp: true }]);
    expect(t.state.pieces['g2']!.tags['dm']).toBe(true);
    expect(t.state.pieces['g1']!.tags['dm']).toBeUndefined();
  });

  it('a colored 6 is a Critical Hit: the TEM is added instead; a white 6 is not', () => {
    // g1: white 1, colored 6 = 7 +1 TEM = 8 > 7: broken. g2 (broken): white 6, colored 1 = 7 -1 = 6.
    const { engine, state } = bed([am747(), ...target, far], { dice: [1, 1, 6, 6, 1] });
    const t = wp(engine, start(engine, state, ['a1']), [{ unit: 'a1', target: 'zK5', wp: true }]);
    const c = checks(t);
    expect(c['g1']).toMatchObject({ dr: 7, final: 8, outcome: 'broken' });
    expect((c['g1']!['explain'] as { label: string }[]).map((n) => n.label)).toEqual(['+1 TEM (colored 6: Critical Hit: TEM added)']);
    expect(c['g2']).toMatchObject({ dr: 7, final: 6 });
  });

  it('friendly units too: WP into its own Location, the leader checking first and lending his DRM (A24.31; Q&A [K33] to A24.31)', () => {
    const { engine, state } = bed(
      [am747(), { id: 'l1', def: 'am.L91', side: 'am', hex: 'zK4' }, { id: 'h1', def: 'am.336', side: 'am', hex: 'zK4' }, far],
      { dice: [1, 2, 2, 4, 4, 4, 4] },
    );
    const t = wp(engine, start(engine, state, ['a1']), [{ unit: 'a1', target: 'zK4', wp: true }]);
    const order = events(t, 'sk1.check').map((c) => c['unit']);
    expect(order).toEqual(['l1', 'a1', 'h1']);
    expect(checks(t)['a1']).toMatchObject({ final: 7, drm: -1 });
    expect(moveState(engine.env(t.state))!.spent['a1']).toBe(1);
  });

  it('the placer broken by its own WP stops there; the rest of the stack may go on (A7.8)', () => {
    // a1: 6+6 = 12: original 12, Casualty Reduction and broken. a2 passes.
    const { engine, state } = bed([am747('a1'), am747('a2'), far], { dice: [1, 6, 6, 2, 2] });
    const t = wp(engine, start(engine, state, ['a1', 'a2']), [{ unit: 'a1', target: 'zK4', wp: true }]);
    const s = pass(engine, t.state);
    expect(moveState(engine.env(s))!.units).toEqual(['a2']);
    expect(validate(engine, s, { type: 'move.step', to: 'zK3' })).toBeNull();
  });

  it('a non-CE Closed-Topped AFV takes none; a CE one\'s crew checks with the CE DRM; a Gun is not destroyed, its crew checks', () => {
    const { engine, state } = bed(
      [
        am747(),
        { id: 'v1', def: 'ge.pzivf2', side: 'ge', hex: 'zK5', tags: { ca: 0, vca: 0 } },
        { id: 'v2', def: 'ge.pzivf2', side: 'ge', hex: 'zK5', tags: { ca: 0, vca: 0, ce: true } },
        { id: 'c1', def: 'ge.228c', side: 'ge', hex: 'zK5' },
        { id: 'gun', def: 'ge.AT75Lsa', side: 'ge', heldBy: 'c1' },
        far,
      ],
      { dice: [1, 3, 3, 3, 3, 3, 3] },
    );
    const t = wp(engine, start(engine, state, ['a1']), [{ unit: 'a1', target: 'zK5', wp: true }]);
    expect(Object.keys(checks(t))).toEqual(['c1']);
    expect(events(t, 'sk3.vehicle.check').map((c) => c['vehicle'])).toEqual(['v2']);
    expect(t.state.pieces['gun']!.loc.kind).toBe('held');
  });

  it('no NMC for a unit moving into a WP Location later (A24.31 "when the WP is placed")', () => {
    const { engine, state } = bed([am747('a1'), am747('a2', 'zK3'), far], { dice: [1, 3, 3] });
    let s = pass(engine, wp(engine, start(engine, state, ['a1']), [{ unit: 'a1', target: 'zK5', wp: true }]).state);
    s = act(engine, s, { type: 'move.end' }).state;
    s = pass(engine, s);
    s = start(engine, s, ['a2']);
    const t = act(engine, s, { type: 'move.step', to: 'zK4' });
    const t2 = act(engine, pass(engine, t.state), { type: 'move.step', to: 'zK5' });
    expect(events(t2, 'sk1.check')).toHaveLength(0);
    expect(events(t2, 'asl.wp.nmc')).toHaveLength(0);
  });
});

describe('The WP NMC in a Fortified Location (ASLRB A24.31, B23.921)', () => {
  const HOUSE: Terrain = { zK5: { terrain: 'building-stone', buildingId: 'z-F1' } };
  /** The German building zK5 is Fortified, not yet shown to the Americans. */
  const fortified = (s: GameState): GameState => ({ ...s, ext: { ...s.ext, 'sk1.fortified': { side: 'ge', buildings: ['z-F1'], revealed: [], locations: ['zK5'], revealedLocs: [] } } });
  const play = (dice: number[]) => {
    const { engine, state } = bed([am747(), { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' }, far], { dice, terrain: HOUSE, extra: [fortifiedModule] });
    const t = wp(engine, start(engine, fortified(state), ['a1']), [{ unit: 'a1', target: 'zK5', wp: true }]);
    return { c: checks(t)['g1']!, revealed: fortifiedRevealed(engine.env(t.state), 'zK5') };
  };
  it('the +1 applies, and is told of only when it changes the result', () => {
    // 3+3 -3 = 3, -4 = 2: passed either way; the American sees -3.
    const quiet = play([1, 3, 3]);
    expect(quiet.c).toMatchObject({ final: 3, outcome: 'passed' });
    expect((quiet.c['explain'] as { label: string }[]).map((n) => n.label)).toEqual(['-3 TEM']);
    expect(quiet.revealed).toBe(false);
    // 6+5 -3 = 8 fails Morale 7; -4 = 7 pins instead (A7.8): disclosed.
    const told = play([1, 6, 5]);
    expect(told.c).toMatchObject({ final: 7, outcome: 'pinned' });
    expect((told.c['explain'] as { label: string }[]).map((n) => n.label)).toEqual(['-3 TEM', '-1 TEM (Fortified Building)']);
    expect(told.revealed).toBe(true);
  });
});

describe('The WP NMC and concealment (ASLRB A12.14 Cases A and E, A12.11, A12.3)', () => {
  const cz = (id: string, hex: string): PieceSpec => ({ id, def: CZ_DEF_ID, side: 'ge', hex });

  it('concealed units in a Good Order enemy LOS lose their "?" and check; a Dummy stack there is removed', () => {
    const real = bed([am747(), cz('q1', 'zK5'), { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5', tags: { concealed: true } }, far], { dice: [1, 3, 3] });
    const t = wp(real.engine, start(real.engine, real.state, ['a1']), [{ unit: 'a1', target: 'zK5', wp: true }]);
    expect(events(t, 'sk4.concealment.lost')[0]).toMatchObject({ units: ['g1'], reason: 'wpNmc' });
    expect(t.state.pieces['g1']!.tags['concealed']).toBeUndefined();
    expect(Object.keys(checks(t))).toEqual(['g1']);

    const dummy = bed([am747(), cz('q1', 'zK5'), cz('q2', 'zK5'), far], { dice: [1] });
    const d = wp(dummy.engine, start(dummy.engine, dummy.state, ['a1']), [{ unit: 'a1', target: 'zK5', wp: true }]);
    expect(events(d, 'asl.cz.dummyRemoved')[0]).toMatchObject({ loc: 'zK5', side: 'ge', reason: 'wp' });
    expect(d.state.pieces['q1']!.loc.kind).toBe('eliminated');
  });

  it('out of every Good Order enemy LOS: a "?" watcher may force the loss; else the "?" stays, the owner declares the DRs, and a Dummy stack checks as Morale Level 7', () => {
    // The placer is concealed: no unconcealed Good Order American sees the German "?" stack.
    const amCz = (id: string): PieceSpec => ({ id, def: CZ_DEF_ID, side: 'am', hex: 'zK4' });
    const placer: PieceSpec[] = [{ ...am747(), tags: { concealed: true } }, amCz('p1')];
    const answer = (engine: Engine, x: GameState, choice: Record<string, unknown>) => act(engine, x, { type: 'cz.window', choice } as never);
    const play = (ge: PieceSpec[], dice: number[], strip: boolean) => {
      const { engine, state } = bed([...placer, ...ge], { dice });
      let t = wp(engine, start(engine, state, ['a1', 'p1']), [{ unit: 'a1', target: 'zK5', wp: true }]);
      const windows: [string, string][] = [];
      for (let i = 0; i < 4 && engine.currentDecision(t.state)?.kind === 'asl.cz.window'; i++) {
        const d = engine.currentDecision(t.state)!;
        const w = (d.data as { window: string }).window;
        windows.push([w, d.owner]);
        t = answer(engine, t.state, w === 'strip' ? { yes: strip } : { n: 1 });
      }
      return { t, windows, all: t };
    };
    // A real stack: the American declines the Strip; the German declares one DR; the real 4-6-7 checks and keeps its "?".
    const real = play([cz('q1', 'zK5'), { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5', tags: { concealed: true } }], [1, 3, 3], false);
    expect(real.windows).toEqual([['strip', 'am'], ['checks', 'ge']]);
    expect(real.t.state.pieces['g1']!.tags['concealed']).toBe(true);
    expect(events(real.t, 'sk1.check').map((c) => c['unit'])).toEqual(['g1']);
    // A Dummy stack, the same windows: its DR 4+4 -1 TEM = 7 passes Morale Level 7; 5+3 -1 = 7 too, a colored 6 adds the TEM.
    const dummy = (dice: number[]) => play([cz('q1', 'zK5'), cz('q2', 'zK5')], dice, false);
    const kept = dummy([1, 4, 4]);
    expect(kept.windows).toEqual([['strip', 'am'], ['checks', 'ge']]);
    expect(kept.t.state.pieces['q1']!.loc.kind).toBe('hex');
    const lost = dummy([1, 1, 6]);
    expect(events(lost.t, 'asl.cz.dummyRemoved')[0]).toMatchObject({ reason: 'checks' });
    // Forced by the "?" watcher: the real units lose their "?" (and still check).
    const forced = play([cz('q1', 'zK5'), { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5', tags: { concealed: true } }], [1, 3, 3], true);
    expect(events(forced.t, 'sk4.concealment.lost').find((e) => (e['units'] as string[]).includes('g1'))).toMatchObject({ reason: 'wpNmc' });
  });

  it('a hidden unit in the Location is revealed and checks (A24.31 "All units"; A12.3)', () => {
    const { engine, state } = bed([am747(), { id: 'h1', def: 'ge.467', side: 'ge', hex: 'zK5', tags: { hip: true } }, far], { dice: [1, 3, 3] });
    const t = wp(engine, start(engine, state, ['a1']), [{ unit: 'a1', target: 'zK5', wp: true }]);
    expect(events(t, 'sk2.hip.unitRevealed')[0]).toMatchObject({ unit: 'h1', reason: 'wpNmc' });
    expect(Object.keys(checks(t))).toEqual(['h1']);
  });
});

describe('Ordnance WP in full ASL (ASLRB A24.31, C3.33, C8.52)', () => {
  const HOUSE: Terrain = { zK5: { terrain: 'building-stone', buildingId: 'z-T1', building: { upper: 1, stairwell: 'inherent' }, obstacleHeight: 1.5 } };
  /** The spine the mortar in zK1 must face to cover zK5. */
  const ca = (engine: Engine, s: GameState) => {
    const map = statics(engine.env(s)).map;
    return inCoveredArc(map.hex('zK1')!.cube, 0, map.hex('zK5')!.cube) ? 0 : nearestSpine(map.hex('zK1')!.cube, 0, map.hex('zK5')!.cube)!;
  };
  const mortar = (others: PieceSpec[], opts: { dice?: number[]; terrain?: Terrain; phase?: string; first?: string; asl?: boolean } = {}) => {
    const pieces = (c: number): PieceSpec[] => [{ id: 'c1', def: 'am.228c', side: 'am', hex: 'zK1' }, { id: 'm', def: 'am.MTR81s', side: 'am', heldBy: 'c1', tags: { ca: c } }, ...others];
    const probe = bed(pieces(0), { phase: 'PFPh', terrain: opts.terrain ?? {}, asl: opts.asl });
    return bed(pieces(ca(probe.engine, probe.state)), { phase: opts.phase ?? 'PFPh', terrain: opts.terrain ?? {}, ...(opts.dice ? { dice: opts.dice } : {}), ...(opts.first ? { first: opts.first } : {}), asl: opts.asl });
  };
  const shoot = (engine: Engine, s: GameState) => act(engine, s, { type: 'fire.ordnance', shot: { weapon: 'm', target: 'zK5', targetType: 'ATT', ammo: 'WP' } } as never);

  it('every unit in the WP Location checks, friendly ones too; the Starter Kit keeps its one event and one DRM for the hex (SK4 6.2)', () => {
    const units: PieceSpec[] = [{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' }, { id: 'a5', def: 'am.336', side: 'am', hex: 'zK5' }];
    const full = mortar(units, { dice: [2, 3, 3, 3, 3, 3, 3, 3] });
    const t = shoot(full.engine, full.state);
    expect(events(t, 'asl.wp.nmc')[0]).toMatchObject({ loc: 'zK5', source: 'ordnance', units: ['a5', 'g1'] });
    expect(Object.keys(checks(t)).sort()).toEqual(['a5', 'g1']);
    expect(events(t, 'sk2.ordnance.wp')).toHaveLength(0);
    const sk = mortar(units, { dice: [2, 3, 3, 3, 3, 3, 3, 3], asl: false });
    const u = shoot(sk.engine, sk.state);
    expect(events(u, 'sk2.ordnance.wp')[0]).toMatchObject({ units: ['a5', 'g1'] });
    expect(events(u, 'asl.wp.nmc')).toHaveLength(0);
  });

  it('a mortar hits every building level within the WP\'s four levels: the unit at level 1 checks too (B23.32; Q&A [An97; Mw] to A24.31 & C3.33)', () => {
    const units: PieceSpec[] = [{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' }, { id: 'g2', def: 'ge.467', side: 'ge', hex: 'zK5', level: 1 }];
    const { engine, state } = mortar(units, { dice: [2, 3, 3, 3, 3, 3, 3, 3], terrain: HOUSE });
    const t = shoot(engine, state);
    expect(Object.keys(checks(t)).sort()).toEqual(['g1', 'g2']);
    // Building TEM +3 (stone), negative.
    expect((checks(t)['g2']!['explain'] as { label: string }[]).map((n) => n.label)).toEqual(['-3 TEM']);
  });

  it('fired as Defensive First Fire, only the moving units in the Location check (A24.31 errata: "non-moving units in First Fire")', () => {
    const units: PieceSpec[] = [{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK6' }, { id: 'g2', def: 'ge.467', side: 'ge', hex: 'zK5' }];
    const { engine, state } = mortar(units, { dice: [2, 3, 3, 3, 3, 3, 3, 3], phase: 'MPh', first: 'ge' });
    let s = act(engine, state, { type: 'move.start', units: ['g1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zK5' }).state;
    expect(engine.currentDecision(s)?.kind).toBe('firstFire');
    const t = act(engine, s, { type: 'defFire.ordnance', shot: { weapon: 'm', target: 'zK5', targetType: 'ATT', ammo: 'WP' } } as never);
    expect(events(t, 'asl.wp.nmc')[0]).toMatchObject({ units: ['g1'] });
    expect(Object.keys(checks(t))).toEqual(['g1']);
  });
});

/** Plays on, passing every fire and ending every phase, until `attacker`'s `phase` of Game Turn `turn` is open for its owner. */
function advanceTo(engine: Engine, s0: GameState, phase: string, attacker: string, turn: number): GameState {
  let s = s0;
  for (let i = 0; i < 800 && !(s.turn === turn && s.phase === phase && s.attacker === attacker && engine.currentDecision(s)?.kind === 'phase'); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal[0]!;
    s = act(engine, s, a).state;
  }
  return s;
}

describe('WP across Player Turns (ASLRB A24.11, A24.31, A10.62)', () => {
  it('the ½" WP counter is gone when the MPh ends; the units that checked move next Player Turn, and the placer throws again in his next', () => {
    const pieces: PieceSpec[] = [am747(), { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' }, { id: 'g2', def: 'ge.447', side: 'ge', hex: 'zK5', tags: { broken: true } }];
    const { engine, state } = bed(pieces, { dice: [1, 3, 3, 3, 2, ...Array(300).fill(3)] });
    let s = pass(engine, wp(engine, start(engine, state, ['a1']), [{ unit: 'a1', target: 'zK5', wp: true }]).state);
    expect(smoke12Counters(s.hexMarkers['zK5'])).toEqual([{ kind: 'wp', level: 0 }]);
    expect(s.pieces['g2']!.tags['dm']).toBe(true);
    s = pass(engine, act(engine, s, { type: 'move.end' }).state);
    s = act(engine, s, { type: 'endPhase' }).state;
    expect(s.phase).not.toBe('MPh');
    expect(s.hexMarkers['zK5']?.[SMOKE12]).toBeUndefined();
    // The German Player Turn: the 4-6-7 that took the NMC moves normally (the broken 4-4-7 stays DM only while the Known
    // American squad is ADJACENT, A10.62).
    s = advanceTo(engine, s, 'MPh', 'ge', 1);
    const ge = engine.currentDecision(s)!;
    expect(engine.validate(s, { side: 'ge', decisionId: ge.id, type: 'move.start', units: ['g1'] } as never)).toBeNull();
    // The next American Player Turn: the placer may attempt WP (or Smoke) again.
    s = advanceTo(engine, s, 'MPh', 'am', 2);
    s = start(engine, s, ['a1']);
    expect(validate(engine, s, { type: 'move.smoke', throws: [{ unit: 'a1', target: 'zK5', wp: true }] })).toBeNull();
    expect(Object.values(s.hexMarkers).some((m) => m?.[SMOKE12] !== undefined)).toBe(false);
  });
});

describe('WP Fires (ASLRB A24.32)', () => {
  const flameDr = (t: { events: unknown[] }) => events(t, 'asl.fire.attackFlame');
  /** The American throws WP into zK5 and ends his MPh; the dice: the placement dr, then the Flame DR. */
  const grenade = (opts: { ec: string; terrain?: Terrain; flame?: [number, number]; extra?: RuleModule[]; fortified?: boolean }) => {
    const { engine, state } = bed([am747(), far], { ec: opts.ec, dice: [1, ...(opts.flame ?? [3, 3]), ...Array(20).fill(3)], ...(opts.terrain ? { terrain: opts.terrain } : {}), ...(opts.extra ? { extra: opts.extra } : {}) });
    const s0 = opts.fortified ? { ...state, ext: { ...state.ext, 'sk1.fortified': { side: 'ge', buildings: ['z-F1'], revealed: [], locations: ['zK5'], revealedLocs: [] } } } : state;
    const placed = pass(engine, wp(engine, start(engine, s0, ['a1']), [{ unit: 'a1', target: 'zK5', wp: true }]).state);
    const ended = pass(engine, act(engine, placed, { type: 'move.end' }).state);
    const t = act(engine, ended, { type: 'endPhase' });
    return { engine, placed, t };
  };

  it('in Dry EC the placer makes a Flame DR at the end of his MPh: -1, and no EC DRM (the Dry +1 is not added)', () => {
    const { engine, placed, t } = grenade({ ec: 'dry', flame: [6, 4] });
    // The WP Location is noted when the WP is placed, and the note is gone once the DR is made.
    expect(placed.ext[WP_FLAME_EXT]).toEqual(['zK5']);
    expect(t.state.ext[WP_FLAME_EXT]).toBeUndefined();
    const [dr] = flameDr(t);
    expect(dr).toMatchObject({ loc: 'zK5', source: 'wp', dr: [6, 4], drm: -1, explain: ['-1 EC not Very Dry'] });
    // Woods: Kindle # 9 (the Terrain Chart): 10 - 1 = 9, a Flame.
    expect(dr!['needed']).toBe(9);
    expect(dr!['flame']).toBe(true);
    expect(flamesAt(engine.env(t.state), 'zK5')).toHaveLength(1);
    // Before the ½" counters come off at the MPh's end.
    const types = (t.events as LoggedEvent[]).map((e) => e.type);
    expect(types.indexOf('asl.fire.attackFlame')).toBeLessThan(types.findIndex((x, i) => x === 'hex.marker' && ((t.events as LoggedEvent[])[i]!.payload as { key: string }).key === SMOKE12));
  });

  it('Very Dry EC: no DRM; Moist (or anything wetter than Dry): no DR at all', () => {
    expect(flameDr(grenade({ ec: 'veryDry', flame: [5, 3] }).t)[0]).toMatchObject({ drm: 0, explain: [], flame: false });
    const moist = grenade({ ec: 'moist' });
    expect(moist.placed.ext[WP_FLAME_EXT]).toBeUndefined();
    expect(flameDr(moist.t)).toEqual([]);
  });

  it('-2 in a building, with the -1 of Dry EC; never the EC DRM', () => {
    const house: Terrain = { zK5: { terrain: 'building-stone', buildingId: 'z-F1' } };
    expect(flameDr(grenade({ ec: 'dry', terrain: house, flame: [6, 5] }).t)[0]).toMatchObject({ drm: -3, explain: ['-1 EC not Very Dry', '-2 building'], needed: 8, flame: true });
  });

  it('a Fortified Location\'s -1 (B23.94) is shown only when it decides the DR', () => {
    const house: Terrain = { zK5: { terrain: 'building-stone', buildingId: 'z-F1' } };
    // Dry: 6+6 -3 = 9, -4 = 8: a Flame either way; the American sees -3.
    const quiet = grenade({ ec: 'dry', terrain: house, flame: [6, 6], extra: [fortifiedModule], fortified: true });
    expect(flameDr(quiet.t)[0]).toMatchObject({ drm: -3, flame: true });
    expect(fortifiedRevealed(quiet.engine.env(quiet.t.state), 'zK5')).toBe(false);
    // Very Dry: 5+5 -2 = 8 would burn; -3 = 7 does not: disclosed.
    const decides = grenade({ ec: 'veryDry', terrain: house, flame: [5, 5], extra: [fortifiedModule], fortified: true });
    expect(flameDr(decides.t)[0]).toMatchObject({ drm: -3, flame: false, explain: ['-1 Fortified Building (ASLRB B23.94)', '-2 building'] });
    expect(fortifiedRevealed(decides.engine.env(decides.t.state), 'zK5')).toBe(true);
  });

  it('no DR in terrain that cannot burn: WP may not burn open ground, vehicles or wrecks (B25.1)', () => {
    const open = grenade({ ec: 'veryDry', terrain: {} });
    expect(open.placed.ext[WP_FLAME_EXT]).toBeUndefined();
    expect(flameDr(open.t)).toEqual([]);
  });

  it('ordnance WP the ATTACKER fires in his PFPh gets the DR at the end of his MPh; the DEFENDER\'s Defensive First Fire WP never does', () => {
    const HOUSE: Terrain = { zK5: { terrain: 'woods' } };
    const ca = (engine: Engine, s: GameState) => {
      const map = statics(engine.env(s)).map;
      return inCoveredArc(map.hex('zK1')!.cube, 0, map.hex('zK5')!.cube) ? 0 : nearestSpine(map.hex('zK1')!.cube, 0, map.hex('zK5')!.cube)!;
    };
    const mortar = (others: PieceSpec[], phase: string, first: string, dice: number[]) => {
      const pieces = (c: number): PieceSpec[] => [{ id: 'c1', def: 'am.228c', side: 'am', hex: 'zK1' }, { id: 'm', def: 'am.MTR81s', side: 'am', heldBy: 'c1', tags: { ca: c } }, ...others];
      const probe = bed(pieces(0), { phase, terrain: HOUSE, ec: 'dry' });
      return bed(pieces(ca(probe.engine, probe.state)), { phase, terrain: HOUSE, first, ec: 'dry', dice });
    };
    // The American PFPh: a To Hit DR of 2, then the MPh's end: the Flame DR.
    const att = mortar([far], 'PFPh', 'am', [1, 1, ...Array(30).fill(4)]);
    let s = act(att.engine, att.state, { type: 'fire.ordnance', shot: { weapon: 'm', target: 'zK5', targetType: 'ATT', ammo: 'WP' } } as never).state;
    expect(s.ext[WP_FLAME_EXT]).toEqual(['zK5']);
    s = act(att.engine, s, { type: 'endPhase' }).state;
    expect(s.phase).toBe('MPh');
    const t = act(att.engine, s, { type: 'endPhase' });
    expect(flameDr(t)).toMatchObject([{ loc: 'zK5', source: 'wp', drm: -1 }]);
    expect(t.state.ext[WP_FLAME_EXT]).toBeUndefined();
    // The German MPh: the American mortar fires WP as Defensive First Fire at a German entering zK5: no note, no DR.
    const def = mortar([{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK6' }], 'MPh', 'ge', [1, 1, ...Array(30).fill(4)]);
    let d = act(def.engine, def.state, { type: 'move.start', units: ['g1'] }).state;
    d = act(def.engine, d, { type: 'move.step', to: 'zK5' }).state;
    d = act(def.engine, d, { type: 'defFire.ordnance', shot: { weapon: 'm', target: 'zK5', targetType: 'ATT', ammo: 'WP' } } as never).state;
    expect(d.hexMarkers['zK5']?.['smoke58']).toBeTruthy();
    expect(d.ext[WP_FLAME_EXT]).toBeUndefined();
  });

  it('across Player Turns: the Flame stays and the placer moves and throws again next turn; nothing of the DR is left', () => {
    const { engine, t } = grenade({ ec: 'dry', flame: [6, 4] });
    let s = advanceTo(engine, t.state, 'MPh', 'am', 2);
    expect(s.ext[WP_FLAME_EXT]).toBeUndefined();
    s = start(engine, s, ['a1']);
    expect(validate(engine, s, { type: 'move.smoke', throws: [{ unit: 'a1', target: 'zK5', wp: true }] })).toBeNull();
    expect(engine.validate(s, { side: 'am', decisionId: engine.currentDecision(s)!.id, type: 'move.step', to: 'zK3' } as never)).toBeNull();
  });
});

describe('Grenade attempts listed for random play (ASLRB A24.1, A24.3)', () => {
  const TWO: Terrain = { zK4: { terrain: 'building-stone', buildingId: 'z-T2', building: { upper: 1, stairwell: 'inherent' }, obstacleHeight: 1.5 } };
  const listed = (engine: Engine, s: GameState) => engine.legalActions(s, 'am').filter((a) => a.type === 'move.smoke') as unknown as Record<string, unknown>[];

  it('full ASL lists each unit\'s Smoke and, for a unit that may place it, WP into every Location it may reach, each one valid', () => {
    const { engine, state } = bed([am747('a1'), { id: 'a2', def: 'am.666', side: 'am', hex: 'zK4' }, far], { terrain: TWO });
    const s = start(engine, state, ['a1', 'a2']);
    const env = engine.env(s);
    expect(env.query('unit.wpExponent', { unit: 'a2' }, 0)).toBe(0);
    const all = listed(engine, s);
    for (const a of all) expect(validate(engine, s, a)).toBeNull();
    // The 7-6-8 throws either kind; the squad of exponent 1 only Smoke (WP exponent 0, A24.3).
    expect(all.some((a) => a['unit'] === 'a1' && a['wp'])).toBe(true);
    expect(all.some((a) => a['unit'] === 'a1' && !a['wp'])).toBe(true);
    expect(all.some((a) => a['unit'] === 'a2' && a['wp'])).toBe(false);
    expect(all.some((a) => a['unit'] === 'a2' && !a['wp'])).toBe(true);
    // From the ground of a Two Story House: up its stairwell into level 1 of its own hex (the subsequent dr, A24.1).
    expect(all.some((a) => a['target'] === 'zK4' && a['loc'] === 'zK4:1')).toBe(true);
  });

  it('a unit that has attempted either kind is listed no more; the Starter Kit lists none', () => {
    const { engine, state } = bed([am747('a1'), am747('a2'), far], { dice: [4, 4] });
    let s = start(engine, state, ['a1', 'a2']);
    s = pass(engine, act(engine, s, { type: 'move.smoke', unit: 'a1', target: 'zK5', wp: true } as never).state);
    expect(smoke12Counters(s.hexMarkers['zK5'])).toEqual([]);
    const all = listed(engine, s);
    expect(all.length).toBeGreaterThan(0);
    expect(all.every((a) => a['unit'] === 'a2')).toBe(true);
    const sk = bed([am747('a1'), far], { asl: false });
    expect(listed(sk.engine, start(sk.engine, sk.state, ['a1']))).toEqual([]);
  });

  it('a single throw keeps its Location and kind: the WP goes up the stairwell on a subsequent dr 1–3 (A24.1, A24.3)', () => {
    const { engine, state } = bed([am747('a1'), far], { terrain: TWO, dice: [1, 2, ...Array(20).fill(4)] });
    const s = start(engine, state, ['a1']);
    const t = act(engine, s, { type: 'move.smoke', unit: 'a1', target: 'zK4', loc: 'zK4:1', wp: true } as never);
    expect(events(t, 'sk1.move.smoke')[0]).toMatchObject({ unit: 'a1', loc: 'zK4:1', placed: true, wp: true });
    expect(smoke12Counters(t.state.hexMarkers['zK4'])).toEqual([{ kind: 'wp', level: 1 }]);
  });
});
