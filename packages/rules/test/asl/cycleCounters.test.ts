import { describe, expect, it } from 'vitest';
import type { Action, Ctx, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, moveState, piecesModule, turnModule, type CounterDef, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Motorcycle counter sizes (ASLRB D15.44, D15.52, D15.53): a counter the size of its Riders after Casualty Reduction, a
 * split when the MMC leaves and SMC ride on, a counter for a second MMC, single machines for SMC, and Recombination.
 * Board u, open ground; the cycle counters are the VASL ones' numbers (x.cycle1-3, x.sidecar1-3).
 */
const emit: RuleModule = {
  id: 'test.emit',
  install(r) {
    r.action<Action & { events: { type: string; payload: Record<string, unknown> }[] }>({
      type: 'test.emit',
      decisionKinds: ['phase'],
      resolve: (ctx: Ctx, a) => {
        for (const e of a.events) ctx.emit(e.type, e.payload);
      },
    });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, emit];
const cycle = (id: string, size: 1 | 2 | 3, sidecar = false): CounterDef =>
  ({
    id,
    nationality: 'x',
    name: sidecar ? 'Sidecar' : 'Cycle',
    kind: 'vehicle',
    vehicleClass: 'MC',
    tracked: false,
    unarmored: true,
    ...(sidecar ? { pp: size } : {}),
    mp: sidecar ? 24 : 28,
    groundPressure: 'normal',
    af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } },
    turret: 'NT',
    targetSize: 'normal',
    mg: {},
    motorcycle: { size, sidecar, m: sidecar ? 9 : 10, targetDrm: -1 },
    ceDrm: 2,
    crewMorale: 7,
    cvp: 0,
    movementType: 'motorcycle',
  }) as unknown as CounterDef;
const COUNTERS: Record<string, CounterDef> = Object.fromEntries(([1, 2, 3] as const).flatMap((n) => [[`x.cycle${n}`, cycle(`x.cycle${n}`, n)], [`x.sidecar${n}`, cycle(`x.sidecar${n}`, n, true)]]));
const sides: Partial<ScenarioDef> = { date: 'June 1941', firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };

type Spec = PieceSpec & { rides?: string };
/** Pieces with `rides` are set aboard that cycle as Riders. */
const bed = (pieces: Spec[], opts: { phase?: string; dice?: number[] } = {}) => {
  const { engine, state } = makeEngine({
    board: 'u',
    scenario: sides,
    modules: ASL,
    counters: COUNTERS,
    startPhase: opts.phase ?? 'MPh',
    seed: 'cycleCounters',
    ...(opts.dice ? { dice: opts.dice } : {}),
    pieces: [...pieces.map(({ rides, ...p }) => (rides ? { ...p, hex: 'uC5' } : p)), { id: 'r', def: 'ru.447', side: 'ru', hex: 'uY10' }],
  });
  const ps = { ...state.pieces };
  for (const p of pieces) if (p.rides) ps[p.id] = { ...ps[p.id]!, loc: { kind: 'aboard', by: p.rides, as: 'rider' } };
  return { engine, state: { ...state, pieces: ps } as GameState };
};
const cyc = (id: string, def: string, tags: Record<string, unknown> = {}): Spec => ({ id, def, side: 'ge', hex: 'uC5', tags: { vca: 1, ...tags } as never });
const play = (engine: Engine, s: GameState, ...as: Record<string, unknown>[]) => {
  let t = s;
  for (const a of as) t = act(engine, t, a as never).state;
  return t;
};
const why = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
const pass = (engine: Engine, s: GameState) => {
  let t = s;
  for (let i = 0; i < 8 && engine.currentDecision(t)?.owner === 'ru'; i++) t = play(engine, t, { type: 'defPass' });
  return t;
};
const ridersOf = (s: GameState, c: string) => Object.values(s.pieces).filter((p) => p.loc.kind === 'aboard' && p.loc.by === c).map((p) => p.id).sort();
const cyclesAt = (s: GameState) => Object.values(s.pieces).filter((p) => p.defId.startsWith('x.') && p.loc.kind === 'hex').map((p) => [p.id, p.defId]).sort();

