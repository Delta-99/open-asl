import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type CounterDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { recallDistances } from '../../src/sk3/recall';
import { moveState } from '../../src/sk1/movement';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Recall in full ASL (ASLRB D5.341; Q&A D5.341, D3.7 & D5.341). Board y: the Russians entered by the S edge (hexrow 10).
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const RU_CREW = { id: 'ru.128c', nationality: 'ru', kind: 'crew', quality: 'E', fp: 1, range: 2, morale: 7, brokenMorale: 7, selfRally: true, assaultFire: false, elrExempt: true } as CounterDef;
const ENTERED_SOUTH = { ...RU_VS_GE, forces: [{ id: 'ru', group: 'Russians', side: 'ru', units: [], setup: { kind: 'enter', turn: 1, edge: 'S' } }] };
const t34 = (hex: string, tags: Record<string, unknown> = {}): PieceSpec => ({ id: 't34', def: 'ru.T34M43', side: 'ru', hex, tags: { vca: 3, ca: 3, recall: true, maDisabled: true, ...tags } });
const game = (pieces: PieceSpec[], asl = true, startPhase = 'PFPh') => makeEngine({ pieces, scenario: ENTERED_SOUTH as never, modules: asl ? ASL : SK, counters: { [RU_CREW.id]: RU_CREW }, startPhase });
type Step = Omit<Action, 'decisionId' | 'side'>;
const play = (engine: Engine, state: GameState, ...actions: Step[]) => actions.reduce((s, a) => act(engine, s, a).state, state);
const why = (engine: Engine, s: GameState, a: Step) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as Action);
function advanceTo(engine: Engine, s0: GameState, phase: string, attacker: string, turn = s0.turn + 1): GameState {
  let s = s0;
  for (let i = 0; i < 800 && !(s.turn === turn && s.phase === phase && s.attacker === attacker && engine.currentDecision(s)?.kind === 'phase'); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end' || x.type === 'vmove.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal[0]!;
    s = act(engine, s, a).state;
  }
  return s;
}
const crewOf = (s: GameState) => Object.values(s.pieces).find((p) => p.defId === 'ru.128c' && p.loc.kind === 'hex');

