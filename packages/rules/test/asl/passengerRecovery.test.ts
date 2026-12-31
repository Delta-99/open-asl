import { describe, expect, it } from 'vitest';
import type { RuleModule } from '@asl/engine';
import type { Engine, GameState, Scalar } from '@asl/engine';
import { BOARD_MF, PAX_RECOVER_TRIED, aslCoreModules, moveState, passengerMfSpent, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, RU_VS_GE, type PieceSpec } from '../fixtures';

/*
 * A Passenger Recovers a SW lying in its vehicle in the MPh (ASLRB D6.31, A4.44), never one beneath it; a SW passes only to
 * Infantry in the Location or to other PRC of the same vehicle (D6.31).
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GE_RU = { ...RU_VS_GE, firstSide: 'ge' };
const PIECES: PieceSpec[] = [
  { id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'uQ5' },
  { id: 'p', def: 'ge.467', side: 'ge', aboard: 'ht' },
  { id: 'lmg', def: 'ge.LMG', side: 'ge', aboard: 'ht' },
  { id: 'mmg', def: 'ge.MMG', side: 'ge', hex: 'uQ5' },
  { id: 'ht2', def: 'ge.spw2511', side: 'ge', hex: 'uQ5' },
  { id: 'p2', def: 'ge.467', side: 'ge', aboard: 'ht2' },
  { id: 'q', def: 'ge.467', side: 'ge', hex: 'uQ5' },
  { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9' },
];
const game = (dice: number[], phase = 'MPh') => makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, startPhase: phase, seed: 'pr', pieces: PIECES, dice });

const pass = (engine: Engine, s: GameState) => {
  let t = s;
  for (let i = 0; i < 6 && engine.currentDecision(t)?.owner === 'ru'; i++) t = act(engine, t, { type: 'defPass' }).state;
  return t;
};
const step = (engine: Engine, s: GameState, a: Record<string, unknown>) => pass(engine, act(engine, s, a as never).state);
const why = (engine: Engine, s: GameState, unit = 'p', sw = 'lmg') => engine.validate(s, { type: 'passenger.recover', unit, sw, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never);

describe('D6.31 Recovery aboard in the MPh', () => {
  it('offers the Passenger the LMG lying in its halftrack, never the MMG beneath; a dr < 6 Recovers it; the tag clears at the MPh end and the halftrack moves next turn', () => {
    const { engine, state: s0 } = game([3]);
    // Before the halftrack is taken up, none: the Passenger's MF are spent in its move (D6.5).
    expect(why(engine, s0)).toMatch(/Take the vehicle up/);
    const state = step(engine, s0, { type: 'vmove.begin', vehicle: 'ht' });
    const offers = engine.legalActions(state, 'ge').filter((a) => a.type === 'passenger.recover');
    expect(offers.map((a) => [a['unit'], a['sw']])).toEqual([['p', 'lmg']]);
    expect(engine.validate(state, { type: 'passenger.recover', unit: 'p', sw: 'mmg', side: 'ge', decisionId: engine.currentDecision(state)!.id } as never)).toMatch(/already in its vehicle/);
    // Another vehicle's Passenger never reaches it.
    expect(engine.validate(state, { type: 'passenger.recover', unit: 'p2', sw: 'lmg', side: 'ge', decisionId: engine.currentDecision(state)!.id } as never)).toMatch(/Finish moving the current stack/);
    let s1 = step(engine, state, { type: 'passenger.recover', unit: 'p', sw: 'lmg' });
    expect(s1.pieces['lmg']!.loc).toEqual({ kind: 'held', by: 'p' });
    expect(s1.pieces['lmg']!.tags[PAX_RECOVER_TRIED]).toBe('p');
    s1 = step(engine, s1, { type: 'vmove.end' });
    const next = playTo(engine, s1, 'ge', 'MPh');
    expect(next.turn).toBe(s1.turn + 1);
    expect(next.pieces['lmg']!.tags[PAX_RECOVER_TRIED]).toBeUndefined();
    expect(engine.legalActions(next, 'ge').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'ht')).toBe(true);
  });

  it('a failed attempt is not offered again that MPh', () => {
    const { engine, state } = game([6]);
    const s1 = step(engine, step(engine, state, { type: 'vmove.begin', vehicle: 'ht' }), { type: 'passenger.recover', unit: 'p', sw: 'lmg' });
    expect(s1.pieces['lmg']!.loc).toEqual({ kind: 'aboard', by: 'ht' });
    expect(engine.legalActions(s1, 'ge').some((a) => a.type === 'passenger.recover')).toBe(false);
  });
});

describe('D6.31 Recovery aboard: Motion, the vehicle\'s move and the four MF (A4.431, A4.44, D6.5)', () => {
  it('a Passenger of a vehicle in Motion Recovers a SW lying in it (A4.431)', () => {
    const pieces = PIECES.map((p) => (p.id === 'ht' ? { ...p, tags: { motion: true } } : p));
    const { engine, state: s0 } = makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, startPhase: 'MPh', seed: 'pr', pieces, dice: [2] });
    const state = step(engine, s0, { type: 'vmove.start', vehicle: 'ht' });
    expect(why(engine, state)).toBeNull();
    const s1 = step(engine, state, { type: 'passenger.recover', unit: 'p', sw: 'lmg' });
    expect(s1.pieces['lmg']!.loc).toEqual({ kind: 'held', by: 'p' });
  });

  it('during its vehicle\'s move a Passenger Recovers while it has a MF left of four: one per quarter of the MP used, the Recovery\'s own counted on unloading', () => {
    // An SPW 251/1: 16 MP, a quarter is 4 MP.
    const { engine, state } = game([2]);
    let s = step(engine, state, { type: 'vmove.begin', vehicle: 'ht' });
    for (let i = 0; i < 12; i++) s = step(engine, s, { type: 'vmove.delay' });
    expect(moveState(engine.env(s))!.spent['ht']).toBe(12);
    expect(passengerMfSpent(engine.env(s), 'p')).toBe(3);
    // Another vehicle's Passenger waits until this move is over.
    expect(engine.legalActions(s, 'ge').filter((a) => a.type === 'passenger.recover').map((a) => a['unit'])).toEqual(['p']);
    s = step(engine, s, { type: 'passenger.recover', unit: 'p', sw: 'lmg' });
    expect(s.pieces['lmg']!.loc).toEqual({ kind: 'held', by: 'p' });
    expect(s.pieces['p']!.tags[BOARD_MF]).toBe(1);
    // The vehicle spent no MP on it, and is still moving.
    expect(moveState(engine.env(s))!.spent['ht']).toBe(12);
    s = step(engine, s, { type: 'vmove.end' });
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.pieces['p']!.tags[BOARD_MF]).toBeUndefined();
    expect(s.pieces['lmg']!.tags[PAX_RECOVER_TRIED]).toBeUndefined();
    // Next Player Turn: the halftrack moves and the Passenger unloads with its SW.
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'ht')).toBe(true);
    s = step(engine, s, { type: 'vmove.begin', vehicle: 'ht' });
    s = step(engine, s, { type: 'pass.unload', vehicle: 'ht', units: ['p'] });
    expect(s.pieces['p']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    expect(s.pieces['lmg']!.loc).toEqual({ kind: 'held', by: 'p' });
  });

  it('no MF left once the vehicle has used more than 3/4 of its MP; none after its move is over', () => {
    const { engine, state } = game([2]);
    let s = step(engine, state, { type: 'vmove.begin', vehicle: 'ht' });
    for (let i = 0; i < 13; i++) s = step(engine, s, { type: 'vmove.delay' });
    expect(passengerMfSpent(engine.env(s), 'p')).toBe(4);
    expect(why(engine, s)).toMatch(/No MF left/);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'passenger.recover')).toBe(false);
    s = step(engine, s, { type: 'vmove.end' });
    expect(why(engine, s)).toMatch(/ended its move/);
  });

  it('a Recovery before the vehicle spends MP counts against the four MF of a Passenger unloading later that MPh (D6.5)', () => {
    const { engine, state } = game([2]);
    let s = step(engine, state, { type: 'vmove.begin', vehicle: 'ht' });
    s = step(engine, s, { type: 'passenger.recover', unit: 'p', sw: 'lmg' });
    for (let i = 0; i < 4; i++) s = step(engine, s, { type: 'vmove.delay' });
    s = step(engine, s, { type: 'pass.unload', vehicle: 'ht', units: ['p'] });
    // One quarter used (1 MF), the unload (1 MF) and the Recovery (1 MF).
    expect(s.pieces['p']!.tags['unloadMf']).toBe(3);
  });

  it('never by a pinned Passenger, nor in a Location with an enemy unit (A4.44)', () => {
    const pinned = PIECES.map((p) => (p.id === 'p' ? { ...p, tags: { pinned: true } } : p));
    const a = makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, startPhase: 'MPh', seed: 'pr', pieces: pinned });
    expect(why(a.engine, step(a.engine, a.state, { type: 'vmove.begin', vehicle: 'ht' }))).toMatch(/unpinned/);
    const melee = [...PIECES, { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uQ5' } as PieceSpec];
    const b = makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, startPhase: 'MPh', seed: 'pr', pieces: melee });
    expect(why(b.engine, b.state)).toMatch(/enemy unit|Take the vehicle up/);
  });
});

describe('D6.31, A8.1: Defensive First Fire on the Recovery MF', () => {
  const bed = (dice: number[], vtags: Record<string, Scalar> = {}) =>
    makeEngine({
      board: 'u',
      scenario: GE_RU,
      modules: ASL,
      startPhase: 'MPh',
      seed: 'pr',
      dice,
      terrain: { uQ5: { terrain: 'open' }, uQ6: { terrain: 'open' } },
      pieces: [
        { id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 0, ...vtags } },
        { id: 'p', def: 'ge.467', side: 'ge', aboard: 'tr' },
        { id: 'lmg', def: 'ge.LMG', side: 'ge', aboard: 'tr' },
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ6' },
      ],
    });

  it('the defender may fire at the truck\'s Location on the Recovery MF; the shot resolves, and next Player Turn the truck moves again', () => {
    // Recovery dr 2; the Russian's First Fire DR 6+6 (no effect).
    const { engine, state } = bed([2, 6, 6]);
    let s = step(engine, state, { type: 'vmove.begin', vehicle: 'tr' });
    const trail = moveState(engine.env(s))!.trail?.length ?? 0;
    s = act(engine, s, { type: 'passenger.recover', unit: 'p', sw: 'lmg' }).state;
    expect(s.pieces['lmg']!.loc).toEqual({ kind: 'held', by: 'p' });
    // A new expenditure: one more trail entry, no MP for the truck.
    expect(moveState(engine.env(s))!.trail!.length).toBe(trail + 1);
    expect(moveState(engine.env(s))!.spent['tr'] ?? 0).toBe(0);
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'defFire' && (a['decl'] as { target: string }).target === 'uQ5')).toBe(true);
    s = act(engine, s, { type: 'defFire', decl: { units: ['r'], sw: [], target: 'uQ5' } } as never).state;
    // Its PRC may answer with a Gun Duel (C2.2401): declined, the Russian's shot resolves.
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'gunDuel', owner: 'ge' });
    const r = act(engine, s, { type: 'gunDuel.decline' } as never);
    expect(r.events.some((e) => e.type === 'dice.rolled')).toBe(true);
    s = pass(engine, r.state);
    expect(engine.currentDecision(s)!.owner).toBe('ge');
    s = step(engine, s, { type: 'vmove.end' });
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.turn).toBe(2);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'tr')).toBe(true);
    expect(s.pieces['r']!.tags['fire']).toBeUndefined();
  });

  it('from a vehicle that cannot be taken up (it Prep Fired), the MF are spent where it stands and still draw First Fire', () => {
    const { engine, state } = bed([2], { fire: 'prep' });
    expect(why(engine, state)).toBeNull();
    const s = act(engine, state, { type: 'passenger.recover', unit: 'p', sw: 'lmg' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    const done = pass(engine, s);
    expect(engine.currentDecision(done)!.owner).toBe('ge');
    expect(moveState(engine.env(done))).toBeUndefined();
  });
});

describe('D6.31 Transfer', () => {
  it('a Passenger may pass its SW to Infantry in the Location or a PRC of its vehicle, never to another vehicle\'s PRC', () => {
    const pieces: PieceSpec[] = [...PIECES.filter((p) => p.id !== 'lmg'), { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'p' }, { id: 'p3', def: 'ge.247', side: 'ge', aboard: 'ht' }];
    const { engine, state } = makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, startPhase: 'RPh', seed: 'pr', pieces });
    const why = (to: string) => engine.validate(state, { type: 'rally.transfer', sw: 'lmg', to, side: 'ge', decisionId: engine.currentDecision(state)!.id } as never);
    expect(why('p2')).toMatch(/same vehicle/);
    expect(why('p3')).toBeNull();
    expect(why('q')).toBeNull();
  });
});
