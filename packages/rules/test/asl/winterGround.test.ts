import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import {
  aslCoreModules,
  crossesDrift,
  cushionedHe,
  mistDrm,
  moveState,
  piecesModule,
  secretBogStep,
  secretBogs,
  secretBogText,
  turnModule,
  vehicleWeatherMp,
  winterCamoActive,
  type HexTerrainSpec,
} from '../../src';
import { weatherEc } from '../../src/asl/wind';
import { snowfallChange } from '../../src/asl/winterCamouflage';
import { WEATHER_EXT, weatherOf } from '../../src/sk1/weather';
import { deepSnowAtFactors, deepSnowMineColumn, deepSnowMineDrm } from '../../src/asl/winterGround';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { vehicleEntryCost } from '../../src/sk3/vehicleMove';
import { residualFpLeft } from '../../src/sk1/fire';
import { COUNTERS, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Mud (ASLRB E3.6), Ground Snow (E3.72), Deep Snow (E3.73), Drifts (E3.75), Falling Snow (E3.71, E3.711) and Winter
 * Camouflage (E3.712), with the secret Bog DR of D8.23 and the D8.21 ground lines.
 * - E3.9: weather MF/MP are added per hexside after the COT; E3.64 Mud +½ MF / +1 MP into Open Ground; E3.723 snow +1 MF per
 *   level; E3.724 non-tracked +1 MP (halftracks too), sledges none; E3.733 Deep Snow +½ MF [EXC: woods/building/rubble] and
 *   E3.7331 tracked +1 / non-tracked +2 MP; plowed roads (by SSR) waive them.
 * - D8.23: one secret Bog DR and dr per MPh; the vehicle bogs in the dr-th hex if the DR (with its Bog DRM there) is ≥ 12.
 * - E3.752: a Drift takes all MF/MP and is a hedge; a vehicle crossing makes a Bog Check and bogs in the Drift counter's hex.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const COL = ['yN2', 'yN3', 'yN4', 'yN5', 'yN6', 'yN7', 'yN8'];
const OPEN: Record<string, HexTerrainSpec> = Object.fromEntries(COL.map((h) => [h, { terrain: 'open' }]));
const ROAD: Record<string, HexTerrainSpec> = { yM2: { terrain: 'open', features: ['road'] }, yM3: { terrain: 'open', features: ['road'] }, yM4: { terrain: 'open', features: ['road'] } };
const PAVED: Record<string, HexTerrainSpec> = { yM2: { terrain: 'open', features: ['road', 'road:paved'] }, yM3: { terrain: 'open', features: ['road', 'road:paved'] }, yM4: { terrain: 'open', features: ['road', 'road:paved'] } };
const ROAD_SIDES: [string, string][] = [['yM2', 'yM3'], ['yM3', 'yM4']];

type Ground = 'normal' | 'mud' | 'snow' | 'deepSnow';
interface Opts {
  ground?: Ground;
  sky?: 'fallingSnow';
  terrain?: Record<string, HexTerrainSpec>;
  ssr?: { module: string; params?: unknown }[];
  dice?: number[];
  startPhase?: string;
  counters?: Record<string, unknown>;
}
function game(pieces: PieceSpec[], o: Opts = {}) {
  return makeEngine({
    pieces: [...pieces, { id: 'far', def: 'ge.467', side: 'ge', hex: 'yA10' }],
    terrain: { ...OPEN, ...ROAD, ...o.terrain },
    roadHexsides: ROAD_SIDES,
    modules: ASL,
    startPhase: o.startPhase ?? 'MPh',
    ...(o.dice ? { dice: o.dice } : {}),
    counters: { 'x.sledge': { ...COUNTERS['ge.opel']!, id: 'x.sledge', name: 'Sledge', sledge: true } as never, ...((o.counters ?? {}) as Record<string, never>) },
    scenario: {
      firstSide: 'am',
      ssr: (o.ssr ?? []).map((s) => ({ module: s.module, params: s.params as never, text: s.module })),
      weather: { ground: o.ground ?? 'normal', ...(o.sky ? { sky: o.sky } : {}), wind: { from: 'W', force: 'calm' } } as never,
    },
  });
}
function pass(engine: Engine, s: GameState): GameState {
  let n = s;
  while (engine.currentDecision(n)?.kind === 'firstFire') n = act(engine, n, { type: 'defPass', side: engine.currentDecision(n)!.owner }).state;
  return n;
}
const step = (engine: Engine, s: GameState, to: string) => pass(engine, act(engine, pass(engine, s), { type: 'move.step', to }).state);
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as Action);
};
/** The MF a 6-6-6 spends to go from `from` to `to`. */
function mfInto(o: Opts, from: string, to: string): number {
  const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: from }], o);
  let s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
  s = step(engine, s, to);
  return moveState(engine.env(s))!.spent['a']!;
}
/** The MP a vehicle spends to go from `from` to `to`, its Start MP left out. */
function mpInto(def: string, o: Opts, from: string, to: string): number {
  const { engine, state } = game([{ id: 'v', def, side: 'am', hex: from, tags: { vca: 3, ca: 3 } }], o);
  let s = act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state;
  const before = moveState(engine.env(s))!.spent['v'] ?? 0;
  s = step(engine, s, to);
  return moveState(engine.env(s))!.spent['v']! - before;
}
const ev = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);

