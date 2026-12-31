import { describe, expect, it } from 'vitest';
import type { Action, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, IftResult, VehicleDef } from '../../src';
import { aslCoreModules, applyVehicleEffect, crewCanAct, crewTakesResult, inCoveredArc, piecesModule, playerTurnLeftovers, turnModule, vehicleMgDefs } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, testMap, type PieceSpec } from '../fixtures';

/*
 * Unprotected crews (ASLRB D5.311): a Marder III(t)H-like ★T AFV (its turret rear unarmored, OT) fired on by an American
 * squad through that rear Target Facing; its crew takes the Collateral Attack as Infantry.
 */
const MARDER: VehicleDef = {
  id: 'ge.testPa', name: 'Marder III(t)H', nationality: 'ge', kind: 'vehicle', tracked: true, mp: 11, groundPressure: 'normal',
  af: { hull: { front: 4, side: 1, rear: 1 }, turret: { front: 3, side: 1, rear: 1 } }, turret: 'NT', targetSize: 'normal', openTopped: true,
  ma: { type: 'AT', caliber: 75, barrel: 'L', rof: 1, ammo: { he: true, ap: true } }, mg: {}, partiallyArmored: 'turretRear', ceDrm: 3, crewMorale: 8, cvp: 0, cs: 7,
};
const GE_CREW = { id: 'ge.128c', nationality: 'ge', kind: 'crew', quality: 'E', fp: 1, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: true } as CounterDef;
const counters: Record<string, CounterDef> = Object.fromEntries([MARDER, GE_CREW, ...vehicleMgDefs(MARDER)].map((d) => [d.id, d]));

