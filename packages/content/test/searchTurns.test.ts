import { describe, expect, it } from 'vitest';
import type { Action, GameState } from '@asl/engine';
import { MOPUP_GUARD_DECISION, SEARCH_HEXES_DECISION, playerTurnLeftovers, storedControl } from '@asl/rules';
import { ASL_TESTBED_SEARCH_SCENARIO, FixtureBuilder, fixtureActions, newGame } from '../src';
import { slow } from '../../../testing/slow';

/*
 * Searching and Mopping Up across turns (ASLRB A12.152, A12.153, A4.8): the units involved go on from the action through
 * the end of their Player Turn into the next ones, and every record the action set comes off.
 */
const load = (id: string) => {
  const g = newGame(ASL_TESTBED_SEARCH_SCENARIO, 'fixture-test');
  let s = g.state;
  for (const a of fixtureActions(g.engine, s, id)) s = g.engine.submit(s, a).state;
  return new FixtureBuilder(g.engine, s);
};
const unit = (s: GameState, side: string, def: string, n = 1) => Object.values(s.pieces).filter((p) => p.side === side && p.defId === def).sort((a, b) => (a.id < b.id ? -1 : 1))[n - 1]!.id;
const why = (f: FixtureBuilder, a: Record<string, unknown>, side?: string) => {
  const d = f.engine.currentDecision(f.state)!;
  return f.engine.validate(f.state, { side: side ?? d.owner, decisionId: d.id, ...a } as Action);
};
/** Answer what the Search or Mopping Up raises: the first hexes or Guard, windows by their fallback, First Fire passed. */
function finish(f: FixtureBuilder) {
  for (let i = 0; i < 30; i++) {
    const d = f.decision;
    if (d.kind === 'phase') return;
    if (d.kind === SEARCH_HEXES_DECISION || d.kind === MOPUP_GUARD_DECISION) {
      const { side: _s, decisionId: _d, ...a } = f.engine.legalActions(f.state, d.owner)[0]!;
      void _s;
      void _d;
      f.act(a);
    } else f.pass();
  }
}

describe('Searching across turns (A12.152, A4.8)', () => {
  it('the searchers are TI: no fire in the AFPh, no advance, attacked in the DFPh; TI off at the CCPh end; they fire in the Russian Player Turn and move and Search again in the next German one', () => {
    const f = load('search-basic');
    const g = unit(f.state, 'ge', 'ge.467', 3);
    f.act({ type: 'move.start', units: [g] });
    f.act({ type: 'move.search' });
    finish(f);
    expect(f.state.pieces[g]!.tags['ti']).toBe(true);
    f.until('DFPh', { turn: 2, attacker: 'ge' });
    // The Russians may fire at it (the P3 stack is adjacent; whatever the Search showed of it).
    const ru = Object.values(f.state.pieces).filter((p) => p.side === 'ru' && p.loc.kind === 'hex' && (p.loc.hex === 'uP3' || p.loc.hex === 'uP4') && p.defId.startsWith('ru.4')).map((p) => p.id);
    const env = f.engine.env(f.state);
    if (ru.length) expect(env.query('fire.illegal', { decl: { units: [ru[0]!], sw: [], target: 'uQ4' }, mode: 'final', side: 'ru' }, null)).toBeNull();
    f.until('AFPh', { turn: 2, attacker: 'ge' });
    expect(f.engine.env(f.state).query('fire.illegal', { decl: { units: [g], sw: [], target: 'uP3' }, mode: 'advancing', side: 'ge' }, null)).toMatch(/TI this Player Turn/);
    f.until('APh', { turn: 2, attacker: 'ge' });
    expect(f.engine.env(f.state).query('unit.cannotAdvance', { unit: g }, null)).toMatch(/TI this Player Turn/);
    f.until('RPh', { turn: 2, attacker: 'ru' });
    expect(f.state.pieces[g]!.tags['ti']).toBeUndefined();
    expect(playerTurnLeftovers(f.state)).toEqual([]);
    f.until('DFPh', { turn: 2, attacker: 'ru' });
    const target = Object.values(f.state.pieces).find((p) => p.side === 'ru' && p.loc.kind === 'hex' && (p.loc.hex === 'uP3' || p.loc.hex === 'uP4') && !p.tags['concealed'] && p.defId.startsWith('ru.4'));
    if (target) expect(f.engine.env(f.state).query('fire.illegal', { decl: { units: [g], sw: [], target: (target.loc as { hex: string }).hex }, mode: 'final', side: 'ge' }, null)).toBeNull();
    f.until('MPh', { turn: 3, attacker: 'ge' });
    expect(why(f, { type: 'move.start', units: [g] })).toBeNull();
    f.act({ type: 'move.start', units: [g] });
    expect(why(f, { type: 'move.search' })).toBeNull();
  }, slow(120_000));
});

describe('Mopping Up across turns (A12.153, A20.5)', () => {
  it('the Mopping-Up unit is TI and may not move in the MPh; the prisoner is guarded and moved by its captor next German MPh; the building stays German; a second Mopping Up waits for the next Player Turn; no record or window survives', () => {
    const f = load('mopup');
    const g = unit(f.state, 'ge', 'ge.467', 3);
    const r = unit(f.state, 'ru', 'ru.447', 4);
    f.act({ type: 'mopUp.declare', units: [g] });
    finish(f);
    expect(f.state.pieces[r]!.loc).toEqual({ kind: 'guarded', by: g });
    expect(why(f, { type: 'mopUp.declare', units: [g] })).toMatch(/TI this Player Turn|Already Mopped Up/);
    f.until('MPh', { turn: 4, attacker: 'ge' });
    expect(f.state.ext['asl.mopUp']).toBeUndefined();
    expect(why(f, { type: 'move.start', units: [g] })).toMatch(/TI this Player Turn/);
    f.until('RPh', { turn: 4, attacker: 'ru' });
    expect(f.state.pieces[g]!.tags['ti']).toBeUndefined();
    expect(f.state.ext['asl.search.pending']).toBeUndefined();
    expect(storedControl(f.engine.env(f.state)).buildings['u-B11']).toBe('ge');
    f.until('PFPh', { turn: 5, attacker: 'ge' });
    // A new Player Turn: Mopping Up may be declared again.
    expect(why(f, { type: 'mopUp.declare', units: [g] })).toBeNull();
    f.until('MPh', { turn: 5, attacker: 'ge' });
    f.act({ type: 'move.start', units: [g] });
    f.act({ type: 'move.step', to: 'uJ3' });
    f.settle('ge');
    expect(f.state.pieces[g]!.loc).toMatchObject({ hex: 'uJ3' });
    expect(f.state.pieces[r]!.loc).toEqual({ kind: 'guarded', by: g });
    expect(storedControl(f.engine.env(f.state)).buildings['u-B11']).toBe('ge');
  }, slow(120_000));
});
