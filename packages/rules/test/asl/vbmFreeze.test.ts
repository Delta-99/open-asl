import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { VBM, aslCoreModules, fortCounters, piecesModule, turnModule, type CounterDef, type FortPlacement, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { makeEngine, type PieceSpec } from '../fixtures';

/*
 * A7.212 Target Selection Limits with D2.36 (a vehicle in Bypass "actually occupies the hex containing the obstacle it is
 * Bypassing"): a German AFV in Bypass of a woods hex confines the Russian squad in that hex to attacks on its own Location.
 * Board u's grid, the woods in uE4 as in the D2.321 EX.
 */
const MAP: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
MAP['uE4'] = { terrain: 'woods' };
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const forts: RuleModule = {
  id: 'test.forts',
  install(r) {
    r.action<Action & { fortSide: string; counters: FortPlacement[] }>({
      type: 'test.fortPlace',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        const n = fortCounters(ctx).length;
        ctx.emit('asl.fort.placed', { side: a.fortSide, counters: a.counters.map((c, i) => ({ ...c, id: `${a.fortSide}.fort${n + i + 1}`, side: a.fortSide })) });
      },
    });
  },
};
const ASL: RuleModule[] = [...SK, ...aslCoreModules, forts];
const GE_FIRST = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const X = 'uE4';
// Along the south-east hexside (0), its CAFP the south-east corner (1): VCA 3 (between south and south-west), on along the hexside.
const AT = `${X}:0:1`;


const game = (opts: { pieces?: PieceSpec[]; def?: string; tags?: Record<string, unknown>; phase?: string; terrain?: Record<string, HexTerrainSpec>; asl?: boolean; counters?: Record<string, CounterDef> } = {}) =>
  makeEngine({
    board: 'u',
    ...(opts.counters ? { counters: opts.counters } : {}),
    terrain: { ...MAP, ...opts.terrain },
    scenario: GE_FIRST,
    modules: opts.asl === false ? SK : ASL,
    startPhase: opts.phase ?? 'PFPh',
    dice: Array(400).fill(3),
    pieces: [{ id: 'v', def: opts.def ?? 'ge.psw2341', side: 'ge', hex: X, tags: { vca: 3, ca: 3, [VBM]: AT, ...opts.tags } } as PieceSpec, ...(opts.pieces ?? [])],
  });

describe('ASLRB A7.212 with D2.36: an enemy vehicle in Bypass holds the units of the hex it Bypasses', () => {
  const pieces: PieceSpec[] = [
    { id: 'r', def: 'ru.447', side: 'ru', hex: X },
    { id: 'g', def: 'ge.467', side: 'ge', hex: 'uG4' },
  ];
  const fireAt = (engine: Engine, s: GameState, target: string) => engine.validate(s, { type: 'fire', decl: { units: ['r'], sw: [], target }, side: 'ru', decisionId: engine.currentDecision(s)!.id } as never);

  it('the squad in the woods may fire only into its own Location while the German AFV Bypasses it', () => {
    const { engine, state } = game({ pieces, phase: 'DFPh' });
    expect(engine.currentDecision(state)!.owner).toBe('ru');
    expect(fireAt(engine, state, 'uG4')).toMatch(/enemy unit is in its hex/);
    expect(fireAt(engine, state, X)).toBeNull();
  });

  it('with the AFV gone the squad fires where it likes', () => {
    const { engine, state } = game({ pieces, phase: 'DFPh' });
    const s = { ...state, pieces: { ...state.pieces, v: { ...state.pieces['v']!, loc: { kind: 'hex' as const, hex: 'uA1' } } } };
    expect(fireAt(engine, s, 'uG4')).toBeNull();
  });
});
