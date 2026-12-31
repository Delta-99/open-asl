import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, VehicleDef } from '../../src';
import { COLLATERAL_EVENT, VEHICLE_LINE_EVENT, aslCoreModules, attackThroughUnarmoredFacing, inCoveredArc, piecesModule, playerTurnLeftovers, turnModule, vehicleMgDefs } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, playTo, testMap, type PieceSpec } from '../fixtures';

/*
 * A Partially Armored AFV (ASLRB D1.22, A7.308, D5.311): a Marder III(t)H-like tank destroyer (★T: its turret/upper-
 * superstructure rear unarmored; NT, OT), a turreted ★T and a turreted ★ (rear unarmored) variant.
 */
const MARDER: VehicleDef = {
  id: 'ge.testPa', name: 'Marder III(t)H', nationality: 'ge', kind: 'vehicle', tracked: true, mp: 11, groundPressure: 'normal',
  af: { hull: { front: 4, side: 1, rear: 1 }, turret: { front: 3, side: 1, rear: 1 } }, turret: 'NT', targetSize: 'normal', openTopped: true,
  ma: { type: 'AT', caliber: 75, barrel: 'L', rof: 1, ammo: { he: true, ap: true } }, mg: {}, partiallyArmored: 'turretRear', ceDrm: 3, crewMorale: 8, cvp: 0,
};
const REAR_PA: VehicleDef = { ...MARDER, id: 'ge.testPaRear', name: 'rear PA', turret: 'T', partiallyArmored: 'rear' };
const TURRET_PA: VehicleDef = { ...MARDER, id: 'ge.testPaT', name: 'turret ★T PA', turret: 'T' };
const counters: Record<string, CounterDef> = Object.fromEntries([MARDER, REAR_PA, TURRET_PA, ...vehicleMgDefs(MARDER)].map((d) => [d.id, d]));

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const SIDES = { firstSide: 'am', sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const AT = 'yM5';
const map = testMap();
const at = (n: number) => [...map.hexes()].filter((h) => map.distance(AT, h.id) === n).map((h) => h.id).sort();
const inArc = (spine: number, h: string) => inCoveredArc(map.hex(AT)!.cube, spine, map.hex(h)!.cube);
// The AFV faces hexspine 0: the rear Target Facing is the wedge about hexspine 3.
const REAR = at(2).find((h) => inArc(3, h) && !inArc(2, h) && !inArc(4, h))!;
const FRONT = at(2).find((h) => inArc(0, h) && !inArc(5, h) && !inArc(1, h))!;

const pa = (def = 'ge.testPa', tags: Record<string, unknown> = {}): PieceSpec => ({ id: 'v', def, side: 'ge', hex: AT, tags: { vca: 0, ca: 0, ...tags } });
const squad = (id: string, hex: string): PieceSpec => ({ id, def: 'am.666', side: 'am', hex });
const game = (pieces: PieceSpec[], asl = true, dice: number[] = Array(400).fill(3)) => makeEngine({ pieces, scenario: SIDES as never, modules: asl ? ASL : SK, counters, startPhase: 'PFPh', dice });
const fire = (units: string[], target: string) => ({ type: 'fire', decl: { units, sw: [], target } });
const lineOf = (r: { events: { type: string; payload: unknown }[] }) => r.events.find((e) => e.type === VEHICLE_LINE_EVENT)?.payload as { vehicle: string; effect: string } | undefined;
const refusal = (engine: Engine, s: GameState, a: object) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as never);

describe('ASLRB D1.22 Partially Armored AFV (full ASL)', () => {
  it('the test geometry exists', () => expect([REAR, FRONT].every(Boolean)).toBe(true));

  it('A7.308: Small Arms through the unarmored rear take a Buttoned Up ★T AFV on the ★ Vehicle line, its crew Vulnerable', () => {
    // DR 3+3 = 6 on the 6 FP column: below the ★ Vehicle line's Kill Number 6? It equals it: Immobilized.
    const { engine, state } = game([pa(), squad('s', REAR)]);
    const r = act(engine, state, fire(['s'], AT));
    expect(lineOf(r)).toMatchObject({ vehicle: 'v' });
    expect(r.events.some((e) => e.type === COLLATERAL_EVENT)).toBe(true);
  });

  it('through the armored front Target Facing it stays an armored target: no effect on a Buttoned Up AFV', () => {
    const { engine, state } = game([pa(), squad('s', FRONT)]);
    const r = act(engine, state, fire(['s'], AT));
    expect(lineOf(r)).toBeUndefined();
    expect(r.state.pieces['v']!.tags['wreck']).toBeUndefined();
  });

  it('a ★T AFV reads its unarmored aspect from the TCA, a ★ AFV from the VCA', () => {
    // Turret (upper superstructure) turned to face the firer: no longer its rear for a ★T AFV; the hull's rear for a ★ one.
    const turned = game([pa('ge.testPaT', { ca: 3 }), squad('s', REAR)]);
    expect(lineOf(act(turned.engine, turned.state, fire(['s'], AT)))).toBeUndefined();
    const hull = game([pa('ge.testPaRear', { ca: 3 }), squad('s', REAR)]);
    expect(lineOf(act(hull.engine, hull.state, fire(['s'], AT)))).toMatchObject({ vehicle: 'v' });
  });

  it('a Fire Group with a part outside the rear Facing does not reach the unarmored aspect', () => {
    const { engine, state } = game([pa(), squad('s', REAR), squad('t', FRONT)]);
    // Two hexes apart: a FG only of adjacent firers, so the FG is made of one hex each time; the front squad's fire alone.
    expect(refusal(engine, state, fire(['t'], AT))).toBeNull();
    expect(lineOf(act(engine, state, fire(['t'], AT)))).toBeUndefined();
  });

  it('the Starter Kit has no Partially Armored AFV: Small Arms never harm the BU AFV', () => {
    const { engine, state } = game([pa(), squad('s', REAR)], false);
    const r = act(engine, state, fire(['s'], AT));
    expect(lineOf(r)).toBeUndefined();
    expect(r.state.pieces['v']!.tags['immob']).toBeUndefined();
  });

  it('into the next Player Turn: nothing is left over, and the squad fires again', () => {
    const { engine, state } = game([pa(), squad('s', REAR)], true, Array(600).fill(6));
    const r = act(engine, state, fire(['s'], AT));
    const theirs = playTo(engine, r.state, 'ge', 'RPh');
    expect(playerTurnLeftovers(theirs)).toEqual([]);
    const ours = playTo(engine, theirs, 'am', 'PFPh');
    expect(ours.turn).toBe(2);
    if (ours.pieces['v'] && ours.pieces['s']?.loc.kind === 'hex') expect(refusal(engine, ours, fire(['s'], AT))).toBeNull();
  });
});

