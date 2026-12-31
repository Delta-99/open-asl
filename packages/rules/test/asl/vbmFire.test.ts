import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, QueryEnv, RuleModule } from '@asl/engine';
import { VBM, aslCoreModules, fortCounters, sideToward, waIneligible, type FortPlacement, bypassFacings, bypassGeometry, bypassHitFacing, buildAttack, firerLos, hexPixel, mgBears, moveState, ordnanceLos, piecesModule, playerTurnLeftovers, shotContext, hexOfLoc, statics, turnModule, vbmLosPoint, vbmOf, type CounterDef, type FireAttackCtx, type HexTerrainSpec, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, playTo, type PieceSpec } from '../fixtures';
import { canKillOrShockOnFive } from '../../src/sk3/enemyAfvHex';
import { VBM_LAST_FIRED, throughUnarmoredFacing } from '../../src';

/*
 * Fire to and from a vehicle in Bypass (ASLRB D2.32-D2.37, D2.321, C5.5, C6.15, D9.4) on board u's grid. The D2.321 EX's
 * PSW 234/2 in Bypass at 23BB3 (here a PSW 234/1, also a Slow Turret) is set the same way in uE4 (a woods hex): along the hexside it shares with its south-east
 * neighbour (the EX's CC4), its CAFP the vertex it shares with that hex and its south neighbour (the EX's BB4), facing on
 * past it. Hexes of the EX are found here by their direction from uE4: BB4 = S, AA4 = SW, BB2 = N, CC3 = NE.
 */
