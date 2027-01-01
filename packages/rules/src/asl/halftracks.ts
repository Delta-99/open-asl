import type { Action, Ctx, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, statics, swHeldBy } from '../common/pieces';
import { locOf, hexOfLoc, type LocId } from '../common/location';
import type { VehicleDef } from '../common/statics';
import { PHASE_DECISION, askPhaseOwner } from '../common/turn';
import type { FireAttackCtx } from '../sk1/fire';
import { isFireTargetFor } from '../sk1/known';
import { moveInternals, moveState } from '../sk1/movement';
import { T, fireMarker, isBroken, isPinned, pieceOf, setTags } from '../sk1/status';
import { heightOf } from '../sk2/elevation';
import { T3, crewCanAct, isCe, isShocked, isStunned, isWreck, vehicle, vehicleHasCrew } from '../sk3/status';
import { VS, type PrcCollateralFn } from '../sk3/vehicleStatus';
import { isCarrier } from './carriers';
import { passengersOf, prcOf, weaponsAboard } from './passengers';
import { phaseKey } from './vehicleKills';

/*
 * Armored halftracks (ASLRB D6.6-D6.66, D5.33, D5.34, A7.821, C7.42). Full ASL only: no Starter Kit vehicle carries
 * Personnel. D6.8: "A Carrier is treated as a halftrack except as stated otherwise", so each rule here also reads a Carrier
 * (`isHalftrackLike`), whose own exceptions are D6.84's: never BU, its Passengers always CE (`asl/carriers.ts`).
 * - D6.6: an armored halftrack has the halftrack movement type, is not unarmored, and has a Passenger capacity (#PP; Q&A
 *   [K33] to D6.6: one without it, such as a halftrack-mounted AA gun, is none) (`isArmoredHalftrack`).
 * - D6.62 "Armored halftrack Passengers/crew are always considered CE unless broken, shocked, pinned, or beneath a BU
 *   counter". D5.33: "An AFV's crew and Passengers always become CE or BU together [EXC: those that are broken must remain
 *   BU until they rally or disembark; an OT AFV's pinned CE Passengers must BU (A7.821) but its pinned/CE crew does not
 *   (A7.82)]". The Passengers' BU counter is the vehicle tag `paxBu`: set when the crew Buttons Up (`vmove.ce`), when the
 *   vehicle is Stunned or Shocked (D5.34 "A Stunned AFV and its Passengers immediately become BU if CE"; C7.42 "If CE, they
 *   must immediately BU"), and when it sets up BU; cleared when the crew becomes CE again, which takes its Passengers along.
 *   While the crew is in the vehicle and can act, its Passengers are CE only if it is. A Passenger pinned while CE goes
 *   beneath a BU counter of its own (the unit tag `paxBu`, A7.821), until its vehicle's Passengers next become CE per D5.33.
 * - `vmove.paxCe` places the Passengers' CE counter (D6.62 "Placement and removal of Passenger CE status is identical to
 *   that for inherent crews (5.33)"): in the owner's MPh/APh, once per phase, not in a MPh after Prep or Bounding First Fire
 *   by the vehicle/its PRC, not in the middle of another unit's move. With a crew that can act it only re-exposes
 *   Passengers left BU under the crew's CE (a pin, A7.821): they "always become CE or BU together" with it, so the crew's
 *   own change (`vmove.ce`) carries them. With no crew (Abandoned, broken inside, an Inherent Driver), they change on their
 *   own both ways. A Stunned or Shocked vehicle's Passengers stay BU (D5.34 "may not regain CE status ... until able to do
 *   so as per 5.33 in a subsequent Player Turn"; C7.42).
 * - D6.61: "As long as an armored halftrack's Passengers are not CE, they may not be attacked separately [EXC: A7.211] ...
 *   unless the firer has an elevation advantage > the range to the halftrack. In this event, the +2 CE DRM applies but is
 *   reduced by one for each full level elevation advantage > the range (to a minimum CE DRM of 0) as per 5.31": a CE
 *   Passenger is Vulnerable PRC (`prc.vulnerable`), a BU one only to such a firer; either takes the CE DRM so reduced
 *   (`prc.collateralDrm`). A Carrier's Passengers are always Vulnerable (D6.84).
 * - D6.66: "Although a broken Passenger in an armored halftrack is automatically BU, it is put under DM by any ordnance hit
 *   vs that halftrack or by any attack vs that halftrack or its PRC which is capable of possibly inflicting at least an NMC
 *   result on a hypothetical CE target in that halftrack": after every Collateral Attack on its PRC (the best Original DR,
 *   2, with the attack's DRM and the +2 CE DRM, on its column) and after every To Kill DR of an ordnance hit.
 * - D6.4: "A SW may not be loaded onto or remain aboard an AFV without Passenger/Rider accompaniment [EXC: any halftrack or
 *   Carrier may retain any SW placed in it if those SW apply to that vehicle's Passenger PP capacity]": when the last
 *   Passenger/Rider of any other AFV leaves it, the SW lying in it are placed beneath it.
 * - Passenger fire (`prc.fireRefusal`, `asl/prcFire.ts`): a BU armored halftrack Passenger may not fire (D6.61, D6.62); a
 *   Shocked AFV's Passengers do nothing (C7.42). D6.62 "[EXC: Reciprocity; A6.5]", D6.61 "unless the firer has an elevation
 *   advantage > the range to the halftrack ... and even BU Passengers may return fire": what may attack them they may attack
 *   (A6.5 "LOS ... is reciprocal"), so a BU Passenger not broken fires at a Location whose elevation advantage over the
 *   halftrack in full levels is greater than the range (`reciprocalTarget`). The exception is for fire alone: a BU Passenger
 *   still neither directs, nor Spots, nor attacks in CC (D6.62), so those ask with no target and are refused.
 * Not here: D6.651's CE-halftrack leader
 * (the Passenger leadership is `asl/passengers.ts`'s); Removal (`asl/removal.ts`).
 */

