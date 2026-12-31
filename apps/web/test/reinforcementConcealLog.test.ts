import { describe, expect, it } from 'vitest';
import { statics } from '@asl/rules';
import { aslCoreModules } from '../../../packages/rules/src/asl';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../../packages/rules/src/sk3';
import { RU_VS_GE, makeEngine } from '../../../packages/rules/test/fixtures';
import { describeEvents } from '../src/game/describe';

/*
 * Reinforcements that set up concealed as they arrive (ASLRB A12.12) get a "?" line of their own in the log, not folded
 * under the line before it (a Wind Change, say); and one waiting at an offboard entry hex reads "offboard", not the hex's
 * internal id.
 */
const bed = () =>
  makeEngine({
    scenario: { ...RU_VS_GE, firstSide: 'ge' },
    extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
    startPhase: 'RPh',
    pieces: [
      { id: 'sq', def: 'ge.467', side: 'ge', hex: 'yM6' },
      { id: 'far', def: 'ru.447', side: 'ru', hex: 'yA1' },
    ],
  });

describe('the reinforcement "?" log line', () => {
  it('is its own entry, and an offboard hex reads "offboard"', () => {
    const { engine, state } = bed();
    const env = engine.env(state);
    const off = [...['N', 'S', 'E', 'W'].flatMap((e) => statics(env).map.offboard(e))][0]!;
    expect(off, 'an offboard hex').toBeTruthy();
    const lines = describeEvents(env, [
      { seq: 1, type: 'sk4.concealment.gained', payload: { units: ['sq'], hex: off.id, side: 'ge', reason: 'reinforcement' } },
      { seq: 2, type: 'sk4.concealment.gained', payload: { units: ['sq'], hex: 'yM6', side: 'ge', reason: 'reinforcement' } },
    ] as never, 'ge');
    const q = lines.filter((l) => l.text.includes('?'));
    expect(q.map((l) => l.text)).toEqual([expect.stringMatching(/^\? German 4\S*-6-7 concealed offboard: /), expect.stringMatching(/^\? German 4\S*-6-7 concealed in \S*M6: /)]);
    expect(q.some((l) => l.text.includes('#'))).toBe(false);
  });
});
