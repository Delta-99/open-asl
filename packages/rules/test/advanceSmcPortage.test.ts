import { describe, expect, it } from 'vitest';
import { RU_VS_GE, act, makeEngine } from './fixtures';

/**
 * SK1 4.0: "a SMC may never carry more than two PP" (ASLRB A4.42). A leader may possess a five-PP MMG (A4.43: any number
 * of SW), but an advance carries what the unit possesses into the next hex (SK1 3.7 EX: "a Russian squad carrying a
 * five-PP MMG"), so a leader holding it may not advance until he drops it.
 */
const game = (pieces: { id: string; def: string; side: string; hex?: string; heldBy?: string }[]) =>
  makeEngine({ scenario: { ...RU_VS_GE, firstSide: 'ru' }, startPhase: 'APh', pieces });

const advancesOf = (engine: ReturnType<typeof game>['engine'], state: ReturnType<typeof game>['state'], unit: string) =>
  engine.legalActions(state, 'ru').filter((a) => a.type === 'advance' && (a['units'] as string[]).includes(unit));

describe('a SMC advancing with more than two PP (SK1 4.0)', () => {
  it('a leader holding a five-PP MMG is refused, with the reason, and not offered the advance', () => {
    const { engine, state } = game([
      { id: 'l', def: 'ru.L81', side: 'ru', hex: 'yO4' },
      { id: 'mmg', def: 'ru.MMG', side: 'ru', heldBy: 'l' },
    ]);
    const d = engine.currentDecision(state)!;
    expect(engine.validate(state, { type: 'advance', units: ['l'], to: 'yO3', side: 'ru', decisionId: d.id } as never)).toMatch(/SMC may never carry more than 2 PP/);
    expect(advancesOf(engine, state, 'l')).toEqual([]);
  });

  it('once he drops the MMG he may advance', () => {
    const { engine, state } = game([
      { id: 'l', def: 'ru.L81', side: 'ru', hex: 'yO4' },
      { id: 'mmg', def: 'ru.MMG', side: 'ru', heldBy: 'l' },
    ]);
    const s = act(engine, state, { type: 'move.drop', sw: 'mmg' }).state;
    expect(s.pieces['mmg']!.loc).toEqual({ kind: 'hex', hex: 'yO4' });
    expect(advancesOf(engine, s, 'l').some((a) => a['to'] === 'yO3')).toBe(true);
  });

  it('a squad carrying the MMG still advances, with the leader stacked beside it', () => {
    const { engine, state } = game([
      { id: 'q', def: 'ru.447', side: 'ru', hex: 'yO4' },
      { id: 'l', def: 'ru.L81', side: 'ru', hex: 'yO4' },
      { id: 'mmg', def: 'ru.MMG', side: 'ru', heldBy: 'q' },
    ]);
    const both = advancesOf(engine, state, 'q').find((a) => a['to'] === 'yO3' && (a['units'] as string[]).includes('l'));
    expect(both).toBeDefined();
    const s = act(engine, state, both!).state;
    expect(s.pieces['q']!.loc).toEqual({ kind: 'hex', hex: 'yO3' });
    expect(s.pieces['l']!.loc).toEqual({ kind: 'hex', hex: 'yO3' });
  });
});
