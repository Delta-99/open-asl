import type { Ctx, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { DR_ORIGINAL, type DrOriginalFn } from '../common/dice';
import { statics } from '../common/pieces';
import type { AmmoKind, GunDef, IftResult, VehicleDef } from '../common/statics';
import { P as MP, type RandomSelectFn } from '../sk1/morale';
import { FP, ffmoApplies, ffnamApplies, iftColumn, type ApplyResultFn, type FireAttackCtx } from '../sk1/fire';
import { pieceOf } from '../sk1/status';
import { ammoColumn } from '../sk2/ammo';
import { OP, type ResolveHitFn } from '../sk2/ordnance';
import { isWreck, vehicle } from '../sk3/status';
import { applyVehicleEffect, ceDrmOf, crewTakesResult } from '../sk3/vehicleStatus';
import { prcCollateral } from './prc';
import { markBurning } from './vehicleKills';

/*
 * Attacks on unarmored vehicles and their Passengers (ASLRB A7.308, A7.309, D6.7, D6.71, D.6, D.8, D.8A, D.8B, C7.311,
 * C7.321, C7.331, C7.34). Full ASL only: no Starter Kit counter is unarmored.
 * - A7.308/D6.7: "All non-ordnance Direct Fire attacks vs unarmored vehicles ... are resolved on the ★ Vehicle line of the
 *   IFT using the same IFT DR (after any applicable modification) for any Personnel target in the same Location." Kill
 *   Numbers by FP column 1/2/4/6/8/12/16/20/24/30/36+: 3 4 5 6 7 8 9 10 11 12 13. "If that Final DR is < the Kill Number
 *   ... the vehicle is eliminated [EXC: Unlikely Kill]; if it equals the Kill Number, the vehicle is immobilized; if the
 *   Final DR is ≤ half of the Kill Number, the vehicle is eliminated as a burning wreck and all of its PRC are eliminated.
 *   Otherwise, the PRC of an eliminated vehicle must check for survival (D5.6) [D6.9: `asl/passengers.ts`]. The surviving PRC
 *   of an eliminated vehicle are not subject to further effects from that attack. However, the Vulnerable PRC of a vehicle
 *   that has not been eliminated may still be subject to a Collateral Attack (D.8)." The A7.308 EX settles the DR: "The 8 FP
 *   attack is resolved against the truck with no DRM because the TEM of a shellhole applies only to Infantry" (Infantry-only
 *   DRM - FFNAM, FFMO - do not apply to the vehicle, D.6: nor to its PRC); "the HS Passenger suffers a 1MC in the General
 *   Collateral Attack" (D.8B: "modified normally for range, Hindrances, TEM/CE DRM, etc.—just as if the Vulnerable PRC were
 *   the only target"). Every other DRM of the attack applies to both. A red CS# takes one off the burning DR (C7.6 note A,
 *   D5.7). The truck's inherent crew takes the Collateral result as a CE crew does (D6.7 "its PRC are always Vulnerable").
 * - A7.309 Unlikely Kill: "Any Original 2 IFT resolution DR on the ★ Vehicle line ... the firer can make a subsequent dr ...
 *   On a dr of 1 the vehicle becomes a burning wreck; on a dr of 2 it is eliminated; on a dr of 3 it is immobilized (unless
 *   HD); on a dr of 4-6 (3-6 if HD) there is no effect. However, regardless of the subsequent dr, if the Original 2 DR would
 *   have resulted in elimination or Immobilization that result occurs instead, unless cancelled by a better ... result".
 *   Made only when the Final DR misses (the better result can only come from it then; otherwise the DR's own result stands).
 * - D6.71 Ordnance (not mortar/Area Target Type: C1.55 resolves those on the IFT) "hits vs a truck are resolved on the
 *   Unarmored line of the proper To Kill Table. Any To Kill DR one > the Final TK# vs an unarmored vehicle is a miss
 *   (C7.311)—not Shock or Immobilization ... can cause Immobilization ... only with a TK DR equal to the Truck's Final TK#.
 *   If the vehicle is not destroyed, its Vulnerable PRC are subject to a Specific Collateral Attack (D.8A)": the weapon's IFT
 *   FP, the same DR, only a CE DRM (none for a truck). The Unarmored lines: AP/APCR/APDS (C7.311, C7.321) ATR-28mm 7, 37-57mm 8,
 *   65-84mm 9, 85-95mm 10, 100+mm 11, an IFE/MG-15mm hit on the ★ Vehicle line; HEAT 11 (C7.331); HE (C7.34) 20+ 6, 30+ 8,
 *   40+ 9, 50+ 10, 70+ 12, 80+ 14, 100+ 16, 120+ 18, 150+ 20; doubled for a Critical Hit. Range, barrel and AF play no part.
 *   A Final TK DR ≤ half the Final TK# is a burning wreck (C7.6): its PRC are eliminated.
 * - D6.7 sends a mortar's attack to the ★ Vehicle line too, and C1.55 a HE FFE's and a HE Area Target Type hit's.
 * - D5.311: an Open-Topped AFV taking Air Bursts is resolved the same way (`airBurstOt`, through `vehicle.resolveAsUnarmored`).
 *   Its crew, and the crew of every vehicle attacked here, is Unprotected: "not susceptible to Stun/Recall ... it is instead
 *   subject to PTC/MC/K/KIA results" (`asl/unprotectedCrew.ts`).
 * - A7.308 EXC: "nor can more vehicle/horse counters be affected by a DR than the highest KIA# of that column as randomly
 *   determined (e.g., a 6, 8 or 12 FP attack vs the ★ Vehicle Line could affect no more than three vehicles; a 2 or 4 FP
 *   attack could affect only two vehicles; a 1 FP attack could affect only one vehicle)": when more unarmored vehicles
 *   are attacked on the ★ Vehicle line than the column's highest KIA#, Random Selection (A.9) picks those affected; the
 *   rest, and their PRC, are untouched by that DR. A FFE caps every vehicle it attacks the same way (C1.55, `obaFfe.ts`).
 * - Infantry-only TEM (A7.308 EX "the TEM of a shellhole applies only to Infantry"; D6.7): `asl/shellholes.ts` gives back the
 *   shellhole TEM for a vehicle and for a unit aboard one, so neither the ★ Vehicle line DR nor the Passengers' Collateral DR
 *   takes it; an entrenchment's TEM is its occupants' only, and no vehicle or Passenger is ever in one (B27.12: its capacity is counted in squads).
 */

export const VEHICLE_LINE_EVENT = 'asl.truck.vehicleLine';
export const UNARMORED_TK_EVENT = 'asl.truck.toKill';
export const COLLATERAL_EVENT = 'asl.truck.collateral';

/** The highest KIA# on an IFT column (A7.308: the most vehicles one DR may affect). */
export function maxKia(env: QueryEnv, column: number): number {
  let n = 1;
  for (let dr = -6; dr <= 14; dr++) {
    const r = statics(env).tables.ift(column, dr);
    if (r.kind === 'KIA') n = Math.max(n, r.n ?? 1);
  }
  return n;
}

/** The ★ Vehicle line Kill Number of an IFT column (A7.308). */
export function vehicleLineKill(column: number): number {
  const cols: [number, number][] = [[36, 13], [30, 12], [24, 11], [20, 10], [16, 9], [12, 8], [8, 7], [6, 6], [4, 5], [2, 4], [1, 3]];
  for (const [c, k] of cols) if (column >= c) return k;
  return 0;
}

export const isUnarmored = (env: QueryEnv, id: PieceId): boolean => {
  const p = env.state.pieces[id];
  return !!p && !!vehicle(env, p)?.unarmored;
};

/**
 * D5.311: an Open-Topped AFV receiving Air Bursts (Indirect Fire HE into woods, B13.3) has its CE DRM reduced below normal,
 * so "that AFV is instead treated as unarmored and the attack vs it—but not vs its PRC—is resolved (with no Air Burst TEM)
 * ... as per A7.308 (for non-ordnance/Indirect-Fire-HE)".
 */
declare module '@asl/engine' {
  interface QueryCatalog {
    /**
     * Whether an attack on this (armored) vehicle is resolved as on an unarmored one, "but not vs its PRC" (ASLRB D5.311): an
     * Open-Topped AFV whose crew's CE DRM the attack reduces below normal, by an Air Burst (`airBurstOt`, the default) or
     * an elevation advantage greater than the range.
     */
    'vehicle.resolveAsUnarmored': { ctx: { vehicle: PieceId; attack: FireAttackCtx }; value: boolean };
  }
}

/** `vehicle.resolveAsUnarmored` (D5.311). */
export const resolvesAsUnarmored = (env: QueryEnv, attack: FireAttackCtx, id: PieceId): boolean => env.query('vehicle.resolveAsUnarmored', { vehicle: id, attack }, airBurstOt(env, attack, id));

export function airBurstOt(env: QueryEnv, attack: FireAttackCtx, id: PieceId): boolean {
  const o = attack.ordnance;
  if (!o?.indirect || !o.airBurst || (o.ammo ?? 'HE') !== 'HE') return false;
  const p = env.state.pieces[id];
  const d = p && vehicle(env, p);
  return !!d && !!d.openTopped && !d.unarmored && !isWreck(p);
}

/** The Unarmored line Final TK# of an ordnance hit, before a Critical Hit's doubling; null: the ★ Vehicle line on the IFT. */
export function unarmoredTk(def: Pick<GunDef, 'type' | 'caliber'>, ammo: string): number | null {
  const cal = def.caliber ?? 0;
  if (ammo === 'HEAT') return 11;
  if (ammo === 'HE') {
    const rows: [number, number][] = [[150, 20], [120, 18], [100, 16], [80, 14], [70, 12], [50, 10], [40, 9], [30, 8], [20, 6]];
    for (const [c, k] of rows) if (cal >= c) return k;
    return null;
  }
  if (def.type === 'MG' || cal <= 15) return null;
  if (cal <= 28) return 7;
  if (cal <= 57) return 8;
  if (cal <= 84) return 9;
  if (cal <= 95) return 10;
  return 11;
}

const burns = (dr: number, of: number, red: boolean) => (dr - (red ? 1 : 0)) * 2 <= of;

/** The Original IFT DR of the attack being resolved (A7.309). */
const lastIft = new WeakMap<object, number>();

/** Apply a Collateral IFT result to a vehicle's Vulnerable PRC: its crew as a CE crew, its Passengers as Personnel. */
function collateral(ctx: Ctx, attack: FireAttackCtx, vid: PieceId, column: number, final: number, crewDr: number, out: Record<PieceId, IftResult>, kind: 'general' | 'specific') {
  const res = statics(ctx).tables.ift(column, crewDr);
  ctx.emit(COLLATERAL_EVENT, { vehicle: vid, kind, column, dr: crewDr, result: res });
  if (!isWreck(pieceOf(ctx, vid))) crewTakesResult(ctx, vid, res, kind === 'general' ? 'General Collateral Attack' : 'Specific Collateral Attack', 'unprotected');
  // Its Passengers (and an AFV's Riders, resolved here as unarmored, D5.311) as the attack's other targets (D.8B).
  prcCollateral(ctx, { vehicle: vid, column, originalDr: final, finalDr: final, kind, reason: kind === 'general' ? 'General Collateral Attack (ASLRB D.8B)' : 'Specific Collateral Attack (ASLRB D.8A)', attack, out });
}

export const aslTrucksModule: RuleModule = {
  id: 'asl.trucks',
  ref: 'ASLRB A7.308, A7.309, A11.51, D6.7, D6.71, D.8',
  summary: 'Unarmored vehicles: the -3 CC DRM, the ★ Vehicle line of the IFT, Unlikely Kill, the Unarmored To Kill line, and Collateral Attacks on their Passengers and crew.',
  requires: ['sk1.fire', 'asl.vehicleKills', 'asl.passengers'],
  install(r) {
    r.event({ type: VEHICLE_LINE_EVENT, apply() {} });
    r.event({ type: UNARMORED_TK_EVENT, apply() {} });
    r.event({ type: COLLATERAL_EVENT, apply() {} });
    r.procedure<DrOriginalFn>(DR_ORIGINAL, (next) => (ctx, dr) => {
      if (dr.kind === 'IFT') lastIft.set(ctx, dr.total);
      next?.(ctx, dr);
    });

    // "CC attacks vs unarmored vehicles are eligible for a -3 DRM" (A11.51), with the vehicle's other CC DRM (no MG, Motion).
    r.contribute({
      id: 'asl.cc.vsUnarmored',
      query: 'cc.drm',
      ref: 'ASLRB A11.51',
      label: '-3 vs unarmored vehicle',
      when: ({ targets }, env) => targets.length === 1 && isUnarmored(env, targets[0]!),
      apply: (v) => v - 3,
    });

    // Infantry-only DRM (FFNAM, FFMO) are no DRM of an unarmored vehicle nor of the PRC aboard it (A7.308 EX, D.6).
    r.contribute({
      id: 'asl.truck.noFfDrm',
      query: 'fire.unitDrm',
      ref: 'ASLRB D.6, A7.308',
      label: 'aboard a vehicle: no FFNAM/FFMO',
      when: ({ attack, unit }, env) => !!attack.moving && (env.state.pieces[unit]?.loc.kind === 'aboard' || isUnarmored(env, unit)),
      apply: (v, { attack }, env) => v + Number(ffnamApplies(attack)) + Number(ffmoApplies(env, attack)),
    });

    // "An unarmored vehicle exerts no TEM until it becomes a wreck" (D9.3; A7.308 EX: the squad beside the truck gets only
    // its shellhole's TEM), and the +1 Hindrance is a wreck's or an AFV's (D9.4): an intact truck is no terrain.
    r.contribute({
      id: 'asl.truck.notTerrain',
      query: 'vehicle.isTerrain',
      ref: 'ASLRB D9.3, D9.4, A7.308',
      apply: (v, { vehicle: id }, env) => v && !(isUnarmored(env, id) && !isWreck(pieceOf(env, id))),
    });

    // CE is an AFV's (D5.3): an unarmored vehicle's crew is always open to attack (A7.308, D.8), with no counter to show it.
    r.contribute({
      id: 'asl.truck.noCe',
      query: 'vehicle.cannotCe',
      ref: 'ASLRB D5.3, D1.21',
      apply: (v, { vehicle: id }, env) => v ?? (isUnarmored(env, id) ? 'An unarmored vehicle has no CE status: its crew is always open to attack (ASLRB D5.3, A7.308)' : null),
    });

    // D5.311: an Open-Topped AFV taking Air Bursts is treated as unarmored, its attack resolved with no Air Burst TEM and
    // none of C1.55's AFV DRM (it is resolved as a truck's); its crew keeps the Air Burst -1 and has no CE DRM.
    // An unarmored vehicle has none of them either: the ★ Vehicle line takes the attack's DRM alone (C1.55, A7.308).
    for (const target of ['sk3.drm.att-armor', 'sk3.ot.att', 'sk3.drm.ce'])
      r.suppress<'fire.unitDrm'>({ id: `asl.truck.airBurstOt.${target}`, query: 'fire.unitDrm', target, ref: 'ASLRB D5.311, C1.55', when: ({ attack, unit }, env) => resolvesAsUnarmored(env, attack, unit) || isUnarmored(env, unit) });

    r.procedure<ApplyResultFn>(FP.applyResult, (next) => (ctx, attack, column, baseFinal, out) => {
      // Non-ordnance fire, a mortar's (D6.7 "A non-ordnance or mortar attack"), a HE FFE's and a HE Area Target Type hit's
      // (C1.55 "The ★ Vehicle line of the IFT (A7.308) is used for an unarmored vehicle attacked by a HE FFE (or hit by HE
      // using the Area Target Type; 3.33)"). Other ordnance keeps its To Kill rules (D6.71).
      const vehicleLine = !attack.ordnance || !!attack.ordnance.indirect || attack.ordnance.targetType === 'ATT';
      if (!vehicleLine || (attack as { collateralOf?: PieceId }).collateralOf) return next!(ctx, attack, column, baseFinal, out);
      // A Partially Armored AFV fired on through its unarmored Target Facing/Aspect is attacked as unarmored (D1.22, A7.308).
      let trucks = attack.targets.filter((u) => (isUnarmored(ctx, u) || resolvesAsUnarmored(ctx, attack, u) || ctx.query('vehicle.unarmoredAspect', { attack, vehicle: u }, false)) && !isWreck(pieceOf(ctx, u))).sort();
      if (!trucks.length) return next!(ctx, attack, column, baseFinal, out);
      // A7.308 EXC: no more vehicles affected by one DR than the column's highest KIA#, chosen by Random Selection.
      const most = maxKia(ctx, column);
      if (trucks.length > most) {
        const keep = new Set(ctx.proc<RandomSelectFn>(MP.randomSelect)(ctx, trucks, most, 'the vehicles the DR affects (ASLRB A7.308)'));
        attack = { ...attack, targets: attack.targets.filter((u) => !trucks.includes(u) || keep.has(u)) };
        trucks = trucks.filter((u) => keep.has(u));
      }
      const rest = attack.targets.filter((u) => !trucks.includes(u));
      if (rest.length) next!(ctx, { ...attack, targets: rest }, column, baseFinal, out);
      const original = lastIft.get(ctx);
      const kill = vehicleLineKill(column);
      for (const vid of trucks) {
        const v = pieceOf(ctx, vid);
        if (isWreck(v)) continue;
        const d = vehicle(ctx, v) as VehicleDef;
        // D5.311 "(with no Air Burst TEM)" for the AFV; its PRC keep it.
        const ot = resolvesAsUnarmored(ctx, attack, vid);
        const burst = ot && airBurstOt(ctx, attack, vid);
        const final = baseFinal + ctx.query('fire.unitDrm', { attack, unit: vid }, 0) + (burst ? 1 : 0);
        const red = !!d.csRed;
        let effect: 'burning' | 'wreck' | 'immobilized' | 'none' = burns(final, kill, red) ? 'burning' : final < kill ? 'wreck' : final === kill ? 'immobilized' : 'none';
        let unlikely: number | undefined;
        if (original === 2 && effect === 'none') {
          unlikely = ctx.roll(`Unlikely Kill dr for ${vid}`, 1).total;
          effect = unlikely === 1 ? 'burning' : unlikely === 2 ? 'wreck' : unlikely === 3 ? 'immobilized' : 'none';
        }
        ctx.emit(VEHICLE_LINE_EVENT, { vehicle: vid, column, kill, dr: final, effect, ...(unlikely !== undefined ? { unlikely } : {}) });
        out[vid] = effect === 'none' ? { kind: 'none' } : effect === 'immobilized' ? { kind: 'none' } : { kind: 'KIA', n: 1 };
        if (effect === 'burning') {
          markBurning(ctx, { vehicle: vid, rule: unlikely !== undefined ? 'vehicleLineUnlikely' : 'vehicleLine', dr: final, limit: kill, ...(red ? { redCs: true } : {}) });
          applyVehicleEffect(ctx, vid, 'wreck', `★ Vehicle line (Kill ${kill}, Final DR ${final})`);
          continue;
        }
        if (effect === 'wreck') {
          applyVehicleEffect(ctx, vid, 'wreck', `★ Vehicle line (Kill ${kill}, Final DR ${final})`);
          continue;
        }
        if (effect === 'immobilized') applyVehicleEffect(ctx, vid, 'immobilized', `★ Vehicle line (Kill ${kill}, Final DR ${final})`);
        // General Collateral (D.8B): the same attack on the PRC, with their own DRM (D5.311: the Open-Topped AFV's Vulnerable
        // crew with the Air Burst -1 and no CE DRM; under an elevation advantage > the range, its CE DRM reduced, D6.61).
        collateral(ctx, attack, vid, column, baseFinal, ot ? baseFinal + (burst ? 0 : ceDrmOf(ctx, vid, { attack })) : final, out, 'general');
      }
    });

    // D6.71: an ordnance hit on an unarmored vehicle, on the Unarmored line of its To Kill Table.
    r.procedure<ResolveHitFn>(OP.resolveHit, (next) => (ctx, sc, hit, targets, results) => {
      if (sc.shot.targetType !== 'VTT' || !hit.hit || !sc.targetVehicle || !isUnarmored(ctx, sc.targetVehicle)) return next!(ctx, sc, hit, targets, results);
      return unarmoredOrdnanceHit(ctx, sc, hit, results);
    });

  },
};

/**
 * A Vehicle Target Type ordnance hit on `sc.targetVehicle` resolved as on an unarmored vehicle (D6.71; C7.31 for an AFV hit
 * in an unarmored Target Facing/Aspect): the Unarmored line of the To Kill Table, an IFE/MG hit on the ★ Vehicle line.
 * Returns the Residual FP columns.
 */
export function unarmoredOrdnanceHit(ctx: Ctx, sc: Parameters<ResolveHitFn>[1], hit: Parameters<ResolveHitFn>[2], results: Record<PieceId, IftResult>): number[] {
  const vid = sc.targetVehicle!;
  const v = pieceOf(ctx, vid);
  const d = vehicle(ctx, v)!;
  const ammo = String(sc.ammo ?? 'AP');
  const base = unarmoredTk(sc.def, ammo);
  const column = ammoColumn(ctx, sc.def, (ammo === 'HE' || ammo === 'HEAT' ? ammo : 'AP') as Exclude<AmmoKind, 'SMOKE' | 'WP'>, 'ITT', false);
  const col = column === null ? null : iftColumn(ctx, column);
  const roll = hit.effectsDice ? { dice: [...hit.effectsDice], total: hit.effectsDice[0] + hit.effectsDice[1] } : ctx.roll(`To Kill ${vid} (unarmored)`);
  const dr = roll.total;
  if (base === null) {
    // An IFE/MG-15mm hit: the ★ Vehicle line on the IFT with the weapon's FP, the same DR.
    if (col === null) return [];
    vehicleLineHit(ctx, sc.weapon, vid, col, vehicleLineKill(col), dr, results);
    return [];
  }
  const finalTk = base * (hit.ch ? 2 : 1);
  const result = dr === 12 ? 'dud' : dr < finalTk ? 'kill' : dr === finalTk ? 'immobilized' : 'none';
  ctx.emit(UNARMORED_TK_EVENT, { weapon: sc.weapon, target: vid, ammo, ch: !!hit.ch, finalTk, dr: roll.dice, result });
  if (result === 'kill') {
    if (burns(dr, finalTk, !!d.csRed)) markBurning(ctx, { vehicle: vid, rule: 'tk', dr, limit: finalTk, ...(d.csRed ? { redCs: true } : {}) });
    applyVehicleEffect(ctx, vid, 'wreck', `${ammo} hit (unarmored, TK ${finalTk}, DR ${dr})`);
  } else {
    if (result === 'immobilized') applyVehicleEffect(ctx, vid, 'immobilized', `${ammo} hit (unarmored, TK ${finalTk}, DR ${dr})`);
    if (col !== null) specific(ctx, sc.weapon, vid, col, dr, results);
  }
  // Residual FP (C7.6 note for HE/HEAT as the Starter Kit's 3.3.5): the weapon's IFT column.
  return (ammo === 'HE' || ammo === 'HEAT') && column !== null ? [column] : [];
}

/**
 * A hit resolved on the ★ Vehicle line with Kill Number `kill` and IFT DR `dr` (A7.308): ≤ half a burning wreck, below it
 * eliminated, equal immobilized; a vehicle not eliminated has its Vulnerable PRC take a Specific Collateral Attack (D.8A) on
 * IFT column `column` with the same DR.
 */
export function vehicleLineHit(ctx: Ctx, weapon: PieceId, vid: PieceId, column: number, kill: number, dr: number, results: Record<PieceId, IftResult>, opts: { collateralOnlyIfImmobilized?: boolean } = {}): 'burning' | 'wreck' | 'immobilized' | 'none' {
  const d = vehicle(ctx, pieceOf(ctx, vid))!;
  const effect = burns(dr, kill, !!d.csRed) ? 'burning' : dr < kill ? 'wreck' : dr === kill ? 'immobilized' : 'none';
  ctx.emit(VEHICLE_LINE_EVENT, { vehicle: vid, column, kill, dr, effect, weapon });
  if (effect === 'burning') markBurning(ctx, { vehicle: vid, rule: 'vehicleLine', dr, limit: kill, ...(d.csRed ? { redCs: true } : {}) });
  if (effect === 'burning' || effect === 'wreck') applyVehicleEffect(ctx, vid, 'wreck', `★ Vehicle line (Kill ${kill}, DR ${dr})`);
  else {
    if (effect === 'immobilized') applyVehicleEffect(ctx, vid, 'immobilized', `★ Vehicle line (Kill ${kill}, DR ${dr})`);
    // A minefield attack reaches the PRC only of a vehicle it immobilizes (B28.43).
    if (effect === 'immobilized' || !opts.collateralOnlyIfImmobilized) specific(ctx, weapon, vid, column, dr, results);
  }
  return effect;
}

/** A Specific Collateral Attack (D.8A): the weapon's IFT FP, the same DR, only a CE DRM (none in a truck). */
function specific(ctx: Ctx, weapon: PieceId, vid: PieceId, column: number, dr: number, results: Record<PieceId, IftResult>) {
  if (isWreck(pieceOf(ctx, vid))) return;
  const v = pieceOf(ctx, vid);
  const res = statics(ctx).tables.ift(column, dr);
  ctx.emit(COLLATERAL_EVENT, { vehicle: vid, kind: 'specific', column, dr, result: res, weapon });
  crewTakesResult(ctx, vid, res, 'Specific Collateral Attack', 'unprotected');
  // Only a CE DRM applies (none to a truck's Passengers): the base IFT application, no other rule's DRM (`asl/prc.ts`).
  if (v.loc.kind === 'hex') prcCollateral(ctx, { vehicle: vid, column, originalDr: dr, kind: 'specific', reason: 'Specific Collateral Attack (ASLRB D.8A)', out: results });
}
