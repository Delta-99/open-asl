import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * SW self-destruction and deliberate malfunction (ASLRB A9.73): destroyed or deliberately malfunctioned "(instead of firing
 * it) by the unit or inherent crew possessing it during any PFPh/DFPh in which the weapon and possessing unit would otherwise
 * still be allowed to fire it (see 8.4 for DFPh restrictions)"; "only as many weapons as it could fire"; "Such destruction
 * counts as use of a SW" (destruction only). Official Q&A [J1] to A9.73: a unit marked First Fire may destroy its MG in the
 * DFPh with an adjacent enemy unit, "Yes"; without one, "No". Board u, open ground.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const MODS: RuleModule[] = [...SK, ...aslCoreModules];
const RU_GE: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const game = (pieces: PieceSpec[], startPhase = 'DFPh', modules = MODS, dice: number[] = []) => makeEngine({ board: 'u', scenario: RU_GE, modules, startPhase, pieces, dice });
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};

describe('SW self-destruction and deliberate malfunction (ASLRB A9.73)', () => {
  it('the Q&A [J1]: marked First Fire, in the DFPh, with an adjacent enemy unit yes; without one no', () => {
    const near = game([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uK5', tags: { fire: 'first' } }, { id: 'mg', def: 'ru.LMG', side: 'ru', heldBy: 'r' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK6' }]);
    expect(check(near.engine, near.state, { type: 'sw.destroy', sw: 'mg' })).toBeNull();
    expect(check(near.engine, near.state, { type: 'sw.malfunction', sw: 'mg' })).toBeNull();
    const far = game([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uK5', tags: { fire: 'first' } }, { id: 'mg', def: 'ru.LMG', side: 'ru', heldBy: 'r' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK8' }]);
    expect(check(far.engine, far.state, { type: 'sw.destroy', sw: 'mg' })).toMatch(/Marked First Fire/);
    expect(check(far.engine, far.state, { type: 'sw.malfunction', sw: 'mg' })).toMatch(/Marked First Fire/);
    expect(far.engine.legalActions(far.state, 'ru').some((a) => a.type === 'sw.malfunction')).toBe(false);
    // The Starter Kit keeps SK1 4.0, which sets no such limit, and has no deliberate malfunction.
    const sk = game([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uK5', tags: { fire: 'first' } }, { id: 'mg', def: 'ru.LMG', side: 'ru', heldBy: 'r' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK8' }], 'DFPh', SK);
    expect(check(sk.engine, sk.state, { type: 'sw.destroy', sw: 'mg' })).toBeNull();
    expect(check(sk.engine, sk.state, { type: 'sw.malfunction', sw: 'mg' })).not.toBeNull();
  });

  it('a malfunctioned weapon may still be destroyed (Q&A [K33]); one with no repair number may only be destroyed (A9.7)', () => {
    const { engine, state } = game([
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK5' },
      { id: 'mg', def: 'ru.LMG', side: 'ru', heldBy: 'r', tags: { malf: true } },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK8' },
      { id: 'gl', def: 'ge.L81', side: 'ge', hex: 'uK8' },
      { id: 'ft', def: 'ge.FT', side: 'ge', heldBy: 'g' },
    ], 'PFPh');
    expect(check(engine, state, { type: 'sw.destroy', sw: 'mg' })).toMatch(/Not your weapon/);
    const ru = game([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uK5' }, { id: 'mg', def: 'ru.LMG', side: 'ru', heldBy: 'r', tags: { malf: true } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK8' }]);
    expect(check(ru.engine, ru.state, { type: 'sw.destroy', sw: 'mg' })).toBeNull();
    expect(check(ru.engine, ru.state, { type: 'sw.malfunction', sw: 'mg' })).toMatch(/already malfunctioned/);
    expect(check(engine, state, { type: 'sw.malfunction', sw: 'ft' })).toMatch(/no repair number/);
    expect(check(engine, state, { type: 'sw.destroy', sw: 'ft' })).toBeNull();
  });

  it('a deliberate malfunction is no SW use: a half-squad keeps its own FP, a leader his direction; it counts against the weapons it could fire', () => {
    const { engine, state } = game([
      { id: 'h', def: 'ge.247', side: 'ge', hex: 'uK5' },
      { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'h' },
      { id: 'q', def: 'ge.467', side: 'ge', hex: 'uK5' },
      { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'q' },
      { id: 'lmg2', def: 'ge.LMG', side: 'ge', heldBy: 'q' },
      { id: 'L', def: 'ge.L81', side: 'ge', hex: 'uK5' },
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK8' },
    ], 'PFPh', MODS, [6, 5, 6, 5]);
    let s = act(engine, state, { type: 'sw.malfunction', sw: 'lmg' }).state;
    expect(s.pieces['lmg']!.tags['malf']).toBe(true);
    expect(s.pieces['h']!.tags).toMatchObject({ swMalfed: 1 });
    expect(s.pieces['h']!.tags['ownFpForfeit']).toBeUndefined();
    s = act(engine, s, { type: 'sw.malfunction', sw: 'lmg2' }).state;
    // The squad may fire one more weapon, and its own FP with it, directed by the leader.
    expect(check(engine, s, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'uK8', directors: ['L'] } })).toBeNull();
    s = act(engine, s, { type: 'fire', decl: { units: ['h', 'q'], sw: ['mmg'], target: 'uK8', directors: ['L'] } }).state;
    expect(s.pieces['q']!.tags['ownFpForfeit']).toBeUndefined();
  });

  it('a squad that malfunctioned two weapons may fire no SW; a half-squad that malfunctioned one may destroy no other', () => {
    const { engine, state } = game([
      { id: 'q', def: 'ge.467', side: 'ge', hex: 'uK5' },
      { id: 'a', def: 'ge.LMG', side: 'ge', heldBy: 'q' },
      { id: 'b', def: 'ge.LMG', side: 'ge', heldBy: 'q' },
      { id: 'c', def: 'ge.MMG', side: 'ge', heldBy: 'q' },
      { id: 'h', def: 'ge.247', side: 'ge', hex: 'uK5' },
      { id: 'd', def: 'ge.LMG', side: 'ge', heldBy: 'h' },
      { id: 'e', def: 'ge.LMG', side: 'ge', heldBy: 'h' },
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK8' },
    ], 'PFPh');
    let s = act(engine, state, { type: 'sw.malfunction', sw: 'a' }).state;
    s = act(engine, s, { type: 'sw.malfunction', sw: 'b' }).state;
    expect(check(engine, s, { type: 'fire', decl: { units: [], sw: ['c'], target: 'uK8' } })).toMatch(/may fire only 0 more/);
    expect(check(engine, s, { type: 'sw.malfunction', sw: 'c' })).toMatch(/only as many weapons/);
    s = act(engine, s, { type: 'sw.malfunction', sw: 'd' }).state;
    expect(check(engine, s, { type: 'sw.destroy', sw: 'e' })).toMatch(/only as many weapons/);
  });

  it('a vehicle\'s crew malfunctions its MA in the DFPh; it destroys a MG; the vehicle fires its other MG as before', () => {
    const { engine, state } = game([
      { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'uK5', tags: { vca: 0, ca: 0 } },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK3' },
    ]);
    expect(check(engine, state, { type: 'sw.malfunction', sw: 't34' })).toBeNull();
    let s = act(engine, state, { type: 'sw.malfunction', sw: 't34' }).state;
    expect(s.pieces['t34']!.tags['malf']).toBe(true);
    expect(check(engine, s, { type: 'sw.destroy', sw: 't34.bmg' })).toBeNull();
    s = act(engine, s, { type: 'sw.destroy', sw: 't34.bmg' }).state;
    expect(s.pieces['t34.bmg']!.tags['mgDisabled']).toBe(true);
    expect(check(engine, s, { type: 'fire', decl: { units: [], sw: ['t34.cmg'], target: 'uK3' } })).toBeNull();
    // The Starter Kit: a vehicular MG is part of its vehicle.
    const sk = game([{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'uK5', tags: { vca: 0, ca: 0 } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK3' }], 'DFPh', SK);
    expect(check(sk.engine, sk.state, { type: 'sw.destroy', sw: 't34.bmg' })).toMatch(/part of its vehicle/);
  });

  it('across turns: the malfunctioned MMG is repaired in the next RPh like any other, and the count is gone', () => {
    const { engine, state } = game([
      { id: 'q', def: 'ge.467', side: 'ge', hex: 'uK5' },
      { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'q' },
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK9' },
    ], 'PFPh', MODS, [1]);
    let s = act(engine, state, { type: 'sw.malfunction', sw: 'mmg' }).state;
    for (let i = 0; i < 80 && !(s.phase === 'RPh' && s.attacker === 'ge' && s.turn > state.turn); i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      const pick = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'endPhase') ?? legal.find((x) => x.type === 'rally.done') ?? legal[0]!;
      s = act(engine, s, pick).state;
    }
    expect(s.phase).toBe('RPh');
    expect(s.pieces['q']!.tags['swMalfed']).toBeUndefined();
    engine.forceDice(1);
    s = act(engine, s, { type: 'rally.repair', unit: 'q', sw: 'mmg' }).state;
    expect(s.pieces['mmg']!.tags['malf']).toBeUndefined();
  });
});
