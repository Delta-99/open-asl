import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, SideId } from '@asl/engine';
import { redactState, type FortRecord } from '../../src';
import type { PieceSpec } from '../fixtures';
import { bed, cz } from './searchBed';

/*
 * Non-interference twins for Searching and Mopping Up (ASLRB A12.152-A12.154; A12.1 footnote 18; A12.16): positions that
 * differ only in a secret of the Russian (the DEFENDER), played alike by the German. For the German seat and the public
 * view the snapshots, the event streams, the decisions and every probe's refusal are the same in both twins, until an
 * event the rules make public (a "?" lost, a Dummy removed, a hidden unit placed, a Fortification shown, the Casualty dice
 * the DEFENDER chose to roll). A secret in a hex left out of the Search never diverges at all. The computer opponent plays
 * from `redactState` of its side, so its view is the German seat's.
 */
const VIEWERS: (SideId | null)[] = ['ge', null];
const PUBLIC = new Set([
  'sk4.concealment.lost',
  'sk4.concealment.gained',
  'asl.cz.dummyRemoved',
  'asl.cz.shown',
  'sk2.hip.unitRevealed',
  'asl.fort.revealed',
  'asl.fort.removed',
  'sk1.fortified.revealed',
  'asl.fortified.ruledOut',
  'asl.search.found',
  'asl.mopUp.result',
  'asl.search.casualty',
  'dice.rolled',
]);

const view = (engine: Engine, s: GameState, viewer: SideId | null) => {
  const v = redactState(engine, s, viewer);
  const pieces = Object.fromEntries(Object.keys(v.pieces).sort().map((k) => [k, v.pieces[k]]));
  const move = v.ext['sk1.move'] as Record<string, unknown> | undefined;
  const ext = move ? { ...v.ext, 'sk1.move': { ...move, stack: 'm' } } : v.ext;
  return JSON.stringify({ ...v, seq: 0, pieces, ext, rng: null }, (k, x) => (k === 'id' && typeof x === 'string' && /^d\d+$/.test(x) ? 'd' : x));
};
function stream(e: Engine, s: GameState, events: LoggedEvent[], viewer: SideId | null) {
  const out: { type: string; payload: unknown }[] = [];
  for (const ev of e.redactTransition(viewer, (x) => redactState(e, x, viewer), s, events)) {
    if (ev.type === 'view.patch' && out[out.length - 1]?.type === 'view.patch') continue;
    out.push({ type: ev.type, payload: ev.type === 'view.patch' ? '…' : ev.payload });
  }
  return out;
}
const opaque = (x: unknown) => JSON.stringify(x, (k, v) => ((k === 'id' && typeof v === 'string' && /^d\d+$/.test(v)) || k === 'stack' || k === 'rng' ? 'd' : v));

interface Twin {
  pieces: PieceSpec[];
  forts?: FortRecord[];
  fortified?: string[];
  /** Hex Control in the truth, and as declared (A26.15: a concealed unit's Control "need not be declared"). */
  truth?: Record<string, string>;
  declared?: Record<string, string>;
}
const FORT_SSR = [{ module: 'fortified-buildings', params: { side: 'ru', count: 1, unit: 'location', exact: true } }];
function make(t: Twin, phase: string, dice: number[]) {
  const { engine, state } = bed(t.pieces, { phase, dice, ...(t.fortified ? { ssr: FORT_SSR } : {}) });
  let s = state;
  const ext: Record<string, unknown> = { ...s.ext };
  if (t.forts) ext['asl.fortifications'] = { counters: t.forts };
  if (t.fortified) {
    // The designation as made (B23.911), in place of the decision that asks for it.
    ext['sk1.fortified'] = { side: 'ru', buildings: ['u-B27'], revealed: [], locations: t.fortified, revealedLocs: [] };
    s = { ...s, decisions: [{ id: 'd0', kind: 'phase', owner: 'ge', deadlineClass: 'turn', data: { phase } }] };
  }
  if (t.truth) {
    const c = s.ext['sk1.control'] as { hexes: Record<string, string> };
    ext['sk1.control'] = { ...c, hexes: { ...c.hexes, ...t.truth } };
  }
  if (t.declared) {
    const c = (s.ext['asl.control.declared'] as { hexes: Record<string, string>; buildings: Record<string, string> } | undefined) ?? { hexes: {}, buildings: {} };
    ext['asl.control.declared'] = { ...c, hexes: { ...c.hexes, ...t.declared } };
  }
  s = { ...s, ext };
  return { engine, s };
}

