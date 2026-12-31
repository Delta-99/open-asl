import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { MULTIPLE_HIT_DECISION, aslConcealmentModules, aslCoreModules, piecesModule, turnModule, type CounterDef, type ScenarioDef, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS as FX, RU_VS_GE, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * The Collateral Attack Table (ASLRB D.8, D.8A, D.8B) case by case. Its note 1: "Collateral Attack is NA if vehicle is
 * destroyed. If crew/Passengers are/become stunned or shocked, Collateral Attack applies only to the vehicle's Riders";
 * D.8: "Multiple Hits (C3.8) do not cause extra Collateral Attacks". The table's rows: FT and DC vs an unarmored vehicle a
 * General Collateral Attack (A7.308: the ★ Vehicle line, the same DR for the Personnel), Canister a General one, and
 * Small Arms "Includes ATR when used as Small Arms (C13.24)" (note 2), each reaching a CE crew directly on the IFT (note 3).
 * The fixture IFT shifts the DR by 7 on the 24 column, 8 on the 30, 4 on the 12 (… 4 a 1MC, 5 a NMC, 7 nothing).
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
type R = { events: { type: string; payload: unknown }[] };
const evs = (r: R, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const resultOf = (r: R, unit: string) => evs(r, 'sk1.fire.result').filter((p) => p['unit'] === unit);

/** The German 37L AT Gun (15-40mm: Multiple Hits, C3.8). */
const AT37L = { id: 'ge.AT37L', nationality: 'ge', kind: 'gun', type: 'AT', caliber: 37, barrel: 'L', rof: 3, m: 12, targetSize: 'small', mount: 'NT', qsu: true, gunshield: true, ammo: { he: true, ap: true }, repair: 1, removeOnRepair6: true } as CounterDef;
const GUN_COUNTERS: Record<string, CounterDef> = {
  'ge.AT37L': AT37L,
  // An armored halftrack that carries Passengers inside and Riders outside, and a T-34 that carries Riders.
  // (Armor 7 all round, so that a 37mm hit may leave it whole.)
  'ru.ht': { ...(FX['ge.spw2511'] as VehicleDef), id: 'ru.ht', nationality: 'ru', riders: 'class', af: { hull: { front: 7, side: 7, rear: 7 }, turret: { front: 7, side: 7, rear: 7 } } } as CounterDef,
  'ru.t34r': { ...(FX['ru.T34M43'] as VehicleDef), id: 'ru.t34r', riders: 'class' } as CounterDef,
};
const GE_FIRST: Partial<ScenarioDef> = { firstSide: 'ge', date: 'June 1944', month: 6, sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };

/** The 37L in N9 (CA toward N7) and a Russian vehicle in N7 with a HS Passenger `p` (none for a tank) and a HS Rider `rd`. */
/** A test-only rule: the vehicle `v` stays CE through Shock or Stun, as a Carrier does (D6.84). */
const staysCe: RuleModule = { id: 'test.staysCe', ref: 'test', summary: 'test', install: (r) => r.contribute({ id: 'test.staysCe', query: 'vehicle.staysCe', apply: (x, { vehicle: id }) => x || id === 'v' }) };
function gunBed(vehicleDef: string, vTags: Record<string, string | number | boolean>, dice: number[], extra: RuleModule[] = []) {
  const passenger = vehicleDef === 'ru.ht';
  const pieces: PieceSpec[] = [
    { id: 'c', def: 'ge.228c', side: 'ge', hex: 'uN9' },
    { id: 'g', def: 'ge.AT37L', side: 'ge', heldBy: 'c', tags: { ca: 0 } },
    { id: 'v', def: vehicleDef, side: 'ru', hex: 'uN7', tags: { vca: 0, ca: 0, ...vTags } },
    ...(passenger ? [{ id: 'p', def: 'ru.247', side: 'ru', aboard: 'v' } as PieceSpec] : []),
    { id: 'rd', def: 'ru.247', side: 'ru', hex: 'uN7' },
    { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uY10' },
    { id: 'rfar', def: 'ru.447', side: 'ru', hex: 'uA10' },
  ];
  const { engine, state } = makeEngine({ board: 'u', scenario: GE_FIRST, modules: ASL, extra, counters: GUN_COUNTERS, startPhase: 'PFPh', pieces, dice: [...dice, ...Array<number>(60).fill(3)] });
  const s: GameState = { ...state, pieces: { ...state.pieces, rd: { ...state.pieces['rd']!, loc: { kind: 'aboard', by: 'v', as: 'rider' } } } };
  return { engine, s };
}
const shoot = (engine: Engine, s: GameState) => act(engine, s, { type: 'fire.ordnance', shot: { weapon: 'g', target: 'uN7', targetType: 'VTT' } });

describe('D.8 note 1: a Shocked or Stunned vehicle\'s Collateral Attack reaches its Riders only', () => {
  // TH 2+3 (a hull hit); TK 6+5 = 11, above the Final TK# + 1: no effect on the halftrack.
  it('not Stunned: the Specific Collateral Attack reaches its Passenger and its Rider', () => {
    const { engine, s } = gunBed('ru.ht', { ce: true }, [2, 3, 6, 5]);
    const r = shoot(engine, s);
    expect(evs(r, 'sk3.toKill')[0]).toMatchObject({ result: 'none' });
    expect(evs(r, 'asl.prc.collateral').map((c) => [c['kind'], c['units'], c['dr']])).toEqual([['specific', ['p', 'rd'], 11]]);
  });

  it('already Stunned: only its Rider is attacked; the Passenger inside is not', () => {
    const { engine, s } = gunBed('ru.ht', { ce: true, stun: 'fresh' }, [2, 3, 6, 5]);
    const r = shoot(engine, s);
    expect(evs(r, 'sk3.toKill')[0]).toMatchObject({ result: 'none' });
    // The halftrack stays CE (its Passengers would otherwise be Vulnerable, D6.61).
    expect(r.state.pieces['v']!.tags['ce']).toBe(true);
    expect(evs(r, 'asl.prc.collateral').map((c) => c['units'])).toEqual([['rd']]);
    expect(resultOf(r, 'p')).toEqual([]);
    expect(resultOf(r, 'rd')).toHaveLength(1);
  });

  it('Shocked by the hit itself ("are/become"): only its Rider; next Player Turn the Passenger is still aboard and nothing is left on it', () => {
    // TH 3+2 (colored 2 below the white: a turret rear hit, Final TK# 12 − 7 = 5); TK 3+2 = 5, the Final TK#: Shock.
    // It stays CE through the Shock (as a Carrier would, D6.84), so its Passengers would otherwise be Vulnerable.
    const { engine, s } = gunBed('ru.ht', { ce: true }, [3, 2, 3, 2], [staysCe]);
    const r = shoot(engine, s);
    expect(evs(r, 'sk3.toKill')[0]).toMatchObject({ result: 'shock', location: 'turret' });
    expect(r.state.pieces['v']!.tags['shock']).toBeDefined();
    expect(r.state.pieces['v']!.tags['ce']).toBe(true);
    expect(evs(r, 'asl.prc.collateral').map((c) => c['units'])).toEqual([['rd']]);
    expect(resultOf(r, 'p')).toEqual([]);
    const next = playTo(engine, r.state, 'ru', 'MPh');
    expect(next.pieces['p']!.loc).toMatchObject({ kind: 'aboard', by: 'v' });
    expect(next.pieces['p']!.tags['broken']).toBeUndefined();
  });
});

describe('D.8: Multiple Hits do not cause extra Collateral Attacks', () => {
  it('two To Kill DR on the T-34 with a Rider: one Collateral Attack, with the DR the firer uses', () => {
    // TH 3+3 (Original doubles, no CH: two hits); TK 6+5 and 6+4, neither harms the T-34.
    const { engine, s } = gunBed('ru.t34r', {}, [3, 3, 6, 5, 6, 4]);
    const r = shoot(engine, s);
    expect(engine.currentDecision(r.state)!.kind).toBe(MULTIPLE_HIT_DECISION);
    expect(evs(r, 'asl.prc.collateral')).toEqual([]);
    const r2 = act(engine, r.state, { type: 'multipleHit.choose', pick: 'second' });
    expect(evs(r2, 'sk3.toKill').map((k) => [k['dr'], k['result']])).toEqual([[[6, 4], 'none']]);
    const col = evs(r2, 'asl.prc.collateral');
    expect(col.map((c) => [c['kind'], c['units'], c['dr']])).toEqual([['specific', ['rd'], 10]]);
    expect(resultOf(r2, 'rd')).toHaveLength(1);
  });
});

/** An Opel truck with an inherent crew (Morale 7) and a German HS Passenger in Q5; a Russian squad with `sw` adjacent in Q6. */
const TRUCK_COUNTERS: Record<string, CounterDef> = {
  'ru.FT': { ...FX['ge.FT']!, id: 'ru.FT', nationality: 'ru' } as CounterDef,
  'ru.DC': { ...FX['ge.DC']!, id: 'ru.DC', nationality: 'ru' } as CounterDef,
};
/** A test-only DRM on every attack, to bring a Final DR up to the ★ Vehicle line's Kill Number. */
const plus = (n: number): RuleModule => ({ id: 'test.plus', ref: 'test', summary: 'test DRM', install: (r) => r.contribute({ id: 'test.plus', query: 'fire.drm', apply: (v) => v + n }) });
function truckBed(sw: 'ft' | 'dc', drm: number, dice: number[]) {
  const { engine, state } = makeEngine({
    board: 'u',
    scenario: RU_VS_GE,
    modules: ASL,
    extra: [plus(drm)],
    counters: TRUCK_COUNTERS,
    startPhase: 'PFPh',
    dice: [...dice, ...Array<number>(40).fill(3)],
    terrain: { uQ5: { terrain: 'open' }, uQ6: { terrain: 'open' } },
    pieces: [
      { id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 0 } },
      { id: 'h', def: 'ge.247', side: 'ge', aboard: 'tr' },
      { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uQ6' },
      { id: sw, def: sw === 'ft' ? 'ru.FT' : 'ru.DC', side: 'ru', heldBy: 'r1' },
      { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uA1' },
    ],
  });
  return { engine, state };
}

describe('D.8 table: a FT and a DC at a truck (A7.308; General Collateral Attack)', () => {
  it('FT: 24 FP on the ★ Vehicle line, Final DR 11 = Kill 11 immobilizes the truck; its crew and its Passenger take the same DR on the 24 column', () => {
    const { engine, state } = truckBed('ft', 4, [3, 4, 2, 2]);
    const r = act(engine, state, { type: 'fire', decl: { units: [], sw: ['ft'], target: 'uQ5' } });
    expect(evs(r, 'asl.truck.vehicleLine')[0]).toMatchObject({ vehicle: 'tr', column: 24, kill: 11, dr: 11, effect: 'immobilized' });
    expect(evs(r, 'asl.truck.collateral')[0]).toMatchObject({ vehicle: 'tr', kind: 'general', column: 24, dr: 11, result: { kind: 'MC', n: 1 } });
    expect(evs(r, 'asl.prc.collateral')[0]).toMatchObject({ vehicle: 'tr', kind: 'general', column: 24, dr: 11, units: ['h'] });
    expect(resultOf(r, 'h').map((x) => x['result'])).toEqual([{ kind: 'MC', n: 1 }]);
    // The HS passes on 2+2 and stays aboard.
    expect(r.state.pieces['h']!.loc).toEqual({ kind: 'aboard', by: 'tr' });
  });

  it('FT: a Final DR below the Kill Number eliminates the truck, and no Collateral Attack follows (note 1)', () => {
    const { engine, state } = truckBed('ft', 0, [3, 4]);
    const r = act(engine, state, { type: 'fire', decl: { units: [], sw: ['ft'], target: 'uQ5' } });
    expect(evs(r, 'asl.truck.vehicleLine')[0]).toMatchObject({ effect: 'wreck' });
    expect(evs(r, 'asl.truck.collateral')).toEqual([]);
    expect(evs(r, 'asl.prc.collateral')).toEqual([]);
  });

  it('a Thrown DC: 30 FP +2 at the truck\'s Location; not destroyed, its crew and Passenger take the General Collateral Attack on the 30 column', () => {
    // 3+4, +2 Thrown DC, +4: Final 13 against Kill 12, no effect on the truck; on the 30 column 13 is a NMC.
    const { engine, state } = truckBed('dc', 4, [3, 4, 2, 2]);
    const r = act(engine, state, { type: 'fire', decl: { units: [], sw: ['dc'], target: 'uQ5', dcThrow: 'r1' } });
    expect(evs(r, 'asl.truck.vehicleLine')[0]).toMatchObject({ vehicle: 'tr', column: 30, kill: 12, dr: 13, effect: 'none' });
    expect(evs(r, 'asl.truck.collateral')[0]).toMatchObject({ vehicle: 'tr', kind: 'general', column: 30, dr: 13, result: { kind: 'NMC' } });
    expect(evs(r, 'asl.prc.collateral')[0]).toMatchObject({ vehicle: 'tr', kind: 'general', column: 30, units: ['h'] });
    expect(resultOf(r, 'h').map((x) => x['result'])).toEqual([{ kind: 'NMC' }]);
  });
});

/** The U.S. 37LL AT Gun with Canister (C8.4: 12 FP), the Pz IV in N7 at the vertex N7-O7-O8. */
const AT37LL = { id: 'am.AT37LL', nationality: 'am', kind: 'gun', type: 'AT', caliber: 37, barrel: 'LL', rof: 3, m: 12, targetSize: 'small', mount: 'NT', qsu: true, gunshield: true, ammo: { he: true, ap: true }, specialAmmo: [{ kind: 'CANISTER', steps: [{ n: 7, from: { year: 1942, month: 8 } }] }], repair: 1, removeOnRepair6: true } as CounterDef;
function canisterAt(ce: boolean) {
  const scenario: Partial<ScenarioDef> = { firstSide: 'am', date: 'July 1944', month: 7, sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
  const { engine, state } = makeEngine({
    board: 'u',
    scenario,
    modules: ASL,
    counters: { 'am.AT37LL': AT37LL },
    startPhase: 'PFPh',
    dice: [6, 1, ...Array<number>(20).fill(3)],
    pieces: [
      { id: 'c', def: 'am.228c', side: 'am', hex: 'uN9' },
      { id: 'g', def: 'am.AT37LL', side: 'am', heldBy: 'c', tags: { ca: 0 } },
      { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uN7', tags: { vca: 0, ca: 0, ...(ce ? { ce: true } : {}) } },
      { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uA1' },
      { id: 'afar', def: 'am.536', side: 'am', hex: 'uY1' },
    ],
  });
  return act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'g', target: 'uN7', targetType: 'CAN', ammo: 'CANISTER', canister: { corner: 0 } } });
}

describe('D.8 table (OBA/Infantry-and-Area-Target-Types/Canister: G); C8.4 Canister at a CE crew', () => {
  it('a CE Pz IV at the vertex: its crew takes the 12 FP IFT DR with +2 CE (7 + 2 = 9: a NMC on the 12 column)', () => {
    const r = canisterAt(true);
    expect(resultOf(r, 'pz')).toEqual([expect.objectContaining({ result: { kind: 'NMC' }, finalDr: 9, drm: 2 })]);
    expect(evs(r, 'sk3.vehicle.check')[0]).toMatchObject({ vehicle: 'pz', kind: 'MC' });
  });
  it('BU, it has no Vulnerable PRC: the Canister attack leaves it alone', () => {
    const r = canisterAt(false);
    expect(resultOf(r, 'pz')).toEqual([]);
  });
});

describe('D.8 table note 2: an ATR used as Small Arms (C13.24) at a CE crew', () => {
  const atrAt = (ce: boolean) => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: RU_VS_GE,
      modules: ASL,
      startPhase: 'PFPh',
      dice: [2, 3, ...Array<number>(20).fill(3)],
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uQ7' },
        { id: 'atr', def: 'ru.ATR', side: 'ru', heldBy: 'r1' },
        { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0, ...(ce ? { ce: true } : {}) } },
        { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uA1' },
      ],
    });
    return { engine, state, r: act(engine, state, { type: 'fire', decl: { units: [], sw: ['atr'], target: 'uQ5' } }) };
  };
  it('one FP on the IFT, no To Hit DR: the CE crew takes the DR with +2 CE; then the Russian turn goes on and the squad fires again', () => {
    const { engine, r } = atrAt(true);
    expect(evs(r, 'sk2.ordnance.shot')).toEqual([]);
    expect(evs(r, 'sk1.fire.attack')[0]).toMatchObject({ fp: 1, column: 1, dr: [2, 3] });
    expect(resultOf(r, 'pz')).toEqual([expect.objectContaining({ finalDr: 7, drm: 2, explain: [expect.objectContaining({ label: '+2 Crew Exposed' })] })]);
    // Next Russian Player Turn: the squad and its ATR fire again.
    const next = playTo(engine, r.state, 'ru', 'PFPh');
    expect(next.turn).toBe(2);
    expect(engine.legalActions(next, 'ru').some((a) => a.type === 'fire' && (a['decl'] as { sw: string[] }).sw.includes('atr'))).toBe(true);
  });
  it('a BU AFV: the Small Arms attack has no effect on it', () => {
    const { r } = atrAt(false);
    expect(resultOf(r, 'pz')).toEqual([expect.objectContaining({ result: { kind: 'none' }, explain: [expect.objectContaining({ label: 'Buttoned Up: no effect' })] })]);
  });
});
