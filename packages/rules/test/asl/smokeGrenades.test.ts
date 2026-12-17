import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import {
  SMOKE12,
  SMOKE58,
  WIND_EXT,
  aslCoreModules,
  ffmoApplies,
  inSmoke,
  moveState,
  piecesModule,
  sideToward,
  smoke12Counters,
  smoke58Counters,
  smokeDrmAt,
  smokeEntryIllegal,
  smokeInsideBuilding,
  smokeTargets,
  smokeWindRefusal,
  statics,
  turnModule,
  windOf,
  type FireAttackCtx,
  type HexTerrainSpec,
  type LosTrace,
} from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { RU_VS_GE, act, makeEngine, testMap, type PieceSpec } from '../fixtures';

/*
 * SMOKE grenades by Location and the height of every SMOKE counter (ASLRB A24.1, A24.11, A24.2, A24.4, A24.6, A24.7,
 * A24.8). Board u's grid with synthetic buildings: the Two Story House K4–K5 (level 1, an inherent stairwell in each hex),
 * a three-level house L3, and open ground elsewhere.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const MAP = testMap({}, 'u');
const side = (a: string, b: string) => sideToward(MAP, a, b)!;
const TWO = { upper: 1 as const, stairwell: 'inherent' as const };
/** K4–K5, one building across their shared hexside (its depiction crosses it: neither side is open to Bypass). */
const HOUSE: Record<string, HexTerrainSpec> = {
  uK4: { terrain: 'building-stone', buildingId: 'u-B16', building: TWO, obstacleHeight: 1.5, bypassBlocked: [side('uK4', 'uK5')] },
  uK5: { terrain: 'building-stone', buildingId: 'u-B16', building: TWO, obstacleHeight: 1.5, bypassBlocked: [side('uK5', 'uK4')] },
};
const outside = MAP.neighbors('uK4').find((h) => !HOUSE[h])!;

function game(pieces: PieceSpec[], opts: { terrain?: Record<string, HexTerrainSpec>; dice?: number[]; asl?: boolean; hexMarkers?: Record<string, Record<string, unknown>>; startPhase?: string; wind?: Record<string, unknown> } = {}) {
  return makeEngine({
    board: 'u',
    terrain: opts.terrain ?? HOUSE,
    scenario: { ...RU_VS_GE, firstSide: 'ge', ...(opts.wind ? { weather: { wind: opts.wind } } : {}) } as never,
    modules: opts.asl === false ? SK : ASL,
    startPhase: opts.startPhase ?? 'MPh',
    pieces,
    ...(opts.dice ? { dice: opts.dice } : {}),
    ...(opts.hexMarkers ? { hexMarkers: opts.hexMarkers } : {}),
  });
}
const far: PieceSpec = { id: 'far', def: 'ru.447', side: 'ru', hex: 'uY10' };
const squad = (hex: string, level?: number, id = 'g'): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex, ...(level ? { level } : {}) });
const start = (engine: Engine, s: GameState, units = ['g']) => act(engine, s, { type: 'move.start', units }).state;
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => engine.validate(s, { side: 'ge', decisionId: engine.currentDecision(s)!.id, ...a } as never);
const pass = (engine: Engine, s: GameState) => {
  let x = s;
  while (engine.currentDecision(x)?.owner === 'ru') x = act(engine, x, { type: 'defPass' }).state;
  return x;
};
const throwAt = (engine: Engine, s: GameState, target: string, loc?: string) => pass(engine, act(engine, s, { type: 'move.smoke', throws: [{ unit: 'g', target, ...(loc ? { loc } : {}) }] }).state);
const spent = (engine: Engine, s: GameState) => moveState(engine.env(s))!.spent['g'];
const trace = (engine: Engine, s: GameState, from: string, to: string): LosTrace => engine.env(s).query('los.trace', { from, to }, { clear: true, hindrance: 0, parts: [] });

