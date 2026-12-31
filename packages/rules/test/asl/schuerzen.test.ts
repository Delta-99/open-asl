import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { SZ_LOST, SZ_LOST_EVENT, aslCoreModules, aslSchuerzenModule, hasSchuerzen, piecesModule, playerTurnLeftovers, szProtects, turnModule, type CounterDef, type HexTerrainSpec, type ScenarioDef, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS as FX, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Schuerzen (ASLRB D11.2-D11.23): a HEAT To Kill DR against a Target Facing they protect (hull sides; turret sides and rear,
 * or the superstructure sides of a non-turreted AFV) doubles its lower dr; none before July 1943 nor without the SSR; lost
 * on entering woods, a building or rubble except along a road hexside or a previously placed TB, kept in Bypass.
 * Board u: K5 woods with a road out to K4, L4 a stone building, all else Open Ground.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules, aslSchuerzenModule];
const PZ = FX['ge.pzivf2'] as VehicleDef;
const COUNTERS: Record<string, CounterDef> = {
  'ge.pzsz': { ...PZ, id: 'ge.pzsz', schuerzen: true },
  'ge.stgsz': { ...PZ, id: 'ge.stgsz', turret: 'NT', schuerzen: true },
  'am.BAZ44': { id: 'am.BAZ44', nationality: 'am', kind: 'sw', type: 'BAZ', fp: 8, range: 4, pp: 1, x: 11, latw: { th: [11, 9, 8, 7, 4], tk: 16 } },
};
const TERRAIN: Record<string, HexTerrainSpec> = { uK5: { terrain: 'woods' }, uL4: { terrain: 'building-stone', buildingId: 'u-T9' } };
const scenario = (over: Partial<ScenarioDef> = {}): Partial<ScenarioDef> => ({
  firstSide: 'am',
  sides: [
    { side: 'am', name: 'American', nationality: 'am', elr: 3 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
  ],
  date: 'August 1944',
  month: 8,
  ssr: [{ module: 'schuerzen', params: { side: 'ge' }, text: '' }],
  ...over,
});
const far: PieceSpec[] = [
  { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uA1' },
  { id: 'afar', def: 'am.666', side: 'am', hex: 'uY1' },
];
const bed = (pieces: PieceSpec[], opts: { phase?: string; dice?: number[]; scenario?: Partial<ScenarioDef>; roads?: [string, string][] } = {}) =>
  makeEngine({ board: 'u', terrain: TERRAIN, scenario: scenario(opts.scenario), modules: ASL, startPhase: opts.phase ?? 'PFPh', pieces: [...pieces, ...far], counters: COUNTERS, dice: opts.dice ?? [], ...(opts.roads ? { roadHexsides: opts.roads } : {}) });
const evs = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const tank = (def = 'ge.pzsz', vca = 0, hex = 'uM5', tags: Record<string, string | number | boolean> = {}): PieceSpec => ({ id: 'pz', def, side: 'ge', hex, tags: { vca, ca: vca, ...tags } });
const baz: PieceSpec[] = [
  { id: 's', def: 'am.666', side: 'am', hex: 'uM7' },
  { id: 'b', def: 'am.BAZ44', side: 'am', heldBy: 's' },
];

/** The bazooka's HEAT shot at the tank, hitting on To Hit dice `th` with To Kill dice `tk`: the `sk3.toKill` payload. */
function shoot(def: string, vca: number, th: [number, number], tk: [number, number], opts: { scenario?: Partial<ScenarioDef>; tags?: Record<string, string | number | boolean> } = {}) {
  const { engine, state } = bed([tank(def, vca, 'uM5', opts.tags), ...baz], { dice: [...th, ...tk, ...Array<number>(40).fill(3)], ...(opts.scenario ? { scenario: opts.scenario } : {}) });
  const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'b', target: 'uM5', targetType: 'VTT' } });
  const k = evs(r, 'sk3.toKill')[0];
  if (!k) throw new Error(`no To Kill: ${JSON.stringify(evs(r, 'sk2.ordnance.shot')[0])}`);
  return k as { facing: string; location: string; dr: [number, number]; rolled?: [number, number]; result: string };
}

describe('D11.2 which Target Facings Schuerzen protect', () => {
  it('turreted: hull and turret sides, turret rear; non-turreted: the sides only; never the front', () => {
    expect(szProtects(true, 'hull', 'side')).toBe(true);
    expect(szProtects(true, 'turret', 'side')).toBe(true);
    expect(szProtects(true, 'turret', 'rear')).toBe(true);
    expect(szProtects(true, 'hull', 'rear')).toBe(false);
    expect(szProtects(true, 'hull', 'front')).toBe(false);
    expect(szProtects(false, 'turret', 'side')).toBe(true);
    expect(szProtects(false, 'turret', 'rear')).toBe(false);
  });
});

