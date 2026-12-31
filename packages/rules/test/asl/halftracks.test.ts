import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, FireAttackCtx, PrcCollateralFn, VehicleDef } from '../../src';
import { VS, applyVehicleEffect, aslCoreModules, simpleDeclarations, isArmoredHalftrack, isCarrier, passengerCe, passengersCe, piecesModule, turnModule, vehicleMgDefs } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Armored halftracks (ASLRB D6.6-D6.66): the SPW 251/1 (OT, AF 1, 15 PP) with a German squad aboard; its Passengers CE or
 * BU with its crew (D5.33), Vulnerable only when CE or to a firer whose elevation advantage exceeds the range (D6.61), BU
 * through a Stun (D5.34), a pin (A7.821); broken Passengers under DM (D6.66); a SW left in an AFV (D6.4).
 */
const SPW: VehicleDef = {
  id: 'ge.spw2511', nationality: 'ge', name: 'SPW 251/1', kind: 'vehicle', tracked: false, movementType: 'halftrack', pp: 15, tow: 7, mp: 16, groundPressure: 'normal',
  af: { hull: { front: 1, side: 1, rear: 1 }, turret: { front: 1, side: 1, rear: 1 } }, turret: 'NT', targetSize: 'small', mg: { aamg: 3 }, maMg: { mg: 'aamg', rof: 1 }, cs: 5, openTopped: true, ceDrm: 2, crewMorale: 8, cvp: 0,
};
const SDKFZ7: VehicleDef = { ...SPW, id: 'ge.sdkfz7', name: 'SdKfz 7', unarmored: true, af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, mg: {}, maMg: undefined, pp: 12 };
const FLAK: VehicleDef = { ...SPW, id: 'ge.flakHt', name: 'AA halftrack', pp: undefined };
// An armored car with room for Passengers: an AFV that is neither a halftrack nor a Carrier (D6.4).
const AC: VehicleDef = { ...SPW, id: 'ge.acPp', name: 'Armored car', movementType: undefined, pp: 3, openTopped: false };
const CARRIER_A: VehicleDef = {
  id: 'br.carra', nationality: 'br', name: 'Carrier A', kind: 'vehicle', tracked: true, pp: 4, tow: 10, mp: 16, groundPressure: 'low', af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } },
  turret: 'NT', targetSize: 'verySmall', mg: { bmg: 2 }, maMg: { mg: 'bmg', rof: 1 }, cs: 3, alwaysCe: true, vehicleClass: 'APC', openTopped: true, ceDrm: 2, crewMorale: 8, cvp: 0,
};
const GE_CREW = { id: 'ge.128c', nationality: 'ge', kind: 'crew', quality: 'E', fp: 1, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: true } as CounterDef;
const counters: Record<string, CounterDef> = Object.fromEntries([SPW, SDKFZ7, FLAK, AC, CARRIER_A, GE_CREW, ...vehicleMgDefs(SPW), ...vehicleMgDefs(CARRIER_A)].map((d) => [d.id, d]));

const testModule: RuleModule = {
  id: 'test.halftracks',
  install(r) {
    r.action<Action & { vehicle: string; effect: 'stun' | 'shock' | 'wreck' }>({ type: 'test.effect', decisionKinds: ['phase'], resolve: (ctx, a) => applyVehicleEffect(ctx, a.vehicle, a.effect, 'test') });
    r.action<Action & { id: string; tags: Record<string, unknown> }>({ type: 'test.tag', decisionKinds: ['phase'], resolve: (ctx, a) => ctx.emit('piece.tagged', { id: a.id, tags: a.tags as Record<string, never> }) });
    r.action<Action & { vehicle: string; column: number; finalDr?: number }>({
      type: 'test.collateral',
      decisionKinds: ['phase'],
      resolve: (ctx, a) => ctx.proc<PrcCollateralFn>(VS.prcCollateral)(ctx, { vehicle: a.vehicle, column: a.column, originalDr: 7, kind: a.finalDr === undefined ? 'specific' : 'general', reason: 'test', ...(a.finalDr !== undefined ? { finalDr: a.finalDr } : {}) }),
    });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, testModule];
const SIDES = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'am', name: 'American', nationality: 'am', elr: 3 }] };

