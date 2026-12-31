import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import type { HexTerrainSpec, ScenarioDef } from '../../src';
import { aslCoreModules, clearanceTargets, clearanceTasks, drifts, piecesModule, playerTurnLeftovers, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * ASLRB E3.751: "Once placed, a Drift remains in play as is, regardless of Wind Changes or other events [EXC: a Drift can be
 * removed through the normal Roadblock Clearance rules; B24.76]". B24.76: declared by the ATTACKER in his MPh before any
 * stack moves (or the DEFENDER in the DFPh) by units in either hex of the hexside, TI and under Hazardous Movement; one DR
 * at the end of the CCPh, Final DR ≤ 2 removes it; a failure leaves Labor (B24.8).
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const OPEN: Record<string, HexTerrainSpec> = Object.fromEntries(['uQ5', 'uQ6', 'uQ7', 'uQ8', 'uQ9'].map((h) => [h, { terrain: 'open' }]));
const SCEN: Partial<ScenarioDef> = {
  firstSide: 'ru',
  sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }],
  ssr: [{ module: 'drifts', params: { hexsides: [['uQ8', 'uQ7']] } as never, text: 'Drift' }] as ScenarioDef['ssr'],
};
const PIECES: PieceSpec[] = [
  { id: 'a', def: 'ru.447', side: 'ru', hex: 'uQ7' },
  { id: 'far', def: 'ge.467', side: 'ge', hex: 'uA1' },
];
const game = (die: number) => makeEngine({ board: 'u', terrain: OPEN, scenario: SCEN, modules: ASL, startPhase: 'MPh', pieces: PIECES, dice: Array(400).fill(die) }) as { engine: Engine; state: GameState };
const why = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as Action);
};
const DECLARE = { type: 'clearance.declare', kind: 'drift', counter: 'drift:uQ8|uQ7', loc: 'uQ7', units: ['a'] };

describe('ASLRB E3.751, B24.76: a Drift cleared as a roadblock', () => {
  it('offered from either hex; the squad is TI and Hazardous; Final DR 2 removes the Drift; the next MPh it crosses at normal MF after moving', () => {
    const { engine, state } = game(1);
    expect(clearanceTargets(engine.env(state), 'uQ7', 'ru')).toEqual([{ kind: 'drift', counter: { id: 'drift:uQ8|uQ7' } }]);
    expect(clearanceTargets(engine.env(state), 'uQ8', 'ru')).toEqual([{ kind: 'drift', counter: { id: 'drift:uQ8|uQ7' } }]);
    expect(engine.legalActions(state, 'ru').some((a) => a.type === 'clearance.declare' && (a as unknown as { kind: string }).kind === 'drift')).toBe(true);
    let s = act(engine, state, DECLARE as never).state;
    expect(s.pieces['a']!.tags['ti']).toBe(true);
    expect(s.pieces['a']!.tags['hazardous']).toBe(true);
    expect(clearanceTasks(engine.env(s))).toHaveLength(1);
    s = playTo(engine, s, 'ru', 'APh');
    expect(drifts(engine.env(s))).toHaveLength(1);
    // The DR at the end of the CCPh; the next Player Turn: no task, no leftover tag; the Drift stays gone.
    s = playTo(engine, s, 'ge', 'RPh');
    expect(drifts(engine.env(s))).toEqual([]);
    expect(clearanceTasks(engine.env(s))).toEqual([]);
    expect(playerTurnLeftovers(s)).toEqual([]);
    s = playTo(engine, s, 'ru', 'MPh');
    expect(s.turn).toBe(2);
    expect(drifts(engine.env(s))).toEqual([]);
    expect(s.pieces['a']!.tags['ti']).toBeUndefined();
    s = act(engine, s, { type: 'move.start', units: ['a'] } as never).state;
    s = act(engine, s, { type: 'move.step', to: 'uQ6' } as never).state;
    s = act(engine, s, { type: 'move.step', to: 'uQ7' } as never).state;
    expect(why(engine, s, { type: 'move.step', to: 'uQ8' })).toBeNull();
    s = act(engine, s, { type: 'move.step', to: 'uQ8' } as never).state;
    expect(s.pieces['a']!.loc).toMatchObject({ hex: 'uQ8' });
  });

  it('a failed DR leaves the Drift (ALL MF to cross) and Labor -1; the Drift is never offered across a hexside it is not on', () => {
    const { engine, state } = game(6);
    expect(clearanceTargets(engine.env(state), 'uQ6', 'ru')).toEqual([]);
    let s = act(engine, state, DECLARE as never).state;
    s = playTo(engine, s, 'ge', 'RPh');
    expect(drifts(engine.env(s))).toEqual([['uQ8', 'uQ7']]);
    expect(String(s.pieces['a']!.tags['labor'])).toMatch(/-1/);
  });
});