/**
 * Plays both twins: the German's `script` in order, the Russian answering every decision of his with `ru` (a window's
 * fallback, a First Fire pass by default). Compares the views and streams after each step, up to the first public event;
 * returns the public event types met (empty: the twins never diverged).
 */
function playTwins(a: Twin, b: Twin, script: Record<string, unknown>[], opts: { phase?: string; dice?: number[]; casualty?: boolean; probes?: Record<string, unknown>[] } = {}): string[] {
  const A = make(a, opts.phase ?? 'MPh', opts.dice ?? [6, 6, 6, 6, 6, 6, 6, 6]);
  const B = make(b, opts.phase ?? 'MPh', opts.dice ?? [6, 6, 6, 6, 6, 6, 6, 6]);
  let sa = A.s;
  let sb = B.s;
  const met: string[] = [];
  const probe = () => {
    const da = A.engine.currentDecision(sa)!;
    const db = B.engine.currentDecision(sb)!;
    if (da.owner !== 'ge') return;
    for (const p of [{ type: 'move.search' }, ...(opts.probes ?? [])]) expect(A.engine.validate(sa, { ...p, side: 'ge', decisionId: da.id } as Action), JSON.stringify(p)).toBe(B.engine.validate(sb, { ...p, side: 'ge', decisionId: db.id } as Action));
    expect(opaque(A.engine.legalActions(sa, 'ge').map(({ decisionId: _d, ...x }) => x))).toBe(opaque(B.engine.legalActions(sb, 'ge').map(({ decisionId: _d, ...x }) => x)));
  };
  for (const v of VIEWERS) {
    const [x, y] = [view(A.engine, sa, v), view(B.engine, sb, v)];
    if (x !== y) {
      let k = 0;
      while (x[k] === y[k]) k++;
      expect(x.slice(Math.max(0, k - 200), k + 100), `start ${v}`).toBe(y.slice(Math.max(0, k - 200), k + 100));
    }
  }
  probe();
  let i = 0;
  for (let guard = 0; guard < 40; guard++) {
    const da = A.engine.currentDecision(sa);
    const db = B.engine.currentDecision(sb);
    if (!da || !db) break;
    expect(`${da.kind}:${da.owner}`).toBe(`${db.kind}:${db.owner}`);
    let act: Record<string, unknown> | null = null;
    if (da.owner === 'ge') {
      if (i >= script.length) break;
      act = script[i++]!;
    } else if (da.kind === 'asl.cz.window') {
      const w = da.data as { window: string; fallback: unknown };
      act = { type: 'cz.window', choice: w.window === 'searchCasualty' ? { yes: opts.casualty ?? false } : w.fallback };
    } else if (da.kind === 'firstFire') act = { type: 'defPass' };
    else break;
    const ta = A.engine.submit(sa, { side: da.owner, decisionId: da.id, ...act } as Action);
    const tb = B.engine.submit(sb, { side: db.owner, decisionId: db.id, ...act } as Action);
    let diverged = false;
    for (const v of VIEWERS) {
      const ea = stream(A.engine, sa, ta.events as LoggedEvent[], v);
      const eb = stream(B.engine, sb, tb.events as LoggedEvent[], v);
      const k = ea.findIndex((e, j) => opaque(e) !== opaque(eb[j]));
      if (k < 0 && ea.length === eb.length) continue;
      const at = k < 0 ? Math.min(ea.length, eb.length) : k;
      const first = (ea[at] ?? eb[at])!;
      // The first difference is an event the rules make public (or what it carries in the stand-in's change).
      const pubType = PUBLIC.has(first.type) ? first.type : first.type === 'view.patch' && ea.slice(0, at).every((e, j) => opaque(e) === opaque(eb[j])) ? 'view.patch' : first.type;
      expect(PUBLIC.has(pubType) || pubType === 'view.patch', `${v}: first difference ${first.type} after ${opaque(ea.slice(Math.max(0, at - 3), at))}`).toBe(true);
      met.push(pubType);
      diverged = true;
    }
    sa = ta.state;
    sb = tb.state;
    if (diverged) return met;
    for (const v of VIEWERS) expect(view(A.engine, sa, v), `after ${JSON.stringify(act)} (${v})`).toBe(view(B.engine, sb, v));
    probe();
  }
  return met;
}

