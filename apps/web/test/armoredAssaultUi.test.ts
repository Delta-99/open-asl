import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, type ScenarioDef } from '@asl/rules';
import { act, makeEngine, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { armoredAssaultEntries, armoredAssaultMfLine } from '../src/game/terrainAssaultUi';

/*
 * Armored Assault as the player is offered it (ASLRB D9.31, A25.212): board u, Open Ground; a Russian T-34 in uK5 with a 4-4-7
 * beneath it, a second T-34 alone in uK7, a German 4-6-7 far off.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCENARIO = { firstSide: 'ru', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };
const PIECES: PieceSpec[] = [
  { id: 'v', def: 'ru.T34M43', side: 'ru', hex: 'uK5', tags: { vca: 0, ca: 0 } },
  { id: 'q', def: 'ru.447', side: 'ru', hex: 'uK5' },
  { id: 'w', def: 'ru.T34M43', side: 'ru', hex: 'uK7', tags: { vca: 0, ca: 0 } },
  { id: 'g', def: 'ge.467', side: 'ge', hex: 'uY10' },
];
const bed = (ssr?: unknown[]) => makeEngine({ board: 'u', scenario: { ...SCENARIO, ...(ssr ? { ssr } : {}) } as unknown as Partial<ScenarioDef>, modules: ASL, startPhase: 'MPh', pieces: PIECES });
const checker = (engine: Engine, s: GameState) => (a: unknown) => engine.validate(s, { ...(a as object), side: 'ru', decisionId: engine.currentDecision(s)!.id } as never);

describe('Armored Assault on the wheel (D9.31)', () => {
  it('"Armored Assault with T-34" is open where Infantry is beneath, greyed with the reason where none is', () => {
    const { engine, state } = bed();
    const env = engine.env(state);
    const here = armoredAssaultEntries(env, 'ru', 'uK5', checker(engine, state));
    // The plain declaration, with Double Time, with Assault Movement (A4.5, A4.61).
    expect(here).toHaveLength(3);
    expect(here.map((x) => x.disabled)).toEqual([null, null, null]);
    expect(here.map((x) => [x.action['doubleTime'], x.action['assault']])).toEqual([[undefined, undefined], [true, undefined], [undefined, true]]);
    expect(here[1]!.label).toMatch(/\(Double Time\)$/);
    expect(here[2]!.label).toMatch(/\(Assault Movement\)$/);
    expect(here[2]!.hint).toMatch(/A4\.61/);
    expect(here[0]!.label).toMatch(/Armored Assault with/);
    expect(here[0]!.hint).toMatch(/D9\.31/);
    const alone = armoredAssaultEntries(env, 'ru', 'uK7', checker(engine, state));
    for (const x of alone) expect(x.disabled).toMatch(/No unmoved Good Order Infantry/);
    // Not the other side's, nor outside the MPh.
    expect(armoredAssaultEntries(env, 'ge', 'uK5', checker(engine, state))).toEqual([]);
  });

  it('with Assault Movement the T-34 is one hex from home: the "Double Time now" entry is greyed with A4.61', () => {
    const { engine, state } = bed();
    const e = armoredAssaultEntries(engine.env(state), 'ru', 'uK5', checker(engine, state))[2]!;
    let s = act(engine, state, e.action as never).state;
    while (engine.currentDecision(s)?.owner === 'ge') s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.step', to: 'uK4' }).state;
    while (engine.currentDecision(s)?.owner === 'ge') s = act(engine, s, { type: 'defPass' }).state;
    const under = armoredAssaultEntries(engine.env(s), 'ru', 'uK4', checker(engine, s));
    expect(under[3]!.disabled).toMatch(/A4\.61/);
  });

  it('is greyed with A25.212 under Early War Doctrine', () => {
    const { engine, state } = bed([{ module: 'early-war-doctrine', params: { side: 'ru' } }]);
    const e = armoredAssaultEntries(engine.env(state), 'ru', 'uK5', checker(engine, state));
    expect(e[0]!.disabled).toMatch(/A25\.212/);
  });

  it('once under way, the Infantry may stop, go on alone after the AFV or before it (D14.331); the entry sent moves them both', () => {
    const { engine, state } = bed();
    const [e] = armoredAssaultEntries(engine.env(state), 'ru', 'uK5', checker(engine, state));
    engine.forceDice(3, 3);
    let s = act(engine, state, e!.action as never).state;
    s = act(engine, s, { type: 'move.step', to: 'uK4' }).state;
    while (engine.currentDecision(s)?.owner === 'ge') s = act(engine, s, { type: 'defPass' }).state;
    expect(s.pieces['q']!.loc).toMatchObject({ hex: 'uK4' });
    const under = armoredAssaultEntries(engine.env(s), 'ru', 'uK4', checker(engine, s));
    expect(under.map((x) => x.action['wait'])).toEqual([false, true, true, undefined]);
    expect(under[2]!.action['postpone']).toBe('vehicles');
    expect(under[2]!.hint).toMatch(/D14\.331/);
    expect(under.every((x) => x.disabled === null)).toBe(true);
    // "Double Time now" (A4.5 EXC, the D9.31 EX): sent, the Infantry are CX and the entry is greyed with the reason.
    expect(under[3]!.action).toMatchObject({ type: 'move.doubleTime', units: ['q'] });
    expect(under[3]!.label).toMatch(/Double Time now/);
    const dt = act(engine, s, under[3]!.action as never).state;
    expect(dt.pieces['q']!.tags['cx']).toBe(true);
    const again = armoredAssaultEntries(engine.env(dt), 'ru', 'uK4', checker(engine, dt));
    expect(again[3]!.disabled).toMatch(/Double Timing|CX/);
    // The move panel gives the Infantry's MF left of their cap (Open Ground: 1 MF spent of 4).
    expect(armoredAssaultMfLine(engine.env(s))).toMatch(/^4-4-7: 3 of 4 MF \(the AFV goes no farther than they could\)$/);
  });
});
