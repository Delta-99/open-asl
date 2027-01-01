import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import type { FireDeclaration } from '../src';
import { RU_VS_GE, act, makeEngine } from './fixtures';

/*
 * A MG that keeps its Rate of Fire in Defensive First Fire stays unmarked, but it may still attack a moving unit in one
 * Location no more times than the MF that unit spent there (SK1 3.3.1; ASLRB A8.3). The refusal says so, with the count
 * and the way out (another MF there, or a new Location), so a kept ROF that cannot be used yet does not read as a bug.
 */

/** A German squad, its MMG and an 8-1 in zK6, another squad in zK7; a Russian squad in zK3 steps into open zK4 for 1 MF. */
function game(dice: number[]) {
  return makeEngine({
    board: 'z',
    scenario: RU_VS_GE,
    startPhase: 'MPh',
    dice: [...dice, ...Array(60).fill(1)],
    pieces: [
      { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK3' },
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK6' },
      { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g1' },
      { id: 'gl', def: 'ge.L81', side: 'ge', hex: 'zK6' },
      // A second squad that may still fire keeps the First Fire decision open, as in play.
      { id: 'g2', def: 'ge.467', side: 'ge', hex: 'zK7' },
    ],
  }) as { engine: Engine; state: GameState };
}
const directed = (target: string): FireDeclaration => ({ units: [], sw: ['mmg'], target, directors: ['gl'] });
const check = (engine: Engine, s: GameState, decl: FireDeclaration) =>
  engine.validate(s, { type: 'defFire', decl, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never);

describe('a MG that kept ROF against a moving unit (SK1 3.3.1; ASLRB A8.3)', () => {
  it('fires once per MF spent in a Location, says why when it may not, and fires again in the next Location', () => {
    // Colored dr 2 is within the MMG's ROF of 2.
    const { engine, state } = game([6, 2]);
    let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zK4' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    expect(check(engine, s, directed('zK4'))).toBeNull();
    const r = act(engine, s, { type: 'defFire', decl: directed('zK4') });
    expect(r.events.find((e) => e.type === 'sk1.fire.rof')!.payload).toMatchObject({ kept: [{ sw: 'mmg' }] });
    s = r.state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    expect(s.pieces['mmg']!.tags['fire']).toBeUndefined();
    // One MF spent in zK4: one shot there, ROF or not.
    expect(check(engine, s, directed('zK4'))).toMatch(/cannot fire again at this location: the moving units spent 1 MF\/MP here.*another MF\/MP here or move on \(SK1 3\.3\.1; ASLRB A8\.3\)/);
    // The squad moves on: the MMG, still unmarked, and its director may fire at the new Location.
    while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.step', to: 'zL4' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    expect(check(engine, s, directed('zL4'))).toBeNull();
  });
});
