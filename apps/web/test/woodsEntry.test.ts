import { describe, expect, it } from 'vitest';
import type { Action, GameState } from '@asl/engine';
import { aslCoreModules, moveState, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule } from '@asl/rules';
import { act, makeEngine, playTo, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { woodsChoice } from '../src/game/woodsEntry';

/*
 * The woods half/all MP entries (ASLRB B13.41, B13.42) where the hex adds MP of its own (D2.14: a vehicle already there): a
 * T-34 M41 in u E4 enters the woods of u E3, once empty and once with another T-34 in it.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCN = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const tank = (id: string, hex: string): PieceSpec => ({ id, def: 'ru.T34M41', side: 'ru', hex, tags: { vca: 0, ca: 0 } as PieceSpec['tags'] });
const bed = (occupied: boolean) =>
  makeEngine({ board: 'u', scenario: SCN as never, modules: ASL, startPhase: 'MPh', dice: Array(200).fill(3), terrain: { uE3: { terrain: 'woods' } } as never, pieces: [tank('a', 'uE4'), ...(occupied ? [tank('b', 'uE3')] : []), { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK10' }] });
/** The tank starts its move; the German passes the window its start MP opens. */
const started = (g: ReturnType<typeof bed>) => {
  let s = act(g.engine, g.state, { type: 'vmove.start', vehicle: 'a' } as never).state;
  while (g.engine.currentDecision(s)?.owner === 'ge') s = act(g.engine, s, { type: 'defPass' } as never).state;
  return s;
};
const choice = (g: ReturnType<typeof bed>, s: GameState) => {
  const env = g.engine.env(s);
  const check = (a: Record<string, unknown>) => g.engine.validate(s, { ...a, side: 'ru', decisionId: g.engine.currentDecision(s)!.id } as Action);
  return woodsChoice(env, moveState(env), 'uE3', g.engine.legalActions(s, 'ru'), check);
};

describe('woods half or all MP on the wheel (ASLRB B13.41, B13.42, D2.14)', () => {
  it('is offered into empty woods at half the allotment, and into woods holding another vehicle at half plus its D2.14 MP', () => {
    const empty = bed(false);
    const c0 = choice(empty, started(empty))!;
    expect(c0).not.toBeNull();
    const g = bed(true);
    const s = started(g);
    const c = choice(g, s)!;
    expect(c).not.toBeNull();
    expect(c.half).toBeGreaterThan(c0.half);
    expect(c.left).toBe(c0.left);
    expect(c.bogHalf).not.toBeNull();
    expect(c.allErr).toBeNull();
    // The half entry is the plain step: taken, it spends that cost; the tank plays on into the next Russian MPh.
    const before = moveState(g.engine.env(s))!.spent['a'] ?? 0;
    let t = act(g.engine, s, { type: 'move.step', to: 'uE3' } as never).state;
    while (g.engine.currentDecision(t)?.owner === 'ge') t = act(g.engine, t, { type: 'defPass' } as never).state;
    expect(moveState(g.engine.env(t))!.spent['a']).toBeCloseTo(before + c.half);
    t = playTo(g.engine, playTo(g.engine, t, 'ge', 'MPh'), 'ru', 'MPh');
    expect(t.turn).toBe(2);
    expect(g.engine.legalActions(t, 'ru').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'a')).toBe(true);
  });

  it('is not offered along a hex that is not woods', () => {
    const g = makeEngine({ board: 'u', scenario: SCN as never, modules: ASL, startPhase: 'MPh', dice: Array(200).fill(3), terrain: { uE3: { terrain: 'open' } } as never, pieces: [tank('a', 'uE4'), { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK10' }] });
    expect(choice(g, started(g))).toBeNull();
  });
});
