import { describe, expect, it } from 'vitest';
import type { Action, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type CounterDef, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS as BASE, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Entering aboard (ASLRB D6.1, D6.3, A2.5): an entering force's offboard setup names the units that come on as Passengers or
 * Riders of a vehicle of the same force, just as an onboard setup does; they enter with it and may unload as usual.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const ENTERING = { force: 0, entryTurn: 1, entryEdge: 'N' };
const COUNTERS: Record<string, CounterDef> = { 'ge.pzivf2': { ...BASE['ge.pzivf2']!, riders: 'class' } as CounterDef };
const PIECES: PieceSpec[] = [
  { id: 'ht', def: 'ge.spw2511', side: 'ge', tags: ENTERING },
  { id: 'tk', def: 'ge.pzivf2', side: 'ge', tags: ENTERING },
  { id: 'g1', def: 'ge.467', side: 'ge', tags: ENTERING },
  { id: 'g2', def: 'ge.467', side: 'ge', tags: ENTERING },
  { id: 'r', def: 'ru.447', side: 'ru', hex: 'yA1' },
];
const SCENARIO: Partial<ScenarioDef> = {
  date: 'June 1943',
  firstSide: 'ge',
  sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }],
  forces: [{ id: 'entry', side: 'ge', units: [], setup: { kind: 'enter', turn: 1, edge: 'N' } }] as never,
};
const start = () => makeEngine({ scenario: SCENARIO, modules: ASL, counters: COUNTERS, startPhase: 'RPh', pieces: PIECES, dice: [] });

describe('Entering aboard a vehicle (D6.1, D6.3)', () => {
  it('a Passenger and a Rider set up offboard aboard; too many PP are refused; they enter with their vehicles and unload next Player Turn', () => {
    const { engine, state } = start();
    const d = engine.currentDecision(state)!;
    expect(d).toMatchObject({ kind: 'offboardSetup', owner: 'ge' });
    const [auto] = engine.legalActions(state, 'ge') as unknown as [{ placements: Record<string, string> }];
    const hex = auto.placements['ht']!;
    const placements = { ht: hex, tk: hex, g1: hex, g2: hex };
    const setup = (aboard: Record<string, { vehicle: string; rider?: true }>) => ({ ...auto, type: 'setup.offboard', placements, aboard, side: 'ge', decisionId: d.id }) as Action;
    // A 251/1 carries 10 PP: one squad, not two.
    expect(engine.validate(state, setup({ g1: { vehicle: 'ht' }, g2: { vehicle: 'ht' } }))).toMatch(/Not enough room in ht/);
    let s = act(engine, state, setup({ g1: { vehicle: 'ht' }, g2: { vehicle: 'tk', rider: true } })).state;
    expect(s.pieces['g1']!.loc).toEqual({ kind: 'aboard', by: 'ht' });
    expect(s.pieces['g2']!.loc).toEqual({ kind: 'aboard', by: 'tk', as: 'rider' });
    s = playTo(engine, s, 'ge', 'MPh');
    const enter = (vid: string) => {
      s = act(engine, s, { type: 'vmove.start', vehicle: vid }).state;
      const to = engine.legalActions(s, 'ge').find((a) => a.type === 'move.step')!['to'] as string;
      s = act(engine, s, { type: 'move.step', to }).state;
      for (let i = 0; i < 6 && engine.currentDecision(s)?.owner === 'ru'; i++) s = act(engine, s, { type: 'defPass' }).state;
      s = act(engine, s, { type: 'vmove.stop' }).state;
      for (let i = 0; i < 6 && engine.currentDecision(s)?.owner === 'ru'; i++) s = act(engine, s, { type: 'defPass' }).state;
      if (engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.end')) s = act(engine, s, { type: 'vmove.end' }).state;
      for (let i = 0; i < 6 && engine.currentDecision(s)?.owner === 'ru'; i++) s = act(engine, s, { type: 'defPass' }).state;
      return to;
    };
    const htHex = enter('ht');
    expect(s.pieces['ht']!.loc).toMatchObject({ kind: 'hex', hex: htHex });
    expect(s.pieces['g1']!.loc).toEqual({ kind: 'aboard', by: 'ht' });
    enter('tk');
    expect(s.pieces['g2']!.loc).toEqual({ kind: 'aboard', by: 'tk', as: 'rider' });
    // Next German Player Turn: the Passenger unloads.
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.turn).toBe(2);
    s = act(engine, s, { type: 'vmove.begin', vehicle: 'ht' }).state;
    for (let i = 0; i < 6 && engine.currentDecision(s)?.owner === 'ru'; i++) s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'pass.unload', vehicle: 'ht', units: ['g1'] }).state;
    expect(s.pieces['g1']!.loc).toEqual({ kind: 'hex', hex: htHex });
  });
});
