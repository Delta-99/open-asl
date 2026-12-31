import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, counterTerrainIllegal, moveState, statics, isFrozen, isWaterObstacle, piecesModule, smokeIllegalIn, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Water Obstacles (ASLRB B21.1-B21.6) on a synthetic map of board y: a pond (level -1, B21.2) in yM4 with yN4 and yN5
 * beside it, a canal in yP4.
 * - B21.4: entrance only by bridge, boat or amphibian; otherwise by swimming or fording (fording only in a fordable river,
 *   B21.41): a 4-6-7 and a PzKpfw IVH are refused, with the rule named.
 * - B21.1, B21.11: a canal is a Water Obstacle as a pond is.
 * - A10.51: no rout into an unbridged Water Obstacle. A4.3: no Bypass along a Water Obstacle hexside.
 * - A24.1: no SMOKE in a Water Obstacle. B21.5: no Fortifications in it.
 * - B21.6, E3.722: under Ground Snow the pond freezes: Open Ground for all purposes, with only Wire and unhidden mines
 *   allowed in it.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const POND: Record<string, HexTerrainSpec> = { yM4: { terrain: 'pond', elevation: -1 }, yP4: { terrain: 'canal', elevation: -1 }, yN4: { terrain: 'open' }, yN5: { terrain: 'open' }, yM5: { terrain: 'open' }, yL4: { terrain: 'woods' }, yL5: { terrain: 'open' } };

function game(pieces: PieceSpec[], opts: { ground?: 'snow' | 'mud'; startPhase?: string; terrain?: Record<string, HexTerrainSpec> } = {}) {
  return makeEngine({
    pieces: [...pieces, { id: 'far', def: 'ge.467', side: 'ge', hex: 'yA10' }],
    terrain: { ...POND, ...opts.terrain },
    modules: ASL,
    startPhase: opts.startPhase ?? 'MPh',
    scenario: { firstSide: 'am', ...(opts.ground ? { weather: { ground: opts.ground, wind: { from: 'W', force: 'calm' } } as never } : {}) },
  });
}
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as Action);
};

describe('B21.4: only an amphibian enters a Water Obstacle', () => {
  it('a squad may not step into the pond, nor into the canal (B21.11), and the reason names B21.4', () => {
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yM5' }]);
    const s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
    expect(check(engine, s, { type: 'move.step', to: 'yM4' })).toMatch(/ASLRB B21\.4/);
    expect(engine.legalActions(s, 'am').some((a) => a.type === 'move.step' && (a as unknown as { to: string }).to === 'yM4')).toBe(false);
    const env = engine.env(s);
    expect(isWaterObstacle(env, 'yM4')).toBe(true);
    expect(isWaterObstacle(env, 'yP4')).toBe(true);
    expect(env.query('move.stepIllegal', { ms: { units: ['a'], hex: 'yM5' } as never, to: 'yP4' }, null)).toMatch(/B21\.4/);
  });

  it('a T-34 may not drive into it (no amphibian may by default: vehicle.waterEntry)', () => {
    const { engine, state } = game([{ id: 't', def: 'ru.T34M43', side: 'am', hex: 'yM5', tags: { vca: 0, ca: 0 } }]);
    const s = act(engine, state, { type: 'vmove.start', vehicle: 't' }).state;
    expect(check(engine, s, { type: 'move.step', to: 'yM4' })).toBeTruthy();
    expect(engine.env(s).query('vehicle.stepIllegal', { ms: moveState(engine.env(s))!, to: 'yM4' }, null)).toMatch(/B21\.4/);
  });

  it('the pond is a level below the ground beside it (B21.2) and Open Ground (B21.3)', () => {
    const { engine, state } = game([]);
    const env = engine.env(state);
    expect(env.query('hex.openGround', { hex: 'yM4' }, false)).toBe(true);
    expect(statics(env).map.hex('yM4')!.elevation).toBe(-1);
  });
});

