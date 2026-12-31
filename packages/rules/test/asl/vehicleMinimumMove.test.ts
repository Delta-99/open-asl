import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { REVERSE_MOTION, aslCoreModules, moveState, piecesModule, playerTurnLeftovers, turnModule, type CounterDef, type HexTerrainSpec, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Vehicle Minimum Move (ASLRB D2.15, D2.24), full ASL: only into a hex whose entry cost is more than the printed MP
 * allotment, at all the MP left, Bog terrain included with its Bog DR (no +3 into woods, a stone building's +4: Q&A [K33] to
 * D2.15, D2.24 & D8.21), ending in Motion with no VCA change, ESB or stop; never after a stall that Player Turn (German
 * Vehicle Note H). A Reverse step into woods costs four times half the allotment: the Reverse Minimum Move of D2.24.
 */
const OPEN: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const GE_FIRST = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
// A tank whose counter prints "12:Stall" (German Vehicle Note H, the Panther G's and Jagdpanther's).
const NOTE_H: VehicleDef = { ...(COUNTERS['ge.pzivf2'] as VehicleDef), id: 'ge.testNoteH', stallOn12: true };
const counters: Record<string, CounterDef> = { [NOTE_H.id]: NOTE_H };
type Opts = { def?: string; asl?: boolean; terrain?: Record<string, HexTerrainSpec>; dice?: number[]; tags?: Record<string, unknown> };
const game = (o: Opts = {}) =>
  makeEngine({ board: 'u', terrain: { ...OPEN, ...o.terrain }, scenario: GE_FIRST, modules: o.asl === false ? SK : ASL, counters, startPhase: 'MPh', dice: o.dice ?? Array(400).fill(3), pieces: [{ id: 'v', def: o.def ?? 'ru.T34M43', side: 'ge', hex: 'uE2', tags: { vca: 0, ca: 0, ...o.tags } } as PieceSpec, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uZ10' }] });
// Steps into a hex outright (a Bypass step along a woods hexside, ASLRB D2.3, is no Minimum Move).
const steps = (engine: Engine, s: GameState) => engine.legalActions(s, 'ge').filter((a) => a.type === 'move.step' && !a['bypass']).map((a) => String(a['to'])).sort();
const spent = (engine: Engine, s: GameState) => moveState(engine.env(s))?.spent['v'];
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => engine.validate(s, { side: 'ge', decisionId: engine.currentDecision(s)!.id, ...a } as never);
// The two hexes behind a VCA-0 vehicle in E2 (D2.22) and the two ahead of it.
const probe = game();
const REAR = steps(probe.engine, act(probe.engine, probe.state, { type: 'vmove.reverse', vehicle: 'v' }).state);
const AHEAD = steps(probe.engine, act(probe.engine, probe.state, { type: 'vmove.start', vehicle: 'v' }).state);
type Bog = { drm: number; explain: { id: string }[] };
const stepBog = (engine: Engine, s: GameState, to: string): { s: GameState; bog: Bog[] } => {
  const r = act(engine, s, { type: 'move.step', to });
  return { s: r.state, bog: r.events.filter((e) => e.type === 'sk3.vehicle.bog').map((e) => e.payload as Bog) };
};

describe('ASLRB D2.15 Minimum Move (full ASL)', () => {
  it('not into a hex costing more than the MP left but no more than the printed allotment (the Starter Kit allows it)', () => {
    const brush = { [AHEAD[0]!]: { terrain: 'brush' } as HexTerrainSpec };
    const run = (asl: boolean) => {
      const { engine, state } = game({ asl, terrain: brush });
      let s = act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state;
      s = act(engine, s, { type: 'vmove.stop' }).state;
      s = act(engine, s, { type: 'vmove.delay', mp: 12 }).state;
      s = act(engine, s, { type: 'vmove.start', vehicle: 'v' }).state;
      return { engine, s };
    };
    const sk = run(false);
    expect(steps(sk.engine, sk.s)).toContain(AHEAD[0]);
    const asl = run(true);
    expect(steps(asl.engine, asl.s)).not.toContain(AHEAD[0]);
    expect(check(asl.engine, asl.s, { type: 'move.step', to: AHEAD[0] })).toMatch(/Entering costs 2 MP \(1 left\)/);
  });

  it('a Reverse Minimum Move into woods (D2.24): all the MP left, a Bog DR without the +3, then Motion and Reverse Motion; nothing else that MPh', () => {
    const { engine, state } = game({ terrain: { [REAR[0]!]: { terrain: 'woods' } } });
    let s = act(engine, state, { type: 'vmove.reverse', vehicle: 'v' }).state;
    expect(steps(engine, s)).toContain(REAR[0]);
    let bog: Bog[];
    ({ s, bog } = stepBog(engine, s, REAR[0]!));
    expect(s.pieces['v']!.loc).toEqual({ kind: 'hex', hex: REAR[0] });
    expect(spent(engine, s)).toBe(16);
    expect(bog).toHaveLength(1);
    expect(bog[0]!.explain.map((e) => e.id)).not.toContain('sk3.bog.half-mp');
    // No VCA change, no ESB, no stop: it ends in Motion (D2.15, D2.7).
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.turn' || a.type === 'vmove.stop' || a.type === 'vmove.esb')).toBe(false);
    expect(check(engine, s, { type: 'vmove.esb', mp: 1 })).toMatch(/Minimum Move ends in Motion/);
    s = act(engine, s, { type: 'vmove.end' }).state;
    expect(s.pieces['v']!.tags['motion']).toBe(true);
    expect(s.pieces['v']!.tags[REVERSE_MOTION]).toBe(true);
    // Into the next Player Turn: it carries on in Reverse, moves and stops; nothing is left over.
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.turn).toBe(2);
    expect(playerTurnLeftovers(s)).toEqual([]);
    s = act(engine, s, { type: 'vmove.start', vehicle: 'v' }).state;
    expect(spent(engine, s)).toBe(0);
    s = act(engine, s, { type: 'vmove.stop' }).state;
    expect(s.pieces['v']!.tags['motion']).toBeUndefined();
    expect(s.pieces['v']!.tags[REVERSE_MOTION]).toBeUndefined();
    s = act(engine, s, { type: 'vmove.start', vehicle: 'v' }).state;
    expect(steps(engine, s).length).toBeGreaterThan(0);
  });

  it('a Minimum Move into a stone building keeps its +4 Bog DRM (Q&A to D2.15, D2.24 & D8.21)', () => {
    const { engine, state } = game({ terrain: { [REAR[0]!]: { terrain: 'building-stone', buildingId: 'b1' } } });
    const s = act(engine, state, { type: 'vmove.reverse', vehicle: 'v' }).state;
    const { bog } = stepBog(engine, s, REAR[0]!);
    expect(bog).toHaveLength(1);
    expect(bog[0]!.explain.map((e) => e.id)).toContain('sk3.bog.half-mp');
    expect(bog[0]!.drm).toBeGreaterThanOrEqual(4);
  });

  it('only as its one hex, having spent nothing but its start MP', () => {
    const { engine, state } = game({ terrain: { [REAR[0]!]: { terrain: 'woods' } } });
    let s = act(engine, state, { type: 'vmove.reverse', vehicle: 'v' }).state;
    s = act(engine, s, { type: 'vmove.stop' }).state;
    s = act(engine, s, { type: 'vmove.reverse', vehicle: 'v' }).state;
    expect(steps(engine, s)).not.toContain(REAR[0]);
  });

  it('German Vehicle Note H: a 12 on the start MP stalls the Panther G; no Minimum Move that Player Turn', () => {
    // The stall DR 6+6, then 1+1: two Delay MP (the stop among them); the next start's Stall DR is 3+3.
    const { engine, state } = game({ def: NOTE_H.id, terrain: { [REAR[0]!]: { terrain: 'woods' } }, dice: [6, 6, 1, 1, ...Array(400).fill(3)] });
    let s = act(engine, state, { type: 'vmove.reverse', vehicle: 'v' }).state;
    expect(s.pieces['v']!.tags['stalled']).toBe(true);
    expect(spent(engine, s)).toBe(3);
    expect(moveState(engine.env(s))!.vehicle!.started).toBe(false);
    s = act(engine, s, { type: 'vmove.reverse', vehicle: 'v' }).state;
    expect(spent(engine, s)).toBe(4);
    expect(steps(engine, s)).not.toContain(REAR[0]);
    expect(steps(engine, s)).toContain(REAR[1]);
    // The stall is gone by the next Player Turn: the Minimum Move is open again.
    s = act(engine, s, { type: 'vmove.stop' }).state;
    s = act(engine, s, { type: 'vmove.end' }).state;
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.turn).toBe(2);
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(s.pieces['v']!.tags['stalled']).toBeUndefined();
    s = act(engine, s, { type: 'vmove.reverse', vehicle: 'v' }).state;
    expect(s.pieces['v']!.tags['stalled']).toBeUndefined();
  });

  it('the Starter Kit makes no Note H Stall DR', () => {
    const { engine, state } = game({ def: NOTE_H.id, asl: false, dice: [6, 6, 1, 1, ...Array(400).fill(3)] });
    const s = act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state;
    expect(s.pieces['v']!.tags['stalled']).toBeUndefined();
    expect(spent(engine, s)).toBe(1);
  });
});
