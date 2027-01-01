import type { Action, Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, ruleRef, swHeldBy } from '../common/pieces';
import { PHASE_DECISION, askPhaseOwner } from '../common/turn';
import { T } from '../sk1/status';
import type { IftResult } from '../common/statics';
import type { FireAttackCtx } from '../sk1/fire';
import type { HitInfo, ShotCtx } from '../sk2/ordnance';
import { moveState } from '../sk1/movement';
import { P as MP, type CheckGroupFn } from '../sk1/morale';
import { pieceOf, setTags } from '../sk1/status';
import { T3, abandonedReason, isAbandoned, isCe, isWreck, vehicle, vehicleHasCrew } from './status';
import type { Facing } from './facing';
import { noteOriginalDr } from '../common/dice';

/** The CE DRM of `unit`'s crew against an attack (`vehicle.ceDrm`; the counter's in the Starter Kit, SK4 7.7). */
export const ceDrmOf = (env: QueryEnv, unit: PieceId, at: { attack?: FireAttackCtx; from?: HexId; facing?: Facing; location?: 'hull' | 'turret' } = {}): number =>
  env.query('vehicle.ceDrm', { vehicle: unit, ...at }, vehicle(env, pieceOf(env, unit))?.ceDrm ?? 0);

/*
 * What happens to a vehicle (SK4 7.10, 3.2.3, 3.1 g): Shock and Unconfirmed Kill with their Rally
 * Phase recuperation, Stun and STUN (Recall), Immobilization, wrecks, and how a Crew Exposed crew
 * takes an IFT result. The To Kill module decides which of these a hit causes; Infantry fire on a
 * CE crew comes here too.
 */

export type VehicleEffect = 'wreck' | 'immobilized' | 'shock' | 'stun' | 'STUN' | 'bu';

/** A vehicle that is Shocked, Stunned, Immobilized or wrecked while moving comes to a halt (SK4 7.10). */
export function haltMover(ctx: Ctx, vehicleId: PieceId) {
  const ms = moveState(ctx);
  if (!ms?.vehicle || ms.units[0] !== vehicleId) return;
  ctx.emit('sk1.move.state', { state: { ...ms, halted: true, vehicle: { ...ms.vehicle, stopped: true, started: false, freeStop: false } } });
}

/**
 * What a stun result does to this vehicle: a second stun, or any stun on a One Man Turret, is a STUN with Recall
 * (SK4 7.10). Whoever reports a stun before applying it asks here, so the report and the counter agree.
 */
export function stunOutcome(env: QueryEnv, p: Piece): 'stun' | 'STUN' {
  return p.tags[T3.stun] !== undefined || vehicle(env, p)?.turret === '1MT' ? 'STUN' : 'stun';
}

declare module '@asl/engine' {
  interface QueryCatalog {
    /**
     * Whether a vehicle whose MA has just been disabled is Recalled (SK4 7.10: always). Full ASL Recalls it only once its MA
     * and all its Secondary Armament are disabled, and never one with Passenger or Towing capability (ASLRB D3.7).
     */
    'vehicle.recallOnDisabled': { ctx: { vehicle: PieceId }; value: boolean };
    /** Whether Shock and UK roll for recuperation as the RPh ends (full ASL, ASLRB C7.42) instead of as it begins (SK4 3.1 g). */
    'vehicle.recuperationAtRphEnd': { ctx: Record<string, never>; value: boolean };
    /**
     * The Morale of a vehicle's inherent crew for its TC/MC: the counter's (SK4 7.9). Full ASL: an Armor Leader's when one
     * is in the vehicle (ASLRB D3.42), an Inexperienced Crew's 6 (D3.45).
     */
    'vehicle.crewMorale': { ctx: { vehicle: PieceId }; value: number };
    /**
     * Whether a vehicle's crew stays Crew Exposed through a Shock or Stun (SK4 7.10: never, it Buttons Up). Full ASL: a
     * Carrier is never BU, its crew "remain CE if stunned or shocked" (ASLRB D6.84).
     */
    'vehicle.staysCe': { ctx: { vehicle: PieceId }; value: boolean };
    /**
     * Why the crew of a vehicle may not repair its weapons beyond the Starter Kit's reasons (SK4 7.8), or null. Full ASL: a
     * Temporary crew repairs nothing (Q&A to ASLRB A21.22 & D6.5).
     */
    'vehicle.repairIllegal': { ctx: { vehicle: PieceId }; value: string | null };
    /**
     * Why the unit `by` aboard the vehicle, other than its crew, may not try to repair its malfunctioned `weapon`, or null.
     * Default: only the crew repairs a vehicle's weapons (SK4 7.8). Full ASL: a hero Rider repairs its AAMG (ASLRB D3.7).
     */
    'vehicle.repairByIllegal': { ctx: { vehicle: PieceId; weapon: PieceId | 'ma'; by: PieceId }; value: string | null };
  }
}

