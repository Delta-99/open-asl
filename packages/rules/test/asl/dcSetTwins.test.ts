import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent } from '@asl/engine';
import { CZ_DEF_ID, SET_DC_MODULE, setDcRecords, type SetDcPlacement } from '../../src';
import { act, type PieceSpec } from '../fixtures';
import { dc, game, ge, passAll, ru } from './dcSetBed';
import { seatStream, seatView } from './helpers';

/*
 * Non-interference twins for the Set DC (ASLRB A23.7, A23.72, A12.3; A12.1 footnote 18): a special-rule Set DC set up hidden
 * is its owner's alone until Searching or its detonation reveals it, and which unit may detonate one is the owner's record.
 * For the other seat and a spectator the snapshots, the events of each step, the legal list and every probe's refusal must
 * be the same in both twins.
 */

const VIEWERS = ['ge', null] as const;
const legalOf = (engine: Engine, s: GameState, side: string) => (engine.currentDecision(s)?.owner === side ? JSON.stringify(engine.legalActions(s, side).map(({ decisionId: _d, ...a }) => a)) : '[]');
const probe = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { ...a, side: d.owner, decisionId: d.id } as Action);
};
const step = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.submit(s, { ...a, side: d.owner, decisionId: d.id } as Action);
};
const same = (A: { engine: Engine }, sa: GameState, B: { engine: Engine }, sb: GameState, what: string) => {
  for (const v of VIEWERS) expect(seatView(A.engine, sa, v), `${what}: view of ${String(v)}`).toBe(seatView(B.engine, sb, v));
};
const sameStream = (A: { engine: Engine }, sa: GameState, ea: LoggedEvent[], B: { engine: Engine }, sb: GameState, eb: LoggedEvent[], what: string) => {
  for (const v of VIEWERS) expect(seatStream(A.engine, sa, ea, v), `${what}: events for ${String(v)}`).toBe(seatStream(B.engine, sb, eb, v));
};

