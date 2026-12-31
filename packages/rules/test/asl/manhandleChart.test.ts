import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, moveState, piecesModule, turnModule, type CounterDef, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * The full ASL Manhandling DRM chart and the rest of C10.3 (ASLRB C10.3, C10.31, C10.111, B3.3, B3.4, B23.423, C2.7, D3.71,
 * E3.6): the additional pushers (-1 per crew/HS, -2 per squad, -1 if the only pushing MMC is a squad, five SMC equal a
 * crew), Low Ammo (-2), Mud (+3, and no road -2 off a paved road), the road movement rate (no TEM), the building/rubble
 * limits, and five SMC as the crew that pushes, (un)limbers and (un)hooks a Gun. German units on board u's Open Ground
 * push from N4 toward N5; a Russian squad stands far off.
 */

const testModule: RuleModule = {
  id: 'test.manhandleChart',
  install(r) {
    r.action<Action & { id: string; tags: Record<string, unknown> }>({
      type: 'test.tag',
      decisionKinds: ['phase', 'firstFire'],
      resolve(ctx, a) {
        ctx.emit('piece.tagged', { id: a.id, tags: a.tags as Record<string, never> });
      },
    });
  },
};
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const gunDef = (id: string, more: Record<string, unknown>) =>
  ({ id, nationality: 'ge', kind: 'gun', type: 'AT', caliber: 37, barrel: 'L', rof: 3, m: 12, targetSize: 'small', mount: 'NT', qsu: true, gunshield: true, ammo: { he: true, ap: true }, repair: 1, removeOnRepair6: true, ...more }) as CounterDef;
const COUNTERS: Record<string, CounterDef> = {
  'ge.AT37L': gunDef('ge.AT37L', {}),
  'ge.ARbig': gunDef('ge.ARbig', { type: 'ART', caliber: 105, barrel: undefined, m: 9, targetSize: 'large' }),
  'ge.INF75': gunDef('ge.INF75', { type: 'INF', caliber: 75, barrel: '*', m: 10, qsu: false }),
  'ge.opel': { id: 'ge.opel', nationality: 'ge', name: 'Opel 6700', kind: 'vehicle', tracked: false, movementType: 'truck', mp: 28, groundPressure: 'normal', unarmored: true, af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'normal', mg: {}, cs: 6, csPassengersOnly: true, ceDrm: 2, crewMorale: 8, cvp: 0, pp: 21, tow: 7 } as CounterDef,
};