/** An armored halftrack (ASLRB D6.6): halftrack movement, armored, with a Passenger capacity. */
export const isArmoredHalftrack = (d: Pick<VehicleDef, 'movementType' | 'unarmored' | 'pp'> | null | undefined): boolean => d?.movementType === 'halftrack' && !d.unarmored && !!d.pp;
/** An armored halftrack or a Carrier (D6.8 "A Carrier is treated as a halftrack"). */
export const isHalftrackLike = (d: VehicleDef | null | undefined): boolean => isArmoredHalftrack(d) || isCarrier(d);

/** Vehicle tag: its Passengers are beneath a BU counter (ASLRB D6.62); unit tag: this Passenger is (A7.821). */
export const PAX_BU = 'paxBu';
/** Vehicle tag: the phase key in which its Passengers' CE status was last changed (D5.33: once per phase). */
export const PAX_CE_CHANGED = 'paxCeChanged';
/** A broken Passenger put under DM (D6.66). */
export const PAX_DM_EVENT = 'asl.halftracks.paxDm';

const crewInside = (env: QueryEnv, v: Piece) => crewCanAct(v) && vehicleHasCrew(env, v.id);

/** Whether the Passengers of vehicle `v` are CE as a body (D6.62, D5.33, D5.34, C7.42, D6.84); false for any other vehicle. */
export function passengersCe(env: QueryEnv, v: Piece): boolean {
  const d = vehicle(env, v);
  if (!d || isWreck(v) || !isHalftrackLike(d)) return false;
  if (isCarrier(d)) return true;
  if (v.tags[PAX_BU] === true || isShocked(v) || isStunned(v)) return false;
  return crewInside(env, v) ? isCe(v) : true;
}