const spw = (tags: Record<string, unknown> = { ce: true }, def = 'ge.spw2511'): PieceSpec => ({ id: 'v', def, side: 'ge', hex: 'yM5', tags: { vca: 0, ca: 0, ...tags } });
const BASE = (tags?: Record<string, unknown>): PieceSpec[] => [spw(tags), { id: 'g', def: 'ge.467', side: 'ge', aboard: 'v' }, { id: 'a', def: 'am.666', side: 'am', hex: 'yM6' }, { id: 'a2', def: 'am.666', side: 'am', hex: 'yM8' }];
const game = (pieces: PieceSpec[] = BASE(), startPhase = 'MPh', terrain = {}) => makeEngine({ pieces, scenario: SIDES as never, modules: ASL, counters, startPhase, terrain, dice: Array(400).fill(3) });
const play = (engine: Engine, s: GameState, ...as: Record<string, unknown>[]) => as.reduce((t, a) => act(engine, t, a as never).state, s);
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
const attackFrom = (firer: string, hex: string, dist: number): FireAttackCtx => ({ mode: 'prep', side: 'am', target: 'yM5', parts: [{ piece: firer, firer, kind: 'inherent', hex, range: 6, dist }], targets: [], hindrance: 0 }) as FireAttackCtx;
const vulnerable = (engine: Engine, s: GameState, unit: string, attack?: FireAttackCtx) => engine.env(s).query('prc.vulnerable', { unit, ...(attack ? { attack } : {}) }, false);
const ceDrm = (engine: Engine, s: GameState, unit: string, attack?: FireAttackCtx) => engine.env(s).query('prc.collateralDrm', { unit, kind: 'specific', ...(attack ? { attack } : {}) }, 0);

describe('D6.6: what is an armored halftrack', () => {
  it('the SPW 251/1 is one; the SdKfz 7 (unarmored) and a halftrack with no #PP are not; a Carrier is a Carrier', () => {
    expect(isArmoredHalftrack(SPW)).toBe(true);
    expect(isArmoredHalftrack(SDKFZ7)).toBe(false);
    expect(isArmoredHalftrack(FLAK)).toBe(false);
    expect(isCarrier(CARRIER_A)).toBe(true);
    expect(isCarrier(SPW)).toBe(false);
  });
});

