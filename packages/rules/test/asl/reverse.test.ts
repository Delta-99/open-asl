import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { REVERSE_MOTION, aslCoreModules, moveState, piecesModule, playerTurnLeftovers, turnModule, type CounterDef, type HexTerrainSpec, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, playTo, testMap, type PieceSpec } from '../fixtures';

/*
 * Reverse Movement (ASLRB D2.2-D2.24) on Open Ground of board u: into the two hexes of the rear Target Facing (D2.22) at four
 * times the entry cost for a tracked vehicle or a halftrack, three for a truck, two for an armored car, or the counter's
 * "REV × #" (D2.21); declared on the start MP, a change of direction a stop and a start (D2.23); Reverse Motion (D2.24).
 */
const MAP: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const GE_FIRST = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
// An armored car whose counter prints "REV × 4" (the M8's, Chapter H U.S. Vehicle Note).
const REV4: VehicleDef = { ...(COUNTERS['ge.psw2341'] as VehicleDef), id: 'ge.testRev4', reverseCost: 4 };
const counters: Record<string, CounterDef> = { [REV4.id]: REV4 };
const game = (def: string, asl = true, tags: Record<string, unknown> = {}) =>
  makeEngine({ board: 'u', terrain: MAP, scenario: GE_FIRST, modules: asl ? ASL : SK, counters, startPhase: 'MPh', dice: Array(200).fill(3), pieces: [{ id: 'v', def, side: 'ge', hex: 'uE2', tags: { vca: 0, ca: 0, ...tags } } as PieceSpec, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uZ10' }] });
const steps = (engine: Engine, s: GameState) => engine.legalActions(s, 'ge').filter((a) => a.type === 'move.step').map((a) => String(a['to'])).sort();
const spent = (engine: Engine, s: GameState) => moveState(engine.env(s))?.spent['v'];
const map = testMap(MAP, 'u');

describe('ASLRB D2.2-D2.23 Reverse Movement (full ASL)', () => {
  it('into the two rear hexes only (D2.22), never the forward ones; the Starter Kit has no Reverse', () => {
    const fwd = game('ru.T34M43');
    const ahead = steps(fwd.engine, act(fwd.engine, fwd.state, { type: 'vmove.start', vehicle: 'v' }).state);
    const { engine, state } = game('ru.T34M43');
    expect(engine.legalActions(state, 'ge').some((a) => a.type === 'vmove.reverse' && a['vehicle'] === 'v')).toBe(true);
    const s = act(engine, state, { type: 'vmove.reverse', vehicle: 'v' }).state;
    const behind = steps(engine, s);
    expect(behind).toHaveLength(2);
    expect(ahead).toHaveLength(2);
    for (const b of behind) for (const a of ahead) expect(map.distance(a, b)).toBeGreaterThanOrEqual(2);
    expect(engine.validate(s, { type: 'move.step', to: ahead[0]!, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never)).toMatch(/Covered Arc/);
    const sk = game('ru.T34M43', false);
    expect(sk.engine.legalActions(sk.state, 'ge').some((a) => a.type === 'vmove.reverse')).toBe(false);
  });

  it('D2.21: ×4 for a tracked tank and a halftrack, ×3 for a truck, ×2 for an armored car, "REV × #" as printed', () => {
    const cost = (def: string) => {
      const { engine, state } = game(def);
      let s = act(engine, state, { type: 'vmove.reverse', vehicle: 'v' }).state;
      const before = spent(engine, s)!;
      s = act(engine, s, { type: 'move.step', to: steps(engine, s)[0]! }).state;
      return spent(engine, s)! - before;
    };
    expect([cost('ru.T34M43'), cost('ge.spw2511'), cost('ge.opel'), cost('ge.psw2341'), cost('ge.testRev4')]).toEqual([4, 4, 12, 6, 12]);
  });

  it('D2.23: going forward again costs a stop MP and a start MP; the forward hexes are open again', () => {
    const { engine, state } = game('ru.T34M43');
    let s = act(engine, state, { type: 'vmove.reverse', vehicle: 'v' }).state;
    s = act(engine, s, { type: 'move.step', to: steps(engine, s)[0]! }).state;
    expect(spent(engine, s)).toBe(5);
    s = act(engine, s, { type: 'vmove.stop' }).state;
    s = act(engine, s, { type: 'vmove.start', vehicle: 'v' }).state;
    expect(spent(engine, s)).toBe(7);
    const fwd = steps(engine, s);
    s = act(engine, s, { type: 'move.step', to: fwd[0]! }).state;
    expect(spent(engine, s)).toBe(8);
  });

  it('a VCA change in the new hex costs the normal MP, and the rear follows the new VCA', () => {
    const { engine, state } = game('ru.T34M43');
    let s = act(engine, state, { type: 'vmove.reverse', vehicle: 'v' }).state;
    s = act(engine, s, { type: 'move.step', to: steps(engine, s)[0]! }).state;
    const before = spent(engine, s)!;
    const rearBefore = steps(engine, s);
    s = act(engine, s, { type: 'vmove.turn', vca: 1 }).state;
    expect(spent(engine, s)! - before).toBe(1);
    expect(steps(engine, s)).not.toEqual(rearBefore);
  });
});

describe('ASLRB D2.24 Reverse Motion (full ASL)', () => {
  it('ends in Reverse Motion, carries on in Reverse next MPh with no start MP, loses it with the stop; nothing left over', () => {
    const { engine, state } = game('ru.T34M43');
    let s = act(engine, state, { type: 'vmove.reverse', vehicle: 'v' }).state;
    s = act(engine, s, { type: 'move.step', to: steps(engine, s)[0]! }).state;
    const at = (s.pieces['v']!.loc as { hex: string }).hex;
    // With 4 MP or more left it may not end in Motion (D2.4); spend down to fewer than the 4 the next rear hex costs (16 MP).
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.end')).toBe(false);
    s = act(engine, s, { type: 'move.step', to: steps(engine, s)[0]! }).state;
    s = act(engine, s, { type: 'move.step', to: steps(engine, s)[0]! }).state;
    expect(spent(engine, s)).toBe(13);
    expect(steps(engine, s)).toEqual([]);
    const end = engine.legalActions(s, 'ge').find((a) => a.type === 'vmove.end');
    expect(end, 'may end in Motion short of the MP for the next rear hex').toBeDefined();
    s = act(engine, s, end!).state;
    expect(at).toBeDefined();
    expect(s.pieces['v']!.tags['motion']).toBe(true);
    expect(s.pieces['v']!.tags[REVERSE_MOTION]).toBe(true);
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.turn).toBe(2);
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(s.pieces['v']!.tags[REVERSE_MOTION]).toBe(true);
    // Reverse is no start for it: it carries on in Reverse (D2.24), no start MP.
    expect(engine.validate(s, { type: 'vmove.reverse', vehicle: 'v', side: 'ge', decisionId: engine.currentDecision(s)!.id } as never)).toMatch(/carries on in Reverse/);
    s = act(engine, s, { type: 'vmove.start', vehicle: 'v' }).state;
    expect(spent(engine, s)).toBe(0);
    const rear = steps(engine, s);
    s = act(engine, s, { type: 'move.step', to: rear[0]! }).state;
    expect(spent(engine, s)).toBe(4);
    s = act(engine, s, { type: 'vmove.stop' }).state;
    expect(s.pieces['v']!.tags['motion']).toBeUndefined();
    expect(s.pieces['v']!.tags[REVERSE_MOTION]).toBeUndefined();
  });

  it('a vehicle in forward Motion may not start in Reverse without stopping (D2.23)', () => {
    const { engine, state } = game('ru.T34M43', true, { motion: true });
    expect(engine.legalActions(state, 'ge').some((a) => a.type === 'vmove.reverse')).toBe(false);
    expect(engine.validate(state, { type: 'vmove.reverse', vehicle: 'v', side: 'ge', decisionId: engine.currentDecision(state)!.id } as never)).toMatch(/stop \(1 MP\) and start again/);
  });
});

describe('ASLRB D2.401, D2.24: a Motion attempt never yields Reverse Motion (Q&A [K33] to D2.401)', () => {
  // The Russian squad walks into the tank's view (its start hex blinded, D2.401); the tank's Motion attempt dr is a 1.
  const RU_FIRST = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
  const blindC5: RuleModule = { id: 'test.blind', install: (r) => r.contribute({ id: 'test.blind', query: 'los.trace', layer: 900, apply: (v, { to }) => (to === 'uC5' ? { ...v, clear: false } : v) }) };
  const run = (tags: Record<string, unknown>) => {
    const { engine, state } = makeEngine({ board: 'u', terrain: MAP, scenario: RU_FIRST, modules: [...ASL, blindC5], startPhase: 'MPh', dice: Array(400).fill(1), pieces: [{ id: 'sq', def: 'ru.447', side: 'ru', hex: 'uC5' }, { id: 'v', def: 'ru.T34M43', side: 'ge', hex: 'uE9', tags: { vca: 0, ca: 0, ...tags } } as PieceSpec] });
    let s = act(engine, state, { type: 'move.start', units: ['sq'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uD5' }).state;
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'defMotion')).toBe(true);
    s = act(engine, s, { type: 'defMotion', vehicle: 'v' }).state;
    s = act(engine, s, { type: 'defMotion.turn', vehicle: 'v', vca: 3 }).state;
    s = act(engine, s, { type: 'defMotion.done', vehicle: 'v' }).state;
    return { engine, s };
  };

  it('a stopped AFV goes into forward Motion, and next MPh carries on forward without a start MP', () => {
    const { engine, s: s0 } = run({});
    expect(s0.pieces['v']!.tags['motion']).toBe(true);
    expect(s0.pieces['v']!.tags[REVERSE_MOTION]).toBeUndefined();
    let s = playTo(engine, s0, 'ge', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(engine.validate(s, { type: 'vmove.reverse', vehicle: 'v', side: 'ge', decisionId: engine.currentDecision(s)!.id } as never)).toMatch(/goes on forward/);
    s = act(engine, s, { type: 'vmove.start', vehicle: 'v' }).state;
    expect(spent(engine, s)).toBe(0);
    const ahead = steps(engine, s);
    expect(ahead).toHaveLength(2);
    s = act(engine, s, { type: 'move.step', to: ahead[0]! }).state;
    expect(spent(engine, s)).toBe(1);
  });

  it('an AFV in forward Motion stays in forward Motion: no Motion attempt turns it into Reverse Motion', () => {
    const { s } = run({ motion: true });
    expect(s.pieces['v']!.tags['motion']).toBe(true);
    expect(s.pieces['v']!.tags[REVERSE_MOTION]).toBeUndefined();
  });
});

describe('ASLRB D2.2, D3.3: fire while moving in Reverse', () => {
  it('a tank that has backed a hex may Bounding First Fire its MA ahead, then stop, end, and move again next Player Turn', () => {
    const probe = game('ru.T34M43');
    const ahead = steps(probe.engine, act(probe.engine, probe.state, { type: 'vmove.start', vehicle: 'v' }).state)[0]!;
    const far = map.neighbors(ahead).find((h) => map.distance('uE2', h) === 2 && map.distance(ahead, h) === 1)!;
    const { engine, state } = makeEngine({ board: 'u', terrain: MAP, scenario: GE_FIRST, modules: ASL, counters, startPhase: 'MPh', dice: Array(400).fill(3), pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ge', hex: 'uE2', tags: { vca: 0, ca: 0 } } as PieceSpec, { id: 'r', def: 'ru.447', side: 'ru', hex: far }] });
    const pass = (s: GameState) => {
      for (let d = engine.currentDecision(s); d?.kind === 'firstFire'; d = engine.currentDecision(s)) s = act(engine, s, { type: 'defPass', side: d.owner } as never).state;
      return s;
    };
    let s = pass(act(engine, state, { type: 'vmove.reverse', vehicle: 'v' }).state);
    s = pass(act(engine, s, { type: 'move.step', to: steps(engine, s)[0]! }).state);
    expect(moveState(engine.env(s))?.vehicle?.reverse).toBe(true);
    const bff = { type: 'vmove.bff', shot: { weapon: 'v', target: far, targetType: 'ITT' } };
    expect(engine.validate(s, { ...bff, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never)).toBeNull();
    const r = act(engine, s, bff as never);
    expect(r.events.some((e) => e.type === 'sk2.ordnance.shot' || e.type === 'sk2.ordnance.noLos')).toBe(true);
    s = pass(r.state);
    for (const a of [{ type: 'vmove.stop' }, { type: 'vmove.end' }]) if (!engine.validate(s, { ...a, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never)) s = pass(act(engine, s, a as never).state);
    expect(moveState(engine.env(s))).toBeFalsy();
    const next = playTo(engine, s, 'ge', 'MPh');
    expect(next.turn).toBe(s.turn + 1);
    expect(playerTurnLeftovers(next)).toEqual([]);
    expect(engine.legalActions(next, 'ge').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'v')).toBe(true);
  });
});