describe('D15.52: a counter the size of its current Rider', () => {
  it('the squad Reduced to a HS: the squad counter becomes a HS counter, the leader still aboard', () => {
    const { engine, state } = bed([cyc('c', 'x.cycle3'), { id: 'sq', def: 'ge.467', side: 'ge', rides: 'c' }, { id: 'l', def: 'ge.L91', side: 'ge', rides: 'c' }]);
    const s = play(engine, state, { type: 'test.emit', events: [{ type: 'piece.replaced', payload: { id: 'sq', defId: 'ge.247', from: 'ge.467', reason: 'cr' } }] });
    expect(s.pieces['c']!.defId).toBe('x.cycle2');
    expect(ridersOf(s, 'c')).toEqual(['l', 'sq']);
  });

  it('the MMC eliminated, four SMC ride on: two single machines of two SMC each', () => {
    const { engine, state } = bed([cyc('c', 'x.cycle3'), { id: 'sq', def: 'ge.467', side: 'ge', rides: 'c' }, ...['a', 'b', 'd', 'e'].map((id) => ({ id, def: 'ge.L80', side: 'ge', rides: 'c' }))]);
    const s = play(engine, state, { type: 'test.emit', events: [{ type: 'piece.eliminated', payload: { id: 'sq', reason: 'K' } }] });
    expect(cyclesAt(s)).toEqual([['c', 'x.cycle1'], ['c.m1', 'x.cycle1']]);
    expect(ridersOf(s, 'c')).toEqual(['a', 'b']);
    expect(ridersOf(s, 'c.m1')).toEqual(['d', 'e']);
  });
});

describe('D15.52: K/# on the IFT', () => {
  it('a K/2 vs squad and leader: the squad Reduced by Random Selection, its counter a HS counter; the leader passes his 2MC and rides on', () => {
    const RU_FIRST: Partial<ScenarioDef> = { ...sides, firstSide: 'ru' };
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: RU_FIRST,
      modules: ASL,
      counters: COUNTERS,
      startPhase: 'PFPh',
      seed: 'cycleCounters',
      pieces: [cyc('c', 'x.cycle3'), { id: 'sq', def: 'ge.467', side: 'ge', hex: 'uC5' }, { id: 'l', def: 'ge.L91', side: 'ge', hex: 'uC5' }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uC7' }, { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uC7' }],
    });
    const aboard = { kind: 'aboard' as const, by: 'c', as: 'rider' as const };
    const s0 = { ...state, pieces: { ...state.pieces, sq: { ...state.pieces['sq']!, loc: aboard }, l: { ...state.pieces['l']!, loc: aboard } } };
    engine.forceDice(2, 3, 1, 6, 1, 1, 1, 1, 1, 1);
    const r = act(engine, s0, { type: 'fire', decl: { units: ['r1', 'r2'], sw: [], target: 'uC5' } } as never);
    // Random Selection: the squad's 6 takes the K (Reduced to a HS), then the 2MC each, passed.
    expect(r.state.pieces['sq']!.defId).toBe('ge.247');
    expect(r.state.pieces['c']!.defId).toBe('x.cycle2');
    expect(r.state.pieces['l']!.loc).toEqual(aboard);
    expect(r.events.some((e) => e.type === 'asl.cycles.resized')).toBe(true);
  });
});

describe('D15.53: the MMC leaves, the SMC rides on', () => {
  it('the HS breaks in Motion and Bails Out: a HS counter stays with it unmounted; the leader rides a single machine still in Motion (D15.53 EX)', () => {
    const { engine, state } = bed([cyc('c', 'x.cycle2', { motion: true }), { id: 'hs', def: 'ge.247', side: 'ge', rides: 'c' }, { id: 'l', def: 'ge.L91', side: 'ge', rides: 'c' }], { dice: [1, 1] });
    let s = play(engine, state, { type: 'test.emit', events: [] });
    expect(s.pieces['c']!.tags['cycleMmc']).toBe('hs');
    s = play(engine, s, { type: 'test.emit', events: [{ type: 'piece.tagged', payload: { id: 'hs', tags: { broken: true } } }] });
    expect(s.pieces['hs']!.loc).toMatchObject({ kind: 'hex', hex: 'uC5' });
    expect(s.pieces['c']!.defId).toBe('x.cycle1');
    expect(s.pieces['c']!.tags['motion']).toBe(true);
    expect(ridersOf(s, 'c')).toEqual(['l']);
    expect(s.pieces['c.m1']).toMatchObject({ defId: 'x.cycle2', loc: { kind: 'hex', hex: 'uC5' } });
    expect(s.pieces['c.m1']!.tags['motion']).toBeUndefined();
    expect(ridersOf(s, 'c.m1')).toEqual([]);
  });
});

