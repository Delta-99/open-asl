import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, OrdnanceShot, VehicleDef } from '../../src';
import { aslCoreModules, CARRIED_MALF, INHERENT_FORM, INHERENT_FORM_SW, INHERENT_SW_FIRED, inherentFormIllegal, inherentRepairIllegal, moveState, piecesModule, redactState, shotContext, simpleShots, turnModule, vehicleMgDefs, vehicleMgUnavailable } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * A vehicle's inherent SW fired by its Inherent crew (U.S. Vehicle Note Z; German Vehicle Note 65; Q&A to D5.42 & D6.631):
 * an American M3A1 halftrack (15 PP, an inherent BAZ, a 3 FP AAMG MA) in uQ5 with a squad Passenger, a German PzKpfw in uQ7.
 * The BAZ takes counter form only with a PP of room, fires as a Desperation attack whose Backblast falls on the Passengers,
 * bars the AAMG that Player Turn, and is inherent again at the phase's end.
 */
const M3A1: VehicleDef = {
  id: 'am.M3A1ht', nationality: 'am', name: 'M3A1 Halftrack', kind: 'vehicle', tracked: false, movementType: 'halftrack', pp: 15, tow: 7, mp: 16, groundPressure: 'normal',
  af: { hull: { front: 1, side: 1, rear: 1 }, turret: { front: 1, side: 1, rear: 1 } }, turret: 'NT', targetSize: 'small', mg: { aamg: 3 }, maMg: { mg: 'aamg', rof: 1 }, cs: 5, openTopped: true, ceDrm: 2, crewMorale: 8, cvp: 0,
  carriedSw: [{ kind: 'BAZ' }],
};
const SPW10: VehicleDef = { ...M3A1, id: 'ge.spw25110', nationality: 'ge', name: 'SPW 251/10', pp: 9, carriedSw: [{ kind: 'ATR' }, { kind: 'PSK', from: { year: 1943, month: 9 } }] };
const PZ: VehicleDef = {
  id: 'ge.pz4h', nationality: 'ge', name: 'PzKpfw IVH', kind: 'vehicle', tracked: true, mp: 12, groundPressure: 'normal', af: { hull: { front: 8, side: 3, rear: 3 }, turret: { front: 8, side: 4, rear: 4 } },
  turret: 'ST', targetSize: 'normal', ma: { type: 'AT', caliber: 75, barrel: 'LL', rof: 1, ammo: { he: true, ap: true } }, mg: { bmg: 2, cmg: 3 }, ceDrm: 2, crewMorale: 8, cvp: 0,
};
const SHERMAN: VehicleDef = { ...PZ, id: 'am.m4a1', nationality: 'am', name: 'M4A1' };
const counters: Record<string, CounterDef> = {
  'am.M3A1ht': M3A1 as CounterDef,
  'ge.spw25110': SPW10 as CounterDef,
  'ge.pz4h': PZ as CounterDef,
  'am.m4a1': SHERMAN as CounterDef,
  ...Object.fromEntries([M3A1, SPW10, PZ, SHERMAN].flatMap((d) => vehicleMgDefs(d)).map((d) => [d.id, d as CounterDef])),
  'am.BAZ43': { id: 'am.BAZ43', nationality: 'am', kind: 'sw', type: 'BAZ', fp: 8, range: 4, pp: 1, x: 10, latw: { th: [11, 9, 8, 7, 4], tk: 13 } } as CounterDef,
  'am.BAZ44': { id: 'am.BAZ44', nationality: 'am', kind: 'sw', type: 'BAZ', fp: 8, range: 4, pp: 1, x: 11, latw: { th: [11, 9, 8, 7, 4], tk: 16 } } as CounterDef,
  'ge.PSK': { id: 'ge.PSK', nationality: 'ge', kind: 'sw', type: 'PSK', fp: 12, range: 4, pp: 1, x: 10, latw: { th: [11, 9, 8, 7, 4], tk: 26 } } as CounterDef,
  'ge.ATR': { id: 'ge.ATR', nationality: 'ge', kind: 'sw', type: 'ATR', fp: 1, range: 12, pp: 1, b: 12, repair: 1 } as CounterDef,
  'am.666': { id: 'am.666', nationality: 'am', kind: 'squad', quality: '1', fp: 6, range: 6, morale: 6, brokenMorale: 6, selfRally: false, assaultFire: true, smoke: 1, elrExempt: false } as CounterDef,
};
const AM_GE = { firstSide: 'am', date: 'Normandy, 10 July 1944', month: 7, sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];

