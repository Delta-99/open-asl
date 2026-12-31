import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { aslCoreModules } from '../../../packages/rules/src/asl';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../../packages/rules/src/sk3';
import { COUNTERS, RU_VS_GE, act, makeEngine } from '../../../packages/rules/test/fixtures';
import type { CounterDef } from '../../../packages/rules/src';
import { unhookAbandonedEntries, vttTargetLabel, wreckMoveEntries, wreckTargetAt } from '../src/game/wreckUi';
import { aimsAt } from '../src/game/fireSelection';
import { vehicleTargets } from '../src/game/overstacking';
import { describeEvents } from '../src/game/describe';

/*
 * Full ASL wrecks and Bog as the wheel offers them (ASLRB D8.3, D8.32, D10.1, D10.42): the moving AFV's Push and Help
 * entries, enabled or greyed with the engine's reason; a crew's Unhook from an Abandoned vehicle with its CA ring; a wreck
 * as a Vehicle Target Type target, named as a wreck.
 */

const FULL = [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const COUNTERS_X: Record<string, CounterDef> = {
  'ru.T34M43': { ...COUNTERS['ru.T34M43']!, weight: 30.5 } as CounterDef,
  'ge.pzivf2': { ...COUNTERS['ge.pzivf2']!, weight: 23.5 } as CounterDef,
  'ru.T60': { ...COUNTERS['ru.T34M43']!, id: 'ru.T60', name: 'T-60', weight: 6 } as CounterDef,
};
const check = (engine: Engine, s: GameState) => (a: Omit<Action, 'side' | 'decisionId'>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { ...a, side: d.owner, decisionId: d.id } as Action);
};

describe('wrecks and Bog on the wheel', () => {
  it('the moving T-34 is offered Push for the wreck and Help for the bogged T-34; a light tank gets Push greyed with the weight reason', () => {
    const { engine, state } = makeEngine({
      scenario: RU_VS_GE,
      extra: FULL,
      counters: COUNTERS_X,
      startPhase: 'MPh',
      pieces: [
        { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0, ce: true } },
        { id: 'b', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0, bog: 'bogged' } },
        { id: 'w', def: 'ge.pzivf2', side: 'ge', hex: 'yM5', tags: { vca: 0, ca: 0, wreck: true } },
        { id: 't60', def: 'ru.T60', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } },
      ],
    });
    const s = act(engine, state, { type: 'vmove.begin', vehicle: 't34' }).state;
    const entries = wreckMoveEntries(engine.env(s), s.pieces['t34']!, check(engine, s));
    expect(entries.map((e) => [e.label, !!e.disabled])).toEqual([
      ['Push the PzKw IVF2 wreck aside', false],
      ['Help T-34 M43 A unbog', false],
    ]);
    expect(entries[0]!.hint).toMatch(/Spend 8 MP.*ASLRB D10\.42/);
    expect(entries[0]!.action).toEqual({ type: 'vmove.pushWreck', wreck: 'w' });
    expect(entries[1]!.action).toEqual({ type: 'vmove.assistUnbog', target: 'b' });
    const light = act(engine, state, { type: 'vmove.begin', vehicle: 't60' }).state;
    const greyed = wreckMoveEntries(engine.env(light), light.pieces['t60']!, check(engine, light));
    expect(greyed[0]).toMatchObject({ disabled: true });
    expect(greyed[0]!.hint).toMatch(/under 90%/);
    // Not CE: Help greyed with the reason.
    expect(greyed[1]).toMatchObject({ disabled: true });
    expect(greyed[1]!.hint).toMatch(/CE/);
  });

  it('a crew beside an Abandoned towing vehicle gets Unhook with a CA ring', () => {
    const { engine, state } = makeEngine({
      scenario: { ...RU_VS_GE, firstSide: 'ge' },
      extra: FULL,
      startPhase: 'MPh',
      pieces: [
        { id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'yM5', tags: { vca: 0, abandoned: true } },
        { id: 'gun', def: 'ge.AT75L', side: 'ge', aboard: 'ht', tags: { ca: 0, limbered: true, inTow: true } },
        { id: 'crew', def: 'ge.228c', side: 'ge', hex: 'yM5' },
      ],
    });
    const env = engine.env(state);
    const [e] = unhookAbandonedEntries(env, [state.pieces['crew']!], [state.pieces['ht']!], check(engine, state));
    expect(e).toBeDefined();
    expect(e!.disabled).toBeFalsy();
    expect(e!.label).toMatch(/^Unhook .* from the Abandoned SPW 251\/1$/);
    expect(e!.ring!.action(0)).toEqual({ type: 'tow.unhookAbandoned', vehicle: 'ht', crew: 'crew' });
    expect(e!.ring!.action(2)).toEqual({ type: 'tow.unhookAbandoned', vehicle: 'ht', crew: 'crew', ca: 2 });
  });

  it('five SMC beside an Abandoned towing truck get one Unhook entry for the five (C10.111); four get it greyed with the reason', () => {
    const bed = (n: number) =>
      makeEngine({
        scenario: { ...RU_VS_GE, firstSide: 'ge' },
        extra: FULL,
        startPhase: 'MPh',
        pieces: [
          { id: 'tr', def: 'ge.opel', side: 'ge', hex: 'yM5', tags: { vca: 0, abandoned: true } },
          { id: 'gun', def: 'ge.AT75L', side: 'ge', aboard: 'tr', tags: { ca: 0, limbered: true, inTow: true } },
          ...['l1', 'l2', 'l3', 'l4', 'l5'].slice(0, n).map((id) => ({ id, def: 'ge.L80', side: 'ge', hex: 'yM5' })),
        ],
      });
    const five = bed(5);
    const smcs = ['l1', 'l2', 'l3', 'l4', 'l5'].map((id) => five.state.pieces[id]!);
    const entries = unhookAbandonedEntries(five.engine.env(five.state), smcs, [five.state.pieces['tr']!], check(five.engine, five.state));
    expect(entries).toHaveLength(1);
    expect(entries[0]!.disabled).toBeFalsy();
    expect(entries[0]!.label).toMatch(/^Five SMC: unhook .* from the Abandoned Opel 6700$/);
    expect(entries[0]!.ring!.action(0)).toEqual({ type: 'tow.unhookAbandoned', vehicle: 'tr', crew: 'l1', smc: ['l2', 'l3', 'l4', 'l5'] });
    const four = bed(4);
    const greyed = unhookAbandonedEntries(four.engine.env(four.state), ['l1', 'l2', 'l3', 'l4'].map((id) => four.state.pieces[id]!), [four.state.pieces['tr']!], check(four.engine, four.state));
    expect(greyed).toHaveLength(1);
    expect(greyed[0]).toMatchObject({ disabled: true });
    expect(greyed[0]!.hint).toMatch(/five SMC/);
  });

  it('a lone wreck is a Vehicle Target Type target; with a live tank beside it the wheel names it as a wreck', () => {
    const { engine, state } = makeEngine({
      scenario: { ...RU_VS_GE, firstSide: 'ge' },
      extra: FULL,
      startPhase: 'PFPh',
      pieces: [
        { id: 'w', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0, wreck: true } },
        { id: 'c', def: 'ge.228c', side: 'ge', hex: 'yM9' },
        { id: 'gun', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 0 } },
      ],
    });
    const env = engine.env(state);
    expect(wreckTargetAt(env, 'yM5', 'ge')).toBe(true);
    expect(aimsAt(env, 'yM5', 'ge', { targetType: 'VTT' })).toBe(true);
    expect(aimsAt(env, 'yM5', 'ge', { targetType: 'ITT' })).toBe(false);
    expect(vttTargetLabel(env, 'w', 'T-34 M43')).toMatch(/^T-34 M43 wreck \(only a burn has an effect, ASLRB D10\.1\)$/);
    const two = makeEngine({
      scenario: { ...RU_VS_GE, firstSide: 'ge' },
      extra: FULL,
      startPhase: 'PFPh',
      pieces: [
        { id: 'w', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0, wreck: true } },
        { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } },
      ],
    });
    expect(vehicleTargets(two.engine.env(two.state), 'yM5', 'ge').map((v) => v.label)).toEqual(['T-34 M43 A', 'T-34 M43 B wreck (only a burn has an effect, ASLRB D10.1)']);
  });
});