/** Test hooks: an IFT result on a vehicle's crew, through an unarmored facing or not; a vehicle effect. */
const testModule: RuleModule = {
  id: 'test.unprotectedCrew',
  install(r) {
    r.action<Action & { vehicle: string; res: IftResult; exposed: boolean | 'unprotected' }>({
      type: 'test.crew',
      decisionKinds: ['phase'],
      resolve: (ctx, a) => crewTakesResult(ctx, a.vehicle, a.res, 'test', a.exposed),
    });
    r.action<Action & { vehicle: string; tags: Record<string, unknown> }>({
      type: 'test.tag',
      decisionKinds: ['phase'],
      resolve: (ctx, a) => ctx.emit('piece.tagged', { id: a.vehicle, tags: a.tags as Record<string, never> }),
    });
    r.action<Action & { vehicle: string }>({
      type: 'test.wreck',
      decisionKinds: ['phase'],
      resolve: (ctx, a) => applyVehicleEffect(ctx, a.vehicle, 'wreck', 'test'),
    });
  },
};
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, testModule];
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, testModule];
const SIDES = { firstSide: 'am', sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const AT = 'yM5';
const map = testMap();
const at = (n: number) => [...map.hexes()].filter((h) => map.distance(AT, h.id) === n).map((h) => h.id).sort();
const inArc = (spine: number, h: string) => inCoveredArc(map.hex(AT)!.cube, spine, map.hex(h)!.cube);
// The AFV faces hexspine 0: the rear Target Facing is the wedge about hexspine 3.
const REAR = at(2).find((h) => inArc(3, h) && !inArc(2, h) && !inArc(4, h))!;

const marder = (tags: Record<string, unknown> = {}): PieceSpec => ({ id: 'v', def: 'ge.testPa', side: 'ge', hex: AT, tags: { vca: 0, ca: 0, ...tags } });
const squad: PieceSpec = { id: 's', def: 'am.666', side: 'am', hex: REAR };
const game = (dice: number[], asl = true, pieces: PieceSpec[] = [marder(), squad]) =>
  makeEngine({ pieces, scenario: SIDES as never, modules: asl ? ASL : SK, counters, startPhase: 'PFPh', dice: [...dice, ...Array(400).fill(3)] });
const fire = { type: 'fire', decl: { units: ['s'], sw: [], target: AT } };
const crewOf = (s: GameState) => Object.values(s.pieces).find((p) => p.defId === 'ge.128c' && p.loc.kind === 'hex');
const types = (r: { events: { type: string }[] }) => r.events.map((e) => e.type);

describe('ASLRB D5.311: a crew fired on through an unarmored Target Facing takes PTC/MC/K/KIA as Infantry', () => {
  it('MG fire through a Marder\'s open rear: a failed NMC breaks its crew inside (no Stun); it can do nothing, and is BU', () => {
    // 6 FP, DR 7: no ★ Vehicle line effect, an NMC on the crew; its DR 10 > Morale 8.
    const { engine, state } = game([2, 5, 5, 5]);
    const r = act(engine, state, fire);
    const v = r.state.pieces['v']!;
    expect(v.tags['crewBroken']).toBe(true);
    expect(v.tags['stun']).toBeUndefined();
    expect(v.tags['recall']).toBeUndefined();
    expect(v.tags['ce']).toBeUndefined();
    expect(crewCanAct(v)).toBe(false);
    expect(types(r)).toContain('asl.crew.broken');
  });

  it('a PTC failed, or an MC passed on its Morale, pins the crew: the Open-Topped pin\'s penalties (A7.8, A7.82), no Button Up', () => {
    // 6 FP, DR 8: a PTC; its DR 10 fails.
    const { engine, state } = game([2, 6, 5, 5]);
    const r = act(engine, state, fire);
    expect(r.state.pieces['v']!.tags['otPinned']).toBe(true);
    expect(r.state.pieces['v']!.tags['crewBroken']).toBeUndefined();
    const c = game([5, 5], true, [marder({ ce: true }), squad]);
    const t = act(c.engine, c.state, { type: 'test.crew', vehicle: 'v', res: { kind: 'PTC' }, exposed: 'unprotected' });
    expect(t.state.pieces['v']!.tags['otPinned']).toBe(true);
    expect(t.state.pieces['v']!.tags['ce']).toBe(true);
    // 1MC (DR 6), the crew's DR 7 + 1 = 8: equal to its Morale.
    const b = game([1, 5, 3, 4]);
    const u = act(b.engine, b.state, fire);
    expect(u.state.pieces['v']!.tags['otPinned']).toBe(true);
  });

  it('an Original 12 on its MC (Casualty Reduction), a K or a KIA eliminates the crew: the Marder is Abandoned, no crew counter; two CVP', () => {
    const { engine, state } = game([2, 5, 6, 6]);
    const r = act(engine, state, fire);
    expect(r.state.pieces['v']!.tags['abandoned']).toBe(true);
    expect(crewOf(r.state)).toBeUndefined();
    expect(r.events.find((e) => e.type === 'sk1.casualty')?.payload).toMatchObject({ side: 'ge', vp: 2 });
    for (const kind of ['K', 'KIA'] as const) {
      const g = game([]);
      const k = act(g.engine, g.state, { type: 'test.crew', vehicle: 'v', res: { kind, n: 1 }, exposed: 'unprotected' });
      expect(k.state.pieces['v']!.tags['abandoned']).toBe(true);
      expect(k.state.pieces['v']!.tags['stun']).toBeUndefined();
    }
  });

  it('a crew already broken that fails another MC is eliminated (A10.3)', () => {
    const { engine, state } = game([6, 5], true, [marder({ crewBroken: true }), squad]);
    const r = act(engine, state, { type: 'test.crew', vehicle: 'v', res: { kind: 'MC', n: 0 }, exposed: 'unprotected' });
    expect(r.state.pieces['v']!.tags['abandoned']).toBe(true);
    expect(r.state.pieces['v']!.tags['crewBroken']).toBeUndefined();
  });

  it('the vehicle automatically Stops when its crew breaks (no Stop MP)', () => {
    const { engine, state } = game([5, 5], true, [marder({ motion: true }), squad]);
    const r = act(engine, state, { type: 'test.crew', vehicle: 'v', res: { kind: 'NMC' }, exposed: 'unprotected' });
    expect(r.state.pieces['v']!.tags['crewBroken']).toBe(true);
    expect(r.state.pieces['v']!.tags['motion']).toBeUndefined();
  });

  it('D5.6: a broken crew adds +1 to its Crew Survival DR, and comes out broken', () => {
    // CS 7: DR 6 + 1 = 7 survives.
    const { engine, state } = game([2, 4], true, [marder({ crewBroken: true }), squad]);
    const r = act(engine, state, { type: 'test.wreck', vehicle: 'v' });
    expect(r.events.find((e) => e.type === 'asl.vehicle.crewSurvival')?.payload).toMatchObject({ drm: 1, survived: true });
    expect(crewOf(r.state)?.tags['broken']).toBe(true);
  });

  it('the Starter Kit keeps its Stun: an exposed crew that fails its MC Stuns the AFV (SK4 7.7)', () => {
    const { engine, state } = game([5, 5], false, [marder({ ce: true }), squad]);
    const r = act(engine, state, { type: 'test.crew', vehicle: 'v', res: { kind: 'NMC' }, exposed: true });
    expect(r.state.pieces['v']!.tags['stun']).toBe('fresh');
    expect(r.state.pieces['v']!.tags['crewBroken']).toBeUndefined();
  });
});

describe('ASLRB D5.311: the broken crew routs out at its RtPh', () => {
  const broken = () => {
    const { engine, state } = game([2, 5, 5, 5]);
    return { engine, s: act(engine, state, fire).state };
  };

  it('in the RtPh it is placed beneath the Marder, broken under DM, its rout spent; the Marder is Abandoned', () => {
    const { engine, s } = broken();
    const after = playTo(engine, s, 'am', 'APh');
    const crew = crewOf(after)!;
    expect(crew).toBeDefined();
    expect(crew.loc).toMatchObject({ kind: 'hex', hex: AT });
    expect(crew.tags['broken']).toBe(true);
    expect(after.pieces['v']!.tags['abandoned']).toBe(true);
    expect(after.pieces['v']!.tags['crewBroken']).toBeUndefined();
  });

  it('into the next Player Turn: nothing is left over, the crew may try to rally, and the squad fires again', () => {
    const { engine, s } = broken();
    const theirs = playTo(engine, s, 'ge', 'RPh');
    expect(playerTurnLeftovers(theirs)).toEqual([]);
    const crew = crewOf(theirs)!;
    expect(crew.tags['broken']).toBe(true);
    expect(engine.legalActions(theirs, 'ge').some((a) => a.type.startsWith('rally') && JSON.stringify(a).includes(crew.id))).toBe(true);
    const ours = playTo(engine, theirs, 'am', 'PFPh');
    expect(ours.turn).toBe(2);
    const d = engine.currentDecision(ours)!;
    expect(engine.validate(ours, { side: d.owner, decisionId: d.id, ...fire, decl: { units: ['s'], sw: [], target: AT } } as never)).toBeNull();
  });
});


