import { describe, expect, it } from 'vitest';
import type { GameState, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine } from '../fixtures';

/*
 * The A12.122 Concealment dr and its EX as written: "At the end of their Player Turn, a Russian squad, HS, Hero, and 8-1
 * leader occupy an Open Ground Location out of the LOS of all unbroken German ground units but are still within 16 hexes of
 * one. Case K ... applies." The squad gains "?" on a dr of 3 or less (+3 US# -1 Leadership), the HS on 4 (+2 -1), the
 * leader on 4 (+1: "a leader can never modify his own DR"), the Hero on any dr (+1 -1 Leadership -1 Stealthy). "If this
 * same example were to occur in an Open Ground hex with a Dispersed Smoke counter, the highest Original dr gaining '?' in
 * each case would be increased by two": -Y is the "TEM & Hindrance DRM of Location occupied".
 *
 * Board z: the Russians in zK8, a German 4-6-7 in zK4, the woods of zK6 between them.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const scenario = {
  firstSide: 'ru',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
  ],
};
const IDS = ['a_squad', 'b_hs', 'c_hero', 'd_leader'];
function endOfTurn(dice: number[], smoke = false): GameState {
  const { engine, state } = makeEngine({
    board: 'z',
    scenario: scenario as never,
    modules: ASL,
    startPhase: 'CCPh',
    counters: { [CZ_DEF_ID]: CZ_DEF, 'ru.hero': { id: 'ru.hero', nationality: 'ru', kind: 'leader', morale: 9, brokenMorale: 9, leadership: 0, selfRally: true, hero: { fp: 1, range: 4 } } as never },
    terrain: { zK6: { terrain: 'woods' } },
    ...(smoke ? { hexMarkers: { zK8: { smoke58: 'smoke.d@ru' } } } : {}),
    dice,
    pieces: [
      { id: 'a_squad', def: 'ru.447', side: 'ru', hex: 'zK8' },
      { id: 'b_hs', def: 'ru.247', side: 'ru', hex: 'zK8' },
      { id: 'c_hero', def: 'ru.hero', side: 'ru', hex: 'zK8' },
      { id: 'd_leader', def: 'ru.L81', side: 'ru', hex: 'zK8' },
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK4' },
    ],
  });
  let s = state;
  for (let i = 0; i < 4 && s.phase === 'CCPh'; i++) s = act(engine, s, { type: 'endPhase' } as never).state;
  return s;
}
const gained = (s: GameState) => IDS.filter((id) => s.pieces[id]!.tags['concealed'] === true);

describe('A12.122 EX: the squad, HS, Hero and 8-1 leader in Open Ground (Case K)', () => {
  it('each gains "?" on its highest passing dr: squad 3, HS 4, Hero 6, leader 4', () => {
    expect(gained(endOfTurn([3, 4, 6, 4]))).toEqual(IDS);
  });
  it('one higher fails: squad 4, HS 5, leader 5 (the Hero has no failing dr)', () => {
    expect(gained(endOfTurn([4, 5, 6, 5]))).toEqual(['c_hero']);
  });
  it('with a Dispersed Smoke counter in the hex, each highest passing dr is two higher: squad 5, HS 6, leader 6', () => {
    expect(gained(endOfTurn([5, 6, 6, 6], true))).toEqual(IDS);
    expect(gained(endOfTurn([6, 6, 6, 6], true))).toEqual(['b_hs', 'c_hero', 'd_leader']);
  });
});
