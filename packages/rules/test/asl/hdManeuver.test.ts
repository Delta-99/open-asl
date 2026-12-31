import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { AL_EXT, AL_REVEALED_EVENT, HD_ATTEMPT_EVENT, HD_CREST, INEXP_CREW, redactState, HD_LOST_EVENT, HD_SIDES_DECISION, acrossSide, aslCoreModules, hdAllowedFor, hdCandidates, hdHexsidesAllowed, hdWindows, hullDownToFirer, longestRun, moveState, piecesModule, playerTurnLeftovers, sidesCrossedToward, statics, turnModule, type HexTerrainSpec, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, playTo, type PieceSpec } from '../fixtures';
import { sidesCrossedTowardCafp } from '../../src/asl/hdManeuver';
import { hexPixel } from '../../src/common/map';

/*
 * The HD Maneuver Attempt on a hill Crest Line (ASLRB D4.22-D4.222). The ground: board u at level 0, with a level 1 hill whose
 * hex uE5 has lower ground across hexsides 3, 4 and 5 (uD4, uE4, uF4) and the hill across 0, 1 and 2 (uF5, uE6, uD5).
 */
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const HILL = ['uE5', 'uF5', 'uE6', 'uD5', 'uF6', 'uD6', 'uE7'];
const GROUND: Record<string, HexTerrainSpec> = Object.fromEntries(HILL.map((h) => [h, { terrain: 'open', elevation: 1 }]));
/** Test actions: set tags or move a piece through the real events (as rules do). */
const testModule: RuleModule = {
  id: 'test.hdManeuver',
  install(r) {
    r.action<Action & { id: string; tags: Record<string, unknown> }>({ type: 'test.tag', decisionKinds: ['phase'], resolve: (ctx, a) => ctx.emit('piece.tagged', { id: a.id, tags: a.tags }) });
    r.action<Action & { id: string; hex: string }>({ type: 'test.teleport', decisionKinds: ['phase'], resolve: (ctx, a) => ctx.emit('piece.moved', { id: a.id, loc: { kind: 'hex', hex: a.hex } }) });
  },
};
const RU_FIRST = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };

function game(opts: { def?: string; hex?: string; vca?: number; tags?: Record<string, unknown>; terrain?: Record<string, HexTerrainSpec>; pieces?: PieceSpec[]; counters?: Record<string, never>; ruEdge?: string } = {}) {
  return makeEngine({
    board: 'u',
    terrain: { ...GROUND, ...opts.terrain },
    scenario: opts.ruEdge ? { ...RU_FIRST, forces: [{ id: 'ru-in', side: 'ru', units: [], setup: { kind: 'enter', turn: 9, edge: opts.ruEdge } }] } : RU_FIRST,
    modules: ASL,
    extra: [testModule],
    ...(opts.counters ? { counters: opts.counters } : {}),
    startPhase: 'MPh',
    pieces: [{ id: 'v', def: opts.def ?? 'ru.T34M43', side: 'ru', hex: opts.hex ?? 'uE4', tags: { vca: opts.vca ?? 0, ca: opts.vca ?? 0, ...opts.tags } } as PieceSpec, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uZ1' }, ...(opts.pieces ?? [])],
  });
}
const refusal = (engine: Engine, s: GameState, a: object) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as never);
const legalTypes = (engine: Engine, s: GameState) => engine.legalActions(s, engine.currentDecision(s)!.owner).map((a) => a.type);
const left = (engine: Engine, s: GameState) => {
  const ms = moveState(engine.env(s))!;
  return ms.allowance['v']! - ms.spent['v']!;
};

/** The tank in uE4, started and stepped into uE5 (turning first to face it if it must). */
function intoCrest(engine: Engine, state: GameState): GameState {
  let s = act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state;
  for (let vca = 0; vca < 6 && !engine.legalActions(s, 'ru').some((a) => a.type === 'move.step' && a['to'] === 'uE5'); vca++) {
    if (refusal(engine, s, { type: 'vmove.turn', vca }) === null) s = act(engine, s, { type: 'vmove.turn', vca }).state;
  }
  return act(engine, s, { type: 'move.step', to: 'uE5' }).state;
}

