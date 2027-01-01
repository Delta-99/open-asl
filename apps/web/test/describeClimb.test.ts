import { describe, expect, it } from 'vitest';
import { CLIMB_DR_EVENT, CLIMB_EVENT } from '@asl/rules';
import { RU_VS_GE, makeEngine } from '../../../packages/rules/test/fixtures';
import { describeEvents } from '../src/game/describe';

describe('game log: Climbing a cliff (ASLRB B11.41, B11.43)', () => {
  it('names the stack starting its Climb, and each Falling DR with its result', () => {
    const { engine, state } = makeEngine({ scenario: RU_VS_GE, pieces: [{ id: 'a', def: 'ru.458', side: 'ru', hex: 'yK5' }] });
    const lines = describeEvents(engine.env(state), [
      { seq: 1, type: CLIMB_EVENT, payload: { units: ['a'], loc: 'yK5:climb40_0', dir: 'up' } },
      { seq: 2, type: CLIMB_DR_EVENT, payload: { unit: 'a', dr: [3, 4], drm: 0, final: 7, from: 'yK5:climb40_0', to: 'yK5:climb40_1', result: 'moved' } },
      { seq: 3, type: CLIMB_DR_EVENT, payload: { unit: 'a', dr: [5, 5], drm: 1, final: 11, from: 'yK5:climb40_1', to: null, result: 'stuck' } },
      { seq: 4, type: CLIMB_DR_EVENT, payload: { unit: 'a', dr: [6, 6], drm: 0, final: 12, from: 'yK5:climb40_1', to: null, result: 'fell' } },
    ] as never);
    const text = lines.map((l) => l.text);
    expect(text[0]).toMatch(/start Climbing up the cliff from .*K5 \(Level 0 Climb counter/);
    expect(text[1]).toMatch(/Falling DR 3\+4 = 7: Climbs to Level 1 \(ASLRB B11.41\)/);
    expect(text[2]).toMatch(/Falling DR 5\+5\+1 = 11: no progress/);
    expect(text[3]).toMatch(/Falling DR 6\+6 = 12: falls and is eliminated/);
  });
});
