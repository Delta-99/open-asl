import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { simpleDeclarations, sk2CoreModules, type FireDeclaration } from '../src';
import { GE_VS_BR, act, makeEngine, type PieceSpec } from './fixtures';

/*
 * A leader's SW use and his leadership in one fire phase (SK1 4.0: "A SMC may use one SW, but he loses any leadership
 * DRM he may have otherwise exerted during that fire phase"; ASLRB A9.12 the same for "a SW-MG/any-other-SW").
 * A DRM already applied to a roll cannot be taken back, so within one phase a leader who has directed an attack may not
 * then use a SW, just as one who has used a SW may not direct. The bar is per phase: directing Defensive First Fire in
 * the MPh leaves his SW free for the DFPh (subject to his First Fire marker, SK4 3.3.3).
 */

const illegal = (engine: Engine, s: GameState, decl: FireDeclaration, mode = 'prep', side = 'ge') =>
  engine.env(s).query('fire.illegal', { decl, mode: mode as never, side }, null);
const swShots = (engine: Engine, s: GameState, side: string, sw: string) =>
  engine.legalActions(s, side).filter((a) => {
    const x = a as { decl?: FireDeclaration; shot?: { weapon: string } };
    return x.decl?.sw.includes(sw) || x.shot?.weapon === sw;
  });