const MAP: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
MAP['uE4'] = { terrain: 'woods' };
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const forts: RuleModule = {
  id: 'test.forts',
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
const ASL: RuleModule[] = [...SK, ...aslCoreModules, forts];
const GE_FIRST = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const X = 'uE4';
// Along the south-east hexside (0), its CAFP the south-east corner (1): VCA 3 (between south and south-west), on along the hexside.
const AT = `${X}:0:1`;

type Dir = 'N' | 'S' | 'NE' | 'NW' | 'SE' | 'SW';
function step(env: QueryEnv, hex: string, d: Dir): string {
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
const walk = (env: QueryEnv, hex: string, ...ds: Dir[]) => ds.reduce((h, d) => step(env, h, d), hex);

const game = (opts: { pieces?: PieceSpec[]; def?: string; tags?: Record<string, unknown>; phase?: string; terrain?: Record<string, HexTerrainSpec>; asl?: boolean; counters?: Record<string, CounterDef> } = {}) =>
  makeEngine({
    board: 'u',
    ...(opts.counters ? { counters: opts.counters } : {}),
    terrain: { ...MAP, ...opts.terrain },
    scenario: GE_FIRST,
    modules: opts.asl === false ? SK : ASL,
    startPhase: opts.phase ?? 'PFPh',
    dice: Array(400).fill(3),
    pieces: [{ id: 'v', def: opts.def ?? 'ge.psw2341', side: 'ge', hex: X, tags: { vca: 3, ca: 3, [VBM]: AT, ...opts.tags } } as PieceSpec, ...(opts.pieces ?? [])],
  });

describe('ASLRB D2.32, D2.321 EX: the Bypass VCA and Target Facings', () => {
  it('front: the hex ahead of the CAFP and the rows converging on it; rear the same behind; the rest side', () => {
    const { engine, state } = game();
    const env = engine.env(state);
    const g = bypassGeometry(env, vbmOf(state, state.pieces['v'])!)!;
    // The arc hexspine the geometry finds is the VCA the vehicle was given.
    expect(g.spine).toBe(3);
    const s = (...ds: Dir[]) => walk(env, X, ...ds);
    // BB4, AA5, BB5, Z5, AA6, BB6.
    const front = [s('S'), s('S', 'SW'), s('S', 'S'), s('S', 'SW', 'SW'), s('S', 'S', 'SW'), s('S', 'S', 'S')];
    // CC3, CC2, DD2, CC1, DD1, EE2.
    const rear = [s('NE'), s('NE', 'N'), s('NE', 'NE'), s('NE', 'N', 'N'), s('NE', 'N', 'NE'), s('NE', 'NE', 'NE')];
    const side = [X, s('SE'), s('SW'), s('N'), s('NW'), s('SE', 'S')];
    const f = bypassFacings(env, state.pieces['v']!, [...front, ...rear, ...side]);
    for (const h of front) expect([h, f[h]]).toEqual([h, 'front']);
    for (const h of rear) expect([h, f[h]]).toEqual([h, 'rear']);
    for (const h of side) expect(f[h]).toMatch(/^side/);
    // The two hexes it straddles lie on either hand.
    expect(f[X]).not.toBe(f[s('SE')]);
  });

  it('Target Facing by the firer\'s hex: a hull hit from the bypassed hex is a side hit, a turret hit by where the TCA points (Q&A to D2.32 & D3.2)', () => {
    const { engine, state } = game();
    const env = engine.env(state);
    const v = state.pieces['v']!;
    const s = (...ds: Dir[]) => walk(env, X, ...ds);
    expect(bypassHitFacing(env, v, s('S', 'S'), 'hull')).toBe('front');
    expect(bypassHitFacing(env, v, s('NE', 'N'), 'hull')).toBe('rear');
    expect(bypassHitFacing(env, v, s('SW'), 'hull')).toBe('side');
    expect(bypassHitFacing(env, v, X, 'hull')).toBe('side');
    // The turret pointing at the side the bypassed hex is on: a turret hit from in the hex strikes its front.
    const sideOfX = [3, 4, 5, 0, 1].find((t) => bypassHitFacing(env, { ...v, tags: { ...v.tags, ca: t } }, X, 'turret') === 'front');
    expect(sideOfX).toBeDefined();
    expect(bypassHitFacing(env, { ...v, tags: { ...v.tags, ca: 3 } }, X, 'turret')).toBe('side');
    // Out of Bypass the rule does not apply.
    expect(bypassHitFacing(env, { ...v, tags: { ...v.tags, [VBM]: null } }, X, 'hull')).toBeNull();
  });

  it('D2.35: the BMG fires only within the Bypass VCA (the front Target Facing)', () => {
    const { engine, state } = game({ def: 'ru.T34M43', tags: { vca: 2, ca: 3 } });
    const env = engine.env(state);
    const v = state.pieces['v']!;
    expect(mgBears(env, v, 'bmg', X, walk(env, X, 'S', 'S'), 3, 3)).toBe(true);
    expect(mgBears(env, v, 'bmg', X, walk(env, X, 'SW'), 3, 3)).toBe(false);
    // In the bypassed hex itself (a side Target Facing) neither.
    expect(mgBears(env, v, 'bmg', X, X, 3, 3)).toBe(false);
    // Not in Bypass the hex wedge from the centre counts as ever.
    const out = game({ def: 'ru.T34M43', tags: { vca: 3, ca: 3, [VBM]: null } });
    expect(mgBears(out.engine.env(out.state), out.state.pieces['v']!, 'bmg', X, walk(env, X, 'SW', 'S'), 3, 3)).toBe(true);
  });
});

describe('ASLRB D2.321 EX: Bypass TCA and Case A', () => {
  const caseA = (engine: Engine, s: GameState, target: string, ca?: number) => {
    const env = engine.env(s);
    const sc = shotContext(env, { weapon: 'v', target, targetType: 'ITT', ...(ca !== undefined ? { ca } : {}) } as never, 'prep', 'ge');
    const tr = env.explain('ordnance.thDrm', sc, 0).trace;
    const delta = (id: string) => tr.filter((t) => t.id === id && !t.suppressedBy).reduce((n, t) => n + ((t.after as number) - (t.before as number)), 0);
    return delta('sk2.th.caChange') + delta('asl.vbm.th.side-tca');
  };
  const spineFor = (engine: Engine, s: GameState, target: string) => {
    const env = engine.env(s);
    const ok = [0, 1, 2, 3, 4, 5].filter((k) => env.query('arc.covers', { piece: 'v', spine: k, target }, false));
    return ok.sort((a, b) => env.query('arc.change', { piece: 'v', from: 3, to: a }, 9) - env.query('arc.change', { piece: 'v', from: 3, to: b }, 9))[0]!;
  };
  it('to the side +3 for a Slow Turret (+2 and +1 to a side), +2 again at another target there, 0 at the acquired one, +4 front to rear', () => {
    const { engine, state } = game({ pieces: [{ id: 'a', def: 'ru.447', side: 'ru', hex: 'uD4' }, { id: 'b', def: 'ru.447', side: 'ru', hex: 'uE3' }] });
    const env = engine.env(state);
    const aa4 = walk(env, X, 'SW');
    const bb2 = walk(env, X, 'N');
    expect([aa4, bb2]).toEqual(['uD4', 'uE3']);
    const side = spineFor(engine, state, aa4);
    expect(caseA(engine, state, aa4, side)).toBe(3);
    // The TCA now on that side Target Facing: firing again there pays one facing's Case A without a change.
    const turned = { ...state, pieces: { ...state.pieces, v: { ...state.pieces['v']!, tags: { ...state.pieces['v']!.tags, ca: side } } } };
    expect(caseA(engine, turned, bb2)).toBe(2);
    // At the target it has acquired, nothing.
    const acquired = { ...turned, pieces: { ...turned.pieces, v: { ...turned.pieces['v']!, tags: { ...turned.pieces['v']!.tags, acq: 'ITT', acqHex: aa4, acqUnits: 'a' } } } };
    expect(caseA(engine, acquired, aa4)).toBe(0);
    // DD1: from the front to the rear, two facings through a side.
    const dd1 = walk(env, X, 'NE', 'N', 'NE');
    expect(caseA(engine, state, dd1, spineFor(engine, state, dd1))).toBe(4);
  });

  it('in the woods it is not doubled (Open Ground part, D2.38); out of Bypass the hexspine count and the woods doubling stand', () => {
    const { engine, state } = game({ pieces: [{ id: 'a', def: 'ru.447', side: 'ru', hex: 'uD4' }] });
    expect(caseA(engine, state, 'uD4', spineFor(engine, state, 'uD4'))).toBe(3);
    const out = game({ pieces: [{ id: 'a', def: 'ru.447', side: 'ru', hex: 'uE3' }], tags: { [VBM]: null } });
    // From the centre hexspine 5 covers E3 to the north: two hexspines for a ST, doubled in woods.
    expect(caseA(out.engine, out.state, 'uE3', 5)).toBe(2 * (2 + 1));
  });
});

describe('ASLRB D2.32, D2.37: LOS to and from the CAFP', () => {
  it('the woods of its own hex block a LOS to the CAFP that crosses them; a LOS reaching the CAFP from outside is clear', () => {
    const { engine, state } = game({ pieces: [{ id: 'n', def: 'ru.447', side: 'ru', hex: walk(makeEnvOf(), X, 'N', 'N') }, { id: 's', def: 'ru.447', side: 'ru', hex: walk(makeEnvOf(), X, 'S', 'S') }] });
    const env = engine.env(state);
    const n = walk(env, X, 'N', 'N');
    const so = walk(env, X, 'S', 'S');
    expect(firerLos(env, n, { target: X, units: ['n'], sw: [] }).clear).toBe(false);
    expect(firerLos(env, so, { target: X, units: ['s'], sw: [] }).clear).toBe(true);
    // Its own fire comes from the CAFP too: the MA at the squad north is blocked by its own woods.
    expect(ordnanceLos(env, X, { weapon: 'v', target: n, targetType: 'ITT' } as never).clear).toBe(false);
    expect(ordnanceLos(env, X, { weapon: 'v', target: so, targetType: 'ITT' } as never).clear).toBe(true);
    // A squad of its own in the woods with it: the attack on the hex from the north reaches the squad (the centre), not
    // the vehicle out of that LOS (A7.308 EXC).
    const mixed = game({ pieces: [{ id: 'n', def: 'ru.447', side: 'ru', hex: n }, { id: 'g', def: 'ge.467', side: 'ge', hex: X }] });
    const menv = mixed.engine.env(mixed.state);
    const attack = buildAttack(menv, { units: ['n'], sw: [], target: X }, 'prep', 'ru');
    expect(attack.targets).toEqual(['g']);
    const fromSouth = game({ pieces: [{ id: 's', def: 'ru.447', side: 'ru', hex: so }, { id: 'g', def: 'ge.467', side: 'ge', hex: X }] });
    expect(buildAttack(fromSouth.engine.env(fromSouth.state), { units: ['s'], sw: [], target: X }, 'prep', 'ru').targets).toEqual(['g', 'v']);
  });

  it('the Starter Kit and a vehicle not in Bypass trace to the hex centre as before', () => {
    const n = walk(makeEnvOf(), X, 'N', 'N');
    for (const g of [game({ asl: false, tags: { [VBM]: null }, pieces: [{ id: 'n', def: 'ru.447', side: 'ru', hex: n }] }), game({ tags: { [VBM]: null }, pieces: [{ id: 'n', def: 'ru.447', side: 'ru', hex: n }] })]) {
      expect(firerLos(g.engine.env(g.state), n, { target: X, units: ['n'], sw: [] }).clear).toBe(true);
    }
  });

  it('D9.4: a wreck in Bypass hinders only a LOS that touches its hexside', () => {
    // Open Ground all round (E4's woods would block these LOS); a wreck holding its Bypass position on E4's south-east hexside. A LOS from the north to the south
    // through E4's centre does not touch that hexside; one along it does.
    const env0 = makeEnvOf();
    const n = walk(env0, X, 'N');
    const s = walk(env0, X, 'S');
    const g = game({ tags: { wreck: true }, terrain: { [X]: { terrain: 'open' } }, pieces: [{ id: 'a', def: 'ru.447', side: 'ru', hex: n }, { id: 'b', def: 'ge.467', side: 'ge', hex: s }] });
    const env = g.engine.env(g.state);
    expect(env.query('los.trace', { from: n, to: s }, { clear: true, hindrance: 0, parts: [] }).parts.some((p) => /wreck/.test(p.label))).toBe(false);
    // From the north-west of E4 through its centre to beyond its south-east neighbour the LOS crosses that hexside.
    const nw = walk(env, X, 'NW');
    expect(env.query('los.trace', { from: nw, to: walk(env, X, 'SE', 'SE') }, { clear: true, hindrance: 0, parts: [] }).parts.some((p) => /wreck/.test(p.label))).toBe(true);
    // Not in Bypass, the wreck in E4 hinders both.
    const plain = game({ tags: { wreck: true, [VBM]: null }, terrain: { [X]: { terrain: 'open' } }, pieces: [{ id: 'a', def: 'ru.447', side: 'ru', hex: n }, { id: 'b', def: 'ge.467', side: 'ge', hex: s }] });
    expect(plain.engine.env(plain.state).query('los.trace', { from: n, to: s }, { clear: true, hindrance: 0, parts: [] }).parts.some((p) => /wreck/.test(p.label))).toBe(true);
  });

  it('Q&A to D9.4: fire at a target in the hex through the hexside a wreck there Bypasses takes no +1 Hindrance for it', () => {
    // The LOS enters E4 across its south-east hexside, the one the wreck holds: into the hex, not through it.
    const env0 = makeEnvOf();
    const se = walk(env0, X, 'SE');
    const far = walk(env0, X, 'SE', 'SE');
    const g = game({ tags: { wreck: true }, terrain: { [X]: { terrain: 'open' } }, pieces: [{ id: 'a', def: 'ru.447', side: 'ru', hex: X }, { id: 'f', def: 'ge.467', side: 'ge', hex: far }, { id: 'f2', def: 'ge.467', side: 'ge', hex: se }] });
    const env = g.engine.env(g.state);
    for (const from of [far, se]) expect(env.query('los.trace', { from, to: X }, { clear: true, hindrance: 0, parts: [] }).parts.some((p) => /wreck/.test(p.label))).toBe(false);
    const attack = buildAttack(env, { units: ['f'], sw: [], target: X }, 'prep', 'ge');
    expect(env.explain('fire.drm', { attack }, 0).trace.some((t) => /wreck/i.test(String(t.label ?? '')) && /Hindrance/i.test(String(t.label ?? '')) && !t.suppressedBy)).toBe(false);
  });
});

describe('ASLRB C6.15: continuity to each CAFP of a VBM path', () => {
  it('the MP spent in Bypass are recorded at the CAFP', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      terrain: MAP,
      scenario: GE_FIRST,
      modules: ASL,
      startPhase: 'MPh',
      dice: Array(400).fill(3),
      pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ge', hex: 'uE5', tags: { vca: 5, ca: 5 } } as PieceSpec],
    });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state;
    s = act(engine, s, { type: 'move.step', to: 'uE4', bypass: ['uD4'] }).state;
    const trail = moveState(engine.env(s))!.trail!;
    expect(trail[trail.length - 1]).toMatchObject({ hex: 'uE4', mp: 2, at: 3 });
    expect(trail[0]).not.toHaveProperty('at');
  });
});

