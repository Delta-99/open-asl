import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent } from '@asl/engine';
import { CZ_DEF_ID, MOPUP_GUARD_DECISION, SEARCH_HEXES_DECISION, czAt, fortificationView, fortifiedKnownTo, isConcealed, realConcealedAt, redactState, shownUnfortified, storedControl } from '@asl/rules';
import { ASL_TESTBED_SEARCH_SCENARIO, fixtureActions, fixturesFor, hexesWhere, newGame } from '../src';
import { slow } from '../../../testing/slow';

/*
 * TB16 Full ASL Test Bed: Search (ASLRB A12.152-A12.154) and its fixtures, built as the app builds them; the A12.153 and
 * A26.15 examples as written, on the I3-I5 Two Story House of board u.
 */
type Bed = { engine: Engine; s: GameState };
const build = (id: string): Bed => {
  const g = newGame(ASL_TESTBED_SEARCH_SCENARIO, 'fixture-test');
  let s = g.state;
  for (const a of fixtureActions(g.engine, s, id)) s = g.engine.submit(s, a).state;
  return { engine: g.engine, s };
};
const unit = (s: GameState, side: string, def: string, n = 1) => Object.values(s.pieces).filter((p) => p.side === side && p.defId === def).sort((a, b) => (a.id < b.id ? -1 : 1))[n - 1]!.id;
function act(b: Bed, a: Record<string, unknown>): LoggedEvent[] {
  const d = b.engine.currentDecision(b.s)!;
  const full = { side: d.owner, decisionId: d.id, ...a } as Action;
  const why = b.engine.validate(b.s, full);
  if (why) throw new Error(`${a['type']}: ${why}`);
  const t = b.engine.submit(b.s, full);
  b.s = t.state;
  return t.events as LoggedEvent[];
}
/** Windows take `yes` for the Casualty dr (else their fallback), First Fire passes, the first legal hexes / Guard. */
function settle(b: Bed, casualty = true): LoggedEvent[] {
  const out: LoggedEvent[] = [];
  for (let i = 0; i < 40; i++) {
    const d = b.engine.currentDecision(b.s)!;
    if (d.kind === 'phase') break;
    const legal = b.engine.legalActions(b.s, d.owner);
    const w = d.data as { window?: string; fallback?: unknown };
    const a =
      d.kind === 'asl.cz.window' ? { type: 'cz.window', choice: w.window === 'searchCasualty' ? { yes: casualty } : w.fallback } : d.kind === 'firstFire' ? { type: 'defPass' } : d.kind === SEARCH_HEXES_DECISION || d.kind === MOPUP_GUARD_DECISION ? legal[0]! : null;
    if (!a) break;
    const { side: _s, decisionId: _d, ...rest } = a as Action;
    void _s;
    void _d;
    out.push(...act(b, rest));
  }
  return out;
}
const of = (es: LoggedEvent[], type: string) => es.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
/** The German moving stack in `hex` with its "?" Searches. */
function search(b: Bed, hex: string): LoggedEvent[] {
  const units = Object.values(b.s.pieces).filter((p) => p.side === 'ge' && p.loc.kind === 'hex' && p.loc.hex === hex).map((p) => p.id).sort();
  act(b, { type: 'move.start', units });
  return [...act(b, { type: 'move.search' })];
}

