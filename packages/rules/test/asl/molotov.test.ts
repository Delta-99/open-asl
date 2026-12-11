import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { MOL_DFF, MOL_USED, molCheckDrm, molNeed } from '../../src/asl/molotov';
import { flamesAt } from '../../src/asl/fire';
import { simpleDeclarations } from '../../src/sk1/fire';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Molotov Cocktails against unarmored targets (ASLRB A22.6, A22.61, A22.611, A22.6111, A22.62): availability by special
 * rule, the MOL Check dr and its drm, the PBF/TPBF and hexside limits, the 4 FP added after every FP modification, SW use by
 * unit type, the phases, and the coloured dr of the attack's Original IFT DR.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const MOL_SSR = (side?: string) => ({ module: 'molotov', params: side ? { side } : {}, text: 'The Russians have MOL capability (A22.6)' });
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const ge = (hex = 'yM6', id = 'g'): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex });
const sq = (id = 'r', hex = 'yM7', tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def: 'ru.447', side: 'ru', hex, tags });
/** Russian PFPh (or `phase`), the `molotov` special rule for the Russians unless `ssr` says otherwise. */
const game = (o: { pieces: PieceSpec[]; dice?: number[]; terrain?: Record<string, Record<string, unknown>>; ssr?: unknown[]; modules?: RuleModule[]; phase?: string; first?: string; roads?: [string, string][]; ec?: string }) =>
  makeEngine({
    terrain: (o.terrain ?? {}) as never,
    pieces: o.pieces,
    scenario: { ...RU_VS_GE, firstSide: o.first ?? 'ru', ssr: (o.ssr ?? [MOL_SSR('ru')]) as never, ...(o.ec ? { ec: o.ec } : {}) } as never,
    modules: o.modules ?? ASL,
    startPhase: o.phase ?? 'PFPh',
    ...(o.roads ? { roadHexsides: o.roads } : {}),
    dice: o.dice ?? Array(40).fill(3),
  });
const fire = (engine: Engine, s: GameState, decl: Record<string, unknown>) => act(engine, s, { type: 'fire', decl: { units: [], sw: [], target: 'yM6', ...decl } });
const illegal = (engine: Engine, s: GameState, decl: Record<string, unknown>, mode = 'prep', side = 'ru') =>
  engine.env(s).query('fire.illegal', { decl: { units: [], sw: [], target: 'yM6', ...decl } as never, mode: mode as never, side }, null);

describe('A22.61: MOL only by special rule; any unpinned Good Order (or berserk) Personnel unit', () => {
  it('the special rule names the side; without it, or in the Starter Kit, refused', () => {
    const ok = game({ pieces: [sq(), ge()] });
    expect(illegal(ok.engine, ok.state, { units: ['r'], mol: 'r' })).toBeNull();
    const other = game({ pieces: [sq(), ge()], ssr: [MOL_SSR('ge')] });
    expect(illegal(other.engine, other.state, { units: ['r'], mol: 'r' })).toBe('This side has no Molotov Cocktails (ASLRB A22.61: by special rule only)');
    const every = game({ pieces: [sq(), ge()], ssr: [MOL_SSR()] });
    expect(illegal(every.engine, every.state, { units: ['r'], mol: 'r' })).toBeNull();
    const none = game({ pieces: [sq(), ge()], ssr: [] });
    expect(illegal(none.engine, none.state, { units: ['r'], mol: 'r' })).toMatch(/special rule only/);
    const sk = game({ pieces: [sq(), ge()], modules: SK });
    expect(illegal(sk.engine, sk.state, { units: ['r'], mol: 'r' })).toBe('No Molotov Cocktails in the Starter Kit (ASLRB A22.61: by special rule only)');
  });

  it('pinned and broken units refused (A7.8); a berserk one may (A22.61)', () => {
    const pinned = game({ pieces: [sq('r', 'yM7', { pinned: true }), ge()] });
    expect(illegal(pinned.engine, pinned.state, { units: ['r'], mol: 'r' })).toBe('A pinned unit cannot use a MOL (ASLRB A7.8)');
    const broken = game({ pieces: [sq('r', 'yM7', { broken: true }), ge()] });
    expect(illegal(broken.engine, broken.state, { units: ['r'], mol: 'r' })).toBe('r is not in Good Order');
    const berserk = game({ pieces: [sq('r', 'yM7', { berserk: true }), ge()] });
    expect(illegal(berserk.engine, berserk.state, { units: ['r'], mol: 'r' })).not.toMatch(/Good Order|MOL/);
  });
});

