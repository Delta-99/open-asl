import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, bombardTemDrm, counterTerrainIllegal, isMarsh, moveState, piecesModule, statics, terrainOf, turnModule, type HexTerrainSpec, type LosTrace } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Marsh (ASLRB B16) on a synthetic map of board y: yM4 and yM5 are marsh at ground level, yQ4 a marsh hex on a Level 1 hill
 * (so that a unit below it enters it "from a lower elevation", B16.4), everything else Open Ground.
 * - B16.2: a same-level Hindrance, +1 per marsh hex; none between different levels. B16.3: no TEM, not Open Ground.
 * - B16.4: all MF to enter, then no further; twice that from a lower elevation, only by Minimum Move (A4.134); not in the
 *   APh; not by Low Crawl (A10.52); a router at its whole RtPh allotment.
 * - B16.41: no vehicle. B16.43: a vehicle entering a ground-level hex beside marsh off a road checks for Bog.
 * - B16.31: HE into marsh halved. B16.32: from marsh only inherent FP, LMG, LATW, DC, FT; as Area Fire.
 * - B16.1: an unpossessed SW in marsh is lost. B16.5: no Fortification in it. B16.8: Open Ground in snow.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const MARSH: Record<string, HexTerrainSpec> = { yM4: { terrain: 'marsh' }, yM5: { terrain: 'marsh' }, yQ4: { terrain: 'marsh', elevation: 1 } };

function game(pieces: PieceSpec[], opts: { ground?: 'snow'; startPhase?: string; firstSide?: string; roadHexsides?: [string, string][] } = {}) {
  return makeEngine({
    pieces: [...pieces, { id: 'far', def: 'ge.467', side: 'ge', hex: 'yA10' }, { id: 'farAm', def: 'am.666', side: 'am', hex: 'yGG1' }],
    terrain: MARSH,
    modules: ASL,
    ...(opts.roadHexsides ? { roadHexsides: opts.roadHexsides } : {}),
    startPhase: opts.startPhase ?? 'MPh',
    scenario: { firstSide: opts.firstSide ?? 'am', ...(opts.ground ? { weather: { ground: opts.ground, wind: { from: 'W', force: 'calm' } } as never } : {}) },
  });
}
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as Action);
};
function pass(engine: Engine, s: GameState): GameState {
  let n = s;
  while (engine.currentDecision(n)?.kind === 'firstFire') n = act(engine, n, { type: 'defPass', side: engine.currentDecision(n)!.owner }).state;
  return n;
}
const step = (engine: Engine, s: GameState, to: string) => pass(engine, act(engine, pass(engine, s), { type: 'move.step', to }).state);
const offered = (engine: Engine, s: GameState, side: string, to: string) => engine.legalActions(s, side).some((a) => a.type === 'move.step' && a['to'] === to);

describe('B16.2, B16.3: marsh terrain', () => {
  it('no TEM, not Open Ground (no FFMO), Concealment Terrain, no Kindle #', () => {
    const { engine, state } = game([]);
    const env = engine.env(state);
    expect(isMarsh(env, 'yM4')).toBe(true);
    expect(env.query('hex.tem', { hex: 'yM4' }, 0)).toBe(0);
    expect(env.query('hex.openGround', { hex: 'yM4' }, true)).toBe(false);
    expect(terrainOf(env, 'yM4')).toMatchObject({ los: 'hindrance', concealment: true });
    expect(terrainOf(env, 'yM4').fire).toBeUndefined();
  });

  it('a +1 Hindrance per marsh hex to a same-level LOS, none to a LOS from higher ground', () => {
    const { engine, state } = game([]);
    const env = engine.env(state);
    const flat = env.query('los.trace', { from: 'yM2', to: 'yM7' }, { clear: true, hindrance: 0, parts: [] } as LosTrace);
    expect(flat.clear).toBe(true);
    expect(flat.parts.filter((p) => p.terrain === 'marsh').map((p) => p.hex).sort()).toEqual(['yM4', 'yM5']);
    const high = statics(env).map.losAt!({ hex: 'yM2', height: 1 }, { hex: 'yM7', height: 0 });
    expect(high.crossed.filter((x) => x.terrain === 'marsh')).toEqual([]);
  });
});

