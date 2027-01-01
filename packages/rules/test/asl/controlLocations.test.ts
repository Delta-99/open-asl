import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { achieved, aslCoreModules, buildingLocationsOf, controlHexHolder, controlState, locationControlOf, piecesModule, turnModule, type HexTerrainSpec, type VictoryCondition } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Control of Locations (ASLRB A26.11-A26.14) as a "Control all building Locations" condition counts it: a synthetic Two
 * Story House uK4-uK5 on board u (level 1 and an inherent stairwell in each hex, B23.22), inside the German set-up area,
 * so the Germans Control its hexes, building and every Location at the start (A26.11). The Russians move in from uK3.
 */
const HOUSE: Record<string, HexTerrainSpec> = {
  uK4: { terrain: 'building-stone', buildingId: 'b1', building: { upper: 1, stairwell: 'inherent' } },
  uK5: { terrain: 'building-stone', buildingId: 'b1', building: { upper: 1, stairwell: 'inherent' } },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const VC: VictoryCondition = { kind: 'controlHexes', side: 'ru', hexes: ['uK4'], atLeast: 1, allLocations: true };
const SCENARIO = {
  ruleset: 'full-asl',
  firstSide: 'ru',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
  ],
  forces: [{ id: 'ge', side: 'ge', units: [], setup: { kind: 'area', hexes: ['uK4', 'uK5', 'uY9'] } }],
  victory: [VC],
};
const bed = (pieces: PieceSpec[]) =>
  makeEngine({ board: 'u', terrain: HOUSE, scenario: SCENARIO as never, modules: ASL, startPhase: 'MPh', pieces: [...pieces, { id: 'far', def: 'ge.467', side: 'ge', hex: 'uY9' }] } as never);
const pass = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass', side: engine.currentDecision(s)!.owner }).state;
  return s;
};
const step = (engine: Engine, s: GameState, to: string) => pass(engine, act(engine, s, { type: 'move.step', to } as never).state);

describe('A26.11: Control of each Location, and a condition on every building Location', () => {
  it('at the start the set-up side holds every Location of the house; none is written as gained', () => {
    const { engine, state } = bed([]);
    const env = engine.env(state);
    expect(buildingLocationsOf(env, 'uK4')).toEqual(['uK4', 'uK4:1']);
    expect(buildingLocationsOf(env, 'uK4').map((l) => locationControlOf(env, l))).toEqual(['ge', 'ge']);
    expect(controlState(env).locations).toBeUndefined();
    expect(achieved(env, VC)).toBe(false);
  });

  it('the ground level takes the hex and the building, not level 1 (A26.11 EX); going up takes it; it holds into the next Player Turn', () => {
    const { engine, state } = bed([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uK3' }]);
    let s = act(engine, state, { type: 'move.start', units: ['r'] } as never).state;
    s = step(engine, s, 'uK4');
    let env = engine.env(s);
    expect(controlState(env).hexes['uK4']).toBe('ru');
    expect(controlState(env).buildings['b1']).toBe('ru');
    expect(locationControlOf(env, 'uK4:1')).toBe('ge');
    // The hex is the Russians', its level 1 still German: the condition's hex is nobody's yet.
    expect(controlHexHolder(env, VC as never, 'uK4')).toBeNull();
    expect(achieved(env, VC)).toBe(false);
    s = step(engine, s, 'uK4:1');
    env = engine.env(s);
    expect(locationControlOf(env, 'uK4:1')).toBe('ru');
    expect(locationControlOf(env, 'uK4')).toBe('ru');
    expect(achieved(env, VC)).toBe(true);
    // Uncontrolled level 1 of uK5 next door is still the Germans'.
    expect(locationControlOf(env, 'uK5:1')).toBe('ge');
    // Into the German Player Turn: Control is kept (A26.1 "retains Control ... until the opponent actively gains"), and the
    // Russian squad, a target and a firer as ever, is still there.
    const next = playTo(engine, s, 'ge', 'MPh');
    const env2 = engine.env(next);
    expect(achieved(env2, VC)).toBe(true);
    expect(next.pieces['r']!.loc).toMatchObject({ hex: 'uK4', level: 1 });
    expect(engine.legalActions(next, 'ge').some((a) => a.type === 'move.start')).toBe(true);
  });

  it('a German entering the ground level under the Russians upstairs takes that Location, not the hex (A26.11 EX): the condition fails again', () => {
    const { engine, state } = bed([
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK3' },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK6' },
    ]);
    let s = act(engine, state, { type: 'move.start', units: ['r'] } as never).state;
    s = step(engine, s, 'uK4');
    s = step(engine, s, 'uK4:1');
    s = playTo(engine, s, 'ge', 'MPh');
    s = act(engine, s, { type: 'move.start', units: ['g'] } as never).state;
    s = step(engine, s, 'uK5');
    s = step(engine, s, 'uK4');
    const env = engine.env(s);
    expect(locationControlOf(env, 'uK4')).toBe('ge');
    expect(controlState(env).hexes['uK4']).toBe('ru');
    expect(locationControlOf(env, 'uK4:1')).toBe('ru');
    expect(controlHexHolder(env, VC as never, 'uK4')).toBeNull();
    expect(achieved(env, VC)).toBe(false);
  });
});
