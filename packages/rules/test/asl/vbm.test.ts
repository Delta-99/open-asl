import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule, TraceEntry } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, PLATOONS_EXT, VBM, aslConvoyModule, vbmCost, vbmOptions, fortCounters, sideToward, statics, type FortPlacement, VBM_REFUSED_EVENT, aslConcealmentModules, aslCoreModules, buildAttack, redactState, shotContext, moveState, piecesModule, playerTurnLeftovers, turnModule, vbmOf, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { hullTurnRefusal } from '../../src/sk3/vehicleMove';
import { applyVehicleEffect } from '../../src/sk3/vehicleStatus';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Vehicular Bypass Movement (ASLRB D2.3-D2.34) on board u's grid: a woods hex E4 among Open Ground. A T-34 in E5 facing its
 * north-west hexspine (VCA 5, between its north-west and north neighbours) has the E4-D4 hexside straight ahead: it Bypasses E4 along it, its CAFP the E4-D4-D3 vertex
 * (corner 3 of E4), facing on along the hexside. From there it goes on into D3 outright, or changes its VCA at the CAFP (1
 * MP) to go along another hexside (D2.33).
 */
const MAP: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
MAP['uE4'] = { terrain: 'woods' };
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
// Nobody sees anybody: no Defensive First Fire chance interrupts the moves under test.
const blind: RuleModule = {
  id: 'test.blind',
  install(r) {
    r.contribute({ id: 'test.blind', query: 'los.trace', layer: 900, apply: (v) => ({ ...v, clear: false }) });
    // No To Kill DR of 5 against any enemy AFV (D2.6), so that only the Bypass exception can allow a stop beside one.
    r.contribute({ id: 'test.noKill', query: 'vehicle.killsOnFive', layer: 900, apply: () => false });
    r.action<Action & { fortSide: string; counters: FortPlacement[] }>({
      type: 'test.fortPlace',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        const n = fortCounters(ctx).length;
        ctx.emit('asl.fort.placed', { side: a.fortSide, counters: a.counters.map((c, i) => ({ ...c, id: `${a.fortSide}.fort${n + i + 1}`, side: a.fortSide })) });
      },
    });
    // Sets the moving vehicle's MP spent.
    r.action<Action & { mp: number }>({
      type: 'test.spent',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        const ms = moveState(ctx)!;
        ctx.emit('sk1.move.state', { state: { ...ms, spent: { ...ms.spent, v: a.mp } } });
      },
    });
    // Leaves the map as an exit off a board edge does (sk1.exited moves the counter off without a piece.moved).
    r.action<Action & { type: 'test.exit'; id: string }>({ type: 'test.exit', decisionKinds: ['phase'], resolve: (ctx, a) => ctx.emit('sk1.exited', { unit: a.id, side: 'ge', vp: 0 }) });
    r.action<Action & { type: 'test.wreck'; id: string }>({ type: 'test.wreck', decisionKinds: ['phase'], resolve: (ctx, a) => applyVehicleEffect(ctx, a.id, 'wreck', 'test') });
  },
};
const GE_FIRST = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const game = (opts: { asl?: boolean; terrain?: Record<string, HexTerrainSpec>; pieces?: PieceSpec[]; def?: string; hex?: string; tags?: Record<string, unknown> } = {}) =>
  makeEngine({
    board: 'u',
    terrain: { ...MAP, ...opts.terrain },
    scenario: GE_FIRST,
    modules: [...(opts.asl === false ? SK : ASL), blind],
    startPhase: 'MPh',
    dice: Array(400).fill(3),
    pieces: [{ id: 'v', def: opts.def ?? 'ru.T34M43', side: 'ge', hex: opts.hex ?? 'uE5', tags: { vca: 5, ca: 5, ...opts.tags } } as PieceSpec, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uI10' }, ...(opts.pieces ?? [])],
  });
const bypassSteps = (engine: Engine, s: GameState) => engine.legalActions(s, 'ge').filter((a) => a.type === 'move.step' && a['bypass']).map((a) => `${a['to']}>${(a['bypass'] as string[]).join(',')}`).sort();
const spent = (engine: Engine, s: GameState) => moveState(engine.env(s))?.spent['v'];
const why = (engine: Engine, s: GameState, a: Omit<Action, 'side' | 'decisionId'>) => engine.validate(s, { ...a, side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action);
const started = (g = game()) => ({ engine: g.engine, s: act(g.engine, g.state, { type: 'vmove.start', vehicle: 'v' }).state });
const pos = (s: GameState) => vbmOf(s, s.pieces['v']);

describe('ASLRB D2.3 VBM: entering Bypass', () => {
  it('goes along the hexside straight ahead of its VCA, in Bypass of the woods, at twice the Open Ground MP, without a Bog Check', () => {
    const { engine, s: s0 } = started();
    expect(bypassSteps(engine, s0)).toEqual(['uE4>uD4']);
    const r = act(engine, s0, { type: 'move.step', to: 'uE4', bypass: ['uD4'] });
    const s = r.state;
    expect(spent(engine, s)).toBe(3);
    expect(s.pieces['v']!.loc).toMatchObject({ hex: 'uE4' });
    expect(pos(s)).toEqual({ hex: 'uE4', side: 2, cafp: 3 });
    // Its VCA keeps pointing the way it moves; it is a moving target from the new hexside (D2.1).
    expect(s.pieces['v']!.tags['vca']).toBe(5);
    expect(s.pieces['v']!.tags['movingTarget']).toBe(true);
    expect(r.events.some((e) => e.type === 'sk3.vehicle.bog')).toBe(false);
  });

  it('an armored car pays 2 x 3 MP; into higher woods the climb is doubled too (the D2.3 EX: (4 + 1) x 2 = 10 MP)', () => {
    const ac = started(game({ def: 'ge.psw2341' }));
    expect(spent(ac.engine, act(ac.engine, ac.s, { type: 'move.step', to: 'uE4', bypass: ['uD4'] }).state)).toBe(1 + 6);
    const hill = started(game({ terrain: { uE4: { terrain: 'woods', elevation: 1 } } }));
    expect(spent(hill.engine, act(hill.engine, hill.s, { type: 'move.step', to: 'uE4', bypass: ['uD4'] }).state)).toBe(1 + 10);
  });

  it('the Starter Kit has no VBM; no hexside other than the one ahead; no declared extra MP (Q&A to D2.18)', () => {
    const sk = started(game({ asl: false }));
    expect(bypassSteps(sk.engine, sk.s)).toEqual([]);
    expect(why(sk.engine, sk.s, { type: 'move.step', to: 'uE4', bypass: ['uD4'] })).toMatch(/Starter Kit|Only Infantry/);
    const { engine, s } = started();
    expect(why(engine, s, { type: 'move.step', to: 'uE4', bypass: ['uF4'] })).toMatch(/straight ahead/);
    expect(why(engine, s, { type: 'move.step', to: 'uE4', bypass: ['uD4'], declared: 4 })).toMatch(/D2.18/);
  });

  it('D2.31: not in Open Ground, not along a hexside another Bypass vehicle or wreck holds; a shared vertex is fine (Q&A to D2.31)', () => {
    const og = started(game({ tags: { vca: 2, ca: 2 } }));
    expect(bypassSteps(og.engine, og.s)).toEqual([]);
    // A wreck in Bypass of D4 along the same hexside, seen from the other hex.
    const held = started(game({ pieces: [{ id: 'w', def: 'ru.T34M43', side: 'ru', hex: 'uD4', tags: { wreck: true, vca: 0, [VBM]: 'uD4:5:0' } } as PieceSpec] }));
    expect(bypassSteps(held.engine, held.s)).toEqual([]);
    expect(why(held.engine, held.s, { type: 'move.step', to: 'uE4', bypass: ['uD4'] })).toMatch(/wreck in Bypass already occupies/);
    // One on the next hexside of E4, meeting this one at the CAFP: allowed.
    const vertex = started(game({ pieces: [{ id: 'w', def: 'ru.T34M43', side: 'ru', hex: 'uE4', tags: { wreck: true, vca: 0, [VBM]: 'uE4:3:4' } } as PieceSpec] }));
    expect(bypassSteps(vertex.engine, vertex.s)).toEqual(['uE4>uD4']);
  });

  it('D2.3: a hexside the art closes is not offered; if tried, its MP are spent where the vehicle stands and one more to stop', () => {
    const { engine, s } = started(game({ terrain: { uE4: { terrain: 'woods', vbmBlocked: [2] } } }));
    expect(bypassSteps(engine, s)).toEqual([]);
    expect(why(engine, s, { type: 'move.step', to: 'uE4', bypass: ['uD4'] })).toBeNull();
    const r = act(engine, s, { type: 'move.step', to: 'uE4', bypass: ['uD4'] });
    expect(r.events.some((e) => e.type === VBM_REFUSED_EVENT)).toBe(true);
    expect(r.state.pieces['v']!.loc).toMatchObject({ hex: 'uE5' });
    expect(pos(r.state)).toBeNull();
    expect(spent(engine, r.state)).toBe(1 + 2 + 1);
    expect(moveState(engine.env(r.state))?.vehicle?.stopped).toBe(true);
  });

  it('refused with no MP left to stop, it must attempt ESB (Q&A to D2.3 & D2.5); no VCA change toward a hexside the art closes', () => {
    const refusedWith = (left: number, pieces: PieceSpec[] = []) => {
      const { engine, s: s0 } = started(game({ terrain: { uE4: { terrain: 'woods', vbmBlocked: [2] } }, pieces }));
      const ms = moveState(engine.env(s0))!;
      const s1 = act(engine, s0, { type: 'test.spent', mp: ms.allowance['v']! - 2 - left }).state;
      return { engine, s: act(engine, s1, { type: 'move.step', to: 'uE4', bypass: ['uD4'] }).state };
    };
    const none = refusedWith(0);
    expect(moveState(none.engine.env(none.s))?.vehicle?.stopped).toBeFalsy();
    expect(none.engine.legalActions(none.s, 'ge').some((a) => a.type === 'vmove.end')).toBe(false);
    expect(why(none.engine, none.s, { type: 'vmove.end' })).toMatch(/must attempt Excessive Speed Breakdown/);
    expect(none.engine.legalActions(none.s, 'ge').some((a) => a.type === 'vmove.esb')).toBe(true);
    // In an enemy AFV's hex the refused step would leave it non-stopped (Q&A to D2.3 & D2.6), but online that refusal
    // cannot arise there: a VCA change at the CAFP is offered only toward a hexside the art leaves clear.
    const { engine, s: s0 } = started(game({ terrain: { uE4: { terrain: 'woods', vbmBlocked: [3] } }, pieces: [{ id: 'e', def: 'ru.T34M43', side: 'ru', hex: 'uE4', tags: { vca: 1, ca: 1 } } as PieceSpec] }));
    const s = act(engine, s0, { type: 'move.step', to: 'uE4', bypass: ['uD4'] }).state;
    expect(why(engine, s, { type: 'vmove.turn', vca: 0 })).toMatch(/could not go on along that hexside/);
  });
});

describe('ASLRB D2.33 VCA changes in Bypass', () => {
  const inBypass = () => {
    const { engine, s } = started();
    return { engine, s: act(engine, s, { type: 'move.step', to: 'uE4', bypass: ['uD4'] }).state };
  };

  it('no new hexside without a VCA change; the change is 1 MP to one of the two free hexspines of the CAFP; it must then move on', () => {
    const { engine, s: s0 } = inBypass();
    expect(bypassSteps(engine, s0)).toEqual([]);
    const turns = engine.legalActions(s0, 'ge').filter((a) => a.type === 'vmove.turn').map((a) => a['vca']).sort();
    // VCA 4 would go along the D4-D3 hexside, Open Ground on both sides: nothing to Bypass there.
    expect(turns).toEqual([0]);
    expect(why(engine, s0, { type: 'vmove.turn', vca: 4 })).toMatch(/could not go on along that hexside/);
    expect(why(engine, s0, { type: 'vmove.turn', vca: 2 })).toMatch(/two free hexspines/);
    // VCA 0: on along E4's own hexside with D3 (its next CAFP the E4-D3-E3 vertex).
    let s = act(engine, s0, { type: 'vmove.turn', vca: 0 }).state;
    expect(spent(engine, s)).toBe(4);
    // Still at its old CAFP and Target Facing until it moves on (Q&A to D2.33); no end of the MPh mid-change.
    expect(pos(s)).toEqual({ hex: 'uE4', side: 2, cafp: 3 });
    expect(s.pieces['v']!.tags['vca']).toBe(5);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.end')).toBe(false);
    expect(why(engine, s, { type: 'vmove.end' })).toMatch(/D2.33/);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.step' && !a['bypass'])).toBe(false);
    expect(bypassSteps(engine, s)).toEqual(['uE4>uD3']);
    s = act(engine, s, { type: 'move.step', to: 'uE4', bypass: ['uD3'] }).state;
    expect(spent(engine, s)).toBe(6);
    expect(pos(s)).toEqual({ hex: 'uE4', side: 3, cafp: 4 });
    expect(s.pieces['v']!.tags['vca']).toBe(0);
  });

  it('straight on from the CAFP it enters the hex ahead outright, which ends the Bypass; the obstacle hex itself is not entered', () => {
    const { engine, s: s0 } = inBypass();
    const outright = engine.legalActions(s0, 'ge').filter((a) => a.type === 'move.step' && !a['bypass']).map((a) => a['to']);
    expect(outright).toEqual(['uD3']);
    expect(why(engine, s0, { type: 'move.step', to: 'uE3' })).toMatch(/From Bypass the vehicle enters only uD3/);
    const s = act(engine, s0, { type: 'move.step', to: 'uD3' }).state;
    expect(s.pieces['v']!.loc).toMatchObject({ hex: 'uD3' });
    expect(s.pieces['v']!.tags[VBM]).toBeUndefined();
    expect(s.pieces['v']!.tags['vca']).toBe(5);
  });

  it('a turret turns on a 1 MP expenditure in Bypass (D3.12: the 2 MP of woods only when actually in them)', () => {
    const { engine, s } = inBypass();
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.turret')).toBe(true);
  });
});

describe('ASLRB D2.34 stationary Bypass, across the turn', () => {
  it('ends its MPh in Bypass, keeps its CAFP into the next Player Turn, then drives out and the position is gone', () => {
    const { engine, s: s0 } = started();
    let s = act(engine, s0, { type: 'move.step', to: 'uE4', bypass: ['uD4'] }).state;
    s = act(engine, s, { type: 'vmove.stop' }).state;
    s = act(engine, s, { type: 'vmove.end' }).state;
    expect(pos(s)).toEqual({ hex: 'uE4', side: 2, cafp: 3 });
    // D2.33: in stationary Bypass it cannot turn its hull to take a shot.
    s = playTo(engine, s, 'ru', 'MPh');
    expect(hullTurnRefusal(engine.env(s), s.pieces['v']!)).toMatch(/stationary Bypass/);
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.turn).toBe(2);
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(pos(s)).toEqual({ hex: 'uE4', side: 2, cafp: 3 });
    s = act(engine, s, { type: 'vmove.start', vehicle: 'v' }).state;
    s = act(engine, s, { type: 'move.step', to: 'uD3' }).state;
    expect(pos(s)).toBeNull();
    s = act(engine, s, { type: 'vmove.stop' }).state;
    s = act(engine, s, { type: 'vmove.end' }).state;
    expect(s.pieces['v']!.tags[VBM]).toBeUndefined();
  });

  it('C.8 "used VBM": an AFV that only moves along another hexside of the hex it Bypasses is a moving target; its VCA change alone is not', () => {
    const { engine, s: s0 } = started();
    let s = act(engine, s0, { type: 'move.step', to: 'uE4', bypass: ['uD4'] }).state;
    s = act(engine, s, { type: 'vmove.stop' }).state;
    s = act(engine, s, { type: 'vmove.end' }).state;
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.pieces['v']!.tags['movingTarget']).toBeUndefined();
    s = act(engine, s, { type: 'vmove.start', vehicle: 'v' }).state;
    s = act(engine, s, { type: 'vmove.turn', vca: 0 }).state;
    expect(s.pieces['v']!.tags['movingTarget']).toBeUndefined();
    s = act(engine, s, { type: 'move.step', to: 'uE4', bypass: ['uD3'] }).state;
    expect(pos(s)).toEqual({ hex: 'uE4', side: 3, cafp: 4 });
    expect(s.pieces['v']!.loc).toMatchObject({ hex: 'uE4' });
    expect(s.pieces['v']!.tags['movingTarget']).toBe(true);
  });

  it('exiting the map from Bypass takes the position off with the counter (D2.33)', () => {
    const { engine, s: s0 } = started();
    const s = act(engine, s0, { type: 'move.step', to: 'uE4', bypass: ['uD4'] }).state;
    expect(pos(s)).not.toBeNull();
    const after = act(engine, s, { type: 'test.exit', id: 'v' }).state;
    expect(after.pieces['v']!.loc.kind).toBe('offboard');
    expect(after.pieces['v']!.tags[VBM]).toBeUndefined();
  });

  it('a wreck keeps its Bypass position (D2.31, D10.2)', () => {
    const { engine, s: s0 } = started();
    const s = act(engine, s0, { type: 'move.step', to: 'uE4', bypass: ['uD4'] }).state;
    const after = act(engine, s, { type: 'test.wreck', id: 'v' }).state;
    expect(after.pieces['v']!.tags['wreck']).toBe(true);
    expect(vbmOf(after, after.pieces['v'])).toEqual({ hex: 'uE4', side: 2, cafp: 3 });
  });
});

