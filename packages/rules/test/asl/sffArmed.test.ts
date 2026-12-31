import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, playerTurnLeftovers, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { RU_VS_GE, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Subsequent First Fire's range limit. SK1 3.3.1: "the target is not at a range greater than that to the closest enemy
 * unit in LOS", and a non-wreck vehicle is a Known Enemy Unit (SK4 glossary). ASLRB A8.3: "Subsequent First Fire cannot
 * be attempted against any target at a range > that to the closest armed, Known enemy unit". Index "Armed": "any
 * Personnel unit is Armed unless currently represented by an Unarmed counter (A20.54) not possessing a functioning Gun/SW,
 * as is any non-Abandoned vehicle with an Inherent Crew". An unarmed vehicle has only an Inherent Driver (D5.1).
 *
 * Here: a German HS with a LMG in zK5 fires the LMG at a Russian squad entering zJ8 (two hexes off), which moves on into
 * zJ7. Another Russian unit stands in zK4, next to the HS: when it counts, the HS may not fire its own FP at zJ7.
 */
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];

function game(near: PieceSpec | null, asl: boolean) {
  return makeEngine({
    board: 'z',
    scenario: RU_VS_GE,
    modules: asl ? ASL : SK,
    startPhase: 'MPh',
    // Every roll 6+5: no IFT effect, no cowering, the LMG keeps no ROF.
    dice: Array.from({ length: 400 }, (_, i) => (i % 2 ? 5 : 6)),
    pieces: [
      { id: 'h', def: 'ge.247', side: 'ge', hex: 'zK5' },
      { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'h' },
      { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zI8' },
      ...(near ? [near] : []),
    ],
  });
}

const near = (def: string, tags: Record<string, unknown> = {}): PieceSpec => ({ id: 'n', def, side: 'ru', hex: 'zK4', tags: { vca: 0, ca: 0, ...tags } });

/** The LMG fires at the squad entering zJ8; the squad then moves on into zJ7. */
function lmgThenNextHex(engine: Engine, state: GameState): GameState {
  let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
  s = act(engine, s, { type: 'move.step', to: 'zJ8' }).state;
  // Full ASL: a Concealment Loss or other prompt of the mover's may come first; pass the German's First Fire only after.
  for (let i = 0; i < 4 && engine.currentDecision(s)?.kind !== 'firstFire'; i++) {
    const d = engine.currentDecision(s)!;
    const pick = engine.legalActions(s, d.owner).find((a) => a.type === 'defPass') ?? engine.legalActions(s, d.owner)[0]!;
    s = engine.submit(s, { ...pick, side: d.owner, decisionId: d.id } as never).state;
  }
  expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
  s = act(engine, s, { type: 'defFire', decl: { units: [], sw: ['lmg'], target: 'zJ8' } }).state;
  if (engine.currentDecision(s)?.owner === 'ge') s = act(engine, s, { type: 'defPass' }).state;
  return act(engine, s, { type: 'move.step', to: 'zJ7' }).state;
}

/** Whether the HS may now fire its own FP at zJ7 as Subsequent First Fire. */
function sffAllowed(engine: Engine, s: GameState): boolean {
  const d = engine.currentDecision(s);
  if (d?.kind !== 'firstFire' || d.owner !== 'ge') return false;
  return engine.validate(s, { type: 'defFire', decl: { units: ['h'], sw: [], target: 'zJ7' }, side: 'ge', decisionId: d.id } as never) === null;
}

describe('SK1 3.3.1: a Known vehicle nearer than the target bars Subsequent First Fire at the farther target', () => {
  it('a Known AFV adjacent to the firer bars it; the German is not asked', () => {
    const { engine, state } = game(near('ru.T34M43'), false);
    expect(sffAllowed(engine, lmgThenNextHex(engine, state))).toBe(false);
  });

  it('a wreck is no Known Enemy Unit: it does not bar it', () => {
    const { engine, state } = game(near('ru.T34M43', { wreck: true }), false);
    expect(sffAllowed(engine, lmgThenNextHex(engine, state))).toBe(true);
  });

  it('with nothing nearer the HS may fire', () => {
    const { engine, state } = game(null, false);
    expect(sffAllowed(engine, lmgThenNextHex(engine, state))).toBe(true);
  });

  it('the Starter Kit counts every Known Enemy Unit: an Unarmed squad still bars it', () => {
    const { engine, state } = game(near('x.unarmed'), false);
    expect(sffAllowed(engine, lmgThenNextHex(engine, state))).toBe(false);
  });
});

describe('ASLRB A8.3: only an armed Known enemy unit limits Subsequent First Fire (full ASL)', () => {
  it('an Unarmed squad (A20.54) with no SW adjacent to the firer does not bar it', () => {
    const { engine, state } = game(near('x.unarmed'), true);
    expect(sffAllowed(engine, lmgThenNextHex(engine, state))).toBe(true);
  });

  it('an Abandoned AFV (D5.41) does not bar it; a manned one does', () => {
    const abandoned = game(near('ru.T34M43', { abandoned: true }), true);
    expect(sffAllowed(abandoned.engine, lmgThenNextHex(abandoned.engine, abandoned.state))).toBe(true);
    const manned = game(near('ru.T34M43'), true);
    expect(sffAllowed(manned.engine, lmgThenNextHex(manned.engine, manned.state))).toBe(false);
  });

  it('a truck with no weapon has only an Inherent Driver, no Inherent Crew (D5.1): it is not Armed and does not bar it', () => {
    const { engine, state } = game(near('ge.truck'), true);
    expect(sffAllowed(engine, lmgThenNextHex(engine, state))).toBe(true);
  });

  it('a broken squad is still armed: it bars it', () => {
    const { engine, state } = game(near('ru.447', { broken: true }), true);
    expect(sffAllowed(engine, lmgThenNextHex(engine, state))).toBe(false);
  });

  it('into the next Player Turn: the HS fires, nothing is left over, and it fires again', () => {
    const { engine, state } = game(near('x.unarmed'), true);
    let s = lmgThenNextHex(engine, state);
    s = act(engine, s, { type: 'defFire', decl: { units: ['h'], sw: [], target: 'zJ7' } }).state;
    const theirs = playTo(engine, s, 'ge', 'RPh');
    expect(playerTurnLeftovers(theirs)).toEqual([]);
    const ours = playTo(engine, theirs, 'ge', 'PFPh');
    expect(ours.pieces['h']!.tags['fire']).toBeUndefined();
    const d = engine.currentDecision(ours)!;
    // The LMG broke down on its 6+5 (B11); the HS's own FP fires at the squad, wherever it is now.
    const at = ours.pieces['r1']!.loc as { hex: string };
    expect(engine.validate(ours, { type: 'fire', decl: { units: ['h'], sw: [], target: at.hex }, side: 'ge', decisionId: d.id } as never)).toBeNull();
  });
});
