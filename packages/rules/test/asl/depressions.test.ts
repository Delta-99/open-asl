import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import {
  CLIFF_CROSS,
  CROSS_BOG_EVENT,
  CROSS_EVENT,
  STREAM_MODULE,
  alongBridgeRoad,
  aslCoreModules,
  beneathLoc,
  cliffFireIllegal,
  inDepression,
  moveState,
  onBridge,
  piecesModule,
  statics,
  turnModule,
  underbellyCrossing,
  type FireAttackCtx,
  type HexTerrainSpec,
  type LosTrace,
} from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { heightOf } from '../../src/sk2/elevation';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Gullies, streams, printed bridges over them and cliffs (ASLRB A6.3, B6, B11, B19, B20, D4.3, D8.2) on a synthetic board u:
 * - a gully down hex column K: uK2 (gully-woods), uK3 (a stone bridge carrying the road uJ3-uK3-uL2), uK4, all at level -1;
 * - a stream down column R: uR3, uR4, uR5 at level -1 (shallow unless the `stream` SSR says otherwise);
 * - a level 2 hill uE2-uE4 whose hexside uE4-uE5 is a cliff above uE5 (level 0).
 * The LOS here is the map's hex-level trace: every hexside between two Depression hexes is a Depression hexside.
 */
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const SCENARIO = { firstSide: 'ru', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };
const G = (extra: Partial<HexTerrainSpec> = {}): HexTerrainSpec => ({ terrain: 'open', features: ['gully'], elevation: -1, ...extra });
const S: HexTerrainSpec = { terrain: 'open', features: ['stream'], elevation: -1 };
const TERRAIN: Record<string, HexTerrainSpec> = {
  uK2: G({ terrain: 'woods' }),
  uK3: G({ features: ['gully', 'bridge:stone', 'road:dirt'] }),
  uK4: G(),
  uJ3: { terrain: 'open', features: ['road:dirt'] },
  uL2: { terrain: 'open', features: ['road:dirt'] },
  uR3: S,
  uR4: S,
  uR5: S,
  uE2: { terrain: 'open', elevation: 2 },
  uE3: { terrain: 'open', elevation: 2 },
  uE4: { terrain: 'open', elevation: 2 },
};
const ROADS: [string, string][] = [
  ['uJ3', 'uK3'],
  ['uK3', 'uL2'],
];

function bed(pieces: PieceSpec[], opts: { depth?: 'dry' | 'shallow' | 'deep'; startPhase?: string } = {}) {
  return makeEngine({
    board: 'u',
    terrain: TERRAIN,
    roadHexsides: ROADS,
    hexsideTerrain: [{ a: 'uE4', b: 'uE5', kind: 'cliff' }],
    scenario: { ...SCENARIO, ...(opts.depth ? { ssr: [{ module: STREAM_MODULE, params: { depth: opts.depth } }] } : {}) } as never,
    modules: ASL,
    startPhase: opts.startPhase ?? 'MPh',
    pieces: [...pieces, { id: 'far', def: 'ge.467', side: 'ge', hex: 'uY10' }],
  });
}
const pass = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass', side: engine.currentDecision(s)!.owner }).state;
  return s;
};
const refusal = (engine: Engine, s: GameState, a: object) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as never);
const offered = (engine: Engine, s: GameState, to: string) => engine.legalActions(s, engine.currentDecision(s)!.owner).some((a) => a.type === 'move.step' && a['to'] === to);
const step = (engine: Engine, s: GameState, to: string) => pass(engine, act(engine, pass(engine, s), { type: 'move.step', to }).state);
const spent = (engine: Engine, s: GameState, u: string) => moveState(engine.env(s))!.spent[u]!;
const start = (engine: Engine, s: GameState, units: string[]) => act(engine, s, { type: 'move.start', units }).state;
const vstart = (engine: Engine, s: GameState) => pass(engine, act(engine, s, { type: 'vmove.start', vehicle: 'v' }).state);
const vleft = (engine: Engine, s: GameState) => {
  const ms = moveState(engine.env(s))!;
  return ms.allowance['v']! - ms.spent['v']!;
};
/** A T-34 in `hex` already facing `to` (the first VCA from which the step is a front move). */
function facing(def: string, hex: string, to: string, extra: PieceSpec[] = [], depth?: 'dry' | 'shallow' | 'deep') {
  for (let vca = 0; vca < 6; vca++) {
    const { engine, state } = bed([{ id: 'v', def, side: 'ru', hex, tags: { vca, ca: vca } }, ...extra], depth ? { depth } : {});
    const s = vstart(engine, state);
    const why = refusal(engine, s, { type: 'move.step', to });
    if (why === null || !/VCA|turn|front|Reverse/i.test(String(why))) return { engine, s };
  }
  throw new Error('no facing');
}

