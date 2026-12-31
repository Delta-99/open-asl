import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule, Scalar } from '@asl/engine';
import type { CounterDef, FireDeclaration, FireMode, VehicleDef } from '../../src';
import { aslCoreModules, isWeaponDisabled, piecesModule, removablesOf, turnModule, vehicleMgDefs } from '../../src';
import { buildAttack } from '../../src/sk1/fire';
import { repairIllegal } from '../../src/sk3/vehicleStatus';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, RU_VS_GE, type PieceSpec } from '../fixtures';

/*
 * Who fires a vehicle's MG besides its crew (ASLRB A15.23, D1.83; U.S. Multi-Applicable Vehicle Notes E, H, I).
 * - An M3A1 halftrack ("4MA&2": a 4 FP .50-cal MA AAMG and a 2 FP secondary AAMG) in uQ5 with a German HS Passenger; a
 *   Russian squad in uQ7.
 * - A BU AFV with an AAMG carrying a heroic leader as a Rider (A15.23).
 */

const M3A1: VehicleDef = {
  id: 'am.m3a1', nationality: 'am', name: 'M3A1 ht', kind: 'vehicle', tracked: false, movementType: 'halftrack', pp: 15, tow: 6, mp: 20, groundPressure: 'normal',
  af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 1, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'small', mg: { aamg: 4, aamgSecondary: [2] }, maMg: { mg: 'aamg', rof: 2 }, cs: 5,
  openTopped: true, ceDrm: 2, crewMorale: 7, cvp: 0,
  removable: [{ weapon: 'AAMG', sw: 'HMG50', dm: true }, { weapon: 'AAMG2', sw: 'MMG', dm: true }],
};
const AFV: VehicleDef = {
  id: 'ge.afvaa', nationality: 'ge', name: 'AFV with an AAMG', kind: 'vehicle', tracked: true, mp: 12, groundPressure: 'normal', af: { hull: { front: 4, side: 2, rear: 2 }, turret: { front: 4, side: 2, rear: 2 } },
  turret: 'ST', targetSize: 'small', mg: { aamg: 2 }, cs: 5, ceDrm: 2, crewMorale: 8, cvp: 0,
};
const SW = [
  { id: 'am.HMG50', nationality: 'am', kind: 'sw', type: 'HMG', fp: 8, range: 16, pp: 4, rof: 2, repair: 2, removeOnRepair6: true, dm: true },
  { id: 'am.MMG', nationality: 'am', kind: 'sw', type: 'MMG', fp: 4, range: 10, pp: 3, rof: 2, repair: 2, removeOnRepair6: true, dm: true },
] as unknown as CounterDef[];
const counters: Record<string, CounterDef> = Object.fromEntries([M3A1, AFV, ...SW, ...vehicleMgDefs(M3A1), ...vehicleMgDefs(AFV)].map((d) => [d.id, d as CounterDef]));

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GE_RU = { ...RU_VS_GE, firstSide: 'ge' };

