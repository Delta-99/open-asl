import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, czAt, piecesModule, realConcealedAt, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine } from '../fixtures';
import { testFire } from './helpers';

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, testFire];

/** Every decision answered with its pass, or the end of the phase, until `phase` of `attacker` begins. */
function until(engine: Engine, s: GameState, phase: string, attacker: string): GameState {
  for (let i = 0; i < 400; i++) {
    if (s.phase === phase && s.attacker === attacker) return s;
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const pick = ['defPass', 'move.end', 'cc.declare', 'endPhase'].map((t) => legal.find((a) => a.type === t && (t !== 'cc.declare' || (a['attacks'] as unknown[]).length === 0))).find(Boolean) ?? legal[0]!;
    s = engine.submit(s, pick).state;
  }
  throw new Error(`never reached ${phase}`);
}

describe('Concealment across turns (A12.11, A12.12, A12.121)', () => {
  it('a Dummy stack moves by Assault Movement out of the open, the Player Turn ends; a squad that fired and lost its "?" regains it by Case J; next turn all move normally and no record is left', () => {
    const woods = { terrain: 'woods' };
    const { engine, state } = makeEngine({
      board: 'z',
      scenario: { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] },
      modules: ASL,
      startPhase: 'PFPh',
      counters: { [CZ_DEF_ID]: CZ_DEF },
      terrain: { zB5: woods, zC5: woods, zC6: woods, zK5: woods },
      pieces: [
        { id: 'd1', def: CZ_DEF_ID, side: 'ru', hex: 'zB5' },
        { id: 'd2', def: CZ_DEF_ID, side: 'ru', hex: 'zB5' },
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK5', tags: { concealed: true } },
        { id: 'q1', def: CZ_DEF_ID, side: 'ru', hex: 'zK5' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zGG10' },
      ],
    });
    // PFPh: the squad fires at the German 22 hexes off (Long Range): no Good Order German within 16 hexes, so it keeps "?"
    // (Case B is within 16 only); it is then marked Prep Fire.
    let s = act(engine, state, { type: 'endPhase' } as never).state;
    expect(s.phase).toBe('MPh');
    s = act(engine, s, { type: 'move.start', units: ['d1', 'd2'], assault: true } as never).state;
    s = act(engine, s, { type: 'move.step', to: 'zC5' } as never).state;
    s = until(engine, s, 'RPh', 'ge');
    // The Dummy stack is where it went, whole.
    expect(czAt(engine.env(s), 'zC5', 'ru').map((p) => p.id).sort()).toEqual(['d1', 'd2']);
    expect(czAt(engine.env(s), 'zB5', 'ru')).toHaveLength(0);
    // The squad kept its "?" through the turn.
    expect(realConcealedAt(engine.env(s), 'zK5', 'ru').map((p) => p.id)).toEqual(['r1']);
    // Next Russian Player Turn: the Dummy stack moves again, and nothing it was marked with is left.
    s = until(engine, s, 'MPh', 'ru');
    expect(s.pieces['d1']!.tags['moved']).toBeUndefined();
    s = act(engine, s, { type: 'move.start', units: ['d1', 'd2'], assault: true } as never).state;
    s = act(engine, s, { type: 'move.step', to: 'zC6' } as never).state;
    expect(czAt(engine.env(s), 'zC6', 'ru')).toHaveLength(2);
    // The squad drops its "?" voluntarily and regains it at the end of its own Player Turn (Case J: woods, out of LOS).
    s = until(engine, s, 'RPh', 'ge');
    expect(realConcealedAt(engine.env(s), 'zK5', 'ru').map((p) => p.id)).toEqual(['r1']);
    expect(czAt(engine.env(s), 'zK5', 'ru')).toHaveLength(1);
  });

  it('a squad that loses its "?" by firing at a Good Order German (Case B) regains it at the end of its Player Turn by Case J once no unbroken enemy sees it, and moves normally next turn', () => {
    const { engine, state } = makeEngine({
      board: 'z',
      scenario: { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] },
      modules: ASL,
      startPhase: 'PFPh',
      counters: { [CZ_DEF_ID]: CZ_DEF },
      terrain: { zK5: { terrain: 'woods' } },
      dice: [1, 1],
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK5', tags: { concealed: true } },
        { id: 'q1', def: CZ_DEF_ID, side: 'ru', hex: 'zK5' },
        { id: 'g1', def: 'ge.447', side: 'ge', hex: 'zK7' },
      ],
    });
    let s = act(engine, state, { type: 'test.fire', decl: { units: ['r1'], sw: [], target: 'zK7' }, mode: 'prep' } as never).state;
    expect(s.pieces['r1']!.tags['concealed']).toBeUndefined();
    expect(czAt(engine.env(s), 'zK5', 'ru')).toHaveLength(0);
    expect(s.pieces['g1']!.loc.kind).toBe('eliminated');
    s = until(engine, s, 'RPh', 'ge');
    // Case J: in Concealment Terrain, no unbroken enemy ground unit in LOS: the "?" with no dr.
    expect(s.pieces['r1']!.tags['concealed']).toBe(true);
    expect(czAt(engine.env(s), 'zK5', 'ru')).toHaveLength(1);
    // Next Russian Player Turn it moves as any concealed stack, its "?" going with it.
    s = until(engine, s, 'MPh', 'ru');
    s = act(engine, s, { type: 'move.start', units: ['r1'], assault: true } as never).state;
    s = act(engine, s, { type: 'move.step', to: 'zK4' } as never).state;
    expect(s.pieces['r1']!.loc).toMatchObject({ hex: 'zK4' });
    expect(czAt(engine.env(s), 'zK4', 'ru')).toHaveLength(1);
    expect(czAt(engine.env(s), 'zK5', 'ru')).toHaveLength(0);
  });
});
