import { describe, expect, it } from 'vitest';
import { leaderName, pieceLabel, type ScenarioDef } from '@asl/rules';
import { ALL_SCENARIOS, DEMO_SCENARIO, applyBalance, newGame } from '../src';

describe('curated leader names', () => {
  it('names exactly the first American 8-1 across every scenario and balance option', () => {
    for (const base of ALL_SCENARIOS) {
      for (const scenario of [base, ...(base.balance ?? []).filter((b) => !b.unavailable).map((b) => applyBalance(base, [b.side]))]) {
        if (!scenario.forces.length) continue;
        const { engine, state } = newGame(scenario, 'leader-names', { los: 'grid' });
        const env = engine.env(state);
        const pieces = Object.values(state.pieces);
        const first = pieces.find((p) => p.defId === 'am.L81');
        expect(pieces.filter((p) => leaderName(env, p)).map((p) => p.id), scenario.id).toEqual(first ? [first.id] : []);
        if (first) expect(pieceLabel(env, first)).toBe('American 8-1 leader (Sgt Ulen)');
      }
    }
  });

  it('keeps the name on its original leader through rating changes, breaking and elimination', () => {
    const scenario: ScenarioDef = { ...DEMO_SCENARIO, forces: [
      { side: 'am', units: [{ def: 'am.L81', count: 2 }], setup: { kind: 'enter', turn: 2, edge: 'S' } },
      { side: 'am', units: [{ def: 'am.L81', count: 1 }], setup: { kind: 'enter', turn: 3, edge: 'S' } },
    ] };
    const { engine, state: initial } = newGame(scenario, 'leader-names', { los: 'grid' });
    const state = JSON.parse(JSON.stringify(initial)) as typeof initial;
    const env = engine.env(state);
    const [first, ...others] = Object.values(state.pieces);
    expect(leaderName(env, first)).toBe('Sgt Ulen');
    first!.tags['broken'] = true;
    first!.defId = 'am.L80';
    expect(pieceLabel(env, first)).toBe('American 8-0 leader (Sgt Ulen)');
    first!.defId = 'am.L91';
    expect(pieceLabel(env, first)).toBe('American 9-1 leader (Sgt Ulen)');
    first!.loc = { kind: 'eliminated' };
    expect(leaderName(env, first)).toBe('Sgt Ulen');
    expect(others.every((p) => !leaderName(env, p))).toBe(true);
    delete state.pieces[first!.id];
    expect(others.every((p) => !leaderName(env, p))).toBe(true);
    // A redacted stand-in must never disclose the original counter's name.
    const hiddenEnv = { statics: { scenario, counters: { hidden: { kind: 'unknown' } } } };
    expect(leaderName(hiddenEnv, { ...first!, defId: 'hidden' })).toBeUndefined();
  });
});
