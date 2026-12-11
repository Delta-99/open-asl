import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { clearanceTargets, setDcRecords, type SetDcPlacement } from '../../src';
import { act, type PieceSpec } from '../fixtures';
import { check, dc, ev, game, ge, passAll, ru } from './dcSetBed';
import { seatStream, seatView } from './helpers';

/*
 * A Set DC removed (ASLRB A23.72, B24.75, A12.152): by Set DC Clearance by either side (Known only; TI; the DR at the end of
 * the CCPh, Final ≤ 2), revealed by Searching, never Recovered. Board u: uK5 a two-level stone building, uL5 woods.
 */

const place = (engine: Engine, s: GameState, p: SetDcPlacement) => act(engine, s, { type: 'test.setDcPlace', owner: 'ru', placements: [p] }).state;

/** Ends phases (passing every interrupt) until the end of the CCPh of the Player Turn being played. */
function throughCcph(engine: Engine, s0: GameState) {
  let s = s0;
  const turn = s.turn;
  const attacker = s.attacker;
  for (let i = 0; i < 200 && s.turn === turn && s.attacker === attacker; i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const pick = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal.find((x) => x.type === 'rally.done' || x.type === 'rout.pass' || x.type === 'advance.done') ?? legal[0]!;
    s = act(engine, s, pick).state;
  }
  return s;
}

describe('Set DC Clearance (ASLRB B24.75, A23.72)', () => {
  const pieces = (more: PieceSpec[] = []): PieceSpec[] => [ru('r1', 'uA8', 'ru.458'), dc('d1', 'r1'), ...more];

  it('by the other side: Infantry in its Location that has not moved or fired, declared in its MPh; TI; the DR at the end of the CCPh removes it', () => {
    const g = game({ pieces: pieces([ge('g', 'uM5')]), first: 'ge', dice: [1, 1] });
    const s = place(g.engine, g.state, { dc: 'd1', loc: 'uM5', detonator: 'r1' });
    expect(clearanceTargets(g.engine.env(s), 'uM5', 'ge')).toEqual([{ kind: 'setDc', counter: { id: 'd1' } }]);
    expect(g.engine.legalActions(s, 'ge').some((a) => a.type === 'clearance.declare' && a['kind'] === 'setDc')).toBe(true);
    const t = act(g.engine, s, { type: 'clearance.declare', kind: 'setDc', counter: 'd1', loc: 'uM5', units: ['g'] });
    expect(t.state.pieces['g']!.tags['ti']).toBe(true);
    // No Hazardous Movement for a Set DC Task (B24.75 names none).
    expect(t.state.pieces['g']!.tags['hazardous']).toBeUndefined();
    const after = throughCcph(g.engine, t.state);
    expect(setDcRecords(g.engine.env(after))).toEqual([]);
    expect(after.pieces['d1']!.loc.kind).toBe('eliminated');
  });

  it('by its owner as well; at any level of a building (B24.75)', () => {
    const g = game({ pieces: pieces([{ id: 'r2', def: 'ru.447', side: 'ru', hex: 'uK5', level: 1 }, ge('gfar', 'uA1')]), dice: [1, 1] });
    const s = place(g.engine, g.state, { dc: 'd1', loc: 'uK5:1', detonator: 'r1' });
    expect(clearanceTargets(g.engine.env(s), 'uK5:1', 'ru')).toEqual([{ kind: 'setDc', counter: { id: 'd1' } }]);
    const t = act(g.engine, s, { type: 'clearance.declare', kind: 'setDc', counter: 'd1', loc: 'uK5:1', units: ['r2'] });
    const after = throughCcph(g.engine, t.state);
    expect(setDcRecords(g.engine.env(after))).toEqual([]);
  });

  it('a hidden Set DC is no target for the other side: the same entries and refusal as with none there', () => {
    const mk = (loc: string) => {
      const g = game({ pieces: pieces([ge('g', 'uM5')]), first: 'ge' });
      return { engine: g.engine, s: place(g.engine, g.state, { dc: 'd1', loc, hidden: true, detonator: 'r1' }) };
    };
    const A = mk('uM5');
    const B = mk('uA2');
    const probe = { type: 'clearance.declare', kind: 'setDc', counter: 'd1', loc: 'uM5', units: ['g'] };
    expect(check(A.engine, A.s, probe)).toBe(check(B.engine, B.s, probe));
    expect(check(A.engine, A.s, probe)).toMatch(/No Set DC you know of/);
    const legal = (x: { engine: Engine; s: GameState }) => JSON.stringify(x.engine.legalActions(x.s, 'ge').map(({ decisionId: _d, ...a }) => a));
    expect(legal(A)).toBe(legal(B));
    // Its owner may clear it, unseen: the Task is his alone in the views.
    const o = game({ pieces: [ru('r1', 'uA8', 'ru.458'), dc('d1', 'r1'), ru('r2', 'uM5'), ge('gfar', 'uA1')] });
    const so = place(o.engine, o.state, { dc: 'd1', loc: 'uM5', hidden: true, detonator: 'r1' });
    const t = act(o.engine, so, { type: 'clearance.declare', kind: 'setDc', counter: 'd1', loc: 'uM5', units: ['r2'] });
    expect(seatView(o.engine, t.state, 'ge')).not.toContain('"setDc"');
    expect(seatView(o.engine, t.state, 'ru')).toContain('"setDc"');
  });

  it('never Recovered (A23.72)', () => {
    const g = game({ pieces: pieces([ru('r2', 'uM6'), ge('gfar', 'uA1')]) });
    let s = place(g.engine, g.state, { dc: 'd1', loc: 'uM5', detonator: 'r1' });
    s = act(g.engine, s, { type: 'move.start', units: ['r2'] }).state;
    s = act(g.engine, s, { type: 'move.step', to: 'uM5' }).state;
    s = passAll(g.engine, { state: s, events: [] }).state;
    expect(check(g.engine, s, { type: 'move.recover', unit: 'r2', sw: 'd1' })).toMatch(/cannot be Recovered/);
  });
});

