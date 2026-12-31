import { describe, expect, it } from 'vitest';
import type { GameEvent, GameState, LoggedEvent } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, PLATOONS_EXT, aslConcealmentModules, aslCoreModules, piecesModule, redactState, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * What the other side reads of a platoon moving by Impulses (D14.3) when one member is concealed (A12.1): every line of
 * the move, the members he sees named, the concealed one left out with no stand-in or count, so the "?" stays one he may
 * not tell from a Dummy.
 *
 * Board z is Open Ground. T-34 M41 a (concealed), b and c of platoon p1 stand in zK6, zJ5 and zI6; a broken German in zA1.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const scenario = {
  firstSide: 'ru',
  date: '20 August 1942',
  month: 8,
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
  ],
  forces: [],
};
const pieces: PieceSpec[] = [
  { id: 'a', def: 'ru.T34M41', side: 'ru', hex: 'zK6', tags: { vca: 0, ca: 0, concealed: true } },
  { id: 'qa', def: CZ_DEF_ID, side: 'ru', hex: 'zK6' },
  { id: 'b', def: 'ru.T34M41', side: 'ru', hex: 'zJ5', tags: { vca: 0, ca: 0 } },
  { id: 'c', def: 'ru.T34M41', side: 'ru', hex: 'zI6', tags: { vca: 0, ca: 0 } },
  { id: 'g9', def: 'ge.467', side: 'ge', hex: 'zA1', tags: { broken: true } },
];

