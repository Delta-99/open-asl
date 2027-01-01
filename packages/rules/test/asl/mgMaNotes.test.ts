import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, FireAttackCtx, VehicleDef } from '../../src';
import { aslCoreModules, inCoveredArc, ovrFp, piecesModule, playerTurnLeftovers, shotOutlook, turnModule, vehicleMgDefs } from '../../src';
import { facingOf } from '../../src/sk3/facing';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, TABLES, act, makeEngine, playTo, testMap, type PieceSpec } from '../fixtures';

/*
 * U.S. Vehicle Note 38 (the M16 MGMC) and Multi-Applicable Notes V and AA, read from the counter's fields:
 * - "4 TK DR": "Make four To Kill DR when using the 12.7 column of the AP To Kill Table; only one DR (firer's choice) is used."
 * - "[16]TH": "Maximum range for To Hit purposes (A9.61) is 16 hexes".
 * - "VCA ≤ level NA": "Neither the MA nor CMG may fire at a target that lies within the VCA and is also at the same or a lower
 *   level than the firer [EXC: during CC]"; Q&A to Note V: no OVR with such a weapon.
 * - "CE: +1SRT": "the crew's CE DrM is only +1 when being fired on through the turret's side/rear Target Facing".
 * - "MA: AA": AA capability, so the C2.6 limit on firing at a higher target does not apply.
 * Its MA fires on the IFT with its IFE (C2.29) and Multiple ROF.
 */
const M16: VehicleDef = {
  id: 'am.testM16', name: 'M16', nationality: 'am', kind: 'vehicle', tracked: false, movementType: 'halftrack', mp: 19, groundPressure: 'normal',
  af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 1, side: 0, rear: 0 } }, turret: 'T', targetSize: 'small', openTopped: true,
  ma: { type: 'MG', caliber: 12.7, rof: 3, ife: 24, ammo: { he: true, ap: true }, maxRange: 16 }, mg: {},
  tkDrCount: 4, vcaLevelNa: true, ceTurretSideRearDrm: 1, maAa: true, maNotRemovable: true, ceDrm: 2, crewMorale: 7, cvp: 0,
};
/** A lightly armored target: AF 1 all round. */
const HT: VehicleDef = {
  id: 'ge.testArmored', name: 'Armored', nationality: 'ge', kind: 'vehicle', tracked: true, mp: 14, groundPressure: 'normal',
  af: { hull: { front: 1, side: 1, rear: 1 }, turret: { front: 1, side: 1, rear: 1 } }, turret: 'NT', targetSize: 'normal', mg: {}, ceDrm: 2, crewMorale: 8, cvp: 0,
};
const counters: Record<string, CounterDef> = {
  ...Object.fromEntries([M16, HT, ...vehicleMgDefs(M16), ...vehicleMgDefs(HT)].map((d) => [d.id, d])),
  'ge.467': COUNTERS['ge.467']!,
};
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const SIDES = { firstSide: 'am', date: 'June 1944', sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const AT = 'yM5';
const map = testMap();
const at = (n: number) => [...map.hexes()].filter((h) => map.distance(AT, h.id) === n).map((h) => h.id).sort();
const inVca = (h: string) => inCoveredArc(map.hex(AT)!.cube, 0, map.hex(h)!.cube);
const turretFacing = (h: string, tca: number) => facingOf(map.hex(AT)!.cube, tca, map.hex(h)!.cube, M16.af.turret);
const IN = at(3).find(inVca)!;
const OUT = at(3).find((h) => !inVca(h) && turretFacing(h, 0) === 'side')!;
/** The hexspine whose arc covers `h` from the M16's hex. */
const spineFor = (h: string) => [0, 1, 2, 3, 4, 5].find((s) => inCoveredArc(map.hex(AT)!.cube, s, map.hex(h)!.cube))!;
/** Hexes 16 and 17 hexes off in one direction. */
const FAR = at(17)[0];
const FAR16 = FAR ? at(16).find((h) => spineFor(h) === spineFor(FAR)) : undefined;

/** "The MG row" To Hit 10 within 18 hexes and a MG AP To Kill 6, so the dice decide. */
const tables = {
  toHit: ((def, tt, range) => (def.type === 'MG' ? (tt === 'VTT' && range >= 1 && range <= 18 ? { black: 10, ch: 0, red: 10, chRed: 0 } : null) : TABLES.toHit(def, tt, range))) as typeof TABLES.toHit,
  toKill: ((def, ammo, range) => (def.type === 'MG' ? (ammo === 'AP' ? 6 : null) : TABLES.toKill(def, ammo, range))) as typeof TABLES.toKill,
};

function game(opts: { asl?: boolean; target?: string; vehicleTarget?: boolean; dice?: number[]; ce?: boolean; hill?: string[]; vca?: number; tca?: number; def?: string } = {}) {
  const target = opts.target ?? OUT;
  const pieces: PieceSpec[] = [
    // The turret points at the target unless told otherwise.
    { id: 'v', def: opts.def ?? M16.id, side: 'am', hex: AT, tags: { vca: opts.vca ?? 0, ca: opts.tca ?? spineFor(target), ...(opts.ce === false ? {} : { ce: true }) } },
    opts.vehicleTarget ? { id: 't', def: HT.id, side: 'ge', hex: target, tags: { vca: 0, ca: 0 } } : { id: 't', def: 'ge.467', side: 'ge', hex: target },
  ];
  const terrain = Object.fromEntries((opts.hill ?? []).map((h) => [h, { terrain: 'open', elevation: 1 }]));
  return makeEngine({ pieces, terrain, scenario: SIDES as never, modules: opts.asl === false ? SK : ASL, counters, tables, startPhase: 'PFPh', dice: opts.dice ?? Array(600).fill(3) });
}
const fireIllegal = (engine: Engine, s: GameState, target: string) => engine.env(s).query('fire.illegal', { decl: { units: [], sw: ['v'], target }, mode: 'prep', side: 'am' }, null);
const shotIllegal = (engine: Engine, s: GameState, target: string) => engine.env(s).query('ordnance.illegal', { shot: { weapon: 'v', target, targetType: 'VTT' } as never, mode: 'prep', side: 'am' }, null);
const offered = (engine: Engine, s: GameState, target: string) =>
  engine.legalActions(s, 'am').some((a) => (a.type === 'fire' && (a as unknown as { decl: { sw: string[]; target: string } }).decl.sw.includes('v') && (a as unknown as { decl: { target: string } }).decl.target === target) || (a.type === 'fire.ordnance' && (a as unknown as { shot: { weapon: string; target: string } }).shot.weapon === 'v' && (a as unknown as { shot: { target: string } }).shot.target === target));
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);