describe('E3.64, E3.723, E3.733: Infantry MF', () => {
  it('Mud: +½ MF into Open Ground, none into woods', () => {
    expect(mfInto({ ground: 'mud' }, 'yN3', 'yN4')).toBe(1.5);
    expect(mfInto({ ground: 'mud', terrain: { yN4: { terrain: 'woods' } } }, 'yN3', 'yN4')).toBe(2);
  });
  it('Deep Snow: +½ MF into Open Ground, none into woods or a building', () => {
    expect(mfInto({ ground: 'deepSnow' }, 'yN3', 'yN4')).toBe(1.5);
    expect(mfInto({ ground: 'deepSnow', terrain: { yN4: { terrain: 'woods' } } }, 'yN3', 'yN4')).toBe(2);
  });
  it('Ground Snow: no extra on the level, +1 MF per level climbed', () => {
    expect(mfInto({ ground: 'snow' }, 'yN3', 'yN4')).toBe(1);
    const hill = { yN4: { terrain: 'open', elevation: 1 } };
    expect(mfInto({ ground: 'snow', terrain: hill }, 'yN3', 'yN4') - mfInto({ terrain: hill }, 'yN3', 'yN4')).toBe(1);
  });
  it('Deep Snow along a plowed road: no extra MF (E3.733)', () => {
    const plowed = [{ module: 'plowed-roads', params: { hexes: ['yM2', 'yM3', 'yM4'] } }];
    expect(mfInto({ ground: 'deepSnow', ssr: plowed }, 'yM3', 'yM4')).toBe(1);
    expect(mfInto({ ground: 'deepSnow' }, 'yM3', 'yM4')).toBe(1.5);
  });
  it('the road bonus: in Mud only along paved roads; in snow only along plowed ones', () => {
    const bonus = (o: Opts) => {
      const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yM2' }], o);
      const s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
      return engine.env(s).query('move.roadBonusStep', { ms: moveState(engine.env(s))!, to: 'yM3' }, true);
    };
    expect(bonus({})).toBe(true);
    expect(bonus({ ground: 'mud' })).toBe(false);
    expect(bonus({ ground: 'mud', terrain: PAVED })).toBe(true);
    expect(bonus({ ground: 'snow' })).toBe(false);
    expect(bonus({ ground: 'snow', ssr: [{ module: 'plowed-roads', params: { hexes: ['yM2', 'yM3', 'yM4'] } }] })).toBe(true);
  });
  it('Deep Snow turns brush into Open Ground (B12.6)', () => {
    const { engine, state } = game([], { ground: 'deepSnow', terrain: { yN4: { terrain: 'brush' } } });
    expect(engine.env(state).query('hex.terrain', { hex: 'yN4' }, 'brush')).toBe('open');
  });
});