describe('ASLRB D2.21, D2.22 Reverse VBM', () => {
  it('the D2.21 EX: Bypass in Reverse along the hexside joining the two rear hexes, 2 x 1 x 4 MP plus the start = 9', () => {
    // VCA 2 (south-east) from E5: its rear hexspine points north-west, at the E4-D4 hexside.
    const { engine, state } = game({ tags: { vca: 2, ca: 2 } });
    let s = act(engine, state, { type: 'vmove.reverse', vehicle: 'v' }).state;
    expect(bypassSteps(engine, s)).toEqual(['uE4>uD4']);
    s = act(engine, s, { type: 'move.step', to: 'uE4', bypass: ['uD4'] }).state;
    expect(spent(engine, s)).toBe(9);
    // It still faces south-east; its CAFP is the vertex it backed away from.
    expect(s.pieces['v']!.tags['vca']).toBe(2);
    expect(pos(s)).toEqual({ hex: 'uE4', side: 2, cafp: 2 });
  });
});

describe('ASLRB D2.4, D2.6 and C10.1 with VBM', () => {
  it('may not end in Motion with the MP for a Bypass step still in hand (Q&A to D2.1 & D2.4)', () => {
    const { engine, s } = started();
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.end')).toBe(false);
  });

  it('may stop in an enemy AFV\'s hex in Bypass of the hexside opposite that AFV\'s own Bypass hexside (out of its LOS)', () => {
    const enemy = (side: number, cafp: number) => [{ id: 'e', def: 'ru.T34M43', side: 'ru', hex: 'uE4', tags: { vca: 0, ca: 0, [VBM]: `uE4:${side}:${cafp}` } } as PieceSpec];
    const stopIn = (pieces: PieceSpec[]) => {
      const { engine, s } = started(game({ pieces }));
      const after = act(engine, s, { type: 'move.step', to: 'uE4', bypass: ['uD4'] }).state;
      return engine.legalActions(after, 'ge').some((a) => a.type === 'vmove.stop');
    };
    expect(stopIn(enemy(5, 0))).toBe(true);
    expect(stopIn(enemy(0, 0))).toBe(false);
  });
});

