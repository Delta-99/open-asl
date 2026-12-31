import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, VehicleDef } from '../../src';
import { aslCoreModules, caChangeDrm, hullRmg, spineChange, inCoveredArc, mgArc, piecesModule, playerTurnLeftovers, turnModule, vehicleMgDefs, vehicleMgUnavailable } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { FIRED_PHASE, firePhaseKeyOf } from '../../src/sk3/status';
import { T3 } from '../../src/sk3/status';
import { act, makeEngine, playTo, testMap, type PieceSpec } from '../fixtures';

/*
 * Where a vehicle MG fires in full ASL (ASLRB D1.81-D1.83), and that the Starter Kit's arcs (SK4 7.8) are unchanged:
 * - D1.81 with erratum J7: a hull Rear MG fires only into its rear hull Target Facing, never at its own hex, and is not
 *   bound by the MA's phase as a turret RMG is (D1.82);
 * - D1.82: a "CMG: VCA Only" CMG fires through the TCA and only within the VCA;
 * - D1.83: an AAMG with a restricted CA ("MG:VCA only", German Vehicle Note P; "MG: NA VCA", Note J) turns the hull to bear,
 *   paying Case A, and pays none when it bears or when another weapon made the turn (Q&A to D1.83, D3.12 & D3.51).
 */
const base: Omit<VehicleDef, 'id' | 'name' | 'mg'> = {
  nationality: 'ge', kind: 'vehicle', tracked: true, mp: 13, groundPressure: 'normal',
  af: { hull: { front: 6, side: 3, rear: 3 }, turret: { front: 6, side: 4, rear: 4 } }, turret: 'T', targetSize: 'normal',
  ma: { type: 'AT', caliber: 75, barrel: 'L', rof: 1, ammo: { he: true, ap: true } }, ceDrm: 2, crewMorale: 8, cvp: 0,
};
// A turreted AFV with an "R#" after its BMG FP (a hull RMG), one with "CMG: VCA Only", the StuG IIIG ("MG:VCA only", NT),
// an SPW 251/sMG-like halftrack ("MG: NA VCA") with a BMG too, and the KV-2 (NT, an "R#" after its CMG FP).
const HULL_RMG: VehicleDef = { ...base, id: 'ge.testHullRmg', name: 'hull RMG', mg: { bmg: 2, cmg: 4, rmg: 2 }, rmgMount: 'hull' };
const CMG_VCA: VehicleDef = { ...base, id: 'ge.testCmgVca', name: 'CMG VCA only', mg: { bmg: 2, cmg: 4 }, cmgVcaOnly: true };
const STUG: VehicleDef = { ...base, id: 'ge.testStug', name: 'StuG IIIG', turret: 'NT', mg: { aamg: 2 }, aamgVcaOnly: true };
const SMG: VehicleDef = { ...base, id: 'ge.testSmg', name: 'SPW sMG', tracked: false, movementType: 'halftrack', turret: 'NT', openTopped: true, ma: undefined, mg: { bmg: 2, aamg: 4 }, aamgNotVca: true };
const KV2: VehicleDef = { ...base, id: 'ge.testKv2', name: 'KV-2', turret: 'NT', mg: { bmg: 2, cmg: 4, rmg: 2 }, rmgMount: 'turret' };
// Aerosans (Russian Vehicle Notes 47.2, 47.3): "RVCA & Aerial NA" and "R/S VCA & Aerial NA".
const NKL: VehicleDef = { ...base, id: 'ge.testNkl', name: 'NKL-26', turret: 'NT', openTopped: true, ma: undefined, mg: { aamg: 4 }, maMg: { mg: 'aamg', rof: 1 }, aamgArc: 'notRearVca' };
const RF8: VehicleDef = { ...base, id: 'ge.testRf8', name: 'RF-8', turret: 'NT', ma: undefined, mg: { aamg: 4 }, maMg: { mg: 'aamg', rof: 1 }, aamgArc: 'sideCenterlines' };
const defs = [HULL_RMG, CMG_VCA, STUG, SMG, KV2, NKL, RF8];
const counters: Record<string, CounterDef> = Object.fromEntries([...defs, ...defs.flatMap((d) => vehicleMgDefs(d))].map((d) => [d.id, d]));

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const GE_FIRST = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const AT = 'yM5';
const map = testMap();
const near = [...map.hexes()].filter((h) => h.id !== AT && map.distance(AT, h.id) <= 3).map((h) => h.id).sort();
const inArc = (spine: number, h: string) => inCoveredArc(map.hex(AT)!.cube, spine, map.hex(h)!.cube);
// The hull and turret on spine 0: FRONT in that arc only, REAR in the rear (spine 3) arc only.
const FRONT = near.find((h) => inArc(0, h) && !inArc(2, h) && !inArc(3, h) && !inArc(4, h))!;
const REAR = near.find((h) => inArc(3, h) && !inArc(0, h) && !inArc(1, h) && !inArc(5, h))!;

