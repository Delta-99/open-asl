import type { Ctx, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, defOf, isPersonnelDef } from '../common/pieces';
import { locOf } from '../common/location';
import { CCP, type CcApplyOutcomeFn, type CcAttack, type CcOutcome } from '../sk1/closeCombat';
import { mmc, pieceOf, setTags, smc } from '../sk1/status';
import { T3, isAbandoned, isCe, isWreck, vehicle, vehicleHasCrew } from '../sk3/status';
import { VCC_CAPTURE, VCC_CAPTURED, nonStopped, type VehicleCcCaptureFn, type VehicleCcCapturedFn } from '../sk3/vehicleCc';
import { freshId } from './freshId';
import { isPassenger, passengersOf } from './passengers';
import { capture, guardRoom, isArmedPersonnel, isPrisoner, unarmedDefFor, usNumber } from './prisoners';
import { smcCrewOf } from './smcCrew';
import { captureVehicle } from './vehicleCapture';
import { vehicleCrewDef } from './vehicleKills';

/*
 * Capture attempts against vehicles in Close Combat (ASLRB A11.52, A21.2; Q&A to A11.52).
 * - A11.52: "Infantry may not attempt to capture a manned AFV or a Motion/non-stopped vehicle (or its PRC), but may attempt
 *   to capture or eliminate an Abandoned AFV as per 21.2." A21.2: an Abandoned AFV with enemy Personnel in its Location "can
 *   only be captured by a CC Capture attempt"; "The capturing unit receives a -1 DRM for attacking a vehicle with no manned
 *   MG in addition to the 11.61 CC DRM. The AFV is assumed to be CE and Immobile while unmanned": the CE -1 is added here
 *   for an Abandoned AFV not marked CE (the Immobile and no-MG DRM already count a vehicle whose crew cannot act).
 * - Q&A to A11.52: an armed and manned unarmored vehicle that is Stopped: "the attacking unit applies a +1 Capture Attempt
 *   DRM ... If it captures the vehicle, it may man it as per A21.22; the captured crew becomes unarmed, and a prisoner if
 *   the captor side can Guard it." The same +1 against an Abandoned vehicle (A20.22's capture DRM, A21.2's "Capture
 *   attempt"). A Final DR that would eliminate it captures it (`sk3.cc.captured`); an equal one Immobilizes it as usual.
 * - A11.52: "If an unarmored stationary vehicle has Passengers and the attacker wishes to capture (rather than eliminate)
 *   the vehicle, he must first attack and eliminate/capture all enemy Personnel in the Location, but must capture any
 *   Passengers. If all the Passengers are captured, so is the vehicle. The attacker must engage these Passengers in normal
 *   Infantry vs Infantry CC, but is eligible for both a -2 DRM for his attacks vs these Passengers and a +2 DRM in defending
 *   against attacks from those Passengers. This -2 DRM is combined with the +1 DRM for attempting to capture these
 *   Passengers in CC." Such Passengers are CC targets of a capture attempt only (`asl/prcCc.ts`); the vehicle itself is no
 *   capture target while they are aboard; the +2 is the Passengers' own CC DRM (D6.1, D6.72). When the CC Location ends
 *   with every Passenger gone, at least one captured, and no armed enemy Personnel left there, the vehicle is captured.
 */

/** Why the vehicle `vid` may not be the target of a CC capture attempt (A11.52, A21.2), or null. */
export function vehicleCaptureIllegal(env: QueryEnv, vid: PieceId): string | null {
  const v = pieceOf(env, vid);
  const d = vehicle(env, v);
  if (!d || isWreck(v)) return 'A wreck is not captured';
  if (isAbandoned(v)) return null;
  if (nonStopped(env, v)) return 'A Motion/non-stopped vehicle may not be captured (ASLRB A11.52)';
  if (!d.unarmored) return 'Against a manned AFV: no capture attempt (ASLRB A11.52, A20.22)';
  if (passengersOf(env, vid).some((p) => p.side === v.side)) return 'Capture its Passengers first: if all of them are captured, so is the vehicle (ASLRB A11.52)';
  return null;
}

/** The vehicle whose Passengers `targets` all are, if they are the Passengers of one vehicle. */
function paxVehicle(env: QueryEnv, targets: PieceId[]): Piece | null {
  if (!targets.length || !targets.every((t) => isPassenger(env, t))) return null;
  const by = new Set(targets.map((t) => (pieceOf(env, t).loc as { by: PieceId }).by));
  return by.size === 1 ? pieceOf(env, [...by][0]!) : null;
}