const G = { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uQ4' };
/** Search from Q4: dr 6 - 1 = 5 hexes left out, all but `keep` (P3 or Q5). */
const searchKeeping = (keep: string) => [{ type: 'move.start', units: ['g1'] }, { type: 'move.search' }, { type: 'search.hexes', leaveOut: ['uP3', 'uP4', 'uQ3', 'uQ5', 'uR3', 'uR4'].filter((h) => h !== keep) }];
const realP4 = [cz('a', 'ru', 'uP4'), cz('b', 'ru', 'uP4'), { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uP4', tags: { concealed: true } }];
const dummyP4 = [cz('a', 'ru', 'uP4'), cz('b', 'ru', 'uP4'), cz('c', 'ru', 'uP4')];

describe('Search twins: the German seat and the public view cannot tell them apart beyond what the Search reveals', () => {
  it('1. a Dummy stack or a real unit under the "?" of a hex left out: identical throughout, the Search included', () => {
    expect(playTwins({ pieces: [G, ...dummyP4] }, { pieces: [G, ...realP4] }, searchKeeping('uQ5'))).toEqual([]);
  });

  it('2. the same in a hex searched: identical up to the reveal (a Dummy removed, or the "?" lost by the Search)', () => {
    const met = playTwins({ pieces: [G, ...dummyP4] }, { pieces: [G, ...realP4] }, searchKeeping('uP4'));
    expect(met.length).toBeGreaterThan(0);
  });

  it('3. a hidden unit there or not: in a hex left out identical; in a hex searched diverging at its placement', () => {
    // Broken, so it could not fire at the Search MF either (a hidden unit's First Fire chance is outside this test).
    const hidden = { id: 'h1', def: 'ru.447', side: 'ru', hex: 'uP3', tags: { hip: true, broken: true } };
    const far = { id: 'h1', def: 'ru.447', side: 'ru', hex: 'uA1', tags: { hip: true, broken: true } };
    expect(playTwins({ pieces: [G, hidden] }, { pieces: [G, far] }, searchKeeping('uQ5'))).toEqual([]);
    expect(playTwins({ pieces: [G, hidden] }, { pieces: [G, far] }, searchKeeping('uP3')).length).toBeGreaterThan(0);
  });

  it('4. a hidden minefield, a Dummy minefield, a Fortified Location there or not: left out identical; searched diverging at the reveal; no strength ever shown', () => {
    const mine = (hex: string): FortRecord => ({ id: 'ru.fort1', side: 'ru', kind: 'mines', hex, hidden: true, mines: { ap: 12 } });
    const dummy = (hex: string): FortRecord => ({ id: 'ru.fort1', side: 'ru', kind: 'mines', hex, hidden: false, mines: { known: true, dummy: true } });
    const known = (hex: string): FortRecord => ({ id: 'ru.fort1', side: 'ru', kind: 'mines', hex, hidden: false, mines: { known: true, ap: 6 } });
    expect(playTwins({ pieces: [G], forts: [mine('uQ5')] }, { pieces: [G], forts: [mine('uA1')] }, searchKeeping('uP4'))).toEqual([]);
    expect(playTwins({ pieces: [G], forts: [mine('uQ5')] }, { pieces: [G], forts: [mine('uA1')] }, searchKeeping('uQ5')).length).toBeGreaterThan(0);
    // A Dummy minefield and a Known one look alike until found (B28.47).
    expect(playTwins({ pieces: [G], forts: [dummy('uQ5')] }, { pieces: [G], forts: [known('uQ5')] }, searchKeeping('uP4'))).toEqual([]);
    expect(playTwins({ pieces: [G], forts: [dummy('uQ5')] }, { pieces: [G], forts: [known('uQ5')] }, searchKeeping('uQ5')).length).toBeGreaterThan(0);
    // A Fortified Location in P3 or in P2 (not Accessible from Q4).
    expect(playTwins({ pieces: [G], fortified: ['uP3'] }, { pieces: [G], fortified: ['uP2'] }, searchKeeping('uQ5'))).toEqual([]);
    expect(playTwins({ pieces: [G], fortified: ['uP3'] }, { pieces: [G], fortified: ['uP2'] }, searchKeeping('uP3')).length).toBeGreaterThan(0);
    // The strength never reaches the German: the counter it is shown has no factors.
    const { engine, s } = make({ pieces: [G], forts: [mine('uQ5')] }, 'MPh', [6, 6, 6, 6, 6]);
    let st = s;
    for (const a of searchKeeping('uQ5')) {
      const d = engine.currentDecision(st)!;
      st = engine.submit(st, { side: d.owner, decisionId: d.id, ...a } as Action).state;
    }
    for (let k = 0; k < 6 && engine.currentDecision(st)?.owner === 'ru'; k++) {
      const d = engine.currentDecision(st)!;
      st = engine.submit(st, { side: 'ru', decisionId: d.id, ...(d.kind === 'asl.cz.window' ? { type: 'cz.window', choice: { yes: false } } : { type: 'defPass' }) } as Action).state;
    }
    expect(JSON.stringify(redactState(engine, st, 'ge'))).not.toMatch(/"ap":12/);
  });

  it('5. a concealed searcher out of every Good Order LOS, its composition differing at the same total drm: identical for the Russian', () => {
    const one = [{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'uQ4', tags: { concealed: true } }, { id: 'w1', def: 'ge.LMG', side: 'ge', heldBy: 'g1', tags: { concealed: true } }, cz('q', 'ge', 'uQ4')];
    const two = [{ id: 'g1', def: 'ge.237', side: 'ge', hex: 'uQ4', tags: { concealed: true } }, { id: 'g2', def: 'ge.237', side: 'ge', hex: 'uQ4', tags: { concealed: true } }, cz('q', 'ge', 'uQ4')];
    const play = (pieces: PieceSpec[], units: string[]) => {
      const { engine, s } = make({ pieces: [...pieces, { id: 'r9', def: 'ru.447', side: 'ru', hex: 'uA10', tags: { broken: true } }] }, 'MPh', [6, 6, 6, 6]);
      let st = s;
      const out: string[] = [view(engine, st, 'ru')];
      for (const a of [{ type: 'move.start', units }, { type: 'move.search' }, { type: 'search.hexes', leaveOut: ['uP3', 'uP4', 'uQ3', 'uQ5', 'uR3'] }]) {
        const d = engine.currentDecision(st)!;
        const t = engine.submit(st, { side: d.owner, decisionId: d.id, ...a } as Action);
        out.push(opaque(stream(engine, st, t.events as LoggedEvent[], 'ru')));
        st = t.state;
        out.push(view(engine, st, 'ru'));
      }
      return out;
    };
    expect(play(one, ['g1', 'q'])).toEqual(play(two, ['g1', 'g2', 'q']));
  });
});

describe('Mopping Up twins', () => {
  const MG = { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uI3' };
  const mop = [{ type: 'mopUp.declare', units: ['g1'] }];
  const extra = (hex: string) => ({ id: 'r1', def: 'ru.447', side: 'ru', hex, tags: { concealed: true } });

  it('6. a hidden minefield in the building there or not (no unit there): identical, the Casualty window included; declined, identical throughout', () => {
    const mine = (hex: string): FortRecord => ({ id: 'ru.fort1', side: 'ru', kind: 'mines', hex, hidden: true, mines: { ap: 12 } });
    expect(playTwins({ pieces: [MG], forts: [mine('uI5')] }, { pieces: [MG], forts: [mine('uA1')] }, mop, { phase: 'PFPh', casualty: false })).toEqual([]);
    // Rolled, the dice are the DEFENDER's own choice to show: the first difference.
    expect(playTwins({ pieces: [MG], forts: [mine('uI5')] }, { pieces: [MG], forts: [mine('uA1')] }, mop, { phase: 'PFPh', casualty: true })).toContain('dice.rolled');
  });

  it('7. the remaining "?" holds a Stealthy squad or a plain one: identical unless the dr lands where the drm decides', () => {
    const stealthy = { ...extra('uI5'), tags: { concealed: true, stealthy: true } };
    // Casualty dr 4: Final 3 or 2 (drm -1 or -2 with the HS): no effect either way, drm not shown.
    const met = playTwins({ pieces: [MG, stealthy, cz('c', 'ru', 'uI5')] }, { pieces: [MG, extra('uI5'), cz('c', 'ru', 'uI5')] }, mop, { phase: 'PFPh', casualty: true, dice: [4] });
    expect(met).toEqual([]);
  });

  it('8. a Location retaken by a concealed enemy or not: the declaration and its refusals read alike for the German (A26.15)', () => {
    const probes = [{ type: 'mopUp.declare', units: ['g1'] }];
    // I5 was German; a concealed Russian has retaken it (the truth), or not. Either way the German reads it as his.
    const k3 = { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uK1' };
    const met = playTwins({ pieces: [MG, k3], truth: { uI5: 'ru' }, declared: { uI5: 'ge' } }, { pieces: [MG, k3], truth: { uI5: 'ge' }, declared: { uI5: 'ge' } }, [], { phase: 'PFPh', probes });
    expect(met).toEqual([]);
  });
});
