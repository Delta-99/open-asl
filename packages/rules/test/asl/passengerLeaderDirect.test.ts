import { describe, expect, it } from 'vitest';
import type { Engine, GameState, QueryEnv, RuleModule } from '@asl/engine';
import { VBM, aslCoreModules, hexPixel, piecesModule, statics, turnModule, vehicleMgDefs, type CounterDef, type FireDeclaration, type FireMode, type HexTerrainSpec, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * ASLRB D6.65: a CE Passenger leader directs the fire of the other Passengers in his halftrack and, unless the halftrack
 * "has entered a new hex/hexside or been in Motion during that phase", of other units in the hex. "The leader cannot direct
 * fire to a target out of his LOS even if the target is in LOS of other units in the hex—a situation that can occur when
 * the leader's halftrack is in Bypass (because his LOS must be traced from the vehicle's CAFP ...)". Q&A [BRTG] to A7.53,
 * A10.7 & D6.65: a Passenger leader modifies Passenger-only fire, not a Passenger/LVT AAMG Fire Group.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GE_RU = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const MAP: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
MAP['uE4'] = { terrain: 'woods' };
const X = 'uE4';
const MG_COUNTERS: Record<string, CounterDef> = Object.fromEntries(vehicleMgDefs(COUNTERS['ge.spw2511'] as VehicleDef).map((d) => [d.id, d as CounterDef]));

type Dir = 'N' | 'S' | 'NE' | 'NW' | 'SE' | 'SW';
function step(env: QueryEnv, hex: string, d: Dir): string {
  const map = statics(env).map;
  const c = hexPixel(map.hex(hex)!.cube);
  const want = { N: [0, -1], S: [0, 1], NE: [1, -1], NW: [-1, -1], SE: [1, 1], SW: [-1, 1] }[d];
  return map.neighbors(hex).find((h) => {
    const p = hexPixel(map.hex(h)!.cube);
    return Math.sign(Math.round(p.x - c.x)) === want[0] && Math.sign(Math.round(p.y - c.y)) === want[1];
  })!;
}
const walk = (env: QueryEnv, hex: string, ...ds: Dir[]) => ds.reduce((h, d) => step(env, h, d), hex);

const game = (extra: PieceSpec[], vTags: Record<string, unknown>, phase = 'PFPh') =>
  makeEngine({
    board: 'u',
    terrain: MAP,
    scenario: GE_RU,
    modules: ASL,
    counters: MG_COUNTERS,
    startPhase: phase,
    dice: Array(400).fill(4),
    pieces: [
      { id: 'ht', def: 'ge.spw2511', side: 'ge', hex: X, tags: { vca: 3, ce: true, ...vTags } } as PieceSpec,
      { id: 'p', def: 'ge.467', side: 'ge', aboard: 'ht' },
      { id: 'pl', def: 'ge.L81', side: 'ge', aboard: 'ht' },
      { id: 'f', def: 'ge.467', side: 'ge', hex: X },
      ...extra,
    ],
  });
const illegal = (engine: Engine, s: GameState, decl: Partial<FireDeclaration>, target: string, mode: FireMode = 'prep') =>
  engine.env(s).query('fire.illegal', { decl: { units: [], sw: [], target, ...decl } as FireDeclaration, mode, side: 'ge' }, null);