const veh = (id: string, def: string, tags: Record<string, unknown> = {}): PieceSpec => ({ id, def, side: 'ge', hex: AT, tags: { vca: 0, ca: 0, ce: true, ...tags } });
const sq = (id: string, hex: string): PieceSpec => ({ id, def: 'ru.447', side: 'ru', hex });
const game = (pieces: PieceSpec[], asl = true, dice: number[] = Array(300).fill(5)) =>
  makeEngine({ pieces, scenario: GE_FIRST as never, modules: asl ? ASL : SK, counters, startPhase: 'PFPh', dice });
const refusal = (engine: Engine, s: GameState, a: object) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as never);
const fires = (engine: Engine, s: GameState, side = 'ge') =>
  engine.legalActions(s, side).filter((a) => a.type === 'fire').map((a) => (a as Action & { decl: { sw: string[]; target: string; tca?: number; vca?: number } }).decl);
const labels = (r: { events: { type: string; payload: unknown }[] }) =>
  r.events.filter((e) => e.type === 'sk1.fire.attack').flatMap((e) => ((e.payload as { explain?: { label: string }[] }).explain ?? []).map((n) => n.label));

describe('ASLRB D1.81-D1.83 vehicle MG arcs (full ASL)', () => {
  it('the test geometry exists', () => {
    expect([FRONT, REAR].every(Boolean)).toBe(true);
  });

  describe('D1.81 a hull Rear MG (erratum J7)', () => {
    it('fires into its rear hull Target Facing, never at its own hex; the Starter Kit reads it as a turret RMG and lets it', () => {
      const rear = game([veh('h', 'ge.testHullRmg'), sq('r', REAR)]);
      expect(refusal(rear.engine, rear.state, { type: 'fire', decl: { units: [], sw: ['h.rmg'], target: REAR } })).toBeNull();
      // An enemy in its own hex (who leaves it nothing else to fire at).
      const { engine, state } = game([veh('h', 'ge.testHullRmg'), sq('o', AT)]);
      expect(hullRmg(engine.env(state), state.pieces['h']!)).toBe(true);
      expect(mgArc(engine.env(state), state.pieces['h']!, 'rmg')).toEqual({ arcs: ['hullRear'], ownHex: false });
      expect(refusal(engine, state, { type: 'fire', decl: { units: [], sw: ['h.rmg'], target: AT } })).toMatch(/never at its own hex.*D1\.81/);
      expect(fires(engine, state).some((d) => d.sw.includes('h.rmg') && d.target === AT)).toBe(false);
      expect(fires(engine, state).some((d) => d.sw.includes('h.bmg') && d.target === AT)).toBe(true);
      const sk = game([veh('h', 'ge.testHullRmg'), sq('o', AT)], false);
      expect(hullRmg(sk.engine.env(sk.state), sk.state.pieces['h']!)).toBe(false);
      expect(refusal(sk.engine, sk.state, { type: 'fire', decl: { units: [], sw: ['h.rmg'], target: AT } })).toBeNull();
    });

    it('turns with neither the turret nor the hull: with the turret turned away it still fires to the rear of the hull', () => {
      const { engine, state } = game([veh('h', 'ge.testHullRmg', { ca: 3 }), sq('r', REAR), sq('f', FRONT)]);
      expect(refusal(engine, state, { type: 'fire', decl: { units: [], sw: ['h.rmg'], target: REAR } })).toBeNull();
      expect(refusal(engine, state, { type: 'fire', decl: { units: [], sw: ['h.rmg'], target: FRONT } })).toMatch(/rear hull Target Facing/);
      expect(fires(engine, state).some((d) => d.sw.includes('h.rmg') && d.target === FRONT)).toBe(false);
    });

    it('is not barred in the phase the MA fired (D1.82 binds a turret RMG only); the KV-2 turret RMG is', () => {
      const first = game([veh('h', 'ge.testHullRmg'), sq('r', REAR)]);
      const fired = { [FIRED_PHASE.ma]: firePhaseKeyOf(first.engine.env(first.state)) };
      const { engine, state } = game([veh('h', 'ge.testHullRmg', fired), veh('k', 'ge.testKv2', fired), sq('r', REAR)]);
      expect(vehicleMgUnavailable(engine.env(state), 'h.rmg')).toBeNull();
      expect(vehicleMgUnavailable(engine.env(state), 'k.rmg')).toMatch(/D1\.82/);
      // The Starter Kit reads every NT vehicle's RMG as a hull RMG.
      const sk = game([veh('k', 'ge.testKv2', fired), sq('r', REAR)], false);
      expect(vehicleMgUnavailable(sk.engine.env(sk.state), 'k.rmg')).toBeNull();
    });
  });

  describe('D1.82 a "CMG: VCA Only" CMG', () => {
    it('with the turret turned to the rear it may not fire there, outside the VCA; the Starter Kit lets it', () => {
      const { engine, state } = game([veh('c', 'ge.testCmgVca', { ca: 3 }), sq('r', REAR)]);
      expect(refusal(engine, state, { type: 'fire', decl: { units: [], sw: ['c.cmg'], target: REAR } })).toMatch(/VCA Only.*D1\.82/);
      expect(fires(engine, state).some((d) => d.sw.includes('c.cmg') && d.target === REAR)).toBe(false);
      const sk = game([veh('c', 'ge.testCmgVca', { ca: 3 }), sq('r', REAR)], false);
      expect(refusal(sk.engine, sk.state, { type: 'fire', decl: { units: [], sw: ['c.cmg'], target: REAR } })).toBeNull();
    });

    it('fires within both the TCA and the VCA', () => {
      const { engine, state } = game([veh('c', 'ge.testCmgVca'), sq('f', FRONT)]);
      expect(refusal(engine, state, { type: 'fire', decl: { units: [], sw: ['c.cmg'], target: FRONT } })).toBeNull();
    });
  });

  describe('D1.83 an AAMG with a restricted CA', () => {
    it('"MG:VCA only": outside the VCA it is offered only with the hull turn, which pays NT Case A; the Starter Kit fires all round', () => {
      const { engine, state } = game([veh('s', 'ge.testStug'), sq('r', REAR)]);
      expect(refusal(engine, state, { type: 'fire', decl: { units: [], sw: ['s.aamg'], target: REAR } })).toMatch(/only within the Vehicle Covered Arc.*D1\.83/);
      const offers = fires(engine, state).filter((d) => d.sw.includes('s.aamg') && d.target === REAR);
      expect(offers).toHaveLength(1);
      expect(offers[0]!.vca).toBeDefined();
      expect(inArc(offers[0]!.vca!, REAR)).toBe(true);
      const r = act(engine, state, { type: 'fire', decl: offers[0]! });
      expect(r.state.pieces['s']!.tags[T3.vca]).toBe(offers[0]!.vca);
      expect(labels(r)).toContain(`+${caChangeDrm('NT', spineChange(0, offers[0]!.vca!))} Covered Arc change`);
      const sk = game([veh('s', 'ge.testStug'), sq('r', REAR)], false);
      expect(refusal(sk.engine, sk.state, { type: 'fire', decl: { units: [], sw: ['s.aamg'], target: REAR } })).toBeNull();
      expect(fires(sk.engine, sk.state).some((d) => d.sw.includes('s.aamg') && d.vca !== undefined)).toBe(false);
    });

    it('within the VCA it fires with no Case A (Q&A (c)), and offers no turn (Q&A (b))', () => {
      const { engine, state } = game([veh('s', 'ge.testStug'), sq('f', FRONT)]);
      const offers = fires(engine, state).filter((d) => d.sw.includes('s.aamg'));
      expect(offers).toEqual([{ units: [], sw: ['s.aamg'], target: FRONT }]);
      const r = act(engine, state, { type: 'fire', decl: offers[0]! });
      expect(labels(r).some((l) => /Covered Arc/.test(l))).toBe(false);
    });

    it('"MG: NA VCA": not within the VCA; the hull turns it away; the BMG keeps the VCA', () => {
      const { engine, state } = game([veh('m', 'ge.testSmg'), sq('f', FRONT), sq('r', REAR)]);
      expect(refusal(engine, state, { type: 'fire', decl: { units: [], sw: ['m.aamg'], target: FRONT } })).toMatch(/may not fire within the Vehicle Covered Arc.*D1\.83/);
      expect(refusal(engine, state, { type: 'fire', decl: { units: [], sw: ['m.aamg'], target: REAR } })).toBeNull();
      const turn = fires(engine, state).find((d) => d.sw.length === 1 && d.sw[0] === 'm.aamg' && d.target === FRONT);
      expect(turn?.vca).toBeDefined();
      expect(inArc(turn!.vca!, FRONT)).toBe(false);
      expect(refusal(engine, state, { type: 'fire', decl: { units: [], sw: ['m.bmg'], target: FRONT } })).toBeNull();
    });

    it('pays no Case A for the turn the BMG made earlier in the phase (Q&A (a))', () => {
      const { engine, state } = game([veh('m', 'ge.testSmg'), sq('f', FRONT), sq('r', REAR)]);
      const bmg = fires(engine, state).find((d) => d.sw.length === 1 && d.sw[0] === 'm.bmg' && d.target === REAR && d.vca !== undefined)!;
      const s = act(engine, state, { type: 'fire', decl: bmg }).state;
      // The hull now faces REAR; FRONT is outside the VCA, where the AAMG may fire.
      expect(inArc(s.pieces['m']!.tags[T3.vca] as number, FRONT)).toBe(false);
      const r = act(engine, s, { type: 'fire', decl: { units: [], sw: ['m.aamg'], target: FRONT } });
      expect(labels(r).some((l) => /Covered Arc/.test(l))).toBe(false);
    });

    it('across the turn: after the turning shot nothing is left over; next Player Turn it fires in the new VCA and moves', () => {
      const { engine, state } = game([veh('s', 'ge.testStug'), sq('r', REAR)]);
      const shot = fires(engine, state).find((d) => d.sw.includes('s.aamg') && d.target === REAR)!;
      let s = act(engine, state, { type: 'fire', decl: shot }).state;
      s = playTo(engine, s, 'ge', 'PFPh');
      expect(s.turn).toBe(2);
      expect(playerTurnLeftovers(s)).toEqual([]);
      const r = act(engine, s, { type: 'fire', decl: { units: [], sw: ['s.aamg'], target: REAR } });
      expect(labels(r).some((l) => /Covered Arc/.test(l))).toBe(false);
      s = playTo(engine, playTo(engine, r.state, 'ge', 'PFPh'), 'ge', 'MPh');
      expect(s.turn).toBe(3);
      s = act(engine, s, { type: 'vmove.start', vehicle: 's' }).state;
      while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
      expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.step')).toBe(true);
    });
  });
});

