import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { aslCoreModules, boardIllegal, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, type CounterDef, type ScenarioDef } from '@asl/rules';
import { COUNTERS } from '@asl/content';
import { act, makeEngine, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { bicycleEntries, cycleHexEntries, mountCycleEntries, pushCycleEntries } from '../src/game/ridersUi';

/*
 * Mounting a motorcycle as the player is offered it (ASLRB D15.1-D15.41): board u, a German squad, HS and leader beside a
 * squad cycle and a squad sidecar.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCENARIO = { date: 'June 1941', firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };
const counters: Record<string, CounterDef> = { 'x.cycle3': COUNTERS['x.cycle3']!, 'x.sidecar3': COUNTERS['x.sidecar3']!, 'x.bicycle3': COUNTERS['x.bicycle3']! };
const PIECES: PieceSpec[] = [
  { id: 'c', def: 'x.cycle3', side: 'ge', hex: 'uK5', tags: { vca: 0 } },
  { id: 'sc', def: 'x.sidecar3', side: 'ge', hex: 'uK5', tags: { vca: 0 } },
  { id: 'sq', def: 'ge.467', side: 'ge', hex: 'uK5' },
  { id: 'hs', def: 'ge.247', side: 'ge', hex: 'uK5' },
  { id: 'r', def: 'ru.447', side: 'ru', hex: 'uY10' },
];
const bed = () => makeEngine({ board: 'u', scenario: SCENARIO as unknown as Partial<ScenarioDef>, modules: ASL, counters, startPhase: 'MPh', pieces: PIECES });
const checker = (engine: Engine, s: GameState) => (a: unknown) => engine.validate(s, { ...(a as object), side: 'ge', decisionId: engine.currentDecision(s)!.id } as never);

describe('Mount a motorcycle on the wheel (D15.41)', () => {
  it('a moving squad is offered "Mount" for both machines; a HS sees them greyed with the reason; no "Board" for the sidecar', () => {
    const { engine, state } = bed();
    let s = act(engine, state, { type: 'move.start', units: ['sq'] }).state;
    const env = engine.env(s);
    const es = mountCycleEntries(env, 'uK5', 'ge', checker(engine, s));
    expect(es.map((e) => [e.vehicle, e.disabled])).toEqual([['c', null], ['sc', null]]);
    expect(es[0]!.label).toMatch(/^Mount /);
    expect(es[0]!.hint).toMatch(/D15\.41/);
    expect(boardIllegal(env, 'sc')).toMatch(/D15\.4/);
    s = act(engine, s, { type: 'move.end' }).state;
    s = act(engine, s, { type: 'move.start', units: ['hs'] }).state;
    const hs = mountCycleEntries(engine.env(s), 'uK5', 'ge', checker(engine, s));
    expect(hs[0]!.disabled).toMatch(/only by a squad/);
  });

  it('the entry sent mounts the squad; it is a Rider of the cycle', () => {
    const { engine, state } = bed();
    let s = act(engine, state, { type: 'move.start', units: ['sq'] }).state;
    const [e] = mountCycleEntries(engine.env(s), 'uK5', 'ge', checker(engine, s));
    s = act(engine, s, { type: 'move.mountCycle', cycle: e!.vehicle }).state;
    while (engine.currentDecision(s)?.owner === 'ru') s = act(engine, s, { type: 'defPass' }).state;
    if (engine.legalActions(s, 'ge').some((a) => a.type === 'move.end')) s = act(engine, s, { type: 'move.end' }).state;
    expect(s.pieces['sq']!.loc).toEqual({ kind: 'aboard', by: 'c', as: 'rider' });
  });
});

describe('Mount a bicycle on the wheel (D15.8)', () => {
  it('the squad is offered to mount the squad bicycle, the HS sees it greyed (smaller); mounted, it is offered to dismount', () => {
    const { engine, state } = makeEngine({ board: 'u', scenario: SCENARIO as unknown as Partial<ScenarioDef>, modules: ASL, counters, startPhase: 'MPh', pieces: [...PIECES, { id: 'b', def: 'x.bicycle3', side: 'ge', hex: 'uK5' }] });
    const es = bicycleEntries(engine.env(state), ['sq', 'hs'], checker(engine, state));
    expect(es.map((e) => [e.action.unit, e.disabled === null])).toEqual([['sq', true], ['hs', false]]);
    expect(es[1]!.disabled).toMatch(/smaller/);
    const s = act(engine, state, es[0]!.action as never).state;
    const after = bicycleEntries(engine.env(s), ['sq'], checker(engine, s));
    expect(after.map((e) => e.action.type)).toEqual(['move.dismountBicycle']);
    expect(after[0]!.disabled).toBeNull();
  });
});

describe('Push a motorcycle on the wheel (D15.4)', () => {
  it('a moving squad is offered to push the squad cycle into each adjacent hex; a HS sees the group greyed with the reason; the entry sent pushes it', () => {
    const { engine, state } = makeEngine({ board: 'u', scenario: SCENARIO as unknown as Partial<ScenarioDef>, modules: ASL, counters, startPhase: 'MPh', pieces: PIECES, dice: [2, 2] });
    let s = act(engine, state, { type: 'move.start', units: ['hs'] }).state;
    const hs = pushCycleEntries(engine.env(s), 'uK5', 'ge', checker(engine, s));
    expect(hs[0]!.disabled).toMatch(/only by a squad/);
    s = act(engine, s, { type: 'move.end' }).state;
    s = act(engine, s, { type: 'move.start', units: ['sq'] }).state;
    const es = pushCycleEntries(engine.env(s), 'uK5', 'ge', checker(engine, s));
    expect(es.map((e) => e.vehicle)).toEqual(['c', 'sc']);
    expect(es[0]!.label).toMatch(/^Push /);
    expect(es[0]!.hint).toMatch(/D15\.4/);
    const open = es[0]!.targets.filter((x) => !x.disabled);
    expect(open.length).toBeGreaterThan(0);
    s = act(engine, s, { type: 'move.pushCycle', cycle: 'c', to: open[0]!.to } as never).state;
    expect(s.pieces['c']!.loc).toMatchObject({ hex: open[0]!.to });
  });
});

describe('Motorcycle counters on the hex wheel (D15.44)', () => {
  const more: Record<string, CounterDef> = { ...counters, 'x.cycle1': COUNTERS['x.cycle1']!, 'x.cycle2': COUNTERS['x.cycle2']! };
  const aboard = (s: GameState, ids: string[], by: string): GameState => ({ ...s, pieces: { ...s.pieces, ...Object.fromEntries(ids.map((id) => [id, { ...s.pieces[id]!, loc: { kind: 'aboard' as const, by, as: 'rider' as const } }])) } });

  it('in the MPh: "Ride alone" for the leader Riding with the squad, "Recombine" for two unmounted singles; sent, each does what it says', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: SCENARIO as unknown as Partial<ScenarioDef>,
      modules: ASL,
      counters: more,
      startPhase: 'MPh',
      pieces: [{ id: 'c', def: 'x.cycle3', side: 'ge', hex: 'uK5', tags: { vca: 0 } }, { id: 'sq', def: 'ge.467', side: 'ge', hex: 'uK5' }, { id: 'l', def: 'ge.L91', side: 'ge', hex: 'uK5' }, { id: 'a', def: 'x.cycle1', side: 'ge', hex: 'uK5', tags: { vca: 0 } }, { id: 'b', def: 'x.cycle1', side: 'ge', hex: 'uK5', tags: { vca: 0 } }, PIECES[4]!],
    });
    const s0 = aboard(state, ['sq', 'l'], 'c');
    const es = cycleHexEntries(engine.env(s0), 'ge', 'uK5', checker(engine, s0));
    expect(es.map((e) => [e.action.type, e.disabled])).toEqual([['move.splitCycle', null], ['cycle.recombine', null]]);
    expect(es[0]!.label).toMatch(/^Ride alone/);
    expect(es[1]!.hint).toMatch(/D15\.44/);
    let s = act(engine, s0, es[1]!.action as never).state;
    expect(s.pieces['a']!.defId).toBe('x.cycle2');
    s = act(engine, s, es[0]!.action as never).state;
    expect(Object.values(s.pieces).some((p) => p.defId === 'x.cycle1' && p.loc.kind === 'hex' && s.pieces['l']!.loc.kind === 'aboard' && (s.pieces['l']!.loc as { by: string }).by === p.id)).toBe(true);
  });

  it('in the RPh: "Recombine Riders" names the leader in the Location; sent, one squad on one squad counter', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: SCENARIO as unknown as Partial<ScenarioDef>,
      modules: ASL,
      counters: more,
      startPhase: 'RPh',
      pieces: [{ id: 'a', def: 'x.cycle2', side: 'ge', hex: 'uK5', tags: { vca: 0 } }, { id: 'b', def: 'x.cycle2', side: 'ge', hex: 'uK5', tags: { vca: 0 } }, { id: 'h1', def: 'ge.247', side: 'ge', hex: 'uK5' }, { id: 'h2', def: 'ge.247', side: 'ge', hex: 'uK5' }, { id: 'l', def: 'ge.L91', side: 'ge', hex: 'uK5' }, PIECES[4]!],
    });
    const s0 = aboard(aboard(state, ['h1'], 'a'), ['h2'], 'b');
    const es = cycleHexEntries(engine.env(s0), 'ge', 'uK5', checker(engine, s0));
    expect(es.map((e) => [e.action, e.disabled])).toEqual([[{ type: 'cycle.ridersRecombine', cycles: ['a', 'b'], leader: 'l' }, null]]);
    const s = act(engine, s0, es[0]!.action as never).state;
    expect(s.pieces['h1']!.defId).toBe('ge.467');
    expect(s.pieces['a']!.defId).toBe('x.cycle3');
  });
});
