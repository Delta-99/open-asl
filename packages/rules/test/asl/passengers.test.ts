import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, czAt, locOf, moveState, passengersOf, piecesModule, redactState, unloadSpent, turnModule, type CounterDef, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, COUNTERS as BASE, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Passengers (ASLRB D6.1, D6.4, D6.5): boarding a stopped vehicle for one MF, the vehicle's MP after loading, unloading for
 * a quarter of its MP and the MF an unloaded unit has left.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
// An Opel 6700 as imported (21 PP, T7, 28 MP truck).
const COUNTERS: Record<string, CounterDef> = {
  'ge.opel': { id: 'ge.opel', nationality: 'ge', name: 'Opel 6700', kind: 'vehicle', tracked: false, movementType: 'truck', mp: 28, groundPressure: 'normal', unarmored: true, af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'normal', mg: {}, ceDrm: 0, crewMorale: 7, cvp: 0, pp: 21, tow: 7 } as CounterDef,
};

const play = (engine: Engine, state: GameState, ...actions: (Omit<Action, 'decisionId' | 'side'> & { side?: string })[]) => {
  let s = state;
  for (const a of actions) s = act(engine, s, a).state;
  return s;
};
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
const pass = (engine: Engine, s: GameState) => {
  let t = s;
  for (let i = 0; i < 6 && engine.currentDecision(t)?.owner === 'ru'; i++) t = play(engine, t, { type: 'defPass' });
  return t;
};