describe('a platoon with a concealed member, as the other side reads its move (D14.3, A12.1)', () => {
  it('the Impulse lines reach him with the members he sees; the "?" member is never named', () => {
    const { engine, state } = makeEngine({ board: 'z', scenario: scenario as never, modules: ASL, startPhase: 'MPh', counters: { [CZ_DEF_ID]: CZ_DEF }, pieces, seed: 'platoonLogView' });
    let s: GameState = { ...state, ext: { ...state.ext, [PLATOONS_EXT]: { next: 2, list: { p1: { id: 'p1', side: 'ru', members: ['a', 'b', 'c'] } } } } };
    const seen: GameEvent[] = [];
    const run = (a: Record<string, unknown>) => {
      const before = s;
      const t = act(engine, s, a as never);
      s = t.state;
      seen.push(...engine.redactTransition('ge', (x) => redactState(engine, x, 'ge'), before, t.events as LoggedEvent[]));
    };
    const pass = () => {
      while (engine.currentDecision(s)?.owner === 'ge') run({ type: engine.legalActions(s, 'ge').some((x) => x.type === 'platoon.pass') ? 'platoon.pass' : 'defPass' });
    };
    run({ type: 'platoon.move', platoon: 'p1' });
    pass();
    for (const v of ['a', 'b', 'c']) {
      run({ type: 'platoon.act', vehicle: v });
      engine.forceDice(2, 3);
      run({ type: 'vmove.start', vehicle: v });
      pass();
    }
    expect(s.pieces['a']!.tags['concealed']).toBe(true);
    const of = (type: string) => seen.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
    expect(of('asl.platoon.moveStarted')).toEqual([expect.objectContaining({ platoon: 'p1', members: ['b', 'c'] })]);
    expect(of('asl.platoon.impulseStart')[0]).toMatchObject({ impulse: 1, members: ['b', 'c'] });
    expect(of('asl.platoon.impulse')[0]).toMatchObject({ impulse: 1, members: ['b', 'c'] });
    expect(JSON.stringify(seen)).not.toMatch(/"a"/);
    // Into the next Player Turn.
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.turn).toBeGreaterThanOrEqual(1);
  });

  it('a member beneath a stack he may not inspect (A12.16): the platoon formed is told without it; once the platoon moves it is acting and named, with its Armored Assault', () => {
    const stack: PieceSpec[] = [
      { id: 'a', def: 'ru.T34M41', side: 'ru', hex: 'zK6', tags: { vca: 0, ca: 0 } },
      { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK6', tags: { onTop: 5 } },
      { id: 'r2', def: 'ru.447', side: 'ru', hex: 'zK6' },
      { id: 'b', def: 'ru.T34M41', side: 'ru', hex: 'zJ5', tags: { vca: 0, ca: 0 } },
      { id: 'g9', def: 'ge.467', side: 'ge', hex: 'zA1', tags: { broken: true } },
    ];
    const { engine, state } = makeEngine({ board: 'z', scenario: scenario as never, modules: ASL, startPhase: 'MPh', counters: { [CZ_DEF_ID]: CZ_DEF }, pieces: stack, seed: 'platoonLogView2' });
    let s: GameState = state;
    const seen: GameEvent[] = [];
    const run = (a: Record<string, unknown>) => {
      const before = s;
      const t = act(engine, s, a as never);
      s = t.state;
      seen.push(...engine.redactTransition('ge', (x) => redactState(engine, x, 'ge'), before, t.events as LoggedEvent[]));
    };
    expect(Object.keys(redactState(engine, s, 'ge').pieces)).not.toContain('a');
    run({ type: 'platoon.form', members: ['a', 'b'] });
    const of = (type: string) => seen.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
    expect(of('asl.platoon.formed')).toEqual([expect.objectContaining({ members: ['b'] })]);
    const platoon = String(of('asl.platoon.formed')[0]!['platoon']);
    run({ type: 'platoon.move', platoon, aa: { vehicle: 'a', units: ['r1', 'r2'] } });
    expect(of('asl.platoon.moveStarted')).toEqual([expect.objectContaining({ members: ['a', 'b'] })]);
    expect(of('asl.armoredAssault')).toEqual([expect.objectContaining({ kind: 'start', vehicle: 'a', units: ['r1', 'r2'] })]);
    // Into the next Player Turn: nothing is acting any more.
    while (engine.currentDecision(s)?.owner === 'ge') run({ type: 'defPass' });
    run({ type: 'platoon.end' });
    s = playTo(engine, s, 'ge', 'MPh');
    expect(engine.env(s).query('view.acting', {}, [])).toEqual([]);
  });

  it('a platoon Motion attempt with a "?" member reaches the moving side naming the AFV he sees (D14.211, A12.1)', () => {
    const { engine, state } = makeEngine({ board: 'z', scenario: { ...scenario, firstSide: 'ge' } as never, modules: ASL, startPhase: 'MPh', counters: { [CZ_DEF_ID]: CZ_DEF }, pieces: [...pieces.filter((p) => p.id !== 'g9' && p.id !== 'qa'), { id: 'qb', def: CZ_DEF_ID, side: 'ru', hex: 'zJ5' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'zK9' }], terrain: { zJ5: { terrain: 'brush' } }, seed: 'platoonLogView3' });
    let s: GameState = { ...state, ext: { ...state.ext, [PLATOONS_EXT]: { next: 2, list: { p1: { id: 'p1', side: 'ru', members: ['a', 'b', 'c'] } } } } };
    const pieces2 = { ...s.pieces, a: { ...s.pieces['a']!, tags: { vca: 0, ca: 0 } }, b: { ...s.pieces['b']!, tags: { vca: 0, ca: 0, concealed: true } } };
    s = { ...s, pieces: pieces2 };
    s = act(engine, s, { type: 'move.start', units: ['g'] } as never).state;
    s = act(engine, s, { type: 'move.step', to: 'zK8' } as never).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    const v = engine.legalActions(s, 'ru').find((x) => x.type === 'defMotion')!['vehicle'] as string;
    engine.forceDice(6);
    const t = act(engine, s, { type: 'defMotion', vehicle: v } as never);
    expect(t.state.pieces['b']!.tags['concealed']).toBe(true);
    const all = t.events.filter((e) => e.type === 'sk3.vehicle.motionAttempt').map((e) => e.payload as Record<string, unknown>);
    expect(all.map((p) => p['vehicle'])).toEqual(expect.arrayContaining(['a', 'b', 'c']));
    const seen = engine.redactTransition('ge', (x) => redactState(engine, x, 'ge'), s, t.events as LoggedEvent[]).filter((e) => e.type === 'sk3.vehicle.motionAttempt').map((e) => e.payload as Record<string, unknown>);
    expect(seen.map((p) => p['vehicle']).sort()).toEqual(['a', 'c']);
    for (const p of seen) expect(p['group']).toEqual(['a', 'c']);
    expect(JSON.stringify(seen)).not.toMatch(/"b"/);
  });
});