describe('SMOKE grenades by Location (ASLRB A24.1, A24.11)', () => {
  it('into its own upper-level Location for one MF: the ½" counter lies at that level', () => {
    const { engine, state } = game([squad('uK4', 1), far], { dice: [1] });
    const s = throwAt(engine, start(engine, state), 'uK4');
    expect(spent(engine, s)).toBe(1);
    expect(smoke12Counters(s.hexMarkers['uK4'])).toEqual([{ kind: 'smoke', level: 1 }]);
    expect(s.hexMarkers['uK4']?.['smoke']).toBeUndefined();
  });

  it('down the stairwell to the ground of its own hex, or into the ADJACENT Location of its building, for two MF', () => {
    for (const [target, loc, level] of [['uK4', 'uK4', 0], ['uK5', undefined, 1]] as const) {
      const { engine, state } = game([squad('uK4', 1), far], { dice: [1] });
      const s = throwAt(engine, start(engine, state), target, loc);
      expect(spent(engine, s)).toBe(2);
      expect(smoke12Counters(s.hexMarkers[target])).toEqual([{ kind: 'smoke', level }]);
    }
  });

  it('never from an upper building level into an adjacent hex outside its building (Q&A [K33-ML] to A24.1)', () => {
    const { engine, state } = game([squad('uK4', 1), far]);
    const s = start(engine, state);
    expect(check(engine, s, { type: 'move.smoke', unit: 'g', target: outside })).toMatch(/From an upper building level/);
  });

  it('up the stairwell only on a subsequent dr of 1–3; on 4–6 the SMOKE goes into its own Location; two MF either way', () => {
    for (const [sub, level] of [[3, 1], [4, 0]] as const) {
      const { engine, state } = game([squad('uK4'), far], { dice: [1, sub] });
      const s = throwAt(engine, start(engine, state), 'uK4', 'uK4:1');
      expect(spent(engine, s)).toBe(2);
      expect(smoke12Counters(s.hexMarkers['uK4'])).toEqual([{ kind: 'smoke', level }]);
    }
  });

  it('no subsequent dr when the placement dr fails', () => {
    const { engine, state } = game([squad('uK4'), far], { dice: [2, 1] });
    const r = act(engine, start(engine, state), { type: 'move.smoke', throws: [{ unit: 'g', target: 'uK4', loc: 'uK4:1' }] });
    expect(r.events.filter((e) => e.type === 'dice.rolled').length).toBe(1);
    expect(smoke12Counters(r.state.hexMarkers['uK4'])).toEqual([]);
  });

  it('never into a Location two or more levels higher, nor into an upper level of another hex from outside its building', () => {
    const tall: Record<string, HexTerrainSpec> = { ...HOUSE, uL3: { terrain: 'building-stone', buildingId: 'u-B18', building: { upper: 2, stairwell: 'inherent' }, obstacleHeight: 2.5 } };
    const { engine, state } = game([squad('uL3'), far], { terrain: tall });
    const s = start(engine, state);
    expect(check(engine, s, { type: 'move.smoke', throws: [{ unit: 'g', target: 'uL3', loc: 'uL3:2' }] })).toMatch(/two or more levels higher/);
    const o = game([squad(outside), far]);
    expect(check(o.engine, start(o.engine, o.state), { type: 'move.smoke', throws: [{ unit: 'g', target: 'uK4', loc: 'uK4:1' }] })).toMatch(/not ADJACENT/);
    expect(check(o.engine, start(o.engine, o.state), { type: 'move.smoke', throws: [{ unit: 'g', target: 'uK4', loc: 'uK5' }] })).toMatch(/No Location uK5 in uK4/);
  });

  it('down to the ground level of a non-Interior building hex from any level; in an Interior one only by the stairwell', () => {
    const ring = MAP.neighbors('uK4');
    const block = (stairwell: boolean): Record<string, HexTerrainSpec> => {
      const b: HexTerrainSpec = { terrain: 'building-stone', buildingId: 'u-X', building: { upper: 2, ...(stairwell ? { stairwell: 'inherent' as const } : {}) }, obstacleHeight: 2.5 };
      return { uK4: b, ...Object.fromEntries(ring.map((h) => [h, b])) };
    };
    // A non-Interior hex of the block, level 2, no stairwell: its ground is reachable.
    const edge = game([squad(ring[0]!, 2), far], { terrain: block(false) });
    expect(check(edge.engine, start(edge.engine, edge.state), { type: 'move.smoke', throws: [{ unit: 'g', target: ring[0], loc: ring[0] }] })).toBeNull();
    // The Interior hex: not from level 2 without a stairwell; by the stairwell from level 1.
    const inner = game([squad('uK4', 2), far], { terrain: block(false) });
    expect(check(inner.engine, start(inner.engine, inner.state), { type: 'move.smoke', throws: [{ unit: 'g', target: 'uK4', loc: 'uK4' }] })).toMatch(/non-Interior/);
    const stairs = game([squad('uK4', 1), far], { terrain: block(true) });
    expect(check(stairs.engine, start(stairs.engine, stairs.state), { type: 'move.smoke', throws: [{ unit: 'g', target: 'uK4', loc: 'uK4' }] })).toBeNull();
  });

  it('into an adjacent hex one level higher across a single Crest Line on the subsequent dr; two levels higher never; any lower hex', () => {
    const [up1, up2, low] = MAP.neighbors('uQ5');
    const hills: Record<string, HexTerrainSpec> = { uQ5: { terrain: 'open', elevation: 1 }, [up1!]: { terrain: 'open', elevation: 2 }, [up2!]: { terrain: 'open', elevation: 3 }, [low!]: { terrain: 'open' } };
    const { engine, state } = game([squad('uQ5'), far], { terrain: hills, dice: [1, 6] });
    const s = start(engine, state);
    expect(check(engine, s, { type: 'move.smoke', unit: 'g', target: up2 })).toMatch(/two or more levels higher/);
    expect(check(engine, s, { type: 'move.smoke', unit: 'g', target: low })).toBeNull();
    const after = throwAt(engine, s, up1!);
    expect(smoke12Counters(after.hexMarkers[up1!])).toEqual([]);
    expect(smoke12Counters(after.hexMarkers['uQ5'])).toEqual([{ kind: 'smoke', level: 0 }]);
  });

  it('the Placement dr is one leadership never modifies (∆, A.10)', () => {
    const leader: PieceSpec = { id: 'l', def: 'ge.L91', side: 'ge', hex: 'uQ5' };
    const { engine, state } = game([squad('uQ5'), leader, far], { dice: [2] });
    const r = act(engine, start(engine, state, ['g', 'l']), { type: 'move.smoke', unit: 'g', target: 'uQ5' });
    expect(smoke12Counters(r.state.hexMarkers['uQ5'])).toEqual([]);
  });

  it('the Starter Kit keeps its count by hex', () => {
    const { engine, state } = game([squad('uQ5'), far], { asl: false, dice: [1] });
    const s = throwAt(engine, start(engine, state), 'uQ5');
    expect(s.hexMarkers['uQ5']?.['smoke']).toBe(1);
    expect(s.hexMarkers['uQ5']?.[SMOKE12]).toBeUndefined();
  });

  it('every ½" counter comes off at the end of the MPh; the next Player Turn the unit moves and throws again', () => {
    const { engine, state } = game([squad('uK4', 1), far], { dice: [1] });
    let s = throwAt(engine, start(engine, state), 'uK4');
    expect(smoke12Counters(s.hexMarkers['uK4']).length).toBe(1);
    s = act(engine, s, { type: 'move.end' }).state;
    for (let guard = 0; guard < 400 && !(s.phase === 'MPh' && s.attacker === 'ge' && s.turn === 2); guard++) {
      if (s.phase !== 'MPh') expect(smoke12Counters(s.hexMarkers['uK4'])).toEqual([]);
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      const pick = ['defPass', 'rout.stay', 'endPhase', 'move.end'].map((t) => legal.find((a) => a.type === t)).find(Boolean);
      if (!pick) throw new Error(`cannot pass ${d.kind} in ${s.phase}`);
      s = engine.submit(s, pick).state;
    }
    expect([s.phase, s.attacker, s.turn]).toEqual(['MPh', 'ge', 2]);
    s = start(engine, s);
    expect(check(engine, s, { type: 'move.smoke', unit: 'g', target: 'uK4' })).toBeNull();
    expect(check(engine, s, { type: 'move.step', to: 'uK5:1' })).toBeNull();
  });
});