describe('ASLRB D2.321 across the turn: a Bypass AFV turns its turret to a side and fires, and the next Player Turn drives out', () => {
  it('keeps its CAFP and side TCA into the next Player Turn, then moves out normally', () => {
    const { engine, state } = game({ def: 'ru.T34M43', tags: { vca: 2, ca: 3 }, pieces: [{ id: 'a', def: 'ru.447', side: 'ru', hex: 'uD4' }] });
    const env = engine.env(state);
    const side = [0, 1, 2, 3, 4, 5].find((k) => env.query('arc.covers', { piece: 'v', spine: k, target: 'uD4' }, false))!;
    let s = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'v', target: 'uD4', targetType: 'ITT', ca: side } }).state;
    expect(s.pieces['v']!.tags['ca']).toBe(side);
    s = playTo(engine, s, 'ru', 'MPh');
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.turn).toBe(2);
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(vbmOf(s, s.pieces['v'])).toEqual({ hex: X, side: 0, cafp: 1 });
    expect(s.pieces['v']!.tags['ca']).toBe(side);
    const go = (a: Parameters<typeof act>[2]) => {
      s = act(engine, s, a).state;
      for (let d = engine.currentDecision(s); d?.kind === 'firstFire'; d = engine.currentDecision(s)) s = engine.submit(s, { type: 'defPass', side: d.owner, decisionId: d.id } as never).state;
    };
    go({ type: 'vmove.start', vehicle: 'v' });
    go({ type: 'move.step', to: walk(engine.env(s), X, 'S') });
    expect(vbmOf(s, s.pieces['v'])).toBeNull();
    go({ type: 'vmove.stop' });
    go({ type: 'vmove.end' });
    expect(s.pieces['v']!.tags[VBM]).toBeUndefined();
  });
});

