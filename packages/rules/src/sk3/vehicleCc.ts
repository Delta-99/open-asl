import type { Action, Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { locOf } from '../common/location';
import { byId, defOf, hexOf, isVehicleDef, otherSide, personnelAt, ruleRef, statics, swHeldBy, unitsAt, vehiclesAt } from '../common/pieces';
import { CCP, ccStateOf, ccUnits, promotionBase, type CcAttack, type ResolveCcAttackFn } from '../sk1/closeCombat';
import { fpfCheck, fpfLeaderLends } from '../sk1/fire';
import { FIRST_FIRE, finishDefensiveFire, moveState, shotsLeft } from '../sk1/movement';
import { P as MP, type CasualtyFn, type RandomSelectFn } from '../sk1/morale';
import { RP, type FieldPromotionFn } from '../sk1/rally';
import { T, fireMarker, inMelee, isBroken, isCx, isGoodOrder, isPinned, mmc, pieceOf, setTags, smc, sw } from '../sk1/status';
import { T3, aamgManned, abandonedReason, crewBrokenReason, crewCanAct, hasStunPlus1, inMotion, isCe, isImmobile, isAbandoned, isWreck, stunWord, vehicle, vehicleMgs } from './status';
import { paatc } from './paatc';
import { applyVehicleEffect } from './vehicleStatus';
import { isKnownTo } from '../sk1/known';
import { installSnCc } from './snCc';

/*
 * Infantry against vehicles in and around Close Combat (SK4 3.3.4, 3.8, 3.2.2.1, 3.6):
 *  - CC attacks on a vehicle use the attacker's Close Combat Value (squad 5, crew 4, HS 3, SMC 2;
 *    a SMC joining an MMC adds 1), one unit or an MMC with a SMC, never mixed with personnel targets;
 *    DR < CCV eliminates the vehicle, = CCV Immobilizes it; an original 2 that could not otherwise
 *    succeed rolls a third die; an original 12 is a Casualty Reduction for the attacker.
 *  - A vehicle attacks Infantry with its CMG, AAMG (CE), RMG and small IFE as FP against their CCV.
 *  - With a vehicle in the hex the attacks are sequential (the SK1 module alternates them).
 *  - CC Reaction Fire: Infantry in the hex of a moving vehicle attack it as Defensive First Fire.
 *  - A vehicle is never held in Melee but holds enemy Infantry unless in Motion; AFVs never fight
 *    each other in CC; fire into the firer's own hex is Triple Point Blank Fire; a unit with an enemy
 *    unit in its hex may only fire at that hex; vehicles are Known Enemy Units for Interdiction.
 */

/**
 * The enemy units in `loc` that confine a firer there to that Location (SK4 3.2.2.1, ASLRB A7.212): only the Known ones,
 * "while its own Location is occupied by a Known enemy unit" (A7.212; the SK4 glossary's Known Enemy Unit is an
 * unconcealed one). An enemy the firer's side cannot see (hidden) or knows only as a "?" (concealed) does not hold it, so
 * what a seat may fire at never tells it of a unit it cannot see.
 */
export const confiningEnemies = (env: QueryEnv, loc: string, enemy: SideId): Piece[] => {
  const viewer = otherSide(env.state, enemy);
  return unitsAt(env, loc, enemy).filter((p) => isKnownTo(env, p, viewer) && env.query('fire.confinesFire', { unit: p.id }, true));
};

declare module '@asl/engine' {
  interface QueryCatalog {
    /** Whether an enemy unit in a firer's Location confines its fire to that Location (SK4 3.2.2.1: any; ASLRB A7.212: not an unarmed, unarmored vehicle). */
    'fire.confinesFire': { ctx: { unit: PieceId }; value: boolean };
    /**
     * Whether a vehicle's MG of this kind may add its FP to the vehicle's Close Combat attack: the Starter Kit's CMG (not one
     * restricted to the VCA), the AAMG when CE and the RMG; full ASL, every MG of a Dug-In AFV (ASLRB D9.51).
     */
    'vehicle.ccMg': { ctx: { vehicle: PieceId; kind: 'bmg' | 'cmg' | 'aamg' | 'rmg' }; value: boolean };
    /** Close Combat Value of a unit attacking a vehicle (SK4 3.8). */
    'cc.ccv': { ctx: { unit: PieceId; combined: boolean }; value: number };
    /**
     * Why the attackers of a CC attack on `vehicle` may not make the ATMM Checks `atmm` names (full ASL, ASLRB C13.7), or null.
     * The Starter Kit has no ATMM: any named check is refused.
     */
    'cc.atmmIllegal': { ctx: { side: SideId; attackers: PieceId[]; atmm: PieceId[]; vehicle: PieceId }; value: string | null };
    /**
     * Why `unit` may not make a CC Reaction Fire attack on the moving `vehicle` now, asked once the Starter Kit's own checks
     * pass, or null. Nothing in the Starter Kit; full ASL refuses Unarmed units, units in Melee, and any before an Overrun is
     * resolved (ASLRB D7.2, D7.21).
     */
    'vehicle.reactionFireRefusal': { ctx: { unit: PieceId; side: SideId; vehicle: PieceId }; value: string | null };
    /**
     * Whether `unit` may make its CC Reaction Fire attack on `vehicle` though pinned, a failed PAATC included. Never in the
     * Starter Kit; full ASL's FPF CC Reaction Fire against an Overrun (ASLRB D7.212).
     */
    'vehicle.reactionFirePinnedOk': { ctx: { unit: PieceId; side: SideId; vehicle: PieceId }; value: boolean };
    /**
     * Whether `unit`'s CC Reaction Fire attack on `vehicle` is made as if it were marked Final Fire (CCV -1, the attack DR a
     * NMC). Never in the Starter Kit; full ASL's Gun crew under D7.23.
     */
    'vehicle.reactionFireAsFinal': { ctx: { unit: PieceId; side: SideId; vehicle: PieceId }; value: boolean };
  }
}

export const ccvBase = (env: QueryEnv, p: Piece): number => {
  const m = mmc(env, p);
  if (!m) return smc(env, p) ? 2 : 0;
  return m.kind === 'squad' ? 5 : m.kind === 'crew' ? 4 : 3;
};

/** The CCV of an attack on a vehicle: one unit's, or an MMC's plus 1 for the SMC with it; −1 per Area Fire reason (pinned). */
export function attackCcv(env: QueryEnv, attackers: PieceId[]): { ccv: number; explain: { id: string; label: string }[] } {
  const ps = attackers.map((id) => pieceOf(env, id));
  const explain: { id: string; label: string }[] = [];
  const anchor = ps.find((p) => mmc(env, p)) ?? ps[0]!;
  const combined = ps.length > 1;
  let ccv = env.query('cc.ccv', { unit: anchor.id, combined }, ccvBase(env, anchor));
  explain.push({ id: 'sk3.ccv.base', label: `CCV ${ccv}` });
  if (combined) {
    ccv += 1;
    explain.push({ id: 'sk3.ccv.smc', label: '+1 SMC combining' });
  }
  for (const p of ps) {
    if (isPinned(p)) {
      ccv -= 1;
      explain.push({ id: 'sk3.ccv.pinned', label: `-1 ${p.id} pinned (Area Fire)` });
    }
    // Inexperienced Infantry: the CCV is one less (SK4 5.4; ASLRB A19.34).
    if (mmc(env, p) && env.query('unit.inexperienced', { unit: p.id }, false)) {
      ccv -= 1;
      explain.push({ id: 'sk3.ccv.inexperienced', label: `-1 ${p.id} Inexperienced` });
    }
  }
  return { ccv, explain };
}

const isPersonnel = (env: QueryEnv, p: Piece) => !!(mmc(env, p) || smc(env, p));
const vehicleOf = (env: QueryEnv, id: PieceId): Piece | null => {
  const p = env.state.pieces[id];
  return p && vehicle(env, p) && !isWreck(p) ? p : null;
};
/** The attacking vehicle whose crew is on the +1 side of its stun counter (SK4 7.10), if any. */
const stunPlus1Attacker = (env: QueryEnv, attackers: readonly PieceId[]): Piece | null => {
  for (const a of attackers) {
    const v = vehicleOf(env, a);
    if (v && hasStunPlus1(v)) return v;
  }
  return null;
};

/** A vehicle on the move that has not stopped (its own MPh), or in Motion. */
export function nonStopped(env: QueryEnv, v: Piece): boolean {
  if (inMotion(v)) return true;
  const ms = moveState(env);
  return !!ms?.vehicle && ms.units[0] === v.id && !ms.vehicle.stopped;
}

/** MG/IFE FP a vehicle may use in Close Combat (SK4 3.8): CMG (not one the counter restricts to the VCA), AAMG when CE, RMG, turreted IFE ≤ 15mm; halved in Motion; nothing when Shocked/Stunned. */
export function vehicleCcFp(env: QueryEnv, v: Piece): { fp: number; parts: string[]; weapons: PieceId[] } {
  const d = vehicle(env, v)!;
  if (!crewCanAct(v)) return { fp: 0, parts: [], weapons: [] };
  const parts: string[] = [];
  /** The MGs used, and the vehicle itself for its MA's IFE. */
  const weapons: PieceId[] = [];
  let fp = 0;
  const mgs = vehicleMgs(env, v.id);
  for (const kind of ['cmg', 'aamg', 'rmg', 'bmg'] as const) {
    const mg = mgs[kind];
    if (!mg || mg.tags[T.malf] || mg.tags[T3.mgDisabled]) continue;
    // Only a CMG the counter restricts to the VCA stays out (SK4 3.8 "unless that CMG may fire through the VCA only";
    // ASLRB A11.62, D1.82 "CMG: VCA Only" on the counter back), not every CMG of a vehicle without a turret frame; a BMG never
    // attacks in CC (SK4 3.8). Full ASL lets every MG of a Dug-In AFV attack (ASLRB D9.51).
    if (!env.query('vehicle.ccMg', { vehicle: v.id, kind }, kind !== 'bmg' && !(kind === 'cmg' && d.cmgVcaOnly))) continue;
    if (kind === 'aamg' && !aamgManned(env, v)) continue;
    const def = sw(env, mg);
    if (!def) continue;
    fp += def.fp;
    parts.push(`${kind.toUpperCase()} ${def.fp}`);
    weapons.push(mg.id);
  }
  if (d.ma?.ife && d.ma.caliber <= 15 && d.turret !== 'NT' && !v.tags[T.malf] && !v.tags[T3.maDisabled]) {
    fp += d.ma.ife;
    parts.push(`IFE ${d.ma.ife}`);
    weapons.push(v.id);
  }
  if (inMotion(v) && fp) {
    fp /= 2;
    parts.push('½ Motion');
  }
  return { fp, parts, weapons };
}

/**
 * Whether a vehicle has manned, functioning MG armament, sparing it the CC "no MG" DRM: a BMG counts (it cannot attack
 * in CC but negates that DRM, SK4 3.8), as does a turreted MA ≤ 15mm. A Shocked or Stunned crew mans none, and an AAMG
 * is manned only when the crew is CE (ASLRB A11.51 "without inherent manned functioning (e.g., Shock, stun, most BU
 * AAMG) MG armament (including turreted MA ≤ 15mm)"; D5.3).
 */
export function hasUsableMg(env: QueryEnv, v: Piece): boolean {
  if (!crewCanAct(v)) return false;
  const mgs = Object.entries(vehicleMgs(env, v.id)) as [string, Piece | undefined][];
  if (mgs.some(([kind, mg]) => mg && !mg.tags[T.malf] && !mg.tags[T3.mgDisabled] && (kind !== 'aamg' || aamgManned(env, v)))) return true;
  const d = vehicle(env, v);
  return !!d?.ma && d.ma.caliber <= 15 && d.turret !== 'NT' && !v.tags[T.malf] && !v.tags[T3.maDisabled];
}

export type CcVsVehicleResult = 'eliminated' | 'immobilized' | 'none' | 'casualtyReduction' | 'captured';

/** What the checks made before a CC attack on a vehicle bring to it (full ASL ATMM, ASLRB C13.7): a DRM, void on an Original 12 (C13.74). */
export interface VehicleCcPre {
  drm: number;
  label: string;
}
/**
 * (ctx, side, attackers, vehicle, atmm) => VehicleCcPre | null: the ATMM Checks of a CC attack on a vehicle, made after it is
 * declared and before it is resolved (full ASL, ASLRB C13.7). Nothing in the Starter Kit.
 */
export const VCC_ATMM = 'sk3.cc.atmm';
export type VehicleCcAtmmFn = (ctx: Ctx, side: SideId, attackers: PieceId[], vehicle: PieceId, atmm: PieceId[]) => VehicleCcPre | null;
/**
 * (ctx, side, attackers, vehicle) => VehicleCcPre | null: a CC attack on a vehicle predesignated as a capture attempt (full
 * ASL, ASLRB A21.2, A11.52; Q&A to A11.52): its DRM, or null when the attack is no capture attempt. The Starter Kit never
 * declares one: always null.
 */
/** A vehicle's MGs malfunctioned on its Original CC DR of 12 (SK4 7.8). */
export const VCC_MG_MALF_EVENT = 'sk3.cc.mgMalfunction';
export const VCC_CAPTURE = 'sk3.cc.captureAttempt';
export type VehicleCcCaptureFn = (ctx: Ctx, side: SideId, attackers: PieceId[], vehicle: PieceId) => VehicleCcPre | null;
/** (ctx, side, attackers, vehicle) => void: a capture attempt's Final DR < CCV captures the vehicle instead of eliminating it. Nothing in the Starter Kit. */
export const VCC_CAPTURED = 'sk3.cc.captured';
export type VehicleCcCapturedFn = (ctx: Ctx, side: SideId, attackers: PieceId[], vehicle: PieceId) => void;

/**
 * Full ASL (U.S. Vehicle Note 51 SURVIVAL): "repeat the original attack, using its original DR but now vs the AFV and adding an
 * extra +2 ... DRM as well as all other DRM applicable to that AFV". The CC attack that eliminated an LVT4, against the AFV
 * aboard it: the same CCV and Original DR (and third die, if one was rolled), the CC DRM of an attack on that AFV with the
 * attack's own (`attackDrm`: SSR, ATMM), and `extra`. No Starter Kit rule calls it.
 */
export function ccRepeatOnAfv(
  ctx: Ctx,
  o: { side: SideId; attackers: PieceId[]; ccv: number; explain: { id: string; label: string }[]; attackDrm: number; dice: [number, number]; third?: number; reaction: boolean },
  afvId: PieceId,
  extra: number,
) {
  const v = pieceOf(ctx, afvId);
  const hex = hexOf(ctx.state, v);
  if (!hex) return;
  const own = ctx.explain('cc.drm', { hex, attackers: o.attackers, targets: [afvId], side: o.side }, 0);
  const drm = own.value + o.attackDrm + extra;
  const drmExplain = [...own.trace.filter((t) => !t.suppressedBy && t.label).map((t) => ({ id: t.id, label: t.label! })), { id: 'asl.lvt4.repeat', label: `+${extra} aboard a destroyed LVT4 (U.S. Vehicle Note 51)` }];
  const dr = o.dice[0] + o.dice[1];
  let third = o.third;
  let result: CcVsVehicleResult = 'none';
  if (dr === 2 && o.ccv - drm <= 2) {
    third ??= ctx.roll(`CC third die vs ${afvId}`, 1).total;
    result = third <= 2 ? 'eliminated' : third === 3 ? 'immobilized' : 'none';
  } else if (dr !== 12) {
    third = undefined;
    result = dr + drm < o.ccv ? 'eliminated' : dr + drm === o.ccv ? 'immobilized' : 'none';
  }
  ctx.emit('sk3.cc.vsVehicle', { hex, side: o.side, attackers: o.attackers, vehicle: afvId, ccv: o.ccv, explain: o.explain, drm, drmExplain, dr: o.dice, ...(third !== undefined ? { third } : {}), result, reaction: o.reaction, repeat: true });
  const by = `${o.reaction ? 'CC Reaction Fire' : 'Close Combat'}, repeated on the AFV aboard the LVT4 (CCV ${o.ccv}, DR ${dr}+${drm})`;
  if (result === 'eliminated') applyVehicleEffect(ctx, afvId, 'wreck', by, { cc: true });
  else if (result === 'immobilized') applyVehicleEffect(ctx, afvId, 'immobilized', by, { cc: true });
}

/**
 * One CC (or CC Reaction Fire) attack on a vehicle (SK4 3.8): DR + DRM against the attackers' CCV.
 * Returns the original DR so Final Protective Fire can take its Morale Check on it.
 */
export function resolveVsVehicle(
  ctx: Ctx,
  side: SideId,
  attackers: PieceId[],
  vehicleId: PieceId,
  opts: { reaction?: boolean; alreadyFired?: boolean; ccv?: { value: number; label: string }; extraDrm?: { value: number; label: string }; atmm?: PieceId[]; capture?: boolean } = {},
): { dr: number; result: CcVsVehicleResult; dice: readonly number[] } {
  const v = pieceOf(ctx, vehicleId);
  const hex = hexOf(ctx.state, v)!;
  // Full ASL: the ATMM Checks, before the CCV is read (an Original 6 pins the checker, ASLRB C13.7).
  const pre = opts.atmm?.length ? ctx.proc<VehicleCcAtmmFn>(VCC_ATMM)(ctx, side, attackers, vehicleId, opts.atmm) : null;
  // Full ASL: a capture attempt's DRM (ASLRB A21.2, A11.52); never in the Starter Kit.
  const cap = opts.capture ? ctx.proc<VehicleCcCaptureFn>(VCC_CAPTURE)(ctx, side, attackers, vehicleId) : null;
  // A card may fix the CCV (S71 SSR 2: "using a CCV of 5").
  const { ccv: base, explain } = opts.ccv ? { ccv: opts.ccv.value, explain: [{ id: 'ssr.ccv', label: opts.ccv.label }] } : attackCcv(ctx, attackers);
  let ccv = base;
  if (opts.alreadyFired) {
    ccv -= 1;
    explain.push({ id: 'sk3.ccv.fired', label: '-1 already fired this Player Turn' });
  }
  const drmRes = ctx.explain('cc.drm', { hex, attackers, targets: [vehicleId], side }, 0);
  const roll = ctx.roll(`CC ${side} vs ${vehicleId} in ${hex}`);
  // "An ATMM malfunctions on an Original CC DR of 12 and therefore its CC DRM is not applicable" (ASLRB C13.74).
  const preDrm = pre && roll.total !== 12 ? pre : null;
  const drm = drmRes.value + (opts.extraDrm?.value ?? 0) + (preDrm?.drm ?? 0) + (cap?.drm ?? 0);
  const drmExplain = [...drmRes.trace.filter((t) => !t.suppressedBy && t.label).map((t) => ({ id: t.id, label: t.label! })), ...(opts.extraDrm ? [{ id: 'ssr.cc.drm', label: opts.extraDrm.label }] : []), ...(preDrm ? [{ id: 'asl.atmm.drm', label: preDrm.label }] : []), ...(cap ? [{ id: 'asl.capture.vehicle', label: cap.label }] : [])];
  let result: CcVsVehicleResult = 'none';
  let third: number | undefined;
  if (roll.total === 12 && crewCanAct(v)) {
    // An original 12 is a Casualty Reduction for the attacker (a random one of a pair).
    const [victim] = ctx.proc<RandomSelectFn>(MP.randomSelect)(ctx, attackers, 1, 'CC vs vehicle casualty');
    ctx.proc<CasualtyFn>(MP.casualtyReduce)(ctx, victim!, 'Close Combat vs a vehicle (original 12)');
    result = 'casualtyReduction';
  } else if (roll.total === 2 && ccv - drm <= 2) {
    // An original 2 always has a chance: a third die, 1-2 eliminates, 3 Immobilizes (SK4 3.8).
    third = ctx.roll(`CC third die vs ${vehicleId}`, 1).total;
    result = third <= 2 ? 'eliminated' : third === 3 ? 'immobilized' : 'none';
  } else {
    const final = roll.total + drm;
    result = final < ccv ? 'eliminated' : final === ccv ? 'immobilized' : 'none';
  }
  // A capture attempt that would eliminate the vehicle captures it instead (full ASL, ASLRB A21.2, A11.52).
  if (cap && result === 'eliminated') result = 'captured';
  // Leader Creation on an original 2 (SK1 5.3), with the chart's -1 for "CC vs AFV or per odds column < 1-1"
  // (ASLRB A18.2; the SK text gives no drm list), one row with the odds drm, so it counts as one column.
  // The base MMC is the best by Morale in SK (SK1 5.3), the highest BPV in full ASL (A18.2): `promotionBase`.
  if (roll.total === 2) {
    const bestId = promotionBase(ctx, attackers.filter((id) => mmc(ctx, pieceOf(ctx, id))));
    const best = bestId ? pieceOf(ctx, bestId) : undefined;
    if (best && ctx.state.pieces[best.id]?.loc.kind === 'hex') ctx.proc<FieldPromotionFn>(RP.fieldPromotion)(ctx, best.id, mmc(ctx, best)!.morale, { ccColumnsBelowEven: 1 });
  }
  // Full ASL: a wreck attacked in CC (ASLRB D10.1), named so for the log; none in the Starter Kit.
  ctx.emit('sk3.cc.vsVehicle', { hex, side, attackers, vehicle: vehicleId, ccv, explain, drm, drmExplain, dr: roll.dice as [number, number], ...(third !== undefined ? { third } : {}), result, reaction: !!opts.reaction, ...(isWreck(v) ? { wreck: true } : {}) });
  if (result === 'captured') ctx.proc<VehicleCcCapturedFn>(VCC_CAPTURED)(ctx, side, attackers, vehicleId);
  else if (result === 'eliminated')
    applyVehicleEffect(ctx, vehicleId, 'wreck', `${opts.reaction ? 'CC Reaction Fire' : 'Close Combat'} (CCV ${ccv}, DR ${roll.total})`, {
      cc: true,
      // Full ASL (U.S. Vehicle Note 51): repeated against an AFV aboard the LVT4 it destroyed; nothing in the Starter Kit.
      repeat: (c, afv, extra) => ccRepeatOnAfv(c, { side, attackers, ccv, explain, attackDrm: drm - drmRes.value, dice: roll.dice as [number, number], ...(third !== undefined ? { third } : {}), reaction: !!opts.reaction }, afv, extra),
    });
  else if (result === 'immobilized') applyVehicleEffect(ctx, vehicleId, 'immobilized', `${opts.reaction ? 'CC Reaction Fire' : 'Close Combat'} (CCV ${ccv}, DR ${roll.total})`, { cc: true });
  return { dr: roll.total, result, dice: roll.dice };
}

/** Why `unit` may not make a CC Reaction Fire attack on the moving vehicle now (SK4 3.3.4), or null. */
export function reactionFireIllegal(env: QueryEnv, unit: PieceId, side: SideId): string | null {
  const ms = moveState(env);
  if (!ms?.vehicle || !ms.hex) return 'No vehicle is moving';
  const v = env.state.pieces[ms.units[0]!];
  if (!v || !vehicle(env, v) || isWreck(v)) return 'No vehicle is moving';
  const p = env.state.pieces[unit];
  if (!p || p.side !== side) return 'Not your unit';
  if (!isPersonnel(env, p)) return 'Only Infantry may Reaction Fire';
  // In the vehicle's Location (a vehicle is always at ground level).
  if (locOf(env.state, p) !== ms.hex) return 'Only Infantry in the vehicle\'s hex may Reaction Fire';
  const vehicleId = ms.units[0]!;
  if (isBroken(p) || (isPinned(p) && !env.query('vehicle.reactionFirePinnedOk', { unit, side, vehicle: vehicleId }, false))) return 'The unit must be Good Order and unpinned';
  const m = fireMarker(p);
  if (m === 'prep' || m === 'adv' || m === 'bff') return 'The unit has fired this Player Turn';
  if (shotsLeft(env, ms, unit) <= 0) return 'No more attacks here than MP the vehicle spent here';
  return env.query('vehicle.reactionFireRefusal', { unit, side, vehicle: vehicleId }, null);
}

/**
 * Why `unit` and `partner` may not make one combined CC Reaction Fire attack, or null. Reaction Fire uses "the normal CC
 * vs AFV rule" (SK4 3.3.4), under which a SMC may combine with one other unit: +1 CCV and its leadership DRM (SK4 3.8;
 * ASLRB D7.21, A11.5, A11.51). Each must be able to Reaction Fire on its own.
 */
export function reactionPairIllegal(env: QueryEnv, unit: PieceId, partner: PieceId, side: SideId): string | null {
  if (unit === partner) return 'A unit cannot combine with itself';
  const why = reactionFireIllegal(env, unit, side) ?? reactionFireIllegal(env, partner, side);
  if (why) return why;
  if (!mmc(env, pieceOf(env, unit)) || !smc(env, pieceOf(env, partner))) return `Two units may attack a vehicle together only as an MMC with a SMC (${ruleRef(env, 'SK4 3.8', 'ASLRB A11.5, D7.21')})`;
  return null;
}

export const vehicleCcModule: RuleModule = {
  id: 'sk3.cc',
  ref: 'SK4 3.3.4, 3.8, 3.2.2.1, 7.5',
  summary: 'Close Combat with vehicles: CCV attacks, vehicle MG attacks, the sN attack, sequential CC, Reaction Fire, Melee, TPBF, Interdiction by vehicles.',
  requires: ['sk1.cc', 'sk1.movement', 'sk3.vehicles', 'sk3.paatc', 'sk3.vehicleStatus'],
  install(r) {
    // The sN's CC attack (SK4 Close Combat sidebar, 7.5) lives here so the module list, and so the ruleset hash, stays as it was.
    installSnCc(r);
    r.procedure<VehicleCcAtmmFn>(VCC_ATMM, () => () => null);
    r.procedure<VehicleCcCaptureFn>(VCC_CAPTURE, () => () => null);
    r.procedure<VehicleCcCapturedFn>(VCC_CAPTURED, () => () => {});
    // An ATMM Check is full ASL's (ASLRB C13.7): the declaration naming one is refused where no rule allows it.
    r.contribute({
      id: 'sk3.cc.atmm',
      query: 'cc.attackIllegal',
      apply: (v, { side, attack }, env) => v ?? (attack.atmm?.length ? env.query('cc.atmmIllegal', { side, attackers: attack.attackers, atmm: attack.atmm, vehicle: attack.targets[0] ?? '' }, 'No ATMM in this game') : null),
    });
    r.event<{
      hex: HexId; side: SideId; attackers: PieceId[]; vehicle: PieceId; ccv: number; explain: { id: string; label: string }[]; drm: number; drmExplain: { id: string; label: string }[];
      dr: [number, number]; third?: number; result: CcVsVehicleResult; reaction: boolean; repeat?: true; wreck?: true;
    }>({ type: 'sk3.cc.vsVehicle', apply() {} });

    // ---------------------------------------------------------------- who fights in CC
    r.contribute({
      id: 'sk3.cc.units.vehicles',
      query: 'cc.units',
      apply: (v, { hex, side }, env) => [...v, ...vehiclesAt(env, hex, side, true).map((p) => p.id).filter((id) => !v.includes(id))],
    });
    r.contribute({ id: 'sk3.cc.sequential', query: 'cc.sequential', apply: (v, { hex }, env) => v || vehiclesAt(env, hex, undefined, true).length > 0 });
    // Melee: Infantry are held by enemy Infantry, or by an enemy vehicle that is Stopped; vehicles are never held
    // (SK4 3.8). A vehicle that expends a Start MP lets them go (ASLRB A11.7 example, A11.15).
    r.contribute({
      id: 'sk3.cc.melee-holds',
      query: 'cc.meleeHolds',
      apply(v, { hex }, env) {
        if (vehiclesAt(env, hex, undefined, true).length === 0) return v;
        const sides = env.state.sides;
        const inf = (side: SideId) => personnelAt(env, hex, side);
        const holdingVehicle = (side: SideId) => vehiclesAt(env, hex, side, true).some((x) => !nonStopped(env, x));
        const unbroken = sides.some((s) => inf(s).some((p) => !isBroken(p)) || vehiclesAt(env, hex, s, true).length > 0);
        return unbroken && sides.some((s) => inf(s).length > 0 && (inf(otherSide(env.state, s)).length > 0 || holdingVehicle(otherSide(env.state, s))));
      },
    });

    // ---------------------------------------------------------------- strengths and DRM
    r.contribute({
      id: 'sk3.cc.vehicle-fp',
      query: 'cc.attackFp',
      layer: 0,
      when: ({ unit }, env) => !!vehicleOf(env, unit),
      apply: (_v, { unit }, env) => vehicleCcFp(env, pieceOf(env, unit)).fp,
    });
    // A vehicle's CC attack is odds of its FP against the defenders' CCV (SK4 3.8).
    r.contribute({
      id: 'sk3.cc.defend-ccv',
      query: 'cc.defenseFp',
      layer: 0,
      when: ({ attackers }, env) => !!attackers?.some((a) => vehicleOf(env, a)),
      apply: (_v, { unit }, env) => Math.max(0, env.query('cc.ccv', { unit, combined: false }, ccvBase(env, pieceOf(env, unit))) - (isPinned(pieceOf(env, unit)) ? 1 : 0)),
    });
    // The panel's preview of an attack on a vehicle: its CCV, as `resolveVsVehicle` computes it.
    r.contribute({
      id: 'sk3.cc.vs-vehicle',
      query: 'cc.vsVehicle',
      ref: 'SK4 3.8',
      layer: 0,
      when: ({ attackers, targets }, env) => targets.length === 1 && !!vehicleOf(env, targets[0]!) && !attackers.some((a) => vehicleOf(env, a)),
      apply: (_v, { attackers }, env) => {
        const { ccv, explain } = attackCcv(env, attackers);
        return { ccv, notes: explain.map((e) => e.label) };
      },
    });
    const vsVehicle = (id: string, label: string, when: (v: Piece, env: QueryEnv) => boolean, drm: number) =>
      r.contribute({
        id: `sk3.cc.drm.${id}`,
        query: 'cc.drm',
        ref: 'SK4 3.8',
        label,
        when: ({ targets }, env) => targets.length === 1 && !!vehicleOf(env, targets[0]!) && when(pieceOf(env, targets[0]!), env),
        apply: (v) => v + drm,
      });
    vsVehicle('ce', '-1 vs Crew Exposed AFV', (v) => isCe(v), -1);
    vsVehicle('motion', '+2 vs Motion/Non-Stopped vehicle', (v, env) => nonStopped(env, v), 2);
    vsVehicle('immobile', '-1 vs immobile AFV', (v) => isImmobile(v) || !crewCanAct(v), -1);
    vsVehicle('ot', '-2 vs Open-Topped AFV', (v, env) => !!vehicle(env, v)?.openTopped, -2);
    vsVehicle('no-mg', '-1 vs vehicle without a usable MG', (v, env) => !hasUsableMg(env, v), -1);
    r.contribute({
      id: 'sk3.cc.drm.stun',
      query: 'cc.drm',
      ref: 'SK4 7.10',
      label: ({ attackers }, env) => `+1 ${stunWord(stunPlus1Attacker(env, attackers)!, 'Stunned')} crew (+1)`,
      when: ({ attackers }, env) => !!stunPlus1Attacker(env, attackers),
      apply: (v) => v + 1,
    });
    // Infantry DRM that do not apply to a vehicle target.
    r.suppress<'cc.drm'>({ id: 'sk3.cc.suppress.cx-target', query: 'cc.drm', target: 'sk1.cc.cx-target', when: ({ targets }, env) => targets.some((t) => vehicleOf(env, t)) });
    r.suppress<'cc.drm'>({ id: 'sk3.cc.suppress.vs-broken', query: 'cc.drm', target: 'sk1.cc.vs-broken', when: ({ targets }, env) => targets.some((t) => vehicleOf(env, t)) });

    // ---------------------------------------------------------------- what may be declared
    r.contribute({
      id: 'sk3.cc.attackIllegal',
      query: 'cc.attackIllegal',
      apply(v, { attack, side }, env) {
        if (v) return v;
        const attackerVehicles = attack.attackers.filter((a) => vehicleOf(env, a));
        const targetVehicles = attack.targets.filter((t) => vehicleOf(env, t));
        if (attackerVehicles.length && targetVehicles.length) return 'AFVs may not attack each other in Close Combat';
        if (targetVehicles.length) {
          if (attack.targets.length !== 1) return 'A CC attack on a vehicle targets that vehicle alone';
          if (attack.attackers.length > 2) return 'At most two units may attack a vehicle together';
          const ps = attack.attackers.map((a) => pieceOf(env, a));
          if (ps.length === 2 && !(ps.some((p) => smc(env, p)) && ps.some((p) => mmc(env, p)))) return 'Two units may attack a vehicle together only as an MMC with a SMC';
          const veh = pieceOf(env, targetVehicles[0]!);
          // Infantry that came into the hex this APh passed their PAATC on the way in; nothing more to check here.
          void veh;
          return null;
        }
        if (attackerVehicles.length) {
          if (attack.attackers.length !== 1) return 'A vehicle attacks in Close Combat on its own';
          const veh = pieceOf(env, attackerVehicles[0]!);
          if (!crewCanAct(veh)) return isAbandoned(veh) ? abandonedReason('attack in Close Combat') : veh.tags[T3.crewBroken] === true ? crewBrokenReason('attack in Close Combat') : veh.tags[T3.shock] ? 'A Shocked crew cannot attack in Close Combat' : `A ${stunWord(veh, 'Stunned')} crew cannot attack in Close Combat`;
          const { fp } = vehicleCcFp(env, veh);
          if (fp <= 0) return 'The vehicle has no weapon it can use in Close Combat';
          const ccv = attack.targets.reduce((a, t) => a + env.query('cc.defenseFp', { unit: t, attackers: attack.attackers }, 0), 0);
          if (statics(env).tables.ccOddsColumns.length && fp / Math.max(1, ccv) < 1 / 8 - 1e-9) return 'Odds are too low for a CC attack';
          void side;
        }
        return null;
      },
    });

    // ---------------------------------------------------------------- resolution
    // A vehicle's CC attack with its MGs: "MGs malfunction on a DR of 12" (SK4 7.8; ASLRB D3.7 "Original 12"), the CC DR
    // being the MGs' DR as any other attack's.
    r.event<{ vehicle: PieceId; weapons: PieceId[]; dr: [number, number] }>({ type: VCC_MG_MALF_EVENT, apply() {} });
    r.procedure<ResolveCcAttackFn>(CCP.resolveAttack, (next) => (ctx, side, at, plan) => {
      const veh = at.attackers.length === 1 ? vehicleOf(ctx, at.attackers[0]!) : null;
      if (!veh) return next?.(ctx, side, at, plan);
      const mgs = vehicleCcFp(ctx, veh).weapons.filter((w) => w !== veh.id);
      const out = next?.(ctx, side, at, plan);
      const dice = out?.dice as [number, number] | undefined;
      if (dice && dice[0] + dice[1] === 12 && mgs.length) {
        for (const w of mgs) setTags(ctx, w, { [T.malf]: true });
        ctx.emit(VCC_MG_MALF_EVENT, { vehicle: veh.id, weapons: mgs, dr: dice });
      }
      return out;
    });
    r.procedure<ResolveCcAttackFn>(CCP.resolveAttack, (next) => (ctx, side, at, plan) => {
      const target = at.targets.length === 1 ? vehicleOf(ctx, at.targets[0]!) : null;
      if (!target) return next?.(ctx, side, at, plan);
      const attackers = at.attackers.filter((a) => ctx.state.pieces[a]?.loc.kind === 'hex');
      if (attackers.length === 0) return;
      const atmm = at.atmm?.filter((a) => attackers.includes(a));
      return { dice: resolveVsVehicle(ctx, side, attackers, target.id, { ...(atmm?.length ? { atmm } : {}), ...(at.capture ? { capture: true } : {}) }).dice };
    });

    // ---------------------------------------------------------------- CC Reaction Fire (SK4 3.3.4)
    r.action<Action & { type: 'reactionFire'; unit: PieceId; with?: PieceId; atmm?: PieceId[] }>({
      type: 'reactionFire',
      decisionKinds: [FIRST_FIRE],
      legal(env) {
        const ms = moveState(env);
        if (!ms?.vehicle || !ms.hex) return [];
        const side = otherSide(env.state, env.state.attacker);
        const able = personnelAt(env, ms.hex, side)
          .filter((p) => !reactionFireIllegal(env, p.id, side))
          .sort(byId);
        // Alone, and each MMC with each SMC (SK4 3.8: at most two units, one of them a SMC).
        const pairs = able.flatMap((m) => (mmc(env, m) ? able.filter((l) => smc(env, l)).map((l) => ({ type: 'reactionFire' as const, unit: m.id, with: l.id })) : []));
        const plain: { type: 'reactionFire'; unit: PieceId; with?: PieceId }[] = [...able.map((p) => ({ type: 'reactionFire' as const, unit: p.id })), ...pairs];
        // Full ASL: each again with an ATMM Check by the MMC, or by a lone SMC (ASLRB C13.7, D7.21); none in the Starter Kit.
        const vehicle = ms.units[0]!;
        const withAtmm = plain.flatMap((a) => {
          const atmm = [a.unit];
          return env.query('cc.atmmIllegal', { side, attackers: a.with !== undefined ? [a.unit, a.with] : [a.unit], atmm, vehicle }, 'No ATMM in this game') ? [] : [{ ...a, atmm }];
        });
        return [...plain, ...withAtmm];
      },
      validate(env, a) {
        const why = a.with !== undefined ? reactionPairIllegal(env, a.unit, a.with, a.side) : reactionFireIllegal(env, a.unit, a.side);
        if (why || a.atmm === undefined) return why;
        const ms = moveState(env)!;
        return env.query('cc.atmmIllegal', { side: a.side, attackers: a.with !== undefined ? [a.unit, a.with] : [a.unit], atmm: a.atmm, vehicle: ms.units[0]! }, 'No ATMM in this game');
      },
      resolve(ctx, a) {
        const ms = moveState(ctx)!;
        const vehicleId = ms.units[0]!;
        const ids = a.with !== undefined ? [a.unit, a.with] : [a.unit];
        // An MMC first passes its PAATC (once per AFV per Player Turn); a failure pins it and ends the attempt, its SMC
        // partner's included (ASLRB D7.21: it "can neither make that CC Reaction Fire attack").
        // Full ASL: a unit that must make FPF CC Reaction Fire attacks even so, pinned (ASLRB D7.212; `vehicle.reactionFirePinnedOk`).
        if (mmc(ctx, pieceOf(ctx, a.unit)) && !paatc(ctx, a.unit, vehicleId, 'reactionFire') && !ctx.query('vehicle.reactionFirePinnedOk', { unit: a.unit, side: a.side, vehicle: vehicleId }, false)) {
          finishDefensiveFire(ctx, []);
          return;
        }
        // Each unit is judged by its own fire marker (SK1 3.3.1): unmarked First Fire, First Fire SFF, Final Fire FPF; full
        // ASL's D7.23 Gun crew as if marked Final Fire (`vehicle.reactionFireAsFinal`).
        const markers = new Map(ids.map((id) => [id, ctx.query('vehicle.reactionFireAsFinal', { unit: id, side: a.side, vehicle: vehicleId }, false) ? ('final' as const) : fireMarker(pieceOf(ctx, id))]));
        const fired = (id: PieceId) => !!markers.get(id) || !!pieceOf(ctx, id).tags[T.firedSw] || swHeldBy(ctx.state, id).some((w) => fireMarker(w));
        const { dr } = resolveVsVehicle(ctx, a.side, ids, vehicleId, { reaction: true, alreadyFired: ids.some(fired), ...(a.atmm?.length ? { atmm: a.atmm } : {}) });
        for (const id of ids) if (ctx.state.pieces[id]?.loc.kind === 'hex') setTags(ctx, id, { [T.fire]: markers.get(id) ? 'final' : 'first' });
        // Final Protective Fire: the original DR is a NMC on the units using FPF, including any directing leader (SK1 3.3.1).
        // A combining SMC lends his leadership to the attack, so he checks too, first; his DRM applies to the MMC's NMC
        // only if he passes it unharmed, never to his own (ASLRB A8.31 EX).
        const fpfUsers = ids.filter((id) => markers.get(id) === 'final');
        if (fpfUsers.length) {
          const leader = a.with;
          let drm = 0;
          if (leader !== undefined) {
            const before = ctx.state.pieces[leader];
            if (before && before.loc.kind === 'hex') {
              const outcome = fpfCheck(ctx, leader, dr);
              if (fpfLeaderLends(ctx, leader, before, outcome)) drm = smc(ctx, pieceOf(ctx, leader))?.leadership ?? 0;
            }
          }
          if (fpfUsers.includes(a.unit) && ctx.state.pieces[a.unit]?.loc.kind === 'hex') fpfCheck(ctx, a.unit, dr, drm);
        }
        finishDefensiveFire(ctx, ids);
      },
    });

    // Infantry sharing the moving vehicle's hex get their Defensive First Fire chance (Reaction Fire or TPBF). Full ASL counts
    // no hidden unit here (`move.firstFireCountsHidden`): its offer opens on a public condition (ASLRB A12.3, A12.1).
    r.contribute({
      id: 'sk3.move.firstFire.reaction',
      query: 'move.firstFireAvailable',
      apply(v, { hex, side }, env) {
        if (v) return v;
        const hiddenToo = env.query('move.firstFireCountsHidden', {}, true);
        return personnelAt(env, hex, side).some((p) => (hiddenToo || p.tags['hip'] !== true) && !reactionFireIllegal(env, p.id, side));
      },
    });

    // ---------------------------------------------------------------- fire in and out of a hex shared with the enemy
    r.contribute({
      id: 'sk3.fp.tpbf',
      query: 'fire.partFp',
      layer: 200,
      ref: 'SK4 3.2.2.1',
      label: 'x3 Triple Point Blank Fire',
      // Within the firer's own Location (another Location of its hex is not TPBF, ASLRB A7.211).
      when: ({ part, attack }, env) => part.dist === 0 && locOf(env.state, pieceOf(env, part.firer)) === attack.target && !attack.residual && !(part.kind === 'sw' && ['FT', 'DC'].includes(sw(env, pieceOf(env, part.piece))?.type ?? '')),
      apply: (v) => v * 3,
    });
    // A unit sharing its Location with an enemy unit may attack only that Location (SK4 3.2.2.1 "hex"; ASLRB
    // A7.212 "Location": an enemy at another level of the hex does not hold it).
    r.contribute({
      id: 'sk3.fire.own-hex-only',
      query: 'fire.illegal',
      ref: 'SK4 3.2.2.1; ASLRB A7.212',
      apply(v, { decl, side }, env) {
        if (v) return v;
        const enemy = otherSide(env.state, side);
        for (const id of [...decl.units, ...decl.sw]) {
          const p = env.state.pieces[id];
          const loc = p && locOf(env.state, p);
          if (!loc || loc === decl.target) continue;
          if (confiningEnemies(env, loc, enemy).length) return `${id}: an enemy unit is in its hex, it may only fire at that hex`;
        }
        return null;
      },
    });
    // The same for ordnance: a Gun, Light Mortar or LATW fired by a unit sharing its Location with an enemy unit (an AFV
    // that drove in, say) attacks only that Location (SK4 3.2.2.1 "A unit may not fire outside its hex when an enemy unit
    // is in its hex"; ASLRB A7.212). A vehicle's MA is judged by `ordnance.maIllegal`.
    r.contribute({
      id: 'sk3.ordnance.own-hex-only',
      query: 'ordnance.illegal',
      ref: 'SK4 3.2.2.1; ASLRB A7.212',
      apply(v, { shot, side }, env) {
        if (v) return v;
        const g = env.state.pieces[shot.weapon];
        const firer = g?.loc.kind === 'held' ? env.state.pieces[g.loc.by] : g;
        const loc = firer && locOf(env.state, firer);
        const enemy = otherSide(env.state, side);
        if (!loc || !enemy || loc === shot.target) return null;
        return confiningEnemies(env, loc, enemy).length ? 'An enemy unit is in its hex: it may only fire at that hex' : null;
      },
    });

    // Interdiction by vehicles: `sk3.rout.interdictor` in vehicleMg.ts, beside the arcs it reads.
    // Vehicles are never Good Order "Infantry": the base rule's CX/pinned checks do not apply to them.
    void isCx;
    void isGoodOrder;
    void defOf;
    void isVehicleDef;
    void ccUnits;
    void ccStateOf;
  },
};

export type { CcAttack };