describe('Russian Vehicle Notes 47.2, 47.3: the Aerosans\' AAMG', () => {
  // With the hull on spine 0: SIDE lies only in the spine 1 arc (in front of the starboard side Target Facing's centerline),
  // AFT only in the spine 2 arc (behind it).
  const SIDE = near.find((h) => inArc(1, h) && !inArc(0, h) && !inArc(2, h))!;
  const AFT = near.find((h) => inArc(2, h) && !inArc(1, h) && !inArc(3, h))!;
  const shot = (engine: Engine, s: GameState, mg: string, target: string) => refusal(engine, s, { type: 'fire', decl: { units: [], sw: [mg], target } });

  it('the NKL-26 fires all round but into its "rear" VCA, which it reaches only by turning the hull', () => {
    const { engine, state } = game([veh('n', 'ge.testNkl'), sq('r', REAR), sq('f', FRONT), sq('a', AFT)]);
    expect(shot(engine, state, 'n.aamg', FRONT)).toBeNull();
    expect(shot(engine, state, 'n.aamg', AFT)).toBeNull();
    expect(shot(engine, state, 'n.aamg', REAR)).toMatch(/"rear" VCA.*47\.2/);
    const offers = fires(engine, state).filter((d) => d.sw.includes('n.aamg') && d.target === REAR);
    expect(offers).toHaveLength(1);
    expect(offers[0]!.vca).toBeDefined();
    const sk = game([veh('n', 'ge.testNkl'), sq('r', REAR)], false);
    expect(shot(sk.engine, sk.state, 'n.aamg', REAR)).toBeNull();
  });

  it('the RF-8 fires only forward of its side Target Facings\' centerlines', () => {
    const { engine, state } = game([veh('f', 'ge.testRf8'), sq('s', SIDE), sq('a', AFT), sq('r', REAR)]);
    expect([SIDE, AFT].every(Boolean)).toBe(true);
    expect(shot(engine, state, 'f.aamg', SIDE)).toBeNull();
    expect(shot(engine, state, 'f.aamg', AFT)).toMatch(/centerlines.*47\.3/);
    expect(shot(engine, state, 'f.aamg', REAR)).toMatch(/centerlines.*47\.3/);
  });
});
