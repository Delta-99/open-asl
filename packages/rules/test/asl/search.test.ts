import { describe, expect, it } from 'vitest';
import { SEARCH_HEXES_DECISION, accessibleHexes, moveState, czAt, isConcealed, leaveOutChoices, searchDrm, searchIllegal, storedControl, type SearchHexesData } from '../../src';
import { MOVE } from '../../src/sk1/moveState';
import { bed, cz, of, play, settle, why } from './searchBed';

/*
 * Searching (ASLRB A12.152), sentence by sentence, on the board u ground of `searchBed.ts`. The German moving stack ends its
 * move in Q4 (or P4) beside the Russian P3 house and P4 orchard; the dice are forced where a test needs them.
 */
const G = { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uQ4' };

describe('A12.152 Searching: who may Search', () => {
  it('"Search" is the moving stack\'s: a stack that has not left its hex may Search, its move being the Search MF', () => {
    const { engine, state } = bed([G, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uA1' }]);
    expect(why(engine, state, { type: 'move.search' })).toMatch(/No stack is moving/);
    const s = play(engine, state, { type: 'move.start', units: ['g1'] }).state;
    expect(searchIllegal(engine.env(s))).toBeNull();
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.search')).toBe(true);
  });

  it('"provided that all units making the attempt are neither Pinned nor using Assault Movement"; Good Order; a SMC alone may not (chart: MMC only)', () => {
    const { engine, state } = bed([G, { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uR4' }, { id: 'l1', def: 'ge.L91', side: 'ge', hex: 'uR3' }]);
    const am = play(engine, state, { type: 'move.start', units: ['g1'], assault: true }).state;
    expect(why(engine, am, { type: 'move.search' })).toMatch(/Assault Movement: no Search \(ASLRB A12.152\)/);
    const lone = play(engine, state, { type: 'move.start', units: ['l1'] }).state;
    expect(why(engine, lone, { type: 'move.search' })).toMatch(/A SMC alone does not Search/);
    const pinned = { ...state, pieces: { ...state.pieces, g2: { ...state.pieces['g2']!, tags: { ...state.pieces['g2']!.tags } } } };
    const p2 = play(engine, pinned, { type: 'move.start', units: ['g2'] }).state;
    const pinnedNow = { ...p2, pieces: { ...p2.pieces, g2: { ...p2.pieces['g2']!, tags: { ...p2.pieces['g2']!.tags, pinned: true } } } };
    expect(searchIllegal(engine.env(pinnedNow))).toMatch(/g2 is pinned: no Search/);
  });

  it('a stack in Bypass does not Search (Sequence of Play 3.41A "Non-Bypassing ... Infantry/Cavalry"): the reason holds for Cavalry, which may end its move in Bypass (A13.3)', () => {
    const { engine, state } = bed([G, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uA1' }]);
    const s = play(engine, state, { type: 'move.start', units: ['g1'] }).state;
    const ms = moveState(engine.env(s))!;
    const inBypass = { ...s, ext: { ...s.ext, [MOVE]: { ...ms, bypass: { hex: 'uQ4', vertex: 0 } } } };
    const reason = searchIllegal(engine.env(inBypass));
    expect(reason).toMatch(/only a non-Bypassing one may \(ASLRB A12\.152\)/);
    expect(reason).not.toMatch(/may not end its move in Bypass/);
  });

  it('one additional MF: refused with no MF left; it is spent in place and ends the move (A12.152 "ends its move")', () => {
    const { engine, state } = bed([{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'uU4' }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uA1' }], { dice: [6, 6, 6, 6, 6, 6] });
    let s = play(engine, state, { type: 'move.start', units: ['g1'] }).state;
    for (const to of ['uT4', 'uS4', 'uR4', 'uQ4']) s = settle(engine, play(engine, s, { type: 'move.step', to }).state).state;
    expect(why(engine, s, { type: 'move.search' })).toMatch(/No MF left for the Search MF/);
    // Three MF spent: one left for the Search.
    let s2 = play(engine, state, { type: 'move.start', units: ['g1'] }).state;
    for (const to of ['uT4', 'uS4', 'uR4']) s2 = settle(engine, play(engine, s2, { type: 'move.step', to }).state).state;
    const t = play(engine, s2, { type: 'move.search' });
    expect(of(t, 'asl.search')).toHaveLength(1);
    const after = settle(engine, t.state);
    expect(after.state.ext['sk1.move']).toBeUndefined();
    expect(after.state.pieces['g1']!.tags['moved']).toBe(true);
  });

  it('"Regardless of the outcome, that unit or moving stack is TI for the remainder of that Player Turn": every unit, the leader too', () => {
    const { engine, state } = bed([G, { id: 'l1', def: 'ge.L91', side: 'ge', hex: 'uQ4' }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uA1' }], { dice: [6] });
    let s = play(engine, state, { type: 'move.start', units: ['g1', 'l1'] }).state;
    s = settle(engine, play(engine, s, { type: 'move.search' }).state).state;
    expect(s.pieces['g1']!.tags['ti']).toBe(true);
    expect(s.pieces['l1']!.tags['ti']).toBe(true);
    // A TI unit may not advance or fire this Player Turn (A4.8).
    expect(engine.env(s).query('unit.cannotAdvance', { unit: 'g1' }, null)).toMatch(/TI this Player Turn/);
  });
});

describe('A12.152 the Search dr and its drm', () => {
  it('-1 per Stealthy unit, -1 per HS equivalent beyond one HS, + the best leader, +1 per Lax and per CX unit', () => {
    const { engine, state } = bed([
      { id: 'a', def: 'ge.467', side: 'ge', hex: 'uQ4', tags: { stealthy: true } },
      { id: 'b', def: 'ge.467', side: 'ge', hex: 'uQ4', tags: { lax: true, cx: true } },
      { id: 'h', def: 'ge.237', side: 'ge', hex: 'uQ4' },
      { id: 'l', def: 'ge.L91', side: 'ge', hex: 'uQ4' },
    ]);
    const env = engine.env(state);
    // CX as Double Time leaves it during the move (the phase start clears a set-up marker).
    const ps = ['a', 'b', 'h', 'l'].map((x) => (x === 'b' ? { ...state.pieces[x]!, tags: { ...state.pieces[x]!.tags, cx: true } } : state.pieces[x]!));
    // Stealthy -1; HS: 2 + 2 + 1 = 5, -4; 9-1 -1; Lax +1; CX +1: -4 (Q&A to E1.91: per unit).
    expect(searchDrm(env, ps)).toEqual({ drm: -4, parts: ['-1 Stealthy', '-4 HS equivalents beyond one', '-1 leader', '+1 Lax', '+1 CX'] });
    // One squad (the A12.153 example's "extra HS"): -1; one HS: none.
    expect(searchDrm(env, [state.pieces['a']!]).drm).toBe(-2);
    expect(searchDrm(env, [state.pieces['h']!]).drm).toBe(0);
  });

  it('the Final dr is the number of Accessible hexes other than its own the ATTACKER leaves out, chosen after the dr; any of them, the own hex never', () => {
    // dr 4, drm -1 (one squad): Final 3 of Q4's six Accessible hexes.
    const { engine, state } = bed([G, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uA1' }], { dice: [4] });
    let s = play(engine, state, { type: 'move.start', units: ['g1'] }).state;
    const t = play(engine, s, { type: 'move.search' });
    expect(of(t, 'asl.search')[0]).toMatchObject({ dr: 4, drm: -1, final: 3, leaveOut: 3, hexes: ['uP3', 'uP4', 'uQ3', 'uQ5', 'uR3', 'uR4'] });
    s = t.state;
    const d = engine.currentDecision(s)!;
    expect(d.kind).toBe(SEARCH_HEXES_DECISION);
    expect(d.owner).toBe('ge');
    expect((d.data as unknown as SearchHexesData).leaveOut).toBe(3);
    expect(engine.legalActions(s, 'ge')).toHaveLength(leaveOutChoices(['uP3', 'uP4', 'uQ3', 'uQ5', 'uR3', 'uR4'], 3).length);
    expect(why(engine, s, { type: 'search.hexes', leaveOut: ['uQ4', 'uP3', 'uP4'] })).toMatch(/always searched/);
    expect(why(engine, s, { type: 'search.hexes', leaveOut: ['uP3', 'uP4'] })).toMatch(/exactly 3 hexes/);
    // Open Ground and the hex just traversed may be left out like any other (A12.152).
    const done = play(engine, s, { type: 'search.hexes', leaveOut: ['uQ5', 'uR3', 'uR4'] });
    const all = settle(engine, done.state);
    expect(of({ events: [...done.events, ...all.events] }, 'asl.search.hexes')[0]).toMatchObject({ searched: ['uQ4', 'uP3', 'uP4', 'uQ3'], leftOut: ['uQ5', 'uR3', 'uR4'] });
  });

  it('none asked when the Final dr is ≤ 0 (all searched) or ≥ the Accessible hexes (its own hex only)', () => {
    const cases: [number, typeof G[], number][] = [
      // Two squads, drm -3: dr 1, Final -2: every hex.
      [1, [G, { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uQ4' }], 7],
      // A Lax HS, drm +1: dr 6, Final 7: its own hex only.
      [6, [{ id: 'g1', def: 'ge.237', side: 'ge', hex: 'uQ4', tags: { lax: true } } as typeof G], 1],
    ];
    for (const [dr, units, n] of cases) {
      const { engine, state } = bed([...units, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uA1' }], { dice: [dr] });
      const s = play(engine, state, { type: 'move.start', units: units.map((u) => u.id) }).state;
      const t = play(engine, s, { type: 'move.search' });
      expect(engine.currentDecision(t.state)?.kind).not.toBe(SEARCH_HEXES_DECISION);
      const all = settle(engine, t.state);
      const hexes = of({ events: [...t.events, ...all.events] }, 'asl.search.hexes')[0]!;
      expect((hexes['searched'] as string[]).length, `dr ${dr}`).toBe(n);
    }
  });

  it('a searcher on a board edge: the dr counts against the Accessible hexes it has (Q&A [K33] to A12.152)', () => {
    const { engine, state } = bed([{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'uGG1' }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uA1' }]);
    const hexes = accessibleHexes(engine.env(state), 'uGG1');
    expect(hexes.length).toBeLessThan(6);
  });

  it('Accessible: from level 1 of a house, the same level next door and the stairs; the hex is searched whole (Q&A [J1] to A12.152)', () => {
    const { engine, state } = bed([{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'uI4', level: 1 }]);
    expect(accessibleHexes(engine.env(state), 'uI4:1')).toEqual(['uI3', 'uI5']);
  });
});

describe('A12.152 what a searched hex reveals', () => {
  // P3 (house): a concealed 4-4-7 under one "?" on the ground, a hidden 4-4-7 on level 1. P4: a Dummy stack of two. Q3: a
  // 4-5-8 under three "?" (two Dummies). Q5: a hidden squad (left out).
  const RU = [
    { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uP3', tags: { concealed: true } },
    cz('c1', 'ru', 'uP3'),
    { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uP3', level: 1, tags: { hip: true } },
    cz('d1', 'ru', 'uP4'),
    cz('d2', 'ru', 'uP4'),
    { id: 'r3', def: 'ru.458', side: 'ru', hex: 'uQ3', tags: { concealed: true } },
    cz('c3', 'ru', 'uQ3'),
    cz('c4', 'ru', 'uQ3'),
    cz('c5', 'ru', 'uQ3'),
    { id: 'r4', def: 'ru.447', side: 'ru', hex: 'uQ5', tags: { hip: true } },
  ];
  const search = (leaveOut: string[], dice: number[]) => {
    const { engine, state } = bed([G, ...RU], { dice });
    let s = play(engine, state, { type: 'move.start', units: ['g1'] }).state;
    const t1 = play(engine, s, { type: 'move.search' });
    s = t1.state;
    const t2 = engine.currentDecision(s)?.kind === SEARCH_HEXES_DECISION ? play(engine, s, { type: 'search.hexes', leaveOut }) : { state: s, events: [] };
    const t3 = settle(engine, t2.state);
    return { engine, state: t3.state, events: [...t1.events, ...t2.events, ...t3.events] };
  };

  it('every Location of a searched hex: concealed units lose their "?", hidden ones are placed beneath a "?" and lose it (Cases A/F), Dummies go; a left-out hex keeps all', () => {
    // dr 3 - 1 = 2: leave out Q5 and R4.
    const r = search(['uQ5', 'uR4'], [3, 6]);
    const env = r.engine.env(r.state);
    expect(isConcealed(r.state.pieces['r1']!)).toBe(false);
    expect(r.state.pieces['r2']!.tags['hip']).toBeUndefined();
    expect(isConcealed(r.state.pieces['r2']!)).toBe(false);
    expect(isConcealed(r.state.pieces['r3']!)).toBe(false);
    expect(czAt(env, 'uP4', 'ru')).toHaveLength(0);
    expect(czAt(env, 'uQ3', 'ru')).toHaveLength(0);
    expect(czAt(env, 'uP3', 'ru')).toHaveLength(0);
    // Q5 was left out: its hidden squad is still hidden.
    expect(r.state.pieces['r4']!.tags['hip']).toBe(true);
    const lost = of(r, 'sk4.concealment.lost').filter((p) => p['reason'] === 'searched');
    expect(lost.flatMap((p) => p['units'] as string[]).sort()).toEqual(['r1', 'r2', 'r3']);
    // The hidden unit went beneath a "?" first (A12.31): its gain and then its loss.
    expect(of(r, 'sk4.concealment.gained').some((p) => (p['units'] as string[]).includes('r2') && p['reason'] === 'hip')).toBe(true);
    const dummies = of(r, 'asl.cz.dummyRemoved').filter((p) => p['reason'] === 'searched');
    expect(dummies.map((p) => [p['loc'], p['n']])).toEqual([
      ['uP4', 2],
      ['uQ3', 2],
    ]);
    const found = of(r, 'asl.search.found');
    expect(found.map((f) => f['hex'])).toEqual(['uQ4', 'uP3', 'uP4', 'uQ3', 'uR3']);
    expect(found.find((f) => f['hex'] === 'uP3')).toMatchObject({ units: [{ def: 'ru.447', loc: 'uP3' }], hidden: [{ def: 'ru.447', loc: 'uP3:1' }], dummies: 0 });
    expect(of(r, 'sk4.concealment.lost').some((p) => p['reason'] === 'searched' && (p['units'] as string[]).includes('r4'))).toBe(false);
  });

  it('Control of each Location searched is verified (A26.15): a Location taken unseen by a concealed unit reads true for the searcher', () => {
    const { engine, state } = bed([G, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uQ3', tags: { concealed: true } }, cz('c1', 'ru', 'uQ3')], { dice: [1, 6] });
    // The truth gives Q3 to the Russians; the declared Control does not (a concealed unit declares nothing).
    const truth = storedControl(engine.env(state));
    expect(truth.hexes['uQ3']).toBe('ru');
    expect((state.ext['asl.control.declared'] as { hexes: Record<string, string> } | undefined)?.hexes['uQ3']).toBeUndefined();
    let s = play(engine, state, { type: 'move.start', units: ['g1'] }).state;
    s = settle(engine, play(engine, s, { type: 'move.search' }).state).state;
    expect((s.ext['asl.control.declared'] as { hexes: Record<string, string> }).hexes['uQ3']).toBe('ru');
  });

  it('a concealed searcher in the LOS of a Good Order enemy within 16 hexes loses its "?" (A12.141 Case C)', () => {
    const { engine, state } = bed([{ ...G, tags: { concealed: true } }, cz('gq', 'ge', 'uQ4'), { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uO4' }], { dice: [6, 6] });
    let s = play(engine, state, { type: 'move.start', units: ['g1', 'gq'] }).state;
    const t = play(engine, s, { type: 'move.search' });
    s = t.state;
    expect(of(t, 'sk4.concealment.lost').some((p) => p['reason'] === 'search' && (p['units'] as string[]).includes('g1'))).toBe(true);
  });

  it('A8.2: Residual FP waits for the Search: the reveal comes first, then the Residual FP attack and the First Fire offer (A8.1)', () => {
    const { engine, state } = bed([G, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uO4' }, { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uP3', tags: { concealed: true } }, cz('c1', 'ru', 'uP3')], { dice: [1, 6, 6, 6, 6, 6] });
    let s = play(engine, state, { type: 'move.start', units: ['g1'] }).state;
    // Residual FP left in Q4, to a lower DRM than the stack has drawn there.
    s = { ...s, hexMarkers: { ...s.hexMarkers, uQ4: { ...(s.hexMarkers['uQ4'] ?? {}), residualFp: 4 } } };
    const t1 = play(engine, s, { type: 'move.search' });
    const t = settle(engine, t1.state, 'firstFire');
    const types = [...t1.events, ...t.events].map((e) => e.type);
    const found = types.lastIndexOf('asl.search.found');
    const fire = types.indexOf('sk1.fire.attack');
    expect(found).toBeGreaterThan(-1);
    expect(fire).toBeGreaterThan(found);
    expect(engine.currentDecision(t.state)?.kind).toBe('firstFire');
  });

  it('a hidden minefield in a hex searched shows its presence only (B28.48); hidden Wire beside the searchers is shown by its own LOS reveal before any Search (A12.33)', () => {
    const { engine, state } = bed([G], { dice: [3, 6] });
    // Set where no Good Order German unit has yet had a LOS to them (A12.33's own reveal comes with a move or a phase).
    const counters = [
      { id: 'ru.fort1', side: 'ru', kind: 'wire', hex: 'uP4', hidden: true },
      { id: 'ru.fort2', side: 'ru', kind: 'mines', hex: 'uQ3', hidden: true, mines: { ap: 12 } },
      { id: 'ru.fort3', side: 'ru', kind: 'wire', hex: 'uR4', hidden: true },
    ];
    let s: typeof state = { ...state, ext: { ...state.ext, 'asl.fortifications': { counters } } };
    s = play(engine, s, { type: 'move.start', units: ['g1'] }).state;
    const t1 = play(engine, s, { type: 'move.search' });
    // dr 3 - 1: leave out two, R4 among them.
    const t2 = play(engine, t1.state, { type: 'search.hexes', leaveOut: ['uR3', 'uR4'] });
    const r = settle(engine, t2.state);
    const recs = (r.state.ext['asl.fortifications'] as { counters: { id: string; revealed?: true; mines?: { strengthRevealed?: true } }[] }).counters;
    expect(recs.find((c) => c.id === 'ru.fort1')!.revealed).toBe(true);
    expect(recs.find((c) => c.id === 'ru.fort2')!.revealed).toBe(true);
    expect(recs.find((c) => c.id === 'ru.fort2')!.mines?.strengthRevealed).toBeUndefined();
    const all = [...t1.events, ...t2.events, ...r.events];
    const reasons = (id: string) => of({ events: all }, 'asl.fort.revealed').filter((p) => (p['counter'] as { id: string }).id === id).map((p) => p['reason']);
    expect(reasons('ru.fort1')).toEqual(['los']);
    expect(reasons('ru.fort3')).toEqual(['los']);
    const found = of({ events: all }, 'asl.search.found');
    expect(found.find((f) => f['hex'] === 'uP4')!['forts']).toEqual([]);
    expect(found.find((f) => f['hex'] === 'uQ3')!['mines']).toBe('presence');
  });
});