/** The Morale the vehicle's inherent crew checks on (`vehicle.crewMorale`). */
export const crewMoraleOf = (env: QueryEnv, vehicleId: PieceId): number => env.query('vehicle.crewMorale', { vehicle: vehicleId }, vehicle(env, pieceOf(env, vehicleId))!.crewMorale);

/**
 * What a rule after the effect needs to know of its cause: full ASL, a Close Combat attack gives no Immobilization TC and no
 * Crew Survival (ASLRB D5.5, D5.6), nor does an Unconfirmed Kill a Crew Survival DR (C7.42).
 */
export interface VehicleEffectOpts {
  cc?: boolean;
  noSurvival?: boolean;
  /** A STUN that a Stun became (a second Stun, or any Stun of a One Man Turret, SK4 7.10), as the status event says. */
  fromStun?: boolean;
  /**
   * The ordnance hit whose To Kill DR destroyed the vehicle, for a rule that repeats that attack against another vehicle with
   * its Original DR (full ASL: an AFV aboard a destroyed LVT4, U.S. Vehicle Note 51). No Starter Kit rule reads it.
   */
  ordnanceHit?: { sc: ShotCtx; hit: HitInfo };
  /**
   * The non-ordnance attack that destroyed the vehicle (a FT or DC To Kill attempt), repeated against another AFV with its
   * Original DR and `extraDrm` added to its own DRM (full ASL: an AFV aboard a destroyed LVT4, U.S. Vehicle Note 51). No
   * Starter Kit rule reads it.
   */
  repeat?: (ctx: Ctx, afv: PieceId, extraDrm: number) => void;
}
/** Procedures of the vehicle status rules. */
export const VS = { effectApplied: 'sk3.vehicleStatus.effectApplied', crewResult: 'sk3.vehicleStatus.crewResult', prcCollateral: 'sk3.vehicleStatus.prcCollateral' } as const;
/**
 * A Collateral Attack on a vehicle's Vulnerable Passengers and Riders (ASLRB D.8), made after the attack on the vehicle with
 * the same Original DR `originalDr` on IFT column `column`; the crew's own Collateral result goes through `crewTakesResult`
 * where it always has. `kind`: Specific (D.8A, only a CE DRM) or General (D.8B, the attack's own DRM: `attack`, `finalDr`).
 * The Starter Kit has no PRC: nothing happens. Full ASL fills it (`asl/prc.ts`).
 */