describe('E3.64, E3.724, E3.7331: vehicle MP', () => {
  it('per vehicle and ground: tracked, halftrack, truck, sledge', () => {
    const mp = (def: string, ground: Ground) => {
      const { engine, state } = game([{ id: 'v', def, side: 'am', hex: 'yN3' }], { ground });
      return vehicleWeatherMp(engine.env(state), 'v', 'yN3', 'yN4');
    };
    expect([mp('ru.T34M43', 'snow'), mp('ge.spw2511', 'snow'), mp('ge.opel', 'snow'), mp('x.sledge', 'snow')]).toEqual([0, 1, 1, 0]);
    expect([mp('ru.T34M43', 'deepSnow'), mp('ge.spw2511', 'deepSnow'), mp('x.sledge', 'deepSnow')]).toEqual([1, 2, 0]);
    expect([mp('ru.T34M43', 'mud'), mp('ge.opel', 'mud')]).toEqual([1, 1]);
  });
  it('an unarmored truck along a road in Ground Snow pays the minimum 1 MP Road Entry cost, not ½ (E3.724, D2.16)', () => {
    const road = (ground: Ground) => {
      const { engine, state } = game([{ id: 'v', def: 'ge.opel', side: 'am', hex: 'yM2' }], { ground });
      return vehicleEntryCost(engine.env(state), state.pieces['v']!, 'yM2', 'yM3', { viaRoad: true });
    };
    expect(road('normal')).toBe(0.5);
    // One MP Road Entry, plus E3.724's one extra MP per hexside for a non-tracked vehicle.
    expect(road('snow')).toBe(2);
  });
  it('a truck leaving the map in Deep Snow pays its column rate plus the snow (A2.51, E3.9)', () => {
    const off = (ground: Ground) => {
      const { engine, state } = game([{ id: 'v', def: 'ge.opel', side: 'am', hex: 'yA1' }], { ground });
      const env = engine.env(state);
      const map = (env as unknown as { statics: { map: { offboard: (e: string) => { id: string }[]; offboardNeighbors: (o: string) => { onboard: string[] } } } }).statics.map;
      const o = map.offboard('N,E,S,W').find((x) => map.offboardNeighbors(x.id).onboard.includes('yA1'))!.id;
      return vehicleEntryCost(env, state.pieces['v']!, 'yA1', o, { viaRoad: false });
    };
    expect(off('deepSnow') - off('normal')).toBe(2);
  });
  it('a T-34 into Open Ground in Deep Snow pays one MP more than on a clear day', () => {
    expect(mpInto('ru.T34M43', { ground: 'deepSnow', dice: [1, 1, 1] }, 'yN3', 'yN4') - mpInto('ru.T34M43', {}, 'yN3', 'yN4')).toBe(1);
  });
});

