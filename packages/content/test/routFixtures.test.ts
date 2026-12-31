import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { activeRout, routDesignations, routRequirement } from '@asl/rules';
import { ASL_TESTBED_SCENARIO, fixtureActions, newGame } from '../src';
import { slow } from '../../../testing/slow';

/*
 * The rout fixtures of the test bed (ASLRB A10.5, A10.51, A10.531, A10.532): each built from legal actions, each showing the
 * case it is named for.
 */
function load(id: string) {
  const g = newGame(ASL_TESTBED_SCENARIO, 'fixture-test');
  let state = g.state;
  for (const a of fixtureActions(g.engine, g.state, id)) state = g.engine.submit(state, a).state;
  return { engine: g.engine, state };
}
const brokenAt = (s: GameState, loc: string) =>
  Object.values(s.pieces).find((p) => p.side === 'ru' && p.tags['broken'] === true && p.loc.kind === 'hex' && (p.loc.level ? `${p.loc.hex}:${p.loc.level}` : p.loc.hex) === loc)!;

describe('Rout fixtures (T1)', () => {
  it('rout-levels: the ground 4-4-7 must rout (ADJACENT to Q3); level 1 of its own hex is a destination; the one on level 1 of P2 need not rout', () => {
    const { engine, state } = load('rout-levels');
    const env = engine.env(state);
    expect(state.phase).toBe('RtPh');
    const ground = brokenAt(state, 'uP3');
    expect(routRequirement(env, ground)).toMatchObject({ kind: 'adjacent', hex: 'uQ3' });
    expect(routDesignations(env, ground.id).map((d) => d.to)).toContain('uP3:1');
    expect(routRequirement(env, brokenAt(state, 'uP2:1'))).toBeNull();
  }, slow(60_000));

  it('rout-designate: N3 and P2 at 2 MF are both destinations to choose from', () => {
    const { engine, state } = load('rout-designate');
    const d = routDesignations(engine.env(state), brokenAt(state, 'uO3').id);
    expect(d.filter((x) => x.mf === 2).map((x) => x.to).sort()).toEqual(['uN3', 'uP2']);
  }, slow(60_000));

  it('rout-refigure: arrived in P2 beside the German it could not see, its destination is re-figured from there', () => {
    const { engine, state } = load('rout-refigure');
    const env = engine.env(state);
    expect(activeRout(env)).toMatchObject({ refigured: 'uP2', path: ['uP2'] });
    expect(routDesignations(env, activeRout(env)!.unit).map((d) => d.to)).toContain('uP2:1');
  }, slow(60_000));

  it('rout-trigger: the lone 8-0 with a LMG forces the rout from Open Ground and cannot Interdict', () => {
    const { engine, state } = load('rout-trigger');
    const env = engine.env(state);
    const r = brokenAt(state, 'uO6');
    const why = routRequirement(env, r)!;
    expect(why).toMatchObject({ kind: 'openGround', hex: 'uR5' });
    expect(env.query('rout.canInterdict', { interdictor: why.enemy!, hex: 'uN6' }, false)).toBe(false);
  }, slow(60_000));
});