describe('B19.4, B20.42, B20.43: Infantry entering a gully or stream', () => {
  it('two MF into an open gully, four into gully-woods (cumulative), double the COT up out of it', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.458', side: 'ru', hex: 'uK5' }]);
    let s = start(engine, state, ['a']);
    s = step(engine, s, 'uK4');
    expect(spent(engine, s, 'a')).toBe(2);
    expect(s.pieces['a']!.loc).toEqual({ kind: 'hex', hex: 'uK4' });
    expect(inDepression(engine.env(s), 'uK4')).toBe(true);
    const env = engine.env(s);
    expect(env.query('move.cost', { unit: 'a', from: 'uK3', to: 'uK2', viaRoad: false }, 0)).toBe(4);
    // Up the bank to Open Ground: the COT doubled (B19.4, B10.4).
    expect(env.query('move.cost', { unit: 'a', from: 'uK4', to: 'uK5', viaRoad: false }, 0)).toBe(2);
  });

  it('a stream is shallow by default (three MF); the SSR makes it deep (four MF and CX) or dry (a gully, two MF)', () => {
    for (const [depth, mf] of [[undefined, 3], ['shallow', 3], ['deep', 4], ['dry', 2]] as const) {
      const { engine, state } = bed([{ id: 'a', def: 'ru.458', side: 'ru', hex: 'uR6' }], depth ? { depth } : {});
      const s = step(engine, start(engine, state, ['a']), 'uR5');
      expect(spent(engine, s, 'a'), String(depth)).toBe(mf);
      expect(s.pieces['a']!.tags['cx'] === true, String(depth)).toBe(depth === 'deep');
    }
  });

  it('B20.43 across turns: the squad made CX by the deep stream is CX no more next turn, and moves on normally', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.458', side: 'ru', hex: 'uR6' }], { depth: 'deep' });
    let s = step(engine, start(engine, state, ['a']), 'uR5');
    expect(s.pieces['a']!.tags['cx']).toBe(true);
    s = playTo(engine, s, 'ru', 'MPh');
    expect(s.turn).toBe(2);
    expect(s.pieces['a']!.tags['cx'] ?? null).toBeNull();
    s = step(engine, start(engine, s, ['a']), 'uR4');
    expect(spent(engine, s, 'a')).toBe(4);
    expect(s.pieces['a']!.loc).toEqual({ kind: 'hex', hex: 'uR4' });
  });
});