describe('E3.62, E3.63, E3.722, E3.731, E3.732: fire, Entrenching and mines', () => {
  it('Entrenching: +1 in Mud, +2 in snow', () => {
    const drm = (ground: Ground) => {
      const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yN3' }], { ground });
      return engine.env(state).query('entrench.drm', { loc: 'yN3', unit: 'a' }, 0);
    };
    expect([drm('normal'), drm('mud'), drm('snow'), drm('deepSnow')]).toEqual([0, 1, 2, 2]);
  });
  it('HE in Open Ground: +1 in Mud and Deep Snow, not in woods, not an Air Burst', () => {
    const he = (ground: Ground, target: string, airBurst = false) => {
      const { engine, state } = game([], { ground, terrain: { yN5: { terrain: 'woods' } } });
      const attack = { mode: 'prep', side: 'am', target, parts: [], targets: [], hindrance: 0, ordnance: { ammo: 'HE', airBurst } } as never;
      return engine
        .env(state)
        .explain('fire.drm', { attack }, 0)
        .trace.some((t) => t.id === 'asl.winter.heCushion' && !t.suppressedBy && t.before !== t.after);
    };
    expect([he('mud', 'yN4'), he('deepSnow', 'yN4'), he('snow', 'yN4'), he('mud', 'yN5'), he('mud', 'yN4', true)]).toEqual([true, true, false, false, false]);
    const { engine, state } = game([], { ground: 'deepSnow' });
    expect(cushionedHe(engine.env(state), 'yN4')).toBe(true);
  });
  it('the Residual FP such an HE attack leaves is one IFT column less (E3.62, E3.731, A8.26)', () => {
    const bonus = (ground: Ground, target: string, airBurst = false) => {
      const { engine, state } = game([], { ground, terrain: { yN5: { terrain: 'woods' } } });
      const attack = { mode: 'first', side: 'am', target, parts: [], targets: [], hindrance: 0, ordnance: { ammo: 'HE', airBurst } } as never;
      const env = engine.env(state);
      return [env.query('fire.residualBonus', { target, attack }, 0), env.query('fire.residualBonus', { target, ordnance: { ammo: 'HE', airBurst } }, 0)];
    };
    expect([bonus('mud', 'yN4'), bonus('deepSnow', 'yN4'), bonus('snow', 'yN4'), bonus('mud', 'yN5'), bonus('normal', 'yN4')]).toEqual([[-1, -1], [-1, -1], [0, 0], [0, 0], [0, 0]]);
    const { engine, state } = game([], { ground: 'mud' });
    // A 12-column HE hit leaves 6; one column less is 4.
    expect([residualFpLeft(engine.env(state), 12, 0), residualFpLeft(engine.env(state), 12, 0, -1)]).toEqual([6, 4]);
  });
  it('Deep Snow minefields: half A-P FP, +1 DRM, A-T one factor less', () => {
    const { engine, state } = game([], { ground: 'deepSnow' });
    const env = engine.env(state);
    expect([deepSnowMineColumn(env, 12), deepSnowMineDrm(env), deepSnowAtFactors(env, 2)]).toEqual([6, 1, 1]);
    const clear = game([], {}).engine.env(game([], {}).state);
    expect([deepSnowMineColumn(clear, 12), deepSnowMineDrm(clear), deepSnowAtFactors(clear, 2)]).toEqual([12, 0, 2]);
  });
  it('Manhandling: the +3 Mud row in Deep Snow too, unless along a plowed road (C10.3, E3.7332)', () => {
    const mud = (o: Opts, from: string, to: string) => {
      const { engine, state } = game([{ id: 'c', def: 'ge.228c', side: 'ge', hex: from }, { id: 'g', def: 'ge.AA88L', side: 'ge', heldBy: 'c' }], o);
      return engine
        .env(state)
        .explain('manhandle.drm', { gun: 'g', units: ['c'], from, to, cost: 1 }, 0)
        .trace.some((t) => t.id === 'asl.manhandle.mud' && !t.suppressedBy && t.before !== t.after);
    };
    const plowed = [{ module: 'plowed-roads', params: { hexes: ['yM2', 'yM3', 'yM4'] } }];
    expect([mud({ ground: 'deepSnow' }, 'yN3', 'yN4'), mud({ ground: 'deepSnow', ssr: plowed }, 'yM2', 'yM3'), mud({ ground: 'snow' }, 'yN3', 'yN4')]).toEqual([true, false, false]);
  });
  it('EC by the weather, no dr: Mud, Wet, Snow, Moist', () => {
    const ec = (o: Opts) => {
      const { engine, state } = game([], o);
      return weatherEc(engine.env(state));
    };
    expect([ec({ ground: 'mud' }), ec({ ground: 'snow' }), ec({ ground: 'deepSnow' }), ec({ sky: 'fallingSnow' }), ec({})]).toEqual(['mud', 'wet', 'snow', 'moist', null]);
  });
});