describe('B16.4: entering marsh', () => {
  it('costs a squad its entire MF allotment; it goes no further that MPh', () => {
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yL4' }]);
    let s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
    expect(check(engine, s, { type: 'move.step', to: 'yM4' })).toBeNull();
    expect(offered(engine, s, 'am', 'yM4')).toBe(true);
    s = step(engine, s, 'yM4');
    const ms = moveState(engine.env(s))!;
    expect(ms.spent['a']).toBe(ms.allowance['a']);
    expect(check(engine, s, { type: 'move.step', to: 'yM5' })).toMatch(/entire MF allotment.*B16\.4/);
    expect(offered(engine, s, 'am', 'yM5')).toBe(false);
  });

  it('not once the stack has spent MF: the refusal names B16.4, and the step is not offered', () => {
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yK4' }]);
    let s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
    s = step(engine, s, 'yL4');
    expect(check(engine, s, { type: 'move.step', to: 'yM4' })).toMatch(/spent MF.*B16\.4/);
    expect(offered(engine, s, 'am', 'yM4')).toBe(false);
  });

  it('from a lower elevation only as a Minimum Move: twice the allotment, then pinned and CX (A4.134 EX)', () => {
    const probe = game([]);
    const below = statics(probe.engine.env(probe.state)).map.neighbors('yQ4').find((h) => !MARSH[h])!;
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: below }]);
    const s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
    expect(check(engine, s, { type: 'move.step', to: 'yQ4' })).toBeNull();
    const r = engine.submit(s, { side: 'am', decisionId: engine.currentDecision(s)!.id, type: 'move.step', to: 'yQ4' } as Action);
    expect(r.events.find((e) => e.type === 'asl.move.minimum')?.payload).toMatchObject({ units: ['a'], to: 'yQ4' });
    const after = playTo(engine, pass(engine, r.state), 'am', 'DFPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass', side: 'ge' } : null));
    expect(after.pieces['a']!.loc).toMatchObject({ hex: 'yQ4' });
    expect(after.pieces['a']!.tags['pinned']).toBe(true);
  });

  it('not in the APh; not by Low Crawl (A10.52); a router pays its whole RtPh allotment', () => {
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yL4' }, { id: 'b', def: 'am.666', side: 'am', hex: 'yL5', tags: { broken: true } }], { startPhase: 'APh' });
    expect(check(engine, state, { type: 'advance', units: ['a'], to: 'yM4' })).toMatch(/APh.*B16\.4/);
    const env = engine.env(state);
    expect(env.query('rout.lowCrawlIllegal', { unit: 'b', to: 'yM5' }, null)).toMatch(/A10\.52/);
    expect(env.query('move.cost', { unit: 'b', from: 'yL5', to: 'yM5', viaRoad: false }, 1)).toBe(env.query('rout.mf', { unit: 'b' }, 6));
  });
});

describe('B16.41, B16.43: vehicles', () => {
  it('no vehicle may enter marsh, with B16.41 named', () => {
    const { engine, state } = game([{ id: 't', def: 'ru.T34M43', side: 'am', hex: 'yL4', tags: { vca: 0, ca: 0 } }]);
    const s = act(engine, state, { type: 'vmove.start', vehicle: 't' }).state;
    expect(engine.env(s).query('vehicle.stepIllegal', { ms: moveState(engine.env(s))!, to: 'yM4' }, null)).toMatch(/B16\.41/);
    expect(offered(engine, s, 'am', 'yM4')).toBe(false);
  });

  it('a ground-level hex beside marsh is a Bog hex off a road, not along one', () => {
    const probe = game([]);
    const map = statics(probe.engine.env(probe.state)).map;
    const beside = map.neighbors('yM4').find((h) => !MARSH[h])!;
    const from = map.neighbors(beside).find((h) => !MARSH[h] && !map.neighbors(h).some((n) => MARSH[n]))!;
    expect(from).toBeTruthy();
    for (const road of [false, true]) {
      const { engine, state } = game([{ id: 't', def: 'ru.T34M43', side: 'am', hex: from, tags: { vca: 0, ca: 0 } }], road ? { roadHexsides: [[from, beside]] } : {});
      const s = act(engine, state, { type: 'vmove.start', vehicle: 't' }).state;
      const env = engine.env(s);
      const ms = moveState(env)!;
      const there = { ...s, ext: { ...s.ext, [Object.keys(s.ext).find((k) => s.ext[k] === ms)!]: { ...ms, hex: beside, from } } };
      expect(engine.env(there).query('vehicle.bogIn', { vehicle: 't', hex: beside, turn: false }, false), `road ${road}`).toBe(!road);
    }
  });
});

