import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule, Scalar } from '@asl/engine';
import type { AlRecord, CounterDef, FireDeclaration, SmcDef, VehicleDef } from '../../src';
import { AL_EXT, aslCoreModules, piecesModule, simpleDeclarations, turnModule, vehicleMgDefs } from '../../src';
import { attackFp, buildAttack } from '../../src/sk1/fire';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, playTo, RU_VS_GE, type PieceSpec } from '../fixtures';

/*
 * Fire Groups of Carriers/armored halftracks with Infantry and Passengers, of any vehicle with its own Passengers, and their
 * direction by a leader on foot, a Passenger leader and an Armor Leader (ASLRB D6.64, D6.65, D3.44; Q&A [K33] to D6.64, to
 * A7.53 & D6.6, to D3.4 & D6.65).
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GE_RU = { ...RU_VS_GE, firstSide: 'ge' };
// A truck carrying a MG, and Carrier A (BMG 2, Always CE).
const MG_TRUCK = { id: 'ge.mgTruck', nationality: 'ge', name: 'MG truck', kind: 'vehicle', tracked: false, movementType: 'truck', mp: 28, groundPressure: 'normal', unarmored: true, af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'normal', mg: { bmg: 2 }, cs: 8, ceDrm: 0, crewMorale: 7, cvp: 0, pp: 12 } as VehicleDef;
const CARRIER_A = { id: 'ge.carra', nationality: 'ge', name: 'Carrier A', kind: 'vehicle', tracked: true, pp: 4, tow: 10, mp: 16, groundPressure: 'low', af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'verySmall', mg: { bmg: 2 }, maMg: { mg: 'bmg', rof: 1 }, cs: 3, alwaysCe: true, vehicleClass: 'APC', openTopped: true, ceDrm: 2, crewMorale: 8, cvp: 0 } as VehicleDef;
const AL91: SmcDef = { id: 'ge.al91', nationality: 'ge', kind: 'leader', morale: 9, brokenMorale: 9, leadership: -1, selfRally: true, noBrokenSide: true, armorLeader: true };
const counters: Record<string, CounterDef> = Object.fromEntries([MG_TRUCK, CARRIER_A, AL91, ...vehicleMgDefs(MG_TRUCK), ...vehicleMgDefs(CARRIER_A), ...vehicleMgDefs(COUNTERS['ge.spw2511'] as VehicleDef)].map((d) => [d.id, d as CounterDef]));

function setup(pieces: PieceSpec[], opts: { phase?: string; riders?: string[]; al?: string } = {}) {
  const g = makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, counters, startPhase: opts.phase ?? 'PFPh', seed: 'fg', pieces: [...pieces, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ7' }], dice: Array(400).fill(4) });
  const all = { ...g.state.pieces };
  for (const id of opts.riders ?? []) {
    const p = all[id]!;
    if (p.loc.kind === 'aboard') all[id] = { ...p, loc: { kind: 'aboard', by: p.loc.by, as: 'rider' } };
  }
  let state: GameState = { ...g.state, pieces: all };
  if (opts.al) state = { ...state, ext: { ...state.ext, [AL_EXT]: { records: [{ id: '0:1', side: 'ge', def: 'ge.al91', force: 0, vehicle: opts.al } as AlRecord] } } };
  return { engine: g.engine, state };
}
/** The MG piece of `kind` held by vehicle `v`. */
const mgOf = (s: GameState, v: string, kind: string) => Object.values(s.pieces).find((p) => p.loc.kind === 'held' && p.loc.by === v && p.id.includes(kind))!.id;
const tag = (s: GameState, id: string, tags: Record<string, Scalar>): GameState => ({ ...s, pieces: { ...s.pieces, [id]: { ...s.pieces[id]!, tags: { ...s.pieces[id]!.tags, ...tags } } } });
const illegal = (engine: Engine, s: GameState, decl: Partial<FireDeclaration>, mode = 'prep' as const) =>
  engine.env(s).query('fire.illegal', { decl: { units: [], sw: [], target: 'uQ7', ...decl } as FireDeclaration, mode, side: 'ge' }, null);
const drmOf = (engine: Engine, s: GameState, decl: Partial<FireDeclaration>) => {
  const env = engine.env(s);
  return env.query('fire.drm', { attack: buildAttack(env, { units: [], sw: [], target: 'uQ7', ...decl } as FireDeclaration, 'prep', 'ge') }, 0);
};
const fp = (engine: Engine, s: GameState, decl: Partial<FireDeclaration>) => {
  const env = engine.env(s);
  return attackFp(env, buildAttack(env, { units: [], sw: [], target: 'uQ7', ...decl } as FireDeclaration, 'prep', 'ge'));
};

