import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule, Scalar } from '@asl/engine';
import type { CounterDef, OrdnanceShot, VehicleDef } from '../../src';
import { aslCoreModules, panzerfaustModule, piecesModule, shotContext, simpleShots, turnModule, vehicleMgDefs } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, playTo, RU_VS_GE, type PieceSpec } from '../fixtures';

/*
 * Passengers firing ordnance SW from inside their vehicle (ASLRB D6.1, D6.22, C13.8, C13.81; Q&A [VFTT #9] to C5.35, C13.8
 * & D6.1): a German squad with a BAZ aboard a CE SPW 251/1 (an armored halftrack) or an Opel truck in uQ5, a Russian T-34 in
 * uQ7.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GE_RU = { ...RU_VS_GE, firstSide: 'ge' };
const counters: Record<string, CounterDef> = {
  ...Object.fromEntries(vehicleMgDefs(COUNTERS['ge.spw2511'] as VehicleDef).map((d) => [d.id, d as CounterDef])),
  // The U.S. RCL SW as imported (ASLRB C12, U.S. Ordnance Notes).
  'am.RCL57': { id: 'am.RCL57', nationality: 'am', kind: 'sw', type: 'RCL', ordnance: { caliber: 57 }, fp: 0, range: 0, pp: 3, rof: 1, b: 11, repair: 1, removeOnRepair6: true } as CounterDef,
  'am.RCL75': { id: 'am.RCL75', nationality: 'am', kind: 'sw', type: 'RCL', ordnance: { caliber: 75 }, fp: 0, range: 0, pp: 5, rof: 1, repair: 1, removeOnRepair6: true } as CounterDef,
};
const T34: PieceSpec = { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'uQ7', tags: { vca: 0, ca: 0 } };

function setup(opts: { vehicle?: string; weapon?: string; rider?: boolean; vtags?: Record<string, Scalar>; phase?: string; foot?: boolean } = {}) {
  const pieces: PieceSpec[] = [
    { id: 'v', def: opts.vehicle ?? 'ge.spw2511', side: 'ge', hex: 'uQ5', tags: { vca: 1, ce: true, ...(opts.vtags ?? {}) } },
    { id: 'p', def: 'ge.467', side: 'ge', aboard: 'v' },
    { id: 'w', def: opts.weapon ?? 'ge.BAZ43', side: 'ge', heldBy: 'p' },
    { id: 'p2', def: 'ge.467', side: 'ge', aboard: 'v' },
    ...(opts.foot ? [{ id: 'f', def: 'ge.467', side: 'ge', hex: 'uQ5' }] : []),
    T34,
  ];
  const g = makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, counters, startPhase: opts.phase ?? 'PFPh', seed: 'po', pieces, dice: Array(400).fill(4) });
  let state = g.state;
  if (opts.rider) state = { ...state, pieces: { ...state.pieces, p: { ...state.pieces['p']!, loc: { kind: 'aboard', by: 'v', as: 'rider' } } } };
  return { engine: g.engine, state };
}
const shotsOf = (engine: Engine, s: GameState) => simpleShots(engine.env(s), 'ge', ['uQ7'], 'prep').filter((x) => x.weapon === 'w');
const illegal = (engine: Engine, s: GameState, shot: Partial<OrdnanceShot>, mode = 'prep' as const) =>
  engine.env(s).query('ordnance.illegal', { shot: { weapon: 'w', target: 'uQ7', targetType: 'VTT', ...shot } as OrdnanceShot, mode, side: 'ge' }, null);
const thTrace = (engine: Engine, s: GameState, mode: 'prep' | 'final' | 'advancing') => {
  const env = engine.env(s);
  const sc = shotContext(env, { weapon: 'w', target: 'uQ7', targetType: 'VTT', backblast: true }, mode, 'ge');
  return { drm: env.explain('ordnance.thDrm', sc, 0).trace.filter((t) => t.before !== t.after && !t.suppressedBy).map((t) => [t.id, (t.after as number) - (t.before as number)]), extra: env.query('ordnance.thExtra', { sc, dice: [3, 5] }, 0) };
};

describe('D6.1, C13.8: a Passenger\'s BAZ fires only with the Desperation penalty; a PIAT normally; a Rider\'s not at all', () => {
  it('only the Desperation shots are offered, and the engine takes only them', () => {
    const { engine, state } = setup();
    const shots = shotsOf(engine, state);
    expect(shots.length).toBeGreaterThan(0);
    expect(shots.every((x) => x.backblast === true)).toBe(true);
    expect(illegal(engine, state, {})).toMatch(/Desperation/);
    expect(illegal(engine, state, { backblast: true })).toBeNull();
  });

  it('C12.23: the U.S. 57mm RCL fires as the BAZ does, only as a Desperation attack; the 75mm RCL never', () => {
    const rcl57 = setup({ weapon: 'am.RCL57' });
    expect(illegal(rcl57.engine, rcl57.state, {})).toMatch(/Desperation/);
    expect(illegal(rcl57.engine, rcl57.state, { backblast: true })).toBeNull();
    const rcl75 = setup({ weapon: 'am.RCL75' });
    expect(illegal(rcl75.engine, rcl75.state, {})).toMatch(/C12.23/);
  });

  it('a PIAT fires without it; a Rider fires no SW (D6.22); a BU halftrack\'s Passenger is refused (D6.61)', () => {
    const piat = setup({ weapon: 'br.PIAT' });
    expect(illegal(piat.engine, piat.state, {})).toBeNull();
    expect(shotsOf(piat.engine, piat.state).every((x) => x.backblast === undefined)).toBe(true);
    const rider = setup({ vehicle: 'ru.T34M43', rider: true });
    expect(illegal(rider.engine, rider.state, {})).toMatch(/Riders may not use SW/);
    const bu = setup({ vtags: { ce: false } });
    expect(illegal(bu.engine, bu.state, { backblast: true })).toMatch(/must be CE/);
  });

  it('the Backblast attack falls on the vehicle\'s Passengers, not the squad on foot beside it (C13.81)', () => {
    const { engine, state } = setup({ foot: true });
    const env = engine.env(state);
    expect(env.query('ordnance.backblastVictims', { firer: 'p', loc: 'uQ5' }, [])).toEqual(['p', 'p2']);
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'w', target: 'uQ7', targetType: 'VTT', backblast: true } } as never);
    const bb = r.events.find((e) => e.type === 'sk1.fire.attack' && JSON.stringify(e.payload).includes('sk2.latw.backblast'));
    expect(bb).toBeDefined();
  });
});

describe('Q&A to C5.35: Case C as a NT Gun, C4 and Mounted Fire', () => {
  it('a truck Passenger takes +2 Mounted Fire; an armored halftrack\'s does not', () => {
    const truck = setup({ vehicle: 'ge.opel' });
    expect(thTrace(truck.engine, truck.state, 'prep').drm).toContainEqual(['asl.prcOrdnance.mounted', 2]);
    const ht = setup();
    expect(thTrace(ht.engine, ht.state, 'prep').drm.map((x) => x[0])).not.toContain('asl.prcOrdnance.mounted');
    expect(thTrace(ht.engine, ht.state, 'prep').extra).toBe(0);
  });

  it('from a Motion vehicle: Case C +5 (NT, the first row outside its MPh) and the lower dr again (C4)', () => {
    const { engine, state } = setup({ vtags: { motion: true }, phase: 'DFPh' });
    const tr = thTrace(engine, state, 'final');
    expect(tr.drm).toContainEqual(['asl.prcOrdnance.caseC', 5]);
    expect(tr.extra).toBe(3);
  });
});

describe('a Passenger\'s Desperation shot across the turn', () => {
  it('the next German Player Turn the Passengers fire again and the halftrack moves', () => {
    const { engine, state } = setup();
    let s = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'w', target: 'uQ7', targetType: 'VTT', backblast: true } } as never).state;
    s = playTo(engine, s, 'ru', 'MPh');
    s = playTo(engine, s, 'ge', 'PFPh');
    for (const id of ['p', 'w', 'v']) if (s.pieces[id]) expect(s.pieces[id]!.tags['fire']).toBeUndefined();
    if (s.pieces['w']?.loc.kind === 'held' && s.pieces['p']?.loc.kind === 'aboard' && !s.pieces['p'].tags['broken'] && s.pieces['t']?.loc.kind === 'hex')
      expect(illegal(engine, s, { backblast: true })).toBeNull();
    s = playTo(engine, s, 'ge', 'MPh');
    if (s.pieces['v'] && !s.pieces['v'].tags['wreck']) expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'v')).toBe(true);
  });
});

describe('D6.1, C13.3, C13.8: a Passenger\'s Panzerfaust, a SCW fired only as a Desperation attack', () => {
  const PF_SCENARIO = { ...GE_RU, date: '10 October 1944', month: 10 };
  // Two German squads in the OB, an enemy AFV in play (C13.31), without an OB set up on the map.
  const pfCount: RuleModule = {
    id: 'test.pfCount',
    install(r) {
      r.contribute({ id: 'test.pfCount.units', query: 'pf.capUnits', apply: () => 2 });
      r.contribute({ id: 'test.pfCount.afv', query: 'pf.needsEnemyAfv', apply: () => false });
    },
  };
  const pfSetup = (opts: { rider?: boolean; vtags?: Record<string, Scalar> } = {}) => {
    const pieces: PieceSpec[] = [
      { id: 'v', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 1, ...(opts.vtags ?? {}) } },
      { id: 'p', def: 'ge.467', side: 'ge', aboard: 'v' },
      { id: 'p2', def: 'ge.467', side: 'ge', aboard: 'v' },
      { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'uQ6', tags: { vca: 0, ca: 0 } },
    ];
    const g = makeEngine({ board: 'u', scenario: PF_SCENARIO as never, modules: ASL, extra: [panzerfaustModule, pfCount], counters, startPhase: 'PFPh', seed: 'pf', pieces, dice: Array(400).fill(2) });
    let state = g.state;
    if (opts.rider) state = { ...state, pieces: { ...state.pieces, p: { ...state.pieces['p']!, loc: { kind: 'aboard', by: 'v', as: 'rider' } } } };
    return { engine: g.engine, state };
  };
  const pfLegal = (engine: Engine, s: GameState) => engine.legalActions(s, 'ge').filter((a) => a.type === 'fire.pf' && (a['pf'] as { unit: string }).unit === 'p');
  const pf = (backblast?: boolean) => ({ type: 'fire.pf', pf: { unit: 'p', target: 'uQ6', targetType: 'VTT', ...(backblast !== undefined ? { backblast } : {}) } });

  it('offered and taken only as the Desperation attack; a Rider may not; the shot takes Mounted Fire', () => {
    const { engine, state } = pfSetup();
    const offered = pfLegal(engine, state);
    expect(offered.length).toBeGreaterThan(0);
    expect(offered.every((a) => (a['pf'] as { backblast?: boolean }).backblast === true)).toBe(true);
    expect(() => act(engine, state, pf() as never)).toThrow(/Desperation/);
    const rider = pfSetup({ rider: true });
    expect(pfLegal(rider.engine, rider.state)).toEqual([]);
    expect(() => act(rider.engine, rider.state, pf(true) as never)).toThrow(/Riders may not use SW/);
    const r = act(engine, state, pf(true) as never);
    expect(r.events.some((e) => e.type === 'sk3.pf.check' && (e.payload as { result: string }).result === 'pf')).toBe(true);
    expect(JSON.stringify(r.events)).toContain('asl.prcOrdnance.mounted');
    // The Backblast attack on the Passengers (C13.81).
    expect(r.events.some((e) => e.type === 'sk1.fire.attack' && JSON.stringify(e.payload).includes('sk2.latw.backblast'))).toBe(true);
  });

  it('the next German Player Turn the Passengers may try again and the truck moves', () => {
    const { engine, state } = pfSetup();
    let s = act(engine, state, pf(true) as never).state;
    expect(s.pieces['p']?.tags['firedSw'] ?? s.pieces['p']?.tags['fire']).toBeTruthy();
    s = playTo(engine, s, 'ru', 'MPh');
    s = playTo(engine, s, 'ge', 'PFPh');
    for (const id of ['p', 'v']) if (s.pieces[id]) expect(s.pieces[id]!.tags['fire']).toBeUndefined();
    if (s.pieces['p']?.loc.kind === 'aboard' && !s.pieces['p'].tags['broken'] && !s.pieces['p'].tags['pinned'] && s.pieces['t']?.loc.kind === 'hex' && !s.pieces['t'].tags['wreck'])
      expect(pfLegal(engine, s).length).toBeGreaterThan(0);
    s = playTo(engine, s, 'ge', 'MPh');
    if (s.pieces['v'] && !s.pieces['v'].tags['wreck']) expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'v')).toBe(true);
  });
});
