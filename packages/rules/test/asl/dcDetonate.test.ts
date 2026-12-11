import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { CZ_DEF_ID, detonateIllegal, firerLos, pillboxAt, setDcDetonations, setDcRecords, sideToward, statics, type SetDcPlacement } from '../../src';
import { act, type PieceSpec } from '../fixtures';
import { SK, check, dc, ev, game, ge, ru } from './dcSetBed';
import { seatStream, seatView } from './helpers';

/*
 * A Set DC detonated (ASLRB A23.7, A23.71, A23.72; Q&A [An95w; An96], [K33-ML], [K33] and [VFTT 27 Feb 1999] to A23.7 and
 * A23.71): when and by whom, the NTC and its SW use, the malfunction DRM per enemy Infantry unit, the 36 FP at -3 with no
 * TEM (16 column vs concealed units), a Final KIA's rubble, Wire, roadblock and pillbox, Defensive First Fire against the
 * moving units only with its 12 Residual FP, an AFV's Vulnerable PRC only.
 *
 * Board u: uK5 a two-level stone building, uL5 woods, the rest Open Ground. The fixture IFT's 36 column: a Final DR of 8 or
 * less is a 2KIA, 9 a 1KIA; its 16 column: 5 a 1KIA, 7 a K/1, 9 a 1MC. The elite 4-5-8 detonator's X# is 12, a 4-4-7's 10.
 */

const place = (engine: Engine, s: GameState, p: SetDcPlacement) => act(engine, s, { type: 'test.setDcPlace', owner: 'ru', placements: [p] }).state;
const labels = (p: Record<string, unknown>) => ((p['explain'] as { label?: string }[] | undefined) ?? []).map((n) => n.label ?? '');
const detonate = (engine: Engine, s: GameState, dcId = 'd1') => act(engine, s, { type: 'fire.detonate', dc: dcId });
/** The Russian elite squad `r1` with the DC `d1`, Set before play in `loc` with `r1` its detonator. */
function bed(pieces: PieceSpec[], o: { loc?: string; phase?: string; first?: 'ge' | 'ru'; dice?: number[]; hidden?: boolean; concealment?: boolean; det?: string } = {}) {
  const g = game({ pieces: [ru('r1', 'uM9', 'ru.458'), dc('d1', 'r1'), ...pieces], phase: o.phase ?? 'PFPh', first: o.first ?? 'ru', dice: o.dice ?? [], concealment: o.concealment });
  const s = place(g.engine, g.state, { dc: 'd1', loc: o.loc ?? 'uM5', detonator: o.det ?? 'r1', ...(o.hidden ? { hidden: true } : {}) });
  return { engine: g.engine, s };
}

