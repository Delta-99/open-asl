import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { ASL_TESTBED_SCENARIO, fixtureActions, newGame } from '@asl/content';
import { clickDestination, destinationEntries, destinationMarks, destinationPreview } from '../src/game/routDesignation';
import { describeEvents } from '../src/game/describe';
import { slow } from '../../../testing/slow';

/*
 * The rout destination in the app (ASLRB A10.51): the lit destinations with their MF, a building level by its handle, the
 * preview of the way and its Interdiction, the wheel's entries greyed with the engine's reason, and the log lines of a
 * designation and a re-figure.
 */

function load(id: string) {
  const g = newGame(ASL_TESTBED_SCENARIO, 'fixture-test');
  let state = g.state;
  for (const a of fixtureActions(g.engine, g.state, id)) state = g.engine.submit(state, a).state;
  return { engine: g.engine, state };
}
const broken = (s: GameState) => Object.values(s.pieces).filter((p) => p.side === 'ru' && p.tags['broken'] === true && p.loc.kind === 'hex');
const submit = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.submit(s, { ...a, side: d.owner, decisionId: d.id } as Action);
};

describe('Designating the rout destination on the map (ASLRB A10.51)', () => {
  it('rout-designate: each legal destination is a lit hex with its MF; a level is a handle on its hex', () => {
    const { engine, state } = load('rout-designate');
    const unit = broken(state)[0]!.id;
    const marks = destinationMarks(engine.env(state), unit);
    expect(marks.get('uN3')?.text).toBe('rout end · 2 MF');
    // P2: its ground at 2 MF and level 1 at 3 MF, the level offered by the handle.
    expect(marks.get('uP2')).toMatchObject({ ground: { to: 'uP2', mf: 2 }, levels: [{ to: 'uP2:1', mf: 3, level: 1 }], text: 'rout end · 2 MF / level 1 · 3 MF' });
    expect(clickDestination(marks, 'uP2')).toBe('uP2');
    expect(clickDestination(marks, 'uO4')).toBeNull();
  }, slow(60_000));

  it('rout-designate: the preview draws the way there and says where Interdiction could fall', () => {
    const { engine, state } = load('rout-designate');
    const unit = broken(state)[0]!.id;
    const p = destinationPreview(engine.env(state), unit, 'uN3')!;
    expect(p.arrows).toEqual([{ from: 'uO3', to: 'uN3' }]);
    expect(p.text).toMatch(/^Rout toward N3: 2 MF.*Click to designate it \(ASLRB A10\.51\)\.$/);
  }, slow(60_000));

  it('rout-designate: the wheel lists each legal destination and greys the shelters it may not choose, with the engine\'s reason', () => {
    const { engine, state } = load('rout-designate');
    const unit = broken(state)[0]!.id;
    const entries = destinationEntries(engine.env(state), unit);
    expect(entries.filter((e) => !e.disabled).map((e) => e.label)).toContain('Rout toward N3 · 2 MF (A10.51)');
    const greyed = entries.filter((e) => e.disabled);
    expect(greyed.length).toBeGreaterThan(0);
    for (const g of greyed) expect(g.hint).toMatch(/A10\.5/);
    // Every entry offered is one the engine accepts; every greyed one it refuses with that reason.
    for (const e of entries) {
      const why = engine.validate(state, { type: 'rout.designate', unit, to: e.to, side: 'ru', decisionId: engine.currentDecision(state)!.id } as Action);
      if (e.disabled) expect(why).toBe(e.hint);
      else expect(why).toBeNull();
    }
  }, slow(60_000));

  it('rout-refigure: arrived ADJACENT to the unseen German, the destination is re-figured, lit again, and the log names the German', () => {
    const g = newGame(ASL_TESTBED_SCENARIO, 'fixture-test');
    const acts = fixtureActions(g.engine, g.state, 'rout-refigure');
    let s = g.state;
    for (const a of acts.slice(0, -1)) s = g.engine.submit(s, a).state;
    const last = g.engine.submit(s, acts[acts.length - 1]!);
    const log = describeEvents(g.engine.env(last.state), last.events as never, null).map((x) => x.text);
    expect(log).toContainEqual(expect.stringMatching(/^ {2}↻ Destination re-figured from P2: P2 is ADJACENT to the German 4.*-6-7 \(ASLRB A10\.51\)$/));
    const unit = broken(last.state)[0]!.id;
    const marks = destinationMarks(g.engine.env(last.state), unit);
    expect(marks.get('uP2')?.levels).toEqual([{ to: 'uP2:1', mf: 1, level: 1 }]);
    // Designating level 1 there: the log says so, and the stairs are its next step.
    const d = submit(g.engine, last.state, { type: 'rout.designate', unit, to: 'uP2:1' });
    expect(describeEvents(g.engine.env(d.state), d.events as never, null).map((x) => x.text)).toContainEqual(expect.stringMatching(/designates P2 level 1 as its destination \(ASLRB A10\.51\)$/));
    const up = submit(g.engine, d.state, { type: 'rout.step', unit, to: 'uP2:1' });
    expect(describeEvents(g.engine.env(up.state), up.events as never, null).map((x) => x.text)).toContainEqual(expect.stringMatching(/^Rout: .* to P2 level 1 · no Interdiction \(not Open Ground\)$/));
  }, slow(60_000));

  it('rout-trigger: with one legal destination nothing is asked: no marks, no wheel entries', () => {
    const { engine, state } = load('rout-trigger');
    // One legal destination in full ASL is taken without asking: no marks, no wheel entries.
    const unit = broken(state)[0]!.id;
    expect(destinationMarks(engine.env(state), unit).size).toBe(0);
    expect(destinationEntries(engine.env(state), unit)).toEqual([]);
  }, slow(60_000));
});