type Opts = { pieces: PieceSpec[]; enemyHex?: string; terrain?: Record<string, HexTerrainSpec>; roads?: [string, string][]; mud?: boolean; modules?: RuleModule[]; dice?: number[]; startPhase?: string };
function bed(o: Opts) {
  const scenario: Partial<ScenarioDef> = {
    firstSide: 'ge',
    date: 'June 1942',
    month: 6,
    sides: [
      { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
      { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
    ],
    ...(o.mud ? { weather: { ground: 'mud', wind: { from: 'W', force: 'calm' } } } : {}),
  } as Partial<ScenarioDef>;
  return makeEngine({
    board: 'u',
    scenario,
    modules: o.modules ?? ASL,
    extra: [testModule],
    counters: COUNTERS,
    terrain: o.terrain ?? {},
    roadHexsides: o.roads ?? [],
    startPhase: o.startPhase ?? 'MPh',
    ...(o.dice ? { dice: o.dice } : { seed: 'pass' }),
    pieces: [...o.pieces, { id: 'r', def: 'ru.447', side: 'ru', hex: o.enemyHex ?? 'uA10' }],
  });
}
type Step = Omit<Action, 'decisionId' | 'side'> & { side?: string };
const play = (engine: Engine, state: GameState, ...actions: Step[]) => actions.reduce((s, a) => act(engine, s, a).state, state);
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
const pass = (engine: Engine, s: GameState) => {
  let t = s;
  for (let i = 0; i < 12 && engine.currentDecision(t)?.kind === 'firstFire'; i++) t = play(engine, t, { type: 'defPass' });
  return t;
};
function advanceTo(engine: Engine, s0: GameState, phase: string, attacker: string, turn: number): GameState {
  let s = s0;
  for (let i = 0; i < 800 && !(s.turn === turn && s.phase === phase && s.attacker === attacker && engine.currentDecision(s)?.kind === 'phase'); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end' || x.type === 'vmove.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal[0]!;
    s = act(engine, s, a).state;
  }
  expect(s).toMatchObject({ turn, phase, attacker });
  return s;
}
const explainIds = (p: Record<string, unknown>) => (p['explain'] as { id: string; label?: string }[]).map((n) => n.id);
const evs = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
/** The DRM `units` pushing `gun` from N4 into `to` would take (no roll). */
const drmOf = (engine: Engine, s: GameState, units: string[], to = 'uN5', cost = 2) => engine.env(s).explain('manhandle.drm', { gun: 'gun', units, from: 'uN4', to, cost }, 0);
/** Start pushing with `units`, push into `to`; the DEFENDER passes. */
function push(engine: Engine, s: GameState, units: string[], to: string, extra: Record<string, unknown> = {}) {
  const x = play(engine, s, { type: 'move.start', units, manhandle: 'gun' });
  const r = act(engine, x, { type: 'move.manhandle', to, ...extra });
  return { r, s: pass(engine, r.state), p: evs(r, 'sk2.gun.manhandle')[0]! };
}
const L = (id: string, holds = false): PieceSpec[] => [{ id, def: 'ge.L80', side: 'ge', hex: 'uN4' }, ...(holds ? [{ id: 'gun', def: 'ge.AT37L', side: 'ge', heldBy: id, tags: { ca: 0 } } as PieceSpec] : [])];
const five = (holds = true) => [...L('l1', holds), ...L('l2'), ...L('l3'), ...L('l4'), ...L('l5')];

describe('C10.3 MANHANDLING DRM: additional pushing units', () => {
  const units = (holder: string, more: PieceSpec[]) => [{ id: holder, def: holder.startsWith('sq') ? 'ge.467' : holder.startsWith('hs') ? 'ge.247' : 'ge.228c', side: 'ge', hex: 'uN4' }, { id: 'gun', def: 'ge.AT37L', side: 'ge', heldBy: holder, tags: { ca: 0 } }, ...more] as PieceSpec[];
  const sq = (id: string): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex: 'uN4' });
  const cr = (id: string): PieceSpec => ({ id, def: 'ge.228c', side: 'ge', hex: 'uN4' });
  const helpers = (o: PieceSpec[], ids: string[]) => {
    const { engine, state } = bed({ pieces: o });
    const t = drmOf(engine, state, ids).trace.find((n) => n.id === 'asl.manhandle.helpers' && !n.suppressedBy);
    return t ? Number(t.label!.split(' ')[0]) : 0;
  };

  it('a lone squad is -1 ("-1 if only pushing MMC is squad"); a lone crew nothing', () => {
    expect(helpers(units('sq1', []), ['sq1'])).toBe(-1);
    expect(helpers(units('crew1', []), ['crew1'])).toBe(0);
  });
  it('the possessor is the crew: a squad holding it with a crew is -1, a crew holding it with a squad -2; two squads -2 (not -3: "if only")', () => {
    expect(helpers(units('sq1', [cr('crew2')]), ['sq1', 'crew2'])).toBe(-1);
    expect(helpers(units('crew1', [sq('sq2')]), ['crew1', 'sq2'])).toBe(-2);
    expect(helpers(units('sq1', [sq('sq2')]), ['sq1', 'sq2'])).toBe(-2);
  });
  it('five SMC more are one more crew (C10.111); the total is at most -4', () => {
    expect(helpers(units('crew1', five(false)), ['crew1', 'l1', 'l2', 'l3', 'l4', 'l5'])).toBe(-1);
    expect(helpers(units('crew1', five(false).slice(0, 4)), ['crew1', 'l1', 'l2', 'l3', 'l4'])).toBe(0);
    expect(helpers(units('crew1', [sq('sq2'), sq('sq3'), cr('crew4')]), ['crew1', 'sq2', 'sq3', 'crew4'])).toBe(-4);
  });
  it('the Starter Kit keeps its own row (SK4 6.5 chart): a lone squad takes nothing', () => {
    const { engine, state } = bed({ pieces: units('sq1', []), modules: SK });
    expect(drmOf(engine, state, ['sq1']).value).toBe(2);
  });
});

