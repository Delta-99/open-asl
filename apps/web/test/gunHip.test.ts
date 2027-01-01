import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { aslConcealmentModules, aslCoreModules, hiddenUnitsModule, hideIllegal, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule } from '@asl/rules';
import { GE_VS_BR, makeEngine } from '../../../packages/rules/test/fixtures';
import { gunHipRefusal, setupHidden, setupHip } from '../src/game/gunHip';

/** A British Gun and its crew, still to be set up; yM5 is open ground, yM6 has a paved road. */
function game() {
  return makeEngine({
    scenario: GE_VS_BR,
    extra: sk2CoreModules,
    startPhase: 'PFPh',
    terrain: { yM6: { terrain: 'open', features: ['road:paved'] } },
    pieces: [
      { id: 'c1', def: 'br.228c', side: 'br', hex: 'yM5' },
      { id: 'sq', def: 'br.458', side: 'br', hex: 'yM5' },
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

  it('uses the draft holder when a Gun changes hands and back (SK4 6.3–6.4)', () => {
    const { engine, state } = game();
    const env = engine.env(state);
    expect([...setupHip(env, ['g40'], { g40: 'yM5' }, new Set(), { g40: 'sq' })]).toEqual([]);
    expect(gunHipRefusal(env, 'g40', 'yM5', { g40: 'sq' }, false)).toMatch(/crew/i);
    expect(gunHipRefusal(env, 'g40', 'yM5', { g40: 'c1' }, false)).toBeNull();
    expect([...setupHip(env, ['g40'], { g40: 'yM5' }, new Set(), { g40: 'c1' })]).toEqual(['g40']);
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

describe('full ASL: the "Hidden Initial Placement" setup entry greyed with the A12.34 reason', () => {
  const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
  /** The British Gun in yM5 (open ground) with a German squad 4 hexes off in its LOS, or not; yM6 woods. */
  const fullGame = (german: boolean, lmg = false) =>
    makeEngine({
      scenario: GE_VS_BR,
      modules: ASL,
      startPhase: 'PFPh',
      terrain: { yM6: { terrain: 'woods' } },
      pieces: [
        { id: 'c1', def: 'br.228c', side: 'br', hex: 'yM5' },
        { id: 'g40', def: 'br.AA40L', side: 'br', heldBy: 'c1', tags: { ca: 0, emplaced: true } },
        { id: 's1', def: 'br.457', side: 'br', hex: 'yM5' },
        { id: 'lmg', def: 'br.LMG', side: 'br', heldBy: lmg ? 'c1' : 's1' },
        ...(german ? [{ id: 'e1', def: 'ge.467', side: 'ge', hex: 'yI5' }] : []),
      ],
    }) as { engine: Engine; state: GameState };

  it('in Open Ground in an enemy unit\'s LOS: greyed with the reason; in woods or out of every enemy LOS: offered', () => {
    const seen = fullGame(true);
    expect(gunHipRefusal(seen.engine.env(seen.state), 'g40', 'yM5', {}, true)).toMatch(/out of the LOS of every enemy ground unit \(A12\.34\)/);
    expect(gunHipRefusal(seen.engine.env(seen.state), 'g40', 'yM6', {}, true)).toBeNull();
    const unseen = fullGame(false);
    expect(gunHipRefusal(unseen.engine.env(unseen.state), 'g40', 'yM5', {}, true)).toBeNull();
  });

  it('a Gun set up offboard to enter later is not on the map: no HIP entry, and nothing traces LOS from there (A12.34)', () => {
    const { engine, state } = fullGame(true);
    // An offboard setup hex (a reinforcement group's entry edge) is no hex of the map: A12.34 HIP is for a Gun on it.
    expect(gunHipRefusal(engine.env(state), 'g40', 'y#5', {}, true)).toBeUndefined();
    expect([...setupHip(engine.env(state), ['g40'], { g40: 'y#5' }, new Set())]).toEqual([]);
  });

  it('a crew handed a SW by this setup: greyed with the reason (Q&A [J1]); the Starter Kit never greys it', () => {
    const { engine, state } = fullGame(false);
    expect(gunHipRefusal(engine.env(state), 'g40', 'yM6', { lmg: 'c1' }, true)).toMatch(/a crew holding a support weapon/);
    const sk = game();
    expect(gunHipRefusal(sk.engine.env(sk.state), 'g40', 'yM5', {}, false)).toBeNull();
    expect(gunHipRefusal(sk.engine.env(sk.state), 'g40', 'yM6', {}, false)).toBeUndefined();
  });
});
