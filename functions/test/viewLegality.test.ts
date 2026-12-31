import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, redactState, turnModule, type HexTerrainSpec } from '@asl/rules';
import { sk1CoreModules } from '../../packages/rules/src/sk1';
import { sk2CoreModules } from '../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../packages/rules/src/sk3';
import { act, makeEngine, type PieceSpec } from '../../packages/rules/test/fixtures';
import { viewState } from '../src/lib/views';
import { KEY } from './viewShape';

/*
 * A seat's client offers and checks its actions against its own view of the game, not the full state: whatever the view
 * hides or keys (a move's number, A12.1 footnote 18), what it offers must be what the server accepts.
 *
 * The ground: board u at level 0, with a level 1 hill whose hex uE5 has lower ground across uD4, uE4 and uF4 (a hill
 * Crest-Line hex, ASLRB D4.22).
 */
const MODULES: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const HILL = ['uE5', 'uF5', 'uE6', 'uD5', 'uF6', 'uD6', 'uE7'];
const GROUND: Record<string, HexTerrainSpec> = Object.fromEntries(HILL.map((h) => [h, { terrain: 'open', elevation: 1 }]));
const SIDES = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };

const view = (engine: Engine, s: GameState, side: string) => viewState(KEY, redactState(engine, s, side));
const types = (engine: Engine, s: GameState, side: string) => [...new Set(engine.legalActions(s, side).map((a) => a.type))].sort();
const refusal = (engine: Engine, s: GameState, a: object) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as never);

/** The T-34 in uE4, started and stepped into the crest hex uE5. */
function intoCrest(): { engine: Engine; s: GameState } {
  const { engine, state } = makeEngine({
    board: 'u',
    terrain: GROUND,
    scenario: SIDES,
    modules: MODULES,
    startPhase: 'MPh',
    pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ru', hex: 'uE4', tags: { vca: 0, ca: 0 } } as PieceSpec, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uZ1' }],
  });
  let s = act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state;
  for (let vca = 0; vca < 6 && !engine.legalActions(s, 'ru').some((a) => a.type === 'move.step' && a['to'] === 'uE5'); vca++) {
    if (refusal(engine, s, { type: 'vmove.turn', vca }) === null) s = act(engine, s, { type: 'vmove.turn', vca }).state;
  }
  return { engine, s: act(engine, s, { type: 'move.step', to: 'uE5' }).state };
}

describe("a seat's view offers what the full state allows", () => {
  it('D4.22: the HD Maneuver Attempt right after entering a crest hex, then only the Stop, the same in the view as in the full state', () => {
    const { engine, s } = intoCrest();
    const own = view(engine, s, 'ru');
    // The view keys the move's number: the HD records name the move the same way.
    expect(JSON.stringify(own.ext)).not.toMatch(/"(?:stack|moveStack)":\d/);
    expect(types(engine, s, 'ru')).toContain('vmove.hdManeuver');
    expect(types(engine, own, 'ru')).toEqual(types(engine, s, 'ru'));
    expect(refusal(engine, own, { type: 'vmove.hdManeuver' })).toBeNull();

    engine.forceDice(6);
    const after = act(engine, s, { type: 'vmove.hdManeuver' }).state;
    const ownAfter = view(engine, after, 'ru');
    expect(types(engine, after, 'ru')).toContain('vmove.stop');
    expect(types(engine, after, 'ru')).not.toContain('move.step');
    expect(types(engine, ownAfter, 'ru')).toEqual(types(engine, after, 'ru'));
    expect(refusal(engine, ownAfter, { type: 'move.step', to: 'uE6' })).toMatch(/must now Stop \(ASLRB D4.22\)/);
  });
});
