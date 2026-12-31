import { describe, expect, it } from 'vitest';
import { aslCoreModules } from '../../../packages/rules/src/asl';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../../packages/rules/src/sk3';
import { COUNTERS, RU_VS_GE, act, makeEngine } from '../../../packages/rules/test/fixtures';
import type { CounterDef } from '@asl/rules';
import type { Action, GameState } from '@asl/engine';
import { turretEntryRefusal } from '../src/game/wreckUi';
import { describeEvents } from '../src/game/describe';

/*
 * The Bog Removal line (SK4 7.6; ASLRB D8.3, D3.44): the dice as rolled (their product is the start MP), then the colored dr
 * after its modifiers, each modifier in the notes; and the line of an AFV assisting it.
 */
describe('Bog Removal log', () => {
  const { engine, state } = makeEngine({
    scenario: RU_VS_GE,
    extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
    startPhase: 'MPh',
    pieces: [
      { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } },
      { id: 'k', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0, ce: true } },
    ],
  });
  const env = engine.env(state);

  it('shows the colored die rolled, not the modified dr, and the assist and Armor Leader drm in the notes', () => {
    const [line] = describeEvents(env, [
      { seq: 1, type: 'sk3.vehicle.unbog', payload: { vehicle: 't', colored: 3, white: 6, result: 'freed', mp: 17, drm: -2, die: 5, explain: [{ id: 'asl.bogAssist.drm', label: '-1 assisting AFV (D8.3)' }, { id: 'asl.al.bog', label: '-1 Armor Leader (D3.44)' }] } },
    ] as never);
    expect(line!.text).toBe('Russian T-34 M43 B Bog removal: colored 5 × white 6, -2 = 3 → freed (17 MP to start)');
    expect(line!.detail).toBe('-1 assisting AFV (D8.3), -1 Armor Leader (D3.44)');
  });

  it('an unmodified attempt reads as before; a Mired one shows its +1', () => {
    const [plain] = describeEvents(env, [{ seq: 1, type: 'sk3.vehicle.unbog', payload: { vehicle: 't', colored: 5, white: 2, result: 'mired', mp: 0, die: 5 } }] as never);
    expect(plain!.text).toBe('Russian T-34 M43 B Bog removal: colored 5 × white 2 → Mired');
    expect(plain!.detail).toBeUndefined();
    const [mired] = describeEvents(env, [{ seq: 1, type: 'sk3.vehicle.unbog', payload: { vehicle: 't', colored: 6, white: 2, result: 'immobilized', mp: 0, die: 5, explain: [{ id: 'sk3.bog.mired', label: '+1 Mired' }] } }] as never);
    expect(mired!.text).toBe('Russian T-34 M43 B Bog removal: colored 5 × white 2, +1 = 6 → Immobilized');
    expect(mired!.detail).toBe('+1 Mired');
  });

  it('the assisting AFV has its own line; the record\'s other updates have none (D8.3)', () => {
    const lines = describeEvents(env, [
      { seq: 1, type: 'asl.bog.assist', payload: { assistant: 'k', target: 't', mp: 14 } },
      { seq: 2, type: 'asl.bog.assist', payload: { target: 't', stop: true } },
      { seq: 3, type: 'asl.bog.assist', payload: { clear: true } },
    ] as never).map((l) => l.text);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^Russian T-34 M43 A spends all its 14 MP in Delay to help Russian T-34 M43 B unbog: -1 to its colored dr/);
  });

  it('after assisting, "Point turret toward…" is greyed with the engine\'s D8.3 reason', () => {
    const heavy = { ...COUNTERS['ru.T34M43']!, weight: 30.5 } as CounterDef;
    const g = makeEngine({
      scenario: RU_VS_GE,
      extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
      counters: { 'ru.T34M43': heavy },
      startPhase: 'MPh',
      terrain: { yM4: { terrain: 'woods' } },
      pieces: [
        { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'yM4', tags: { vca: 0, ca: 0, bog: 'bogged' } },
        { id: 'k', def: 'ru.T34M43', side: 'ru', hex: 'yM4', tags: { vca: 0, ca: 0, ce: true } },
      ],
    });
    const check = (s: GameState) => (a: Omit<Action, 'side' | 'decisionId'>) => {
      const d = g.engine.currentDecision(s)!;
      return g.engine.validate(s, { ...a, side: d.owner, decisionId: d.id } as Action);
    };
    const begun = act(g.engine, g.state, { type: 'vmove.begin', vehicle: 'k' }).state;
    // Before: the turret turns as MP are spent (D3.12), not the assist's bar.
    expect(turretEntryRefusal(check(begun), 0)).not.toMatch(/D8\.3/);
    const helped = act(g.engine, begun, { type: 'vmove.assistUnbog', target: 't' }).state;
    expect(turretEntryRefusal(check(helped), 0)).toMatch(/may not change CA this MPh \(ASLRB D8\.3\)/);
  });
});