describe('A22.611: the MOL Check dr ≤ 3, +1 HS/crew, +2 SMC, +1 CX, +1 vs a non-AFV; no leadership modifier (A22.62)', () => {
  it('the drm and the need by unit type', () => {
    const { engine, state } = game({ pieces: [sq(), sq('cx', 'yM7', { cx: true }), { id: 'h', def: 'ru.247', side: 'ru', hex: 'yM8' }, { id: 'l', def: 'ru.L91', side: 'ru', hex: 'yM7' }, ge()] });
    const env = engine.env(state);
    expect(molCheckDrm(env, 'r', false)).toEqual({ drm: 1, notes: ['+1 vs non-AFV'] });
    expect(molNeed(molCheckDrm(env, 'r', false).drm)).toBe(2);
    expect(molCheckDrm(env, 'r', true)).toEqual({ drm: 0, notes: [] });
    expect(molCheckDrm(env, 'cx', false).drm).toBe(2);
    expect(molCheckDrm(env, 'h', false)).toEqual({ drm: 2, notes: ['+1 half-squad', '+1 vs non-AFV'] });
    // A SMC needs dr ≤ 0 against a non-AFV: he can never pass, and is not offered it.
    expect(molNeed(molCheckDrm(env, 'l', false).drm)).toBe(0);
    expect(illegal(engine, state, { units: ['r'], mol: 'l' })).toBe('l cannot pass the MOL Check against this target: it needs dr ≤ 0 (ASLRB A22.611)');
  });

  it('a squad passes on dr 2 (2 + 1 = 3): 4 FP PBF doubled to 8, then +4 = 12; the leader directing still modifies the IFT DR', () => {
    const { engine, state } = game({ pieces: [sq(), { id: 'l', def: 'ru.L81', side: 'ru', hex: 'yM7' }, ge()], dice: [2, 5, 4, ...Array(20).fill(3)] });
    const r = fire(engine, state, { units: ['r'], mol: 'r', directors: ['l'] });
    expect(ev(r, 'asl.mol.check')[0]).toMatchObject({ unit: 'r', dr: 2, drm: 1, final: 3, passed: true });
    const atk = ev(r, 'sk1.fire.attack')[0]!;
    expect(atk).toMatchObject({ fp: 12, column: 12, attack: { parts: ['r'], mol: 'r' } });
    expect(JSON.stringify(atk['fpExplain'])).toContain('+4 MOL, after all modification (ASLRB A22.611)');
    expect(JSON.stringify(atk['explain'])).toMatch(/leader/i);
    expect(r.state.pieces['r']!.tags['fire']).toBe('prep');
    expect(r.state.pieces['r']!.tags['firedSw']).toBe(true);
    expect(r.state.pieces['r']!.tags[MOL_USED]).toBe(true);
  });

  it('a squad that fails (3 + 1 = 4) still attacks with its own FP (Mandatory FG), no MOL', () => {
    const { engine, state } = game({ pieces: [sq(), ge()], dice: [3, 5, 4, ...Array(20).fill(3)] });
    const r = fire(engine, state, { units: ['r'], mol: 'r' });
    expect(ev(r, 'asl.mol.check')[0]).toMatchObject({ passed: false, final: 4 });
    expect(ev(r, 'sk1.fire.attack')[0]).toMatchObject({ fp: 8, column: 8 });
    expect((ev(r, 'sk1.fire.attack')[0]!['attack'] as Record<string, unknown>)['mol']).toBeUndefined();
    expect(r.state.pieces['r']!.tags['firedSw']).toBe(true);
  });

  it('an Opportunity Firer throws in the AFPh at full FP (A7.25): 4 × 2 + 4 = 12', () => {
    const { engine, state } = game({ pieces: [sq('r', 'yM7', { fire: 'opp', oppFirer: true }), ge()], phase: 'AFPh', dice: [1, 5, 4, ...Array(20).fill(3)] });
    const r = fire(engine, state, { units: ['r'], mol: 'r' });
    expect(ev(r, 'sk1.fire.attack')[0]).toMatchObject({ fp: 12 });
  });

  it('the 4 is never modified: Advancing Fire halves the squad only (4 × 2 ½ = 4, + 4 = 8)', () => {
    const { engine, state } = game({ pieces: [sq(), ge()], phase: 'AFPh', dice: [1, 5, 4, ...Array(20).fill(3)] });
    const r = fire(engine, state, { units: ['r'], mol: 'r' });
    expect(ev(r, 'sk1.fire.attack')[0]).toMatchObject({ fp: 8 });
  });
});