const setup = (extra: PieceSpec[] = []) =>
  makeEngine({
    board: 'u',
    scenario: GE_RU,
    modules: ASL,
    counters: COUNTERS,
    startPhase: 'MPh',
    seed: 'pass',
    pieces: [
      { id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 0 } },
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uQ5' },
      { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uQ5' },
      { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g2' },
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9' },
      ...extra,
    ],
  });

describe('D6.4: boarding', () => {
  it('a squad boards a stopped truck for one MF; the truck keeps a quarter of its MP for each MF left', () => {
    const { engine, state } = setup();
    let s = play(engine, state, { type: 'move.start', units: ['g1'] });
    expect(engine.legalActions(s, 'ge')).toContainEqual(expect.objectContaining({ type: 'move.board', vehicle: 'tr' }));
    s = pass(engine, play(engine, s, { type: 'move.board', vehicle: 'tr' }));
    if (moveState(engine.env(s))) s = play(engine, s, { type: 'move.end' });
    s = pass(engine, s);
    expect(s.pieces['g1']!.loc).toEqual({ kind: 'aboard', by: 'tr' });
    expect(locOf(s, s.pieces['g1']!)).toBe(locOf(s, s.pieces['tr']!));
    // 4 MF, 1 spent boarding: 3 left, 28 × 3/4 = 21 MP.
    expect(s.pieces['tr']!.tags['boardMp']).toBe(21);
  });

  it('two squads with a LMG need 21 PP: both fit a 21 PP truck; a third unit is refused for room', () => {
    const { engine, state } = setup([{ id: 'h', def: 'ge.247', side: 'ge', hex: 'uQ5' }]);
    let s = play(engine, state, { type: 'move.start', units: ['g1', 'g2'] });
    expect(check(engine, s, { type: 'move.board', vehicle: 'tr' })).toBeNull();
    s = pass(engine, play(engine, s, { type: 'move.board', vehicle: 'tr' }));
    if (moveState(engine.env(s))) s = pass(engine, play(engine, s, { type: 'move.end' }));
    expect(passengersOf(engine.env(s), 'tr').map((p) => p.id)).toEqual(['g1', 'g2']);
    s = play(engine, s, { type: 'move.start', units: ['h'] });
    expect(check(engine, s, { type: 'move.board', vehicle: 'tr' })).toMatch(/room/);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.board')).toBe(false);
  });

  it('a truck that has moved this MPh takes no one aboard', () => {
    const { engine, state } = setup();
    let s = pass(engine, play(engine, state, { type: 'vmove.begin', vehicle: 'tr' }));
    s = pass(engine, play(engine, s, { type: 'vmove.delay' }));
    s = pass(engine, play(engine, s, { type: 'vmove.end' }));
    s = play(engine, s, { type: 'move.start', units: ['g1'] });
    expect(check(engine, s, { type: 'move.board', vehicle: 'tr' })).toMatch(/already moved/);
  });
});

describe('D6.5: unloading', () => {
  const loaded = () => {
    const { engine, state } = setup();
    const s = play(engine, state);
    // Start the game with g1 aboard (as a setup would place it).
    const start = { ...s, pieces: { ...s.pieces, g1: { ...s.pieces['g1']!, loc: { kind: 'aboard' as const, by: 'tr' } } } };
    return { engine, s: start };
  };

  it('the truck stops, unloads for 7 MP (28/4), and the squad is beneath it with 1 + 0 MF spent', () => {
    const { engine, s: s0 } = loaded();
    let s = pass(engine, play(engine, s0, { type: 'vmove.begin', vehicle: 'tr' }));
    expect(engine.legalActions(s, 'ge')).toContainEqual(expect.objectContaining({ type: 'pass.unload', vehicle: 'tr', units: ['g1'] }));
    s = play(engine, s, { type: 'pass.unload', vehicle: 'tr', units: ['g1'] });
    expect(s.pieces['g1']!.loc).toEqual({ kind: 'hex', hex: 'uQ5' });
    expect(s.pieces['g1']!.tags['unloadMf']).toBe(1);
    expect(moveState(engine.env(s))!.spent['tr']).toBe(7);
  });

  it('no one unloads from a Stunned vehicle in the Player Turn of the Stun; on its +1 side they may (D5.34; Q&A to D5.34)', () => {
    const { engine, s: s0 } = loaded();
    const tr = (s0.pieces as GameState['pieces'])['tr']!;
    const stun = (side: string): GameState => ({ ...s0, pieces: { ...s0.pieces, tr: { ...tr, tags: { ...tr.tags, stun: side } } } });
    expect(check(engine, stun('fresh'), { type: 'pass.unload', vehicle: 'tr', units: ['g1'] })).toMatch(/Stunned/);
    expect(engine.legalActions(stun('fresh'), 'ge').some((a) => a.type === 'pass.unload')).toBe(false);
    expect(check(engine, stun('plus1'), { type: 'pass.unload', vehicle: 'tr', units: ['g1'] }) ?? '').not.toMatch(/Stunned/);
  });

  it('"Unloading pinned Passengers may not leave the Dismount Location during that MPh"', () => {
    const { engine, s: s0 } = loaded();
    const s1 = { ...s0, pieces: { ...s0.pieces, g1: { ...s0.pieces['g1']!, tags: { ...s0.pieces['g1']!.tags, pinned: true } } } };
    let s = pass(engine, play(engine, s1, { type: 'vmove.begin', vehicle: 'tr' }));
    s = pass(engine, play(engine, s, { type: 'pass.unload', vehicle: 'tr', units: ['g1'] }));
    expect(s.pieces['g1']!.loc).toEqual({ kind: 'hex', hex: 'uQ5' });
    s = pass(engine, play(engine, s, { type: 'vmove.end' }));
    expect(check(engine, s, { type: 'move.start', units: ['g1'] })).not.toBeNull();
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.start' && (a['units'] as string[] | undefined)?.includes('g1'))).toBe(false);
  });

  it('unloading into an enemy-occupied Location places a CC counter: not held in Melee; it is gone by the next Player Turn', () => {
    const { engine, state } = setup([{ id: 'r2', def: 'ru.447', side: 'ru', hex: 'uQ5' }]);
    const s0 = { ...state, pieces: { ...state.pieces, g1: { ...state.pieces['g1']!, loc: { kind: 'aboard' as const, by: 'tr' } } } };
    let s = pass(engine, play(engine, s0, { type: 'vmove.begin', vehicle: 'tr' }));
    expect(s.hexMarkers['uQ5']?.['cc']).toBeUndefined();
    s = pass(engine, play(engine, s, { type: 'pass.unload', vehicle: 'tr', units: ['g1'] }));
    expect(s.hexMarkers['uQ5']?.['cc']).toBe(true);
    expect(s.hexMarkers['uQ5']?.['melee']).toBeUndefined();
    s = advanceTo(engine, pass(engine, play(engine, s, { type: 'vmove.end' })), 'RPh', 'ru', 1);
    expect(s.hexMarkers['uQ5']?.['cc']).toBeUndefined();
  });

  it('after 6 MP of a 21 MP truck the Passengers have spent 2 + 1 MF (Q&A to D6.5)', () => {
    expect(unloadSpent({ mp: 21 } as never, 6)).toBe(3);
    expect(unloadSpent({ mp: 28 } as never, 0)).toBe(1);
    expect(unloadSpent({ mp: 28 } as never, 7)).toBe(2);
    expect(unloadSpent({ mp: 28 } as never, 8)).toBe(3);
  });

  it('no unloading after the vehicle spent more than 3/4 of its MP', () => {
    const { engine, s: s0 } = loaded();
    let s = pass(engine, play(engine, s0, { type: 'vmove.begin', vehicle: 'tr' }));
    for (let i = 0; i < 22; i++) s = pass(engine, play(engine, s, { type: 'vmove.delay' }));
    expect(check(engine, s, { type: 'pass.unload', vehicle: 'tr', units: ['g1'] })).toMatch(/3\/4/);
  });

  it('an unloaded squad moves on with what is left of four MF; the next Player Turn it moves normally', () => {
    const { engine, s: s0 } = loaded();
    let s = pass(engine, play(engine, s0, { type: 'vmove.begin', vehicle: 'tr' }));
    s = pass(engine, play(engine, s, { type: 'pass.unload', vehicle: 'tr', units: ['g1'] }));
    s = pass(engine, play(engine, s, { type: 'vmove.end' }));
    s = play(engine, s, { type: 'move.start', units: ['g1'] });
    const ms = moveState(engine.env(s))!;
    expect(ms.allowance['g1']! - (ms.spent['g1'] ?? 0)).toBe(3);
    expect(s.pieces['g1']!.tags['unloadMf']).toBeUndefined();
  });

  it('a squad that boarded this MPh counts its boarding MF against its four when it unloads in the same MPh', () => {
    const { engine, state } = setup();
    let s = play(engine, state, { type: 'move.start', units: ['g1'] });
    s = pass(engine, play(engine, s, { type: 'move.board', vehicle: 'tr' }));
    if (moveState(engine.env(s))) s = play(engine, s, { type: 'move.end' });
    s = pass(engine, s);
    expect(s.pieces['g1']!.tags['boardMf']).toBe(1);
    s = pass(engine, play(engine, s, { type: 'vmove.begin', vehicle: 'tr' }));
    s = pass(engine, play(engine, s, { type: 'pass.unload', vehicle: 'tr', units: ['g1'] }));
    // 1 MF boarding + 1 MF unloading + 0 for the truck's MP before it.
    expect(s.pieces['g1']!.tags['unloadMf']).toBe(2);
    s = pass(engine, play(engine, s, { type: 'vmove.end' }));
    s = play(engine, s, { type: 'move.start', units: ['g1'] });
    const ms = moveState(engine.env(s))!;
    expect(ms.allowance['g1']! - (ms.spent['g1'] ?? 0)).toBe(2);
    // Both records come off as the MPh ends.
    s = pass(engine, play(engine, s, { type: 'move.end' }));
    s = advanceTo(engine, s, 'DFPh', 'ge', 1);
    expect(s.pieces['g1']!.tags['boardMf']).toBeUndefined();
    expect(s.pieces['tr']!.tags['boardMp']).toBeUndefined();
  });

  it('an unloaded squad moving on may not Minimum Move (A4.134: "loading/unloading may never Minimum Move")', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: GE_RU,
      modules: ASL,
      counters: COUNTERS,
      startPhase: 'MPh',
      seed: 'pass',
      terrain: { uQ5: { terrain: 'open' }, uQ4: { terrain: 'woods' }, uQ6: { terrain: 'open' } },
      pieces: [
        { id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 0 } },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uQ5' },
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9' },
      ],
    });
    let s: GameState = { ...state, pieces: { ...state.pieces, g1: { ...state.pieces['g1']!, loc: { kind: 'aboard', by: 'tr' } } } };
    s = pass(engine, play(engine, s, { type: 'vmove.begin', vehicle: 'tr' }));
    // 8 MP before unloading: 1 + ceil(8/7) = 3 MF spent, one left.
    for (let i = 0; i < 8; i++) s = pass(engine, play(engine, s, { type: 'vmove.delay' }));
    s = pass(engine, play(engine, s, { type: 'pass.unload', vehicle: 'tr', units: ['g1'] }));
    expect(s.pieces['g1']!.tags['unloadMf']).toBe(3);
    s = pass(engine, play(engine, s, { type: 'vmove.end' }));
    s = play(engine, s, { type: 'move.start', units: ['g1'] });
    expect(engine.legalActions(s, 'ge')).not.toContainEqual(expect.objectContaining({ type: 'move.step', to: 'uQ4' }));
    expect(check(engine, s, { type: 'move.step', to: 'uQ4' })).toMatch(/lacks the MF/);
    expect(check(engine, s, { type: 'move.step', to: 'uQ6' })).toBeNull();
  });

  it('another unit starting to move ends the unloaded squad\'s chance to move on', () => {
    const { engine, s: s0 } = loaded();
    let s = pass(engine, play(engine, s0, { type: 'vmove.begin', vehicle: 'tr' }));
    s = pass(engine, play(engine, s, { type: 'pass.unload', vehicle: 'tr', units: ['g1'] }));
    s = pass(engine, play(engine, s, { type: 'vmove.end' }));
    s = play(engine, s, { type: 'move.start', units: ['g2'] });
    expect(s.pieces['g1']!.tags['unloadMf']).toBeUndefined();
    expect(s.pieces['g1']!.tags['moved']).toBe(true);
  });
});