describe('E3.711, E3.712: Falling Snow and Winter Camouflage', () => {
  it('Falling Snow is Mist: +1 at 7-12 hexes, +2 at 13-18; the Starter Kit +1 from six hexes is not used', () => {
    expect([6, 7, 12, 13, 18, 19].map((r) => mistDrm(r))).toEqual([0, 1, 1, 2, 2, 3]);
    const { engine, state } = game([], { sky: 'fallingSnow' });
    const attack = (dist: number) => ({ mode: 'prep', side: 'am', target: 'yN4', parts: [{ piece: 'far', firer: 'far', kind: 'inherent', hex: 'yA10', range: dist, dist, fp: 6 }], targets: [], hindrance: 0 }) as never;
    const live = (dist: number) =>
      engine
        .env(state)
        .explain('fire.drm', { attack: attack(dist) }, 0)
        .trace.filter((t) => !t.suppressedBy && t.before !== t.after)
        .map((t) => t.id);
    expect(live(6)).not.toContain('sk1.weather.fallingSnow');
    expect(live(6)).not.toContain('asl.snow.mist');
    expect(live(13)).toContain('asl.snow.mist');
    expect(engine.env(state).query('fire.drm', { attack: attack(13) }, 0)).toBe(2);
  });
  it('E3.71: the Wind Change DR stops the snowfall on ≤ 3, starts it again on ≥ 10, and makes it heavier once on ≥ 10 while it falls', () => {
    const at = (sky: string, intense = false, o: Opts = { sky: 'fallingSnow' }) => {
      const { engine, state } = game([], o);
      const w = { ...weatherOf(engine.env(state)), sky, ...(intense ? { intense: true } : {}) };
      return engine.env({ ...state, ext: { ...state.ext, [WEATHER_EXT]: w } } as GameState);
    };
    expect(snowfallChange(at('fallingSnow'), 3)).toMatchObject({ sky: 'overcast' });
    expect(snowfallChange(at('fallingSnow'), 4)).toBeNull();
    expect(snowfallChange(at('overcast'), 10)).toMatchObject({ sky: 'fallingSnow' });
    expect(snowfallChange(at('overcast'), 9)).toBeNull();
    expect(snowfallChange(at('fallingSnow'), 11)).toMatchObject({ sky: 'fallingSnow', intense: true });
    expect(snowfallChange(at('fallingSnow', true), 12)).toBeNull();
    expect(snowfallChange(at('fallingSnow', true), 2)).toEqual(expect.not.objectContaining({ intense: true }));
    // No snowfall to begin with, or an SSR's own snowfall DR: the Wind Change DR leaves the sky alone.
    expect(snowfallChange(at('clear', false, {}), 11)).toBeNull();
    expect(snowfallChange(at('fallingSnow', false, { sky: 'fallingSnow', ssr: [{ module: 'weather-dr', params: { sky: 'fallingSnow', startOn: 10, stopOn: 3 } }] }), 3)).toBeNull();
    // Heavier: +1 at six hexes or less, one more beyond.
    expect([6, 7, 13].map((r) => mistDrm(r, true))).toEqual([1, 2, 3]);
  });
  it('E3.71 in play: a Wind Change DR of 3 at the start of the RPh stops the snow', () => {
    const { engine, state } = game([], { sky: 'fallingSnow', startPhase: 'RPh', dice: [1, 2, ...Array(40).fill(4)] });
    expect(weatherOf(engine.env(state)).sky).toBe('overcast');
  });
  it('Winter Camouflage by SSR: +1 vs Infantry fired on beyond eight hexes in snow, not with a positive TEM; -1 Concealment dr', () => {
    const o: Opts = { ground: 'snow', ssr: [{ module: 'winter-camouflage', params: { side: 'am' } }], terrain: { yN5: { terrain: 'woods' } } };
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yN4' }, { id: 'w', def: 'am.666', side: 'am', hex: 'yN5' }], o);
    const env = engine.env(state);
    expect(winterCamoActive(env, 'a')).toBe(true);
    expect(winterCamoActive(env, 'far')).toBe(false);
    const drm = (unit: string, target: string, dist: number) => env.query('fire.unitDrm', { unit, attack: { mode: 'prep', side: 'ge', target, parts: [{ piece: 'far', firer: 'far', kind: 'inherent', hex: 'yA10', range: dist, dist, fp: 4 }], targets: [unit], hindrance: 0 } as never }, 0);
    expect([drm('a', 'yN4', 8), drm('a', 'yN4', 9), drm('w', 'yN5', 9)]).toEqual([0, 1, 0]);
    const clear = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yN4' }], { ...o, ground: 'normal' });
    expect(winterCamoActive(clear.engine.env(clear.state), 'a')).toBe(false);
  });
});

