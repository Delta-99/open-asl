import { describe, expect, it } from 'vitest';
import type { ScenarioDef } from '../src';
import { act, makeEngine } from './fixtures';

// Casualty VP once lost stay lost (a squad eliminated is worth 2). A card whose attacker wins "provided the defender does
// not amass >= N CVP" is lost for good the moment the cap is reached, and one whose side wins by amassing N CVP is won
// for good once they are reached: nothing still to be played can change the game-end result, so the game ends there.
const forces = [
  { side: 'am', units: [], setup: { kind: 'area' as const, description: 'test', hexes: [] } },
  { side: 'ge', units: [], setup: { kind: 'area' as const, description: 'test', hexes: [] } },
];
const capped = (cvp: number): Partial<ScenarioDef> => ({
  forces,
  firstSide: 'ge',
  victory: [
    {
      kind: 'all',
      side: 'am',
      of: [
        { kind: 'cvpBelow', side: 'am', cvp },
        { kind: 'noGoodOrderEnemyIn', side: 'am', hexes: ['yN9'] },
      ],
    },
  ],
});

// Two 4-6-7 fire 8 FP at the adjacent 7-4-7: DR 2 on the 8 column is a KIA.
const pieces = [
  { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yN5' },
  { id: 'g2', def: 'ge.467', side: 'ge', hex: 'yN5' },
  { id: 'a1', def: 'am.747', side: 'am', hex: 'yN6' },
  { id: 'a2', def: 'am.747', side: 'am', hex: 'yN9' },
];
const fire = { type: 'fire', decl: { units: ['g1', 'g2'], sw: [], target: 'yN6' } };

describe('a game whose result can no longer change ends at once', () => {
  it('ends when the side capped at N CVP reaches them: the other side wins as the VC give it', () => {
    const { engine, state } = makeEngine({ scenario: capped(2), pieces, dice: [1, 1] });
    const t = act(engine, state, fire);
    expect(t.state.pieces['a1']!.loc.kind).toBe('eliminated');
    expect(t.state.result).toEqual({ winner: 'ge', reason: 'result decided' });
  });

  it('plays on while the cap is not reached, and the side still has its own condition to meet', () => {
    const { engine, state } = makeEngine({ scenario: capped(3), pieces, dice: [1, 1] });
    const t = act(engine, state, fire);
    expect(t.state.pieces['a1']!.loc.kind).toBe('eliminated');
    expect(t.state.result).toBeNull();
    // The next Player Turn comes round and the game goes on.
    let s = t.state;
    for (let i = 0; i < 200 && !s.result && s.attacker !== 'am'; i++) {
      const d = engine.currentDecision(s)!;
      const a = engine.legalActions(s, d.owner).find((x) => x.type === 'endPhase' || x.type === 'pass' || x.type === 'defPass') ?? engine.legalActions(s, d.owner)[0]!;
      s = engine.submit(s, a).state;
    }
    expect(s.attacker).toBe('am');
    expect(s.result).toBeNull();
  });

  it('ends when a side wins by amassing N CVP and has them', () => {
    const scenario: Partial<ScenarioDef> = { forces, firstSide: 'ge', victory: [{ kind: 'eliminateCvp', side: 'ge', cvp: 2 }] };
    const { engine, state } = makeEngine({ scenario, pieces, dice: [1, 1] });
    const t = act(engine, state, fire);
    expect(t.state.result).toEqual({ winner: 'ge', reason: 'result decided' });
  });

  it('a goal worded "win immediately" ends the game by its own rule instead', () => {
    const scenario: Partial<ScenarioDef> = { forces, firstSide: 'ge', victory: [{ kind: 'eliminateCvp', side: 'ge', cvp: 2, immediate: true }] };
    const { engine, state } = makeEngine({ scenario, pieces, dice: [1, 1] });
    const t = act(engine, state, fire);
    expect(t.state.result?.reason).not.toBe('result decided');
  });

  it('a condition judged at the end of a Game Turn keeps the game going', () => {
    const scenario: Partial<ScenarioDef> = {
      forces,
      firstSide: 'ge',
      victory: [
        { kind: 'controlHexes', side: 'am', hexes: ['yN9'], atLeast: 1, atEndOfTurn: 2 },
        { kind: 'eliminateCvp', side: 'ge', cvp: 2 },
      ],
    };
    const { engine, state } = makeEngine({ scenario, pieces, dice: [1, 1] });
    const t = act(engine, state, fire);
    expect(t.state.result).toBeNull();
  });
});
