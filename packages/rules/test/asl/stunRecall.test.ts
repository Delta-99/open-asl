import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, applyVehicleEffect, piecesModule, turnModule, vehicleMgDefs, type CounterDef, type FireDeclaration, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { T3 } from '../../src/sk3/status';
import { RU_VS_GE, act, makeEngine, playTo } from '../fixtures';

/*
 * Russian Multi-Applicable Vehicle Note Q ("Stun=Recall & CE/FP NA"): an NKL-26-like vehicle in yM5 with an AAMG, a German
 * squad in yM3. A Stun Recalls it; it may never go CE nor fire again. The same vehicle without the Note keeps a plain Stun.
 */
const testModule: RuleModule = {
  id: 'test.stunRecall',
  install(r) {
    r.action<Action & { vehicle: string }>({ type: 'test.stun', decisionKinds: ['phase'], resolve: (ctx, a) => applyVehicleEffect(ctx, a.vehicle, 'stun', 'test') });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, testModule];
const NKL: VehicleDef = {
  id: 'ru.testNkl', nationality: 'ru', name: 'NKL-26', kind: 'vehicle', tracked: false, mp: 30, groundPressure: 'low', openTopped: true,
  af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'normal',
  mg: { aamg: 4 }, maMg: { mg: 'aamg', rof: 1 }, ceDrm: 2, crewMorale: 7, cvp: 0, stunRecall: true,
};
const PLAIN: VehicleDef = { ...NKL, id: 'ru.testPlain', stunRecall: undefined };
const counters = Object.fromEntries([NKL, PLAIN, ...vehicleMgDefs(NKL), ...vehicleMgDefs(PLAIN)].map((d) => [d.id, d as CounterDef]));
const game = (def: string) =>
  makeEngine({
    board: 'y',
    scenario: { ...RU_VS_GE, firstSide: 'ru' } as never,
    modules: ASL,
    counters,
    startPhase: 'PFPh',
    pieces: [
      { id: 'n', def, side: 'ru', hex: 'yM5', tags: { vca: 0, ce: true } },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM3' },
    ],
  });
const fireWhy = (engine: Engine, s: GameState) =>
  engine.env(s).query('fire.illegal', { decl: { units: [], sw: ['n.aamg'], target: 'yM3' } as FireDeclaration, mode: 'prep', side: 'ru' }, null);
const stun = (engine: Engine, s: GameState) => act(engine, s, { type: 'test.stun', vehicle: 'n' } as never).state;

describe('Russian Vehicle Note Q', () => {
  it('a Stun Recalls it; next Player Turn it still may neither fire nor go CE', () => {
    const { engine, state } = game('ru.testNkl');
    expect(fireWhy(engine, state)).toBeNull();
    let s = stun(engine, state);
    expect(s.pieces['n']!.tags[T3.recall]).toBe(true);
    expect(s.pieces['n']!.tags['stunNoFire']).toBe(true);
    s = playTo(engine, s, 'ru', 'PFPh');
    expect(s.turn).toBe(2);
    expect(s.pieces['n']!.tags['stunNoFire']).toBe(true);
    expect(fireWhy(engine, s)).toMatch(/Note Q/);
    expect(engine.env(s).query('vehicle.cannotCe', { vehicle: 'n' }, null)).toMatch(/Note Q/);
  });

  it('without the Note a Stun is a plain Stun: no Recall; once the Stun is "+1" it may go CE and fire again', () => {
    const { engine, state } = game('ru.testPlain');
    let s = stun(engine, state);
    expect(s.pieces['n']!.tags[T3.recall]).toBeUndefined();
    s = playTo(engine, s, 'ru', 'PFPh');
    expect(s.pieces['n']!.tags['stunNoFire']).toBeUndefined();
    expect(engine.env(s).query('vehicle.cannotCe', { vehicle: 'n' }, null)).toBeNull();
    const ce = { ...s, pieces: { ...s.pieces, n: { ...s.pieces['n']!, tags: { ...s.pieces['n']!.tags, ce: true } } } };
    expect(fireWhy(engine, ce)).toBeNull();
  });
});