/** The German moves first; the Russians have one special-rule Set DC, placed before play. */
const RUSSIANS: PieceSpec[] = [ru('r1', 'uA8'), dc('d1', 'r1'), ru('r2', 'uB8')];
const GERMANS: PieceSpec[] = [ge('g1', 'uM8', 'ge.447'), ge('g2', 'uO8'), { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g2' }];
const bed = (placement: SetDcPlacement, phase = 'MPh') => {
  const g = game({ pieces: [...RUSSIANS, ...GERMANS], first: 'ge', phase });
  const s = act(g.engine, g.state, { type: 'test.setDcPlace', owner: 'ru', placements: [placement] }).state;
  return { engine: g.engine, state: s };
};

describe('a hidden Set DC (A23.72, A12.3): the other side cannot tell the Location holds one', () => {
  it('a German stack moving into the Location, Assault Moving: the same view, steps, legal list and refusals', () => {
    const A = bed({ dc: 'd1', loc: 'uM5', hidden: true, detonator: 'r1' });
    const B = bed({ dc: 'd1', loc: 'uA2', hidden: true, detonator: 'r1' });
    let sa = A.state;
    let sb = B.state;
    same(A, sa, B, sb, 'at the start');
    for (const assault of [false, true]) {
      sa = A.state;
      sb = B.state;
      const script: Record<string, unknown>[] = [{ type: 'move.start', units: ['g1'], ...(assault ? { assault: true } : {}) }, { type: 'move.step', to: 'uM7' }, { type: 'move.step', to: 'uM6' }, { type: 'move.step', to: 'uM5' }];
      if (assault) script.splice(1, 2);
      if (assault) {
        // Assault Movement one hex at a time: start next to it.
        sa = act(A.engine, sa, { type: 'test.teleport', id: 'g1', hex: 'uM6' }).state;
        sb = act(B.engine, sb, { type: 'test.teleport', id: 'g1', hex: 'uM6' }).state;
      }
      for (const a of script) {
        const ta = passAll(A.engine, step(A.engine, sa, a));
        const tb = passAll(B.engine, step(B.engine, sb, a));
        sameStream(A, sa, ta.events, B, sb, tb.events, `${assault ? 'assault ' : ''}${String(a['type'])} ${String(a['to'] ?? '')}`);
        sa = ta.state;
        sb = tb.state;
        same(A, sa, B, sb, `after ${String(a['type'])}`);
        expect(legalOf(A.engine, sa, 'ge'), `legal after ${String(a['type'])}`).toBe(legalOf(B.engine, sb, 'ge'));
      }
      // Entering its Location reveals nothing: it is no Fortification (A12.33), only Searching or its detonation reveals it.
      expect(seatView(A.engine, sa, 'ge')).not.toContain('"d1"');
      // In the Location: nothing there to Recover, whatever the German names (A23.72).
      if (A.engine.currentDecision(sa)?.owner === 'ge') expect(probe(A.engine, sa, { type: 'move.recover', unit: 'g1', sw: 'd1' })).toBe(probe(B.engine, sb, { type: 'move.recover', unit: 'g1', sw: 'd1' }));
    }
  });

  it('a German shot at the Location: the same refusals and streams', () => {
    const A = bed({ dc: 'd1', loc: 'uM5', hidden: true, detonator: 'r1' }, 'PFPh');
    const B = bed({ dc: 'd1', loc: 'uA2', hidden: true, detonator: 'r1' }, 'PFPh');
    const shot = { type: 'fire', decl: { units: ['g2'], sw: ['lmg'], target: 'uM5' } };
    expect(probe(A.engine, A.state, shot)).toBe(probe(B.engine, B.state, shot));
    expect(legalOf(A.engine, A.state, 'ge')).toBe(legalOf(B.engine, B.state, 'ge'));
    const ta = step(A.engine, A.state, shot);
    const tb = step(B.engine, B.state, shot);
    sameStream(A, A.state, ta.events, B, B.state, tb.events, 'the shot');
    same(A, ta.state, B, tb.state, 'after the shot');
    // The owner sees his own.
    expect(seatView(A.engine, A.state, 'ru')).toContain('"d1"');
  });
});

describe('the detonator is the owner\'s record (Q&A [An92] to A23.7)', () => {
  it('an open special-rule Set DC whose detonator is one unit or another: the same for the other side and a spectator', () => {
    const A = bed({ dc: 'd1', loc: 'uM5', detonator: 'r1' });
    const B = bed({ dc: 'd1', loc: 'uM5', detonator: 'r2' });
    expect(setDcRecords(A.engine.env(A.state))[0]!.detonator).toBe('r1');
    same(A, A.state, B, B.state, 'at the start');
    expect(seatView(A.engine, A.state, 'ge')).toContain('"d1"');
    const g = game({ pieces: [...RUSSIANS, ...GERMANS], first: 'ge', phase: 'MPh' });
    const ta = act(g.engine, g.state, { type: 'test.setDcPlace', owner: 'ru', placements: [{ dc: 'd1', loc: 'uM5', detonator: 'r1' }] });
    const tb = act(g.engine, g.state, { type: 'test.setDcPlace', owner: 'ru', placements: [{ dc: 'd1', loc: 'uM5', detonator: 'r2' }] });
    sameStream({ engine: g.engine }, g.state, ta.events, { engine: g.engine }, g.state, tb.events, 'the placement');
  });

  it('a concealed setter out of every Good Order German LOS, a squad or a HS: the same Setting for the other side (no need shown)', () => {
    const run = (def: string) => {
      const g = game({ pieces: [{ id: 'q1', def: CZ_DEF_ID, side: 'ru', hex: 'uL5' }, ru('r1', 'uL5', def, { concealed: true }), dc('d1', 'r1'), { id: 'gfar', def: 'ge.467', side: 'ge' }], concealment: true, dice: [1] });
      const t = act(g.engine, g.state, { type: 'move.setDc', setter: 'r1', dc: 'd1' });
      return { g, t };
    };
    const A = run('ru.447');
    const B = run('ru.247');
    same(A.g, A.g.state, B.g, B.g.state, 'before');
    sameStream(A.g, A.g.state, A.t.events, B.g, B.g.state, B.t.events, 'the Setting');
    same(A.g, A.t.state, B.g, B.t.state, 'after');
    // It kept its "?" and the DC is Set, open (A23.7: "Set and declared").
    expect(A.t.state.pieces['r1']!.tags['concealed']).toBe(true);
    expect(seatView(A.g.engine, A.t.state, 'ge')).toContain('"d1"');
    expect(seatStream(A.g.engine, A.g.state, A.t.events, 'ge')).not.toMatch(/"us":|"need"/);
    // Its dr is rolled for the owner alone (it would tell its US#).
    expect(seatStream(A.g.engine, A.g.state, A.t.events, 'ge')).not.toContain('dice.rolled');
    expect(seatStream(A.g.engine, A.g.state, A.t.events, 'ru')).toContain('dice.rolled');
  });
});

describe('the detonation\'s Defensive First Fire window never tells a hidden Set DC (A23.7, A12.1 footnote 18)', () => {
  // The special rule lets the Russians hide a Set DC in uM5 or uA2: the window over uM5 opens whether one is there, its
  // detonator able (r1 four hexes away in LOS) or not (r1 far away), or it is elsewhere.
  const SSR = [{ module: 'set-dc', params: { side: 'ru', count: 1, hidden: true, within: ['uM5', 'uA2'] } }];
  const twin = (loc: string, det: string) => {
    const g = game({ pieces: [ru('r1', 'uM9', 'ru.458'), dc('d1', 'r1'), ru('r2', 'uA8'), ge('g1', 'uM7', 'ge.447'), ge('gfar', 'uA1')], first: 'ge', ssr: SSR });
    const s = act(g.engine, g.state, { type: 'test.setDcPlace', owner: 'ru', placements: [{ dc: 'd1', loc, hidden: true, detonator: det }] }).state;
    return { engine: g.engine, state: s };
  };

  it('moving into the Location: the same window, steps and legal lists for the German with the detonator able, unable, or the DC elsewhere', () => {
    const runs = [twin('uM5', 'r1'), twin('uM5', 'r2'), twin('uA2', 'r1')];
    const script: Record<string, unknown>[] = [{ type: 'move.start', units: ['g1'] }, { type: 'move.step', to: 'uM6' }, { type: 'move.step', to: 'uM5' }];
    let states = runs.map((r) => r.state);
    let last: { state: GameState; events: LoggedEvent[] }[] = [];
    for (const a of script) {
      const next = runs.map((r, i) => step(r.engine, states[i]!, a));
      for (let i = 1; i < runs.length; i++) {
        sameStream(runs[0]!, states[0]!, next[0]!.events, runs[i]!, states[i]!, next[i]!.events, `${String(a['type'])} ${String(a['to'] ?? '')} (${i})`);
        same(runs[0]!, next[0]!.state, runs[i]!, next[i]!.state, `after ${String(a['type'])} (${i})`);
        expect(legalOf(runs[0]!.engine, next[0]!.state, 'ge')).toBe(legalOf(runs[i]!.engine, next[i]!.state, 'ge'));
      }
      last = next;
      // The Russian passes at every window: the German's view of it is the window, never what is in it.
      states = next.map((n, i) => passAll(runs[i]!.engine, n).state);
      for (let i = 1; i < runs.length; i++) same(runs[0]!, states[0]!, runs[i]!, states[i]!, `after the window (${i})`);
    }
    // In the Location the window opened in each (the public condition), and only the able detonator may use it.
    for (const [i, r] of runs.entries()) expect(r.engine.currentDecision(last[i]!.state)).toMatchObject({ kind: 'firstFire', owner: 'ru', data: { hex: 'uM5' } });
    expect(runs.map((r, i) => r.engine.legalActions(last[i]!.state, 'ru').some((x) => x.type === 'fire.detonate'))).toEqual([true, false, false]);
  });
});

describe('Setting a hidden DC in setup shows the other seats nothing (A23.72, A12.3)', () => {
  // The Russians set up with two DC, one held by each squad; the special rule lets them hide up to two in the area.
  const AREA = ['uK5', 'uL5', 'uM5', 'uK6'];
  const setup = () => {
    const g = game({
      pieces: [ru('r1', 'uK5'), dc('d1', 'r1'), ru('r2', 'uL5', 'ru.458'), dc('d2', 'r2'), ge('g', 'uK8')],
      phase: 'setup',
      first: 'ge',
      ssr: [{ module: SET_DC_MODULE, params: { side: 'ru', count: 2, hidden: true } }],
      forces: [{ side: 'ru', units: [], setup: { kind: 'area', description: 'the village', hexes: AREA } }],
    });
    return { engine: g.engine, state: act(g.engine, g.state, { type: 'test.setupDecision', owner: 'ru' }).state };
  };
  const place = (placements: SetDcPlacement[]) => {
    const b = setup();
    return { ...b, t: step(b.engine, b.state, { type: 'dcSet.place', placements }) };
  };

  it('the placement: no event and no patch for the other seat or a spectator, whichever DC, Location and detonator', () => {
    const A = place([{ dc: 'd1', loc: 'uM5', hidden: true, detonator: 'r1' }]);
    const B = place([{ dc: 'd2', loc: 'uK6', hidden: true, detonator: 'r2' }]);
    const C = place([{ dc: 'd1', loc: 'uK5', hidden: true, detonator: 'r2' }, { dc: 'd2', loc: 'uL5', hidden: true, detonator: 'r1' }]);
    for (const X of [A, B, C])
      for (const v of VIEWERS) {
        expect(seatStream(X.engine, X.state, X.t.events, v), `events for ${String(v)}`).toBe('[]');
        expect(seatView(X.engine, X.t.state, v), `view of ${String(v)}`).toBe(seatView(X.engine, X.state, v));
      }
    same(A, A.t.state, B, B.t.state, 'after one placement');
    same(A, A.t.state, C, C.t.state, 'after one or two placements');
    // The owner sees his.
    expect(seatView(A.engine, A.t.state, 'ru')).toMatch(/"d1":\{[^}]*"loc":\{"hex":"uM5"/);
  });

  it('once that setup decision is over, the hidden one is gone from the other seats\' view (A23.72)', () => {
    const A = place([{ dc: 'd1', loc: 'uM5', hidden: true, detonator: 'r1' }]);
    const t = step(A.engine, A.t.state, { type: 'setup.place', placements: {} });
    for (const v of VIEWERS) expect(seatView(A.engine, t.state, v), String(v)).not.toContain('"d1"');
    expect(seatView(A.engine, t.state, 'ru')).toContain('"d1"');
  });
});