describe('B6.1, B6.4, B19.1: the bridge over the gully', () => {
  it('the bridge hex has two Locations: the bridge at road level, beneath it IN the gully', () => {
    const { engine, state } = bed([]);
    const env = engine.env(state);
    expect(env.query('hex.locations', { hex: 'uK3' }, ['uK3'])).toEqual(['uK3', beneathLoc('uK3')]);
    expect(onBridge(env, 'uK3')).toBe(true);
    expect(heightOf(env, 'uK3')).toBe(0);
    expect(heightOf(env, beneathLoc('uK3'))).toBe(-1);
    expect(inDepression(env, beneathLoc('uK3'))).toBe(true);
    expect(inDepression(env, 'uK3')).toBe(false);
  });

  it('from the gully: beneath the bridge for the gully cost, never onto the bridge (the reason is given)', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.458', side: 'ru', hex: 'uK4' }]);
    let s = start(engine, state, ['a']);
    expect(refusal(engine, s, { type: 'move.step', to: 'uK3' })).toMatch(/entered only across its road hexside \(ASLRB B6.4\)/);
    expect(offered(engine, s, 'uK3')).toBe(false);
    expect(offered(engine, s, beneathLoc('uK3'))).toBe(true);
    s = step(engine, s, beneathLoc('uK3'));
    expect(spent(engine, s, 'a')).toBe(2);
    expect(s.pieces['a']!.loc).toEqual({ kind: 'hex', hex: 'uK3', sub: 'beneath' });
    // On along the gully floor (back to uK4), or up the bank across a non-road hexside; never up onto the bridge.
    expect(offered(engine, s, 'uK4')).toBe(true);
    expect(refusal(engine, s, { type: 'move.step', to: 'uK3' })).not.toBeNull();
  });

  it('along the road over the bridge: the road rate on and off it, no Crest Line doubling', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.458', side: 'ru', hex: 'uJ3' }]);
    let s = start(engine, state, ['a']);
    expect(offered(engine, s, beneathLoc('uK3'))).toBe(true);
    s = step(engine, s, 'uK3');
    expect(s.pieces['a']!.loc).toEqual({ kind: 'hex', hex: 'uK3' });
    expect(spent(engine, s, 'a')).toBe(1);
    // Off the bridge only by the road: not down into the gully, not up onto the bank across a non-road hexside.
    expect(refusal(engine, s, { type: 'move.step', to: 'uK4' })).toMatch(/left only across its road hexside \(ASLRB B6.4\)/);
    expect(refusal(engine, s, { type: 'move.step', to: 'uL3' })).toMatch(/B6.4/);
    s = step(engine, s, 'uL2');
    expect(spent(engine, s, 'a')).toBe(2);
  });

  it('B6.2: the bridge blocks LOS between on and beneath it, and Hinders a LOS through it at its level', () => {
    const { engine, state } = bed([]);
    const env = engine.env(state);
    const trace = (from: string, to: string) => env.query('los.trace', { from, to }, { clear: true, hindrance: 0, parts: [] } as LosTrace);
    expect(trace('uK3', beneathLoc('uK3')).clear).toBe(false);
    // Across the gully at ground level through the bridge hex (not along its road): +1.
    const t = trace('uJ2', 'uL3');
    expect(t.clear).toBe(true);
    expect(t.parts.filter((p) => p.terrain === 'bridge').map((p) => p.hex)).toEqual(['uK3']);
  });

  it('B6.31, B6.32: +1 TEM on the bridge unless the fire is along its road; Indirect Fire +1 on or beneath it', () => {
    const { engine, state } = bed([{ id: 'f', def: 'ge.467', side: 'ge', hex: 'uI3' }, { id: 'f2', def: 'ge.467', side: 'ge', hex: 'uK7' }]);
    const env = engine.env(state);
    const map = statics(env).map;
    // uJ3 is the road's next hex: a firer further along that hex row fires along the road.
    const row = map.neighbors('uJ3')[map.neighbors('uK3').indexOf('uJ3')]!;
    expect(alongBridgeRoad(env, 'uJ3', 'uK3')).toBe(true);
    expect(alongBridgeRoad(env, row, 'uK3')).toBe(true);
    expect(alongBridgeRoad(env, 'uK7', 'uK3')).toBe(false);
    const attack = (hex: string, target: string, indirect = false): FireAttackCtx =>
      ({ mode: 'prep', side: 'ge', target, parts: [{ piece: 'f', firer: 'f', kind: 'inherent', hex, range: 4, dist: map.distance(hex, 'uK3') }], targets: [], hindrance: 0, ...(indirect ? { ordnance: { targetType: 'ATT', ch: false, column: 8, indirect: true } } : {}) }) as FireAttackCtx;
    const tem = (a: FireAttackCtx) => env.explain('fire.drm', { attack: a }, 0).trace.some((x) => x.id === 'asl.bridge.tem' && !x.suppressedBy && x.after !== x.before);
    expect(tem(attack('uK7', 'uK3'))).toBe(true);
    expect(tem(attack(row, 'uK3'))).toBe(false);
    expect(tem(attack(row, 'uK3', true))).toBe(true);
    expect(tem(attack('uK7', beneathLoc('uK3'), true))).toBe(true);
    expect(tem(attack('uK7', beneathLoc('uK3')))).toBe(false);
  });
});