describe('A24.1, E3.734: vehicular smoke', () => {
  it('a PzIVF2 in Open Ground may use its smoke dispenser and grenades in clear weather, not in Mud or Deep Snow', () => {
    const offered = (ground: Ground) => {
      const { engine, state } = game([{ id: 'v', def: 'ge.pzivf2', side: 'am', hex: 'yN3', tags: { vca: 3, ca: 3 } }], { ground });
      const s = act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state;
      const types = engine.legalActions(s, 'am').map((a) => a.type);
      return { smoke: types.includes('vmove.smoke'), grenades: types.includes('vmove.grenades'), why: engine.env(s).query('vehicle.smokeIllegal', { vehicle: 'v', defending: false }, null) };
    };
    expect(offered('normal')).toMatchObject({ smoke: true, why: null });
    for (const g of ['mud', 'deepSnow'] as const) expect(offered(g)).toMatchObject({ smoke: false, grenades: false, why: expect.stringMatching(/E3\.734/) });
  });
});

describe('D8.21, D8.23: Bog in Mud and Deep Snow', () => {
  it('the ground lines: +1 Mud (none on a paved road), +2 in Deep Snow (none on a plowed road)', () => {
    const drm = (o: Opts, hex: string) => {
      const { engine, state } = game([{ id: 't', def: 'ru.T34M43', side: 'am', hex: 'yN3' }], o);
      return engine.env(state).query('vehicle.bogDrm', { vehicle: 't', hex, halfMp: false }, 0);
    };
    const base = drm({}, 'yN4');
    expect(drm({ ground: 'mud' }, 'yN4') - base).toBe(1);
    expect(drm({ ground: 'mud', terrain: PAVED }, 'yM3') - base).toBe(0);
    expect(drm({ ground: 'deepSnow' }, 'yN4') - base).toBe(2);
    expect(drm({ ground: 'deepSnow', ssr: [{ module: 'plowed-roads', params: { hexes: ['yM2', 'yM3', 'yM4'] } }] }, 'yM3') - base).toBe(0);
    // D8.21 "Ground is specified as soft" by SSR: +1, not on a paved road; in Mud it is the same one line, not two.
    const soft = [{ module: 'soft-ground' }];
    expect(drm({ ssr: soft }, 'yN4') - base).toBe(1);
    expect(drm({ ssr: soft, terrain: PAVED }, 'yM3') - base).toBe(0);
    expect(drm({ ssr: soft, ground: 'mud' }, 'yN4') - base).toBe(1);
  });

  it('a secret DR of 10 and dr 2 in Mud: the T-34 (+1 normal ground pressure, +1 Mud) bogs in the second hex and stops', () => {
    const { engine, state } = game([{ id: 't', def: 'ru.T34M43', side: 'am', hex: 'yN2', tags: { vca: 3, ca: 3 } }], { ground: 'mud', dice: [6, 4, 2] });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 't' }).state;
    s = step(engine, s, 'yN3');
    const rec = secretBogs(engine.env(s))['t']!;
    expect(rec).toMatchObject({ side: 'ge', dr: [6, 4], d: 2, count: 1 });
    expect(s.pieces['t']!.tags['bog']).toBeUndefined();
    const r = act(engine, pass(engine, s), { type: 'move.step', to: 'yN4' });
    s = pass(engine, r.state);
    expect(s.pieces['t']!.tags['bog']).toBe('bogged');
    expect(s.pieces['t']!.loc).toEqual({ kind: 'hex', hex: 'yN4' });
    expect(ev(r.events, 'asl.secretBog.revealed')[0]).toMatchObject({ vehicle: 't', bogged: true, hex: 'yN4' });
    expect(secretBogs(engine.env(s))['t']).toBeUndefined();
    expect(check(engine, s, { type: 'move.step', to: 'yN5' })).not.toBeNull();
  });

  it('a DR too low: no Bog, and the record is revealed and gone when the move ends; the next Player Turn the vehicle moves normally', () => {
    const { engine, state } = game([{ id: 't', def: 'ru.T34M43', side: 'am', hex: 'yN2', tags: { vca: 3, ca: 3 } }], { ground: 'mud', dice: [2, 2, 1] });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 't' }).state;
    s = step(engine, s, 'yN3');
    s = step(engine, s, 'yN4');
    expect(s.pieces['t']!.tags['bog']).toBeUndefined();
    expect(secretBogs(engine.env(s))['t']).toBeDefined();
    const stop = act(engine, pass(engine, s), { type: 'vmove.stop' });
    s = pass(engine, stop.state);
    const events = [...stop.events];
    if (moveState(engine.env(s))) {
      const end = act(engine, s, { type: 'vmove.end' });
      events.push(...end.events);
      s = pass(engine, end.state);
    }
    expect(ev(events, 'asl.secretBog.revealed')[0]).toMatchObject({ vehicle: 't', bogged: false, dr: [2, 2], d: 1 });
    expect(s.ext['asl.secretBog']).toBeUndefined();
    s = playTo(engine, s, 'am', 'MPh');
    s = act(engine, s, { type: 'vmove.start', vehicle: 't' }).state;
    s = step(engine, s, 'yN5');
    expect(s.pieces['t']!.loc).toEqual({ kind: 'hex', hex: 'yN5' });
  });

  it('a Water Obstacle hex (entered only by an amphibian, afloat) is not a hex "which can cause such a Bog result"', () => {
    const { engine, state } = game([], { ground: 'mud', terrain: { yN3: { terrain: 'pond', elevation: -1 } } });
    expect(secretBogStep(engine.env(state), 'yN2', 'yN3')).toBe(false);
    expect(secretBogStep(engine.env(state), 'yN3', 'yN4')).toBe(true);
  });
  it('none in clear weather, nor along a paved road in Mud', () => {
    const { engine, state } = game([{ id: 't', def: 'ru.T34M43', side: 'am', hex: 'yN2', tags: { vca: 3, ca: 3 } }], {});
    let s = act(engine, state, { type: 'vmove.start', vehicle: 't' }).state;
    s = step(engine, s, 'yN3');
    expect(secretBogs(engine.env(s))).toEqual({});
    const p = game([{ id: 't', def: 'ru.T34M43', side: 'am', hex: 'yM2', tags: { vca: 3, ca: 3 } }], { ground: 'mud', terrain: PAVED });
    s = act(p.engine, p.state, { type: 'vmove.start', vehicle: 't' }).state;
    s = step(p.engine, s, 'yM3');
    expect(secretBogs(p.engine.env(s))).toEqual({});
  });
});