describe('ASLRB D6.65: what a Passenger leader directs', () => {
  it('in a halftrack in Bypass he may not direct the squad on foot at a target the obstacle hides from his CAFP; he may at one his CAFP sees, and from the hex centre at both', () => {
    const env0 = game([], {}).engine.env(game([], {}).state);
    const seen = walk(env0, X, 'S', 'S');
    const hidden = walk(env0, X, 'NW', 'N');
    const enemy: PieceSpec[] = [{ id: 'a', def: 'ru.447', side: 'ru', hex: seen }, { id: 'b', def: 'ru.447', side: 'ru', hex: hidden }];
    const { engine, state } = game(enemy, { [VBM]: `${X}:0:1` });
    expect(illegal(engine, state, { units: ['f'], directors: ['pl'] }, seen)).toBeNull();
    expect(illegal(engine, state, { units: ['f'], directors: ['pl'] }, hidden)).toMatch(/out of his LOS from his vehicle's CAFP.*D6\.65/);
    // The squad on foot fires there undirected.
    expect(illegal(engine, state, { units: ['f'] }, hidden)).toBeNull();
    const centre = game(enemy, {});
    expect(illegal(centre.engine, centre.state, { units: ['f'], directors: ['pl'] }, hidden)).toBeNull();
    // Played into the next Player Turn: the leader directs the squad's Prep Fire at the seen target, and all is clear after.
    let s = act(engine, state, { type: 'fire', decl: { units: ['f'], sw: [], target: seen, directors: ['pl'] } } as never).state;
    s = playTo(engine, s, 'ge', 'PFPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    expect(s.turn).toBe(2);
    expect(s.pieces['f']!.tags['fire']).toBeUndefined();
    expect(s.pieces['pl']!.tags['fire']).toBeUndefined();
  });

  it('once his halftrack has entered a new hex this MPh he directs no unit outside it; he still directs its Passengers', () => {
    const { engine, state } = game([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uE7' }], {}, 'MPh');
    expect(illegal(engine, state, { units: ['f'], directors: ['pl'] }, 'uE7', 'bounding')).not.toMatch(/D6\.65/);
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'ht' }).state;
    for (let d = engine.currentDecision(s); d && d.owner === 'ru'; d = engine.currentDecision(s)) s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.step', to: 'uE5' }).state;
    for (let d = engine.currentDecision(s); d && d.owner === 'ru'; d = engine.currentDecision(s)) s = act(engine, s, { type: 'defPass' }).state;
    const f = { ...s, pieces: { ...s.pieces, f: { ...s.pieces['f']!, loc: { kind: 'hex' as const, hex: 'uE5' } } } };
    expect(illegal(engine, f, { units: ['f'], directors: ['pl'] }, 'uE7', 'bounding')).toMatch(/entered a new hex\/hexside.*D6\.65/);
    expect(illegal(engine, f, { units: ['p'], directors: ['pl'] }, 'uE7', 'bounding') ?? '').not.toMatch(/D6\.65/);
  });

  it('Q&A to A7.53, A10.7 & D6.65: he directs his fellow Passengers but not their Fire Group with an LVT4\'s AAMG', () => {
    const LVT4 = {
      id: 'am.LVT4', nationality: 'am', name: 'LVT4', kind: 'vehicle', tracked: true, pp: 39, mp: 12, redMp: true, groundPressure: 'low',
      af: { hull: { front: 1, side: 0, rear: 0 }, turret: { front: 1, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'large', mg: { aamg: 6 }, cs: 7,
      waterMp: 3, amphibious: 'amphibian', openTopped: true, rampPassengers: true, riders: 'smcOnly', ceDrm: 2, crewMorale: 7, cvp: 0,
    } as unknown as VehicleDef;
    const counters: Record<string, CounterDef> = Object.fromEntries([LVT4, ...vehicleMgDefs(LVT4)].map((d) => [d.id, d as CounterDef]));
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: { firstSide: 'am', sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] },
      modules: ASL,
      counters,
      startPhase: 'PFPh',
      terrain: { uQ5: { terrain: 'open' }, uQ6: { terrain: 'open' }, uQ7: { terrain: 'open' } },
      pieces: [
        { id: 'lvt', def: 'am.LVT4', side: 'am', hex: 'uQ5', tags: { vca: 0, ce: true } },
        { id: 'a', def: 'am.666', side: 'am', aboard: 'lvt' },
        { id: 'al', def: 'am.L91', side: 'am', aboard: 'lvt' },
        { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ7' },
      ] as PieceSpec[],
    });
    const aamg = Object.values(state.pieces).find((p) => p.loc.kind === 'held' && p.loc.by === 'lvt' && p.id.includes('aamg'))!.id;
    // Faced so the AAMG bears on the target.
    const facedAs = (vca: number): GameState => ({ ...state, pieces: { ...state.pieces, lvt: { ...state.pieces['lvt']!, tags: { ...state.pieces['lvt']!.tags, vca } } } });
    const ask = (s: GameState, decl: Partial<FireDeclaration>) => engine.env(s).query('fire.illegal', { decl: { units: [], sw: [], target: 'uQ7', ...decl } as FireDeclaration, mode: 'prep', side: 'am' }, null);
    const s = facedAs([0, 1, 2, 3, 4, 5].find((vca) => !ask(facedAs(vca), { sw: [aamg] }))!);
    const q = (decl: Partial<FireDeclaration>) => ask(s, decl);
    expect(q({ units: ['a'], directors: ['al'] })).toBeNull();
    expect(q({ units: ['a'], sw: [aamg] })).toBeNull();
    expect(q({ units: ['a'], sw: [aamg], directors: ['al'] })).toMatch(/directs only the MGs of a CE Carrier or armored halftrack/);
  });
});
