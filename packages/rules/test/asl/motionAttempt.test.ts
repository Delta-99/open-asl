import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * The Motion attempt (ASLRB D2.401): only against a unit "that had not been in the vehicle's LOS during that Player Turn prior
 * to entering it during that MPh". A test module blinds the vehicle to the hexes listed, so the mover walks in and out of its
 * LOS along one row of Open Ground.
 */
const MAP: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
const blind = (hexes: string[]): RuleModule => ({
  id: 'test.blind',
  install(r) {
    r.contribute({ id: 'test.blind', query: 'los.trace', layer: 900, apply: (v, { to }) => (hexes.includes(to) ? { ...v, clear: false } : v) });
  },
});
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const RU_FIRST = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
// The squad walks C5 → D5 → E5 → F5; the panzer sits in E9.
const game = (blinded: string[], asl = true) =>
  makeEngine({ board: 'u', terrain: MAP, scenario: RU_FIRST, modules: [...(asl ? [...SK, ...aslCoreModules] : SK), blind(blinded)], startPhase: 'MPh', pieces: [{ id: 'sq', def: 'ru.447', side: 'ru', hex: 'uC5' }, { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uE9', tags: { vca: 0, ca: 0 } } as PieceSpec] });
const passDff = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
const walk = (engine: Engine, state: GameState, hexes: string[]) => {
  let s = act(engine, state, { type: 'move.start', units: ['sq'] }).state;
  for (const [i, to] of hexes.entries()) {
    if (i) s = passDff(engine, s);
    s = act(engine, s, { type: 'move.step', to }).state;
  }
  return s;
};
const mayAttempt = (engine: Engine, s: GameState) => engine.currentDecision(s)?.kind === 'firstFire' && engine.legalActions(s, 'ge').some((a) => a.type === 'defMotion');

describe('ASLRB D2.401: a Motion attempt only against a unit not in the vehicle\'s LOS earlier in the Player Turn', () => {
  it('a mover seen in D5, out of LOS in E5, back in LOS in F5 gives no attempt; the Starter Kit checks the turn start only', () => {
    const { engine, state } = game(['uC5', 'uE5']);
    const s = walk(engine, state, ['uD5', 'uE5', 'uF5']);
    expect(mayAttempt(engine, s)).toBe(false);
    expect(engine.validate(s, { type: 'defMotion', vehicle: 'pz', side: 'ge', decisionId: engine.currentDecision(s)!.id } as never)).toMatch(/earlier in this MPh/);
    const sk = game(['uC5', 'uE5'], false);
    expect(mayAttempt(sk.engine, walk(sk.engine, sk.state, ['uD5', 'uE5', 'uF5']))).toBe(true);
  });

  it('a mover first seen in E5 and still in LOS in F5 may be answered there (it entered the LOS once)', () => {
    const { engine, state } = game(['uC5', 'uD5']);
    expect(mayAttempt(engine, walk(engine, state, ['uD5', 'uE5']))).toBe(true);
    expect(mayAttempt(engine, walk(engine, state, ['uD5', 'uE5', 'uF5']))).toBe(true);
  });
});