describe('D6.61/D6.62: Passengers CE or BU with the crew', () => {
  it('a CE SPW\'s Passengers are CE and Vulnerable with the +2 CE DRM; a BU one\'s are neither', () => {
    const { engine, state } = game();
    expect(passengerCe(engine.env(state), 'g')).toBe(true);
    expect(vulnerable(engine, state, 'g')).toBe(true);
    expect(ceDrm(engine, state, 'g')).toBe(2);
    const bu = game(BASE({}));
    expect(passengerCe(bu.engine.env(bu.state), 'g')).toBe(false);
    expect(vulnerable(bu.engine, bu.state, 'g', attackFrom('a', 'yM6', 1))).toBe(false);
  });

  it('BU Passengers are Vulnerable to a firer whose elevation advantage exceeds the range, the CE DRM reduced by the excess', () => {
    const { engine, state } = game(BASE({}), 'MPh', { yM6: { terrain: 'open', elevation: 2 }, yM8: { terrain: 'open', elevation: 2 } });
    // Level 2 at range 1: one level beyond the range, +2 reduced to +1.
    expect(vulnerable(engine, state, 'g', attackFrom('a', 'yM6', 1))).toBe(true);
    expect(ceDrm(engine, state, 'g', attackFrom('a', 'yM6', 1))).toBe(1);
    // Level 2 at range 3: no advantage beyond the range.
    expect(vulnerable(engine, state, 'g', attackFrom('a2', 'yM8', 3))).toBe(false);
  });

  it('the crew Buttoning Up takes its Passengers along (D5.33); a Passenger BU entry is refused while the crew acts', () => {
    const { engine, state } = game();
    expect(check(engine, state, { type: 'vmove.paxCe', vehicle: 'v', ce: false })).toMatch(/together/);
    const s = play(engine, state, { type: 'vmove.ce', vehicle: 'v', ce: false });
    expect(s.pieces['v']!.tags['paxBu']).toBe(true);
    expect(passengerCe(engine.env(s), 'g')).toBe(false);
    expect(vulnerable(engine, s, 'g')).toBe(false);
  });

  it('a Stun Buttons the Passengers Up; they may not become CE again that Player Turn, and become CE with the crew the next', () => {
    const { engine, state } = game();
    let s = play(engine, state, { type: 'test.effect', vehicle: 'v', effect: 'stun' });
    expect(passengersCe(engine.env(s), s.pieces['v']!)).toBe(false);
    expect(check(engine, s, { type: 'vmove.paxCe', vehicle: 'v', ce: true })).toMatch(/Stunned|together/);
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.pieces['v']!.tags['stun']).not.toBe('fresh');
    s = play(engine, s, { type: 'vmove.ce', vehicle: 'v', ce: true });
    expect(s.pieces['v']!.tags['paxBu']).toBeUndefined();
    expect(passengerCe(engine.env(s), 'g')).toBe(true);
    // The once-per-phase key went with the phase; the Passengers still unload as usual.
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'pass.unload' || a.type === 'vmove.begin' || a.type === 'move.start')).toBe(true);
  });

  it('A7.821: a CE Passenger pinned goes beneath a BU counter of its own; next MPh it becomes CE again (D5.33)', () => {
    const { engine, state } = game(BASE(), 'PFPh');
    let s = play(engine, state, { type: 'test.tag', id: 'g', tags: { pinned: true } });
    expect(s.pieces['g']!.tags['paxBu']).toBe(true);
    s = playTo(engine, playTo(engine, s, 'am', 'RPh'), 'ge', 'MPh');
    expect(s.pieces['g']!.tags['pinned']).toBeUndefined();
    expect(passengerCe(engine.env(s), 'g')).toBe(false);
    expect(check(engine, s, { type: 'vmove.paxCe', vehicle: 'v', ce: true })).toBeNull();
    s = play(engine, s, { type: 'vmove.paxCe', vehicle: 'v', ce: true });
    expect(s.pieces['g']!.tags['paxBu']).toBeUndefined();
    expect(passengerCe(engine.env(s), 'g')).toBe(true);
    expect(check(engine, s, { type: 'vmove.paxCe', vehicle: 'v', ce: true })).not.toBeNull();
  });

  it('with no crew to follow (Abandoned), the Passengers Button Up and expose themselves', () => {
    const { engine, state } = game(BASE({ ce: true, abandoned: true }));
    let s = play(engine, state, { type: 'vmove.paxCe', vehicle: 'v', ce: false });
    expect(passengerCe(engine.env(s), 'g')).toBe(false);
    expect(check(engine, s, { type: 'vmove.paxCe', vehicle: 'v', ce: true })).toMatch(/once per phase/);
    s = playTo(engine, s, 'ge', 'APh');
    s = play(engine, s, { type: 'vmove.paxCe', vehicle: 'v', ce: true });
    expect(passengerCe(engine.env(s), 'g')).toBe(true);
  });
});

describe('D6.66: broken Passengers and DM', () => {
  const broken = (): PieceSpec[] => [spw({}), { id: 'g', def: 'ge.467', side: 'ge', aboard: 'v', tags: { broken: true } }, { id: 'a', def: 'am.666', side: 'am', hex: 'yM6' }];
  it('an attack whose column could still give a CE (+2) target a NMC puts the broken Passenger under DM; a weak one does not', () => {
    const { engine, state } = game(broken(), 'PFPh');
    // Column 1 with +3 more DRM: the best DR (2) +2 CE +3 is 7, no result.
    let s = play(engine, state, { type: 'test.collateral', vehicle: 'v', column: 1, finalDr: 10 });
    expect(s.pieces['g']!.tags['dm']).toBeUndefined();
    s = play(engine, s, { type: 'test.collateral', vehicle: 'v', column: 16, finalDr: 10 });
    expect(s.pieces['g']!.tags['dm']).toBe(true);
  });
});

