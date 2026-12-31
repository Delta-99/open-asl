import { describe, expect, it } from 'vitest';
import { aslCoreModules, piecesModule, turnModule, usNumber } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { makeEngine } from '../fixtures';

/*
 * A1.6 US#: "SMC have a US# of 1, crews and HS 2, squads 3. 5/8" counters have a US# of 4 ... unless they are classified
 * as large or very large (red H, AF or M#) in which case they have a US# of 5."
 */
describe('A1.6 US# of 5/8" counters (full ASL)', () => {
  const { engine, state } = makeEngine({
    modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
    pieces: [
      { id: 'tank', def: 'ge.pzivf2', side: 'ge', hex: 'yA1', tags: { vca: 0 } },
      { id: 'kv2', def: 'ru.KV2', side: 'ru', hex: 'yA3', tags: { vca: 0 } },
      { id: 'gun', def: 'ge.AT75L', side: 'ge', hex: 'yA2' },
      { id: 'sq', def: 'ge.467', side: 'ge', hex: 'yA2' },
    ],
  });
  const env = engine.env(state);
  const us = (id: string) => usNumber(env, state.pieces[id]!);

  it('an average AFV 4, a very large one (the KV-2) 5; a normal-size Gun 4; a squad still 3', () => {
    expect([us('tank'), us('kv2'), us('gun'), us('sq')]).toEqual([4, 5, 4, 3]);
  });
});
