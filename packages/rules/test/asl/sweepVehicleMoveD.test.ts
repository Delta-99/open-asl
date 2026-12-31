import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, QueryEnv, RuleModule } from '@asl/engine';
import {
  REVERSE_MOTION,
  VBM,
  WOODS_PARTIAL_EXT,
  aslCoreModules,
  firerLos,
  fortCounters,
  hexPixel,
  moveState,
  piecesModule,
  sideToward,
  statics,
  trailBreaksAt,
  turnModule,
  vbmLosPoint,
  vbmOf,
  type FortPlacement,
  type HexTerrainSpec,
  type ScenarioDef,
  type SetupAction,
} from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { recallDistances } from '../../src/sk3/recall';
import { T3 } from '../../src/sk3/status';
import { RU_VS_GE, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Vehicle movement in full ASL, rule by rule: Reverse Movement and Bypass (ASLRB D2.2, D2.22, D2.24, D2.3, D2.32, D2.37,
 * A2.3), Motion status (D2.4), no vehicle advance (D2.1, A4.7), Reverse under Recall (D5.341), Reverse along a woods Trail
 * Break (B13.421), and LOS to a vehicle's CAFP past a roadblock and SMOKE (B9.2, B29.2, A24.2).
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GE_FIRST: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
type Step = Omit<Action, 'decisionId' | 'side'> & Record<string, unknown>;
const why = (engine: Engine, s: GameState, a: Step) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as Action);
/** Passes every Defensive First Fire chance the other side is offered. */
const passFire = (engine: Engine, s: GameState) => {
  let t = s;
  for (let i = 0; i < 12 && engine.currentDecision(t)?.kind === 'firstFire'; i++) t = act(engine, t, { type: 'defPass' }).state;
  return t;
};
const play = (engine: Engine, s: GameState, ...as: Step[]) => as.reduce((t, a) => passFire(engine, act(engine, t, a).state), s);
const forts: RuleModule = {
  id: 'test.sweepForts',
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

// ------------------------------------------------------------------------------------------------ Bypass geometry
const OPEN: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
type Dir = 'N' | 'S' | 'NE' | 'NW' | 'SE' | 'SW';
function stepDir(env: QueryEnv, hex: string, d: Dir): string {
  const map = statics(env).map;
  const c = hexPixel(map.hex(hex)!.cube);
  const want = { N: [0, -1], S: [0, 1], NE: [1, -1], NW: [-1, -1], SE: [1, 1], SW: [-1, 1] }[d];
  const n = map.neighbors(hex).find((h) => {
    const p = hexPixel(map.hex(h)!.cube);
    return Math.sign(Math.round(p.x - c.x)) === want[0] && Math.sign(Math.round(p.y - c.y)) === want[1];
  });
  if (!n) throw new Error(`no ${d} of ${hex}`);
  return n;
}
const walk = (env: QueryEnv, hex: string, ...ds: Dir[]) => ds.reduce((h, d) => stepDir(env, h, d), hex);
// A PSW 234/1 in Bypass of woods uE4 along its south-east hexside (0), its CAFP the vertex it shares with its south-east and
// south neighbours (corner 1), facing on along that hexside.
const X = 'uE4';
const AT = `${X}:0:1`;
const bypassGame = (pieces: PieceSpec[], opts: { tags?: Record<string, unknown>; hexMarkers?: Record<string, Record<string, unknown>> } = {}) =>
  makeEngine({
    board: 'u',
    terrain: { ...OPEN, [X]: { terrain: 'woods' } },
    scenario: GE_FIRST,
    modules: [...ASL, forts],
    startPhase: 'PFPh',
    dice: Array(200).fill(3),
    ...(opts.hexMarkers ? { hexMarkers: opts.hexMarkers } : {}),
    pieces: [{ id: 'v', def: 'ge.psw2341', side: 'ge', hex: X, tags: { vca: 3, ca: 3, [VBM]: AT, ...opts.tags } } as PieceSpec, ...pieces],
  });
const probeEnv = () => {
  const { engine, state } = bypassGame([]);
  return engine.env(state);
};

describe('ASLRB D2.32 (Q&A [J1]): a vehicle in Bypass moving in Reverse is fired on at the same CAFP', () => {
  it('backing into Bypass it keeps its front CAFP; in Reverse Motion in the next Player Turn the LOS point is the same, and the LOS to it is judged there', () => {
    // A T-34 in uE5 facing south-east backs along the uE4-uD4 hexside (the D2.21 EX).
    const { engine, state } = makeEngine({ board: 'u', terrain: { ...OPEN, [X]: { terrain: 'woods' } }, scenario: GE_FIRST, modules: ASL, startPhase: 'MPh', dice: Array(200).fill(3), pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ge', hex: 'uE5', tags: { vca: 2, ca: 2 } }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uI10' }] });
    let s = play(engine, state, { type: 'vmove.reverse', vehicle: 'v' }, { type: 'move.step', to: 'uE4', bypass: ['uD4'] });
    expect(moveState(engine.env(s))!.vehicle!.reverse).toBe(true);
    const pos = vbmOf(s, s.pieces['v']);
    expect(pos).toEqual({ hex: 'uE4', side: 2, cafp: 2 });
    const whileReversing = vbmLosPoint(engine.env(s), s.pieces['v']);
    // The same position for a vehicle placed there going forward: the same point.
    const still = makeEngine({ board: 'u', terrain: { ...OPEN, [X]: { terrain: 'woods' } }, scenario: GE_FIRST, modules: ASL, startPhase: 'PFPh', pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ge', hex: X, tags: { vca: 2, ca: 2, [VBM]: 'uE4:2:2' } }] });
    expect(whileReversing).toEqual(vbmLosPoint(still.engine.env(still.state), still.state.pieces['v']));
    // Next Player Turn, still there in Reverse Motion: the same point.
    const after = makeEngine({ board: 'u', terrain: { ...OPEN, [X]: { terrain: 'woods' } }, scenario: GE_FIRST, modules: ASL, startPhase: 'PFPh', pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ge', hex: X, tags: { vca: 2, ca: 2, [VBM]: 'uE4:2:2', [REVERSE_MOTION]: true, [T3.motion]: true } }] });
    s = playTo(after.engine, after.state, 'ru', 'PFPh');
    expect(s.pieces['v']!.tags[REVERSE_MOTION]).toBe(true);
    expect(vbmLosPoint(after.engine.env(s), s.pieces['v'])).toEqual(whileReversing);
    // A Russian squad two hexes north sees it only across the woods of its own hex: blocked; one two hexes south is clear.
    const env = after.engine.env(s);
    const n = walk(env, X, 'N', 'N');
    const so = walk(env, X, 'S', 'S');
    expect(firerLos(env, n, { target: X, units: [], sw: [] }).clear).toBe(false);
    expect(firerLos(env, so, { target: X, units: [], sw: [] }).clear).toBe(true);
  });
});

describe('ASLRB D2.37 (Q&A to B9.2 & D2.3, A24.2 & D2.3): the LOS to a CAFP past walls and SMOKE of other hexes', () => {
  it('a roadblock on a hexside of neither the firer\'s hex nor the vehicle\'s blocks the LOS to the CAFP that crosses it', () => {
    const env0 = probeEnv();
    const s1 = walk(env0, X, 'S');
    const s2 = walk(env0, X, 'S', 'S');
    const s3 = walk(env0, X, 'S', 'S', 'S');
    const { engine, state } = bypassGame([{ id: 'f', def: 'ru.447', side: 'ru', hex: s3 }]);
    expect(firerLos(engine.env(state), s3, { target: X, units: ['f'], sw: [] }).clear).toBe(true);
    const rb: FortPlacement = { kind: 'roadblock', hex: s2, hidden: false, hexside: sideToward(statics(engine.env(state)).map, s2, s1)! } as FortPlacement;
    const s = act(engine, state, { type: 'test.fortPlace', fortSide: 'ru', counters: [rb] }).state;
    expect(firerLos(engine.env(s), s3, { target: X, units: ['f'], sw: [] }).clear).toBe(false);
  });

  it('SMOKE in the vehicle\'s own hex, or in a hex the LOS passes through, hinders fire at the CAFP; SMOKE in a hex the LOS only touches at the CAFP does not', () => {
    const env0 = probeEnv();
    const s1 = walk(env0, X, 'S');
    const s2 = walk(env0, X, 'S', 'S');
    const se = walk(env0, X, 'SE');
    const smokeParts = (hex: string) => {
      const { engine, state } = bypassGame([{ id: 'f', def: 'ru.447', side: 'ru', hex: s2 }], { hexMarkers: { [hex]: { smoke58: 'smoke@ru' } } });
      const los = firerLos(engine.env(state), s2, { target: X, units: ['f'], sw: [] });
      expect(los.clear).toBe(true);
      return los.parts.filter((p) => /smoke/i.test(p.label)).map((p) => p.hex);
    };
    // In its own hex: the target's Location is in SMOKE (A24.2).
    expect(smokeParts(X)).toEqual([X]);
    // In the hex between the firer and the CAFP.
    expect(smokeParts(s1)).toEqual([s1]);
    // The other hex at the CAFP, which this LOS never enters (Q&A to A24.2 & D2.3: "No").
    expect(smokeParts(se)).toEqual([]);
  });
});

describe('ASLRB D2.4 (Q&A [K33-ML]): ending in Motion with MP left gives the DEFENDER no fire on the unspent MP', () => {
  // A T-34 (16 MP) on board y faces north in yM5; yM3 beyond yM4 is woods (8 MP, or 2 in Bypass). A German squad in yK4 sees yM4.
  const bed = () =>
    makeEngine({ scenario: RU_VS_GE, modules: ASL, startPhase: 'MPh', terrain: { yM3: { terrain: 'woods' }, yM4: { terrain: 'open' }, yM5: { terrain: 'open' }, yL4: { terrain: 'open' }, yK4: { terrain: 'open' } } as never, pieces: [{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yK4' }] });
  const atM4 = (declared = 14) => {
    const { engine, state } = bed();
    const s = play(engine, state, { type: 'vmove.start', vehicle: 't34' }, { type: 'move.step', to: 'yM4', declared });
    expect(moveState(engine.env(s))!.spent['t34']).toBe(declared + 1);
    return { engine, s };
  };

  it('ending toward the woods with 1 MP left (2 to Bypass it, 8 to enter) spends none of it: no Delay, no MP recorded, no further First Fire chance on them', () => {
    const { engine, s } = atM4();
    expect(engine.env(s).query('los.trace', { from: 'yK4', to: 'yM4' }, { clear: true, hindrance: 0, parts: [] }).clear).toBe(true);
    const r = act(engine, s, { type: 'vmove.end', toward: 'yM3' });
    const moves = r.events.filter((e) => e.type === 'sk3.vehicle.move').map((e) => e.payload as { kind: string; mp: number });
    expect(moves.some((m) => m.kind === 'delay' || m.mp > 0)).toBe(false);
    expect(r.events.some((e) => e.type === 'sk1.move.state' && ((e.payload as { state: { spent: Record<string, number> } | null }).state?.spent['t34'] ?? 15) > 15)).toBe(false);
    const t = passFire(engine, r.state);
    expect(moveState(engine.env(t))).toBeFalsy();
    expect(t.pieces['t34']!.tags[T3.motion]).toBe(true);
  });

  it('a stopped vehicle\'s MP left are spent as Delay instead, and those the DEFENDER may fire on', () => {
    // 3 MP left: one to stop, two as Delay.
    const { engine, s: s0 } = atM4(12);
    const s = play(engine, s0, { type: 'vmove.stop' });
    const r = act(engine, s, { type: 'vmove.end' });
    const moves = r.events.filter((e) => e.type === 'sk3.vehicle.move').map((e) => e.payload as { kind: string; mp: number });
    expect(moves).toEqual(expect.arrayContaining([expect.objectContaining({ kind: 'delay', mp: 2 })]));
  });

  it('next Player Turn the vehicle is still in Motion and moves on with no start MP', () => {
    const { engine, s: s0 } = atM4();
    let s = play(engine, s0, { type: 'vmove.end', toward: 'yM3' });
    s = playTo(engine, s, 'ru', 'MPh');
    expect([s.turn, s.attacker]).toEqual([2, 'ru']);
    expect(s.pieces['t34']!.tags[T3.motion]).toBe(true);
    s = play(engine, s, { type: 'vmove.start', vehicle: 't34' });
    expect(moveState(engine.env(s))!.spent['t34']).toBe(0);
    expect(why(engine, s, { type: 'move.step', to: 'yM3' })).toBeNull();
  });
});

describe('ASLRB D2.1, A4.7: a vehicle never advances in the APh', () => {
  it('no advance is listed for a vehicle (nor a vehicle move), while the squad beside it is offered its advance; one asked for is refused', () => {
    const { engine, state } = makeEngine({ scenario: RU_VS_GE, modules: ASL, startPhase: 'APh', pieces: [{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'yM5' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yA1' }] });
    const legal = engine.legalActions(state, 'ru');
    const advances = legal.filter((a) => a.type === 'advance');
    expect(advances.length).toBeGreaterThan(0);
    expect(advances.some((a) => (a['units'] as string[]).includes('t34'))).toBe(false);
    // Only a CE change is offered it (D5.3 allows that in any phase); no move of any kind.
    expect(legal.some((a) => ['vmove.start', 'vmove.begin', 'vmove.reverse', 'move.start', 'move.step'].includes(a.type))).toBe(false);
    expect(why(engine, state, { type: 'advance', units: ['t34'], to: 'yM4' })).not.toBeNull();
    expect(why(engine, state, { type: 'vmove.start', vehicle: 't34' })).not.toBeNull();
  });
});

describe('ASLRB D5.341 (Q&A [VFTT #9] to D3.7 & D5.341): a Recalled AFV may use Reverse Movement on its way out', () => {
  // Board y; the Russians entered by the S edge (hexrow 10). The T-34 faces north in yM9, its friendly edge behind it.
  const ENTERED_SOUTH = { ...RU_VS_GE, forces: [{ id: 'ru', group: 'Russians', side: 'ru', units: [], setup: { kind: 'enter', turn: 1, edge: 'S' } }] };
  const bed = () => makeEngine({ pieces: [{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM9', tags: { vca: 0, ca: 0, recall: true, maDisabled: true } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yA1' }], scenario: ENTERED_SOUTH as never, modules: ASL, startPhase: 'MPh' });

  it('it starts in Reverse and backs into the rear hex nearer its edge; the other rear hex, off the shortest route, is refused', () => {
    const { engine, state } = bed();
    expect(why(engine, state, { type: 'vmove.reverse', vehicle: 't34' })).toBeNull();
    const s = play(engine, state, { type: 'vmove.reverse', vehicle: 't34' });
    const dist = recallDistances(engine.env(s), s.pieces['t34']!);
    expect(dist.get('yM10')!).toBeLessThan(dist.get('yM9')!);
    expect(engine.legalActions(s, 'ru').filter((a) => a.type === 'move.step').map((a) => a['to'])).toEqual(['yM10']);
    expect(why(engine, s, { type: 'move.step', to: 'yL9' })).toMatch(/Recalled AFV heads for its friendly board edge/);
    const t = play(engine, s, { type: 'move.step', to: 'yM10' });
    expect(t.pieces['t34']!.loc).toMatchObject({ kind: 'hex', hex: 'yM10' });
    // It still faces north: it went backwards, 1 MP x 4 plus the start.
    expect(t.pieces['t34']!.tags[T3.vca]).toBe(0);
    expect(moveState(engine.env(t))!.spent['t34']).toBe(5);
  });
});

describe('ASLRB B13.421, D2.2 (Q&A [K33] to B13.421 & D2.2): Reverse Movement and a woods Trail Break', () => {
  // Board u: woods in uK4, Open Ground round it. A T-34 in uK5 facing uK4 drives in (a partial TB), then backs out.
  const SC = { firstSide: 'ru', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };
  const bed = (vca: number, pieces: PieceSpec[] = []) =>
    makeEngine({ board: 'u', terrain: { uK4: { terrain: 'woods' }, uK5: { terrain: 'open' }, uK3: { terrain: 'open' } }, scenario: SC as never, modules: ASL, startPhase: 'MPh', pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ru', hex: 'uK5', tags: { vca, ca: vca } }, { id: 'far', def: 'ge.467', side: 'ge', hex: 'uY10' }, ...pieces] });
  const VCA = (() => {
    for (let vca = 0; vca < 6; vca++) {
      const { engine, state } = bed(vca);
      const s = play(engine, state, { type: 'vmove.start', vehicle: 'v' });
      if (why(engine, s, { type: 'move.step', to: 'uK4' }) === null) return vca;
    }
    throw new Error('no VCA');
  })();

  it('having made a partial TB entering the woods, it stops, starts in Reverse and backs out the way it came: allowed, and the partial TB is removed', () => {
    const { engine, state } = bed(VCA);
    let s = play(engine, state, { type: 'vmove.start', vehicle: 'v' });
    engine.forceDice(1, 1);
    s = play(engine, s, { type: 'move.step', to: 'uK4' });
    expect((s.ext[WOODS_PARTIAL_EXT] as Record<string, unknown[]>)['uK4']).toHaveLength(1);
    s = play(engine, s, { type: 'vmove.stop' });
    expect(why(engine, s, { type: 'vmove.reverse', vehicle: 'v' })).toBeNull();
    s = play(engine, s, { type: 'vmove.reverse', vehicle: 'v' });
    engine.forceDice(1, 1, 1, 1);
    expect(why(engine, s, { type: 'move.step', to: 'uK5' })).toBeNull();
    s = play(engine, s, { type: 'move.step', to: 'uK5' });
    expect(s.pieces['v']!.loc).toMatchObject({ kind: 'hex', hex: 'uK5' });
    expect(s.pieces['v']!.tags[T3.vca]).toBe(VCA);
    expect(s.ext[WOODS_PARTIAL_EXT]).toBeUndefined();
    expect(trailBreaksAt(engine.env(s), 'uK4')).toEqual([]);
  });

  it('a second tank backs into the woods along the full TB the first made (it may), with no Bog Check', () => {
    // The first T-34 drives uK5 -> uK4 -> uK3; the second, in uK3 facing on the same way, has uK4 behind it.
    const { engine, state } = bed(VCA, [{ id: 'w', def: 'ru.T34M43', side: 'ru', hex: 'uK3', tags: { vca: VCA, ca: VCA } }]);
    let s = play(engine, state, { type: 'vmove.start', vehicle: 'v' });
    engine.forceDice(1, 1);
    s = play(engine, s, { type: 'move.step', to: 'uK4' }, { type: 'move.step', to: 'uK3' });
    for (const type of ['vmove.stop', 'vmove.end', 'move.end']) if (moveState(engine.env(s)) && why(engine, s, { type }) === null) s = play(engine, s, { type });
    expect(trailBreaksAt(engine.env(s), 'uK4')).toHaveLength(1);
    s = play(engine, s, { type: 'vmove.reverse', vehicle: 'w' });
    expect(why(engine, s, { type: 'move.step', to: 'uK4' })).toBeNull();
    const r = act(engine, s, { type: 'move.step', to: 'uK4' });
    expect(r.events.some((e) => e.type === 'sk3.vehicle.bog')).toBe(false);
    expect(r.state.pieces['w']!.loc).toMatchObject({ kind: 'hex', hex: 'uK4' });
  });
});

describe('ASLRB D2.3, D2.22, A2.3: Reverse VBM along a hexside of a half hex', () => {
  // Board u's uN0 is a half hex on the north edge, here woods; a T-34 stands in uN1 below it.
  const bed = (vca: number) =>
    makeEngine({ board: 'u', terrain: { uN0: { terrain: 'woods' }, uN1: { terrain: 'open' }, uM1: { terrain: 'open' }, uO1: { terrain: 'open' } }, scenario: GE_FIRST, modules: ASL, startPhase: 'MPh', dice: Array(100).fill(3), pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ge', hex: 'uN1', tags: { vca, ca: vca } }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uZ10' }] });

  it('a half hex is playable: backing along its hexside with uM1 (or uO1) is offered and taken, in Bypass of it, and ends the MPh there', () => {
    for (const [vca, via] of [[2, 'uM1'], [3, 'uO1']] as const) {
      const { engine, state } = bed(vca);
      expect(statics(engine.env(state)).map.hex('uN0')!.halfHex).toBe(true);
      let s = play(engine, state, { type: 'vmove.reverse', vehicle: 'v' });
      const offered = engine.legalActions(s, 'ge').filter((a) => a.type === 'move.step' && a['to'] === 'uN0' && a['bypass']).map((a) => (a['bypass'] as string[]).join(','));
      expect(offered).toEqual([via]);
      s = play(engine, s, { type: 'move.step', to: 'uN0', bypass: [via] });
      expect(s.pieces['v']!.loc).toMatchObject({ kind: 'hex', hex: 'uN0' });
      expect(vbmOf(s, s.pieces['v'])).toMatchObject({ hex: 'uN0' });
      // Twice the Open Ground MP, times four in Reverse, plus the start.
      expect(moveState(engine.env(s))!.spent['v']).toBe(9);
      expect(why(engine, s, { type: 'vmove.stop' })).toBeNull();
    }
  });
});

describe('the setup a full-ASL scenario hands the player', () => {
  it('a vehicle set up on the map without a Motion request starts stopped', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: { ...GE_FIRST, ruleset: 'full-asl', forces: [{ id: 'ge', side: 'ge', units: [{ def: 'ge.pzivf2', count: 1 }], setup: { kind: 'area', description: 'test', hexes: ['uE4', 'uE5'] } }] } as Partial<ScenarioDef> as never,
      modules: ASL,
      startPhase: 'setup',
      pieces: [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uI10' }],
    });
    const id = Object.values(state.pieces).find((p) => p.defId === 'ge.pzivf2')!.id;
    const a = { type: 'setup.place', placements: { [id]: 'uE5' }, vehicles: { [id]: { vca: 0 } } } as unknown as SetupAction;
    const s = act(engine, state, a as never).state;
    expect(s.pieces[id]!.loc).toMatchObject({ kind: 'hex', hex: 'uE5' });
    expect(s.pieces[id]!.tags[T3.motion]).toBeUndefined();
  });
});
