import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, passengersOf, piecesModule, turnModule, unarmoredTk, vehicleLineKill, type CounterDef, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Attacks on a truck and its Passengers (ASLRB A7.308 and its EX, A7.309, D6.7, D6.9, D.8B): the ★ Vehicle line with the
 * same DR as Personnel, the General Collateral Attack on the Passengers, a burning wreck's Passengers eliminated, and the
 * Survival DR of each Passenger of an eliminated truck. The fixture IFT's 8 column reads 7 as a 1MC, 6 as a 2MC, 3 as a KIA.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const RU_GE: Partial<ScenarioDef> = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const COUNTERS: Record<string, CounterDef> = {
  'ge.opel': { id: 'ge.opel', nationality: 'ge', name: 'Opel 6700', kind: 'vehicle', tracked: false, movementType: 'truck', mp: 28, groundPressure: 'normal', unarmored: true, af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'normal', mg: {}, cs: 8, csPassengersOnly: true, ceDrm: 0, crewMorale: 7, cvp: 0, pp: 21, tow: 7 } as CounterDef,
};

/** A test-only DRM on every attack, to push a Final DR past the Kill Number. */
const plus = (n: number): RuleModule => ({ id: 'test.plus', ref: 'test', summary: 'test DRM', install: (r) => r.contribute({ id: 'test.plus', query: 'fire.drm', apply: (v) => v + n }) });
const setup = (extra: PieceSpec[] = [], drm = 0, at: string = 'open') => {
  const { engine, state } = makeEngine({
    ...(drm ? { extra: [plus(drm)] } : {}),
    board: 'u',
    scenario: RU_GE,
    modules: ASL,
    counters: COUNTERS,
    startPhase: 'PFPh',
    terrain: { uQ5: { terrain: at }, uQ6: { terrain: 'open' }, uQ7: { terrain: 'open' } },
    pieces: [
      { id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 0 } },
      { id: 'h', def: 'ge.247', side: 'ge', hex: 'uQ5' },
      { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uQ7' },
      { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uQ7' },
      ...extra,
    ],
  });
  const s: GameState = { ...state, pieces: { ...state.pieces, h: { ...state.pieces['h']!, loc: { kind: 'aboard', by: 'tr' } } } };
  return { engine, s };
};
const fire8 = (engine: Engine, s: GameState, dice: number[]) => {
  engine.forceDice(...dice);
  return act(engine, s, { type: 'fire', decl: { units: ['r1', 'r2'], sw: [], target: 'uQ5' } });
};
const resultsOf = (events: { type: string; payload: unknown }[], unit: string) =>
  events.filter((e) => e.type === 'sk1.fire.result' && (e.payload as { unit: string }).unit === unit).map((e) => (e.payload as { result: { kind: string; n?: number } }).result);

describe('A7.308: the ★ Vehicle line', () => {
  it('Kill Numbers by column', () => {
    expect([1, 2, 4, 6, 8, 12, 16, 20, 24, 30, 36].map(vehicleLineKill)).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  });

  it('A7.308 EX: a Final DR of 7 on the 8 column immobilizes the truck; its HS Passenger takes a 1MC', () => {
    const { engine, s } = setup();
    // The HS passes its 1MC on 2,2; the unarmed truck's Driver takes no Immobilization TC (ASLRB D5.1).
    const r = fire8(engine, s, [3, 4, 2, 2]);
    const t = r.state;
    expect(t.pieces['tr']!.tags['immob']).toBe(true);
    expect(t.pieces['tr']!.tags['abandoned']).toBeUndefined();
    expect(r.events.some((e) => e.type === 'asl.vehicle.immobilizationTc')).toBe(false);
    expect(t.pieces['h']!.loc).toEqual({ kind: 'aboard', by: 'tr' });
    expect(resultsOf(r.events, 'h')).toEqual([{ kind: 'MC', n: 1 }]);
  });

  it('A7.308 EX: a Final DR of 3 makes it a burning wreck and eliminates the HS Passenger', () => {
    const { engine, s } = setup();
    const t = fire8(engine, s, [1, 2]).state;
    expect(t.pieces['tr']!.tags['wreck']).toBe(true);
    expect(t.pieces['tr']!.tags['burning']).toBe(true);
    expect(t.pieces['h']!.loc.kind).toBe('eliminated');
  });

  it('A7.308 EX, D6.9: a Final DR of 6 eliminates the truck; the HS makes a Survival DR and, surviving, is beneath the wreck', () => {
    const { engine, s } = setup();
    engine.forceDice(2, 4, 2, 2);
    const t = act(engine, s, { type: 'fire', decl: { units: ['r1', 'r2'], sw: [], target: 'uQ5' } }).state;
    expect(t.pieces['tr']!.tags['wreck']).toBe(true);
    expect(t.pieces['tr']!.tags['burning']).toBeUndefined();
    expect(t.pieces['h']!.loc).toEqual({ kind: 'hex', hex: 'uQ5' });
    expect(t.pieces['h']!.tags['bailedOut']).toBeDefined();
    expect(passengersOf(engine.env(t), 'tr')).toEqual([]);
  });

  it('D6.9: a failed Survival DR eliminates the Passenger', () => {
    const { engine, s } = setup();
    engine.forceDice(2, 4, 6, 5);
    const t = act(engine, s, { type: 'fire', decl: { units: ['r1', 'r2'], sw: [], target: 'uQ5' } }).state;
    expect(t.pieces['h']!.loc.kind).toBe('eliminated');
  });

  it('A7.308 EX, D6.7: in a shellhole hex the truck and its HS Passenger take no shellhole TEM; the squad beside them does', () => {
    // The shellhole's +1 applies only to Infantry (A7.308 EX, B2.3): the Final DR 7 immobilizes the truck and is the HS
    // Passenger's 1MC (General Collateral, D.8B); the squad in the shellhole takes the attack at 8, a NMC.
    const { engine, s } = setup([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' }], 0, 'shellholes');
    const r = fire8(engine, s, [3, 4, 2, 2, 2, 2]);
    expect(r.state.pieces['tr']!.tags['immob']).toBe(true);
    expect(resultsOf(r.events, 'h')).toEqual([{ kind: 'MC', n: 1 }]);
    expect(resultsOf(r.events, 'g')).toEqual([{ kind: 'NMC' }]);
  });

  it('A7.308: Infantry beneath the truck take the attack on its own DR; the truck is no TEM to them', () => {
    const { engine, s } = setup([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' }]);
    const r = fire8(engine, s, [3, 4]);
    expect(resultsOf(r.events, 'g')).toEqual([{ kind: 'MC', n: 1 }]);
  });

  it('A7.309: an Original 2 whose Final DR misses makes a subsequent dr: 1 burns it, 4-6 do nothing', () => {
    for (const [dr, burning, wreck] of [[1, true, true], [2, false, true], [4, false, false]] as const) {
      // The 8-1 leader directs (-1), so the attack cannot cower; +7 more makes the Final DR 8, past Kill 7.
      const { engine, s } = setup([{ id: 'l', def: 'ru.L81', side: 'ru', hex: 'uQ7' }], 7);
      engine.forceDice(1, 1, dr);
      const t = act(engine, s, { type: 'fire', decl: { units: ['r1', 'r2'], sw: [], target: 'uQ5', directors: ['l'] } }).state;
      expect(t.pieces['tr']!.tags['wreck'] === true).toBe(wreck);
      expect(t.pieces['tr']!.tags['burning'] === true).toBe(burning);
    }
  });
});

describe('A7.308 EXC: no more vehicles affected by one DR than the column\'s highest KIA#', () => {
  it('three trucks under one 8 FP attack (highest KIA# 2 on this IFT): Random Selection picks the two it reaches', () => {
    const { engine, s } = setup([
      { id: 'tr2', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 0 } },
      { id: 'tr3', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 0 } },
    ]);
    // The IFT DR (3: a burning wreck), then the Random Selection drs: tr 6, tr2 1, tr3 1; then tr2 5, tr3 2.
    engine.forceDice(1, 2, 6, 1, 1, 5, 2);
    const t = act(engine, s, { type: 'fire', decl: { units: ['r1', 'r2'], sw: [], target: 'uQ5' } }).state;
    expect(t.pieces['tr']!.tags['burning']).toBe(true);
    expect(t.pieces['tr2']!.tags['burning']).toBe(true);
    expect(t.pieces['tr3']!.tags['wreck']).toBeUndefined();
    expect(t.pieces['tr3']!.tags['immob']).toBeUndefined();
    // The HS aboard the burning truck dies with it.
    expect(t.pieces['h']!.loc.kind).toBe('eliminated');
  });

  it('two trucks: both are affected, no Random Selection', () => {
    const { engine, s } = setup([{ id: 'tr2', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 0 } }]);
    engine.forceDice(3, 4);
    const r = act(engine, s, { type: 'fire', decl: { units: ['r1', 'r2'], sw: [], target: 'uQ5' } });
    expect(r.state.pieces['tr']!.tags['immob']).toBe(true);
    expect(r.state.pieces['tr2']!.tags['immob']).toBe(true);
  });
});

describe('C1.55: a HE hit on the Area Target Type attacks a truck on the ★ Vehicle line', () => {
  it('the Gun\'s hit takes the ★ Vehicle line with the IFT DR, none of the AFV\'s Area Target Type DRM', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: { ...RU_GE, firstSide: 'ge' },
      modules: ASL,
      counters: COUNTERS,
      startPhase: 'PFPh',
      terrain: { uQ5: { terrain: 'open' } },
      pieces: [
        { id: 'tr', def: 'ge.opel', side: 'ru', hex: 'uQ5', tags: { vca: 0 } },
        { id: 'gc', def: 'ge.228c', side: 'ge', hex: 'uQ8' },
        { id: 'gg', def: 'ge.AT75L', side: 'ge', heldBy: 'gc', tags: { ca: 0 } },
        { id: 'r9', def: 'ru.447', side: 'ru', hex: 'uA1' },
      ],
    });
    const shot = { weapon: 'gg', target: 'uQ5', targetType: 'ATT' };
    const s = [0, 1, 2, 3, 4, 5].map((ca) => ({ ...state, pieces: { ...state.pieces, gg: { ...state.pieces['gg']!, tags: { ...state.pieces['gg']!.tags, ca } } } })).find((x) => !engine.validate(x, { type: 'fire.ordnance', shot, side: 'ge', decisionId: engine.currentDecision(x)!.id } as never))!;
    // To Hit 1+1; the IFT DR 4+4 on the 75mm HE's Area Target Type column.
    engine.forceDice(1, 1, 4, 4, ...Array(10).fill(6));
    const r = act(engine, s, { type: 'fire.ordnance', shot });
    const line = r.events.find((e) => e.type === 'asl.truck.vehicleLine')?.payload as { dr: number; kill: number } | undefined;
    expect(line?.dr).toBe(8);
    expect(r.events.some((e) => e.type === 'sk3.areaHit')).toBe(false);
  });
});

