import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, moveState, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, RU_VS_GE, type PieceSpec } from '../fixtures';

/** The DEFENDER passes his Defensive First Fire opportunities. */
const defPass = (engine: Engine, s: GameState) => {
  let t = s;
  for (let i = 0; i < 6 && engine.currentDecision(t)?.owner === 'ru'; i++) t = act(engine, t, { type: 'defPass' }).state;
  return t;
};

/*
 * A Recalled AFV carrying Passengers/Riders "must unload them as soon as possible after the Recall occurs" (ASLRB D5.341):
 * taken up in its MPh, it unloads them before it moves on.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GE_RU = { ...RU_VS_GE, firstSide: 'ge' };
const PIECES: PieceSpec[] = [
  { id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'uQ5', tags: { recall: true } },
  { id: 'p', def: 'ge.467', side: 'ge', aboard: 'ht' },
  { id: 'r', def: 'ru.447', side: 'ru', hex: 'uA9' },
];

describe('D5.341 a Recalled AFV unloads first', () => {
  it('taken up, it may neither enter a hex nor end its move until it Stops and its Passenger unloads; the next Player Turn begins', () => {
    const { engine, state } = makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, startPhase: 'MPh', seed: 'rc', pieces: PIECES });
    const start = engine.legalActions(state, 'ge').find((a) => a.type === 'vmove.start' && a['vehicle'] === 'ht');
    expect(start).toBeDefined();
    let s = act(engine, state, start!).state;
    s = defPass(engine, s);
    const ms = moveState(engine.env(s))!;
    expect(ms.vehicle).toBeDefined();
    expect(engine.env(s).query('vehicle.stepIllegal', { ms, to: 'uQ4' }, null)).toMatch(/must first Stop and unload/);
    expect(engine.env(s).query('vehicle.endIllegal', { ms }, null)).toMatch(/must first Stop and unload/);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.step')).toBe(false);
    s = defPass(engine, act(engine, s, { type: 'vmove.stop' }).state);
    s = act(engine, s, { type: 'pass.unload', vehicle: 'ht', units: ['p'] }).state;
    s = defPass(engine, s);
    expect(s.pieces['p']!.loc).toMatchObject({ kind: 'hex' });
    const ms2 = moveState(engine.env(s));
    if (ms2?.vehicle) expect(engine.env(s).query('vehicle.stepIllegal', { ms: ms2, to: 'uQ4' }, null) ?? '').not.toMatch(/must first Stop and unload/);
    const next = playTo(engine, s, 'ge', 'MPh');
    expect(next.turn).toBe(s.turn + 1);
  });
});

describe('D5.341 a Recalled AFV in Motion Stops to unload', () => {
  it('taken up in Motion it may Stop for its Passenger though Recall keeps it moving otherwise; unloaded, it heads out; next Player Turn begins', () => {
    const pieces: PieceSpec[] = [
      { id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'uQ5', tags: { recall: true, motion: true, vca: 0 } },
      { id: 'p', def: 'ge.467', side: 'ge', aboard: 'ht' },
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'uA9' },
    ];
    const { engine, state } = makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, startPhase: 'MPh', seed: 'rc', pieces });
    const begin = engine.legalActions(state, 'ge').find((a) => (a.type === 'vmove.begin' || a.type === 'vmove.start') && a['vehicle'] === 'ht');
    expect(begin).toBeDefined();
    let s = defPass(engine, act(engine, state, begin!).state);
    const ms = moveState(engine.env(s))!;
    expect(ms.vehicle?.stopped).toBeFalsy();
    expect(engine.env(s).query('vehicle.mustMoveOn', { ms }, null)).toBeNull();
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.stop')).toBe(true);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.step')).toBe(false);
    s = defPass(engine, act(engine, s, { type: 'vmove.stop' }).state);
    s = defPass(engine, act(engine, s, { type: 'pass.unload', vehicle: 'ht', units: ['p'] }).state);
    expect(s.pieces['p']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    // Its Passenger out, Recall holds it to its way out again.
    const ms2 = moveState(engine.env(s));
    if (ms2?.vehicle && ms2.units[0] === 'ht') expect(engine.env(s).query('vehicle.mustMoveOn', { ms: ms2 }, null) ?? engine.env(s).query('move.endIllegal', { ms: ms2 }, null)).not.toBeNull();
    const next = playTo(engine, s, 'ge', 'MPh');
    expect(next.turn).toBe(s.turn + 1);
  });
});
