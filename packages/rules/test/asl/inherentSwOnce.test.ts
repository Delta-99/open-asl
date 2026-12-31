import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, OrdnanceShot, VehicleDef } from '../../src';
import { aslCoreModules, INHERENT_FORM_SW, inherentFormIllegal, piecesModule, turnModule, vehicleMgDefs } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * A BAZ has no ROF (C13.1), and in its MPh a vehicle fires Bounding First Fire again only with a weapon that kept Multiple
 * ROF (D3.3, C2.24). So the M3A1's inherent BAZ (U.S. Vehicle Note Z) fires once as Bounding First Fire in the MPh, and its
 * Inherent crew may not give it counter form again that Player Turn for another shot.
 */
const M3A1: VehicleDef = {
  id: 'am.M3A1ht', nationality: 'am', name: 'M3A1 Halftrack', kind: 'vehicle', tracked: false, movementType: 'halftrack', pp: 15, tow: 7, mp: 16, groundPressure: 'normal',
  af: { hull: { front: 1, side: 1, rear: 1 }, turret: { front: 1, side: 1, rear: 1 } }, turret: 'NT', targetSize: 'small', mg: { aamg: 3 }, maMg: { mg: 'aamg', rof: 1 }, cs: 5, openTopped: true, ceDrm: 2, crewMorale: 8, cvp: 0,
  carriedSw: [{ kind: 'BAZ' }],
};
const PZ: VehicleDef = {
  id: 'ge.pz4h', nationality: 'ge', name: 'PzKpfw IVH', kind: 'vehicle', tracked: true, mp: 12, groundPressure: 'normal', af: { hull: { front: 8, side: 3, rear: 3 }, turret: { front: 8, side: 4, rear: 4 } },
  turret: 'ST', targetSize: 'normal', ma: { type: 'AT', caliber: 75, barrel: 'LL', rof: 1, ammo: { he: true, ap: true } }, mg: { bmg: 2, cmg: 3 }, ceDrm: 2, crewMorale: 8, cvp: 0,
};
const counters: Record<string, CounterDef> = {
  'am.M3A1ht': M3A1 as CounterDef,
  'ge.pz4h': PZ as CounterDef,
  ...Object.fromEntries([M3A1, PZ].flatMap((d) => vehicleMgDefs(d)).map((d) => [d.id, d as CounterDef])),
  'am.BAZ44': { id: 'am.BAZ44', nationality: 'am', kind: 'sw', type: 'BAZ', fp: 8, range: 4, pp: 1, x: 11, latw: { th: [11, 9, 8, 7, 4], tk: 16 } } as CounterDef,
  'am.666': { id: 'am.666', nationality: 'am', kind: 'squad', quality: '1', fp: 6, range: 6, morale: 6, brokenMorale: 6, selfRally: false, assaultFire: true, smoke: 1, elrExempt: false } as CounterDef,
};
const AM_GE = { firstSide: 'am', date: 'Normandy, 10 July 1944', month: 7, sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];

function setup(opts: { phase?: string; dice?: number[]; seed?: string } = {}) {
  const pieces: PieceSpec[] = [
    { id: 'v', def: 'am.M3A1ht', side: 'am', hex: 'uQ5', tags: { vca: 1, ce: true } as never },
    { id: 'p0', def: 'am.666', side: 'am', aboard: 'v' } as PieceSpec,
    // Far enough that the BAZ misses on most DRs and the Panzer (pinned to its hull) never answers.
    { id: 't', def: 'ge.pz4h', side: 'ge', hex: 'uQ8', tags: { vca: 4, ca: 4 } },
  ];
  const g = makeEngine({ board: 'u', scenario: AM_GE, modules: ASL, counters, startPhase: opts.phase ?? 'MPh', seed: opts.seed ?? 'nz', pieces, ...(opts.dice ? { dice: opts.dice } : {}) });
  return { engine: g.engine, state: g.state };
}
const formSw = (s: GameState) => s.pieces['v']!.tags[INHERENT_FORM_SW] as string;
const shotAt = (sw: string): OrdnanceShot => ({ weapon: sw, target: 'uQ8', targetType: 'VTT', backblast: true });
const toMover = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)!.owner !== 'am') s = act(engine, s, { type: 'defPass' } as never).state;
  return s;
};
const decisionId = (engine: Engine, s: GameState) => engine.currentDecision(s)!.id;