describe('C10.3: terrain, the road and Mud', () => {
  it('EX: a crew pushing a 37L AT (M12) from Open Ground into a stone building: +7 (+3 TEM, +4 MF)', () => {
    const { engine, state } = bed({ pieces: [{ id: 'crew', def: 'ge.228c', side: 'ge', hex: 'uN4' }, { id: 'gun', def: 'ge.AT37L', side: 'ge', heldBy: 'crew', tags: { ca: 0 } }], terrain: { uN5: { terrain: 'building-stone', buildingId: 'b-N5' } }, dice: [3, 2] });
    const { p } = push(engine, state, ['crew'], 'uN5');
    expect(p).toMatchObject({ drm: 7, m: 12, outcome: 'stopped' });
  });

  it('B23.423: a large ART Gun is not pushed into a building or rubble; a small AT Gun is', () => {
    const terrain = { uN5: { terrain: 'building-stone', buildingId: 'b-N5' }, uM5: { terrain: 'rubble-stone' } } as Record<string, HexTerrainSpec>;
    const art = bed({ pieces: [{ id: 'crew', def: 'ge.228c', side: 'ge', hex: 'uN4' }, { id: 'gun', def: 'ge.ARbig', side: 'ge', heldBy: 'crew', tags: { ca: 0 } }], terrain });
    const s = play(art.engine, art.state, { type: 'move.start', units: ['crew'], manhandle: 'gun' });
    expect(check(art.engine, s, { type: 'move.manhandle', to: 'uN5' })).toMatch(/B23\.423/);
    expect(check(art.engine, s, { type: 'move.manhandle', to: 'uM5' })).toMatch(/B23\.423/);
    expect(art.engine.legalActions(s, 'ge').some((a) => a.type === 'move.manhandle' && a['to'] === 'uN5')).toBe(false);
    expect(check(art.engine, s, { type: 'move.manhandle', to: 'uN3' })).toBeNull();
    const at = bed({ pieces: [{ id: 'crew', def: 'ge.228c', side: 'ge', hex: 'uN4' }, { id: 'gun', def: 'ge.AT37L', side: 'ge', heldBy: 'crew', tags: { ca: 0 } }], terrain });
    expect(check(at.engine, play(at.engine, at.state, { type: 'move.start', units: ['crew'], manhandle: 'gun' }), { type: 'move.manhandle', to: 'uN5' })).toBeNull();
  });

  it('along a road into a Woods-Road hex: the road rate (2 MF), no woods TEM, the road hexside -2; or its woods (4 MF, +1)', () => {
    const terrain = { uN4: { terrain: 'open', features: ['road:dirt'] }, uN5: { terrain: 'woods', features: ['road:dirt', 'woods-road'] } } as Record<string, HexTerrainSpec>;
    const pieces: PieceSpec[] = [{ id: 'crew', def: 'ge.228c', side: 'ge', hex: 'uN4' }, { id: 'gun', def: 'ge.AT37L', side: 'ge', heldBy: 'crew', tags: { ca: 0 } }];
    const road = bed({ pieces, terrain, roads: [['uN4', 'uN5']], dice: [1, 1] });
    let s = play(road.engine, road.state, { type: 'move.start', units: ['crew'], manhandle: 'gun' });
    const offered = road.engine.legalActions(s, 'ge').filter((a) => a.type === 'move.manhandle' && a['to'] === 'uN5');
    expect(offered.map((a) => `${!!a['woods']}/${!!a['lowAmmo']}`).sort()).toEqual(['false/false', 'false/true', 'true/false', 'true/true']);
    const r = act(road.engine, s, { type: 'move.manhandle', to: 'uN5' });
    const p = evs(r, 'sk2.gun.manhandle')[0]!;
    // +2 MF -2 road hexside; the woods TEM is NA via the road rate (B3.3; Q&A to B13.31 & C10.3).
    expect(p['drm']).toBe(0);
    expect(explainIds(p)).not.toContain('sk2.manhandle.tem');
    s = pass(road.engine, r.state);
    expect(moveState(road.engine.env(s))?.spent['crew']).toBe(2);
    const woods = bed({ pieces, terrain, roads: [['uN4', 'uN5']], dice: [1, 1] });
    const w = act(woods.engine, play(woods.engine, woods.state, { type: 'move.start', units: ['crew'], manhandle: 'gun' }), { type: 'move.manhandle', to: 'uN5', woods: true });
    // +4 MF +1 woods -2 road hexside.
    expect(evs(w, 'sk2.gun.manhandle')[0]!['drm']).toBe(3);
    // The Starter Kit pays the woods (SK4 6.5) and offers no woods or Low Ammo choice.
    const sk = bed({ pieces, terrain, roads: [['uN4', 'uN5']], modules: SK });
    const ss = play(sk.engine, sk.state, { type: 'move.start', units: ['crew'], manhandle: 'gun' });
    expect(sk.engine.legalActions(ss, 'ge').filter((a) => a.type === 'move.manhandle' && a['to'] === 'uN5')).toEqual([expect.not.objectContaining({ woods: true })]);
    expect(check(sk.engine, ss, { type: 'move.manhandle', to: 'uN5', woods: true })).toMatch(/woods/);
    expect(check(sk.engine, ss, { type: 'move.manhandle', to: 'uN5', lowAmmo: true })).toMatch(/Starter Kit/);
  });

  it('Mud: +3 into/from a mud hex, and the road hexside -2 is lost unless the road is paved (C10.3, E3.6)', () => {
    const pieces: PieceSpec[] = [{ id: 'crew', def: 'ge.228c', side: 'ge', hex: 'uN4' }, { id: 'gun', def: 'ge.AT37L', side: 'ge', heldBy: 'crew', tags: { ca: 0 } }];
    const dirt = { uN4: { terrain: 'open', features: ['road:dirt'] }, uN5: { terrain: 'open', features: ['road:dirt'] } } as Record<string, HexTerrainSpec>;
    const paved = { uN4: { terrain: 'open', features: ['road', 'road:paved'] }, uN5: { terrain: 'open', features: ['road', 'road:paved'] } } as Record<string, HexTerrainSpec>;
    const d = bed({ pieces, terrain: dirt, roads: [['uN4', 'uN5']], mud: true });
    const dirtDrm = drmOf(d.engine, d.state, ['crew']);
    expect(dirtDrm.value).toBe(5);
    expect(dirtDrm.trace.find((n) => n.id === 'asl.manhandle.mud')?.label).toMatch(/\+3/);
    const p = bed({ pieces, terrain: paved, roads: [['uN4', 'uN5']], mud: true });
    expect(drmOf(p.engine, p.state, ['crew']).value).toBe(0);
    const dry = bed({ pieces, terrain: dirt, roads: [['uN4', 'uN5']] });
    expect(drmOf(dry.engine, dry.state, ['crew']).value).toBe(0);
  });
});