describe('when and by whom a Set DC is detonated (ASLRB A23.7)', () => {
  it('the Starter Kit has no Set DC to detonate: no such action', () => {
    const { engine, state } = game({ pieces: [ru('r1', 'uM9'), dc('d1', 'r1'), ge('g', 'uM5')], modules: SK, phase: 'PFPh' });
    expect(check(engine, state, { type: 'fire.detonate', dc: 'd1' })).not.toBeNull();
  });

  it('in the PFPh by its detonator: the NTC, then 36 FP at -3 with no TEM; the DC leaves play and the detonator has used a SW', () => {
    const { engine, s } = bed([ge('g', 'uM5'), ge('gfar', 'uA1')], { dice: [3, 3, 5, 5] });
    expect(check(engine, s, { type: 'fire.detonate', dc: 'd1' })).toBeNull();
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'fire.detonate' && a['dc'] === 'd1')).toBe(true);
    const t = detonate(engine, s);
    expect(ev(t.events, 'asl.dc.detonate')[0]).toMatchObject({ dc: 'd1', detonator: 'r1', dr: [3, 3], morale: 8, passed: true, mode: 'prep' });
    const a = ev(t.events, 'sk1.fire.attack')[0]!;
    expect(a).toMatchObject({ fp: 36, column: 36, dr: [5, 5], drm: -3, attack: { target: 'uM5', parts: ['d1'], dcSet: { detonator: 'r1' } } });
    expect(labels(a)).toContain('-3 Set DC (ASLRB A23.71)');
    expect(t.state.pieces['g']!.loc.kind).toBe('eliminated');
    expect(setDcRecords(engine.env(t.state))).toEqual([]);
    expect(t.state.pieces['d1']!.loc.kind).toBe('eliminated');
    // A SW use, its one FT/DC of the Player Turn (A22.3; Q&A [K33-ML] to A23.2 & A23.7); a squad keeps its own FP.
    expect(t.state.pieces['r1']!.tags).toMatchObject({ ftDcUsed: 'd1', firedSw: true, firedSwAs: 'prep' });
    expect(t.state.pieces['r1']!.tags['fire']).toBeUndefined();
    expect(check(engine, t.state, { type: 'fire', decl: { units: ['r1'], sw: [], target: 'uA1' } })).not.toMatch(/fired/);
    // Marked Prep Fire with the phase's end (SK1 3.2.2).
    const after = act(engine, t.state, { type: 'endPhase' }).state;
    expect(after.pieces['r1']!.tags['fire']).toBe('prep');
  });

  it('no TEM of any kind (A23.71): in a stone building the attack is at -3 alone, and its Final KIA rubbles the Location without a dr (Q&A to A23.71)', () => {
    const { engine, s } = bed([ge('g', 'uK5'), ge('g2', 'uK5', 'ge.467'), ge('gfar', 'uA1')], { loc: 'uK5', dice: [3, 3, 4, 5] });
    // r1 in uM9 sees the building (and is 4 hexes from it).
    const t = detonate(engine, s);
    const a = ev(t.events, 'sk1.fire.attack')[0]!;
    expect(a['drm']).toBe(-3);
    expect(labels(a).some((l) => /TEM/.test(l))).toBe(false);
    expect(ev(t.events, 'asl.rubble')[0]).toMatchObject({ hex: 'uK5', from: 0, by: 'dc' });
    expect(t.state.pieces['g']!.loc.kind).toBe('eliminated');
    expect(t.state.pieces['g2']!.loc.kind).toBe('eliminated');
    // No IFT result was applied on top of the rubble: its occupants were buried (B24.11).
    expect(ev(t.events, 'sk1.fire.result')).toEqual([]);
  });

  it('Area Fire against units concealed at the detonation: 18 FP, the 16 column (A23.71, A23.1)', () => {
    const { engine, s } = bed([{ id: 'q', def: CZ_DEF_ID, side: 'ge', hex: 'uM5' }, ge('g', 'uM5', 'ge.467', { concealed: true }), ge('gfar', 'uA1')], { dice: [3, 3, 5, 5], concealment: true });
    const t = detonate(engine, s);
    const a = ev(t.events, 'sk1.fire.attack')[0]!;
    expect(a['area']).toMatchObject({ fp: 18, column: 16 });
    expect((a['area'] as { targets: string[] }).targets).toContain('g');
    // DR 10 -3 = 7 on the 16 column: K/1, not the 36 column's KIA.
    expect(ev(t.events, 'sk1.fire.result').find((r) => r['unit'] === 'g')).toMatchObject({ result: { kind: 'K', n: 1 } });
  });

  it('refused: Set this Player Turn, the other side\'s, outside a friendly fire phase, the detonator gone, broken, berserk, marked First Fire in the DFPh, a FT/DC used, confined by a Known enemy unit', () => {
    let { engine, s } = bed([ge('g', 'uM5'), ge('gfar', 'uA1')]);
    expect(detonateIllegal(engine.env(s), 'ge', 'd1')).toBe('No Set DC of yours there');
    const cases: [PieceSpec['tags'], RegExp][] = [
      [{ broken: true }, /broken: only a Good Order unit/],
      [{ berserk: true }, /berserk unit may only Throw/],
      [{ ftDcUsed: 'd9' }, /one FT\/DC in a Player Turn/],
    ];
    for (const [tags, re] of cases) {
      const g = game({ pieces: [ru('r1', 'uM9', 'ru.458', tags), dc('d1', 'r1'), ge('g', 'uM5')], phase: 'PFPh' });
      const s1 = place(g.engine, g.state, { dc: 'd1', loc: 'uM5', detonator: 'r1' });
      expect(check(g.engine, s1, { type: 'fire.detonate', dc: 'd1' }), JSON.stringify(tags)).toMatch(re);
    }
    // In the DFPh by a unit marked First Fire (A8.3, A8.4): the Russian is the DEFENDER there.
    const dfph = game({ pieces: [ru('r1', 'uM9', 'ru.458', { fire: 'first' }), dc('d1', 'r1'), ge('g', 'uM5')], phase: 'DFPh', first: 'ge' });
    const sd = place(dfph.engine, dfph.state, { dc: 'd1', loc: 'uM5', detonator: 'r1' });
    expect(check(dfph.engine, sd, { type: 'fire.detonate', dc: 'd1' })).toMatch(/marked First Fire/);
    const dfph2 = game({ pieces: [ru('r1', 'uM9', 'ru.458'), dc('d1', 'r1'), ge('g', 'uM5')], phase: 'DFPh', first: 'ge' });
    expect(check(dfph2.engine, place(dfph2.engine, dfph2.state, { dc: 'd1', loc: 'uM5', detonator: 'r1' }), { type: 'fire.detonate', dc: 'd1' })).toBeNull();
    // A Known enemy unit in the detonator's Location confines it (Q&A [K33] to A7.212, A7.35 & A23.7).
    s = act(engine, s, { type: 'test.teleport', id: 'gfar', hex: 'uM9' }).state;
    expect(check(engine, s, { type: 'fire.detonate', dc: 'd1' })).toMatch(/Known enemy unit: it may fire only there/);
    // The detonator eliminated: no one else may (the ability is never transferred, Q&A [Kiri Naiman] to A23.7).
    s = act(engine, s, { type: 'test.eliminate', id: 'r1' }).state;
    expect(check(engine, s, { type: 'fire.detonate', dc: 'd1' })).toMatch(/its detonator is gone/);
    // The MPh with no moving stack: not a fire phase.
    const mph = bed([ge('g', 'uM5')], { phase: 'MPh' });
    expect(check(mph.engine, mph.s, { type: 'fire.detonate', dc: 'd1' })).toMatch(/friendly fire phase/);
  });

  it('two to six hexes, in LOS (A23.7)', () => {
    const { engine, s } = bed([ge('g', 'uM5'), ge('gfar', 'uA1')]);
    const env = engine.env(s);
    const map = statics(env).map;
    const at = (n: number, los: boolean) =>
      [...map.hexes()]
        .map((h) => h.id)
        .filter((h) => map.distance(h, 'uM5') === n && h !== 'uK5' && h !== 'uL5' && firerLos(env, h, { target: 'uM5' }).clear === los)
        .sort()[0];
    for (const [n, re] of [[1, /Too close: 1 hex/], [2, null], [6, null], [7, /Out of range: 7 hexes/]] as const) {
      const hex = at(n, true)!;
      const t = act(engine, s, { type: 'test.teleport', id: 'r1', hex }).state;
      const why = detonateIllegal(engine.env(t), 'ru', 'd1');
      if (re) expect(why, `${n}`).toMatch(re);
      else expect(why, `${n}`).toBeNull();
    }
    const blind = at(3, false) ?? at(2, false) ?? at(4, false);
    expect(blind).toBeDefined();
    const t = act(engine, s, { type: 'test.teleport', id: 'r1', hex: blind! }).state;
    expect(detonateIllegal(engine.env(t), 'ru', 'd1')).toMatch(/No LOS from r1/);
  });

  it('a failed NTC: no detonation, the DC stays Set, and the attempt was the detonator\'s SW use (Q&A [K33] to A23.2 & A23.7)', () => {
    const { engine, s } = bed([ge('g', 'uM5'), ge('gfar', 'uA1')], { dice: [5, 5] });
    const t = detonate(engine, s);
    expect(ev(t.events, 'asl.dc.detonate')[0]).toMatchObject({ passed: false });
    expect(ev(t.events, 'sk1.fire.attack')).toEqual([]);
    expect(setDcRecords(engine.env(t.state)).map((r) => r.dc)).toEqual(['d1']);
    expect(t.state.pieces['r1']!.tags).toMatchObject({ ftDcUsed: 'd1', firedSw: true });
    expect(check(engine, t.state, { type: 'fire.detonate', dc: 'd1' })).toMatch(/one FT\/DC in a Player Turn/);
  });

  it('malfunction: the Original DR +1 per enemy Infantry unit in the Location at or above the X# (A23.7, A23.2)', () => {
    // A 4-4-7 detonator: X# 10 (A23.2). Two Germans there: DR 8 +2 = 10 malfunctions; DR 7 +2 = 9 does not.
    for (const [dr, malf] of [[[4, 4], true], [[3, 4], false]] as const) {
      const g = game({ pieces: [ru('r1', 'uM9'), dc('d1', 'r1'), ge('g', 'uM5'), ge('g2', 'uM5'), ge('gfar', 'uA1')], phase: 'PFPh', dice: [3, 3, ...dr] });
      const s = place(g.engine, g.state, { dc: 'd1', loc: 'uM5', detonator: 'r1' });
      expect(setDcDetonations(g.engine.env(s), 'ru')[0]).toMatchObject({ dc: 'd1', detonator: 'r1', morale: 7, need: 7, why: null });
      const t = detonate(g.engine, s);
      if (malf) {
        expect(ev(t.events, 'asl.dc.setMalfunction')[0]).toMatchObject({ dc: 'd1', enemies: 2, x: 10 });
        expect(ev(t.events, 'sk1.fire.attack')).toEqual([]);
        expect(t.state.pieces['g']!.loc.kind).toBe('hex');
      } else expect(ev(t.events, 'sk1.fire.attack')).toHaveLength(1);
      expect(setDcRecords(g.engine.env(t.state))).toEqual([]);
    }
  });

  it('the NTC takes the leadership of a Good Order leader in the detonator\'s Location (A10.7)', () => {
    const { engine, s } = bed([ru('l', 'uM9', 'ru.L81'), ge('g', 'uM5'), ge('gfar', 'uA1')], { dice: [5, 4] });
    expect(setDcDetonations(engine.env(s), 'ru')[0]).toMatchObject({ morale: 8, drm: -1, need: 9 });
    const t = detonate(engine, s);
    expect(ev(t.events, 'asl.dc.detonate')[0]).toMatchObject({ dr: [5, 4], drm: -1, passed: true });
  });
});