describe('E3.752: Drifts', () => {
  const DRIFT = { module: 'drifts', params: { hexsides: [['yN4', 'yN5']] } };
  it('a hedge hexside obstacle for LOS', () => {
    const { engine, state } = game([], { ground: 'deepSnow', ssr: [DRIFT] });
    const env = engine.env(state);
    expect(env.query('los.hexsides', {}, []).some((o) => o.id === 'drift:yN4|yN5' && o.kind === 'hedge')).toBe(true);
    expect(crossesDrift(env, 'yN4', 'yN5')).toBe(true);
    expect(crossesDrift(env, 'yN3', 'yN4')).toBe(false);
  });
  it('Infantry cross only fresh, at all their MF; not after spending MF', () => {
    const fresh = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yN4' }], { ground: 'deepSnow', ssr: [DRIFT] });
    let s = act(fresh.engine, fresh.state, { type: 'move.start', units: ['a'] }).state;
    expect(check(fresh.engine, s, { type: 'move.step', to: 'yN5' })).toBeNull();
    s = step(fresh.engine, s, 'yN5');
    expect(s.pieces['a']!.loc).toMatchObject({ kind: 'hex', hex: 'yN5' });
    const ms = moveState(fresh.engine.env(s));
    if (ms) expect(ms.spent['a']).toBe(ms.allowance['a']);
    const tired = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yN3' }], { ground: 'deepSnow', ssr: [DRIFT] });
    s = act(tired.engine, tired.state, { type: 'move.start', units: ['a'] }).state;
    s = step(tired.engine, s, 'yN4');
    expect(check(tired.engine, s, { type: 'move.step', to: 'yN5' })).toMatch(/E3\.752/);
  });
  it('the crossing costs exactly ALL the MF, Deep Snow\'s ½ MF not added on top; no Double Time after it (A4.5 "cost of entry is all")', () => {
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yN4' }], { ground: 'deepSnow', ssr: [DRIFT] });
    let s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
    s = step(engine, s, 'yN5');
    const ms = moveState(engine.env(s))!;
    expect(ms.spent['a']).toBe(ms.allowance['a']);
    expect(check(engine, s, { type: 'move.doubleTime', units: ['a'] })).toMatch(/ALL its MF \(a Drift crossing, E3\.752\).*ASLRB A4\.5/);
    expect(engine.legalActions(s, 'am').some((a) => a.type === 'move.doubleTime')).toBe(false);
    // A unit that has not crossed may still declare it.
    const other = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yN2' }], { ground: 'deepSnow', ssr: [DRIFT] });
    let o = act(other.engine, other.state, { type: 'move.start', units: ['a'] }).state;
    o = step(other.engine, o, 'yN3');
    expect(check(other.engine, o, { type: 'move.doubleTime', units: ['a'] })).toBeNull();
    // The next Player Turn the unit moves normally.
    s = act(engine, s, { type: 'move.end' }).state;
    s = playTo(engine, s, 'am', 'MPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    expect(check(engine, s, { type: 'move.start', units: ['a'] })).toBeNull();
  });
  it('D8.23: bogged by the Drift\'s own Bog Check, the secret Bog DR is revealed as moot, not as "no Bog"', () => {
    const { engine, state } = game([{ id: 't', def: 'ru.T34M43', side: 'am', hex: 'yN4', tags: { vca: 3, ca: 3 } }], { ground: 'deepSnow', ssr: [DRIFT], dice: [1, 1, 2, 6, 6, ...Array(40).fill(1)] });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 't' }).state;
    const events: GameEvent[] = [];
    const r = act(engine, s, { type: 'move.step', to: 'yN5' });
    events.push(...r.events);
    s = pass(engine, r.state);
    if (moveState(engine.env(s))) {
      const end = act(engine, s, { type: 'vmove.end' });
      events.push(...end.events);
      s = pass(engine, end.state);
    }
    expect(s.pieces['t']!.tags['bog']).toBe('bogged');
    const reveals = ev(events, 'asl.secretBog.revealed');
    expect(reveals.length).toBe(1);
    // The secret DR 2 (dr 2: the second hex) did not bog it; the Drift's Bog Check (DR 12) did.
    expect(reveals[0]).toMatchObject({ bogged: false, moot: true });
    expect(secretBogText(engine.env(s), reveals[0] as never)).not.toMatch(/: no Bog/);
    expect(s.ext['asl.secretBog']).toBeUndefined();
  });
  it('a vehicle the secret Bog DR bogged as it crossed makes no second, Drift Bog Check', () => {
    const { engine, state } = game([{ id: 't', def: 'ru.T34M43', side: 'am', hex: 'yN4', tags: { vca: 3, ca: 3 } }], { ground: 'deepSnow', ssr: [DRIFT], dice: [6, 6, 1, ...Array(40).fill(1)] });
    const s = act(engine, state, { type: 'vmove.start', vehicle: 't' }).state;
    const r = act(engine, s, { type: 'move.step', to: 'yN5' });
    expect(r.state.pieces['t']!.tags['bog']).toBe('bogged');
    expect(ev(r.events, 'asl.secretBog.revealed')[0]).toMatchObject({ bogged: true });
    expect(ev(r.events, 'sk3.vehicle.bog')).toEqual([]);
  });
  it('a vehicle crossing makes a Bog Check; bogged, it stays in the Drift counter hex', () => {
    const { engine, state } = game([{ id: 't', def: 'ru.T34M43', side: 'am', hex: 'yN4', tags: { vca: 3, ca: 3 } }], { ground: 'snow', ssr: [DRIFT], dice: [6, 6] });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 't' }).state;
    s = step(engine, s, 'yN5');
    expect(s.pieces['t']!.tags['bog']).toBe('bogged');
    expect(s.pieces['t']!.loc).toEqual({ kind: 'hex', hex: 'yN4' });
  });
});
