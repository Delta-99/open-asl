import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { CAV_HORSE, aslCoreModules, fortCounters, moveState, piecesModule, turnModule, type CounterDef, type FortPlacement, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Targets and movers that are neither plain Infantry nor plain vehicles: the mounted bicyclist as an Infantry target
 * (D15.85), an armored amphibian afloat under Small Arms fire (D16.4), Cavalry as an Opportunity Firer (A7.25) and the
 * foxhole entry cost of Cavalry and a motorcycle (B27.43).
 */

const fortModule: RuleModule = {
  id: 'test.sweepTargets',
  install(r) {
    r.action<Action & { fortSide: string; counters: FortPlacement[] }>({
      type: 'test.fortPlace',
      decisionKinds: ['phase', 'firstFire'],
      resolve(ctx, a) {
        const n = fortCounters(ctx).length;
        ctx.emit('asl.fort.placed', { side: a.fortSide, counters: a.counters.map((c, i) => ({ ...c, id: `${a.fortSide}.fort${n + i + 1}`, side: a.fortSide })) });
      },
    });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, fortModule];
const GE_RU = (first: string, date = 'June 1941', month = 6): Partial<ScenarioDef> => ({ date, month, firstSide: first, sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] });

type A = Record<string, unknown>;
const play = (engine: Engine, s0: GameState, ...as: A[]) => as.reduce((t, a) => act(engine, t, a as never).state, s0);
const why = (engine: Engine, s: GameState, a: A) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
const attacks = (events: GameEvent[]) => events.filter((e) => e.type === 'sk1.fire.attack').map((e) => e.payload as { fp: number; dr: number[]; finalDr?: number; explain: { id: string; value?: number }[] });
const results = (events: GameEvent[], unit: string) => events.filter((e) => e.type === 'sk1.fire.result' && (e.payload as { unit: string }).unit === unit).map((e) => (e.payload as { result: { kind: string } }).result);

describe('D15.85: a mounted bicyclist is an Infantry target', () => {
  const ROW = ['uC5', 'uD5', 'uE5'];
  const bike: CounterDef = { id: 'x.bicycle3', nationality: 'x', kind: 'sw', type: 'Bicycle', fp: 0, range: 0, pp: 1, bicycle: { size: 3 } } as unknown as CounterDef;
  const game = () =>
    makeEngine({
      board: 'u',
      scenario: GE_RU('ge'),
      modules: ASL,
      counters: { 'x.bicycle3': bike },
      startPhase: 'MPh',
      seed: 'bicyclist',
      terrain: { ...Object.fromEntries(ROW.map((h) => [h, { terrain: 'open', features: ['road'] }])), uD6: { terrain: 'open' }, uD7: { terrain: 'open' } },
      roadHexsides: [['uC5', 'uD5'], ['uD5', 'uE5']],
      pieces: [
        { id: 'sq', def: 'ge.467', side: 'ge', hex: 'uC5', tags: { bicycle: 'b3' } },
        { id: 'b3', def: 'x.bicycle3', side: 'ge', heldBy: 'sq' },
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uD7' },
      ],
    });

  it('Defensive First Fire at it in Open Ground takes FFMO, FFNAM and the bicyclist\'s -1; a PTC pins it and it stays mounted, never Bailing Out; next Player Turn it rides on', () => {
    const { engine, state } = game();
    let s = play(engine, state, { type: 'move.start', units: ['sq'] }, { type: 'move.step', to: 'uD5' });
    expect(engine.currentDecision(s)!.owner).toBe('ru');
    // 4 FP at two hexes; DR 9, -1 FFMO, -1 FFNAM, -1 bicyclist: 6, a PTC on the 4 column. The PTC DR 12 fails.
    engine.forceDice(4, 5, 6, 6);
    const r = act(engine, s, { type: 'defFire', decl: { units: ['r1'], sw: [], target: 'uD5' } } as never);
    const a = attacks(r.events)[0]!;
    expect(a.explain.map((x) => x.id).sort()).toEqual(['sk1.drm.ffmo', 'sk1.drm.ffnam']);
    const res = r.events.find((e) => e.type === 'sk1.fire.result' && (e.payload as { unit: string }).unit === 'sq')!.payload as { finalDr: number; explain: { id: string }[] };
    expect(res.explain.map((x) => x.id)).toEqual(['asl.bicycles.targetDrm']);
    expect(res.finalDr).toBe(6);
    s = r.state;
    expect(results(r.events, 'sq')).toEqual([expect.objectContaining({ kind: 'PTC' })]);
    expect(s.pieces['sq']!.tags['pinned']).toBe(true);
    expect(s.pieces['sq']!.tags['bicycle']).toBe('b3');
    expect(r.events.some((e) => e.type.includes('bailOut'))).toBe(false);
    for (let i = 0; i < 6 && moveState(engine.env(s)); i++) s = play(engine, s, engine.currentDecision(s)!.owner === 'ru' ? { type: 'defPass' } : { type: 'move.end' });
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.pieces['sq']!.tags['pinned']).toBeUndefined();
    expect(s.pieces['sq']!.tags['bicycle']).toBe('b3');
    expect(why(engine, s, { type: 'move.start', units: ['sq'] })).toBeNull();
  });
});

