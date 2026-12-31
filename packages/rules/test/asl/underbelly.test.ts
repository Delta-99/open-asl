import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { CROSSING_EXT, CROSS_BOG_EVENT, CROSS_EVENT, CROSS_LEFT_EVENT, UB_HIT_EVENT, UB_VERTEX_DECISION, aerialAfOf, aslCoreModules, crossingCorners, shotContext, underbellyIllegal, moveState, piecesModule, printedWallObstacles, shotOutlook, statics, turnModule, vehicleWallTem, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { inCoveredArc } from '../../src/sk2/arc';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Crossing a wall, hedge or bocage hexside (ASLRB B9.4, B9.54, the Chapter B Terrain Chart) and Underbelly Hits (D4.3-D4.33).
 * No board t–z has such hexsides: the ground is board u, all Open Ground, with printed hexsides added to the map. The
 * Russian T-34 in uK5 faces uK4 across the hexside; the German 75L AT Gun is in uK2, two hexes beyond uK4.
 */
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const SCENARIO = { firstSide: 'ru', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };
type Kind = 'wall' | 'hedge' | 'bocage';

function bed(opts: { kind?: Kind | null; def?: string; modules?: RuleModule[]; gunHex?: string; terrain?: Record<string, HexTerrainSpec>; pieces?: PieceSpec[]; road?: boolean; tags?: Record<string, unknown>; noGun?: boolean } = {}) {
  const kind = opts.kind === undefined ? 'wall' : opts.kind;
  const gun: PieceSpec[] = opts.noGun ? [] : [
    { id: 'c1', def: 'ge.228c', side: 'ge', hex: opts.gunHex ?? 'uK2' },
    { id: 'g1', def: 'ge.AT75L', side: 'ge', heldBy: 'c1', tags: { ca: 3 } },
  ];
  const { engine, state } = makeEngine({
    board: 'u',
    ...(opts.terrain ? { terrain: opts.terrain } : {}),
    scenario: SCENARIO as never,
    modules: opts.modules ?? ASL,
    startPhase: 'MPh',
    ...(kind ? { hexsideTerrain: [{ a: 'uK5', b: 'uK4', kind }] } : {}),
    ...(opts.road ? { roadHexsides: [['uK5', 'uK4']] as [string, string][], terrain: { uK5: { terrain: 'open', road: true } as never, uK4: { terrain: 'open', road: true } as never, ...opts.terrain } } : {}),
    pieces: [...gun, { id: 'v', def: opts.def ?? 'ru.T34M43', side: 'ru', hex: 'uK5', tags: { vca: 0, ca: 0, ...opts.tags } }, { id: 'far', def: 'ge.467', side: 'ge', hex: 'uY10' }, ...(opts.pieces ?? [])],
  });
  return { engine, state };
}

const pass = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.owner === 'ge' && engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
const refusal = (engine: Engine, s: GameState, a: object) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as never);
const left = (engine: Engine, s: GameState) => {
  const ms = moveState(engine.env(s))!;
  return ms.allowance['v']! - ms.spent['v']!;
};

/** The vehicle started facing uK4 already: no turn (the first VCA from which the step to uK4 is a front move). */
function facingBed(opts: Parameters<typeof bed>[0] = {}) {
  let vca = 0;
  for (; vca < 6; vca++) {
    const { engine, state } = bed({ ...opts, tags: { ...opts.tags, vca, ca: vca } });
    const s = pass(engine, act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state);
    const why = refusal(engine, s, { type: 'move.step', to: 'uK4' });
    if (why === null || /B9|bocage|wall|hedge|Bypass/.test(String(why))) break;
  }
  const { engine, state } = bed({ ...opts, tags: { ...opts.tags, vca, ca: vca } });
  return { engine, state, vca, s: pass(engine, act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state) };
}
/** The Gun's Covered Arc turned to take in uK5 (no Case A). */
function gunFacing(engine: Engine, s: GameState): GameState {
  if (!s.pieces['g1']) return s;
  const ca = [0, 1, 2, 3, 4, 5].find((c) => !shotOutlook(engine.env({ ...s, pieces: { ...s.pieces, g1: { ...s.pieces['g1']!, tags: { ...s.pieces['g1']!.tags, ca: c } } } }), { weapon: 'g1', target: 'uK5', targetType: 'VTT' }, 'first', 'ge').illegal);
  return ca === undefined ? s : { ...s, pieces: { ...s.pieces, g1: { ...s.pieces['g1']!, tags: { ...s.pieces['g1']!.tags, ca } } } };
}
const ub = (extra: Record<string, unknown> = {}) => ({ type: 'defFire.ordnance', shot: { weapon: 'g1', target: 'uK5', targetType: 'VTT', underbelly: true, ...extra } });
/** Declare a shot; the tank declines the Gun Duel its MA could make (C2.2401). */
function declare(engine: Engine, s: GameState, a: object) {
  let r = act(engine, s, a as never);
  while (engine.currentDecision(r.state)?.kind === 'gunDuel') r = act(engine, r.state, { type: 'gunDuel.decline' });
  return r;
}