describe('D11.23 a HEAT To Kill DR against a protected facing doubles its lower dr', () => {
  it('a hull hit on a side: the lower dr (2) doubled, 2+5 counting as 4+5; a hull hit on the front or rear: unchanged', () => {
    const seen = new Set<string>();
    for (let vca = 0; vca < 6; vca++) {
      // The colored dr (the second) not below the white: a hull hit (C3.9).
      const k = shoot('ge.pzsz', vca, [1, 2], [2, 5]);
      expect(k.location).toBe('hull');
      seen.add(k.facing);
      if (k.facing === 'side') {
        expect(k.dr).toEqual([4, 5]);
        expect(k.rolled).toEqual([2, 5]);
      } else {
        expect(k.dr).toEqual([2, 5]);
        expect(k.rolled).toBeUndefined();
      }
    }
    expect([...seen].sort()).toEqual(['front', 'rear', 'side']);
  });

  it('a turret rear hit on a turreted AFV is protected; on a non-turreted one it is not', () => {
    const rear = (def: string) => [0, 1, 2, 3, 4, 5].map((v) => shoot(def, v, [2, 1], [5, 2])).find((k) => k.facing === 'rear' && k.location === 'turret')!;
    expect(rear('ge.pzsz').dr).toEqual([5, 4]);
    expect(rear('ge.stgsz').dr).toEqual([5, 2]);
  });

  it('a Dud is judged on the dice rolled (6+6); none without the SSR, before July 1943, or once lost', () => {
    const side = (opts: Parameters<typeof shoot>[4] = {}, tk: [number, number] = [2, 5]) => [0, 1, 2, 3, 4, 5].map((v) => shoot('ge.pzsz', v, [1, 2], tk, opts)).find((k) => k.facing === 'side')!;
    expect(side({}, [6, 6]).result).toBe('dud');
    expect(side({ scenario: { ssr: [] } }).dr).toEqual([2, 5]);
    expect(side({ scenario: { date: 'June 1943', month: 6 } }).dr).toEqual([2, 5]);
    expect(side({ scenario: { date: 'July 1943', month: 7 } }).dr).toEqual([4, 5]);
    expect(side({ tags: { [SZ_LOST]: true } }).dr).toEqual([2, 5]);
  });

  it('only the SSR side and its listed counters; a counter without "Sz" never', () => {
    const { engine, state } = bed([tank('ge.pzivf2'), { id: 'p2', def: 'ge.pzsz', side: 'ge', hex: 'uN5' }]);
    const env = engine.env(state);
    expect(hasSchuerzen(env, state.pieces['pz'])).toBe(false);
    expect(hasSchuerzen(env, state.pieces['p2'])).toBe(true);
    const listed = bed([tank('ge.pzsz'), { id: 'p2', def: 'ge.stgsz', side: 'ge', hex: 'uN5' }], { scenario: { ssr: [{ module: 'schuerzen', params: { side: 'ge', defs: ['ge.stgsz'] }, text: '' }] } });
    expect(hasSchuerzen(listed.engine.env(listed.state), listed.state.pieces['pz'])).toBe(false);
    expect(hasSchuerzen(listed.engine.env(listed.state), listed.state.pieces['p2'])).toBe(true);
  });
});

describe('D11.22 Schuerzen lost on entering woods, a building or rubble', () => {
  const GE_FIRST = { firstSide: 'ge' };
  const moving = (hex: string, opts: { roads?: [string, string][]; dice?: number[] } = {}) => {
    const g = bed([tank('ge.pzsz', 0, hex)], { phase: 'MPh', scenario: GE_FIRST, ...opts });
    const s = act(g.engine, g.state, { type: 'vmove.start', vehicle: 'pz' }).state;
    return { engine: g.engine, s };
  };
  /** Turn to face `to` if needed and step into it. */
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

  it('entering woods outright: lost (lasting); entering Open Ground: kept', () => {
    const { engine, s } = moving('uK6');
    const open = stepTo(engine, s, 'uJ6');
    expect(open.state.pieces['pz']!.tags[SZ_LOST]).toBeUndefined();
    const r = stepTo(engine, s, 'uK5');
    expect((r.state.pieces['pz']!.loc as { hex?: string }).hex).toBe('uK5');
    expect(r.state.pieces['pz']!.tags[SZ_LOST]).toBe(true);
    expect(evs(r, SZ_LOST_EVENT)[0]).toMatchObject({ vehicle: 'pz', hex: 'uK5' });
  });

  it('entering a building: lost; crossing a road hexside into the woods: kept', () => {
    // The building's entry Bog Check rolls a colored 3: no cellar and no rubble (ASLRB B23.41).
    const b = moving('uL5', { dice: Array<number>(10).fill(3) });
    const r = stepTo(b.engine, b.s, 'uL4');
    const at = r.state.pieces['pz']!.loc as { hex?: string };
    expect(at.hex).toBe('uL4');
    expect(r.state.pieces['pz']!.tags[SZ_LOST]).toBe(true);
    const road = moving('uK4', { roads: [['uK4', 'uK5']] });
    const r2 = stepTo(road.engine, road.s, 'uK5');
    expect((r2.state.pieces['pz']!.loc as { hex?: string }).hex).toBe('uK5');
    expect(r2.state.pieces['pz']!.tags[SZ_LOST]).toBeUndefined();
  });

  it('setting up in the woods keeps them; lost ones stay lost into the next Player Turn, nothing left over', () => {
    const g = bed([tank('ge.pzsz', 0, 'uK5')], { phase: 'MPh', scenario: GE_FIRST });
    expect(hasSchuerzen(g.engine.env(g.state), g.state.pieces['pz'])).toBe(true);
    const { engine, s } = moving('uK6');
    const r = stepTo(engine, s, 'uK5');
    let t = r.state;
    expect((t.pieces['pz']!.loc as { hex?: string }).hex).toBe('uK5');
    t = playTo(engine, t, 'am', 'MPh');
    expect(playerTurnLeftovers(t)).toEqual([]);
    t = playTo(engine, t, 'ge', 'MPh');
    expect(t.pieces['pz']!.tags[SZ_LOST]).toBe(true);
    expect(hasSchuerzen(engine.env(t), t.pieces['pz'])).toBe(false);
    // It moves on normally.
    const st = act(engine, t, { type: 'vmove.start', vehicle: 'pz' }).state;
    expect(engine.legalActions(st, 'ge').some((a) => a.type === 'move.step')).toBe(true);
  });
});