describe('U.S. Vehicle Note V: "VCA ≤ level NA" (full ASL)', () => {
  it('the test geometry exists', () => expect([IN, OUT, FAR, FAR16].every(Boolean)).toBe(true));

  it('its IFE may not fire at a target within the VCA at its own level; outside the VCA it may', () => {
    const inside = game({ target: IN });
    expect(fireIllegal(inside.engine, inside.state, IN)).toMatch(/VCA ≤ level NA/);
    expect(offered(inside.engine, inside.state, IN)).toBe(false);
    const outside = game({ target: OUT });
    expect(fireIllegal(outside.engine, outside.state, OUT)).toBeNull();
    expect(offered(outside.engine, outside.state, OUT)).toBe(true);
  });

  it('a target within the VCA on a higher level may be fired on (and, AA, at any range: C2.6)', () => {
    const near = at(1).find(inVca)!;
    const { engine, state } = game({ target: near, hill: [near] });
    expect(fireIllegal(engine, state, near)).toBeNull();
    expect(offered(engine, state, near)).toBe(true);
  });

  it('a firer on a hill may not fire down into its VCA', () => {
    const { engine, state } = game({ target: IN, hill: [AT] });
    expect(fireIllegal(engine, state, IN)).toMatch(/VCA ≤ level NA/);
  });

  it('a To Hit shot by the MA at an AFV within the VCA at its level is refused too; outside it is allowed', () => {
    const inside = game({ target: IN, vehicleTarget: true });
    expect(shotIllegal(inside.engine, inside.state, IN)).toMatch(/VCA ≤ level NA/);
    const outside = game({ target: OUT, vehicleTarget: true });
    expect(shotIllegal(outside.engine, outside.state, OUT)).toBeNull();
    expect(offered(outside.engine, outside.state, OUT)).toBe(true);
  });

  it('the Starter Kit reads no such note', () => {
    const { engine, state } = game({ asl: false, target: IN });
    expect(fireIllegal(engine, state, IN)).toBeNull();
  });

  it('no OVR with such a MA (Q&A to Note V): its IFE adds nothing', () => {
    const { engine, state } = game({ target: OUT });
    expect(ovrFp(engine.env(state), state.pieces['v']!, at(1)[0]!, {}).fp.ife).toBe(0);
  });
});

