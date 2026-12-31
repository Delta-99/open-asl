import { describe, expect, it } from 'vitest';
import { deepEqual, type Action, type GameState } from '@asl/engine';
import { hiddenFrom, redactState } from '@asl/rules';
import { ALL_SCENARIOS, newSk1Game } from '@asl/content';
import { PUBLIC_VIEWER } from '@asl/platform';
import { openingViews, stepsOf, usesViews, viewState, viewersOf } from '../src/lib/views';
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

/** A scenario whose Bazookas are secretly recorded (S34 SSR 2), and a plain one, played at random by both seats. */
const S34 = ALL_SCENARIOS.find((s) => s.id === 'sk-s34')!;
const S7 = ALL_SCENARIOS.find((s) => s.id === 'sk-s7')!;

describe('per-viewer views of an online match', () => {
  it('writes a view per side and a public one for a public match only', () => {
    expect(viewersOf({ visibility: 'public' }, ['ge', 'am']).map((v) => v.viewer)).toEqual(['ge', 'am', PUBLIC_VIEWER]);
    expect(viewersOf({ visibility: 'private' }, ['ge', 'am']).map((v) => v.viewer)).toEqual(['ge', 'am']);
    expect(usesViews({ mode: 'online', model: 'views' })).toBe(true);
    expect(usesViews({ mode: 'online' })).toBe(false);
    expect(usesViews({ mode: 'hotseat', model: 'views' })).toBe(false);
  });

  it("keys a move's number the same in the move state and in the fire log's keys built from its expenditure (A7.55)", () => {
    const state = { ext: { 'sk1.move': { stack: 12, trail: [] }, 'sk1.fireLog': { pairs: { 'uA1>uB2@m12#3': ['a'], 'uA1>uB2': ['b'] }, exp: 'm12#3' } }, pieces: {}, decisions: [] } as unknown as GameState;
    const v = viewState(KEY, state);
    const stack = (v.ext['sk1.move'] as { stack: string }).stack;
    expect(stack).not.toBe(12);
    // What a client's `expenditureKey` builds from its view (`m<stack>#<count>`) finds the fire log's record.
    const log = v.ext['sk1.fireLog'] as { pairs: Record<string, string[]>; exp: string };
    expect(log.pairs[`uA1>uB2@m${stack}#3`]).toEqual(['a']);
    expect(log.pairs['uA1>uB2']).toEqual(['b']);
    expect(log.exp).toBe(`m${stack}#3`);
    expect(JSON.stringify(v)).not.toContain('m12#');
  });

  it("keys a platoon member's move number as the movement record's (D14.31)", () => {
    const state = { ext: { 'sk1.move': { stack: 12, trail: [] }, 'asl.platoonMove': { platoon: 'P1', vms: { a: { stack: 12, trail: [] }, b: { stack: 7, trail: [] } } } }, pieces: {}, decisions: [] } as unknown as GameState;
    const v = viewState(KEY, state);
    const stack = (v.ext['sk1.move'] as { stack: string }).stack;
    const vms = (v.ext['asl.platoonMove'] as { vms: Record<string, { stack: string }> }).vms;
    expect(vms['a']!.stack).toBe(stack);
    expect(vms['b']!.stack).not.toBe(7);
    expect(vms['b']!.stack).not.toBe(stack);
    expect((v.ext['asl.platoonMove'] as { platoon: string }).platoon).toBe('P1');
  });

  for (const scenario of [S34, S7]) {
    it(`${scenario.id}: each viewer's steps fold from the opening snapshot into every later one, and a seat never receives a hidden enemy id`, () => {
      const g = newSk1Game(scenario, 'views-test', { los: 'grid' });
      const { engine } = g;
      const viewers = viewersOf({ visibility: 'public' }, g.state.sides);
      const opening = openingViews(engine, engine.initialState(g.init), g, viewers, KEY);
      for (const st of opening.steps) expect(deepEqual(engine.applyEvents(viewState(KEY, redactState(engine, engine.initialState(g.init), st.viewer === PUBLIC_VIEWER ? null : st.viewer)), st.events), opening.snapshots.find((s) => s.viewer === st.viewer)!.state)).toBe(true);
      const views = new Map(opening.snapshots.map((s) => [s.viewer, s.state]));
      let seqs: Record<string, number> = Object.fromEntries(opening.snapshots.map((s) => [s.viewer, s.eventSeq]));
      expect([...views.keys()]).toEqual([...g.state.sides, PUBLIC_VIEWER]);
      const rand = mulberry(7);
      let state: GameState = g.state;
      let leaksChecked = 0;
      for (let i = 0; i < 120 && !state.result; i++) {
        const d = engine.currentDecision(state)!;
        const legal = engine.legalActions(state, d.owner);
        const doing = legal.filter((a) => a.type !== 'endPhase' && a.type !== 'defPass');
        const pool = doing.length && rand() < 0.75 ? doing : legal;
        const action = pool[Math.floor(rand() * pool.length)]! as Action;
        const t = engine.submit(state, action);
        const seq = i + 1;
        const { snapshots, steps } = stepsOf(engine, state, t, seq, d.owner, viewers, KEY, seqs);
        for (const { viewer, side } of viewers) {
          const snap = snapshots.find((s) => s.viewer === viewer)!;
          const step = steps.find((s) => s.viewer === viewer)!;
          expect(snap.seq).toBe(seq);
          expect(step.eventSeqBefore).toBe(seqs[viewer]);
          expect(snap.eventSeq).toBe(seqs[viewer]! + step.events.length);
          expect(snap.state.seq).toBe(snap.eventSeq);
          expect(step.side).toBe(d.owner);
          expectViewShape(snap.state, step.events, state, t);
          const folded = engine.applyEvents(views.get(viewer)!, step.events);
          expect(deepEqual(folded, snap.state), `${scenario.id} seq ${seq} viewer ${viewer}`).toBe(true);
          const hiddenNow = hiddenFrom(engine.env(t.state), t.state, side);
          const hiddenBefore = hiddenFrom(engine.env(state), state, side);
          const json = JSON.stringify(snap.state) + JSON.stringify(step.events);
          for (const id of hiddenBefore) if (hiddenNow.has(id)) {
            expect(json).not.toContain(JSON.stringify(id));
            leaksChecked++;
          }
          views.set(viewer, snap.state);
        }
        seqs = Object.fromEntries(snapshots.map((s) => [s.viewer, s.eventSeq]));
        state = t.state;
      }
      if (scenario === S34) expect(leaksChecked).toBeGreaterThan(0);
      // A seat's own view keeps every one of its pieces (only the enemy's secrets are redacted from it).
      for (const side of state.sides) {
        const own = redactState(engine, state, side);
        for (const p of Object.values(state.pieces)) if (p.side === side) expect(own.pieces[p.id], `${side} sees its own ${p.id}`).toBeDefined();
      }
    });
  }
});