/** Play on to `phase` of `attacker`'s Player Turn `turn`, passing every decision (move ends, no fire). */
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

describe('A12.2: a Passenger shares its vehicle\'s concealment', () => {
  const bed = (truckConcealed: boolean, squadConcealed = true) =>
    makeEngine({
      board: 'u',
      scenario: GE_RU,
      modules: [...ASL, ...aslConcealmentModules],
      counters: { ...COUNTERS, [CZ_DEF_ID]: CZ_DEF },
      startPhase: 'MPh',
      seed: 'pass',
      pieces: [
        { id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 0, ...(truckConcealed ? { concealed: true } : {}) } },
        ...(truckConcealed ? [{ id: 'qt', def: CZ_DEF_ID, side: 'ge', hex: 'uQ5' }] : []),
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uQ5', tags: squadConcealed ? { concealed: true } : {} },
        ...(squadConcealed ? [{ id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'uQ5' }] : []),
        // A broken enemy strips no "?" (A12.14).
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9', tags: { broken: true } },
      ],
    });
  const board = (engine: Engine, state: GameState) => {
    let s = play(engine, state, { type: 'move.start', units: state.pieces['q1'] ? ['g1', 'q1'] : ['g1'] });
    s = pass(engine, play(engine, s, { type: 'move.board', vehicle: 'tr' }));
    if (moveState(engine.env(s))) s = play(engine, s, { type: 'move.end' });
    return pass(engine, s);
  };

  it('boarding an unconcealed truck, the squad loses its "?", which goes with nothing beneath; no "?" is ever aboard', () => {
    const { engine, state } = bed(false);
    const s = board(engine, state);
    expect(s.pieces['g1']!.loc).toEqual({ kind: 'aboard', by: 'tr' });
    expect(s.pieces['g1']!.tags['concealed']).toBeUndefined();
    expect(czAt(engine.env(s), 'uQ5', 'ge')).toEqual([]);
    expect(Object.values(s.pieces).filter((p) => p.loc.kind === 'aboard').map((p) => p.id)).toEqual(['g1']);
  });

  it('an unconcealed squad boarding a concealed truck takes its "?" (Q&A [K33]: either party unconcealed, the other loses it)', () => {
    const { engine, state } = bed(true, false);
    const s = board(engine, state);
    expect(s.pieces['g1']!.loc).toEqual({ kind: 'aboard', by: 'tr' });
    expect(s.pieces['tr']!.tags['concealed']).toBeUndefined();
    expect(czAt(engine.env(s), 'uQ5', 'ge')).toEqual([]);
  });

  it('boarding a concealed truck, the squad stays concealed beneath its "?", and the "?" stay in the hex', () => {
    const { engine, state } = bed(true);
    const s = board(engine, state);
    expect(s.pieces['g1']!.tags['concealed']).toBe(true);
    expect(czAt(engine.env(s), 'uQ5', 'ge').length).toBeGreaterThan(0);
    expect(Object.values(s.pieces).filter((p) => p.loc.kind === 'aboard').map((p) => p.id)).toEqual(['g1']);
  });
});

