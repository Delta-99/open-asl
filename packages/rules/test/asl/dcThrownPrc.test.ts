import { describe, expect, it } from 'vitest';
import type { Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CAV_HORSE, aslCoreModules, dcThrowerChoices, piecesModule, simpleDeclarations, turnModule, vehicleMgDefs, type CounterDef, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, RU_VS_GE, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * A DC Thrown from a vehicle or by Cavalry (ASLRB A23.6, D6.1, D2.42, A13.4, D15.6): a German 4-6-7 Passenger with a DC in a
 * SPW 251/1 (an armored halftrack) in uM5, a Russian 4-4-7 in uM6. "+3 if Thrown from a non-stopped/Motion vehicle or by
 * Cavalry", the Thrower's Location "+4"; "A DC Thrown from an AFV does not affect it, but does attack any Vulnerable PRC of
 * that AFV".
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const counters: Record<string, CounterDef> = {
  ...Object.fromEntries(vehicleMgDefs(COUNTERS['ge.spw2511'] as VehicleDef).map((d) => [d.id, d as CounterDef])),
  'x.horse3': { id: 'x.horse3', nationality: 'x', kind: 'horse', size: 3, mf: 12 } as CounterDef,
};

function setup(opts: { vtags?: Record<string, unknown>; phase?: string; first?: string; cavalry?: boolean } = {}) {
  const pieces: PieceSpec[] = opts.cavalry
    ? [
        { id: 'hz', def: 'x.horse3', side: 'ge', hex: 'uM5' },
        { id: 'g', def: 'ge.467', side: 'ge', hex: 'uM5', tags: { [CAV_HORSE]: 'hz' } },
        { id: 'dc', def: 'ge.DC', side: 'ge', heldBy: 'g' },
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uM6' },
      ]
    : [
        { id: 'v', def: 'ge.spw2511', side: 'ge', hex: 'uM5', tags: { vca: 1, ce: true, ...(opts.vtags ?? {}) } as never },
        { id: 'g', def: 'ge.467', side: 'ge', aboard: 'v' },
        { id: 'dc', def: 'ge.DC', side: 'ge', heldBy: 'g' },
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uM6' },
      ];
  const g = makeEngine({ board: 'u', scenario: { ...RU_VS_GE, firstSide: opts.first ?? 'ge' }, modules: ASL, counters, startPhase: opts.phase ?? 'PFPh', seed: 'dcp', pieces, dice: [...Array(40).fill(4)] });
  return { engine: g.engine, state: g.state };
}
const decl = { units: [], sw: ['dc'], target: 'uM6', dcThrow: 'g' };
const illegal = (engine: Engine, s: GameState, mode = 'prep') => engine.env(s).query('fire.illegal', { decl: decl as never, mode: mode as never, side: 'ge' }, null);
const attacks = (events: LoggedEvent[]) => events.filter((e) => e.type === 'sk1.fire.attack').map((e) => e.payload as { attack: { dcThrown?: { loc: string } }; explain?: { label?: string }[] });
const labelsOf = (events: LoggedEvent[], loc: 'target' | 'thrower') => (attacks(events).find((a) => a.attack.dcThrown?.loc === loc)?.explain ?? []).map((n) => n.label ?? '');

describe('A23.6, D6.1: a Passenger Throws a DC from its vehicle', () => {
  it('a CE Passenger of a stopped SPW: +2 at the target, +3 its own Location; the SPW is not attacked, its Vulnerable PRC are', () => {
    const { engine, state } = setup();
    expect(illegal(engine, state)).toBeNull();
    expect(dcThrowerChoices(engine.env(state), 'uM6', 'prep', 'ge').some((c) => c.unit === 'g' && c.why === null)).toBe(true);
    const r = act(engine, state, { type: 'fire', decl });
    expect(labelsOf(r.events, 'target')).toContain('+2 Thrown DC (ASLRB A23.6)');
    expect(labelsOf(r.events, 'thrower')).toContain('+3 the Thrower\'s Location (ASLRB A23.6)');
    const thrower = attacks(r.events).find((a) => a.attack.dcThrown?.loc === 'thrower');
    expect(thrower).toBeDefined();
    const collateral = r.events.filter((e) => e.type === 'asl.prc.collateral').map((e) => e.payload as { vehicle: string; units: string[]; reason: string });
    expect(collateral.some((c) => c.vehicle === 'v' && c.units.includes('g') && /Thrown from an AFV/.test(c.reason))).toBe(true);
    expect(r.state.pieces['v']!.tags['wreck']).toBeUndefined();
    expect(r.events.some((e) => e.type === 'sk1.fire.result' && (e.payload as { unit: string }).unit === 'v')).toBe(false);
  });

  it('from a SPW in Motion: +3 at the target and +4 its own Location (A23.6, D2.42)', () => {
    const { engine, state } = setup({ vtags: { motion: true }, phase: 'DFPh', first: 'ru' });
    expect(illegal(engine, state, 'final')).toBeNull();
    const r = act(engine, state, { type: 'fire', decl });
    expect(labelsOf(r.events, 'target')).toContain('+3 Thrown DC from a non-stopped/Motion vehicle or by Cavalry (ASLRB A23.6)');
    expect(labelsOf(r.events, 'thrower')).toContain('+4 the Thrower\'s Location, Thrown from a non-stopped/Motion vehicle or by Cavalry (ASLRB A23.6)');
    // The log line reads the same DRM: the throw event says it was Thrown from a moving vehicle.
    expect(r.events.find((e) => e.type === 'asl.dc.throw')?.payload).toMatchObject({ thrower: 'g', moving: true });
  });

  it('the Passenger\'s Throw is among the stack declarations the legal lists and the Defensive First Fire offer count (D6.64)', () => {
    const { engine, state } = setup();
    const decls = simpleDeclarations(engine.env(state), 'ge', ['uM6'], 'prep');
    expect(decls.some((d) => d.dcThrow === 'g' && d.sw[0] === 'dc')).toBe(true);
    const r = act(engine, setup().state, { type: 'fire', decl });
    expect(r.events.find((e) => e.type === 'asl.dc.throw')?.payload).not.toHaveProperty('moving');
    const bu = setup({ vtags: { ce: false } });
    expect(simpleDeclarations(bu.engine.env(bu.state), 'ge', ['uM6'], 'prep').some((d) => d.dcThrow === 'g' && !bu.engine.env(bu.state).query('fire.illegal', { decl: d, mode: 'prep', side: 'ge' }, null))).toBe(false);
  });

  it('a BU halftrack\'s Passenger may not; nor a Rider (D6.61, D6.22)', () => {
    const bu = setup({ vtags: { ce: false } });
    expect(illegal(bu.engine, bu.state)).toMatch(/must be CE/);
    const { engine, state } = setup();
    const rider = { ...state, pieces: { ...state.pieces, g: { ...state.pieces['g']!, loc: { kind: 'aboard', by: 'v', as: 'rider' } } } } as GameState;
    expect(illegal(engine, rider)).toMatch(/Riders may not use SW/);
  });

  it('the next Player Turn the halftrack moves and its Passengers fire', () => {
    const { engine, state } = setup();
    let s = act(engine, state, { type: 'fire', decl }).state;
    s = playTo(engine, s, 'ge', 'PFPh');
    for (const id of ['v', 'g']) if (s.pieces[id]) expect(s.pieces[id]!.tags['fire']).toBeUndefined();
    if (s.pieces['g']?.loc.kind === 'aboard' && !s.pieces['g']!.tags['broken']) expect(s.pieces['g']!.tags['ftDcUsed']).toBeUndefined();
    s = playTo(engine, s, 'ge', 'MPh');
    if (s.pieces['v'] && !s.pieces['v']!.tags['wreck']) expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'v')).toBe(true);
  });
});