/** Why `targets` (Passengers) may not be the target of a CC capture attempt (A11.52, A11.611), or null. */
export function passengerCaptureIllegal(env: QueryEnv, targets: PieceId[]): string | null {
  const v = paxVehicle(env, targets);
  if (!v) return 'Passengers are attacked only as the Passengers of one vehicle (ASLRB A11.52)';
  const d = vehicle(env, v)!;
  if (!d.unarmored) return 'Passengers cannot be attacked separately in CC: they share the fate of their vehicle (ASLRB A11.611)';
  if (nonStopped(env, v)) return 'The PRC of a Motion/non-stopped vehicle may not be captured (ASLRB A11.52)';
  return null;
}

/** Whether `targets` are the Passengers of an unarmored stationary vehicle, open to a capture attempt (A11.52). */
export const passengersCapturable = (env: QueryEnv, targets: PieceId[]): boolean => !passengerCaptureIllegal(env, targets);

const PAX_EXT = 'asl.vehicleCaptureCc.pax';
interface PaxRecord {
  vehicle: PieceId;
  captor: SideId;
}
const paxRecords = (env: QueryEnv): PaxRecord[] => (env.state.ext[PAX_EXT] as PaxRecord[] | undefined) ?? [];

/** The captor's unit that guards `unit`: an armed one in the Location with room for it (A20.5), or none. */
function guardFor(env: QueryEnv, side: SideId, loc: string, unit: Piece, prefer: PieceId[]): Piece | undefined {
  const n = usNumber(env, unit);
  return Object.values(env.state.pieces)
    .filter((g) => g.side === side && g.loc.kind === 'hex' && locOf(env.state, g) === loc && isArmedPersonnel(env, g) && !isPrisoner(g) && guardRoom(env, g) >= n)
    .sort((a, b) => Number(prefer.includes(b.id)) - Number(prefer.includes(a.id)) || Number(!!mmc(env, b)) - Number(!!mmc(env, a)) || byId(a, b))[0];
}

/**
 * The crew of vehicle `v` taken with it (Q&A to A11.52): its crew counter placed in the Location and captured, or left
 * there Unarmed when no captor can Guard it; a SMC crew the same. The vehicle is left Abandoned.
 */
function takeCrew(ctx: Ctx, v: Piece, captor: SideId, attackers: PieceId[]) {
  const loc = locOf(ctx.state, v);
  if (!loc || v.loc.kind !== 'hex') return;
  const out: PieceId[] = [];
  for (const s of smcCrewOf(ctx, v.id)) {
    ctx.emit('piece.moved', { id: s.id, loc: { ...v.loc } });
    out.push(s.id);
  }
  const def = out.length ? null : vehicleHasCrew(ctx, v.id) ? vehicleCrewDef(ctx, v) : null;
  if (def) {
    const id = freshId(ctx, `${v.side}.crew`);
    ctx.emit('piece.created', { piece: { id, defId: def, side: v.side, loc: { ...v.loc }, tags: {} } });
    out.push(id);
  }
  setTags(ctx, v.id, { [T3.abandoned]: true, [T3.ce]: null, tempCrew: null, [T3.stun]: null, [T3.recall]: null });
  for (const id of out) {
    const p = pieceOf(ctx, id);
    const g = guardFor(ctx, captor, loc, p, attackers);
    if (g) capture(ctx, id, g.id, 'cc');
    else if (!smc(ctx, p)) ctx.emit('piece.replaced', { id, defId: unarmedDefFor(ctx, p), from: p.defId, reason: 'unarmed' });
  }
}

