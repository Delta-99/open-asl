import { describe, expect, it } from 'vitest';
import { deepEqual, type Action, type GameState, type ViewPatch } from '@asl/engine';
import { redactState } from '@asl/rules';
import { DEMO_PACIFIC_SCENARIO, newSk1Game } from '@asl/content';
import { coalesceAndNumber, composePatches, openingViews, opaqueDecisionId, stepsOf, viewersOf } from '../src/lib/views';
import { KEY, expectViewShape } from './viewShape';

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A view must not count what happened out of the viewer's sight (A12.1 footnote 18: the referee reports "only those
 * moves and attacks which he judges the opponent will be able to see"). A concealed stack's move is many real events
 * (one per unit and weapon); the other seat's step holds them as one patch, numbered in its own sequence.
 */
describe('views keep no count of what the viewer cannot see', () => {
  it('composes two patches into one that does both', () => {
    const g = newSk1Game(DEMO_PACIFIC_SCENARIO, 'views-test', { los: 'grid' });
    const [a, b] = Object.keys(g.state.pieces);
    const p1: ViewPatch = { pieces: { set: { c: { ...g.state.pieces[a!]!, id: 'c' } }, del: [a!] }, ext: { set: { k: 2 } } };
    const p2: ViewPatch = { pieces: { set: { [a!]: g.state.pieces[b!]! }, del: ['c', b!] }, ext: { del: ['k'] }, turn: 2 };
    const ev = (payload: ViewPatch) => ({ type: 'view.patch', payload });
    const both = g.engine.applyEvents(g.state, [ev(p1), ev(p2)]);
    const once = g.engine.applyEvents(g.state, [ev(composePatches(p1, p2))]);
    expect(deepEqual({ ...once, seq: 0 }, { ...both, seq: 0 })).toBe(true);
  });

  it('numbers events on from the viewer sequence and merges consecutive patches only', () => {
    const evs = [
      { type: 'view.patch', payload: {}, seq: 40 },
      { type: 'view.patch', payload: { turn: 2 }, seq: 41 },
      { type: 'dice.rolled', payload: { label: 'x', dice: [3] }, seq: 42 },
      { type: 'view.patch', payload: {}, seq: 43 },
    ];
    const out = coalesceAndNumber(evs, 7);
    expect(out.map((e) => [e.type, e.seq])).toEqual([
      ['view.patch', 8],
      ['dice.rolled', 9],
      ['view.patch', 10],
    ]);
    expect(out[0]!.payload).toEqual({ turn: 2 });
  });

  it('a decision id is opaque, the same for every viewer, and changes with the key', () => {
    expect(opaqueDecisionId(KEY, 'd12')).toMatch(/^x[\w-]{12}$/);
    expect(opaqueDecisionId(KEY, 'd12')).toBe(opaqueDecisionId(KEY, 'd12'));
    expect(opaqueDecisionId(KEY, 'd12')).not.toBe(opaqueDecisionId(KEY, 'd13'));
    expect(opaqueDecisionId('other-seed', 'd12')).not.toBe(opaqueDecisionId(KEY, 'd12'));
  });

  it('a view written before the per-viewer numbering continues from the real count it holds', () => {
    const g = newSk1Game(DEMO_PACIFIC_SCENARIO, 'views-test', { los: 'grid' });
    const d = g.engine.currentDecision(g.state)!;
    const a = g.engine.legalActions(g.state, d.owner)[0]! as Action;
    const t = g.engine.submit(g.state, a);
    const { steps, snapshots } = stepsOf(g.engine, g.state, t, 1, d.owner, viewersOf({ visibility: 'private' }, g.state.sides), KEY, {});
    for (const st of steps) expect(st.eventSeqBefore).toBe(g.state.seq);
    for (const s of snapshots) expect(s.eventSeq).toBeGreaterThan(g.state.seq);
  });

  it('a concealed side moving out of sight: the other seat receives fewer events than were played, and never the real count', { timeout: 120_000 }, () => {
    const g = newSk1Game(DEMO_PACIFIC_SCENARIO, 'views-side', { los: 'grid' });
    const { engine } = g;
    const viewers = viewersOf({ visibility: 'public' }, g.state.sides);
    const opening = openingViews(engine, engine.initialState(g.init), g, viewers, KEY);
    let seqs: Record<string, number> = Object.fromEntries(opening.snapshots.map((s) => [s.viewer, s.eventSeq]));
    const views = new Map(opening.snapshots.map((s) => [s.viewer, s.state]));
    const rand = mulberry(11);
    let state: GameState = g.state;
    let fewer = 0;
    for (let i = 0; i < 250 && !state.result; i++) {
      const d = engine.currentDecision(state)!;
      const legal = engine.legalActions(state, d.owner);
      const doing = legal.filter((a) => a.type !== 'endPhase' && a.type !== 'defPass');
      const pool = doing.length && rand() < 0.8 ? doing : legal;
      const t = engine.submit(state, pool[Math.floor(rand() * pool.length)]! as Action);
      const { snapshots, steps } = stepsOf(engine, state, t, i + 1, d.owner, viewers, KEY, seqs);
      for (const st of steps) {
        const snap = snapshots.find((s) => s.viewer === st.viewer)!;
        expectViewShape(snap.state, st.events, state, t);
        expect(deepEqual(engine.applyEvents(views.get(st.viewer)!, st.events), snap.state)).toBe(true);
        if (st.viewer !== d.owner && st.events.length < t.events.length) fewer++;
        views.set(st.viewer, snap.state);
      }
      seqs = Object.fromEntries(snapshots.map((s) => [s.viewer, s.eventSeq]));
      state = t.state;
    }
    expect(fewer).toBeGreaterThan(0);
    // The seats' sequences part from the real count and from each other.
    expect(new Set([state.seq, ...Object.values(seqs)]).size).toBeGreaterThan(1);
    // The redacted state alone would carry the real count: the view does not.
    for (const side of state.sides) expect(redactState(engine, state, side).seq).toBe(state.seq);
  });
});