/** German 8-1 holding a MMG with a 4-6-7 (its own LMG) in yK5; British squads in yM5 and yN5. */
function pfph(extra: PieceSpec[] = [], dice: number[] = []) {
  return makeEngine({
    scenario: GE_VS_BR,
    extra: sk2CoreModules,
    dice,
    pieces: [
      { id: 'L', def: 'ge.L81', side: 'ge', hex: 'yK5' },
      { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'L' },
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yK5' },
      { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g1' },
      { id: 'b1', def: 'br.457', side: 'br', hex: 'yM5' },
      { id: 'b2', def: 'br.457', side: 'br', hex: 'yN5' },
      ...extra,
    ],
  });
}

describe('A leader who directed fire may not use a SW in that phase (SK1 4.0, ASLRB A9.12)', () => {
  it('Prep Fire: after directing the squad, his MMG is refused by the engine, the offered shots and the legal actions', () => {
    const { engine, state } = pfph([], [5, 4]);
    expect(illegal(engine, state, { units: [], sw: ['mmg'], target: 'yN5' })).toBeNull();
    const s = act(engine, state, { type: 'fire', decl: { units: ['g1'], sw: [], target: 'yM5', directors: ['L'] } }).state;
    // Directing marks him with the phase's Fire counter (ASLRB A7.531): the record of this phase's leadership.
    expect(s.pieces['L']!.tags['fire']).toBe('prep');
    expect(illegal(engine, s, { units: [], sw: ['mmg'], target: 'yN5' })).toMatch(/directed fire this phase cannot use a SW/);
    expect(simpleDeclarations(engine.env(s), 'ge', ['yM5', 'yN5'], 'prep').filter((d) => d.sw.includes('mmg'))).toEqual([]);
    expect(swShots(engine, s, 'ge', 'mmg')).toEqual([]);
    expect(() => act(engine, s, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'yN5' } })).toThrow(/directed fire this phase/);
    // Destroying the SW is a use of it too (SK1 4.0).
    expect(() => act(engine, s, { type: 'sw.destroy', sw: 'mmg' })).toThrow();
    // The squad's own LMG may still fire in a separate attack (SK1 3.2), undirected.
    expect(illegal(engine, s, { units: [], sw: ['lmg'], target: 'yN5' })).toBeNull();
    expect(swShots(engine, s, 'ge', 'lmg').length).toBeGreaterThan(0);
  });

  it('the reverse order is refused too: a leader who fired his MMG may not direct; undirected, his MMG fires at half FP', () => {
    const { engine, state } = pfph([], [5, 4]);
    const t = act(engine, state, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'yN5' } });
    const attack = t.events.find((e) => e.type === 'sk1.fire.attack')!.payload as { fp: number };
    expect(attack.fp).toBe(2.5);
    expect(illegal(engine, t.state, { units: ['g1'], sw: [], target: 'yM5', directors: ['L'] })).toMatch(/used a SW this phase cannot direct/);
    expect(illegal(engine, t.state, { units: ['g1'], sw: [], target: 'yM5' })).toBeNull();
  });

  it('SW ordnance: a leader who directed may not fire his Light Mortar, and directing a Mortar shot bars his MMG', () => {
    // Two SMC so the Light Mortar may be fired by a SMC at all (SK4 4.5).
    let g = pfph([{ id: 'L2', def: 'ge.L91', side: 'ge', hex: 'yK5' }, { id: 'mtr', def: 'ge.MTR', side: 'ge', heldBy: 'L2' }], [5, 4]);
    const shot = { weapon: 'mtr', target: 'yN5', targetType: 'ATT' };
    const ordIllegal = (s: GameState) => g.engine.env(s).query('ordnance.illegal', { shot: shot as never, mode: 'prep', side: 'ge' }, null);
    expect(ordIllegal(g.state)).toBeNull();
    let s = act(g.engine, g.state, { type: 'fire', decl: { units: ['g1'], sw: [], target: 'yM5', directors: ['L2'] } }).state;
    expect(ordIllegal(s)).toMatch(/directed fire this phase cannot use a SW/);
    expect(swShots(g.engine, s, 'ge', 'mtr')).toEqual([]);

    // The squad's Mortar shot directed by the 8-1 (A7.531): his MMG is then refused.
    g = pfph([{ id: 'mtr', def: 'ge.MTR', side: 'ge', heldBy: 'g1' }], [3, 3, 6, 6]);
    s = act(g.engine, g.state, { type: 'fire.ordnance', shot: { weapon: 'mtr', target: 'yN5', targetType: 'ATT', director: 'L' } }).state;
    expect(s.pieces['L']!.tags['fire']).toBe('prep');
    expect(illegal(g.engine, s, { units: [], sw: ['mmg'], target: 'yM5' })).toMatch(/directed fire this phase cannot use a SW/);
  });

  it('a leader who directed in the PFPh wears Prep Fire and fires no SW in the AFPh (SK1 3.5, ASLRB A7.531)', () => {
    const { engine, state } = pfph([{ id: 'L2', def: 'ge.L91', side: 'ge', hex: 'yK5' }, { id: 'mtr', def: 'ge.MTR', side: 'ge', heldBy: 'L2' }], [6, 6, 6, 6]);
    let s = act(engine, state, { type: 'fire', decl: { units: ['g1'], sw: [], target: 'yM5', directors: ['L'] } }).state;
    s = act(engine, s, { type: 'fire', decl: { units: [], sw: ['lmg'], target: 'yN5', directors: ['L2'] } }).state;
    for (let i = 0; i < 10 && s.phase !== 'AFPh'; i++) {
      const d = engine.currentDecision(s)!;
      s = engine.submit(s, { side: d.owner, decisionId: d.id, type: d.kind === 'firstFire' ? 'defPass' : 'endPhase' } as never).state;
    }
    expect(s.phase).toBe('AFPh');
    expect(s.pieces['L']!.tags['fire']).toBe('prep');
    expect(illegal(engine, s, { units: [], sw: ['mmg'], target: 'yN5' }, 'advancing')).toMatch(/marked Prep Fire .*cannot fire a SW in the AFPh/);
    const shot = { weapon: 'mtr', target: 'yN5', targetType: 'ATT' };
    expect(engine.env(s).query('ordnance.illegal', { shot: shot as never, mode: 'advancing', side: 'ge' }, null)).toMatch(/marked Prep Fire/);
    expect(swShots(engine, s, 'ge', 'mmg')).toEqual([]);
    expect(swShots(engine, s, 'ge', 'mtr')).toEqual([]);
  });

  it('runs into the next Player Turn: the record is gone, and the leader fires his MMG and directs again', () => {
    const { engine, state } = pfph();
    let s = act(engine, state, { type: 'fire', decl: { units: ['g1'], sw: [], target: 'yM5', directors: ['L'] } }).state;
    s = act(engine, s, { type: 'endPhase' }).state;
    expect(s.phase).toBe('MPh');
    for (let i = 0; i < 60 && !(s.turn === 2 && s.attacker === 'ge' && s.phase === 'PFPh'); i++) {
      const d = engine.currentDecision(s)!;
      s = engine.submit(s, { side: d.owner, decisionId: d.id, type: d.kind === 'firstFire' ? 'defPass' : 'endPhase' } as never).state;
    }
    expect([s.turn, s.attacker, s.phase]).toEqual([2, 'ge', 'PFPh']);
    expect(s.ext['sk1.fireLog']).toBeUndefined();
    for (const id of ['L', 'mmg', 'g1']) expect(s.pieces[id]!.tags['fire']).toBeUndefined();
    expect(illegal(engine, s, { units: [], sw: ['mmg'], target: 'yN5' })).toBeNull();
    expect(illegal(engine, s, { units: ['g1'], sw: [], target: 'yM5', directors: ['L'] })).toBeNull();
    s = act(engine, s, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'yN5' } }).state;
    expect(s.pieces['L']!.tags['firedSw']).toBe(true);
  });
});