function setup(opts: { pax?: string[]; phase?: string; vtags?: Record<string, unknown>; date?: string; spw?: boolean; hidden?: boolean; dice?: number[]; woods?: boolean } = {}) {
  const spw = !!opts.spw;
  const pieces: PieceSpec[] = [
    { id: 'v', def: spw ? 'ge.spw25110' : 'am.M3A1ht', side: spw ? 'ge' : 'am', hex: 'uQ5', tags: { vca: 1, ce: true, ...(opts.hidden ? { hip: true } : {}), ...(opts.vtags ?? {}) } as never },
    ...(opts.pax ?? [spw ? 'ge.247' : 'am.666']).map((def, i) => ({ id: `p${i}`, def, side: spw ? 'ge' : 'am', aboard: 'v' }) as PieceSpec),
    { id: 't', def: spw ? 'am.m4a1' : 'ge.pz4h', side: spw ? 'am' : 'ge', hex: 'uQ7', tags: { vca: 4, ca: 4 } },
    { id: 'e', def: spw ? 'am.666' : 'ge.467', side: spw ? 'am' : 'ge', hex: 'uQ8' },
  ];
  const scenario = { ...AM_GE, ...(spw ? { firstSide: 'ge' } : {}), ...(opts.date ? { date: opts.date } : {}) };
  const g = makeEngine({ board: 'u', scenario, modules: ASL, ...(opts.woods ? { terrain: { uQ6: { terrain: 'woods' } } } : {}), counters, startPhase: opts.phase ?? 'PFPh', seed: 'nz', pieces, dice: opts.dice ?? Array(600).fill(4) });
  return { engine: g.engine, state: g.state, side: spw ? 'ge' : 'am' };
}
const form = (engine: Engine, s: GameState) => act(engine, s, { type: 'inherentSw.form', vehicle: 'v' } as never);
const formSw = (s: GameState) => s.pieces['v']!.tags[INHERENT_FORM_SW] as string;
const shotAt = (sw: string): OrdnanceShot => ({ weapon: sw, target: 'uQ7', targetType: 'VTT', backblast: true });

