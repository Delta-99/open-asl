import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, nearestSpine, downstreamHexes, driftApplies, driftDue, iceState, isFording, isFrozen, isWaterObstacle, moveState, piecesModule, routRequirement, sideToward, statics, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * A synthetic river on board y (ASLRB B21.12): hexrow M from M2 to M7 at Level -1, flowing south (B21.121), with open banks.
 * - B21.41: Infantry ford a fordable, non-frigid river at their entire MF allotment, as Hazardous Movement (A4.62: -2, no
 *   FFMO/FFNAM) while IN it, immune to Pin; never in the APh; not upstream against a heavy current; MTR/MMG/HMG only dm.
 * - B21.42: inherent FP only, as Area Fire. B21.43: a broken unit IN water must rout, never by Low Crawl. A10.51: a rout
 *   may go into a fordable river only. A9.74: an unpossessed SW in water is lost.
 * - B21.121: Current, drift downstream (D16.22's amphibians use `driftStep`), none where both banks face each other.
 * - B21.6: ice broken by a HE KIA (its units eliminated) and collapsing under weight as a bridge does (B6.42).
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const RIVER_HEXES = ['yM2', 'yM3', 'yM4', 'yM5', 'yM6', 'yM7'];
const RIVER: Record<string, HexTerrainSpec> = Object.fromEntries(RIVER_HEXES.map((h) => [h, { terrain: 'river', elevation: -1 }]));
const BANKS: Record<string, HexTerrainSpec> = { yL4: { terrain: 'open' }, yL5: { terrain: 'open' }, yN4: { terrain: 'open' }, yN5: { terrain: 'open' }, yO4: { terrain: 'woods' } };

type Water = { depth?: 'fordable' | 'deep'; current?: { dir: number; force: 'slow' | 'moderate' | 'heavy' }; frigid?: true; ice?: boolean };
function game(pieces: PieceSpec[], water: Water = { depth: 'fordable' }, opts: { startPhase?: string; ground?: 'snow'; terrain?: Record<string, HexTerrainSpec>; firstSide?: string } = {}) {
  return makeEngine({
    pieces: [...pieces, { id: 'far', def: 'ge.467', side: 'ge', hex: 'yA10' }],
    terrain: { ...RIVER, ...BANKS, ...opts.terrain },
    modules: ASL,
    counters: { 'ru.T34M43': { ...COUNTERS['ru.T34M43']!, weight: 30.9 } as never },
    startPhase: opts.startPhase ?? 'MPh',
    scenario: {
      firstSide: opts.firstSide ?? 'am',
      ssr: [{ module: 'water', params: water as never, text: 'river' }],
      ...(opts.ground ? { weather: { ground: opts.ground, wind: { from: 'W', force: 'calm' } } as never } : {}),
    },
  });
}
/** A step, the opponent passing any Defensive First Fire it offers. */
function step(engine: Engine, s: GameState, to: string): GameState {
  return pass(engine, act(engine, pass(engine, s), { type: 'move.step', to }).state);
}
function pass(engine: Engine, s: GameState): GameState {
  let n = s;
  while (engine.currentDecision(n)?.kind === 'firstFire') n = act(engine, n, { type: 'defPass', side: engine.currentDecision(n)!.owner }).state;
  return n;
}
const ATTACK = { targets: [], parts: [], target: 'yM4' } as never;
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as Action);
};
/** The hexside (as `sideToward` numbers it) from yM4 to yM5: the river flows south. */
function south(engine: Engine, s: GameState) {
  return sideToward(statics(engine.env(s)).map, 'yM4', 'yM5')!;
}