describe('TB16 Full ASL Test Bed: Search', () => {
  it('T15\'s forces with two HIP squad-equivalents, one Fortified Location, mines with a Dummy, Wire, Booby Traps on board u, broken units in I4; every Russian setup hex within reach of red terrain', () => {
    const sc = ASL_TESTBED_SEARCH_SCENARIO;
    const ssr = Object.fromEntries(sc.ssr.map((r) => [r.module, r.params as Record<string, unknown>]));
    expect(ssr['hidden-units']).toMatchObject({ side: 'ru', quota: 2 });
    expect(ssr['fortified-buildings']).toMatchObject({ side: 'ru', count: 1, unit: 'location', exact: true });
    expect(ssr['fortifications']).toMatchObject({ wire: 1, roadblocks: 1, mines: { factors: 12, known: 24, dummies: 1 } });
    expect(ssr['booby-traps']).toMatchObject({ side: 'ru', boards: ['u'], level: 'C' });
    expect(ssr['set-up-broken']).toMatchObject({ side: 'ru', hexes: ['uI4'] });
    expect(sc.forces.find((f) => f.side === 'ru')!.concealment).toBe(8);
    const area = (sc.forces.find((f) => f.side === 'ru')!.setup as { hexes: string[] }).hexes;
    expect(area).toEqual(hexesWhere('u', { rows: ['C', 'P'] }));
    expect(fixturesFor('asl-testbed-search').map((f) => f.id)).toEqual(['search-basic', 'search-hidden', 'search-mines', 'search-fortified', 'mopup', 'mopup-hidden', 'mopup-guards', 'mopup-barred']);
  });

  it('search-basic: the 4-6-7 in Q4 Searches; the hexes left out are chosen after the dr; P3 and P4 show what is under their "?"', () => {
    const b = build('search-basic');
    expect(b.s.phase).toBe('MPh');
    const g = unit(b.s, 'ge', 'ge.467', 3);
    expect(b.s.pieces[g]!.loc).toMatchObject({ hex: 'uQ4' });
    const ev = [...search(b, 'uQ4')];
    // Leave out every hex but P3 and P4 when asked.
    const d = b.engine.currentDecision(b.s)!;
    if (d.kind === SEARCH_HEXES_DECISION) {
      const n = (d.data as { leaveOut: number }).leaveOut;
      const order = ['uR4', 'uR3', 'uQ5', 'uQ3', 'uP4', 'uP3'];
      ev.push(...act(b, { type: 'search.hexes', leaveOut: order.slice(0, n) }));
    }
    ev.push(...settle(b));
    const searched = of(ev, 'asl.search.hexes')[0]!['searched'] as string[];
    expect(searched[0]).toBe('uQ4');
    expect(searched).toEqual(expect.arrayContaining(['uP3', 'uP4']));
    expect(b.s.pieces[g]!.tags['ti']).toBe(true);
    const env = b.engine.env(b.s);
    for (const hex of ['uP3', 'uP4'])
      if (searched.includes(hex)) {
        expect(czAt(env, hex, 'ru'), hex).toHaveLength(0);
        expect(realConcealedAt(env, hex, 'ru'), hex).toHaveLength(0);
      } else expect(czAt(env, hex, 'ru').length, hex).toBeGreaterThan(0);
  }, slow(60_000));

  it('search-hidden: the HIP 4-4-7 in P3 is placed beneath a "?" and revealed (A12.31); hidden Wire beside the searcher was shown already by its LOS (A12.33)', () => {
    const b = build('search-hidden');
    const r = unit(b.s, 'ru', 'ru.447', 2);
    expect(b.s.pieces[r]!.tags['hip']).toBe(true);
    // The German seat sees no squad before the Search; the Wire in O4, in its LOS since it came to P4, it does (A12.33).
    expect(redactState(b.engine, b.s, 'ge').pieces[r]).toBeUndefined();
    expect(fortificationView(b.engine.env(b.s), 'ge').find((c) => c.kind === 'wire')).toMatchObject({ hex: 'uO4' });
    const ev = [...search(b, 'uP4')];
    if (b.engine.currentDecision(b.s)!.kind === SEARCH_HEXES_DECISION) ev.push(...act(b, { type: 'search.hexes', leaveOut: (b.engine.currentDecision(b.s)!.data as { hexes: string[]; leaveOut: number }).hexes.filter((h) => h !== 'uP3' && h !== 'uO4').slice(0, (b.engine.currentDecision(b.s)!.data as { leaveOut: number }).leaveOut) }));
    ev.push(...settle(b));
    const searched = of(ev, 'asl.search.hexes')[0]!['searched'] as string[];
    expect(searched).toContain('uP3');
    if (searched.includes('uP3')) {
      expect(b.s.pieces[r]!.tags['hip']).toBeUndefined();
      expect(isConcealed(b.s.pieces[r]!)).toBe(false);
      expect(redactState(b.engine, b.s, 'ge').pieces[r]).toBeDefined();
    }
    if (searched.includes('uO4')) expect(fortificationView(b.engine.env(b.s), 'ge').find((c) => c.kind === 'wire')).toMatchObject({ hex: 'uO4' });
  }, slow(60_000));

  it('search-mines: a hidden minefield shows its presence only, a Known Minefield counter strength down (B28.48); the Dummy is removed (B28.47)', () => {
    const b = build('search-mines');
    const ev = [...search(b, 'uP4')];
    if (b.engine.currentDecision(b.s)!.kind === SEARCH_HEXES_DECISION) {
      const d = b.engine.currentDecision(b.s)!.data as { hexes: string[]; leaveOut: number };
      ev.push(...act(b, { type: 'search.hexes', leaveOut: d.hexes.filter((h) => h !== 'uO4' && h !== 'uP5').slice(0, d.leaveOut) }));
    }
    ev.push(...settle(b));
    const searched = of(ev, 'asl.search.hexes')[0]!['searched'] as string[];
    const seen = fortificationView(b.engine.env(b.s), 'ge');
    expect(searched).toEqual(expect.arrayContaining(['uO4', 'uP5']));
    if (searched.includes('uO4')) {
      const m = seen.find((c) => c.hex === 'uO4' && c.kind === 'mines')!;
      expect(m.revealed).toBe(true);
      expect(m.mines?.ap).toBeUndefined();
      expect(m.mines?.strengthRevealed).toBeUndefined();
    }
    if (searched.includes('uP5')) expect(seen.some((c) => c.hex === 'uP5')).toBe(false);
  }, slow(60_000));

  it('search-fortified: P3\'s ground level revealed as the Fortified Location, its level 1 shown not to be (B23.911)', () => {
    const b = build('search-fortified');
    const ev = [...search(b, 'uQ4')];
    if (b.engine.currentDecision(b.s)!.kind === SEARCH_HEXES_DECISION) {
      const d = b.engine.currentDecision(b.s)!.data as { hexes: string[]; leaveOut: number };
      ev.push(...act(b, { type: 'search.hexes', leaveOut: d.hexes.filter((h) => h !== 'uP3').slice(0, d.leaveOut) }));
    }
    ev.push(...settle(b));
    const searched = of(ev, 'asl.search.hexes')[0]!['searched'] as string[];
    expect(searched).toContain('uP3');
    if (searched.includes('uP3')) {
      expect(fortifiedKnownTo(b.engine.env(b.s), 'uP3', 'ge')).toBe(true);
      expect(shownUnfortified(b.engine.env(b.s))).toContain('uP3:1');
    }
  }, slow(60_000));

  it('the A26.15 example: Mopping Up I3-I5 (not a Rowhouse) makes the broken 4-4-7 surrender and gives every Location, hex and the building; the Fortified Location revealed (mopup)', () => {
    const b = build('mopup');
    expect(b.s.phase).toBe('PFPh');
    const g = unit(b.s, 'ge', 'ge.467', 3);
    const r = unit(b.s, 'ru', 'ru.447', 4);
    expect(b.s.pieces[r]!.tags['broken']).toBe(true);
    const ev = act(b, { type: 'mopUp.declare', units: [g] });
    ev.push(...settle(b));
    expect(of(ev, 'asl.mopUp.result')[0]).toMatchObject({ secured: true, dummies: 2, fortified: ['uI4'], surrender: [r] });
    expect(b.s.pieces[r]!.loc).toEqual({ kind: 'guarded', by: g });
    const c = storedControl(b.engine.env(b.s));
    expect(c.buildings['u-B11']).toBe('ge');
    for (const h of ['uI3', 'uI4', 'uI5']) expect(c.hexes[h], h).toBe('ge');
    for (const l of ['uI3:1', 'uI4:1', 'uI5:1']) expect(c.locations?.[l], l).toBe('ge');
    expect(b.s.pieces[g]!.tags['ti']).toBe(true);
    // The Russian seat reads the same Control (the securing is public).
    expect(redactState(b.engine, b.s, 'ru').ext['sk1.control']).toMatchObject({ buildings: { 'u-B11': 'ge' } });
  }, slow(60_000));

  it('the A12.153 example (mopup-hidden): a hidden squad and 9-1 placed beneath a "?" in I5, no surrender, the Casualty dr at -2 (leader, extra HS)', () => {
    const b = build('mopup-hidden');
    const g = unit(b.s, 'ge', 'ge.467', 3);
    const hid = [unit(b.s, 'ru', 'ru.447', 2), unit(b.s, 'ru', 'ru.L91')];
    for (const h of hid) expect(b.s.pieces[h]!.tags['hip']).toBe(true);
    const ev = act(b, { type: 'mopUp.declare', units: [g] });
    ev.push(...settle(b));
    expect(of(ev, 'asl.mopUp.result')[0]).toMatchObject({ secured: false, placed: ['uI5'], surrender: [] });
    for (const h of hid) {
      expect(b.s.pieces[h]!.tags['hip']).toBeUndefined();
      expect(isConcealed(b.s.pieces[h]!)).toBe(true);
    }
    const broken = Object.values(b.s.pieces).find((p) => p.side === 'ru' && p.tags['broken'] === true && p.loc.kind === 'hex')!;
    expect(broken.loc.kind).toBe('hex');
    const cas = of(ev, 'asl.search.casualty')[0]!;
    expect(cas).toMatchObject({ by: 'mopUp', drm: -2 });
    // "If he rolls an Original dr ≤ 3, the TI German squad will be Reduced to a HS."
    expect(cas['hit']).toBe((cas['dr'] as number) <= 3);
    // The German reads a "?" in I5, not what is under it.
    const ge = redactState(b.engine, b.s, 'ge');
    expect(Object.keys(ge.pieces).some((id) => hid.includes(id))).toBe(false);
    expect(Object.values(ge.pieces).some((p) => p.id === '?:ru:uI5')).toBe(true);
  }, slow(60_000));

  it('mopup-barred: a Known unbroken Russian on level 1 of I5: no Mop Up, with the reason', () => {
    const b = build('mopup-barred');
    const g = unit(b.s, 'ge', 'ge.467', 3);
    expect(b.engine.legalActions(b.s, 'ge').some((a) => a.type === 'mopUp.declare')).toBe(false);
    const d = b.engine.currentDecision(b.s)!;
    expect(b.engine.validate(b.s, { type: 'mopUp.declare', units: [g], side: 'ge', decisionId: d.id } as Action)).toMatch(/A Known unbroken enemy unit is in the building/);
    void CZ_DEF_ID;
  }, slow(60_000));

  it('mopup-guards: secured, the broken 4-4-7 surrenders to the German of the ATTACKER\'s choice (the mopUpGuard decision)', () => {
    const b = build('mopup-guards');
    const g3 = unit(b.s, 'ge', 'ge.467', 3);
    const g2 = unit(b.s, 'ge', 'ge.467', 2);
    const r = unit(b.s, 'ru', 'ru.447', 4);
    act(b, { type: 'mopUp.declare', units: [g3] });
    for (let i = 0; i < 5 && b.engine.currentDecision(b.s)!.kind === 'asl.cz.window'; i++) act(b, { type: 'cz.window', choice: { yes: false } });
    const d = b.engine.currentDecision(b.s)!;
    expect(d.kind).toBe(MOPUP_GUARD_DECISION);
    expect([...(d.data as { guards: string[] }).guards].sort()).toEqual([g2, g3].sort());
    act(b, { type: 'mopUp.guard', guard: g2 });
    expect(b.s.pieces[r]!.loc).toEqual({ kind: 'guarded', by: g2 });
  }, slow(60_000));
});