/** The armored halftrack or Carrier a Passenger (not a Rider or SMC crew) is in, or null. */
export function halftrackOf(env: QueryEnv, unit: PieceId): Piece | null {
  const p = env.state.pieces[unit];
  if (!p || p.loc.kind !== 'aboard' || p.loc.as) return null;
  const v = env.state.pieces[p.loc.by];
  return v && isHalftrackLike(vehicle(env, v)) ? v : null;
}

/** Whether Passenger `unit` of an armored halftrack or Carrier is CE (D6.62: not broken, pinned or beneath a BU counter; D6.84). */
export function passengerCe(env: QueryEnv, unit: PieceId): boolean {
  const v = halftrackOf(env, unit);
  if (!v) return false;
  if (isCarrier(vehicle(env, v))) return true;
  const p = pieceOf(env, unit);
  return passengersCe(env, v) && !isBroken(p) && !isPinned(p) && p.tags[PAX_BU] !== true;
}

/**
 * The firers' least elevation advantage over vehicle `v` beyond the range, in full levels (D6.61, D5.31): 0 when any firer
 * has none (or the attack names no firer).
 */
export function elevationOverRange(env: QueryEnv, attack: FireAttackCtx | undefined, v: Piece): number {
  const at = locOf(env.state, v);
  if (!attack?.parts.length || !at) return 0;
  const map = statics(env).map;
  const over = attack.parts.map((part) => {
    const from = locOf(env.state, pieceOf(env, part.firer));
    if (!from) return 0;
    return Math.floor(heightOf(env, from) - heightOf(env, at)) - map.distance(hexOfLoc(from), hexOfLoc(at));
  });
  return Math.max(0, Math.min(...over));
}

/**
 * Whether Location `target` is one a BU Passenger of halftrack `ht` may fire at under Reciprocity (A6.5, D6.61): its
 * elevation advantage over the halftrack in full levels is greater than the range.
 */
export function reciprocalTarget(env: QueryEnv, ht: Piece, target: LocId): boolean {
  const at = locOf(env.state, ht);
  if (!at) return false;
  return Math.floor(heightOf(env, target) - heightOf(env, at)) > statics(env).map.distance(hexOfLoc(target), hexOfLoc(at));
}

/** The enemy-held Locations a BU Passenger of `ht` might fire at under Reciprocity (A6.5, D6.61). */
const reciprocalTargets = (env: QueryEnv, ht: Piece): LocId[] =>
  [...new Set(Object.values(env.state.pieces).filter((p) => p.side !== ht.side && p.loc.kind === 'hex' && isFireTargetFor(env, p, ht.side)).map((p) => locOf(env.state, p)!))].filter((l) => reciprocalTarget(env, ht, l));

/** Why the Passengers of `vid` may not become CE (`ce`) or BU now (D6.62, D5.33, D5.34, C7.42), or null. */
export function paxCeIllegal(env: QueryEnv, vid: PieceId, ce: boolean): string | null {
  const v = env.state.pieces[vid];
  const d = v && vehicle(env, v);
  if (!v || !d) return 'Not a vehicle';
  if (!isHalftrackLike(d)) return 'Only an armored halftrack\'s Passengers have a CE status of their own (ASLRB D6.62)';
  if (isCarrier(d)) return 'A Carrier\'s Passengers are always CE (ASLRB D6.84)';
  if (v.side !== env.state.attacker) return 'Not your vehicle';
  if (env.state.phase !== 'MPh' && env.state.phase !== 'APh') return 'Passengers change CE/BU in your Movement or Advance Phase (ASLRB D6.62, D5.33)';
  if (isWreck(v)) return 'A wreck carries no one';
  if (!passengersOf(env, vid).length) return 'The vehicle carries no Passengers';
  if (isShocked(v)) return 'A Shocked vehicle\'s Passengers stay Buttoned Up (ASLRB C7.42)';
  if (isStunned(v)) return 'A Stunned AFV\'s Passengers may not regain CE status this Player Turn (ASLRB D5.34)';
  if (crewInside(env, v)) {
    if (!ce) return 'The crew and Passengers Button Up together: Button Up the vehicle (ASLRB D5.33)';
    if (!isCe(v)) return 'The crew and Passengers become CE together: make the vehicle CE (ASLRB D5.33)';
    const buried = passengersOf(env, vid).filter((p) => p.tags[PAX_BU] === true && !isPinned(p) && !isBroken(p));
    if (v.tags[PAX_BU] !== true && !buried.length) return 'The Passengers are already CE';
  } else if (ce === (v.tags[PAX_BU] !== true)) return ce ? 'The Passengers are already CE' : 'The Passengers are already Buttoned Up';
  if (v.tags[PAX_CE_CHANGED] === phaseKey(env)) return 'Passengers\' CE/BU may change once per phase (ASLRB D5.33)';
  if (env.state.phase === 'MPh') {
    const fired = (p: Piece) => fireMarker(p) === 'prep' || swHeldBy(env.state, p.id).some((w) => fireMarker(w) === 'prep');
    if ([v, ...prcOf(env, vid)].some(fired)) return 'No CE/BU change in the MPh after Prep Fire by the vehicle or its PRC (ASLRB D5.33)';
    if (v.tags[T3.bff]) return 'No CE/BU change after Bounding First Fire (ASLRB D5.33)';
  }
  const ms = moveState(env);
  if (ms && ms.units[0] !== vid) return 'Finish moving the current stack first';
  return null;
}

