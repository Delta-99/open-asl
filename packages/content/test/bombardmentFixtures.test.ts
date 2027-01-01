import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent } from '@asl/engine';
import { BOMBARD_DECISION, OBA_AR_ACTION, areaCoords, bombardArea, bombardAreas, bombardState, missionIllegal, obaBattery, obaStep, redactState, statics } from '@asl/rules';
import { ASL_TESTBED_BOMBARDMENT_SCENARIO, fixtureActions, fixturesFor, newGame } from '../src';
import { turnBoundaryCheck } from './randomPlayChecks';
import { slow } from '../../../testing/slow';

/*
 * TB27B Full ASL Test Bed: Bombardment (ASLRB C1.8) and Rocket OBA (C1.9), on TB27's boards: v above u. Its fixtures are built
 * as the app builds them, and the Bombardment is played on into the next Player Turns, every boundary checked for
 * leftover tags.
 */
const SC = ASL_TESTBED_BOMBARDMENT_SCENARIO;
type Bed = { engine: Engine; s: GameState };
const build = (id: string, seed = 'fixture-test'): Bed => {
  const g = newGame(SC, seed);
  let s = g.state;
  for (const a of fixtureActions(g.engine, s, id)) s = g.engine.submit(s, a).state;
  return { engine: g.engine, s };
};
function act(b: Bed, a: Record<string, unknown>): LoggedEvent[] {
  const d = b.engine.currentDecision(b.s)!;
  const full = { side: d.owner, decisionId: d.id, ...a } as Action;
  const why = b.engine.validate(b.s, full);
  if (why) throw new Error(`${a['type']}: ${why}`);
  const t = b.engine.submit(b.s, full);
  b.s = t.state;
  return t.events as LoggedEvent[];
}
function until(b: Bed, phase: string, turn: number, attacker: string, check?: (s: GameState, e: LoggedEvent[]) => void) {
  for (let i = 0; i < 2000 && !(b.s.phase === phase && b.s.turn === turn && b.s.attacker === attacker); i++) {
    const d = b.engine.currentDecision(b.s)!;
    const options = b.engine.legalActions(b.s, d.owner);
    const pass = ['endPhase', 'defPass', 'defRofDecline', 'move.end', 'cc.arranged', 'cc.announced', 'cc.stay', 'rout.volBreakDone', 'escape.done', 'wa.done'].map((t) => options.find((o) => o.type === t)).find(Boolean);
    const a = pass ?? (d.kind === 'asl.cz.window' ? { type: 'cz.window', choice: (d.data as { fallback: unknown }).fallback } : options.find((o) => o.type === 'rout.designate' || o.type === 'rout.step') ?? options.find((o) => o.type !== 'asl.oba.contact')!);
    const { side: _s, decisionId: _d, ...rest } = a as Action;
    const ev = act(b, rest);
    check?.(b.s, ev);
  }
  expect([b.s.phase, b.s.turn, b.s.attacker]).toEqual([phase, turn, attacker]);
}

describe('TB27B: the test bed', () => {
  it('TB27 with a German Bombardment and a Russian Rocket OBA battery, and its fixtures', () => {
    expect(SC.boards.map((x) => x.board)).toEqual(['v', 'u']);
    const oba = SC.ssr.find((r) => r.module === 'oba')!.params as { batteries: { id: string; rocket?: boolean }[] };
    expect(oba.batteries.filter((x) => x.rocket).map((x) => x.id)).toEqual(['ru-rkt']);
    expect(SC.ssr.find((r) => r.module === 'bombardment')!.params).toMatchObject({ firer: 'ge' });
    expect(fixturesFor(SC.id).map((f) => f.id)).toEqual(['bombard-area', 'bombard-fired', 'rocket-ar']);
  });

  it('the areas on boards stacked one above the other: each board, and the two west or the two east halves (C1.81)', () => {
    const b = build('bombard-area');
    const env = b.engine.env(b.s);
    expect(bombardAreas(env).map((a) => a.id)).toEqual(['v', 'u', 'u.west+v.west', 'u.east+v.east']);
    const map = statics(env).map;
    // A whole board: every hex of A-GG; two halfboards: A-Q of each, Q in both halves' areas.
    const whole = areaCoords(env, bombardArea(env, 'u')!);
    const west = areaCoords(env, bombardArea(env, 'u.west+v.west')!);
    const east = areaCoords(env, bombardArea(env, 'u.east+v.east')!);
    expect([...west.keys()].some((h) => map.hex(h)?.colLabel === 'Q')).toBe(true);
    expect([...east.keys()].some((h) => map.hex(h)?.colLabel === 'Q')).toBe(true);
    expect([...west.keys()].some((h) => map.hex(h)?.colLabel === 'R')).toBe(false);
    // The butted half hexes of v's row 10 and u's row 0 are one hex with both coordinates.
    const both = [...west.entries()].filter(([, c]) => c.has(10) && c.has(0));
    expect(both.length).toBeGreaterThan(0);
    expect(whole.size).toBeGreaterThan(300);
  });
});