describe('D16.4: an armored amphibian afloat keeps its armor against Small Arms', () => {
  const LVT4 = {
    id: 'am.LVT4', nationality: 'am', name: 'LVT4', kind: 'vehicle', tracked: true, pp: 39, mp: 12, redMp: true, groundPressure: 'low',
    af: { hull: { front: 1, side: 0, rear: 0 }, turret: { front: 1, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'large', mg: {}, cs: 7,
    waterMp: 3, amphibious: 'amphibian', openTopped: true, rampPassengers: true, riders: 'smcOnly', ceDrm: 2, crewMorale: 7, cvp: 0,
  } as unknown as CounterDef;
  const DUKW = { id: 'am.DUKW', nationality: 'am', name: 'DUKW', kind: 'vehicle', tracked: false, movementType: 'truck', unarmored: true, pp: 29, mp: 27, groundPressure: 'normal', af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'large', mg: {}, cs: 7, csPassengersOnly: true, waterMp: 3, amphibious: 'amphibian', ceDrm: 2, crewMorale: 7, cvp: 0 } as unknown as CounterDef;
  const GROUND: Record<string, HexTerrainSpec> = { yM4: { terrain: 'pond', elevation: -1 }, yN4: { terrain: 'pond', elevation: -1 }, yL4: { terrain: 'open' }, yL3: { terrain: 'open' } };
  const game = (def: string) =>
    makeEngine({
      board: 'y',
      scenario: { date: 'March 1945', firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'am', name: 'American', nationality: 'am', elr: 3 }] },
      modules: ASL,
      counters: { 'am.LVT4': LVT4, 'am.DUKW': DUKW },
      startPhase: 'PFPh',
      terrain: GROUND,
      pieces: [
        { id: 'v', def, side: 'am', hex: 'yM4', tags: { vca: 1, motion: true } },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yL3' },
        { id: 'g2', def: 'ge.467', side: 'ge', hex: 'yL3' },
      ],
    });
  const fire = (def: string) => {
    const { engine, state } = game(def);
    engine.forceDice(1, 1, 6, 6, 6, 6);
    return act(engine, state, { type: 'fire', decl: { units: ['g1', 'g2'], sw: [], target: 'yM4' } } as never);
  };

  it('two 4-6-7s at Point Blank: the LVT4 in the pond takes no IFT attack (no vehicle line); the DUKW beside the same bank does', () => {
    const lvt = fire('am.LVT4');
    expect(lvt.events.some((e) => e.type === 'asl.truck.vehicleLine')).toBe(false);
    expect(lvt.state.pieces['v']!.tags['wreck']).toBeUndefined();
    expect(lvt.state.pieces['v']!.loc).toMatchObject({ kind: 'hex', hex: 'yM4' });
    const dukw = fire('am.DUKW');
    expect(dukw.events.some((e) => e.type === 'asl.truck.vehicleLine')).toBe(true);
  });
});