function setup(pieces: PieceSpec[], opts: { phase?: string; rider?: string; tags?: Record<string, Record<string, Scalar>>; dice?: number[]; modules?: RuleModule[] } = {}) {
  const g = makeEngine({ board: 'u', scenario: GE_RU, modules: opts.modules ?? ASL, counters, startPhase: opts.phase ?? 'PFPh', seed: 'mgby', pieces: [...pieces, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ7' }], dice: opts.dice ?? Array(400).fill(4) });
  const all = { ...g.state.pieces };
  if (opts.rider) {
    const p = all[opts.rider]!;
    if (p.loc.kind === 'aboard') all[opts.rider] = { ...p, loc: { kind: 'aboard', by: p.loc.by, as: 'rider' } };
  }
  for (const [id, tags] of Object.entries(opts.tags ?? {})) all[id] = { ...all[id]!, tags: { ...all[id]!.tags, ...tags } };
  return { engine: g.engine, state: { ...g.state, pieces: all } };
}
const HT: PieceSpec[] = [
  { id: 'v', def: 'am.m3a1', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0, ce: true } },
  { id: 'h', def: 'ge.247', side: 'ge', aboard: 'v' },
];
const illegal = (engine: Engine, s: GameState, decl: Partial<FireDeclaration>, mode: FireMode = 'prep') =>
  engine.env(s).query('fire.illegal', { decl: { units: [], sw: [], target: 'uQ7', ...decl } as FireDeclaration, mode, side: 'ge' }, null);
const fire = (engine: Engine, s: GameState, decl: Partial<FireDeclaration>) => act(engine, s, { type: 'fire', decl: { units: [], sw: [], target: 'uQ7', ...decl } } as never).state;

describe('U.S. Vehicle Notes H, I: the M3A1\'s AAMG is two MG', () => {
  it('a 4 FP MA AAMG and a 2 FP secondary AAMG, each a piece of its own that malfunctions on its own', () => {
    const { engine, state } = setup(HT);
    expect(state.pieces['v.aamg']?.defId).toBe('am.m3a1.aamg');
    expect(state.pieces['v.aamg2']?.defId).toBe('am.m3a1.aamg2');
    const s: GameState = { ...state, pieces: { ...state.pieces, 'v.aamg': { ...state.pieces['v.aamg']!, tags: { malf: true } } } };
    expect(s.pieces['v.aamg2']!.tags['malf']).toBeUndefined();
    expect(illegal(engine, s, { sw: ['v.aamg'] })).toMatch(/malfunctioned/);
  });

  it('an abandoning crew may Remove each, the .50-cal as a dm HMG and the .30-cal as a dm MMG (D6.631)', () => {
    const { engine, state } = setup(HT);
    expect(removablesOf(engine.env(state), state.pieces['v']!, 'crew').map((r) => [r.weapon, r.defId, r.dm])).toEqual([
      ['AAMG', 'am.HMG50', true],
      ['AAMG2', 'am.MMG', true],
    ]);
  });
});

describe('U.S. Vehicle Note E: the crew fires the MA AAMG, a Good Order Passenger the secondary', () => {
  it('the crew fires the MA AAMG; the secondary only while the MA AAMG is malfunctioned or disabled', () => {
    const { engine, state } = setup(HT);
    expect(illegal(engine, state, { sw: ['v.aamg'] })).toBeNull();
    expect(illegal(engine, state, { sw: ['v.aamg2'] })).toMatch(/Note E/);
    const malf = setup(HT, { tags: { 'v.aamg': { malf: true } } });
    expect(illegal(malf.engine, malf.state, { sw: ['v.aamg2'] })).toBeNull();
    const dis = setup(HT, { tags: { 'v.aamg': { mgDisabled: true } } });
    expect(illegal(dis.engine, dis.state, { sw: ['v.aamg2'] })).toBeNull();
  });

  it('the Passenger fires the secondary AAMG at 2 FP, with the MA AAMG as one FG or alone; never the MA AAMG', () => {
    const { engine, state } = setup(HT);
    expect(illegal(engine, state, { sw: ['v.aamg2'], vehicleMgBy: { 'v.aamg2': 'h' } })).toBeNull();
    expect(illegal(engine, state, { sw: ['v.aamg', 'v.aamg2'], vehicleMgBy: { 'v.aamg2': 'h' } })).toBeNull();
    expect(illegal(engine, state, { sw: ['v.aamg'], vehicleMgBy: { 'v.aamg': 'h' } })).toMatch(/only a secondary AAMG/);
    const attack = buildAttack(engine.env(state), { units: [], sw: ['v.aamg2'], target: 'uQ7', vehicleMgBy: { 'v.aamg2': 'h' } }, 'prep', 'ge');
    expect(attack.vehicleMgBy).toEqual({ 'v.aamg2': 'h' });
  });

  it('a broken Passenger, a unit not aboard, and a non-hero Rider are refused', () => {
    const broken = setup(HT, { tags: { h: { broken: true } } });
    expect(illegal(broken.engine, broken.state, { sw: ['v.aamg2'], vehicleMgBy: { 'v.aamg2': 'h' } })).toMatch(/Good Order/);
    const foot = setup([...HT, { id: 'f', def: 'ge.247', side: 'ge', hex: 'uQ5' }]);
    expect(illegal(foot.engine, foot.state, { sw: ['v.aamg2'], vehicleMgBy: { 'v.aamg2': 'f' } })).toMatch(/aboard/);
    const rider = setup(HT, { rider: 'h' });
    expect(illegal(rider.engine, rider.state, { sw: ['v.aamg2'], vehicleMgBy: { 'v.aamg2': 'h' } })).toMatch(/hero/);
  });

  it('firing it is the Passenger\'s SW use: a HS then forfeits its own FP; next Player Turn it fires normally again', () => {
    const { engine, state } = setup(HT);
    let s = fire(engine, state, { sw: ['v.aamg2'], vehicleMgBy: { 'v.aamg2': 'h' } });
    expect(s.pieces['h']!.tags['firedSw']).toBe(true);
    expect(s.pieces['h']!.tags['ownFpForfeit']).toBe(true);
    expect(s.pieces['v.aamg2']!.tags['fire']).toBe('prep');
    expect(illegal(engine, s, { units: ['h'] })).not.toBeNull();
    // The MA AAMG may no longer attack that target alone: the vehicle's MGs at one target fire together (SK4 7.8, D3.5).
    expect(illegal(engine, s, { sw: ['v.aamg'] })).toMatch(/secondary AAMG already fired.*Mandatory Fire Group/);
    s = playTo(engine, s, 'ru', 'PFPh');
    s = playTo(engine, s, 'ge', 'PFPh');
    expect(s.pieces['h']!.tags['firedSw']).toBeUndefined();
    expect(s.pieces['h']!.tags['ownFpForfeit']).toBeUndefined();
    expect(s.pieces['v.aamg2']!.tags['fire']).toBeUndefined();
    expect(illegal(engine, s, { sw: ['v.aamg2'], vehicleMgBy: { 'v.aamg2': 'h' } })).toBeNull();
    expect(illegal(engine, s, { units: ['h'] })).toBeNull();
  });

  it('the Starter Kit default: nobody but the crew fires a vehicle MG', () => {
    const { engine, state } = setup(HT);
    const sk = makeEngine({ board: 'u', scenario: GE_RU, modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules], counters, startPhase: 'PFPh', pieces: [{ id: 'v', def: 'am.m3a1', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0, ce: true } }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ7' }] });
    expect(illegal(sk.engine, sk.state, { sw: ['v.aamg2'], vehicleMgBy: { 'v.aamg2': 'r' } })).toMatch(/Only its crew/);
    void engine;
    void state;
  });
});

describe('A15.23, D1.83: a hero is the only unit which may fire an AFV AAMG while a Rider', () => {
  const AFV_RIDERS: PieceSpec[] = [
    { id: 'a', def: 'ge.afvaa', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0 } },
    { id: 'l', def: 'ge.L91', side: 'ge', aboard: 'a', tags: { heroic: true } },
    { id: 's', def: 'ge.467', side: 'ge', aboard: 'a' },
  ];
  const riders = (tags: Record<string, Record<string, Scalar>> = {}) => {
    const g = setup(AFV_RIDERS, { rider: 'l', tags });
    const s = { ...g.state, pieces: { ...g.state.pieces, s: { ...g.state.pieces['s']!, loc: { kind: 'aboard' as const, by: 'a', as: 'rider' as const } } } };
    return { engine: g.engine, state: s };
  };

  it('the BU AFV\'s crew may not fire its AAMG; the hero Rider may, with +1 for the MG and his heroic -1; another Rider may not', () => {
    const { engine, state } = riders();
    expect(illegal(engine, state, { sw: ['a.aamg'] })).toMatch(/Crew Exposed/);
    expect(illegal(engine, state, { sw: ['a.aamg'], vehicleMgBy: { 'a.aamg': 'l' } })).toBeNull();
    expect(illegal(engine, state, { sw: ['a.aamg'], vehicleMgBy: { 'a.aamg': 's' } })).toMatch(/hero/);
    const env = engine.env(state);
    const attack = buildAttack(env, { units: [], sw: ['a.aamg'], target: 'uQ7', vehicleMgBy: { 'a.aamg': 'l' } }, 'prep', 'ge');
    const drm = env.explain('fire.drm', { attack }, 0).trace.filter((t) => t.before !== t.after && !t.suppressedBy).map((t) => [t.id, (t.after as number) - (t.before as number)]);
    expect(drm).toContainEqual(['asl.hero.mgPlusOne', 1]);
    expect(drm).toContainEqual(['asl.hero.fireDrm', -1]);
  });

  it('D5.34-.43 chart: the AFV Stunned bars its crew, not the hero Rider, who still fires the AAMG', () => {
    const { engine, state } = riders({ a: { stun: 'fresh', ce: true } });
    expect(illegal(engine, state, { sw: ['a.aamg'] })).not.toBeNull();
    expect(illegal(engine, state, { sw: ['a.aamg'], vehicleMgBy: { 'a.aamg': 'l' } })).toBeNull();
  });

  it('a hero Rider on an AFV that started in Motion may not Prep Fire it (D2.4)', () => {
    const { engine, state } = riders({ a: { motion: true } });
    expect(illegal(engine, state, { sw: ['a.aamg'], vehicleMgBy: { 'a.aamg': 'l' } })).toMatch(/Motion/);
  });

  it('having fired it, the hero forfeits his own FP that phase; next Player Turn both may fire again', () => {
    const { engine, state } = riders();
    let s = fire(engine, state, { sw: ['a.aamg'], vehicleMgBy: { 'a.aamg': 'l' } });
    expect(s.pieces['l']!.tags['heroSw']).toBe(true);
    s = playTo(engine, s, 'ru', 'PFPh');
    s = playTo(engine, s, 'ge', 'PFPh');
    expect(s.pieces['l']!.tags['heroSw']).toBeUndefined();
    expect(s.pieces['a.aamg']!.tags['fire']).toBeUndefined();
    expect(illegal(engine, s, { sw: ['a.aamg'], vehicleMgBy: { 'a.aamg': 'l' } })).toBeNull();
  });
});

describe('D3.7: "Repair of an AAMG requires a CE crew or Hero Rider"', () => {
  const AFV_RIDERS: PieceSpec[] = [
    { id: 'a', def: 'ge.afvaa', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0 } },
    { id: 'l', def: 'ge.L91', side: 'ge', aboard: 'a', tags: { heroic: true } },
    { id: 's', def: 'ge.467', side: 'ge', aboard: 'a' },
  ];
  const riders = (tags: Record<string, Record<string, Scalar>> = {}, opts: { dice?: number[]; modules?: RuleModule[] } = {}) => {
    const g = setup(AFV_RIDERS, { rider: 'l', phase: 'RPh', tags: { 'a.aamg': { malf: true }, ...tags }, ...opts });
    const s = { ...g.state, pieces: { ...g.state.pieces, s: { ...g.state.pieces['s']!, loc: { kind: 'aboard' as const, by: 'a', as: 'rider' as const } } } };
    return { engine: g.engine, state: s };
  };
  const repairs = (engine: Engine, s: GameState) => engine.legalActions(s, 'ge').filter((a) => a.type === 'vehicle.repair').map((a) => [a['weapon'], a['by'] ?? null]);

  it('the BU crew may not repair the AAMG; the hero Rider may, and is offered it; the other Rider is refused', () => {
    const { engine, state } = riders();
    const env = engine.env(state);
    expect(repairIllegal(env, 'a', 'a.aamg', 'ge')).toMatch(/Crew Exposed/);
    expect(repairIllegal(env, 'a', 'a.aamg', 'ge', 'l')).toBeNull();
    expect(repairIllegal(env, 'a', 'a.aamg', 'ge', 's')).toMatch(/hero Rider/);
    expect(repairs(engine, state)).toEqual([['a.aamg', 'l']]);
  });

  it('a Stunned or Shocked crew does not bar the hero Rider; a broken hero is refused', () => {
    for (const a of [{ stun: 'fresh' }, { shock: true }] as Record<string, Scalar>[]) {
      const { engine, state } = riders({ a });
      expect(repairIllegal(engine.env(state), 'a', 'a.aamg', 'ge')).not.toBeNull();
      expect(repairIllegal(engine.env(state), 'a', 'a.aamg', 'ge', 'l')).toBeNull();
    }
    const broken = riders({ l: { broken: true } });
    expect(repairIllegal(broken.engine.env(broken.state), 'a', 'a.aamg', 'ge', 'l')).toMatch(/Good Order/);
  });

  it('the Starter Kit keeps SK4 7.8: only the crew repairs', () => {
    const { engine, state } = riders({}, { modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules] });
    expect(repairIllegal(engine.env(state), 'a', 'a.aamg', 'ge', 'l')).toMatch(/Only the vehicle's crew/);
  });

  it('on a dr of 1 the hero Rider repairs it, once per RPh, the log naming him; next Player Turn he fires it', () => {
    const { engine, state } = riders({}, { dice: Array(400).fill(1) });
    const r = act(engine, state, { type: 'vehicle.repair', vehicle: 'a', weapon: 'a.aamg', by: 'l' } as never);
    expect(r.events.find((e) => e.type === 'sk3.vehicle.repair')?.payload).toMatchObject({ vehicle: 'a', weapon: 'a.aamg', dr: 1, result: 'repaired', by: 'l' });
    let s = r.state;
    expect(s.pieces['a.aamg']!.tags['malf']).toBeUndefined();
    expect(repairIllegal(engine.env(s), 'a', 'a.aamg', 'ge', 'l')).not.toBeNull();
    s = playTo(engine, s, 'ge', 'PFPh');
    expect(Object.keys(s.pieces['a.aamg']!.tags).filter((k) => k.startsWith('repairTried'))).toEqual([]);
    expect(illegal(engine, s, { sw: ['a.aamg'], vehicleMgBy: { 'a.aamg': 'l' } })).toBeNull();
    s = fire(engine, s, { sw: ['a.aamg'], vehicleMgBy: { 'a.aamg': 'l' } });
    expect(s.pieces['l']!.tags['heroSw']).toBe(true);
  });

  it('a failed attempt leaves it malfunctioned; the next RPh the hero may try again', () => {
    const { engine, state } = riders();
    let s = act(engine, state, { type: 'vehicle.repair', vehicle: 'a', weapon: 'a.aamg', by: 'l' } as never).state;
    expect(s.pieces['a.aamg']!.tags['malf']).toBe(true);
    expect(repairIllegal(engine.env(s), 'a', 'a.aamg', 'ge', 'l')).toMatch(/Already attempted/);
    s = playTo(engine, s, 'ge', 'RPh');
    expect(repairIllegal(engine.env(s), 'a', 'a.aamg', 'ge', 'l')).toBeNull();
  });
});

void isWeaponDisabled;

describe('U.S. Vehicle Note E, D2.401: a secondary AAMG fired by a Passenger is the Passenger\'s fire, not the vehicle\'s', () => {
  it('after the Passenger\'s Defensive First Fire with it the vehicle may still attempt Motion; the crew\'s AAMG at that target is the secondary AAMG\'s Mandatory FG (D3.5); the record is gone next Player Turn', () => {
    const g = makeEngine({ board: 'u', scenario: RU_VS_GE, modules: ASL, counters, startPhase: 'MPh', seed: 'mgby', pieces: [...HT, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ7' }], dice: Array(400).fill(4) });
    const { engine } = g;
    let s = act(engine, g.state, { type: 'move.start', units: ['r'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uQ6' }).state;
    expect(engine.currentDecision(s)?.kind).toBe('firstFire');
    s = act(engine, s, { type: 'defFire', decl: { units: [], sw: ['v.aamg2'], target: 'uQ6', vehicleMgBy: { 'v.aamg2': 'h' } } } as never).state;
    expect(s.pieces['v.aamg2']!.tags['fire']).toBeTruthy();
    const env = engine.env(s);
    expect(env.query('vehicle.mgFiredByOther', { mg: 'v.aamg2' }, false)).toBe(true);
    expect(env.query('vehicle.mgFiredByOther', { mg: 'v.aamg' }, false)).toBe(false);
    const crewAamg = env.query('fire.illegal', { decl: { units: [], sw: ['v.aamg'], target: 'uQ6' }, mode: 'first', side: 'ge', moving: ['r'] }, null);
    expect(crewAamg).toMatch(/secondary AAMG already fired.*Mandatory Fire Group/);
    const d = engine.currentDecision(s);
    expect(d?.owner).toBe('ge');
    expect(engine.validate(s, { type: 'defMotion', vehicle: 'v', side: 'ge', decisionId: d!.id } as never) ?? '').not.toMatch(/marked First\/Final/);
    s = playTo(engine, s, 'ge', 'RPh');
    expect(s.pieces['v.aamg2']!.tags['mgFiredBy']).toBeUndefined();
    expect(s.pieces['v.aamg2']!.tags['fire']).toBeUndefined();
  });
});

describe('U.S. Vehicle Note E with D3.3: a Passenger fires the secondary AAMG as Bounding First Fire', () => {
  it('while its halftrack moves; then the Passenger may not unload, the vehicle fires nothing in the AFPh, and next Player Turn all is clear', () => {
    const { engine, state } = setup(HT, { phase: 'MPh' });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state;
    while (engine.currentDecision(s)!.owner === 'ru') s = act(engine, s, { type: 'defPass' }).state;
    const decl = { units: [], sw: ['v.aamg2'], target: 'uQ7', vehicleMgBy: { 'v.aamg2': 'h' } } as FireDeclaration;
    const d = engine.currentDecision(s)!;
    expect(engine.validate(s, { side: 'ge', decisionId: d.id, type: 'prc.bff', decl } as never)).toBeNull();
    s = act(engine, s, { type: 'prc.bff', decl } as never).state;
    while (engine.currentDecision(s)!.owner === 'ru') s = act(engine, s, { type: 'defPass' }).state;
    expect(s.pieces['v.aamg2']!.tags['fire']).toBeTruthy();
    s = act(engine, s, { type: 'vmove.stop' }).state;
    while (engine.currentDecision(s)!.owner === 'ru') s = act(engine, s, { type: 'defPass' }).state;
    expect(engine.validate(s, { side: 'ge', decisionId: engine.currentDecision(s)!.id, type: 'pass.unload', vehicle: 'v', units: ['h'] } as never)).toMatch(/fired/);
    s = act(engine, s, { type: 'vmove.end' }).state;
    s = playTo(engine, s, 'ge', 'AFPh');
    expect(illegal(engine, s, { sw: ['v.aamg'] }, 'advancing')).toMatch(/D3\.3/);
    s = playTo(engine, playTo(engine, s, 'ru', 'RPh'), 'ge', 'PFPh');
    expect(s.pieces['v.aamg2']!.tags['fire']).toBeUndefined();
    expect(illegal(engine, s, { sw: ['v.aamg2'], vehicleMgBy: { 'v.aamg2': 'h' } })).toBeNull();
  });
});

describe('U.S. Vehicle Note E with D3.3: the secondary AAMG fired by a Passenger before any MP', () => {
  it('the Gun Duel prompt names the Passenger; the vehicle may no longer be put back to act later; it still starts, and its move then ends', () => {
    const { engine, state } = setup(HT, { phase: 'MPh' });
    let s = act(engine, state, { type: 'vmove.begin', vehicle: 'v' }).state;
    while (engine.currentDecision(s)!.owner === 'ru') s = act(engine, s, { type: 'defPass' }).state;
    const decl = { units: [], sw: ['v.aamg2'], target: 'uQ7', vehicleMgBy: { 'v.aamg2': 'h' } } as FireDeclaration;
    s = act(engine, s, { type: 'prc.bff', decl } as never).state;
    // C5.33: the DEFENDER's Gun Duel prompt names the Passenger who fires the AAMG, not the vehicle alone.
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'gunDuel', owner: 'ru' });
    expect((engine.currentDecision(s)!.data as { bff?: { firers: string[] } }).bff?.firers).toEqual(['h', 'v.aamg2']);
    while (engine.currentDecision(s)!.owner === 'ru') s = act(engine, s, { type: engine.currentDecision(s)!.kind === 'gunDuel' ? 'gunDuel.decline' : 'defPass' }).state;
    const check = (a: Record<string, unknown>) => engine.validate(s, { side: 'ge', decisionId: engine.currentDecision(s)!.id, ...a } as never);
    expect(check({ type: 'move.cancel' })).toMatch(/D3\.3/);
    expect(check({ type: 'vmove.start', vehicle: 'v' })).toBeNull();
    expect(check({ type: 'vmove.end' })).toBeNull();
  });
});