describe('A22.611, A7.353: a HS, crew or SMC attacks with the MOL alone; a squad must add its own FP and fires no other SW', () => {
  const hs = (hex = 'yM7'): PieceSpec => ({ id: 'h', def: 'ru.247', side: 'ru', hex });

  it('a HS passing attacks with 4 FP; with its own FP added, refused', () => {
    const { engine, state } = game({ pieces: [hs(), ge()], dice: [1, 5, 4, ...Array(20).fill(3)] });
    expect(illegal(engine, state, { units: ['h'], mol: 'h' })).toBe('A half-squad making a MOL Check attacks with the MOL alone, at the cost of its own FP (ASLRB A7.353; SW Chart note B)');
    const r = fire(engine, state, { mol: 'h' });
    expect(ev(r, 'sk1.fire.attack')[0]).toMatchObject({ fp: 4, attack: { parts: [], mol: 'h' } });
    expect(r.state.pieces['h']!.tags['fire']).toBe('prep');
    expect(r.state.pieces['h']!.tags['ownFpForfeit']).toBe(true);
  });

  it('a HS failing does not attack at all; the rest of its FG still does (A22.611)', () => {
    const alone = game({ pieces: [hs(), ge()], dice: [3, 5, 4] });
    const a = fire(alone.engine, alone.state, { mol: 'h' });
    expect(ev(a, 'asl.mol.check')[0]).toMatchObject({ passed: false });
    expect(ev(a, 'sk1.fire.attack')).toEqual([]);
    expect(a.state.pieces['h']!.tags['fire']).toBe('prep');
    const fg = game({ pieces: [hs(), sq(), ge()], dice: [3, 5, 4, ...Array(20).fill(3)] });
    const b = fire(fg.engine, fg.state, { units: ['r'], mol: 'h' });
    expect(ev(b, 'sk1.fire.attack')[0]).toMatchObject({ fp: 8, attack: { parts: ['r'] } });
    expect(b.state.pieces['h']!.tags['fire']).toBe('prep');
  });

  it('a squad must add its own FP, may fire no SW with the MOL, nor any other SW that phase', () => {
    const { engine, state } = game({ pieces: [sq(), { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 'r' }, sq('r2'), ge()], dice: [1, 5, 4, ...Array(20).fill(3)] });
    expect(illegal(engine, state, { mol: 'r' })).toBe('A squad making a MOL Check must add its own FP (ASLRB A22.611, A7.55)');
    expect(illegal(engine, state, { units: ['r'], sw: ['lmg'], mol: 'r' })).toBe('A squad making a MOL Check may not fire any other SW (ASLRB A22.611)');
    const r = fire(engine, state, { units: ['r', 'r2'], mol: 'r' });
    expect(illegal(engine, r.state, { sw: ['lmg'], target: 'yM5' })).toBe('r made a MOL Check this phase and may fire no other SW (ASLRB A22.611)');
    // Off as the phase ends.
    let s = r.state;
    while (s.phase === 'PFPh') s = act(engine, s, { type: 'endPhase' }).state;
    expect(s.pieces['r']!.tags[MOL_USED]).toBeUndefined();
  });

  it('a unit that used a SW this phase may not make a MOL Check', () => {
    const { engine, state } = game({ pieces: [sq(), { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 'r' }, ge(), ge('yM5', 'g2')], dice: Array(40).fill(3) });
    const r = fire(engine, state, { sw: ['lmg'], target: 'yM5' });
    expect(illegal(engine, r.state, { units: ['r'], mol: 'r' })).toBe('r has used a SW this phase: a MOL Check is a SW use (ASLRB A22.611, A7.353)');
  });

  it('leadership never modifies an attack whose only FP is the MOL (A22.62)', () => {
    const { engine, state } = game({ pieces: [hs(), { id: 'l', def: 'ru.L81', side: 'ru', hex: 'yM7' }, ge()] });
    expect(illegal(engine, state, { mol: 'h', directors: ['l'] })).toBe('Leadership does not modify an attack whose only FP is the MOL (ASLRB A22.62)');
  });
});

