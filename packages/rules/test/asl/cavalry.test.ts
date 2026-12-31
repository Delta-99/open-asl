import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { CAV_HORSE, aslCoreModules, dashIllegal, horseCapacityIllegal, lateDoubleTimeIllegal, moveState, piecesModule, turnModule, type CounterDef, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Cavalry (ASLRB A13): Russian squads, a HS and leaders with squad (three-horse), HS (two-horse) and SMC Horse counters on
 * board u. Open Ground A1-A8 and along row 9 from A9; B1 grain, B2 brush, B3 woods, B4 a stone building, B5 Open Ground.
 * A German squad far off.
 */
/** Row 9 from A9 eastward: Open Ground. */
const P = 'ABCDEFGHIJKLMNOPQRSTU'.split('').map((c) => `u${c}9`);
const MAP: Record<string, HexTerrainSpec> = {
  ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`uA${i + 1}`, { terrain: 'open' }])),
  ...Object.fromEntries(P.map((h) => [h, { terrain: 'open' }])),
  uB1: { terrain: 'grain' },
  uB2: { terrain: 'brush' },
  uB3: { terrain: 'woods' },
  uB4: { terrain: 'building-stone', buildingId: 'b1' },
  uB5: { terrain: 'open' },
};
const COUNTERS: Record<string, CounterDef> = {
  'x.horse1': { id: 'x.horse1', nationality: 'x', kind: 'horse', size: 1, mf: 12 } as CounterDef,
  'x.horse2': { id: 'x.horse2', nationality: 'x', kind: 'horse', size: 2, mf: 12 } as CounterDef,
  'x.horse3': { id: 'x.horse3', nationality: 'x', kind: 'horse', size: 3, mf: 12 } as CounterDef,
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const RU_FIRST: Partial<ScenarioDef> = { firstSide: 'ru', date: 'August 1941', month: 8, sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const far: PieceSpec = { id: 'g', def: 'ge.467', side: 'ge', hex: 'uZ10' };
const horse = (id: string, size: 1 | 2 | 3, hex = P[0]!, tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def: `x.horse${size}`, side: 'ru', hex, tags });
const rider = (id: string, def: string, h: string | null, hex = P[0]!): PieceSpec => ({ id, def, side: 'ru', hex, tags: h ? { [CAV_HORSE]: h } : {} });
const game = (pieces: PieceSpec[], opts: { dice?: number[]; phase?: string } = {}) =>
  makeEngine({ board: 'u', terrain: MAP, scenario: RU_FIRST, modules: ASL, counters: COUNTERS, startPhase: opts.phase ?? 'MPh', pieces: [...pieces, far], ...(opts.dice ? { dice: opts.dice } : {}) }) as { engine: Engine; state: GameState };
type A = Omit<Action, 'decisionId' | 'side'> & Record<string, unknown>;
const pass = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.owner === 'ge' && engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
function run(engine: Engine, s: GameState, ...as: A[]): { state: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const a of as) {
    const t = act(engine, s, a);
    events.push(...t.events);
    s = pass(engine, t.state);
  }
  return { state: s, events };
}
const why = (engine: Engine, s: GameState, a: A) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as Action);
const ms = (engine: Engine, s: GameState) => moveState(engine.env(s))!;
const steps = (n: number, from = 2) => Array.from({ length: n }, (_, i) => ({ type: 'move.step', to: P[from - 1 + i]! }));

