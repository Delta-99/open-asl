import { describe, expect, it } from 'vitest';
import { RU_VS_GE, makeEngine } from '../../../packages/rules/test/fixtures';
import { describeEvents, phaseSections } from '../src/game/describe';

describe('RPh Repair and Recovery lines (SK1 3.1)', () => {
  it('an RPh Repair dr is its own entry with unit, hex and outcome, not a line under the enemy rally before it (SK1 3.1)', () => {
    const { engine, state } = makeEngine({ scenario: RU_VS_GE, pieces: [
      { id: 'r', def: 'ru.458', side: 'ru', hex: 'yK5' },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'yN5' },
      { id: 'g.mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' },
    ] });
    const env = engine.env(state);
    const lines = describeEvents(env, [
      { seq: 1, type: 'sk1.check', payload: { unit: 'r', kind: 'rally', dr: 8, final: 7, target: 7, outcome: 'rallied', drm: -1, explain: [] } },
      { seq: 2, type: 'dice.rolled', payload: { label: 'Repair g.mmg', dice: [4] } },
      { seq: 3, type: 'piece.tagged', payload: { id: 'g', tags: { rphAction: 1 } } },
      { seq: 4, type: 'piece.tagged', payload: { id: 'g.mmg', tags: { repairTried: true } } },
    ] as never);
    const rep = lines.find((l) => /repair/i.test(l.text))!;
    expect(rep.text.startsWith(' ')).toBe(false);
    expect(rep.text).toMatch(/German 4.-6-7 in N5 fails to repair German MMG, still malfunctioned \(repair dr 4\)/);
    expect(rep.nation).toBe('ge');
    expect(phaseSections(lines)[0]!.lines.filter((l) => l.opens)).toHaveLength(2);
  });

  it('so is an RPh Recovery dr; one in the MPh stays a line under its move', () => {
    const { engine, state } = makeEngine({ scenario: RU_VS_GE, pieces: [
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'yN5' },
      { id: 'lmg', def: 'ge.LMG', side: 'ge', hex: 'yN5' },
    ] });
    const env = engine.env(state);
    const rph = describeEvents(env, [
      { seq: 1, type: 'dice.rolled', payload: { label: 'Recover lmg', dice: [3] } },
      { seq: 2, type: 'piece.tagged', payload: { id: 'g', tags: { rphAction: true } } },
      { seq: 3, type: 'piece.moved', payload: { id: 'lmg', loc: { kind: 'held', by: 'g' } } },
    ] as never);
    expect(rph.find((l) => /recover/i.test(l.text))!.text).toMatch(/^✔ German 4.-6-7 in N5 recovers German LMG \(recovery dr 3\)/);
    const mph = describeEvents(env, [{ seq: 1, type: 'dice.rolled', payload: { label: 'Recover lmg', dice: [6] } }] as never);
    expect(mph.find((l) => /recover/i.test(l.text))!.text.startsWith(' ')).toBe(true);
  });
});