describe('what a detonation shows (ASLRB A23.72, A12.141)', () => {
  it('a hidden Set DC is revealed by its detonation; a concealed detonator keeps its "?" and is not named to the other side', () => {
    const { engine, s } = bed([{ id: 'q', def: CZ_DEF_ID, side: 'ru', hex: 'uM9' }, ge('g', 'uM5'), ge('gfar', 'uA1')], { dice: [3, 3, 5, 5], hidden: true, concealment: true });
    const s1 = act(engine, s, { type: 'test.tag', id: 'r1', tags: { concealed: true } as never }).state;
    expect(seatView(engine, s1, 'ge')).not.toContain('"d1"');
    const t = detonate(engine, s1);
    expect(ev(t.events, 'asl.dc.setRevealed')[0]).toMatchObject({ reason: 'detonation' });
    expect(t.state.pieces['r1']!.tags['concealed']).toBe(true);
    const theirs = JSON.parse(seatStream(engine, s1, t.events, 'ge')) as { type: string; payload: Record<string, unknown> }[];
    const declared = theirs.find((e) => e.type === 'asl.dc.detonate')!.payload;
    expect(declared).toMatchObject({ dc: 'd1', loc: 'uM5', passed: true });
    expect(declared['detonator']).toBeUndefined();
    expect(declared['morale']).toBeUndefined();
    const own = JSON.parse(seatStream(engine, s1, t.events, 'ru')) as { type: string; payload: Record<string, unknown> }[];
    expect(own.find((e) => e.type === 'asl.dc.detonate')!.payload['detonator']).toBe('r1');
  });
});

