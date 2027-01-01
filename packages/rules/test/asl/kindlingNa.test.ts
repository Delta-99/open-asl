import { describe, expect, it } from 'vitest';
import type { Action, RuleModule } from '@asl/engine';
import { KINDLING_NA_MODULE, aslCoreModules, kindleIllegal, piecesModule, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * The scenario special rule "Kindling is NA" (ASLRB B25.11): with it no Kindling attempt is offered or accepted; without
 * it a leader-directed squad in a wooden building may Kindle in its PFPh. Board u's K4 wooden building, Russians first.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const TERRAIN: Record<string, HexTerrainSpec> = { uK4: { terrain: 'building-wood', buildingId: 'u-B1', obstacleHeight: 1 } };
const PIECES: PieceSpec[] = [
  { id: 'l', def: 'ru.L91', side: 'ru', hex: 'uK4' },
  { id: 's1', def: 'ru.447', side: 'ru', hex: 'uK4' },
  { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uR4' },
];

function game(na: boolean) {
  return makeEngine({
    board: 'u',
    terrain: TERRAIN,
    modules: ASL,
    pieces: PIECES,
    startPhase: 'PFPh',
    scenario: {
      firstSide: 'ru',
      sides: [
        { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
        { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
      ],
      month: 8,
      turns: 6,
      ec: 'moderate',
      weather: { wind: { from: 'W', force: 'calm' } },
      ...(na ? { ssr: [{ module: KINDLING_NA_MODULE, params: {}, text: 'Kindling is NA.' }] } : {}),
    } as never,
  });
}
const KINDLE = { type: 'fire.kindle', loc: 'uK4', attempts: [{ unit: 's1', director: 'l' }] };

describe('B25.11: Kindling NA by SSR', () => {
  it('without the SSR the attempt is offered and legal', () => {
    const { engine, state } = game(false);
    expect(engine.legalActions(state, 'ru').some((a) => a.type === 'fire.kindle')).toBe(true);
    expect(kindleIllegal(engine.env(state), { ...KINDLE, side: 'ru' } as never)).toBeNull();
  });

  it('with it the attempt is neither offered nor accepted, the refusal naming B25.11', () => {
    const { engine, state } = game(true);
    expect(engine.legalActions(state, 'ru').some((a) => a.type === 'fire.kindle')).toBe(false);
    const d = engine.currentDecision(state)!;
    expect(engine.validate(state, { side: 'ru', decisionId: d.id, ...KINDLE } as Action)).toMatch(/Kindling is NA.*B25\.11/);
  });

  it('play goes on: the squad still Prep Fires, and next Player Turn Kindling is still never offered', () => {
    const { engine, state } = game(true);
    const d = engine.currentDecision(state)!;
    expect(engine.validate(state, { side: 'ru', decisionId: d.id, type: 'fire', decl: { units: ['s1'], sw: [], target: 'uR4' } } as Action)).toBeNull();
    const next = playTo(engine, state, 'ru', 'PFPh');
    expect(next).toMatchObject({ attacker: 'ru', phase: 'PFPh' });
    expect(engine.legalActions(next, 'ru').some((a) => a.type === 'fire.kindle')).toBe(false);
  });
});