describe('wind and weather on grenades (ASLRB A24.1, A24.6, A24.11)', () => {
  it('in a Mild Breeze, never into the three hexes adjacent to the placer in an upwind direction', () => {
    const dir = 0;
    const { engine, state } = game([squad('uQ5'), far], { wind: { from: 'W', force: 'breeze', dir } });
    expect(windOf(engine.env(state))).toEqual({ force: 'breeze', dir });
    const s = start(engine, state);
    expect(check(engine, s, { type: 'move.smoke', unit: 'g', target: 'uQ5' })).toBeNull();
    for (const n of MAP.neighbors('uQ5')) {
      const off = Math.min((side('uQ5', n) - dir + 6) % 6, (dir - side('uQ5', n) + 6) % 6);
      expect([n, check(engine, s, { type: 'move.smoke', unit: 'g', target: n })]).toEqual([n, off >= 2 ? expect.stringMatching(/Upwind in a Mild Breeze/) : null]);
    }
  });

  it('an Interior Building hex has No Wind (B25.63): placement into it is never upwind', () => {
    const ring = MAP.neighbors('uK4');
    const b: HexTerrainSpec = { terrain: 'building-stone', buildingId: 'u-X' };
    const terrain = { uK4: b, ...Object.fromEntries(ring.map((h) => [h, b])) };
    const from = ring[0]!;
    const dir = (side(from, 'uK4') + 3) % 6;
    const { engine, state } = game([squad(from), far], { terrain, wind: { from: 'W', force: 'breeze', dir } });
    const s = start(engine, state);
    expect(check(engine, s, { type: 'move.smoke', unit: 'g', target: 'uK4' })).toBeNull();
  });

  it('Gusts under No Wind change no Wind Force: no hex is upwind (B25.651)', () => {
    const { engine, state } = game([squad('uQ5'), far]);
    const env = engine.env({ ...state, ext: { ...state.ext, [WIND_EXT]: { force: 'none', gusts: true, gustDir: 0 } } });
    for (const n of MAP.neighbors('uQ5')) expect(smokeWindRefusal(env, 'uQ5', n)).toBeNull();
  });

  it('Heavy Winds: into its own building Location or an ADJACENT Location of the building across a building hexside only (A24.6 EXC)', () => {
    const { engine, state } = game([squad('uK4'), far], { wind: { from: 'W', force: 'heavy', dir: 0 } });
    const s = start(engine, state);
    expect(check(engine, s, { type: 'move.smoke', unit: 'g', target: 'uK4' })).toBeNull();
    expect(check(engine, s, { type: 'move.smoke', unit: 'g', target: 'uK5' })).toBeNull();
    expect(check(engine, s, { type: 'move.smoke', unit: 'g', target: outside })).toMatch(/Heavy Winds/);
    // Up the stairwell is not across a hexside of the building.
    expect(check(engine, s, { type: 'move.smoke', throws: [{ unit: 'g', target: 'uK4', loc: 'uK4:1' }] })).toMatch(/Heavy Winds/);
    // Across a hexside the depiction does not cross, it is not inside the building.
    const open = { uK4: { ...HOUSE['uK4']!, bypassBlocked: [] }, uK5: { ...HOUSE['uK5']!, bypassBlocked: [] } };
    const o = game([squad('uK4'), far], { terrain: open, wind: { from: 'W', force: 'heavy', dir: 0 } });
    expect(check(o.engine, start(o.engine, o.state), { type: 'move.smoke', unit: 'g', target: 'uK5' })).toMatch(/Heavy Winds/);
  });

  it('Heavy Winds: a unit outside a building has no target, and the entry says why', () => {
    const { engine, state } = game([squad('uQ5'), far], { wind: { from: 'W', force: 'heavy', dir: 0 } });
    const s = start(engine, state);
    expect(engine.env(s).query('unit.smoke', { unit: 'g' }, 0)).toBe(0);
    expect(smokeEntryIllegal(engine.env(s), moveState(engine.env(s))!)).toMatch(/Heavy Winds outside a building/);
  });

  it('a ⅝" counter placed inside a building stays when Heavy Winds begin; the others go (A24.6 EXC)', () => {
    const markers = { uK4: { [SMOKE58.kind]: 'smoke.i@ge,smoke@ru' }, uQ5: { [SMOKE58.kind]: 'wp.d@ge' } };
    // RPh: Wind Force dr 6 (heavy), direction dr 1, Wind Change DR 3+4.
    const { engine, state } = makeEngine({
      board: 'u',
      terrain: HOUSE,
      scenario: { ...RU_VS_GE, firstSide: 'ge', weather: undefined },
      modules: ASL,
      startPhase: 'RPh',
      pieces: [squad('uK4'), far],
      dice: [6, 1, 3, 4],
      hexMarkers: markers,
    });
    expect(windOf(engine.env(state)).force).toBe('heavy');
    expect(smoke58Counters(state.hexMarkers['uK4'])).toEqual([{ kind: 'smoke', dispersed: false, side: 'ge', inside: true }]);
    expect(smoke58Counters(state.hexMarkers['uQ5'])).toEqual([]);
  });

  it('inside a building: the same building Location, or an ADJACENT one across a building hexside (A24.6)', () => {
    const { engine, state } = game([squad('uK4'), far]);
    const env = engine.env(state);
    expect(smokeInsideBuilding(env, 'uK4', 'uK4')).toBe(true);
    expect(smokeInsideBuilding(env, 'uK4', 'uK5')).toBe(true);
    expect(smokeInsideBuilding(env, 'uK4:1', 'uK5:1')).toBe(true);
    expect(smokeInsideBuilding(env, 'uK4', 'uK4:1')).toBe(false);
    expect(smokeInsideBuilding(env, 'uK4', outside)).toBe(false);
    expect(smokeInsideBuilding(env, outside, outside)).toBe(false);
  });
});

