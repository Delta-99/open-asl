import { describe, expect, it } from 'vitest';
import { aslCoreModules } from '../../../packages/rules/src/asl';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../../packages/rules/src/sk3';
import { RU_VS_GE, makeEngine } from '../../../packages/rules/test/fixtures';
import { describeEvents } from '../src/game/describe';

/* The motorcycle log lines (ASLRB D15.4, D15.44, D15.52, D15.53): a push, a counter resized, a counter placed. */
describe('Motorcycle log', () => {
  const { engine, state } = makeEngine({
    scenario: RU_VS_GE,
    extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
    startPhase: 'MPh',
    pieces: [{ id: 't', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }],
  });
  const env = engine.env(state);
  const lines = (type: string, payload: Record<string, unknown>) => describeEvents(env, [{ seq: 1, type, payload }] as never).map((l) => l.text);

  it('a push moved, stopped, or not moved, with the DR against the M#', () => {
    expect(lines('asl.cycles.push', { cycle: 't', to: 'yN4', dr: 6, drm: -1, m: 10, outcome: 'moved', explain: [] })[0]).toMatch(/pushed into .*N4.*vs M10 — moved on/);
    expect(lines('asl.cycles.push', { cycle: 't', to: 'yN4', dr: 11, drm: 1, m: 10, outcome: 'failed', explain: [] })[0]).toMatch(/did not move/);
  });

  it('a counter resized, and the counters placed for Riders or left unmounted', () => {
    const out = lines('asl.cycles.resized', { cycle: 't', from: 3, to: 1, created: [{ id: 't', size: 2, riders: [] }] });
    expect(out[0]).toMatch(/now a single machine counter \(ASLRB D15\.44, D15\.52\)/);
    expect(out[1]).toMatch(/left unmounted \(ASLRB D15\.53\)/);
  });

  it('the counter swap of a resize adds no "X becomes Cycle" line of its own: the resized line says it', () => {
    const out = describeEvents(env, [
      { seq: 1, type: 'piece.replaced', payload: { id: 't', defId: 'x.cycle3', from: 'x.cycle1', reason: 'cycle' } },
      { seq: 2, type: 'asl.cycles.resized', payload: { cycle: 't', from: 1, to: 3 } },
    ] as never).map((l) => l.text);
    expect(out).toHaveLength(1);
    expect(out[0]).not.toMatch(/becomes/);
  });
});
