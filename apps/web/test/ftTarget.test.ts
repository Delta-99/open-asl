import { describe, expect, it } from 'vitest';
import type { GameState, Piece } from '@asl/engine';
import { ASL_TESTBED_FLAME_SCENARIO, DEMO_VEHICLES_SCENARIO, fixtureActions, newGame } from '@asl/content';
import { CZ5_DEF, CZ5_DEF_ID, CZ_DEF, CZ_DEF_ID, FT_HIDDEN_VEHICLE, aslConcealmentModules, aslCoreModules, hiddenUnitsModule, piecesModule, redactState, sk2CoreModules, sk3CoreModules, turnModule, type FireDeclaration } from '@asl/rules';
import { sk1CoreModules } from '../../../packages/rules/src/sk1';
import { makeEngine, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { ftAfvHint, ftAfvTargets, ftUnseenTargets, isLoneFt, wheelDecl } from '../src/game/ftTarget';

/*
 * A Flamethrower attacks an AFV only when it "must predesignate the AFV as the target before making the attack": then the
 * attack is made on the HE & Flame To Kill table (SK4 4.2). An attack on the IFT never harms a Buttoned Up AFV, so where
 * the firer sees only enemy AFVs a lone FT's attack is a predesignated one.
 */
const unit = (id: string, defId: string, hex: string, side: string, tags: Piece['tags'] = {}): Piece => ({ id, defId, side, loc: { kind: 'hex', hex }, tags });
const held = (id: string, defId: string, by: string, side: string): Piece => ({ id, defId, side, loc: { kind: 'held', by }, tags: {} });

function envWith(pieces: Piece[]) {
  const { engine, state } = newGame(DEMO_VEHICLES_SCENARIO, 'ft-target', { los: 'grid' });
  const s: GameState = { ...state, pieces: Object.fromEntries(pieces.map((p) => [p.id, p])) };
  return engine.env(s);
}
const firer = [unit('sq', 'ge.467', 'yR5', 'ge'), held('ft', 'ge.FT', 'sq', 'ge')];
const ftOnly: FireDeclaration = { units: [], sw: ['ft'], target: 'yR4' };

describe('a lone Flamethrower at a hex holding only enemy AFVs (SK4 4.2)', () => {
  it('predesignates the one AFV it sees there', () => {
    const env = envWith([...firer, unit('t34', 'ru.T34M41', 'yR4', 'ru')]);
    expect(isLoneFt(env, ftOnly)).toBe(true);
    expect(ftAfvTargets(env, ftOnly, 'yR4', 'ge')).toEqual(['t34']);
  });

  it('offers no predesignation where enemy personnel are seen too, nor for a wreck', () => {
    expect(ftAfvTargets(envWith([...firer, unit('t34', 'ru.T34M41', 'yR4', 'ru'), unit('ru1', 'ru.447', 'yR4', 'ru')]), ftOnly, 'yR4', 'ge')).toEqual([]);
    expect(ftAfvTargets(envWith([...firer, unit('t34', 'ru.T34M41', 'yR4', 'ru', { wreck: true })]), ftOnly, 'yR4', 'ge')).toEqual([]);
  });

  it('lists every AFV when there are several, so the player picks one', () => {
    const env = envWith([...firer, unit('t1', 'ru.T34M41', 'yR4', 'ru'), unit('t2', 'ru.T34M43', 'yR4', 'ru')]);
    expect(ftAfvTargets(env, ftOnly, 'yR4', 'ge').sort()).toEqual(['t1', 't2']);
  });

  it('only a lone FT predesignates: the squad firing its own FP, or another SW, does not', () => {
    const env = envWith([...firer, unit('t34', 'ru.T34M41', 'yR4', 'ru')]);
    expect(ftAfvTargets(env, { units: ['sq'], sw: [], target: 'yR4' }, 'yR4', 'ge')).toEqual([]);
    expect(isLoneFt(env, { units: ['sq'], sw: ['ft'], target: 'yR4' })).toBe(false);
  });
});

describe('full ASL: a lone FT at what its side cannot see (Q&A to A22.34)', () => {
  const scenario = {
    firstSide: 'ge',
    sides: [
      { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
      { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
    ],
    forces: [{ id: 'ru', side: 'ru', units: [{ def: 'ru.T34M43', count: 1 }], setup: { kind: 'area', description: 'test', hexes: ['zK5'] } }],
    ssr: [{ module: 'hidden-units', params: { side: 'ru', quota: 1 }, text: 'HIP' }],
  };
  const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, hiddenUnitsModule];
  const bed = (more: PieceSpec[]) =>
    makeEngine({
      board: 'z',
      scenario: scenario as never,
      modules: ASL,
      startPhase: 'PFPh',
      counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF },
      terrain: { zK5: { terrain: 'woods' }, zK4: { terrain: 'woods' } },
      pieces: [{ id: 'sq', def: 'ge.228c', side: 'ge', hex: 'zK6' }, { id: 'ft', def: 'ge.FT', side: 'ge', heldBy: 'sq' }, ...more],
    });
  const decl: FireDeclaration = { units: [], sw: ['ft'], target: 'zK5' };

  it('a possible hidden vehicle at the card\'s hiding place, whether or not one is there; never elsewhere', () => {
    for (const more of [[{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'zK5', tags: { hip: true, vca: 0, ca: 0 } }], []] as PieceSpec[][]) {
      const { engine, state } = bed(more);
      const shown = engine.env(redactState(engine, state, 'ge'));
      expect(ftUnseenTargets(shown, decl, 'zK5', 'ge').map((u) => [u.vsVehicle, u.label])).toEqual([[FT_HIDDEN_VEHICLE, 'Flamethrower at a hidden vehicle (if any)']]);
      expect(ftUnseenTargets(shown, { ...decl, target: 'zK4' }, 'zK4', 'ge')).toEqual([]);
    }
  });

  it('the 5/8" "?" there', () => {
    const { engine, state } = bed([{ id: 'q', def: CZ5_DEF_ID, side: 'ru', hex: 'zK4' }, { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'zK4', tags: { concealed: true, vca: 0, ca: 0 } }]);
    const shown = engine.env(redactState(engine, state, 'ge'));
    const out = ftUnseenTargets(shown, { ...decl, target: 'zK4' }, 'zK4', 'ge');
    expect(out).toHaveLength(1);
    expect(out[0]!.label).toBe('Flamethrower at the 5/8" "?" (an AFV, if one is there)');
    // The firing side names its "?" as it sees it, and the engine accepts that name.
    expect(engine.env(state).query('fire.illegal', { decl: { ...decl, target: 'zK4', vsVehicle: out[0]!.vsVehicle }, mode: 'prep', side: 'ge' }, null)).toBeNull();
  });

  it('"Flamethrower at <AFV>": this target\'s Final TK# from the FT\'s hex, not the generic list (ASLRB C7.34, C7.344, C7.21)', () => {
    const at = (tags: PieceSpec['tags'], hex = 'zK5') => {
      const { engine, state } = bed([{ id: 't34', def: 'ru.T34M43', side: 'ru', hex, tags: { vca: 0, ca: 0, ...tags } }]);
      return ftAfvHint(engine.env(state), 'ft', 't34');
    };
    // zK6 is behind a T-34 facing hexspine 0: its rear, +1; CE +1.
    expect(at({ ce: true })).toMatch(/^Predesignate the AFV: Final TK# 10 vs its rear Target Facing from this hex \(TK 8, \+1 CE/);
    // Facing the FT (hexspine 3): its front, TK 8.
    expect(at({ vca: 3, ca: 3 })).toMatch(/^Predesignate the AFV: Final TK# 8 vs its front Target Facing from this hex/);
    // In the FT's own hex: a rear hit (D3.2).
    expect(at({}, 'zK6')).toMatch(/^Predesignate the AFV: Final TK# 9 \(from its own hex a rear hit/);
  });

  it('nothing in the Starter Kit', () => {
    const { engine, state } = makeEngine({ board: 'z', scenario: scenario as never, modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, hiddenUnitsModule], startPhase: 'PFPh', pieces: [{ id: 'sq', def: 'ge.228c', side: 'ge', hex: 'zK6' }, { id: 'ft', def: 'ge.FT', side: 'ge', heldBy: 'sq' }] });
    expect(ftUnseenTargets(engine.env(state), decl, 'zK5', 'ge')).toEqual([]);
  });
});

describe('the wheel offers the FT and MOL entries from the declared group, with or without a preview (ASLRB A22.611, A22.612; Q&A to A22.34)', () => {
  const build = (at: string): FireDeclaration => ({ units: [], sw: ['ft'], target: at });
  const on = { fireDecision: true, declared: true, selected: 1, lined: false };

  it('aims the declared group at the right-clicked hex: no previewed target needed', () => {
    expect(wheelDecl(on, build, 'yR4')).toEqual({ units: [], sw: ['ft'], target: 'yR4' });
    // As the wheel builds it, "Flamethrower at <AFV>" is there straight after the declaration.
    const env = envWith([...firer, unit('t34', 'ru.T34M41', 'yR4', 'ru')]);
    expect(ftAfvTargets(env, wheelDecl(on, build, 'yR4'), 'yR4', 'ge')).toEqual(['t34']);
  });

  it('none before the group is declared, with nothing selected, or with a Gun or PF shot lined up', () => {
    expect(wheelDecl({ ...on, declared: false }, build, 'yR4')).toBeNull();
    expect(wheelDecl({ ...on, selected: 0 }, build, 'yR4')).toBeNull();
    expect(wheelDecl({ ...on, lined: true }, build, 'yR4')).toBeNull();
    expect(wheelDecl({ ...on, fireDecision: false }, build, 'yR4')).toBeNull();
  });

  it('"Flamethrower at a hidden vehicle (if any)" on the wheel of every hex the engine lists it at, with or without a vehicle hidden there', () => {
    const g = newGame(ASL_TESTBED_FLAME_SCENARIO, 'ft-hidden-wheel');
    let s = g.state;
    for (const a of fixtureActions(g.engine, s, 'ft-hidden-afv')) s = g.engine.submit(s, a).state;
    const t34 = Object.values(s.pieces).find((p) => p.defId === 'ru.T34M41')!;
    const without: GameState = { ...s, pieces: Object.fromEntries(Object.entries(s.pieces).filter(([id]) => id !== t34.id)) };
    const lists = [s, without].map((st) => {
      const legal = g.engine.legalActions(st, 'ge').flatMap((a) => {
        const d = a['decl'] as FireDeclaration | undefined;
        return d?.vsVehicle === FT_HIDDEN_VEHICLE ? [d] : [];
      });
      const shown = g.engine.env(redactState(g.engine, st, 'ge'));
      // Each such target: the wheel of its hex, the FT alone declared, offers the entry.
      const offered = legal.map((d) => ftUnseenTargets(shown, wheelDecl(on, (at) => ({ units: [], sw: d.sw, target: at }), d.target), d.target, 'ge').map((u) => u.vsVehicle));
      return { targets: legal.map((d) => d.target), offered };
    });
    expect(lists[0]!.targets).toContain('uN10');
    expect(lists[0]!.offered.every((o) => o.includes(FT_HIDDEN_VEHICLE))).toBe(true);
    // The offer never depends on what is hidden (A12.1 footnote 18).
    expect(lists[1]).toEqual(lists[0]);
  });
});
