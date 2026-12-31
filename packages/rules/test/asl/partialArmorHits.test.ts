import { describe, expect, it } from 'vitest';
import type { Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { VEHICLE_LINE_EVENT, aslCoreModules, piecesModule, playerTurnLeftovers, turnModule, vehicleMgDefs, type CounterDef, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { RU_VS_GE, act, makeEngine, playTo, type PieceSpec } from '../fixtures';
import { testFire } from './helpers';

/*
 * FT, MOL and DC against a Partially Armored AFV (ASLRB D1.22, A7.308, C3.9, D3.2; Q&A [K33] to A22.34, A22.612, A23.5, C3.9 &
 * D1.22): "For MOL/DC/FT is the TK DR used to determine Hit Location (C3.9)? Yes, although for DC it is the Position DR ... If
 * hit in an armored Aspect, the attack against the AFV is treated like any other armored vehicle. If hit in an unarmored Aspect,
 * the AFV is attacked in accordance with A7.308." A Marder III(t)H-like ★T AFV in yM6 faces hexspine 0: from yM7 it shows its
 * rear; a turret hit (coloured die below the white) there is on the unarmored upper Aspect, a hull hit on armor.
 */
const MARDER: VehicleDef = {
  id: 'ge.testPa', name: 'Marder III(t)H', nationality: 'ge', kind: 'vehicle', tracked: true, mp: 11, groundPressure: 'normal',
  af: { hull: { front: 4, side: 1, rear: 1 }, turret: { front: 3, side: 1, rear: 1 } }, turret: 'NT', targetSize: 'normal', openTopped: true,
  ma: { type: 'AT', caliber: 75, barrel: 'L', rof: 1, ammo: { he: true, ap: true } }, mg: {}, partiallyArmored: 'turretRear', ceDrm: 3, crewMorale: 8, cvp: 0,
};
const RU_DC = { id: 'ru.DC', nationality: 'ru', kind: 'sw', type: 'DC', fp: 30, range: 1, pp: 1, x: 12 } as unknown as CounterDef;
const counters: Record<string, CounterDef> = Object.fromEntries([MARDER, RU_DC, ...vehicleMgDefs(MARDER)].map((d) => [d.id, d]));
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, testFire];
const ev = (events: readonly { type: string; payload: unknown }[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const marder = (hex = 'yM6'): PieceSpec => ({ id: 'pa', def: MARDER.id, side: 'ge', hex, tags: { vca: 0, ca: 0 } });

describe('ASLRB D1.22: the FT To Kill DR places the hit on a Partially Armored AFV', () => {
  const ftGame = (from: string, dice: number[]) =>
    makeEngine({ pieces: [{ id: 'sq', def: 'ru.447', side: 'ru', hex: from }, { id: 'ft', def: 'ge.FT', side: 'ru', heldBy: 'sq' }, marder()], scenario: { ...RU_VS_GE, firstSide: 'ru' }, modules: ASL, counters, startPhase: 'PFPh', dice: [...dice, ...Array(60).fill(4)] });
  const ftAt = (from: string, dice: number[]) => {
    const { engine, state } = ftGame(from, dice);
    return act(engine, state, { type: 'test.fire', mode: 'prep', decl: { units: [], sw: ['ft'], target: 'yM6', vsVehicle: 'pa' } } as never);
  };

  it('a turret hit through the rear is on the unarmored Aspect: the ★ Vehicle line with the FT\'s 24 FP; a hull hit is the FT To Kill attempt', () => {
    const turret = ftAt('yM7', [5, 2]);
    expect(ev(turret.events, VEHICLE_LINE_EVENT)[0]).toMatchObject({ vehicle: 'pa', column: 24 });
    expect(ev(turret.events, 'sk3.toKill')).toHaveLength(0);
    const hull = ftAt('yM7', [2, 5]);
    expect(ev(hull.events, VEHICLE_LINE_EVENT)).toHaveLength(0);
    expect(ev(hull.events, 'sk3.toKill')[0]).toMatchObject({ ammo: 'FT', location: 'hull', facing: 'rear' });
  });

  it('from the front a turret hit is armored; from the AFV\'s own hex it is the rear Target Facing (D3.2), open on a turret hit', () => {
    const front = ftAt('yM5', [5, 2]);
    expect(ev(front.events, VEHICLE_LINE_EVENT)).toHaveLength(0);
    expect(ev(front.events, 'sk3.toKill')[0]).toMatchObject({ location: 'turret', facing: 'front' });
    const same = ftAt('yM6', [5, 2]);
    expect(ev(same.events, VEHICLE_LINE_EVENT)[0]).toMatchObject({ vehicle: 'pa' });
  });

  it('the FT is used up as any FT attack; the next Player Turn begins with nothing left over', () => {
    const { engine, state } = ftGame('yM7', [5, 2]);
    let s = act(engine, state, { type: 'test.fire', mode: 'prep', decl: { units: [], sw: ['ft'], target: 'yM6', vsVehicle: 'pa' } } as never).state;
    expect(s.pieces['sq']!.tags['ftDcUsed']).toBe('ft');
    s = playTo(engine, s, 'ge', 'PFPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
  });
});

describe('ASLRB D1.22: a MOL against a Partially Armored AFV', () => {
  const MOL_SSR = { module: 'molotov', params: { side: 'ru' }, text: 'MOL capability (A22.6)' };
  const molAt = (dice: number[]) => {
    const { engine, state } = makeEngine({ pieces: [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'yM7' }, marder()], scenario: { ...RU_VS_GE, firstSide: 'ru', ssr: [MOL_SSR] as never }, modules: ASL, counters, startPhase: 'PFPh', dice: [...dice, ...Array(60).fill(4)] });
    return act(engine, state, { type: 'fire', decl: { units: ['r'], sw: [], target: 'yM6', mol: 'r', vsVehicle: 'pa' } });
  };

  it('a turret hit through the rear: the ★ Vehicle line with the attack\'s FP and the same DR; a hull hit: the MOL To Kill DR', () => {
    // The MOL Check dr 3 (squad ≤ 3), then the DR.
    const turret = molAt([3, 5, 2]);
    expect(ev(turret.events, VEHICLE_LINE_EVENT)[0]).toMatchObject({ vehicle: 'pa', dr: 7 });
    expect(ev(turret.events, 'sk3.toKill').filter((t) => t['ammo'] === 'MOL')).toHaveLength(0);
    const hull = molAt([3, 2, 5]);
    expect(ev(hull.events, VEHICLE_LINE_EVENT)).toHaveLength(0);
    expect(ev(hull.events, 'sk3.toKill')[0]).toMatchObject({ ammo: 'MOL', location: 'hull', facing: 'rear' });
  });
});

describe('ASLRB D1.22: a DC Placed on a Partially Armored AFV, its Position DR placing the hit', () => {
  function playUntil(engine: Engine, state: GameState, until: (s: GameState) => boolean, steps = 300): GameState {
    let s = state;
    for (let i = 0; i < steps && !until(s); i++) {
      const d = engine.currentDecision(s)!;
      const options = engine.legalActions(s, d.owner);
      s = engine.submit(s, options.find((x) => x.type === 'endPhase') ?? options.find((x) => x.type === 'defPass') ?? options.find((x) => x.type === 'move.end') ?? options[0]!).state;
    }
    return s;
  }
  const dcAt = (dice: number[]) => {
    const { engine, state } = makeEngine({ pieces: [marder('yM5'), { id: 'r', def: 'ru.447', side: 'ru', hex: 'yM6' }, { id: 'dc', def: 'ru.DC', side: 'ru', heldBy: 'r' }], scenario: { ...RU_VS_GE, firstSide: 'ru' }, modules: ASL, counters, startPhase: 'MPh', dice: [...dice, ...Array(60).fill(6)] });
    let s = act(engine, state, { type: 'move.start', units: ['r'] }).state;
    s = playUntil(engine, act(engine, s, { type: 'move.placeDc', dc: 'dc', target: 'yM5', vehicle: 'pa' }).state, (x) => engine.currentDecision(x)?.kind !== 'firstFire');
    s = playUntil(engine, s, (x) => x.phase === 'DFPh');
    const t = act(engine, s, { type: 'endPhase' });
    return { engine, t, events: t.events as LoggedEvent[] };
  };

  it('placed through the rear, a turret placement is on the unarmored Aspect: the ★ Vehicle line with the DC\'s 30 FP', () => {
    // PAATC 1+1; Position DR white 6, coloured 3 (a turret hit), -3 (rear, Open-Topped): 6, not Optimally Positioned; the DR.
    const { events } = dcAt([1, 1, 6, 3, 3, 3]);
    const pos = ev(events, 'sk3.dcPlacement')[0]!;
    expect(pos).toMatchObject({ result: 'armor' });
    expect(pos['aerialAf']).toBeUndefined();
    expect(ev(events, VEHICLE_LINE_EVENT)[0]).toMatchObject({ vehicle: 'pa', column: 30 });
    expect(ev(events, 'sk3.toKill')).toHaveLength(0);
  });
});

describe('C7.31: an ordnance hit on a Partially Armored AFV\'s unarmored Aspect', () => {
  // A T-34 in yM8, two hexes behind the Marder's rear, fires its MA (AP) at it in the PFPh.
  const shoot = (dice: number[], targetType: 'VTT' = 'VTT') => {
    const { engine, state } = makeEngine({ pieces: [{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM8', tags: { vca: 0, ca: 0 } }, marder()], scenario: { ...RU_VS_GE, firstSide: 'ru' }, modules: ASL, counters, startPhase: 'PFPh', dice: [...dice, ...Array(60).fill(4)] });
    return act(engine, state, { type: 'fire.ordnance', shot: { weapon: 't34', target: 'yM6', targetType, ammo: 'AP' } } as never);
  };

  it('a turret hit through the rear is "treated as an unarmored vehicle", on the Unarmored line of the To Kill Table; a hull hit is on armor', () => {
    const turret = shoot([3, 1]);
    expect(ev(turret.events, 'asl.truck.toKill')[0]).toMatchObject({ target: 'pa', ammo: 'AP' });
    expect(ev(turret.events, 'sk3.toKill')).toHaveLength(0);
    const hull = shoot([1, 3]);
    expect(ev(hull.events, 'asl.truck.toKill')).toHaveLength(0);
    expect(ev(hull.events, 'sk3.toKill')[0]).toMatchObject({ location: 'hull', facing: 'rear' });
  });
});
