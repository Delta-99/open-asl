import { cubeNeighbors, type Ctx, type HexId, type Piece, type PieceId, type QueryEnv, type RuleModule, type SideId } from '@asl/engine';
import { hexOfLoc, locOf, type LocId } from '../common/location';
import { byId, otherSide, personnelAt, statics, swHeldBy } from '../common/pieces';
import { fpfCheck } from '../sk1/fire';
import { FIRST_FIRE, MOVE_AFTER_DEFENSIVE_FIRE, finishDefensiveFire, movingInfo, weaponShotIds, type MoveHoldFn } from '../sk1/movement';
import { firstFireTargets, moveState } from '../sk1/moveState';
import { T, fireMarker, gun, inMelee, isBroken, isPinned, pieceOf, setTags, sw } from '../sk1/status';
import { spineDirections } from '../sk2/arc';
import { OP, gunFirstFireMode, woodsBuildingOrRubble, type OrdnanceAction, type OrdnanceFireFn, type OrdnanceFireOpts, type OrdnancePauseFn, type OrdnanceShot, type ThOutcome } from '../sk2/ordnance';
import type { FireMode } from '../sk1/fire';
import { T2, isHidden } from '../sk2/status';
import { isWreck, vcaOf, vehicle as vehicleDefOf } from '../sk3/status';
import { reactionFireIllegal } from '../sk3/vehicleCc';
import { hiddenSpotAmong } from './concealment';
import { prcOf } from './passengers';
import { isUnarmedDef } from './prisoners';
import { OVR_AFTER, OVR_EXT, pendingOvr, type OvrHoldFn, type PendingOvr } from './vehicleOvr';

/*
 * Reaction Fire against a vehicle (ASLRB D7.2-D7.23, A9.223, A12.41), full ASL. The Starter Kit has CC Reaction Fire only
 * (SK4 3.3.4, `sk3/vehicleCc.ts`); this module adds to it through that module's seams.
 * - D7.2: "There are two types ...: CC Reaction Fire (7.21) ... and Non-CC Reaction Fire (7.22) ... which can be used only vs
 *   an OVR". "Reaction Fire vs an OVRing vehicle is resolved immediately after the resolution of that OVR": the Reaction
 *   window is a Defensive First Fire decision opened after the OVR is resolved (`OVR_AFTER`), in which only DEFENDER units
 *   in the OVR Location fire, and only at that Location. Before the OVR is resolved no CC Reaction Fire is offered against
 *   the Overrunning vehicle (the Overrun Flowchart: "Before OVR: CC RF No"); ordinary Defensive First Fire is (Q&A [K33] to
 *   D7.1 & D7.2).
 * - D7.2: "After making its Reaction Fire attack(s), that DEFENDER must await further movement expenditure by the vehicle ...
 *   before conducting other than Reaction Fire vs that unit": a unit that made a CC Reaction Fire attack fires at the vehicle's
 *   Location by no other means on that expenditure.
 * - D7.21: "Each Infantry/Cavalry DEFENDER unit that is unbroken, unpinned and neither Unarmed (A20.5) nor in Melee may attempt
 *   CC Reaction Fire". "After completing its attack, that DEFENDER and all of its possessed SW (including those Inherent) and
 *   Guns are marked with a CC counter, if the vehicle has survived, to prohibit non-CC Reaction Fire attacks" (Q&A [J1]: at once;
 *   Q&A [K33]: it bars Non-CC Reaction Fire only): the `ccRf` tag, off when the Player Turn ends. "If it fails the Reaction Fire
 *   PAATC, it becomes pinned and can neither make that CC Reaction Fire attack (7.213) nor opt to make a Non-CC Reaction Fire
 *   attack (7.22) instead" (`paatcFailed`). A12.41's combined PAATC counts as its PAATC (`asl/concealment.ts`).
 * - D7.212: "Each DEFENDER unit (even if pinned) otherwise eligible to use CC Reaction Fire, and marked with a Final Fire counter
 *   when OVR by other than an unarmored vehicle with no PRC, must attempt ... such a CC attack vs that vehicle [EXC: if otherwise
 *   allowed, it may use FPF Non-CC Reaction Fire (7.221) instead] ... Being currently pinned (for any reason) does not cancel its
 *   required FPF CC Reaction Fire attack. Each FPF CC Reaction Fire attack DR also acts as a NMC": the `must` list of the
 *   Overrun; the DEFENDER may not pass while one of them has not reacted (`move.defPassRefusal`); a clock running out makes its
 *   CC Reaction Fire for it. A failed PAATC pins it and the CC attack is still made (D7 EX: CCV 5 -1 pinned -1 Final = 3).
 * - D7.22: "Each unbroken DEFENDER unit in an OVR Location and not beneath a CC/Melee counter may conduct Non-CC Reaction Fire
 *   ... using TPBF/ordnance/FT/Thrown-DC in the normal manner vs that OVRing vehicle". "A Gun must change its CA to coincide with
 *   that of the OVRing vehicle's VCA before it can fire, but TH Cases A and E are NA" (NA where it cannot change CA, C5.11: a
 *   Gun that has fired from woods/building/rubble). "A Reaction Fire ordnance hit or FT/DC attack vs an OVRing AFV automatically
 *   strikes ... that AFV's rear Target Facing". "MOL cannot be used with/as TPBF if that DEFENDER, or any Gun it possesses, is
 *   marked with a First/Final/Intensive/No Fire counter".
 * - D7.221: a Final-Fire-marked unit "must use ... TPBF, an ordnance SW, a FT or a Thrown DC vs that vehicle [EXC: if pinned, it
 *   cannot use FT or DC (A7.81); ... may use CC Reaction Fire (7.212) instead]. Each FPF Reaction Fire TH, TPBF/FT/IFT, or DC
 *   Position, DR also acts as a NMC ... (as per C5.64 for ordnance)": an ordnance shot by such a unit has its Original To Hit DR
 *   taken as the NMC first; pinned or broken by it, the shot is voided but for any malfunction or Low Ammo.
 * - D7.23: Infantry manning a Gun marked with a First/Final/Intensive/No Fire counter join the `must` list; with the Gun marked
 *   First Fire (only) they Intensive Fire it if it can; otherwise "they make a CC or TPBF attack ... modified as if they were
 *   already marked with a Final Fire counter" (`vehicle.reactionFireAsFinal`).
 * - A9.223 (`asl/fireLanes.ts`): the lane crew's CC Reaction Fire cancels its Fire Lane.
 * Not here: Cavalry (A13.351); a DC under Final Fire by the Japanese (A23.63; no Japanese in full ASL yet).
 */