describe('Defensive First Fire: the bar lasts the MPh, not into the DFPh (SK1 4.0 "that fire phase")', () => {
  /** British attacker moving; German 8-1 with MMG and a 4-6-7 defending in yK5. */
  function mph() {
    return makeEngine({
      scenario: { ...GE_VS_BR, firstSide: 'br' },
      extra: sk2CoreModules,
      startPhase: 'MPh',
      dice: [6, 6, 6, 6],
      pieces: [
        { id: 'L', def: 'ge.L81', side: 'ge', hex: 'yK5' },
        { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'L' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yK5' },
        { id: 'b1', def: 'br.457', side: 'br', hex: 'yN5' },
      ],
    });
  }

  it('directing First Fire bars his MMG for the rest of the MPh; in the DFPh it may fire (adjacent, under his First Fire marker) until he directs again', () => {
    const { engine, state } = mph();
    let s = act(engine, state, { type: 'move.start', units: ['b1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'yM5' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    s = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'yM5', directors: ['L'] } }).state;
    if (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.step', to: 'yL5' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    expect(illegal(engine, s, { units: [], sw: ['mmg'], target: 'yL5' }, 'first')).toMatch(/directed fire this phase cannot use a SW/);
    expect(simpleDeclarations(engine.env(s), 'ge', ['yL5'], 'first', ['b1']).filter((d) => d.sw.includes('mmg'))).toEqual([]);
    expect(swShots(engine, s, 'ge', 'mmg')).toEqual([]);
    while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.end' }).state;
    while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'endPhase' }).state;
    expect(s.phase).toBe('DFPh');
    expect(s.pieces['L']!.tags['fire']).toBe('first');
    expect(illegal(engine, s, { units: [], sw: ['mmg'], target: 'yL5' }, 'final')).toBeNull();
    // Directing Final Fire in the DFPh bars it again, voluntary destruction included (SK1 4.0).
    s = act(engine, s, { type: 'fire', decl: { units: ['g1'], sw: [], target: 'yL5', directors: ['L'] } }).state;
    expect(s.pieces['L']!.tags['fire']).toBe('final');
    expect(illegal(engine, s, { units: [], sw: ['mmg'], target: 'yL5' }, 'final')).toMatch(/marked Final Fire/);
    expect(() => act(engine, s, { type: 'sw.destroy', sw: 'mmg' })).toThrow(/leader marked Final Fire cannot use a SW/);
  });
});
