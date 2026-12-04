import { describe, expect, it } from 'vitest';
import type { GameState, Piece } from '@asl/engine';
import { DEMO_VEHICLES_SCENARIO, newGame } from '@asl/content';
import { aslCoreModules, buildAttack, piecesModule, turnModule, withoutSecrets } from '@asl/rules';
import { sk1CoreModules, sk2CoreModules, sk3CoreModules } from '@asl/rules';
import { makeEngine } from '../../../packages/rules/test/fixtures';
import { drmHeadline, targetDrmRange, targetOwnDrms } from '../src/game/targetDrm';

/*
 * Any unit possessing a FT deducts one from the IFT resolution DR of any attack against it (SK1 4.2, ASLRB A22.4). The
 * engine applies it to that unit's own result, so the attack's DRM never shows it: the shot preview names it per unit.
 */
const unit = (id: string, defId: string, hex: string, side: string, tags: Piece['tags'] = {}): Piece => ({ id, defId, side, loc: { kind: 'hex', hex }, tags });
const held = (id: string, defId: string, by: string, side: string): Piece => ({ id, defId, side, loc: { kind: 'held', by }, tags: {} });

function preview(targets: Piece[]) {
  const { engine, state } = newGame(DEMO_VEHICLES_SCENARIO, 'target-drm', { los: 'grid' });
  const pieces = [unit('ge1', 'ge.467', 'yR5', 'ge'), ...targets];
  const env = engine.env({ ...state, pieces: Object.fromEntries(pieces.map((p) => [p.id, p])) } as GameState);
  const attack = { ...buildAttack(env, { units: ['ge1'], sw: [], target: 'yR4' }, 'prep', 'ge'), hindrance: 0, losBlind: true };
  const shared = withoutSecrets(env.explain('fire.drm', { attack }, 0)).value;
  return { shared, lines: targetOwnDrms(env, attack, shared), range: targetDrmRange(env, attack, shared) };
}

describe('the shot preview names a target\'s own DRM (SK1 4.2, ASLRB A22.4)', () => {
  it('names the squad holding the FT, with the DRM against it, and not the squad beside it', () => {
    const { shared, lines } = preview([unit('am1', 'am.666', 'yR4', 'am'), held('ft', 'am.FT', 'am1', 'am'), unit('am2', 'am.666', 'yR4', 'am')]);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('-1 vs FT possessor');
    expect(lines[0]).toContain(`DRM ${shared - 1 >= 0 ? '+' : ''}${shared - 1} vs it`);
  });

  it('says nothing when no target has a DRM of its own', () => {
    expect(preview([unit('am1', 'am.666', 'yR4', 'am')]).lines).toEqual([]);
  });

  it('never names a concealed target', () => {
    expect(preview([unit('am1', 'am.666', 'yR4', 'am', { concealed: true }), held('ft', 'am.FT', 'am1', 'am')]).lines).toEqual([]);
  });
});

describe('the shot preview headline gives the DRM as it falls on the targets', () => {
  it('a lone FT possessor: the headline takes his -1', () => {
    const { shared, range } = preview([unit('am1', 'am.666', 'yR4', 'am'), held('ft', 'am.FT', 'am1', 'am')]);
    expect(range).toEqual({ lo: shared - 1, hi: shared - 1 });
    expect(drmHeadline(range)).toBe(`${shared - 1 >= 0 ? '+' : ''}${shared - 1}`);
  });

  it('a FT possessor and a squad without one: the headline gives the spread', () => {
    const { shared, range } = preview([unit('am1', 'am.666', 'yR4', 'am'), held('ft', 'am.FT', 'am1', 'am'), unit('am2', 'am.666', 'yR4', 'am')]);
    expect(range).toEqual({ lo: shared - 1, hi: shared });
    expect(drmHeadline({ lo: -1, hi: 0 })).toBe('-1 to +0');
  });

  it('a concealed FT possessor counts at the shared DRM: nothing of his is disclosed', () => {
    const { shared, range } = preview([unit('am1', 'am.666', 'yR4', 'am', { concealed: true }), held('ft', 'am.FT', 'am1', 'am')]);
    expect(range).toEqual({ lo: shared, hi: shared });
  });

  it('every unit in an overstacked Location takes the overstacking DRM (ASLRB A5.131): the headline is one value with it', () => {
    // Four 4-6-7s and a crew in uQ4 (4½ squads, FRU 2): every one of them is fired on at -2.
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] },
      modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
      startPhase: 'PFPh',
      pieces: [
        ...['s1', 's2', 's3', 's4'].map((id) => ({ id, def: 'ge.467', side: 'ge', hex: 'uQ4' })),
        { id: 'c', def: 'ge.228c', side: 'ge', hex: 'uQ4' },
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ2' },
      ],
    }) as { engine: { env(s: GameState): Parameters<typeof targetDrmRange>[0] }; state: GameState };
    const env = engine.env({ ...state, attacker: 'ru' } as GameState);
    const attack = { ...buildAttack(env, { units: ['r'], sw: [], target: 'uQ4' }, 'prep', 'ru'), hindrance: 0, losBlind: true };
    const shared = withoutSecrets(env.explain('fire.drm', { attack }, 0)).value;
    const range = targetDrmRange(env, attack, shared);
    expect(range).toEqual({ lo: shared - 2, hi: shared - 2 });
  });
});