describe('A22.611: PBF or TPBF only, not through an orchard or connected woods hexside [EXC: a road hexside]', () => {
  it('two hexes away refused (A7.22: no Long Range MOL)', () => {
    const { engine, state } = game({ pieces: [sq('r', 'yM8'), ge()] });
    expect(illegal(engine, state, { units: ['r'], mol: 'r' })).toBe('A MOL is thrown only in a PBF or TPBF attack: at an ADJACENT Location or its own (ASLRB A22.611)');
    expect(illegal(engine, state, { units: ['r'] })).toBeNull();
  });

  it('orchard to orchard and woods to woods refused; across a road hexside allowed; one orchard alone allowed', () => {
    const orchards = game({ pieces: [sq(), ge()], terrain: { yM6: { terrain: 'orchard' }, yM7: { terrain: 'orchard' } } });
    expect(illegal(orchards.engine, orchards.state, { units: ['r'], mol: 'r' })).toBe('A MOL cannot be thrown through an orchard hexside shared by two orchard hexes (ASLRB A22.611)');
    // Connected: the woods depiction reaches the common hexside from both hexes (Q&A to A22.611); here it touches every side.
    const all = [0, 1, 2, 3, 4, 5];
    const woods = game({ pieces: [sq(), ge()], terrain: { yM6: { terrain: 'woods', bypassBlocked: all }, yM7: { terrain: 'woods', bypassBlocked: all } } });
    expect(illegal(woods.engine, woods.state, { units: ['r'], mol: 'r' })).toBe('A MOL cannot be thrown through a woods hexside shared by two connected woods hexes (ASLRB A22.611)');
    // Woods whose depiction stops short of the hexside are not connected.
    const apart = game({ pieces: [sq(), ge()], terrain: { yM6: { terrain: 'woods' }, yM7: { terrain: 'woods' } } });
    expect(illegal(apart.engine, apart.state, { units: ['r'], mol: 'r' })).toBeNull();
    const road = game({ pieces: [sq(), ge()], terrain: { yM6: { terrain: 'woods', features: ['road'], bypassBlocked: all }, yM7: { terrain: 'woods', features: ['road'], bypassBlocked: all } }, roads: [['yM6', 'yM7']] });
    expect(illegal(road.engine, road.state, { units: ['r'], mol: 'r' })).toBeNull();
    const one = game({ pieces: [sq(), ge()], terrain: { yM6: { terrain: 'orchard' } } });
    expect(illegal(one.engine, one.state, { units: ['r'], mol: 'r' })).toBeNull();
  });
});

