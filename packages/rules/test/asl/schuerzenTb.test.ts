import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { RUBBLE_EXT, SZ_LOST, SZ_LOST_EVENT, TB_EXT, aslCoreModules, aslSchuerzenModule, piecesModule, sideToward, statics, turnModule, type CounterDef, type HexTerrainSpec, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS as FX, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * D11.22: "All Schuerzen are automatically lost if the AFV enters rubble or a building/woods obstacle unless on a
 * previously placed TB or while crossing a road hexside". The paths beside plain woods and buildings: a woods hex entered
 * along a Trail Break already placed there (B13.421), rubble entered outright, and rubble entered along its TB (B24.71).
 * Board u: K5 woods, J6 Open Ground under fallen stone rubble; the tank moves from K6.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, aslSchuerzenModule];
const COUNTERS: Record<string, CounterDef> = { 'ge.pzsz': { ...(FX['ge.pzivf2'] as VehicleDef), id: 'ge.pzsz', schuerzen: true } };
const TERRAIN: Record<string, HexTerrainSpec> = { uK5: { terrain: 'woods' } };
const far: PieceSpec[] = [
  { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uA1' },
  { id: 'afar', def: 'am.666', side: 'am', hex: 'uY1' },
];

function moving(ext: Record<string, unknown>) {
  const g = makeEngine({
    board: 'u',
    terrain: TERRAIN,
    scenario: { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'am', name: 'American', nationality: 'am', elr: 3 }], date: 'August 1944', month: 8, ssr: [{ module: 'schuerzen', params: { side: 'ge' }, text: '' }] },
    modules: ASL,
    startPhase: 'MPh',
    counters: COUNTERS,
    // Every Bog Check passes on 3s.
    dice: Array<number>(40).fill(3),
    pieces: [{ id: 'pz', def: 'ge.pzsz', side: 'ge', hex: 'uK6', tags: { vca: 0, ca: 0 } }, ...far],
  });
  const s0: GameState = { ...g.state, ext: { ...g.state.ext, ...ext } };
  return { engine: g.engine, s: act(g.engine, s0, { type: 'vmove.start', vehicle: 'pz' }).state };
}
/** The TB of `hex` across its hexsides toward `a` and `b` (`sideToward` numbering). */
const tbOf = (engine: Engine, s: GameState, hex: string, a: string, b: string): [number, number] => {
  const map = statics(engine.env(s)).map;
  return [sideToward(map, hex, a)!, sideToward(map, hex, b)!];
};
const stepTo = (engine: Engine, state: GameState, to: string) => {
  let s = state;
  for (let vca = 0; vca < 6 && !engine.legalActions(s, 'ge').some((a) => a.type === 'move.step' && a['to'] === to); vca++) {
    const turn = engine.legalActions(s, 'ge').find((a) => a.type === 'vmove.turn' && a['vca'] === vca);
    if (turn) s = act(engine, s, turn as Omit<Action, 'decisionId' | 'side'>).state;
  }
  const step = engine.legalActions(s, 'ge').find((a) => a.type === 'move.step' && a['to'] === to);
  if (!step) throw new Error(`no step to ${to}`);
  return act(engine, s, step as Omit<Action, 'decisionId' | 'side'>);
};
const hexOf = (s: GameState) => (s.pieces['pz']!.loc as { hex?: string }).hex;

describe('D11.22: Schuerzen and Trail Breaks, and rubble', () => {
  it('entering rubble outright: lost, and they stay lost into the next Player Turn', () => {
    const { engine, s } = moving({ [RUBBLE_EXT]: { uJ6: { from: 0, kind: 'stone' } } });
    const r = stepTo(engine, s, 'uJ6');
    expect(hexOf(r.state)).toBe('uJ6');
    expect(r.state.pieces['pz']!.tags[SZ_LOST]).toBe(true);
    expect(r.events.find((e) => e.type === SZ_LOST_EVENT)?.payload).toMatchObject({ vehicle: 'pz', hex: 'uJ6' });
    const next = playTo(engine, r.state, 'ge', 'MPh');
    expect(next.pieces['pz']!.tags[SZ_LOST]).toBe(true);
  });

  it('entering rubble along a TB placed there before ("unless on a previously placed TB"): kept', () => {
    const g = moving({});
    const tb = tbOf(g.engine, g.s, 'uJ6', 'uK6', 'uI6');
    const { engine, s } = moving({ [RUBBLE_EXT]: { uJ6: { from: 0, kind: 'stone' } }, [TB_EXT]: { uJ6: [tb] } });
    const r = stepTo(engine, s, 'uJ6');
    expect(hexOf(r.state)).toBe('uJ6');
    expect(r.state.pieces['pz']!.tags[SZ_LOST]).toBeUndefined();
  });
});
