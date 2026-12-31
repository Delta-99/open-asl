import { describe, expect, it } from 'vitest';
import type { Action, Ctx, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, capture, czAt, goBerserk, hiddenUnitsModule, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';
import { testFire } from './helpers';

/*
 * "?" loss (ASLRB A12.1, A12.14 and the A12.121 Table) by causes beyond firing and moving: who counts as a Good Order enemy
 * ground unit (a crewed vehicle does, A12.1), and a concealed unit that becomes berserk, overstacked or captured (Cases A,
 * E). Board z, open ground: zK5 to zK9 is 4 hexes, zA5 to zK5 10, zA5 to zS5 18.
 */
const testActs: RuleModule = {
  id: 'test.czLoss',
  install(r) {
    r.action<Action & { unit: string }>({ type: 'test.berserk', decisionKinds: ['phase'], resolve: (ctx: Ctx, a) => goBerserk(ctx, a.unit, 'test') });
    r.action<Action & { unit: string; guard: string }>({ type: 'test.capture', decisionKinds: ['phase'], resolve: (ctx: Ctx, a) => capture(ctx, a.unit, a.guard, 'cc') });
    r.action<Action & { id: string; hex: string }>({ type: 'test.teleport', decisionKinds: ['phase'], resolve: (ctx: Ctx, a) => void ctx.emit('piece.moved', { id: a.id, loc: { kind: 'hex', hex: a.hex } }) });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, testFire, testActs];
const sides = {
  firstSide: 'ru',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
  ],
};
const cz = (id: string, hex: string, side = 'ru'): PieceSpec => ({ id, def: CZ_DEF_ID, side, hex });
const sq = (id: string, hex: string, tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def: 'ru.447', side: 'ru', hex, tags: { concealed: true, ...tags } });
const ge = (id: string, hex: string, tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex, tags });
const pz = (hex: string, tags: PieceSpec['tags'] = {}): PieceSpec => ({ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex, tags: { vca: 0, ca: 0, ...tags } });
const bed = (pieces: PieceSpec[], opts: { phase?: string; scenario?: Record<string, unknown>; modules?: RuleModule[] } = {}) =>
  makeEngine({ board: 'z', scenario: (opts.scenario ?? sides) as never, modules: opts.modules ?? ASL, startPhase: opts.phase ?? 'PFPh', pieces, counters: { [CZ_DEF_ID]: CZ_DEF } });
const lost = (t: { events: unknown[] }) => (t.events as LoggedEvent[]).filter((e) => e.type === 'sk4.concealment.lost').map((e) => (e.payload as { reason: string }).reason);
const concealed = (s: GameState, id: string) => s.pieces[id]!.tags['concealed'] === true;

describe('A12.1: a vehicle with an inherent crew is a Good Order enemy ground unit for "?" loss', () => {
  // The concealed Russian squad in zK5 fires at a broken German squad in zK8 (no Good Order Infantry there): the only
  // possible watcher is the PzKpfw IVF2 at zA5, 10 hexes away.
  const run = (tank: PieceSpec | null) => {
    const { engine, state } = bed([sq('r1', 'zK5'), cz('q1', 'zK5'), ge('g1', 'zK8', { broken: true }), ...(tank ? [tank] : [])]);
    return act(engine, state, { type: 'test.fire', decl: { units: ['r1'], sw: [], target: 'zK8' }, mode: 'prep' } as never);
  };

  it('a squad firing in the LOS of a crewed AFV within 16 hexes loses its "?" (Case B)', () => {
    const t = run(pz('zA5'));
    expect(concealed(t.state, 'r1')).toBe(false);
    expect(lost(t)).toEqual(['fire']);
  });

  it('a wreck has no crew: "considered broken", it forces no loss, and the "?" is kept', () => {
    const t = run(pz('zA5', { wreck: true }));
    expect(concealed(t.state, 'r1')).toBe(true);
    expect(lost(t)).toEqual([]);
  });

  it('no enemy at all: kept (the base case)', () => {
    expect(concealed(run(null).state, 'r1')).toBe(true);
  });

  it('a Dummy stack moving without Assault Movement in a crewed AFV\'s LOS within 16 hexes is removed (A12.11)', () => {
    const { engine, state } = bed([cz('d1', 'zK5'), cz('d2', 'zK5'), pz('zK9')], { phase: 'MPh' });
    let s = act(engine, state, { type: 'move.start', units: ['d1', 'd2'] } as never).state;
    const t = act(engine, s, { type: 'move.step', to: 'zL5' } as never);
    s = t.state;
    expect((t.events as LoggedEvent[]).some((e) => e.type === 'asl.cz.dummyRemoved')).toBe(true);
    expect(czAt(engine.env(s), 'zL5', 'ru')).toHaveLength(0);
  });
});

