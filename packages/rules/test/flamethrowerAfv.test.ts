import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules } from '../src/sk3';
import { T3, isStunned } from '../src/sk3/status';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from './fixtures';

/*
 * A Flamethrower predesignating an AFV (SK4 4.2; ASLRB A22.34, C7.34, C7.5, D.8A; SK4 7.12, 3.3.5):
 *  - a To Kill DR equal to the Final TK# eliminates the AFV, as one below it does (ASLRB C7.5: "A FT/MOL To Kill DR equal
 *    to the Final TK# of an AFV eliminates the AFV"; the ASLSK AFV Destruction Table's FT column), never a Shock;
 *  - an attack that does not destroy it attacks its CE crew with the same Original DR on the FT's IFT FP (24, 12 at Long
 *    Range) and only the CE DRM (SK4 7.12 "or a predesignated FT attack"; ASLRB A22.34, D.8A);
 *  - in Defensive First Fire the attempt leaves Residual FP like an IFT attack (SK4 3.3.5 "A To Kill attempt will leave
 *    Residual FP in the same manner"; ASLRB A8.2): half the FT's IFT column, none when the FT is used up.
 */

const extra = [...sk2CoreModules, ...sk3CoreModules];
const t34 = (hex: string, tags: Record<string, string | number | boolean> = {}): PieceSpec => ({ id: 't34', def: 'ru.T34M43', side: 'ru', hex, tags: { vca: 0, ca: 0, ...tags } });
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
/** A German PFPh: an elite crew (X# 10) holding a FT in `from`, a T-34 in yM6. */
const prep = (from: string, tags: Record<string, string | number | boolean>, dice: number[]) =>
  makeEngine({
    pieces: [t34('yM6', tags), { id: 'sq', def: 'ge.228c', side: 'ge', hex: from }, { id: 'ft', def: 'ge.FT', side: 'ge', heldBy: 'sq' }],
    scenario: { ...RU_VS_GE, firstSide: 'ge' },
    extra,
    startPhase: 'PFPh',
    dice,
  });
const ftAt = (engine: Engine, state: GameState) => act(engine, state, { type: 'fire', decl: { units: [], sw: ['ft'], target: 'yM6', vsVehicle: 't34' } });

describe('a FT To Kill DR equal to the Final TK# eliminates the AFV (ASLRB C7.5)', () => {
  it('equal to TK 9 (8, +1 CE): a wreck, no Shock, and no Collateral Attack', () => {
    const { engine, state } = prep('yM7', { ce: true }, [4, 5]);
    const r = ftAt(engine, state);
    const tk = ev(r, 'sk3.toKill')[0]!;
    expect(tk).toMatchObject({ ammo: 'FT', finalTk: 9, result: 'kill' });
    expect(r.state.pieces['t34']!.tags[T3.wreck]).toBe(true);
    expect(r.state.pieces['t34']!.tags[T3.shock]).toBeUndefined();
    expect(ev(r, 'sk3.collateral')).toEqual([]);
  });

  it('one above the TK has no effect on the AFV', () => {
    const { engine, state } = prep('yM7', {}, [4, 5]);
    const r = ftAt(engine, state);
    expect(ev(r, 'sk3.toKill')[0]).toMatchObject({ finalTk: 8, result: 'none' });
    expect(r.state.pieces['t34']!.tags[T3.wreck]).toBeUndefined();
  });
});