describe('A10.51, A4.3, A24.1, B21.5 beside the water', () => {
  it('a routing unit may not step into the pond (A10.51)', () => {
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yM5', tags: { broken: true } }]);
    expect(engine.env(state).query('rout.stepIllegal', { unit: 'a', from: 'yM5', to: 'yM4' }, null)).toMatch(/A10\.51/);
  });

  it('no Bypass along a pond hexside (A4.3); along a land hexside the woods may still be bypassed', () => {
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yM5' }]);
    const s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
    const env = engine.env(s);
    const ms = moveState(env)!;
    expect(env.query('move.bypassIllegal', { ms, to: 'yL4', bypass: ['yM4'] }, null)).toMatch(/A4\.3/);
    // The water module has nothing to say about a land hexside.
    const trace = env.explain('move.bypassIllegal', { ms, to: 'yL4', bypass: ['yL5'] }, null).trace;
    expect(trace.find((t) => t.id === 'asl.water.bypass')?.after ?? null).toBeNull();
  });

  it('the moves offered bypass the woods along land hexsides only, and validate accepts each (A4.3)', () => {
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yM5' }]);
    const s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
    const offered = engine.legalActions(s, 'am').filter((a) => a.type === 'move.step' && a['bypass']);
    expect(offered.some((a) => a['to'] === 'yL4')).toBe(true);
    expect(offered.filter((a) => (a['bypass'] as string[]).includes('yM4'))).toEqual([]);
    for (const a of offered) expect(check(engine, s, a), JSON.stringify(a)).toBeNull();
  });

  it('no SMOKE in the pond (A24.1), on its bank allowed', () => {
    const { engine, state } = game([]);
    expect(smokeIllegalIn(engine.env(state), 'yM4', 'yM5')).toMatch(/A24\.1/);
    expect(smokeIllegalIn(engine.env(state), 'yN4', 'yM5')).toBeNull();
  });

  it('no foxhole, Wire or minefield in the pond (B21.5)', () => {
    const { engine, state } = game([]);
    const env = engine.env(state);
    expect(counterTerrainIllegal(env, { kind: 'foxhole', hex: 'yM4', hidden: false, capacity: 2 })).toBeTruthy();
    expect(counterTerrainIllegal(env, { kind: 'wire', hex: 'yM4', hidden: false })).toBeTruthy();
    expect(counterTerrainIllegal(env, { kind: 'mines', hex: 'yM4', hidden: false, mines: { ap: 6, known: true } })).toBeTruthy();
    expect(counterTerrainIllegal(env, { kind: 'foxhole', hex: 'yN4', hidden: false, capacity: 2 })).toBeNull();
  });
});

describe('B21.6: ice under Ground Snow (E3.722)', () => {
  it('the frozen pond is Open Ground for all purposes: a squad crosses it, Wire and unhidden mines may go there, a foxhole not', () => {
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yM5' }], { ground: 'snow' });
    const env = engine.env(state);
    expect(isFrozen(env, 'yM4')).toBe(true);
    expect(isWaterObstacle(env, 'yM4')).toBe(false);
    expect(counterTerrainIllegal(env, { kind: 'wire', hex: 'yM4', hidden: false })).toBeNull();
    expect(counterTerrainIllegal(env, { kind: 'mines', hex: 'yM4', hidden: false, mines: { ap: 6, known: true } })).toBeNull();
    expect(counterTerrainIllegal(env, { kind: 'mines', hex: 'yM4', hidden: true, mines: { ap: 6 } })).toMatch(/B21\.6/);
    expect(counterTerrainIllegal(env, { kind: 'foxhole', hex: 'yM4', hidden: false, capacity: 2 })).toMatch(/B21\.6/);
    const s = act(engine, act(engine, state, { type: 'move.start', units: ['a'] }).state, { type: 'move.step', to: 'yM4' }).state;
    expect(s.pieces['a']!.loc).toMatchObject({ hex: 'yM4' });
  });

  it('in Mud the pond is water', () => {
    const { engine, state } = game([], { ground: 'mud' });
    expect(isFrozen(engine.env(state), 'yM4')).toBe(false);
  });
});

describe('B21: play goes on beside the water into the next Player Turn', () => {
  it('a squad on the bank moves, and next turn still moves, fires and may be fired on', () => {
    const { engine, state } = game([
      { id: 'a', def: 'am.666', side: 'am', hex: 'yM5' },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'yN8' },
    ]);
    let s = act(engine, act(engine, state, { type: 'move.start', units: ['a'] }).state, { type: 'move.step', to: 'yN5' }).state;
    s = playTo(engine, s, 'ge', 'PFPh');
    expect(s).toMatchObject({ attacker: 'ge', phase: 'PFPh' });
    expect(check(engine, s, { type: 'fire', decl: { units: ['g'], sw: [], target: 'yN5' } })).toBeNull();
    s = playTo(engine, s, 'am', 'MPh');
    s = act(engine, s, { type: 'move.start', units: ['a'] }).state;
    expect(check(engine, s, { type: 'move.step', to: 'yN4' })).toBeNull();
    s = act(engine, s, { type: 'move.step', to: 'yN4' }).state;
    if (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass', side: 'ge' }).state;
    expect(check(engine, s, { type: 'move.step', to: 'yM4' })).toMatch(/B21\.4/);
  });
});
