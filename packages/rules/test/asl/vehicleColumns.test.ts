import { describe, expect, it } from 'vitest';
import type { GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, moveState, piecesModule, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { vehicleEntryCost } from '../../src/sk3/vehicleMove';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * The Terrain Chart's MP Entrance Cost columns (ASLRB D2.1, D1.14, D1.15) and the road rate (D2.16): a halftrack (SPW 251/1),
 * a truck (Opel 6700), an Armored Car (PSW 234/1) and a Fully Tracked T-34 on a stretch of board u. Open Ground A1-A5, grain
 * B1, brush B2, orchard B3, shellholes B4; the paved J road J1-J4.
 */
const road = { terrain: 'open', features: ['road:paved'] };
const MAP: Record<string, HexTerrainSpec> = {
  uA1: { terrain: 'open' },
  uA2: { terrain: 'open' },
  uA3: { terrain: 'open' },
  uA4: { terrain: 'open' },
  uA5: { terrain: 'open' },
  uB1: { terrain: 'grain' },
  uB2: { terrain: 'brush' },
  uB3: { terrain: 'orchard' },
  uB4: { terrain: 'shellholes' },
  uJ1: road,
  uJ2: road,
  uJ3: road,
  uJ4: road,
};
const roadHexsides: [string, string][] = [['uJ1', 'uJ2'], ['uJ2', 'uJ3'], ['uJ3', 'uJ4']];
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const GE_FIRST = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const game = (pieces: PieceSpec[], asl = true, dice: number[] = []) => makeEngine({ board: 'u', terrain: MAP, roadHexsides, scenario: GE_FIRST, modules: asl ? ASL : SK, startPhase: 'MPh', pieces, dice });
const v = (id: string, def: string, hex = 'uA1', tags: Record<string, unknown> = {}): PieceSpec => ({ id, def, side: 'ge', hex, tags: { vca: 0, ca: 0, ...tags } });
const far: PieceSpec = { id: 'r', def: 'ru.447', side: 'ru', hex: 'uZ10' };

/** MP for `def` to enter each of `to` (from A1; `viaRoad` along the J road from J1). */
const costs = (def: string, to: string[], opts: { asl?: boolean; viaRoad?: boolean; tags?: Record<string, unknown> } = {}) => {
  const { engine, state } = game([v('x', def, opts.viaRoad ? 'uJ1' : 'uA1', opts.tags), far], opts.asl ?? true);
  const env = engine.env(state);
  return to.map((h) => vehicleEntryCost(env, state.pieces['x']!, opts.viaRoad ? 'uJ1' : 'uA1', h, { viaRoad: !!opts.viaRoad }));
};

describe('D2.1 the Terrain Chart MP column by movement type (full ASL)', () => {
  const terrain = ['uA2', 'uB1', 'uB2', 'uB3', 'uB4'];

  it('a halftrack pays 1 MP in Open Ground, grain and orchard, 2 in brush, 1 in shellholes (the Fully Tracked column)', () => {
    expect(costs('ge.spw2511', terrain)).toEqual([1, 1, 2, 1, 1]);
    expect(costs('ru.T34M43', terrain)).toEqual([1, 1, 2, 1, 1]);
  });

  it('a truck pays 4 in Open Ground, 5 in grain, 6 in brush, 4 in orchard and 4 + COT in shellholes', () => {
    expect(costs('ge.opel', terrain)).toEqual([4, 5, 6, 4, 8]);
  });

  it('an Armored Car keeps 3, 4, 4, 3, and pays 2 + COT in shellholes', () => {
    expect(costs('ge.psw2341', terrain)).toEqual([3, 4, 4, 3, 5]);
  });

  it('the Starter Kit moves a halftrack or truck as an Armored Car, and keeps 3 MP for an Armored Car in shellholes', () => {
    expect(costs('ge.spw2511', terrain, { asl: false })).toEqual([3, 4, 4, 3, 3]);
    expect(costs('ge.opel', terrain, { asl: false })).toEqual([3, 4, 4, 3, 3]);
    expect(costs('ge.psw2341', terrain, { asl: false })).toEqual([3, 4, 4, 3, 3]);
  });
});

describe('D2.16 the road rate (full ASL)', () => {
  it('a truck, never Buttoned Up and no AFV, pays ½ MP along the road; the Starter Kit charged it 1', () => {
    expect(costs('ge.opel', ['uJ2'], { viaRoad: true })).toEqual([0.5]);
    expect(costs('ge.opel', ['uJ2'], { viaRoad: true, asl: false })).toEqual([1]);
  });

  it('an armored halftrack pays ½ MP when Crew Exposed and 1 when Buttoned Up, as any AFV (D5.2)', () => {
    expect(costs('ge.spw2511', ['uJ2'], { viaRoad: true, tags: { ce: true } })).toEqual([0.5]);
    expect(costs('ge.spw2511', ['uJ2'], { viaRoad: true })).toEqual([1]);
  });
});

describe('D2.1 a truck across Open Ground into the next Player Turn (full ASL)', () => {
  const pass = (engine: ReturnType<typeof game>['engine'], s: GameState) => {
    let t = s;
    for (let i = 0; i < 10 && engine.currentDecision(t)?.owner === 'ru'; i++) t = act(engine, t, { type: 'defPass' }).state;
    return t;
  };

  it('the Opel spends 1 + 4 + 4 MP over two Open Ground hexes and stops; next Player Turn it starts and moves again at 4 MP a hex', () => {
    const { engine, state } = game([v('o', 'ge.opel', 'uA1', { vca: 3, ca: 3 }), far], true, Array(40).fill(3));
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'o' }).state;
    s = pass(engine, s);
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'uA2' }).state);
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'uA3' }).state);
    expect(moveState(engine.env(s))!.spent['o']).toBe(9);
    s = pass(engine, act(engine, s, { type: 'vmove.stop' }).state);
    s = act(engine, s, { type: 'vmove.end' }).state;
    s = pass(engine, s);
    expect(s.pieces['o']!.loc).toMatchObject({ hex: 'uA3' });
    // On to the German's next MPh: the Russians' Player Turn passes untouched.
    s = playTo(engine, s, 'ge', 'MPh');
    expect([s.turn, s.attacker, s.phase]).toEqual([2, 'ge', 'MPh']);
    expect(s.pieces['o']!.tags['motion']).toBeUndefined();
    s = act(engine, s, { type: 'vmove.start', vehicle: 'o' }).state;
    s = pass(engine, s);
    s = act(engine, s, { type: 'move.step', to: 'uA4' }).state;
    expect(moveState(engine.env(s))!.spent['o']).toBe(5);
  });
});