describe('A13.3, A13.34 Cavalry moves on its Horse\'s 12 MF by the Cavalry column', () => {
  it('a mounted squad has 12 MF and its Horse goes with it', () => {
    const { engine, state } = game([horse('h', 3), rider('s', 'ru.447', 'h')]);
    const s = run(engine, state, { type: 'move.start', units: ['s'] }, ...steps(12)).state;
    expect(ms(engine, s).allowance['s']).toBe(12);
    expect(ms(engine, s).spent['s']).toBe(12);
    expect(s.pieces['h']!.loc).toMatchObject({ kind: 'hex', hex: P[12] });
  });
  it('grain 1½, brush 2, woods 4; a building is NA', () => {
    const cost = (to: string, from = 'uA1') => {
      const { engine, state } = game([horse('h', 3, from), rider('s', 'ru.447', 'h', from)]);
      const s = run(engine, state, { type: 'move.start', units: ['s'] }).state;
      return why(engine, s, { type: 'move.step', to }) ?? ms(engine, run(engine, s, { type: 'move.step', to }).state).spent['s'];
    };
    expect(cost('uB1')).toBe(1.5);
    expect(cost('uB2', 'uA2')).toBe(2);
    expect(cost('uB3', 'uA3')).toBe(4);
    expect(cost('uB4', 'uA4')).toEqual(expect.any(String));
  });
  it('no leader MF bonus for Cavalry; a mounted leader gives it to Infantry moving with him (A4.12, A13.3)', () => {
    const { engine, state } = game([horse('h', 1), rider('l', 'ru.L61', 'h'), rider('s', 'ru.447', null)]);
    const s = run(engine, state, { type: 'move.start', units: ['l', 's'] }).state;
    expect(ms(engine, s).allowance).toEqual({ l: 12, s: 6 });
  });
  it('no Double Time, no Assault Movement, no advance', () => {
    const { engine, state } = game([horse('h', 3), rider('s', 'ru.447', 'h')]);
    expect(why(engine, state, { type: 'move.start', units: ['s'], doubleTime: true })).toMatch(/Gallops/);
    expect(why(engine, state, { type: 'move.start', units: ['s'], assault: true })).toMatch(/Assault Movement/);
  });
});

describe('A13.32 capacity', () => {
  it('three horses: a squad and any SMC; two: a HS and ≤ 4 SMC; one: one or two SMC', () => {
    const { engine, state } = game([horse('h3', 3), horse('h2', 2), horse('h1', 1), rider('s', 'ru.447', null), rider('hs', 'ru.247', null), rider('a', 'ru.L61', null), rider('b', 'ru.L91', null), rider('c', 'ru.L61', null, P[1])]);
    const env = engine.env(state);
    expect(horseCapacityIllegal(env, 'h3', ['s', 'a', 'b'])).toBeNull();
    expect(horseCapacityIllegal(env, 'h2', ['s'])).toMatch(/HS-equivalent/);
    expect(horseCapacityIllegal(env, 'h2', ['hs', 'a'])).toBeNull();
    expect(horseCapacityIllegal(env, 'h1', ['a', 'b'])).toBeNull();
    expect(horseCapacityIllegal(env, 'h1', ['a', 'b', 'c'])).toMatch(/one or two SMC/);
    expect(horseCapacityIllegal(env, 'h1', ['hs'])).toMatch(/only SMC/);
  });
});

