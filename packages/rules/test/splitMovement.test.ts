import { describe, expect, it } from 'vitest';
import { sameView, type Engine, type GameState } from '@asl/engine';
import { moveState, redactState, statics } from '../src';
import { act, makeEngine, RU_VS_GE } from './fixtures';

const pass = (engine: Engine, state: GameState) => {
  while (engine.currentDecision(state)?.kind === 'firstFire') state = act(engine, state, { type: 'defPass' }).state;
  return state;
};
const setup = (dice: number[] = []) => makeEngine({ board: 'z', terrain: {}, scenario: RU_VS_GE, startPhase: 'MPh', dice, pieces: [
  { id: 'a', def: 'ru.447', side: 'ru', hex: 'zI4' },
  { id: 'b', def: 'ru.447', side: 'ru', hex: 'zI4' },
  { id: 'l', def: 'ru.L81', side: 'ru', hex: 'zI4' },
  { id: 'other', def: 'ru.447', side: 'ru', hex: 'zH4' },
  { id: 'g', def: 'ge.467', side: 'ge', hex: 'zM5' },
] });

describe('a stack finishes moving separately (SK1 3.3, ASLRB A4.2; #366–368)', () => {
  it('lets the waiting offboard squad enter after the first squad (#366)', () => {
    const { engine, state } = setup();
    const map = statics(engine.env(state)).map;
    const off = map.offboard('N')[5]!.id;
    const to = map.offboardNeighbors(off).onboard[0]!;
    let s: GameState = { ...state, pieces: { ...state.pieces } };
    for (const id of ['a', 'b']) s.pieces[id] = { ...s.pieces[id]!, loc: { kind: 'offboard', edge: 'N', hex: off }, tags: { entryTurn: 1, entryEdge: 'N' } };
    s = act(engine, s, { type: 'move.start', units: ['a', 'b'] }).state;
    s = act(engine, s, { type: 'move.split', units: ['b'] }).state;
    s = pass(engine, act(engine, s, { type: 'move.step', to }).state);
    s = pass(engine, act(engine, s, { type: 'move.end' }).state);
    expect(moveState(engine.env(s))).toMatchObject({ units: ['b'], off, hex: null, spent: { b: 0 } });
    s = pass(engine, act(engine, s, { type: 'move.step', to }).state);
    expect(s.pieces.b!.loc).toMatchObject({ kind: 'hex', hex: to });
  });

  it('preserves spent MF and loses the leader bonus on both sides of a split; an outsider cannot interrupt', () => {
    const { engine, state } = setup();
    let s = act(engine, state, { type: 'move.start', units: ['a', 'b', 'l'] }).state;
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'zJ4' }).state);
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'zK4', units: ['a', 'l'] }).state);
    expect(s.pieces.b!.tags.moved).toBeUndefined();
    expect(() => act(engine, s, { type: 'move.start', units: ['other'] })).toThrow(/Finish moving/);
    expect(redactState(engine, s, 'ge').ext['sk1.move.waiting']).toBeUndefined();
    expect(redactState(engine, s, 'ru').ext['sk1.move.waiting']).toBeDefined();
    s = pass(engine, act(engine, s, { type: 'move.end' }).state);
    expect(moveState(engine.env(s))).toMatchObject({ units: ['b'], hex: 'zJ4', spent: { b: 1 }, allowance: { b: 4 }, mfHere: 0 });
    expect(() => act(engine, s, { type: 'move.cancel' })).toThrow();
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'zJ5' }).state);
    expect(moveState(engine.env(s))!.spent.b).toBe(2);
    s = pass(engine, act(engine, s, { type: 'move.end' }).state);
    expect(moveState(engine.env(s))).toBeFalsy();
    expect(s.pieces.b!.tags.moved).toBe(true);
    expect(() => act(engine, s, { type: 'move.start', units: ['other'] })).not.toThrow();
  });

  it('retains the leader bonus for a waiting squad and leader, and handles another split in that subgroup', () => {
    const { engine, state } = setup();
    let s = act(engine, state, { type: 'move.start', units: ['a', 'b', 'l'], doubleTime: true }).state;
    s = act(engine, s, { type: 'move.split', units: ['b', 'l'] }).state;
    expect(moveState(engine.env(s))).toMatchObject({ units: ['a'], allowance: { a: 6 } });
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'zJ4' }).state);
    s = pass(engine, act(engine, s, { type: 'move.end' }).state);
    expect(moveState(engine.env(s))).toMatchObject({ units: ['b', 'l'], spent: { b: 0, l: 0 }, allowance: { b: 8, l: 8 }, doubleTime: true });
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'zJ4', units: ['b'] }).state);
    expect(moveState(engine.env(s))).toMatchObject({ units: ['b'], spent: { b: 1 }, allowance: { b: 6 } });
    s = pass(engine, act(engine, s, { type: 'move.end' }).state);
    expect(moveState(engine.env(s))).toMatchObject({ units: ['l'], spent: { l: 0 }, allowance: { l: 8 } });
  });

  it('distinguishes ending movement from waiting, and rejects splitting the whole stack', () => {
    const { engine, state } = setup();
    let s = act(engine, state, { type: 'move.start', units: ['a', 'b'] }).state;
    expect(() => act(engine, s, { type: 'move.split', units: ['a', 'b'] })).toThrow(/fewer/);
    s = act(engine, s, { type: 'move.stopUnits', units: ['b'] }).state;
    s = act(engine, s, { type: 'move.end' }).state;
    expect(moveState(engine.env(s))).toBeFalsy();
    expect(s.pieces.b!.tags.moved).toBe(true);
  });

  it('clears waiting subgroups if the player ends the whole phase', () => {
    const { engine, state } = setup();
    let s = act(engine, state, { type: 'move.start', units: ['a', 'b'] }).state;
    s = act(engine, s, { type: 'move.split', units: ['b'] }).state;
    s = act(engine, s, { type: 'endPhase' }).state;
    expect(s.phase).not.toBe('MPh');
    expect(s.ext['sk1.move.waiting']).toBeUndefined();
    expect(moveState(engine.env(s))).toBeFalsy();
    expect(s.pieces.b!.tags.moved).toBe(true);
  });

  it('resumes the leader when separating him leaves the other subgroup without enough MF', () => {
    const { engine, state } = setup();
    let s = act(engine, state, { type: 'move.start', units: ['a', 'l'] }).state;
    for (const to of ['zJ4', 'zK4', 'zL4', 'zL5', 'zM6']) s = pass(engine, act(engine, s, { type: 'move.step', to }).state);
    s = pass(engine, act(engine, s, { type: 'move.split', units: ['l'] }).state);
    expect(s.pieces.a!.tags.moved).toBe(true);
    expect(moveState(engine.env(s))).toMatchObject({ units: ['l'], allowance: { l: 6 }, spent: { l: 5 } });
  });

  it('persists waiting movement through a saved state and redacts its events for the opponent', () => {
    const { engine, state } = setup();
    let s = act(engine, state, { type: 'move.start', units: ['a', 'b'] }).state;
    const split = act(engine, s, { type: 'move.split', units: ['b'] });
    for (const viewer of ['ru', 'ge', null]) {
      const view = (state: GameState) => redactState(engine, state, viewer);
      const events = engine.redactTransition(viewer, view, s, split.events);
      expect(sameView(engine.applyEvents(view(s), events), view(split.state))).toBe(true);
    }
    s = JSON.parse(JSON.stringify(split.state));
    s = act(engine, s, { type: 'move.end' }).state;
    expect(moveState(engine.env(s))).toMatchObject({ units: ['b'], spent: { b: 0 } });
  });

  it('resumes a subgroup after the active subgroup is pinned by First Fire', () => {
    const { engine, state } = setup([3, 5, 4, 4]); // Fixture IFT: 4 FP, -2 FFNAM/FFMO gives a PTC; the squad fails.
    let s = act(engine, state, { type: 'move.start', units: ['a', 'b'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zJ4', units: ['a'] }).state;
    s = pass(engine, act(engine, s, { type: 'defFire', decl: { units: ['g'], sw: [], target: 'zJ4' } }).state);
    expect(s.pieces.a!.tags.pinned).toBe(true);
    expect(moveState(engine.env(s))).toMatchObject({ units: ['b'], hex: 'zI4', spent: { b: 0 } });
  });

  it('gives each subgroup its own First Fire expenditure when they take the same path', () => {
    const { engine, state } = setup([6, 5, 6, 5]);
    let s = act(engine, state, { type: 'move.start', units: ['a', 'b'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zJ4', units: ['a'] }).state;
    const firstStack = moveState(engine.env(s))!.stack;
    s = pass(engine, act(engine, s, { type: 'defFire', decl: { units: ['g'], sw: [], target: 'zJ4' } }).state);
    s = pass(engine, act(engine, s, { type: 'move.end' }).state);
    expect(moveState(engine.env(s))!.stack).not.toBe(firstStack);
    s = act(engine, s, { type: 'move.step', to: 'zJ4' }).state;
    expect(moveState(engine.env(s))).toMatchObject({ units: ['b'], mfHere: 1, firedHere: {} });
    const shot = act(engine, s, { type: 'defFire', decl: { units: ['g'], sw: [], target: 'zJ4' } });
    expect(shot.events.find(e => e.type === 'sk1.fire.attack')?.payload).toMatchObject({ attack: { mode: 'subsequentFirst' } });
  });
});