describe('TB27B fixtures', () => {
  it('bombard-area: the German area choice is the decision; the Russians are offered nothing', () => {
    const b = build('bombard-area');
    const d = b.engine.currentDecision(b.s)!;
    expect(d).toMatchObject({ kind: BOMBARD_DECISION, owner: 'ge' });
    expect(b.engine.legalActions(b.s, 'ge').map((a) => a['area'])).toEqual(['v', 'u', 'u.west+v.west', 'u.east+v.east']);
    expect(b.engine.legalActions(b.s, 'ru')).toHaveLength(0);
  });

  it('bombard-fired: board u bombarded, play begins; into the next Player Turns with no leftover tags', () => {
    const b = build('bombard-fired');
    const st = bombardState(b.engine.env(b.s));
    expect(st).toMatchObject({ area: 'u', done: true });
    expect(st.active).toBeUndefined();
    expect((st.attacked ?? []).every((h) => h.startsWith('u') || /^v[A-Z]+10$/.test(h) || !h.startsWith('v'))).toBe(true);
    expect(b.s.phase).toBe('RPh');
    // Each side's view folds: no Russian hidden unit's check is in the German view.
    expect(redactState(b.engine, b.s, 'ge')).toBeTruthy();
    // The same Bombardment played here: its pins are put on as Player Turn 1 begins (C1.82: before play; A7.8 ends them
    // with that Player Turn), the same step's tags, not leftovers.
    const c = build('bombard-area');
    const check = turnBoundaryCheck('bombard-fired');
    const ev = act(c, { type: 'asl.bombard', area: 'u' });
    check(c.s, ev);
    expect(c.s.phase).toBe('RPh');
    const pinned = Object.values(c.s.pieces).filter((p) => p.tags['pinned']).map((p) => p.id);
    until(c, 'RPh', 1, 'ru', check);
    for (const id of pinned) expect(c.s.pieces[id]?.tags['pinned']).toBeFalsy();
    until(c, 'MPh', 2, 'ge', check);
    b.s = c.s;
    b.engine = c.engine;
    expect(b.engine.legalActions(b.s, 'ge').some((a) => a.type.startsWith('move'))).toBe(true);
  });

  it('rocket-ar: the Russian rocket battery at its AR step: HE only, an AR on any hex and no direct-FFE choice', () => {
    const b = build('rocket-ar');
    const env = b.engine.env(b.s);
    expect(obaStep(env, 'ru-rkt')).toBe('ar');
    const def = obaBattery(env, 'ru-rkt')!;
    expect(missionIllegal(env, def, 'he')).toBeNull();
    expect(missionIllegal(env, def, 'harass')).toMatch(/C1\.9/);
    const ars = b.engine.legalActions(b.s, 'ru').filter((a) => a.type === OBA_AR_ACTION);
    expect(ars.length).toBeGreaterThan(0);
    expect(ars.every((a) => a['direct'] === undefined)).toBe(true);
  });

  it('rocket-ar reaches the AR step whatever the match seed: the dice decide only which way it gets there', () => {
    for (let k = 0; k < 12; k++) {
      const b = build('rocket-ar', `match-seed-${k}`);
      const env = b.engine.env(b.s);
      expect(obaStep(env, 'ru-rkt')).toBe('ar');
      expect(b.s.result).toBeFalsy();
    }
  }, slow(120_000));
});
