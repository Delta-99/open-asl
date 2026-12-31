import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule, SideId } from '@asl/engine';
import type { CounterDef, IftResult, VehicleDef } from '../../src';
import { aslCoreModules, crewTakesResult, piecesModule, redactState, turnModule, vehicleMgDefs } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, testMap, type PieceSpec } from '../fixtures';

/*
 * Right of Inspection (ASLRB A12.16) for a stack holding a vehicle and Infantry, out of the LOS of every Good Order ground
 * unit of the enemy: he sees the top counter and the SW it possesses (A4.43), and only a count of the counters beneath.
 * The engine's default top counter is the Infantry, the vehicle beneath it. A crew that routs out beneath its vehicle
 * (D5.311) out of his LOS is verified only by what he may see: the broken crew on top, never the vehicle it left.
 */
const MARDER: VehicleDef = {
  id: 'ge.testPa', name: 'Marder III(t)H', nationality: 'ge', kind: 'vehicle', tracked: true, mp: 11, groundPressure: 'normal',
  af: { hull: { front: 4, side: 1, rear: 1 }, turret: { front: 3, side: 1, rear: 1 } }, turret: 'NT', targetSize: 'normal', openTopped: true,
  ma: { type: 'AT', caliber: 75, barrel: 'L', rof: 1, ammo: { he: true, ap: true } }, mg: {}, partiallyArmored: 'turretRear', ceDrm: 3, crewMorale: 8, cvp: 0, cs: 7,
};
/** Another vehicle, for the twin: what lies beneath the top counter must not show. */
const OTHER: VehicleDef = { ...MARDER, id: 'ge.testPb', name: 'Other halftrack', mp: 16, openTopped: false, partiallyArmored: undefined };
const GE_CREW = { id: 'ge.128c', nationality: 'ge', kind: 'crew', quality: 'E', fp: 1, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: true } as CounterDef;
const counters: Record<string, CounterDef> = Object.fromEntries([MARDER, OTHER, GE_CREW, ...vehicleMgDefs(MARDER), ...vehicleMgDefs(OTHER)].map((d) => [d.id, d]));

