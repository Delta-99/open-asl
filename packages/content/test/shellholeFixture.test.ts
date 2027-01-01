import { describe, expect, it } from 'vitest';
import type { Action } from '@asl/engine';
import { moveState } from '@asl/rules';
import { ASL_TESTBED_SHELLHOLES_SCENARIO, fixtureActions, newGame } from '../src';

// The shellhole test bed (TB7H): board u's orchards are shellhole hexes, entered for two MF or one MF as Open Ground (ASLRB B2.4).
describe('TB7H shellhole-entry fixture', () => {
  it('the 4-6-7 moving in R4 may enter the shellhole hex Q4 for one MF as Open Ground, or for two', () => {
    const g = newGame(ASL_TESTBED_SHELLHOLES_SCENARIO, 'shellhole-entry');
    let state = g.state;
    for (const a of fixtureActions(g.engine, state, 'shellhole-entry')) state = g.engine.submit(state, a).state;
    expect(state.phase).toBe('MPh');
    const sq = Object.values(state.pieces).find((p) => p.side === 'ge' && p.loc.kind === 'hex' && p.loc.hex === 'uR4')!;
    const legal = g.engine.legalActions(state, 'ge').filter((a) => a.type === 'move.step');
    expect(legal.some((a) => a['to'] === 'uQ4' && a['openGround'])).toBe(true);
    expect(legal.some((a) => a['to'] === 'uR3' && a['openGround'])).toBe(false);
    const d2 = g.engine.currentDecision(state)!;
    const t = g.engine.submit(state, { type: 'move.step', to: 'uQ4', openGround: true, side: d2.owner, decisionId: d2.id } as Action);
    expect(moveState(g.engine.env(t.state))).toMatchObject({ hex: 'uQ4', shellholeOg: true, spent: { [sq.id]: 2 } });
  });
});