describe('Searching reveals a hidden Set DC (ASLRB A23.72, A12.152)', () => {
  /** The German g moves into uM5 and Searches; the Russian hidden Set DC is in `loc`. */
  function search(loc: string) {
    const g = game({ pieces: [ru('r1', 'uA8', 'ru.458'), dc('d1', 'r1'), ge('g', 'uM6')], first: 'ge', dice: [1], concealment: true });
    let s = place(g.engine, g.state, { dc: 'd1', loc, hidden: true, detonator: 'r1' });
    s = act(g.engine, s, { type: 'move.start', units: ['g'] }).state;
    s = passAll(g.engine, act(g.engine, s, { type: 'move.step', to: 'uM5' })).state;
    return { engine: g.engine, s, t: act(g.engine, s, { type: 'move.search' }) };
  }

  it('the Set DC in a Location searched is revealed, open from then on', () => {
    const { engine, t } = search('uM5');
    expect(ev(t.events, 'asl.dc.setRevealed')[0]).toMatchObject({ reason: 'search' });
    expect(ev(t.events, 'asl.search.found').find((f) => f['hex'] === 'uM5')).toMatchObject({ setDc: ['uM5'] });
    expect(setDcRecords(engine.env(t.state))[0]).toMatchObject({ dc: 'd1', revealed: true });
    expect(seatView(engine, t.state, 'ge')).toContain('"d1"');
    expect(t.state.pieces['d1']!.tags['dcSetHidden']).toBeUndefined();
  });

  it('with a hidden Set DC there or none: the same Search for the other side until the reveal', () => {
    const A = search('uM5');
    const B = search('uA2');
    for (const v of ['ge', null] as const) expect(seatView(A.engine, A.s, v), String(v)).toBe(seatView(B.engine, B.s, v));
    // The same steps up to the reveal (a view of the revealed record in the one, the next hex's findings in the other).
    for (const v of ['ge', null] as const) {
      const a = JSON.parse(seatStream(A.engine, A.s, A.t.events, v)) as { type: string; payload: Record<string, unknown> }[];
      const b = JSON.parse(seatStream(B.engine, B.s, B.t.events, v)) as { type: string; payload: Record<string, unknown> }[];
      const at = a.findIndex((e) => e.type === 'asl.dc.setRevealed' || (e.type === 'view.patch' && JSON.stringify(e.payload).includes('asl.setDc')));
      expect(at, String(v)).toBeGreaterThan(0);
      expect(JSON.stringify(a.slice(0, at)), String(v)).toBe(JSON.stringify(b.slice(0, at)));
    }
    expect(seatView(B.engine, B.t.state, 'ge')).not.toContain('"d1"');
  });
});
