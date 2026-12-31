import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, VehicleDef } from '../../src';
import { aslCoreModules, boreSightRange, boreSightWeapons, inCoveredArc, piecesModule, playerTurnLeftovers, saDefs, turnModule, vehicleMgDefs } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, testMap, type PieceSpec } from '../fixtures';

/*
 * An ordnance Secondary Armament (ASLRB D1.34, D3.7), full ASL: an M3 Medium-like tank with a turret 37LL MA and a bow 75
 * SA (U.S. Vehicle Note 7: "The 37LL MA is a T Gun, while the 75 SA is a bow-mounted NT Gun"; B11 for both).
 */
const M3: VehicleDef = {
  id: 'am.testM3', name: 'M3 Medium', nationality: 'am', kind: 'vehicle', tracked: true, mp: 13, groundPressure: 'normal',
  af: { hull: { front: 8, side: 4, rear: 4 }, turret: { front: 8, side: 6, rear: 6 } }, turret: 'T', targetSize: 'large',
  ma: { type: 'AT', caliber: 37, barrel: 'LL', rof: 1, b: 11, ammo: { he: true, ap: true } },
  mg: { bmg: 2, cmg: 4 }, saGun: { mount: 'B', type: 'AT', caliber: 75, b: 11, ammo: { he: true, ap: true } }, sa: 'B75', ceDrm: 2, crewMorale: 7, cvp: 0,
};
const PZ: VehicleDef = { ...M3, id: 'ge.testPz', name: 'PzKpfw', nationality: 'ge', turret: 'T', targetSize: 'normal', saGun: undefined, sa: undefined, ma: { type: 'AT', caliber: 75, barrel: 'L', rof: 1, ammo: { he: true, ap: true } } };
const HT: VehicleDef = { ...M3, id: 'am.testHtSa', name: 'SA halftrack', tracked: false, movementType: 'halftrack', pp: 10, ma: undefined };
const counters: Record<string, CounterDef> = Object.fromEntries([M3, HT, PZ, ...vehicleMgDefs(M3), ...vehicleMgDefs(PZ), ...saDefs(M3), ...saDefs(HT)].map((d) => [d.id, d]));

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const SIDES = { firstSide: 'am', sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const AT = 'yM5';
const map = testMap();
const near = [...map.hexes()].filter((h) => h.id !== AT && map.distance(AT, h.id) === 2).map((h) => h.id).sort();
const inArc = (spine: number, h: string) => inCoveredArc(map.hex(AT)!.cube, spine, map.hex(h)!.cube);
const FRONT = near.find((h) => inArc(0, h) && !inArc(2, h) && !inArc(3, h) && !inArc(4, h))!;
const FRONT2 = near.find((h) => h !== FRONT && inArc(0, h))!;
const REAR = near.find((h) => inArc(3, h) && !inArc(0, h) && !inArc(1, h) && !inArc(5, h))!;

const m3 = (tags: Record<string, unknown> = {}, def = 'am.testM3'): PieceSpec => ({ id: 'm', def, side: 'am', hex: AT, tags: { vca: 0, ca: 0, ...tags } });
const tank = (id: string, hex: string): PieceSpec => ({ id, def: 'ge.testPz', side: 'ge', hex, tags: { vca: 3, ca: 3 } });
const game = (pieces: PieceSpec[], asl = true, dice: number[] = Array(400).fill(4)) => makeEngine({ pieces, scenario: SIDES as never, modules: asl ? ASL : SK, counters, startPhase: 'PFPh', dice });
const refusal = (engine: Engine, s: GameState, a: object) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as never);
const shots = (engine: Engine, s: GameState) => engine.legalActions(s, 'am').filter((a) => a.type === 'fire.ordnance').map((a) => (a as Action & { shot: { weapon: string; target: string; ca?: number } }).shot);