describe('D6.71: the Unarmored line of the To Kill Tables', () => {
  it('AP by caliber, HEAT 11, HE by size; an IFE/MG-15mm hit goes to the ★ Vehicle line', () => {
    expect(unarmoredTk({ type: 'AT', caliber: 37 } as never, 'AP')).toBe(8);
    expect(unarmoredTk({ type: 'AT', caliber: 75 } as never, 'AP')).toBe(9);
    expect(unarmoredTk({ type: 'AT', caliber: 88 } as never, 'APCR')).toBe(10);
    expect(unarmoredTk({ type: 'ART', caliber: 105 } as never, 'AP')).toBe(11);
    expect(unarmoredTk({ type: 'AT', caliber: 28 } as never, 'AP')).toBe(7);
    expect(unarmoredTk({ type: 'AT', caliber: 20 } as never, 'AP')).toBe(7);
    expect(unarmoredTk({ type: 'MG', caliber: 12.7 } as never, 'AP')).toBeNull();
    expect(unarmoredTk({ type: 'AT', caliber: 75 } as never, 'HEAT')).toBe(11);
    expect(unarmoredTk({ type: 'ART', caliber: 75 } as never, 'HE')).toBe(12);
    expect(unarmoredTk({ type: 'ART', caliber: 20 } as never, 'HE')).toBe(6);
    expect(unarmoredTk({ type: 'ART', caliber: 150 } as never, 'HE')).toBe(20);
  });
});

