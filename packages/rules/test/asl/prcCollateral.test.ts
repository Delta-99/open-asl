import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, vulnerablePrcOf, type CounterDef, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS as BASE, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * General Collateral Attacks on Riders (ASLRB D.8, D.8B, D6.23): Infantry fire on a BU AFV leaves the AFV unaffected but
 * attacks its Riders with the same Final DR, each Rider as if the only target; a Rider pinned or broken Bails Out (D6.24);
 * the Riders of every vehicle in the Location are attacked. The fixture IFT's 8 column reads 3 as a KIA, 6 a 2MC, 7 a 1MC,
 * 9 a PTC.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const RU_GE: Partial<ScenarioDef> = { date: 'June 1944', firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const COUNTERS: Record<string, CounterDef> = { 'ge.pzivf2': { ...BASE['ge.pzivf2']!, riders: 'class' } as CounterDef };

const setup = (extra: PieceSpec[] = [], riders: Record<string, string> = { g: 'tk' }, wall = false) => {
  const { engine, state } = makeEngine({
    ...(wall ? { hexsideTerrain: [{ a: 'uQ5', b: 'uQ6', kind: 'wall' as const }] } : {}),
    board: 'u',
    scenario: RU_GE,
    modules: ASL,
    counters: COUNTERS,
    startPhase: 'PFPh',
    terrain: { uQ5: { terrain: 'open' }, uQ6: { terrain: 'open' }, uQ7: { terrain: 'open' } },
    pieces: [
      { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'uQ5', tags: { vca: 3, ca: 3 } },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' },
      { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uQ7' },
      { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uQ7' },
      ...extra,
    ],
  });
  const pieces = { ...state.pieces };
  for (const [u, v] of Object.entries(riders)) pieces[u] = { ...pieces[u]!, loc: { kind: 'aboard', by: v, as: 'rider' } };
  return { engine, s: { ...state, pieces } as GameState };
};
const fire8 = (engine: Engine, s: GameState, dice: number[]) => {
  engine.forceDice(...dice);
  return act(engine, s, { type: 'fire', decl: { units: ['r1', 'r2'], sw: [], target: 'uQ5' } });
};
const resultsOf = (events: { type: string; payload: unknown }[], unit: string) =>
  events.filter((e) => e.type === 'sk1.fire.result' && (e.payload as { unit: string }).unit === unit).map((e) => (e.payload as { result: { kind: string; n?: number } }).result);

describe('D.8B, D6.23: Infantry fire on an AFV with Riders', () => {
  it('the BU AFV is unaffected; its Rider takes a 1MC on the same DR 7, passes and stays aboard', () => {
    const { engine, s } = setup();
    expect(vulnerablePrcOf(engine.env(s), 'tk')).toEqual(['g']);
    const r = fire8(engine, s, [3, 4, 2, 2]);
    expect(resultsOf(r.events, 'tk')).toEqual([{ kind: 'none' }]);
    expect(r.events.find((e) => e.type === 'asl.prc.collateral')?.payload).toMatchObject({ vehicle: 'tk', kind: 'general', column: 8, dr: 7, units: ['g'] });
    expect(resultsOf(r.events, 'g')).toEqual([{ kind: 'MC', n: 1 }]);
    expect(r.state.pieces['g']!.loc).toEqual({ kind: 'aboard', by: 'tk', as: 'rider' });
  });

  it('a Rider broken by it Bails Out (D6.23): beneath the AFV, NMC, and is in the hex next Player Turn', () => {
    const { engine, s } = setup();
    // 1MC on 5,5 fails: broken. The Bail Out NMC on 2,2 holds.
    const r = fire8(engine, s, [3, 4, 5, 5, 2, 2]);
    expect(r.events.some((e) => e.type === 'asl.riders.bailOut')).toBe(true);
    expect(r.state.pieces['g']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    expect(r.state.pieces['g']!.tags['broken']).toBe(true);
    const next = playTo(engine, r.state, 'ge', 'MPh');
    expect(next.pieces['g']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    expect(next.pieces['g']!.tags['riderBailOut']).toBeUndefined();
  });

  it('a KIA eliminates the Rider; no Collateral Attack reaches a Rider whose vehicle is a wreck', () => {
    const { engine, s } = setup();
    const r = fire8(engine, s, [1, 2]);
    expect(r.state.pieces['g']!.loc.kind).toBe('eliminated');
    const w = setup();
    const wrecked: GameState = { ...w.s, pieces: { ...w.s.pieces, tk: { ...w.s.pieces['tk']!, tags: { ...w.s.pieces['tk']!.tags, wreck: true } } } };
    expect(vulnerablePrcOf(w.engine.env(wrecked), 'tk')).toEqual([]);
  });

  it('D.8B: the Riders of every AFV in the Location take the same attack', () => {
    const { engine, s } = setup([{ id: 'tk2', def: 'ge.pzivf2', side: 'ge', hex: 'uQ5', tags: { vca: 3, ca: 3 } }, { id: 'g2', def: 'ge.247', side: 'ge', hex: 'uQ5' }], { g: 'tk', g2: 'tk2' });
    const r = fire8(engine, s, [3, 5, 2, 2, 2, 2]);
    const hit = r.events.filter((e) => e.type === 'asl.prc.collateral').map((e) => e.payload as { vehicle: string; units: string[]; dr: number });
    expect(hit.map((h) => [h.vehicle, h.units, h.dr])).toEqual([['tk', ['g'], 8], ['tk2', ['g2'], 8]]);
    expect(resultsOf(r.events, 'g')).toEqual([{ kind: 'NMC' }]);
    expect(resultsOf(r.events, 'g2')).toEqual([{ kind: 'NMC' }]);
  });

  it('B9.36: behind a wall the Rider takes no wall TEM ("the vehicle (but not its PRC)")', () => {
    const { engine, s } = setup([], { g: 'tk' }, true);
    // DR 6 on the 8 column: a 2MC with no TEM (it would be a 1MC at +1).
    const r = fire8(engine, s, [2, 4, 1, 1]);
    expect(resultsOf(r.events, 'g')).toEqual([{ kind: 'MC', n: 2 }]);
  });
});