describe('A12.11, A12.2: a concealed truck that unloads its concealed Passengers and drives on', () => {
  it('the "?" stays over the squad left behind and the truck goes on under a "?" of its own; both are still there next Player Turn', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: GE_RU,
      modules: [...ASL, ...aslConcealmentModules],
      counters: { ...COUNTERS, [CZ_DEF_ID]: CZ_DEF },
      startPhase: 'MPh',
      seed: 'pass',
      pieces: [
        { id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 0, concealed: true } },
        { id: 'qt', def: CZ_DEF_ID, side: 'ge', hex: 'uQ5' },
        { id: 'g1', def: 'ge.467', side: 'ge', aboard: 'tr', tags: { concealed: true } },
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uY9', tags: { broken: true } },
      ],
    });
    let s = pass(engine, play(engine, state, { type: 'vmove.start', vehicle: 'tr' }));
    s = pass(engine, play(engine, s, { type: 'move.step', to: 'uQ4' }));
    expect(czAt(engine.env(s), 'uQ4', 'ge').map((p) => p.id)).toEqual(['qt']);
    s = pass(engine, play(engine, s, { type: 'vmove.stop' }));
    s = pass(engine, play(engine, s, { type: 'pass.unload', vehicle: 'tr', units: ['g1'] }));
    s = pass(engine, play(engine, s, { type: 'vmove.start', vehicle: 'tr' }));
    s = pass(engine, play(engine, s, { type: 'move.step', to: 'uQ3' }));
    expect(s.pieces['tr']!.tags['concealed']).toBe(true);
    expect(czAt(engine.env(s), 'uQ4', 'ge').map((p) => p.id)).toEqual(['qt']);
    expect(czAt(engine.env(s), 'uQ3', 'ge')).toHaveLength(1);
    s = advanceTo(engine, s, 'MPh', 'ge', 2);
    expect(s.pieces['g1']!.tags['concealed']).toBe(true);
    expect(czAt(engine.env(s), 'uQ4', 'ge')).toHaveLength(1);
    expect(czAt(engine.env(s), 'uQ3', 'ge')).toHaveLength(1);
  });
});

