import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { ASL_TESTBED_SCENARIO, ASL_TESTBED_VEHICLES_SCENARIO, fixtureActions, newGame } from '../src';
import { caChangeIllegal } from '@asl/rules';

/** A fresh game with a fixture's actions applied, as the dev UI does. */
function load(id: string, sc = ASL_TESTBED_SCENARIO) {
  const g = newGame(sc, 'fixture-test');
  let state = g.state;
  for (const a of fixtureActions(g.engine, g.state, id)) state = g.engine.submit(state, a).state;
  return { engine: g.engine, state };
}
const unit = (state: GameState, side: string, def: string, n = 1) =>
  Object.values(state.pieces)
    .filter((p) => p.side === side && p.defId === def)
    .sort((a, b) => (a.id < b.id ? -1 : 1))[n - 1]!.id;
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as Action);
};
const submit = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.submit(s, { side: d.owner, decisionId: d.id, ...a } as Action).state;
};

describe('Opportunity Fire and First Fire follow-up fixtures (ASLRB A7.25, A8.14)', () => {
  it('opp-fire: the 4-6-7 with the MMG in T4 may be designated, and then neither Prep Fires nor moves', () => {
    const { engine, state } = load('opp-fire');
    expect([state.phase, state.attacker]).toEqual(['PFPh', 'ge']);
    const g = unit(state, 'ge', 'ge.467', 2);
    expect(engine.legalActions(state, 'ge').some((a) => a.type === 'fire.opportunity' && (a['units'] as string[])[0] === g)).toBe(true);
    const s = submit(engine, state, { type: 'fire.opportunity', units: [g] });
    expect(s.pieces[g]!.tags['fire']).toBe('opp');
    expect(check(engine, s, { type: 'fire', decl: { units: [g], sw: [], target: 'uP5' } })).toMatch(/A7\.25/);
  });

  it('opp-fire-ft: the 8-3-8 with its FT beside the 4-2-6 in P5, German Turn 2 PFPh', () => {
    const { engine, state } = load('opp-fire-ft');
    expect([state.phase, state.turn, state.attacker]).toEqual(['PFPh', 2, 'ge']);
    const ft = unit(state, 'ge', 'ge.838');
    expect(state.pieces[ft]!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    expect(check(engine, state, { type: 'fire.opportunity', units: [ft] })).toBeNull();
  });

  it('opp-fire-fg: in the AFPh the Opportunity Firer and the 4-4-7 that moved may fire as one Fire Group', () => {
    const { engine, state } = load('opp-fire-fg');
    expect(state.phase).toBe('AFPh');
    const g = unit(state, 'ge', 'ge.467', 2);
    const m = unit(state, 'ge', 'ge.447', 1);
    expect(state.pieces[g]!.tags['fire']).toBe('opp');
    expect(check(engine, state, { type: 'fire', decl: { units: [g, m], sw: [], target: 'uP5' } })).toBeNull();
  });

  it('opp-fire-hidden: designated in German view the hidden squad is revealed; out of it, it stays hidden', () => {
    for (const [id, revealed] of [['opp-fire-hidden', true], ['opp-fire-hidden-unseen', false]] as const) {
      const { engine, state } = load(id);
      expect([state.phase, state.attacker]).toEqual(['PFPh', 'ru']);
      const h = Object.values(state.pieces).find((p) => p.tags['hip'] === true && p.defId === 'ru.447')!.id;
      const s = submit(engine, state, { type: 'fire.opportunity', units: [h] });
      expect(s.pieces[h]!.tags['hip'], id).toBe(revealed ? undefined : true);
      expect(s.pieces[h]!.tags['fire']).toBe('opp');
    }
  });

  it('opp-fire-gun: the 45L crew designated, its Gun may not change CA before the AFPh shot', () => {
    const { engine, state } = load('opp-fire-gun', ASL_TESTBED_VEHICLES_SCENARIO);
    expect([state.phase, state.attacker]).toEqual(['PFPh', 'ru']);
    const crew = unit(state, 'ru', 'ru.228c');
    const s = submit(engine, state, { type: 'fire.opportunity', units: [crew] });
    expect(caChangeIllegal(engine.env(s), unit(s, 'ru', 'ru.AT45L'), 'ru')).toMatch(/A7\.25/);
  });

  it('follow-up-left and follow-up-assault: both 4-4-7 in S6 at the start of the German MPh', () => {
    for (const id of ['follow-up-left', 'follow-up-assault']) {
      const { engine, state } = load(id);
      expect(state.phase).toBe('MPh');
      const both = [unit(state, 'ge', 'ge.447', 1), unit(state, 'ge', 'ge.447', 2)];
      for (const u of both) expect(state.pieces[u]!.loc).toMatchObject({ hex: 'uS6' });
      expect(check(engine, state, { type: 'move.start', units: both, assault: true })).toBeNull();
    }
  });

  it('follow-up-lapse: the MMG lies in T4 and the 4-4-7 in S5 may enter T4', () => {
    const { engine, state } = load('follow-up-lapse');
    const mmg = unit(state, 'ge', 'ge.MMG');
    expect(state.pieces[mmg]!.loc).toMatchObject({ kind: 'hex', hex: 'uT4' });
    const s = submit(engine, state, { type: 'move.start', units: [unit(state, 'ge', 'ge.447', 1)] });
    expect(check(engine, s, { type: 'move.step', to: 'uT4' })).toBeNull();
  });
});