describe('ASLRB D1.34 Secondary Armament (full ASL)', () => {
  it('the test geometry exists', () => expect([FRONT, FRONT2, REAR].every(Boolean)).toBe(true));

  it('comes with its vehicle as a weapon of its own whose Covered Arc is the VCA for a bow SA; the Starter Kit has none', () => {
    const { engine, state } = game([m3({ ca: 2 })]);
    const sa = state.pieces['m.sa']!;
    expect(sa).toMatchObject({ defId: 'am.testM3.sa', loc: { kind: 'held', by: 'm' } });
    expect(sa.tags['ca']).toBe(0);
    expect((engine.env(state).statics as { counters: Record<string, CounterDef> }).counters['am.testM3.sa']).toMatchObject({ kind: 'sw', type: 'SA', b: 11, fixed: true });
    const sk = game([m3()], false);
    expect(sk.state.pieces['m.sa']).toBeUndefined();
  });

  it('is offered and fires at a vehicle in the VCA with its own To Hit DR, leaving the MA free to fire in the same phase', () => {
    const { engine, state } = game([m3(), tank('t', FRONT), tank('t2', FRONT2)]);
    expect(shots(engine, state).some((s) => s.weapon === 'm.sa' && s.target === FRONT)).toBe(true);
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'm.sa', target: FRONT, targetType: 'VTT', ammo: 'AP' } });
    const shot = r.events.find((e) => e.type === 'sk2.ordnance.shot')!.payload as { weapon: string; firer: string };
    expect(shot).toMatchObject({ weapon: 'm.sa', firer: 'm' });
    // The SA took its own Acquisition; the MA has none, and may still fire.
    expect(r.state.pieces['m.sa']!.tags['acq']).toBeDefined();
    expect(r.state.pieces['m']!.tags['acq']).toBeUndefined();
    expect(refusal(engine, r.state, { type: 'fire.ordnance', shot: { weapon: 'm', target: FRONT2, targetType: 'VTT', ammo: 'AP' } })).toBeNull();
  });

  it('turns the hull to fire outside the VCA (NT Case A), and the turret turns with it', () => {
    const { engine, state } = game([m3({ ca: 1 }), tank('t', REAR)]);
    expect(refusal(engine, state, { type: 'fire.ordnance', shot: { weapon: 'm.sa', target: REAR, targetType: 'VTT', ammo: 'AP' } })).toMatch(/Covered Arc/);
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'm.sa', target: REAR, targetType: 'VTT', ammo: 'AP', ca: 3 } });
    expect(r.state.pieces['m']!.tags).toMatchObject({ vca: 3, ca: 4 });
    expect(r.state.pieces['m.sa']!.tags['ca']).toBe(3);
    const ev = r.events.find((e) => e.type === 'sk2.ordnance.shot')!.payload as { caChange?: number };
    expect(ev.caChange).toBe(3);
  });

  it('may not turn an Immobilized hull to fire', () => {
    const { engine, state } = game([m3({ immob: true }), tank('t', REAR)]);
    expect(refusal(engine, state, { type: 'fire.ordnance', shot: { weapon: 'm.sa', target: REAR, targetType: 'VTT', ammo: 'AP', ca: 3 } })).not.toBeNull();
  });

  it('malfunctions on its own B# (Vehicle Note: B11 for both), leaving the MA working', () => {
    const { engine, state } = game([m3(), tank('t', FRONT)], true, [5, 6, ...Array(300).fill(4)]);
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'm.sa', target: FRONT, targetType: 'VTT', ammo: 'AP' } });
    expect(r.state.pieces['m.sa']!.tags['malf']).toBe(true);
    expect(r.state.pieces['m']!.tags['malf']).toBeUndefined();
    expect(refusal(engine, r.state, { type: 'fire.ordnance', shot: { weapon: 'm.sa', target: FRONT, targetType: 'VTT', ammo: 'AP' } })).toMatch(/Secondary Armament is malfunctioned/);
  });

  it('D3.7: a disabled MA alone does not Recall a vehicle with a working SA; with the SA disabled too it does; the Starter Kit Recalls at once', () => {
    // X# reached on a Low Ammo MA would disable it: drive it through the RPh repair dr of 6 instead.
    const rph = (asl: boolean, saTags: Record<string, boolean> = {}) => {
      const g = makeEngine({ pieces: [m3({ malf: true })], scenario: SIDES as never, modules: asl ? ASL : SK, counters, startPhase: 'RPh', dice: Array(50).fill(6) });
      let s = g.state;
      if (Object.keys(saTags).length) s = { ...s, pieces: { ...s.pieces, 'm.sa': { ...s.pieces['m.sa']!, tags: { ...s.pieces['m.sa']!.tags, ...saTags } } } };
      const r = act(g.engine, s, { type: 'vehicle.repair', vehicle: 'm', weapon: 'ma' } as never);
      return r.state.pieces['m']!.tags;
    };
    expect(rph(true)).toMatchObject({ maDisabled: true });
    expect(rph(true)['recall']).toBeUndefined();
    expect(rph(true, { mgDisabled: true })).toMatchObject({ maDisabled: true, recall: true });
    expect(rph(false)).toMatchObject({ maDisabled: true, recall: true });
  });

  it('D3.7: the SA disabled last Recalls the vehicle, but not one with Passenger capability', () => {
    const run = (def: string, maDisabled: boolean) => {
      const g = makeEngine({ pieces: [m3(maDisabled ? { maDisabled: true } : {}, def)], scenario: SIDES as never, modules: ASL, counters, startPhase: 'RPh', dice: Array(50).fill(6) });
      const s = { ...g.state, pieces: { ...g.state.pieces, 'm.sa': { ...g.state.pieces['m.sa']!, tags: { ...g.state.pieces['m.sa']!.tags, malf: true } } } };
      return act(g.engine, s, { type: 'vehicle.repair', vehicle: 'm', weapon: 'm.sa' } as never).state.pieces['m']!.tags['recall'];
    };
    expect(run('am.testM3', true)).toBe(true);
    expect(run('am.testM3', false)).toBeUndefined();
    expect(run('am.testHtSa', false)).toBeUndefined();
  });

  it('C6.41: the SA may Bore Sight as the MA may, at up to 16 hexes', () => {
    const { engine, state } = game([m3()]);
    const env = engine.env(state);
    expect(boreSightWeapons(env, 'am')).toEqual(expect.arrayContaining(['m', 'm.sa']));
    expect(boreSightRange(env, 'm.sa')).toBe(16);
  });

  it('into the next Player Turn: the fire marker is gone, the Acquisition kept, and the SA fires again', () => {
    const { engine, state } = game([m3(), tank('t', FRONT)]);
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'm.sa', target: FRONT, targetType: 'VTT', ammo: 'AP' } });
    expect(r.state.pieces['m.sa']!.tags['fire']).toBeDefined();
    const theirs = playTo(engine, r.state, 'ge', 'RPh');
    expect(playerTurnLeftovers(theirs)).toEqual([]);
    expect(theirs.pieces['m.sa']!.tags['fire']).toBeUndefined();
    const ours = playTo(engine, theirs, 'am', 'PFPh');
    expect(ours.turn).toBe(2);
    expect(ours.pieces['m']!.tags['wreck']).toBeUndefined();
    const target = ours.pieces['t']?.tags['wreck'] === true || !ours.pieces['t'] ? null : FRONT;
    if (target) expect(refusal(engine, ours, { type: 'fire.ordnance', shot: { weapon: 'm.sa', target, targetType: 'VTT', ammo: 'AP' } })).toBeNull();
    expect(shots(engine, ours).some((s) => s.weapon === 'm.sa') || !target).toBe(true);
  });
});