describe('D6.4: SW left in an AFV', () => {
  it('when the last Passenger of an armored car unloads, the LMG lying in it is placed beneath it; a halftrack keeps its SW', () => {
    const pieces: PieceSpec[] = [
      { id: 'ac', def: 'ge.acPp', side: 'ge', hex: 'yM5', tags: { vca: 0, ca: 0 } },
      { id: 'h', def: 'ge.247', side: 'ge', aboard: 'ac' },
      { id: 'lmg', def: 'ge.LMG', side: 'ge', aboard: 'ac' },
      { id: 'v', def: 'ge.spw2511', side: 'ge', hex: 'yM3', tags: { vca: 0, ca: 0, ce: true } },
      { id: 'h2', def: 'ge.247', side: 'ge', aboard: 'v' },
      { id: 'lmg2', def: 'ge.LMG', side: 'ge', aboard: 'v' },
    ];
    const { engine, state } = game(pieces);
    let s = play(engine, state, { type: 'vmove.begin', vehicle: 'ac' });
    s = play(engine, s, { type: 'pass.unload', vehicle: 'ac', units: ['h'] });
    expect(s.pieces['lmg']!.loc).toEqual({ kind: 'hex', hex: 'yM5' });
    expect(s.pieces['lmg2']!.loc).toEqual({ kind: 'aboard', by: 'v' });
  });
});

describe('D6.84: Carriers', () => {
  const carrier = (tags: Record<string, unknown> = { ce: true }): PieceSpec[] => [
    { id: 'c', def: 'br.carra', side: 'br', hex: 'yM5', tags: { vca: 0, ca: 0, ...tags } },
    { id: 'l', def: 'ge.L80', side: 'br', aboard: 'c' },
    { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM8' },
  ];
  const BR = { firstSide: 'br', sides: [{ side: 'br', name: 'British', nationality: 'br', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
  const cgame = (pieces = carrier()) => makeEngine({ pieces, scenario: BR as never, modules: ASL, counters, startPhase: 'MPh', dice: Array(400).fill(3) });
  it('the Button Up entry is refused with the reason; a Stun leaves it CE; its Passengers stay CE and Vulnerable', () => {
    const { engine, state } = cgame();
    expect(check(engine, state, { type: 'vmove.ce', vehicle: 'c', ce: false })).toBe('A Carrier is never Buttoned Up (ASLRB D6.84)');
    expect(engine.legalActions(state, 'br').some((a) => a.type === 'vmove.ce')).toBe(false);
    let s = play(engine, state, { type: 'test.effect', vehicle: 'c', effect: 'stun' });
    expect(s.pieces['c']!.tags['ce']).toBe(true);
    expect(vulnerable(engine, s, 'l')).toBe(true);
    expect(ceDrm(engine, s, 'l')).toBe(2);
    s = play(engine, s, { type: 'test.effect', vehicle: 'c', effect: 'shock' });
    expect(s.pieces['c']!.tags['ce']).toBe(true);
    expect(engine.env(s).query('vehicle.riderCapacity', { vehicle: 'c' }, 0)).toBe(8);
    // Next Player Turn it is still CE and may move.
    s = playTo(engine, s, 'br', 'MPh');
    expect(s.pieces['c']!.tags['ce']).toBe(true);
  });
});

describe('D6.62, C7.42: Passenger fire', () => {
  const refusal = (engine: Engine, s: GameState, unit: string) => engine.env(s).query('prc.fireRefusal', { unit, mode: 'prep' }, null);
  it('a CE Passenger may fire; a BU one may not; a Shocked halftrack\'s may not', () => {
    const ce = game(BASE(), 'PFPh');
    expect(refusal(ce.engine, ce.state, 'g')).toBeNull();
    const bu = game(BASE({}), 'PFPh');
    expect(refusal(bu.engine, bu.state, 'g')).toMatch(/must be CE to fire/);
    const s = play(ce.engine, ce.state, { type: 'test.effect', vehicle: 'v', effect: 'shock' });
    expect(refusal(ce.engine, s, 'g')).toMatch(/Shocked/);
  });
});

describe('D6.61, D6.62, A6.5: Reciprocity: BU Passengers return fire at a firer whose elevation advantage exceeds the range', () => {
  // yM6 on a level-2 hill: an elevation advantage of 2 over the halftrack at range 1; yM8 on level 2 at range 3 has none beyond it.
  const HILL = { yM6: { terrain: 'open', elevation: 2 }, yM8: { terrain: 'open', elevation: 2 } };
  const illegal = (engine: Engine, s: GameState, decl: Record<string, unknown>) => engine.env(s).query('fire.illegal', { decl: { units: [], sw: [], ...decl } as never, mode: 'prep', side: 'ge' }, null);
  it('a BU Passenger may fire at the hill adjacent, not at the one three hexes off; it is offered that attack alone; it still may not direct', () => {
    const { engine, state } = game([...BASE({}), { id: 'l', def: 'ge.L81', side: 'ge', aboard: 'v' }], 'PFPh', HILL);
    expect(illegal(engine, state, { units: ['g'], target: 'yM6' })).toBeNull();
    expect(illegal(engine, state, { units: ['g'], target: 'yM8' })).toMatch(/must be CE to fire/);
    const decls = simpleDeclarations(engine.env(state), 'ge', ['yM6', 'yM8'], 'prep');
    expect(decls.some((d) => d.units.includes('g') && d.target === 'yM6')).toBe(true);
    expect(decls.some((d) => d.units.includes('g') && d.target === 'yM8')).toBe(false);
    // Directing is not firing: D6.62's EXC is for fire alone.
    expect(illegal(engine, state, { units: ['g'], target: 'yM6', directors: ['l'] })).toMatch(/may not direct/);
    // With no such firer on the map, no BU Passenger is offered anything.
    const flat = game(BASE({}), 'PFPh');
    expect(simpleDeclarations(flat.engine.env(flat.state), 'ge', ['yM6'], 'prep').some((d) => d.units.includes('g'))).toBe(false);
  });

  it('the BU Passenger fires its Prep Fire at the hill; next Player Turn it is unmarked and the halftrack moves', () => {
    const { engine, state } = game(BASE({}), 'PFPh', HILL);
    let s = act(engine, state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'yM6' } } as never).state;
    expect(s.pieces['g']!.tags['fire']).toBe('prep');
    // This MPh the halftrack is frozen by its Passenger's Prep Fire (D.3).
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.pieces['v']!.tags['fire']).toBe('prep');
    s = playTo(engine, s, 'am', 'MPh');
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.pieces['g']!.tags['fire']).toBeUndefined();
    expect(s.pieces['v']!.tags['fire']).toBeUndefined();
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start' && (a as { vehicle?: string }).vehicle === 'v')).toBe(true);
  });
});