describe('a Final KIA (ASLRB A23.71, B26.51, B29.5, B30.31, B30.92)', () => {
  it('Wire in its Location is eliminated', () => {
    const { engine, s } = bed([ge('g', 'uM5'), ge('gfar', 'uA1')], { dice: [3, 3, 5, 5] });
    const s1 = act(engine, s, { type: 'test.fortPlace', fortSide: 'ge', counters: [{ kind: 'wire', hex: 'uM5', hidden: false }] }).state;
    const t = detonate(engine, s1);
    expect(ev(t.events, 'asl.fort.removed').some((p) => /Set DC/.test(String(p['reason'])))).toBe(true);
  });

  it('a roadblock whose counter is in its Location is removed (B29.5)', () => {
    const { engine, s } = bed([ge('g', 'uN5'), ge('gfar', 'uA1')], { loc: 'uN5', dice: [3, 3, 5, 5] });
    const s1 = act(engine, s, { type: 'test.fortPlace', fortSide: 'ge', counters: [{ kind: 'roadblock', hex: 'uN5', hidden: false, hexside: sideToward(statics(engine.env(s)).map, 'uN5', 'uN6')! }] }).state;
    const t = detonate(engine, s1);
    expect(ev(t.events, 'asl.fort.removed').some((p) => /B29.5/.test(String(p['reason'])))).toBe(true);
  });

  it('a pillbox in whose hex it is Set is eliminated with its contents: a Set DC applies no TEM', () => {
    const { engine, s } = bed([ge('g', 'uM5'), ge('gfar', 'uA1')], { dice: [3, 3, 5, 5] });
    let s1 = act(engine, s, { type: 'test.fortPlace', fortSide: 'ge', counters: [{ kind: 'pillbox', hex: 'uM5', hidden: false, ca: 0, pillbox: { capacity: 1, ca: 3, nca: 5 } }] }).state;
    s1 = act(engine, s1, { type: 'test.teleport', id: 'g', hex: 'uM5', sub: 'pb' }).state;
    const t = detonate(engine, s1);
    expect(pillboxAt(engine.env(t.state), 'uM5')).toBeNull();
    expect(t.state.pieces['g']!.loc.kind).toBe('eliminated');
  });

  it('a malfunction affects nothing: the Wire stays', () => {
    const { engine, s } = bed([ge('g', 'uM5'), ge('gfar', 'uA1')], { dice: [3, 3, 6, 6] });
    const s1 = act(engine, s, { type: 'test.fortPlace', fortSide: 'ge', counters: [{ kind: 'wire', hex: 'uM5', hidden: false }] }).state;
    const t = detonate(engine, s1);
    expect(ev(t.events, 'asl.dc.setMalfunction')).toHaveLength(1);
    expect(ev(t.events, 'asl.fort.removed')).toEqual([]);
  });

  it('an AFV is not affected, its CE crew is, with its CE DRM (Q&A to A23.71)', () => {
    const { engine, s } = bed([{ id: 'v', def: 'ge.pzivf2', side: 'ge', hex: 'uM5', tags: { ce: true } }, ge('gfar', 'uA1')], { dice: [3, 3, 5, 5] });
    const t = detonate(engine, s);
    const a = ev(t.events, 'sk1.fire.attack')[0]!;
    expect(a['drm']).toBe(-3);
    expect(t.state.pieces['v']!.tags['wreck']).toBeUndefined();
    const r = ev(t.events, 'sk1.fire.result').find((x) => x['unit'] === 'v');
    expect(r).toBeDefined();
    expect(JSON.stringify(r)).toMatch(/Crew Exposed/);
  });
});