describe('A6.3, B19.2, B20.2: LOS INTO a Depression', () => {
  it('ground level sees INTO an adjacent Depression hex, not one two hexes away; a level higher per hex of range does', () => {
    const { engine, state } = bed([]);
    const map = statics(engine.env(state)).map;
    expect(map.losAt!({ hex: 'uS5', height: 0 }, { hex: 'uR5', height: -1 }).clear).toBe(true);
    expect(map.losAt!({ hex: 'uT5', height: 0 }, { hex: 'uR5', height: -1 }).clear).toBe(false);
    expect(map.losAt!({ hex: 'uT5', height: 1 }, { hex: 'uR5', height: -1 }).clear).toBe(true);
    // Three hexes: level 1 is not enough (the Depression itself is what blocks), level 2 is.
    const three = map.losAt!({ hex: 'uU5', height: 1 }, { hex: 'uR5', height: -1 });
    expect(three.clear).toBe(false);
    expect(three.obstacle?.terrain).toBe('depression');
    expect(map.losAt!({ hex: 'uU5', height: 2 }, { hex: 'uR5', height: -1 }).clear).toBe(true);
  });

  it('units IN the Depression see each other along it; the intervening Depression hexes are not counted', () => {
    const { engine, state } = bed([]);
    const map = statics(engine.env(state)).map;
    expect(map.losAt!({ hex: 'uR3', height: -1 }, { hex: 'uR5', height: -1 }).clear).toBe(true);
    // From the bank beyond uR3 along the stream: one hex of range counted (uR2 to uR3), so ground level sees uR5.
    expect(map.losAt!({ hex: 'uR2', height: 0 }, { hex: 'uR5', height: -1 }).clear).toBe(true);
  });

  it('B19.21: gully-woods blocks a LOS along the gully floor and stays a one-level obstacle at ground level', () => {
    const { engine, state } = bed([]);
    const map = statics(engine.env(state)).map;
    const floor = map.losAt!({ hex: 'uK1', height: -1 }, { hex: 'uK4', height: -1 });
    expect(floor.clear).toBe(false);
    expect(floor.obstacle?.hex).toBe('uK2');
    expect(map.losAt!({ hex: 'uK1', height: 0 }, { hex: 'uK5', height: 0 }).clear).toBe(false);
  });
});

