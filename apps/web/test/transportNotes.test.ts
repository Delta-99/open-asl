import { describe, expect, it } from 'vitest';
import type { CounterDef } from '@asl/rules';
import { COUNTERS as BASE, RU_VS_GE, makeEngine } from '../../../packages/rules/test/fixtures';
import { describeEvents } from '../src/game/describe';
import { ridersNote } from '../src/game/ridersUi';

/*
 * Transports in the interface (ASLRB D6.2, D6.82): an AFV's stack card names its Riders; a Carrier squad's automatic Deploy
 * reads as automatic, with no NTC DR.
 */
describe('the stack card names an AFV\'s Riders (D6.2)', () => {
  it('"Riders: …" with them aboard, nothing without', () => {
    const counters = { 'ge.pzivf2': { ...BASE['ge.pzivf2']!, riders: 'class' } as CounterDef };
    const { engine, state } = makeEngine({ scenario: { ...RU_VS_GE, date: 'June 1943' }, counters, pieces: [{ id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'yK5', tags: { vca: 0 } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yK5' }] });
    const env = engine.env(state);
    expect(ridersNote(env, state.pieces['tk']!)).toBeNull();
    const s = { ...state, pieces: { ...state.pieces, g: { ...state.pieces['g']!, loc: { kind: 'aboard' as const, by: 'tk', as: 'rider' as const } } } };
    expect(ridersNote(engine.env(s), s.pieces['tk']!)).toBe('Riders: German 4¹-6-7');
  });
});

describe('the log of a Carrier squad\'s automatic Deploy (D6.82)', () => {
  it('reads as automatic, with no NTC, DR or Morale', () => {
    const { engine, state } = makeEngine({ scenario: RU_VS_GE, pieces: [{ id: 'g', def: 'ge.467', side: 'ge', hex: 'yK5' }] });
    const [line] = describeEvents(engine.env(state), [{ seq: 1, type: 'asl.deploy', payload: { unit: 'g', from: 'ge.467', to: 'ge.247', dr: [0, 0], drm: 0, morale: 7, passed: true, auto: true, halves: ['g', 'g2'] } }] as never);
    expect(line!.text).toMatch(/to mount their Carriers — automatic, no NTC \(ASLRB D6\.82\)/);
    expect(line!.text).not.toMatch(/NTC 0|vs 7|passed/);
    // A real NTC still reads as one.
    const [ntc] = describeEvents(engine.env(state), [{ seq: 1, type: 'asl.deploy', payload: { unit: 'g', from: 'ge.467', to: 'ge.247', dr: [2, 3], drm: 0, morale: 7, passed: true } }] as never);
    expect(ntc!.text).toMatch(/NTC .* vs 7 — passed/);
  });
});