const testModule: RuleModule = {
  id: 'test.inspectionVehicleStack',
  install(r) {
    r.action<Action & { vehicle: string; res: IftResult }>({
      type: 'test.crew',
      decisionKinds: ['phase'],
      resolve: (ctx, a) => crewTakesResult(ctx, a.vehicle, a.res, 'test', 'unprotected'),
    });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, testModule];
const SIDES = { firstSide: 'am', sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const AT = 'yM5';
const map = testMap();
const ring = [...map.hexes()].filter((h) => map.distance(AT, h.id) === 1).map((h) => h.id);
const AMERICAN = [...map.hexes()].filter((h) => map.distance(AT, h.id) === 3).map((h) => h.id).sort()[0]!;
/** Woods all round the stack: every LOS from beyond crosses one (or runs along a hexspine between two). */
const woodsRing = Object.fromEntries(ring.map((h) => [h, { terrain: 'woods' }]));
const squad: PieceSpec = { id: 's', def: 'am.666', side: 'am', hex: AMERICAN };
const bed = (pieces: PieceSpec[], seen: boolean, dice: number[] = []) =>
  makeEngine({ pieces: [...pieces, squad], terrain: seen ? {} : woodsRing, scenario: SIDES as never, modules: ASL, counters, startPhase: 'PFPh', dice: [...dice, ...Array(400).fill(3)] });

const STAND_IN = `?u:ge:${AT}`;
const view = (engine: Engine, s: GameState, viewer: SideId | null) => {
  const v = redactState(engine, s, viewer);
  const pieces = Object.fromEntries(Object.keys(v.pieces).sort().map((k) => [k, v.pieces[k]]));
  return JSON.stringify({ ...v, pieces });
};

describe('A12.16: a vehicle beneath Infantry, out of the enemy LOS', () => {
  const crewOver = (vehicle: PieceSpec): PieceSpec[] => [vehicle, { id: 'c', def: 'ge.128c', side: 'ge', hex: AT }, { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'c' }];
  const abandoned: PieceSpec = { id: 'veh', def: 'ge.testPa', side: 'ge', hex: AT, tags: { vca: 0, ca: 0, abandoned: true } };
  const other: PieceSpec = { id: 'veh', def: 'ge.testPb', side: 'ge', hex: AT, tags: { vca: 0, ca: 0, bu: true } };

  it('the enemy sees the crew on top with the LMG it possesses (A4.43) and one counter beneath: not the vehicle', () => {
    const { engine, state } = bed(crewOver(abandoned), false);
    const v = redactState(engine, state, 'am');
    expect(v.pieces['c']).toBeDefined();
    expect(v.pieces['lmg']).toBeDefined();
    expect(v.pieces['veh']).toBeUndefined();
    expect(v.pieces[STAND_IN]?.tags).toMatchObject({ uninspected: true, counters: 1 });
    expect(view(engine, state, 'am')).not.toContain('ge.testPa');
  });

  it('twins: an Abandoned vehicle or another one beneath the crew read the same to the enemy and to the public', () => {
    const a = bed(crewOver(abandoned), false);
    const b = bed(crewOver(other), false);
    for (const viewer of ['am', null] as const) expect(view(a.engine, a.state, viewer)).toBe(view(b.engine, b.state, viewer));
  });

  it('in the LOS of his Good Order squad he may inspect the stack: the vehicle shows', () => {
    const { engine, state } = bed(crewOver(abandoned), true);
    const v = redactState(engine, state, 'am');
    expect(v.pieces['veh']).toBeDefined();
    expect(v.pieces[STAND_IN]).toBeUndefined();
  });
});

describe('D5.311 with A12.16: a broken crew routs out beneath its vehicle out of the enemy LOS', () => {
  const marder: PieceSpec = { id: 'veh', def: 'ge.testPa', side: 'ge', hex: AT, tags: { vca: 0, ca: 0 } };
  /** From a broken crew inside, on to the transition that routs it out (the RtPh), with the state before it. */
  const routOut = (seen: boolean) => {
    const { engine, state } = bed([marder], seen, [5, 5]);
    let s = act(engine, state, { type: 'test.crew', vehicle: 'veh', res: { kind: 'NMC' } } as never).state;
    expect(s.pieces['veh']!.tags['crewBroken']).toBe(true);
    for (let i = 0; i < 200; i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      const pick = legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'endPhase') ?? legal[0]!;
      const t = engine.submit(s, { ...pick, side: d.owner, decisionId: d.id } as Action);
      if (t.events.some((e) => e.type === 'asl.crew.routedOut')) return { engine, before: s, t };
      s = t.state;
    }
    throw new Error('the crew never routed out');
  };
  const stream = (engine: Engine, before: GameState, events: LoggedEvent[], viewer: SideId | null) =>
    engine.redactTransition(viewer, (x) => redactState(engine, x, viewer), before, events).map((e) => ({ type: e.type, payload: e.payload }));

  it('out of his LOS the enemy is told nothing that names the vehicle; he sees the broken crew on top and one counter beneath', () => {
    const { engine, before, t } = routOut(false);
    const crew = (t.events.find((e) => e.type === 'asl.crew.routedOut')!.payload as { crew: string }).crew;
    expect(t.state.pieces['veh']!.tags['abandoned']).toBe(true);
    for (const viewer of ['am', null] as const) {
      // The vehicle was his to see while it stood alone: a patch may take it off his board (`del`), and that is all.
      const seen = JSON.stringify(stream(engine, before, t.events, viewer), (k, x) => (k === 'del' ? undefined : x));
      expect(seen).not.toContain('"veh"');
      expect(seen).not.toContain('abandoned');
      expect(seen).not.toContain('asl.crew.routedOut');
      const v = redactState(engine, t.state, viewer);
      expect(v.pieces['veh']).toBeUndefined();
      expect(v.pieces[crew]?.tags['broken']).toBe(true);
      expect(v.pieces[STAND_IN]?.tags).toMatchObject({ uninspected: true, counters: 1 });
    }
    // The owner reads the whole line.
    expect(JSON.stringify(stream(engine, before, t.events, 'ge'))).toContain('asl.crew.routedOut');
  });

  it('in the LOS of his Good Order squad the enemy reads the rout-out and sees the Abandoned vehicle', () => {
    const { engine, before, t } = routOut(true);
    expect(JSON.stringify(stream(engine, before, t.events, 'am'))).toContain('asl.crew.routedOut');
    expect(redactState(engine, t.state, 'am').pieces['veh']?.tags['abandoned']).toBe(true);
  });
});