describe('a FT attack that does not destroy the AFV attacks its CE crew collaterally (SK4 7.12; ASLRB A22.34, D.8A)', () => {
  it('adjacent: the same DR on the 24 column with only the CE DRM; a failed MC Stuns the crew', () => {
    // TK 9 (CE); DR 5+4 = 9 kills, so 5+5 = 10: no effect on the AFV; 10 + 2 CE = 12 on the 24 column: NMC. The crew's MC 6+5 fails.
    const { engine, state } = prep('yM7', { ce: true }, [5, 5, 6, 5]);
    const r = ftAt(engine, state);
    expect(ev(r, 'sk3.toKill')[0]).toMatchObject({ result: 'none' });
    expect(ev(r, 'sk3.collateral')).toEqual([{ weapon: 'ft', target: 't34', column: 24, dr: [5, 5], drm: 2, result: { kind: 'NMC' } }]);
    expect(ev(r, 'sk3.vehicle.check')[0]).toMatchObject({ vehicle: 't34', kind: 'MC', passed: false });
    expect(isStunned(r.state.pieces['t34']!)).toBe(true);
    // One DR only: no cowering on doubles, no new roll for the Collateral Attack (official Q&A to A7.9 & A22.34, A14.1 & D.8).
    expect(ev(r, 'sk1.fire.attack')).toEqual([]);
  });

  it('at Long Range on the 12 column', () => {
    // From yM8: TK 4 (½) + 1 CE = 5; DR 3+3 = 6 no effect; 6 + 2 = 8 on the 12 column: 1MC. The crew's MC 1+1 passes.
    const { engine, state } = prep('yM8', { ce: true }, [3, 3, 1, 1]);
    const r = ftAt(engine, state);
    expect(ev(r, 'sk3.toKill')[0]).toMatchObject({ finalTk: 5, result: 'none' });
    expect(ev(r, 'sk3.collateral')[0]).toMatchObject({ column: 12, dr: [3, 3], drm: 2, result: { kind: 'MC', n: 1 } });
    expect(isStunned(r.state.pieces['t34']!)).toBe(false);
  });

  it('none on a Buttoned Up AFV, nor after a kill', () => {
    const bu = prep('yM7', {}, [5, 5]);
    expect(ev(ftAt(bu.engine, bu.state), 'sk3.collateral')).toEqual([]);
    const kill = prep('yM7', { ce: true }, [3, 3]);
    const r = ftAt(kill.engine, kill.state);
    expect(ev(r, 'sk3.toKill')[0]).toMatchObject({ result: 'kill' });
    expect(ev(r, 'sk3.collateral')).toEqual([]);
  });
});