describe('D6.2, A12.2: a concealed squad rides an AFV', () => {
  it('the stack\'s own "?" does not bar the Ride; the squad mounts, losing its "?" on an unconcealed AFV, and rides on next Player Turn', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: GE_RU,
      modules: [...ASL, ...aslConcealmentModules],
      counters: { ...COUNTERS, [CZ_DEF_ID]: CZ_DEF, 'ge.pzivf2': { ...BASE['ge.pzivf2']!, riders: 'class' } as CounterDef },
      startPhase: 'MPh',
      seed: 'pass',
      pieces: [
        { id: 't34', def: 'ge.pzivf2', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0 } },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uQ5', tags: { concealed: true } },
        { id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'uQ5' },
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9', tags: { broken: true } },
      ],
    });
    let s = play(engine, state, { type: 'move.start', units: ['g1', 'q1'] });
    expect(check(engine, s, { type: 'move.ride', vehicle: 't34' })).toBeNull();
    s = pass(engine, play(engine, s, { type: 'move.ride', vehicle: 't34' }));
    if (moveState(engine.env(s))) s = play(engine, s, { type: 'move.end' });
    s = pass(engine, s);
    expect(s.pieces['g1']!.loc).toEqual({ kind: 'aboard', by: 't34', as: 'rider' });
    expect(s.pieces['g1']!.tags['concealed']).toBeUndefined();
    s = advanceTo(engine, s, 'MPh', 'ge', 2);
    expect(s.pieces['g1']!.loc).toEqual({ kind: 'aboard', by: 't34', as: 'rider' });
  });
});