describe('Defensive First Fire at a moving stack in its Location (Q&A [An95w; An96] to A23.7)', () => {
  /** The German moves g from uM7 into uM5, where the Russian Set DC is; g2 stands there already. */
  function walkIn(dice: number[] = []) {
    const { engine, s } = bed([ge('g', 'uM7'), ge('g2', 'uM5'), ge('gfar', 'uA1')], { phase: 'MPh', first: 'ge', dice });
    let x = act(engine, s, { type: 'move.start', units: ['g'] }).state;
    x = act(engine, x, { type: 'move.step', to: 'uM6' }).state;
    return { engine, s: x };
  }

  it('offered only once the moving stack is in its Location; only the moving units are attacked; 12 Residual FP', () => {
    let { engine, s } = walkIn([3, 3, 4, 4]);
    // At uM6 the Russian has its First Fire chance, but no detonation: the stack is not in the Set DC's Location.
    expect(engine.currentDecision(s)!.kind).toBe('firstFire');
    expect(check(engine, s, { type: 'fire.detonate', dc: 'd1' })).toMatch(/only against a moving stack in its Location/);
    s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.step', to: 'uM5' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'fire.detonate')).toBe(true);
    const t = detonate(engine, s);
    const a = ev(t.events, 'sk1.fire.attack')[0]!;
    // -3, and -1 FFNAM and -1 FFMO: the moving target's own DRM still apply (A23.71 takes away TEM only).
    expect(a).toMatchObject({ fp: 36, drm: -5 });
    expect(labels(a)).toEqual(expect.arrayContaining(['-1 FFNAM', '-1 FFMO']));
    expect(t.state.pieces['g']!.loc.kind).toBe('eliminated');
    expect(t.state.pieces['g2']!.loc.kind).toBe('hex');
    expect(t.state.hexMarkers['uM5']?.['residualFp']).toBe(12);
    expect(t.state.pieces['r1']!.tags).toMatchObject({ ftDcUsed: 'd1', firedSw: true, firedSwAs: 'first' });
  });
});