/** Tag: the unit (and its SW and Guns) made a CC Reaction Fire attack the vehicle survived (ASLRB D7.21); off with the Player Turn. */
export const CC_RF = 'ccRf';
/** Tag: a Gun that made an OVR Prevention shot under C5.64 may not fire again this Player Turn ("No Fire"); off with the Player Turn. */
export const NO_FIRE = 'noFire';
/** Why a Gun marked No Fire may not fire (C5.64). */
const NO_FIRE_REASON = 'The Gun is marked No Fire after its OVR Prevention shot: it may not fire again this Player Turn (ASLRB C5.64)';
/** Ext: what the Reaction window keeps (`ReactionWindow`). */
export const REACTION_EXT = 'asl.ovrReaction';
/** Ext: the units that made CC Reaction Fire on the moving vehicle's current expenditure (ASLRB D7.2; `RfDone`). */
export const RF_DONE_EXT = 'asl.rfDone';
/** Event: units that must make Reaction Fire against an Overrun (ASLRB D7.212, D7.221, D7.23). */
export const MUST_REACT_EVENT = 'asl.ovr.mustReact';
/**
 * Event: the To Hit attempt of `weapon` is voided (its crew pinned or broken by the shot's NMC, C5.64): it misses whatever
 * the DR, its malfunction and Low Ammo standing, until `voided: false`. Kept in ext `asl.ovr.thVoided` meanwhile.
 */
export const VOID_EVENT = 'asl.ovr.thVoided';

/** The Reaction window of an Overrun: the expenditure it belongs to and the First Fire counts there as it opened. */
interface ReactionWindow {
  vehicle: PieceId;
  at: number;
  fired0: Record<PieceId, number>;
}
/** Units that made CC Reaction Fire at `vehicle` on expenditure `at` of move `stack`. */
interface RfDone {
  vehicle: PieceId;
  stack: number | string | null;
  at: number;
  units: PieceId[];
}

/** The Overrun whose Reaction window is open (its OVR resolved, ASLRB D7.2), or null. */
export function reactionOvr(env: QueryEnv): PendingOvr | null {
  const o = pendingOvr(env);
  return o && o.phase === 'reaction' ? o : null;
}

/** The unit that holds `id` (a SW or Gun), or the piece itself. */
const holderOf = (env: QueryEnv, id: PieceId): Piece | null => {
  const p = env.state.pieces[id];
  if (!p) return null;
  return p.loc.kind === 'held' ? (env.state.pieces[p.loc.by] ?? null) : p;
};
const firerLoc = (env: QueryEnv, id: PieceId): LocId | null => {
  const h = holderOf(env, id);
  return h && h.loc.kind === 'hex' ? locOf(env.state, h) : null;
};
/** A non-vehicular Gun (not a SW) held by its crew. */
export const isMannedGun = (env: QueryEnv, p: Piece): boolean => p.loc.kind === 'held' && !!gun(env, p) && !sw(env, p);
/** The non-vehicular Guns `unit` mans. */
export const gunsMannedBy = (env: QueryEnv, unit: PieceId): Piece[] => swHeldBy(env.state, unit).filter((w) => isMannedGun(env, w)).sort(byId);
/** A Gun marked with a First/Final/Intensive/No Fire counter (ASLRB D7.22, D7.23). */
export const gunFireMarked = (g: Piece): boolean => !!fireMarker(g) || g.tags[T2.intensive] === true || g.tags[NO_FIRE] === true;

