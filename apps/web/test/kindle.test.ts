import { describe, expect, it } from 'vitest';
import type { Action, RuleModule } from '@asl/engine';
import { KINDLING_NA_MODULE, aslCoreModules, piecesModule, turnModule, type HexTerrainSpec } from '@asl/rules';
import { sk1CoreModules } from '../../../packages/rules/src/sk1';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../../packages/rules/src/sk3';
import { makeEngine, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { humanize } from '../src/game/describe';
import { kindleRefusal } from '../src/game/kindle';

/*
 * The "Kindle…" entry's reason when greyed (ASLRB B25.11): an MMC Kindles only directed by a leader in its Location. A
 * leader there who may not direct (here one who has fired) is named with his own reason, not told as no leader at all.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const TERRAIN: Record<string, HexTerrainSpec> = { uK3: { terrain: 'woods' } };
const game = (pieces: PieceSpec[], ssr: unknown[] = []) =>
  makeEngine({
    board: 'u',
    terrain: TERRAIN,
    scenario: { firstSide: 'ru', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], month: 8, turns: 6, ec: 'moderate', weather: { wind: { from: 'W', force: 'calm' } }, ssr } as never,
    modules: ASL,
    pieces,
    startPhase: 'PFPh',
  });
const refusal = (pieces: PieceSpec[], ssr: unknown[] = []) => {
  const { engine, state } = game([...pieces, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uR4' }], ssr);
  const env = engine.env(state);
  const check = (a: Record<string, unknown>) => {
    const why = engine.validate(state, { ...a, side: 'ru', decisionId: engine.currentDecision(state)!.id } as Action);
    return why ? humanize(env, why) : null;
  };
  return kindleRefusal(env, 'uK3', 'ru', check);
};

describe('the Kindle entry\'s reason (ASLRB B25.11)', () => {
  it('a squad with a leader able to direct may Kindle; without any leader it is told a leader is needed', () => {
    expect(refusal([{ id: 'l', def: 'ru.L91', side: 'ru', hex: 'uK3' }, { id: 's', def: 'ru.447', side: 'ru', hex: 'uK3' }])).toBeNull();
    expect(refusal([{ id: 's', def: 'ru.447', side: 'ru', hex: 'uK3' }])).toMatch(/Only a unit stacked with a Good Order leader/);
  });
  it('a leader present who may not direct is named with his own reason', () => {
    const why = refusal([{ id: 'l', def: 'ru.L91', side: 'ru', hex: 'uK3', tags: { fire: 'prep' } }, { id: 's', def: 'ru.447', side: 'ru', hex: 'uK3' }]);
    expect(why).toMatch(/already fired this phase/);
    expect(why).not.toMatch(/Only a unit stacked/);
  });
  it('under the SSR "Kindling is NA" the entry is greyed with that reason first', () => {
    const why = refusal([{ id: 'l', def: 'ru.L91', side: 'ru', hex: 'uK3' }, { id: 's', def: 'ru.447', side: 'ru', hex: 'uK3' }], [{ module: KINDLING_NA_MODULE, params: {}, text: 'Kindling is NA.' }]);
    expect(why).toMatch(/Kindling is NA in this scenario.*B25\.11/);
  });
});