describe('D6.2, A12.2: a Rider keeps or loses its "?" as on loading (Q&A [K33] to A12., A12.2 & D6.)', () => {
  const bed = (afvConcealed: boolean, squadConcealed: boolean) =>
    makeEngine({
      board: 'u',
      scenario: GE_RU,
      modules: [...ASL, ...aslConcealmentModules],
      counters: { ...COUNTERS, [CZ_DEF_ID]: CZ_DEF, 'ge.pzivf2': { ...BASE['ge.pzivf2']!, riders: 'class' } as CounterDef },
      startPhase: 'MPh',
      seed: 'pass',
      pieces: [
        { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0, ...(afvConcealed ? { concealed: true } : {}) } },
        ...(afvConcealed ? [{ id: 'qt', def: CZ_DEF_ID, side: 'ge', hex: 'uQ5' }] : []),
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uQ5', tags: squadConcealed ? { concealed: true } : {} },
        ...(squadConcealed ? [{ id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'uQ5' }] : []),
        // A broken enemy strips no "?" (A12.14).
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9', tags: { broken: true } },
      ],
    });
  const mount = (engine: Engine, state: GameState) => {
    let s = play(engine, state, { type: 'move.start', units: state.pieces['q1'] ? ['g1', 'q1'] : ['g1'] });
    s = pass(engine, play(engine, s, { type: 'move.ride', vehicle: 'tk' }));
    if (moveState(engine.env(s))) s = play(engine, s, { type: 'move.end' });
    return pass(engine, s);
  };

  it('a concealed squad mounting a concealed AFV stays concealed with it, its "?" left in the hex; next Player Turn it still rides concealed and the AFV may move', () => {
    const { engine, state } = bed(true, true);
    let s = mount(engine, state);
    expect(s.pieces['g1']!.loc).toEqual({ kind: 'aboard', by: 'tk', as: 'rider' });
    expect(s.pieces['g1']!.tags['concealed']).toBe(true);
    expect(s.pieces['tk']!.tags['concealed']).toBe(true);
    expect(czAt(engine.env(s), 'uQ5', 'ge').length).toBeGreaterThan(0);
    // No "?" counter goes aboard.
    expect(Object.values(s.pieces).filter((p) => p.loc.kind === 'aboard').map((p) => p.id)).toEqual(['g1']);
    s = advanceTo(engine, s, 'MPh', 'ge', 2);
    expect(s.pieces['g1']!.loc).toEqual({ kind: 'aboard', by: 'tk', as: 'rider' });
    expect(s.pieces['g1']!.tags['concealed']).toBe(true);
    expect(s.pieces['tk']!.tags['concealed']).toBe(true);
    for (const tag of ['boardMf', 'boardMp', 'moved']) expect(s.pieces['g1']!.tags[tag] ?? s.pieces['tk']!.tags[tag]).toBeUndefined();
    expect(check(engine, s, { type: 'vmove.start', vehicle: 'tk' })).toBeNull();
  });

  it('an unconcealed squad mounting a concealed AFV strips the AFV\'s "?"', () => {
    const { engine, state } = bed(true, false);
    const s = mount(engine, state);
    expect(s.pieces['g1']!.loc).toEqual({ kind: 'aboard', by: 'tk', as: 'rider' });
    expect(s.pieces['g1']!.tags['concealed']).toBeUndefined();
    expect(s.pieces['tk']!.tags['concealed']).toBeUndefined();
    expect(czAt(engine.env(s), 'uQ5', 'ge')).toEqual([]);
  });
});

describe('D6.4/D6.5 across Player Turns', () => {
  it('the squad that boarded rides on; next Player Turn the truck moves with its full MP and the squad unloads', () => {
    const { engine, state } = setup();
    let s = play(engine, state, { type: 'move.start', units: ['g1'] });
    s = pass(engine, play(engine, s, { type: 'move.board', vehicle: 'tr' }));
    if (moveState(engine.env(s))) s = pass(engine, play(engine, s, { type: 'move.end' }));
    expect(s.pieces['tr']!.tags['boardMp']).toBe(21);
    s = advanceTo(engine, s, 'MPh', 'ge', 2);
    expect(s.pieces['g1']!.loc).toEqual({ kind: 'aboard', by: 'tr' });
    for (const id of ['tr', 'g1', 'g2']) for (const tag of ['boardMp', 'unloadMf', 'unloadedFrom', 'moved']) expect(s.pieces[id]!.tags[tag]).toBeUndefined();
    s = pass(engine, play(engine, s, { type: 'vmove.start', vehicle: 'tr' }));
    expect(moveState(engine.env(s))!.allowance['tr']).toBe(28);
    s = pass(engine, play(engine, s, { type: 'vmove.stop' }));
    s = pass(engine, play(engine, s, { type: 'pass.unload', vehicle: 'tr', units: ['g1'] }));
    expect(s.pieces['g1']!.loc.kind).toBe('hex');
    s = pass(engine, play(engine, s, { type: 'vmove.end' }));
    s = advanceTo(engine, s, 'MPh', 'ge', 3);
    for (const tag of ['unloadMf', 'unloadedFrom', 'moved']) expect(s.pieces['g1']!.tags[tag]).toBeUndefined();
    expect(check(engine, s, { type: 'move.start', units: ['g1'] })).toBeNull();
  });
});

