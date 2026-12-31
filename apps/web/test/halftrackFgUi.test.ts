import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { AL_EXT, aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, vehicleMgDefs, type AlRecord, type CounterDef, type SmcDef, type VehicleDef } from '@asl/rules';
import { COUNTERS, makeEngine, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { halftrackFgEntries } from '../src/game/halftrackFgUi';
import { prcFireEntries } from '../src/game/prcFireUi';

/*
 * The wheel's Fire Groups with a vehicle's MGs (ASLRB D6.64, D6.65) and a BU halftrack's Passengers returning fire
 * (A6.5, D6.61): board u, a German SPW 251/1 in uQ5 with a squad and an 8-1 leader on foot beside it, a Russian squad in uQ7.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCENARIO = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };
const AL91: SmcDef = { id: 'ge.al91', nationality: 'ge', kind: 'leader', morale: 9, brokenMorale: 9, leadership: -1, selfRally: true, noBrokenSide: true, armorLeader: true };
const counters: Record<string, CounterDef> = Object.fromEntries([AL91, ...vehicleMgDefs(COUNTERS['ge.spw2511'] as VehicleDef)].map((d) => [d.id, d as CounterDef]));
const bed = (pieces: PieceSpec[], terrain = {}, startPhase = 'PFPh') =>
  makeEngine({ board: 'u', scenario: SCENARIO as never, modules: ASL, counters, terrain, startPhase, pieces: [...pieces, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ7' }] });
const SPW = (tags: Record<string, unknown> = { ce: true }): PieceSpec => ({ id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'uQ5', tags: { vca: 1, ...tags } });
const withAl = (s: GameState): GameState => ({ ...s, ext: { ...s.ext, [AL_EXT]: { records: [{ id: '0:1', side: 'ge', def: 'ge.al91', force: 0, vehicle: 'ht' } as AlRecord] } } });

describe('Fire Groups with a vehicle\'s MGs on the wheel (D6.64, D6.65)', () => {
  it('a CE halftrack: its MGs with the squad, and led by the leader on foot; with its Armor Leader', () => {
    const { engine, state } = bed([SPW(), { id: 'f', def: 'ge.467', side: 'ge', hex: 'uQ5' }, { id: 'l', def: 'ge.L81', side: 'ge', hex: 'uQ5' }]);
    const entries = halftrackFgEntries(engine.env(withAl(state)), 'ge', 'uQ5');
    expect(entries.map((e) => e.label)).toEqual([
      'SPW 251/1 MGs with the units here: Fire',
      'SPW 251/1 MGs with the units here: Fire · led by 8-1 leader',
      'SPW 251/1 MGs with the units here: Fire · Armor Leader (-1)',
    ]);
    expect(entries.every((e) => !e.disabled)).toBe(true);
    expect(entries[0]!.ids).toContain('f');
    expect(entries[0]!.ids.some((id) => id.includes('aamg'))).toBe(true);
    expect(entries[1]!.leader).toBe('l');
    expect(entries[2]!.armorLeader).toBe(true);
    expect(entries[0]!.hint).toMatch(/D6\.64/);
  });

  it('a BU halftrack\'s entry is greyed with the reason; its Passengers fire with its MGs and are led by a Passenger leader', () => {
    const bu = bed([SPW({}), { id: 'f', def: 'ge.467', side: 'ge', hex: 'uQ5' }]);
    const [e] = halftrackFgEntries(bu.engine.env(bu.state), 'ge', 'uQ5');
    expect(e!.disabled).toBe(true);
    expect(e!.hint).toMatch(/only while CE/);
    const pax = bed([SPW(), { id: 'p', def: 'ge.467', side: 'ge', aboard: 'ht' }, { id: 'pl', def: 'ge.L81', side: 'ge', aboard: 'ht' }]);
    const labels = halftrackFgEntries(pax.engine.env(pax.state), 'ge', 'uQ5').map((x) => [x.label, !!x.disabled]);
    expect(labels).toEqual([
      ['SPW 251/1 MGs with its Passengers: Fire', false],
      ['SPW 251/1 MGs with its Passengers: Fire · led by 8-1 leader', false],
    ]);
  });
});

describe('A6.5, D6.61: BU Passengers returning fire on the wheel', () => {
  it('greyed with the reason on flat ground; offered when an enemy is high enough above them', () => {
    const flat = bed([SPW({}), { id: 'p', def: 'ge.467', side: 'ge', aboard: 'ht' }]);
    const [e] = prcFireEntries(flat.engine.env(flat.state), 'ge', 'uQ5', 'prep');
    expect(e!.disabled).toBe(true);
    expect(e!.hint).toMatch(/must be CE to fire/);
    const hill = bed([SPW({}), { id: 'p', def: 'ge.467', side: 'ge', aboard: 'ht' }], { uQ6: { terrain: 'open', elevation: 2 } });
    const s = { ...hill.state, pieces: { ...hill.state.pieces, r: { ...hill.state.pieces['r']!, loc: { kind: 'hex' as const, hex: 'uQ6' } } } };
    const [h] = prcFireEntries(hill.engine.env(s), 'ge', 'uQ5', 'prep');
    expect(h!.disabled).toBeUndefined();
    expect(h!.ids).toEqual(['p']);
  });
});

describe('D3.3: after a Passenger\'s Bounding First Fire, the AFPh entries of its vehicle are greyed', () => {
  it('"Passengers of …" and the vehicle\'s Fire Group with them are greyed with the D3.3 reason', () => {
    const { engine, state } = bed([SPW(), { id: 'p', def: 'ge.467', side: 'ge', aboard: 'ht', tags: { fire: 'bff' } }, { id: 'p2', def: 'ge.467', side: 'ge', aboard: 'ht' }], {}, 'AFPh');
    const env = engine.env(state);
    const [pax] = prcFireEntries(env, 'ge', 'uQ5', 'advancing');
    expect(pax!.disabled).toBe(true);
    expect(pax!.hint).toMatch(/Bounding Fire counter.*D3\.3/);
    const fg = halftrackFgEntries(env, 'ge', 'uQ5', 'advancing');
    expect(fg.length).toBeGreaterThan(0);
    expect(fg.every((e) => e.disabled && /D3\.3/.test(e.hint))).toBe(true);
    // In the MPh the same vehicle's group stays open (it may fire again after Bounding First Fire, D3.3).
    expect(halftrackFgEntries(env, 'ge', 'uQ5', 'first').some((e) => !e.disabled)).toBe(true);
  });
});