describe('A22.611: no MOL Check in SFF or FPF, nor in Final Fire after one in Defensive First Fire', () => {
  it('SFF and FPF refused', () => {
    const { engine, state } = game({ pieces: [sq(), ge()] });
    for (const mode of ['subsequentFirst', 'fpf']) expect(illegal(engine, state, { units: ['r'], mol: 'r' }, mode)).toBe('A MOL Check cannot be made in Subsequent First Fire or FPF (ASLRB A22.611)');
  });

  it('a DFF MOL Check bars that unit in the DFPh, not its FG mate; both gone in the next Player Turn, when it may throw again', () => {
    // German MPh: the 4-6-7 moves yM5 → yM6, beside the Russians in yM7.
    const { engine, state } = game({ pieces: [sq(), sq('r2'), ge('yM5')], first: 'ge', phase: 'MPh', dice: [1, 6, 5, ...Array(200).fill(4)] });
    let s = act(engine, state, { type: 'move.start', units: ['g'] }).state;
    while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.step', to: 'yM6' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    // Offered to the defender: the MOL with the FG.
    expect(JSON.stringify(engine.legalActions(s, 'ru'))).toContain('"mol":"r"');
    s = act(engine, s, { type: 'defFire', decl: { units: ['r', 'r2'], sw: [], target: 'yM6', mol: 'r' } }).state;
    expect(s.pieces['r']!.tags[MOL_DFF]).toBe(true);
    const play = (until: (x: GameState) => boolean) => {
      for (let i = 0; i < 200 && !until(s); i++) {
        const d = engine.currentDecision(s)!;
        const options = engine.legalActions(s, d.owner);
        s = engine.submit(s, options.find((x) => x.type === 'endPhase') ?? options.find((x) => x.type === 'defPass') ?? options.find((x) => x.type === 'move.end') ?? options[0]!).state;
      }
    };
    play((x) => x.phase === 'DFPh');
    expect(s.phase).toBe('DFPh');
    expect(s.pieces['g']!.loc).toEqual({ kind: 'hex', hex: 'yM6' });
    {
      expect(illegal(engine, s, { units: ['r', 'r2'], mol: 'r' }, 'final')).toBe('r made a MOL Check in Defensive First Fire: none in Final Fire (ASLRB A22.611)');
      expect(illegal(engine, s, { units: ['r', 'r2'], mol: 'r2' }, 'final')).toBeNull();
    }
    play((x) => x.attacker === 'ru' && x.phase === 'PFPh');
    expect([s.attacker, s.phase]).toEqual(['ru', 'PFPh']);
    expect(s.pieces['r']!.tags[MOL_DFF]).toBeUndefined();
    expect(s.pieces['r']!.tags[MOL_USED]).toBeUndefined();
    expect(illegal(engine, s, { units: ['r'], mol: 'r' })).toBeNull();
  });
});

