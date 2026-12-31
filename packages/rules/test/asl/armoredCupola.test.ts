import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { applyVehicleEffect } from '../../src/sk3/vehicleStatus';
import { hullDownToLoc } from '../../src/asl/hullDown';
import { CUPOLA_NO_DIG_IN, CUPOLA_NO_HULL, DIG_IN_MODULE, alVehicleIllegal, boardIllegal, reenterIllegal, fireLanes, vehicleMgDefs, armoredCupolaDef, armoredCupolaDefId, aslCoreModules, cupolaPlacementIllegal, isArmoredCupola, piecesModule, playerTurnLeftovers, turnModule, type CounterDef, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { digInModule } from '../../src/sk3/digIn';
import { COUNTERS, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Armored Cupolas (ASLRB D9.5-D9.53): a German cupola with a PzKpfw IVF2 turret (75L, CMG 5), AF 8 all round, manned by an
 * Infantry crew (Morale 8), in the Open Ground of uK5 on board u; a T-34 in uK9, a woods hex uM4 and a building uK2.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const PARAMS = { side: 'ge', count: 1, turretOf: 'ge.pzivf2', af: { front: 8, side: 8, rear: 8 }, crew: 'ge.228c' };
const DEF = armoredCupolaDef(PARAMS, COUNTERS as Record<string, CounterDef>)!;
const TERRAIN: Record<string, HexTerrainSpec> = { uM4: { terrain: 'woods' }, uK2: { terrain: 'building-stone', buildingId: 'b1', building: { upper: 0 } } };
const SCENARIO = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] } as unknown as Partial<ScenarioDef>;
/** The cupola and its CMG piece's def, as the content registers them (`fullAslCounters`). */
const CUPOLA_COUNTERS: Record<string, CounterDef> = { [DEF.id]: DEF, ...Object.fromEntries(vehicleMgDefs(DEF).map((m) => [m.id, m])) };
const CUPOLA: PieceSpec = { id: 'c', def: DEF.id, side: 'ge', hex: 'uK5', tags: { vca: 0, ca: 0, dugIn: true } };
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
/** A test action that knocks the cupola out (a KO's wreck, as `sk3/vehicleStatus.ts` applies it). */
const KO: RuleModule = {
  id: 'test.cupolaKo',
  install(r) {
    r.action<Action & { type: 'test.ko'; vehicle: string }>({ type: 'test.ko', decisionKinds: ['phase'], resolve: (ctx, a) => applyVehicleEffect(ctx, a.vehicle, 'wreck', 'test KO') });
  },
};
const bed = (pieces: PieceSpec[] = [CUPOLA, { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'uK9', tags: { vca: 3, ca: 3 } }]) =>
  makeEngine({ board: 'u', terrain: TERRAIN, scenario: SCENARIO, modules: ASL, extra: [KO], startPhase: 'MPh', pieces, counters: CUPOLA_COUNTERS });

describe('D9.5: the Armored Cupola def a SSR builds', () => {
  it('has the turret\'s MA and CMG, one AF all round, a small Target Size, no MP, CS# or CE, and its Infantry crew\'s Morale', () => {
    expect(DEF.id).toBe(armoredCupolaDefId(PARAMS));
    expect(DEF).toMatchObject({ kind: 'vehicle', mp: 0, targetSize: 'small', turret: 'T', crewMorale: 8, ceDrm: 0, af: { hull: { front: 8, side: 8, rear: 8 }, turret: { front: 8, side: 8, rear: 8 } }, armoredCupola: { crew: 'ge.228c' } });
    expect(DEF.ma).toMatchObject({ caliber: 75, barrel: 'L' });
    expect(DEF.mg).toEqual({ cmg: 5 });
    expect(DEF.cs).toBeUndefined();
    expect(armoredCupolaDef({ ...PARAMS, turretOf: 'ru.T34M43', crew: 'nope' }, COUNTERS as Record<string, CounterDef>)).toBeNull();
  });
});