export interface PrcCollateralOpts {
  vehicle: PieceId;
  column: number;
  /** The Original DR (ignored with `rollLabel`). */
  originalDr: number;
  /** A new DR is made for the attack, only if there is Vulnerable PRC to attack (D.8 table note 6), and so labelled. */
  rollLabel?: string;
  kind: 'general' | 'specific';
  reason: string;
  /** The attack on the vehicle, for a General Collateral Attack's own DRM (D.8B). */
  attack?: FireAttackCtx;
  /** The Final DR of a General attack before the vehicle's own DRM (its range, Hindrance and the attack's other DRM). */
  finalDr?: number;
  /** The results of the attack being resolved, which the PRC's join. */
  out?: Record<PieceId, IftResult>;
}
export type PrcCollateralFn = (ctx: Ctx, opts: PrcCollateralOpts) => void;
/** A Collateral Attack on a vehicle's Vulnerable PRC (`VS.prcCollateral`): nothing in the Starter Kit. */
export const prcCollateralOf = (ctx: Ctx, opts: PrcCollateralOpts): void => ctx.proc<PrcCollateralFn>(VS.prcCollateral)(ctx, opts);
/**
 * How a vehicle's Inherent crew takes an IFT result (`crewTakesResult`): the Starter Kit's Stun/STUN/BU (SK4 7.10). Full ASL
 * sends a crew attacked through an unarmored Target Facing to the Infantry results instead (ASLRB D5.311).
 */
export type CrewResultFn = (ctx: Ctx, vehicleId: PieceId, res: IftResult, reason: string, exposed: boolean | 'unprotected', afterRoll?: (dice: readonly number[]) => number) => void;
/**
 * Called once a vehicle is wrecked or Immobilized (`before`: the piece as it was). Nothing in the Starter Kit; full ASL hangs
 * the Burning Wreck, Crew Survival and the Immobilization TC on it (ASLRB C7.6, D5.5, D5.6).
 */
export type EffectAppliedFn = (ctx: Ctx, vehicleId: PieceId, effect: 'wreck' | 'immobilized', before: Piece, opts: VehicleEffectOpts) => void;

/**
 * A Stunned, Shocked or Immobilized vehicle "immediately Stops ... if moving/in Motion" (SK4 7.10). A DEFENDER's vehicle
 * was a Moving Target only by being in Motion (glossary: "moved into a new hex this Player Turn, or that is in Motion, or
 * that started its MPh in Motion"), so it stops being one; the ATTACKER's moved or started its MPh this Player Turn.
 */
const stopped = (ctx: Ctx, p: Piece): Record<string, null> => ({ [T3.motion]: null, ...(p.side !== ctx.state.attacker && p.tags[T3.movingTarget] ? { [T3.movingTarget]: null } : {}) });
/** The tags that Stop a vehicle with no Stop MP spent (SK4 7.10; ASLRB D5.311 a crew that breaks). */
export const stopTags = stopped;

/** The CE tag a Shock or Stun leaves (SK4 7.10: BU; full ASL, a Carrier stays CE, ASLRB D6.84). */
const buOnStun = (ctx: Ctx, id: PieceId): Record<string, null> => (ctx.query('vehicle.staysCe', { vehicle: id }, false) ? {} : { [T3.ce]: null });

