import { describe, expect, it } from 'vitest';
import type { GameEvent, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, buildAttack, mgLongTargets, piecesModule, turnModule, type CounterDef, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Mandatory Fire Direction (ASLRB A9.4): "MG fire is limited to a 16 hex maximum range unless an Infantry leader (even a 0 or +
 * DRM leader) is directing that fire; moreover, MG attacks vs unconcealed Infantry at a range ≥ 17 hexes treat those Infantry
 * as concealed unless they are broken/berserk/overstacked [EXC: A CMG/IFE ...]". The A12.14 EX: a leader-directed Russian HMG at
 * 18 hexes attacks a 4-6-7 with 1½ FP (6 × ½ Long Range × ½ "treated as Concealed") and a vehicle at 3 FP "since the concealment
 * penalty of Mandatory Fire Direction only applies vs Infantry". B30.7: no halving vs the contents of a pillbox. Open ground of
 * board u: uA5 to uS5 is 18 hexes.
 */

const MODS: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const RU_GE: Partial<ScenarioDef> = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const COUNTERS: Record<string, CounterDef> = {
  'ru.HMG': { id: 'ru.HMG', nationality: 'ru', kind: 'sw', type: 'HMG', fp: 6, range: 16, pp: 5, rof: 3, b: 11, repair: 3 } as CounterDef,
};
const game = (pieces: PieceSpec[], dice: number[] = [3, 4]) => makeEngine({ board: 'u', scenario: RU_GE, modules: MODS, counters: COUNTERS, startPhase: 'PFPh', dice, pieces });
const attacks = (events: GameEvent[]) => events.filter((e) => e.type === 'sk1.fire.attack').map((e) => e.payload as Record<string, unknown>);
const russians = (extra: PieceSpec[] = []): PieceSpec[] => [
  { id: 'r', def: 'ru.447', side: 'ru', hex: 'uA5' },
  { id: 'hmg', def: 'ru.HMG', side: 'ru', heldBy: 'r' },
  { id: 'L', def: 'ru.L81', side: 'ru', hex: 'uA5' },
  ...extra,
];

