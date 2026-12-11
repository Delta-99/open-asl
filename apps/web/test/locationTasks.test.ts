import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { fireAt, humanize } from '@asl/rules';
import { act } from '../../../packages/rules/test/fixtures';
import { dc, game, ge, ru } from '../../../packages/rules/test/asl/dcSetBed';
import { locationTasks } from '../src/game/locationTasks';

/*
 * The MPh and DFPh Location tasks on a hex's wheel (ASLRB B24.72, B24.75): a Clearance Task is offered in a Location with no
 * Flame, as fighting a Flame is offered with no Clearance target. Board u, uM5 Open Ground.
 */

const tasks = (engine: Engine, s: GameState, loc: string, owner: string) => {
  const env = engine.env(s);
  const d = engine.currentDecision(s)!;
  const check = (a: Record<string, unknown>) => {
    const why = engine.validate(s, { ...a, side: owner, decisionId: d.id } as Action);
    return why ? humanize(env, why) : null;
  };
  return locationTasks(env, loc, owner, { phase: s.phase, ms: null, where: '', check });
};

describe('the Location tasks of the MPh (ASLRB B24.7)', () => {
  it('"Clear the Set DC…" with no Flame in the Location: offered, enabled, and the declaration it sends is accepted (B24.75)', () => {
    const g = game({ pieces: [ru('r1', 'uA8', 'ru.458'), dc('d1', 'r1'), ge('g', 'uM5')], first: 'ge' });
    const s = act(g.engine, g.state, { type: 'test.setDcPlace', owner: 'ru', placements: [{ dc: 'd1', loc: 'uM5', detonator: 'r1' }] }).state;
    expect(fireAt(g.engine.env(s), 'uM5')).toBeUndefined();
    const ts = tasks(g.engine, s, 'uM5', 'ge');
    expect(ts.map((t) => t.label)).toEqual(['Clear the Set DC…']);
    const t = ts[0]!;
    expect(t).toMatchObject({ task: 'clearance', kind: 'setDc', counter: 'd1', picks: ['g'], why: null });
    expect(t.hint).toMatch(/B24\.75/);
    const d = g.engine.currentDecision(s)!;
    expect(g.engine.validate(s, { type: 'clearance.declare', kind: 'setDc', counter: 'd1', loc: 'uM5', units: ['g'], side: 'ge', decisionId: d.id } as Action)).toBeNull();
  });

  it('nothing to clear and no Flame: no task; outside the MPh and DFPh: none either', () => {
    const g = game({ pieces: [ru('r1', 'uA8', 'ru.458'), ge('g', 'uM5')], first: 'ge' });
    expect(tasks(g.engine, g.state, 'uM5', 'ge')).toEqual([]);
    const p = game({ pieces: [ru('r1', 'uA8', 'ru.458'), dc('d1', 'r1'), ge('g', 'uM5')], first: 'ge', phase: 'PFPh' });
    const s = act(p.engine, p.state, { type: 'test.setDcPlace', owner: 'ru', placements: [{ dc: 'd1', loc: 'uM5', detonator: 'r1' }] }).state;
    expect(tasks(p.engine, s, 'uM5', 'ge')).toEqual([]);
  });
});
