import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, moveState, piecesModule, platoonMoveState, platoonOf, playerTurnLeftovers, turnModule, type CounterDef, type HexTerrainSpec, type ScenarioDef, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { defaultVca } from '../../src/sk3/vehicles';
import { COUNTERS, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Platoon Movement from offboard (ASLRB D14.212): two radioless T-34 M41 (20 September 1942) due to enter on board u's north
 * edge. An offboard radioless AFV must use Platoon Movement if possible: it may not enter alone while it could form a platoon,
 * nor leave one that can move. The platoon enters by Impulses, partly entered at an Impulse's end (the offboard member's LOS
 * counts for D14.21), and A2.5 makes every member that still can enter do so before the platoon's MPh ends.
 */
const MAP: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHIJK'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
const MODULES: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const T34 = COUNTERS['ru.T34M41'] as VehicleDef;
const T34R: VehicleDef = { ...T34, id: 'ru.T34R', name: 'T-34 M41', radioless: true, radiolessNote: true, radioFrom: { year: 1943 } };
const counters: Record<string, CounterDef> = { [T34R.id]: T34R };
const SCENARIO: Partial<ScenarioDef> = {
  firstSide: 'ru',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
  ],
  date: '20 September 1942',
  month: 9,
};
type MapView = { offboard(e: string): { id: string }[]; offboardNeighbors(h: string): { onboard: string[]; offboard: string[] } };
const mapOf = (engine: Engine, state: GameState) => (engine.env(state) as unknown as { statics: { map: MapView } }).statics.map;

/** Two radioless T-34 offboard beside each other on the north edge, due on turn 1; the German squad far off. */
function game() {
  const { engine, state } = makeEngine({
    board: 'u',
    terrain: MAP,
    scenario: SCENARIO,
    modules: MODULES,
    counters,
    startPhase: 'MPh',
    pieces: [
      { id: 'a', def: 'ru.T34R', side: 'ru', tags: { entryTurn: 1, entryEdge: 'N' } } as PieceSpec,
      { id: 'b', def: 'ru.T34R', side: 'ru', tags: { entryTurn: 1, entryEdge: 'N' } } as PieceSpec,
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK10' } as PieceSpec,
    ],
  });
  const map = mapOf(engine, state);
  const offs = map.offboard('N').filter((o) => map.offboardNeighbors(o.id).onboard.length > 0);
  // Two offboard hexes side by side along the edge, each beside the map.
  const oa = offs[4]!.id;
  const ob = map.offboardNeighbors(oa).offboard.find((h) => offs.some((o) => o.id === h))!;
  const place = (id: string, off: string) => {
    const vca = defaultVca(engine.env(state), off);
    return { ...state.pieces[id]!, loc: { kind: 'offboard' as const, edge: 'N', hex: off }, tags: { ...state.pieces[id]!.tags, vca, ca: vca } };
  };
  const s: GameState = { ...state, pieces: { ...state.pieces, a: place('a', oa), b: place('b', ob) } };
  return { engine, s, map, oa, ob };
}
const refusal = (engine: Engine, s: GameState, a: object) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as never);
const passWindows = (engine: Engine, s: GameState): GameState => {
  while (engine.currentDecision(s)?.owner === 'ge') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
const go = (engine: Engine, s: GameState, a: object) => passWindows(engine, act(engine, s, a as never).state);

describe('ASLRB D14.212 offboard movement', () => {
  it('an offboard radioless AFV may not enter alone while it could form a platoon, nor leave a platoon that can move', () => {
    const { engine, s: s0 } = game();
    expect(refusal(engine, s0, { type: 'vmove.start', vehicle: 'a' })).toMatch(/must use Platoon Movement if possible.*D14\.212/);
    expect(engine.legalActions(s0, 'ru').some((x) => x.type === 'vmove.start' && x['vehicle'] === 'a')).toBe(false);
    const form = engine.legalActions(s0, 'ru').find((x) => x.type === 'platoon.form' && (x['members'] as string[]).join() === 'a,b');
    expect(form).toBeDefined();
    const s = go(engine, s0, form!);
    expect(platoonOf(engine.env(s), 'a')).toBeTruthy();
    expect(refusal(engine, s, { type: 'platoon.leave', vehicle: 'a' })).toMatch(/must use Platoon Movement if possible.*D14\.212/);
  });

  it('the platoon enters by Impulses, partly entered at an Impulse end; A2.5 refuses the end of its MPh while a member could still enter; next Player Turn clean', () => {
    const { engine, s: s0, map, oa, ob } = game();
    let s = go(engine, s0, engine.legalActions(s0, 'ru').find((x) => x.type === 'platoon.form')!);
    const pl = platoonOf(engine.env(s), 'a')!.id;
    s = go(engine, s, { type: 'platoon.move', platoon: pl });
    for (const v of ['a', 'b']) {
      s = go(engine, s, { type: 'platoon.act', vehicle: v });
      if (v === 'b') engine.forceDice(2, 3);
      const r = act(engine, s, { type: 'vmove.start', vehicle: v } as never);
      s = passWindows(engine, r.state);
    }
    // Impulse 2: a comes on; b Delays offboard. The platoon is partly entered at the Impulse's end (D14.212).
    s = go(engine, s, { type: 'platoon.act', vehicle: 'a' });
    const steps = () => engine.legalActions(s, 'ru').filter((x) => x.type === 'move.step').map((x) => x['to'] as string);
    const inA = steps().find((h) => map.offboardNeighbors(oa).onboard.includes(h))!;
    s = go(engine, s, { type: 'move.step', to: inA });
    s = go(engine, s, { type: 'platoon.act', vehicle: 'b' });
    s = go(engine, s, { type: 'vmove.delay', mp: 1 });
    expect(platoonMoveState(engine.env(s))).toBeTruthy();
    expect(s.pieces['a']!.loc).toMatchObject({ kind: 'hex', hex: inA });
    expect(s.pieces['b']!.loc.kind).toBe('offboard');
    // A2.5: b is due this turn and can still enter.
    expect(refusal(engine, s, { type: 'platoon.end' })).toMatch(/b is due to enter.*A2\.5/);
    // Impulse 3: b comes on beside a; a Delays.
    s = go(engine, s, { type: 'platoon.act', vehicle: 'b' });
    const inB = steps().find((h) => map.offboardNeighbors(ob).onboard.includes(h) && h !== inA) ?? steps().find((h) => map.offboardNeighbors(ob).onboard.includes(h))!;
    s = go(engine, s, { type: 'move.step', to: inB });
    s = go(engine, s, { type: 'platoon.act', vehicle: 'a' });
    s = go(engine, s, { type: 'vmove.delay', mp: 1 });
    expect(s.pieces['b']!.loc).toMatchObject({ kind: 'hex', hex: inB });
    expect(refusal(engine, s, { type: 'platoon.end' })).toBeNull();
    s = go(engine, s, { type: 'platoon.end' });
    expect(platoonMoveState(engine.env(s))).toBeFalsy();
    expect(moveState(engine.env(s))).toBeFalsy();
    s = playTo(engine, s, 'ru', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(s.pieces['a']!.loc.kind).toBe('hex');
    expect(s.pieces['b']!.loc.kind).toBe('hex');
  });
});