export type HalftrackAction = Action & { type: 'vmove.paxCe'; vehicle: PieceId; ce: boolean };

/** Set Passengers `units` of `vid` beneath the vehicle's BU counter (or lift it), with their own counters. */
function setPaxBu(ctx: Ctx, vid: PieceId, bu: boolean) {
  setTags(ctx, vid, { [PAX_BU]: bu ? true : null });
  if (!bu) for (const p of passengersOf(ctx, vid)) if (p.tags[PAX_BU] !== undefined && !isPinned(p)) setTags(ctx, p.id, { [PAX_BU]: null });
}

/** D6.66: put the broken Passengers of armored halftrack `vid` under DM. */
function dmBrokenPassengers(ctx: Ctx, vid: PieceId, why: string) {
  const v = ctx.state.pieces[vid];
  if (!v || !isArmoredHalftrack(vehicle(ctx, v))) return;
  for (const p of passengersOf(ctx, vid)) {
    if (!isBroken(p) || p.tags[T.dm] === true) continue;
    setTags(ctx, p.id, { [T.dm]: true });
    ctx.emit(PAX_DM_EVENT, { unit: p.id, vehicle: vid, why });
  }
}

const IFT_SEVERE = new Set(['NMC', 'MC', 'K', 'KIA']);

export const aslHalftracksModule: RuleModule = {
  id: 'asl.halftracks',
  ref: 'ASLRB D6.6-D6.66, D5.33, D5.34, A7.821, C7.42',
  summary: 'Armored halftracks: their Passengers CE or BU with the crew, Vulnerable only when CE (or to a firer high above), DM for broken Passengers, SW left aboard.',
  requires: ['asl.passengers', 'asl.prc'],
  install(r) {
    r.event<{ unit: PieceId; vehicle: PieceId; why: string }>({ type: PAX_DM_EVENT, apply() {} });
    r.event<{ vehicle: PieceId; ce: boolean }>({ type: 'asl.halftracks.paxCe', apply() {} });
    r.event<{ vehicle: PieceId; weapons: PieceId[] }>({ type: 'asl.halftracks.swLeft', apply() {} });

    r.action<HalftrackAction>({
      type: 'vmove.paxCe',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh' && env.state.phase !== 'APh') return [];
        const out: Omit<HalftrackAction, 'side' | 'decisionId'>[] = [];
        for (const v of Object.values(env.state.pieces).sort(byId)) {
          if (v.side !== env.state.attacker || !isArmoredHalftrack(vehicle(env, v))) continue;
          for (const ce of [true, false]) if (!paxCeIllegal(env, v.id, ce)) out.push({ type: 'vmove.paxCe', vehicle: v.id, ce });
        }
        return out;
      },
      validate: (env, a) => paxCeIllegal(env, a.vehicle, a.ce),
      resolve(ctx, a) {
        setPaxBu(ctx, a.vehicle, !a.ce);
        setTags(ctx, a.vehicle, { [PAX_CE_CHANGED]: phaseKey(ctx) });
        ctx.emit('asl.halftracks.paxCe', { vehicle: a.vehicle, ce: a.ce });
        const ms = moveState(ctx);
        if (ms && ms.units[0] === a.vehicle) {
          moveInternals.reAskMover(ctx);
          return;
        }
        ctx.popDecision();
        askPhaseOwner(ctx, ctx.state.attacker);
      },
    });

    // D5.33: the crew's CE change takes its Passengers along.
    r.on<{ vehicle: PieceId; ce: boolean }>({
      id: 'asl.halftracks.crewCe',
      event: 'sk3.vehicle.ce',
      handler(ctx, ev) {
        const v = ctx.state.pieces[ev.payload.vehicle];
        if (v && isArmoredHalftrack(vehicle(ctx, v))) setPaxBu(ctx, v.id, !ev.payload.ce);
      },
    });
    // D5.34, C7.42: a Stunned or Shocked AFV's Passengers Button Up.
    r.on<{ vehicle: PieceId; status: string }>({
      id: 'asl.halftracks.stunBu',
      event: 'sk3.vehicle.status',
      handler(ctx, ev) {
        const { vehicle: vid, status } = ev.payload;
        const v = ctx.state.pieces[vid];
        if (!v || !isArmoredHalftrack(vehicle(ctx, v)) || !['shock', 'stun', 'STUN'].includes(status)) return;
        if (v.tags[PAX_BU] !== true) setTags(ctx, vid, { [PAX_BU]: true });
      },
    });
    // A vehicle set up BU has its Passengers BU with it (D5.33).
    r.on<{ vehicle: PieceId }>({
      id: 'asl.halftracks.setupBu',
      event: 'sk3.vehicle.setup',
      handler(ctx, ev) {
        const v = ctx.state.pieces[ev.payload.vehicle];
        if (v && isArmoredHalftrack(vehicle(ctx, v)) && !isCe(v)) setTags(ctx, v.id, { [PAX_BU]: true });
      },
    });
    // A7.821: "Pinned Passengers must BU if CE".
    r.on<{ id: PieceId; tags: Record<string, unknown> }>({
      id: 'asl.halftracks.pinnedBu',
      event: 'piece.tagged',
      handler(ctx, ev) {
        if (ev.payload.tags[T.pinned] !== true) return;
        const p = ctx.state.pieces[ev.payload.id];
        const v = p && halftrackOf(ctx, p.id);
        if (!p || !v || isCarrier(vehicle(ctx, v)) || p.tags[PAX_BU] === true || isBroken(p) || !passengersCe(ctx, v)) return;
        setTags(ctx, p.id, { [PAX_BU]: true });
      },
    });
    r.on<{ vehicle: PieceId; units: PieceId[] }>({
      id: 'asl.halftracks.unloaded',
      event: 'asl.passengers.unloaded',
      handler(ctx, ev) {
        const { vehicle: vid, units } = ev.payload;
        // Off the vehicle, no Passenger BU counter.
        for (const u of units) if (ctx.state.pieces[u]?.tags[PAX_BU] !== undefined) setTags(ctx, u, { [PAX_BU]: null });
        // D6.4: an AFV other than a halftrack or Carrier keeps no SW without Passenger/Rider accompaniment.
        const v = ctx.state.pieces[vid];
        const d = v && vehicle(ctx, v);
        if (!v || !d || d.unarmored || d.movementType === 'halftrack' || isCarrier(d) || v.loc.kind !== 'hex' || prcOf(ctx, vid).length) return;
        const left = weaponsAboard(ctx, vid);
        if (!left.length) return;
        const { hex, level, sub } = v.loc;
        for (const w of left) ctx.emit('piece.moved', { id: w.id, loc: { kind: 'hex', hex, ...(level ? { level } : {}), ...(sub ? { sub } : {}) } });
        ctx.emit('asl.halftracks.swLeft', { vehicle: vid, weapons: left.map((w) => w.id) });
      },
    });

    // D6.61, D6.62, D6.84: who is Vulnerable PRC, and their CE DRM.
    r.contribute({
      id: 'asl.halftracks.vulnerable',
      query: 'prc.vulnerable',
      ref: 'ASLRB D6.61, D6.62, D6.84',
      apply: (v, { unit, attack }, env) => {
        if (v) return v;
        const ht = halftrackOf(env, unit);
        if (!ht) return v;
        return passengerCe(env, unit) || elevationOverRange(env, attack, ht) > 0;
      },
    });
    r.contribute({
      id: 'asl.halftracks.ceDrm',
      query: 'prc.collateralDrm',
      ref: 'ASLRB D6.61, D6.62, D5.31',
      apply: (v, { unit, attack }, env) => {
        const ht = halftrackOf(env, unit);
        const d = ht && vehicle(env, ht);
        if (!ht || !d) return v;
        return Math.max(0, (d.ceDrm || 2) - elevationOverRange(env, attack, ht));
      },
    });

    // D6.61, D6.62: "Armored halftrack Passengers must be CE in order to fire [EXC: Reciprocity; A6.5]"; C7.42: "The crew and
    // passengers of a shocked AFV are incapable of any action".
    r.contribute({
      id: 'asl.halftracks.fire',
      query: 'prc.fireRefusal',
      ref: 'ASLRB D6.61, D6.62, C7.42',
      apply: (v, { unit, target, anyTarget }, env) => {
        if (v) return v;
        const p = env.state.pieces[unit];
        if (!p || p.loc.kind !== 'aboard' || p.loc.as) return null;
        const conveyor = env.state.pieces[p.loc.by];
        if (conveyor && isShocked(conveyor) && !isCarrier(vehicle(env, conveyor))) return 'The Passengers of a Shocked AFV are incapable of any action (ASLRB C7.42)';
        const ht = halftrackOf(env, unit);
        if (!ht || passengerCe(env, unit)) return null;
        // A6.5 Reciprocity: a BU Passenger returns fire at a firer whose elevation advantage is greater than the range (D6.61).
        if (!isBroken(p) && (target ? reciprocalTarget(env, ht, target) : !!anyTarget && reciprocalTargets(env, ht).length > 0)) return null;
        return 'An armored halftrack\'s Passengers must be CE to fire, unless at a firer whose elevation advantage is greater than the range (ASLRB D6.61, D6.62, A6.5)';
      },
    });

    // D6.66: DM for broken Passengers after an attack that could reach a CE target in the halftrack, or an ordnance hit.
    r.procedure<PrcCollateralFn>(VS.prcCollateral, (next) => (ctx, opts) => {
      next?.(ctx, opts);
      const drm = (opts.kind === 'general' && opts.finalDr !== undefined ? opts.finalDr - opts.originalDr : 0) + 2;
      if (IFT_SEVERE.has(statics(ctx).tables.ift(opts.column, 2 + drm).kind)) dmBrokenPassengers(ctx, opts.vehicle, opts.reason);
    });
    r.on<{ target: PieceId }>({
      id: 'asl.halftracks.hitDm',
      event: 'sk3.toKill',
      handler(ctx, ev) {
        dmBrokenPassengers(ctx, ev.payload.target, 'an ordnance hit on its halftrack (ASLRB D6.66)');
      },
    });
  },
};

/** Whether `v` has Passengers beneath a BU counter of their own (for the stack card). */
export const passengersBu = (env: QueryEnv, v: Piece): boolean => isHalftrackLike(vehicle(env, v)) && !!passengersOf(env, v.id).length && !passengersCe(env, v);