/** `s` with vehicle `v` faced so its bow MG `mg` bears on the target. */
const faced = (engine: Engine, s: GameState, v: string, mg: string) => tag(s, v, { vca: [0, 1, 2, 3, 4, 5].find((vca) => !illegal(engine, tag(s, v, { vca }), { sw: [mg] }))! });
const SPW = (tags: Record<string, Scalar> = { ce: true }): PieceSpec => ({ id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'uQ5', tags: { vca: 1, ...tags } });
const FOOT: PieceSpec = { id: 'f', def: 'ge.467', side: 'ge', hex: 'uQ5' };

describe('D6.64: a CE Carrier/armored halftrack\'s MGs in a Fire Group with Infantry', () => {
  it('the CE SPW 251/1\'s AAMG joins the squad beside it: 3 + 4 FP', () => {
    const { engine, state } = setup([SPW(), FOOT]);
    const aamg = mgOf(state, 'ht', 'aamg');
    expect(illegal(engine, state, { units: ['f'], sw: [aamg] })).toBeNull();
    expect(fp(engine, state, { units: ['f'], sw: [aamg] })).toBe(7);
  });

  it('the squad in the next hex joins it too (A7.5); a BU halftrack, and a tank\'s BMG, join no Fire Group', () => {
    const adj = setup([SPW(), { ...FOOT, hex: 'uQ6' }]);
    expect(illegal(adj.engine, adj.state, { units: ['f'], sw: [mgOf(adj.state, 'ht', 'aamg')] })).toBeNull();
    const bu = setup([SPW({}), FOOT]);
    expect(illegal(bu.engine, bu.state, { units: ['f'], sw: [mgOf(bu.state, 'ht', 'aamg')] })).toMatch(/only while CE/);
    const pz = setup([{ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uQ5', tags: { vca: 1, ca: 1 } }, FOOT]);
    expect(illegal(pz.engine, pz.state, { units: ['f'], sw: [mgOf(pz.state, 'pz', 'bmg')] })).toMatch(/Only a Carrier or armored halftrack/);
  });

  it('two CE halftracks\' MGs and a CE halftrack\'s Passengers form one Fire Group; a truck\'s Passenger may not join it', () => {
    const { engine, state } = setup([SPW(), { id: 'ht2', def: 'ge.spw2511', side: 'ge', hex: 'uQ5', tags: { vca: 1, ce: true } }, { id: 'p', def: 'ge.467', side: 'ge', aboard: 'ht' }, FOOT]);
    expect(illegal(engine, state, { units: ['f', 'p'], sw: [mgOf(state, 'ht', 'aamg'), mgOf(state, 'ht2', 'aamg')] })).toBeNull();
    const t = setup([SPW(), { id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 1 } }, { id: 'tp', def: 'ge.467', side: 'ge', aboard: 'tr' }]);
    expect(illegal(t.engine, t.state, { units: ['tp'], sw: [mgOf(t.state, 'ht', 'aamg')] })).toMatch(/A Passenger forms a Fire Group only/);
  });

  it('Q&A to D6.64: any vehicle fires its MG with its own Passengers, but not with Infantry on foot', () => {
    const g = setup([{ id: 'tr', def: 'ge.mgTruck', side: 'ge', hex: 'uQ5', tags: { vca: 1 } }, { id: 'p', def: 'ge.467', side: 'ge', aboard: 'tr' }, FOOT]);
    const mg = mgOf(g.state, 'tr', 'bmg');
    const { engine } = g;
    const state = faced(engine, g.state, 'tr', mg);
    expect(illegal(engine, state, { units: ['p'], sw: [mg] })).toBeNull();
    expect(illegal(engine, state, { units: ['f'], sw: [mg] })).toMatch(/Only a Carrier or armored halftrack/);
  });

  it('Riders: with their vehicle\'s AAMG, never its BMG; a Carrier\'s Riders with its MG and anyone', () => {
    const t34 = setup([{ id: 't', def: 'ru.T34M43', side: 'ge', hex: 'uQ5', tags: { vca: 1, ca: 1 } }, { id: 'rd', def: 'ge.467', side: 'ge', aboard: 't' }], { riders: ['rd'] });
    expect(illegal(t34.engine, t34.state, { units: ['rd'], sw: [mgOf(t34.state, 't', 'bmg')] })).toMatch(/Riders form a Fire Group only/);
    const c0 = setup([{ id: 'c', def: 'ge.carra', side: 'ge', hex: 'uQ5', tags: { vca: 1 } }, { id: 'rd', def: 'ge.467', side: 'ge', aboard: 'c' }, FOOT], { riders: ['rd'] });
    const c = { engine: c0.engine, state: faced(c0.engine, c0.state, 'c', mgOf(c0.state, 'c', 'bmg')) };
    expect(illegal(c.engine, c.state, { units: ['rd', 'f'], sw: [mgOf(c.state, 'c', 'bmg')] })).toBeNull();
    // Without its Carrier's MG the Rider forms no FG with the squad on foot.
    expect(illegal(c.engine, c.state, { units: ['rd', 'f'] })).toMatch(/Riders form a Fire Group only/);
  });

  it('simpleDeclarations offers the squad with the CE halftrack\'s AAMG, never with a BU one\'s', () => {
    const { engine, state } = setup([SPW(), FOOT]);
    const aamg = mgOf(state, 'ht', 'aamg');
    expect(simpleDeclarations(engine.env(state), 'ge', ['uQ7'], 'prep').some((d) => d.units.includes('f') && d.sw.includes(aamg))).toBe(true);
    const bu = setup([SPW({}), FOOT]);
    expect(simpleDeclarations(bu.engine.env(bu.state), 'ge', ['uQ7'], 'prep').some((d) => d.units.includes('f') && d.sw.includes(mgOf(bu.state, 'ht', 'aamg')))).toBe(false);
  });
});

describe('D6.65: who directs a halftrack\'s Fire Group', () => {
  it('a leader on foot directs the CE halftrack\'s MG with the squad, or alone (Q&A to A7.53 & D6.6); never a tank\'s BMG', () => {
    const { engine, state } = setup([SPW(), FOOT, { id: 'l', def: 'ge.L81', side: 'ge', hex: 'uQ5' }]);
    const aamg = mgOf(state, 'ht', 'aamg');
    expect(illegal(engine, state, { units: ['f'], sw: [aamg], directors: ['l'] })).toBeNull();
    expect(drmOf(engine, state, { units: ['f'], sw: [aamg], directors: ['l'] })).toBe(-1);
    expect(illegal(engine, state, { sw: [aamg], directors: ['l'] })).toBeNull();
    const pz = setup([{ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uQ5', tags: { vca: 1, ca: 1 } }, { id: 'l', def: 'ge.L81', side: 'ge', hex: 'uQ5' }]);
    expect(illegal(pz.engine, pz.state, { sw: [mgOf(pz.state, 'pz', 'bmg')], directors: ['l'] })).toMatch(/directs only the MGs of a CE Carrier or armored halftrack/);
  });

  it('a Passenger leader directs the halftrack\'s MG only with other Passengers\' fire (Q&A to D3.4 & D6.65)', () => {
    const { engine, state } = setup([SPW(), { id: 'p', def: 'ge.467', side: 'ge', aboard: 'ht' }, { id: 'pl', def: 'ge.L81', side: 'ge', aboard: 'ht' }]);
    const aamg = mgOf(state, 'ht', 'aamg');
    expect(illegal(engine, state, { sw: [aamg], directors: ['pl'] })).toMatch(/only in a Fire Group with other Passengers/);
    expect(illegal(engine, state, { units: ['p'], sw: [aamg], directors: ['pl'] })).toBeNull();
  });

  it('a CE Armor Leader directs his halftrack\'s FG with other units\' FP (D3.44, D6.65), nor while BU', () => {
    const { engine, state } = setup([SPW(), FOOT], { al: 'ht' });
    const aamg = mgOf(state, 'ht', 'aamg');
    expect(illegal(engine, state, { units: ['f'], sw: [aamg], armorLeader: true })).toBeNull();
    expect(drmOf(engine, state, { units: ['f'], sw: [aamg], armorLeader: true })).toBe(-1);
    expect(drmOf(engine, state, { units: ['f'], sw: [aamg] })).toBe(0);
    // The SPW 251/1's AAMG is its MA: alone it takes his direction as a MA MG (D3.44).
    expect(illegal(engine, state, { sw: [aamg], armorLeader: true })).toBeNull();
    const bu = setup([SPW({}), FOOT], { al: 'ht' });
    expect(illegal(bu.engine, bu.state, { units: ['f'], sw: [aamg], armorLeader: true })).toMatch(/CE/);
    expect(illegal(engine, state, { units: ['f'], armorLeader: true })).toMatch(/Armor Leader directs only/);
  });
});

describe('D6.64 across turns: the halftrack\'s FG fires, and next Player Turn both fire and move as before', () => {
  it('Prep Fire with the squad; the markers come off; next turn the halftrack moves and the squad fires', () => {
    const { engine, state } = setup([SPW(), FOOT]);
    const aamg = mgOf(state, 'ht', 'aamg');
    let s = act(engine, state, { type: 'fire', decl: { units: ['f'], sw: [aamg], target: 'uQ7' } } as never).state;
    expect(s.pieces['f']!.tags['fire']).toBe('prep');
    expect(s.pieces[aamg]!.tags['fire']).toBe('prep');
    s = playTo(engine, s, 'ru', 'MPh');
    s = playTo(engine, s, 'ge', 'PFPh');
    expect(s.pieces['f']!.tags['fire']).toBeUndefined();
    expect(s.pieces[aamg]!.tags['fire']).toBeUndefined();
    s = tag(s, 'ht', { ce: true });
    expect(illegal(engine, s, { units: ['f'], sw: [aamg] })).toBeNull();
    s = playTo(engine, s, 'ge', 'MPh');
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start' && (a as { vehicle?: string }).vehicle === 'ht')).toBe(true);
  });
});