/** The vehicle is unarmored and carries no Passenger or Rider (ASLRB D7.212: no mandatory Reaction Fire then). */
function unarmoredNoPrc(env: QueryEnv, vehicleId: PieceId): boolean {
  const v = env.state.pieces[vehicleId];
  return !!v && !!vehicleDefOf(env, v)?.unarmored && prcOf(env, v.id).length === 0;
}

/**
 * The DEFENDER units in the Overrun Location that must make Reaction Fire against it (ASLRB D7.212, D7.221, D7.23): unbroken
 * Infantry, not Unarmed, not hidden, outside Melee, marked Final Fire or manning a Gun marked First/Final/Intensive/No Fire. None
 * when the Overrunning vehicle is unarmored with no PRC.
 */
export function mandatoryReactors(env: QueryEnv, ovr: PendingOvr): PieceId[] {
  const v = env.state.pieces[ovr.vehicle];
  if (!v || isWreck(v) || v.loc.kind !== 'hex' || unarmoredNoPrc(env, v.id) || inMelee(env, ovr.loc)) return [];
  const side = otherSide(env.state, ovr.side);
  if (!side) return [];
  return personnelAt(env, ovr.loc, side)
    .filter((p) => !isBroken(p) && !isHidden(p) && !isUnarmedDef(env, p))
    .filter((p) => fireMarker(p) === 'final' || gunsMannedBy(env, p.id).some(gunFireMarked))
    .sort(byId)
    .map((p) => p.id);
}

/** A D7.23 crew's Gun it must Intensive Fire (the Gun marked First Fire only, able to Intensive Fire), or null. */
export function mustIntensiveGun(env: QueryEnv, unit: PieceId): Piece | null {
  for (const g of gunsMannedBy(env, unit)) {
    if (fireMarker(g) !== 'first' || g.tags[T2.intensive] === true || g.tags[NO_FIRE] === true || g.tags[T.malf] === true) continue;
    if (gun(env, g)?.noIntensive || isPinned(pieceOf(env, unit))) continue;
    return g;
  }
  return null;
}

/** Whether `unit` is a D7.23 crew (manning a fire-marked Gun) on the Overrun's `must` list. */
const d723Crew = (env: QueryEnv, ovr: PendingOvr, unit: PieceId) => !!ovr.must?.includes(unit) && gunsMannedBy(env, unit).some(gunFireMarked) && fireMarker(pieceOf(env, unit)) !== 'final';

/** The `must` units that have not yet made their Reaction Fire and still can be asked to. */
export function mustRemaining(env: QueryEnv, ovr: PendingOvr): PieceId[] {
  const side = otherSide(env.state, ovr.side);
  if (!side) return [];
  return (ovr.must ?? []).filter((u) => {
    if (ovr.rfBy?.includes(u)) return false;
    const p = env.state.pieces[u];
    if (!p || p.loc.kind !== 'hex' || isBroken(p) || locOf(env.state, p) !== ovr.loc) return false;
    // Obliged while it can still make the CC Reaction Fire (always open to it, pinned or not) or its Gun's shot.
    return !reactionFireIllegal(env, u, side) || !!mustIntensiveGun(env, u);
  });
}

/** Why `unit` may make no Non-CC Reaction Fire against the Overrun, or null (ASLRB D7.21, D7.22). */
export function nonCcRfRefusal(env: QueryEnv, ovr: PendingOvr, unit: PieceId): string | null {
  const p = env.state.pieces[unit];
  if (!p) return null;
  if (p.tags[CC_RF] === true) return `${unit} is marked with a CC counter after its CC Reaction Fire: no Non-CC Reaction Fire (ASLRB D7.21)`;
  if (ovr.paatcFailed?.includes(unit)) return `${unit} failed its Reaction Fire PAATC: no Non-CC Reaction Fire instead (ASLRB D7.21)`;
  if (inMelee(env, ovr.loc)) return 'Units beneath a Melee counter make no Non-CC Reaction Fire (ASLRB D7.22)';
  return null;
}

/** Why the firers `ids` (units, SW, Guns) may not fire as Non-CC Reaction Fire at `target` now, or null. */
function reactionFirersIllegal(env: QueryEnv, ovr: PendingOvr, ids: PieceId[], target: LocId): string | null {
  if (target !== ovr.loc) return `Only Reaction Fire at the Overrunning vehicle's Location ${ovr.loc} now (ASLRB D7.2)`;
  for (const id of ids) {
    const at = firerLoc(env, id);
    if (at !== ovr.loc) return `Only DEFENDER units in the Overrun Location fire now, as Reaction Fire (ASLRB D7.2, D7.22)`;
    const h = holderOf(env, id);
    if (!h) continue;
    const why = nonCcRfRefusal(env, ovr, h.id) ?? (env.state.pieces[id]?.tags[CC_RF] === true ? nonCcRfRefusal(env, ovr, id) : null);
    if (why) return why;
    // D7.23: a crew whose First-Fire-marked Gun can Intensive Fire must do that.
    if (d723Crew(env, ovr, h.id) && !ovr.rfBy?.includes(h.id)) {
      const g = mustIntensiveGun(env, h.id);
      if (g && id !== g.id) return `${h.id} must Intensive Fire ${g.id} as its Reaction Fire (ASLRB D7.23)`;
    }
  }
  return null;
}

