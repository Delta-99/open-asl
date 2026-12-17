import { describe, expect, it } from 'vitest';
import type { Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { SMOKE58, aslCoreModules, downwind, driftChains, driftOf, inSmoke, piecesModule, placeBlaze, smokeColumns, smokeDrmAt, smoke58Counters, statics, turnModule, windOf, type HexTerrainSpec, type LosTrace } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Drifting SMOKE (ASLRB A24.61, A24.62, B25.2): from every original ⅝" SMOKE counter and every Blaze in a Mild Breeze, as
 * many gray Dispersed counters as the source's Hindrance DRM, one a hex directly downwind; heights from the source;
 * trimmed when the source disperses; gone with the source, a wind change, Gusts or Heavy Winds. Board u, open ground but for
 * the terrain named; the Germans attack first.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const BREEZE = { from: 'W', force: 'breeze', dir: 0 };

/** Test-only: a Blaze placed as a special rule would. */
const testBlaze: RuleModule = {
  id: 'test.blaze',
  install(r) {
    r.action<{ type: 'test.blaze'; loc: string; side: string; decisionId: string }>({
      type: 'test.blaze',
      decisionKinds: ['phase'],
      resolve: (ctx, a) => placeBlaze(ctx, a.loc, { kindledBy: null, source: 'ssr', since: { turn: 0, attacker: 'ru' } }),
    });
  },
};

function game(opts: { marks?: Record<string, Record<string, unknown>>; wind?: Record<string, unknown>; dice?: number[]; terrain?: Record<string, HexTerrainSpec>; asl?: boolean; phase?: string } = {}) {
  return makeEngine({
    board: 'u',
    terrain: opts.terrain ?? {},
    scenario: {
      firstSide: 'ge',
      sides: [
        { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
        { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
      ],
      month: 8,
      turns: 6,
      ec: 'moderate',
      weather: { wind: opts.wind ?? BREEZE },
    } as never,
    modules: opts.asl === false ? SK : ASL,
    extra: [testBlaze],
    pieces: [{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uY10' } as PieceSpec, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uA10' } as PieceSpec],
    startPhase: opts.phase ?? 'DFPh',
    ...(opts.marks ? { hexMarkers: opts.marks } : {}),
    // Wind Change DRs of 6 unless a test says otherwise: no change, no Gusts.
    dice: opts.dice ?? Array(60).fill(3),
  });
}

/** Pass every decision until `phase` of that Player Turn has begun. */
function until(engine: Engine, state: GameState, phase: string, opts: { turn?: number; attacker?: string } = {}): GameState {
  let s = state;
  for (let guard = 0; guard < 200; guard++) {
    if (s.phase === phase && (opts.turn === undefined || s.turn === opts.turn) && (opts.attacker === undefined || s.attacker === opts.attacker)) return s;
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const pick = ['defPass', 'rout.volBreakDone', 'rout.stay', 'cc.arranged', 'endPhase'].map((t) => legal.find((a) => a.type === t)).find(Boolean);
    if (!pick) throw new Error(`cannot pass ${d.kind} in ${s.phase}`);
    s = engine.submit(s, pick).state;
  }
  throw new Error(`never reached ${phase}`);
}

/** The `n` hexes directly downwind of `hex` (direction 0). */
const chainOf = (engine: Engine, s: GameState, hex: string, n: number) => {
  const out: string[] = [];
  let at: string | undefined = hex;
  for (let i = 0; i < n && at; i++) {
    at = downwind(engine.env(s), at, 0);
    if (at) out.push(at);
  }
  return out;
};
const drift = (s: GameState, hex: string) => smoke58Counters(s.hexMarkers[hex]).filter((c) => driftOf(c.side));
const trace = (engine: Engine, s: GameState, from: string, to: string): LosTrace => engine.env(s).query('los.trace', { from, to }, { clear: true, hindrance: 0, parts: [] });

describe('Drifting SMOKE from original ⅝" counters (ASLRB A24.61)', () => {
  it('drifts as many gray counters as the source\'s DRM, directly downwind, at the AFPh start: +3 Smoke three, Dispersed Smoke two, WP two gray WP, Dispersed WP one', () => {
    const marks = { uD6: { [SMOKE58.kind]: 'smoke@ge' }, uH6: { [SMOKE58.kind]: 'smoke.d@ge' }, uL6: { [SMOKE58.kind]: 'wp@ge' }, uP6: { [SMOKE58.kind]: 'wp.d@ge' } };
    const { engine, state } = game({ marks });
    const res = act(engine, state, { type: 'endPhase' });
    const s = res.state;
    expect(s.phase).toBe('AFPh');
    for (const [hex, n, kind] of [['uD6', 3, 'smoke'], ['uH6', 2, 'smoke'], ['uL6', 2, 'wp'], ['uP6', 1, 'wp']] as const) {
      const line = chainOf(engine, s, hex, 3);
      // The source is named in its hex when it first drifts; each drifting counter names it.
      expect(smoke58Counters(s.hexMarkers[hex])[0]!.id, hex).toBe(1);
      line.forEach((h, i) => expect(drift(s, h), `${hex} → ${h}`).toEqual(i < n ? [{ kind, dispersed: true, side: `drift~${hex}#1~0` }] : []));
    }
    // Gray Dispersed Smoke is +2, gray Dispersed WP +1 (the Smoke Summary errata).
    const env = engine.env(s);
    expect(smokeDrmAt(env, chainOf(engine, s, 'uD6', 1)[0]!)).toBe(2);
    expect(smokeDrmAt(env, chainOf(engine, s, 'uP6', 1)[0]!)).toBe(1);
    const ev = (res.events as LoggedEvent[]).filter((e) => e.type === 'asl.smoke.drift').map((e) => e.payload as Record<string, unknown>);
    expect(ev.map((p) => [p['source'], p['kind'], p['drm'], (p['hexes'] as string[]).length])).toEqual([
      ['uD6#1', 'smoke', 2, 3],
      ['uH6#1', 'smoke', 2, 2],
      ['uL6#1', 'wp', 1, 2],
      ['uP6#1', 'wp', 1, 1],
    ]);
    // The chain, nearest first, for the map's line back to its source.
    expect(driftChains(env).get('uD6#1')?.hexes).toEqual(chainOf(engine, s, 'uD6', 3));
  });

  it('none in No Wind or in the Starter Kit, and no number given a counter that does not drift', () => {
    for (const opts of [{ wind: { from: 'W', force: 'calm' } }, { asl: false }]) {
      const { engine, state } = game({ marks: { uD6: { [SMOKE58.kind]: 'smoke@ge' } }, ...opts });
      const s = act(engine, state, { type: 'endPhase' }).state;
      expect(s.hexMarkers['uD6']?.[SMOKE58.kind]).toBe('smoke@ge');
      for (const h of chainOf(engine, s, 'uD6', 3)) expect(drift(s, h)).toEqual([]);
    }
  });

  it('skips an Interior Building hex in the chain without shifting past it (A24.61 EXC, B25.63)', () => {
    const probe = game();
    const line = chainOf(probe.engine, probe.state, 'uD6', 4);
    // The second chain hex is an Interior Building hex: it and every hex around it are one building.
    const inner = line[1]!;
    const house = { terrain: 'building-stone', buildingId: 'u-T', obstacleHeight: 1 };
    const terrain = Object.fromEntries([inner, ...statics(probe.engine.env(probe.state)).map.neighbors(inner)].map((h) => [h, house]));
    const { engine, state } = game({ marks: { uD6: { [SMOKE58.kind]: 'smoke@ge' } }, terrain: terrain as never });
    const s = act(engine, state, { type: 'endPhase' }).state;
    expect(line.map((h) => drift(s, h).length)).toEqual([1, 0, 1, 0]);
  });

  it('loses its furthest counter when its source flips to Dispersed at its owner\'s PFPh, and all of it when the source is removed (A24.61, A24.4)', () => {
    const { engine, state } = game({ marks: { uD6: { [SMOKE58.kind]: 'smoke@ru' } } });
    let s = act(engine, state, { type: 'endPhase' }).state;
    const line = chainOf(engine, s, 'uD6', 3);
    expect(line.map((h) => drift(s, h).length)).toEqual([1, 1, 1]);
    // The Russian PFPh: his counter flips (+2): the furthest drifting counter goes, the other two stay.
    s = until(engine, s, 'PFPh', { turn: 1, attacker: 'ru' });
    expect(smoke58Counters(s.hexMarkers['uD6'])).toEqual([{ kind: 'smoke', dispersed: true, side: 'ru', id: 1 }]);
    expect(line.map((h) => drift(s, h).length)).toEqual([1, 1, 0]);
    // His AFPh: the source has drift already; none more is placed.
    s = until(engine, s, 'AFPh', { turn: 1, attacker: 'ru' });
    expect(line.map((h) => drift(s, h).length)).toEqual([1, 1, 0]);
    // His next PFPh removes the Dispersed counter, and its drift with it.
    s = until(engine, s, 'PFPh', { turn: 2, attacker: 'ru' });
    expect(s.hexMarkers['uD6']?.[SMOKE58.kind]).toBeUndefined();
    expect(line.map((h) => drift(s, h).length)).toEqual([0, 0, 0]);
  });

  it('goes when the wind changes direction or force (A24.61), and with Heavy Winds (A24.6)', () => {
    // A Wind Change DR of 2 at the Russian RPh, then dr 1: one hexside clockwise.
    const turn = game({ marks: { uD6: { [SMOKE58.kind]: 'smoke@ge' } }, dice: [1, 1, 1, ...Array(40).fill(3)] });
    let s = act(turn.engine, turn.state, { type: 'endPhase' }).state;
    const line = chainOf(turn.engine, s, 'uD6', 3);
    expect(line.map((h) => drift(s, h).length)).toEqual([1, 1, 1]);
    const r = until(turn.engine, s, 'RPh', { turn: 1, attacker: 'ru' });
    expect(windOf(turn.engine.env(r)).dir).toBe(1);
    expect(line.map((h) => drift(r, h).length)).toEqual([0, 0, 0]);
    // dr 5: force up to Heavy Winds: every SMOKE counter goes.
    const heavy = game({ marks: { uD6: { [SMOKE58.kind]: 'smoke@ge' } }, dice: [1, 1, 5, ...Array(40).fill(3)] });
    s = act(heavy.engine, heavy.state, { type: 'endPhase' }).state;
    expect(line.map((h) => drift(s, h).length)).toEqual([1, 1, 1]);
    s = until(heavy.engine, s, 'RPh', { turn: 1, attacker: 'ru' });
    expect(windOf(heavy.engine.env(s)).force).toBe('heavy');
    expect(s.hexMarkers['uD6']?.[SMOKE58.kind]).toBeUndefined();
    expect(line.map((h) => drift(s, h).length)).toEqual([0, 0, 0]);
  });

  it('Gusts remove the drift with the Dispersed SMOKE and flip its source; the source drifts anew from its Dispersed side at the AFPh start (A24.62)', () => {
    // The Russian RPh's Wind Change DR is 12: Gusts.
    const { engine, state } = game({ marks: { uD6: { [SMOKE58.kind]: 'smoke@ge' } }, dice: [6, 6, ...Array(40).fill(3)] });
    let s = act(engine, state, { type: 'endPhase' }).state;
    const line = chainOf(engine, s, 'uD6', 3);
    s = until(engine, s, 'RPh', { turn: 1, attacker: 'ru' });
    expect(windOf(engine.env(s)).gusts).toBe(true);
    expect(smoke58Counters(s.hexMarkers['uD6'])).toEqual([{ kind: 'smoke', dispersed: true, side: 'ge', id: 1 }]);
    expect(line.map((h) => drift(s, h).length)).toEqual([0, 0, 0]);
    s = until(engine, s, 'AFPh', { turn: 1, attacker: 'ru' });
    expect(line.map((h) => drift(s, h).length)).toEqual([1, 1, 0]);
  });
});

describe('The height of drifting SMOKE (ASLRB A24.61)', () => {
  it('rises from the source\'s height, never below it: a level-4 hill source drifting to a level-1 hex hinders levels 4 and 5, not 2 or 3 (Q&A [Gen22.5] and [VFTT #11])', () => {
    const probe = game();
    const next = chainOf(probe.engine, probe.state, 'uD6', 1)[0]!;
    const { engine, state } = game({ terrain: { uD6: { terrain: 'open', elevation: 4 }, [next]: { terrain: 'open', elevation: 1 } } });
    const s = { ...state, hexMarkers: { ...state.hexMarkers, [next]: { [SMOKE58.kind]: 'smoke.d@drift~uD6#1~0' } } } as GameState;
    const env = engine.env(s);
    expect(smokeColumns(env, next).map((c) => [c.base, c.levels])).toEqual([[3, 2]]);
    // Its levels above its own ground: 3 and 4 (heights 4 and 5).
    expect([0, 1, 2, 3, 4, 5].map((l) => inSmoke(env, l ? `${next}:${l}` : next))).toEqual([false, false, false, true, true, false]);
  });

  it('a Blaze\'s drift rises from the Blaze\'s height: its hex\'s elevation and its building level (E5: not the building level alone)', () => {
    const probe = game();
    const next = chainOf(probe.engine, probe.state, 'uD6', 1)[0]!;
    const terrain = { uD6: { terrain: 'building-stone', buildingId: 'u-X', building: { upper: 1 as const, stairwell: 'inherent' as const }, obstacleHeight: 1.5, elevation: 1 } };
    const { engine, state } = game({ terrain });
    const s = { ...state, hexMarkers: { ...state.hexMarkers, [next]: { [SMOKE58.kind]: 'smoke.d@drift~uD6:1~0' } } } as GameState;
    // Level 1 of a building on a level-1 hill is at height 2: two levels above the open ground beside it.
    expect(smokeColumns(engine.env(s), next).map((c) => c.base)).toEqual([2]);
  });

  it('a drift counter on ground at the source\'s height or above lies at its own ground', () => {
    const probe = game();
    const next = chainOf(probe.engine, probe.state, 'uD6', 1)[0]!;
    const { engine, state } = game({ terrain: { [next]: { terrain: 'open', elevation: 1 } } });
    const s = { ...state, hexMarkers: { ...state.hexMarkers, [next]: { [SMOKE58.kind]: 'smoke.d@drift~uD6#1~0' } } } as GameState;
    expect(smokeColumns(engine.env(s), next).map((c) => c.base)).toEqual([0]);
  });
});

describe('Blaze drift and smoke (ASLRB A24.61, B25.2, A24.4)', () => {
  it('a Blaze drifts three and keeps them while it burns; the counters are told from a SMOKE counter\'s by their source', () => {
    const { engine, state } = game();
    let s = act(engine, state, { type: 'test.blaze', loc: 'uD6' } as never).state;
    s = act(engine, s, { type: 'endPhase' }).state;
    const line = chainOf(engine, s, 'uD6', 3);
    for (const h of line) expect(drift(s, h)).toEqual([{ kind: 'smoke', dispersed: true, side: 'drift~uD6~0' }]);
    s = until(engine, s, 'AFPh', { turn: 1, attacker: 'ru' });
    expect(line.map((h) => drift(s, h).length)).toEqual([1, 1, 1]);
  });

  it('a Blaze\'s smoke hinders "up to, but not through" its top: two levels in a Mild Breeze hinder levels 0 and 1, not 2 (A24.4; Q&A [VFTT #11])', () => {
    const { engine, state } = game();
    const s = act(engine, state, { type: 'test.blaze', loc: 'uD6' } as never).state;
    const env = engine.env(s);
    const map = statics(env).map;
    // A LOS straight through uD6 between two hexes beside it on opposite sides.
    const [a, b] = map.neighbors('uD6').flatMap((x) => map.neighbors('uD6').filter((y) => map.distance(x, y) === 2).map((y) => [x, y] as const))[0]!;
    const ground = trace(engine, s, a, b);
    expect(ground.parts.map((p) => p.label)).toContain('+3 Blaze (smoke)');
    // Two hills of level 2 each side: the LOS at height 2 passes over the breeze's two levels.
    const hills = game({ terrain: { [a]: { terrain: 'open', elevation: 2 }, [b]: { terrain: 'open', elevation: 2 } } });
    const h = act(hills.engine, hills.state, { type: 'test.blaze', loc: 'uD6' } as never).state;
    expect(trace(hills.engine, h, a, b).parts.filter((p) => /Blaze/.test(p.label))).toEqual([]);
    // At height 1 it is in the smoke.
    const low = game({ terrain: { [a]: { terrain: 'open', elevation: 1 }, [b]: { terrain: 'open', elevation: 1 } } });
    const l = act(low.engine, low.state, { type: 'test.blaze', loc: 'uD6' } as never).state;
    expect(trace(low.engine, l, a, b).parts.map((p) => p.label)).toContain('+3 Blaze (smoke)');
  });

  it('a Blaze\'s smoke on the ground hinders a LOS from a hill by the Blind Hexes it casts (A24.61 EX, A24.4, B25.2)', () => {
    // No Wind: four levels of smoke over the F4 Blaze. From J4, four hexes away, the 5-4-6's C5 is three hexes behind it:
    // from level 6 (one level of advantage beyond the first) the smoke casts three Blind Hexes and hinders it; from level 7,
    // two, and it does not, though the thread passes F4 at height 3, inside the smoke.
    const from = (elevation: number) => {
      const g = game({ wind: { force: 'none' }, terrain: { uJ4: { terrain: 'open', elevation } } });
      const s = act(g.engine, g.state, { type: 'test.blaze', loc: 'uF4' } as never).state;
      return trace(g.engine, s, 'uJ4', 'uC5').parts.filter((p) => /Blaze/.test(p.label)).map((p) => p.label);
    };
    expect(from(6)).toEqual(['+3 Blaze (smoke)']);
    expect(from(7)).toEqual([]);
  });
});
