import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { BUILDING_RUBBLE_EVENT, CELLAR_EVENT, FACTORY_EXIT_EVENT, aslCoreModules, factoryTemApplies, moveState, piecesModule, playerTurnLeftovers, sideToward, turnModule, withinFactory, type FireAttackCtx, type HexTerrainSpec } from '../../src';
import { latwBackblastAt } from '../../src/asl/latw';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, testMap, type PieceSpec } from '../fixtures';

/*
 * Factories (ASLRB B23.74-B23.743) on a synthetic stone Factory of board u's names: uK2, uK3, uK4, uK5, uL3 and uL4, every
 * hexside covered by the depiction except the uK5-uL4 hexside (open ground between them, as the B23.74 EX's E7-D8), uL3 a
 * printed stairwell (a Vehicular-Sized Entrance), and uK6 a rubbled hex of the same Factory (B23.743). Everything else is
 * Open Ground.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCENARIO = { firstSide: 'ru', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };

const probe = testMap({}, 'u');
const ALL = [0, 1, 2, 3, 4, 5];
const without = (hex: string, nb: string) => ALL.filter((k) => k !== sideToward(probe, hex, nb));
const F = (extra: Partial<HexTerrainSpec> = {}): HexTerrainSpec => ({ terrain: 'building-stone', buildingId: 'f1', features: ['factory'], obstacleHeight: 2.5, bypassBlocked: ALL, ...extra });
const FACTORY: Record<string, HexTerrainSpec> = {
  uK2: F(),
  uK3: F(),
  uK4: F(),
  uK5: F({ bypassBlocked: without('uK5', 'uL4') }),
  uL3: F({ features: ['factory', 'factory-stairwell'] }),
  uL4: F({ bypassBlocked: without('uL4', 'uK5') }),
  uK6: { terrain: 'rubble-stone', buildingId: 'f1', features: ['factory'] },
};

function bed(pieces: PieceSpec[], opts: { factory?: boolean; startPhase?: string; dice?: number[] } = {}) {
  return makeEngine({
    board: 'u',
    terrain: opts.factory === false ? Object.fromEntries(Object.entries(FACTORY).map(([h, s]) => [h, { ...s, features: [] }])) : FACTORY,
    scenario: SCENARIO as never,
    modules: ASL,
    startPhase: opts.startPhase ?? 'MPh',
    pieces: [{ id: 'far', def: 'ge.467', side: 'ge', hex: 'uY10' }, ...pieces],
    ...(opts.dice ? { dice: opts.dice } : {}),
  });
}
const attackAt = (target: string, from: string[], extra: Partial<FireAttackCtx> = {}): FireAttackCtx => ({
  mode: 'prep',
  side: 'ru',
  target,
  parts: from.map((hex, i) => ({ piece: `a${i}`, firer: `a${i}`, kind: 'inherent', hex, range: 4, dist: 1 })),
  targets: ['t'],
  hindrance: 0,
  ...extra,
});
const pass = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.owner === 'ge' && engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};

describe('B23.74: a Factory has no upper levels, and its LOS obstacle height', () => {
  it('every Factory hex is one ground Location (hex.locations), whatever its stairwell', () => {
    const { engine, state } = bed([]);
    const env = engine.env(state);
    for (const h of ['uK2', 'uL3']) expect(env.query('hex.locations', { hex: h }, [h])).toEqual([h]);
  });
});

describe('B23.741: LOS inside the Factory', () => {
  it('a LOS traced entirely within the building is clear, +1 Hindrance per Factory hex traced through (D6 to D9 is +2)', () => {
    const { engine, state } = bed([]);
    const env = engine.env(state);
    const t = env.query('los.trace', { from: 'uK2', to: 'uK5' }, { clear: false, hindrance: 0, parts: [] });
    expect(t.clear).toBe(true);
    expect(t.hindrance).toBe(2);
    expect(t.parts.map((p) => p.label)).toEqual(['+1 Factory hindrance', '+1 Factory hindrance']);
    expect(withinFactory(env, 'uK2', 'uK5').within).toBe(true);
  });

  it('without the Factory SSR the same building blocks that LOS', () => {
    const { engine, state } = bed([], { factory: false });
    expect(engine.env(state).query('los.trace', { from: 'uK2', to: 'uK5' }, { clear: true, hindrance: 0, parts: [] }).clear).toBe(false);
  });

  it('a LOS leaving the depiction (across the open uK5-uL4 hexside) is not within the building; nor one into the Factory from outside', () => {
    const { engine, state } = bed([]);
    const env = engine.env(state);
    expect(withinFactory(env, 'uL4', 'uK5').within).toBe(false);
    expect(env.query('los.trace', { from: 'uJ2', to: 'uK5' }, { clear: true, hindrance: 0, parts: [] }).clear).toBe(false);
  });
});

describe('B23.741, B23.743: Factory TEM', () => {
  it('fire traced through the same building gets +1, not the stone building +3; the trace names it', () => {
    const { engine, state } = bed([{ id: 'a0', def: 'ru.447', side: 'ru', hex: 'uK3' }, { id: 't', def: 'ge.467', side: 'ge', hex: 'uK5' }]);
    const env = engine.env(state);
    const a = attackAt('uK5', ['uK3']);
    expect(factoryTemApplies(env, a)).toBe(true);
    const ex = env.explain('fire.drm', { attack: a }, 0);
    expect(ex.trace.find((t) => t.id === 'asl.factory.tem')?.label).toBe('+1 TEM (Factory)');
    expect(ex.trace.find((t) => t.id === 'sk1.drm.tem')?.suppressedBy).toBeTruthy();
  });

  it('building TEM from outside, from a Factory hex whose LOF leaves the depiction (the EX\'s E7 vs D8), and vs Indirect Fire', () => {
    const { engine, state } = bed([]);
    const env = engine.env(state);
    expect(factoryTemApplies(env, attackAt('uK5', ['uJ5']))).toBe(false);
    expect(factoryTemApplies(env, attackAt('uK5', ['uL4']))).toBe(false);
    expect(factoryTemApplies(env, attackAt('uK5', ['uK3'], { ordnance: { targetType: 'ATT', ch: false, column: 8, indirect: true } }))).toBe(false);
    // A Fire Group with one firer outside: the target keeps the building TEM.
    expect(factoryTemApplies(env, attackAt('uK5', ['uK3', 'uJ5']))).toBe(false);
  });

  it('from a rubbled hex of the Factory: +1, as from a Factory Location (B23.743; the EX\'s 4-4-7 in C6 vs D6)', () => {
    const { engine, state } = bed([]);
    expect(factoryTemApplies(engine.env(state), attackAt('uK5', ['uK6']))).toBe(true);
  });

  it('from outside over the rubbled hex and across the depiction into the target: +1 (B23.743; the EX\'s 4-5-8 vs C7)', () => {
    const { engine, state } = bed([]);
    const env = engine.env(state);
    expect(factoryTemApplies(env, attackAt('uK5', ['uK7']))).toBe(true);
    expect(factoryTemApplies(env, attackAt('uK5', ['uK8']))).toBe(true);
    // Not over the rubble: building TEM.
    expect(factoryTemApplies(env, attackAt('uK4', ['uJ4']))).toBe(false);
  });

  it('Residual FP: +1 for a unit that came in across a Factory hexside, building TEM for one that came from outside (B23.741)', () => {
    const { engine, state } = bed([]);
    const env = engine.env(state);
    expect(factoryTemApplies(env, attackAt('uK4', [], { residual: true, moving: { assault: false, viaRoadIntoWoodsRoad: false, from: 'uK3' } }))).toBe(true);
    expect(factoryTemApplies(env, attackAt('uK4', [], { residual: true, moving: { assault: false, viaRoadIntoWoodsRoad: false, from: 'uJ4' } }))).toBe(false);
    expect(factoryTemApplies(env, attackAt('uK5', [], { residual: true, moving: { assault: false, viaRoadIntoWoodsRoad: false, from: 'uL4' } }))).toBe(false);
  });

  it('a Sniper still takes the building TEM (A14.21: "the +1 Factory (but not that building) TEM" is NA)', () => {
    const { engine, state } = bed([]);
    expect(engine.env(state).query('hex.tem', { hex: 'uK5' }, 0)).toBe(3);
  });

  it('no Backblast penalty for a LATW fired from a Factory Location (C13.8 [EXC: Factory]); rubble keeps it', () => {
    const { engine, state } = bed([]);
    const env = engine.env(state);
    expect(latwBackblastAt(env, 'uK4', 'choice')).toBeNull();
    expect(latwBackblastAt(env, 'uK6', null)).toBe('choice');
  });
});

describe('B23.742: Infantry MF', () => {
  const cost = (from: string, to: string) => {
    const { engine, state } = bed([{ id: 'q', def: 'ru.447', side: 'ru', hex: from }]);
    const s = act(engine, state, { type: 'move.start', units: ['q'] }).state;
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.step' && a['to'] === to), `${from} -> ${to} offered`).toBe(true);
    const after = pass(engine, act(engine, s, { type: 'move.step', to }).state);
    return moveState(engine.env(after))?.spent['q'];
  };
  it('one MF from a Factory hex to another across a Factory hexside; two MF into it from outside', () => {
    expect(cost('uK4', 'uK3')).toBe(1);
    expect(cost('uJ4', 'uK4')).toBe(2);
  });
  it('one MF from a rubbled hex of the Factory (B23.743); two across the open hexside', () => {
    expect(cost('uK6', 'uK5')).toBe(1);
    expect(cost('uL4', 'uK5')).toBe(2);
  });
  it('one MF into a friendly-Controlled Vehicular-Sized Entrance from outside; two when the mover\'s side does not Control it', () => {
    expect(cost('uM3', 'uL3')).toBe(2);
    const { engine, state } = bed([{ id: 'q', def: 'ru.447', side: 'ru', hex: 'uM3' }]);
    const held = { ...state, ext: { ...state.ext, 'sk1.control': { hexes: { uL3: 'ru' }, buildings: {} } } };
    const env = engine.env(held);
    expect(env.query('move.cost', { unit: 'q', from: 'uM3', to: 'uL3', viaRoad: false }, 2)).toBe(1);
    expect(env.query('move.cost', { unit: 'q', from: 'uM3', to: 'uK3', viaRoad: false }, 2)).toBe(2);
  });
});

describe('B23.742: vehicles in a Factory', () => {
  function drive(start: string, to: string, def = 'ru.T34M43', extra: PieceSpec[] = [], tags: Record<string, boolean | number | string> = {}) {
    for (const vca of ALL) {
      const { engine, state } = bed([{ id: 'v', def, side: 'ru', hex: start, tags: { vca, ca: vca, ...tags } }, ...extra]);
      const s = pass(engine, act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state);
      const why = engine.env(s).query('vehicle.stepIllegal', { ms: moveState(engine.env(s))!, to, ignoreMp: true }, null);
      if (why && /Covered Arc/.test(why)) continue;
      return { engine, s, why };
    }
    throw new Error('no VCA');
  }

  it('a fully-tracked AFV moves inside at ¼ of its MP allotment (16 → 4), Bog Check +1 not the stone building +4, no cellar and no rubble', () => {
    const { engine, s, why } = drive('uK4', 'uK3');
    expect(why).toBeNull();
    const before = moveState(engine.env(s))!.spent['v'] ?? 0;
    engine.forceDice(1, 2);
    const r = act(engine, s, { type: 'move.step', to: 'uK3' });
    const bog = r.events.find((e) => e.type === 'sk3.vehicle.bog');
    expect(bog?.payload).toMatchObject({ hex: 'uK3', why: 'enter' });
    const labels = (bog!.payload as { explain: { label: string }[] }).explain.map((x) => x.label);
    expect(labels).toContain('+1 moving within a Factory');
    expect(labels.some((l) => /stone building/.test(l))).toBe(false);
    expect(r.events.some((e) => e.type === CELLAR_EVENT || e.type === BUILDING_RUBBLE_EVENT)).toBe(false);
    expect((moveState(engine.env(pass(engine, r.state)))?.spent['v'] ?? 0) - before).toBe(4);
  });

  it('a truck may not move from one Factory hex to another, and says why', () => {
    const { why } = drive('uK4', 'uK3', 'ge.truck');
    expect(why).toMatch(/B23\.742/);
  });

  it('entering from outside is a building entry (half MP, +4 Bog, the cellar risk is gone in a Factory)', () => {
    const { engine, s } = drive('uJ4', 'uK4');
    engine.forceDice(1, 6);
    const r = act(engine, s, { type: 'move.step', to: 'uK4' });
    expect(r.events.some((e) => e.type === CELLAR_EVENT)).toBe(false);
    expect(r.state.pieces['v']!.loc).toMatchObject({ kind: 'hex', hex: 'uK4' });
    expect(r.state.pieces['v']!.tags['factoryEntered']).toBe(true);
  });

  it('leaving, an AFV that entered pays the building cost on top and checks Bog in the Factory first; one set up there does not (Q&A A2.9 & B23.742)', () => {
    const entered = drive('uK2', 'uK1', 'ru.T34M43', [], { factoryEntered: true });
    expect(entered.why).toBeNull();
    entered.engine.forceDice(1, 1);
    const r = act(entered.engine, entered.s, { type: 'move.step', to: 'uK1' });
    expect(r.events.some((e) => e.type === FACTORY_EXIT_EVENT)).toBe(true);
    expect(r.events.find((e) => e.type === 'sk3.vehicle.bog')?.payload).toMatchObject({ hex: 'uK2', why: 'exit' });
    // Colored dr 1 ≤ 0? No: 1 > 0, the hex stands.
    expect(r.events.some((e) => e.type === 'asl.rubble')).toBe(false);
    expect(r.state.pieces['v']!.tags['factoryEntered']).toBeUndefined();
    const setUp = drive('uK2', 'uK1');
    const r2 = act(setUp.engine, setUp.s, { type: 'move.step', to: 'uK1' });
    expect(r2.events.some((e) => e.type === 'sk3.vehicle.bog')).toBe(false);
  });

  it('a CE AFV may move inside the Factory, but may leave only by a friendly Vehicular-Sized Entrance (D5.3)', () => {
    expect(drive('uK4', 'uK3', 'ru.T34M43', [], { ce: true }).why).toBeNull();
    expect(drive('uK2', 'uK1', 'ru.T34M43', [], { ce: true }).why).toMatch(/D5\.3/);
  });
});

describe('B23.741: into the next Player Turn', () => {
  it('a squad that moved inside the Factory fires there next turn with the +1, and nothing of the Factory is left on it', () => {
    const { engine, state } = bed([{ id: 'q', def: 'ru.447', side: 'ru', hex: 'uK4' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK2' }]);
    let s = act(engine, state, { type: 'move.start', units: ['q'] }).state;
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'uK3' }).state);
    s = playTo(engine, s, 'ge', 'PFPh');
    s = playTo(engine, s, 'ru', 'PFPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    const env = engine.env(s);
    expect(s.pieces['q']!.loc).toMatchObject({ hex: 'uK3' });
    expect(factoryTemApplies(env, attackAt('uK2', ['uK3']))).toBe(true);
    expect(env.query('los.trace', { from: 'uK4', to: 'uK2' }, { clear: false, hindrance: 0, parts: [] }).clear).toBe(true);
  });
});