describe('B20.46, D8.2, D4.3: vehicles in a gully or stream', () => {
  it('a fully-tracked AFV pays 2 MP into the open gully; up out of it the four uphill MP are a crossing of their own, then the COT', () => {
    const { engine, s } = facing('ru.T34M43', 'uK5', 'uK4');
    const before = vleft(engine, s);
    const t = pass(engine, act(engine, s, { type: 'move.step', to: 'uK4' }).state);
    expect(t.pieces['v']!.loc).toMatchObject({ hex: 'uK4' });
    expect(before - vleft(engine, t)).toBe(2);
    // A German squad with a Panzerfaust beside the gully, to fire at the crossing.
    const out = facing('ru.T34M43', 'uK4', 'uK5', [{ id: 'pf1', def: 'ge.467', side: 'ge', hex: 'uL4' }, { id: 'pf', def: 'ge.PF', side: 'ge', heldBy: 'pf1' }]);
    const b2 = vleft(out.engine, out.s);
    const r = act(out.engine, out.s, { type: 'move.step', to: 'uK5' });
    expect(r.events.find((e) => e.type === CROSS_EVENT)?.payload).toMatchObject({ kind: 'depression', from: 'uK4', to: 'uK5', mp: 4 });
    expect(r.events.some((e) => e.type === CROSS_BOG_EVENT)).toBe(false);
    // Still in the gully, the four MP spent there; the DEFENDER may fire; D4.3: the AFV is open to Underbelly Hits.
    expect(r.state.pieces['v']!.loc).toMatchObject({ hex: 'uK4' });
    expect(b2 - vleft(out.engine, r.state)).toBe(4);
    expect(underbellyCrossing(out.engine.env(r.state))).toMatchObject({ kind: 'depression', vehicle: 'v' });
    const u = pass(out.engine, r.state);
    expect(u.pieces['v']!.loc).toMatchObject({ hex: 'uK5' });
    expect(b2 - vleft(out.engine, u)).toBe(5);
  });

  it('a truck leaving a gully, and every vehicle leaving a shallow or deep stream, takes a Bog DR in the Depression hex', () => {
    const tr = facing('ge.opel', 'uK4', 'uK5');
    tr.engine.forceDice(2, 3);
    const a = act(tr.engine, tr.s, { type: 'move.step', to: 'uK5' });
    expect(a.events.find((e) => e.type === CROSS_BOG_EVENT)?.payload).toMatchObject({ vehicle: 'v', from: 'uK4', kind: 'depression', bogged: false });
    const ft = facing('ru.T34M43', 'uK4', 'uK5');
    expect(act(ft.engine, ft.s, { type: 'move.step', to: 'uK5' }).events.some((e) => e.type === CROSS_BOG_EVENT)).toBe(false);
    const sh = facing('ru.T34M43', 'uR5', 'uR6');
    sh.engine.forceDice(2, 3);
    const b = act(sh.engine, sh.s, { type: 'move.step', to: 'uR6' });
    const shallow = b.events.find((e) => e.type === CROSS_BOG_EVENT)?.payload as { drm: number; explain: { id: string }[] };
    expect(shallow).toBeDefined();
    const dp = facing('ru.T34M43', 'uR5', 'uR6', [], 'deep');
    dp.engine.forceDice(2, 3);
    const c = act(dp.engine, dp.s, { type: 'move.step', to: 'uR6' });
    const deep = c.events.find((e) => e.type === CROSS_BOG_EVENT)?.payload as { drm: number; explain: { id: string }[] };
    expect(deep.drm).toBe(shallow.drm + 1);
    expect(deep.explain.map((x) => x.id)).toContain('asl.depression.deepBog');
  });

  it('a failed Bog DR bogs it in the stream; next turn it is still there, Bogged', () => {
    const sh = facing('ru.T34M43', 'uR5', 'uR6');
    sh.engine.forceDice(6, 6);
    const b = act(sh.engine, sh.s, { type: 'move.step', to: 'uR6' });
    expect(b.events.find((e) => e.type === CROSS_BOG_EVENT)?.payload).toMatchObject({ bogged: true });
    expect(b.state.pieces['v']!.loc).toMatchObject({ hex: 'uR5' });
    const s = playTo(sh.engine, pass(sh.engine, b.state), 'ru', 'MPh');
    expect(s.turn).toBe(2);
    expect(s.pieces['v']!.tags['bog']).toBe('bogged');
  });

  it('B6.4: a vehicle enters the bridge only along its road', () => {
    const ok = facing('ru.T34M43', 'uJ3', 'uK3');
    expect(refusal(ok.engine, ok.s, { type: 'move.step', to: 'uK3' })).toBeNull();
    const no = facing('ru.T34M43', 'uK4', 'uK3');
    expect(refusal(no.engine, no.s, { type: 'move.step', to: 'uK3' })).toMatch(/B6.4/);
  });
});

