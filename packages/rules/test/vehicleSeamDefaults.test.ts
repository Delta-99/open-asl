import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { moveState } from '../src/sk1/movement';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules } from '../src/sk3';
import { T3 } from '../src/sk3/status';
import { vehicleEntryCost, vehicleTurnCost } from '../src/sk3/vehicleMove';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from './fixtures';

/*
 * The Starter Kit answers behind the vehicle movement queries and procedures that full ASL fills (Platoon Movement, ASLRB
 * D14.2-D14.3; the lone radioless AFV, D14.23): with only the SK modules every one gives the SK4 3.3.2 answer. Two AFV side by
 * side form no platoon in the Starter Kit: each moves, stops, delays and attempts Motion on its own, each Bog Check is rolled at
 * once.
 */

const extra = [...sk2CoreModules, ...sk3CoreModules];
const t34 = (id: string, hex: string, tags: Record<string, string | number | boolean> = {}): PieceSpec => ({ id, def: 'ru.T34M43', side: 'ru', hex, tags: { vca: 0, ca: 0, ...tags } });
const pziv = (id: string, hex: string): PieceSpec => ({ id, def: 'ge.pzivf2', side: 'ge', hex, tags: { vca: 3, ca: 3 } });
const game = (pieces: PieceSpec[], dice: number[] = [], terrain?: Record<string, { terrain: string }>) =>
  makeEngine({ pieces, scenario: RU_VS_GE, extra, startPhase: 'MPh', dice, ...(terrain ? { terrain: terrain as never } : {}) });
const why = (engine: Engine, s: GameState, a: Record<string, unknown>, side = 'ru') => engine.validate(s, { ...a, side, decisionId: engine.currentDecision(s)!.id } as never);
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);

describe('vehicle movement seams keep the Starter Kit answer (SK4 3.3.2)', () => {
  it('every query gives its SK default for a vehicle beside a friendly AFV', () => {
    const { engine, state } = game([t34('a', 'yM5'), t34('b', 'yN5')]);
    const env = engine.env(state);
    expect(env.query('vehicle.cannotBegin', { vehicle: 'a' }, null)).toBeNull();
    expect(env.query('vehicle.motionGroup', { vehicle: 'a' }, ['a'])).toEqual(['a']);
    expect(env.query('vehicle.motionDrm', { vehicle: 'a' }, 0)).toBe(0);
    expect(env.query('vehicle.checksHeld', { vehicle: 'a' }, false)).toBe(false);
    expect(env.query('vehicle.delayWhileMoving', { vehicle: 'a' }, false)).toBe(false);
    const s = act(engine, state, { type: 'vmove.start', vehicle: 'a' }).state;
    const ms = moveState(engine.env(s))!;
    expect(engine.env(s).query('vehicle.stopIllegal', { ms }, null)).toBeNull();
    expect(engine.env(s).query('vehicle.delayIllegal', { ms, mp: 1 }, null)).toBeNull();
    // `sk3.vehicle.beforeMp` went on: the start MP is spent.
    expect(ms.spent['a']).toBe(1);
  });

  it('Delay only once Stopped; Stop offered while moving; each vehicle starts alone', () => {
    const { engine, state } = game([t34('a', 'yM5'), t34('b', 'yN5')]);
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'a' }).state;
    expect(why(engine, s, { type: 'vmove.delay', mp: 1 })).toMatch(/Only a stopped vehicle may Delay/);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.stop')).toBe(true);
    s = act(engine, s, { type: 'vmove.stop' }).state;
    expect(why(engine, s, { type: 'vmove.delay', mp: 1 })).toBeNull();
    s = act(engine, s, { type: 'vmove.delay', mp: 1 }).state;
    expect(moveState(engine.env(s))!.spent['a']).toBe(3);
    s = act(engine, s, { type: 'vmove.end' }).state;
    // The second AFV is free to move on its own (no platoon in the Starter Kit).
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'b')).toBe(true);
  });

  it('a Bog Check is rolled as the hex is entered, never held', () => {
    const { engine, state } = game([t34('a', 'yM5'), t34('b', 'yN5')], [4, 4], { yM4: { terrain: 'woods' } });
    const s = act(engine, state, { type: 'vmove.start', vehicle: 'a' }).state;
    const r = act(engine, s, { type: 'move.step', to: 'yM4' });
    const bog = ev(r, 'sk3.vehicle.bog');
    expect(bog).toHaveLength(1);
    expect(bog[0]).toMatchObject({ bogged: true });
    expect('held' in bog[0]!).toBe(false);
    expect(ev(r, 'sk3.vehicle.checkHeld')).toHaveLength(0);
    expect(r.state.pieces['a']!.tags[T3.bog]).toBe('bogged');
  });

  it('a Motion attempt is the one vehicle\'s own: one dr, no drm, its partner untouched', () => {
    const { engine, state } = game([t34('t', 'yM9'), pziv('p1', 'yM4'), pziv('p2', 'yN4')], [1]);
    const s = act(engine, state, { type: 'vmove.start', vehicle: 't' }).state;
    const r = act(engine, s, { type: 'defMotion', vehicle: 'p1' });
    const tries = ev(r, 'sk3.vehicle.motionAttempt');
    expect(tries).toHaveLength(1);
    expect(tries[0]).toMatchObject({ vehicle: 'p1', mp: 1, success: true });
    expect('drm' in tries[0]!).toBe(false);
    expect(r.state.pieces['p1']!.tags[T3.motion]).toBe(true);
    expect(r.state.pieces['p2']!.tags[T3.motion]).toBeUndefined();
  });
});

describe('the cost seams full ASL fills keep the Starter Kit numbers (SK4 1.1.1, 3.3.2)', () => {
  it('uphill +4 MP, +2 along a road; a VCA change 1 MP a hexspine, 2 in woods; no extra MP', () => {
    const terrain = { yM4: { terrain: 'open', elevation: 1, features: ['road'] }, yM5: { terrain: 'open', features: ['road'] }, yN4: { terrain: 'woods' } };
    const { engine, state } = makeEngine({ pieces: [t34('a', 'yM5', { ce: true })], scenario: RU_VS_GE, extra, startPhase: 'MPh', terrain: terrain as never, roadHexsides: [['yM5', 'yM4']] });
    const env = engine.env(state);
    const p = state.pieces['a']!;
    expect(vehicleEntryCost(env, p, 'yM5', 'yM4', { viaRoad: false })).toBe(1 + 4);
    expect(vehicleEntryCost(env, p, 'yM5', 'yM4', { viaRoad: true })).toBe(0.5 + 2);
    expect(vehicleTurnCost(env, 'yM5', 1)).toBe(1);
    expect(vehicleTurnCost(env, 'yN4', 1)).toBe(2);
    expect(env.query('vehicle.extraMp', { vehicle: 'a', hex: 'yM4', from: 'yM5' }, 0)).toBe(0);
    expect(env.query('vehicle.startStopMp', { vehicle: 'a', kind: 'stop' }, 1)).toBe(1);
  });
  it('a squad in Melee may not leave it (SK1 3.4: only full ASL frees mounted Cavalry and bicyclists, ASLRB A11.71)', () => {
    const { engine, state } = makeEngine({ pieces: [{ id: 's', def: 'ru.447', side: 'ru', hex: 'yM5' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM5' }], scenario: RU_VS_GE, extra, startPhase: 'MPh', hexMarkers: { yM5: { melee: true } } });
    expect(engine.env(state).query('move.meleeFree', { unit: 's' }, false)).toBe(false);
    expect(why(engine, state, { type: 'move.start', units: ['s'] })).toMatch(/Melee/);
  });
});