describe('a hit on a wreck in the log (ASLRB D10.1)', () => {
  it('says the To Kill DR against the wreck and that only a burn has an effect', () => {
    const { engine, state } = makeEngine({
      scenario: { ...RU_VS_GE, firstSide: 'ge' },
      extra: FULL,
      startPhase: 'PFPh',
      pieces: [{ id: 'w', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0, wreck: true } }],
    });
    const env = engine.env(state);
    const base = { weapon: 'x', wreck: 'w', location: 'hull', facing: 'front', af: 11, finalTk: 9 };
    const [miss] = describeEvents(env, [{ seq: 1, type: 'asl.wreck.attacked', payload: { ...base, dr: [3, 3], burning: false } }] as never);
    expect(miss!.text).toMatch(/To Kill the Russian T-34 M43 wreck: hull front AF 11, Final TK 9, DR 3\+3=6 → no effect: a wreck only burns/);
    const [burn] = describeEvents(env, [{ seq: 1, type: 'asl.wreck.attacked', payload: { ...base, dr: [1, 2], burning: true } }] as never);
    expect(burn!.text).toMatch(/DR 2\+1=3 → burns$/);
    const [none] = describeEvents(env, [{ seq: 1, type: 'asl.wreck.attacked', payload: { ...base, finalTk: null, dr: null, burning: false } }] as never);
    expect(none!.text).toMatch(/no To Kill number, no effect/);
  });
});

describe('a wreck that begins play burning by SSR, in the log (ASLRB C7.6)', () => {
  it('says it begins play a burning wreck', () => {
    const { engine, state } = makeEngine({
      scenario: { ...RU_VS_GE, firstSide: 'ge' },
      extra: FULL,
      startPhase: 'PFPh',
      pieces: [{ id: 'w', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0, wreck: true, burning: true } }],
    });
    const [line] = describeEvents(engine.env(state), [{ seq: 1, type: 'asl.wreck.burning', payload: { vehicle: 'w', rule: 'ssr' } }] as never);
    expect(line!.text).toMatch(/Russian T-34 M43.* begins play a burning wreck \(SSR; C7\.6\)/);
  });
});
