import { describe, expect, it } from 'vitest';
import type { RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * "A non-burning wreck affords a +1 TEM cover benefit as per 9.3 ... A burning wreck does not provide the +1 TEM of 9.3 to
 * Infantry in the same hex" (ASLRB D10.3; D9.3 "the wreck is burning"). Its smoke Hindrance is `asl/wreckBlaze.ts`. Board u.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const scenario = {
  firstSide: 'ru',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
  ],
  month: 8,
  turns: 6,
  ec: 'moderate' as const,
  weather: { wind: { from: 'W', force: 'calm' } },
} as unknown as Partial<ScenarioDef>;
const wreck = (burning: boolean): PieceSpec => ({ id: 'w', def: 'ge.pzivf2', side: 'ge', hex: 'uK7', tags: { vca: 0, ca: 0, wreck: true, ...(burning ? { burning: true, burningSince: '0:ru' } : {}) } });
const game = (burning: boolean) =>
  makeEngine({ board: 'u', scenario, modules: ASL, startPhase: 'PFPh', dice: [4, 4], pieces: [wreck(burning), { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK7' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK6' }] });
const unitDrm = (burning: boolean) => {
  const { engine, state } = game(burning);
  const r = act(engine, state, { type: 'fire', decl: { units: ['r'], sw: [], target: 'uK7' } } as never);
  const res = r.events.filter((e) => e.type === 'sk1.fire.result').map((e) => e.payload as Record<string, unknown>).find((x) => x['unit'] === 'g')!;
  return { res, env: engine.env(r.state) };
};

describe('a burning wreck gives no +1 TEM (ASLRB D9.3, D10.3)', () => {
  it('Infantry beside a burning wreck have no wreck TEM; beside a non-burning one they do', () => {
    expect(unitDrm(false).res['drm'] ?? 0).toBe(1);
    expect(unitDrm(true).res['drm'] ?? 0).toBe(0);
  });

  it('nor does it shelter a broken unit from Interdiction there (its Open Ground stays open)', () => {
    const plain = game(false);
    expect(plain.engine.env(plain.state).query('rout.openGroundCovered', { side: 'ge', hex: 'uK7' } as never, false)).toBe(true);
    const burning = game(true);
    expect(burning.engine.env(burning.state).query('rout.openGroundCovered', { side: 'ge', hex: 'uK7' } as never, false)).toBe(false);
  });
});
