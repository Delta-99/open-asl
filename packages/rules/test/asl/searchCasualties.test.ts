import { describe, expect, it } from 'vitest';
import { CZ_SIDE_KEY, casualtyDrm, casualtyEntitled, czStandingChoice, isConcealed, redactState, type CzWindowData } from '../../src';
import { bed, cz, of, play, settle } from './searchBed';

/*
 * Search Casualties (ASLRB A12.154) after a Search from Q4 (the P3 house and P4 orchard beside it). The window is the
 * DEFENDER's "may"; the drm come from the units concealed at the time of the Search dr.
 */
const G = { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uQ4' };
const BT = [{ module: 'booby-traps', params: { side: 'ru', boards: ['x'], level: 'C' } }];

/** Search from Q4 with `dice`, answering the Casualty window `yes`; every hex searched (two squads: drm -3). */
function searchAll(ru: Parameters<typeof bed>[0], dice: number[], opts: { yes?: boolean; ssr?: typeof BT } = {}) {
  const { engine, state } = bed([G, { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uQ4' }, ...ru], { dice, ...(opts.ssr ? { ssr: opts.ssr } : {}) });
  let s = play(engine, state, { type: 'move.start', units: ['g1', 'g2'] }).state;
  const t1 = play(engine, s, { type: 'move.search' });
  s = t1.state;
  const windows: CzWindowData[] = [];
  const t2 = settle(engine, s, 'phase', (d) => {
    if (d.kind !== 'asl.cz.window') return null;
    windows.push(d.data as unknown as CzWindowData);
    return (d.data as unknown as CzWindowData).window === 'searchCasualty' ? { type: 'cz.window', choice: { yes: opts.yes ?? true } } : null;
  });
  return { engine, state: t2.state, events: [...t1.events, ...t2.events], windows };
}

describe('A12.154 Search Casualties: entitlement', () => {
  it('an armed Good Order unit in a Location searched entitles the dr; the window opens on that public fact', () => {
    const r = searchAll([{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'uP3', tags: { concealed: true } }, cz('c1', 'ru', 'uP3')], [1, 4]);
    expect(r.windows.map((w) => w.window)).toEqual(['searchCasualty']);
    expect(of(r, 'asl.search.casualty')).toHaveLength(1);
  });

  it('nothing to entitle it (a broken unit, no mines, no Residual FP, no Booby Traps): no window and no dr', () => {
    const r = searchAll([{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'uP3', tags: { broken: true } }], [1]);
    expect(r.windows).toEqual([]);
    expect(of(r, 'asl.search.casualty')).toHaveLength(0);
  });

  it('"any Booby Trap capability" entitles it, a card\'s on another board too (B28.9); Residual FP in a Location searched too', () => {
    const r = searchAll([], [1, 4], { ssr: BT });
    expect(r.windows.map((w) => w.window)).toEqual(['searchCasualty']);
    expect(of(r, 'asl.search.casualty')).toHaveLength(1);
    const { engine, state } = bed([G]);
    const s = { ...state, hexMarkers: { ...state.hexMarkers, uP4: { residualFp: 2 } } };
    expect(casualtyEntitled(engine.env(s), ['uP4'], 'ru')).toBe(true);
    expect(casualtyEntitled(engine.env(s), ['uP3'], 'ru')).toBe(false);
  });

  it('"may": declined, no dr is made; the standing order "Roll for Search casualties" answers the window (on by default)', () => {
    const r = searchAll([{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'uP3', tags: { concealed: true } }, cz('c1', 'ru', 'uP3')], [1, 4], { yes: false });
    expect(of(r, 'asl.search.casualty')).toHaveLength(0);
    const d = { id: 'd1', kind: 'asl.cz.window', owner: 'ru', deadlineClass: 'window', data: { window: 'searchCasualty', fallback: { yes: true } } } as never;
    expect(czStandingChoice(d, undefined, () => [])).toEqual({ yes: true });
    expect(czStandingChoice(d, { orders: { [CZ_SIDE_KEY]: { searchCasualty: false } } }, () => [])).toEqual({ yes: false });
  });
});

describe('A12.154 the Casualty dr', () => {
  it('drm from the units concealed at the time of the Search dr: Stealthy -1, HS equivalents beyond one -1 each, a leader not alone, Lax +1; Known units count nothing (Q&A [K33])', () => {
    const { engine, state } = bed([
      { id: 'a', def: 'ru.458', side: 'ru', hex: 'uP3', tags: { concealed: true, stealthy: true } },
      { id: 'b', def: 'ru.447', side: 'ru', hex: 'uP3', tags: { concealed: true, lax: true } },
      { id: 'l', def: 'ru.L91', side: 'ru', hex: 'uP3', tags: { concealed: true } },
      { id: 'k', def: 'ru.447', side: 'ru', hex: 'uP4' },
      { id: 'm', def: 'ru.L91', side: 'ru', hex: 'uP2', tags: { concealed: true } },
    ]);
    const env = engine.env(state);
    const ps = ['a', 'b', 'l'].map((x) => state.pieces[x]!);
    // -1 Stealthy, HS 4: -3, 9-1 -1, Lax +1: -4.
    expect(casualtyDrm(env, ps)).toEqual({ drm: -4, parts: ['-1 Stealthy', '-3 HS equivalents beyond one', '-1 leader', '+1 Lax'] });
    // A leader alone lends nothing (A10.7).
    expect(casualtyDrm(env, [state.pieces['m']!]).drm).toBe(0);
  });

  it('a Final dr ≤ 1 Casualty Reduces one searching unit by Random Selection; a tie takes every tied unit; no "?" lost by it', () => {
    // Search dr 1 (all searched); Casualty dr 1 (Final 0 with the HS -1: one squad, P3); Random Selection 5 and 3: g1.
    const one = searchAll([{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'uP3', tags: { concealed: true } }, cz('c1', 'ru', 'uP3')], [1, 1, 5, 3]);
    expect(of(one, 'asl.search.casualty')[0]).toMatchObject({ dr: 1, drm: -1, final: 0, hit: true, victims: ['g1'] });
    expect(one.state.pieces['g1']!.defId).not.toBe('ge.467');
    // A tie (4 and 4): both.
    const two = searchAll([{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'uP3', tags: { concealed: true } }, cz('c1', 'ru', 'uP3')], [1, 1, 4, 4]);
    expect(of(two, 'asl.search.casualty')[0]!['victims']).toEqual(['g1', 'g2']);
    // A dr of 3 (Final 2): nothing.
    const none = searchAll([{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'uP3', tags: { concealed: true } }, cz('c1', 'ru', 'uP3')], [1, 3]);
    expect(of(none, 'asl.search.casualty')[0]).toMatchObject({ hit: false, victims: [] });
  });

  it('a participating leader may become a Search Casualty (Q&A [Gen25.6] to A12.154): wounded', () => {
    const { engine, state } = bed([G, { id: 'l1', def: 'ge.L91', side: 'ge', hex: 'uQ4' }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uP3', tags: { concealed: true } }, cz('c1', 'ru', 'uP3')], { dice: [1, 1, 2, 6, 3] });
    let s = play(engine, state, { type: 'move.start', units: ['g1', 'l1'] }).state;
    const t = play(engine, s, { type: 'move.search' });
    s = t.state;
    const r = settle(engine, s);
    const ev = of({ events: [...t.events, ...r.events] }, 'asl.search.casualty')[0]!;
    expect(ev['victims']).toEqual(['l1']);
    expect(r.state.pieces['l1']!.tags['wounds']).toBeDefined();
  });

  it('its drm counting units still under "?" reach the searching side only when it decided the result (A12.2, A12.13 EX)', () => {
    const { engine, state } = bed([G]);
    const ev = (dr: number, drm: number) => ({ seq: 1, type: 'asl.search.casualty', payload: { side: 'ru', by: 'mopUp', loc: 'uI3', dr, drm, final: dr + drm, parts: ['-1 leader'], hit: dr + drm <= 1, victims: [], hiddenDrm: true } });
    const shown = (e: ReturnType<typeof ev>) => engine.redactTransition('ge', (x) => redactState(engine, x, 'ge'), state, [e as never])[0]!.payload as Record<string, unknown>;
    expect(shown(ev(4, -1))['drm']).toBeUndefined();
    expect(shown(ev(2, -1))['drm']).toBe(-1);
    expect((engine.redactTransition('ru', (x) => redactState(engine, x, 'ru'), state, [ev(4, -1) as never])[0]!.payload as Record<string, unknown>)['drm']).toBe(-1);
    void isConcealed;
  });
});