describe('a FT To Kill attempt in Defensive First Fire leaves Residual FP (SK4 3.3.5; ASLRB A8.2)', () => {
  /** Russian MPh: the BU T-34 drives from yM5 into yM4; an elite crew with a FT in `from` fires at it. */
  const dff = (from: string, dice: number[]) => {
    const { engine, state } = makeEngine({
      pieces: [t34('yM5'), { id: 'sq', def: 'ge.228c', side: 'ge', hex: from }, { id: 'ft', def: 'ge.FT', side: 'ge', heldBy: 'sq' }],
      scenario: RU_VS_GE,
      extra,
      startPhase: 'MPh',
      dice,
    });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state;
    while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.step', to: 'yM4' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    return { engine, s, r: act(engine, s, { type: 'defFire', decl: { units: [], sw: ['ft'], target: 'yM4', vsVehicle: 't34' } }) };
  };

  it('adjacent: half the 24 column, 12; the T-34 moves on and a unit entering later would be attacked', () => {
    // TK 8 (BU); DR 4+5 = 9: no effect, below the X# 10.
    const { r } = dff('yM3', [4, 5]);
    expect(ev(r, 'sk3.toKill')[0]).toMatchObject({ result: 'none' });
    expect(r.state.hexMarkers['yM4']?.['residualFp']).toBe(12);
    expect(r.state.pieces['ft']!.tags['fire']).toBe('first');
  });

  it('at Long Range: half the 12 column, 6', () => {
    // From yM2: TK 4; DR 3+3 = 6: no effect.
    const { r } = dff('yM2', [3, 3]);
    expect(ev(r, 'sk3.toKill')[0]).toMatchObject({ finalTk: 4, result: 'none' });
    expect(r.state.hexMarkers['yM4']?.['residualFp']).toBe(6);
  });

  it('none when the FT is used up on its X# (a Dud included), and none in Prep Fire', () => {
    const dud = dff('yM3', [6, 6]);
    expect(ev(dud.r, 'sk3.toKill')[0]).toMatchObject({ result: 'dud' });
    expect(dud.r.state.pieces['ft']!.loc.kind).toBe('eliminated');
    expect(dud.r.state.hexMarkers['yM4']?.['residualFp']).toBeUndefined();
    const x = dff('yM3', [5, 5]);
    expect(x.r.state.pieces['ft']!.loc.kind).toBe('eliminated');
    expect(x.r.state.hexMarkers['yM4']?.['residualFp']).toBeUndefined();
    const p = prep('yM7', {}, [4, 5]);
    expect(ftAt(p.engine, p.state).state.hexMarkers['yM6']?.['residualFp']).toBeUndefined();
  });

  it('across the turn: the Residual FP comes off as the MPh ends; the FT may fire at the T-34 again in the next Player Turn', () => {
    const { engine, r } = dff('yM3', [4, 5, ...Array(80).fill(3)]);
    let s = r.state;
    const step = (a: Omit<Action, 'decisionId' | 'side'>) => (s = act(engine, s, a).state);
    while (engine.currentDecision(s)?.kind === 'firstFire') step({ type: 'defPass' });
    step({ type: 'vmove.stop' });
    while (engine.currentDecision(s)?.kind === 'firstFire') step({ type: 'defPass' });
    step({ type: 'vmove.end' });
    while (engine.currentDecision(s)?.kind === 'firstFire') step({ type: 'defPass' });
    for (let i = 0; i < 80 && s.phase === 'MPh'; i++) {
      const d = engine.currentDecision(s)!;
      const options = engine.legalActions(s, d.owner);
      s = engine.submit(s, options.find((x) => x.type === 'endPhase') ?? options.find((x) => x.type === 'defPass') ?? options.find((x) => x.type === 'move.end')!).state;
    }
    expect(s.hexMarkers['yM4']?.['residualFp']).toBeUndefined();
    // On to the German Player Turn's PFPh.
    for (let i = 0; i < 120 && !(s.attacker === 'ge' && s.phase === 'PFPh'); i++) {
      const d = engine.currentDecision(s)!;
      const options = engine.legalActions(s, d.owner);
      s = engine.submit(s, options.find((x) => x.type === 'endPhase') ?? options.find((x) => x.type === 'defPass') ?? options.find((x) => x.type === 'move.end') ?? options[0]!).state;
    }
    expect([s.attacker, s.phase]).toEqual(['ge', 'PFPh']);
    expect(s.pieces['ft']!.tags['fire']).toBeUndefined();
    expect(engine.env(s).query('fire.illegal', { decl: { units: [], sw: ['ft'], target: 'yM4', vsVehicle: 't34' } as never, mode: 'prep', side: 'ge' }, null)).toBeNull();
  });
});

