import { describe, expect, it } from 'vitest';
import { aslCoreModules } from '../../../packages/rules/src/asl';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../../packages/rules/src/sk3';
import { RU_VS_GE, makeEngine } from '../../../packages/rules/test/fixtures';
import { describeEvents } from '../src/game/describe';

/* The Aerosan log lines (ASLRB D17.22, E3.75): its Wreck Check, Wire's automatic failure, a Drift crossed or not. */
describe('Aerosan log', () => {
  const { engine, state } = makeEngine({
    scenario: RU_VS_GE,
    extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
    startPhase: 'MPh',
    pieces: [{ id: 't', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }],
  });
  const env = engine.env(state);
  const line = (type: string, payload: Record<string, unknown>) => describeEvents(env, [{ seq: 1, type, payload }] as never)[0]!.text;

  it('the Wreck Check passed, failed, and failed by Wire', () => {
    expect(line('asl.aerosan.wreckCheck', { vehicle: 't', hex: 'yN4', dr: 3, immobilized: false })).toMatch(/Wreck Check entering .*N4.*dr 3, no harm \(D17\.22\)/);
    expect(line('asl.aerosan.wreckCheck', { vehicle: 't', hex: 'yN4', dr: 6, immobilized: true })).toMatch(/dr 6: Immobilized; its Riders Bail Out/);
    expect(line('asl.aerosan.wreckCheck', { vehicle: 't', hex: 'yN4', wire: true, immobilized: true })).toMatch(/Wire .*fails at once/);
  });

  it('a Drift crossed for the DR plus the COT, or not crossed for want of MP', () => {
    expect(line('asl.aerosan.drift', { vehicle: 't', hex: 'yN4', dr: [5, 2], mp: 8, crossed: true })).toMatch(/crosses the Drift .*DR 5\+2, 8 MP/);
    expect(line('asl.aerosan.drift', { vehicle: 't', hex: 'yN4', dr: [5, 2], mp: 8, crossed: false })).toMatch(/short of the 8 MP .*ends in Motion/);
  });
});