describe('ASLRB A12.2, D2.32: a concealed vehicle in Bypass (redaction twins)', () => {
  // Twins differ only in the vehicle under the concealment: a T-34 or a KV-2, each in Bypass of E4 at the same CAFP.
  const twin = (def: string) =>
    makeEngine({
      board: 'u',
      terrain: MAP,
      scenario: GE_FIRST,
      modules: [...ASL, ...aslConcealmentModules, blind],
      startPhase: 'PFPh',
      pieces: [{ id: 'v', def, side: 'ge', hex: 'uE4', tags: { vca: 5, ca: 5, concealed: true, [VBM]: 'uE4:2:3' } } as PieceSpec, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uI10' }],
      seed: 'twins',
    });
  const view = (def: string) => {
    const { engine, state } = twin(def);
    const v = redactState(engine, state, 'ru');
    // The decision ids count setup events, which differ with the vehicle's own weapons; they tell nothing of it.
    return { json: JSON.stringify({ ...v, seq: 0, decisions: v.decisions.map((d) => ({ ...d, id: '' })), pieces: Object.fromEntries(Object.keys(v.pieces).sort().map((k) => [k, v.pieces[k]])) }), pieces: Object.values(v.pieces) };
  };
  it('the other side sees the same "?" in both twins, straddling the same hexside at the same CAFP', () => {
    const a = view('ru.T34M43');
    const b = view('ru.KV2');
    expect(a.json).toBe(b.json);
    expect(a.pieces.find((p) => p.side === 'ge')?.tags[VBM]).toBe('uE4:2:3');
  });
});

describe('ASLRB D2.38 TEM in Bypass', () => {
  // A German 4-6-7 in F6 fires on the T-34 in E4 (woods): the infantry passengers' shot and a gun's alike.
  const bed = (tags: Record<string, unknown>) =>
    makeEngine({
      board: 'u',
      terrain: MAP,
      scenario: GE_FIRST,
      modules: ASL,
      startPhase: 'PFPh',
      pieces: [
        { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'uE4', tags: { vca: 5, ca: 5, tca: 5, ...tags } } as PieceSpec,
        { id: 'g', def: 'ge.467', side: 'ge', hex: 'uE6' },
        { id: 'pz', def: 'ru.T34M43', side: 'ge', hex: 'uE7', tags: { vca: 4, ca: 4, tca: 4 } } as PieceSpec,
      ],
    });
  const suppressed = (trace: TraceEntry[], id: string) => trace.find((x) => x.id === id)?.suppressedBy;
  it('no woods TEM against fire on it or a To Hit on it; out of Bypass the woods count', () => {
    for (const [tags, by] of [[{ [VBM]: 'uE4:2:3' }, 'asl.vbm.no-tem'], [{}, undefined]] as const) {
      const { engine, state } = bed(tags);
      const env = engine.env(state);
      const attack = buildAttack(env, { units: ['g'], sw: [], target: 'uE4' }, 'prep', 'ge');
      expect(suppressed(env.explain('fire.drm', { attack }, 0).trace, 'sk1.drm.tem')).toBe(by);
      const th = env.explain('ordnance.thDrm', shotContext(env, { weapon: 'pz', target: 'uE4', targetType: 'VTT', targetVehicle: 't' } as never, 'prep', 'ge'), 0).trace;
      const entry = th.find((x) => x.id === 'sk2.th.tem');
      expect(entry).toBeDefined();
      if (entry) expect(entry.suppressedBy).toBe(by ? 'asl.vbm.no-th-tem' : undefined);
    }
  });
});

describe('ASLRB A12.42: a vehicle in Bypass of a concealed enemy\'s Location', () => {
  const bed = () =>
    makeEngine({
      board: 'u',
      terrain: MAP,
      scenario: GE_FIRST,
      modules: [...ASL, ...aslConcealmentModules, blind],
      counters: { [CZ_DEF_ID]: CZ_DEF },
      startPhase: 'MPh',
      dice: Array(400).fill(3),
      pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ge', hex: 'uE5', tags: { vca: 5, ca: 5 } } as PieceSpec, { id: 'q', def: CZ_DEF_ID, side: 'ru', hex: 'uE4' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE4', tags: { concealed: true } }, { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uI10' }],
    });
  const windowOf = (engine: Engine, s: GameState) => {
    const d = engine.currentDecision(s);
    return d?.kind === 'asl.cz.window' ? (d.data as { window: string }).window : null;
  };
  const pass = (engine: Engine, s: GameState) => {
    for (let d = engine.currentDecision(s); d?.kind === 'firstFire'; d = engine.currentDecision(s)) s = engine.submit(s, { type: 'defPass', side: d.owner, decisionId: d.id } as Action).state;
    return s;
  };
  it('no PAATC as it enters; the PAATC when its MPh ends there', () => {
    const { engine, state } = bed();
    let s = pass(engine, act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state);
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'uE4', bypass: ['uD4'] }).state);
    expect(windowOf(engine, s)).toBeNull();
    expect(pos(s)).toEqual({ hex: 'uE4', side: 2, cafp: 3 });
    s = pass(engine, act(engine, s, { type: 'vmove.stop' }).state);
    s = pass(engine, act(engine, s, { type: 'vmove.end' }).state);
    expect(windowOf(engine, s)).toBe('paatc');
    const d = engine.currentDecision(s)!;
    const r = engine.submit(s, { type: 'cz.window', choice: { yes: false }, side: d.owner, decisionId: d.id } as Action);
    // An Original 3 passes the PAATC: the squad keeps its "?".
    expect(r.events.find((e) => e.type === 'asl.cz.paatc')?.payload).toMatchObject({ passed: true });
    expect(r.state.pieces['r']!.tags['concealed']).toBe(true);
  });
});

