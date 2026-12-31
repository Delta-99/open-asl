import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, FireAttackCtx, VehicleDef } from '../../src';
import { COLLATERAL_EVENT, VEHICLE_LINE_EVENT, aslCoreModules, inCoveredArc, piecesModule, playerTurnLeftovers, turnModule, vehicleMgDefs } from '../../src';
import { facingOf } from '../../src/sk3/facing';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, TABLES, act, makeEngine, playTo, testMap, type PieceSpec } from '../fixtures';

/*
 * The CE DRM by Target Facing (ASLRB D5.31): "some AFV receive (according to their Vehicle Notes) more protection (or less)
 * depending upon the Target-Facing/Aspect (C3.9) through which they are fired on. ... Non-Fire Lane Residual FP attacks
 * receive the CE DRM that applies to the Side Target Facing." German Vehicle Note G: "+3 DRM against incoming fire through
 * vehicle's front Target Facing instead of the normal +2 DRM for CE status ... does not apply to pre-1943 scenarios for
 * the Marder IIIH" (the counter's "CE: +3F").
 *
 * D.8 Collateral Attack table note 4: "Collateral Attack is NA if hit results in Dud (C7.35)"; SK4 7.12 has no such
 * exception.
 *
 * Here: a Marder III(t)H in yM5 facing hexspine 0, CE; American squads two hexes off through its front and its side.
 */
const MARDER: VehicleDef = {
  id: 'ge.testMarder', name: 'Marder III(t)H', nationality: 'ge', kind: 'vehicle', tracked: true, mp: 14, groundPressure: 'low',
  af: { hull: { front: 4, side: 1, rear: 1 }, turret: { front: 3, side: 1, rear: 1 } }, turret: 'NT', targetSize: 'normal', openTopped: true,
  ma: { type: 'AT', caliber: 75, barrel: 'L', rof: 1, ammo: { he: true, ap: true } }, mg: { bmg: 4 }, ceFrontDrm: 3, ceDrm: 2, crewMorale: 8, cvp: 0,
};
const counters: Record<string, CounterDef> = {
  ...Object.fromEntries([MARDER, ...vehicleMgDefs(MARDER)].map((d) => [d.id, d])),
  'am.MMG': COUNTERS['am.MMG']!,
};
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const sides = (date: string) => ({ firstSide: 'am', date, sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] });
const AT = 'yM5';
const map = testMap();
const at = (n: number) => [...map.hexes()].filter((h) => map.distance(AT, h.id) === n).map((h) => h.id).sort();
const inArc = (spine: number, h: string) => inCoveredArc(map.hex(AT)!.cube, spine, map.hex(h)!.cube);
const facing = (h: string) => facingOf(map.hex(AT)!.cube, 0, map.hex(h)!.cube, MARDER.af.hull);
const FRONT = at(2).find((h) => inArc(0, h) && !inArc(5, h) && !inArc(1, h))!;
const SIDE = at(2).find((h) => facing(h) === 'side')!;

/** "The MG row" To Hit 10 and a MG AP To Kill 6 (the collateralFp fixture's), so the dice decide. */
const tables = {
  toHit: ((def, tt, range) => (def.type === 'MG' ? (tt === 'VTT' && range >= 1 && range <= 12 ? { black: 10, ch: 0, red: 10, chRed: 0 } : null) : TABLES.toHit(def, tt, range))) as typeof TABLES.toHit,
  toKill: ((def, ammo, range) => (def.type === 'MG' ? (ammo === 'AP' ? 6 : null) : TABLES.toKill(def, ammo, range))) as typeof TABLES.toKill,
};

function game(opts: { asl?: boolean; date?: string; from?: string; dice?: number[]; mg?: boolean; ce?: boolean; hill?: string[] } = {}) {
  const pieces: PieceSpec[] = [
    { id: 'v', def: MARDER.id, side: 'ge', hex: AT, tags: { vca: 0, ca: 0, ...(opts.ce === false ? {} : { ce: true }) } },
    { id: 's', def: 'am.666', side: 'am', hex: opts.from ?? FRONT },
    { id: 't', def: 'am.666', side: 'am', hex: SIDE },
    ...(opts.mg ? [{ id: 'm', def: 'am.MMG', side: 'am', heldBy: 's' } as PieceSpec] : []),
  ];
  const terrain = Object.fromEntries((opts.hill ?? []).map((h) => [h, { terrain: 'open', elevation: 2 }]));
  return makeEngine({ pieces, terrain, scenario: sides(opts.date ?? 'June 1944') as never, modules: opts.asl === false ? SK : ASL, counters, tables, startPhase: 'PFPh', dice: opts.dice ?? Array(600).fill(3) });
}