/** The record of CC Reaction Fire on the current expenditure (ASLRB D7.2), or null. */
function rfDoneNow(env: QueryEnv): RfDone | null {
  const r = env.state.ext[RF_DONE_EXT] as RfDone | undefined;
  const ms = moveState(env);
  if (!r || !ms || (ms.stack ?? null) !== r.stack || (ms.trail?.length ?? 0) !== r.at || ms.units[0] !== r.vehicle) return null;
  return r;
}

/** D7.2: a unit that made CC Reaction Fire at the vehicle awaits its next expenditure before other fire at it. */
function awaitRefusal(env: QueryEnv, ids: PieceId[], target: LocId): string | null {
  const r = rfDoneNow(env);
  if (!r) return null;
  const v = env.state.pieces[r.vehicle];
  if (!v || v.loc.kind !== 'hex' || locOf(env.state, v) !== target) return null;
  for (const id of ids) {
    const h = holderOf(env, id);
    if (h && r.units.includes(h.id)) return `${h.id} made CC Reaction Fire on this expenditure: it awaits the vehicle's next expenditure before other fire at it (ASLRB D7.2)`;
  }
  return null;
}

/** The hex two steps out along hexspine `spine` from `hex` (where only that spine's Covered Arc reaches), or null at a map edge. */
function spineAimHex(env: QueryEnv, hex: HexId, spine: number): HexId | null {
  const map = statics(env).map;
  const dirs = cubeNeighbors({ q: 0, r: 0, s: 0 });
  const [i, j] = spineDirections(spine);
  const step = (from: HexId, d: number): HexId | null => {
    const c = map.hex(from)?.cube;
    if (!c) return null;
    const want = { q: c.q + dirs[d]!.q, r: c.r + dirs[d]!.r };
    return map.neighbors(from).find((n) => { const m = map.hex(n)?.cube; return !!m && m.q === want.q && m.r === want.r; }) ?? null;
  };
  const a = step(hex, i);
  return a ? step(a, j) : null;
}

/** The Gun's Reaction shot: a non-vehicular Gun in the Overrun Location while the window is open (ASLRB D7.22). */
const reactionGunShot = (env: QueryEnv, weapon: PieceId): PendingOvr | null => {
  const o = reactionOvr(env);
  if (!o) return null;
  const g = env.state.pieces[weapon];
  return g && isMannedGun(env, g) && firerLoc(env, weapon) === o.loc ? o : null;
};

/** Open the Reaction window once the Overrun is resolved: true when the DEFENDER is asked (ASLRB D7.2). */
function openReaction(ctx: Ctx, ovr: PendingOvr): boolean {
  const ms = moveState(ctx);
  const v = ctx.state.pieces[ovr.vehicle];
  const side = otherSide(ctx.state, ovr.side);
  if (!ms || !side || !v || v.loc.kind !== 'hex' || isWreck(v)) return false;
  const must = mandatoryReactors(ctx, ovr);
  const at = ms.trail?.length ?? 0;
  const fired0 = ms.firedNow && ms.firedNow.at === at ? { ...ms.firedNow.by } : {};
  ctx.emit(REACTION_EXT, { window: { vehicle: ovr.vehicle, at, fired0 } satisfies ReactionWindow });
  const cur = { ...pendingOvr(ctx)!, must };
  ctx.emit(OVR_EXT, { ovr: cur });
  if (must.length) ctx.emit(MUST_REACT_EVENT, { vehicle: ovr.vehicle, loc: ovr.loc, units: must });
  const units = firstFireTargets(ctx, ms);
  const any = must.length > 0 || ctx.query('move.firstFireAvailable', { hex: ovr.loc, units, side }, false) || hiddenSpotAmong(ctx, side, [ovr.loc]);
  if (!any) return false;
  const top = ctx.state.decisions[ctx.state.decisions.length - 1];
  if (top?.kind === 'phase') ctx.popDecision(top.id);
  ctx.pushDecision({ kind: FIRST_FIRE, owner: side, deadlineClass: 'interrupt', data: { hex: ovr.loc, units, ovrReaction: true } });
  return true;
}