describe('ASLRB B26.44: VBM in a hex with Wire', () => {
  it('pays the Wire MP once and makes the Wire Bog Check (+2) on entering the hex; on along its next hexside, neither again', () => {
    const run = (wired: boolean) => {
      const { engine, state } = game();
      let s = wired ? act(engine, state, { type: 'test.fortPlace', fortSide: 'ru', counters: [{ kind: 'wire', hex: 'uE4', hidden: false }] }).state : state;
      s = act(engine, s, { type: 'vmove.start', vehicle: 'v' }).state;
      const r = act(engine, s, { type: 'move.step', to: 'uE4', bypass: ['uD4'] });
      const bog = r.events.find((e) => e.type === 'sk3.vehicle.bog')?.payload as { drm: number } | undefined;
      return { engine, s: r.state, spent: spent(engine, r.state)!, bog };
    };
    const plain = run(false);
    const wired = run(true);
    expect(plain.bog).toBeUndefined();
    expect(wired.bog).toBeDefined();
    expect(wired.bog!.drm).toBeGreaterThanOrEqual(2);
    expect(wired.spent - plain.spent).toBeGreaterThan(0);
    expect(wired.s.pieces['v']!.tags['bogged']).toBeUndefined();
    let s = act(wired.engine, wired.s, { type: 'vmove.turn', vca: 0 }).state;
    const on = act(wired.engine, s, { type: 'move.step', to: 'uE4', bypass: ['uD3'] });
    s = on.state;
    expect(on.events.some((e) => e.type === 'sk3.vehicle.bog')).toBe(false);
    expect(spent(wired.engine, s)).toBe(wired.spent + 1 + 2);
  });
});