describe('a detonation in Defensive First Fire at a stack by a trench (ASLRB A23.71, B27.42)', () => {
  /** The German g walks from uM7 into uM5, the Set DC's Location, which holds an open trench; the Russian passes until then. */
  function toTrench(beneath: boolean) {
    const { engine, s } = bed([ge('g', 'uM7'), ge('gfar', 'uA1')], { phase: 'MPh', first: 'ge', dice: [3, 3, 4, 4] });
    let x = act(engine, s, { type: 'test.fortPlace', fortSide: 'ru', counters: [{ kind: 'trench', hex: 'uM5', hidden: false }] }).state;
    x = act(engine, x, { type: 'move.start', units: ['g'] }).state;
    x = act(engine, x, { type: 'move.step', to: 'uM6' }).state;
    x = act(engine, x, { type: 'defPass' }).state;
    x = act(engine, x, { type: 'move.step', to: 'uM5' }).state;
    if (beneath) {
      x = act(engine, x, { type: 'defPass' }).state;
      x = act(engine, x, { type: 'move.entrenchment', beneath: true }).state;
      expect(x.pieces['g']!.loc).toMatchObject({ hex: 'uM5', pos: { ent: expect.anything() } });
    }
    expect(engine.currentDecision(x)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    const t = detonate(engine, x);
    const a = ev(t.events, 'sk1.fire.attack')[0]!;
    const r = ev(t.events, 'sk1.fire.result').find((y) => y['unit'] === 'g')!;
    return { a, r, net: (a['drm'] as number) + ((r['drm'] as number | undefined) ?? 0) };
  }

  it('beneath the trench: no TEM and no FFMO (it entered the trench before this fire), FFNAM and the -3 only', () => {
    const { a, r, net } = toTrench(true);
    expect(a).toMatchObject({ fp: 36 });
    expect(net).toBe(-4);
    expect(labels(r).join(' | ')).toMatch(/no FFMO beneath the entrenchment/);
    // Its +2 is still not applied (A23.71).
    expect(labels(r).join(' | ')).not.toMatch(/\+2 TEM/);
  });

  it('in the hex on top of the trench: FFNAM and FFMO, as in Open Ground', () => {
    const { a, r, net } = toTrench(false);
    expect(net).toBe(-5);
    expect(labels(a)).toEqual(expect.arrayContaining(['-1 FFNAM', '-1 FFMO']));
    expect(labels(r).join(' | ')).not.toMatch(/no FFMO beneath/);
  });
});

describe('Random SW Destruction of a Set DC (ASLRB A9.74, A23.72)', () => {
  // A German 50mm mortar's Critical Hit on uM5 (the 12 column): a 2KIA on the Russian HS there.
  const shoot = (loc: string, hidden: boolean) => {
    const g = game({ pieces: [ru('r1', 'uA8', 'ru.458'), dc('d1', 'r1'), ru('r2', 'uM5'), ge('m', 'uM9'), { id: 'mtr', def: 'ge.MTR', side: 'ge', heldBy: 'm' }], phase: 'PFPh', first: 'ge', dice: [1, 1, 1, 1, 6] });
    const s = place(g.engine, g.state, { dc: 'd1', loc, detonator: 'r1', ...(hidden ? { hidden: true } : {}) });
    return { engine: g.engine, s, t: act(g.engine, s, { type: 'fire.ordnance', shot: { weapon: 'mtr', target: 'uM5', targetType: 'ATT' } }) };
  };

  it('an Indirect Fire Final KIA in its Location: a dr on the same column; a K eliminates it, as it has an X#', () => {
    const { engine, t } = shoot('uM5', false);
    expect(ev(t.events, 'asl.dc.setDestruction')[0]).toMatchObject({ dc: 'd1', loc: 'uM5', dr: 6, column: 12, result: 'K', destroyed: true });
    expect(setDcRecords(engine.env(t.state))).toEqual([]);
    expect(t.state.pieces['d1']!.loc.kind).toBe('eliminated');
  });

  it('a hidden one: its dr is the owner\'s secret; the German and a spectator see the same as with none there', () => {
    const A = shoot('uM5', true);
    const B = shoot('uA2', true);
    for (const v of ['ge', null] as const) {
      expect(seatStream(A.engine, A.s, A.t.events, v), String(v)).toBe(seatStream(B.engine, B.s, B.t.events, v));
      expect(seatView(A.engine, A.t.state, v), String(v)).toBe(seatView(B.engine, B.t.state, v));
    }
    expect(seatStream(A.engine, A.s, A.t.events, 'ru')).toContain('Random SW Destruction');
    expect(setDcRecords(A.engine.env(A.t.state))).toEqual([]);
  });
});
