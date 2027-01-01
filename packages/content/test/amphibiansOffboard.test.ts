import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import type { ScenarioDef } from '@asl/rules';
import { newGame, scenarioById } from '../src';
import { withoutSnipers } from './snipers';

/*
 * ASLRB D16.8: "DD tanks and unarmored amphibians ... even if listed as part of the setup OB in a scenario—may remain
 * offboard until their owner wishes them to enter during a friendly MPh." The amphibious test bed (TB32, board y) with its
 * DD tanks and DUKWs in the American setup OB: a DUKW kept offboard waits out Turn 1 and enters on Turn 2 along the west
 * (friendly) edge; the LVT4, armored, may not be kept back.
 */
const base = scenarioById('asl-testbed-water')!;
const variant: ScenarioDef = {
  ...base,
  forces: base.forces.map((f) => (f.id === 'am-swim' ? { ...f, setup: base.forces.find((x) => x.id === 'am')!.setup } : f)),
};
const owner = (e: Engine, s: GameState) => e.currentDecision(s)!.owner;
const pass = (legal: Action[]) =>
  legal.find((x) => x.type === 'defPass') ??
  legal.find((x) => x.type === 'cz.window') ??
  legal.find((x) => x.type === 'vmove.end') ??
  legal.find((x) => x.type === 'move.end') ??
  legal.find((x) => x.type.endsWith('Done') || x.type === 'wa.done') ??
  legal.find((x) => x.type === 'endPhase') ??
  legal[0]!;
const until = (e: Engine, s0: GameState, done: (s: GameState) => boolean) => {
  let s = s0;
  for (let i = 0; i < 400 && !done(s); i++) s = e.submit(s, pass(e.legalActions(s, owner(e, s)))).state;
  expect(done(s)).toBe(true);
  return s;
};

describe('ASLRB D16.8: DD tanks and unarmored amphibians kept offboard', () => {
  it('a DUKW kept back at setup waits out Turn 1 and enters on Turn 2 along the west edge; the LVT4 may not be kept back', () => {
    const { engine, state } = newGame(withoutSnipers(variant), 'd16-8');
    let s = engine.submit(state, engine.legalActions(state, 'ge').find((a) => a.type === 'setup.place')!).state;
    expect(owner(engine, s)).toBe('am');
    const ids = (def: string) => Object.values(s.pieces).filter((p) => p.defId === def).map((p) => p.id).sort();
    const [dukw] = ids('am.DUKW');
    const offer = engine.legalActions(s, 'am').find((a) => a.type === 'setup.holdOffboard') as Action & { pieces: string[] };
    expect(offer.pieces).toEqual([...ids('am.DUKW'), ...ids('am.M4dd')].sort());
    const d = engine.currentDecision(s)!;
    expect(engine.validate(s, { type: 'setup.holdOffboard', pieces: ids('am.LVT4'), side: 'am', decisionId: d.id } as never)).toMatch(/D16\.8/);
    s = engine.submit(s, { type: 'setup.holdOffboard', pieces: [dukw!], side: 'am', decisionId: d.id } as never).state;
    expect(s.pieces[dukw!]!.loc).toMatchObject({ kind: 'offboard', edge: 'W' });
    expect(s.pieces[dukw!]!.tags['heldOffboard']).toBe(true);
    s = engine.submit(s, engine.legalActions(s, 'am').find((a) => a.type === 'setup.place')!).state;
    // Turn 1: it stays off, and is not eliminated for failing to enter.
    s = until(engine, s, (x) => x.turn === 2 && x.attacker === 'am' && x.phase === 'MPh' && engine.currentDecision(x)?.owner === 'am');
    expect(s.pieces[dukw!]!.loc.kind).toBe('offboard');
    expect(s.pieces[dukw!]!.tags['heldOffboard']).toBe(true);
    // Turn 2: it comes on along the west edge.
    const enter = engine.legalActions(s, 'am').find((a) => a.type === 'vmove.begin' && a['vehicle'] === dukw) ?? engine.legalActions(s, 'am').find((a) => a.type === 'vmove.start' && a['vehicle'] === dukw);
    expect(enter).toBeDefined();
    s = engine.submit(s, enter!).state;
    const step = engine.legalActions(s, 'am').find((a) => a.type === 'move.step') as Action & { to: string };
    expect(step.to).toMatch(/^yA/);
    s = engine.submit(s, step).state;
    expect(s.pieces[dukw!]!.loc).toMatchObject({ kind: 'hex', hex: step.to });
    expect(s.pieces[dukw!]!.tags['heldOffboard']).toBeUndefined();
  });
});
