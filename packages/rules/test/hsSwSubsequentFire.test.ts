import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import type { FireDeclaration } from '../src';
import { RU_VS_GE, act, makeEngine } from './fixtures';

/*
 * A HS that fired its own FP in Defensive First Fire, holding a LMG that has not fired, fires again at a unit moving
 * adjacent (Subsequent First Fire) or at an adjacent unit in the DFPh (Final Fire). SK1 4.0 lifts the SW-use forfeit for
 * SFF, FPF and Final Fire vs adjacent units, which gives the HS its own FP back for those attacks "regardless of how they
 * were used during First Fire—although use of full SW/Gun capability during such attacks can negate inherent FP in the
 * normal manner" (ASLRB A7.353). A HS's full capability is its one SW: "It can use its LMG or its inherent FP in
 * Subsequent First Fire" (official Q&A to A7.353 & A8.31), never both in one attack.
 *
 * Open ground on board y: the German HS in yP5, a Russian squad entering yP6 from yP7 (another waits in yP8).
 */

function game(startPhase: 'MPh' | 'DFPh', dice: number[] = []) {
  return makeEngine({
    scenario: RU_VS_GE,
    startPhase,
    dice: [...dice, ...Array(80).fill(6)],
    pieces: [
      { id: 'gh', def: 'ge.247', side: 'ge', hex: 'yP5', tags: { fire: 'first' } },
      { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'gh' },
      { id: 'r', def: 'ru.447', side: 'ru', hex: startPhase === 'MPh' ? 'yP7' : 'yP6' },
      // A squad that stays put three hexes off, for the next Player Turn's fire.
      { id: 'r2', def: 'ru.447', side: 'ru', hex: 'yP8' },
    ],
  }) as { engine: Engine; state: GameState };
}

const HS_LMG: FireDeclaration = { units: ['gh'], sw: ['lmg'], target: 'yP6' };
const LMG: FireDeclaration = { units: [], sw: ['lmg'], target: 'yP6' };
const HS: FireDeclaration = { units: ['gh'], sw: [], target: 'yP6' };

/** The declarations the defender is offered now (what the wheel's checks and the computer opponent choose from). */
function offered(engine: Engine, s: GameState): FireDeclaration[] {
  return engine.legalActions(s, 'ge').flatMap((a) => ((a.type === 'defFire' || a.type === 'fire') && 'decl' in a ? [(a as unknown as { decl: FireDeclaration }).decl] : []));
}
const same = (a: FireDeclaration, b: FireDeclaration) => [...a.units].sort().join() === [...b.units].sort().join() && [...a.sw].sort().join() === [...b.sw].sort().join() && a.target === b.target;

/** The Russian squad steps into yP6, beside the HS: the German may use Subsequent First Fire. */
function adjacentMove(dice: number[] = []) {
  const { engine, state } = game('MPh', dice);
  let s = act(engine, state, { type: 'move.start', units: ['r'] }).state;
  s = act(engine, s, { type: 'move.step', to: 'yP6' }).state;
  expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
  const validate = (decl: FireDeclaration) => engine.validate(s, { type: 'defFire', decl, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never);
  return { engine, s, validate };
}

describe('a HS uses its LMG or its own FP in SFF and adjacent Final Fire, never both (SK1 4.0; ASLRB A7.353)', () => {
  it('SFF: the LMG alone or the halved own FP, each offered; both together refused with the reason', () => {
    const { engine, s, validate } = adjacentMove();
    expect(validate(HS_LMG)).toMatch(/half-squad firing a weapon forfeits its own FP/);
    expect(validate(LMG)).toBeNull();
    expect(validate(HS)).toBeNull();
    const decls = offered(engine, s);
    expect(decls.some((d) => same(d, LMG))).toBe(true);
    expect(decls.some((d) => same(d, HS))).toBe(true);
    expect(decls.some((d) => d.units.includes('gh') && d.sw.includes('lmg'))).toBe(false);
  });

  it('SFF: the LMG, which had not fired, fires unhalved (3 x2 PBF; official Q&A to A8.3: an unmarked weapon of a unit using SFF)', () => {
    const { engine, s } = adjacentMove([4, 5]);
    const r = act(engine, s, { type: 'defFire', decl: LMG });
    expect(r.events.find((e) => e.type === 'sk1.fire.attack')!.payload).toMatchObject({ attack: { mode: 'subsequentFirst', parts: ['lmg'] }, fp: 6 });
    // The HS has now used its one weapon: its own FP is forfeit outside SFF, FPF and adjacent Final Fire (SK1 4.0).
    expect(r.state.pieces['gh']!.tags).toMatchObject({ ownFpForfeit: true, fire: 'final' });
  });

  it('SFF: the own FP alone is halved (2 x2 PBF x1/2)', () => {
    const { engine, s } = adjacentMove([4, 5]);
    const r = act(engine, s, { type: 'defFire', decl: HS });
    expect(r.events.find((e) => e.type === 'sk1.fire.attack')!.payload).toMatchObject({ attack: { mode: 'subsequentFirst', parts: ['gh'] }, fp: 2 });
  });

  it('Final Fire vs an adjacent unit in the DFPh: the same choice', () => {
    const { engine, state } = game('DFPh');
    const validate = (decl: FireDeclaration) => engine.validate(state, { type: 'fire', decl, side: 'ge', decisionId: engine.currentDecision(state)!.id } as never);
    expect(validate(HS_LMG)).toMatch(/half-squad firing a weapon forfeits its own FP/);
    expect(validate(LMG)).toBeNull();
    expect(validate(HS)).toBeNull();
    const decls = offered(engine, state);
    expect(decls.some((d) => d.units.includes('gh') && d.sw.includes('lmg'))).toBe(false);
    expect(decls.some((d) => same(d, LMG))).toBe(true);
  });

  it('through to the next Player Turn: no marker or forfeit is left, and the HS and its LMG fire normally', () => {
    // The SFF rolls 5+4, short of the LMG's breakdown number lowered for Sustained Fire (ASLRB A8.3); then every phase is
    // passed to the German Prep Fire Phase.
    const { engine, s } = adjacentMove([5, 4]);
    let t = act(engine, s, { type: 'defFire', decl: LMG }).state;
    expect(t.pieces['gh']!.tags).toMatchObject({ ownFpForfeit: true });
    for (let i = 0; i < 120 && !(t.attacker === 'ge' && t.phase === 'PFPh'); i++) {
      const d = engine.currentDecision(t)!;
      const l = engine.legalActions(t, d.owner);
      t = engine.submit(t, l.find((a) => a.type === 'move.end') ?? l.find((a) => a.type === 'endPhase') ?? l.find((a) => a.type === 'defPass') ?? l.find((a) => a.type !== 'fire' && a.type !== 'defFire') ?? l[0]!).state;
    }
    expect(t).toMatchObject({ attacker: 'ge', phase: 'PFPh' });
    for (const id of ['gh', 'lmg']) {
      for (const tag of ['fire', 'rofFired', 'firedSw', 'firedSwAs', 'ownFpForfeit']) expect(t.pieces[id]!.tags[tag], `${id} ${tag}`).toBeUndefined();
    }
    const target = 'yP8';
    expect(t.pieces['r2']!.loc).toMatchObject({ kind: 'hex', hex: target });
    const validate = (decl: FireDeclaration) => engine.validate(t, { type: 'fire', decl: { ...decl, target }, side: 'ge', decisionId: engine.currentDecision(t)!.id } as never);
    expect(validate(HS)).toBeNull();
    expect(validate(LMG)).toBeNull();
  });
});