describe('D4.22 HD Maneuver Attempt table and hexside counts', () => {
  it('Final dr ≤1: three hexsides, 2: two, 3: one, ≥4: no effect', () => {
    expect([-1, 0, 1, 2, 3, 4, 5, 7].map(hdHexsidesAllowed)).toEqual([3, 3, 3, 2, 1, 0, 0, 0]);
  });

  it('never more than three nor the longest run of contiguous lower Crest Line hexsides (round the hex)', () => {
    expect(longestRun(0b111000)).toBe(3);
    expect(longestRun(0b100011)).toBe(3);
    expect(longestRun(0b001011)).toBe(2);
    expect(longestRun(0)).toBe(0);
    expect(hdWindows(0b100011, 2)).toEqual([0b000011, 0b100001]);
    expect(hdWindows(0b001011, 2)).toEqual([0b000011]);
  });

  it('the D4.22 EX hexes: three lower sides allow three; one allows one; two apart allow one only', () => {
    const { engine, state } = game();
    const env = engine.env(state);
    const map = statics(env).map;
    const sideTo = (hex: string, nb: string) => [0, 1, 2, 3, 4, 5].find((k) => acrossSide(map, hex, k) === nb)!;
    // uE5: lower across uD4, uE4, uF4.
    const e5 = hdCandidates(env, { ...state.pieces['v']!, loc: { kind: 'hex', hex: 'uE5' } });
    expect(e5).toBe((1 << sideTo('uE5', 'uD4')) | (1 << sideTo('uE5', 'uE4')) | (1 << sideTo('uE5', 'uF4')));
    expect(hdAllowedFor(env, { ...state.pieces['v']!, loc: { kind: 'hex', hex: 'uE5' } }, 1)).toBe(3);
    // uE6: on the hill, ground only across uE7? no: uE7 is hill; the ground beside uE6 is uF7 and uD7 (not adjoining sides in one run).
    const e6 = hdCandidates(env, { ...state.pieces['v']!, loc: { kind: 'hex', hex: 'uE6' } });
    expect(longestRun(e6)).toBeLessThanOrEqual(2);
    expect(hdAllowedFor(env, { ...state.pieces['v']!, loc: { kind: 'hex', hex: 'uE6' } }, 0)).toBe(longestRun(e6));
  });

  it('D4.222: a hexside with a two-level drop (Double-Crest) is never offered', () => {
    const { engine, state } = game({ terrain: { uE5: { terrain: 'open', elevation: 2 }, uF5: { terrain: 'open', elevation: 2 }, uD5: { terrain: 'open', elevation: 2 }, uE6: { terrain: 'open', elevation: 2 }, uE4: { terrain: 'open', elevation: 1 } } });
    const env = engine.env(state);
    const map = statics(env).map;
    const k = (nb: string) => [0, 1, 2, 3, 4, 5].find((x) => acrossSide(map, 'uE5', x) === nb)!;
    const mask = hdCandidates(env, { ...state.pieces['v']!, loc: { kind: 'hex', hex: 'uE5' } });
    // uE4 is one level lower: a candidate; uD4 and uF4 two levels lower: never.
    expect(mask & (1 << k('uE4'))).toBeTruthy();
    expect(mask & (1 << k('uD4'))).toBe(0);
    expect(mask & (1 << k('uF4'))).toBe(0);
  });

  it('in Bypass only the straddled hexside and the two adjoining count', () => {
    const { engine, state } = game();
    const env = engine.env(state);
    const v = { ...state.pieces['v']!, loc: { kind: 'hex' as const, hex: 'uE5' }, tags: { ...state.pieces['v']!.tags, vbm: 'uE5:0:0' } };
    // Straddling hexside 0: only 5, 0, 1 may count, and of these only the lower ones.
    expect(hdCandidates(env, v) & ~0b100011).toBe(0);
  });
});