describe('ASLRB D5.341: the shortest route in full ASL', () => {
  it('runs through hexes holding enemy units (Q&A D5.341); the Starter Kit\'s goes round those it knows of', () => {
    const pieces = [t34('yM5'), { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM7' }];
    const sk = game(pieces, false);
    const asl = game(pieces);
    expect(recallDistances(sk.engine.env(sk.state), sk.state.pieces['t34']!).has('yM7')).toBe(false);
    expect(recallDistances(asl.engine.env(asl.state), asl.state.pieces['t34']!).has('yM7')).toBe(true);
  });

  it('prices road steps at the CE road rate when the crew may go CE: as the Starter Kit prices a CE AFV', () => {
    const sk = game([t34('yM5', { ce: true })], false);
    const asl = game([t34('yM5')]);
    const ceSk = recallDistances(sk.engine.env(sk.state), sk.state.pieces['t34']!);
    const bu = recallDistances(asl.engine.env(asl.state), asl.state.pieces['t34']!);
    expect([...bu.entries()].sort()).toEqual([...ceSk.entries()].sort());
  });
});

describe('ASLRB D5.341 with D5.33: going CE for the road rate only when the crew may and the MP allow it', () => {
  // A road down hexrow M to the friendly S edge: CE it costs ½ MP a hex, Buttoned Up 1 (ASLRB D2.4).
  const ROAD = ['yM5', 'yM6', 'yM7', 'yM8', 'yM9', 'yM10'];
  const roadGame = (tags: Record<string, unknown> = {}) =>
    makeEngine({
      pieces: [t34('yM5', tags)],
      scenario: ENTERED_SOUTH as never,
      modules: ASL,
      counters: { [RU_CREW.id]: RU_CREW },
      startPhase: 'MPh',
      terrain: Object.fromEntries(ROAD.map((h) => [h, { terrain: 'open', features: ['road'] }])) as never,
      roadHexsides: ROAD.slice(1).map((h, i): [string, string] => [ROAD[i]!, h]),
    });
  const has = (engine: Engine, s: GameState, type: string) => engine.legalActions(s, 'ru').some((a) => a.type === type);
  /** Turns the hull back and forth until no turn is left in its MP. */
  const turnOut = (engine: Engine, s0: GameState) => {
    let s = s0;
    for (let i = 0; i < 40; i++) {
      const turn = engine.legalActions(s, 'ru').find((a) => a.type === 'vmove.turn');
      if (!turn) break;
      s = act(engine, s, turn).state;
    }
    return s;
  };

  it('after Bounding First Fire (no CE change in that MPh, D5.33) the route is priced Buttoned Up: it takes the road BU, and may end its move once its MP are spent', () => {
    const { engine, state } = roadGame({ bff: true });
    let s = play(engine, state, { type: 'vmove.begin', vehicle: 't34' }, { type: 'vmove.start', vehicle: 't34' });
    expect(has(engine, s, 'vmove.ce')).toBe(false);
    expect(engine.legalActions(s, 'ru').filter((a) => a.type === 'move.step').map((a) => a['to'])).toEqual(['yM6']);
    s = turnOut(engine, s);
    expect(why(engine, s, { type: 'vmove.end' })).toBeNull();
    s = play(engine, s, { type: 'vmove.end' });
    expect(moveState(engine.env(s))).toBeFalsy();
    // The next Russian Player Turn: the mark is gone, and going CE for the road is open to it again.
    s = advanceTo(engine, s, 'MPh', 'ru');
    expect(s.pieces['t34']!.tags['bff']).toBeUndefined();
    expect(has(engine, s, 'vmove.ce')).toBe(true);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.start' && a['vehicle'] === 't34')).toBe(true);
  });

  it('it is told to go CE for the road while the step fits in its MP, not once it no longer does', () => {
    const { engine, state } = roadGame();
    let s = play(engine, state, { type: 'vmove.begin', vehicle: 't34' }, { type: 'vmove.start', vehicle: 't34' });
    expect(why(engine, s, { type: 'vmove.end' })).toMatch(/become CE first/);
    s = turnOut(engine, s);
    expect(why(engine, s, { type: 'vmove.end' })).toBeNull();
    expect(has(engine, s, 'vmove.end')).toBe(true);
  });
});

describe('ASLRB D5.341: "A bogged/immobilized Recalled AFV must be Abandoned instead"', () => {
  it('a bogged Recalled T-34 is Abandoned at once (here as its PFPh ends): its crew stays on the map, may not re-crew it next turn, and moves on foot', () => {
    const { engine, state } = game([t34('yM5', { bog: true })]);
    let s = play(engine, state, { type: 'endPhase' });
    expect(s.pieces['t34']!.tags['abandoned']).toBe(true);
    const crew = crewOf(s)!;
    expect(crew.loc).toMatchObject({ kind: 'hex', hex: 'yM5' });
    expect(crew.tags['noRecrew']).toBe('t34');
    s = advanceTo(engine, s, 'MPh', 'ru', 2);
    expect(why(engine, s, { type: 'move.reenter', crew: crew.id, vehicle: 't34' } as Step)).toMatch(/may not re-crew it \(ASLRB D5\.341\)/);
    expect(engine.legalActions(s, 'ru').some((a) => JSON.stringify(a).includes(crew.id) && a.type.startsWith('move.'))).toBe(true);
  });

  it('an Immobilized one, and one Recalled while Immobilized, likewise; the Starter Kit\'s still tries to free itself', () => {
    const { engine, state } = game([t34('yM5', { immob: true })]);
    const s = play(engine, state, { type: 'endPhase' });
    expect(s.pieces['t34']!.tags['abandoned']).toBe(true);
    const sk = game([t34('yM5', { bog: true })], false);
    const t = play(sk.engine, sk.state, { type: 'endPhase' });
    expect(t.pieces['t34']!.tags['abandoned']).toBeUndefined();
  });

  it('Q&A D3.7 & D5.341: with no way off the board it goes as far as it can, then is Abandoned as its MPh ends', () => {
    // Every hex round it is impassable to the T-34 (a building, CE): it cannot set out.
    const walled = makeEngine({
      pieces: [t34('yM5', { ce: true })],
      scenario: ENTERED_SOUTH as never,
      modules: ASL,
      counters: { [RU_CREW.id]: RU_CREW },
      startPhase: 'MPh',
      terrain: Object.fromEntries(['yL5', 'yL6', 'yM4', 'yM6', 'yN5', 'yN6', 'yL4', 'yN4'].map((h) => [h, { terrain: 'building-stone', buildingId: h }])) as never,
    });
    expect(recallDistances(walled.engine.env(walled.state), walled.state.pieces['t34']!).has('yM5')).toBe(false);
    const s = advanceTo(walled.engine, walled.state, 'DFPh', 'ru', 1);
    expect(s.pieces['t34']!.tags['abandoned']).toBe(true);
    expect(crewOf(s)!.tags['noRecrew']).toBe('t34');
  });
});