describe('B16.31, B16.32: fire into and from marsh', () => {
  it('HE into marsh is halved; not elsewhere', () => {
    const { engine, state } = game([]);
    const env = engine.env(state);
    expect(env.query('fire.heFpInto', { target: 'yM4', fp: 12, kind: 'ordnance' }, 12)).toBe(6);
    expect(env.query('fire.heFpInto', { target: 'yL4', fp: 12, kind: 'oba' }, 12)).toBe(12);
  });

  it('from marsh: inherent FP and the LMG as Area Fire; a MMG may not fire', () => {
    const { engine, state } = game(
      [
        { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM4' },
        { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g' },
        { id: 'h', def: 'ge.467', side: 'ge', hex: 'yM5' },
        { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'h' },
        { id: 'e', def: 'am.666', side: 'am', hex: 'yO4' },
      ],
      { startPhase: 'PFPh', firstSide: 'ge' },
    );
    const env = engine.env(state);
    expect(env.query('fire.partFp', { attack: { targets: [], parts: [], target: 'yO4' } as never, part: { kind: 'inherent', piece: 'g', firer: 'g', hex: 'yM4', range: 1 } as never }, 4)).toBe(2);
    expect(env.query('fire.partFp', { attack: { targets: [], parts: [], target: 'yO4' } as never, part: { kind: 'sw', piece: 'lmg', firer: 'g', hex: 'yM4', range: 1 } as never }, 3)).toBe(1.5);
    expect(check(engine, state, { type: 'fire', decl: { units: ['g'], sw: ['lmg'], target: 'yO4' } })).toBeNull();
    expect(check(engine, state, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'yO4' } })).toMatch(/B16\.32/);
    // What the player is offered: no declaration with the MMG.
    const decls = engine.legalActions(state, 'ge').filter((a) => a.type === 'fire') as unknown as { decl: { sw: string[] } }[];
    expect(decls.some((a) => a.decl.sw.includes('mmg'))).toBe(false);
    expect(decls.some((a) => a.decl.sw.includes('lmg'))).toBe(true);
  });
});

describe('B16.1, B16.5, B16.8', () => {
  it('an unpossessed SW dropped in marsh is lost (B16.1, A4.43)', () => {
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yM4' }, { id: 'mg', def: 'am.MMG', side: 'am', heldBy: 'a' }]);
    const after = act(engine, state, { type: 'move.drop', sw: 'mg' }).state;
    expect(after.pieces['mg']!.loc.kind).toBe('eliminated');
  });

  it('C1.82: a unit in marsh takes -2 on its Bombardment check', () => {
    const { engine, state } = game([]);
    const env = engine.env(state);
    expect(bombardTemDrm(env, 'yM4').map((d) => d.drm)).toEqual([-2]);
    expect(bombardTemDrm(env, 'yL4')).toEqual([]);
  });

  it('B16.5: no Wire, foxhole or trench in marsh', () => {
    const { engine, state } = game([]);
    const env = engine.env(state);
    expect(counterTerrainIllegal(env, { kind: 'wire', hex: 'yM4', hidden: false })).toMatch(/B26\.1/);
    expect(counterTerrainIllegal(env, { kind: 'foxhole', hex: 'yM4', hidden: false, capacity: 1 })).toMatch(/B27\.1/);
    expect(counterTerrainIllegal(env, { kind: 'trench', hex: 'yM4', hidden: false })).toMatch(/B27\.1/);
    expect(counterTerrainIllegal(env, { kind: 'foxhole', hex: 'yL4', hidden: false, capacity: 1 })).toBeNull();
  });

  it('in Ground Snow marsh is Open Ground: entered at 1 MF, no Hindrance, no Bog', () => {
    const { engine, state } = game([{ id: 'a', def: 'am.666', side: 'am', hex: 'yL4' }], { ground: 'snow' });
    const env = engine.env(state);
    expect(isMarsh(env, 'yM4')).toBe(false);
    expect(terrainOf(env, 'yM4').id).toBe('open');
    const flat = env.query('los.trace', { from: 'yM2', to: 'yM7' }, { clear: true, hindrance: 0, parts: [] } as LosTrace);
    expect(flat.parts.filter((p) => p.terrain === 'marsh')).toEqual([]);
    let s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
    s = step(engine, s, 'yM4');
    expect(check(engine, s, { type: 'move.step', to: 'yM5' })).toBeNull();
  });
});

describe('B16: play goes on into the next Player Turn', () => {
  it('a squad that entered marsh is fired on there, and next MPh leaves it and moves and fires normally', () => {
    const { engine, state } = game([
      { id: 'a', def: 'am.666', side: 'am', hex: 'yL4' },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'yP4' },
    ]);
    let s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
    s = step(engine, s, 'yM4');
    s = playTo(engine, s, 'ge', 'PFPh');
    expect(s).toMatchObject({ attacker: 'ge', phase: 'PFPh' });
    expect(s.pieces['a']!.loc).toMatchObject({ hex: 'yM4' });
    expect(check(engine, s, { type: 'fire', decl: { units: ['g'], sw: [], target: 'yM4' } })).toBeNull();
    s = playTo(engine, s, 'am', 'MPh');
    s = act(engine, s, { type: 'move.start', units: ['a'] }).state;
    expect(moveState(engine.env(s))!.spent['a'] ?? 0).toBe(0);
    s = step(engine, s, 'yN4');
    expect(check(engine, s, { type: 'move.step', to: 'yO4' })).toBeNull();
    s = playTo(engine, s, 'am', 'AFPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass', side: 'ge' } : null));
    expect(s.pieces['a']!.loc).toMatchObject({ hex: 'yN4' });
    if (!s.pieces['a']!.tags['broken']) expect(check(engine, s, { type: 'fire', decl: { units: ['a'], sw: [], target: 'yP4' } })).toBeNull();
  });
});