describe('Passengers out of the enemy\'s sight', () => {
  it('a hidden truck\'s Passengers are hidden with it: the Russian view is the same with or without them', () => {
    const view = (aboard: boolean) => {
      const { engine, state } = setup();
      const pieces: GameState['pieces'] = { ...state.pieces, tr: { ...state.pieces['tr']!, tags: { ...state.pieces['tr']!.tags, hip: true } } };
      if (aboard) pieces['g1'] = { ...pieces['g1']!, loc: { kind: 'aboard', by: 'tr' }, tags: { ...pieces['g1']!.tags } };
      else delete pieces['g1'];
      const s = { ...state, pieces };
      return redactState(engine, s, 'ru').pieces;
    };
    const a = view(true);
    const b = view(false);
    expect(a['g1']).toBeUndefined();
    expect(Object.keys(a).sort()).toEqual(Object.keys(b).sort());
  });
});

describe('D6.1: a broken Passenger', () => {
  it('stays aboard free of rout requirements, or routs beneath its stopped truck, which ends its rout', () => {
    const { engine, state } = setup();
    const s0 = { ...state, pieces: { ...state.pieces, g1: { ...state.pieces['g1']!, loc: { kind: 'aboard' as const, by: 'tr' }, tags: { broken: true } } } };
    let s = advanceTo(engine, s0, 'RtPh', 'ge', 1);
    expect(engine.legalActions(s, 'ge')).toContainEqual(expect.objectContaining({ type: 'pass.routBeneath', unit: 'g1' }));
    s = play(engine, s, { type: 'pass.routBeneath', unit: 'g1' });
    expect(s.pieces['g1']!.loc).toEqual({ kind: 'hex', hex: 'uQ5' });
    expect(engine.legalActions(s, 'ge').some((a) => (a as { unit?: string }).unit === 'g1')).toBe(false);
  });

  it('aboard an Abandoned truck it must rout beneath: placed there under DM as its side\'s RtPh starts, its rout spent', () => {
    const { engine, state } = setup();
    const s0 = {
      ...state,
      pieces: {
        ...state.pieces,
        tr: { ...state.pieces['tr']!, tags: { ...state.pieces['tr']!.tags, abandoned: true } },
        g1: { ...state.pieces['g1']!, loc: { kind: 'aboard' as const, by: 'tr' }, tags: { broken: true } },
        g2: { ...state.pieces['g2']!, loc: { kind: 'aboard' as const, by: 'tr' } },
      },
    };
    let s = advanceTo(engine, s0, 'RtPh', 'ge', 1);
    expect(s.pieces['g1']!.loc).toEqual({ kind: 'hex', hex: 'uQ5' });
    expect(s.pieces['g1']!.tags['dm']).toBe(true);
    // The unbroken Passenger stays aboard; the routed one has no rout left.
    expect(s.pieces['g2']!.loc).toEqual({ kind: 'aboard', by: 'tr' });
    expect(engine.legalActions(s, 'ge').some((a) => (a as { unit?: string }).unit === 'g1')).toBe(false);
    // The next Player Turn: rallied, it moves on foot.
    s = advanceTo(engine, s, 'RPh', 'ge', 2);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'rally.selfRally' && a['unit'] === 'g1')).toBe(true);
    engine.forceDice(1, 1);
    s = play(engine, s, { type: 'rally.selfRally', unit: 'g1' });
    expect(s.pieces['g1']!.tags['broken']).toBeUndefined();
    s = advanceTo(engine, s, 'MPh', 'ge', 2);
    expect(check(engine, s, { type: 'move.start', units: ['g1'] })).toBeNull();
  });

  it('a broken Passenger does not unload in the MPh', () => {
    const { engine, state } = setup();
    const s0 = { ...state, pieces: { ...state.pieces, g1: { ...state.pieces['g1']!, loc: { kind: 'aboard' as const, by: 'tr' }, tags: { broken: true } } } };
    const s = pass(engine, play(engine, s0, { type: 'vmove.begin', vehicle: 'tr' }));
    expect(check(engine, s, { type: 'pass.unload', vehicle: 'tr', units: ['g1'] })).toMatch(/broken/);
  });
});