describe('a FT predesignating an AFV through a blocked LOS makes no To Kill attempt (SK1 3.2; ASLRB A6.11)', () => {
  /** German PFPh: an elite crew (X# 10) with a FT in yM8, a T-34 in yM6; `between` is yM7's terrain. */
  const game = (between: string | null, from: string, dice: number[]) =>
    makeEngine({
      terrain: (between ? { yM7: { terrain: between } } : {}) as never,
      pieces: [t34('yM6', { ce: true }), { id: 'sq', def: 'ge.228c', side: 'ge', hex: from }, { id: 'ft', def: 'ge.FT', side: 'ge', heldBy: 'sq' }],
      scenario: { ...RU_VS_GE, firstSide: 'ge' },
      extra,
      startPhase: 'PFPh',
      dice,
    });

  it('a building between: declared, not resolved; the FT has fired and its DR is made for its X#', () => {
    // At Long Range TK 4 + 1 CE = 5; DR 2+1 = 3 would wreck it, and 3 + 2 CE on the 12 column would hit the crew.
    const { engine, state } = game('building-stone', 'yM8', [2, 1]);
    // Declared as any attack: no LOS check before it (A6.11).
    expect(engine.env(state).query('fire.illegal', { decl: { units: [], sw: ['ft'], target: 'yM6', vsVehicle: 't34' } as never, mode: 'prep', side: 'ge' }, null)).toBeNull();
    const r = ftAt(engine, state);
    expect(ev(r, 'sk3.toKill')).toEqual([]);
    expect(ev(r, 'sk3.collateral')).toEqual([]);
    const noLos = ev(r, 'sk1.fire.noLos')[0]!;
    expect(noLos).toMatchObject({ attack: { parts: ['ft'] }, dr: [2, 1] });
    expect(noLos['obstructed']).toBeUndefined();
    expect(r.state.pieces['t34']!.tags[T3.wreck]).toBeUndefined();
    expect(r.state.pieces['ft']!.tags['fire']).toBe('prep');
    expect(r.state.pieces['sq']!.tags['firedSw']).toBe(true);
    // An Original DR ≥ its X# still removes it ("considered to have fired for all purposes, including possible breakdown").
    const x = game('building-stone', 'yM8', [5, 5]);
    expect(ftAt(x.engine, x.state).state.pieces['ft']!.loc.kind).toBe('eliminated');
  });

  it('a woods hex between blocks it too; with open ground between the attempt is made', () => {
    const woods = game('woods', 'yM8', [2, 1]);
    expect(ev(ftAt(woods.engine, woods.state), 'sk3.toKill')).toEqual([]);
    const open = game(null, 'yM8', [2, 1]);
    expect(ev(ftAt(open.engine, open.state), 'sk3.toKill')[0]).toMatchObject({ result: 'kill' });
  });
});

describe('a non-elite MMC lowers the FT X# by two on its To Kill DR too (SK1 4.2; ASLRB A22.3, A22.5)', () => {
  /** German PFPh: a non-elite 4-6-7 (X# 10 - 2 = 8) holding a FT in `from`, a BU T-34 in yM6. */
  const game = (from: string, dice: number[], between?: string) =>
    makeEngine({
      terrain: (between ? { yM7: { terrain: between } } : {}) as never,
      pieces: [t34('yM6'), { id: 'sq', def: 'ge.467', side: 'ge', hex: from }, { id: 'ft', def: 'ge.FT', side: 'ge', heldBy: 'sq' }],
      scenario: { ...RU_VS_GE, firstSide: 'ge' },
      extra,
      startPhase: 'PFPh',
      dice,
    });

  it('a To Kill DR of 9 misses TK 8 and removes the FT; 7 keeps it (the -2 once)', () => {
    const nine = game('yM7', [5, 4]);
    const r = ftAt(nine.engine, nine.state);
    expect(ev(r, 'sk3.toKill')[0]).toMatchObject({ finalTk: 8, result: 'none' });
    expect(r.state.pieces['ft']!.loc.kind).toBe('eliminated');
    const eight = game('yM7', [4, 4]);
    const r8 = ftAt(eight.engine, eight.state);
    expect(ev(r8, 'sk3.toKill')[0]).toMatchObject({ result: 'kill' });
    expect(r8.state.pieces['ft']!.loc.kind).toBe('eliminated');
    const seven = game('yM7', [4, 3]);
    expect(ftAt(seven.engine, seven.state).state.pieces['ft']!.loc.kind).toBe('held');
  });

  it('through a blocked LOS the DR is still made for that X#', () => {
    const { engine, state } = game('yM8', [4, 4], 'building-stone');
    const r = ftAt(engine, state);
    expect(ev(r, 'sk3.toKill')).toEqual([]);
    expect(r.state.pieces['ft']!.loc.kind).toBe('eliminated');
  });
});