describe('ASLRB D2.31, B29.4: no VBM along a hexside touching a roadblock hexside, vertices included', () => {
  it('a roadblock on the E5-E4 hexside bars the E4-D4 hexside, which starts at their shared vertex; one far off does not', () => {
    const run = (a: string, b: string) => {
      const { engine, state } = game();
      const k = sideToward(statics(engine.env(state)).map, a, b)!;
      let s = act(engine, state, { type: 'test.fortPlace', fortSide: 'ru', counters: [{ kind: 'roadblock', hex: a, hidden: false, hexside: k }] }).state;
      s = act(engine, s, { type: 'vmove.start', vehicle: 'v' }).state;
      return { engine, s };
    };
    const near = run('uE5', 'uE4');
    expect(bypassSteps(near.engine, near.s)).toEqual([]);
    expect(why(near.engine, near.s, { type: 'move.step', to: 'uE4', bypass: ['uD4'] })).toMatch(/roadblock/i);
    const far = run('uH8', 'uH9');
    expect(bypassSteps(far.engine, far.s)).toEqual(['uE4>uD4']);
  });
});

describe('ASLRB C10.1: no Bypass while towing a Gun [EXC: a 5/8" 76-107mm MTR]', () => {
  it('a Gun in tow bars VBM; an 81mm MTR in tow does not', () => {
    const tow = (def: string) => started(game({ pieces: [{ id: 'g', def, side: 'ge', aboard: 'v', tags: { ca: 0, limbered: true, inTow: true } } as PieceSpec] }));
    const gun = tow('ge.AT75L');
    expect(bypassSteps(gun.engine, gun.s)).toEqual([]);
    expect(why(gun.engine, gun.s, { type: 'move.step', to: 'uE4', bypass: ['uD4'] })).toMatch(/towing a Gun may not use Bypass/);
    const mtr = tow('am.MTR81s');
    expect(bypassSteps(mtr.engine, mtr.s)).toEqual(['uE4>uD4']);
  });
});