/** The CE label on the crew from an IFT attack of `parts` (hexes), or a Residual FP attack. */
function ceLabel(engine: Engine, s: GameState, attack: Partial<FireAttackCtx>): string | undefined {
  const full: FireAttackCtx = { mode: 'prep', side: 'am', target: AT, parts: [], targets: ['v'], hindrance: 0, ...attack } as FireAttackCtx;
  const res = engine.env(s).explain('fire.unitDrm', { attack: full, unit: 'v' }, 0);
  return res.trace.find((t) => t.id === 'sk3.drm.ce' && !t.suppressedBy)?.label;
}
const part = (hex: string) => ({ piece: 's', firer: 's', kind: 'inherent' as const, hex, range: 6, dist: 2 });
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);

describe('ASLRB D5.31 and German Note G: the Marder III(t)H\'s CE DRM by Target Facing (full ASL)', () => {
  it('the test geometry exists', () => expect([FRONT, SIDE].every(Boolean) && facing(FRONT) === 'front').toBe(true));

  it('in 1944: +3 against a squad through its front Target Facing, +2 from its side', () => {
    const { engine, state } = game();
    expect(ceLabel(engine, state, { parts: [part(FRONT)] })).toBe('+3 Crew Exposed');
    expect(ceLabel(engine, state, { parts: [part(SIDE)] })).toBe('+2 Crew Exposed');
  });

  it('a Fire Group with a part outside the front Target Facing takes the normal +2', () => {
    const { engine, state } = game();
    expect(ceLabel(engine, state, { parts: [part(FRONT), { ...part(SIDE), piece: 't', firer: 't' }] })).toBe('+2 Crew Exposed');
  });

  it('in 1942 the Note does not apply: +2 everywhere', () => {
    const { engine, state } = game({ date: 'November 1942' });
    expect(ceLabel(engine, state, { parts: [part(FRONT)] })).toBe('+2 Crew Exposed');
  });

  it('non-Fire Lane Residual FP takes the Side Target Facing\'s +2; a Fire Lane\'s Residual FP the facing toward its MG (A9.222)', () => {
    const { engine, state } = game();
    expect(ceLabel(engine, state, { residual: true })).toBe('+2 Crew Exposed');
    expect(ceLabel(engine, state, { residual: true, laneFrom: FRONT })).toBe('+3 Crew Exposed');
    expect(ceLabel(engine, state, { residual: true, laneFrom: SIDE })).toBe('+2 Crew Exposed');
  });

  it('the Starter Kit keeps the counter\'s +2 whatever the facing', () => {
    const { engine, state } = game({ asl: false });
    expect(ceLabel(engine, state, { parts: [part(FRONT)] })).toBe('+2 Crew Exposed');
  });

  it('the Collateral Attack of a MG hit through the front takes +3; through the side +2', () => {
    // To Hit 2+3 = 5 (hull); To Kill 5+4 = 9 against Final TK 6 − 4 = 2: no effect on the AFV, so its CE crew is attacked.
    const front = game({ mg: true, dice: [2, 3, 5, 4, ...Array(400).fill(3)] });
    const rf = act(front.engine, front.state, { type: 'fire.ordnance', shot: { weapon: 'm', target: AT, targetType: 'VTT' } } as never);
    expect(ev(rf, 'sk3.toKill')[0]).toMatchObject({ facing: 'front', result: 'none' });
    expect(ev(rf, 'sk3.collateral')[0]).toMatchObject({ target: 'v', drm: 3 });
    const side = game({ mg: true, from: SIDE, dice: [2, 3, 5, 4, ...Array(400).fill(3)] });
    const rs = act(side.engine, side.state, { type: 'fire.ordnance', shot: { weapon: 'm', target: AT, targetType: 'VTT' } } as never);
    expect(ev(rs, 'sk3.toKill')[0]).toMatchObject({ facing: 'side' });
    expect(ev(rs, 'sk3.collateral')[0]).toMatchObject({ target: 'v', drm: 2 });
  });

  it('a squad fires at the Marder through its front, then the next Player Turn it moves and fires normally', () => {
    const { engine, state } = game();
    const r = act(engine, state, { type: 'fire', decl: { units: ['s'], sw: [], target: AT } });
    // DR 3+3 with the +3 CE DRM: Final DR 9 on the crew.
    expect(ev(r, 'sk1.fire.result').find((e) => e['unit'] === 'v')).toMatchObject({ finalDr: 9 });
    const theirs = playTo(engine, r.state, 'ge', 'MPh');
    expect(playerTurnLeftovers(theirs)).toEqual([]);
    const d = engine.currentDecision(theirs)!;
    expect(engine.legalActions(theirs, d.owner).some((a) => a.type === 'vmove.start' || a.type === 'move.start')).toBe(true);
  });
});

