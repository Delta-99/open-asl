import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { abruptChange, abruptExtra, aslCoreModules, piecesModule, playerTurnLeftovers, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Abrupt Elevation Changes (ASLRB B10.5, B10.51, D8.21) on a made-up map: board u's hex names, uK5 at level 0, uK4 a
 * level 2 hill hex (two levels up across one hexside), uK3 level 3 (one level up from uK4). The B10.51 EX: a squad pays
 * four MF up two levels into Open Ground and two back down; a fully-tracked vehicle nine MP up two levels into Open Ground.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCENARIO = { firstSide: 'ru', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };
const TERRAIN: Record<string, HexTerrainSpec> = { uK4: { terrain: 'open', elevation: 2 }, uK3: { terrain: 'open', elevation: 3 } };
const FAR: PieceSpec = { id: 'far', def: 'ge.467', side: 'ge', hex: 'uY10' };
const bed = (pieces: PieceSpec[]) => makeEngine({ board: 'u', terrain: TERRAIN, scenario: SCENARIO as never, modules: ASL, startPhase: 'MPh', pieces: [...pieces, FAR] });
const pass = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.owner === 'ge' && engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};

describe('B10.5: what is an Abrupt Elevation Change', () => {
  it('two or more levels across one hexside, either way; one level is not', () => {
    const { engine, state } = bed([]);
    const env = engine.env(state);
    expect(abruptChange(env, 'uK5', 'uK4')).toBe(2);
    expect(abruptChange(env, 'uK4', 'uK5')).toBe(-2);
    expect(abruptChange(env, 'uK4', 'uK3')).toBe(0);
  });
});

describe('B10.51: the intermediate levels', () => {
  it('2 MF/4 MP per level up, 1 MF/2 MP per level down; none when there is no Abrupt change', () => {
    expect([abruptExtra(2, false), abruptExtra(3, false), abruptExtra(-2, false), abruptExtra(-3, false)]).toEqual([2, 4, 1, 2]);
    expect([abruptExtra(2, true), abruptExtra(3, true), abruptExtra(-2, true), abruptExtra(0, true)]).toEqual([4, 8, 2, 0]);
  });
});

describe('B10.51: Infantry', () => {
  it('a squad pays 4 MF up two levels into Open Ground (2 + 2 doubled) and 2 MF back down (1 + 1)', () => {
    const { engine, state } = bed([{ id: 'q', def: 'ru.447', side: 'ru', hex: 'uK5' }]);
    const env = engine.env(state);
    expect(env.query('move.cost', { unit: 'q', from: 'uK5', to: 'uK4', viaRoad: false }, 0)).toBe(4);
    expect(env.query('move.cost', { unit: 'q', from: 'uK4', to: 'uK5', viaRoad: false }, 0)).toBe(2);
    // One level up is only the Crest doubling.
    expect(env.query('move.cost', { unit: 'q', from: 'uK4', to: 'uK3', viaRoad: false }, 0)).toBe(2);
  });

  it('a squad climbs and goes on with what is left, into the next Player Turn with nothing left over', () => {
    const { engine, state } = bed([{ id: 'q', def: 'ru.447', side: 'ru', hex: 'uK5' }]);
    let s = pass(engine, act(engine, state, { type: 'move.start', units: ['q'] }).state);
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'uK4' }).state);
    expect(s.pieces['q']!.loc).toMatchObject({ hex: 'uK4' });
    expect((s.ext['sk1.move'] as { spent: Record<string, number> }).spent['q']).toBe(4);
    s = playTo(engine, s, 'ge', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    s = playTo(engine, s, 'ru', 'MPh');
    s = pass(engine, act(engine, s, { type: 'move.start', units: ['q'] }).state);
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'uK5' }).state);
    expect(s.pieces['q']!.loc).toMatchObject({ hex: 'uK5' });
  });
});

describe('B10.51 and D8.21: vehicles', () => {
  it('a T-34 pays 9 MP up two levels into Open Ground (4 intermediate + 4 higher terrain + 1)', () => {
    const { engine, state } = bed([{ id: 'v', def: 'ru.T34M43', side: 'ru', hex: 'uK5', tags: { vca: 0, ca: 0 } }]);
    let s = pass(engine, act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state);
    const before = (s.ext['sk1.move'] as { spent: Record<string, number> }).spent['v'] ?? 0;
    engine.forceDice(1, 1);
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'uK4' }).state);
    expect(s.pieces['v']!.loc).toMatchObject({ hex: 'uK4' });
    const spent = (s.ext['sk1.move'] as { spent: Record<string, number> }).spent['v']! - before;
    expect(spent).toBe(9);
  });

  it('the Bog Check of an Abrupt entry takes +1 (D8.21); a crossing check does not', () => {
    const { engine, state } = bed([{ id: 'v', def: 'ru.T34M43', side: 'ru', hex: 'uK4', tags: { vca: 0, ca: 0 } }]);
    const s = { ...state, ext: { ...state.ext, 'sk1.move': { units: ['v'], hex: 'uK4', from: 'uK5', vehicle: {} } } } as GameState;
    const env = engine.env(s);
    const drm = env.explain('vehicle.bogDrm', { vehicle: 'v', hex: 'uK4', halfMp: false }, 0);
    expect(drm.trace.filter((t) => !t.suppressedBy).map((t) => t.id)).toContain('asl.abrupt.bog');
    const crossing = env.explain('vehicle.bogDrm', { vehicle: 'v', hex: 'uK4', halfMp: false, crossing: 'uK4' }, 0);
    expect(crossing.trace.filter((t) => !t.suppressedBy).map((t) => t.id)).not.toContain('asl.abrupt.bog');
    const flat = { ...s, ext: { ...s.ext, 'sk1.move': { units: ['v'], hex: 'uK4', from: 'uK3', vehicle: {} } } } as GameState;
    expect(engine.env(flat).explain('vehicle.bogDrm', { vehicle: 'v', hex: 'uK4', halfMp: false }, 0).trace.filter((t) => !t.suppressedBy).map((t) => t.id)).not.toContain('asl.abrupt.bog');
  });
});