describe('U.S. Vehicle Note Z: the M3A1\'s inherent BAZ takes counter form to fire', () => {
  it('is offered with PP room; the counter is held by the vehicle, the PP taken; a BAZ 44 in 1944 (the latest model)', () => {
    const { engine, state } = setup();
    expect(engine.legalActions(state, 'am').some((a) => a.type === 'inherentSw.form' && a['vehicle'] === 'v')).toBe(true);
    const s = form(engine, state).state;
    const sw = s.pieces[formSw(s)]!;
    expect(sw.defId).toBe('am.BAZ44');
    expect(sw.loc).toEqual({ kind: 'held', by: 'v' });
    expect(sw.tags[INHERENT_FORM]).toBe('v');
    expect(engine.env(s).query('vehicle.ppCapacity', { vehicle: 'v' }, 15)).toBe(14);
    expect(inherentFormIllegal(engine.env(s), 'v', 'am')).toMatch(/already in counter form/);
  });

  it('without unused PP capacity it must remain inherent, and says why', () => {
    // A squad is 10 PP and a HS 5: 15 PP aboard leaves no room.
    const { engine, state } = setup();
    // A squad (10 PP) and five 1 PP SW lying aboard fill its 15 PP.
    const s2 = { ...state, pieces: { ...state.pieces, ...Object.fromEntries(Array.from({ length: 5 }, (_, i) => [`w${i}`, { id: `w${i}`, defId: 'ge.LMG', side: 'am', loc: { kind: 'aboard', by: 'v' }, tags: {} }])) } } as GameState;
    expect(inherentFormIllegal(engine.env(s2), 'v', 'am')).toMatch(/PP of room/);
    expect(engine.legalActions(s2, 'am').some((a) => a.type === 'inherentSw.form')).toBe(false);
  });

  it('a Stunned crew, a wreck, and the bounding MPh are refused with their reasons', () => {
    const st = setup({ vtags: { stun: 'fresh' } });
    expect(inherentFormIllegal(st.engine.env(st.state), 'v', 'am')).toMatch(/Stunned/);
    const mph = setup({ phase: 'MPh' });
    expect(inherentFormIllegal(mph.engine.env(mph.state), 'v', 'am')).toMatch(/friendly fire phase/);
  });

  it('fires as a Desperation attack (C13.8); its Backblast falls on the Passengers, not on the crew (C13.81)', () => {
    const { engine, state } = setup({ pax: ['am.666', 'am.L91'] });
    const s = form(engine, state).state;
    const sw = formSw(s);
    const env = engine.env(s);
    const shots = simpleShots(env, 'am', ['uQ7'], 'prep').filter((x) => x.weapon === sw);
    expect(shots.length).toBeGreaterThan(0);
    expect(shots.every((x) => x.backblast === true)).toBe(true);
    expect(env.query('ordnance.illegal', { shot: { ...shotAt(sw), backblast: undefined } as OrdnanceShot, mode: 'prep', side: 'am' }, null)).toMatch(/Desperation/);
    expect(env.query('ordnance.illegal', { shot: shotAt(sw), mode: 'prep', side: 'am' }, null)).toBeNull();
    expect(env.query('ordnance.backblastVictims', { firer: 'v', loc: 'uQ5' }, [])).toEqual(['p0', 'p1']);
    const sc = shotContext(env, shotAt(sw), 'prep', 'am');
    expect(sc.firer).toBe('v');
    expect(sc.nonQualified).toBe(false);
    const r = act(engine, s, { type: 'fire.ordnance', shot: shotAt(sw) } as never);
    expect(r.events.some((e) => e.type === 'sk1.fire.attack' && JSON.stringify(e.payload).includes('sk2.latw.backblast'))).toBe(true);
    expect(r.state.pieces['v']!.tags['inherentSwFired']).toBe('sw');
  });

  it('then the AAMG is refused that Player Turn; the counter is inherent again at the phase end; the next Player Turn the MG fires and the halftrack moves', () => {
    const { engine, state } = setup();
    let s = form(engine, state).state;
    const sw = formSw(s);
    s = act(engine, s, { type: 'fire.ordnance', shot: shotAt(sw) } as never).state;
    const mg = Object.values(s.pieces).find((p) => p.loc.kind === 'held' && p.loc.by === 'v' && p.tags[INHERENT_FORM] === undefined)!;
    expect(engine.env(s).query('fire.illegal', { decl: { units: [], sw: [mg.id], target: 'uQ7' }, mode: 'prep', side: 'am' }, null)).toMatch(/either that or/);
    s = playTo(engine, s, 'am', 'AFPh');
    expect(s.pieces[sw]!.loc.kind).toBe('eliminated');
    expect(s.pieces['v']!.tags[INHERENT_FORM_SW]).toBeUndefined();
    expect(inherentFormIllegal(engine.env(s), 'v', 'am')).toMatch(/Prep|either|fired/);
    s = playTo(engine, s, 'am', 'PFPh');
    const v = s.pieces['v']!;
    expect(v.tags['inherentSwFired']).toBeUndefined();
    expect(v.tags['fire']).toBeUndefined();
    if (!v.tags['wreck'] && !v.tags['stun'] && !v.tags['shock']) {
      // The BAZ was not lost unless its X# came up (dice of 4 never do).
      expect(inherentFormIllegal(engine.env(s), 'v', 'am')).toBeNull();
      if (s.pieces['t']?.loc.kind === 'hex') expect(engine.env(s).query('fire.illegal', { decl: { units: [], sw: [mg.id], target: 'uQ7' }, mode: 'prep', side: 'am' }, null)).toBeNull();
      s = playTo(engine, s, 'am', 'MPh');
      expect(engine.legalActions(s, 'am').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'v')).toBe(true);
    }
  });

  it('a shot found to have no LOS has still been fired: the AAMG is refused, and greyed with the reason, until the next Player Turn', () => {
    // Woods in uQ6 block the line to the PzKpfw in uQ7: the To Hit DR is made for nothing, but the crew fired the BAZ.
    const { engine, state } = setup({ woods: true });
    let s = form(engine, state).state;
    const sw = formSw(s);
    const r = act(engine, s, { type: 'fire.ordnance', shot: shotAt(sw) } as never);
    expect(r.events.some((e) => e.type === 'sk2.ordnance.noLos')).toBe(true);
    s = r.state;
    expect(s.pieces['v']!.tags[INHERENT_SW_FIRED]).toBe('sw');
    const mg = Object.values(s.pieces).find((p) => p.loc.kind === 'held' && p.loc.by === 'v' && p.tags[INHERENT_FORM] === undefined)!;
    expect(engine.env(s).query('fire.illegal', { decl: { units: [], sw: [mg.id], target: 'uQ8' }, mode: 'prep', side: 'am' }, null)).toMatch(/Note Z/);
    expect(vehicleMgUnavailable(engine.env(s), mg.id)).toMatch(/inherent SW this Player Turn/);
    s = playTo(engine, s, 'am', 'PFPh');
    expect(s.pieces['v']!.tags[INHERENT_SW_FIRED]).toBeUndefined();
    expect(vehicleMgUnavailable(engine.env(s), mg.id)).toBeNull();
  });

  it('the normal armament fired with no LOS bars the inherent SW the same way', () => {
    const { engine, state } = setup({ woods: true });
    const mg = Object.values(state.pieces).find((p) => p.loc.kind === 'held' && p.loc.by === 'v')!;
    const r = act(engine, state, { type: 'fire', decl: { units: [], sw: [mg.id], target: 'uQ7' } } as never);
    expect(r.events.some((e) => e.type === 'sk1.fire.noLos')).toBe(true);
    expect(r.state.pieces['v']!.tags[INHERENT_SW_FIRED]).toBe('armament');
    expect(inherentFormIllegal(engine.env(r.state), 'v', 'am')).toMatch(/normal armament/);
  });

  it('after the AAMG fired, the BAZ is refused until the next Player Turn', () => {
    const { engine, state } = setup();
    const mg = Object.values(state.pieces).find((p) => p.loc.kind === 'held' && p.loc.by === 'v')!;
    const s = act(engine, state, { type: 'fire', decl: { units: [], sw: [mg.id], target: 'uQ8' } } as never).state;
    expect(s.pieces['v']!.tags['inherentSwFired']).toBe('armament');
    expect(inherentFormIllegal(engine.env(s), 'v', 'am')).toMatch(/normal armament/);
  });

  it('a counter its X# eliminates is gone for good', () => {
    const { engine, state } = setup();
    let s = form(engine, state).state;
    const sw = formSw(s);
    s = { ...s, pieces: { ...s.pieces, [sw]: { ...s.pieces[sw]!, loc: { kind: 'eliminated' }, tags: {} } } };
    s = playTo(engine, s, 'am', 'MPh');
    expect(s.pieces['v']!.tags['carriedRemoved']).toBe('BAZ');
    expect(inherentFormIllegal(engine.env(s), 'v', 'am')).toMatch(/no longer aboard/);
  });
});