describe('B21.41: fording a fordable river', () => {
  it('a 6-6-6 fords from the bank at its entire MF allotment and goes no further that MPh', () => {
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yL4' }]);
    let s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
    expect(check(engine, s, { type: 'move.step', to: 'yM4' })).toBeNull();
    s = step(engine, s, 'yM4');
    const ms = moveState(engine.env(s))!;
    expect(ms.spent['a']).toBe(ms.allowance['a']);
    expect(ms.hazardous).toBe(true);
    expect(isFording(engine.env(s), s.pieces['a'])).toBe(true);
    expect(check(engine, s, { type: 'move.step', to: 'yN4' })).toMatch(/B21\.41/);
  });

  it('not in a deep (unstated) river, nor a frigid one: the B21.4 refusal', () => {
    for (const water of [{}, { depth: 'fordable' as const, frigid: true as const }]) {
      const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yL4' }], water);
      const s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
      expect(check(engine, s, { type: 'move.step', to: 'yM4' })).toMatch(/B21\.4\b/);
    }
  });

  it('not once the unit has spent MF this MPh', () => {
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yK4' }], { depth: 'fordable' }, { terrain: { yK4: { terrain: 'open' } } });
    let s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
    s = step(engine, s, 'yL4');
    expect(check(engine, s, { type: 'move.step', to: 'yM4' })).toMatch(/entire MF allotment.*B21\.41/);
  });

  it('an assembled MMG must be dismantled first; dismantled it is portaged', () => {
    const mk = (dm: boolean) => game([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'yL4' }, { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g', ...(dm ? { tags: { dismantled: true } } : {}) } ], { depth: 'fordable' }, { firstSide: 'ge' });
    for (const dm of [false, true]) {
      const { engine, state } = mk(dm);
      const s = act(engine, state, { type: 'move.start', units: ['g'] }).state;
      if (dm) expect(check(engine, s, { type: 'move.step', to: 'yM4' })).toBeNull();
      else expect(check(engine, s, { type: 'move.step', to: 'yM4' })).toMatch(/dismantled.*B21\.41/);
    }
  });

  it('never upstream against a heavy current, downstream allowed', () => {
    const probe = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yM4' }]);
    const dir = south(probe.engine, probe.state);
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yM4' }], { depth: 'fordable', current: { dir, force: 'heavy' } });
    const s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
    expect(check(engine, s, { type: 'move.step', to: 'yM3' })).toMatch(/upstream.*B21\.41/);
    expect(check(engine, s, { type: 'move.step', to: 'yL4' })).toBeNull();
  });

  it('a Water Obstacle may not be entered in the APh, but may be left', () => {
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yL4' }, { id: 'b', def: 'am.666', side: 'am', hex: 'yM5' }], { depth: 'fordable' }, { startPhase: 'APh' });
    expect(check(engine, state, { type: 'advance', units: ['a'], to: 'yM4' })).toMatch(/APh.*B21\.41/);
    expect(check(engine, state, { type: 'advance', units: ['b'], to: 'yL5' })).toBeNull();
  });
});

describe('B21.41-B21.43: IN the river', () => {
  const inRiver = (startPhase = 'PFPh', extra: PieceSpec[] = []) => game([{ id: 'a', def: 'ge.467', side: 'ge', hex: 'yM4' }, { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'a' }, ...extra], { depth: 'fordable' }, { startPhase, firstSide: 'ge' });

  it('Hazardous Movement: -2 against it, whatever the phase (A4.62)', () => {
    const { engine, state } = inRiver();
    expect(engine.env(state).query('fire.unitDrm', { attack: ATTACK, unit: 'a' }, 0)).toBe(-2);
  });

  it('B21.42: inherent FP only, halved as Area Fire; its SW may not fire', () => {
    const { engine, state } = inRiver('PFPh', [{ id: 'e', def: 'am.666', side: 'am', hex: 'yN4' }]);
    const env = engine.env(state);
    expect(env.query('fire.partFp', { attack: {} as never, part: { kind: 'inherent', piece: 'a', firer: 'a', hex: 'yM4', range: 1 } as never }, 6)).toBe(3);
    expect(check(engine, state, { type: 'fire', decl: { units: [], sw: ['lmg'], target: 'yN4' } })).toMatch(/inherent FP.*B21\.42/);
  });

  it('immune to Pin: a failed PTC leaves it unpinned (B21.41)', () => {
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yM4' }, { id: 'e', def: 'ge.467', side: 'ge', hex: 'yN4' }], { depth: 'fordable' }, { startPhase: 'PFPh', firstSide: 'ge' });
    engine.forceDice(4, 4, 6, 5);
    const s = act(engine, state, { type: 'fire', decl: { units: ['e'], sw: [], target: 'yM4' } }).state;
    expect(s.pieces['a']!.tags['pinned']).toBeUndefined();
    expect(s.pieces['a']!.loc.kind).toBe('hex');
  });

  it('B21.43: broken IN the river it must rout, and not by Low Crawl; A10.51: no rout into a deep river', () => {
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yM4', tags: { broken: true } }], { depth: 'fordable' }, { startPhase: 'RtPh' });
    const env = engine.env(state);
    expect(routRequirement(env, state.pieces['a']!)).toEqual({ kind: 'water', hex: 'yM4' });
    expect(env.query('rout.lowCrawlIllegal', { unit: 'a' }, null)).toMatch(/B21\.43/);
    const bank = game([{ id: 'b', def: 'am.666', side: 'am', hex: 'yL4', tags: { broken: true } }], { depth: 'fordable' }, { startPhase: 'RtPh' });
    expect(bank.engine.env(bank.state).query('rout.lowCrawlIllegal', { unit: 'b', to: 'yM4' }, null)).toMatch(/A10\.52/);
    const deep = game([{ id: 'b', def: 'am.666', side: 'am', hex: 'yL4', tags: { broken: true } }], {}, { startPhase: 'RtPh' });
    expect(deep.engine.env(deep.state).query('rout.stepIllegal', { unit: 'b', from: 'yL4', to: 'yM4' }, null)).toMatch(/A10\.51/);
    // Fordable, the river costs a router all its MF (A10.51 "Only if Fordable").
    expect(bank.engine.env(bank.state).query('move.cost', { unit: 'b', from: 'yL4', to: 'yM4', viaRoad: false }, 1)).toBe(6);
  });

  it('A9.74: a SW left unpossessed IN the river is lost', () => {
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yM4' }, { id: 'baz', def: 'am.MMG', side: 'am', heldBy: 'a' }], { depth: 'fordable' });
    const after = act(engine, state, { type: 'move.drop', sw: 'baz' }).state;
    expect(after.pieces['baz']!.loc.kind).toBe('eliminated');
  });

  it('play-through: the fording squad ends its MPh IN the river and next turn wades out and moves on', () => {
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yL4' }], { depth: 'fordable' });
    let s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
    s = step(engine, s, 'yM4');
    s = playTo(engine, s, 'am', 'MPh', (st, d) => (d.kind === 'firstFire' ? { type: 'defPass', side: 'ge' } : null));
    expect(s.pieces['a']!.loc).toEqual({ kind: 'hex', hex: 'yM4' });
    s = act(engine, s, { type: 'move.start', units: ['a'] }).state;
    s = step(engine, s, 'yN4');
    s = step(engine, s, 'yO4');
    expect(s.pieces['a']!.loc).toEqual({ kind: 'hex', hex: 'yO4' });
    expect(isFording(engine.env(s), s.pieces['a'])).toBe(false);
    expect(engine.env(s).query('fire.unitDrm', { attack: ATTACK, unit: 'a' }, 0)).toBe(0);
  });
});

describe('B21.121: Current and drift', () => {
  it('downstream is across the hexside the current flows out through; a one-hex-wide stretch never drifts', () => {
    const probe = game([]);
    const dir = south(probe.engine, probe.state);
    const { engine, state } = game([], { depth: 'deep', current: { dir, force: 'moderate' } });
    const env = engine.env(state);
    expect(downstreamHexes(env, 'yM4')).toEqual(['yM5']);
    // Board y's hexrow M is one hex wide: its banks face each other across every river hex (7CC4, 7K2, 7H1).
    expect(driftApplies(env, 'yM4')).toBe(false);
    const wide = game([], { depth: 'deep', current: { dir, force: 'moderate' } }, { terrain: { yL4: { terrain: 'river', elevation: -1 }, yL5: { terrain: 'river', elevation: -1 }, yL3: { terrain: 'river', elevation: -1 } } });
    const wenv = wide.engine.env({ ...wide.state, phase: 'APh' });
    expect(driftApplies(wenv, 'yM4')).toBe(true);
    expect(driftDue(wenv, 'yM4', 'am')).toBe(true);
    expect(driftDue(wenv, 'yM4', 'ge')).toBe(false);
    const slow = game([], { depth: 'deep', current: { dir, force: 'slow' } });
    expect(driftApplies(slow.engine.env(slow.state), 'yM4')).toBe(false);
  });
});

describe('B21.6: ice', () => {
  it('under Ground Snow the river is frozen Open Ground; a squad walks across it', () => {
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yL4' }], {}, { ground: 'snow' });
    const env = engine.env(state);
    expect(isFrozen(env, 'yM4')).toBe(true);
    expect(isWaterObstacle(env, 'yM4')).toBe(false);
    const s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
    expect(check(engine, s, { type: 'move.step', to: 'yM4' })).toBeNull();
  });

  it('a vehicle onto the ice: over five tons above the limit a Collapse DR; on 12 the ice gives way with every unit in the hex', () => {
    const { engine, state } = game([{ id: 't', def: 'ru.T34M43', side: 'am', hex: 'yL4', tags: { vca: 0, ca: 0 } }, { id: 'b', def: 'am.666', side: 'am', hex: 'yM4' }], {}, { ground: 'snow' });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 't' }).state;
    engine.forceDice(6, 6);
    s = step(engine, s, 'yM4');
    expect(s.pieces['t']!.loc.kind).toBe('eliminated');
    expect(s.pieces['b']!.loc.kind).toBe('eliminated');
    expect(iceState(engine.env(s)).broken).toEqual(['yM4']);
    expect(isWaterObstacle(engine.env(s), 'yM4')).toBe(true);
  });

  it('an Original HE DR scoring a KIA breaks the ice of its hex: the units on it are lost, the hex is water again', () => {
    const p = game([], {}, { ground: 'snow' });
    const map = statics(p.engine.env(p.state)).map;
    const ca = nearestSpine(map.hex('yN4')!.cube, 0, map.hex('yM4')!.cube)!;
    // To Hit 4+2 -2 = 4 hits (no Critical Hit); IFT 1+1 on the 88's 16 column: a KIA.
    const { engine, state } = makeEngine({
      pieces: [{ id: 'c1', def: 'ge.228c', side: 'ge', hex: 'yN4' }, { id: 'g88', def: 'ge.AA88L', side: 'ge', heldBy: 'c1', tags: { ca } }, { id: 'b', def: 'am.666', side: 'am', hex: 'yM4' }],
      terrain: { ...RIVER, ...BANKS },
      modules: ASL,
      startPhase: 'PFPh',
      dice: [4, 2, 1, 1],
      scenario: { firstSide: 'ge', ssr: [{ module: 'water', params: {} as never, text: 'river' }], weather: { ground: 'snow', wind: { from: 'W', force: 'calm' } } as never },
    });
    expect(isFrozen(engine.env(state), 'yM4')).toBe(true);
    const t = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'g88', target: 'yM4', targetType: 'ITT' } });
    expect(t.state.pieces['b']!.loc.kind).toBe('eliminated');
    expect(iceState(engine.env(t.state)).broken).toEqual(['yM4']);
    expect(isWaterObstacle(engine.env(t.state), 'yM4')).toBe(true);
  });
});