describe('D4.22 the attempt in the MPh', () => {
  it('right after entering a crest hex: two MP, a dr with +2 CT Russian +1 BU, the counter placed, then a Stop and nothing else', () => {
    const { engine, state } = game();
    let s = intoCrest(engine, state);
    expect(legalTypes(engine, s)).toContain('vmove.hdManeuver');
    const before = left(engine, s);
    // dr 1 +3 = 4: no effect.
    engine.forceDice(1);
    let r = act(engine, s, { type: 'vmove.hdManeuver' });
    expect(r.events.find((e) => e.type === HD_ATTEMPT_EVENT)?.payload).toMatchObject({ vehicle: 'v', hex: 'uE5', dr: 1, drm: 3, final: 4, allowed: 0 });
    expect(left(engine, r.state)).toBe(before - 2);
    expect(r.state.pieces['v']!.tags[HD_CREST]).toBeUndefined();
    s = r.state;
    // Regardless of the outcome: a Stop MP, no further step or turn.
    expect(refusal(engine, s, { type: 'move.step', to: 'uE6' })).toMatch(/must now Stop \(ASLRB D4.22\)/);
    expect(JSON.stringify(refusal(engine, s, { type: 'vmove.turn', vca: (Number(s.pieces['v']!.tags['vca']) + 1) % 6 }))).toMatch(/must now Stop/);
    expect(refusal(engine, s, { type: 'vmove.stop' })).toBeNull();
    r = act(engine, s, { type: 'vmove.stop' });
    expect(r.state.pieces['v']!.tags[HD_CREST]).toBeUndefined();
  });

  it('"immediately end its MPh by expending a Stop MP": before the Stop no ESB, Bounding First Fire, smoke, end in Motion or end of the phase; after it the move is over', () => {
    const { engine, state } = game({ pieces: [{ id: 'sq', def: 'ge.467', side: 'ge', hex: 'uE9' }] });
    let s = intoCrest(engine, state);
    expect(legalTypes(engine, s)).toEqual(expect.arrayContaining(['vmove.esb', 'vmove.bffMg']));
    engine.forceDice(6);
    s = act(engine, s, { type: 'vmove.hdManeuver' }).state;
    expect([...new Set(legalTypes(engine, s))].sort()).toEqual(['vmove.ce', 'vmove.stop', 'vmove.turret']);
    const bar = /must now Stop \(ASLRB D4.22\)/;
    expect(refusal(engine, s, { type: 'vmove.esb', mp: 1 })).toMatch(bar);
    expect(refusal(engine, s, { type: 'vmove.bffMg', decl: { units: [], sw: ['v.bmg'], target: 'uE9' } })).toMatch(bar);
    expect(refusal(engine, s, { type: 'vmove.end', toward: 'uE6' })).toMatch(bar);
    expect(refusal(engine, s, { type: 'endPhase' })).toMatch(bar);
    expect(engine.env(s).query('vehicle.mphSmokeIllegal', { vehicle: 'v' }, null)).toMatch(bar);
    s = act(engine, s, { type: 'vmove.stop' }).state;
    // The Stop ended its MPh: it may not start, Delay, attempt ESB or fire Bounding First Fire again.
    expect(moveState(engine.env(s))).toBeUndefined();
    const types = legalTypes(engine, s);
    for (const t of ['vmove.start', 'vmove.reverse', 'vmove.delay', 'vmove.esb', 'vmove.bffMg', 'vmove.bff', 'vmove.smoke', 'move.step']) expect(types, t).not.toContain(t);
    expect(refusal(engine, s, { type: 'vmove.start', vehicle: 'v' })).not.toBeNull();
    expect(s.ext['asl.hdm']).toBeUndefined();
  });

  it('a successful dr marks up to the allowed contiguous hexsides; the owner picks when there is a choice', () => {
    // A CE T-34: +2 only. dr 1 +2 = 3: one hexside, of three: the owner chooses.
    const { engine, state } = game({ tags: { ce: true } });
    let s = intoCrest(engine, state);
    engine.forceDice(1);
    let r = act(engine, s, { type: 'vmove.hdManeuver' });
    expect(r.events.find((e) => e.type === HD_ATTEMPT_EVENT)?.payload).toMatchObject({ drm: 2, final: 3, allowed: 1 });
    const d = engine.currentDecision(r.state)!;
    expect(d.kind).toBe(HD_SIDES_DECISION);
    expect(d.owner).toBe('ru');
    const opts = engine.legalActions(r.state, 'ru').map((a) => a['sides'] as number);
    expect(opts).toHaveLength(3);
    // Two hexsides at once are refused (the dr allows one).
    expect(refusal(engine, r.state, { type: 'hd.sides', sides: opts[0]! | opts[1]! })).toMatch(/At most 1 HD hexside/);
    s = act(engine, r.state, { type: 'hd.sides', sides: opts[1]! }).state;
    expect(s.pieces['v']!.tags[HD_CREST]).toBe(opts[1]);
    // The MP come after the counter is placed; then the Stop.
    expect(engine.currentDecision(s)!.kind).not.toBe(HD_SIDES_DECISION);
    s = act(engine, s, { type: 'vmove.stop' }).state;
    expect(s.pieces['v']!.tags[HD_CREST]).toBe(opts[1]);
  });

  it('the entry and the attempt are separate expenditures: not after another MP, not outside a crest hex, not with under two MP', () => {
    const { engine, state } = game();
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state;
    // uE4 is level 0: no Crest Line.
    expect(refusal(engine, s, { type: 'vmove.hdManeuver' })).toMatch(/Not in a hill Crest-Line hex/);
    s = intoCrest(engine, state);
    const stopped = act(engine, s, { type: 'vmove.stop' }).state;
    expect(refusal(engine, stopped, { type: 'vmove.hdManeuver' })).toMatch(/Only right after entering this hex or changing VCA/);
    // A VCA change in the hex opens it again.
    const started = act(engine, stopped, { type: 'vmove.start', vehicle: 'v' }).state;
    expect(refusal(engine, started, { type: 'vmove.hdManeuver' })).toMatch(/Only right after/);
    const vca = Number(started.pieces['v']!.tags['vca']);
    const turned = act(engine, started, { type: 'vmove.turn', vca: (vca + 1) % 6 }).state;
    expect(refusal(engine, turned, { type: 'vmove.hdManeuver' })).toBeNull();
    // Under two MP left: refused.
    const ms = moveState(engine.env(turned))!;
    const poor = { ...turned, ext: { ...turned.ext, 'sk1.move': { ...ms, spent: { v: ms.allowance['v']! - 1 } } } };
    expect(refusal(engine, poor, { type: 'vmove.hdManeuver' })).toMatch(/costs two MP/);
  });
});