describe('Mandatory Fire Direction (ASLRB A9.4)', () => {
  it('the A12.14 EX: 6 FP at 18 hexes, directed, is 1½ FP vs a 4-6-7 (Long Range and "treated as concealed")', () => {
    const { engine, state } = game(russians([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uS5' }]));
    const r = act(engine, state, { type: 'fire', decl: { units: [], sw: ['hmg'], target: 'uS5', directors: ['L'] } });
    const a = attacks(r.events)[0]!;
    expect(a['fp']).toBe(3);
    expect(a['mgLong']).toMatchObject({ targets: ['g'], fp: 1.5 });
  });

  it('undirected it may not fire beyond 16 hexes; a 0 leader directs it as well as a -1', () => {
    const { engine, state } = game([...russians([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uS5' }]).filter((p) => p.id !== 'L'), { id: 'L0', def: 'ru.L61', side: 'ru', hex: 'uA5' }]);
    const env = engine.env(state);
    expect(env.query('fire.illegal', { decl: { units: [], sw: ['hmg'], target: 'uS5' }, mode: 'prep', side: 'ru' }, null)).toMatch(/16 hexes/);
    expect(env.query('fire.illegal', { decl: { units: [], sw: ['hmg'], target: 'uS5', directors: ['L0'] }, mode: 'prep', side: 'ru' }, null)).toBeNull();
  });

  it('a vehicle is attacked at the Long Range FP alone (A12.14 EX: "only applies vs Infantry")', () => {
    const { engine, state } = game(russians([{ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uS5', tags: { vca: 0, ca: 0, ce: true } }]));
    const env = engine.env(state);
    expect(mgLongTargets(env, buildAttack(env, { units: [], sw: ['hmg'], target: 'uS5', directors: ['L'] }, 'prep', 'ru'))).toEqual([]);
  });

  it('an overstacked stack is attacked at full FP; one squad fewer and it is treated as concealed (A9.4, A5.1)', () => {
    const four = ['g1', 'g2', 'g3', 'g4'].map((id): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex: 'uS5' }));
    const over = game(russians(four));
    const env = over.engine.env(over.state);
    expect(mgLongTargets(env, buildAttack(env, { units: [], sw: ['hmg'], target: 'uS5', directors: ['L'] }, 'prep', 'ru'))).toEqual([]);
    const ok = game(russians(four.slice(0, 3)));
    const env2 = ok.engine.env(ok.state);
    expect(mgLongTargets(env2, buildAttack(env2, { units: [], sw: ['hmg'], target: 'uS5', directors: ['L'] }, 'prep', 'ru'))).toEqual(['g1', 'g2', 'g3']);
  });

  it('a berserk unit is attacked at full FP: "unless they are broken/berserk/overstacked" (A9.4, A15.4)', () => {
    const { engine, state } = game(russians([{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'uS5', tags: { berserk: true } }, { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uS5' }]));
    const env = engine.env(state);
    expect(mgLongTargets(env, buildAttack(env, { units: [], sw: ['hmg'], target: 'uS5', directors: ['L'] }, 'prep', 'ru'))).toEqual(['g2']);
  });

  it('the contents of a pillbox are not treated as concealed (B30.7; Q&A [K33] to A9.4 & B30.7)', () => {
    const { engine, state } = game(russians([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uS5' }]));
    const s: GameState = { ...state, pieces: { ...state.pieces, g: { ...state.pieces['g']!, loc: { kind: 'hex', hex: 'uS5', sub: 'pb' } } } };
    const env = engine.env(s);
    expect(env.query('fire.mgLongFull', { attack: buildAttack(env, { units: [], sw: ['hmg'], target: 'uS5:pb', directors: ['L'] }, 'prep', 'ru'), unit: 'g' }, false)).toBe(true);
  });

  it('the Starter Kit keeps its own text: an overstacked target is never exempt (no full ASL module)', () => {
    const four = ['g1', 'g2', 'g3', 'g4'].map((id): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex: 'uS5' }));
    const sk = makeEngine({ board: 'u', scenario: RU_GE, modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules], counters: COUNTERS, startPhase: 'PFPh', pieces: russians(four) });
    const env = sk.engine.env(sk.state);
    expect(env.query('fire.mgLongFull', { attack: buildAttack(env, { units: [], sw: ['hmg'], target: 'uS5', directors: ['L'] }, 'prep', 'ru'), unit: 'g1' }, false)).toBe(false);
  });
});

describe('Sustained Fire by a lone SMC (ASLRB A9.3)', () => {
  it('a SMC\'s MG marked First Fire may not fire again alone; with a second SMC firing it with him it may (A9.12)', () => {
    const GE_RU: Partial<ScenarioDef> = { ...RU_GE, firstSide: 'ge' };
    const pieces: PieceSpec[] = [
      { id: 'L', def: 'ru.L81', side: 'ru', hex: 'uA5' },
      { id: 'mg', def: 'ru.LMG', side: 'ru', heldBy: 'L', tags: { fire: 'first' } },
      { id: 'L2', def: 'ru.L91', side: 'ru', hex: 'uA5' },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uC5' },
    ];
    const asl = makeEngine({ board: 'u', scenario: GE_RU, modules: MODS, counters: COUNTERS, startPhase: 'MPh', pieces });
    const q = (engine: typeof asl.engine, s: GameState, decl: Record<string, unknown>) => engine.env(s).query('fire.illegal', { decl: decl as never, mode: 'subsequentFirst', side: 'ru', moving: ['g'] }, null);
    expect(q(asl.engine, asl.state, { units: [], sw: ['mg'], target: 'uC5' })).toMatch(/lone SMC cannot use Sustained Fire/);
    expect(q(asl.engine, asl.state, { units: [], sw: ['mg'], target: 'uC5', mgHelpers: { mg: 'L2' } })).toBeNull();
    // The Starter Kit has no such rule.
    const sk = makeEngine({ board: 'u', scenario: GE_RU, modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules], counters: COUNTERS, startPhase: 'MPh', pieces });
    expect(q(sk.engine, sk.state, { units: [], sw: ['mg'], target: 'uC5' })).toBeNull();
  });
});