describe('U.S. Vehicle Note 38: "[16]TH" and "4 TK DR" (full ASL)', () => {
  it('the MA\'s To Hit shot reaches 16 hexes, not 17', () => {
    // The hull turned away (outside the VCA), the turret on the target.
    const vca = (spineFor(FAR!) + 3) % 6;
    const near = game({ target: FAR16, vehicleTarget: true, vca });
    expect(shotIllegal(near.engine, near.state, FAR16!)).toBeNull();
    const far = game({ target: FAR, vehicleTarget: true, vca });
    expect(shotIllegal(far.engine, far.state, FAR!)).toMatch(/maximum range for To Hit purposes is 16 hexes/);
  });

  it('a hit makes four To Kill DR and uses the lowest', () => {
    // To Hit 2+2; To Kill DR 6+5, 4+4, 2+1, 6+6: 3 is used, against Final TK 6 − 1 = 5: eliminated.
    const { engine, state } = game({ target: OUT, vehicleTarget: true, dice: [2, 2, 6, 5, 4, 4, 2, 1, 6, 6, ...Array(400).fill(3)] });
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'v', target: OUT, targetType: 'VTT' } } as never);
    const tk = ev(r, 'sk3.toKill')[0]!;
    expect(tk['drs']).toEqual([[6, 5], [4, 4], [2, 1], [6, 6]]);
    expect(tk).toMatchObject({ dr: [2, 1], result: 'kill' });
  });

  it('a Dud only when every DR is 12', () => {
    const { engine, state } = game({ target: OUT, vehicleTarget: true, dice: [2, 2, 6, 6, 6, 6, 6, 6, 6, 6, ...Array(400).fill(3)] });
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'v', target: OUT, targetType: 'VTT' } } as never);
    expect(ev(r, 'sk3.toKill')[0]).toMatchObject({ result: 'dud' });
  });

  it('the Starter Kit makes one To Kill DR', () => {
    const { engine, state } = game({ asl: false, target: OUT, vehicleTarget: true, dice: [2, 2, 6, 5, 2, 1, ...Array(400).fill(3)] });
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'v', target: OUT, targetType: 'VTT' } } as never);
    const tk = ev(r, 'sk3.toKill')[0]!;
    expect(tk['drs']).toBeUndefined();
    expect(tk).toMatchObject({ dr: [6, 5], result: 'none' });
  });
});

describe('U.S. Vehicle Note 38: "CE: +1SRT" (ASLRB D5.31, full ASL)', () => {
  /** The CE label on the crew from an IFT attack by a squad in `hex`. */
  function ceLabel(engine: Engine, s: GameState, hex: string): string | undefined {
    const full = { mode: 'prep', side: 'ge', target: AT, parts: [{ piece: 't', firer: 't', kind: 'inherent', hex, range: 3, dist: 3 }], targets: ['v'], hindrance: 0 } as unknown as FireAttackCtx;
    return engine.env(s).explain('fire.unitDrm', { attack: full, unit: 'v' }, 0).trace.find((t) => t.id === 'sk3.drm.ce' && !t.suppressedBy)?.label;
  }
  const FRONT = at(3).find((h) => turretFacing(h, 0) === 'front')!;
  const REAR = at(3).find((h) => turretFacing(h, 0) === 'rear')!;

  it('+2 through the turret\'s front, +1 through its side or rear', () => {
    const { engine, state } = game({ tca: 0 });
    expect(ceLabel(engine, state, FRONT)).toBe('+2 Crew Exposed');
    expect(ceLabel(engine, state, OUT)).toBe('+1 Crew Exposed');
    expect(ceLabel(engine, state, REAR)).toBe('+1 Crew Exposed');
  });

  it('the turret, not the hull, decides: turned to the rear, fire from the hull\'s front comes through the turret rear', () => {
    const { engine, state } = game({ tca: 3 });
    expect(ceLabel(engine, state, FRONT)).toBe('+1 Crew Exposed');
  });

  it('the Starter Kit keeps the counter\'s +2', () => {
    const { engine, state } = game({ asl: false, tca: 0 });
    expect(ceLabel(engine, state, OUT)).toBe('+2 Crew Exposed');
  });
});

describe('the M16 fires its IFE into the next Player Turn (full ASL)', () => {
  it('IFE with Multiple ROF outside the VCA; the next Player Turn nothing is left over and it may fire again', () => {
    const { engine, state } = game({ target: OUT, dice: [2, 1, ...Array(600).fill(4)] });
    const r = act(engine, state, { type: 'fire', decl: { units: [], sw: ['v'], target: OUT } });
    expect(ev(r, 'sk1.fire.result').length).toBeGreaterThan(0);
    const next = playTo(engine, r.state, 'am', 'PFPh');
    expect(next.turn).toBe(2);
    expect(playerTurnLeftovers(next)).toEqual([]);
    expect(fireIllegal(engine, next, OUT)).toBeNull();
    expect(fireIllegal(engine, next, IN)).toMatch(/VCA ≤ level NA/);
  });
});

describe('what the shot composer shows (full ASL)', () => {
  it('the To Kill outlook names the four To Kill DR; the Starter Kit\'s none', () => {
    const { engine, state } = game({ target: OUT, vehicleTarget: true });
    expect(shotOutlook(engine.env(state), { weapon: 'v', target: OUT, targetType: 'VTT' } as never, 'prep', 'am').tk).toMatchObject({ drCount: 4 });
    const sk = game({ asl: false, target: OUT, vehicleTarget: true });
    expect(shotOutlook(sk.engine.env(sk.state), { weapon: 'v', target: OUT, targetType: 'VTT' } as never, 'prep', 'am').tk?.drCount).toBeUndefined();
  });
});