/** Note the DEFENDER units that have made Reaction Fire since the window opened (`rfBy`). */
function noteReactors(ctx: Ctx) {
  const o = reactionOvr(ctx);
  const w = ctx.state.ext[REACTION_EXT] as ReactionWindow | undefined;
  const ms = moveState(ctx);
  if (!o || !w || !ms || w.vehicle !== o.vehicle) return;
  const at = ms.trail?.length ?? 0;
  const by = ms.firedNow && ms.firedNow.at === at ? ms.firedNow.by : {};
  const fired = new Set(Object.keys(by).filter((id) => (by[id] ?? 0) > (w.fired0[id] ?? 0)));
  const side = otherSide(ctx.state, o.side);
  const units = side ? personnelAt(ctx, o.loc, side).filter((p) => fired.has(p.id) || swHeldBy(ctx.state, p.id).some((s) => fired.has(s.id))).map((p) => p.id) : [];
  const rfBy = [...new Set([...(o.rfBy ?? []), ...units])].sort();
  if (rfBy.length !== (o.rfBy ?? []).length) ctx.emit(OVR_EXT, { ovr: { ...o, rfBy } });
}

export const aslOvrReactionModule: RuleModule = {
  id: 'asl.ovrReaction',
  ref: 'ASLRB D7.2-D7.23',
  summary: 'Reaction Fire against a vehicle: CC Reaction Fire limits and CC counter, the Reaction window after an Overrun, Non-CC Reaction Fire, mandatory FPF Reaction Fire.',
  requires: ['sk1.movement', 'asl.vehicleOvr'],
  install(r) {
    r.event<{ window: ReactionWindow | null }>({
      type: REACTION_EXT,
      apply(d, p) {
        if (p.window) d.ext[REACTION_EXT] = p.window as never;
        else delete d.ext[REACTION_EXT];
      },
    });
    r.event<{ rf: RfDone | null }>({
      type: RF_DONE_EXT,
      apply(d, p) {
        if (p.rf) d.ext[RF_DONE_EXT] = p.rf as never;
        else delete d.ext[RF_DONE_EXT];
      },
    });
    r.event<{ vehicle: PieceId; loc: LocId; units: PieceId[] }>({ type: MUST_REACT_EVENT, apply() {} });

    // ------------------------------------------------------------- CC Reaction Fire (D7.21)
    r.contribute({
      id: 'asl.rf.refusal',
      query: 'vehicle.reactionFireRefusal',
      ref: 'ASLRB D7.2, D7.21, A20.5',
      apply(v, { unit, vehicle }, env) {
        if (v) return v;
        const p = env.state.pieces[unit];
        if (!p) return v;
        if (isUnarmedDef(env, p)) return 'Unarmed units have no CCV: no CC Reaction Fire (ASLRB D7.21, A20.5)';
        if (inMelee(env, locOf(env.state, p))) return `${unit} is held in Melee: no CC Reaction Fire (ASLRB D7.21)`;
        const o = pendingOvr(env);
        if (o && o.vehicle === vehicle && o.phase === 'before') return 'CC Reaction Fire comes after the Overrun is resolved (ASLRB D7.2)';
        // D7.23: a crew able to Intensive Fire its First-Fire-marked Gun does so; CC only when it cannot.
        if (o && o.vehicle === vehicle && o.phase === 'reaction' && o.must?.includes(unit)) {
          const g = mustIntensiveGun(env, unit);
          if (g) return `${unit} must Intensive Fire ${g.id} as its Reaction Fire (ASLRB D7.23)`;
        }
        return null;
      },
    });
    // D7.212: a unit that must make FPF CC Reaction Fire makes it pinned, a failed PAATC included.
    r.contribute({
      id: 'asl.rf.fpfPinned',
      query: 'vehicle.reactionFirePinnedOk',
      ref: 'ASLRB D7.212',
      apply: (v, { unit, vehicle }, env) => {
        if (v) return v;
        const o = reactionOvr(env);
        return !!o && o.vehicle === vehicle && !!o.must?.includes(unit) && !o.rfBy?.includes(unit);
      },
    });
    // D7.23: the Gun crew's CC attack as if marked Final Fire.
    r.contribute({
      id: 'asl.rf.d723Final',
      query: 'vehicle.reactionFireAsFinal',
      ref: 'ASLRB D7.23',
      apply: (v, { unit, vehicle }, env) => {
        if (v) return v;
        const o = reactionOvr(env);
        return !!o && o.vehicle === vehicle && d723Crew(env, o, unit);
      },
    });
    // D7.23: its TPBF too, as if marked Final Fire (FPF: the A8.31 NMC on the attack DR).
    r.contribute({
      id: 'asl.rf.tpbfAsFinal',
      query: 'move.fireAsFinal',
      ref: 'ASLRB D7.23, D7.221',
      apply: (v, { decl }, env) => {
        if (v) return v;
        const o = reactionOvr(env);
        return !!o && decl.target === o.loc && decl.units.some((u) => d723Crew(env, o, u));
      },
    });
    r.contribute({
      id: 'asl.rf.fpfUser',
      query: 'fire.fpfUser',
      ref: 'ASLRB D7.23',
      apply: (v, { unit, attack }, env) => {
        if (v) return v;
        const o = reactionOvr(env);
        return !!o && attack.mode === 'fpf' && attack.target === o.loc && d723Crew(env, o, unit);
      },
    });
    // The CC counter (D7.21), the record of D7.2's wait, and A9.223's lane cancellation (`asl/fireLanes.ts`).
    r.on<{ attackers: PieceId[]; vehicle: PieceId; reaction: boolean; result: string }>({
      id: 'asl.rf.ccCounter',
      event: 'sk3.cc.vsVehicle',
      handler(ctx, ev) {
        const { attackers, vehicle, reaction, result } = ev.payload;
        if (!reaction) return;
        if (result !== 'eliminated' && result !== 'captured') {
          for (const u of attackers) {
            if (ctx.state.pieces[u]?.loc.kind !== 'hex') continue;
            setTags(ctx, u, { [CC_RF]: true });
            for (const w of swHeldBy(ctx.state, u).sort(byId)) setTags(ctx, w.id, { [CC_RF]: true });
          }
        }
        const ms = moveState(ctx);
        if (!ms) return;
        const at = ms.trail?.length ?? 0;
        const prev = rfDoneNow(ctx);
        ctx.emit(RF_DONE_EXT, { rf: { vehicle, stack: ms.stack ?? null, at, units: [...new Set([...(prev?.units ?? []), ...attackers])].sort() } satisfies RfDone });
      },
    });
    // D7.21: a failed Reaction Fire PAATC bars a Non-CC Reaction Fire instead.
    r.on<{ unit: PieceId; vehicle: PieceId; reason: string; passed: boolean }>({
      id: 'asl.rf.paatcFailed',
      event: 'sk3.paatc',
      handler(ctx, ev) {
        const { unit, vehicle, reason, passed } = ev.payload;
        const o = pendingOvr(ctx);
        if (passed || reason !== 'reactionFire' || !o || o.vehicle !== vehicle) return;
        ctx.emit(OVR_EXT, { ovr: { ...o, paatcFailed: [...new Set([...(o.paatcFailed ?? []), unit])].sort() } });
      },
    });

    // ------------------------------------------------------------- the Reaction window (D7.2)
    r.procedure<OvrHoldFn>(OVR_AFTER, (next) => (ctx, ovr) => (next?.(ctx, ovr) ? true : openReaction(ctx, ovr)));
    r.procedure<MoveHoldFn>(MOVE_AFTER_DEFENSIVE_FIRE, (next) => (ctx) => {
      noteReactors(ctx);
      return next?.(ctx) ?? false;
    });
    // In the window only DEFENDER units in the Overrun Location fire, at that Location; D7.2's wait elsewhere.
    r.contribute({
      id: 'asl.rf.window.fire',
      query: 'fire.illegal',
      ref: 'ASLRB D7.2, D7.22',
      apply(v, { decl, side }, env) {
        if (v) return v;
        const ids = [...decl.units, ...decl.sw, ...(decl.dcThrow !== undefined ? [decl.dcThrow] : [])];
        const o = reactionOvr(env);
        if (o && side !== o.side) {
          const why = reactionFirersIllegal(env, o, ids, decl.target);
          if (why) return why;
          // D7.22: no MOL with/as TPBF by a unit (or a Gun it possesses) marked First/Final/Intensive/No Fire.
          if (decl.mol !== undefined) {
            const thrower = holderOf(env, decl.mol as PieceId) ?? env.state.pieces[decl.mol as PieceId];
            const all = [...ids, ...(thrower ? [thrower.id] : [])];
            for (const id of all) {
              const h = holderOf(env, id);
              if (!h) continue;
              if (fireMarker(h) || gunsMannedBy(env, h.id).some(gunFireMarked)) return `${h.id} is marked with a fire counter (or mans a Gun that is): no MOL with or as its TPBF Reaction Fire (ASLRB D7.22)`;
            }
          }
          return null;
        }
        return env.state.phase === 'MPh' ? awaitRefusal(env, ids, decl.target) : null;
      },
    });
    r.contribute({
      id: 'asl.rf.window.ordnance',
      query: 'ordnance.illegal',
      ref: 'ASLRB D7.2, D7.22, C5.11',
      apply(v, { shot, side }, env) {
        if (v) return v;
        const o = reactionOvr(env);
        if (o && side !== o.side) {
          const why = reactionFirersIllegal(env, o, [shot.weapon], shot.target);
          if (why) return why;
          const g = env.state.pieces[shot.weapon];
          // D7.22: a Gun turns to the vehicle's VCA first; NA where it may not change CA (C5.11: fired from woods/building/rubble).
          if (g && isMannedGun(env, g)) {
            const vv = env.state.pieces[o.vehicle];
            const want = vv ? vcaOf(vv) : null;
            const ca = shot.ca ?? ((g.tags[T2.ca] as number | undefined) ?? 0);
            if (want !== null && ca !== want) return `A Gun's Reaction Fire turns its CA to the Overrunning vehicle's VCA first (ASLRB D7.22)`;
            const from = firerLoc(env, g.id);
            if (shot.ca !== undefined && shot.ca !== ((g.tags[T2.ca] as number | undefined) ?? 0) && from && gunFiredThisTurn(g) && woodsBuildingOrRubble(env, hexOfLoc(from)))
              return 'Having fired from woods/building/rubble, the Gun may not change its CA (ASLRB C5.11, D7.22)';
          }
          return null;
        }
        return env.state.phase === 'MPh' ? awaitRefusal(env, [shot.weapon], shot.target) : null;
      },
    });
    // D7.22: the Gun's CA coincides with the vehicle's VCA: aim along it.
    r.contribute({
      id: 'asl.rf.gunAim',
      query: 'ordnance.ownHexAim',
      layer: 100,
      ref: 'ASLRB D7.22',
      apply(v, { weapon }, env) {
        const o = reactionGunShot(env, weapon);
        const vv = o ? env.state.pieces[o.vehicle] : undefined;
        const at = o ? hexOfLoc(o.loc) : null;
        return vv && at ? (spineAimHex(env, at, vcaOf(vv)) ?? v) : v;
      },
    });
    // "TH Cases A and E are NA" for the Gun's Reaction shot.
    for (const target of ['sk2.th.caChange', 'sk3.th.maintain-ca', 'sk3.th.withinHex']) {
      r.suppress<'ordnance.thDrm'>({
        id: `asl.rf.no.${target}`,
        query: 'ordnance.thDrm',
        target,
        ref: 'ASLRB D7.22',
        label: 'Reaction Fire: Cases A and E NA (ASLRB D7.22)',
        when: (sc, env) => sc.range === 0 && !!reactionGunShot(env, sc.weapon),
      });
    }
    // A Reaction Fire hit on the Overrunning AFV strikes its rear Target Facing.
    r.contribute({
      id: 'asl.rf.rear',
      query: 'vehicle.hitFacing',
      ref: 'ASLRB D7.22',
      apply(v, { vehicle, from }, env) {
        const o = reactionOvr(env);
        return o && o.vehicle === vehicle && from === hexOfLoc(o.loc) ? 'rear' : v;
      },
    });
    // D7.221, C5.64: the Original To Hit DR of a mandatory ordnance Reaction shot is the firer's NMC first.
    r.procedure<OrdnancePauseFn>(OP.pause, (next) => (ctx, action, d) => {
      if (next?.(ctx, action, d)) return true;
      const o = reactionOvr(ctx);
      const shot = (action as Partial<OrdnanceAction>).shot;
      if (!o || action.type !== 'defFire.ordnance' || !shot) return false;
      const h = holderOf(ctx, shot.weapon);
      if (!h || !mustRemaining(ctx, o).includes(h.id)) return false;
      fpfReactionShot(ctx, action as OrdnanceAction);
      return true;
    });
    r.event<{ weapon: PieceId; voided: boolean }>({
      type: VOID_EVENT,
      apply(d, p) {
        if (p.voided) d.ext[VOID_EVENT] = p.weapon as never;
        else delete d.ext[VOID_EVENT];
      },
    });
    r.contribute({
      id: 'asl.ovr.thVoided',
      query: 'ordnance.thOutcome',
      layer: 900,
      ref: 'ASLRB C5.64',
      apply: (v, { sc }, env): ThOutcome => (env.state.ext[VOID_EVENT] === sc.weapon ? { hit: false, ch: false } : v),
    });

    // ------------------------------------------------------------- mandatory Reaction Fire (D7.212, D7.221, D7.23)
    r.contribute({
      id: 'asl.rf.mustPass',
      query: 'move.defPassRefusal',
      ref: 'ASLRB D7.212, D7.221, D7.23',
      apply(v, { side }, env) {
        if (v) return v;
        const o = reactionOvr(env);
        if (!o || side === o.side) return v;
        const left = mustRemaining(env, o);
        return left.length ? `${left[0]} must make Reaction Fire against the Overrunning ${o.vehicle} (ASLRB D7.212)` : null;
      },
    });
    // A clock running out (or the standing order to pass) makes the CC Reaction Fire; a D7.23 crew Intensive Fires its Gun if it can.
    r.autoResolver({
      id: 'asl.rf.must-timeout',
      decisionKind: FIRST_FIRE,
      resolve: (env, d, reason) => {
        const o = reactionOvr(env);
        if (!o || d.owner === o.side) return null;
        const orders = (env.state.ext['sk1.orders'] as Record<SideId, string> | undefined)?.[d.owner] ?? 'ask';
        if (reason !== 'timeout' && orders !== 'pass') return null;
        const u = mustRemaining(env, o)[0];
        if (!u) return null;
        const g = d723Crew(env, o, u) ? mustIntensiveGun(env, u) : null;
        if (g) {
          const vv = env.state.pieces[o.vehicle];
          const shot: OrdnanceShot = { weapon: g.id, target: o.loc, targetType: 'VTT', targetUnit: o.vehicle, intensive: true, ...(vv && vcaOf(vv) !== ((g.tags[T2.ca] as number | undefined) ?? 0) ? { ca: vcaOf(vv) } : {}) };
          if (!env.query('ordnance.illegal', { shot, mode: 'subsequentFirst', side: d.owner, moving: [o.vehicle] }, null)) return { type: 'defFire.ordnance', shot };
        }
        return reactionFireIllegal(env, u, d.owner) ? null : { type: 'reactionFire', unit: u };
      },
    });

    // ------------------------------------------------------------- No Fire and the CC counter: Player Turn records
    r.contribute({
      id: 'asl.noFire',
      query: 'ordnance.illegal',
      ref: 'ASLRB C5.64',
      apply: (v, { shot }, env) => v ?? (env.state.pieces[shot.weapon]?.tags[NO_FIRE] === true ? NO_FIRE_REASON : null),
    });
    // The same for the Gun whatever its target, so its fire entries are greyed with it rather than refused at the target.
    r.contribute({
      id: 'asl.noFire.weapon',
      query: 'ordnance.weaponIllegal',
      ref: 'ASLRB C5.64',
      apply: (v, { weapon }, env) => v ?? (env.state.pieces[weapon]?.tags[NO_FIRE] === true ? NO_FIRE_REASON : null),
    });
    // Nor on the IFT (its IFE): "it may not fire again during that Player Turn".
    r.contribute({
      id: 'asl.noFire.ift',
      query: 'fire.illegal',
      ref: 'ASLRB C5.64',
      apply: (v, { decl }, env) => v ?? (decl.sw.some((id) => env.state.pieces[id]?.tags[NO_FIRE] === true) ? NO_FIRE_REASON : null),
    });
    r.on<{ phase: string }>({
      id: 'asl.rf.cleanup',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase === 'MPh') {
          if (ctx.state.ext[REACTION_EXT]) ctx.emit(REACTION_EXT, { window: null });
          if (ctx.state.ext[RF_DONE_EXT]) ctx.emit(RF_DONE_EXT, { rf: null });
          if (ctx.state.ext[VOID_EVENT]) ctx.emit(VOID_EVENT, { weapon: ctx.state.ext[VOID_EVENT] as PieceId, voided: false });
        }
        if (ev.payload.phase !== 'CCPh') return;
        for (const p of Object.values(ctx.state.pieces).sort(byId)) {
          if (p.tags[CC_RF] !== undefined || p.tags[NO_FIRE] !== undefined) setTags(ctx, p.id, { [CC_RF]: null, [NO_FIRE]: null });
        }
      },
    });
  },
};