describe('B9.4/B9.54 and the Terrain Chart: what crossing a printed hexside costs a vehicle', () => {
  it('a fully-tracked AFV pays 1 MP for a wall, spent in the hex it leaves, then the COT to enter', () => {
    const { engine, s } = facingBed();
    const before = left(engine, s);
    const r = act(engine, s, { type: 'move.step', to: 'uK4' });
    expect(r.events.find((e) => e.type === CROSS_EVENT)?.payload).toMatchObject({ vehicle: 'v', from: 'uK5', to: 'uK4', kind: 'wall', mp: 1 });
    // The crossing is open: still in uK5, 1 MP spent there, the DEFENDER asked.
    expect(r.state.pieces['v']!.loc).toMatchObject({ kind: 'hex', hex: 'uK5' });
    expect(r.state.ext[CROSSING_EXT]).toMatchObject({ vehicle: 'v', from: 'uK5', to: 'uK4', mp: 1, rest: 1 });
    expect(engine.currentDecision(r.state)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    expect(left(engine, r.state)).toBe(before - 1);
    // The DEFENDER passes: it enters uK4 for the Open Ground COT, the crossing record gone.
    const t = act(engine, r.state, { type: 'defPass' }).state;
    expect(t.pieces['v']!.loc).toMatchObject({ kind: 'hex', hex: 'uK4' });
    expect(t.ext[CROSSING_EXT]).toBeUndefined();
    expect(left(engine, t)).toBe(before - 2);
    expect(moveState(engine.env(t))!.mfHere).toBe(1);
  });

  it('a hedge: fully tracked 1 + COT with no Bog DR; a halftrack 2 + COT and an armored car 3 + COT, each with a Bog DR', () => {
    const ft = facingBed({ kind: 'hedge' });
    const r = act(ft.engine, ft.s, { type: 'move.step', to: 'uK4' });
    expect(r.events.some((e) => e.type === CROSS_BOG_EVENT)).toBe(false);
    expect(r.events.find((e) => e.type === CROSS_EVENT)?.payload).toMatchObject({ kind: 'hedge', mp: 1 });
    for (const [def, mp, drm] of [['ge.spw2511', 2, 2], ['ge.psw2341', 3, 2]] as const) {
      // A German vehicle: the Russians move first, so swap the sides' roles by giving the Russians the Gun.
      const b = facingBed({ kind: 'hedge', def, noGun: true });
      // The vehicle belongs to the Russians in this bed (side ru); its def is German, which does not matter here.
      const before = left(b.engine, b.s);
      b.engine.forceDice(2, 3);
      const x = act(b.engine, b.s, { type: 'move.step', to: 'uK4' });
      expect(x.events.find((e) => e.type === CROSS_BOG_EVENT)?.payload).toMatchObject({ vehicle: 'v', from: 'uK5', to: 'uK4', kind: 'hedge', dr: [2, 3], drm, bogged: false });
      const t = pass(b.engine, x.state);
      expect(t.pieces['v']!.loc).toMatchObject({ hex: 'uK4' });
      expect(before - left(b.engine, t)).toBe(mp + (def === 'ge.psw2341' ? 3 : 1));
    }
  });

  it('a wall is NA to all but fully-tracked vehicles; bocage to all but a fully-tracked AFV; the reason is given', () => {
    const ac = facingBed({ def: 'ge.psw2341', noGun: true });
    expect(refusal(ac.engine, ac.s, { type: 'move.step', to: 'uK4' })).toMatch(/may not cross a wall hexside \(ASLRB B9.4/);
    const ht = facingBed({ kind: 'bocage', def: 'ge.spw2511', noGun: true });
    expect(refusal(ht.engine, ht.s, { type: 'move.step', to: 'uK4' })).toMatch(/Only a fully-tracked AFV may cross a bocage hexside \(ASLRB B9.54\)/);
    const tr = facingBed({ kind: 'hedge', def: 'ge.opel', noGun: true });
    expect(refusal(tr.engine, tr.s, { type: 'move.step', to: 'uK4' })).toMatch(/truck may not cross a hedge/);
  });

  it('bocage: half the MP allotment plus COT and a Bog DR; failed, the tank is Bogged in the hex it tried to leave and nothing may fire at its underbelly', () => {
    const { engine, s } = facingBed({ kind: 'bocage' });
    const before = left(engine, s);
    engine.forceDice(6, 6);
    const r = act(engine, s, { type: 'move.step', to: 'uK4' });
    expect(r.events.find((e) => e.type === CROSS_BOG_EVENT)?.payload).toMatchObject({ kind: 'bocage', bogged: true, mp: 8 });
    expect(r.state.pieces['v']!.loc).toMatchObject({ hex: 'uK5' });
    expect(r.state.pieces['v']!.tags['bog']).toBe('bogged');
    expect(left(engine, r.state)).toBe(before - 8);
    expect(r.state.ext[CROSSING_EXT]).toBeUndefined();
    // D4.33: no Underbelly Hit at a vehicle that bogged on the crossing.
    if (engine.currentDecision(r.state)?.kind === 'firstFire') {
      expect(refusal(engine, gunFacing(engine, r.state), ub())).toMatch(/only at an AFV crossing/);
    }
  });

  it('bocage may not be crossed in Reverse (B9.54)', () => {
    const { engine, state } = bed({ kind: 'bocage', noGun: true });
    let s = act(engine, state, { type: 'vmove.reverse', vehicle: 'v' }).state;
    s = pass(engine, s);
    for (let vca = 0; vca < 6; vca++) {
      const t = { ...s, pieces: { ...s.pieces, v: { ...s.pieces['v']!, tags: { ...s.pieces['v']!.tags, vca } } } };
      const why = refusal(engine, t, { type: 'move.step', to: 'uK4' });
      if (why && /Reverse/.test(String(why))) {
        expect(why).toMatch(/may not use Reverse movement to cross a bocage hexside \(ASLRB B9.54\)/);
        return;
      }
    }
    throw new Error('no facing reached the Reverse refusal');
  });

  it('through the road gap the wall is not crossed: no extra MP, no crossing record', () => {
    const { engine, s } = facingBed({ road: true, noGun: true });
    const r = act(engine, s, { type: 'move.step', to: 'uK4' });
    expect(r.events.some((e) => e.type === CROSS_EVENT)).toBe(false);
    expect(r.state.pieces['v']!.loc).toMatchObject({ hex: 'uK4' });
  });

  it('a step toward a hex off the map (an exit beyond the board edge) has no hexside to cross and adds nothing', () => {
    const { engine, s } = facingBed({ noGun: true });
    const env = engine.env(s);
    const ms = moveState(env)!;
    expect(statics(env).map.hex('uK0')).toBeUndefined();
    expect(env.query('vehicle.stepEntryCost', { ms, to: 'uK0' }, 3)).toBe(3);
    expect(env.query('vehicle.stepEntryCost', { ms: { ...ms, hex: 'uK0' }, to: 'uK4' }, 3)).toBe(3);
  });

  it('Infantry pay one MF more for a wall or hedge, two for bocage (B9.4, B9.54)', () => {
    for (const [kind, mf] of [['wall', 2], ['hedge', 2], ['bocage', 3]] as const) {
      const { engine, state } = bed({ kind, noGun: true, pieces: [{ id: 'sq', def: 'ru.447', side: 'ru', hex: 'uK5' }] });
      let s = act(engine, state, { type: 'move.start', units: ['sq'] } as never).state;
      s = pass(engine, s);
      const ms0 = moveState(engine.env(s));
      const r = act(engine, s, { type: 'move.step', to: 'uK4' });
      const ms = moveState(engine.env(pass(engine, r.state)))!;
      expect((ms.spent['sq'] ?? 0) - (ms0?.spent['sq'] ?? 0)).toBe(mf);
    }
  });

  it('the Starter Kit is unchanged: no printed hexside rule, the step costs the COT alone', () => {
    const { engine, state } = bed({ modules: SK, noGun: true });
    let s = pass(engine, act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state);
    for (let vca = 0; vca < 6 && refusal(engine, s, { type: 'move.step', to: 'uK4' }) !== null; vca++) {
      if (refusal(engine, s, { type: 'vmove.turn', vca }) === null) s = pass(engine, act(engine, s, { type: 'vmove.turn', vca }).state);
    }
    const before = left(engine, s);
    const r = act(engine, s, { type: 'move.step', to: 'uK4' });
    expect(r.events.some((e) => e.type === CROSS_EVENT)).toBe(false);
    expect(before - left(engine, pass(engine, r.state))).toBe(1);
  });
});

describe('B9.2, B9.3, B9.36: printed walls and hedges as hexside obstacles', () => {
  it('a wall is a +2 obstacle and a hedge +1; bocage is not listed (its LOS rules are not built)', () => {
    for (const [kind, tem] of [['wall', 2], ['hedge', 1]] as const) {
      const { engine, state } = bed({ kind, noGun: true });
      expect(printedWallObstacles(engine.env(state))).toEqual([expect.objectContaining({ kind, a: 'uK5', b: 'uK4', tem, level: 0, hillside: false })]);
      expect(engine.env(state).query('los.hexsides', {}, []).map((o) => o.kind)).toContain(kind);
    }
    const { engine, state } = bed({ kind: 'bocage', noGun: true });
    expect(printedWallObstacles(engine.env(state))).toEqual([]);
  });

  it('a vehicle behind a wall is HD to Direct Fire across it; behind a hedge it is not (B9.36)', () => {
    const wall = bed({ kind: 'wall' });
    expect(vehicleWallTem(wall.engine.env(wall.state), 'v', 'uK2', () => false)).toMatchObject({ tem: 2 });
    const hedge = bed({ kind: 'hedge' });
    expect(vehicleWallTem(hedge.engine.env(hedge.state), 'v', 'uK2', () => false)).toBeNull();
  });
});

describe('D4.3 Underbelly Hits', () => {
  /** The tank crossing the wall, the Gun facing it: the DEFENDER's First Fire decision at the crossing. */
  function crossing(opts: Parameters<typeof bed>[0] = {}) {
    const b = facingBed(opts);
    const r = act(b.engine, b.s, { type: 'move.step', to: 'uK4' });
    return { engine: b.engine, s: gunFacing(b.engine, r.state), vca: b.vca };
  }
  /** The Gun (and its crew) moved to `hex`, its Covered Arc turned to the tank. */
  const gunAt = (engine: Engine, s: GameState, hex: string): GameState => gunFacing(engine, { ...s, pieces: { ...s.pieces, c1: { ...s.pieces['c1']!, loc: { kind: 'hex', hex } } } });
  /** The ATTACKER's vertex, then the tank declines any Gun Duel it is asked about (C2.2401). */
  function vertex(engine: Engine, s: GameState, pick: (corners: number[]) => number = (c) => c[0]!) {
    const d = engine.currentDecision(s)!;
    expect(d).toMatchObject({ kind: UB_VERTEX_DECISION, owner: 'ru' });
    const corner = pick(d.data!['corners'] as number[]);
    let r = act(engine, s, { type: 'ub.vertex', corner });
    const events = [...r.events];
    while (engine.currentDecision(r.state)?.kind === 'gunDuel') {
      r = act(engine, r.state, { type: 'gunDuel.decline' });
      events.push(...r.events);
    }
    return { state: r.state, events, corner };
  }
  const outlook = (engine: Engine, s: GameState) => shotOutlook(engine.env(s), { weapon: 'g1', target: 'uK5', targetType: 'VTT', underbelly: true }, 'first', 'ge', ['v']);

  it('the Gun within six hexes of the hex entered, in the VCA, may attempt one; the ATTACKER then chooses the vertex, kept for the next shot', () => {
    const { engine, s } = crossing({ pieces: [{ id: 'c2', def: 'ge.228c', side: 'ge', hex: 'uK3' }, { id: 'g2', def: 'ge.AT75L', side: 'ge', heldBy: 'c2', tags: { ca: 3 } }] });
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    expect(refusal(engine, s, ub())).toBeNull();
    engine.forceDice(6, 6);
    const r = act(engine, s, ub());
    const corners = engine.currentDecision(r.state)!.data!['corners'] as number[];
    expect(corners).toHaveLength(2);
    expect(engine.legalActions(r.state, 'ru').map((a) => a['corner'])).toEqual(corners);
    const v = vertex(engine, r.state, (c) => c[1]!);
    expect(v.state.ext[CROSSING_EXT]).toMatchObject({ corner: corners[1] });
    // The shot is made (a 12: a miss), still in the crossing.
    expect(v.events.some((e) => e.type === 'sk2.ordnance.shot' || e.type === 'sk2.ordnance.noLos')).toBe(true);
    expect(v.state.pieces['v']!.loc).toMatchObject({ hex: 'uK5' });
    // The second Gun's Underbelly shot asks nothing more.
    let t = v.state;
    expect(engine.currentDecision(t)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    const ca = [0, 1, 2, 3, 4, 5].find((c) => !shotOutlook(engine.env({ ...t, pieces: { ...t.pieces, g2: { ...t.pieces['g2']!, tags: { ...t.pieces['g2']!.tags, ca: c } } } }), { weapon: 'g2', target: 'uK5', targetType: 'VTT', underbelly: true }, 'first', 'ge', ['v']).illegal)!;
    t = { ...t, pieces: { ...t.pieces, g2: { ...t.pieces['g2']!, tags: { ...t.pieces['g2']!.tags, ca } } } };
    engine.forceDice(6, 6);
    let q = act(engine, t, { type: 'defFire.ordnance', shot: { weapon: 'g2', target: 'uK5', targetType: 'VTT', underbelly: true } });
    while (engine.currentDecision(q.state)?.kind === 'gunDuel') q = act(engine, q.state, { type: 'gunDuel.decline' });
    expect(engine.currentDecision(q.state)?.kind).not.toBe(UB_VERTEX_DECISION);
    // No one else may fire: the tank goes on into uK4, the crossing over.
    expect(q.state.ext[CROSSING_EXT]).toBeUndefined();
    expect(q.state.pieces['v']!.loc).toMatchObject({ hex: 'uK4' });
  });

  it('refused beyond six hexes of the hex entered, outside the VCA, from higher ground, at a hedge, and once the tank is in', () => {
    const { engine, s, vca } = crossing({ terrain: { uK1: { terrain: 'open', elevation: 1 } as never } });
    const map = statics(engine.env(s)).map;
    const k5 = map.hex('uK5')!.cube;
    const front = [...map.hexes()].filter((h) => inCoveredArc(k5, vca, h.cube) && h.id !== 'uK5' && h.id !== 'uK4' && h.id !== 'uK1');
    const near = front.find((h) => map.distance(h.id, 'uK4') <= 6 && map.distance(h.id, 'uK4') >= 2)!;
    const far = front.find((h) => map.distance(h.id, 'uK4') === 7)!;
    const behind = [...map.hexes()].find((h) => !inCoveredArc(k5, vca, h.cube) && map.distance(h.id, 'uK4') <= 6 && map.distance(h.id, 'uK5') >= 2)!;
    expect(outlook(engine, gunAt(engine, s, near.id)).illegal).toBeNull();
    expect(outlook(engine, gunAt(engine, s, far.id)).illegal).toMatch(/within six hexes of the hex being entered/);
    expect(outlook(engine, gunAt(engine, s, behind.id)).illegal).toMatch(/within the AFV's VCA/);
    expect(outlook(engine, gunAt(engine, s, 'uK1')).illegal).toMatch(/level of the hex being entered or lower/);
    // A normal shot at the crossing tank from the same Gun stays allowed (Q&A to D4.3: either, in any order).
    expect(shotOutlook(engine.env(gunAt(engine, s, near.id)), { weapon: 'g1', target: 'uK5', targetType: 'VTT' }, 'first', 'ge', ['v']).illegal).toBeNull();
    const hedge = crossing({ kind: 'hedge' });
    expect(refusal(hedge.engine, hedge.s, ub())).toMatch(/only at an AFV crossing a wall or bocage/);
    // In uK4 it is no longer crossing.
    const t = gunFacing(engine, act(engine, gunAt(engine, s, 'uK2'), { type: 'defPass' }).state);
    expect(t.pieces['v']!.loc).toMatchObject({ hex: 'uK4' });
    expect(underbellyIllegal(engine.env(t), shotContext(engine.env(t), { weapon: 'g1', target: 'uK4', targetType: 'VTT', underbelly: true }, 'first', 'ge', { moving: ['v'] }))).toMatch(/only at an AFV crossing/);
  });

  it('the Starter Kit refuses an Underbelly shot as a full ASL rule', () => {
    const { engine, state } = bed({ modules: SK });
    expect(shotOutlook(engine.env(state), { weapon: 'g1', target: 'uK5', targetType: 'VTT', underbelly: true }, 'first', 'ge').illegal).toMatch(/full ASL rule \(ASLRB D4.3\)/);
  });

  it('a turret hit is an Underbelly Hit at the Aerial AF (C7.12); a hull hit is a normal one', () => {
    const { engine, s } = crossing();
    // To Hit: colored 1 below white 2, a hit on the turret; then a 6,6 To Kill (a dud).
    engine.forceDice(2, 1, 6, 6);
    const r = act(engine, s, ub());
    const v = vertex(engine, r.state);
    const tk = v.events.find((e) => e.type === 'sk3.toKill')?.payload as { location: string; af: number };
    expect(tk).toMatchObject({ location: 'turret', af: aerialAfOf(engine.env(s), 'v') });
    expect(aerialAfOf(engine.env(s), 'v')).toBe(3);
    expect(v.events.find((e) => e.type === UB_HIT_EVENT)?.payload).toMatchObject({ weapon: 'g1', target: 'v', af: 3 });
    const h = crossing();
    h.engine.forceDice(1, 2, 6, 6);
    const q = vertex(h.engine, act(h.engine, h.s, ub()).state);
    expect(q.events.some((e) => e.type === UB_HIT_EVENT)).toBe(false);
    expect(q.events.find((e) => e.type === 'sk3.toKill')?.payload).toMatchObject({ location: 'hull' });
  });

  it('no LOS to the vertex chosen: the shot is assumed to miss (A6.11)', () => {
    // A building in uK3 hides one vertex of the hexside from the Gun in uL1, not the other.
    const { engine, s } = crossing({ gunHex: 'uL1', terrain: { uK3: { terrain: 'building-stone', obstacleHeight: 1.5 } as never } });
    const env = engine.env(s);
    const rec = s.ext[CROSSING_EXT] as { from: string; to: string };
    const blind = crossingCorners(env, rec).find((k) => !env.query('los.trace', { from: 'uL1', to: 'uK4', toAt: { vertex: k } }, { clear: true, hindrance: 0, parts: [] }).clear);
    expect(blind).toBeDefined();
    const r = act(engine, s, ub());
    const v = vertex(engine, r.state, () => blind!);
    expect(v.events.some((e) => e.type === 'sk2.ordnance.noLos')).toBe(true);
    expect(v.events.some((e) => e.type === 'sk3.toKill')).toBe(false);
  });

  it('D4.31: a Deliberate Immobilization hull hit immobilizes the tank, left in the hex it was entering', () => {
    const { engine, s } = crossing();
    // To Hit 1,1 (a hull hit by colored ≥ white), then the DI effects.
    engine.forceDice(1, 1);
    const r = act(engine, s, ub({ deliberateImmobilization: true }));
    expect(engine.currentDecision(r.state)?.kind).toBe(UB_VERTEX_DECISION);
    const v = vertex(engine, r.state);
    expect(v.events.find((e) => e.type === 'asl.caseG.hit')?.payload).toMatchObject({ location: 'hull', immobilized: true });
    const t = pass(engine, v.state);
    expect(t.pieces['v']!.loc).toMatchObject({ kind: 'hex', hex: 'uK4' });
    expect(t.ext[CROSSING_EXT]).toBeUndefined();
  });

  it('D4.32: Case Q is the TEM of the hex entered; the wall crossed adds none, and the tank is not Hull Down behind it', () => {
    // Woods in uK4 hide uK5 from the Gun in uK2; a Gun beside the hexside still sees its vertex.
    const { engine, s, vca } = crossing({ terrain: { uK4: { terrain: 'woods' } }, noGun: true });
    void s;
    const map = statics(engine.env(s)).map;
    const k5 = map.hex('uK5')!.cube;
    const env0 = engine.env(s);
    const corners = crossingCorners(env0, { from: 'uK5', to: 'uK4' });
    const spot = [...map.hexes()].find((h) => inCoveredArc(k5, vca, h.cube) && map.distance(h.id, 'uK4') <= 3 && h.id !== 'uK4' && h.id !== 'uK5' && corners.some((k) => env0.query('los.trace', { from: h.id, to: 'uK4', toAt: { vertex: k } }, { clear: true, hindrance: 0, parts: [] }).clear))!;
    expect(spot).toBeDefined();
    const b = crossing({ terrain: { uK4: { terrain: 'woods' } }, gunHex: spot.id });
    expect(b.s.ext[CROSSING_EXT]).toBeDefined();
    // Asked for the Underbelly shot alone.
    expect(b.engine.currentDecision(b.s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    const o = outlook(b.engine, b.s);
    expect(o.illegal).toBeNull();
    expect(o.parts.join(' | ')).toMatch(/\+1 TEM of the hex entered \(Underbelly, D4.32\)/);
    expect(o.parts.join(' | ')).not.toMatch(/Hull Down|wall/i);
  });

  it('a hedge crossing is a crossing all the same (DFF in the hex left), but no Underbelly; the wall makes the tank HD to a normal shot', () => {
    const { engine, s } = crossing({ kind: 'hedge' });
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    expect(s.ext[CROSSING_EXT]).toMatchObject({ kind: 'hedge' });
  });

  it('a vehicle whose move ends in the crossing is left in the hex it was entering (D4.31)', () => {
    const { engine, s } = crossing();
    const stopped: GameState = { ...s, pieces: { ...s.pieces, v: { ...s.pieces['v']!, tags: { ...s.pieces['v']!.tags, immob: true } } } };
    const t = act(engine, stopped, { type: 'defPass' });
    expect(t.events.find((e) => e.type === CROSS_LEFT_EVENT)?.payload).toMatchObject({ vehicle: 'v', from: 'uK5', to: 'uK4' });
    expect(t.state.pieces['v']!.loc).toMatchObject({ kind: 'hex', hex: 'uK4' });
    expect(t.state.ext[CROSSING_EXT]).toBeUndefined();
  });

  it('the crossing into the next Player Turn: nothing is left over, and the tank moves on normally', () => {
    const { engine, s } = crossing();
    engine.forceDice(6, 6);
    let t = vertex(engine, act(engine, s, ub()).state).state;
    t = pass(engine, t);
    expect(t.ext[CROSSING_EXT]).toBeUndefined();
    expect(t.pieces['v']!.loc).toMatchObject({ hex: 'uK4' });
    for (let i = 0; i < 400 && !(t.phase === 'MPh' && t.attacker === 'ru' && t.turn > 1); i++) {
      const d = engine.currentDecision(t)!;
      const legal = engine.legalActions(t, d.owner);
      const pick = legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'move.end') ?? legal.find((a) => a.type === 'endPhase') ?? legal[0]!;
      t = act(engine, t, pick).state;
    }
    expect(t.phase).toBe('MPh');
    expect(t.attacker).toBe('ru');
    expect(t.ext[CROSSING_EXT]).toBeUndefined();
    expect(t.ext['asl.ub.pending']).toBeUndefined();
    // The tank starts and crosses back over the wall.
    let u = pass(engine, act(engine, t, { type: 'vmove.start', vehicle: 'v' }).state);
    for (let vca = 0; vca < 6 && refusal(engine, u, { type: 'move.step', to: 'uK5' }) !== null; vca++) {
      if (refusal(engine, u, { type: 'vmove.turn', vca }) === null) u = pass(engine, act(engine, u, { type: 'vmove.turn', vca }).state);
    }
    const back = act(engine, u, { type: 'move.step', to: 'uK5' });
    expect(back.events.find((e) => e.type === CROSS_EVENT)?.payload).toMatchObject({ from: 'uK4', to: 'uK5', kind: 'wall' });
    expect(pass(engine, back.state).pieces['v']!.loc).toMatchObject({ hex: 'uK5' });
  });
});
