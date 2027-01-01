import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine } from '../fixtures';

/*
 * A Heat of Battle Surrender in the middle of a rout (ASLRB A15.5 "immediately" to an ADJACENT Good Order enemy unit,
 * A20.21). Board u, Open Ground: a broken Russian 5-2-7 shares uJ4 with a German 4-6-7 and routs into uI4. The German's
 * Interdiction NMC is an Original 2 (Heat of Battle), the HoB DR 4+5 +2 Russian +1 broken = 12: Surrender. Taken prisoner
 * (or eliminated, the surrender refused), the unit routs no further; the RtPh goes on, and the next Player Turn plays normally.
 */

const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const RU_GE: Partial<ScenarioDef> = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };

const game = () =>
  makeEngine({
    board: 'u',
    scenario: RU_GE,
    modules: ASL,
    startPhase: 'RtPh',
    dice: [1, 1, 4, 5],
    pieces: [
      { id: 'r', def: 'ru.527', side: 'ru', hex: 'uJ4', tags: { broken: true, dm: true } },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uJ4' },
    ],
  });

/** r routs into uI4: Interdiction, Heat of Battle, the German asked to accept its surrender. */
function surrendering(engine: Engine, state: GameState): GameState {
  const s = act(engine, state, { type: 'rout.step', unit: 'r', to: 'uI4' }).state;
  expect(s.pieces['r']!.tags).toMatchObject({ broken: true, disrupted: true });
  expect(engine.currentDecision(s)).toMatchObject({ kind: 'asl.surrender', owner: 'ge', data: { why: 'heatOfBattle', units: ['r'] } });
  return s;
}

describe('A15.5 surrender during a rout', () => {
  it('accepted: the rout is over, the Russian may end the RtPh', () => {
    const { engine, state } = game();
    const s = act(engine, surrendering(engine, state), { type: 'surrender.accept', to: 'g', units: ['r'] }).state;
    expect(s.pieces['r']!.loc).toMatchObject({ kind: 'guarded', by: 'g' });
    expect(s.ext['sk1.rout']).toMatchObject({ done: expect.arrayContaining(['r']) });
    expect((s.ext['sk1.rout'] as { active?: unknown }).active).toBeUndefined();
    expect(engine.legalActions(s, 'ru').map((a) => a.type)).toEqual(['endPhase']);
  });

  it('refused (No Quarter, A20.3): the unit is eliminated, the rout is over', () => {
    const { engine, state } = game();
    const s = act(engine, surrendering(engine, state), { type: 'surrender.refuse' }).state;
    expect(s.pieces['r']!.loc).toMatchObject({ kind: 'eliminated' });
    expect((s.ext['sk1.rout'] as { active?: unknown }).active).toBeUndefined();
    expect(engine.legalActions(s, 'ru').map((a) => a.type)).toEqual(['endPhase']);
  });

  it('across turns: the German Player Turn plays normally, its Guard moves and fires, the prisoner stays guarded', () => {
    const { engine, state } = game();
    let s = act(engine, surrendering(engine, state), { type: 'surrender.accept', to: 'g', units: ['r'] }).state;
    for (let i = 0; i < 20 && !(s.attacker === 'ge' && s.phase === 'PFPh'); i++) {
      const d = engine.currentDecision(s)!;
      s = act(engine, s, engine.legalActions(s, d.owner).find((a) => a.type === 'endPhase')!).state;
    }
    expect(s).toMatchObject({ attacker: 'ge', phase: 'PFPh' });
    expect(s.ext['sk1.rout']).toBeUndefined();
    expect(s.pieces['r']!.loc).toMatchObject({ kind: 'guarded', by: 'g' });
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'fire.opportunity' || a.type === 'fire')).toBe(true);
    s = act(engine, s, { type: 'endPhase' }).state;
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.start' && (a['units'] as string[]).includes('g'))).toBe(true);
  });
});