describe('D3.3, C13.1: the inherent BAZ fires once as Bounding First Fire', () => {
  it('after its shot the BAZ is no longer offered or accepted in that MPh, even after another MP; nor in the AFPh', () => {
    const { engine, state } = setup({ dice: Array(600).fill(5) });
    let s = toMover(engine, act(engine, state, { type: 'vmove.start', vehicle: 'v' } as never).state);
    s = act(engine, s, { type: 'inherentSw.form', vehicle: 'v' } as never).state;
    const sw = formSw(s);
    s = act(engine, s, { type: 'vmove.bff', shot: shotAt(sw) } as never).state;
    s = toMover(engine, s);
    // Not again from the same hex, the BAZ in hand.
    expect(engine.legalActions(s, 'am').some((a) => a.type === 'vmove.bff' && (a['shot'] as OrdnanceShot).weapon === sw)).toBe(false);
    expect(engine.validate(s, { type: 'vmove.bff', shot: shotAt(sw), side: 'am', decisionId: decisionId(engine, s) } as never)).toMatch(/ROF/);
    // Nor after another MP spent (a Delay, the vehicle stopped first).
    s = toMover(engine, act(engine, s, { type: 'vmove.stop' } as never).state);
    if (engine.legalActions(s, 'am').some((a) => a.type === 'vmove.delay')) s = toMover(engine, act(engine, s, { type: 'vmove.delay', mp: 1 } as never).state);
    expect(engine.legalActions(s, 'am').some((a) => a.type === 'vmove.bff' && (a['shot'] as OrdnanceShot).weapon === sw)).toBe(false);
    expect(engine.validate(s, { type: 'vmove.bff', shot: shotAt(sw), side: 'am', decisionId: decisionId(engine, s) } as never)).toMatch(/ROF/);
    // The AFPh: no second counter form for another shot this Player Turn.
    s = playTo(engine, s, 'am', 'AFPh');
    expect(s.pieces['v']!.tags[INHERENT_FORM_SW]).toBeUndefined();
    expect(inherentFormIllegal(engine.env(s), 'v', 'am', engine.currentDecision(s)!)).toMatch(/BAZ has no ROF/);
    expect(engine.legalActions(s, 'am').some((a) => a.type === 'inherentSw.form')).toBe(false);
    // The next Player Turn it fires again.
    s = playTo(engine, s, 'am', 'PFPh');
    expect(inherentFormIllegal(engine.env(s), 'v', 'am', engine.currentDecision(s)!)).toBeNull();
    expect(engine.legalActions(s, 'am').some((a) => a.type === 'vmove.start' || a.type === 'inherentSw.form')).toBe(true);
  });

  it('a PFPh shot bars another counter form in the AFPh of that Player Turn', () => {
    const { engine, state } = setup({ phase: 'PFPh', dice: Array(600).fill(5) });
    let s = act(engine, state, { type: 'inherentSw.form', vehicle: 'v' } as never).state;
    s = act(engine, s, { type: 'fire.ordnance', shot: shotAt(formSw(s)) } as never).state;
    s = playTo(engine, s, 'am', 'AFPh');
    expect(inherentFormIllegal(engine.env(s), 'v', 'am', engine.currentDecision(s)!)).toMatch(/BAZ has no ROF|Prep Fire/);
    expect(engine.legalActions(s, 'am').some((a) => a.type === 'inherentSw.form')).toBe(false);
  });

});

describe('dice of successive shots in one MPh are drawn on, never repeated', () => {
  it('the BAZ shot advances the game RNG; the next DR in the same MPh decision rolls from the advanced state', () => {
    let same = 0;
    let pairs = 0;
    const seeds = Array.from({ length: 40 }, (_, i) => `rng-${i}`);
    for (const seed of seeds) {
      const { engine, state } = setup({ seed });
      let s = toMover(engine, act(engine, state, { type: 'vmove.start', vehicle: 'v' } as never).state);
      s = act(engine, s, { type: 'inherentSw.form', vehicle: 'v' } as never).state;
      const before = s.rng;
      const r1 = act(engine, s, { type: 'vmove.bff', shot: shotAt(formSw(s)) } as never);
      const first = r1.events.find((e) => e.type === 'dice.rolled')!.payload as { dice: number[] };
      expect(r1.state.rng).not.toEqual(before);
      s = toMover(engine, r1.state);
      // The next DR the moving vehicle makes in the same MPh decision (an ESB attempt): its dice are the next draw.
      const next = engine.legalActions(s, 'am').find((a) => a.type === 'vmove.esb');
      if (!next) throw new Error(`no second shot: ${engine.legalActions(s, 'am').map((a) => a.type).join(',')}`);
      const r2 = engine.submit(s, { ...next, side: 'am', decisionId: decisionId(engine, s) } as never);
      const second = r2.events.find((e) => e.type === 'dice.rolled')?.payload as { dice: number[] } | undefined;
      if (!second) continue;
      pairs++;
      if (second.dice.join() === first.dice.join()) same++;
    }
    // Two independent 2d6 rolls match exactly 1 time in 36 (with order, dice as a pair): far below half of 40.
    expect(pairs).toBeGreaterThan(20);
    expect(same).toBeLessThan(8);
  });
});