export const aslVehicleCaptureCcModule: RuleModule = {
  id: 'asl.vehicleCaptureCc',
  ref: 'ASLRB A11.52, A21.2',
  summary: 'CC capture attempts against an Abandoned vehicle, a Stopped manned unarmored vehicle, or the Passengers of an unarmored stationary vehicle.',
  requires: ['asl.capture', 'asl.vehicleCapture', 'asl.prcCc'],
  install(r) {
    r.procedure<VehicleCcCaptureFn>(VCC_CAPTURE, () => (ctx, _side, _attackers, vid) => {
      const v = pieceOf(ctx, vid);
      const ce = isAbandoned(v) && !vehicle(ctx, v)!.unarmored && !isCe(v);
      return ce ? { drm: 0, label: '+1 capture attempt, -1 Abandoned AFV assumed CE (A21.2)' } : { drm: 1, label: '+1 capture attempt (A20.22, A21.2)' };
    });
    r.procedure<VehicleCcCapturedFn>(VCC_CAPTURED, () => (ctx, side, attackers, vid) => {
      const v = pieceOf(ctx, vid);
      if (!isAbandoned(v)) takeCrew(ctx, v, side, attackers);
      captureVehicle(ctx, vid, side);
    });
    // The capture option against a vehicle, and against the Passengers of an unarmored stationary one.
    r.contribute({
      id: 'asl.vehicleCaptureCc.options',
      query: 'cc.options',
      ref: 'ASLRB A11.52, A21.2',
      layer: 150,
      apply: (v, _c, env) => {
        const out: CcAttack[] = [...v];
        const key = (a: CcAttack) => `${[...a.attackers].sort().join(',')}|${[...a.targets].sort().join(',')}|${a.capture ? 1 : 0}`;
        const seen = new Set(out.map(key));
        const add = (a: CcAttack) => {
          if (!seen.has(key(a))) {
            seen.add(key(a));
            out.push(a);
          }
        };
        for (const a of v) {
          if (a.capture || a.targets.length !== 1 || a.attackers.some((x) => !isPersonnelDef(defOf(env, pieceOf(env, x))))) continue;
          const t = pieceOf(env, a.targets[0]!);
          if (!vehicle(env, t)) continue;
          if (!vehicleCaptureIllegal(env, t.id)) add({ attackers: a.attackers, targets: [t.id], capture: true });
          const pax = passengersOf(env, t.id).filter((p) => p.side === t.side).map((p) => p.id);
          if (pax.length && passengersCapturable(env, pax)) add({ attackers: a.attackers, targets: pax, capture: true });
        }
        return out;
      },
    });
    r.contribute({
      id: 'asl.vehicleCaptureCc.paxDrm',
      query: 'cc.drm',
      ref: 'ASLRB A11.52',
      label: '-2 vs Passengers of an unarmored vehicle (A11.52)',
      when: ({ targets }, env) => passengersCapturable(env, targets),
      apply: (v) => v - 2,
    });
    // A capture attempt on Passengers: noted, so that the vehicle goes with them when all are captured.
    r.procedure<CcApplyOutcomeFn>(CCP.applyOutcome, (next) => (ctx, out: CcOutcome) => {
      const v = out.plan.capture ? paxVehicle(ctx, out.plan.targets) : null;
      if (v && !paxRecords(ctx).some((x) => x.vehicle === v.id)) ctx.emit(PAX_EXT, { records: [...paxRecords(ctx), { vehicle: v.id, captor: out.side }] });
      return next!(ctx, out);
    });
    r.event<{ records: PaxRecord[] }>({
      type: PAX_EXT,
      apply(d, p) {
        if (p.records.length) d.ext[PAX_EXT] = p.records;
        else delete d.ext[PAX_EXT];
      },
    });
    r.event<{ vehicle: PieceId; by: SideId }>({ type: 'asl.vehicleCaptureCc.paxTaken', apply() {} });
    r.on<{ phase: string }>({
      id: 'asl.vehicleCaptureCc.settle',
      event: 'turn.phaseEnded',
      priority: -5,
      handler(ctx) {
        const recs = paxRecords(ctx);
        if (!recs.length) return;
        ctx.emit(PAX_EXT, { records: [] });
        for (const rec of recs) {
          const v = ctx.state.pieces[rec.vehicle];
          if (!v || v.loc.kind !== 'hex' || isWreck(v) || v.side === rec.captor) continue;
          const loc = locOf(ctx.state, v)!;
          if (passengersOf(ctx, v.id).some((p) => p.side === v.side)) continue;
          const taken = Object.values(ctx.state.pieces).some((p) => p.loc.kind === 'guarded' && p.side === v.side && ctx.state.pieces[p.loc.by]?.side === rec.captor);
          const standing = Object.values(ctx.state.pieces).some((p) => p.side === v.side && p.loc.kind === 'hex' && locOf(ctx.state, p) === loc && isPersonnelDef(defOf(ctx, p)) && !isPrisoner(p) && isArmedPersonnel(ctx, p));
          const captors = Object.values(ctx.state.pieces).some((p) => p.side === rec.captor && p.loc.kind === 'hex' && locOf(ctx.state, p) === loc && isArmedPersonnel(ctx, p) && !isPrisoner(p));
          if (!taken || standing || !captors) continue;
          ctx.emit('asl.vehicleCaptureCc.paxTaken', { vehicle: v.id, by: rec.captor });
          if (vehicleHasCrew(ctx, v.id) || smcCrewOf(ctx, v.id).length) takeCrew(ctx, v, rec.captor, []);
          captureVehicle(ctx, v.id, rec.captor);
        }
      },
    });
  },
};