describe('C10.3: a Low Ammo counter placed on the Gun before the DR', () => {
  const pieces: PieceSpec[] = [{ id: 'crew', def: 'ge.228c', side: 'ge', hex: 'uN4' }, { id: 'gun', def: 'ge.AT37L', side: 'ge', heldBy: 'crew', tags: { ca: 0 } }];

  it('placing it: -2 on this DR; the B# becomes the X# and the B# one less (D3.71); it may not be placed twice', () => {
    const { engine, state } = bed({ pieces, dice: [1, 1] });
    const s = play(engine, state, { type: 'move.start', units: ['crew'], manhandle: 'gun' });
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.manhandle' && a['to'] === 'uN5' && a['lowAmmo'])).toBe(true);
    const r = act(engine, s, { type: 'move.manhandle', to: 'uN5', lowAmmo: true });
    expect(evs(r, 'sk2.gun.manhandleLowAmmo')).toEqual([{ gun: 'gun', units: ['crew'] }]);
    const p = evs(r, 'sk2.gun.manhandle')[0]!;
    // +2 MF -2 Low Ammo.
    expect(p['drm']).toBe(0);
    expect((p['explain'] as { id: string; label?: string }[]).find((n) => n.id === 'asl.manhandle.lowAmmo')?.label).toMatch(/-2 Low Ammo/);
    const after = r.state;
    expect(after.pieces['gun']!.tags['lowAmmo']).toBe(true);
    const env = engine.env(after);
    expect(env.query('sw.breakdown', { sw: 'gun' }, 12)).toBe(11);
    expect(check(engine, pass(engine, after), { type: 'move.manhandle', to: 'uN6', lowAmmo: true })).toMatch(/already has a Low Ammo/);
  });

  it('across Player Turns: the Gun keeps Low Ammo and its -2; the pushers are TI only that Player Turn, then push again', () => {
    const { engine, state } = bed({ pieces, dice: [1, 1, ...Array(80).fill(2)] });
    let s = push(engine, state, ['crew'], 'uN5', { lowAmmo: true }).s;
    if (moveState(engine.env(s))) s = pass(engine, play(engine, s, { type: 'move.end' }));
    for (const id of ['crew', 'gun']) expect(s.pieces[id]!.tags['ti']).toBe(true);
    s = advanceTo(engine, s, 'MPh', 'ge', 2);
    for (const id of ['crew', 'gun']) expect(s.pieces[id]!.tags['ti']).toBeUndefined();
    expect(s.pieces['gun']!.tags['lowAmmo']).toBe(true);
    expect(engine.legalActions(play(engine, s, { type: 'move.start', units: ['crew'], manhandle: 'gun' }), 'ge').some((a) => a.type === 'move.manhandle' && a['lowAmmo'])).toBe(false);
    const again = push(engine, s, ['crew'], 'uN6');
    expect(explainIds(again.p)).toContain('asl.manhandle.lowAmmo');
    expect(again.p['outcome']).toBe('moved');
  });
});

