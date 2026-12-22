import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from './fixtures';

/*
 * ASLRB A2.5: "All forces scheduled to arrive on a certain turn must enter the mapboard on that turn", by the APh at the
 * latest; a unit that has not is eliminated (SK1 3.3). A card that says "enter on/after Turn 1" lets the force wait
 * offboard and enter on a later turn instead.
 */

type MapApi = { offboard(e: string): { id: string }[]; offboardNeighbors(h: string): { onboard: string[] } };
const mapOf = (engine: ReturnType<typeof makeEngine>['engine'], state: GameState) => (engine.env(state) as unknown as { statics: { map: MapApi } }).statics.map;

const build = () => {
  const forces = [
    { side: 'ru', units: [], setup: { kind: 'enter' as const, turn: 1, orLater: true as const, edge: 'N', description: 'enter on/after Turn 1 along the north edge' } },
    { side: 'ru', units: [], setup: { kind: 'enter' as const, turn: 1, edge: 'N', description: 'enter on Turn 1 along the north edge' } },
  ];
  const squads: PieceSpec[] = [
    { id: 'later', def: 'ru.447', side: 'ru', tags: { force: 0, entryTurn: 1, entryEdge: 'N' } },
    { id: 'due', def: 'ru.447', side: 'ru', tags: { force: 1, entryTurn: 1, entryEdge: 'N' } },
  ];
  const { engine, state } = makeEngine({ pieces: squads, scenario: { ...RU_VS_GE, forces }, startPhase: 'APh' });
  const off = mapOf(engine, state).offboard('N')[3]!.id;
  const pieces = Object.fromEntries(Object.entries(state.pieces).map(([id, p]) => [id, id === 'later' || id === 'due' ? { ...p, loc: { kind: 'offboard' as const, edge: 'N', hex: off } } : p]));
  return { engine, state: { ...state, pieces } as GameState, off };
};

describe('entering "on/after" a turn (ASLRB A2.5)', () => {
  it('keeps an on/after unit offboard at the end of the APh, due the next Player Turn, and eliminates the one due that turn', () => {
    const { engine, state } = build();
    expect(state.turn).toBe(1);
    const s = act(engine, state, { type: 'endPhase' }).state;
    expect(s.pieces['due']!.loc.kind).toBe('eliminated');
    expect(s.pieces['later']!.loc.kind).toBe('offboard');
    expect(s.pieces['later']!.tags['entryTurn']).toBe(2);
  });

  it('enters on the next Player Turn of its side', () => {
    const { engine, state, off } = build();
    let s = act(engine, state, { type: 'endPhase' }).state;
    for (let n = 0; n < 60 && !(s.turn === 2 && s.attacker === 'ru' && s.phase === 'MPh'); n++) s = act(engine, s, { type: 'endPhase' }).state;
    expect([s.turn, s.attacker, s.phase]).toEqual([2, 'ru', 'MPh']);
    expect(s.pieces['later']!.loc.kind).toBe('offboard');
    s = act(engine, s, { type: 'move.start', units: ['later'] }).state;
    const into = mapOf(engine, s).offboardNeighbors(off).onboard[0]!;
    s = act(engine, s, { type: 'move.step', to: into }).state;
    expect(s.pieces['later']!.loc).toEqual({ kind: 'hex', hex: into });
  });
});
