import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, kindleIllegal, kindlingDrm, piecesModule, turnModule } from '../../src';
import { MOL_USED } from '../../src/asl/molotov';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * A MOL in a Kindling attempt (ASLRB A22.613, B25.11): "Any Infantry unit with a MOL (ascertained by making the MOL Check dr of
 * 22.611) may add +2 to its Kindling Attempt DR (B25.11). Unlike the other uses of a MOL, [its] user is in no jeopardy of breaking
 * for using it". The A22.62 EX: a squad directed by a leader passes on ≤ 2; "If it fails its MOL Check, it may still make a
 * Kindling Attempt (as could a HS/crew) but with no DRM".
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const MOL_SSR = { module: 'molotov', params: { side: 'ru' }, text: 'MOL capability (A22.6)' };
const PIECES: PieceSpec[] = [
  { id: 'r', def: 'ru.447', side: 'ru', hex: 'yM6' },
  { id: 'h', def: 'ru.247', side: 'ru', hex: 'yM6' },
  { id: 'l', def: 'ru.L81', side: 'ru', hex: 'yM6' },
  { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM2' },
];
const game = (o: { dice?: number[]; ssr?: unknown[]; pieces?: PieceSpec[] } = {}) =>
  makeEngine({
    terrain: { yM6: { terrain: 'woods' } } as never,
    pieces: o.pieces ?? PIECES,
    scenario: { ...RU_VS_GE, firstSide: 'ru', ssr: (o.ssr ?? [MOL_SSR]) as never },
    modules: ASL,
    startPhase: 'PFPh',
    dice: [...(o.dice ?? []), ...Array(40).fill(4)],
  });
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const kindle = (engine: Engine, s: GameState, attempts: Record<string, unknown>[]) => act(engine, s, { type: 'fire.kindle', loc: 'yM6', attempts } as never);

describe('A22.613: a MOL in a Kindling attempt', () => {
  it('the squad passes on ≤ 2 (the EX: +1 vs non-AFV) and adds +2 to its Kindling DR; no coloured dr is read', () => {
    // NTC 3,3; MOL Check 2 (+1 = 3: passes); Kindling DR 6,1 (a coloured 1 sets nothing alight here: no IFT DR).
    const { engine, state } = game({ dice: [3, 3, 2, 6, 1] });
    const t = kindle(engine, state, [{ unit: 'r', director: 'l', mol: true }]);
    expect(ev(t, 'asl.mol.check')[0]).toMatchObject({ unit: 'r', target: 'yM6', dr: 2, drm: 1, final: 3, passed: true, use: 'kindle' });
    const k = ev(t, 'asl.fire.kindle')[0]!;
    expect(k).toMatchObject({ unit: 'r', dr: [6, 1] });
    expect(k['explain']).toContain('+2 MOL (ASLRB A22.613)');
    expect(ev(t, 'asl.mol.coloured')).toEqual([]);
    expect(t.state.pieces['r']!.tags['broken']).toBeUndefined();
    expect(t.state.pieces['r']!.tags[MOL_USED]).toBe(true);
    // The same attempt without the MOL: 2 less.
    const env = engine.env(state);
    expect(kindlingDrm(env, 'yM6', 'r', 'l', true).drm - kindlingDrm(env, 'yM6', 'r', 'l').drm).toBe(2);
  });

  it('a failed check: the attempt is still made, with no DRM (the EX); a HS too (Q&A to A22.611 & B25.11)', () => {
    // NTC 3,3; squad MOL 3 (+1 = 4: fails), DR 4,4; HS MOL 1 (+2 = 3: passes), DR 4,4.
    const { engine, state } = game({ dice: [3, 3, 3, 4, 4, 1, 4, 4] });
    const t = kindle(engine, state, [{ unit: 'r', director: 'l', mol: true }, { unit: 'h', director: 'l', mol: true }]);
    expect(ev(t, 'asl.mol.check').map((c) => [c['unit'], c['passed']])).toEqual([
      ['r', false],
      ['h', true],
    ]);
    const k = ev(t, 'asl.fire.kindle');
    expect(k[0]!['explain']).not.toContain('+2 MOL (ASLRB A22.613)');
    expect(k[1]!['explain']).toContain('+2 MOL (ASLRB A22.613)');
  });

  it('a SMC kindling alone can never pass (+2 SMC, +1 vs non-AFV): refused; no MOL without the special rule', () => {
    const { engine, state } = game();
    const env = engine.env(state);
    expect(kindleIllegal(env, { loc: 'yM6', attempts: [{ unit: 'l', mol: true }], side: 'ru' })).toBe('l cannot pass the MOL Check: it needs dr ≤ 0 (ASLRB A22.611, A22.613)');
    expect(kindleIllegal(env, { loc: 'yM6', attempts: [{ unit: 'l' }], side: 'ru' })).toBeNull();
    const none = game({ ssr: [] });
    expect(kindleIllegal(none.engine.env(none.state), { loc: 'yM6', attempts: [{ unit: 'r', director: 'l', mol: true }], side: 'ru' })).toBe('This side has no Molotov Cocktails (ASLRB A22.61: by special rule only)');
  });

  it('offered in legal() with and without the MOL; a failed leader NTC makes no MOL Check', () => {
    const { engine, state } = game({ dice: [6, 6] });
    const legal = engine.legalActions(state, 'ru').filter((a) => a.type === 'fire.kindle').map((a) => JSON.stringify(a['attempts']));
    expect(legal).toContain(JSON.stringify([{ unit: 'r', director: 'l' }, { unit: 'h', director: 'l' }]));
    expect(legal).toContain(JSON.stringify([{ unit: 'r', director: 'l', mol: true }, { unit: 'h', director: 'l', mol: true }]));
    const t = kindle(engine, state, [{ unit: 'r', director: 'l', mol: true }]);
    expect(ev(t, 'asl.fire.ntc')[0]).toMatchObject({ passed: false });
    expect(ev(t, 'asl.mol.check')).toEqual([]);
  });

  it('a unit that made a MOL Check this phase may not make another with a Kindling attempt (A22.611: one SW use)', () => {
    const pieces: PieceSpec[] = [...PIECES.slice(0, 3), { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM5' }];
    const { engine, state } = game({ pieces, dice: [1, 5, 5] });
    const t = act(engine, state, { type: 'fire', decl: { units: ['h', 'r'], sw: [], target: 'yM5', mol: 'r' } } as never);
    const d = engine.currentDecision(t.state)!;
    expect(engine.validate(t.state, { type: 'fire.kindle', loc: 'yM6', attempts: [{ unit: 'r', director: 'l', mol: true }], side: 'ru', decisionId: d.id } as Action)).not.toBeNull();
  });
});
