import { describe, expect, it } from 'vitest';
import type { GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { RU_VS_GE, act, makeEngine, playTo } from '../fixtures';

/*
 * ASLRB A8.2: "A unit can be attacked by Residual FP only once per Location [EXC: if, since that first Residual FP attack, the
 * Residual FP has increased in strength or the unit is subject to more-negative-DRM/less-positive-DRM, it will be attacked
 * again ...]". SK1 3.3.1 names only the DRM case. A Russian 4-4-7 enters yK5 (Residual FP 2, attacked once), the Residual FP
 * there grows to 4, and it spends one MF to Recover a LMG lying there: attacked again in full ASL, not in the Starter Kit.
 */
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const residualAttacks = (r: { events: { type: string; payload: unknown }[] }) =>
  r.events.filter((e) => (e.type === 'sk1.fire.attack' || e.type === 'sk1.fire.noDr') && (e.payload as { attack: { parts: unknown[] } }).attack.parts.length === 0).length;
const withResidual = (s: GameState, fp: number): GameState => ({ ...s, hexMarkers: { ...s.hexMarkers, yK5: { ...(s.hexMarkers['yK5'] ?? {}), residualFp: fp } } }) as GameState;

function entered(modules: RuleModule[]) {
  const { engine, state } = makeEngine({
    scenario: RU_VS_GE,
    modules,
    startPhase: 'MPh',
    dice: Array(80).fill([6, 5]).flat(),
    terrain: { yK4: { terrain: 'open' }, yK5: { terrain: 'open' } },
    pieces: [
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'yK4' },
      { id: 'w', def: 'ru.LMG', side: 'ru', hex: 'yK5' },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'yK9' },
    ],
  });
  let s = withResidual(act(engine, state, { type: 'move.start', units: ['r'] }).state, 2);
  const r = act(engine, s, { type: 'move.step', to: 'yK5' });
  expect(residualAttacks(r)).toBe(1);
  s = r.state;
  for (let i = 0; i < 5 && engine.currentDecision(s)?.owner === 'ge'; i++) s = act(engine, s, { type: 'defPass' }).state;
  return { engine, s };
}

describe('A8.2: Residual FP that has increased attacks again', () => {
  it('full ASL: the Residual FP grown from 2 to 4, the Recovery MF draws a second Residual FP attack; unchanged, none', () => {
    const { engine, s } = entered(ASL);
    expect(residualAttacks(act(engine, withResidual(s, 4), { type: 'move.recover', unit: 'r', sw: 'w' }))).toBe(1);
    expect(residualAttacks(act(engine, s, { type: 'move.recover', unit: 'r', sw: 'w' }))).toBe(0);
  });

  it('the Starter Kit: SK1 3.3.1 names only the DRM, so the larger Residual FP attacks no more', () => {
    const { engine, s } = entered(SK);
    expect(residualAttacks(act(engine, withResidual(s, 4), { type: 'move.recover', unit: 'r', sw: 'w' }))).toBe(0);
  });

  it('into the next Player Turn: the Residual FP is gone and the squad moves again', () => {
    const { engine, s } = entered(ASL);
    let t = act(engine, withResidual(s, 4), { type: 'move.recover', unit: 'r', sw: 'w' }).state;
    t = playTo(engine, t, 'ru', 'MPh');
    expect(t.turn).toBe(2);
    expect(t.hexMarkers['yK5']?.['residualFp']).toBeUndefined();
    expect(engine.legalActions(t, 'ru').some((a) => a.type === 'move.start' && (a['units'] as string[]).includes('r'))).toBe(true);
  });
});
