import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { PLATOONS_EXT, aslCoreModules, moveState, piecesModule, platoonMoveState, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * A member lost in the middle of an Impulse (ASLRB D14.22 "If an AFV ... becomes Immobile, it is no longer considered part
 * of the platoon. If the remaining two AFV ... do not fulfill the requirements of 14.21, they must move to do so at the
 * end of the first impulse in which one or both of them enter a new hex"). Three T-34 M41 in a column on open ground in
 * Mud (D8.23: a secret Bog DR for each vehicle's MPh): a (uE4) and b (uE5) drive north a hex each; b's secret DR bogs it
 * in the first hex it enters. c (uE6), still to act, can no longer reach a in one expenditure: the Impulse still ends, and
 * the two close up afterwards.
 */
const MAP: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCENARIO = { firstSide: 'ru', weather: { ground: 'mud' }, sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const tank = (id: string, hex: string): PieceSpec => ({ id, def: 'ru.T34M41', side: 'ru', hex, tags: { vca: 0, ca: 0 } }) as PieceSpec;

function game() {
  const { engine, state } = makeEngine({ board: 'u', terrain: MAP, scenario: SCENARIO as never, modules: ASL, startPhase: 'MPh', pieces: [tank('a', 'uE4'), tank('b', 'uE5'), tank('c', 'uE6'), { id: 'g', def: 'ge.467', side: 'ge', hex: 'uA10' } as PieceSpec] });
  const s: GameState = { ...state, ext: { ...state.ext, [PLATOONS_EXT]: { next: 2, list: { p1: { id: 'p1', side: 'ru', members: ['a', 'b', 'c'] } } } } };
  return { engine, state: s };
}
const passWindows = (engine: Engine, s: GameState): GameState => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
const go = (engine: Engine, s: GameState, a: object) => passWindows(engine, act(engine, s, a as never).state);
const legalTypes = (engine: Engine, s: GameState) => engine.legalActions(s, 'ru').map((a) => a.type);

/** Impulse 1: all start. Impulse 2: a to uE3 (secret Bog DR 1+1), b to uE4 (secret Bog DR 6+6, dr 1: bogged there). */
function bogged() {
  const { engine, state } = game();
  let s = go(engine, state, { type: 'platoon.move', platoon: 'p1' });
  for (const v of ['a', 'b', 'c']) {
    s = go(engine, s, { type: 'platoon.act', vehicle: v });
    // The Impulse's one Mechanical Reliability DR (D14.21): passed.
    if (v === 'c') engine.forceDice(2, 3);
    s = go(engine, s, { type: 'vmove.start', vehicle: v });
  }
  s = go(engine, s, { type: 'platoon.act', vehicle: 'a' });
  engine.forceDice(1, 1, 6);
  s = go(engine, s, { type: 'move.step', to: 'uE3' });
  s = go(engine, s, { type: 'platoon.act', vehicle: 'b' });
  engine.forceDice(6, 6, 1);
  s = go(engine, s, { type: 'move.step', to: 'uE4' });
  return { engine, s };
}

describe('ASLRB D14.22: a member lost in the middle of an Impulse', () => {
  it('the member still to act may do nothing, and the Impulse ends though a and c are not adjacent', () => {
    const { engine, s: s0 } = bogged();
    expect(s0.pieces['b']!.tags['bog']).toBe('bogged');
    let s = go(engine, s0, { type: 'platoon.act', vehicle: 'c' });
    // c may Stop, Delay or turn (it cannot reach a this Impulse), and the Impulse may be declared over.
    const types = legalTypes(engine, s);
    expect(types).toContain('vmove.delay');
    expect(types).toContain('platoon.impulseEnd');
    s = go(engine, s, { type: 'vmove.delay' });
    // Its Delay is the last expenditure: the Impulse ends. b has left the platoon; a and c move on under the gap rule.
    expect(platoonMoveState({ state: s } as never)?.units).toEqual(['a', 'c']);
  });

  it('across turns: the two close up or end their move, the MPh ends, and next Player Turn a and c move again', () => {
    const { engine, s: s0 } = bogged();
    let s = s0;
    for (let i = 0; i < 400 && !(s.turn === 2 && s.attacker === 'ru' && s.phase === 'MPh'); i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      expect(legal.length).toBeGreaterThan(0);
      const pick = legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'platoon.act' && a['vehicle'] === 'c') ?? legal.find((a) => a.type === 'vmove.delay') ?? legal.find((a) => a.type === 'platoon.impulseEnd') ?? legal.find((a) => a.type === 'platoon.end') ?? legal.find((a) => a.type === 'vmove.end' || a.type === 'move.end') ?? legal.find((a) => a.type === 'endPhase') ?? legal[0]!;
      s = act(engine, s, pick).state;
    }
    expect(s).toMatchObject({ turn: 2, attacker: 'ru', phase: 'MPh' });
    expect(platoonMoveState({ state: s } as never)).toBeFalsy();
    expect(moveState({ state: s } as never)).toBeFalsy();
    const movers = engine.legalActions(s, 'ru').filter((a) => a.type === 'platoon.move' || a.type === 'vmove.start').map((a) => a['platoon'] ?? a['vehicle']);
    expect(movers.length).toBeGreaterThan(0);
  });
});
