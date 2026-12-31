import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, VBM, aslConcealmentModules, aslCoreModules, dcThrowTargetIllegal, dcThrowerChoices, fortCounters, inPillboxCa, pillboxAt, piecesModule, turnModule, type FortPlacement, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * The Thrown DC (ASLRB A23.6, A23.61, A23.62, A23.63; A23.1, A23.2, A23.4, A23.41; B24.11, B25.13, B26.45, B26.51): the
 * declaration and its refusals, the two attacks with their own DR, who each attacks, the DRM, malfunction, the X#, SW use,
 * Residual FP and the "?" loss; the Starter Kit has none.
 *
 * The fixture IFT's 30 column: Final DR 8 is a 1KIA, 9 a K/2, 10 a K/1, 11 a 2MC, 12 a 1MC, 13 a NMC, 14 a PTC.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const RU_DC = { 'ru.DC': { id: 'ru.DC', nationality: 'ru', kind: 'sw', type: 'DC', fp: 30, range: 1, pp: 1, x: 12 } } as never;
const LEVELS = { upper: 1 as const, stairwell: 'inherent' as const };
/** A two-level house (uK4, uK5), a hill one level up (uO5), and woods. */
const TERRAIN: Record<string, HexTerrainSpec> = {
  uK4: { terrain: 'building-stone', buildingId: 'u-B16', building: LEVELS, obstacleHeight: 1.5 },
  uK5: { terrain: 'building-stone', buildingId: 'u-B16', building: LEVELS, obstacleHeight: 1.5 },
};

const testModule: RuleModule = {
  id: 'test.dcThrown',
  install(r) {
    r.action<Action & { fortSide: string; counters: FortPlacement[] }>({
      type: 'test.fortPlace',
      decisionKinds: ['phase', 'firstFire'],
      resolve(ctx, a) {
        const n = fortCounters(ctx).length;
        ctx.emit('asl.fort.placed', { side: a.fortSide, counters: a.counters.map((c, i) => ({ ...c, id: `${a.fortSide}.fort${n + i + 1}`, side: a.fortSide })) });
      },
    });
    r.action<Action & { id: string; hex: string; wire?: 'on' | 'beneath'; sub?: 'pb' }>({
      type: 'test.teleport',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        ctx.emit('piece.moved', { id: a.id, loc: { kind: 'hex', hex: a.hex, ...(a.sub ? { sub: a.sub } : {}), ...(a.wire ? { pos: { wire: a.wire } } : {}) } });
      },
    });
  },
};