describe('C10.31: hooked up after pushing only if another Manhandling DR could be attempted', () => {
  it('a crew that pushed into Open Ground with 2 MF left, every hex round it woods (4 MF to push into), could not push on', () => {
    const woods: Record<string, HexTerrainSpec> = {};
    for (const h of ['uN4', 'uM5', 'uM6', 'uN6', 'uO5', 'uO6']) woods[h] = { terrain: 'woods' };
    woods['uN5'] = { terrain: 'open' };
    const { engine, state } = bed({ pieces: [{ id: 'crew', def: 'ge.228c', side: 'ge', hex: 'uN4' }, { id: 'gun', def: 'ge.AT37L', side: 'ge', heldBy: 'crew', tags: { ca: 0 } }], terrain: woods, dice: [1, 1] });
    let s = push(engine, state, ['crew'], 'uN5').s;
    if (moveState(engine.env(s))) s = pass(engine, play(engine, s, { type: 'move.end' }));
    expect(s.pieces['gun']!.tags['pushOn']).toBe(false);
    const open = bed({ pieces: [{ id: 'crew', def: 'ge.228c', side: 'ge', hex: 'uN4' }, { id: 'gun', def: 'ge.AT37L', side: 'ge', heldBy: 'crew', tags: { ca: 0 } }], dice: [1, 1] });
    let t = push(open.engine, open.state, ['crew'], 'uN5').s;
    if (moveState(open.engine.env(t))) t = pass(open.engine, play(open.engine, t, { type: 'move.end' }));
    expect(t.pieces['gun']!.tags['pushOn']).toBe(true);
  });
});