describe('ASLRB D2.34, A11.8: Street Fighting vs a vehicle in Bypass from the obstacle (Q&A to A11.8 & D2.34)', () => {
  it('using VBM: Infantry in the Bypassed woods may CC it by Reaction Fire where they are, at -1', () => {
    const { engine, s: s0 } = started(game({ pieces: [{ id: 'q', def: 'ru.447', side: 'ru', hex: 'uE4' }] }));
    const s = act(engine, s0, { type: 'move.step', to: 'uE4', bypass: ['uD4'] }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    expect(engine.legalActions(s, 'ru')).toContainEqual(expect.objectContaining({ type: 'reactionFire.street', unit: 'q' }));
    const r = act(engine, s, { type: 'reactionFire.street', unit: 'q' });
    const cc = r.events.find((e) => e.type === 'sk3.cc.vsVehicle')?.payload as { drmExplain: { label: string }[] };
    expect(cc.drmExplain.map((d) => d.label)).toContain('-1 Street Fighting Ambush (ASLRB A11.8, D2.34)');
    expect(r.state.pieces['q']!.loc).toEqual({ kind: 'hex', hex: 'uE4' });
    expect(r.state.pieces['q']!.tags['fire']).toBe('first');
    // Not in Bypass (an Open Ground hex outright, no road): nothing to Street Fight.
    const plain = started(game({ pieces: [{ id: 'q', def: 'ru.447', side: 'ru', hex: 'uD4' }] }));
    const s2 = act(plain.engine, plain.s, { type: 'move.step', to: 'uE4', bypass: ['uD4'] }).state;
    expect(plain.engine.legalActions(s2, 'ru').some((a) => a.type === 'reactionFire.street')).toBe(false);
  });

  it('stationary Bypass: -1 to their CC vs it and +1 to its CC vs them in the CCPh only', () => {
    const { engine, state } = game({ hex: 'uE4', tags: { [VBM]: 'uE4:2:3' }, pieces: [{ id: 'q', def: 'ru.447', side: 'ru', hex: 'uE4' }] });
    const cc = { ...state, phase: 'CCPh' };
    const labels = (s: GameState, q: 'cc.drm' | 'cc.targetDrm', ctx: Record<string, unknown>) => engine.env(s).explain(q, { hex: 'uE4', ...ctx } as never, 0).trace.filter((t) => t.before !== t.after).map((t) => t.label);
    expect(labels(cc, 'cc.drm', { attackers: ['q'], targets: ['v'], side: 'ru' })).toContain('-1 Street Fighting Ambush (vehicle in Bypass)');
    expect(labels(cc, 'cc.targetDrm', { attackers: ['v'], targets: ['q'], side: 'ge', target: 'q' })).toContain('+1 Street Fighting Ambush (vehicle in Bypass)');
    expect(labels(state, 'cc.drm', { attackers: ['q'], targets: ['v'], side: 'ru' })).not.toContain('-1 Street Fighting Ambush (vehicle in Bypass)');
    const out = game({ hex: 'uE4', pieces: [{ id: 'q', def: 'ru.447', side: 'ru', hex: 'uE4' }] });
    expect(labels({ ...out.state, phase: 'CCPh' }, 'cc.drm', { attackers: ['q'], targets: ['v'], side: 'ru' })).not.toContain('-1 Street Fighting Ambush (vehicle in Bypass)');
  });
});

describe('ASLRB E11.2 a Convoy vehicle in VBM', () => {
  // E11.2: "one extra MP (as if towing a Gun) per hex entered (or per hexside if using VBM)".
  it('pays its extra MP per hexside moved along in Bypass, not per hex entered', () => {
    const g = makeEngine({
      board: 'u',
      terrain: MAP,
      scenario: GE_FIRST,
      modules: [...ASL, aslConvoyModule, blind],
      startPhase: 'MPh',
      dice: Array(400).fill(3),
      pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ge', hex: 'uE5', tags: { vca: 5, ca: 5 } } as PieceSpec, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uI10' }],
    });
    const s0 = act(g.engine, g.state, { type: 'vmove.start', vehicle: 'v' }).state;
    const convoy = (s: GameState): GameState => ({ ...s, ext: { ...s.ext, [PLATOONS_EXT]: { next: 2, list: { P1: { id: 'P1', side: 'ge', members: ['v'], convoy: true, line: ['v'] } } } } });
    const cost = (s: GameState) => {
      const env = g.engine.env(s);
      const ms = moveState(env)! as Parameters<typeof vbmOptions>[1];
      const o = vbmOptions(env, ms, s.pieces['v']!)[0]!;
      return { o, mp: vbmCost(env, ms, s.pieces['v']!, o) };
    };
    // Into E4's Bypass (a new hex): 2 x 1 Open Ground; in Convoy one more, once.
    expect(cost(s0).mp).toBe(2);
    expect(cost(convoy(s0)).o.newHex).toBe(true);
    expect(cost(convoy(s0)).mp).toBe(3);
    // Along a second hexside of the same hex (no hex entered): one more again for the Convoy vehicle.
    let s = act(g.engine, s0, { type: 'move.step', to: 'uE4', bypass: ['uD4'] }).state;
    s = act(g.engine, s, { type: 'vmove.turn', vca: 0 }).state;
    expect(cost(s)).toMatchObject({ o: { newHex: false }, mp: 2 });
    expect(cost(convoy(s)).mp).toBe(3);
    // A hex entered outright (no VBM) is one extra MP per hex, as before.
    const env = g.engine.env(convoy(s0));
    expect(env.query('vehicle.extraMp', { vehicle: 'v', hex: 'uD3' }, 0)).toBe(1);
    expect(env.query('vehicle.extraMp', { vehicle: 'v', hex: 'uD3', vbm: true }, 0)).toBe(0);
    expect(g.engine.env(s0).query('vehicle.vbmSideMp', { vehicle: 'v' }, 0)).toBe(0);
  });
});