describe('A7.25: Cavalry may be designated an Opportunity Firer', () => {
  const COUNTERS: Record<string, CounterDef> = { 'x.horse3': { id: 'x.horse3', nationality: 'x', kind: 'horse', size: 3, mf: 12 } as CounterDef };
  const game = () =>
    makeEngine({
      board: 'u',
      scenario: GE_RU('ru', 'August 1941', 8),
      modules: ASL,
      counters: COUNTERS,
      startPhase: 'PFPh',
      seed: 'cavOpp',
      terrain: Object.fromEntries(['uQ5', 'uQ6', 'uQ7', 'uQ8'].map((h) => [h, { terrain: 'open' }])),
      pieces: [
        { id: 'h', def: 'x.horse3', side: 'ru', hex: 'uQ8' },
        { id: 's', def: 'ru.447', side: 'ru', hex: 'uQ8', tags: { [CAV_HORSE]: 'h' } },
        { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' },
      ],
    });

  it('the mounted 4-4-7 is offered the designation; it may not move in the MPh; in the AFPh it fires halved once (Mounted Fire), not again as Advancing Fire', () => {
    const { engine, state } = game();
    const offered = engine.legalActions(state, 'ru').filter((a) => a.type === 'fire.opportunity').map((a) => (a as unknown as { units: string[] }).units);
    expect(offered).toContainEqual(['s']);
    let s = play(engine, state, { type: 'fire.opportunity', units: ['s'] });
    expect(s.pieces['s']!.tags['fire']).toBe('opp');
    s = playTo(engine, s, 'ru', 'MPh');
    expect(why(engine, s, { type: 'move.start', units: ['s'] })).toBeTruthy();
    s = playTo(engine, s, 'ru', 'AFPh');
    engine.forceDice(6, 6);
    const r = act(engine, s, { type: 'fire', decl: { units: ['s'], sw: [], target: 'uQ5' } } as never);
    expect(attacks(r.events)[0]!.fp).toBe(2);
    s = playTo(engine, r.state, 'ru', 'PFPh');
    expect(s.pieces['s']!.tags['fire']).toBeUndefined();
    expect(why(engine, s, { type: 'fire', decl: { units: ['s'], sw: [], target: 'uQ5' } })).toBeNull();
  });
});

describe('B27.43: foxholes slow Cavalry and a motorcycle (Terrain Chart row 27)', () => {
  const COUNTERS: Record<string, CounterDef> = {
    'x.horse3': { id: 'x.horse3', nationality: 'x', kind: 'horse', size: 3, mf: 12 } as CounterDef,
    'x.cycle1': {
      id: 'x.cycle1', nationality: 'x', name: 'Cycle', kind: 'vehicle', vehicleClass: 'MC', tracked: false, unarmored: true, mp: 28, groundPressure: 'normal',
      af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'normal', mg: {},
      motorcycle: { size: 1, sidecar: false, m: 10, targetDrm: -1 }, ceDrm: 2, crewMorale: 7, cvp: 0, movementType: 'motorcycle',
    } as unknown as CounterDef,
  };
  const fox = (hex: string): FortPlacement => ({ kind: 'foxhole', hex, hidden: false, capacity: 1 });
  const game = (pieces: PieceSpec[]) =>
    makeEngine({
      board: 'u',
      scenario: GE_RU('ru', 'August 1941', 8),
      modules: ASL,
      counters: COUNTERS,
      startPhase: 'MPh',
      seed: 'foxCav',
      terrain: Object.fromEntries(['uQ4', 'uQ5', 'uQ6', 'uQ7'].map((h) => [h, { terrain: 'open' }])),
      pieces: [...pieces, { id: 'far', def: 'ge.467', side: 'ge', hex: 'uA1' }],
    });

  it('a motorcycle pays 2 + COT MP for a foxhole hex (the Motorcycle column of row 27)', () => {
    const { engine, state } = game([{ id: 'mc', def: 'x.cycle1', side: 'ru', hex: 'uQ6', tags: { vca: 3 } }]);
    const s = play(engine, state, { type: 'test.fortPlace', fortSide: 'ge', counters: [fox('uQ5')] });
    expect(engine.env(s).query('vehicle.extraMp', { vehicle: 'mc', hex: 'uQ5' }, 0)).toBe(2);
    expect(engine.env(state).query('vehicle.extraMp', { vehicle: 'mc', hex: 'uQ5' }, 0)).toBe(0);
  });
});
