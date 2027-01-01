import { describe, expect, it } from 'vitest';
import { CROSS_BOG_EVENT, CROSS_EVENT } from '@asl/rules';
import { RU_VS_GE, makeEngine } from '../../../packages/rules/test/fixtures';
import { describeEvents } from '../src/game/describe';

describe('game log: a vehicle leaving a gully or stream (ASLRB B19.4, B20.46)', () => {
  it('names the bank of the Depression for the uphill MP and the Bog Check, not a wall', () => {
    const { engine, state } = makeEngine({ scenario: RU_VS_GE, pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ru', hex: 'yK5' }] });
    const lines = describeEvents(engine.env(state), [
      { seq: 1, type: CROSS_EVENT, payload: { vehicle: 'v', from: 'yK5', to: 'yK4', kind: 'depression', mp: 4 } },
      { seq: 2, type: CROSS_BOG_EVENT, payload: { vehicle: 'v', from: 'yK5', kind: 'depression', dr: [6, 6], drm: 1, bogged: true, explain: [] } },
      { seq: 3, type: CROSS_BOG_EVENT, payload: { vehicle: 'v', from: 'yK5', kind: 'depression', dr: [1, 2], drm: 0, bogged: false, explain: [] } },
    ] as never);
    expect(lines[0]!.text).toMatch(/crosses the bank of the Depression from .*K5 toward .*K4: 4 MP/);
    expect(lines[1]!.text).toMatch(/Bog Check leaving the Depression: DR .* → bogged in .*K5 \(ASLRB B19.4, B20.46\)/);
    expect(lines[2]!.text).toMatch(/Bog Check leaving the Depression: DR .* → passes/);
    expect(lines.map((l) => l.text).join(' ')).not.toMatch(/wall|B9.4/);
  });
});