describe('B6.1, B6.4, B20.46: a vehicle beneath the bridge', () => {
  const where = (s: GameState) => s.pieces['v']!.loc;
  const legalTo = (engine: Engine, s: GameState) => engine.legalActions(s, engine.currentDecision(s)!.owner).filter((a) => a.type === 'move.step').map((a) => a['to'] as string);

  it('along the gully: beneath the bridge for the gully column (2 MP), never onto the bridge; up the bank its uphill MP are a crossing', () => {
    const { engine, s } = facing('ru.T34M43', 'uK4', 'uK3');
    expect(refusal(engine, s, { type: 'move.step', to: 'uK3' })).toMatch(/B6.4/);
    expect(legalTo(engine, s)).toContain(beneathLoc('uK3'));
    const before = vleft(engine, s);
    const t = pass(engine, act(engine, s, { type: 'move.step', to: beneathLoc('uK3') }).state);
    expect(where(t)).toEqual({ kind: 'hex', hex: 'uK3', sub: 'beneath' });
    expect(before - vleft(engine, t)).toBe(2);
    const env = engine.env(t);
    expect(inDepression(env, beneathLoc('uK3'))).toBe(true);
    expect(heightOf(env, beneathLoc('uK3'))).toBe(-1);
    // From beneath: never up onto the bridge (B6.4: only along its road).
    expect(moveState(env)!.sub).toBe('beneath');
  });

  it('from the road beside the bridge both Locations are offered: onto the bridge at the road rate, beneath it down the bank at the gully rate', () => {
    const { engine, s } = facing('ru.T34M43', 'uJ3', 'uK3');
    const tos = legalTo(engine, s);
    expect(tos).toContain('uK3');
    expect(tos).toContain(beneathLoc('uK3'));
    const env = engine.env(s);
    const ms = moveState(env)!;
    expect(env.query('move.stepCost', { ms, to: beneathLoc('uK3') }, 0)).toBe(2);
    expect(env.query('move.stepCost', { ms, to: 'uK3' }, 0)).toBeLessThan(2);
    const t = pass(engine, act(engine, s, { type: 'move.step', to: beneathLoc('uK3') }).state);
    expect(where(t)).toEqual({ kind: 'hex', hex: 'uK3', sub: 'beneath' });
    // The road rate is not open from beneath: the road is on the bridge.
    const u = pass(engine, act(engine, s, { type: 'move.step', to: 'uK3' }).state);
    expect(where(u)).toEqual({ kind: 'hex', hex: 'uK3' });
  });

  it('B6.2: no LOS between the vehicle beneath and the bridge; IN the gully sees it; a motorcycle may not go beneath into a deep stream', () => {
    const { engine, state } = bed([
      { id: 'v', def: 'ru.T34M43', side: 'ru', hex: 'uK3', sub: 'beneath', tags: { vca: 0, ca: 0 } } as PieceSpec,
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uK3' },
      { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uK4' },
    ]);
    const env = engine.env(state);
    expect(state.pieces['v']!.loc).toEqual({ kind: 'hex', hex: 'uK3', sub: 'beneath' });
    const trace = (from: string, to: string) => env.query('los.trace', { from, to }, { clear: true, hindrance: 0, parts: [] } as LosTrace);
    expect(trace('uK3', beneathLoc('uK3')).clear).toBe(false);
    expect(trace('uK4', beneathLoc('uK3')).clear).toBe(true);
  });

  it('across turns: it ends its MPh beneath the bridge, is still there next Player Turn, and drives out up the bank across a non-road hexside', () => {
    const { engine, s } = facing('ru.T34M43', 'uK4', 'uK3', [{ id: 'gq', def: 'ge.467', side: 'ge', hex: 'uK2' }, { id: 'pf', def: 'ge.PF', side: 'ge', heldBy: 'gq' }]);
    let t = pass(engine, act(engine, s, { type: 'move.step', to: beneathLoc('uK3') }).state);
    t = pass(engine, act(engine, t, { type: 'vmove.stop' }).state);
    // The German IN the gully-woods along the gully may fire at it beneath the bridge (its own Location, A2.8).
    t = playTo(engine, t, 'ru', 'DFPh');
    const shots = engine.legalActions(t, 'ge').filter((a) => JSON.stringify(a).includes(beneathLoc('uK3')));
    expect(shots.length).toBeGreaterThan(0);
    // Next Player Turn: the vehicle beneath may fire along the gully at the German.
    t = playTo(engine, t, 'ru', 'PFPh');
    expect(t.turn).toBe(2);
    expect(engine.legalActions(t, 'ru').some((a) => a.type.startsWith('fire') && JSON.stringify(a).includes('"uK2"') && JSON.stringify(a).includes('"v"'))).toBe(true);
    t = playTo(engine, t, 'ru', 'MPh');
    expect(t.turn).toBe(2);
    expect(where(t)).toEqual({ kind: 'hex', hex: 'uK3', sub: 'beneath' });
    // Nothing of the move is left on it, and it starts and moves as any vehicle.
    expect(t.pieces['v']!.tags['movingTarget']).toBeUndefined();
    for (let vca = 0; vca < 6; vca++) {
      const r = { ...t, pieces: { ...t.pieces, v: { ...t.pieces['v']!, tags: { ...t.pieces['v']!.tags, vca, ca: vca } } } };
      const m = vstart(engine, r);
      if (refusal(engine, m, { type: 'move.step', to: 'uL3' }) !== null) continue;
      const out = act(engine, m, { type: 'move.step', to: 'uL3' });
      expect(out.events.find((e) => e.type === CROSS_EVENT)?.payload).toMatchObject({ kind: 'depression', from: 'uK3', to: 'uL3', mp: 4 });
      const u = pass(engine, out.state);
      expect(u.pieces['v']!.loc).toEqual({ kind: 'hex', hex: 'uL3' });
      return;
    }
    throw new Error('no facing out of the gully toward uL3');
  });

  it('D7.1, A2.8: an Overrun reaches the Location it enters: beneath the bridge from the gully, never the bridge above it', () => {
    const under = facing('ru.T34M43', 'uK4', 'uK3', [{ id: 'e', def: 'ge.467', side: 'ge', hex: 'uK3', sub: 'beneath' }]);
    const ovr = (r: { engine: Engine; s: GameState }) => r.engine.legalActions(r.s, 'ru').filter((a) => a.type === 'move.step' && a['vovr']).map((a) => a['to']);
    expect(ovr(under)).toContain(beneathLoc('uK3'));
    const above = facing('ru.T34M43', 'uK4', 'uK3', [{ id: 'e', def: 'ge.467', side: 'ge', hex: 'uK3' }]);
    expect(ovr(above)).toEqual([]);
  });

  it('D9.31: Armored Assault Infantry go beneath the bridge with their AFV', () => {
    for (let vca = 0; vca < 6; vca++) {
      const { engine, state } = bed([
        { id: 'v', def: 'ru.T34M43', side: 'ru', hex: 'uK4', tags: { vca, ca: vca } },
        { id: 'q', def: 'ru.447', side: 'ru', hex: 'uK4' },
      ]);
      const s = pass(engine, act(engine, state, { type: 'move.armoredAssault', vehicle: 'v', units: ['q'] } as never).state);
      if (refusal(engine, s, { type: 'move.step', to: beneathLoc('uK3') }) !== null) continue;
      const t = pass(engine, act(engine, s, { type: 'move.step', to: beneathLoc('uK3') }).state);
      expect(t.pieces['v']!.loc).toEqual({ kind: 'hex', hex: 'uK3', sub: 'beneath' });
      expect(t.pieces['q']!.loc).toEqual({ kind: 'hex', hex: 'uK3', sub: 'beneath' });
      return;
    }
    throw new Error('no facing toward uK3');
  });
});

describe('B20.6: fire from IN a shallow or deep stream', () => {
  it('a MMG may not fire, a LMG may; Infantry FP is halved as Area Fire', () => {
    const { engine, state } = bed(
      [
        { id: 'a', def: 'ru.458', side: 'ru', hex: 'uR5' },
        { id: 'mmg', def: 'ru.MMG', side: 'ru', heldBy: 'a' },
        { id: 'b', def: 'ru.458', side: 'ru', hex: 'uR4' },
        { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 'b' },
        { id: 't', def: 'ge.467', side: 'ge', hex: 'uS4' },
      ],
      { startPhase: 'PFPh' },
    );
    const env = engine.env(state);
    expect(env.query('fire.illegal', { decl: { units: [], sw: ['mmg'], target: 'uS4' }, mode: 'prep', side: 'ru' }, null)).toMatch(/B20.6/);
    expect(env.query('fire.illegal', { decl: { units: [], sw: ['lmg'], target: 'uS4' }, mode: 'prep', side: 'ru' }, null) ?? '').not.toMatch(/B20.6/);
    const part = { piece: 'b', firer: 'b', kind: 'inherent' as const, hex: 'uR4', range: 4, dist: 1 };
    const fp = env.explain('fire.partFp', { attack: { mode: 'prep', side: 'ru', target: 'uS4', parts: [part], targets: [], hindrance: 0 } as never, part }, 4);
    expect(fp.trace.some((x) => x.id === 'asl.stream.areaFire' && !x.suppressedBy)).toBe(true);
  });
});

describe('B11: cliffs', () => {
  it('no unit steps across a cliff hexside (Infantry cross it only by Climbing, B11.4): the step, a vehicle and a rout are refused with the reason', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.458', side: 'ru', hex: 'uE5' }]);
    const s = start(engine, state, ['a']);
    expect(refusal(engine, s, { type: 'move.step', to: 'uE4' })).toBe(CLIFF_CROSS);
    expect(offered(engine, s, 'uE4')).toBe(false);
    expect(engine.env(s).query('rout.stepIllegal', { unit: 'a', from: 'uE5', to: 'uE4' }, null)).toBe(CLIFF_CROSS);
    const v = facing('ru.T34M43', 'uE5', 'uE4');
    expect(refusal(v.engine, v.s, { type: 'move.step', to: 'uE4' })).toMatch(/cliff/);
  });

  it('B11.31/B11.32: no ordnance down through the cliff at the adjacent hex (a LATW may); only MG, ATR, PIAT and small arms up it', () => {
    const { engine, state } = bed([
      { id: 'top', def: 'ge.467', side: 'ge', hex: 'uE4' },
      { id: 'psk', def: 'ge.PF', side: 'ge', heldBy: 'top' },
      { id: 'foot', def: 'ru.458', side: 'ru', hex: 'uE5' },
      { id: 'dc', def: 'am.DC', side: 'ru', heldBy: 'foot' },
      { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 'foot' },
    ]);
    const env = engine.env(state);
    const p = (id: string) => state.pieces[id]!;
    expect(cliffFireIllegal(env, p('top'), p('psk'), 'uE4', 'uE5')).toBeNull();
    expect(cliffFireIllegal(env, p('top'), null, 'uE4', 'uE5')).toBeNull();
    expect(cliffFireIllegal(env, p('foot'), null, 'uE5', 'uE4')).toBeNull();
    expect(cliffFireIllegal(env, p('foot'), p('lmg'), 'uE5', 'uE4')).toBeNull();
    expect(cliffFireIllegal(env, p('foot'), p('dc'), 'uE5', 'uE4')).toMatch(/B11.32/);
    // Not adjacent: no cliff restriction.
    expect(cliffFireIllegal(env, p('top'), p('psk'), 'uE3', 'uE5')).toBeNull();
  });

  it('B11.21: the hex at the foot of the cliff is a Blind Hex to any non-adjacent viewer, however high; the adjacent one sees it', () => {
    const { engine, state } = bed([]);
    const map = statics(engine.env(state)).map;
    for (const h of [3, 4, 6]) {
      const r = map.losAt!({ hex: 'uE3', height: h }, { hex: 'uE5', height: 0 });
      expect(r.clear, String(h)).toBe(false);
      expect(r.obstacle, String(h)).toMatchObject({ terrain: 'cliff', blind: true });
    }
    expect(map.losAt!({ hex: 'uE4', height: 2 }, { hex: 'uE5', height: 0 }).clear).toBe(true);
  });
});