describe('the wheel: targets and their reasons', () => {
  it('lists every Location of the own and adjacent hexes with its MF and the engine\'s reason', () => {
    const { engine, state } = game([squad('uK4', 1), far]);
    const s = start(engine, state);
    const env = engine.env(s);
    const list = smokeTargets(env, moveState(env)!, 'g', (throws) => check(engine, s, { type: 'move.smoke', throws }));
    const at = (loc: string) => list.find((t) => t.loc === loc)!;
    expect(at('uK4:1')).toMatchObject({ mf: 1, up: false, why: null });
    expect(at('uK4')).toMatchObject({ mf: 2, up: false, why: null });
    expect(at('uK5:1')).toMatchObject({ mf: 2, why: null });
    expect(at('uK5').why).toMatch(/upper building level/);
    expect(at(outside).why).toMatch(/upper building level/);
    expect(smokeEntryIllegal(env, moveState(env)!)).toBeNull();
  });
});

describe('the height of SMOKE, per counter and per Location (ASLRB A24.2, A24.4, A24.7, A24.8)', () => {
  const tall: Record<string, HexTerrainSpec> = {
    ...HOUSE,
    uL3: { terrain: 'building-stone', buildingId: 'u-B18', building: { upper: 2, stairwell: 'inherent' }, obstacleHeight: 2.5 },
    uP3: { terrain: 'building-stone', buildingId: 'u-B20', building: { upper: 2, stairwell: 'inherent' }, obstacleHeight: 2.5 },
  };

  it('a level-1 grenade is no SMOKE at the ground of its hex: no MF, no Hindrance to a LOS at ground level there', () => {
    const marks = { uK4: { [SMOKE12]: 's@1' } };
    const { engine, state } = game([squad('uK5'), far], { hexMarkers: marks });
    const env = engine.env(state);
    expect(inSmoke(env, 'uK4')).toBe(false);
    expect(inSmoke(env, 'uK4:1')).toBe(true);
    expect(trace(engine, state, 'uK5', 'uK4').hindrance).toBe(0);
    expect(trace(engine, state, outside, 'uK4').hindrance).toBe(0);
    // Up into it from the ground of the next hex, the LOS passes through it.
    expect(trace(engine, state, outside, 'uK4:1').parts.map((p) => p.label)).toContain('+2 Smoke');
    // Out of it, +1 (A24.8).
    expect(trace(engine, state, 'uK4:1', outside).parts.map((p) => p.label)).toContain('+3 firing out of Smoke');
    expect(trace(engine, state, 'uK4', outside).hindrance).toBe(0);
    const cost = (loc?: string) => env.query('move.cost', { unit: 'g', from: 'uK5', to: 'uK4', viaRoad: false, ...(loc ? { loc } : {}) }, 0);
    expect(cost()).toBe(engine.env({ ...state, hexMarkers: {} }).query('move.cost', { unit: 'g', from: 'uK5', to: 'uK4', viaRoad: false }, 0));
    expect(cost('uK4:1')).toBe(engine.env({ ...state, hexMarkers: {} }).query('move.cost', { unit: 'g', from: 'uK5', to: 'uK4', viaRoad: false, loc: 'uK4:1' }, 0) + 1);
  });

  it('ground SMOKE fills levels 0 and 1, not 2 (Q&A [VFTT #11] to A24.4), at most +3 in any one Location', () => {
    const marks = { uL3: { [SMOKE58.kind]: 'smoke@ge', [SMOKE12]: 's@1' } };
    const { engine, state } = game([far], { terrain: tall, hexMarkers: marks });
    const env = engine.env(state);
    expect([smokeDrmAt(env, 'uL3'), smokeDrmAt(env, 'uL3:1'), smokeDrmAt(env, 'uL3:2')]).toEqual([3, 3, 2]);
  });

  it('WP rises four levels per counter: a Smoke counter beside it in the hex does not (A24.4)', () => {
    const marks = { uL3: { [SMOKE58.kind]: 'smoke.d@ge,wp.d@ru' } };
    const { engine, state } = game([far], { terrain: tall, hexMarkers: marks });
    const env = engine.env(state);
    expect([smokeDrmAt(env, 'uL3'), smokeDrmAt(env, 'uL3:1'), smokeDrmAt(env, 'uL3:2')]).toEqual([3, 3, 1]);
  });

  it('A24.4 EX: from level 2 above ground Smoke, no Hindrance at level 2; down through it to the ground +3, not "out of" it', () => {
    const marks = { uL3: { [SMOKE58.kind]: 'smoke@ge' } };
    const { engine, state } = game([far], { terrain: tall, hexMarkers: marks });
    const ground = MAP.neighbors('uL3').find((h) => !tall[h])!;
    const down = trace(engine, state, 'uL3:2', ground);
    expect(down.parts.filter((p) => p.hex === 'uL3').map((p) => p.label)).toEqual(['+3 Smoke']);
    expect(trace(engine, state, 'uL3:1', ground).parts.filter((p) => p.hex === 'uL3').map((p) => p.label)).toEqual(['+4 firing out of Smoke']);
    // A level-2 LOS is above it: "Smoke rises up to, but not through, the second level above the base level of the hex".
    const level2 = trace(engine, state, 'uL3:2', 'uP3:2');
    expect(level2.clear).toBe(true);
    expect(level2.parts.filter((p) => p.hex === 'uL3')).toEqual([]);
    // From level 3 (a hill one level up), down through it at any range: still +3 (Q&A [K33] to A24.4).
    const hill = game([far], { terrain: { ...tall, uL3: { ...tall['uL3']!, elevation: 1 } }, hexMarkers: marks });
    const away = 'uL9';
    expect(trace(hill.engine, hill.state, 'uL3:2', away).parts.filter((p) => p.hex === 'uL3').map((p) => p.label)).toEqual(['+3 Smoke']);
  });

  it('FFMO is lost only where the target\'s Location is shrouded (A24.2): drift from an upper-level source is above the ground', () => {
    const open = MAP.neighbors('uK4').find((h) => !HOUSE[h])!;
    const firer = MAP.neighbors(open).find((h) => h !== 'uK4' && !HOUSE[h] && !MAP.neighbors('uK4').includes(h))!;
    const ffmo = (marks: Record<string, Record<string, unknown>>) => {
      // The counters are laid on the state as it stands (no source here for the drift rules to keep them by).
      const g = game([far]);
      const { engine } = g;
      const state = { ...g.state, hexMarkers: { ...g.state.hexMarkers, ...marks } } as GameState;
      const env = engine.env(state);
      const los = trace(engine, state, firer, open);
      const attack = { mode: 'first', side: 'ru', target: open, parts: [], targets: [], moving: { assault: false, viaRoadIntoWoodsRoad: false }, hindrance: los.hindrance } as unknown as FireAttackCtx;
      return ffmoApplies(env, attack);
    };
    expect(ffmo({})).toBe(true);
    expect(ffmo({ [open]: { [SMOKE58.kind]: 'smoke.d@drift~uK4:1~0' } })).toBe(true);
    expect(ffmo({ [open]: { [SMOKE58.kind]: 'smoke.d@drift~uK4~0' } })).toBe(false);
  });
});