describe('D5.3: CE is an AFV\'s', () => {
  it('a truck is never offered Crew Exposed, and the engine refuses it with the reason', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: { ...RU_GE, firstSide: 'ge' },
      modules: ASL,
      counters: COUNTERS,
      startPhase: 'MPh',
      pieces: [{ id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 0 } }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uQ9' }],
    });
    expect(engine.legalActions(state, 'ge').filter((a) => a.type === 'vmove.ce')).toEqual([]);
    const d = engine.currentDecision(state)!;
    expect(engine.validate(state, { type: 'vmove.ce', vehicle: 'tr', ce: true, side: 'ge', decisionId: d.id } as never)).toMatch(/D5\.3/);
  });
});

describe('B23.41: only a Fully Tracked vehicle enters a building', () => {
  it('a truck is refused a building hex, and the refusal names it a truck (not an Armored Car)', () => {
    const near = ['uP4', 'uP5', 'uP6', 'uQ4', 'uQ6', 'uR4', 'uR5', 'uR6'];
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: { ...RU_GE, firstSide: 'ge' },
      modules: ASL,
      counters: COUNTERS,
      startPhase: 'MPh',
      terrain: Object.fromEntries(near.map((h) => [h, { terrain: 'building-stone', buildingId: h }])) as never,
      pieces: [{ id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 0 } }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uQ9' }],
    });
    const s = act(engine, state, { type: 'vmove.start', vehicle: 'tr' }).state;
    const why = near.map((to) => engine.validate(s, { type: 'move.step', to, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never));
    expect(why.filter((w) => /A truck may not enter a building: only a Fully Tracked vehicle may/.test(w ?? ''))).toHaveLength(2);
    expect(why.some((w) => /Armored Car/.test(w ?? ''))).toBe(false);
  });
});

