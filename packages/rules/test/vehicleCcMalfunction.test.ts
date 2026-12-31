import { describe, expect, it } from 'vitest';
import type { GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule } from '../src';
import { sk1CoreModules } from '../src/sk1';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules } from '../src/sk3';
import { vehicleMgs } from '../src/sk3/status';
import { RU_VS_GE, act, makeEngine, playTo } from './fixtures';

/*
 * A vehicle's Close Combat attack with its MGs and an Original DR of 12. SK4 7.8 (Vehicular Machine Guns/IFE Fire): "MGs
 * malfunction on a DR of 12, mark this with a MG 'Malfunction' counter." ASLRB D3.7: a vehicular MG malfunctions on an
 * Original 12. The CC DR of a vehicle attacking with its MGs (SK4 3.8) is that DR.
 *
 * Before: the Starter Kit's MGs never malfunctioned on a CC DR of 12 (its tests below failed). Full ASL already marked them
 * (`asl/vehicleMgArcs.ts`, D3.7 "MG/FT/IFE", the MA too when its IFE attacked); it now also logs the malfunction.
 *
 * A German 4-6-7 advanced into the KV-2's hex; the KV-2 attacks it with CMG 4 + RMG 2 (its BMG may not attack in CC).
 */
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];

function kvAttacks(dice: number[], asl: boolean) {
  const { engine, state } = makeEngine({
    pieces: [{ id: 'g', def: 'ge.467', side: 'ge', hex: 'yM5', tags: { advancedInto: 'yM5' } }, { id: 'kv', def: 'ru.KV2', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }],
    scenario: { ...RU_VS_GE, firstSide: 'ge' },
    modules: asl ? ASL : SK,
    startPhase: 'CCPh',
    dice: [...dice, ...Array(400).fill(3)],
  });
  let s = state;
  if (engine.currentDecision(s)?.kind === 'ccHex') s = act(engine, s, { type: 'cc.chooseHex', hex: 'yM5' }).state;
  while (engine.currentDecision(s)?.kind === 'ccArrange') s = act(engine, s, { type: 'cc.arranged' }).state;
  s = act(engine, s, { type: 'cc.declare', attacks: [] }).state;
  const r = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['kv'], targets: ['g'] }] });
  return { engine, r };
}
const malf = (s: GameState, kind: 'bmg' | 'cmg' | 'rmg') => {
  const m = Object.values(s.pieces).find((p) => p.loc.kind === 'held' && p.loc.by === 'kv' && p.defId.endsWith(`.${kind}`));
  return m?.tags['malf'] === true;
};

describe('SK4 7.8; ASLRB D3.7: a vehicle\'s MGs malfunction on its Original CC DR of 12', () => {
  for (const asl of [false, true]) {
    const name = asl ? 'full ASL' : 'Starter Kit';
    it(`${name}: the KV-2's CMG and RMG malfunction on 6+6; its BMG, which did not attack, does not`, () => {
      const { r } = kvAttacks([6, 6], asl);
      expect(r.events.find((e) => e.type === 'sk3.cc.mgMalfunction')?.payload).toMatchObject({ vehicle: 'kv', dr: [6, 6] });
      expect(malf(r.state, 'cmg')).toBe(true);
      expect(malf(r.state, 'rmg')).toBe(true);
      expect(malf(r.state, 'bmg')).toBe(false);
    });

    it(`${name}: on 6+5 nothing malfunctions`, () => {
      const { r } = kvAttacks([6, 5], asl);
      expect(r.events.some((e) => e.type === 'sk3.cc.mgMalfunction')).toBe(false);
      expect(malf(r.state, 'cmg') || malf(r.state, 'rmg')).toBe(false);
    });
  }

  it('into the next Player Turn: the malfunctioned MGs are still marked at its RPh, where a repair may be attempted', () => {
    const { engine, r } = kvAttacks([6, 6], false);
    const next = playTo(engine, r.state, 'ru', 'RPh');
    expect(next.turn).toBe(2);
    expect(malf(next, 'cmg')).toBe(true);
    expect(malf(next, 'rmg')).toBe(true);
    expect(vehicleMgs(engine.env(next), 'kv').cmg?.tags['malf']).toBe(true);
  });
});