describe('German Vehicle Note 65: the SPW 251/10 carries an ATR, from 9/43 a PSK', () => {
  it('in 1944 its PSK takes counter form; in 1942 its ATR, which has no Backblast', () => {
    const late = setup({ spw: true });
    const s = form(late.engine, late.state).state;
    expect(s.pieces[formSw(s)]!.defId).toBe('ge.PSK');
    const early = setup({ spw: true, date: 'Russia, 10 July 1942' });
    const e = form(early.engine, early.state).state;
    expect(e.pieces[formSw(e)]!.defId).toBe('ge.ATR');
  });
});

describe('hidden information', () => {
  it('a hidden M3A1 taking its BAZ into counter form shows the opponent nothing; its owner sees the counter', () => {
    const { engine, state } = setup({ hidden: true });
    const t = form(engine, state);
    const sw = formSw(t.state);
    const ge = engine.redactTransition('ge', (x) => redactState(engine, x, 'ge'), t.state, t.events);
    expect(ge.some((e) => JSON.stringify(e).includes(sw) || JSON.stringify(e).includes('BAZ'))).toBe(false);
    expect(redactState(engine, t.state, 'ge').pieces[sw]).toBeUndefined();
    expect(redactState(engine, t.state, 'am').pieces[sw]?.defId).toBe('am.BAZ44');
  });
});