/** Apply an effect to a vehicle and say so (`by`: what caused it). */
export function applyVehicleEffect(ctx: Ctx, vehicleId: PieceId, effect: VehicleEffect, by: string, opts: VehicleEffectOpts = {}) {
  const p = pieceOf(ctx, vehicleId);
  if (isWreck(p)) return;
  const d = vehicle(ctx, p)!;
  switch (effect) {
    case 'wreck': {
      const vp = ctx.query('vp.casualty', { unit: vehicleId }, 0);
      setTags(ctx, vehicleId, { [T3.wreck]: true, [T3.motion]: null, [T3.ce]: null, [T3.shock]: null, [T3.stun]: null, [T3.stunRecall]: null, [T3.bff]: null, fire: null, acq: null, acqHex: null, acqUnits: null, acqLevel: null });
      ctx.emit('sk3.vehicle.wrecked', { vehicle: vehicleId, by });
      ctx.emit('sk1.casualty', { unit: vehicleId, side: p.side, kind: 'eliminated', defId: p.defId, vp, turn: ctx.state.turn, phase: ctx.state.phase, reason: by });
      haltMover(ctx, vehicleId);
      ctx.proc<EffectAppliedFn>(VS.effectApplied)(ctx, vehicleId, 'wreck', p, opts);
      break;
    }
    case 'immobilized':
      setTags(ctx, vehicleId, { [T3.immob]: true, ...stopped(ctx, p), [T3.bog]: null });
      ctx.emit('sk3.vehicle.status', { vehicle: vehicleId, status: 'immobilized', by });
      haltMover(ctx, vehicleId);
      ctx.proc<EffectAppliedFn>(VS.effectApplied)(ctx, vehicleId, 'immobilized', p, opts);
      break;
    case 'shock':
      // A Shocked AFV's crew can do nothing; if CE they Button Up at once (7.10). Shocked again: a UK counter flips back to Shock.
      setTags(ctx, vehicleId, { [T3.shock]: 'shock', ...buOnStun(ctx, vehicleId), ...stopped(ctx, p) });
      ctx.emit('sk3.vehicle.status', { vehicle: vehicleId, status: 'shock', by });
      haltMover(ctx, vehicleId);
      break;
    case 'stun': {
      // A second Stun (or any on a One Man Turret) is a STUN with Recall (7.10).
      if (stunOutcome(ctx, p) === 'STUN') {
        applyVehicleEffect(ctx, vehicleId, 'STUN', by, { fromStun: true });
        return;
      }
      setTags(ctx, vehicleId, { [T3.stun]: 'fresh', ...buOnStun(ctx, vehicleId), ...stopped(ctx, p) });
      ctx.emit('sk3.vehicle.status', { vehicle: vehicleId, status: 'stun', by });
      haltMover(ctx, vehicleId);
      break;
    }
    case 'STUN':
      setTags(ctx, vehicleId, { [T3.stun]: 'fresh', [T3.stunRecall]: true, [T3.recall]: true, ...buOnStun(ctx, vehicleId), ...stopped(ctx, p) });
      ctx.emit('sk3.vehicle.status', { vehicle: vehicleId, status: 'STUN', by, ...(opts.fromStun ? { fromStun: true } : {}) });
      haltMover(ctx, vehicleId);
      break;
    case 'bu':
      if (isCe(p) && d.openTopped) {
        // An Open-Topped crew stays CE under a Pin, but counts as pinned for the Player Turn (7.13).
        setTags(ctx, vehicleId, { otPinned: true });
        ctx.emit('sk3.vehicle.status', { vehicle: vehicleId, status: 'pinned', by });
      } else if (isCe(p)) {
        setTags(ctx, vehicleId, { [T3.ce]: null });
        ctx.emit('sk3.vehicle.status', { vehicle: vehicleId, status: 'bu', by });
      }
      break;
  }
}

/**
 * A Crew Exposed crew takes an IFT result (SK4 3.2.3, 7.10): a KIA or K Stuns the AFV with Recall
 * (STUN); a failed MC Stuns it; an original 12 on the MC is a STUN; a pin Buttons it Up; a PTC
 * failed Buttons it Up (a pinned CE crew must BU, 3.2.3). `exposed`: a crew that is vulnerable though
 * Buttoned Up, an Open-Topped one fired on from its own hex (SK4 7.13, ASLRB A7.211); 'unprotected': full ASL, one
 * attacked through an unarmored Target Facing/Aspect, with no (or a reduced) CE DRM (ASLRB D5.311).
 */
export function crewTakesResult(ctx: Ctx, vehicleId: PieceId, res: IftResult, reason: string, exposed: boolean | 'unprotected' = false, afterRoll?: (dice: readonly number[]) => number) {
  ctx.proc<CrewResultFn>(VS.crewResult)(ctx, vehicleId, res, reason, exposed, afterRoll);
}