describe('ASLRB D.8 table note 4: no Collateral Attack on a Dud (full ASL only)', () => {
  // To Hit 2+3 = 5; To Kill 6+6: a Dud (C7.35).
  const dud = (asl: boolean) => {
    const { engine, state } = game({ asl, mg: true, dice: [2, 3, 6, 6, ...Array(400).fill(3)] });
    return act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'm', target: AT, targetType: 'VTT' } } as never);
  };

  it('full ASL: a Dud on the CE Marder makes no Collateral Attack', () => {
    const r = dud(true);
    expect(ev(r, 'sk3.toKill')[0]).toMatchObject({ result: 'dud' });
    expect(ev(r, 'sk3.collateral')).toEqual([]);
  });

  it('the Starter Kit is unchanged: the Dud still attacks the CE crew (SK4 7.12)', () => {
    const r = dud(false);
    expect(ev(r, 'sk3.toKill')[0]).toMatchObject({ result: 'dud' });
    expect(ev(r, 'sk3.collateral')[0]).toMatchObject({ target: 'v', drm: 2 });
  });
});

describe('ASLRB D5.31, D5.311, D6.61: an Open-Topped AFV fired on from an elevation advantage greater than the range (full ASL)', () => {
  const NEXT = at(1)[0]!;
  const fireFrom = (hex: string, hill: boolean, asl = true) => {
    // DR 4+6 = 10: the ★ Vehicle line leaves the AFV unharmed, so its crew takes the General Collateral Attack.
    const { engine, state } = game({ asl, from: hex, ce: false, hill: hill ? [hex] : [], dice: [4, 6, ...Array(400).fill(3)] });
    return { engine, r: act(engine, state, { type: 'fire', decl: { units: ['s'], sw: [], target: AT } }) };
  };

  it('a squad two levels up at range 1: the Buttoned Up Marder is attacked as unarmored, its crew Vulnerable with the CE DRM reduced to +1', () => {
    const { r } = fireFrom(NEXT, true);
    const line = ev(r, VEHICLE_LINE_EVENT).find((e) => e['vehicle'] === 'v');
    expect(line).toBeDefined();
    const crew = ev(r, COLLATERAL_EVENT).find((e) => e['vehicle'] === 'v');
    // Crew DR: the attack's Final DR plus the +2 CE DRM less one level of advantage beyond the range.
    expect(crew?.['dr']).toBe((line!['dr'] as number) + 1);
  });

  it('on level ground at range 1 the Buttoned Up Marder takes no harm from Small Arms', () => {
    const { r } = fireFrom(NEXT, false);
    expect(ev(r, VEHICLE_LINE_EVENT)).toEqual([]);
  });

  it('two levels up at range 2: no advantage beyond the range, no effect', () => {
    const { r } = fireFrom(at(2).find((h) => facing(h) === 'front')!, true);
    expect(ev(r, VEHICLE_LINE_EVENT)).toEqual([]);
  });

  it('the Starter Kit has no such rule: the same shot from the hill does nothing to the Buttoned Up AFV', () => {
    const { r } = fireFrom(NEXT, true, false);
    expect(ev(r, VEHICLE_LINE_EVENT)).toEqual([]);
  });

  it('into the next Player Turn: nothing left over; the Marder, if it survived, may move', () => {
    const { engine, r } = fireFrom(NEXT, true);
    const theirs = playTo(engine, r.state, 'ge', 'MPh');
    expect(playerTurnLeftovers(theirs)).toEqual([]);
    expect(theirs.turn).toBe(1);
  });
});