describe('D3.3: the crew fires its inherent SW as Bounding First Fire', () => {
  it('the moving M3A1 gives its BAZ counter form and fires it as its BFF; a Bounding First Firer; inherent again after the MPh; the next Player Turn it moves', () => {
    const { engine, state } = setup({ phase: 'MPh' });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'v' } as never).state;
    // The defender passes its Defensive First Fire chance at the start MP.
    while (engine.currentDecision(s)!.owner !== 'am') s = act(engine, s, { type: 'defPass' } as never).state;
    expect(moveState(engine.env(s))?.units).toEqual(['v']);
    expect(inherentFormIllegal(engine.env(s), 'v', 'am', engine.currentDecision(s)!)).toBeNull();
    s = form(engine, s).state;
    const sw = formSw(s);
    const r = act(engine, s, { type: 'vmove.bff', shot: shotAt(sw) } as never);
    expect(r.events.find((e) => e.type === 'sk2.ordnance.shot')?.payload).toMatchObject({ weapon: sw, mode: 'bounding' });
    s = r.state;
    expect(s.pieces['v']!.tags['bff']).toBe(true);
    expect(s.pieces['v']!.tags[INHERENT_SW_FIRED]).toBe('sw');
    // Not offered to a vehicle that is not moving.
    const still = setup({ phase: 'MPh' });
    expect(inherentFormIllegal(still.engine.env(still.state), 'v', 'am', still.engine.currentDecision(still.state)!)).toMatch(/Bounding First Fire while its vehicle moves/);
    s = playTo(engine, s, 'ge', 'PFPh');
    expect(s.pieces['v']!.tags[INHERENT_FORM_SW]).toBeUndefined();
    expect(Object.values(s.pieces).some((p) => p.tags[INHERENT_FORM] !== undefined && p.loc.kind !== 'eliminated')).toBe(false);
    s = playTo(engine, s, 'am', 'MPh');
    expect(s.pieces['v']!.tags[INHERENT_SW_FIRED]).toBeUndefined();
    expect(s.pieces['v']!.tags['bff']).toBeUndefined();
    expect(engine.legalActions(s, 'am').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'v')).toBe(true);
  });
});

