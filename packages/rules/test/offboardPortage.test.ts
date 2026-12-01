import { describe, expect, it } from 'vitest';
import type { Action } from '@asl/engine';
import { act, makeEngine, type PieceSpec } from './fixtures';

// A force entering on turn 1 from the north edge: a 9-1 leader and two squads, one with an MMG (3 PP).
const LDR = 'am.0.0.am.L91.1';
const SQ1 = 'am.0.1.am.747.1';
const SQ2 = 'am.0.2.am.747.1';
const MMG = 'am.0.1.am.747.1.sw1';
const ENTERING = { force: 0, entryTurn: 1, entryEdge: 'N' };
const PIECES: PieceSpec[] = [
  { id: LDR, def: 'am.L91', side: 'am', tags: ENTERING },
  { id: SQ1, def: 'am.747', side: 'am', tags: ENTERING },
  { id: SQ2, def: 'am.747', side: 'am', tags: ENTERING },
  { id: MMG, def: 'am.MMG', side: 'am', heldBy: SQ1 },
  { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yP9' },
];
const SCENARIO = {
  forces: [{ id: 'entry', side: 'am', units: [], setup: { kind: 'enter' as const, turn: 1, edge: 'N' } }],
};
const start = () => makeEngine({ scenario: SCENARIO, startPhase: 'RPh', pieces: PIECES, dice: [] });

describe('offboard setup and portage (SK1 4.0, ASLRB A4.42-A4.43)', () => {
  it('a leader cannot be handed weapons of more than 2 PP offboard: he could never enter', () => {
    const { engine, state } = start();
    const d = engine.currentDecision(state)!;
    expect(d).toMatchObject({ kind: 'offboardSetup', owner: 'am' });
    const [auto] = engine.legalActions(state, 'am') as unknown as [{ placements: Record<string, string> }];
    const hex = auto.placements[LDR]!;
    const placements = { [LDR]: hex, [SQ1]: hex, [SQ2]: hex };
    const setup = (sw: Record<string, string>) => ({ type: 'setup.offboard', placements, sw, side: 'am', decisionId: d.id }) as Action;
    expect(engine.validate(state, setup({ [MMG]: LDR }))).toMatch(/9-1 leader could not enter carrying MMG \(3 PP\).*never carry more than 2 PP/);
    // Given to either squad it is fine.
    expect(engine.validate(state, setup({ [MMG]: SQ2 }))).toBeNull();
  });

  it('with the MMG on a squad, the leader enters with the whole stack and the MMG comes with them', () => {
    const { engine, state } = start();
    const [auto] = engine.legalActions(state, 'am') as unknown as [{ placements: Record<string, string> }];
    const hex = auto.placements[LDR]!;
    let s = act(engine, state, { type: 'setup.offboard', placements: { [LDR]: hex, [SQ1]: hex, [SQ2]: hex }, sw: { [MMG]: SQ2 } }).state;
    for (let i = 0; i < 10 && s.phase !== 'MPh'; i++) s = act(engine, s, { type: 'endPhase', side: engine.currentDecision(s)!.owner }).state;
    expect(s.phase).toBe('MPh');
    s = act(engine, s, { type: 'move.start', units: [LDR, SQ1, SQ2] }).state;
    const entry = engine.legalActions(s, 'am').find((a) => a.type === 'move.step')!['to'] as string;
    s = act(engine, s, { type: 'move.step', to: entry }).state;
    for (const id of [LDR, SQ1, SQ2]) expect(s.pieces[id]!.loc).toMatchObject({ kind: 'hex', hex: entry });
    expect(s.pieces[MMG]!.loc).toEqual({ kind: 'held', by: SQ2 });
  });
});