describe('D9.5-D9.53: the cupola in play', () => {
  it('never moves or goes CE, is not HD, and hinders and shelters as an AFV (unlike a Dug-In AFV)', () => {
    const { engine, state } = bed();
    const env = engine.env(state);
    expect(isArmoredCupola(env, state.pieces['c'])).toBe(true);
    expect(env.query('vehicle.cannotStart', { vehicle: 'c' }, null)).toMatch(/D9\.5|Dug-In/i);
    expect(env.query('vehicle.cannotCe', { vehicle: 'c' }, null)).toMatch(/D9\.51/);
    expect(hullDownToLoc(env, 'c', 'uK9')).toBeNull();
    expect(env.query('vehicle.givesCover', { vehicle: 'c' }, true)).toBe(true);
    expect(env.query('vehicle.hindersLos', { vehicle: 'c', los: { from: 'uK9', to: 'uK1' } as never }, true)).toBe(true);
  });

  it('a side\'s dig-in rule never digs it in: it is never HD (D9.53), and it has no hull to face (D9.52)', () => {
    const ssr = [{ module: DIG_IN_MODULE, rule: 'SSR 4', params: { side: 'ge', thDrm: 1, rule: 'SSR 4' } }];
    const { engine, state } = makeEngine({ board: 'u', terrain: TERRAIN, scenario: { ...SCENARIO, ssr } as never, modules: [...ASL, digInModule], startPhase: 'MPh', pieces: [CUPOLA, { id: 'p', def: 'ge.pzivf2', side: 'ge', hex: 'uK7', tags: { vca: 0, ca: 0 } }], counters: { [DEF.id]: DEF } });
    const env = engine.env(state);
    expect(env.query('vehicle.digIn', { vehicle: 'c', hex: 'uK5' }, 'none')).toBe(CUPOLA_NO_DIG_IN);
    // A tank of the same side may still dig in by the rule.
    expect(env.query('vehicle.digIn', { vehicle: 'p', hex: 'uK7' }, 'none')).toBeNull();
    expect(CUPOLA_NO_HULL).toMatch(/D9\.52/);
  });

  it('is placed only where a pillbox could be (D9.52)', () => {
    const { engine, state } = bed();
    const env = engine.env(state);
    expect(cupolaPlacementIllegal(env, 'uK5')).toBeNull();
    expect(cupolaPlacementIllegal(env, 'uM4')).toBeNull();
    expect(cupolaPlacementIllegal(env, 'uK2')).toMatch(/D9\.52/);
    expect(env.query('setup.hexIllegal', { side: 'ge', unit: 'c', hex: 'uK2' }, null)).toMatch(/D9\.52/);
  });

  it('wrecked, it leaves no wreck (D9.52): removed, its CVP counted; play goes on into the next Player Turn', () => {
    const { engine, state } = bed();
    const r = act(engine, state, { type: 'test.ko', vehicle: 'c' });
    expect(r.events.some((e) => e.type === 'asl.cupola.removed')).toBe(true);
    expect(r.events.some((e) => e.type === 'sk1.casualty' && (e.payload as { unit: string }).unit === 'c')).toBe(true);
    expect(r.state.pieces['c']!.loc.kind).toBe('eliminated');
    // Its MA and CMG go with it: nothing is left in its hex as a SW.
    for (const p of Object.values(state.pieces).filter((q) => q.loc.kind === 'held' && q.loc.by === 'c')) expect(r.state.pieces[p.id]!.loc.kind).toBe('eliminated');
    const s = playTo(engine, r.state, 'ge', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
  });

  it('stays put and BU into the next Player Turn', () => {
    const { engine, state } = bed();
    const s = playTo(engine, state, 'ge', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(s.pieces['c']!.loc).toMatchObject({ kind: 'hex', hex: 'uK5' });
    expect(s.pieces['c']!.tags['ce']).toBeUndefined();
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'c')).toBe(false);
  });
});