describe('C7.7: an armored halftrack destroyed by a non-burning kill', () => {
  it('its Passengers each make a Survival DR (D6.9): a DR of 6, not below the CS# 5, eliminates the squad', () => {
    const { engine, state } = game();
    const s = play(engine, state, { type: 'test.effect', vehicle: 'v', effect: 'wreck' });
    expect(s.pieces['v']!.tags['wreck']).toBe(true);
    expect(s.pieces['g']!.loc).toEqual({ kind: 'eliminated' });
  });
});

describe('D.8, D5.341, D6.62: an IFT attack on a CE armored halftrack is one General Collateral Attack on its crew and Passengers', () => {
  // Three American squads adjacent fire 36 FP (PBF) at the SPW with a 4-6-7 aboard: the Original DR 2 (+2 CE) is a KIA for
  // the crew and the Passengers alike (Collateral Attack Table note 3: the AFV is unaffected; the attack falls on its
  // Vulnerable PRC together). The crew's Recall from that same attack does not shield the Passengers: D.8's "are/become
  // shocked or stunned" is the attack on the vehicle, which here has none.
  const pieces = (): PieceSpec[] => [spw(), { id: 'g', def: 'ge.467', side: 'ge', aboard: 'v' }, ...['a', 'b', 'c'].map((id) => ({ id, def: 'am.666', side: 'am', hex: 'yM6' }))];
  it('a KIA Recalls the crew and eliminates the CE Passengers; the next Player Turn the Recalled halftrack plays on', () => {
    const { engine, state } = makeEngine({ pieces: pieces(), scenario: SIDES as never, modules: ASL, counters, startPhase: 'DFPh', dice: [1, 1, ...Array(400).fill(3)] });
    let s = act(engine, state, { type: 'fire', decl: { units: ['a', 'b', 'c'], sw: [], target: 'yM5' } } as never).state;
    expect(s.pieces['v']!.tags['stunRecall']).toBe(true);
    expect(s.pieces['g']!.loc).toEqual({ kind: 'eliminated' });
    s = playTo(engine, s, 'am', 'MPh');
    expect(s.pieces['v']!.loc.kind).toBe('hex');
  });
});