describe('D4.22 the drm', () => {
  it('+2 CT Russian, +1 BU, -1 at setup; a Lend-Lease Sherman III(a) in Russian hands gets no +2 (Q&A [K33] to D4.22)', () => {
    const t34 = game();
    const env = t34.engine.env(t34.state);
    expect(env.query('vehicle.hdManeuverDrm', { vehicle: 'v', setup: false }, 0)).toBe(3);
    expect(env.query('vehicle.hdManeuverDrm', { vehicle: 'v', setup: true }, 0)).toBe(2);
    const sherman = game({ def: 'ru.ShermanIII' });
    expect(sherman.engine.env(sherman.state).query('vehicle.hdManeuverDrm', { vehicle: 'v', setup: false }, 0)).toBe(1);
    const pz = makeEngine({ board: 'u', terrain: GROUND, scenario: RU_FIRST, modules: ASL, startPhase: 'MPh', pieces: [{ id: 'v', def: 'ge.pzivf2', side: 'ge', hex: 'uE4', tags: { vca: 0, ca: 0, ce: true } }] });
    expect(pz.engine.env(pz.state).query('vehicle.hdManeuverDrm', { vehicle: 'v', setup: false }, 0)).toBe(0);
  });
});

describe('D4.22 "+x for that vehicle\'s Armor Leader modifier" (D3.44, D3.45)', () => {
  const AL91 = { id: 'ru.al91', nationality: 'ru', kind: 'leader', morale: 9, brokenMorale: 9, leadership: -1, selfRally: true, noBrokenSide: true, armorLeader: true } as unknown as never;
  const withAl = (s: GameState): GameState => ({ ...s, ext: { ...s.ext, [AL_EXT]: { records: [{ id: '0:1', side: 'ru', def: 'ru.al91', force: 0, vehicle: 'v' }] } } });
  const attemptEvent = (r: { events: { type: string; payload: unknown }[] }) => r.events.find((e) => e.type === HD_ATTEMPT_EVENT)!.payload as { drm: number; final: number; allowed: number; explain: { id: string; label: string }[] };

  it('a 9-1 gives -1, shown in the dr; decisive, he is revealed; not decisive, the opponent sees the dr without him', () => {
    const { engine, state } = game({ counters: { 'ru.al91': AL91 } });
    const s0 = withAl(state);
    expect(engine.env(s0).query('vehicle.hdManeuverDrm', { vehicle: 'v', setup: false }, 0)).toBe(2);
    let s = intoCrest(engine, s0);
    // dr 2 +3 -1 = 4: no effect, with or without him (5): not decisive.
    engine.forceDice(2);
    let r = act(engine, s, { type: 'vmove.hdManeuver' });
    expect(attemptEvent(r)).toMatchObject({ drm: 2, final: 4, allowed: 0 });
    expect(attemptEvent(r).explain.map((n) => n.label)).toContain('-1 Armor Leader');
    expect(r.events.some((e) => e.type === AL_REVEALED_EVENT)).toBe(false);
    const seen = (viewer: string) => engine.redactTransition(viewer, (x) => redactState(engine, x, viewer), s, r.events).find((e) => e.type === HD_ATTEMPT_EVENT)!.payload as { drm: number; final: number; explain: { label: string }[] };
    expect(seen('ge')).toMatchObject({ drm: 3, final: 5 });
    expect(seen('ge').explain.map((n) => n.label)).not.toContain('-1 Armor Leader');
    expect(seen('ru')).toMatchObject({ drm: 2, final: 4 });
    // dr 1 +3 -1 = 3: one hexside, where 4 gives none: decisive, revealed, and the opponent sees him.
    s = intoCrest(engine, s0);
    engine.forceDice(1);
    r = act(engine, s, { type: 'vmove.hdManeuver' });
    expect(attemptEvent(r)).toMatchObject({ drm: 2, final: 3, allowed: 1 });
    expect(r.events.filter((e) => e.type === AL_REVEALED_EVENT).map((e) => e.payload)).toEqual([expect.objectContaining({ vehicle: 'v', why: 'HD Maneuver' })]);
    const geSeen = engine.redactTransition('ge', (x) => redactState(engine, x, 'ge'), s, r.events).find((e) => e.type === HD_ATTEMPT_EVENT)!.payload;
    expect(geSeen).toMatchObject({ drm: 2, final: 3 });
  });

  it('an Inexperienced Crew adds +1, always and in public (D3.45)', () => {
    const { engine, state } = game({ tags: { [INEXP_CREW]: true } });
    expect(engine.env(state).query('vehicle.hdManeuverDrm', { vehicle: 'v', setup: true }, 0)).toBe(3);
    const s = intoCrest(engine, state);
    engine.forceDice(1);
    const r = act(engine, s, { type: 'vmove.hdManeuver' });
    expect(attemptEvent(r)).toMatchObject({ drm: 4, final: 5, allowed: 0 });
    expect(attemptEvent(r).explain.map((n) => n.label)).toContain('+1 Inexperienced Crew');
  });
});