/** Whether a Gun has fired this Player Turn (a fire counter, Intensive Fire, No Fire). */
export const gunFiredThisTurn = (g: Piece): boolean => gunFireMarked(g) || g.tags[T2.firedNonSmoke] === true;

/**
 * An ordnance shot whose Original To Hit DR is first the firer's NMC (C5.64, D7.221): rolled here, the NMC taken, then the
 * shot fired on that DR; pinned or broken by it, the To Hit attempt is voided but for a malfunction or Low Ammo.
 */
export function shotWithNmc(ctx: Ctx, shot: OrdnanceShot, mode: FireMode, label: string, opts: OrdnanceFireOpts = {}, rule = 'D7.221'): { voided: boolean } {
  const crew = holderOf(ctx, shot.weapon);
  const roll = ctx.roll(label);
  let voided = false;
  if (crew && crew.id !== shot.weapon) {
    // "If the manning Infantry is pinned or broken as a result of that NMC" (C5.64): a crew pinned before it is not.
    const outcome = fpfCheck(ctx, crew.id, roll.total, 0, true, rule);
    const after = ctx.state.pieces[crew.id];
    voided = outcome !== 'passed' || !after || after.loc.kind !== 'hex';
  }
  const g = ctx.state.pieces[shot.weapon];
  const manned = !!g && g.loc.kind === 'held';
  if (voided) ctx.emit(VOID_EVENT, { weapon: shot.weapon, voided: true });
  if (manned) ctx.proc<OrdnanceFireFn>(OP.fire)(ctx, shot, mode, { ...opts, roll });
  else if (g && roll.total >= (gun(ctx, g)?.b ?? 12)) setTags(ctx, g.id, { [T.malf]: true });
  if (voided) ctx.emit(VOID_EVENT, { weapon: shot.weapon, voided: false });
  return { voided };
}

/** A mandatory FPF ordnance Reaction shot (D7.221, D7.23): the NMC on its Original To Hit DR first. */
function fpfReactionShot(ctx: Ctx, a: OrdnanceAction) {
  const ms = moveState(ctx)!;
  const counted = weaponShotIds(ctx, a.shot.weapon);
  shotWithNmc(ctx, a.shot, gunFirstFireMode(ctx, a.shot), `Reaction Fire To Hit ${a.shot.weapon}`, { moving: firstFireTargets(ctx, ms), movingInfo: movingInfo(ctx, ms) });
  finishDefensiveFire(ctx, counted);
}