describe('D15.44: splitting', () => {
  it('a squad Replaced by its two HS aboard: the counter is flipped to its HS side, another HS counter carries the other HS', () => {
    const { engine, state } = bed([cyc('c', 'x.sidecar3'), { id: 'sq', def: 'ge.467', side: 'ge', rides: 'c' }]);
    const s = play(engine, state, {
      type: 'test.emit',
      events: [
        { type: 'piece.replaced', payload: { id: 'sq', defId: 'ge.247', from: 'ge.467', reason: 'deploy' } },
        { type: 'piece.created', payload: { piece: { id: 'sq.d', defId: 'ge.247', side: 'ge', loc: { kind: 'aboard', by: 'c', as: 'rider' }, tags: {} } } },
      ],
    });
    expect(cyclesAt(s)).toEqual([['c', 'x.sidecar2'], ['c.m1', 'x.sidecar2']]);
    expect(ridersOf(s, 'c')).toEqual(['sq']);
    expect(ridersOf(s, 'c.m1')).toEqual(['sq.d']);
  });

  it('a SMC takes a single machine of its own in the MPh and rides off alone; the squad rides its own counter; next Player Turn both move normally', () => {
    const { engine, state } = bed([cyc('c', 'x.cycle3'), { id: 'sq', def: 'ge.467', side: 'ge', rides: 'c' }, { id: 'l', def: 'ge.L91', side: 'ge', rides: 'c' }]);
    expect(why(engine, state, { type: 'move.splitCycle', cycle: 'c', unit: 'sq' })).toMatch(/Only a SMC/);
    let s = play(engine, state, { type: 'move.splitCycle', cycle: 'c', unit: 'l' });
    expect(cyclesAt(s)).toEqual([['c', 'x.cycle3'], ['c.m1', 'x.cycle1']]);
    expect(ridersOf(s, 'c.m1')).toEqual(['l']);
    s = pass(engine, play(engine, s, { type: 'vmove.start', vehicle: 'c.m1' }));
    s = pass(engine, play(engine, s, { type: 'move.step', to: 'uD5' }));
    expect(s.pieces['c.m1']!.loc).toMatchObject({ hex: 'uD5' });
    s = pass(engine, play(engine, s, { type: 'vmove.stop' }));
    if (moveState(engine.env(s))) s = pass(engine, play(engine, s, { type: 'vmove.end' }));
    expect(s.pieces['c']!.loc).toMatchObject({ hex: 'uC5' });
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.turn).toBe(2);
    s = pass(engine, play(engine, s, { type: 'vmove.start', vehicle: 'c' }));
    expect(why(engine, s, { type: 'move.step', to: 'uD5' })).toBeNull();
    expect(moveState(engine.env(s))!.units[0]).toBe('c');
  });
});