describe('A12.1 with A12.34: a hidden Gun in Open Ground and a crewed AFV in its LOS', () => {
  const t34 = (hex: string, tags: PieceSpec['tags'] = {}): PieceSpec => ({ id: 't34', def: 'ru.T34M43', side: 'ru', hex, tags: { vca: 0, ca: 0, ...tags } });
  const pieces = (tank: PieceSpec): PieceSpec[] => [
    { id: 'c1', def: 'ge.228c', side: 'ge', hex: 'zK5', tags: { hip: true } },
    { id: 'g75', def: 'ge.AT75L', side: 'ge', heldBy: 'c1', tags: { ca: 0, hip: true, emplaced: true } },
    tank,
  ];
  it('full ASL: the AFV within 16 hexes takes the Gun out of hiding as a Good Order enemy MMC would (SK4 6.4 sweep)', () => {
    const { engine, state } = bed(pieces(t34('zK9')), { phase: 'MPh' });
    const s = act(engine, state, { type: 'endPhase' } as never).state;
    expect(s.pieces['g75']!.tags['hip']).toBeUndefined();
  });
  it('a wreck does not', () => {
    const { engine, state } = bed(pieces(t34('zK9', { wreck: true })), { phase: 'MPh' });
    const s = act(engine, state, { type: 'endPhase' } as never).state;
    expect(s.pieces['g75']!.tags['hip']).toBe(true);
  });
  it('the Starter Kit: so does the AFV, in Good Order while neither Shocked nor Stunned (SK4 6.4, glossary)', () => {
    const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, testActs];
    for (const [tags, hides] of [[{}, undefined], [{ shock: 'shock' }, true], [{ stun: 'fresh' }, true]] as const) {
      const { engine, state } = bed(pieces(t34('zK9', tags)), { phase: 'MPh', modules: SK });
      const s = act(engine, state, { type: 'endPhase' } as never).state;
      expect(s.pieces['g75']!.tags['hip']).toBe(hides);
    }
  });
});