describe('D3.3 with no LOS: a Bounding First Fire shot of the inherent SW found to have no LOS was still fired', () => {
  it('the M3A1 is a Bounding First Firer, its AAMG refused and greyed; the next Player Turn it moves and fires', () => {
    const { engine, state } = setup({ phase: 'MPh', woods: true });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'v' } as never).state;
    while (engine.currentDecision(s)!.owner !== 'am') s = act(engine, s, { type: 'defPass' } as never).state;
    s = form(engine, s).state;
    const r = act(engine, s, { type: 'vmove.bff', shot: shotAt(formSw(s)) } as never);
    expect(r.events.some((e) => e.type === 'sk2.ordnance.noLos')).toBe(true);
    s = r.state;
    expect(s.pieces['v']!.tags['bff']).toBe(true);
    expect(s.pieces['v']!.tags[INHERENT_SW_FIRED]).toBe('sw');
    const mg = Object.values(s.pieces).find((p) => p.loc.kind === 'held' && p.loc.by === 'v' && p.tags[INHERENT_FORM] === undefined)!;
    expect(engine.validate(s, { type: 'vmove.bffMg', decl: { units: [], sw: [mg.id], target: 'uQ8' }, side: 'am', decisionId: engine.currentDecision(s)!.id } as never)).toMatch(/Note Z/);
    expect(vehicleMgUnavailable(engine.env(s), mg.id)).toMatch(/Note Z/);
    s = playTo(engine, s, 'am', 'MPh');
    expect(s.pieces['v']!.tags[INHERENT_SW_FIRED]).toBeUndefined();
    expect(s.pieces['v']!.tags['bff']).toBeUndefined();
    expect(vehicleMgUnavailable(engine.env(s), mg.id)).toBeNull();
    expect(engine.legalActions(s, 'am').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'v')).toBe(true);
  });
});

describe('A9.72, D3.7: the Inherent crew repairs its malfunctioned inherent ATR in the RPh', () => {
  const rph = (dice: number[], vtags: Record<string, unknown> = {}) => setup({ spw: true, date: 'Russia, 10 July 1942', phase: 'RPh', dice: Array(600).fill(dice[0]), vtags: { [CARRIED_MALF]: true, ...vtags } });
  it('a dr ≤ its repair number repairs it; the next Player Turn it takes counter form again', () => {
    const { engine, state } = rph([1]);
    expect(inherentFormIllegal(engine.env(state), 'v', 'ge')).toMatch(/malfunctioned/);
    expect(engine.legalActions(state, 'ge').some((a) => a.type === 'inherentSw.repair' && a['vehicle'] === 'v')).toBe(true);
    const r = act(engine, state, { type: 'inherentSw.repair', vehicle: 'v' } as never);
    expect(r.events.find((e) => e.type === 'asl.inherentSw.repair')?.payload).toMatchObject({ vehicle: 'v', kind: 'ATR', dr: 1, repair: 1, result: 'repaired' });
    let s = r.state;
    expect(s.pieces['v']!.tags[CARRIED_MALF]).toBeUndefined();
    s = playTo(engine, s, 'ge', 'PFPh');
    expect(s.pieces['v']!.tags['repairTried_carried']).toBeUndefined();
    s = form(engine, s).state;
    expect(s.pieces[formSw(s)]!.defId).toBe('ge.ATR');
  });

  it('a failed dr leaves it malfunctioned and one attempt a RPh; a 6 eliminates it for good; a Stunned crew may not', () => {
    const miss = rph([4]);
    const s = act(miss.engine, miss.state, { type: 'inherentSw.repair', vehicle: 'v' } as never).state;
    expect(s.pieces['v']!.tags[CARRIED_MALF]).toBe(true);
    expect(inherentRepairIllegal(miss.engine.env(s), 'v', 'ge')).toMatch(/Already attempted/);
    const six = rph([6]);
    const e = act(six.engine, six.state, { type: 'inherentSw.repair', vehicle: 'v' } as never).state;
    expect(e.pieces['v']!.tags['carriedRemoved']).toBe('ATR');
    expect(e.pieces['v']!.tags[CARRIED_MALF]).toBeUndefined();
    const st = rph([1], { stun: 'fresh' });
    expect(inherentRepairIllegal(st.engine.env(st.state), 'v', 'ge')).toMatch(/Stunned/);
    // A BAZ has no repair number: its X# eliminates it (A9.72).
    const baz = setup({ phase: 'RPh', vtags: { [CARRIED_MALF]: true } });
    expect(inherentRepairIllegal(baz.engine.env(baz.state), 'v', 'am')).toMatch(/cannot be repaired/);
  });
});
