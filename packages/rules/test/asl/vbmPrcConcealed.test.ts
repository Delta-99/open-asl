import { describe, expect, it } from 'vitest';
import type { GameState, RuleModule } from '@asl/engine';
import { VBM, aslConcealmentModules, aslCoreModules, moveState, piecesModule, playerTurnLeftovers, turnModule, type CounterDef, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * ASLRB D6.5: "PRC may unload or Bail Out in an enemy-occupied hex with no special rules or consequences unless they do so
 * from a vehicle in Bypass (A12.151); place a CC counter". A12.151: concealment in the woods is lost only when an Infantry
 * unit "actually attempt[s] to occupy the concealed unit's obstacle and Location". PRC unloading from a vehicle in Bypass go
 * into the obstacle once the First Fire at the CAFP is resolved (D6.5): the concealed enemy there is revealed then.
 */
const MAP: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
MAP['uE4'] = { terrain: 'woods' };
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const X = 'uE4';
const OPEL = { id: 'ge.opel', nationality: 'ge', name: 'Opel 6700', kind: 'vehicle', tracked: false, movementType: 'truck', mp: 28, groundPressure: 'normal', unarmored: true, af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'normal', mg: {}, ceDrm: 0, crewMorale: 7, cvp: 0, pp: 21 } as unknown as CounterDef;

function unloading(concealed: boolean) {
  const pieces: PieceSpec[] = [
    { id: 'v', def: 'ge.opel', side: 'ge', hex: X, tags: { vca: 3, ca: null, [VBM]: `${X}:0:1` } },
    { id: 'g1', def: 'ge.467', side: 'ge', hex: X },
    { id: 'r', def: 'ru.447', side: 'ru', hex: X, tags: concealed ? { concealed: true } : {} },
  ];
  const { engine, state } = makeEngine({
    board: 'u',
    counters: { 'ge.opel': OPEL },
    terrain: MAP,
    scenario: { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [], ssr: [{ module: 'concealment', params: {}, text: 'Concealment' }] } as never,
    modules: ASL,
    startPhase: 'MPh',
    dice: Array(400).fill(3),
    pieces,
  });
  let s: GameState = { ...state, pieces: { ...state.pieces, g1: { ...state.pieces['g1']!, loc: { kind: 'aboard' as const, by: 'v' } } } };
  const passAll = (t: GameState) => {
    for (let d = engine.currentDecision(t); d && d.owner === 'ru'; d = engine.currentDecision(t)) t = act(engine, t, { type: 'defPass' }).state;
    return t;
  };
  s = passAll(act(engine, s, { type: 'vmove.begin', vehicle: 'v' }).state);
  s = passAll(act(engine, s, { type: 'pass.unload', vehicle: 'v', units: ['g1'] }).state);
  return { engine, s, passAll };
}

describe('ASLRB D6.5, A12.151: PRC unloading from a vehicle in Bypass beside a concealed enemy in the woods', () => {
  it('the enemy keeps its "?" during the First Fire at the CAFP; once the PRC are in the woods it is revealed, a CC counter placed', () => {
    const { engine, s: s0, passAll } = unloading(true);
    expect(s0.pieces['g1']!.loc).toEqual({ kind: 'hex', hex: X });
    expect(typeof s0.pieces['g1']!.tags['vbmPrc']).toBe('string');
    expect(s0.pieces['r']!.tags['concealed']).toBe(true);
    // The truck's next expenditure ends that First Fire chance: the squad is in the woods.
    const rr = act(engine, s0, { type: 'vmove.end' });
    let s = passAll(rr.state);
    expect(s.pieces['g1']!.tags['vbmPrc']).toBeUndefined();
    expect(s.pieces['r']!.tags['concealed']).toBeUndefined();
    expect(s.pieces['g1']!.loc).toEqual({ kind: 'hex', hex: X });
    expect(s.hexMarkers[X]?.['cc']).toBe(true);
    // Into the next Player Turn: no leftovers.
    if (moveState(engine.env(s))) s = passAll(act(engine, s, { type: 'move.end' }).state);
    s = playTo(engine, s, 'ru', 'MPh');
    expect(s.turn).toBe(1);
    expect(Object.values(s.pieces).some((p) => p.tags['vbmPrc'] !== undefined)).toBe(false);
    expect(playerTurnLeftovers(s)).toEqual([]);
  });
});