interface Opts {
  pieces: PieceSpec[];
  dice?: number[];
  phase?: string;
  first?: 'ge' | 'ru';
  terrain?: Record<string, HexTerrainSpec>;
  modules?: RuleModule[];
  concealment?: boolean;
  extra?: RuleModule[];
}
export function game(o: Opts) {
  return makeEngine({
    board: 'u',
    terrain: { ...TERRAIN, ...(o.terrain ?? {}) },
    scenario: { ...RU_VS_GE, firstSide: o.first ?? 'ge' },
    modules: o.modules ?? (o.concealment ? [...ASL, ...aslConcealmentModules] : ASL),
    counters: { [CZ_DEF_ID]: CZ_DEF, ...(RU_DC as object) } as never,
    extra: [testModule, ...(o.extra ?? [])],
    pieces: o.pieces,
    startPhase: o.phase ?? 'PFPh',
    dice: [...(o.dice ?? []), ...Array(80).fill(3)],
  });
}
const ge = (id: string, hex: string, def = 'ge.467', tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def, side: 'ge', hex, tags });
const ru = (id: string, hex: string, def = 'ru.447', tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def, side: 'ru', hex, tags });
const dc = (id: string, by: string, side = 'ge'): PieceSpec => ({ id, def: side === 'ge' ? 'ge.DC' : 'ru.DC', side, heldBy: by });
const ev = (events: LoggedEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const labels = (p: Record<string, unknown>) => ((p['explain'] as { label?: string }[] | undefined) ?? []).map((n) => n.label ?? '');
const throwDecl = (thrower: string, dcId: string, target: string, more: Record<string, unknown> = {}) => ({ units: [], sw: [dcId], target, dcThrow: thrower, ...more });
const illegal = (engine: Engine, s: GameState, decl: Record<string, unknown>, mode = 'prep', side = 'ge', moving?: string[]) =>
  engine.env(s).query('fire.illegal', { decl: decl as never, mode: mode as never, side, ...(moving ? { moving } : {}) }, null);
const fire = (engine: Engine, s: GameState, decl: Record<string, unknown>) => act(engine, s, { type: 'fire', decl });
const endPhase = (engine: Engine, s: GameState) => act(engine, s, { type: 'endPhase' }).state;

/** The German 4-6-7 `g` in uM5 with a DC and a LMG, a second 4-6-7 `g2` with it; the Russian 4-4-7 `r` in uM6. */
const BASE = (more: PieceSpec[] = []): PieceSpec[] => [ge('g', 'uM5'), dc('dc', 'g'), { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g' }, ge('g2', 'uM5'), ru('r', 'uM6'), ru('rfar', 'uA1'), ...more];

describe('A23.6: no Thrown DC in the Starter Kit', () => {
  it('SK1/SK4 4.3 have a DC only Placed: the declaration is refused', () => {
    const { engine, state } = game({ pieces: BASE(), modules: SK });
    expect(illegal(engine, state, throwDecl('g', 'dc', 'uM6'))).toBe('No Thrown DC in the Starter Kit: a DC is only Placed (SK1/SK4 4.3)');
  });
});

describe('A23.6: who may Throw a DC', () => {
  it('an unpinned Good Order squad possessing it may; pinned and broken may not; it must possess that DC', () => {
    const { engine, state } = game({ pieces: BASE() });
    expect(illegal(engine, state, throwDecl('g', 'dc', 'uM6'))).toBeNull();
    expect(illegal(engine, state, throwDecl('g2', 'dc', 'uM6'))).toBe('g2 possesses no such DC');
    const pinned = game({ pieces: [ge('g', 'uM5', 'ge.467', { pinned: true }), dc('dc', 'g'), ru('r', 'uM6')] });
    expect(illegal(pinned.engine, pinned.state, throwDecl('g', 'dc', 'uM6'))).toBe('A pinned unit may not Throw a DC (ASLRB A23.6, A7.8)');
    const broken = game({ pieces: [ge('g', 'uM5', 'ge.467', { broken: true }), dc('dc', 'g'), ru('r', 'uM6')] });
    expect(illegal(broken.engine, broken.state, throwDecl('g', 'dc', 'uM6'))).toMatch(/not in Good Order/);
  });

  it('a berserk unit may Throw (A15.431), in the AFPh; never in its PFPh, when it must charge (A15.432)', () => {
    const pieces = [ge('g', 'uM5', 'ge.467', { berserk: true }), dc('dc', 'g'), ru('r', 'uM6')];
    const afph = game({ pieces, phase: 'AFPh' });
    expect(illegal(afph.engine, afph.state, throwDecl('g', 'dc', 'uM6'), 'advancing')).toBeNull();
    const pfph = game({ pieces });
    expect(illegal(pfph.engine, pfph.state, throwDecl('g', 'dc', 'uM6'))).toMatch(/A15.432/);
  });

  it('A23.1: alone, undirected; a leader who throws directs nothing', () => {
    const { engine, state } = game({ pieces: BASE([{ id: 'l', def: 'ge.L91', side: 'ge', hex: 'uM5' }]) });
    expect(illegal(engine, state, throwDecl('g', 'dc', 'uM6', { units: ['g2'] }))).toBe('A Thrown DC attacks alone: no other FP may combine with it (ASLRB A23.1)');
    expect(illegal(engine, state, throwDecl('g', 'dc', 'uM6', { sw: ['dc', 'lmg'] }))).toMatch(/A23.1/);
    expect(illegal(engine, state, throwDecl('g', 'dc', 'uM6', { directors: ['l'] }))).toBe('Leadership does not modify a DC attack (ASLRB A23.1)');
  });

  it('A22.3: one FT/DC per Player Turn; a HS that fired its own FP may not then use its DC (A7.352)', () => {
    const used = game({ pieces: [ge('g', 'uM5', 'ge.467', { ftDcUsed: 'ft' }), dc('dc', 'g'), ru('r', 'uM6')] });
    expect(illegal(used.engine, used.state, throwDecl('g', 'dc', 'uM6'))).toMatch(/A22.3/);
    const hs = game({ pieces: [ge('h', 'uM5', 'ge.247', { fire: 'prep' }), dc('dc', 'h'), ru('r', 'uM6')] });
    expect(illegal(hs.engine, hs.state, throwDecl('h', 'dc', 'uM6'))).toBe('h has already fired this Player Turn');
    // A squad that fired its own FP this phase may still Throw (A23.2).
    const sq = game({ pieces: [ge('g', 'uM5', 'ge.467', { fire: 'prep' }), dc('dc', 'g'), ru('r', 'uM6')] });
    expect(illegal(sq.engine, sq.state, throwDecl('g', 'dc', 'uM6'))).toBeNull();
  });
});

describe('A23.6, A23.61: where a DC may be Thrown', () => {
  it('ADJACENT only; never into its own Location (A23.61); never a full level up', () => {
    const { engine, state } = game({ pieces: BASE([ru('r2', 'uM7'), ru('r3', 'uM5')]), terrain: { uM6: { terrain: 'open', elevation: 1 } } });
    expect(illegal(engine, state, throwDecl('g', 'dc', 'uM7'))).toMatch(/ADJACENT Location/);
    expect(illegal(engine, state, throwDecl('g', 'dc', 'uM5'))).toBe('A DC may not be Thrown into the Location of the unit possessing it (ASLRB A23.61)');
    expect(illegal(engine, state, throwDecl('g', 'dc', 'uM6'))).toBe('A DC cannot be Thrown up to a higher elevation (ASLRB A23.6)');
  });

  it('down: the stairwell to its own ground level, and from level 1 to the ground of an adjacent hex; not to its level 1', () => {
    const { engine, state } = game({ pieces: [{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uK4', level: 1 }, dc('dc', 'g'), ru('r', 'uK4'), ru('r2', 'uK3'), ru('r3', 'uK5', 'ru.447'), ru('rfar', 'uA1')] });
    const env = engine.env(state);
    expect(dcThrowTargetIllegal(env, 'uK4:1', 'uK4')).toBeNull();
    expect(dcThrowTargetIllegal(env, 'uK4:1', 'uK3')).toBeNull();
    // The ground of the next hex of the same building is no ADJACENT Location and has no LOS from here (B23.25).
    expect(dcThrowTargetIllegal(env, 'uK4:1', 'uK5')).toBe('A DC is Thrown only into a Location in its LOS (ASLRB A23.6)');
    expect(dcThrowTargetIllegal(env, 'uK4:1', 'uK5:1')).toBeNull();
    expect(dcThrowTargetIllegal(env, 'uK4', 'uK4:1')).toBe('A DC cannot be Thrown up to a higher elevation (ASLRB A23.6)');
    expect(illegal(engine, state, throwDecl('g', 'dc', 'uK3'))).toBeNull();
  });

  it('not from inside a pillbox into an adjacent hex (B30.31)', () => {
    const { engine, state } = game({ pieces: BASE() });
    expect(dcThrowTargetIllegal(engine.env(state), 'uM5:pb', 'uM6')).toBe('A DC cannot be Thrown from inside a pillbox into an adjacent hex (ASLRB B30.31)');
  });

  it('not from on top of Wire; from beneath it, yes (B26.45)', () => {
    const { engine, state } = game({ pieces: BASE() });
    let s = act(engine, state, { type: 'test.fortPlace', fortSide: 'ru', counters: [{ kind: 'wire', hex: 'uM5', hidden: false }] }).state;
    s = act(engine, s, { type: 'test.teleport', id: 'g', hex: 'uM5', wire: 'on' }).state;
    expect(illegal(engine, s, throwDecl('g', 'dc', 'uM6'))).toBe('g is on top of the Wire: Infantry there may not Throw a DC (ASLRB B26.45)');
    s = act(engine, s, { type: 'test.teleport', id: 'g', hex: 'uM5', wire: 'beneath' }).state;
    expect(illegal(engine, s, throwDecl('g', 'dc', 'uM6'))).toBeNull();
  });
});

describe('A23.6, A23.63: in which phases', () => {
  it('never in Subsequent First Fire, FPF, or as the ATTACKER\'s Bounding Fire; a DEFENDER marked First Fire may not', () => {
    const { engine, state } = game({ pieces: BASE() });
    expect(illegal(engine, state, throwDecl('g', 'dc', 'uM6'), 'subsequentFirst')).toBe('A DC may not be Thrown in Subsequent First Fire or FPF (ASLRB A23.63, A8.3)');
    expect(illegal(engine, state, throwDecl('g', 'dc', 'uM6'), 'fpf')).toMatch(/A23.63/);
    expect(illegal(engine, state, throwDecl('g', 'dc', 'uM6'), 'bounding')).toBe('The ATTACKER may not Throw a DC in its MPh (ASLRB A23.6)');
    const marked = game({ pieces: [ge('g', 'uM5', 'ge.467', { fire: 'first' }), dc('dc', 'g'), ru('r', 'uM6')], phase: 'DFPh' });
    expect(illegal(marked.engine, marked.state, throwDecl('g', 'dc', 'uM6'), 'final')).toBe('A unit marked First Fire may not Throw a DC (ASLRB A23.63)');
    // Unmarked, it may in Final Fire (A8.4 limits only marked units).
    const unmarked = game({ pieces: BASE(), phase: 'DFPh' });
    expect(illegal(unmarked.engine, unmarked.state, throwDecl('g', 'dc', 'uM6'), 'final')).toBeNull();
  });
});

describe('A23.6: the two attacks, a separate DR each, the target first', () => {
  // Target DR 3+3 = 6 +2 = 8: 1KIA on r. The Thrower's Location DR 4+4 = 8 +3 = 11: 2MC on g and g2.
  it('+2 in the target Location (its enemy units), +3 in the Thrower\'s (every unit, friends too); both on the 30 column', () => {
    const { engine, state } = game({ pieces: BASE(), dice: [3, 3, 4, 4] });
    const t = fire(engine, state, throwDecl('g', 'dc', 'uM6'));
    expect(ev(t.events, 'asl.dc.throw')[0]).toMatchObject({ thrower: 'g', dc: 'dc', target: 'uM6', from: 'uM5', x: 10, afph: false, throwerAttack: true });
    const [a1, a2] = ev(t.events, 'sk1.fire.attack');
    expect(a1).toMatchObject({ attack: { target: 'uM6', parts: ['dc'], dcThrown: { thrower: 'g', loc: 'target' } }, fp: 30, column: 30, dr: [3, 3], drm: 2 });
    expect(labels(a1!)).toContain('+2 Thrown DC (ASLRB A23.6)');
    expect(a2).toMatchObject({ attack: { target: 'uM5', dcThrown: { loc: 'thrower' } }, fp: 30, column: 30, dr: [4, 4], drm: 3 });
    expect(labels(a2!)).toContain("+3 the Thrower's Location (ASLRB A23.6)");
    const results = ev(t.events, 'sk1.fire.result');
    expect(results.find((r) => r['unit'] === 'r')).toMatchObject({ result: { kind: 'KIA', n: 1 }, finalDr: 8 });
    expect(results.filter((r) => r['unit'] === 'g' || r['unit'] === 'g2').map((r) => r['result'])).toEqual([{ kind: 'MC', n: 2 }, { kind: 'MC', n: 2 }]);
    // The DC is gone; the squad has used a SW and its one FT/DC, but keeps its own FP for the phase (A23.2).
    expect(t.state.pieces['dc']!.loc.kind).toBe('eliminated');
    expect(t.state.pieces['g']!.tags).toMatchObject({ firedSw: true, firedSwAs: 'prep', ftDcUsed: 'dc' });
    expect(t.state.pieces['g']!.tags['fire']).toBeUndefined();
  });

  it('no LOS Hindrance, no leadership, no Cowering: doubles never cower a DC (A23.1, A7.9)', () => {
    const { engine, state } = game({ pieces: BASE(), dice: [4, 4, 5, 5] });
    const t = fire(engine, state, throwDecl('g', 'dc', 'uM6'));
    for (const a of ev(t.events, 'sk1.fire.attack')) expect(a['cowered']).toBe(false);
    expect(ev(t.events, 'sk1.fire.attack')[0]).toMatchObject({ column: 30 });
  });

  it('A23.2: the squad fires its own FP in a separate attack that phase, and its LMG', () => {
    const { engine, state } = game({ pieces: BASE([ru('r2', 'uM6')]), dice: [5, 6, 6, 6] });
    let s = fire(engine, state, throwDecl('g', 'dc', 'uM6')).state;
    expect(illegal(engine, s, { units: ['g'], sw: ['lmg'], target: 'uM6' })).toBeNull();
    s = fire(engine, s, { units: ['g'], sw: ['lmg'], target: 'uM6' }).state;
    expect(s.pieces['g']!.tags['fire']).toBe('prep');
  });

  it('a HS loses its own FP for the phase (A7.352)', () => {
    const { engine, state } = game({ pieces: [ge('h', 'uM5', 'ge.247'), dc('dc', 'h'), ru('r', 'uM6'), ru('rfar', 'uA1')], dice: [6, 5, 6, 6] });
    const t = fire(engine, state, throwDecl('h', 'dc', 'uM6'));
    expect(t.state.pieces['h']!.tags).toMatchObject({ fire: 'prep', ownFpForfeit: true, ftDcUsed: 'dc' });
    expect(illegal(engine, t.state, { units: ['h'], sw: [], target: 'uM6' })).not.toBeNull();
  });

  it('a leader Throws with the SMC X# 10 (A23.2) and then directs nothing that phase (A7.35)', () => {
    const { engine, state } = game({ pieces: [{ id: 'l', def: 'ge.L91', side: 'ge', hex: 'uM7' }, dc('dc', 'l'), ge('g3', 'uM7'), ru('r', 'uM6'), ru('rfar', 'uA1')], dice: [6, 5, 6, 6] });
    expect(dcThrowerChoices(engine.env(state), 'uM6', 'prep', 'ge')).toEqual([expect.objectContaining({ unit: 'l', dc: 'dc', x: 10, why: null })]);
    const t = fire(engine, state, throwDecl('l', 'dc', 'uM6'));
    expect(t.state.pieces['l']!.tags).toMatchObject({ fire: 'prep', ftDcUsed: 'dc' });
    expect(illegal(engine, t.state, { units: ['g3'], sw: [], target: 'uM6', directors: ['l'] })).not.toBeNull();
  });
});

describe('A23.4: malfunction on the first DR only; the X# (A23.2)', () => {
  it('a non-elite squad\'s DC malfunctions on DR 10: no attack in either Location, the DC gone, the thrower has used it', () => {
    const { engine, state } = game({ pieces: BASE(), dice: [5, 5] });
    const t = fire(engine, state, throwDecl('g', 'dc', 'uM6'));
    expect(ev(t.events, 'asl.dc.malfunction')[0]).toMatchObject({ dc: 'dc', thrower: 'g', target: 'uM6', dr: [5, 5], x: 10, on: 'ift' });
    expect(ev(t.events, 'sk1.fire.attack')).toHaveLength(0);
    expect(t.state.pieces['dc']!.loc.kind).toBe('eliminated');
    expect(t.state.pieces['g']!.tags).toMatchObject({ firedSw: true, ftDcUsed: 'dc' });
  });

  it('an elite squad\'s X# is 12; the second DR\'s 12 still detonates', () => {
    const { engine, state } = game({ pieces: [ru('e', 'uM5', 'ru.458'), dc('rdc', 'e', 'ru'), ge('g', 'uM6'), ge('gfar', 'uA1')], first: 'ru', dice: [5, 5, 2, 2, 6, 6] });
    const t = fire(engine, state, throwDecl('e', 'rdc', 'uM6'));
    expect(ev(t.events, 'asl.dc.throw')[0]).toMatchObject({ x: 12 });
    expect(ev(t.events, 'asl.dc.malfunction')).toHaveLength(0);
    expect(ev(t.events, 'sk1.fire.attack').map((a) => a['dr'])).toEqual([[5, 5], [6, 6]]);
  });
});

describe('A23.62: +1 in the AFPh to both, but not by an Opportunity Firer', () => {
  it('+1 Thrown in the AFPh on each DR', () => {
    const { engine, state } = game({ pieces: BASE(), phase: 'AFPh', dice: [3, 4, 6, 6] });
    const t = fire(engine, state, throwDecl('g', 'dc', 'uM6'));
    const [a1, a2] = ev(t.events, 'sk1.fire.attack');
    expect(labels(a1!)).toContain('+1 Thrown in the AFPh (ASLRB A23.62)');
    expect(labels(a2!)).toContain('+1 Thrown in the AFPh (ASLRB A23.62)');
    expect([a1!['drm'], a2!['drm']]).toEqual([3, 4]);
  });

  it('an Opportunity Firer takes none', () => {
    const { engine, state } = game({ pieces: [ge('g', 'uM5', 'ge.467', { fire: 'opp', oppFirer: true }), dc('dc', 'g'), ru('r', 'uM6'), ru('rfar', 'uA1')], phase: 'AFPh', dice: [3, 4, 6, 6] });
    const t = fire(engine, state, throwDecl('g', 'dc', 'uM6'));
    expect(ev(t.events, 'asl.dc.throw')[0]).toMatchObject({ afph: false });
    expect(ev(t.events, 'sk1.fire.attack').map((a) => a['drm'])).toEqual([2, 3]);
  });
});

describe('A23.6 EXC: from two or more levels above the target, the Thrower\'s Location is not attacked', () => {
  it('from a level-2 hill to the ground next to it: one attack only', () => {
    const { engine, state } = game({ pieces: BASE(), terrain: { uM5: { terrain: 'open', elevation: 2 } }, dice: [3, 4] });
    const t = fire(engine, state, throwDecl('g', 'dc', 'uM6'));
    expect(ev(t.events, 'asl.dc.throw')[0]).toMatchObject({ throwerAttack: false, throwerSpared: 'Thrown from two or more levels above the target (ASLRB A23.6)' });
    expect(ev(t.events, 'sk1.fire.attack')).toHaveLength(1);
  });
});

describe('Defensive First Fire: only the moving units; Residual FP in both Locations, lowered for +2/+3 (Q&A to A8.2, A8.26 & A23.6)', () => {
  // The German 4-6-7 `gm` moves from uM5 into uM6, where `gs` already stands; the Russian 4-4-7 `r` in uM7 throws its DC at it.
  const pieces = [ge('gm', 'uM5'), ge('gs', 'uM6'), ru('r', 'uM7'), dc('rdc', 'r', 'ru'), ru('r2', 'uM7'), ge('gfar', 'uGG1')];
  function dff(dice: number[]) {
    const { engine, state } = game({ pieces, phase: 'MPh', dice });
    let s = act(engine, state, { type: 'move.start', units: ['gm'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uM6' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    return { engine, s, t: act(engine, s, { type: 'defFire', decl: throwDecl('r', 'rdc', 'uM6') }) };
  }

  it('the moving 4-6-7 is attacked, not the unit already there; the thrower\'s stack takes the +3; 6 and 4 Residual FP', () => {
    // 4+4 = 8, +2 Thrown -1 FFNAM -1 FFMO = 8: 1KIA on gm; the Thrower's Location 6+6 +3 = 15, no effect (it never malfunctions).
    const { t } = dff([4, 4, 6, 6]);
    const [a1, a2] = ev(t.events, 'sk1.fire.attack');
    expect(a1).toMatchObject({ attack: { target: 'uM6', mode: 'first' }, drm: 0 });
    expect(labels(a1!)).toEqual(expect.arrayContaining(['+2 Thrown DC (ASLRB A23.6)', '-1 FFNAM', '-1 FFMO']));
    expect(ev(t.events, 'sk1.fire.result').map((r) => r['unit'])).toEqual(expect.arrayContaining(['gm', 'r', 'r2']));
    expect(ev(t.events, 'sk1.fire.result').map((r) => r['unit'])).not.toContain('gs');
    expect(a2).toMatchObject({ attack: { target: 'uM7' }, drm: 3 });
    // 30 column: half is 12; -2 columns: 6; -3 columns: 4.
    expect(t.state.hexMarkers['uM6']?.['residualFp']).toBe(6);
    expect(t.state.hexMarkers['uM7']?.['residualFp']).toBe(4);
  });

  it('none after a malfunction (A23.4)', () => {
    const { t } = dff([5, 5]);
    expect(ev(t.events, 'asl.dc.malfunction')).toHaveLength(1);
    expect(t.state.hexMarkers['uM6']?.['residualFp']).toBeUndefined();
    expect(t.state.hexMarkers['uM7']?.['residualFp']).toBeUndefined();
  });

  it('the squad that threw is not marked First Fire (its own FP stays free, A23.2) and has used its one FT/DC (A22.3)', () => {
    const { engine, t } = dff([4, 4, 6, 6]);
    expect(t.state.pieces['r']!.tags).toMatchObject({ firedSw: true, firedSwAs: 'first', ftDcUsed: 'rdc' });
    expect(t.state.pieces['r']!.tags['fire']).toBeUndefined();
    void engine;
  });
});

describe('A23.1: Area Fire against the units concealed when it is Thrown', () => {
  it('a mixed Location: the concealed unit at 15 FP (the 12 column), the other at 30', () => {
    const { engine, state } = game({ pieces: [...BASE([ru('rc', 'uM6', 'ru.447', { concealed: true }), { id: 'q', def: CZ_DEF_ID, side: 'ru', hex: 'uM6' }])], terrain: { uM6: { terrain: 'woods' } }, concealment: true, dice: [3, 4, 1, 1, 1, 1, 6, 6] });
    expect(state.pieces['rc']!.tags['concealed']).toBe(true);
    const t = fire(engine, state, throwDecl('g', 'dc', 'uM6'));
    const a1 = ev(t.events, 'sk1.fire.attack')[0]!;
    // The report names the "?" as every viewer sees it (`fire.areaShown`).
    expect(a1).toMatchObject({ fp: 30, column: 30, area: { fp: 15, column: 12 } });
    expect((a1['area'] as { targets: string[] }).targets).toContain('rc');
    expect(ev(t.events, 'sk1.fire.result').find((r) => r['unit'] === 'rc')).toBeDefined();
  });
});

describe('A23.41: Flame and rubble only in the target Location; no Wire removed (B26.51)', () => {
  it('both Locations woods, both Original KIA: a Flame DR in the target Location only', () => {
    const { engine, state } = game({ pieces: BASE(), terrain: { uM5: { terrain: 'woods' }, uM6: { terrain: 'woods' } }, dice: [2, 2, 6, 6, 2, 2, 6, 6] });
    const t = fire(engine, state, throwDecl('g', 'dc', 'uM6'));
    expect(ev(t.events, 'sk1.fire.attack').map((a) => a['dr'])).toEqual([[2, 2], [2, 2]]);
    expect(ev(t.events, 'asl.fire.attackFlame').map((f) => f['loc'])).toEqual(['uM6']);
  });

  it('an Original DR of 4 at a Wire hex leaves the Wire (a Thrown DC is no bangalore torpedo)', () => {
    const { engine, state } = game({ pieces: BASE(), dice: [2, 2, 6, 6, 6, 6] });
    const s = act(engine, state, { type: 'test.fortPlace', fortSide: 'ru', counters: [{ kind: 'wire', hex: 'uM6', hidden: false }] }).state;
    const t = fire(engine, s, throwDecl('g', 'dc', 'uM6'));
    expect(ev(t.events, 'sk1.fire.attack')[0]).toMatchObject({ dr: [2, 2] });
    expect(fortCounters(engine.env(t.state)).some((c) => c.kind === 'wire' && c.hex === 'uM6')).toBe(true);
  });
});

describe('A12.141 Case C: Throwing a DC costs the thrower its "?", even when it malfunctions', () => {
  it('a concealed thrower in a Good Order enemy\'s LOS loses it', () => {
    const { engine, state } = game({ pieces: [ge('g', 'uM5', 'ge.467', { concealed: true }), { id: 'q', def: CZ_DEF_ID, side: 'ge', hex: 'uM5' }, dc('dc', 'g'), ru('r', 'uM6'), ru('rfar', 'uA1')], terrain: { uM5: { terrain: 'woods' } }, concealment: true, dice: [5, 5] });
    const t = fire(engine, state, throwDecl('g', 'dc', 'uM6'));
    expect(ev(t.events, 'asl.dc.malfunction')).toHaveLength(1);
    expect(t.state.pieces['g']!.tags['concealed']).toBeUndefined();
    expect(t.events.some((e) => e.type === 'sk4.concealment.lost' && (e.payload as { reason?: string }).reason === 'dcThrow')).toBe(true);
  });
});

function playUntil(engine: Engine, state: GameState, until: (s: GameState) => boolean, steps = 400): GameState {
  let s = state;
  for (let i = 0; i < steps && !until(s); i++) {
    const d = engine.currentDecision(s)!;
    const options = engine.legalActions(s, d.owner);
    s = engine.submit(s, options.find((x) => x.type === 'endPhase') ?? options.find((x) => x.type === 'defPass') ?? options.find((x) => x.type === 'move.end') ?? options[0]!).state;
  }
  return s;
}

describe('Across turns: a Thrown DC in the PFPh, then the next Player Turn', () => {
  it('the thrower is marked Prep Fire and may not move; the next German Player Turn it moves and fires, every mark gone', () => {
    // Target 3+4 = 7 +2 = 9: K/2 on r, its MC 2+3; the Thrower's Location 6+6 +3: nothing.
    const { engine, state } = game({ pieces: BASE(), dice: [3, 4, 2, 3, 6, 6] });
    let s = fire(engine, state, throwDecl('g', 'dc', 'uM6')).state;
    s = endPhase(engine, s);
    expect(s.phase).toBe('MPh');
    expect(s.pieces['g']!.tags['fire']).toBe('prep');
    expect(engine.validate(s, { side: 'ge', decisionId: engine.currentDecision(s)!.id, type: 'move.start', units: ['g'] } as never)).not.toBeNull();
    s = playUntil(engine, s, (x) => x.attacker === 'ge' && x.turn === 2 && x.phase === 'PFPh');
    expect(s.attacker).toBe('ge');
    for (const k of ['fire', 'firedSw', 'firedSwAs', 'ftDcUsed', 'ownFpForfeit']) expect(s.pieces['g']!.tags[k]).toBeUndefined();
    expect(s.pieces['dc']!.loc.kind).toBe('eliminated');
    expect(s.pieces['g']!.defId).toBe('ge.467');
    expect(illegal(engine, s, { units: ['g'], sw: ['lmg'], target: 'uM6' })).toBeNull();
    s = endPhase(engine, s);
    expect(engine.validate(s, { side: 'ge', decisionId: engine.currentDecision(s)!.id, type: 'move.start', units: ['g'] } as never)).toBeNull();
  });
});

describe('dcThrowerChoices: each possible thrower, its X#, or the engine\'s reason', () => {
  it('a squad with a SW, a HS, a berserk unit and a pinned one around a target', () => {
    const { engine, state } = game({
      pieces: [
        ge('g', 'uM5'), dc('dc', 'g'), { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g' },
        ge('h', 'uM7', 'ge.247'), dc('dc2', 'h'),
        ge('p', 'uL6', 'ge.467', { pinned: true }), dc('dc3', 'p'),
        ge('b', 'uN6', 'ge.467', { berserk: true }), dc('dc4', 'b'),
        ge('far', 'uM9'), dc('dc5', 'far'),
        ru('r', 'uM6'), ru('rfar', 'uA1'),
      ],
    });
    const choices = dcThrowerChoices(engine.env(state), 'uM6', 'prep', 'ge');
    expect(choices.map((c) => [c.unit, c.dc, c.x, c.why])).toEqual([
      ['b', 'dc4', 10, 'A berserk unit never fires in its PFPh: it must charge (ASLRB A15.432)'],
      ['g', 'dc', 10, null],
      ['h', 'dc2', 10, null],
      ['p', 'dc3', 10, 'A pinned unit may not Throw a DC (ASLRB A23.6, A7.8)'],
    ]);
  });

  it('twins: a "?" stack that is real or a Dummy gets the same choices, refusals and DRM until the DR', () => {
    const stack = (real: boolean): PieceSpec[] => [
      ge('g', 'uM5'), dc('dc', 'g'), ru('rfar', 'uA1'),
      { id: 'q', def: CZ_DEF_ID, side: 'ru', hex: 'uM6' },
      ...(real ? [ru('r', 'uM6', 'ru.447', { concealed: true })] : []),
    ];
    const terrain = { uM6: { terrain: 'woods' as const } };
    const a = game({ pieces: stack(true), terrain, concealment: true });
    const b = game({ pieces: stack(false), terrain, concealment: true });
    const view = (e: Engine, s: GameState) => dcThrowerChoices(e.env(s), 'uM6', 'prep', 'ge').map((c) => [c.unit, c.x, c.why]);
    expect(view(a.engine, a.state)).toEqual(view(b.engine, b.state));
    expect(illegal(a.engine, a.state, throwDecl('g', 'dc', 'uM6'))).toBe(illegal(b.engine, b.state, throwDecl('g', 'dc', 'uM6')));
    expect(illegal(a.engine, a.state, throwDecl('g', 'dc', 'uM6', { vsVehicle: 'q' }))).toBe(illegal(b.engine, b.state, throwDecl('g', 'dc', 'uM6', { vsVehicle: 'q' })));
  });
});

describe('A23.5, C7.346: a DC Thrown at an AFV', () => {
  // The PzKpfw IVF2 `pz` in uM6 faces hexspine 0, toward uM5; a German 4-6-7 `gs` with it. The Russian 4-4-7 `r` throws.
  const afv = (o: { from?: string; tags?: PieceSpec['tags']; phase?: string; dice?: number[]; extra?: RuleModule[]; more?: PieceSpec[] } = {}) =>
    game({
      first: 'ru',
      phase: o.phase ?? 'PFPh',
      pieces: [{ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uM6', tags: { vca: 0, ca: 0, ...(o.tags ?? {}) } }, ge('gs', 'uM6'), ru('r', o.from ?? 'uM5'), dc('rdc', 'r', 'ru'), ge('gfar', 'uGG1'), ...(o.more ?? [])],
      ...(o.dice ? { dice: o.dice } : {}),
      ...(o.extra ? { extra: o.extra } : {}),
    });
  const at = (more: Record<string, unknown> = {}) => throwDecl('r', 'rdc', 'uM6', { vsVehicle: 'pz', ...more });

  it('the Position DR takes +2 Thrown and the facing of the hexside thrown through; the others there are immune below 12; the Thrower\'s Location is attacked', () => {
    // Position 2+2 = 4 +2 Thrown +1 front = 7: the armor. TK DR 5+6. The Thrower's Location 6+6 +3: nothing.
    const { engine, state } = afv({ dice: [2, 2, 5, 6, 6, 6] });
    expect(illegal(engine, state, at(), 'prep', 'ru')).toBeNull();
    const t = fire(engine, state, at());
    const pos = ev(t.events, 'sk3.dcPlacement')[0]!;
    expect(pos).toMatchObject({ dc: 'rdc', vehicle: 'pz', thrown: true, thrower: 'r', final: 7, result: 'armor' });
    expect(labels(pos)).toEqual(['+1 Thrown through the hull front', '+2 Thrown DC (ASLRB C7.346)']);
    expect(ev(t.events, 'sk3.toKill')[0]).toMatchObject({ weapon: 'rdc', ammo: 'DC', facing: 'front', thrown: true });
    const attacks = ev(t.events, 'sk1.fire.attack');
    expect(attacks).toHaveLength(1);
    expect(attacks[0]).toMatchObject({ attack: { target: 'uM5', dcThrown: { loc: 'thrower' } }, drm: 3 });
    expect(ev(t.events, 'sk1.fire.result').map((r) => r['unit'])).not.toContain('gs');
  });

  it('from behind: the rear, -1; in the AFPh +1 on the Position DR', () => {
    const { engine, state } = afv({ from: 'uM7', phase: 'AFPh', dice: [2, 2, 5, 6, 6, 6] });
    const t = fire(engine, state, at());
    expect(labels(ev(t.events, 'sk3.dcPlacement')[0]!)).toEqual(['-1 Thrown through the hull rear', '+2 Thrown DC (ASLRB C7.346)', '+1 Thrown in the AFPh (ASLRB C7.346, A23.62)']);
    expect(ev(t.events, 'sk3.toKill')[0]).toMatchObject({ facing: 'rear' });
    expect(labels(ev(t.events, 'sk1.fire.attack')[0]!)).toContain('+1 Thrown in the AFPh (ASLRB A23.62)');
  });

  it('a Final Position DR of 12 or more: Area Fire (15 FP) on the other units, by a new DR without the +2; then the Thrower\'s Location', () => {
    // Position 5+4 = 9 +2 +1 front = 12. The Location: 3+4 = 7, +0 TEM: 12 column K/... ; the Thrower's 6+6.
    const { engine, state } = afv({ dice: [5, 4, 3, 4, 2, 3, 6, 6] });
    const t = fire(engine, state, at());
    expect(ev(t.events, 'sk3.dcPlacement')[0]).toMatchObject({ final: 12, result: 'area' });
    const [a1, a2] = ev(t.events, 'sk1.fire.attack');
    expect(a1).toMatchObject({ attack: { target: 'uM6' }, fp: 15, column: 12, dr: [3, 4] });
    expect(labels(a1!)).not.toContain('+2 Thrown DC (ASLRB A23.6)');
    expect(ev(t.events, 'sk1.fire.result').find((r) => r['unit'] === 'gs')).toBeDefined();
    expect(ev(t.events, 'sk1.fire.result').find((r) => r['unit'] === 'pz')).toBeUndefined();
    expect(a2).toMatchObject({ attack: { target: 'uM5' }, dr: [6, 6] });
  });

  it('9-11: a new DR on the CE crew alone, with its CE DRM', () => {
    // Position 3+3 = 6 +2 +1 front +1 CE = 10: the crew. Crew DR 2+2 +2 CE.
    const { engine, state } = afv({ tags: { ce: true }, dice: [3, 3, 2, 2, 6, 6] });
    const t = fire(engine, state, at());
    expect(ev(t.events, 'sk3.dcPlacement')[0]).toMatchObject({ final: 10, result: 'crew' });
    const [crew] = ev(t.events, 'sk1.fire.attack');
    expect(crew).toMatchObject({ attack: { target: 'uM6' }, dr: [2, 2] });
    expect(ev(t.events, 'sk1.fire.result').find((r) => r['unit'] === 'pz')).toBeDefined();
    expect(ev(t.events, 'sk1.fire.result').find((r) => r['unit'] === 'gs')).toBeUndefined();
  });

  it('a plain Throw into the AFV\'s Location: no Position DR; the AFV unaffected, its CE crew and the squad attacked (Q&A to A8.1, A8.2 & A23.6)', () => {
    const { engine, state } = afv({ tags: { ce: true }, dice: [3, 4, 2, 3, 2, 3, 6, 6] });
    const t = fire(engine, state, throwDecl('r', 'rdc', 'uM6'));
    expect(ev(t.events, 'sk3.dcPlacement')).toHaveLength(0);
    expect(ev(t.events, 'sk1.fire.attack')[0]).toMatchObject({ attack: { target: 'uM6' }, fp: 30 });
    expect(ev(t.events, 'sk1.fire.result').map((r) => r['unit'])).toEqual(expect.arrayContaining(['gs']));
    expect(t.state.pieces['pz']!.tags['wreck']).toBeUndefined();
  });

  it('only an AFV the thrower sees is named; an unarmored vehicle is attacked at its Location, not predesignated', () => {
    const { engine, state } = afv({ more: [{ id: 'tr', def: 'ge.truck', side: 'ge', hex: 'uM6' }] });
    expect(illegal(engine, state, at({ vsVehicle: 'tr' }), 'prep', 'ru')).toMatch(/Only an AFV is predesignated/);
    expect(illegal(engine, state, at({ vsVehicle: 'nothing' }), 'prep', 'ru')).toBe('The predesignated vehicle is not in the target Location');
  });
});

describe('A23.61: a vehicle in Bypass (D2.3) in the thrower\'s own Location', () => {
  // The Panzer straddles M5's south-east hexside, its CAFP the hexside's south vertex (ASLRB D2.32).
  const at = (bypass: boolean) => [{ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uM5', tags: { vca: 0, ca: 0, ...(bypass ? { [VBM]: 'uM5:0:1' } : {}) } }, ru('r', 'uM5'), dc('rdc', 'r', 'ru'), ge('gfar', 'uGG1')];
  const pieces = at(false);

  it('refused at a vehicle not in Bypass', () => {
    const { engine, state } = game({ first: 'ru', pieces });
    expect(illegal(engine, state, throwDecl('r', 'rdc', 'uM5', { vsVehicle: 'pz' }), 'prep', 'ru')).toBe('A DC may not be Thrown into the Location of the unit possessing it (ASLRB A23.61)');
  });

  it('with one: Thrown at it, the rear facing, -2 Bypass, and the Thrower\'s Location (its own) attacked +3 as a separate attack', () => {
    const { engine, state } = game({ first: 'ru', pieces: at(true), dice: [2, 2, 5, 6, 6, 6] });
    expect(illegal(engine, state, throwDecl('r', 'rdc', 'uM5', { vsVehicle: 'pz' }), 'prep', 'ru')).toBeNull();
    const t = fire(engine, state, throwDecl('r', 'rdc', 'uM5', { vsVehicle: 'pz' }));
    expect(labels(ev(t.events, 'sk3.dcPlacement')[0]!)).toEqual(['-1 Thrown through the hull rear', '-2 AFV in Bypass in the same hex (ASLRB C7.346)', '+2 Thrown DC (ASLRB C7.346)']);
    expect(ev(t.events, 'sk1.fire.attack')[0]).toMatchObject({ attack: { target: 'uM5', dcThrown: { loc: 'thrower' } }, drm: 3 });
  });

  it('Placed at it for one MF', () => {
    const { engine, state } = game({ first: 'ru', pieces: at(true), phase: 'MPh' });
    const s = act(engine, state, { type: 'move.start', units: ['r'] }).state;
    const d = engine.currentDecision(s)!;
    expect(engine.validate(s, { side: 'ru', decisionId: d.id, type: 'move.placeDc', dc: 'rdc', target: 'uM5', vehicle: 'pz' } as never)).toBeNull();
    const without = game({ first: 'ru', pieces, phase: 'MPh' });
    const s2 = act(without.engine, without.state, { type: 'move.start', units: ['r'] }).state;
    expect(without.engine.validate(s2, { side: 'ru', decisionId: without.engine.currentDecision(s2)!.id, type: 'move.placeDc', dc: 'rdc', target: 'uM5', vehicle: 'pz' } as never)).toBe('DC target must be adjacent');
  });
});

describe('B30.31, B30.92: a DC Thrown at a pillbox', () => {
  // The Russian pillbox in uM6 (CA 3, NCA 5) with the 4-4-7 `r` inside; the German `g` throws from uM5.
  function pb(inCa: boolean, dice: number[]) {
    const g0 = game({ pieces: [] });
    const env0 = g0.engine.env(g0.state);
    const ca = [0, 1, 2, 3, 4, 5].find((k) => inPillboxCa(env0, { hex: 'uM6', ca: k }, 'uM5') === inCa)!;
    const { engine, state } = game({ pieces: [ge('g', 'uM5'), dc('dc', 'g'), ru('r', 'uM6'), ru('rfar', 'uA1')], dice });
    let s = act(engine, state, { type: 'test.fortPlace', fortSide: 'ru', counters: [{ kind: 'pillbox', hex: 'uM6', hidden: false, ca, pillbox: { capacity: 1, ca: 3, nca: 5 } }] }).state;
    s = act(engine, s, { type: 'test.teleport', id: 'r', hex: 'uM6', sub: 'pb' }).state;
    return { engine, s };
  }

  it('from an NCA hex: allowed (Q&A [K33] to A23 & B30.31), the NCA DM; from the CA, the CA DM', () => {
    for (const [inCa, dm] of [[false, 5], [true, 3]] as const) {
      const { engine, s } = pb(inCa, [3, 4, 6, 6]);
      expect(illegal(engine, s, throwDecl('g', 'dc', 'uM6:pb'))).toBeNull();
      const t = fire(engine, s, throwDecl('g', 'dc', 'uM6:pb'));
      const a1 = ev(t.events, 'sk1.fire.attack')[0]!;
      expect(a1).toMatchObject({ attack: { target: 'uM6:pb' }, drm: 2 + dm });
      expect(labels(a1).some((l) => l.includes(inCa ? 'CA Defense Modification (DC Thrown from its Covered Arc' : 'NCA Defense Modification (DC Thrown from outside'))).toBe(true);
    }
  });

  it('an Original 2KIA from the CA leaves a CA-3 pillbox standing: a Thrown DC has no +2 to its KIA# (B30.92)', () => {
    const { engine, s } = pb(true, [1, 1, 6, 6, 6, 6]);
    const t = fire(engine, s, throwDecl('g', 'dc', 'uM6:pb'));
    expect(ev(t.events, 'sk1.fire.attack')[0]).toMatchObject({ dr: [1, 1] });
    expect(pillboxAt(engine.env(t.state), 'uM6')).not.toBeNull();
  });
});

describe('A7.212: a thrower sharing its Location with a Known enemy unit may attack only that Location', () => {
  it('refused, as any fire out of such a Location', () => {
    const { engine, state } = game({ pieces: [...BASE(), ru('r2', 'uM5')] });
    expect(illegal(engine, state, throwDecl('g', 'dc', 'uM6'))).toMatch(/an enemy unit is in its hex, it may only fire at that hex/);
  });
});

describe('Residual FP after a DC Thrown at an AFV in Defensive First Fire (Q&A [K33] to A8.1, A8.2 & A23.6)', () => {
  // The PzKpfw `pz` moves from uM5 into uM6; the Russian 4-4-7 in uM7 throws its DC at it.
  function dffAfv(dice: number[]) {
    const { engine, state } = game({ phase: 'MPh', dice, pieces: [{ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uM5', tags: { vca: 3, ca: 3 } }, ru('r', 'uM7'), dc('rdc', 'r', 'ru'), ge('gfar', 'uGG1')] });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'pz' }).state;
    while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.step', to: 'uM6' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    const r = act(engine, s, { type: 'defFire', decl: throwDecl('r', 'rdc', 'uM6', { vsVehicle: 'pz' }) });
    // The AFV may answer with a Gun Duel (ASLRB C2.2401); it declines.
    if (engine.currentDecision(r.state)?.kind !== 'gunDuel') return r;
    const r2 = act(engine, r.state, { type: 'gunDuel.decline' });
    return { ...r2, events: [...r.events, ...r2.events] };
  }

  it('a Final Position DR of 8 or less and a To Kill DR that is no dud: 6 Residual FP (12 less two columns); none after a dud', () => {
    const t = dffAfv([1, 2, 5, 6, 6, 6]);
    expect(ev(t.events, 'sk3.dcPlacement')[0]).toMatchObject({ result: 'armor' });
    expect(t.state.hexMarkers['uM6']?.['residualFp']).toBe(6);
    const dud = dffAfv([1, 2, 6, 6]);
    expect(ev(dud.events, 'sk3.toKill')[0]).toMatchObject({ result: 'dud' });
    expect(dud.state.hexMarkers['uM6']?.['residualFp']).toBeUndefined();
    expect(ev(dud.events, 'sk1.fire.attack')).toHaveLength(0);
  });
});