describe('D4.221 HD to fire from at least one level lower across a marked hexside', () => {
  const hdBed = (sides: number) => {
    const { engine, state } = game({ hex: 'uE5', tags: { [HD_CREST]: sides } });
    return { engine, s: state };
  };
  it('through a marked hexside from below: HD; through an unmarked one: not; from the same level: not; through a vertex of a marked one: HD', () => {
    const { engine, state } = game({ hex: 'uE5' });
    const env = engine.env(state);
    const map = statics(env).map;
    const k = (nb: string) => [0, 1, 2, 3, 4, 5].find((x) => acrossSide(map, 'uE5', x) === nb)!;
    const north = 1 << k('uE4');
    // A firer straight through uE4 (several hexes off, at level 0) crosses that hexside only.
    const below = ['uE1', 'uE2', 'uE3'].find((h) => sidesCrossedToward(env, 'uE5', h) === north)!;
    expect(below).toBeDefined();
    const { engine: e2, s } = hdBed(north);
    const at = (from: string) => {
      const st = { ...s, pieces: { ...s.pieces, gun: { id: 'gun', defId: 'ge.467', side: 'ge', loc: { kind: 'hex' as const, hex: from }, tags: {} } } } as GameState;
      return hullDownToFirer(e2.env(st), 'v', 'gun', { choice: false });
    };
    expect(at(below)).toMatchObject({ kind: 'crest', tem: 2 });
    // Through another hexside (the ground across uF4, unmarked).
    const other = ['uH3', 'uG3', 'uH2', 'uI2'].find((h) => (sidesCrossedToward(env, 'uE5', h) & north) === 0 && sidesCrossedToward(env, 'uE5', h) !== 0)!;
    expect(at(other)).toBeNull();
    // From the same level (a hill hex at level 1): not HD.
    expect(at('uE7')).toBeNull();
    // A line through the corner shared by the marked hexside and an unmarked one: HD (Q&A [K33] to D4.22).
    const corner = ['uC3', 'uC2', 'uG3', 'uG2', 'uB2', 'uH2', 'uC1', 'uG1'].find((h) => {
      const c = sidesCrossedToward(env, 'uE5', h);
      return (c & north) !== 0 && (c & ~north) !== 0;
    });
    if (corner) expect(at(corner)).toMatchObject({ kind: 'crest' });
  });

  it('D4.22: no Height Advantage +1 against it from below while HD; the BMG may not fire through the HD hexside (D4.223)', () => {
    const { engine, state } = game({ hex: 'uE5' });
    const env = engine.env(state);
    const map = statics(env).map;
    const k = (nb: string) => [0, 1, 2, 3, 4, 5].find((x) => acrossSide(map, 'uE5', x) === nb)!;
    const north = 1 << k('uE4');
    const below = ['uE1', 'uE2', 'uE3'].find((h) => sidesCrossedToward(env, 'uE5', h) === north)!;
    const { engine: e2, state: s2 } = game({ hex: 'uE5', tags: { [HD_CREST]: north }, pieces: [{ id: 'sq', def: 'ge.467', side: 'ge', hex: below }] });
    const s = { ...s2, phase: 'PFPh' };
    const why = e2.env(s).query('fire.illegal', { decl: { units: [], sw: ['v.bmg'], target: below }, mode: 'prep', side: 'ru' }, null);
    expect(why).toMatch(/Hull Down behind the Crest Line: the bow MG cannot fire at uE\d \(ASLRB D4.223\)/);
  });
});