describe('A22.6111: the coloured dr of the attack', () => {
  it('a coloured 6: the thrower breaks, its FP and the MOL voided, the FG attacks on the same DR; a Flame in its woods Location', () => {
    // MOL Check dr 1; IFT DR white 2, coloured 6.
    const { engine, state } = game({ pieces: [sq(), sq('r2'), ge()], terrain: { yM7: { terrain: 'woods' } }, dice: [1, 2, 6, ...Array(20).fill(4)] });
    const r = fire(engine, state, { units: ['r', 'r2'], mol: 'r' });
    // Declared 4 + 4 doubled + 4 = 20; voided to r2's 8.
    const atk = ev(r, 'sk1.fire.attack')[0]!;
    expect(atk).toMatchObject({ fp: 8, column: 8, dr: [2, 6] });
    expect(ev(r, 'asl.mol.coloured')[0]).toMatchObject({ thrower: 'r', colored: 6, breaks: true, flame: { loc: 'yM7', placed: true } });
    expect(r.state.pieces['r']!.tags['broken']).toBe(true);
    expect(flamesAt(engine.env(r.state), 'yM7')).toHaveLength(1);
    expect(r.state.pieces['r2']!.tags['broken']).toBeUndefined();
  });

  it('a lone squad thrower on a coloured 6: no attack is left; a berserk thrower is unaffected (Q&A to A15.42 & A22.6111)', () => {
    const lone = game({ pieces: [sq(), ge()], dice: [1, 2, 6, ...Array(20).fill(4)] });
    const a = fire(lone.engine, lone.state, { units: ['r'], mol: 'r' });
    expect(ev(a, 'sk1.fire.attack')[0]).toMatchObject({ fp: 0, column: null });
    expect(ev(a, 'sk1.fire.result')).toEqual([]);
    expect(a.state.pieces['r']!.tags['broken']).toBe(true);
    // A berserk unit fires in the AFPh (ASLRB A15.432).
    const berserk = game({ pieces: [sq('r', 'yM7', { berserk: true }), ge()], phase: 'AFPh', dice: [1, 2, 6, ...Array(20).fill(4)] });
    const b = fire(berserk.engine, berserk.state, { units: ['r'], mol: 'r' });
    expect(ev(b, 'asl.mol.coloured')[0]).toMatchObject({ breaks: false });
    expect(b.state.pieces['r']!.tags['broken']).toBeUndefined();
  });

  it('a coloured 1: a Flame in the target Location if burnable; none in open ground; Wet EC -2 on a white 2 stops it (the EX)', () => {
    const woods = game({ pieces: [sq(), ge()], terrain: { yM6: { terrain: 'woods' } }, dice: [1, 5, 1, ...Array(20).fill(4)] });
    const r = fire(woods.engine, woods.state, { units: ['r'], mol: 'r' });
    expect(ev(r, 'asl.mol.coloured')[0]).toMatchObject({ colored: 1, breaks: false, flame: { loc: 'yM6', placed: true } });
    expect(flamesAt(woods.engine.env(r.state), 'yM6')).toHaveLength(1);
    const open = game({ pieces: [sq(), ge()], dice: [1, 5, 1, ...Array(20).fill(4)] });
    const o = fire(open.engine, open.state, { units: ['r'], mol: 'r' });
    expect(ev(o, 'asl.mol.coloured')[0]).toMatchObject({ flame: null });
    const wet = game({ pieces: [sq(), ge()], terrain: { yM6: { terrain: 'woods' } }, ec: 'wet', dice: [1, 2, 1, ...Array(20).fill(4)] });
    const w = fire(wet.engine, wet.state, { units: ['r'], mol: 'r' });
    expect(ev(w, 'asl.mol.coloured')[0]).toMatchObject({ flame: { loc: 'yM6', white: 2, drm: -2, placed: false } });
    expect(flamesAt(wet.engine.env(w.state), 'yM6')).toHaveLength(0);
  });

  it('in a Fortified Building Location the white dr takes -1 (B23.94 EXC MOL), shown and revealed only when it decides', async () => {
    const { fortifiedModule, fortifiedRevealed } = await import('../../src');
    const fort = (white: number) => {
      const g0 = makeEngine({
        terrain: { yM6: { terrain: 'building-wood', buildingId: 'b6' } } as never,
        pieces: [sq(), ge()],
        scenario: { ...RU_VS_GE, firstSide: 'ru', ssr: [MOL_SSR('ru')] as never },
        modules: [...ASL, fortifiedModule],
        startPhase: 'PFPh',
        dice: [1, white, 1, ...Array(20).fill(4)],
      });
      const state = { ...g0.state, ext: { ...g0.state.ext, 'sk1.fortified': { side: 'ge', buildings: ['b6'], revealed: [], locations: ['yM6'], revealedLocs: [] } } };
      return { engine: g0.engine, r: fire(g0.engine, state, { units: ['r'], mol: 'r' }) };
    };
    // White 1 (TPBF of the EX aside): 1 - 1 = 0, no Flame; the -1 decided it, so it is shown and the Location revealed.
    const one = fort(1);
    expect(ev(one.r, 'asl.mol.coloured')[0]).toMatchObject({ flame: { loc: 'yM6', white: 1, drm: -1, explain: ['-1 Fortified Building (ASLRB B23.94)'], placed: false } });
    expect(fortifiedRevealed(one.engine.env(one.r.state), 'yM6')).toBe(true);
    // White 2: a Flame either way; the Flame does not show the -1 (the IFT attack's own TEM may reveal it on its own terms).
    const two = fort(2);
    expect(ev(two.r, 'asl.mol.coloured')[0]).toMatchObject({ flame: { loc: 'yM6', white: 2, drm: 0, explain: [], placed: true } });
  });

  it('the attack DR is always made (A14.1: a coloured 6 or 1 is a game result)', () => {
    // A 1 FP attack could do nothing to a broken unit beside it; with a MOL the DR is rolled all the same.
    const { engine, state } = game({ pieces: [{ id: 'h', def: 'ru.247', side: 'ru', hex: 'yM7' }, ge()], dice: [1, 6, 6, ...Array(20).fill(4)] });
    const r = fire(engine, state, { mol: 'h' });
    expect(ev(r, 'sk1.fire.noDr')).toEqual([]);
    expect(ev(r, 'asl.mol.coloured')).toHaveLength(1);
  });
});