describe('C10.111: five SMC equal a crew', () => {
  it('five SMC push a Gun one of them possesses; four may not', () => {
    const { engine, state } = bed({ pieces: five(), dice: [1, 1] });
    expect(check(engine, state, { type: 'move.start', units: ['l1', 'l2', 'l3', 'l4'], manhandle: 'gun' })).toMatch(/five SMC \(ASLRB C10\.3, C10\.111\)/);
    const { p, s } = push(engine, state, ['l1', 'l2', 'l3', 'l4', 'l5'], 'uN5');
    expect(p['outcome']).toBe('moved');
    let t = s;
    if (moveState(engine.env(t))) t = pass(engine, play(engine, t, { type: 'move.end' }));
    for (const id of ['l1', 'l2', 'l3', 'l4', 'l5', 'gun']) expect(t.pieces[id]!.tags['ti'], id).toBe(true);
    t = advanceTo(engine, t, 'MPh', 'ge', 2);
    for (const id of ['l1', 'l2', 'l3', 'l4', 'l5', 'gun']) expect(t.pieces[id]!.tags['ti'], id).toBeUndefined();
    expect(check(engine, t, { type: 'move.start', units: ['l1', 'l2', 'l3', 'l4', 'l5'], manhandle: 'gun' })).toBeNull();
  });

  it('the five-SMC push is offered: the SMC holding the Gun cannot start alone, the stack of five can (C10.111)', () => {
    const { engine, state } = bed({ pieces: five() });
    const starts = engine.legalActions(state, 'ge').filter((a) => a.type === 'move.start') as unknown as { units: string[]; manhandle?: string }[];
    const pushes = starts.filter((a) => a.manhandle === 'gun');
    expect(pushes.map((a) => [...a.units].sort())).toContainEqual(['l1', 'l2', 'l3', 'l4', 'l5']);
    for (const a of pushes) expect(a.units).toHaveLength(5);
    // The four who hold no Gun still start on their own and together.
    expect(starts.some((a) => !a.manhandle && a.units.length === 4 && !a.units.includes('l1'))).toBe(true);
    // Four SMC with the holder (a fifth missing) are offered no push.
    const four = bed({ pieces: five().filter((p) => p.id !== 'l5') });
    expect(four.engine.legalActions(four.state, 'ge').some((a) => a.type === 'move.start' && (a as unknown as { manhandle?: string }).manhandle)).toBe(false);
    // The refusal names every unit that may push: a squad too, for its inherent HS (C10.3 "a Good Order crew (as per 10.111)").
    expect(check(four.engine, four.state, { type: 'move.start', units: ['l1', 'l2', 'l3', 'l4'], manhandle: 'gun' })).toMatch(/a crew, a HS, or a squad with its inherent HS\) or by five SMC/);
  });

  it('(un)limbering: the four others are named; with six SMC each choice of four is offered; all five are TI after unlimbering and none fires that Player Turn', () => {
    const lim = (pieces: PieceSpec[]) => bed({ pieces: pieces.map((p) => (p.id === 'gun' ? { ...p, def: 'ge.INF75', tags: { ca: 0, limbered: true } } : p)), startPhase: 'PFPh' });
    const { engine, state } = lim([...five(), ...L('l6')]);
    const offers = engine.legalActions(state, 'ge').filter((a) => a.type === 'gun.unlimber');
    expect(offers).toHaveLength(5);
    expect(check(engine, state, { type: 'gun.unlimber', gun: 'gun' })).toMatch(/five SMC/);
    expect(check(engine, state, { type: 'gun.unlimber', gun: 'gun', smc: ['l2', 'l3', 'l4'] })).toMatch(/five SMC/);
    let s = play(engine, state, { type: 'gun.unlimber', gun: 'gun', smc: ['l2', 'l3', 'l4', 'l6'] });
    for (const id of ['l1', 'l2', 'l3', 'l4', 'l6', 'gun']) expect(s.pieces[id]!.tags['ti'], id).toBe(true);
    expect(s.pieces['l5']!.tags['ti']).toBeUndefined();
    expect(s.pieces['gun']!.tags['limbered']).toBeUndefined();
    s = advanceTo(engine, s, 'PFPh', 'ge', 2);
    for (const id of ['l1', 'l2', 'l3', 'l4', 'l6', 'gun']) {
      expect(s.pieces[id]!.tags['ti'], id).toBeUndefined();
      expect(s.pieces[id]!.tags['limberTurn'], id).toBeUndefined();
    }
    // A pinned SMC is no part of a crew.
    const pinned = lim([...five(), ...L('l6')]);
    const ps = play(pinned.engine, pinned.state, { type: 'test.tag', id: 'l2', tags: { pinned: true } });
    expect(check(pinned.engine, ps, { type: 'gun.unlimber', gun: 'gun', smc: ['l2', 'l3', 'l4', 'l5'] })).toMatch(/l2 must be unpinned/);
    expect(pinned.engine.legalActions(ps, 'ge').filter((a) => a.type === 'gun.unlimber')).toHaveLength(1);
  });

  it('hooking up: all five are targets of the expenditure and TI after it; unhooking: five SMC aboard take the Gun off', () => {
    const tr: PieceSpec = { id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uN4', tags: { vca: 0 } };
    const { engine, state } = bed({ pieces: [...five(), tr], enemyHex: 'uN7' });
    let s = pass(engine, play(engine, state, { type: 'vmove.begin', vehicle: 'tr' }));
    const hooks = engine.legalActions(s, 'ge').filter((a) => a.type === 'tow.hook');
    expect(hooks).toEqual([expect.objectContaining({ gun: 'gun', smc: ['l2', 'l3', 'l4', 'l5'] }), expect.objectContaining({ gun: 'gun', smc: ['l2', 'l3', 'l4', 'l5'], load: true })]);
    expect(check(engine, s, { type: 'tow.hook', vehicle: 'tr', gun: 'gun' })).toMatch(/five SMC/);
    const r = act(engine, s, { type: 'tow.hook', vehicle: 'tr', gun: 'gun', smc: ['l2', 'l3', 'l4', 'l5'], load: true });
    expect(moveState(engine.env(r.state))?.stopped).toEqual(expect.arrayContaining(['l1', 'l2', 'l3', 'l4', 'l5']));
    s = pass(engine, r.state);
    expect(s.pieces['gun']!.tags['inTow']).toBe(true);
    for (const id of ['l1', 'l2', 'l3', 'l4', 'l5']) {
      expect(s.pieces[id]!.loc, id).toEqual({ kind: 'aboard', by: 'tr' });
      expect(s.pieces[id]!.tags['ti'], id).toBe(true);
    }
    if (moveState(engine.env(s))) s = pass(engine, play(engine, s, { type: 'vmove.end' }));
    s = advanceTo(engine, s, 'MPh', 'ge', 2);
    for (const id of ['l1', 'l2', 'l3', 'l4', 'l5', 'gun', 'tr']) expect(s.pieces[id]!.tags['ti'], id).toBeUndefined();
    s = pass(engine, play(engine, s, { type: 'vmove.begin', vehicle: 'tr' }));
    const unhooks = engine.legalActions(s, 'ge').filter((a) => a.type === 'tow.unhook');
    expect(unhooks).toEqual([expect.objectContaining({ crew: 'l1', smc: ['l2', 'l3', 'l4', 'l5'] })]);
    s = pass(engine, play(engine, s, { type: 'tow.unhook', vehicle: 'tr', crew: 'l1', smc: ['l2', 'l3', 'l4', 'l5'] }));
    expect(s.pieces['gun']!.loc).toEqual({ kind: 'held', by: 'l1' });
    for (const id of ['l1', 'l2', 'l3', 'l4', 'l5']) {
      expect(s.pieces[id]!.loc, id).toMatchObject({ kind: 'hex', hex: 'uN4' });
      expect(s.pieces[id]!.tags['ti'], id).toBe(true);
    }
  });

  it('a hook-up fails if one of the five is pinned by the DEFENDER (D5.43)', () => {
    const tr: PieceSpec = { id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uN4', tags: { vca: 0 } };
    const { engine, state } = bed({ pieces: [...five(), tr], enemyHex: 'uN7' });
    let s = pass(engine, play(engine, state, { type: 'vmove.begin', vehicle: 'tr' }));
    s = play(engine, s, { type: 'tow.hook', vehicle: 'tr', gun: 'gun', smc: ['l2', 'l3', 'l4', 'l5'] });
    expect(engine.currentDecision(s)?.owner).toBe('ru');
    s = pass(engine, play(engine, s, { type: 'test.tag', id: 'l4', tags: { pinned: true }, side: 'ru' }));
    expect(s.pieces['gun']!.loc).toEqual({ kind: 'held', by: 'l1' });
    expect(s.pieces['tr']!.tags['ti']).toBeUndefined();
  });
});
