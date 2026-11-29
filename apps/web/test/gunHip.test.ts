import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { hiddenUnitsModule, hideIllegal, sk2CoreModules } from '@asl/rules';
import { GE_VS_BR, makeEngine } from '../../../packages/rules/test/fixtures';
import { setupHidden, setupHip } from '../src/game/gunHip';

/** A British Gun and its crew, still to be set up; yM5 is open ground, yM6 has a paved road. */
function game() {
  return makeEngine({
    scenario: GE_VS_BR,
    extra: sk2CoreModules,
    startPhase: 'PFPh',
    terrain: { yM6: { terrain: 'open', features: ['road:paved'] } },
    pieces: [
      { id: 'c1', def: 'br.228c', side: 'br', hex: 'yM5' },
      { id: 'g40', def: 'br.AA40L', side: 'br', heldBy: 'c1', tags: { ca: 0, emplaced: true } },
    ],
  }) as { engine: Engine; state: GameState };
}

describe('a Gun set up by hand hides by default (SK4 6.4)', () => {
  it('is hidden where HIP is allowed, unless the player sets it up in the open', () => {
    const { engine, state } = game();
    const env = engine.env(state);
    expect([...setupHip(env, ['g40'], { g40: 'yM5' }, new Set())]).toEqual(['g40']);
    expect([...setupHip(env, ['g40'], { g40: 'yM5' }, new Set(['g40']))]).toEqual([]);
  });

  it('is never hidden on a paved road, nor before it is placed', () => {
    const { engine, state } = game();
    const env = engine.env(state);
    expect([...setupHip(env, ['g40'], { g40: 'yM6' }, new Set())]).toEqual([]);
    expect([...setupHip(env, ['g40'], {}, new Set())]).toEqual([]);
  });
});

describe('units a hidden-units special rule lets hide (S23 SSR 1)', () => {
  const SSR = { module: 'hidden-units', params: { side: 'br', notOpenGround: true, rule: 'SSR 1' }, text: 'SSR 1' };
  const ssrGame = () =>
    makeEngine({
      scenario: { ...GE_VS_BR, ssr: [SSR] },
      extra: [...sk2CoreModules, hiddenUnitsModule],
      terrain: { yM5: { terrain: 'woods' } },
      pieces: [
        { id: 'b1', def: 'br.458', side: 'br', hex: 'yA1' },
        { id: 'b2', def: 'br.458', side: 'br', hex: 'yA2' },
      ],
    }) as { engine: Engine; state: GameState };
  const placed = { b1: 'yM5', b2: 'yL5' };

  it('hide by default where the rule sets no allowance, and only where they may hide (not in Open Ground)', () => {
    const { engine, state } = ssrGame();
    const env = engine.env(state);
    const may = (id: string) => !hideIllegal(env, id, placed[id as keyof typeof placed]);
    expect(setupHidden(Object.keys(placed), may, new Set(), true)).toEqual(['b1']);
    // "Set up in the open" flips the unit away from the default.
    expect(setupHidden(Object.keys(placed), may, new Set(['b1']), true)).toEqual([]);
  });

  it('under an allowance (SK4 8.1.8.5) set up in the open unless the player picks them', () => {
    const { engine, state } = ssrGame();
    const env = engine.env(state);
    const may = (id: string) => !hideIllegal(env, id, placed[id as keyof typeof placed]);
    expect(setupHidden(Object.keys(placed), may, new Set(), false)).toEqual([]);
    expect(setupHidden(Object.keys(placed), may, new Set(['b1', 'b2']), false)).toEqual(['b1']);
  });
});