describe('ASLRB E11.22 a Convoy vehicle may not re-enter its last previously-occupied hex', () => {
  // Out of the woods hex E4 into E5, then turned to VCA 5: the E4-D4 hexside lies straight ahead, a Bypass step back into E4.
  const backToE4 = (inConvoy: boolean) => {
    const g = makeEngine({
      board: 'u',
      terrain: MAP,
      scenario: GE_FIRST,
      modules: [...ASL, aslConvoyModule, blind],
      startPhase: 'MPh',
      dice: Array(400).fill(3),
      pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ge', hex: 'uE4', tags: { vca: 2, ca: 2 } } as PieceSpec, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uI10' }],
    });
    const convoy = (s: GameState): GameState => (inConvoy ? { ...s, ext: { ...s.ext, [PLATOONS_EXT]: { next: 2, list: { P1: { id: 'P1', side: 'ge', members: ['v'], convoy: true, line: ['v'] } } } } } : s);
    let s = convoy(act(g.engine, g.state, { type: 'vmove.start', vehicle: 'v' }).state);
    s = act(g.engine, s, { type: 'move.step', to: 'uE5' }).state;
    s = act(g.engine, s, { type: 'vmove.turn', vca: 5 }).state;
    return { engine: g.engine, s };
  };

  it('not in Bypass either: the VBM step back into the hex it just left is neither offered nor accepted', () => {
    const free = backToE4(false);
    expect(bypassSteps(free.engine, free.s)).toEqual(['uE4>uD4']);
    const { engine, s } = backToE4(true);
    expect(bypassSteps(engine, s)).toEqual([]);
    expect(why(engine, s, { type: 'move.step', to: 'uE4', bypass: ['uD4'] })).toMatch(/re-enter the hex it last occupied.*E11\.22/);
    // Straight on into D4 stays open.
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.step' && a['to'] === 'uD4' && !a['bypass'])).toBe(true);
  });
});