describe('D4.221 with D2.32: a vehicle in Bypass is HD by the LOS to its CAFP, not to the hex centre', () => {
  // In Bypass of uE5 along its hexside with uE4 (side 4), its CAFP the corner uE5-uD4-uE4 (corner 4). From uG3, below and to the
  // east, the line to the hex centre crosses the uF4 hexside (5); the line to the CAFP crosses the uE4 hexside (4) instead.
  const AT = 'uE5:4:4';
  const bypass = (hd: number, pieces: PieceSpec[] = []) => game({ hex: 'uE5', vca: 4, tags: { vbm: AT, [HD_CREST]: hd }, pieces });
  const from = (engine: Engine, s: GameState, hex: string) => {
    const st = { ...s, pieces: { ...s.pieces, gun: { id: 'gun', defId: 'ge.467', side: 'ge', loc: { kind: 'hex' as const, hex }, tags: {} } } } as GameState;
    return hullDownToFirer(engine.env(st), 'v', 'gun', { choice: false });
  };

  it('the hexsides crossed: the CAFP line, not the centre line, decides; from within the hex\'s own wedge neither end hexside', () => {
    const { engine, state } = game();
    const env = engine.env(state);
    expect(sidesCrossedToward(env, 'uE5', 'uG3')).toBe(1 << 5);
    const p = hexPixel(statics(env).map.hex('uG3')!.cube);
    expect(sidesCrossedTowardCafp(env, 'uE5', 4, p)).toBe(1 << 4);
    // From uE7, beyond the hex on the far side, the line crosses the far hexside only (uE6, side 1), not those at the CAFP.
    expect(sidesCrossedTowardCafp(env, 'uE5', 4, hexPixel(statics(env).map.hex('uE7')!.cube))).toBe(1 << 1);
  });

  it('HD behind the uE4 hexside: HD to uG3 though its centre line crosses uF4; HD behind uF4 only: not HD to uG3', () => {
    const behind4 = bypass(1 << 4);
    expect(from(behind4.engine, behind4.state, 'uG3')).toMatchObject({ kind: 'crest', tem: 2 });
    const behind5 = bypass(1 << 5);
    expect(from(behind5.engine, behind5.state, 'uG3')).toBeNull();
    // The same vehicle not in Bypass: the hex centre decides, the other way round.
    const centre4 = game({ hex: 'uE5', tags: { [HD_CREST]: 1 << 4 } });
    expect(from(centre4.engine, centre4.state, 'uG3')).toBeNull();
    const centre5 = game({ hex: 'uE5', tags: { [HD_CREST]: 1 << 5 } });
    expect(from(centre5.engine, centre5.state, 'uG3')).toMatchObject({ kind: 'crest' });
  });

  it('the Bypassing tank stays HD behind uE4 to the tank in uG3 through the German Player Turn; at its next Start MP the counter comes off and it moves on', () => {
    const { engine, state } = bypass(1 << 4, [{ id: 'atg', def: 'ge.pzivf2', side: 'ge', hex: 'uG3', tags: { vca: 0, ca: 0 } }]);
    const env = engine.env(state);
    expect(hullDownToFirer(env, 'v', 'atg', { choice: false })).toMatchObject({ kind: 'crest' });
    // The German Player Turn: still HD; nothing left over at its end.
    let s = playTo(engine, state, 'ge', 'PFPh');
    expect(hullDownToFirer(engine.env(s), 'v', 'atg', { choice: false })).toMatchObject({ kind: 'crest' });
    s = playTo(engine, s, 'ru', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(s.pieces['v']!.tags[HD_CREST]).toBe(1 << 4);
    const r = act(engine, s, { type: 'vmove.start', vehicle: 'v' });
    expect(r.state.pieces['v']!.tags[HD_CREST]).toBeUndefined();
    expect(r.events.find((e) => e.type === HD_LOST_EVENT)?.payload).toMatchObject({ vehicle: 'v', why: 'start' });
    expect(hullDownToFirer(engine.env(r.state), 'v', 'atg', { choice: false })).toBeNull();
    let t = r.state;
    while (engine.currentDecision(t)!.owner === 'ge') t = act(engine, t, { type: 'defPass' }).state;
    const step = engine.legalActions(t, 'ru').find((a) => a.type === 'move.step');
    expect(step).toBeDefined();
    t = act(engine, t, step as never).state;
    expect(moveState(engine.env(t))!.spent['v']).toBeGreaterThan(1);
  });
});

describe('D4.221 the counter comes off', () => {
  const marked = (extra: { def?: string } = {}) => game({ ...extra, hex: 'uE5', tags: { [HD_CREST]: 0b111000 } });

  it('a Start MP removes it; the next MPh it moves and fires normally', () => {
    const { engine, state } = marked();
    const r = act(engine, state, { type: 'vmove.start', vehicle: 'v' });
    expect(r.state.pieces['v']!.tags[HD_CREST]).toBeUndefined();
    expect(r.events.find((e) => e.type === HD_LOST_EVENT)?.payload).toMatchObject({ vehicle: 'v', why: 'start' });
  });

  it('a stalled Start MP (Russian Vehicle Note M) keeps it; a VCA change removes it', () => {
    const { engine, state } = marked({ def: 'ru.T34M41' });
    expect((COUNTERS['ru.T34M41'] as VehicleDef).stallOn11).toBe(true);
    // Mechanical Reliability DR 11: stall, then the wasted MP DR.
    engine.forceDice(5, 6, 1, 1);
    const r = act(engine, state, { type: 'vmove.start', vehicle: 'v' });
    expect(r.events.some((e) => e.type === 'sk3.vehicle.reliability' && (e.payload as { result: string }).result === 'stall')).toBe(true);
    expect(r.state.pieces['v']!.tags[HD_CREST]).toBe(0b111000);
  });

  it('a hull turn, Motion, a move to another hex or a wreck each remove it; a turret turn or a CE change does not', () => {
    const { engine, state } = marked();
    const after = (a: object) => act(engine, state, a as never);
    const vca = Number(state.pieces['v']!.tags['vca']);
    for (const [a, why] of [
      [{ type: 'test.tag', id: 'v', tags: { vca: (vca + 1) % 6 } }, 'vca'],
      [{ type: 'test.tag', id: 'v', tags: { motion: true } }, 'motion'],
      [{ type: 'test.tag', id: 'v', tags: { wreck: true } }, 'wreck'],
      [{ type: 'test.teleport', id: 'v', hex: 'uF5' }, 'moved'],
    ] as const) {
      const r = after(a);
      expect(r.state.pieces['v']!.tags[HD_CREST], why).toBeUndefined();
      expect(r.events.find((e) => e.type === HD_LOST_EVENT)?.payload).toMatchObject({ vehicle: 'v', why });
    }
    for (const a of [{ type: 'test.tag', id: 'v', tags: { ca: (vca + 2) % 6 } }, { type: 'test.tag', id: 'v', tags: { ce: true } }, { type: 'test.tag', id: 'v', tags: { vca } }]) {
      expect(after(a).state.pieces['v']!.tags[HD_CREST]).toBe(0b111000);
    }
  });

  it('into the next Player Turn: HD through the German turn, gone at its next Start MP, the tank moves and nothing is left over', () => {
    const { engine, state } = game({ tags: { ce: true } });
    let s = intoCrest(engine, state);
    engine.forceDice(1);
    s = act(engine, s, { type: 'vmove.hdManeuver' }).state;
    s = act(engine, s, { type: 'hd.sides', sides: engine.legalActions(s, 'ru')[0]!['sides'] as number }).state;
    s = act(engine, s, { type: 'vmove.stop' }).state;
    const sides = s.pieces['v']!.tags[HD_CREST];
    expect(sides).toBeTypeOf('number');
    s = playTo(engine, s, 'ge', 'DFPh');
    expect(s.pieces['v']!.tags[HD_CREST]).toBe(sides);
    expect(playerTurnLeftovers(s)).toEqual([]);
    s = playTo(engine, s, 'ru', 'MPh');
    expect(s.pieces['v']!.tags[HD_CREST]).toBe(sides);
    expect(s.ext['asl.hdm']).toBeUndefined();
    s = act(engine, s, { type: 'vmove.start', vehicle: 'v' }).state;
    expect(s.pieces['v']!.tags[HD_CREST]).toBeUndefined();
    const step = engine.legalActions(s, 'ru').find((a) => a.type === 'move.step');
    expect(step).toBeDefined();
    s = act(engine, s, step as never).state;
    expect(s.pieces['v']!.loc).not.toMatchObject({ hex: 'uE5' });
  });
});

describe('D4.22 and D5.341: a Recalled AFV', () => {
  it('may not attempt a HD Maneuver: it exits by the shortest route, in Motion', () => {
    const { engine, state } = game({ tags: { recall: true } });
    const s = intoCrest(engine, state);
    expect(legalTypes(engine, s)).not.toContain('vmove.hdManeuver');
    expect(refusal(engine, s, { type: 'vmove.hdManeuver' })).toMatch(/Recalled AFV.*D5\.341/);
  });

  it('Recalled after its attempt, it still takes the Stop the attempt requires, and play goes on into the next Player Turn', () => {
    const { engine, state } = game({ ruEdge: 'N' });
    let s = intoCrest(engine, state);
    engine.forceDice(1);
    s = act(engine, s, { type: 'vmove.hdManeuver' }).state;
    s = act(engine, s, { type: 'test.tag', id: 'v', tags: { recall: true } }).state;
    // Neither a step nor a turn is left to it: the Stop is offered, not a demand to move on toward its edge.
    expect(legalTypes(engine, s)).toContain('vmove.stop');
    expect(legalTypes(engine, s)).not.toContain('move.step');
    s = act(engine, s, { type: 'vmove.stop' }).state;
    expect(legalTypes(engine, s)).not.toContain('move.step');
    // The game goes on: the MPh can end and the next Player Turn comes.
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.phase).toBe('MPh');
    expect(s.attacker).toBe('ge');
  });
});
