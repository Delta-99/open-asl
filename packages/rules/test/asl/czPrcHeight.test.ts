import { describe, expect, it } from 'vitest';
import type { GameState, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, piecesModule, redactState, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS as BASE } from '../../../content/src/counters';
import { makeEngine, type PieceSpec } from '../fixtures';

/*
 * The height of a concealed stack holding a vehicle with Riders/Passengers (A12.11; D6.1, D6.2): the PRC and the SW they hold
 * are counters stacked on the vehicle, so the enemy's view counts them, the same on the map and offboard, and names none.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const SIDES = { firstSide: 'ge', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };

const bed = (where: 'map' | 'off' | 'offNoCz') => {
  const ru: PieceSpec[] = [
    { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'zK5', tags: { vca: 0, tca: 0, concealed: true } },
    { id: 'q', def: 'ru.447', side: 'ru', aboard: 't', tags: { concealed: true } },
    { id: 'l', def: 'ru.LMG', side: 'ru', heldBy: 'q' },
  ];
  const { engine, state } = makeEngine({ board: 'z', scenario: SIDES as never, modules: ASL, startPhase: 'PFPh', counters: { ...BASE, [CZ_DEF_ID]: CZ_DEF }, terrain: { zK4: { terrain: 'woods' } }, pieces: [...ru, { id: 'g', def: 'ge.467', side: 'ge', hex: 'zK2' }] });
  const tl = where === 'map' ? state.pieces['t']!.loc : { kind: 'offboard' as const, edge: 'W', hex: 'zA5' };
  const cz = { id: 'ru.cz.0.test', defId: CZ_DEF_ID, side: 'ru', loc: tl, tags: {} };
  const s: GameState = { ...state, pieces: { ...state.pieces, ...(where === 'offNoCz' ? {} : { [cz.id]: cz }), t: { ...state.pieces['t']!, loc: tl }, q: { ...state.pieces['q']!, loc: { kind: 'aboard', by: 't', as: 'rider' } } } } as GameState;
  return { engine, s };
};

describe('A12.11: a concealed vehicle\'s Riders count in its stack\'s height', () => {
  for (const where of ['map', 'off', 'offNoCz'] as const) {
    it(`${where === 'map' ? 'on the map' : where === 'off' ? 'offboard' : 'offboard, entering concealed beneath no "?" counter yet'}: "?" + AFV + Rider squad + its LMG = 4 counters high, none of them named`, () => {
      const { engine, s } = bed(where);
      const ge = redactState(engine, s, 'ge');
      const ru = Object.values(ge.pieces).filter((p) => p.side === 'ru');
      expect(ru.map((p) => [p.defId, p.tags['counters']])).toEqual([['?', 4]]);
      expect(JSON.stringify(ge)).not.toMatch(/"(t|q|l)"|T34|ru\.447|ru\.LMG/);
      // The owner sees his own stack whole.
      expect(Object.keys(redactState(engine, s, 'ru').pieces).filter((id) => ['t', 'q', 'l'].includes(id)).sort()).toEqual(['l', 'q', 't']);
    });
  }
});