describe('A23.6, A13.4: mounted Cavalry Throws a DC at +3/+4', () => {
  it('both DRM one higher', () => {
    const { engine, state } = setup({ cavalry: true });
    expect(illegal(engine, state)).toBeNull();
    const r = act(engine, state, { type: 'fire', decl });
    expect(labelsOf(r.events, 'target')).toContain('+3 Thrown DC from a non-stopped/Motion vehicle or by Cavalry (ASLRB A23.6)');
    expect(labelsOf(r.events, 'thrower').some((l) => l.startsWith('+4'))).toBe(true);
  });
});

describe('A23.1, A23.6: a Thrown DC is resolved on the 30 FP column, whoever throws it', () => {
  // No Mounted Fire (A13.4, D6.1), Motion (D2.42), Bounding First Fire (D6.63) or AFPh halving: its thrower pays in DRM.
  const fps = (events: LoggedEvent[]) => events.filter((e) => e.type === 'sk1.fire.attack').map((e) => e.payload as { fp: number; attack: { dcThrown?: { loc: string } } }).filter((a) => a.attack.dcThrown).map((a) => `${a.attack.dcThrown!.loc} ${a.fp}`);
  it('mounted Cavalry in its PFPh', () => {
    const { engine, state } = setup({ cavalry: true });
    expect(fps(act(engine, state, { type: 'fire', decl }).events)).toEqual(['target 30', 'thrower 30']);
  });
  it('a Passenger of a SPW in Motion, in the DFPh', () => {
    const { engine, state } = setup({ vtags: { motion: true }, phase: 'DFPh', first: 'ru' });
    expect(fps(act(engine, state, { type: 'fire', decl }).events)).toEqual(['target 30', 'thrower 30']);
  });
  it('a Passenger of a SPW in Motion, in the AFPh', () => {
    const { engine, state } = setup({ vtags: { motion: true }, phase: 'AFPh' });
    expect(illegal(engine, state, 'advancing')).toBeNull();
    expect(fps(act(engine, state, { type: 'fire', decl }).events)).toEqual(['target 30', 'thrower 30']);
  });
  it('a Passenger of a SPW that moved, in the AFPh', () => {
    const { engine, state } = setup({ vtags: { moved: true }, phase: 'AFPh' });
    expect(fps(act(engine, state, { type: 'fire', decl }).events)).toEqual(['target 30', 'thrower 30']);
  });
});
