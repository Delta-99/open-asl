import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { applyVehicleEffect } from '../../src/sk3/vehicleStatus';
import { aslCoreModules, hullDownTo, sideToward, statics, moveState, piecesModule, turnModule, waterMpLeft, type CounterDef, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * DD tanks and amphibians (ASLRB D16-D16.7) on board y: a pond (level -1, B21.2) in yM4 and yN4, Open Ground in yL4, yM5,
 * yO4 and yL3. A vehicle in yL4 facing east (VCA 1) has yM4 (water) and yM5 (land) ahead; from yM4, yN4 is ahead, and
 * from yN4, yO4.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCEN: Partial<ScenarioDef> = { date: 'March 1945', firstSide: 'am', sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const COUNTERS: Record<string, CounterDef> = {
  'am.M4dd': { id: 'am.M4dd', nationality: 'am', name: 'M4 DD', kind: 'vehicle', tracked: true, mp: 13, groundPressure: 'normal', af: { hull: { front: 8, side: 4, rear: 4 }, turret: { front: 8, side: 6, rear: 6 } }, turret: 'T', targetSize: 'large', ma: { type: 'AT', caliber: 75, rof: 1, ammo: { he: true, ap: true } }, mg: {}, cs: 6, waterMp: 2, amphibious: 'DD', riders: 'class', ceDrm: 2, crewMorale: 7, cvp: 0 } as unknown as CounterDef,
  'am.DUKW': { id: 'am.DUKW', nationality: 'am', name: 'DUKW', kind: 'vehicle', tracked: false, movementType: 'truck', unarmored: true, pp: 29, mp: 27, groundPressure: 'normal', af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'large', mg: {}, cs: 7, csPassengersOnly: true, waterMp: 3, amphibious: 'amphibian', ceDrm: 2, crewMorale: 7, cvp: 0 } as unknown as CounterDef,
};
const GROUND: Record<string, HexTerrainSpec> = {
  yM4: { terrain: 'pond', elevation: -1 },
  yN4: { terrain: 'pond', elevation: -1 },
  yL4: { terrain: 'open' },
  yM5: { terrain: 'open' },
  yO4: { terrain: 'open' },
  yL3: { terrain: 'open' },
};

const wreckModule: RuleModule = {
  id: 'test.wreck',
  install(r) {
    r.action<Action & { vehicle: string }>({ type: 'test.wreck', decisionKinds: ['phase'], resolve: (ctx, a) => applyVehicleEffect(ctx, a.vehicle, 'wreck', 'test') });
  },
};

const game = (pieces: PieceSpec[], opts: { phase?: string; terrain?: Record<string, HexTerrainSpec>; first?: string } = {}) =>
  makeEngine({
    board: 'y',
    scenario: { ...SCEN, firstSide: opts.first ?? 'am' },
    modules: ASL,
    extra: [wreckModule],
    counters: COUNTERS,
    startPhase: opts.phase ?? 'MPh',
    terrain: { ...GROUND, ...opts.terrain },
    pieces: [...pieces, { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'yA10' }, { id: 'afar', def: 'am.666', side: 'am', hex: 'yGG1' }],
  });
type A = Omit<Action, 'decisionId' | 'side'> & { side?: string };
const play = (engine: Engine, state: GameState, ...actions: A[]) => {
  let s = state;
  for (const a of actions) {
    s = act(engine, s, a).state;
    for (let i = 0; i < 8 && engine.currentDecision(s)?.owner === 'ge' && s.phase === 'MPh'; i++) s = act(engine, s, { type: 'defPass' }).state;
  }
  return s;
};
const why = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
const spent = (engine: Engine, s: GameState, id: string) => moveState(engine.env(s))!.spent[id];
const dukw = (hex = 'yL4', tags: Record<string, unknown> = {}): PieceSpec => ({ id: 'dk', def: 'am.DUKW', side: 'am', hex, tags: { vca: 1, ...tags } });
const dd = (hex = 'yL4', tags: Record<string, unknown> = {}): PieceSpec => ({ id: 'dd', def: 'am.M4dd', side: 'am', hex, tags: { vca: 1, ca: 1, ce: true, ...tags } });

describe('D16.2: amphibious and land MP', () => {
  it('the DUKW (27/3): an amphibious MP costs a third of its land MP; ½ land MP already costs an amphibious MP', () => {
    const { engine, state } = game([dukw()]);
    let s = play(engine, state, { type: 'vmove.start', vehicle: 'dk' });
    expect(spent(engine, s, 'dk')).toBe(1);
    expect(waterMpLeft(engine.env(s), 'dk')).toBe(2);
    s = play(engine, s, { type: 'move.step', to: 'yM4' });
    expect(spent(engine, s, 'dk')).toBe(10);
    expect(waterMpLeft(engine.env(s), 'dk')).toBe(1);
    // A hexspine in the water is an amphibious MP too: its last one.
    s = play(engine, s, { type: 'vmove.turn', vca: 2 });
    expect(spent(engine, s, 'dk')).toBe(1 + 9 + 9);
    expect(waterMpLeft(engine.env(s), 'dk')).toBe(0);
    expect(why(engine, s, { type: 'vmove.turn', vca: 1 })).toMatch(/costs 9 MP \(8 left\)/);
  });

  it('the M4 DD (13/2): one amphibious MP leaves 6½ land MP', () => {
    const { engine, state } = game([dd('yL4')]);
    const s = play(engine, state, { type: 'vmove.start', vehicle: 'dd' }, { type: 'move.step', to: 'yM4' });
    expect(spent(engine, s, 'dd')).toBe(7.5);
    expect(why(engine, s, { type: 'move.step', to: 'yN4' })).toMatch(/6\.5 MP/);
  });

  it('afloat it may not Stop, ends its MPh in Motion with MP left, and climbs out at land MP with a Bog check', () => {
    const { engine, state } = game([dukw()]);
    let s = play(engine, state, { type: 'vmove.start', vehicle: 'dk' }, { type: 'move.step', to: 'yM4' });
    expect(why(engine, s, { type: 'vmove.stop' })).toMatch(/always in Motion/);
    s = play(engine, s, { type: 'move.step', to: 'yN4' });
    engine.forceDice(6, 6);
    const r = act(engine, s, { type: 'move.step', to: 'yO4' });
    expect(r.state.pieces['dk']!.loc).toMatchObject({ hex: 'yO4' });
    expect(r.state.pieces['dk']!.tags['bog']).toBeTruthy();
    // Not every land step: from yO4 on, no Bog check on Open Ground.
    const dry = game([dukw('yN4', { motion: true })], { terrain: { yN4: { terrain: 'open' } } });
    dry.engine.forceDice(6, 6);
    const r2 = act(dry.engine, play(dry.engine, dry.state, { type: 'vmove.start', vehicle: 'dk' }), { type: 'move.step', to: 'yO4' });
    expect(r2.state.pieces['dk']!.tags['bog']).toBeUndefined();
  });

  it('in the water at the end of its MPh it is in Motion, and next Player Turn it moves on', () => {
    const { engine, state } = game([dukw()]);
    let s = play(engine, state, { type: 'vmove.start', vehicle: 'dk' }, { type: 'move.step', to: 'yM4' }, { type: 'vmove.end' });
    expect(s.pieces['dk']!.tags['motion']).toBe(true);
    s = playTo(engine, s, 'am', 'MPh');
    expect(s.turn).toBe(2);
    expect(s.pieces['dk']!.tags['motion']).toBe(true);
    s = play(engine, s, { type: 'vmove.start', vehicle: 'dk' });
    expect(spent(engine, s, 'dk')).toBe(0);
    s = play(engine, s, { type: 'move.step', to: 'yN4' });
    expect(s.pieces['dk']!.loc).toMatchObject({ hex: 'yN4' });
    expect(spent(engine, s, 'dk')).toBe(9);
  });

  it('a Stunned amphibian in the water starts again for an amphibious MP', () => {
    const { engine, state } = game([dukw('yM4')]);
    const s = play(engine, state, { type: 'vmove.start', vehicle: 'dk' });
    expect(spent(engine, s, 'dk')).toBe(9);
  });

  it('no ESB with amphibious MP', () => {
    const { engine, state } = game([dd('yL4')]);
    const s = play(engine, state, { type: 'vmove.start', vehicle: 'dd' }, { type: 'move.step', to: 'yM4' });
    expect(why(engine, s, { type: 'vmove.esb', mp: 1 })).toMatch(/Excessive Speed Breakdown|ESB/);
  });

  it('Q&A to D2.5: no ESB afloat, but it may gain land MP the same turn once back on land', () => {
    const { engine, state } = game([dd('yN4')]);
    let s = play(engine, state, { type: 'vmove.start', vehicle: 'dd' });
    expect(why(engine, s, { type: 'vmove.esb', mp: 1 })).toMatch(/amphibious MP \(Q&A to D2\.5\)/);
    // D16.23's Bog Check on landing passes.
    engine.forceDice(1, 1);
    s = play(engine, s, { type: 'move.step', to: 'yO4' });
    expect(s.pieces['dd']!.loc).toMatchObject({ kind: 'hex', hex: 'yO4' });
    expect(why(engine, s, { type: 'vmove.esb', mp: 1 })).toBeNull();
  });
});

describe('D16.1-D16.12: DD screens', () => {
  it('erect: must be CE to move; may not Button Up while moving; +1 COT on land', () => {
    const bu = game([dd('yL4', { ce: undefined })]);
    expect(why(bu.engine, bu.state, { type: 'vmove.start', vehicle: 'dd' })).toMatch(/must be CE/);
    const { engine, state } = game([dd('yL4')]);
    let s = play(engine, state, { type: 'vmove.start', vehicle: 'dd' });
    expect(why(engine, s, { type: 'vmove.ce', vehicle: 'dd', ce: false })).toMatch(/must be CE/);
    s = play(engine, s, { type: 'move.step', to: 'yM5' });
    expect(spent(engine, s, 'dd')).toBe(3);
  });

  it('erect: no building, woods or orchard hex off the road', () => {
    const { engine, state } = game([dd('yL4')], { terrain: { yM5: { terrain: 'orchard' } } });
    const s = play(engine, state, { type: 'vmove.start', vehicle: 'dd' });
    expect(why(engine, s, { type: 'move.step', to: 'yM5' })).toMatch(/D16\.12/);
  });

  it('erect: it may not fire', () => {
    const { engine, state } = game([dd('yL4')], { phase: 'PFPh' });
    const env = engine.env(state);
    expect(env.query('ordnance.illegal', { shot: { weapon: 'dd', target: 'yL6', targetType: 'ITT' }, mode: 'prep', side: 'am' } as never, null)).toMatch(/D16\.12/);
  });

  it('erect: no Bounding First Fire with any weapon, nor smoke grenades (fired as a smoke dispenser is, D13.3, D13.35); dropped, both again', () => {
    const { engine, state } = game([dd('yL4')]);
    let s = play(engine, state, { type: 'vmove.start', vehicle: 'dd' }, { type: 'move.step', to: 'yM5' });
    const env = engine.env(s);
    expect(env.query('ordnance.illegal', { shot: { weapon: 'dd', target: 'yL6', targetType: 'ITT' }, mode: 'bounding', side: 'am' } as never, null)).toMatch(/D16\.12/);
    expect(env.query('vehicle.weaponsBarred', { vehicle: 'dd' }, null)).toMatch(/D16\.12/);
    expect(why(engine, s, { type: 'vmove.grenades' })).toMatch(/D16\.12/);
    expect(engine.legalActions(s, 'am').some((a) => a.type === 'vmove.grenades')).toBe(false);
    s = play(engine, s, { type: 'vmove.dropScreens', vehicle: 'dd' });
    expect(engine.env(s).query('vehicle.weaponsBarred', { vehicle: 'dd' }, null)).toBeNull();
    expect(why(engine, s, { type: 'vmove.grenades' }) ?? '').not.toMatch(/D16\.12/);
  });

  it('dropped on land (not in the water), for no MP: it no longer enters the pond, and next Player Turn it may Button Up and fire', () => {
    const { engine, state } = game([dd('yL4')]);
    expect(why(engine, game([dd('yM4')]).state, { type: 'vmove.dropScreens', vehicle: 'dd' })).toMatch(/land hex/);
    let s = play(engine, state, { type: 'vmove.start', vehicle: 'dd' }, { type: 'vmove.dropScreens', vehicle: 'dd' });
    expect(spent(engine, s, 'dd')).toBe(1);
    expect(s.pieces['dd']!.tags['ddScreens']).toBe('dropped');
    expect(why(engine, s, { type: 'move.step', to: 'yM4' })).toMatch(/B21\.4/);
    s = play(engine, s, { type: 'move.step', to: 'yM5' });
    expect(spent(engine, s, 'dd')).toBe(2);
    s = playTo(engine, play(engine, s, { type: 'vmove.stop' }, { type: 'vmove.end' }), 'am', 'PFPh');
    expect(s.turn).toBe(2);
    expect(s.pieces['dd']!.tags['ddScreens']).toBe('dropped');
    const env = engine.env(s);
    expect(env.query('ordnance.illegal', { shot: { weapon: 'dd', target: 'yL6', targetType: 'ITT' }, mode: 'prep', side: 'am' } as never, null) ?? '').not.toMatch(/D16\.12/);
  });
});

describe('D16.3-D16.6: an amphibian afloat as a target', () => {
  it('HD in the water to a firer beside the bank; not to one whose elevation advantage exceeds the range', () => {
    const low = game([dukw('yM4')]);
    expect(hullDownTo(low.engine.env(low.state), 'dk', 'yL3', () => false)).toMatchObject({ kind: 'water' });
    const high = game([dukw('yM4')], { terrain: { yL3: { terrain: 'open', elevation: 1 } } });
    expect(hullDownTo(high.engine.env(high.state), 'dk', 'yL3', () => false)).toBeNull();
    const land = game([dukw('yL4')]);
    expect(hullDownTo(land.engine.env(land.state), 'dk', 'yL3', () => false)).toBeNull();
  });

  it('no LOS Hindrance in the water', () => {
    const { engine, state } = game([dukw('yM4')]);
    expect(engine.env(state).query('vehicle.hindersLos', { vehicle: 'dk', los: {} } as never, true)).toBe(false);
  });

  it('non-ordnance FP against it is halved: two 4-6-7s at Point Blank (16 FP) attack it on the 8 column', () => {
    const { engine, state } = game([dukw('yM4'), { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yL3' }, { id: 'g2', def: 'ge.467', side: 'ge', hex: 'yL3' }], { phase: 'PFPh', first: 'ge' });
    engine.forceDice(5, 6);
    const r = act(engine, state, { type: 'fire', decl: { units: ['g1', 'g2'], sw: [], target: 'yM4' } });
    const line = r.events.find((e) => e.type === 'asl.truck.vehicleLine')?.payload as { column: number } | undefined;
    expect(line?.column).toBe(8);
  });

  it('eliminated in the water it sinks: no wreck, its Passengers eliminated', () => {
    const { engine, state } = game([dukw('yM4'), { id: 'p', def: 'am.666', side: 'am', aboard: 'dk' }]);
    const r = act(engine, state, { type: 'test.wreck', vehicle: 'dk' });
    expect(r.state.pieces['dk']?.loc.kind ?? 'gone').not.toBe('hex');
    expect(r.state.pieces['dk']?.tags['wreck']).toBeUndefined();
    expect(r.state.pieces['p']?.loc.kind ?? 'gone').not.toBe('aboard');
    expect(r.events.some((e) => e.type === 'asl.amphibian.sunk')).toBe(true);
    const land = game([dukw('yL4')]);
    expect(act(land.engine, land.state, { type: 'test.wreck', vehicle: 'dk' }).state.pieces['dk']!.tags['wreck']).toBe(true);
  });
});

describe('D16.22: drift in the APh', () => {
  // A river three hexes wide (yL3-yL5 and yM2-yM7, level -1) flowing south under a moderate current (B21.121).
  const river = (pieces: PieceSpec[], force: 'moderate' | 'heavy', first = 'am') => {
    const probe = game([]);
    const dir = sideToward(statics(probe.engine.env(probe.state)).map, 'yM4', 'yM5')!;
    const hexes = ['yL3', 'yL4', 'yL5', 'yM2', 'yM3', 'yM4', 'yM5', 'yM6', 'yM7'];
    return makeEngine({
      board: 'y',
      scenario: { ...SCEN, firstSide: first, ssr: [{ module: 'water', params: { depth: 'deep', current: { dir, force } } as never, text: 'river' }] },
      modules: ASL,
      counters: COUNTERS,
      startPhase: 'MPh',
      terrain: Object.fromEntries(hexes.map((h) => [h, { terrain: 'river', elevation: -1 }])),
      pieces: [...pieces, { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'yA10' }, { id: 'afar', def: 'am.666', side: 'am', hex: 'yGG1' }],
    });
  };

  it('in its own APh a DUKW (Immobilized too) drifts one hex downstream; not in the enemy APh under a moderate current', () => {
    const { engine, state } = river([dukw('yM4', { motion: true }), { id: 'im', def: 'am.DUKW', side: 'am', hex: 'yM5', tags: { vca: 1, immob: true } }, { id: 'pax', def: 'am.666', side: 'am', aboard: 'im' }], 'moderate');
    let s = playTo(engine, state, 'am', 'APh');
    expect(s.turn).toBe(1);
    expect(s.pieces['dk']!.loc).toMatchObject({ hex: 'yM5' });
    expect(s.pieces['im']!.loc).toMatchObject({ hex: 'yM6' });
    s = playTo(engine, s, 'ge', 'APh');
    expect(s.pieces['dk']!.loc).toMatchObject({ hex: 'yM5' });
    // Next American Player Turn it moves on from where it drifted.
    s = playTo(engine, s, 'am', 'MPh');
    s = play(engine, s, { type: 'vmove.start', vehicle: 'dk' }, { type: 'move.step', to: 'yN5' });
    expect(s.pieces['dk']!.loc).toMatchObject({ hex: 'yN5' });
  });

  it('under a heavy current it drifts in every APh', () => {
    const { engine, state } = river([dukw('yM4', { motion: true })], 'heavy');
    let s = playTo(engine, state, 'am', 'APh');
    expect(s.pieces['dk']!.loc).toMatchObject({ hex: 'yM5' });
    s = playTo(engine, s, 'ge', 'APh');
    expect(s.pieces['dk']!.loc).toMatchObject({ hex: 'yM6' });
  });
});
