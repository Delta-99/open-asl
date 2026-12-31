import { describe, expect, it } from 'vitest';
import { RU_VS_GE, act, makeEngine } from './fixtures';
import { stackedOn } from '../src/sk1/status';

/*
 * SK1 3.8: a SMC is stacked on top of a friendly MMC in its Location. The `stackedOn` tag names the MMC he was last placed
 * on and is kept (lasting); it counts only while that MMC shares his Location. A leader who walks off alone keeps the tag,
 * and it is read as nothing until the two meet again.
 */
describe('a stale stackedOn tag', () => {
  it('a leader who leaves his squad alone keeps the tag but is stacked on nothing; beside another MMC he is on that one', () => {
    const { engine, state } = makeEngine({
      board: 'z',
      terrain: { zI4: { terrain: 'open' }, zJ3: { terrain: 'open' } },
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zI4' },
        { id: 'r2', def: 'ru.447', side: 'ru', hex: 'zJ3' },
        { id: 'rL', def: 'ru.L91', side: 'ru', hex: 'zI4', tags: { stackedOn: 'r1' } },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zA1' },
      ],
    });
    expect(stackedOn(engine.env(state), state.pieces['rL']!)).toBe('r1');
    let s = act(engine, state, { type: 'move.start', units: ['rL'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zJ3' }).state;
    if (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    expect(s.pieces['rL']!.loc).toMatchObject({ hex: 'zJ3' });
    expect(stackedOn(engine.env(s), s.pieces['rL']!)).toBe('r2');
    const alone: typeof s = { ...s, pieces: { ...s.pieces, r2: { ...s.pieces['r2']!, loc: { kind: 'hex', hex: 'zA9' } } } };
    expect(stackedOn(engine.env(alone), alone.pieces['rL']!)).toBeNull();
  });
});
