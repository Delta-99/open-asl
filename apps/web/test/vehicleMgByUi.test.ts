import { describe, expect, it } from 'vitest';
import { aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, vehicleMgDefs, type CounterDef, type VehicleDef } from '@asl/rules';
import { makeEngine, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { vehicleMgByEntries } from '../src/game/vehicleMgByUi';
import { prcFireEntries } from '../src/game/prcFireUi';

/*
 * The wheel's entries for a vehicle MG fired by a unit aboard (ASLRB U.S. Vehicle Note E, A15.23): an M3A1 ("4MA&2") with a
 * HS Passenger, and a BU AFV with an AAMG carrying a heroic leader and a squad as Riders; a Russian squad in uQ7.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCENARIO = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };
const M3A1: VehicleDef = {
  id: 'am.m3a1', nationality: 'am', name: 'M3A1 ht', kind: 'vehicle', tracked: false, movementType: 'halftrack', pp: 15, tow: 6, mp: 20, groundPressure: 'normal',
  af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 1, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'small', mg: { aamg: 4, aamgSecondary: [2] }, maMg: { mg: 'aamg', rof: 2 }, cs: 5,
  openTopped: true, ceDrm: 2, crewMorale: 7, cvp: 0,
};
const AFV: VehicleDef = {
  id: 'ge.afvaa', nationality: 'ge', name: 'AFV', kind: 'vehicle', tracked: true, mp: 12, groundPressure: 'normal', af: { hull: { front: 4, side: 2, rear: 2 }, turret: { front: 4, side: 2, rear: 2 } },
  turret: 'ST', targetSize: 'small', mg: { aamg: 2 }, cs: 5, ceDrm: 2, crewMorale: 8, cvp: 0,
};
const counters: Record<string, CounterDef> = Object.fromEntries([M3A1, AFV, ...vehicleMgDefs(M3A1), ...vehicleMgDefs(AFV)].map((d) => [d.id, d as CounterDef]));
const bed = (pieces: PieceSpec[]) => makeEngine({ board: 'u', scenario: SCENARIO as never, modules: ASL, counters, startPhase: 'PFPh', pieces: [...pieces, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ7' }] });

describe('vehicle MG fired by a unit aboard on the wheel (U.S. Vehicle Note E, A15.23)', () => {
  it('the M3A1\'s Passenger is offered the secondary AAMG, not the MA AAMG; a broken one is greyed with the reason', () => {
    const { engine, state } = bed([{ id: 'v', def: 'am.m3a1', side: 'ge', hex: 'uQ5', tags: { vca: 0, ce: true } }, { id: 'h', def: 'ge.247', side: 'ge', aboard: 'v' }]);
    const entries = vehicleMgByEntries(engine.env(state), state.pieces['v']!, 'prep');
    expect(entries.map((e) => [e.label, e.mg, e.by, !!e.disabled])).toEqual([['AAMG 2: fired by 2-4-7 HS', 'v.aamg2', 'h', false]]);
    expect(entries[0]!.hint).toMatch(/Note E/);
    const s = { ...state, pieces: { ...state.pieces, h: { ...state.pieces['h']!, tags: { broken: true } } } };
    const [b] = vehicleMgByEntries(engine.env(s), s.pieces['v']!, 'prep');
    expect(b!.disabled).toBe(true);
    expect(b!.hint).toMatch(/Good Order/);
  });

  it('a hero Rider is offered the BU AFV\'s AAMG; a squad Rider is not', () => {
    const { engine, state } = bed([
      { id: 'a', def: 'ge.afvaa', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0 } },
      { id: 'l', def: 'ge.L91', side: 'ge', aboard: 'a', tags: { heroic: true } },
      { id: 's', def: 'ge.467', side: 'ge', aboard: 'a' },
    ]);
    const pieces = { ...state.pieces };
    for (const id of ['l', 's']) pieces[id] = { ...pieces[id]!, loc: { kind: 'aboard', by: 'a', as: 'rider' } };
    const s = { ...state, pieces };
    const entries = vehicleMgByEntries(engine.env(s), s.pieces['a']!, 'prep');
    expect(entries.map((e) => [e.mg, e.by, !!e.disabled])).toEqual([['a.aamg', 'l', false]]);
    expect(entries[0]!.hint).toMatch(/A15\.23/);
  });

  it('after the hero Rider fired the AAMG, the Riders\' Fire entry is greyed with A15.23; a squad Rider beside him still fires', () => {
    const { engine, state } = bed([
      { id: 'a', def: 'ge.afvaa', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0 } },
      { id: 'l', def: 'ge.L91', side: 'ge', aboard: 'a', tags: { heroic: true, heroSw: true } },
    ]);
    const pieces = { ...state.pieces, l: { ...state.pieces['l']!, loc: { kind: 'aboard' as const, by: 'a', as: 'rider' as const } } };
    const s = { ...state, pieces };
    const [e] = prcFireEntries(engine.env(s), 'ge', 'uQ5', 'prep');
    expect(e).toMatchObject({ label: expect.stringMatching(/^Riders on .*: Fire$/), disabled: true, hint: expect.stringMatching(/forfeits his own inherent FP .*A15\.23/) });
    const withSquad = { ...s, pieces: { ...s.pieces, q: { id: 'q', defId: 'ge.467', side: 'ge', loc: { kind: 'aboard' as const, by: 'a', as: 'rider' as const }, tags: {} } } };
    const [f] = prcFireEntries(engine.env(withSquad), 'ge', 'uQ5', 'prep');
    expect(f!.disabled).toBeUndefined();
  });
});