describe('D9.51: the cupola\'s MG fires (and lays a Fire Lane, Q&A A9.22 & D9.5)', () => {
  const fireBed = (phase: string, ca = 3) =>
    makeEngine({ board: 'u', terrain: TERRAIN, scenario: SCENARIO, modules: ASL, startPhase: phase, counters: CUPOLA_COUNTERS, pieces: [{ ...CUPOLA, tags: { ...CUPOLA.tags, ca } }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK8' }] });
  it('it has its CMG piece and fires it in its PFPh', () => {
    const { engine, state } = fireBed('PFPh');
    expect(state.pieces['c.cmg']).toMatchObject({ loc: { kind: 'held', by: 'c' } });
    const decl = { units: [], sw: ['c.cmg'], target: 'uK8' };
    const d = engine.currentDecision(state)!;
    expect(engine.validate(state, { type: 'fire', decl, side: d.owner, decisionId: d.id } as never)).toBeNull();
    const r = act(engine, state, { type: 'fire', decl });
    expect(r.events.some((e) => e.type === 'sk1.fire.resolved' || e.type === 'dice.rolled')).toBe(true);
  });
  it('its CMG lays a Fire Lane with Defensive First Fire at a moving unit; the lane attacks the next stack; the MPh end removes it and the CMG fires again next Player Turn', () => {
    const RU_FIRST = { ...SCENARIO, firstSide: 'ru' } as unknown as Partial<ScenarioDef>;
    const { engine, state } = makeEngine({ board: 'u', terrain: TERRAIN, scenario: RU_FIRST, modules: ASL, startPhase: 'MPh', counters: CUPOLA_COUNTERS, dice: [6, 5, 5, 6, 6, 5], pieces: [{ ...CUPOLA, tags: { ...CUPOLA.tags, ca: 3 } }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uK9' }, { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uL9' }] });
    let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uK8' }).state;
    expect(engine.currentDecision(s)?.kind).toBe('firstFire');
    const offered = engine.env(s).query('fire.laneOptions', { decl: { units: [], sw: ['c.cmg'], target: 'uK8' }, mode: 'first', side: 'ge' } as never, [] as never);
    expect(offered).toEqual([expect.objectContaining({ fireLane: ['c.cmg'] })]);
    s = act(engine, s, { type: 'defFire', decl: { units: [], sw: ['c.cmg'], target: 'uK8', fireLane: ['c.cmg'] } }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'fireLane', owner: 'ge' });
    s = act(engine, s, { type: 'fireLane.place', mg: 'c.cmg', grain: 'hex', to: 'uK10' }).state;
    expect(fireLanes(engine.env(s))[0]).toMatchObject({ mg: 'c.cmg', end: 'uK10' });
    const pass = (x: GameState) => {
      let y = x;
      while (engine.currentDecision(y)?.kind === 'firstFire') y = act(engine, y, { type: 'defPass' }).state;
      return y;
    };
    s = act(engine, pass(s), { type: 'move.end' }).state;
    s = act(engine, pass(s), { type: 'move.start', units: ['r2'] }).state;
    const step = act(engine, s, { type: 'move.step', to: 'uK9' });
    expect(step.events.some((e) => e.type === 'sk1.fire.attack' && JSON.stringify(e.payload).includes('Fire Lane A'))).toBe(true);
    s = act(engine, pass(step.state), { type: 'move.end' }).state;
    s = act(engine, pass(s), { type: 'endPhase' }).state;
    expect(fireLanes(engine.env(s))).toEqual([]);
    const next = playTo(engine, s, 'ge', 'PFPh');
    expect(playerTurnLeftovers(next)).toEqual([]);
    // Next Player Turn the CMG is free to fire again: no First Fire marker, no lane holding it.
    expect(next.pieces['c.cmg']!.tags['fire']).toBeUndefined();
    const target = Object.values(next.pieces).find((p) => p.side === 'ru' && p.loc.kind === 'hex' && p.defId === 'ru.447' && (p.loc as { hex: string }).hex.startsWith('uK'))!;
    expect(check(engine, next, { type: 'fire', decl: { units: [], sw: ['c.cmg'], target: (target.loc as { hex: string }).hex } })).toBeNull();
  });

  it('a Dug-In tank\'s MG lays no Fire Lane (Q&A A9.22 & D9.5): only the cupola\'s does', () => {
    const RU_FIRST = { ...SCENARIO, firstSide: 'ru' } as unknown as Partial<ScenarioDef>;
    const { engine, state } = makeEngine({ board: 'u', terrain: TERRAIN, scenario: RU_FIRST, modules: ASL, startPhase: 'MPh', counters: CUPOLA_COUNTERS, pieces: [{ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uK5', tags: { vca: 3, ca: 3, dugIn: true } }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uK9' }] });
    let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uK8' }).state;
    expect(check(engine, s, { type: 'defFire', decl: { units: [], sw: ['pz.cmg'], target: 'uK8', fireLane: ['pz.cmg'] } })).toMatch(/only a SW MG/);
  });
});

describe('D9.51: an Armored Cupola "can hold no other unit—even a SMC—and therefore is not subject to any leadership DRM"', () => {
  it('no Armor Leader may be assigned to it', () => {
    const { engine, state } = bed([CUPOLA, { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uK7', tags: { vca: 0, ca: 0 } }]);
    const env = engine.env(state);
    expect(alVehicleIllegal(env, 'ge', 'c')).toMatch(/D9\.51/);
    expect(alVehicleIllegal(env, 'ge', 'pz')).toBeNull();
  });

  it('no Infantry boards it as Passengers and none enters it as a new crew', () => {
    const { engine, state } = bed([CUPOLA, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5' }]);
    const s = act(engine, state, { type: 'move.start', units: ['g'] }).state;
    expect(boardIllegal(engine.env(s), 'c')).toMatch(/D9\.51/);
    const left = bed([{ ...CUPOLA, tags: { ...CUPOLA.tags, abandoned: true } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5' }]);
    expect(reenterIllegal(left.engine.env(left.state), 'g', 'c')).toMatch(/D9\.51/);
  });
});
