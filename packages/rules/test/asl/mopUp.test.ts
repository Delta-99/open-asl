import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { MOPUP_GUARD_DECISION, czAt, isConcealed, mopUpDeclarations, realConcealedAt, storedControl } from '../../src';
import { bed, cz, of, play, settle, why } from './searchBed';

/*
 * Mopping Up (ASLRB A12.153, A20.23, A26.13, A26.14, A26.15) on the board u ground of `searchBed.ts`: I3-I5 is a
 * three-hex Two Story House, P5 a Single Story House, K1-K5 a five-hex house. German PFPh.
 */
const G = { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uI3' };
const pfph = (ru: Parameters<typeof bed>[0], ge: Parameters<typeof bed>[0] = [G], opts: Parameters<typeof bed>[1] = {}) => bed([...ge, ...ru], { phase: 'PFPh', ...opts });
const patch = (s: GameState, id: string, tags: Record<string, unknown>): GameState => ({ ...s, pieces: { ...s.pieces, [id]: { ...s.pieces[id]!, tags: { ...s.pieces[id]!.tags, ...tags } as never } } });
const declare = (units: string[]) => ({ type: 'mopUp.declare', units });

describe('A12.153 Mopping Up: who may declare it', () => {
  it('"an armed unpinned Good Order Infantry MMC in a multi-hex/multi-level building": the PFPh only; refused when pinned, TI, or having fired this Player Turn (A4.8)', () => {
    const { engine, state } = pfph([cz('d1', 'ru', 'uI5'), cz('d2', 'ru', 'uI5')]);
    expect(why(engine, state, declare(['g1']))).toBeNull();
    expect(why(engine, patch(state, 'g1', { pinned: true }), declare(['g1']))).toMatch(/pinned/);
    expect(why(engine, patch(state, 'g1', { ti: true }), declare(['g1']))).toMatch(/TI this Player Turn/);
    expect(why(engine, patch(state, 'g1', { fire: 'prep' }), declare(['g1']))).toMatch(/has fired this Player Turn/);
    expect(why(engine, patch(state, 'g1', { broken: true }), declare(['g1']))).toMatch(/Good Order/);
    const mph = bed([G], { phase: 'MPh' });
    expect(why(mph.engine, mph.state, declare(['g1']))).toMatch(/not|declared in your PFPh/);
  });

  it('a Single Story House is never Mopped Up (one hex, no upper level)', () => {
    const { engine, state } = pfph([], [{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'uP5' }]);
    expect(why(engine, state, declare(['g1']))).toMatch(/Single Story House/);
  });

  it('"that contains no unconcealed unbroken enemy unit": at any level; a broken or concealed enemy does not bar it', () => {
    const known = pfph([{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'uI5', level: 1 }]);
    expect(why(known.engine, known.state, declare(['g1']))).toMatch(/A Known unbroken enemy unit is in the building/);
    const broken = pfph([{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'uI5', level: 1, tags: { broken: true } }]);
    expect(why(broken.engine, broken.state, declare(['g1']))).toBeNull();
    const hid = pfph([{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'uI5', tags: { concealed: true } }, cz('c1', 'ru', 'uI5')]);
    expect(why(hid.engine, hid.state, declare(['g1']))).toBeNull();
  });

  it('"within two hexes of every ground level Location ... which it or a friendly unit does not actually Control"; "If necessary, two or more units in different hexes"', () => {
    // K1-K5: a German in K1 and one in K5 Control their own hexes; from K1, K4 is 3 hexes away, from K5, K2 is.
    const ge = [
      { id: 'a', def: 'ge.467', side: 'ge', hex: 'uK1' },
      { id: 'd', def: 'ge.467', side: 'ge', hex: 'uK5' },
    ];
    const { engine, state } = pfph([], ge);
    expect(why(engine, state, declare(['a']))).toMatch(/uK4 is 3 hexes away: Mop Up with another unit/);
    expect(why(engine, state, declare(['d']))).toMatch(/uK2 is 3 hexes away/);
    expect(why(engine, state, declare(['a', 'd']))).toBeNull();
    // The legal list: the set of two, since neither may alone.
    expect(mopUpDeclarations(engine.env(state), 'ge')).toEqual([['a', 'd']]);
    // A unit in K3 reaches every Location alone: with it, a set of two is not necessary.
    const more = pfph([], [...ge, { id: 'c', def: 'ge.467', side: 'ge', hex: 'uK3' }]);
    expect(why(more.engine, more.state, declare(['c']))).toBeNull();
    expect(why(more.engine, more.state, declare(['a', 'c']))).toMatch(/Not necessary/);
    expect(why(more.engine, more.state, declare(['a', 'd']))).toBeNull();
    expect(mopUpDeclarations(more.engine.env(more.state), 'ge')).toEqual([['c']]);
  });

  it('a rubbled or Blazing Location is not part of the building: a unit in one may not declare, and needs no reach to it', () => {
    const { engine, state } = pfph([], [{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'uK1' }]);
    const s = { ...state, ext: { ...state.ext, 'asl.rubble': { uK4: { from: 0, kind: 'stone' }, uK5: { from: 0, kind: 'stone' } } } };
    expect(why(engine, s, declare(['g1']))).toBeNull();
    const t = { ...state, ext: { ...state.ext, 'asl.rubble': { uK1: { from: 0, kind: 'stone' } } } };
    expect(why(engine, t, declare(['g1']))).toMatch(/not in a building/);
    const blaze = { ...state, ext: { ...state.ext, 'asl.fire': { uK4: { blaze: { since: '1:ge', kindledBy: null }, flames: [] }, uK5: { blaze: { since: '1:ge', kindledBy: null }, flames: [] } } } };
    expect(why(engine, blaze, declare(['g1']))).toBeNull();
  });

  it('"once per building per Player Turn"; "Once a side employs No-Quarter/Massacre (20.3-.4), it may no longer use Mopping Up"', () => {
    const { engine, state } = pfph([cz('d1', 'ru', 'uI5'), cz('d2', 'ru', 'uI5')], [G, { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uI4' }]);
    const s = settle(engine, play(engine, state, declare(['g1'])).state).state;
    expect(why(engine, s, declare(['g2']))).toMatch(/Already Mopped Up this Player Turn/);
    const nq = { ...state, ext: { ...state.ext, 'asl.prisoners': { noQuarter: ['ge'] } } };
    expect(why(engine, nq, declare(['g1']))).toMatch(/No Quarter employed/);
    const ms = { ...state, ext: { ...state.ext, 'asl.prisoners': { massacre: ['ge'] } } };
    expect(why(engine, ms, declare(['g1']))).toMatch(/No Quarter employed/);
  });
});

describe('A12.153 what Mopping Up does', () => {
  const run = (ru: Parameters<typeof bed>[0], ge: Parameters<typeof bed>[0] = [G], units = ['g1'], dice: number[] = [6, 6, 6, 6, 6, 6]) => {
    const { engine, state } = pfph(ru, ge, { dice });
    const t = play(engine, state, declare(units));
    const r = settle(engine, t.state);
    return { engine, state: r.state, events: [...t.events, ...r.events] };
  };

  it('the declaring units become TI; hidden units in the building are placed beneath a "?" and stay concealed; every Dummy goes; other "?" remain', () => {
    const r = run([
      { id: 'h1', def: 'ru.447', side: 'ru', hex: 'uI5', tags: { hip: true } },
      { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uI4', level: 1, tags: { concealed: true } },
      cz('c2', 'ru', 'uI4', 1),
      cz('c3', 'ru', 'uI4', 1),
      cz('d1', 'ru', 'uI3', 1),
      cz('d2', 'ru', 'uI3', 1),
    ]);
    const env = r.engine.env(r.state);
    expect(r.state.pieces['g1']!.tags['ti']).toBe(true);
    expect(r.state.pieces['h1']!.tags['hip']).toBeUndefined();
    expect(isConcealed(r.state.pieces['h1']!)).toBe(true);
    expect(realConcealedAt(env, 'uI5', 'ru').map((p) => p.id)).toEqual(['h1']);
    expect(czAt(env, 'uI5', 'ru')).toHaveLength(1);
    // The Dummy stack on I3 level 1 gone; the extra "?" over the I4 level 1 squad gone, its own kept.
    expect(czAt(env, 'uI3:1', 'ru')).toHaveLength(0);
    expect(czAt(env, 'uI4:1', 'ru')).toHaveLength(1);
    expect(isConcealed(r.state.pieces['r2']!)).toBe(true);
    expect(of(r, 'asl.mopUp.result')[0]).toMatchObject({ secured: false, placed: ['uI5'], dummies: 3, surrender: [] });
    // Not secured: no Control changes.
    expect(of(r, 'sk1.control')).toEqual([]);
  });

  it('secured: Control of the building, its hexes and Locations (A26.13 EXC, A26.14); the broken units surrender to the ATTACKER\'s choice of Guard, SW abandoned (A20.24)', () => {
    const r = run(
      [cz('d1', 'ru', 'uI5'), cz('d2', 'ru', 'uI5'), { id: 'b1', def: 'ru.447', side: 'ru', hex: 'uI4', level: 1, tags: { broken: true } }, { id: 'w1', def: 'ru.LMG', side: 'ru', heldBy: 'b1' }],
      [G, { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uI5' }],
    );
    const c = storedControl(r.engine.env(r.state));
    expect(c.buildings['u-B11']).toBe('ge');
    expect([c.hexes['uI3'], c.hexes['uI4'], c.hexes['uI5']]).toEqual(['ge', 'ge', 'ge']);
    expect([c.locations?.['uI3:1'], c.locations?.['uI4:1'], c.locations?.['uI5:1']]).toEqual(['ge', 'ge', 'ge']);
    const declared = r.state.ext['asl.control.declared'] as typeof c;
    expect(declared.buildings['u-B11']).toBe('ge');
    expect(r.state.pieces['b1']!.loc.kind).toBe('guarded');
    expect(r.state.pieces['w1']!.loc).toMatchObject({ kind: 'hex', hex: 'uI4', level: 1 });
    expect(of(r, 'asl.prisoners.captured')[0]).toMatchObject({ unit: 'b1', how: 'surrender', why: 'mopUp' });
  });

  it('two eligible Guards: the ATTACKER chooses on the map (the mopUpGuard decision), "regardless of their proximity"', () => {
    const { engine, state } = pfph([{ id: 'b1', def: 'ru.447', side: 'ru', hex: 'uI5', level: 1, tags: { broken: true } }], [G, { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uI4' }], { dice: [6] });
    let s = play(engine, state, declare(['g1'])).state;
    s = settle(engine, s, MOPUP_GUARD_DECISION).state;
    const d = engine.currentDecision(s)!;
    expect(d.kind).toBe(MOPUP_GUARD_DECISION);
    expect([...(d.data as { guards: string[] }).guards].sort()).toEqual(['g1', 'g2']);
    s = play(engine, s, { type: 'mopUp.guard', guard: 'g1' }).state;
    expect(s.pieces['b1']!.loc).toEqual({ kind: 'guarded', by: 'g1' });
  });

  it('they surrender even where A20.21 bars a RtPh surrender (a Fanatic unit; Q&A [K33-ARE] to A12.153 & A20.21)', () => {
    const r = run([{ id: 'b1', def: 'ru.447', side: 'ru', hex: 'uI5', level: 1, tags: { broken: true, fanatic: true } }]);
    expect(r.state.pieces['b1']!.loc.kind).toBe('guarded');
  });

  it('a concealed declaring unit in the LOS of a Good Order enemy within 16 hexes loses its "?" (A12.141 Case C)', () => {
    const r = run([{ id: 'r9', def: 'ru.447', side: 'ru', hex: 'uH3' }], [{ ...G, tags: { concealed: true } }, cz('gq', 'ge', 'uI3')]);
    expect(of(r, 'sk4.concealment.lost').some((p) => p['reason'] === 'mopUp')).toBe(true);
  });

  it('the record of the buildings Mopped Up is gone with the PFPh: allowed again next Player Turn', () => {
    const { engine, state } = pfph([cz('d1', 'ru', 'uI5'), cz('d2', 'ru', 'uI5')]);
    let s = settle(engine, play(engine, state, declare(['g1'])).state).state;
    expect(s.ext['asl.mopUp']).toBeDefined();
    s = play(engine, s, { type: 'endPhase' }).state;
    expect(s.ext['asl.mopUp']).toBeUndefined();
  });
});