describe('A12.121 Cases A, E, F: a concealed unit that becomes berserk (A15.4)', () => {
  it('in the LOS of a Good Order enemy ground unit at any range, it loses its "?" (18 hexes)', () => {
    const { engine, state } = bed([sq('r1', 'zA5'), cz('q1', 'zA5'), ge('g1', 'zS5')]);
    const t = act(engine, state, { type: 'test.berserk', unit: 'r1' } as never);
    expect(t.state.pieces['r1']!.tags['berserk']).toBe(true);
    expect(concealed(t.state, 'r1')).toBe(false);
    expect(lost(t)).toEqual(['berserk']);
    expect(czAt(engine.env(t.state), 'zA5', 'ru')).toHaveLength(0);
  });
  it('in no Good Order enemy LOS (Case F has no berserk), it keeps it, though the Concealment Table bars a berserk unit from gaining one (A12.12)', () => {
    const { engine, state } = bed([sq('r1', 'zA5'), cz('q1', 'zA5'), ge('g1', 'zS5', { broken: true })]);
    const t = act(engine, state, { type: 'test.berserk', unit: 'r1' } as never);
    expect(t.state.pieces['r1']!.tags['berserk']).toBe(true);
    expect(concealed(t.state, 'r1')).toBe(true);
    expect(czAt(engine.env(t.state), 'zA5', 'ru')).toHaveLength(1);
  });
  it('a hidden unit is treated as concealed (A12.3): revealed in such a LOS, kept hidden out of it', () => {
    const seen = bed([{ id: 'h1', def: 'ru.447', side: 'ru', hex: 'zA5', tags: { hip: true } }, ge('g1', 'zS5')]);
    expect(act(seen.engine, seen.state, { type: 'test.berserk', unit: 'h1' } as never).state.pieces['h1']!.tags['hip']).toBeUndefined();
    const unseen = bed([{ id: 'h1', def: 'ru.447', side: 'ru', hex: 'zA5', tags: { hip: true } }, ge('g1', 'zS5', { broken: true })]);
    expect(act(unseen.engine, unseen.state, { type: 'test.berserk', unit: 'h1' } as never).state.pieces['h1']!.tags['hip']).toBe(true);
  });
});

describe('A12.121 Cases A, E: a concealed unit that becomes overstacked (A5.1)', () => {
  // Four concealed Russian squads in zA5: overstacked by one squad.
  const four = [sq('r1', 'zA5'), sq('r2', 'zA5'), sq('r3', 'zA5'), sq('r4', 'zA5'), cz('q1', 'zA5')];
  it('in the LOS of a Good Order enemy ground unit at any range (18 hexes), the "?" comes off as soon as it is looked for', () => {
    const { engine, state } = bed([...four, ge('g1', 'zS5'), ge('g2', 'zS6')]);
    const t = act(engine, state, { type: 'test.teleport', id: 'g2', hex: 'zS7' } as never);
    expect(['r1', 'r2', 'r3', 'r4'].map((u) => concealed(t.state, u))).toEqual([false, false, false, false]);
    expect(lost(t)).toEqual(['overstacked']);
  });
  it('a crewed AFV in LOS is such a unit (A12.1)', () => {
    const { engine, state } = bed([...four, pz('zS5'), ge('g2', 'zS6', { broken: true })]);
    const t = act(engine, state, { type: 'test.teleport', id: 'g2', hex: 'zS7' } as never);
    expect(lost(t)).toEqual(['overstacked']);
  });
  it('out of every Good Order enemy LOS it keeps the "?"; three squads are not overstacked', () => {
    const unseen = bed([...four, ge('g1', 'zS5', { broken: true })]);
    expect(lost(act(unseen.engine, unseen.state, { type: 'test.teleport', id: 'g1', hex: 'zS6' } as never))).toEqual([]);
    const three = bed([sq('r1', 'zA5'), sq('r2', 'zA5'), sq('r3', 'zA5'), cz('q1', 'zA5'), ge('g1', 'zS5'), ge('g2', 'zS6')]);
    expect(lost(act(three.engine, three.state, { type: 'test.teleport', id: 'g2', hex: 'zS7' } as never))).toEqual([]);
  });
});

describe('A12.121 Case A: a concealed unit that becomes captured (A20)', () => {
  it('loses its "?" as it is captured; its "?" counter goes with it, so no lone "?" is left behind (A12.11)', () => {
    const { engine, state } = bed([sq('r1', 'zK5', { broken: true }), cz('q1', 'zK5'), ge('g1', 'zK5')]);
    const t = act(engine, state, { type: 'test.capture', unit: 'r1', guard: 'g1' } as never);
    expect(lost(t)).toEqual(['captured']);
    expect(t.state.pieces['r1']!.loc).toEqual({ kind: 'guarded', by: 'g1' });
    expect(czAt(engine.env(t.state), 'zK5', 'ru')).toHaveLength(0);
  });
});

export type { Engine };