describe('A11.51 CC DRM vs vehicles', () => {
  const MG15: CounterDef = { ...(COUNTERS['ge.opel'] as object), id: 'ge.test15', name: '15mm turret', unarmored: undefined, movementType: 'ac', turret: 'T', ma: { type: 'MG', caliber: 15, ammo: { he: false, ap: true }, ife: 4 }, mg: {}, ceDrm: 2, af: { hull: { front: 1, side: 0, rear: 0 }, turret: { front: 1, side: 0, rear: 0 } } } as unknown as CounterDef;
  const ccDrm = (def: string) => {
    const { engine, state } = makeEngine({
      board: 'u', scenario: RU_GE, modules: ASL, counters: { ...COUNTERS, 'ge.test15': MG15 }, startPhase: 'CCPh',
      pieces: [{ id: 'v', def, side: 'ge', hex: 'uQ5', tags: { vca: 0 } }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uQ5' }],
    });
    const env = engine.env(state);
    return { drm: env.query('cc.drm', { hex: 'uQ5', attackers: ['r1'], targets: ['v'], side: 'ru' }, 0), labels: env.explain('cc.drm', { hex: 'uQ5', attackers: ['r1'], targets: ['v'], side: 'ru' }, 0).trace.filter((t) => !t.suppressedBy && t.label).map((t) => t.label) };
  };

  it('-3 vs an unarmored vehicle, with the -1 for no manned MG armament; none of it vs a BU AFV with MGs', () => {
    expect(ccDrm('ge.opel')).toEqual({ drm: -4, labels: ['-1 vs vehicle without a usable MG', '-3 vs unarmored vehicle'] });
    expect(ccDrm('ge.pzivf2').drm).toBe(0);
  });

  it('a turreted MA ≤ 15mm counts as MG armament: no -1', () => {
    expect(ccDrm('ge.test15').labels).not.toContain('-1 vs vehicle without a usable MG');
  });
});
