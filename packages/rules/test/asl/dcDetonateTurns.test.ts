import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { TAG_LIFECYCLE, setDcRecords } from '../../src';
import { act } from '../fixtures';
import { check, dc, ev, game, ge, passAll, ru, setDc } from './dcSetBed';

/*
 * A Set DC across Player Turns (ASLRB A23.7, A22.3; Q&A [An95w; An96] to A23.7): the Russian 4-5-8 Sets its DC in uM5 in its
 * MPh; its AFPh detonation is refused (the same Player Turn). In its next Player Turn it moves four hexes away. In the German
 * Player Turn after that a German squad walks into uM5 and the 4-5-8 detonates the DC in Defensive First Fire: the moving
 * squad is attacked, 12 Residual FP are left, the record and the DC are gone. In the next Russian Player Turn the 4-5-8 has no
 * Player Turn tag left, moves and fires as any unit.
 */

/** Ends phases (passing every interrupt) until `phase` of `attacker`'s Player Turn. */
function until(engine: Engine, s0: GameState, phase: string, attacker: string) {
  let s = s0;
  for (let i = 0; i < 400 && !(s.phase === phase && s.attacker === attacker && s !== s0); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const pick = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal.find((x) => x.type === 'rally.done' || x.type === 'rout.pass' || x.type === 'advance.done') ?? legal[0]!;
    s = act(engine, s, pick).state;
  }
  expect(s.phase).toBe(phase);
  expect(s.attacker).toBe(attacker);
  return s;
}
const playerTurnTags = (s: GameState, id: string) => Object.keys(s.pieces[id]!.tags).filter((t) => TAG_LIFECYCLE[t] !== 'lasting');

describe('a Set DC detonated in a later Player Turn (A23.7)', () => {
  it('Set; refused the same Player Turn; detonated in Defensive First Fire two Player Turns on; the detonator then moves and fires as any unit', () => {
    // Dice: the Set dr 1, then 3s throughout (the detonation's NTC 3,3 and its DR 3,3).
    const { engine, state } = game({ pieces: [ru('r1', 'uM5', 'ru.458'), dc('d1', 'r1'), ge('g', 'uE2'), ge('g2', 'uE3')], dice: [1] });
    let s = passAll(engine, setDc(engine, state, 'r1', 'd1')).state;
    expect(setDcRecords(engine.env(s))).toMatchObject([{ dc: 'd1', loc: 'uM5', detonator: 'r1', setIn: { turn: 1, attacker: 'ru' } }]);
    s = until(engine, s, 'AFPh', 'ru');
    expect(check(engine, s, { type: 'fire.detonate', dc: 'd1' })).toMatch(/Set this Player Turn/);

    // The next Russian Player Turn: the 4-5-8 walks four hexes away.
    s = until(engine, s, 'MPh', 'ru');
    expect(check(engine, s, { type: 'fire.detonate', dc: 'd1' })).toMatch(/friendly fire phase/);
    s = act(engine, s, { type: 'move.start', units: ['r1'] }).state;
    for (const to of ['uM6', 'uM7', 'uM8', 'uM9']) s = passAll(engine, act(engine, s, { type: 'move.step', to })).state;
    s = act(engine, s, { type: 'move.end' }).state;

    // The German Player Turn: the German squad goes to uM4, then steps into uM5.
    s = until(engine, s, 'MPh', 'ge');
    s = act(engine, s, { type: 'test.teleport', id: 'g', hex: 'uM3' }).state;
    s = act(engine, s, { type: 'move.start', units: ['g'] }).state;
    s = passAll(engine, act(engine, s, { type: 'move.step', to: 'uM4' })).state;
    const into = act(engine, s, { type: 'move.step', to: 'uM5' });
    s = into.state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    expect(check(engine, s, { type: 'fire.detonate', dc: 'd1' })).toBeNull();
    // NTC 3,3 then the DR 3,3: -3, FFNAM, FFMO: a 2KIA.
    const t = act(engine, s, { type: 'fire.detonate', dc: 'd1' });
    expect(ev(t.events, 'asl.dc.detonate')[0]).toMatchObject({ detonator: 'r1', passed: true, mode: 'first' });
    expect(ev(t.events, 'sk1.fire.attack')[0]).toMatchObject({ fp: 36, attack: { target: 'uM5' } });
    expect(t.state.pieces['g']!.loc.kind).toBe('eliminated');
    expect(setDcRecords(engine.env(t.state))).toEqual([]);
    expect(t.state.pieces['d1']!.loc.kind).toBe('eliminated');
    expect(t.state.hexMarkers['uM5']?.['residualFp']).toBe(12);
    expect(t.state.pieces['r1']!.tags['ftDcUsed']).toBe('d1');
    s = t.state;

    // The next Russian Player Turn: no Player Turn tag left; it fires and moves as any unit; the Residual FP is gone.
    s = until(engine, s, 'RPh', 'ru');
    expect(playerTurnTags(s, 'r1')).toEqual([]);
    expect(s.hexMarkers['uM5']?.['residualFp']).toBeUndefined();
    s = act(engine, s, { type: 'test.teleport', id: 'g2', hex: 'uM7' }).state;
    s = until(engine, s, 'PFPh', 'ru');
    expect(check(engine, s, { type: 'fire', decl: { units: ['r1'], sw: [], target: 'uM7' } })).toBeNull();
    s = until(engine, s, 'MPh', 'ru');
    expect(check(engine, s, { type: 'move.start', units: ['r1'] })).toBeNull();
  });
});
