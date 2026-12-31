import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, type CounterDef, type ScenarioDef } from '@asl/rules';
import { COUNTERS } from '@asl/content';
import { act, makeEngine, playTo, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { cargoNote, lvtCargoEntries } from '../src/game/lvtCargo';

/*
 * The LVT4's Gun and vehicle Passengers as the player is offered them (U.S. Vehicle Note 51), with the real counters: a CE
 * LVT4 in uQ5, a 57L AT held limbered by its 2-2-7 crew and a Jeep in its Location facing its VCA.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCENARIO = { date: 'March 1945', firstSide: 'am', sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }], forces: [] };
const counters: Record<string, CounterDef> = Object.fromEntries(['am.LVT4', 'am.Jeep', 'am.AT57L', 'am.227c', 'am.M5A1'].map((id) => [id, COUNTERS[id]!]));
const PIECES: PieceSpec[] = [
  { id: 'lvt', def: 'am.LVT4', side: 'am', hex: 'uQ5', tags: { vca: 1, ce: true } },
  { id: 'c', def: 'am.227c', side: 'am', hex: 'uQ5' },
  { id: 'g', def: 'am.AT57L', side: 'am', heldBy: 'c', tags: { ca: 1 } },
  { id: 'j', def: 'am.Jeep', side: 'am', hex: 'uQ5', tags: { vca: 1 } },
  { id: 'r', def: 'ge.467', side: 'ge', hex: 'uGG10' },
];
const bed = () => makeEngine({ board: 'u', scenario: SCENARIO as unknown as Partial<ScenarioDef>, modules: ASL, counters, startPhase: 'MPh', terrain: { uQ5: { terrain: 'open' } }, pieces: PIECES });
const checker = (engine: Engine, s: GameState) => (a: unknown) => engine.validate(s, { ...(a as object), side: 'am', decisionId: engine.currentDecision(s)!.id } as never);
const defPass = (engine: Engine, s: GameState) => {
  let t = s;
  for (let i = 0; i < 8 && engine.currentDecision(t)?.owner === 'ge'; i++) t = act(engine, t, { type: 'defPass' }).state;
  return t;
};

describe('The LVT4\'s Gun and vehicle Passengers on the wheel (U.S. Vehicle Note 51)', () => {
  it('the LVT taken up offers to load the 57L, alone or with its crew; the entry sent loads it and the stack card names it', () => {
    const { engine, state } = bed();
    let s = defPass(engine, act(engine, state, { type: 'vmove.begin', vehicle: 'lvt' }).state);
    const es = lvtCargoEntries(engine.env(s), s.pieces['lvt']!, true, checker(engine, s));
    expect(es.map((e) => [e.label, !!e.disabled])).toEqual([
      ['Load 57L AT Gun aboard', false],
      ['Load 57L AT Gun aboard with 2-2-7 crew', false],
    ]);
    s = defPass(engine, act(engine, s, es[1]!.action as never).state);
    expect(s.pieces['g']!.loc).toEqual({ kind: 'aboard', by: 'lvt' });
    expect(cargoNote(engine.env(s), s.pieces['lvt']!)).toMatch(/^Carrying: .*57L/);
  });

  it('the Jeep taken up offers to drive aboard; aboard, the idle LVT offers to drive it off, to its VCA or its rear', () => {
    const { engine, state } = bed();
    let s = defPass(engine, act(engine, state, { type: 'vmove.begin', vehicle: 'j' }).state);
    const [on] = lvtCargoEntries(engine.env(s), s.pieces['j']!, true, checker(engine, s));
    expect(on).toMatchObject({ label: 'Drive aboard LVT4', action: { type: 'lvt.driveOn', lvt: 'lvt' } });
    s = defPass(engine, act(engine, s, on!.action as never).state);
    if (engine.legalActions(s, 'am').some((a) => a.type === 'vmove.end')) s = defPass(engine, act(engine, s, { type: 'vmove.end' }).state);
    const off = lvtCargoEntries(engine.env(s), s.pieces['lvt']!, false, checker(engine, s));
    expect(off.map((e) => [e.label, e.disabled])).toEqual([['Drive Jeep off', true]]);
    expect(off[0]!.hint).toMatch(/has moved this MPh/);
    s = playTo(engine, s, 'am', 'MPh');
    const next = lvtCargoEntries(engine.env(s), s.pieces['lvt']!, false, checker(engine, s));
    expect(next.map((e) => [e.label, !!e.disabled])).toEqual([
      ['Drive Jeep off', false],
      ['Drive Jeep off to the rear', false],
    ]);
  });

  it('a vehicle of more than 4 tons taken up beside it sees "Drive aboard" greyed with the engine\'s reason', () => {
    const { engine, state } = makeEngine({ board: 'u', scenario: SCENARIO as unknown as Partial<ScenarioDef>, modules: ASL, counters, startPhase: 'MPh', terrain: { uQ5: { terrain: 'open' } }, pieces: [...PIECES, { id: 'm5', def: 'am.M5A1', side: 'am', hex: 'uQ5', tags: { vca: 1 } }] });
    const s = defPass(engine, act(engine, state, { type: 'vmove.begin', vehicle: 'm5' }).state);
    const es = lvtCargoEntries(engine.env(s), s.pieces['m5']!, true, checker(engine, s));
    expect(es.map((e) => [e.label, !!e.disabled])).toEqual([['Drive aboard LVT4', true]]);
    expect(es[0]!.hint).toMatch(/only a vehicle of ≤ 4 tons \(U\.S\. Vehicle Note 51\)/);
  });

  it('with a Jeep and the 57L both aboard, the idle LVT offers to hook the Gun to the Jeep aboard; then to unhook it, greyed while TI', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: SCENARIO as unknown as Partial<ScenarioDef>,
      modules: ASL,
      counters,
      startPhase: 'MPh',
      terrain: { uQ5: { terrain: 'open' } },
      pieces: [
        { id: 'lvt', def: 'am.LVT4', side: 'am', hex: 'uQ5', tags: { vca: 1, ce: true } },
        { id: 'j', def: 'am.Jeep', side: 'am', aboard: 'lvt', tags: { vca: 1, lvtCargo: 'lvt' } },
        { id: 'g', def: 'am.AT57L', side: 'am', aboard: 'lvt', tags: { lvtCargo: 'lvt', ca: 1, limbered: true } },
        { id: 'c', def: 'am.227c', side: 'am', aboard: 'j' },
        { id: 'r', def: 'ge.467', side: 'ge', hex: 'uGG10' },
      ],
    });
    const es = lvtCargoEntries(engine.env(state), state.pieces['lvt']!, false, checker(engine, state));
    const hook = es.find((e) => e.label === 'Hook 57L AT Gun to Jeep aboard');
    expect(hook).toMatchObject({ action: { type: 'lvt.hookAboard', vehicle: 'j', gun: 'g' } });
    expect(hook!.disabled).toBeFalsy();
    const s = act(engine, state, hook!.action as never).state;
    const after = lvtCargoEntries(engine.env(s), s.pieces['lvt']!, false, checker(engine, s));
    const unhook = after.find((e) => e.label === 'Unhook 57L AT Gun from Jeep aboard');
    expect(unhook).toMatchObject({ disabled: true });
    expect(unhook!.hint).toMatch(/moved this MPh/);
  });
});
