import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { PLATOONS_EXT, aslCoreModules, humanWaveState, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule } from '@asl/rules';
import { act, makeEngine, RU_VS_GE, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { hwAfvEntries, hwAfvEntriesAt, hwDeclareEntry, type HwDraft } from '../src/game/humanWave';

/*
 * The Human Wave with an AFV as the player is offered it (ASLRB D14.332): with the draft open, the T-34's wheel offers
 * "Human Wave with T-34 M41", ticking it; the declaration then carries it. Board u, Open Ground: the chain in uE3-uE5,
 * an 8-1 in uE4 with a T-34 M41 in Motion; a lone T-34 in uB2 with no ticked unit beneath it; the German target in uI4.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const CHAIN: PieceSpec[] = [
  { id: 'l', def: 'ru.L81', side: 'ru', hex: 'uE4' },
  { id: 'a1', def: 'ru.447', side: 'ru', hex: 'uE3' },
  { id: 'a2', def: 'ru.447', side: 'ru', hex: 'uE3' },
  { id: 'b1', def: 'ru.447', side: 'ru', hex: 'uE4' },
  { id: 'b2', def: 'ru.447', side: 'ru', hex: 'uE4' },
  { id: 'c1', def: 'ru.447', side: 'ru', hex: 'uE5' },
  { id: 'c2', def: 'ru.447', side: 'ru', hex: 'uE5' },
];
const UNITS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2', 'l'];
const game = () =>
  makeEngine({
    board: 'u',
    scenario: { ...RU_VS_GE, turns: 3 },
    modules: ASL,
    startPhase: 'MPh',
    seed: 'hw-afv-web',
    pieces: [...CHAIN, { id: 'v', def: 'ru.T34M41', side: 'ru', hex: 'uE4', tags: { vca: 1, ca: 1, motion: true } }, { id: 'w', def: 'ru.T34M41', side: 'ru', hex: 'uB2', tags: { vca: 0, ca: 0 } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uI4' }],
  }) as { engine: Engine; state: GameState };

describe('D14.332 on the wheel', () => {
  it('the T-34 with ticked units beneath it is offered and ticks; one with none is greyed with the reason; the declaration sends it', () => {
    const { engine, state } = game();
    const env = engine.env(state);
    const draft: HwDraft = { leader: 'l', units: UNITS, target: 'uI4', grain: 'a10' };
    const [e] = hwAfvEntries(env, 'ru', draft, ['l', 'b1', 'b2', 'v']);
    expect(e).toMatchObject({ disabled: null, label: expect.stringMatching(/^Human Wave with T-34 M41/) });
    expect(e!.hint).toMatch(/3 ticked units.*D14\.332/);
    expect(e!.draft.afv).toEqual(['v']);
    const [w] = hwAfvEntries(env, 'ru', draft, ['w']);
    expect(w!.disabled).toMatch(/beneath/);
    // Ticked: the entry unticks; the declaration carries the AFV and is legal.
    const [off] = hwAfvEntries(env, 'ru', e!.draft, ['v']);
    expect(off!.label).toMatch(/^Human Wave without T-34 M41/);
    const decl = hwDeclareEntry(env, 'ru', e!.draft);
    expect(decl.disabled).toBeNull();
    expect(decl.action).toMatchObject({ type: 'hw.declare', afv: ['v'] });
    const s = act(engine, state, decl.action as never).state;
    expect(humanWaveState(engine.env(s))!.afv).toMatchObject({ vehicles: ['v'] });
  });

  it('a platoon member, which may not start a move of its own, is offered by its hex all the same (D14.332)', () => {
    const { engine, state } = game();
    const s = { ...state, ext: { ...state.ext, [PLATOONS_EXT]: { next: 2, list: { p1: { id: 'p1', side: 'ru', members: ['v', 'w'] } } } } } as GameState;
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'v')).toBe(false);
    const draft: HwDraft = { leader: 'l', units: UNITS, target: 'uI4', grain: 'a10' };
    const [e] = hwAfvEntriesAt(engine.env(s), 'ru', draft, 'uE4');
    expect(e).toMatchObject({ disabled: null, label: expect.stringMatching(/^Human Wave with T-34 M41/) });
    expect(e!.draft.afv).toEqual(['v']);
    const [w] = hwAfvEntriesAt(engine.env(s), 'ru', draft, 'uB2');
    expect(w!.disabled).toMatch(/beneath/);
  });
});
