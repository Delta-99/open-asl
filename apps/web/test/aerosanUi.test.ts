import { describe, expect, it } from 'vitest';
import type { Action, GameState } from '@asl/engine';
import type { CounterDef, VehicleDef } from '@asl/rules';
import { aslCoreModules } from '../../../packages/rules/src/asl';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../../packages/rules/src/sk3';
import { vehicleMgDefs } from '../../../packages/rules/src';
import { RU_VS_GE, act, makeEngine, testMap } from '../../../packages/rules/test/fixtures';
import { moveState } from '@asl/rules';
import { aerosanFourMpEntry, announceTurnEntry } from '../src/game/aerosanUi';

/* The Aerosan's "Turn on entering…" wheel entry (ASLRB D17.25), on snow. */
const NKL = {
  id: 'ru.testNkl', nationality: 'ru', name: 'NKL-26', kind: 'vehicle', tracked: false, movementType: 'aerosan', mp: 30, groundPressure: 'low', openTopped: true,
  af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'small', riders: 'aerosan',
  mg: { aamg: 4 }, maMg: { mg: 'aamg', rof: 1 }, ceDrm: 2, crewMorale: 8, cvp: 0,
} as unknown as VehicleDef;
describe('Turn on entering (D17.25)', () => {
  const { engine, state } = makeEngine({
    scenario: { ...RU_VS_GE, weather: { ground: 'snow', wind: { from: 'W', force: 'calm' } } } as never,
    extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
    counters: Object.fromEntries([NKL, ...vehicleMgDefs(NKL)].map((d) => [d.id, d as CounterDef])),
    startPhase: 'MPh',
    pieces: [
      { id: 'a', def: 'ru.testNkl', side: 'ru', hex: 'yM5', tags: { vca: 1 } },
      { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'yM8', tags: { vca: 1, ca: 1 } },
    ],
  });
  const checkIn = (s: GameState) => (a: { type: string; vca: number | null }) => {
    const d = engine.currentDecision(s)!;
    return engine.validate(s, { ...a, side: d.owner, decisionId: d.id } as unknown as Action);
  };
  it('greyed before the Start with the reason; offered once moving; the ring maps the present VCA to a withdrawal once announced', () => {
    const env = engine.env(state);
    expect(announceTurnEntry(env, state.pieces['t']!, checkIn(state))).toBeNull();
    const before = announceTurnEntry(env, state.pieces['a']!, checkIn(state))!;
    expect(before.disabled).toBe(true);
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'a' }).state;
    const e = announceTurnEntry(engine.env(s), s.pieces['a']!, checkIn(s))!;
    expect(e.disabled).toBe(false);
    expect(e.action(2)).toEqual({ type: 'asl.aerosan.announceTurn', vca: 2 });
    expect(e.action(1)).toBeNull();
    s = act(engine, s, { type: 'asl.aerosan.announceTurn', vca: 2 }).state;
    const again = announceTurnEntry(engine.env(s), s.pieces['a']!, checkIn(s))!;
    expect(again.announced).toBe(2);
    expect(again.action(1)).toEqual({ type: 'asl.aerosan.announceTurn', vca: null });
  });
});

describe('Enter spending 4 MP to avoid the Wreck Check (D17.22)', () => {
  const map = testMap();
  const AT = 'yM5';
  const [, NE, SE] = map.neighbors(AT) as string[];
  const { engine, state } = makeEngine({
    scenario: { ...RU_VS_GE, weather: { ground: 'snow', wind: { from: 'W', force: 'calm' } } } as never,
    extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
    counters: Object.fromEntries([NKL, ...vehicleMgDefs(NKL)].map((d) => [d.id, d as CounterDef])),
    startPhase: 'MPh',
    terrain: Object.fromEntries([[AT, { terrain: 'open', features: ['road'] }], [NE!, { terrain: 'woods', features: ['woods-road'] }], [SE!, { terrain: 'open' }]]) as never,
    roadHexsides: [[AT, NE!]],
    pieces: [{ id: 'a', def: 'ru.testNkl', side: 'ru', hex: AT, tags: { vca: 1 } }],
  });
  const s = act(engine, state, { type: 'vmove.start', vehicle: 'a' }).state;
  const env = engine.env(s);
  const check = (a: { type: 'move.step'; to: string; declared: number }) => {
    const d = engine.currentDecision(s)!;
    return engine.validate(s, { ...a, side: d.owner, decisionId: d.id } as unknown as Action);
  };
  it('offered for the Woods-Road entered along the road (2 MP and a Wreck Check), declaring 4 MP; not for Open Ground', () => {
    const e = aerosanFourMpEntry(env, moveState(env)!, NE!, (h) => h, check)!;
    expect(e.label).toMatch(/spending 4 MP: no Wreck Check/);
    expect(e.disabled).toBeNull();
    expect(e.hint).toMatch(/for 2 MP calls for a Wreck Check.*D17\.22/);
    expect(e.action).toEqual({ type: 'move.step', to: NE!, declared: 4 });
    expect(aerosanFourMpEntry(env, moveState(env)!, SE!, (h) => h, check)).toBeNull();
  });
});
