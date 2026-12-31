import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { recallDistances, recallStepIllegal } from '../../src/sk3/recall';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * The Recalled AFV's shortest route (SK4 7.10; ASLRB D5.341) is priced as its steps are: a Drift hexside takes ALL its MP
 * (ASLRB E3.752), so the route goes round it, and the step check and the route agree. Board y: the Russians entered by
 * the S edge (hexrow 10).
 */
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const OPEN = Object.fromEntries(['yM4', 'yM5', 'yM6', 'yN4', 'yN5', 'yN6', 'yO4', 'yO5', 'yO6', 'yN7', 'yN8', 'yN9', 'yN10', 'yM7', 'yO7'].map((h) => [h, { terrain: 'open' }]));
const t34: PieceSpec = { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yN4', tags: { vca: 3, ca: 3, recall: true, maDisabled: true } };
function game(modules: RuleModule[], drift: boolean) {
  return makeEngine({
    pieces: [t34, { id: 'far', def: 'ge.467', side: 'ge', hex: 'yA1' }],
    modules,
    terrain: OPEN as never,
    startPhase: 'MPh',
    scenario: {
      ...RU_VS_GE,
      forces: [{ id: 'ru', group: 'Russians', side: 'ru', units: [], setup: { kind: 'enter', turn: 1, edge: 'S' } }],
      ssr: drift ? [{ module: 'drifts', params: { hexsides: [['yN4', 'yN5']] }, text: 'drifts' }] : [],
    } as never,
  });
}
const why = (engine: Engine, s: GameState, a: Omit<Action, 'decisionId' | 'side'>) => engine.validate(s, { ...a, side: s.attacker, decisionId: engine.currentDecision(s)!.id } as Action);

describe('SK4 7.10, ASLRB D5.341 and E3.752: a Recalled AFV beside a Drift', () => {
  it('full ASL: the route goes round the Drift hexside, which takes ALL its MP, and the step across it is refused', () => {
    const clear = game(ASL, false);
    const drift = game(ASL, true);
    const clearDist = recallDistances(clear.engine.env(clear.state), clear.state.pieces['t34']!);
    const driftDist = recallDistances(drift.engine.env(drift.state), drift.state.pieces['t34']!);
    // With no Drift the straight step south lies on the route; with it, the step is off the route.
    expect(recallStepIllegal(clear.engine.env(clear.state), clear.state.pieces['t34']!, 'yN4', 'yN5')).toBeNull();
    expect(recallStepIllegal(drift.engine.env(drift.state), drift.state.pieces['t34']!, 'yN4', 'yN5')).toMatch(/shortest route/);
    // Round it costs no more here (the next column runs as far south), far less than the ALL-MP crossing would.
    expect(driftDist.get('yN4')!).toBe(clearDist.get('yN4')!);
    // The move offers the step round it and refuses the crossing.
    let s = act(drift.engine, drift.state, { type: 'vmove.start', vehicle: 't34' }).state;
    expect(why(drift.engine, s, { type: 'move.step', to: 'yN5' })).toMatch(/Recalled AFV/);
    const steps = drift.engine.legalActions(s, 'ru').filter((a) => a.type === 'move.step').map((a) => a['to']);
    expect(steps).not.toContain('yN5');
    expect(steps.length).toBeGreaterThan(0);
    // It drives round, and the next hex on is again on the route.
    s = act(drift.engine, s, { type: 'move.step', to: steps[0] as string }).state;
    while (drift.engine.currentDecision(s)?.kind === 'firstFire') s = act(drift.engine, s, { type: 'defPass', side: 'ge' }).state;
    expect(s.pieces['t34']!.loc).toMatchObject({ kind: 'hex', hex: steps[0] });
  });

  it('the Starter Kit has no Drift: its route is unchanged by the SSR entry', () => {
    const plain = game(SK, false);
    const ssr = game(SK, true);
    const a = recallDistances(plain.engine.env(plain.state), plain.state.pieces['t34']!);
    const b = recallDistances(ssr.engine.env(ssr.state), ssr.state.pieces['t34']!);
    expect([...b.entries()].sort()).toEqual([...a.entries()].sort());
    expect(recallStepIllegal(ssr.engine.env(ssr.state), ssr.state.pieces['t34']!, 'yN4', 'yN5')).toBeNull();
  });
});