/** The Starter Kit's `crewTakesResult` (SK4 3.2.3, 7.10, 7.13). */
function skCrewTakesResult(ctx: Ctx, vehicleId: PieceId, res: IftResult, reason: string, exposed: boolean | 'unprotected' = false, afterRoll?: (dice: readonly number[]) => number) {
  const p = pieceOf(ctx, vehicleId);
  // No crew to take it: an unarmed vehicle's Inherent Driver (full ASL, ASLRB D5.1; every SK vehicle has a crew).
  if ((!isCe(p) && !exposed) || isWreck(p) || !vehicleHasCrew(ctx, vehicleId)) return;
  const morale = crewMoraleOf(ctx, vehicleId);
  switch (res.kind) {
    case 'none':
      return;
    case 'KIA':
    case 'K':
      applyVehicleEffect(ctx, vehicleId, 'STUN', `${reason}: ${res.kind} on the CE crew`);
      return;
    case 'PTC': {
      const roll = ctx.roll(`PTC for the crew of ${vehicleId}`);
      noteOriginalDr(ctx, roll, 'TC', p.side, vehicleId);
      const passed = roll.total <= morale;
      ctx.emit('sk3.vehicle.check', { vehicle: vehicleId, kind: 'PTC', dr: roll.dice as [number, number], morale, passed, reason });
      if (!passed) applyVehicleEffect(ctx, vehicleId, 'bu', `${reason}: pinned crew`);
      return;
    }
    case 'NMC':
    case 'MC': {
      const roll = ctx.roll(`${res.n ? `${res.n}MC` : 'NMC'} for the crew of ${vehicleId}`);
      noteOriginalDr(ctx, roll, 'MC', p.side, vehicleId);
      // A DRM known only after the roll (full ASL: a WP NMC's TEM, ASLRB A24.31); none otherwise.
      const mod = (res.n ?? 0) + (afterRoll?.(roll.dice) ?? 0);
      const final = roll.total + mod;
      const passed = final <= morale;
      ctx.emit('sk3.vehicle.check', { vehicle: vehicleId, kind: 'MC', dr: roll.dice as [number, number], mod, morale, passed, reason });
      if (roll.total === 12) applyVehicleEffect(ctx, vehicleId, 'STUN', `${reason}: the CE crew rolled 12 on its MC`);
      else if (!passed) applyVehicleEffect(ctx, vehicleId, 'stun', `${reason}: the CE crew failed its MC`);
      else if (final === morale) applyVehicleEffect(ctx, vehicleId, 'bu', `${reason}: the CE crew pinned`);
      return;
    }
  }
}

/** Possible Shock (SK4 7.10): a NTC on the crew's morale; failure Shocks the AFV. */
export function possibleShock(ctx: Ctx, vehicleId: PieceId, reason: string): boolean {
  const p = pieceOf(ctx, vehicleId);
  const morale = crewMoraleOf(ctx, vehicleId);
  const roll = ctx.roll(`Possible Shock: NTC for ${vehicleId}`);
  noteOriginalDr(ctx, roll, 'TC', p.side, vehicleId);
  const passed = roll.total <= morale;
  ctx.emit('sk3.vehicle.check', { vehicle: vehicleId, kind: 'NTC', dr: roll.dice as [number, number], morale, passed, reason });
  if (!passed) applyVehicleEffect(ctx, vehicleId, 'shock', reason);
  return !passed;
}

/**
 * Shock recuperation (SK4 7.10; ASLRB C7.42): every Shocked AFV of both sides rolls a dr: Shock 1-2 recovers, 3-6 flips to
 * UK; UK 1-3 recovers, 4-6 is a wreck (with "no DR for Crew Survival", C7.42).
 */
