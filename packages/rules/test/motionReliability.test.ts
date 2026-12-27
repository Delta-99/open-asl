import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules } from '../src/sk3';
import { T3 } from '../src/sk3/status';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from './fixtures';

/*
 * Mechanical Reliability on a Motion Status attempt (SK4 3.3.2, 3.3.2.1; ASLRB D2.401, D2.51): "Each time a vehicle with a
 * red MP number expends a start MP or makes a successful Motion Attempt, its owner must make a DR"; "Mechanical Reliability
 * still applies and if the vehicle stalls, the attempt has failed. A vehicle already in Motion may also attempt to change
 * VCA/TCA." A vehicle already in Motion takes the DR like any other: on a 12 it is Immobilized and its facing stays put.
 */

const extra = [...sk2CoreModules, ...sk3CoreModules];
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
/** The defending red-MP T-34 M41 in yM4, facing south (hexspine 3), and the German panzer that starts in yM9. */
const t34 = (tags: Record<string, string | number | boolean> = {}): PieceSpec => ({ id: 't34', def: 'ru.T34M41', side: 'ru', hex: 'yM4', tags: { vca: 3, ca: 3, ...tags } });
const pziv: PieceSpec = { id: 'pziv', def: 'ge.pzivf2', side: 'ge', hex: 'yM9', tags: { vca: 0, ca: 0 } };
/** The panzer spends its start MP in the T-34's LOS; the T-34 attempts Motion (dr 1 ≤ 1 MP). */
const attempt = (dice: number[], tags: Record<string, string | number | boolean> = {}) => {
  const { engine, state } = makeEngine({ pieces: [t34(tags), pziv], scenario: { ...RU_VS_GE, firstSide: 'ge' }, extra, startPhase: 'MPh', dice });
  const s = act(engine, state, { type: 'vmove.start', vehicle: 'pziv' }).state;
  expect(engine.currentDecision(s)!.kind).toBe('firstFire');
  expect(engine.legalActions(s, 'ru').some((a) => a.type === 'defMotion' && a['vehicle'] === 't34')).toBe(true);
  return { engine, r: act(engine, s, { type: 'defMotion', vehicle: 't34' }) };
};
const nextTurn = (engine: Engine, state: GameState) => {
  let s = state;
  for (let i = 0; i < 80 && !(s.attacker === 'ru' && s.phase === 'MPh'); i++) {
    const d = engine.currentDecision(s)!;
    const a = d.kind === 'motionFacing' ? { type: 'defMotion.done', vehicle: 't34' } : { type: d.kind === 'firstFire' ? 'defPass' : 'endPhase', side: d.owner };
    s = act(engine, s, a as never).state;
  }
  return s;
};

describe('Mechanical Reliability on a Motion attempt (SK4 3.3.2, 3.3.2.1)', () => {
  it('a red-MP vehicle already in Motion makes the DR after a successful attempt, and may then change its facing', () => {
    const { engine, r } = attempt([1, 3, 4], { motion: true, movingTarget: true });
    expect(ev(r, 'sk3.vehicle.motionAttempt')[0]).toMatchObject({ success: true });
    expect(ev(r, 'sk3.vehicle.reliability')).toEqual([expect.objectContaining({ vehicle: 't34', dr: [3, 4], result: 'ok' })]);
    expect(engine.currentDecision(r.state)!.kind).toBe('motionFacing');
  });

  it('on a 12 the vehicle already in Motion is Immobilized: no facing change, and it is no longer in Motion', () => {
    const { engine, r } = attempt([1, 6, 6], { motion: true, movingTarget: true });
    expect(ev(r, 'sk3.vehicle.reliability')[0]).toMatchObject({ result: 'immobilized' });
    expect(r.state.pieces['t34']!.tags[T3.immob]).toBe(true);
    expect(r.state.pieces['t34']!.tags[T3.motion]).toBeUndefined();
    expect(engine.currentDecision(r.state)!.kind).toBe('firstFire');
    expect(engine.legalActions(r.state, 'ru').some((a) => a.type.startsWith('defMotion'))).toBe(false);
    // The Russian Player Turn after: the Immobilized T-34 starts no move, but may still fire.
    const s = nextTurn(engine, r.state);
    expect([s.attacker, s.phase]).toEqual(['ru', 'MPh']);
    expect(engine.validate(s, { type: 'vmove.start', vehicle: 't34', side: 'ru', decisionId: engine.currentDecision(s)!.id } as never)).toMatch(/Immobil/i);
    expect(s.pieces['t34']!.tags[T3.movingTarget]).toBeUndefined();
  });

  it('a stall (an 11 under Russian Vehicle Note M) fails the attempt: neither Motion nor a facing change', () => {
    const { engine, r } = attempt([1, 5, 6]);
    expect(ev(r, 'sk3.vehicle.reliability')[0]).toMatchObject({ result: 'stall' });
    expect(r.state.pieces['t34']!.tags[T3.motion]).toBeUndefined();
    expect(r.state.pieces['t34']!.tags[T3.immob]).toBeUndefined();
    expect(engine.currentDecision(r.state)!.kind).toBe('firstFire');
  });

  it('a stopped red-MP vehicle that passes goes into Motion and begins its own Player Turn in Motion', () => {
    const { engine, r } = attempt([1, 2, 2]);
    expect(ev(r, 'sk3.vehicle.reliability')[0]).toMatchObject({ result: 'ok' });
    expect(r.state.pieces['t34']!.tags[T3.motion]).toBe(true);
    const s = nextTurn(engine, r.state);
    // In Motion still as its own Player Turn begins (SK4 3.3.2: it must expend MP, even if just to stop).
    expect([s.attacker, s.phase]).toEqual(['ru', 'MPh']);
    expect(s.pieces['t34']!.tags[T3.motion]).toBe(true);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.start' || a.type === 'vmove.stop' || a.type.startsWith('vmove'))).toBe(true);
  });
});