describe('A24.61 EX: hill LOS against ground SMOKE by the Blind Hexes it casts (A24.4, A6.4)', () => {
  // The example's hexes on board u's grid: the 4-6-7 on a level 2 hill hex I5, the 6-5-8 on a level 3 hill hex J4, Smoke
  // counters at the ground of F4 and E4, the 6-6-6 in D4 and the 5-4-6 in C5, both at level 0. The hill hexes stand alone
  // (open ground around them), as the example's own hill does not reach the LOS beyond its hexes.
  const HILL: Record<string, HexTerrainSpec> = { uI5: { terrain: 'open', elevation: 2 }, uJ4: { terrain: 'open', elevation: 3 } };
  const marks = { uF4: { [SMOKE58.kind]: 'smoke@ge' }, uE4: { [SMOKE58.kind]: 'smoke@ge' } };
  const smokeOn = (t: LosTrace) => t.parts.filter((p) => /Smoke/.test(p.label)).map((p) => `${p.hex} ${p.label}`);
  const bed = (asl = true) => game([far], { terrain: HILL, hexMarkers: marks, asl });

  it('the level 2 4-6-7 in I5 is hindered by the +3 Smoke in F4 toward both the 6-6-6 in D4 and the 5-4-6 in C5', () => {
    const { engine, state } = bed();
    expect(smokeOn(trace(engine, state, 'uI5', 'uD4'))).toContain('uF4 +3 Smoke');
    expect(smokeOn(trace(engine, state, 'uI5', 'uC5'))).toContain('uF4 +3 Smoke');
  });

  it('the level 3 6-5-8 in J4 sees "over" the Smoke in F4 to C5 (two Blind Hexes); to D4 it is blocked by the +6 of F4 and E4 (B.10)', () => {
    const { engine, state } = bed();
    const c5 = trace(engine, state, 'uJ4', 'uC5');
    expect(c5.clear).toBe(true);
    expect(smokeOn(c5)).toEqual([]);
    const d4 = trace(engine, state, 'uJ4', 'uD4');
    expect(d4.clear).toBe(false);
  });

  it('LOS is reciprocal (A6.5): from C5 the 6-5-8 is seen unhindered, from D4 not at all; a ground-level LOS through F4 is hindered as before', () => {
    const { engine, state } = bed();
    expect(smokeOn(trace(engine, state, 'uC5', 'uJ4'))).toEqual([]);
    expect(trace(engine, state, 'uD4', 'uJ4').clear).toBe(false);
    expect(smokeOn(trace(engine, state, 'uG4', 'uD4'))).toContain('uF4 +3 Smoke');
  });

  it('the Starter Kit gives SMOKE no height: from J4 to C5 the Smoke in F4 hinders (SK4 1.2.5)', () => {
    // The level 3 hill hex alone (the Starter Kit's hex-level hills block on I5's level 2 hex).
    const { engine, state } = game([far], { terrain: { uJ4: HILL['uJ4']! }, hexMarkers: marks, asl: false });
    expect(smokeOn(trace(engine, state, 'uJ4', 'uC5')).some((p) => p.startsWith('uF4'))).toBe(true);
  });
});