export function shockRecuperation(ctx: Ctx) {
  for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags[T3.shock] !== undefined && !isWreck(x)).sort(byId)) {
    const from = p.tags[T3.shock] as 'shock' | 'uk';
    const dr = ctx.roll(`Shock recuperation for ${p.id}`, 1).dice[0]!;
    if (from === 'shock') {
      if (dr <= 2) {
        setTags(ctx, p.id, { [T3.shock]: null });
        ctx.emit('sk3.vehicle.recuperation', { vehicle: p.id, dr, from, result: 'recovered' });
      } else {
        setTags(ctx, p.id, { [T3.shock]: 'uk' });
        ctx.emit('sk3.vehicle.recuperation', { vehicle: p.id, dr, from, result: 'uk' });
      }
    } else if (dr <= 3) {
      setTags(ctx, p.id, { [T3.shock]: null });
      ctx.emit('sk3.vehicle.recuperation', { vehicle: p.id, dr, from, result: 'recovered' });
    } else {
      ctx.emit('sk3.vehicle.recuperation', { vehicle: p.id, dr, from, result: 'wreck' });
      applyVehicleEffect(ctx, p.id, 'wreck', 'Unconfirmed Kill', { noSurvival: true });
    }
  }
}

/**
 * Why a vehicle may not try to repair a weapon now (SK4 3.1 c, 7.2, 7.8), or null. `weapon`: 'ma' or a MG piece id. `by`: a
 * unit aboard other than its crew making the attempt (`vehicle.repairByIllegal`; full ASL's hero Rider, ASLRB D3.7).
 */
export function repairIllegal(env: QueryEnv, vehicleId: PieceId, weapon: PieceId | 'ma', side: string, by?: PieceId): string | null {
  const p = env.state.pieces[vehicleId];
  const d = p && vehicle(env, p);
  if (!p || !d) return 'Not a vehicle';
  if (p.side !== side) return 'Not your vehicle';
  if (env.state.phase !== 'RPh') return 'Not the Rally Phase';
  if (isWreck(p)) return 'A wreck repairs nothing';
  const crew = by === undefined || by === vehicleId;
  if (!crew) {
    // The crew's state does not bar another unit's attempt.
    const why = env.query('vehicle.repairByIllegal', { vehicle: vehicleId, weapon, by }, `Only the vehicle's crew repairs its weapons (${ruleRef(env, 'SK4 7.8', 'ASLRB A9.72, D3.7')})`);
    if (why) return why;
  } else {
    // Not while Shocked or Unconfirmed Kill (7.2).
    if (p.tags[T3.shock] !== undefined) return 'A Shocked crew cannot repair';
    if (isAbandoned(p)) return abandonedReason('repair');
    const extra = env.query('vehicle.repairIllegal', { vehicle: vehicleId }, null);
    if (extra) return extra;
  }
  if (weapon === 'ma') {
    if (!d.ma) return 'The vehicle has no Main Armament';
    if (p.tags[T3.maDisabled]) return 'The Main Armament is disabled for good';
    if (!p.tags[T.malf]) return 'The Main Armament is not malfunctioned';
    if (p.tags[REPAIR_TRIED + 'ma']) return 'Already attempted this Rally Phase';
    return null;
  }
  const w = env.state.pieces[weapon];
  if (!w || w.loc.kind !== 'held' || w.loc.by !== vehicleId) return 'Not a weapon of this vehicle';
  const wd = w && (env.statics as { counters: Record<string, { kind: string; type?: string; fixed?: boolean }> }).counters[w.defId];
  if (!wd || wd.kind !== 'sw' || !wd.fixed) return 'Not a vehicular machine gun';
  if (w.tags[T3.mgDisabled]) return 'That machine gun is disabled for good';
  if (!w.tags[T.malf]) return 'That machine gun is not malfunctioned';
  // An AAMG is repaired only by a CE crew (7.8).
  if (crew && wd.type === 'AAMG' && !isCe(p)) return 'The AAMG is repaired only while Crew Exposed';
  if (w.tags[REPAIR_TRIED]) return 'Already attempted this Rally Phase';
  return null;
}
const REPAIR_TRIED = 'repairTried_';