function makeEnvOf(): QueryEnv {
  const { engine, state } = game();
  return engine.env(state);
}

describe('ASLRB C5.5, D2.321 (Q&A), B9.32: other fire with a vehicle in Bypass', () => {
  it('C5.5: two enemy AFVs in Bypass of one woods hex on opposite hexsides have no LOS between their CAFPs', () => {
    // The enemy on the north-west hexside (3) facing its west corner: the woods of E4 lie between the CAFPs.
    const { engine, state } = game({ def: 'ru.T34M43', pieces: [{ id: 'e', def: 'ru.T34M43', side: 'ru', hex: X, tags: { vca: 5, ca: 5, [VBM]: `${X}:3:4` } } as PieceSpec] });
    const env = engine.env(state);
    expect(ordnanceLos(env, X, { weapon: 'v', target: X, targetType: 'VTT', targetUnit: 'e' } as never).clear).toBe(false);
  });

  it('Q&A to D2.321: IFE at a unit in its own hex turns the TCA to the side Target Facing and pays Case A; Case E is not doubled in Bypass', () => {
    const { engine, state } = game({ pieces: [{ id: 'a', def: 'ru.447', side: 'ru', hex: X }] });
    const env = engine.env(state);
    // The TCA at the front does not cover its own hex; one of the side points does.
    expect(env.query('arc.covers', { piece: 'v', spine: 3, target: X }, true)).toBe(false);
    const side = [0, 1, 2, 4, 5].filter((k) => env.query('arc.covers', { piece: 'v', spine: k, target: X }, false));
    expect(side.length).toBe(2);
    expect(env.query('arc.change', { piece: 'v', from: 3, to: side[0]! }, 0)).toBe(2);
    // A To Hit shot within its own hex: Case E +2, not doubled in the woods it Bypasses.
    const sc = shotContext(env, { weapon: 'v', target: X, targetType: 'ITT', ca: side[0] } as never, 'prep', 'ge');
    const tr = env.explain('ordnance.thDrm', sc, 0).trace.find((t) => t.id === 'sk3.th.withinHex');
    expect(tr && (tr.after as number) - (tr.before as number)).toBe(2);
  });

  it('B9.32: a vehicle in Bypass may not claim WA over a wall (roadblock) hexside of its hex', () => {
    const { engine, state } = game({ tags: { [VBM]: AT } });
    const k = sideToward(statics(engine.env(state)).map, X, walk(engine.env(state), X, 'N'))!;
    const s = act(engine, state, { type: 'test.fortPlace', fortSide: 'ru', counters: [{ kind: 'roadblock', hex: X, hidden: false, hexside: k }] } as never).state;
    expect(waIneligible(engine.env(s), s.pieces['v']!)).toMatch(/Bypass/);
  });
});