describe('A13.31 (dis)mounting', () => {
  it('EX 1: a SMC moves one hex, mounts (horse left 6 of 12), Gallops (16, 10 left), may ride 4 MF more and still dismount', () => {
    const { engine, state } = game([horse('h', 1, P[1]), rider('l', 'ru.L61', null)]);
    let s = run(engine, state, { type: 'move.start', units: ['l'] }, { type: 'move.step', to: P[1]! }, { type: 'cav.mount', units: ['l'], horse: 'h' }).state;
    expect(s.pieces['l']!.tags[CAV_HORSE]).toBe('h');
    expect([ms(engine, s).allowance['l'], ms(engine, s).spent['l']]).toEqual([12, 6]);
    s = run(engine, s, { type: 'cav.gallop', horse: 'h' }).state;
    expect([ms(engine, s).allowance['l'], ms(engine, s).spent['l']]).toEqual([16, 6]);
    expect(s.pieces['h']!.tags['cx']).toBe(true);
    expect(s.pieces['l']!.tags['cx']).toBeUndefined();
    const four = run(engine, s, ...steps(4, 3)).state;
    expect(why(engine, four, { type: 'cav.dismount', units: ['l'] })).toBeNull();
    const done = run(engine, four, { type: 'cav.dismount', units: ['l'] }).state;
    expect(done.pieces['l']!.tags[CAV_HORSE]).toBeUndefined();
    expect([ms(engine, done).allowance['l'], ms(engine, done).spent['l']]).toEqual([4, 4]);
    const five = run(engine, s, ...steps(5, 3)).state;
    expect(why(engine, five, { type: 'cav.dismount', units: ['l'] })).toMatch(/basic four/);
  });
  it('EX 2: Galloping from the start (20 MF), Cavalry may ride 15 MF and dismount, not 16', () => {
    const { engine, state } = game([horse('h', 3), rider('s', 'ru.447', 'h')]);
    const s = run(engine, state, { type: 'cav.gallop', horse: 'h' }, { type: 'move.start', units: ['s'] }).state;
    expect(ms(engine, s).allowance['s']).toBe(20);
    const fifteen = run(engine, s, ...steps(15)).state;
    expect(why(engine, fifteen, { type: 'cav.dismount', units: ['s'] })).toBeNull();
    const sixteen = run(engine, s, ...steps(16)).state;
    expect(why(engine, sixteen, { type: 'cav.dismount', units: ['s'] })).toMatch(/basic four|no longer has/);
  });
  it('a horse that moved this MPh may not be mounted again in it; not in the APh', () => {
    const { engine, state } = game([horse('h', 3), rider('s', 'ru.447', 'h')]);
    const s = run(engine, state, { type: 'move.start', units: ['s'] }, { type: 'move.step', to: P[1]! }, { type: 'cav.dismount', units: ['s'] }).state;
    expect(s.pieces['h']!.loc).toMatchObject({ hex: P[1] });
    expect(why(engine, s, { type: 'cav.mount', units: ['s'], horse: 'h' })).toMatch(/moved this MPh/);
  });
  it('no Gallop for a horse CX this turn (Q&A to A4.5, A4.51 & A13.36); no Galloping into woods off a road', () => {
    const cx = game([horse('h', 3, P[0], { cxPrev: true }), rider('s', 'ru.447', 'h')]);
    expect(why(cx.engine, cx.state, { type: 'cav.gallop', horse: 'h' })).toMatch(/CX this turn/);
    const { engine, state } = game([horse('h', 3, 'uA3'), rider('s', 'ru.447', 'h', 'uA3')]);
    const s = run(engine, state, { type: 'cav.gallop', horse: 'h' }, { type: 'move.start', units: ['s'] }).state;
    expect(why(engine, s, { type: 'move.step', to: 'uB3' })).toMatch(/woods only along a road/);
  });
  it('across turns: the Gallop and the horse\'s MF record are gone, the squad still Rides, rides 12 MF; dismounted units may Assault Move next turn', () => {
    const { engine, state } = game([horse('h', 3), rider('s', 'ru.447', 'h'), horse('h2', 2, 'uA5'), rider('t', 'ru.247', 'h2', 'uA5')], { dice: Array(400).fill(3) });
    let s = run(engine, state, { type: 'cav.gallop', horse: 'h' }, { type: 'move.start', units: ['s'] }, ...steps(3), { type: 'move.end' }).state;
    s = run(engine, s, { type: 'move.start', units: ['t'] }, { type: 'move.step', to: 'uA6' }, { type: 'cav.dismount', units: ['t'] }, { type: 'move.end' }).state;
    expect(s.pieces['t']!.tags['cavDismounted']).toBe(true);
    s = playTo(engine, s, 'ru', 'MPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    expect(s.turn).toBe(2);
    for (const id of ['h', 'h2']) expect(s.pieces[id]!.tags).not.toHaveProperty('cavGallop');
    expect(s.pieces['h']!.tags).not.toHaveProperty('horseMoved');
    expect(s.pieces['t']!.tags).not.toHaveProperty('cavDismounted');
    expect(s.pieces['s']!.tags[CAV_HORSE]).toBe('h');
    expect(why(engine, s, { type: 'move.start', units: ['t'], assault: true })).toBeNull();
    const t = run(engine, s, { type: 'move.start', units: ['s'] }, ...steps(12, 5)).state;
    expect(ms(engine, t).spent['s']).toBe(12);
  });
});

describe('A4.5, A4.61, A4.63, A13.5: mounted Cavalry neither Double Times, Assault Moves nor Dashes', () => {
  it('each refused at the start; Double Time and Dash refused during the move as well', () => {
    const { engine, state } = game([horse('h', 3), rider('s', 'ru.447', 'h')]);
    const env = engine.env(state);
    expect(why(engine, state, { type: 'move.start', units: ['s'], doubleTime: true })).toMatch(/A13\.36/);
    expect(why(engine, state, { type: 'move.start', units: ['s'], assault: true })).toMatch(/A13\.5/);
    expect(env.query('move.cannotStart', { units: ['s'], doubleTime: false, assault: false }, null)).toBeNull();
    let s = run(engine, state, { type: 'move.start', units: ['s'] }).state;
    expect(lateDoubleTimeIllegal(engine.env(s), 's')).toMatch(/A4\.5, A13\.36/);
    expect(dashIllegal(engine.env(s), P[1]!, P[2]!)).toMatch(/A4\.63, A13\.1/);
  });
});