export const vehicleStatusModule: RuleModule = {
  id: 'sk3.vehicleStatus',
  ref: 'SK4 3.1 g, 3.2.3, 7.10',
  summary: 'Shock/UK recuperation, stun, STUN and Recall, Immobilization and wrecks.',
  requires: ['sk1.rally', 'sk3.vehicles'],
  install(r) {
    r.event<{ vehicle: PieceId; by: string }>({ type: 'sk3.vehicle.wrecked', apply() {} });
    r.procedure<EffectAppliedFn>(VS.effectApplied, () => () => {});
    r.procedure<CrewResultFn>(VS.crewResult, () => skCrewTakesResult);
    r.procedure<PrcCollateralFn>(VS.prcCollateral, () => () => {});
    r.event<{ vehicle: PieceId; status: 'immobilized' | 'shock' | 'stun' | 'STUN' | 'bu' | 'uk' | 'recovered'; by: string; fromStun?: true }>({ type: 'sk3.vehicle.status', apply() {} });
    r.event<{ vehicle: PieceId; kind: 'MC' | 'PTC' | 'NTC'; dr: [number, number]; mod?: number; morale: number; passed: boolean; reason: string }>({ type: 'sk3.vehicle.check', apply() {} });
    r.event<{ vehicle: PieceId; dr: number; from: 'shock' | 'uk'; result: 'recovered' | 'uk' | 'wreck' }>({ type: 'sk3.vehicle.recuperation', apply() {} });

    // RPh step g (SK4 3.1): every Shocked AFV rolls for recuperation, both sides; full ASL at the end of the RPh instead
    // (ASLRB C7.42: "At the end of the next RPh"), by `vehicle.recuperationAtRphEnd`.
    r.on<{ phase: string }>({
      id: 'sk3.vehicleStatus.recuperation',
      event: 'turn.phaseStarted',
      priority: 5,
      handler(ctx, ev) {
        if (ev.payload.phase !== 'RPh' || ctx.query('vehicle.recuperationAtRphEnd', {}, false)) return;
        shockRecuperation(ctx);
      },
    });
    r.on<{ phase: string }>({
      id: 'sk3.vehicleStatus.recuperationAtEnd',
      event: 'turn.phaseEnded',
      priority: 5,
      handler(ctx, ev) {
        if (ev.payload.phase === 'RPh' && ctx.query('vehicle.recuperationAtRphEnd', {}, false)) shockRecuperation(ctx);
      },
    });
    // End of the Player Turn: a Stun counter flips to its +1 side (7.10).
    r.on<{ phase: string }>({
      id: 'sk3.vehicleStatus.stun-flip',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'CCPh') return;
        for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags[T3.stun] === 'fresh').sort(byId)) setTags(ctx, p.id, { [T3.stun]: 'plus1' });
      },
    });
    // RPh step c (SK4 3.1): a Good Order vehicle may try to repair each broken MG or its MA: a dr of 1 repairs, a 6 disables it for good (a disabled MA Recalls the vehicle, 7.10).
    r.event<{ vehicle: PieceId; weapon: PieceId | 'ma'; dr: number; result: 'repaired' | 'disabled' | 'none'; by?: PieceId }>({ type: 'sk3.vehicle.repair', apply() {} });
    r.action<Action & { type: 'vehicle.repair'; vehicle: PieceId; weapon: PieceId | 'ma'; by?: PieceId }>({
      type: 'vehicle.repair',
      decisionKinds: [PHASE_DECISION],
      legal(env, d) {
        if (env.state.phase !== 'RPh') return [];
        const out: { type: 'vehicle.repair'; vehicle: PieceId; weapon: PieceId | 'ma'; by?: PieceId }[] = [];
        for (const p of Object.values(env.state.pieces).filter((x) => x.side === d.owner && vehicle(env, x)).sort(byId)) {
          if (!repairIllegal(env, p.id, 'ma', d.owner)) out.push({ type: 'vehicle.repair', vehicle: p.id, weapon: 'ma' });
          const aboard = Object.values(env.state.pieces).filter((x) => x.loc.kind === 'aboard' && x.loc.by === p.id && x.side === d.owner).sort(byId);
          for (const w of swHeldBy(env.state, p.id).sort(byId)) {
            if (!repairIllegal(env, p.id, w.id, d.owner)) out.push({ type: 'vehicle.repair', vehicle: p.id, weapon: w.id });
            else for (const u of aboard) if (!repairIllegal(env, p.id, w.id, d.owner, u.id)) out.push({ type: 'vehicle.repair', vehicle: p.id, weapon: w.id, by: u.id });
          }
        }
        return out;
      },
      validate: (env, a) => repairIllegal(env, a.vehicle, a.weapon, a.side, a.by),
      resolve(ctx, a) {
        const dr = ctx.roll(`Repair ${a.weapon === 'ma' ? 'the MA' : a.weapon} of ${a.vehicle}`, 1).total;
        const target = a.weapon === 'ma' ? a.vehicle : a.weapon;
        setTags(ctx, target, { [REPAIR_TRIED + (a.weapon === 'ma' ? 'ma' : '')]: true });
        let result: 'repaired' | 'disabled' | 'none' = 'none';
        if (dr === 1) {
          setTags(ctx, target, { [T.malf]: null });
          result = 'repaired';
        } else if (dr === 6) {
          result = 'disabled';
          if (a.weapon === 'ma') setTags(ctx, a.vehicle, { [T.malf]: null, [T3.maDisabled]: true, ...(ctx.query('vehicle.recallOnDisabled', { vehicle: a.vehicle }, true) ? { [T3.recall]: true } : {}) });
          else setTags(ctx, target, { [T.malf]: null, [T3.mgDisabled]: true });
        }
        ctx.emit('sk3.vehicle.repair', { vehicle: a.vehicle, weapon: a.weapon, dr, result, ...(a.by !== undefined && a.by !== a.vehicle ? { by: a.by } : {}) });
        ctx.popDecision();
        // Back to the same side's half of the RPh: its decision names the side, as every rally action's does.
        askPhaseOwner(ctx, a.side, { side: a.side });
      },
    });
    r.on<{ phase: string }>({
      id: 'sk3.vehicleStatus.rph-end',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'RPh') return;
        for (const p of Object.values(ctx.state.pieces).sort(byId)) {
          const keys = Object.keys(p.tags).filter((k) => k.startsWith(REPAIR_TRIED));
          if (keys.length) setTags(ctx, p.id, Object.fromEntries(keys.map((k) => [k, null])));
        }
      },
    });
    // A morale check never falls on a vehicle as if it were Infantry: a WP hit spares a Buttoned Up, Closed-Topped AFV, and
    // the crew of a CE or Open-Topped one takes the NMC with the CE DRM helping (ASLRB A24.31; SK4 6.2 is silent).
    r.procedure<CheckGroupFn>(MP.checkGroup, (next) => (ctx, units, opts) => {
      const vs = units.filter((u) => !!vehicle(ctx, pieceOf(ctx, u)));
      const out = next!(ctx, units.filter((u) => !vs.includes(u)), opts);
      for (const v of vs) {
        const p = pieceOf(ctx, v);
        const d = vehicle(ctx, p)!;
        const after = opts.modAfterRoll;
        crewTakesResult(ctx, v, { kind: 'MC', n: opts.mod - (isCe(p) ? d.ceDrm : 0) }, opts.reason, !!d.openTopped, after ? (dice) => after(dice, v).reduce((n, x) => n + x.drm, 0) : undefined);
      }
      return out;
    });
    // Crew morale: the inherent crew checks on the nationality's best elite MMC morale (7.9).
    r.contribute({
      id: 'sk3.morale.crew',
      query: 'unit.morale',
      layer: 5,
      when: ({ unit }, env) => !!vehicle(env, pieceOf(env, unit)),
      apply: (_v, { unit }, env) => crewMoraleOf(env, unit),
    });
  },
};