describe('ASLRB D2.6: stopping in a Partially Armored AFV\'s hex, able to destroy it with an Original IFT DR of 5 (full ASL)', () => {
  // An American tank whose MA is out of action and whose two 4 FP MGs, entering through the Marder's open rear, fire as
  // Non-Stopped Bounding First Fire (a quarter: 2 FP), tripled in the same Location: 6 FP, ★ Vehicle line Kill Number 6 > 5.
  const T34 = COUNTERS['ru.T34M43'] as VehicleDef;
  const MOVER: VehicleDef = { ...T34, id: 'am.testMgTank', nationality: 'am', mg: { bmg: 4, cmg: 4 } };
  const all: Record<string, CounterDef> = { ...counters, [MOVER.id]: MOVER, ...Object.fromEntries(vehicleMgDefs(MOVER).map((d) => [d.id, d])) };
  const run = (from: string, asl = true) => {
    for (let vca = 0; vca < 6; vca++) {
      const { engine, state } = makeEngine({ pieces: [pa(), { id: 'm', def: MOVER.id, side: 'am', hex: from, tags: { vca, ca: vca, maDisabled: true } } as PieceSpec], scenario: SIDES as never, modules: asl ? ASL : SK, counters: all, startPhase: 'MPh', dice: Array(400).fill(6) });
      let s = act(engine, state, { type: 'vmove.start', vehicle: 'm' }).state;
      while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
      if (!engine.legalActions(s, 'am').some((a) => a.type === 'move.step' && a['to'] === AT)) continue;
      s = act(engine, s, { type: 'move.step', to: AT }).state;
      while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
      return { engine, s };
    }
    throw new Error(`no way into ${AT} from ${from}`);
  };
  const B1 = at(1).find((h) => inArc(3, h))!;
  const F1 = at(1).find((h) => inArc(0, h))!;
  const stop = (engine: Engine, s: GameState) => engine.legalActions(s, 'am').some((a) => a.type === 'vmove.stop');

  it('entered through the unarmored rear, its MGs suffice: it may stop; from the front, or in the Starter Kit rules, it may not', () => {
    const rear = run(B1);
    expect(rear.s.pieces['m']!.loc).toEqual({ kind: 'hex', hex: AT });
    expect(stop(rear.engine, rear.s)).toBe(true);
    const front = run(F1);
    expect(stop(front.engine, front.s)).toBe(false);
    expect(refusal(front.engine, front.s, { type: 'vmove.stop' })).toMatch(/enemy AFV's hex/);
    const sk = run(B1, false);
    expect(stop(sk.engine, sk.s)).toBe(false);
  });

  it('stopped there, the next Player Turn begins with nothing left over', () => {
    const { engine, s: s0 } = run(B1);
    let s = act(engine, s0, { type: 'vmove.stop' }).state;
    while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    s = playTo(engine, s, 'am', 'MPh');
    expect(s.turn).toBe(2);
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(engine.legalActions(s, 'am').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'm')).toBe(true);
  });
});

describe('C1.55, C3.332: OBA and the Area Target Type are not helped by Partial Armor', () => {
  it('"An AFV\'s vulnerability is not increased by its being Partially Armored": an ordnance or firer-less (OBA) attack from the rear is no ★ Vehicle line attack', () => {
    const { engine, state } = game([pa(), squad('s', REAR)]);
    const env = engine.env(state);
    const v = state.pieces['v']!;
    const smallArms = { mode: 'prep', side: 'am', target: AT, parts: [{ hex: REAR }], targets: ['v'], hindrance: 0 } as never;
    expect(attackThroughUnarmoredFacing(env, smallArms, v)).toBe(true);
    expect(attackThroughUnarmoredFacing(env, { ...(smallArms as object), ordnance: { indirect: true, ammo: 'HE' } } as never, v)).toBe(false);
    expect(attackThroughUnarmoredFacing(env, { ...(smallArms as object), parts: [] } as never, v)).toBe(false);
  });
});