describe('the MOL offered: legal() and simpleDeclarations', () => {
  it('each capable unit with its stack, a HS alone too; none without the special rule; never at two hexes', () => {
    const { engine, state } = game({ pieces: [sq(), { id: 'h', def: 'ru.247', side: 'ru', hex: 'yM7' }, ge(), ge('yM9', 'g2')] });
    const decls = simpleDeclarations(engine.env(state), 'ru', ['yM6', 'yM9'], 'prep');
    const mols = decls.filter((d) => d.mol !== undefined).map((d) => JSON.stringify(d));
    expect(mols).toContain(JSON.stringify({ units: ['h', 'r'], sw: [], target: 'yM6', mol: 'r' }));
    expect(mols).toContain(JSON.stringify({ units: ['r'], sw: [], target: 'yM6', mol: 'h' }));
    expect(mols).toContain(JSON.stringify({ units: [], sw: [], target: 'yM6', mol: 'h' }));
    expect(mols.some((m) => m.includes('yM9'))).toBe(false);
    expect(JSON.stringify(engine.legalActions(state, 'ru'))).toContain('"mol":"h"');
    const none = game({ pieces: [sq(), ge()], ssr: [] });
    expect(JSON.stringify(none.engine.legalActions(none.state, 'ru'))).not.toContain('"mol"');
  });
});

describe('across turns: a MOL thrower fires and moves normally in its next Player Turn', () => {
  it('a PFPh MOL attack; at every later Player Turn start no MOL state is left; the thrower may throw again', () => {
    const { engine, state } = game({ pieces: [sq(), ge()], dice: [1, 5, 4, ...Array(600).fill(5)] });
    let s = act(engine, state, { type: 'fire', decl: { units: ['r'], sw: [], target: 'yM6', mol: 'r' } as never }).state;
    expect(s.pieces['r']!.tags[MOL_USED]).toBe(true);
    let turns = 0;
    let last = `${s.turn}:${s.attacker}`;
    for (let i = 0; i < 400 && turns < 2; i++) {
      const d = engine.currentDecision(s)!;
      const options = engine.legalActions(s, d.owner);
      s = engine.submit(s, options.find((x) => x.type === 'endPhase') ?? options.find((x) => x.type === 'defPass') ?? options.find((x) => x.type === 'move.end') ?? options[0]!).state;
      const now = `${s.turn}:${s.attacker}`;
      if (now !== last) {
        turns++;
        last = now;
        for (const p of Object.values(s.pieces)) {
          expect(p.tags[MOL_USED], p.id).toBeUndefined();
          expect(p.tags[MOL_DFF], p.id).toBeUndefined();
        }
      }
    }
    expect(turns).toBe(2);
    while (!(s.attacker === 'ru' && s.phase === 'PFPh')) {
      const d = engine.currentDecision(s)!;
      const options = engine.legalActions(s, d.owner);
      s = engine.submit(s, options.find((x) => x.type === 'endPhase') ?? options.find((x) => x.type === 'defPass') ?? options.find((x) => x.type === 'move.end') ?? options[0]!).state;
    }
    expect(s.pieces['r']!.tags['fire']).toBeUndefined();
    expect(illegal(engine, s, { units: ['r'], mol: 'r' })).toBeNull();
  });
});

describe('Q1: who throws the MOL, chosen on the map with each unit\'s need', () => {
  it('each unit in the FG\'s Location with its declaration and need; one that cannot pass greyed with the reason', async () => {
    const { molThrowerChoices } = await import('../../src/asl/molotov');
    const { engine, state } = game({ pieces: [sq(), { id: 'h', def: 'ru.247', side: 'ru', hex: 'yM7' }, { id: 'l', def: 'ru.L91', side: 'ru', hex: 'yM7' }, ge()] });
    const choices = molThrowerChoices(engine.env(state), { units: ['h', 'r'], sw: [], target: 'yM6' }, 'prep', 'ru');
    expect(choices.map((c) => [c.unit, c.need, c.why])).toEqual([
      ['h', 1, null],
      ['l', 0, 'l cannot pass the MOL Check against this target: it needs dr ≤ 0 (ASLRB A22.611)'],
      ['r', 2, null],
    ]);
    expect(choices[0]!.decl).toEqual({ units: ['r'], sw: [], target: 'yM6', mol: 'h' });
    expect(choices[2]!.decl).toEqual({ units: ['h', 'r'], sw: [], target: 'yM6', mol: 'r' });
  });
});