describe('ASLRB D2.36, D6.5: Passengers unloading from a vehicle in Bypass', () => {
  // An Opel 6700 truck as imported (unarmored, 21 PP, 28 MP).
  const OPEL = { id: 'ge.opel', nationality: 'ge', name: 'Opel 6700', kind: 'vehicle', tracked: false, movementType: 'truck', mp: 28, groundPressure: 'normal', unarmored: true, af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'normal', mg: {}, ceDrm: 0, crewMorale: 7, cvp: 0, pp: 21 } as unknown as CounterDef;
  const unloaded = () => {
    const g = game({ def: 'ge.opel', counters: { 'ge.opel': OPEL }, phase: 'MPh', tags: { ca: null }, pieces: [{ id: 'g1', def: 'ge.467', side: 'ge', hex: X }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE7' }] });
    let s: GameState = { ...g.state, pieces: { ...g.state.pieces, g1: { ...g.state.pieces['g1']!, loc: { kind: 'aboard' as const, by: 'v' } } } };
    const { engine } = g;
    const passAll = (t: GameState) => {
      for (let d = engine.currentDecision(t); d && d.owner === 'ru'; d = engine.currentDecision(t)) t = act(engine, t, { type: 'defPass' }).state;
      return t;
    };
    s = passAll(act(engine, s, { type: 'vmove.begin', vehicle: 'v' }).state);
    return { engine, s, passAll };
  };
  // A Defensive First Fire attack on the unloading expenditure in uE4.
  const dff = (): FireAttackCtx => ({ target: X, parts: [], targets: ['g1'], moving: { assault: false, viaRoadIntoWoodsRoad: false } } as unknown as FireAttackCtx);

  it('during the First Fire at the unloading they are at the CAFP: LOS to it, its Open Ground TEM and FFMO from an unarmored conveyance', () => {
    const { engine, s: s0 } = unloaded();
    const r = act(engine, s0, { type: 'pass.unload', vehicle: 'v', units: ['g1'] });
    const s = r.state;
    expect(s.pieces['g1']!.loc).toEqual({ kind: 'hex', hex: X });
    expect(typeof s.pieces['g1']!.tags['vbmPrc']).toBe('string');
    const env = engine.env(s);
    expect(firerLos(env, 'uE7', { target: X, units: ['r'] } as never).clear).toBe(true);
    // Woods +1 is replaced by the CAFP's Open Ground 0, and FFMO -1 applies: -2 in all.
    expect(env.query('fire.unitDrm', { attack: dff(), unit: 'g1' }, 0)).toBe(-2);
  });

  it('D5.41: a crew Abandoning it in its MPh is at the CAFP for the First Fire at that, then in the woods', () => {
    const crew = { 'ge.128c': { id: 'ge.128c', nationality: 'ge', kind: 'crew', quality: 'E', fp: 1, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: true } as unknown as CounterDef };
    const { engine, state } = game({ counters: crew, phase: 'MPh', pieces: [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uE7' }] });
    let s = act(engine, state, { type: 'vehicle.abandon', vehicle: 'v' }).state;
    const c = Object.values(s.pieces).find((p) => p.defId === 'ge.128c')!;
    expect(typeof c.tags['vbmPrc']).toBe('string');
    expect(engine.env(s).query('fire.unitDrm', { attack: { ...dff(), targets: [c.id] }, unit: c.id }, 0)).toBe(-1);
    for (let d = engine.currentDecision(s); d && d.owner === 'ru'; d = engine.currentDecision(s)) s = act(engine, s, { type: 'defPass' }).state;
    if (moveState(engine.env(s))) s = act(engine, s, { type: 'move.end' }).state;
    expect(s.pieces[c.id]!.tags['vbmPrc']).toBeUndefined();
  });

  it('D2.36: Infantry boarding it in its hex are fired on at its CAFP', () => {
    const g = game({ def: 'ge.opel', counters: { 'ge.opel': OPEL }, phase: 'MPh', tags: { ca: null }, pieces: [{ id: 'g1', def: 'ge.467', side: 'ge', hex: X }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE7' }] });
    let s = act(g.engine, g.state, { type: 'move.start', units: ['g1'] }).state;
    expect(vbmLosPoint(g.engine.env(s), s.pieces['g1'])).toBeNull();
    s = act(g.engine, s, { type: 'move.board', vehicle: 'v' }).state;
    expect(vbmLosPoint(g.engine.env(s), s.pieces['g1'])).toEqual({ vertex: 1 });
  });

  it('immediately after that First Fire they are in the woods; the record is gone by the next Player Turn', () => {
    const { engine, s: s0, passAll } = unloaded();
    let s = passAll(act(engine, s0, { type: 'pass.unload', vehicle: 'v', units: ['g1'] }).state);
    // The truck's next expenditure (here ending its move) ends that chance.
    s = passAll(act(engine, s, { type: 'vmove.end' }).state);
    expect(s.pieces['g1']!.tags['vbmPrc']).toBeUndefined();
    expect(engine.env(s).query('fire.unitDrm', { attack: dff(), unit: 'g1' }, 0)).toBe(0);
    s = playTo(engine, s, 'ge', 'MPh');
    expect(Object.values(s.pieces).some((p) => p.tags['vbmPrc'] !== undefined)).toBe(false);
    expect(playerTurnLeftovers(s)).toEqual([]);
  });
});

describe('ASLRB D2.32, D2.37: the shots offered to and from a vehicle in Bypass', () => {
  const shots = (engine: Engine, s: GameState, side: string) => engine.legalActions(s, side).filter((a) => a.type === 'fire.ordnance').map((a) => (a['shot'] as { weapon: string; target: string }));
  it('its MA is offered as any shot is (LOS is checked on resolution); the woods of its own hex hide a target from its CAFP', () => {
    const g = game({ pieces: [] });
    const env0 = g.engine.env(g.state);
    const seen = walk(env0, X, 'S', 'S');
    const hidden = walk(env0, X, 'NW', 'N');
    const pieces: PieceSpec[] = [{ id: 'a', def: 'ru.447', side: 'ru', hex: seen }, { id: 'b', def: 'ru.447', side: 'ru', hex: hidden }];
    const losTo = (tags: Record<string, unknown>) => {
      const { engine, state } = game({ tags, pieces });
      const env = engine.env(state);
      const offered = shots(engine, state, 'ge').filter((x) => x.weapon === 'v');
      expect(offered.map((x) => hexOfLoc(x.target))).toEqual(expect.arrayContaining([seen, hidden]));
      const at = (hex: string) => ordnanceLos(env, X, offered.find((x) => hexOfLoc(x.target) === hex)! as never).clear;
      return [at(seen), at(hidden)];
    };
    expect(losTo({})).toEqual([true, false]);
    // From the hex centre (not in Bypass) the woods it stands in hide nothing.
    expect(losTo({ [VBM]: null })).toEqual([true, true]);
  });
});

describe('ASLRB D2.32: rules that read a Target Facing read the Bypass one', () => {
  it('D1.22: a Partially Armored AFV in Bypass is struck in its unarmored rear by its Bypass rear Target Facing', () => {
    const paRear = { ...(COUNTERS['ge.psw2341'] as VehicleDef), id: 'ge.testPaRear', partiallyArmored: 'rear' } as VehicleDef;
    const counters = { 'ge.testPaRear': paRear as CounterDef };
    const inBypass = game({ def: 'ge.testPaRear', counters });
    const outOf = game({ def: 'ge.testPaRear', counters, tags: { [VBM]: null } });
    const env = inBypass.engine.env(inBypass.state);
    const map = statics(env).map;
    const near = [...map.hexes()].filter((h) => map.distance(X, h.id) >= 1 && map.distance(X, h.id) <= 3).map((h) => h.id);
    let differs = 0;
    for (const h of near) {
      const rear = bypassHitFacing(env, inBypass.state.pieces['v']!, h, 'hull') === 'rear';
      expect([h, throughUnarmoredFacing(env, inBypass.state.pieces['v']!, h)]).toEqual([h, rear]);
      if (rear !== throughUnarmoredFacing(outOf.engine.env(outOf.state), outOf.state.pieces['v']!, h)) differs++;
    }
    // The Bypass facings are not the hexspine ones: the query made a difference somewhere.
    expect(differs).toBeGreaterThan(0);
  });

  it('D2.6: whether a vehicle could kill an AFV in Bypass on a TK DR of 5 is judged by that AFV\'s Bypass Target Facing', () => {
    const asked: string[] = [];
    const recorder: RuleModule = {
      id: 'test.hitFacing',
      install(r) {
        r.contribute({ id: 'test.hitFacing.rec', query: 'vehicle.hitFacing', layer: 999, apply: (v, { vehicle: id, from, location }) => (asked.push(`${id}:${from}:${location}`), v) });
      },
    };
    const env0 = makeEnvOf();
    const from = walk(env0, X, 'S');
    const { engine, state } = makeEngine({ board: 'u', terrain: MAP, scenario: GE_FIRST, modules: [...ASL, recorder], startPhase: 'MPh', dice: Array(40).fill(3), pieces: [{ id: 'v', def: 'ge.psw2341', side: 'ge', hex: X, tags: { vca: 3, ca: 3, [VBM]: AT } } as PieceSpec, { id: 't', def: 'ru.T34M41', side: 'ru', hex: from, tags: { vca: 0, ca: 0 } }] });
    const env = engine.env(state);
    canKillOrShockOnFive(env, state.pieces['t']!, state.pieces['v']!, from);
    expect(asked).toContain(`v:${from}:hull`);
  });
});

describe('ASLRB D2.321 EXC: a CMG in a side TCA firing on the same Known target in the same Target Facing as last fired on', () => {
  it('pays the side TCA Case A, then none on that target again; another target there pays it, and the record lasts into the next Player Turn', () => {
    const { engine, state } = game({ pieces: [{ id: 'a', def: 'ru.447', side: 'ru', hex: 'uD4' }, { id: 'b', def: 'ru.447', side: 'ru', hex: 'uE3' }] });
    const env0 = engine.env(state);
    const side = [0, 1, 2, 4, 5].find((k) => env0.query('arc.covers', { piece: 'v', spine: k, target: 'uD4' }, false) && env0.query('arc.covers', { piece: 'v', spine: k, target: 'uE3' }, false))!;
    const s0 = { ...state, pieces: { ...state.pieces, v: { ...state.pieces['v']!, tags: { ...state.pieces['v']!.tags, ca: side } } } };
    const sideTca = (s: GameState, target: string) => {
      const env = engine.env(s);
      const attack = buildAttack(env, { units: [], sw: ['v.cmg'], target }, 'prep', 'ge');
      return env.explain('fire.drm', { attack }, 0).trace.some((t) => t.id === 'asl.vbm.ift.side-tca' && !t.suppressedBy && (t.after as number) !== (t.before as number));
    };
    expect(sideTca(s0, 'uD4')).toBe(true);
    const r = act(engine, s0, { type: 'fire', decl: { units: [], sw: ['v.cmg'], target: 'uD4' } } as never);
    expect(r.events.some((e) => e.type === 'sk1.fire.attack')).toBe(true);
    const s1 = r.state;
    expect(typeof s1.pieces['v.cmg']!.tags[VBM_LAST_FIRED]).toBe('string');
    expect(sideTca(s1, 'uD4')).toBe(false);
    expect(sideTca(s1, 'uE3')).toBe(true);
    // Into the next German Player Turn: the record stands while the vehicle stays where it is with its TCA unchanged.
    const s2 = playTo(engine, s1, 'ge', 'PFPh');
    expect([s2.attacker, s2.phase, s2.turn]).toEqual(['ge', 'PFPh', s1.turn + 1]);
    expect(s2.pieces['v.cmg']!.tags[VBM_LAST_FIRED]).toBe(s1.pieces['v.cmg']!.tags[VBM_LAST_FIRED]);
    // The CMG fires normally again, on the same terms.
    if (s2.pieces['a']?.loc.kind === 'hex' && s2.pieces['a']!.loc.hex === 'uD4') expect(sideTca(s2, 'uD4')).toBe(false);
    expect(engine.validate(s2, { type: 'fire', decl: { units: [], sw: ['v.cmg'], target: 'uE3' }, side: 'ge', decisionId: engine.currentDecision(s2)!.id } as never)).toBeNull();
  });
});