describe('D15.44: Recombining', () => {
  it('two unmounted single machines become a HS counter; a squad counter and a single do not (more than a squad)', () => {
    const { engine, state } = bed([cyc('a', 'x.cycle1'), cyc('b', 'x.cycle1'), cyc('s', 'x.cycle3'), cyc('k', 'x.sidecar1')]);
    expect(why(engine, state, { type: 'cycle.recombine', cycles: ['a', 's'] })).toMatch(/more than one/);
    expect(why(engine, state, { type: 'cycle.recombine', cycles: ['a', 'k'] })).toMatch(/same type/);
    const s = play(engine, state, { type: 'cycle.recombine', cycles: ['a', 'b'] });
    expect(s.pieces['a']!.defId).toBe('x.cycle2');
    expect(s.pieces['b']!.loc.kind).toBe('eliminated');
  });

  it('two HS Riding HS counters Recombine in the RPh with a leader present: one squad on one squad counter, the other\'s SMC aboard', () => {
    const { engine, state } = bed([cyc('a', 'x.cycle2'), cyc('b', 'x.cycle2'), { id: 'h1', def: 'ge.247', side: 'ge', rides: 'a' }, { id: 'h2', def: 'ge.247', side: 'ge', rides: 'b' }, { id: 'l', def: 'ge.L91', side: 'ge', rides: 'b' }], { phase: 'RPh' });
    expect(why(engine, state, { type: 'cycle.ridersRecombine', cycles: ['a', 'b'] })).toMatch(/Name the leader/);
    const s = play(engine, state, { type: 'cycle.ridersRecombine', cycles: ['a', 'b'], leader: 'l' });
    expect(s.pieces['h1']!.defId).toBe('ge.467');
    expect(s.pieces['h2']!.loc.kind).toBe('eliminated');
    expect(s.pieces['a']!.defId).toBe('x.cycle3');
    expect(s.pieces['b']!.loc.kind).toBe('eliminated');
    expect(ridersOf(s, 'a')).toEqual(['h1', 'l']);
  });
});

describe('D15.44, A1.31: a squad Riding a motorcycle Deploys', () => {
  it('is offered under the leader Riding with it, or one on foot in its Location; with no leader it is refused', () => {
    const alone = bed([cyc('c', 'x.cycle3'), { id: 'sq', def: 'ge.467', side: 'ge', rides: 'c' }], { phase: 'RPh' });
    expect(why(alone.engine, alone.state, { type: 'rally.deploy', unit: 'sq', leader: 'l' })).toMatch(/leader/);
    expect(alone.engine.legalActions(alone.state, 'ge').some((a) => a.type === 'rally.deploy')).toBe(false);
    const riding = bed([cyc('c', 'x.cycle3'), { id: 'sq', def: 'ge.467', side: 'ge', rides: 'c' }, { id: 'l', def: 'ge.L91', side: 'ge', rides: 'c' }], { phase: 'RPh' });
    expect(riding.engine.legalActions(riding.state, 'ge').filter((a) => a.type === 'rally.deploy').map((a) => [a['unit'], a['leader']])).toEqual([['sq', 'l']]);
    const onFoot = bed([cyc('c', 'x.cycle3'), { id: 'sq', def: 'ge.467', side: 'ge', rides: 'c' }, { id: 'l', def: 'ge.L91', side: 'ge', hex: 'uC5' }], { phase: 'RPh' });
    expect(why(onFoot.engine, onFoot.state, { type: 'rally.deploy', unit: 'sq', leader: 'l' })).toBeNull();
  });

  it('the counter is flipped to its HS side and another HS counter carries the other HS; next MPh both ride off', () => {
    const { engine, state } = bed([cyc('c', 'x.cycle3'), { id: 'sq', def: 'ge.467', side: 'ge', rides: 'c' }, { id: 'l', def: 'ge.L91', side: 'ge', rides: 'c' }], { phase: 'RPh', dice: [1, 1] });
    let s = play(engine, state, { type: 'rally.deploy', unit: 'sq', leader: 'l', second: [] });
    expect(s.pieces['sq']!.defId).toBe('ge.247');
    expect(cyclesAt(s)).toEqual([['c', 'x.cycle2'], ['c.m1', 'x.cycle2']]);
    expect(ridersOf(s, 'c')).toEqual(['l', 'sq']);
    const [second] = ridersOf(s, 'c.m1');
    expect(s.pieces[second!]!.defId).toBe('ge.247');
    s = playTo(engine, s, 'ge', 'MPh');
    s = pass(engine, play(engine, s, { type: 'vmove.start', vehicle: 'c.m1' }));
    expect(why(engine, s, { type: 'move.step', to: 'uD5' })).toBeNull();
    s = pass(engine, play(engine, s, { type: 'move.step', to: 'uD5' }));
    expect(s.pieces['c.m1']!.loc).toMatchObject({ hex: 'uD5' });
    expect(ridersOf(s, 'c.m1')).toEqual([second]);
  });
});
