import { cubeDistance, type Action, type Ctx, type HexId, type PieceId, type QueryEnv, type RuleModule, type SideId } from '@asl/engine';
import { statics } from '../common/pieces';
import { hexOfLoc, locOf, type LocId } from '../common/location';
import { PHASE_DECISION } from '../common/turn';
import { impulseEnd, impulseNextWindow, impulseReAsk, impulseSwitchWindow, impulseWindowAsked, impulseWindowsPending, type ImpulseDriver, type ImpulseState } from '../common/impulse';
import { FIRST_FIRE, MOVE_BEFORE_FIRST_FIRE, MOVE_BEFORE_RESUME, doubleTiming, moveInternals, rofChoices, type MoveHoldFn, type MoveState, type VehicleMoveState } from '../sk1/movement';
import { moveLoc, moveState } from '../sk1/moveState';
import { hiddenGunsAt, hiddenUnitsAt, revealHex } from '../sk2/hip';
import { T, pieceOf, setTags } from '../sk1/status';
import { hiddenFrom, redactUnseenMembers } from '../sk1/known';
import { mayEnterLater } from '../sk1/advance';
import { T3, isImmobile, isWreck, moverDef } from '../sk3/status';
import { CHECK_HELD_EVENT, openVehicleMove, vehicleTurnCost, type CheckHeldEvent } from '../sk3/vehicleMove';
import { AA_POSTPONE_VEHICLES, armoredAssaultCandidates, armoredAssaultIllegal, armoredAssaultRecord, type AaPostponeVehiclesFn } from './armoredAssault';
import { ARMORED_ASSAULT_EVENT } from './armoredAssault';
import { heldMineEntry, heldVehicleMineEntry } from './mines';
import { CZ_ENTRY_HELD, impulseForceOutCheck, vehicleEntersCz, type CzEntryHeldFn } from './concealment';
import { fortRevealSweep } from './fortifications';
import { buildingEntered, buildingEntryEffect } from './buildingEntry';
import { trackedClearsWire, wireClearedByTracked } from './wire';
import { fireLaneAttackAt } from './fireLanes';
import { PLATOON_EVENT, PLATOON_MOVE_EXT, convoyLine, convoySegments, leavePlatoon, platoonCandidates, platoonOf, platoonReqs, radiolessAfv, platoonsExt, settleConvoy, splitConvoyFor, type PlatoonRecord, type PlatoonStatus } from './platoons';
import { convoyLeaveReason } from './convoy';

/*
 * Platoon Movement by Impulses (ASLRB D14.2, D14.21, D14.3–D14.32, D14.33; A8.1 EXC; D2.17).
 *
 * `platoon.move { platoon, members?, aa? }` starts the platoon's MPh: each member's own vehicle move state is opened and kept
 * here (`vms`), so every member keeps its start/stop state, its trail, its turret and BFF counts across the Impulses. Each
 * Impulse the ATTACKER picks a member (`platoon.act`): its move state is put on the movement machinery and its ordinary
 * vehicle actions apply to it (start, stop, Delay, a step, a VCA change, a smoke dispenser), "a maximum of one MF/MP
 * expenditure" each (D14.31): once it has spent MP it is taken off again. Actions that cost no MP (turret turn, CE/BU)
 * are free between expenditures (D14.31). "An Impulse ends when every participating unit has completed its single MF/MP
 * expenditure, or the player declares the Impulse to be over" (`platoon.impulseEnd`); its cost is the most MP any member
 * spent, charged to all (D14.31: "even allows a Non-Stopped vehicle to spend MP doing nothing"). A member that did not
 * enter a new hex is no Moving Target for it (the D14.21 EX: "C is considered to have expended one MP in this Impulse,
 * but is not a Moving Target"). "No unit may expend MF/MP unless all units participating in that Impulse have enough
 * remaining MF/MP" (D14.31): an expenditure above what any member has left is refused.
 *
 * D14.21: no ESB, no Minimum Move; Delay also while Non-Stopped (D2.17 "or using platoon movement"). "At the end of each
 * Impulse (but not during the Impulse)" every member is adjacent to/in the hex of another it sees (LOS ignoring SMOKE)
 * and all share their Stopped/Non-Stopped status and direction: an expenditure is refused when, after it, the members
 * still to act this Impulse (one expenditure each, or none) could no longer meet that by the Impulse's end, and "End
 * Impulse" while it is unmet.
 *
 * D14.21, D14.32: a member's Bog Check and start Mechanical Reliability DR wait for the Impulse's end (`vehicle.checksHeld`):
 * one DR per kind for the platoon, each member's own DRM, Random Selection (A.9) among those it would bog/immobilize; a
 * Stall stops every member with one Delay DR as the Impulse's cost. Then, as in the D14.22 EX 2, the DEFENDER's Defensive
 * First Fire (with Motion attempts and smoke dispensers, D14.32) at each member in turn, every member "moving" (A8.1 EXC);
 * a DEFENDER unit's attacks in one Impulse count against all members together (the D14.22 EX 2: "could not fire again ...
 * since they expended their 1 MP simultaneously"), as many as the Impulse's MP. Then the ATTACKER's Bounding First Fire:
 * a member may fire it only before any member's expenditure of the next Impulse (D14.32 "only ... at the end of each
 * Impulse"; before the first Impulse, C5.33).
 *
 * A member destroyed, Immobile (Bogged included) or out of its platoon is done; one member left goes on alone, "free from
 * platoon restrictions for the remainder of its current MPh" (D14.22). `platoon.end` ends the platoon's MPh: each member
 * not Stopped is in Motion.
 *
 * D14.333: the platoon may Armored Assault with one Infantry stack beneath one member (`aa`); the Infantry's MF are their
 * own (D14.33: "the MF and MP cost are calculated independently"), paid as the AFV enters each hex (D9.31). The Infantry
 * may declare Double Time or Assault Movement with it, as in any Armored Assault (`aa.doubleTime`, `aa.assault`; A4.5, A4.61).
 */

export const PLATOON_MOVE = PLATOON_MOVE_EXT;

/** A Bog Check or Mechanical Reliability DR a member's expenditure called for, held to the Impulse's end (D14.21). */
export type HeldCheck =
  | { kind: 'bog'; vehicle: PieceId; hex: HexId; drm: number; why: 'enter' | 'turn' | 'exit' | 'rubble' }
  | { kind: 'mr'; vehicle: PieceId }
  | { kind: 'stall'; vehicle: PieceId };

export interface PlatoonMoveState extends ImpulseState {
  platoon: string;
  /** Each member's vehicle move state, kept while another member acts. */
  vms: Record<PieceId, MoveState>;
  /** The member whose move state is on the movement machinery now, and what it had spent and where it stood then. */
  active?: PieceId;
  activeFrom?: { spent: number; hex: HexId | null; off: HexId | null };
  /** Members that entered a new hex this Impulse: the hex each came from. */
  entered: Record<PieceId, HexId | null>;
  /** The trail length of each member as the Impulse began. */
  trailAt: Record<PieceId, number>;
  pending?: HeldCheck[];
  /** The DEFENDER's attacks at the platoon this Impulse, all members together (D14.22 EX 2, D14.33). */
  firedAll?: Record<PieceId, number>;
  /** The last Impulse: the platoon's MPh ends after its windows. */
  final?: boolean;
  /** The Armored Assault Infantry's MF spent when the Impulse began (D14.33: their own Impulse). */
  aaStart?: Record<PieceId, number>;
  /** The "?"/hidden Location each member entered this Impulse, its A12.41 resolved at the Impulse's end (Q&A [K33] to A12.33). */
  czHeld?: Record<PieceId, LocId>;
  /**
   * The Human Wave these AFV move with (D14.332, `asl/humanWave.ts`): its Impulses are theirs. The Impulse ends when the HW
   * Units and the AFV have all acted, its cost the most any of them spent, charged to all (D14.31).
   */
  wave?: string;
  /** With a Human Wave: the Impulse is over, its windows under way (the HW's first). */
  waveEnded?: boolean;
  /**
   * The DEFENDER has passed at this Impulse's end (D14.32: the Impulse's movers are one stack, so one First Fire opportunity
   * at all of them): the windows still to come run only what is automatic there (a minefield, Residual FP).
   */
  dffPassed?: boolean;
  /**
   * Convoys split off this Convoy behind a Gap after an Impulse, each with its vehicles' move states: they finish their MPh
   * after this one's, in line order (ASLRB E11.21).
   */
  resume?: { platoon: string; vms: Record<PieceId, MoveState> }[];
  /** A vehicle that left this Convoy before an Impulse and is moving on its own first (ASLRB E11.25). */
  leaving?: PieceId;
}

/** Platoon Movement in its MPh (ASLRB D14.21, D14.3): its members (those left out stay behind), Infantry in Armored Assault with one (D14.333). */
/** `aa`: the Infantry Armored Assaulting with a member (D14.333), with Double Time or Assault Movement declared as for any Armored Assault (A4.5, A4.61, D9.31). */
export type PlatoonAa = { vehicle: PieceId; units: PieceId[]; doubleTime?: boolean; assault?: boolean };
export type PlatoonMoveAction = Action & { type: 'platoon.move'; platoon: string; members?: PieceId[]; aa?: PlatoonAa };
/** Declare the Impulse over (ASLRB D14.31). */
export type PlatoonImpulseEndAction = Action & { type: 'platoon.impulseEnd' };
/** Take up a member for its expenditure of the Impulse (ASLRB D14.31). */
export type PlatoonActAction = Action & { type: 'platoon.act'; vehicle: PieceId };
/** Declare the platoon's MPh over (every member's move ends, ASLRB D14.21, D14.31). */
export type PlatoonEndAction = Action & { type: 'platoon.end' };
/** The DEFENDER turns from the open Impulse-end window to `vehicle`'s (ASLRB D14.32). */
export type PlatoonWindowAction = Action & { type: 'platoon.window'; vehicle: PieceId };
/** The DEFENDER passes at the whole Impulse's end (ASLRB D14.32: one stack). */
export type PlatoonPassAction = Action & { type: 'platoon.pass' };
/** A Convoy vehicle leaves its moving Convoy before an Impulse and moves on its own at once (ASLRB E11.25). */
export type ConvoyLeaveAction = Action & { type: 'convoy.leave'; vehicle: PieceId };

export const platoonMoveState = (env: QueryEnv) => env.state.ext[PLATOON_MOVE] as PlatoonMoveState | undefined;
const setState = (ctx: Ctx, st: PlatoonMoveState | null) => ctx.emit('asl.platoon.moveState', { state: st });

/** Whether `vehicle` is moving with its platoon by Impulses now. */
export const platoonMoving = (env: QueryEnv, vehicle: PieceId): boolean => !!platoonMoveState(env)?.units.includes(vehicle);
/** Whether `vehicle` is the platoon member whose expenditure is being made (its checks are held, D14.21). */
const activeMember = (env: QueryEnv, vehicle: PieceId): boolean => platoonMoveState(env)?.active === vehicle;

const vmsOf = (st: PlatoonMoveState, id: PieceId) => st.vms[id] as MoveState & { vehicle: VehicleMoveState };
const left = (st: PlatoonMoveState, id: PieceId) => (st.vms[id]?.allowance[id] ?? 0) - (st.vms[id]?.spent[id] ?? 0);
/** MP the member has spent in this Impulse. */
const spentThisImpulse = (st: PlatoonMoveState, id: PieceId) => (st.vms[id]?.spent[id] ?? 0) - (st.startSpent[id] ?? 0);
/** The Impulse's MP so far: the most any member spent (D14.31). */
const impulseMp = (st: PlatoonMoveState) => Math.max(0, ...st.units.map((u) => spentThisImpulse(st, u)));

/** The live move state of a member: on the machinery when it is the active one. */
function liveVms(env: QueryEnv, st: PlatoonMoveState, id: PieceId): MoveState & { vehicle: VehicleMoveState } {
  const ms = moveState(env);
  if (st.active === id && ms?.units[0] === id) return ms as MoveState & { vehicle: VehicleMoveState };
  return vmsOf(st, id);
}

// ---------------------------------------------------------------- the D14.21 requirements

/** A member's movement status for D14.21: Stopped or not, and Reverse. */
interface Status {
  stopped: boolean;
  reverse: boolean;
}
const statusOf = (ms: MoveState): Status => ({ stopped: !!ms.vehicle?.stopped, reverse: !!ms.vehicle?.reverse });
const sameStatus = (a: Status, b: Status) => a.stopped === b.stopped && (a.stopped || a.reverse === b.reverse);
const asPlatoonStatus = (s: Status): PlatoonStatus => (s.stopped ? 'stopped' : s.reverse ? 'reverse' : 'forward');
/** `platoonReqs` with every member's place and status as given. */
const reqsAt = (env: QueryEnv, members: PieceId[], at: Record<PieceId, Option>): string | null => {
  const where: Record<PieceId, HexId> = {};
  for (const m of members) if (at[m]!.at) where[m] = at[m]!.at!;
  return platoonReqs(env, members, { at: where, status: Object.fromEntries(members.map((m) => [m, asPlatoonStatus(at[m]!.status)])) });
};

/** Where a member stands for D14.21: its map hex, or its offboard hex (D14.212). */
const placeOf = (ms: MoveState): HexId | null => ms.hex ?? ms.off ?? null;

interface Option {
  at: HexId | null;
  status: Status;
}

/**
 * The outcomes a member still to act may reach with its one expenditure of this Impulse (or none): stay, Stop or start, or
 * step into a hex of its VCA it could pay for. Enough to tell whether the platoon could still meet D14.21 by the Impulse's
 * end (it never needs the exact cost of a turn or a Delay, which change neither place nor status).
 */
function optionsOf(env: QueryEnv, st: PlatoonMoveState, id: PieceId, budget: number): Option[] {
  const ms = liveVms(env, st, id);
  const here: Option = { at: placeOf(ms), status: statusOf(ms) };
  const out: Option[] = [here];
  const mp = left(st, id);
  if (mp >= 1 && budget >= 1) out.push({ at: here.at, status: { stopped: !here.status.stopped, reverse: here.status.reverse } });
  if (!here.status.stopped && (ms.hex || ms.off)) {
    const map = statics(env).map;
    // A step to an adjacent hex; from offboard, into the playing area by one of its group's entry hexes or along the edge
    // (D14.212: a platoon may have partly entered).
    const hexes = ms.hex ? map.neighbors(ms.hex) : moveInternals.offboardTargets(env, ms);
    for (const to of hexes) {
      if (env.query('vehicle.stepIllegal', { ms, to, ignoreMp: true }, null)) continue;
      const cost = env.query('move.stepCost', { ms, to }, 1);
      if (cost <= Math.min(mp, budget)) out.push({ at: to, status: here.status });
    }
    // Vehicular Bypass (D2.3; the D14.21 EX's tank C "can expend two MP ... to Bypass to vertex BB5-BB4-AA5").
    if (ms.hex)
      for (const b of env.query('move.bypassSteps', { ms }, [])) {
        const to = hexOfLoc(b.to);
        if (out.some((o) => o.at === to) || env.query('move.bypassIllegal', { ms, to: b.to, bypass: b.bypass }, 'No Bypass')) continue;
        if (env.query('move.stepCost', { ms, to: b.to, bypass: b.bypass }, 1) <= Math.min(mp, budget)) out.push({ at: to, status: here.status });
      }
  }
  return out;
}

/** Whether the members at these places and statuses meet D14.21 (status, then adjacency with LOS ignoring SMOKE). */
function meets(env: QueryEnv, members: PieceId[], at: Record<PieceId, Option>): boolean {
  const first = at[members[0]!]!;
  if (!members.every((m) => sameStatus(at[m]!.status, first.status))) return false;
  return !reqsAt(env, members, at);
}

/**
 * Whether a member left the platoon during this Impulse (Immobile or destroyed: "no longer considered part of the platoon",
 * D14.22; it is pruned at the Impulse's end). The two left need not meet D14.21 at the end of this Impulse, whose
 * expenditures were chosen for a three-AFV platoon: the D14.22 gap rule has them close up "at the end of the first impulse
 * in which one or both of them enter a new hex", and cease Platoon Movement if they have not by the end of their MPh.
 */
function memberLostThisImpulse(env: QueryEnv, st: PlatoonMoveState): boolean {
  return st.units.some((u) => {
    const p = env.state.pieces[u];
    return !p || p.loc.kind === 'eliminated' || isImmobile(p);
  });
}

/** Why the platoon's members do not meet D14.21 now, or null. */
export function platoonReqsUnmet(env: QueryEnv, st: PlatoonMoveState): string | null {
  if (memberLostThisImpulse(env, st)) return null;
  const members = st.units;
  if (members.length < 2) return null;
  const at = Object.fromEntries(members.map((m) => { const ms = liveVms(env, st, m); return [m, { at: placeOf(ms), status: statusOf(ms) }]; })) as Record<PieceId, Option>;
  return reqsAt(env, members, at);
}

/**
 * Why the active member's expenditure, leaving it at `outcome`, is refused for D14.21 (Q4 reading of "at the end of each
 * Impulse (but not during the Impulse)"): no choice of the members still to act (one expenditure each, or none) would let
 * the platoon meet the requirements by the Impulse's end.
 */
function reqsRefusal(env: QueryEnv, st: PlatoonMoveState, actor: PieceId, outcome: Option, cost: number): string | null {
  if (platoonRecord(env, st.platoon)?.convoy) return convoyLineRefusal(env, st, actor, outcome);
  const members = st.units.filter((u) => env.state.pieces[u] && !isImmobile(env.state.pieces[u]!));
  if (members.length < 2 || memberLostThisImpulse(env, st) || !reqsApply(env, st, actor, outcome)) return null;
  // Another member's expenditure may raise the Impulse's cost, as far as every member has the MP for it (D14.31).
  const budget = Math.min(...members.map((m) => left(st, m) + spentThisImpulse(st, m)));
  const fixed: Record<PieceId, Option> = { [actor]: outcome };
  const open: PieceId[] = [];
  for (const m of members) {
    if (m === actor) continue;
    if (st.moved.includes(m)) {
      const ms = liveVms(env, st, m);
      fixed[m] = { at: placeOf(ms), status: statusOf(ms) };
    } else open.push(m);
  }
  const choices = open.map((m) => optionsOf(env, st, m, budget));
  const pick = (i: number, at: Record<PieceId, Option>): boolean => {
    if (i === open.length) return meets(env, members, at);
    return choices[i]!.some((o) => pick(i + 1, { ...at, [open[i]!]: o }));
  };
  if (pick(0, fixed)) return null;
  if (!members.every((m) => m === actor || (fixed[m] ? sameStatus(fixed[m]!.status, outcome.status) : choices[open.indexOf(m)]!.some((o) => sameStatus(o.status, outcome.status)))))
    return 'A platoon shares its Stopped/Non-Stopped status at the end of each Impulse: the others could not match it this Impulse (ASLRB D14.21)';
  return 'At the end of this Impulse each member must be adjacent to or in the hex of another it sees: the others could not close up (ASLRB D14.21)';
}

/**
 * A Convoy keeps its line (ASLRB E11.1): an expenditure leaving the vehicle more than one hex from the vehicle ahead of it or
 * behind it in the line is refused (a vehicle that has acted this Impulse must be in the hex or adjacent; one still to act
 * may close up by a hex), unless the vehicle may leave its Convoy (E11.251): then the step makes a Gap and it leads a new
 * "rear" Convoy (E11.254). A Gap left anyway at the Impulse's end (a vehicle that could not close up) splits the Convoy.
 */
function convoyLineRefusal(env: QueryEnv, st: PlatoonMoveState, actor: PieceId, outcome: Option): string | null {
  const rec = platoonRecord(env, st.platoon);
  if (!rec || !outcome.at) return null;
  const line = convoyLine(rec).filter((m) => st.units.includes(m));
  const i = line.indexOf(actor);
  if (i < 0) return null;
  const map = statics(env).map;
  const cube = (h: HexId | null) => (h ? (map.hex(h) ?? map.offboardHex(h))?.cube : undefined);
  const to = cube(outcome.at);
  for (const j of [line[i - 1], line[i + 1]]) {
    if (!j) continue;
    const at = cube(placeOf(liveVms(env, st, j)));
    if (!to || !at) continue;
    const near = st.moved.includes(j) ? 1 : 2;
    if (cubeDistance(to, at) > near && convoyLeaveReason(env, actor)) return `A Convoy keeps a continuous line (ASLRB E11.1): ${j} would be cut off`;
  }
  return null;
}

/** Whether D14.21 binds this Impulse: always, but after a member was lost only once one enters a new hex (D14.22). */
function reqsApply(env: QueryEnv, st: PlatoonMoveState, actor: PieceId, outcome: Option): boolean {
  const rec = platoonOf(env, actor);
  if (!rec?.gap) return true;
  const ms = liveVms(env, st, actor);
  return outcome.at !== placeOf(ms) || Object.values(st.entered).length > 0;
}

/** Why the active member may not make an expenditure of `cost` MP ending at `outcome`, for the platoon's rules, or null. */
function expenditureRefusal(env: QueryEnv, actor: PieceId, cost: number, outcome: (ms: MoveState) => Option): string | null {
  const st = platoonMoveState(env);
  if (!st || st.active !== actor) return null;
  const ms = moveState(env);
  if (!ms || ms.units[0] !== actor) return null;
  if (spentThisImpulse({ ...st, vms: { ...st.vms, [actor]: ms } }, actor) > 0) return 'One MP expenditure per member each Impulse (ASLRB D14.31)';
  // D14.31: every member must have the Impulse's MP left.
  const need = Math.max(impulseMp(st), cost);
  const short = st.units.filter((u) => u !== actor && left(st, u) + spentThisImpulse(st, u) < need - 1e-9).sort()[0];
  if (short) return `${short} has only ${left(st, short) + spentThisImpulse(st, short)} MP left for this Impulse: every member must have the MP an expenditure costs (ASLRB D14.31)`;
  return reqsRefusal(env, st, actor, outcome(ms), cost);
}

// ---------------------------------------------------------------- the Impulses

/** Where a member stands for its window: one window per member. */
const DRIVER: ImpulseDriver<PlatoonMoveState> = {
  // D14.32: the members are one stack: a DEFENDER unit's attacks count against all of them (the D14.22 EX 2).
  oneStack: true,
  get: (env) => platoonMoveState(env),
  set: (ctx, st) => setState(ctx, st),
  where: (_env, unit) => unit,
  windowState: (env, unit) => windowState(env, unit),
  // The Impulse's entries are attacked now: a minefield's entry attack, then the Residual FP of the member's Location
  // (A8.2 with D14.32; Q&A [K33] to A12.33, D14.3 & E1.16), then the DEFENDER's First Fire.
  openWindow(ctx) {
    const st = platoonMoveState(ctx)!;
    const ms = moveState(ctx)!;
    const id = ms.units[0]!;
    // A window the DEFENDER left for another member's (`platoon.window`) has had its entry's effects: not again.
    const from = st.dffFired?.[id] ? undefined : st.entered[id];
    // A12.41 for the "?"/hidden Location it entered, then the minefield's entry attack (Q&A [K33] to A12.33, D14.3 & E1.16).
    const cz = st.czHeld?.[id];
    if (cz) {
      const { [id]: _done, ...rest } = st.czHeld!;
      setState(ctx, { ...st, czHeld: rest });
      if (ms.hex && hexOfLoc(cz) === ms.hex) vehicleEntersCz(ctx, ms, cz);
    }
    if (!moveState(ctx)) {
      moveInternals.reAskMover(ctx);
      return;
    }
    // What hid in the Location it entered is found now (A12.15; Q&A [K33] to A12.33, D14.3 & E1.16); with full concealment a
    // vehicle's entry is A12.41's instead (above).
    if (from && ms.hex && ctx.query('hip.vehicleEntryReveals', {}, true)) {
      const loc = moveLoc(ms)!;
      const hidden = [...hiddenGunsAt(ctx, ms.hex, ctx.state.attacker), ...hiddenUnitsAt(ctx, ms.hex, ctx.state.attacker)].filter((p) => locOf(ctx.state, p) === loc);
      if (hidden.length) revealHex(ctx, ms.hex, ctx.state.attacker, 'entered', loc);
    }
    if (from && ms.hex) {
      if (ms.vehicle) heldVehicleMineEntry(ctx, ms);
      else heldMineEntry(ctx, ms.hex, [{ unit: id, from }]);
    }
    if (!moveState(ctx)) {
      moveInternals.reAskMover(ctx);
      return;
    }
    moveInternals.afterMfExpenditure(ctx);
  },
  impulseEnded: (ctx, st, mp) => ctx.emit(PLATOON_EVENT.impulse, { platoon: st.platoon, impulse: st.impulse, mp, members: [...st.units], entered: Object.keys(st.entered).sort() }),
  next: (ctx) => (platoonMoveState(ctx)?.wave ? ctx.proc<WaveAfvNextFn>(WAVE_AFV_NEXT)(ctx) : platoonMoveState(ctx)?.final ? endPlatoon(ctx, 'declared over') : startImpulse(ctx)),
};

/** The halted stack a member's Impulse-end window shows the DEFENDER: the member, charged the Impulse's MP (D14.31). */
function windowState(env: QueryEnv, unit: PieceId): MoveState | null {
  const st = platoonMoveState(env);
  const p = env.state.pieces[unit];
  if (!st || !p || p.loc.kind !== 'hex' || isWreck(p)) return null;
  const ms = vmsOf(st, unit);
  if (!ms.hex) return null;
  const mp = Math.max(1, impulseMp(st));
  return {
    ...ms,
    trail: [...(ms.trail ?? []).slice(0, st.trailAt[unit] ?? 0), { hex: ms.hex, mp }],
    mfHere: mp,
    firedHere: { ...st.firedAll },
    firedNow: undefined,
    halted: true,
    ending: true,
    stack: `pl${st.platoon}.${st.impulse}.${unit}`,
  };
}

/** Take the active member off the machinery, its move state kept. */
function stashActive(ctx: Ctx) {
  const st = platoonMoveState(ctx);
  if (!st?.active) return;
  const ms = moveState(ctx);
  const id = st.active;
  const { active: _a, activeFrom: _f, ...rest } = st;
  void _a;
  void _f;
  const vms = ms && ms.units[0] === id ? { ...st.vms, [id]: stripTransient(ms) } : st.vms;
  setState(ctx, { ...rest, vms, spent: { ...st.spent, [id]: vms[id]?.spent[id] ?? st.spent[id] ?? 0 }, stepping: false });
  if (ms) ctx.emit('sk1.move.state', { state: null });
}

/** What a member's move state keeps between Impulses: not the machinery's end-of-move marks. */
function stripTransient(ms: MoveState): MoveState {
  const { halted: _h, ending: _e, ...rest } = ms;
  void _e;
  return _h ? { ...rest, halted: true } : rest;
}

/** Put `id`'s move state on the machinery; its expenditure's checks and First Fire wait for the Impulse's end. */
function activate(ctx: Ctx, id: PieceId) {
  stashActive(ctx);
  const st = platoonMoveState(ctx)!;
  const ms = vmsOf(st, id);
  setState(ctx, { ...st, active: id, activeFrom: { spent: ms.spent[id] ?? 0, hex: ms.hex, off: ms.off ?? null }, stepping: true });
  ctx.emit('sk1.move.state', { state: ms });
}

/** The active member has made its expenditure (or its move has come to a halt): it is done for this Impulse. */
function memberDone(ctx: Ctx) {
  const st = platoonMoveState(ctx)!;
  const id = st.active!;
  const from = st.activeFrom!;
  const ms = moveState(ctx);
  const entered = ms && ms.units[0] === id && placeOf(ms) !== (from.hex ?? from.off) ? { ...st.entered, [id]: from.hex ?? from.off } : st.entered;
  setState(ctx, { ...st, entered, moved: [...new Set([...st.moved, id])] });
  stashActive(ctx);
  afterMemberAction(ctx);
}

/** After a member's expenditure: the next member, or the Impulse is over. */
function afterMemberAction(ctx: Ctx) {
  const st = platoonMoveState(ctx);
  if (!st) return;
  const pending = st.units.filter((u) => !st.moved.includes(u) && canAct(ctx, st, u));
  if (pending.length) {
    impulseReAsk(ctx);
    return;
  }
  // With a Human Wave (D14.332) the Impulse ends once its HW Units have acted too.
  if (st.wave) {
    ctx.proc<WaveAfvDoneFn>(WAVE_AFV_DONE)(ctx);
    return;
  }
  endImpulse(ctx);
}

/** Procedure: the AFV moving with a Human Wave have all acted this Impulse (D14.332); the HW ends the Impulse when its own have. */
export const WAVE_AFV_DONE = 'asl.platoonMove.waveDone';
export type WaveAfvDoneFn = (ctx: Ctx) => void;
/** Procedure: the windows of the AFV moving with a Human Wave are over; the HW opens the next Impulse (D14.332). */
export const WAVE_AFV_NEXT = 'asl.platoonMove.waveNext';
export type WaveAfvNextFn = (ctx: Ctx) => void;

/** The AFV moving with Human Wave `wave`, or null. */
export function waveAfvState(env: QueryEnv, wave: string): PlatoonMoveState | null {
  const st = platoonMoveState(env);
  return st?.wave === wave ? st : null;
}

/** Whether an AFV moving with Human Wave `wave` could still make its expenditure this Impulse. */
export function waveAfvPending(env: QueryEnv, wave: string): boolean {
  const st = waveAfvState(env, wave);
  return !!st && !st.dff && st.units.some((u) => !st.moved.includes(u) && canAct(env, st, u));
}

/**
 * The AFV `vehicles` start moving with a Human Wave (D14.332): their move states opened, their first Impulse open with the
 * HW's (no decision asked: the HW asks).
 */
export function startWaveAfv(ctx: Ctx, side: SideId, platoon: string, vehicles: PieceId[], wave: string) {
  const members = [...vehicles].sort();
  const vms: Record<PieceId, MoveState> = {};
  for (const m of members) {
    const p = pieceOf(ctx, m);
    vms[m] = { ...openVehicleMove(ctx, p, moverDef(ctx, p)!, {}), stack: `pl${platoon}.${ctx.state.turn}.${m}` };
  }
  ctx.emit('asl.platoon.moveStarted', { platoon, members, left: [] });
  setState(ctx, {
    side,
    platoon,
    units: members,
    allowance: Object.fromEntries(members.map((m) => [m, vms[m]!.allowance[m] ?? 0])),
    spent: Object.fromEntries(members.map((m) => [m, vms[m]!.spent[m] ?? 0])),
    left: {},
    impulse: 1,
    moved: [],
    startSpent: Object.fromEntries(members.map((m) => [m, vms[m]!.spent[m] ?? 0])),
    vms,
    entered: {},
    trailAt: Object.fromEntries(members.map((m) => [m, vms[m]!.trail?.length ?? 0])),
    wave,
  });
  ctx.emit('asl.platoon.impulseStart', { platoon, impulse: 1, members });
}

/** Take the AFV moving with a Human Wave off the machinery before a HW Unit acts (its move state kept). */
export function waveAfvYield(ctx: Ctx) {
  stashActive(ctx);
}

/**
 * The Impulse's end for the AFV moving with a Human Wave (D14.31, D14.332): every one charged the Impulse's cost, `floor` (the
 * HW Units' most MF) or the AFV's most MP, whichever is more; the held Bog/MR DR; returns the AFV's own most MP.
 */
export function waveAfvEndImpulse(ctx: Ctx, floor: number): number {
  stashActive(ctx);
  const st = platoonMoveState(ctx);
  if (!st?.wave) return 0;
  const own = impulseMp(st);
  chargeImpulse(ctx, Math.max(own, floor));
  setState(ctx, { ...platoonMoveState(ctx)!, waveEnded: true });
  resolveHeld(ctx);
  return own;
}

/** After the Human Wave's windows: the AFV's own Impulse-end windows (D14.32); false when there are none to open. */
export function waveAfvWindows(ctx: Ctx, floor: number, fired?: Record<PieceId, number>): boolean {
  const st = platoonMoveState(ctx);
  if (!st?.wave) return false;
  const places = st.units.filter((u) => { const p = ctx.state.pieces[u]; return !!p && p.loc.kind === 'hex' && !isWreck(p); }).sort();
  if (!places.length) return false;
  const all = { ...st.firedAll };
  for (const [id, n] of Object.entries(fired ?? {})) all[id as PieceId] = Math.max(all[id as PieceId] ?? 0, n);
  setState(ctx, { ...st, firedAll: all, dffPassed: undefined });
  impulseEnd(ctx, DRIVER, places, floor);
  return true;
}

/** The Human Wave's next Impulse: the AFV's too (prune; none left, their move is over). */
export function waveAfvNextImpulse(ctx: Ctx) {
  const st = platoonMoveState(ctx);
  if (!st?.wave) return;
  startImpulse(ctx, { quiet: true });
}

/**
 * The Human Wave is over (A25.234): the AFV that moved with it go on as they would have without it, a lone one alone (no
 * Impulses), two or more by Platoon Movement (D14.22).
 */
export function waveAfvRelease(ctx: Ctx) {
  stashActive(ctx);
  const st = platoonMoveState(ctx);
  if (!st?.wave) return;
  const { wave: _w, ...rest } = st;
  void _w;
  setState(ctx, { ...rest, dff: undefined, dffFired: undefined, dffPassed: undefined, firedAll: undefined });
  if (st.dff) return;
  if (st.moved.length && st.units.some((u) => !st.moved.includes(u) && canAct(ctx, st, u))) return;
  if (st.moved.length) endImpulse(ctx);
  else startImpulse(ctx, { again: true });
}

/** Whether a member could still make an expenditure this Impulse. */
/** Whether member `id` has left the playing area (an exit, E11.8 / D14.22 EX): it moves no more. */
const hasExited = (p: { loc: { kind: string; edge?: string } } | undefined): boolean => p?.loc.kind === 'offboard' && p.loc.edge === 'exited';

function canAct(env: QueryEnv, st: PlatoonMoveState, id: PieceId): boolean {
  const p = env.state.pieces[id];
  if (!p || p.loc.kind === 'eliminated' || isWreck(p) || hasExited(p)) return false;
  const ms = vmsOf(st, id);
  return !ms.halted && left(st, id) > 0;
}

/** `mp`, the Impulse's cost, charged to every member (D14.31). */
function chargeImpulse(ctx: Ctx, mp: number) {
  const st = platoonMoveState(ctx)!;
  const vms = { ...st.vms };
  for (const u of st.units) {
    const ms = vmsOf(st, u);
    const extra = mp - spentThisImpulse(st, u);
    if (extra <= 0 || !ms) continue;
    // "All the units are considered to have spent this number of MF/MP during that Impulse" (D14.31): another MP spent
    // toward its next turret change and Bounding First Fire shot (D3.12, D3.3).
    vms[u] = { ...ms, spent: { ...ms.spent, [u]: (ms.spent[u] ?? 0) + extra }, vehicle: { ...ms.vehicle, sinceTurret: ms.vehicle.sinceTurret + extra, sinceBff: (ms.vehicle.sinceBff ?? 0) + extra } };
  }
  setState(ctx, { ...st, vms, spent: Object.fromEntries(st.units.map((u) => [u, vms[u]?.spent[u] ?? 0])) });
}

/** The Impulse's end: its cost charged to every member, the held DR, then the DEFENDER's windows (D14.31, D14.32). */
function endImpulse(ctx: Ctx) {
  stashActive(ctx);
  chargeImpulse(ctx, impulseMp(platoonMoveState(ctx)!));
  resolveHeld(ctx);
  // What the Impulse's entries and LOS reveal, "at the end of the impulse" (Q&A [K33] to A12.33, D14.3 & E1.16): HIP
  // Fortifications, then hidden units forced out.
  fortRevealSweep(ctx);
  impulseForceOutCheck(ctx);
  const st = platoonMoveState(ctx)!;
  const places = st.units.filter((u) => { const p = ctx.state.pieces[u]; return !!p && p.loc.kind === 'hex' && !isWreck(p); }).sort();
  if (st.dffPassed) setState(ctx, { ...st, dffPassed: undefined });
  impulseEnd(ctx, DRIVER, places);
}

/**
 * The members whose Impulse-end First Fire window is still to come while one is open (D14.32: one stack, so the DEFENDER
 * picks which member to fire at, in any order).
 */
export function platoonWindowsPending(env: QueryEnv): PieceId[] {
  return impulseWindowsPending(env, DRIVER, (ms) => ms.units[0]);
}

/** Why the DEFENDER may not turn to `vehicle`'s Impulse-end window now (D14.32), or null. */
export function platoonWindowIllegal(env: QueryEnv, vehicle: PieceId): string | null {
  const st = platoonMoveState(env);
  if (!st?.dff) return 'No platoon Impulse is over';
  const ms = moveState(env);
  if (ms?.units[0] === vehicle) return 'That AFV is the one being fired at';
  if (st.dffPassed) return 'You passed at this Impulse';
  if (!platoonWindowsPending(env).includes(vehicle)) return 'That AFV is not still to be fired at this Impulse';
  return null;
}

/** Why the DEFENDER may not pass at the whole Impulse now (D14.32), or null. */
export function platoonPassIllegal(env: QueryEnv, side: SideId): string | null {
  const st = platoonMoveState(env);
  if (!st?.dff || !moveState(env)) return 'No platoon Impulse is over';
  return env.query('move.defPassRefusal', { side }, null);
}

/** Random Selection (A.9): a dr each, the highest affected, all of a tie. */
function randomSelection(ctx: Ctx, ids: PieceId[], why: string): PieceId[] {
  if (ids.length <= 1) return ids;
  const rolls = ids.map((id) => ({ id, dr: ctx.roll(`Random Selection (${why}): ${id}`, 1).total }));
  const top = Math.max(...rolls.map((r) => r.dr));
  return rolls.filter((r) => r.dr === top).map((r) => r.id);
}

/**
 * The Bog Check, Mechanical Reliability and Stall DR the Impulse's expenditures called for, one DR per kind for the platoon
 * (D14.21), "at the end of the Impulse, before any attacks".
 */
function resolveHeld(ctx: Ctx) {
  const st = platoonMoveState(ctx)!;
  const held = st.pending ?? [];
  if (!held.length) return;
  setState(ctx, { ...st, pending: undefined });
  const bogs = held.filter((h): h is Extract<HeldCheck, { kind: 'bog' }> => h.kind === 'bog');
  if (bogs.length) {
    const roll = ctx.roll(`Platoon Bog Check (${[...new Set(bogs.map((b) => b.vehicle))].join(', ')})`);
    const would = [...new Set(bogs.filter((b) => roll.total + b.drm >= 12).map((b) => b.vehicle))].sort();
    const hit = randomSelection(ctx, would, 'Bog');
    ctx.emit(PLATOON_EVENT.check, { kind: 'bog', dr: roll.dice as [number, number], members: bogs.map((b) => ({ vehicle: b.vehicle, drm: b.drm, final: roll.total + b.drm })), hit });
    for (const v of hit) {
      const b = bogs.find((x) => x.vehicle === v)!;
      ctx.emit('sk3.vehicle.bog', { vehicle: v, hex: b.hex, dr: roll.dice as [number, number], drm: b.drm, explain: [], bogged: true, why: b.why, held: true });
      setTags(ctx, v, { [T3.bog]: 'bogged', [T3.motion]: null });
      haltMember(ctx, v);
    }
    // The colored dr's other effects (Q&A to B23.41, B26.53 & D14.21: "Random Selection applies in all those circumstances:
    // Bog, Cellar, Wire Removal"; A.9: all of a tie). An Original 6: the member picked among those that entered a building
    // falls into its cellar (B23.41);
    // each other building entered is rubbled by the colored dr and its own drm.
    const colored = roll.dice[1]!;
    const into = [...new Map(bogs.filter((b) => buildingEntered(ctx, b.hex, b.why)).map((b) => [b.vehicle, b])).values()];
    const cellar = colored === 6 ? randomSelection(ctx, into.map((b) => b.vehicle).sort(), 'Cellar') : [];
    for (const b of into) buildingEntryEffect(ctx, b.vehicle, b.hex, colored, cellar.includes(b.vehicle));
    // A colored 1: the Wire of the fully-tracked member picked among those that did not bog is removed (B26.53).
    if (colored === 1) {
      const wired = [...new Map(bogs.filter((b) => !hit.includes(b.vehicle) && trackedClearsWire(ctx, b.vehicle, b.hex)).map((b) => [b.vehicle, b])).values()];
      const cleared = randomSelection(ctx, wired.map((b) => b.vehicle).sort(), 'Wire removal');
      for (const v of cleared) wireClearedByTracked(ctx, wired.find((b) => b.vehicle === v)!.hex);
    }
  }
  const mr = held.filter((h) => h.kind === 'mr').map((h) => h.vehicle);
  const stall12 = held.filter((h) => h.kind === 'stall').map((h) => h.vehicle);
  let stalled = false;
  if (mr.length) {
    const roll = ctx.roll(`Platoon Mechanical Reliability DR (${[...new Set(mr)].join(', ')})`);
    if (roll.total === 12) {
      const hit = randomSelection(ctx, [...new Set(mr)].sort(), 'Mechanical Reliability');
      ctx.emit(PLATOON_EVENT.check, { kind: 'mr', dr: roll.dice as [number, number], members: mr.map((v) => ({ vehicle: v, drm: 0, final: 12 })), hit });
      for (const v of hit) {
        setTags(ctx, v, { [T3.immob]: true, [T3.motion]: null });
        ctx.emit('sk3.vehicle.reliability', { vehicle: v, dr: roll.dice as [number, number], result: 'immobilized' });
        haltMember(ctx, v);
      }
    } else if (roll.total === 11 && mr.some((v) => moverDef(ctx, pieceOf(ctx, v))?.stallOn11)) {
      ctx.emit(PLATOON_EVENT.check, { kind: 'stall', dr: roll.dice as [number, number], members: mr.map((v) => ({ vehicle: v, drm: 0, final: 11 })), hit: [], stalled: true });
      stalled = true;
    } else ctx.emit(PLATOON_EVENT.check, { kind: 'mr', dr: roll.dice as [number, number], members: mr.map((v) => ({ vehicle: v, drm: 0, final: roll.total })), hit: [] });
  }
  if (stall12.length && !stalled) {
    const roll = ctx.roll(`Platoon Stall DR (${[...new Set(stall12)].join(', ')})`);
    ctx.emit(PLATOON_EVENT.check, { kind: 'stall', dr: roll.dice as [number, number], members: stall12.map((v) => ({ vehicle: v, drm: 0, final: roll.total })), hit: [], stalled: roll.total === 12 });
    stalled = roll.total === 12;
  }
  if (stalled) stallPlatoon(ctx);
}

/**
 * D14.21: "If Stall occurs, all AFV in that platoon are immediately considered Stopped; make one Delay DR (regardless of how
 * many AFV Stalled) and the Start MP plus Delay DR is the Impulse MP cost."
 */
function stallPlatoon(ctx: Ctx) {
  const st = platoonMoveState(ctx)!;
  const wasted = ctx.roll('Platoon Stall: Delay MP wasted').total;
  const cost = 1 + wasted;
  const vms = { ...st.vms };
  for (const u of st.units) {
    const ms = vmsOf(st, u);
    const target = (st.startSpent[u] ?? 0) + cost;
    const spent = Math.min(ms.allowance[u] ?? 0, Math.max(ms.spent[u] ?? 0, target));
    vms[u] = { ...ms, spent: { ...ms.spent, [u]: spent }, vehicle: { ...ms.vehicle, started: false, stopped: true }, ...(spent >= (ms.allowance[u] ?? 0) ? { halted: true } : {}) };
    setTags(ctx, u, { [T3.stalled]: true, [T3.motion]: null });
  }
  ctx.emit('asl.platoon.stall', { platoon: st.platoon, wasted, mp: cost });
  setState(ctx, { ...st, vms, spent: Object.fromEntries(st.units.map((u) => [u, vms[u]?.spent[u] ?? 0])) });
}

/** A member whose move has come to a halt where it stands (bogged, immobilized). */
function haltMember(ctx: Ctx, id: PieceId) {
  const st = platoonMoveState(ctx)!;
  const ms = vmsOf(st, id);
  setState(ctx, { ...st, vms: { ...st.vms, [id]: { ...ms, halted: true, vehicle: { ...ms.vehicle, stopped: true, started: false } } } });
}

/** Finish a member's move (MOVE_FINISH: Motion if not Stopped), its move state put on the machinery for it. */
function finishMember(ctx: Ctx, id: PieceId) {
  const st = platoonMoveState(ctx)!;
  const p = ctx.state.pieces[id];
  if (st.active === id) stashActive(ctx);
  const cur = platoonMoveState(ctx)!;
  if (p && p.loc.kind !== 'eliminated') {
    ctx.emit('sk1.move.state', { state: { ...vmsOf(cur, id), halted: undefined, ending: undefined } });
    moveInternals.finishStack(ctx);
    if (moveState(ctx)) ctx.emit('sk1.move.state', { state: null });
  }
}

/** Members no longer moving with the platoon: destroyed, out of the platoon (D14.22), or brought to a halt. */
function prune(ctx: Ctx) {
  const st = platoonMoveState(ctx);
  if (!st) return;
  const rec = platoonRecord(ctx, st.platoon);
  const out: { id: PieceId; why: string }[] = [];
  // A Convoy split behind a Gap (ASLRB E11.21): the rear Convoys wait, their move states kept, for this one's MPh to end.
  const parked: Record<string, PieceId[]> = {};
  for (const u of st.units) {
    const p = ctx.state.pieces[u];
    const other = p && rec?.convoy ? platoonOf(ctx, u) : null;
    if (!p || p.loc.kind === 'eliminated' || isWreck(p)) out.push({ id: u, why: 'destroyed' });
    else if (hasExited(p)) out.push({ id: u, why: 'exited' });
    else if (isImmobile(p) || vmsOf(st, u).halted) out.push({ id: u, why: 'Immobile' });
    else if (other?.convoy && other.id !== st.platoon) (parked[other.id] ??= []).push(u);
    // The record dropped as the platoon came down to this one AFV (D14.22) keeps it moving, alone.
    else if (rec && !rec.members.includes(u)) out.push({ id: u, why: 'out of the platoon' });
    else if (p.side !== st.side) out.push({ id: u, why: 'captured' });
  }
  if (Object.keys(parked).length) {
    const order = Object.keys(parked).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
    const resume = [...(st.resume ?? []), ...order.map((pid) => ({ platoon: pid, vms: Object.fromEntries(parked[pid]!.map((u) => [u, vmsOf(st, u)])) }))];
    const gone = new Set(Object.values(parked).flat());
    for (const pid of order) ctx.emit('asl.platoon.memberOut', { platoon: st.platoon, vehicle: parked[pid]![0]!, why: `a Gap: Convoy ${pid} waits for this one's MPh (ASLRB E11.21)` });
    setState(ctx, { ...st, resume, units: st.units.filter((u) => !gone.has(u)), moved: st.moved.filter((u) => !gone.has(u)) });
    prune(ctx);
    return;
  }
  if (!out.length) return;
  for (const o of out) {
    if (ctx.state.pieces[o.id]?.loc.kind !== 'eliminated' && o.why !== 'exited') finishMember(ctx, o.id);
    else if (st.active === o.id) stashActive(ctx);
    ctx.emit('asl.platoon.memberOut', { platoon: st.platoon, vehicle: o.id, why: o.why });
  }
  const cur = platoonMoveState(ctx)!;
  const gone = new Set(out.map((o) => o.id));
  setState(ctx, { ...cur, units: cur.units.filter((u) => !gone.has(u)), moved: cur.moved.filter((u) => !gone.has(u)) });
}

/**
 * Prune, then open the next Impulse; one member left goes on alone (D14.22); none, the platoon's MPh is over. `quiet`: the
 * Human Wave the AFV move with asks the next decision (D14.332).
 */
function startImpulse(ctx: Ctx, opts: { quiet?: boolean; again?: boolean } = {}) {
  // A Convoy whose line a vehicle could not keep has a Gap now: it splits (ASLRB E11.21).
  const cur0 = platoonMoveState(ctx);
  const rec0 = cur0 && platoonRecord(ctx, cur0.platoon);
  if (rec0?.convoy && convoySegments(ctx, convoyLine(rec0)).length > 1) settleConvoy(ctx, rec0);
  prune(ctx);
  let st = platoonMoveState(ctx);
  if (!st) return;
  if (st.wave) {
    // With a Human Wave: one out of MP ends its move alone; the rest go on with the HW (D14.332).
    for (const u of st.units.filter((x) => left(st!, x) <= 0)) {
      finishMember(ctx, u);
      ctx.emit('asl.platoon.memberOut', { platoon: st.platoon, vehicle: u, why: 'no MP left' });
    }
    const cur = platoonMoveState(ctx)!;
    st = { ...cur, units: cur.units.filter((u) => left(cur, u) > 0) };
    setState(ctx, st);
  }
  if (st.units.length === 0) {
    if (st.wave) {
      ctx.emit('asl.platoon.moveEnded', { platoon: st.platoon, why: 'no AFV is left' });
      setState(ctx, null);
      return;
    }
    endPlatoon(ctx, 'no member is left');
    return;
  }
  void opts.again;
  // Dissolved with two or more still moving (D14.22): their Impulse Movement is over.
  if (!st.wave && st.units.length > 1 && !platoonRecord(ctx, st.platoon)) {
    endPlatoon(ctx, 'the platoon was dissolved');
    return;
  }
  if (!st.wave && st.units.length === 1 && st.resume?.length) {
    // A Convoy's one vehicle ahead of a Gap is no Convoy now (E11.255): it finishes its MPh alone, then the Convoys behind
    // the Gap go on (E11.21).
    goSolo(ctx, st.units[0]!);
    return;
  }
  if (!st.wave && st.units.length === 1) {
    // "If only one AFV is remaining, it is free from platoon restrictions for the remainder of its current MPh" (D14.22).
    const id = st.units[0]!;
    const ms = vmsOf(st, id);
    ctx.emit('asl.platoon.alone', { platoon: st.platoon, vehicle: id });
    setState(ctx, null);
    ctx.emit('sk1.move.state', { state: { ...ms, mfHere: 0, firedHere: {}, firedNow: undefined } });
    impulseReAsk(ctx);
    return;
  }
  // D14.31: "all the participants must end their MPh if one of the units lacks necessary MF/MP".
  if (!st.wave && st.units.some((u) => left(st!, u) <= 0)) {
    endPlatoon(ctx, `${st.units.filter((u) => left(st, u) <= 0).sort().join(', ')} has no MP left`);
    return;
  }
  setState(ctx, {
    ...st,
    impulse: st.impulse + 1,
    moved: [],
    entered: {},
    startSpent: Object.fromEntries(st.units.map((u) => [u, vmsOf(st, u).spent[u] ?? 0])),
    trailAt: Object.fromEntries(st.units.map((u) => [u, vmsOf(st, u).trail?.length ?? 0])),
    aaStart: Object.fromEntries(st.units.flatMap((u) => Object.entries(vmsOf(st, u).armoredAssault?.spent ?? {}))),
    czHeld: undefined,
    waveEnded: undefined,
    dff: undefined,
    dffFired: undefined,
    dffPassed: undefined,
    firedAll: undefined,
    stepping: false,
  });
  ctx.emit('asl.platoon.impulseStart', { platoon: st.platoon, impulse: st.impulse + 1, members: [...st.units] });
  if (!opts.quiet) impulseReAsk(ctx);
}

/**
 * `id` moves on its own now, out of the Convoy's Impulses (ASLRB E11.25 leaving, E11.21 a lone lead vehicle): its move state
 * goes on the machinery; the Convoy's Impulses (or the Convoys behind a Gap) wait for its move to end (`afterAction`).
 */
function goSolo(ctx: Ctx, id: PieceId) {
  const st = platoonMoveState(ctx)!;
  const ms = vmsOf(st, id);
  ctx.emit('asl.platoon.alone', { platoon: st.platoon, vehicle: id });
  // The Convoy's Impulses wait, out of the way of the machinery, while it moves as any lone vehicle (no other unit may move:
  // its move is open).
  ctx.emit(PLATOON_WAITING_EVENT, { state: { ...st, units: st.units.filter((u) => u !== id), moved: st.moved.filter((u) => u !== id), leaving: id } });
  setState(ctx, null);
  ctx.emit('sk1.move.state', { state: { ...ms, mfHere: 0, firedHere: {}, firedNow: undefined } });
  impulseReAsk(ctx);
}

/** The ext key of a Convoy's Impulse Movement waiting for a vehicle moving on its own (ASLRB E11.21, E11.25). */
export const PLATOON_WAITING_EXT = 'asl.platoon.waiting';
const PLATOON_WAITING_EVENT = 'asl.platoon.waiting';
export const platoonWaiting = (env: QueryEnv): PlatoonMoveState | null => (env.state.ext[PLATOON_WAITING_EXT] as PlatoonMoveState | undefined) ?? null;

/** Why `vehicle` may not leave its moving Convoy now, before the next Impulse (ASLRB E11.25, E11.251), or null. */
export function convoyLeaveIllegal(env: QueryEnv, vehicle: PieceId): string | null {
  const st = platoonMoveState(env);
  if (!st || !platoonRecord(env, st.platoon)?.convoy) return 'No Convoy is moving';
  if (!st.units.includes(vehicle)) return `${vehicle} is not moving with the Convoy`;
  if (st.leaving || moveState(env)) return 'Finish the move in progress first';
  if (st.dff || st.waveEnded) return 'The DEFENDER is firing at the end of the Impulse';
  if (st.moved.length) return 'A vehicle leaves its Convoy before an Impulse begins (ASLRB E11.25)';
  if (left(st, vehicle) <= 0) return `${vehicle} has no MP left`;
  return convoyLeaveReason(env, vehicle);
}

/** The platoon's MPh is over: every member finishes its move (D2.1: Motion unless Stopped). */
function endPlatoon(ctx: Ctx, why: string) {
  stashActive(ctx);
  const st = platoonMoveState(ctx);
  if (!st) return;
  for (const u of [...st.units].sort()) finishMember(ctx, u);
  ctx.emit('asl.platoon.moveEnded', { platoon: st.platoon, why });
  setState(ctx, null);
  // E11.21: the rear Convoys split off behind a Gap finish their MPh now, in line order.
  if (st.resume?.length && resumeConvoy(ctx, st.side, st.resume)) return;
  // Armored Assault Infantry that broke off and wait go on now (D14.331: after the platoon's MPh).
  moveInternals.reAskMover(ctx);
}

/**
 * The next rear Convoy of `queue` resumes its MPh by Impulses with its vehicles' move states as they were (ASLRB E11.21); one
 * no longer a Convoy of two or more ends its vehicles' MPh. False when none is left to resume.
 */
function resumeConvoy(ctx: Ctx, side: SideId, queue: { platoon: string; vms: Record<PieceId, MoveState> }[]): boolean {
  for (let i = 0; i < queue.length; i++) {
    const g = queue[i]!;
    const rec = platoonRecord(ctx, g.platoon);
    const units = Object.keys(g.vms).filter((u) => rec?.members.includes(u) && ctx.state.pieces[u]?.loc.kind !== 'eliminated').sort();
    if (!rec || units.length < 2) {
      for (const u of Object.keys(g.vms).sort()) {
        const p = ctx.state.pieces[u];
        if (!p || p.loc.kind === 'eliminated') continue;
        ctx.emit('sk1.move.state', { state: { ...g.vms[u]!, halted: undefined, ending: undefined } });
        moveInternals.finishStack(ctx);
        if (moveState(ctx)) ctx.emit('sk1.move.state', { state: null });
      }
      continue;
    }
    const vms = Object.fromEntries(units.map((u) => [u, g.vms[u]!]));
    setState(ctx, {
      side,
      platoon: g.platoon,
      units,
      allowance: Object.fromEntries(units.map((m) => [m, vms[m]!.allowance[m] ?? 0])),
      spent: Object.fromEntries(units.map((m) => [m, vms[m]!.spent[m] ?? 0])),
      left: {},
      impulse: 0,
      moved: [],
      startSpent: {},
      vms,
      entered: {},
      trailAt: {},
      ...(queue.length > i + 1 ? { resume: queue.slice(i + 1) } : {}),
    });
    ctx.emit('asl.platoon.moveStarted', { platoon: g.platoon, members: units, left: [] });
    startImpulse(ctx);
    return true;
  }
  return false;
}

// ---------------------------------------------------------------- legality

/** The platoon record `id` (`asl/platoons.ts`). */
const platoonRecord = (env: QueryEnv, id: string): PlatoonRecord | undefined => platoonsExt(env).list[id];

/** Why member `m` may not start moving with its platoon now (its own refusal to move alone left out, D14.2). */
const memberStartRefusal = (env: QueryEnv, m: PieceId): string | null => env.query('vehicle.cannotStart', { vehicle: m, withPlatoon: true }, null);

/** Members of `platoon` that may move with it now (D14.2 Q&A [K33-ARE]: one that cannot move this MPh is left behind). */
export function platoonMovers(env: QueryEnv, platoon: string): PieceId[] {
  const rec = platoonRecord(env, platoon);
  if (!rec) return [];
  return rec.members.filter((m) => !memberStartRefusal(env, m)).sort();
}

/**
 * `vehicles` leave their platoon (Q&A [K33-ARE] to D14.2 & D14.23: left behind, no NTC): the record without them, dropped when
 * one AFV is left (D14.22). Also the members a Human Wave leaves out when it moves with only some AFV of a platoon (D14.332).
 */
export function dropFromPlatoon(ctx: Ctx, platoon: string, vehicles: PieceId[], reason: 'behind') {
  // A Convoy moving in part: the rest of its line is a Convoy of its own, or none (ASLRB E11.1, E11.21).
  const rec = platoonRecord(ctx, platoon);
  if (rec?.convoy) {
    splitConvoyFor(ctx, platoon, rec.members.filter((m) => !vehicles.includes(m)));
    return;
  }
  // One path for every leaving (`leavePlatoon`): two left of three that do not meet D14.21 close up (D14.22 gap), one left
  // is alone, a record whose platoon has partly exited is kept (D14.22 EX).
  for (const v of vehicles) if (platoonOf(ctx, v)?.id === platoon) leavePlatoon(ctx, v, reason);
}

/** Why `platoon` may not start its Impulse Movement with `members` now, or null. */
export function platoonMoveIllegal(env: QueryEnv, side: SideId, a: { platoon: string; members?: PieceId[]; aa?: PlatoonAa }): string | null {
  if (env.state.phase !== 'MPh') return 'A platoon moves in its Movement Phase';
  if (env.state.attacker !== side) return 'Not your Movement Phase';
  if (platoonMoveState(env)) return 'A platoon is already moving';
  if (moveState(env)) return 'Finish moving the current stack first';
  const rec = platoonRecord(env, a.platoon);
  if (!rec || rec.side !== side) return 'No such platoon of yours';
  const members = [...(a.members ?? rec.members)].sort();
  if (new Set(members).size !== members.length || !members.every((m) => rec.members.includes(m))) return 'Only members of the platoon move with it';
  if (rec.convoy) {
    if (members.length < 2) return 'A Convoy moves with two or more of its vehicles (ASLRB E11.1)';
    // E11.1: the vehicles that move are one run of its line; a vehicle left alone offboard could not enter in Convoy.
    const line = convoyLine(rec);
    const idx = members.map((m) => line.indexOf(m)).sort((x, y) => x - y);
    if (idx[idx.length - 1]! - idx[0]! !== idx.length - 1) return 'The vehicles of a Convoy that move are one continuous part of its line (ASLRB E11.1)';
    const before = line.slice(0, idx[0]);
    const after = line.slice(idx[idx.length - 1]! + 1);
    const strand = [before, after].find((part) => part.length === 1 && env.state.pieces[part[0]!]?.loc.kind === 'offboard');
    if (strand) return `${strand[0]} would be left alone offboard: it must enter in Convoy (ASLRB E11.1)`;
  } else if (members.length < 2) return 'A platoon moves with two or three AFV (ASLRB D14.2)';
  for (const m of members) {
    const why = memberStartRefusal(env, m);
    if (why) return `${m}: ${why}`;
  }
  if (a.aa) {
    if (!members.includes(a.aa.vehicle)) return 'The Armored Assault Infantry move beneath a member of the platoon (ASLRB D14.333)';
    const why = armoredAssaultIllegal(env, a.aa.vehicle, a.aa.units, !!a.aa.doubleTime, { platoon: true, assault: !!a.aa.assault });
    if (why) return why;
  }
  return null;
}

/** Why the ATTACKER may not take up `vehicle` for its expenditure of this Impulse now, or null. */
export function platoonActIllegal(env: QueryEnv, vehicle: PieceId): string | null {
  const st = platoonMoveState(env);
  if (!st) return 'No platoon is moving';
  const mover = moveState(env);
  if (mover && !st.units.includes(mover.units[0]!)) return 'The Infantry that broke off their Armored Assault finish their MPh first (ASLRB D14.331)';
  if (st.waveEnded) return 'The DEFENDER is firing at the end of the Impulse';
  if (st.dff) return 'The DEFENDER is firing at the end of the Impulse';
  if (!st.units.includes(vehicle)) return `${vehicle} is not moving with the platoon`;
  if (st.active === vehicle) return `${vehicle} is the member acting now`;
  if (st.moved.includes(vehicle)) return `${vehicle} has made its expenditure this Impulse (ASLRB D14.31)`;
  if (!canAct(env, st, vehicle)) return `${vehicle} can spend no more MP`;
  if (st.active) {
    const ms = moveState(env);
    if (ms && ms.units[0] === st.active && (ms.spent[st.active] ?? 0) !== st.activeFrom?.spent) return `${st.active} is making its expenditure`;
  }
  return null;
}

/** Why the Impulse may not be declared over now, or null (D14.21, D14.31). */
export function impulseEndIllegal(env: QueryEnv): string | null {
  const st = platoonMoveState(env);
  if (!st) return 'No platoon is moving';
  const mover = moveState(env);
  if (mover && !st.units.includes(mover.units[0]!)) return 'The Infantry that broke off their Armored Assault finish their MPh first (ASLRB D14.331)';
  if (st.waveEnded) return 'The DEFENDER is firing at the end of the Impulse';
  if (st.dff) return 'The DEFENDER is firing at the end of the Impulse';
  const ms = moveState(env);
  if (st.active && ms?.units[0] === st.active && (ms.spent[st.active] ?? 0) !== st.activeFrom?.spent) return `${st.active} is making its expenditure`;
  // D14.31: an Impulse costs "the most MF/MP spent by any unit during that Impulse"; with none spent there is no Impulse to
  // end, and no expenditure for the DEFENDER to fire at (A8.1). With a Human Wave the AFV may sit an Impulse out: it ends
  // when the HW Units have acted, at their cost (D14.332).
  if (!st.moved.length && !st.wave) return 'No member has made an MP expenditure this Impulse: nothing to end; end the platoon\'s move instead (ASLRB D14.31, A8.1)';
  const rec = platoonOf(env, st.units[0]!);
  if (rec?.gap && !Object.keys(st.entered).length) return null;
  // A Convoy's line is kept by each expenditure; a Gap at the Impulse's end splits it (ASLRB E11.21).
  if (platoonRecord(env, st.platoon)?.convoy) return null;
  return platoonReqsUnmet(env, st);
}

/** Why the platoon's MPh may not end now, or null. */
/**
 * The member still offboard that A2.5 makes enter this MPh and that could still enter now: due this turn, with no "on/after"
 * and the MP for an entry hex (D14.212 "unless disallowed by A2.5"), or null.
 */
function entryOwed(env: QueryEnv, st: PlatoonMoveState): PieceId | null {
  for (const id of st.units) {
    const p = env.state.pieces[id];
    if (!p || p.loc.kind !== 'offboard' || p.tags['entryTurn'] !== env.state.turn || mayEnterLater(env, p)) continue;
    const ms = liveVms(env, st, id);
    if (!ms?.off) continue;
    const mp = left(st, id) - (ms.vehicle.stopped ? 1 : 0);
    const map = statics(env).map;
    // Only by its group's entry hexes (an SSR's single road hex, say).
    const entry = moveInternals.offboardTargets(env, ms);
    if (map.offboardNeighbors(ms.off).onboard.filter((to) => entry.includes(to)).some((to) => !env.query('vehicle.stepIllegal', { ms, to, ignoreMp: true }, null) && env.query('move.stepCost', { ms, to }, 1) <= mp)) return id;
  }
  return null;
}

export function platoonEndIllegal(env: QueryEnv): string | null {
  const st = platoonMoveState(env);
  if (!st) return 'No platoon is moving';
  const mover = moveState(env);
  if (mover && !st.units.includes(mover.units[0]!)) return 'The Infantry that broke off their Armored Assault finish their MPh first (ASLRB D14.331)';
  if (st.waveEnded) return 'The DEFENDER is firing at the end of the Impulse';
  if (st.dff) return 'The DEFENDER is firing at the end of the Impulse';
  if (st.moved.length) return 'End the Impulse first';
  const ms = moveState(env);
  if (st.active && ms?.units[0] === st.active && (ms.spent[st.active] ?? 0) !== st.activeFrom?.spent) return `${st.active} is making its expenditure`;
  const owed = entryOwed(env, st);
  if (owed) return `${owed} is due to enter and still can: it must enter this MPh (ASLRB A2.5, D14.212)`;
  return null;
}

/**
 * A platoon's (or Convoy's) Impulse Movement state for `viewer`: whole for its owner; for the other side, undefined (left
 * out) when he sees none of its members, else without the members he does not see, the Convoys behind a Gap he sees none
 * of, and where a member he does not see stood.
 */
export function redactMoveState(st: PlatoonMoveState, viewer: SideId | null, env: QueryEnv): PlatoonMoveState | undefined {
  if (st.side === viewer) return st;
  const hidden = hiddenFrom(env, env.state, viewer);
  if (!hidden.size) return st;
  const seen = (id: PieceId) => !hidden.has(id);
  const members = [...st.units, ...Object.keys(st.vms), ...(st.leaving ? [st.leaving] : [])];
  if (!members.some(seen)) return undefined;
  const out: PlatoonMoveState = { ...st };
  if (st.active && !seen(st.active)) {
    delete out.active;
    delete out.activeFrom;
  }
  if (st.resume) {
    const resume = st.resume.filter((r) => Object.keys(r.vms).some(seen));
    if (resume.length) out.resume = resume;
    else delete out.resume;
  }
  return out;
}

// ---------------------------------------------------------------- the module

export const aslPlatoonMoveModule: RuleModule = {
  id: PLATOON_MOVE,
  ref: 'ASLRB D14.21, D14.3–D14.33',
  summary: 'Platoon Movement: the members move by Impulses, one MP expenditure each, the Impulse costing the most any spent; one Bog/MR DR per Impulse; First Fire at each Impulse’s end.',
  requires: ['sk1.movement', 'asl.platoons', 'asl.armoredAssault', 'asl.mines', 'asl.fireLanes'],
  install(r) {
    r.event<{ state: PlatoonMoveState | null }>({
      type: 'asl.platoon.moveState',
      apply(d, p) {
        if (p.state) d.ext[PLATOON_MOVE] = p.state;
        else delete d.ext[PLATOON_MOVE];
      },
    });
    r.event<{ platoon: string; members: PieceId[]; left: PieceId[]; aa?: { vehicle: PieceId; units: PieceId[] } }>({ type: 'asl.platoon.moveStarted', apply() {} });
    r.event<{ platoon: string; impulse: number; members: PieceId[] }>({ type: 'asl.platoon.impulseStart', apply() {} });
    r.event<{ platoon: string; impulse: number; mp: number; members: PieceId[]; entered: PieceId[] }>({ type: PLATOON_EVENT.impulse, apply() {} });
    r.event<{ kind: 'bog' | 'mr' | 'stall'; dr: [number, number]; members: { vehicle: PieceId; drm: number; final: number }[]; hit: PieceId[]; stalled?: boolean }>({ type: PLATOON_EVENT.check, apply() {} });
    r.event<{ platoon: string; wasted: number; mp: number }>({ type: 'asl.platoon.stall', apply() {} });
    r.event<{ platoon: string; vehicle: PieceId; why: string }>({ type: 'asl.platoon.memberOut', apply() {} });
    r.event<{ platoon: string; vehicle: PieceId }>({ type: 'asl.platoon.alone', apply() {} });
    r.event<{ platoon: string; why: string }>({ type: 'asl.platoon.moveEnded', apply() {} });
    r.event<{ platoon: string; mp: number }>({ type: 'asl.platoon.finalDelay', apply() {} });
    // The platoon's lines name its members: one the other side cannot see (a concealed member, A12.1) is left out of
    // them, the rest of the line kept (the Impulse, its MP, the members in view).
    r.redact({
      id: 'asl.platoonMove.redact',
      events: ['asl.platoon.moveStarted', 'asl.platoon.impulseStart', PLATOON_EVENT.impulse, PLATOON_EVENT.check, 'asl.platoon.memberOut', 'asl.platoon.alone'],
      redactEvent: redactUnseenMembers,
    });
    // D14.32: the members moving by Impulses are one stack taking an action: verified as they act (A12.16).
    r.contribute({ id: 'asl.platoonMove.acting', query: 'view.acting', ref: 'ASLRB A12.16, D14.32', apply: (v, _c, env) => {
        const st = platoonMoveState(env);
        if (!st) return v;
        // The Infantry in Armored Assault with a member move with it (D9.31, D14.333).
        const aa = Object.values(st.vms).flatMap((m) => m.armoredAssault?.units ?? []);
        return [...v, ...st.units, ...aa];
      },
    });

    // ---------------------------------------------------------------- while a platoon moves
    r.contribute({ id: 'asl.platoonMove.no-other-move', query: 'move.cannotStart', ref: 'ASLRB D14.3', apply: (v, _c, env) => v ?? (platoonMoveState(env) ? 'A platoon is moving by Impulses: finish its move first (ASLRB D14.3)' : null) });
    r.contribute({
      id: 'asl.platoonMove.no-other-vehicle',
      query: 'vehicle.cannotStart',
      ref: 'ASLRB D14.3',
      layer: 900,
      apply(v, { vehicle }, env) {
        const st = platoonMoveState(env);
        if (!st) return v;
        if (st.active === vehicle) return v;
        return v ?? (st.units.includes(vehicle) ? `${vehicle} moves in its platoon's Impulses: take it up first` : 'A platoon is moving by Impulses: finish its move first (ASLRB D14.3)');
      },
    });
    // No vehicle stays put (`vmove.begin`) while a platoon moves: a member's expenditures are its Impulses' (D14.31).
    r.contribute({
      id: 'asl.platoonMove.no-begin',
      query: 'vehicle.cannotBegin',
      ref: 'ASLRB D14.3',
      apply(v, { vehicle }, env) {
        const st = platoonMoveState(env);
        if (v || !st) return v;
        return st.units.includes(vehicle) ? `${vehicle} moves in its platoon's Impulses: take it up first (ASLRB D14.31)` : 'A platoon is moving by Impulses: finish its move first (ASLRB D14.3)';
      },
    });
    r.contribute({ id: 'asl.platoonMove.waiting-end', query: 'phase.endBlocked', ref: 'ASLRB E11.21, E11.25', when: (_c, env) => !!platoonWaiting(env), apply: (v) => v ?? 'A Convoy waits for the vehicle moving on its own: finish its move first (ASLRB E11.25)' });
    r.contribute({ id: 'asl.platoonMove.no-end', query: 'phase.endBlocked', when: (_c, env) => !!platoonMoveState(env) && env.state.phase === 'MPh', apply: (v) => v ?? 'A platoon is moving by Impulses: end its move first (ASLRB D14.3)' });
    // A member's move ends with its platoon's (`platoon.end`), not on its own.
    r.contribute({ id: 'asl.platoonMove.no-member-end', query: 'vehicle.endIllegal', ref: 'ASLRB D14.21', apply: (v, { ms }, env) => v ?? (platoonMoving(env, ms.units[0]!) ? "A platoon member's move ends with its platoon's (ASLRB D14.21)" : null) });
    r.contribute({ id: 'asl.platoonMove.no-cancel', query: 'move.cancelIllegal', ref: 'ASLRB D14.21', apply: (v, { ms }, env) => v ?? (platoonMoving(env, ms.units[0]!) ? "A platoon member's move ends with its platoon's (ASLRB D14.21)" : null) });

    // D14.32: a member's expenditure is no Defensive First Fire opportunity of its own; Residual FP, minefields and
    // hidden units wait for the Impulse's end.
    r.contribute({ id: 'asl.platoonMove.hold-dff', query: 'move.firstFireAvailable', layer: 1000, when: (_c, env) => !!platoonMoveState(env)?.stepping, apply: () => false });
    // A window the DEFENDER left and comes back to: its Residual FP and Fire Lanes have attacked the member's expenditure
    // already (a lane laid later at once, A9.222 "immediately attacks all other elements"), or were laid after it (A8.2
    // "Thereafter, any unit entering or expending MF/MP"): none attacks it again for that expenditure.
    r.contribute({
      id: 'asl.platoonMove.hold-residual',
      query: 'move.residualHeld',
      ref: 'ASLRB D14.32, A8.2, A9.222',
      apply: (v, { ms }, env) => {
        const st = platoonMoveState(env);
        return v || !!st?.stepping || (!!st?.dff && !!ms.halted && !!st.dffFired?.[ms.units[0]!]);
      },
    });
    r.contribute({ id: 'asl.platoonMove.hold-hip', query: 'hip.entryHeld', ref: 'ASLRB A12.15, D14.32', apply: (v, { ms }, env) => v || (!!platoonMoveState(env)?.stepping && !!ms.vehicle && platoonMoveState(env)!.units.includes(ms.units[0]!)) });
    r.contribute({ id: 'asl.platoonMove.hold-mines', query: 'mines.entryHeld', ref: 'ASLRB D14.32', apply: (v, _c, env) => v || !!platoonMoveState(env)?.stepping });
    r.procedure<MoveHoldFn>(MOVE_BEFORE_FIRST_FIRE, (next) => (ctx) => (platoonMoveState(ctx)?.stepping ? false : next!(ctx)));

    // The machinery gives the mover the decision back: after a member's expenditure, it is done for the Impulse; while the
    // Impulse's windows run, the next window opens.
    r.procedure<MoveHoldFn>(MOVE_BEFORE_RESUME, (next) => (ctx) => {
      const st = platoonMoveState(ctx);
      if (!st) return next!(ctx);
      if (st.dff) {
        const ms = moveState(ctx);
        if (ms) {
          const fired = { ...st.firedAll };
          for (const [id, n] of Object.entries(ms.firedHere)) fired[id as PieceId] = Math.max(fired[id as PieceId] ?? 0, n);
          // The Residual FP of its Location has attacked it once (A8.2): kept with the member.
          const u = ms.units[0]!;
          const vms = st.vms[u] ? { ...st.vms, [u]: { ...st.vms[u]!, residualDrmHere: ms.residualDrmHere } } : st.vms;
          setState(ctx, { ...st, firedAll: fired, vms });
          ctx.emit('sk1.move.state', { state: null });
        }
        impulseNextWindow(ctx, DRIVER);
        return true;
      }
      if (!st.active) return next!(ctx);
      const ms = moveState(ctx);
      const id = st.active;
      if (!ms || ms.units[0] !== id) {
        // Its move came to an end (destroyed, or finished by a rule): it is done.
        setState(ctx, { ...st, moved: [...new Set([...st.moved, id])], active: undefined, activeFrom: undefined, stepping: false });
        afterMemberAction(ctx);
        return true;
      }
      if ((ms.spent[id] ?? 0) !== st.activeFrom?.spent || ms.halted || ms.vehicle?.ending) {
        memberDone(ctx);
        return true;
      }
      return next!(ctx);
    });

    // ---------------------------------------------------------------- D14.21 bans and permissions
    r.contribute({ id: 'asl.platoonMove.minimumMove', query: 'vehicle.minimumMove', ref: 'ASLRB D14.21', layer: 900, apply: (v, { ms }, env) => v && !platoonMoving(env, ms.units[0]!) });
    r.contribute({ id: 'asl.platoonMove.delayMoving', query: 'vehicle.delayWhileMoving', ref: 'ASLRB D2.17, D14.21', apply: (v, { vehicle }, env) => v || platoonMoving(env, vehicle) });
    r.contribute({ id: 'asl.platoonMove.checksHeld', query: 'vehicle.checksHeld', ref: 'ASLRB D14.21', apply: (v, { vehicle }, env) => v || activeMember(env, vehicle) });

    // The one-expenditure, MP and D14.21 tests on each kind of expenditure.
    r.contribute({
      id: 'asl.platoonMove.step',
      query: 'vehicle.stepIllegal',
      ref: 'ASLRB D14.21, D14.31',
      layer: 950,
      apply(v, { ms, to, declared, ignoreMp }, env) {
        if (v || ignoreMp || !activeMember(env, ms.units[0]!)) return v;
        const cost = env.query('move.stepCost', { ms, to, ...(declared !== undefined ? { declared } : {}) }, 1);
        return expenditureRefusal(env, ms.units[0]!, cost, (m) => ({ at: to, status: statusOf(m) }));
      },
    });
    // A Bypass step (D2.3) is the same one expenditure, refused on the same tests; it is judged apart from
    // `vehicle.stepIllegal` (`move.bypassIllegal`), so it is tested here too.
    r.contribute({
      id: 'asl.platoonMove.bypass',
      query: 'move.bypassIllegal',
      ref: 'ASLRB D14.21, D14.31',
      layer: 950,
      apply(v, { ms, to, bypass }, env) {
        if (v || !ms.vehicle || !activeMember(env, ms.units[0]!)) return v;
        const cost = env.query('move.stepCost', { ms, to, ...(bypass ? { bypass } : {}) }, 1);
        return expenditureRefusal(env, ms.units[0]!, cost, (m) => ({ at: hexOfLoc(to), status: statusOf(m) }));
      },
    });
    r.contribute({
      id: 'asl.platoonMove.turn',
      query: 'vehicle.turnRefusal',
      ref: 'ASLRB D14.31',
      layer: 950,
      apply(v, { ms, vehicle: id, vca }, env) {
        if (v || !activeMember(env, id)) return v;
        const p = env.state.pieces[id]!;
        const spines = Math.min((((vca - ((p.tags['vca'] as number | undefined) ?? 0)) % 6) + 6) % 6, (((((p.tags['vca'] as number | undefined) ?? 0) - vca) % 6) + 6) % 6);
        // "changing VCA one hexside" is one MF/MP expenditure (D14.31).
        if (spines > 1) return 'One hexside of VCA change per Impulse (ASLRB D14.31)';
        const perSpine = env.query('vehicle.turnPerSpine', { vehicle: id }, false);
        const cost = vehicleTurnCost(env, ms.hex, perSpine ? 1 : spines);
        return expenditureRefusal(env, id, cost, (m) => ({ at: placeOf(m), status: statusOf(m) }));
      },
    });
    r.contribute({
      id: 'asl.platoonMove.start',
      query: 'vehicle.cannotStart',
      ref: 'ASLRB D14.21, D14.31',
      layer: 950,
      apply(v, { vehicle: id }, env) {
        if (v || !activeMember(env, id)) return v;
        return expenditureRefusal(env, id, 1, (m) => ({ at: placeOf(m), status: { stopped: false, reverse: !!m.vehicle?.reverse } }));
      },
    });
    // A Delay: its status unchanged, its MP the Impulse's at least (D2.17, D14.31).
    r.contribute({
      id: 'asl.platoonMove.delay',
      query: 'vehicle.delayIllegal',
      ref: 'ASLRB D14.21, D14.31',
      apply(v, { ms, mp }, env) {
        if (v || !activeMember(env, ms.units[0]!)) return v;
        return expenditureRefusal(env, ms.units[0]!, mp, (m) => ({ at: placeOf(m), status: statusOf(m) }));
      },
    });
    r.contribute({
      id: 'asl.platoonMove.stop',
      query: 'vehicle.stopIllegal',
      ref: 'ASLRB D14.21, D14.31',
      apply(v, { ms }, env) {
        if (v || !activeMember(env, ms.units[0]!)) return v;
        return expenditureRefusal(env, ms.units[0]!, ms.vehicle?.freeStop ? 0 : 1, (m) => ({ at: placeOf(m), status: { stopped: true, reverse: !!m.vehicle?.reverse } }));
      },
    });
    r.contribute({
      id: 'asl.platoonMove.smoke',
      query: 'vehicle.mphSmokeIllegal',
      ref: 'ASLRB D14.31',
      apply(v, { vehicle: id }, env) {
        if (v || !activeMember(env, id)) return v;
        return expenditureRefusal(env, id, 1, (m) => ({ at: placeOf(m), status: statusOf(m) }));
      },
    });
    // D14.32: Bounding First Fire only at the end of an Impulse: before any member's expenditure of the next one.
    const bffHeld = (env: QueryEnv, moving?: PieceId[]): string | null => {
      const st = platoonMoveState(env);
      if (!st || !st.active || !(moving ?? [st.active]).includes(st.active)) return null;
      return st.moved.length ? 'A platoon fires Bounding First Fire only at the end of an Impulse (ASLRB D14.32)' : null;
    };
    r.contribute({ id: 'asl.platoonMove.bff', query: 'ordnance.illegal', ref: 'ASLRB D14.32', layer: 950, apply: (v, { mode, moving }, env) => v ?? (mode === 'bounding' ? bffHeld(env, moving) : null) });
    r.contribute({ id: 'asl.platoonMove.bffMg', query: 'fire.illegal', ref: 'ASLRB D14.32', layer: 950, apply: (v, { mode, moving }, env) => v ?? (mode === 'bounding' ? bffHeld(env, moving) : null) });

    // D14.33: "each Defensive First Fire attack constitutes one allowed attack against all units in both groups", and the
    // EX: an attack on the k-th MP of the Impulse "cannot affect the squad, which spent only 1 MF". A DEFENDER unit's k-th
    // attack of the Impulse affects only the Armored Assault Infantry that spent k MF or more in it.
    r.contribute({
      id: 'asl.platoonMove.aaPerMf',
      query: 'fire.targetsSeen',
      ref: 'ASLRB D14.33',
      apply(v, { attack }, env) {
        const st = platoonMoveState(env);
        const ms = moveState(env);
        const aa = ms?.armoredAssault;
        if (!st?.dff || !ms || !aa || !['first', 'subsequentFirst', 'fpf'].includes(attack.mode)) return v;
        const k = 1 + Math.max(0, ...attack.parts.flatMap((p) => [p.piece, p.firer]).map((id) => ms.firedHere[id] ?? 0));
        return v.filter((u) => !aa.units.includes(u) || (aa.spent[u] ?? 0) - (st.aaStart?.[u] ?? 0) >= k - 1e-9);
      },
    });

    // D14.212 "An offboard radioless AFV must use Platoon Movement if possible": it may neither leave a platoon that can
    // move now nor enter alone while a platoon could be formed with it.
    const offboardRadioless = (env: QueryEnv, id: PieceId) => {
      const p = env.state.pieces[id];
      return !!p && p.loc.kind === 'offboard' && radiolessAfv(env, id);
    };
    r.contribute({
      id: 'asl.platoonMove.offboardLeave',
      query: 'platoon.leaveIllegal',
      ref: 'ASLRB D14.212',
      apply(v, { vehicle: id }, env) {
        const pl = platoonOf(env, id);
        if (v || !pl || !offboardRadioless(env, id)) return v;
        return platoonMoveIllegal(env, pl.side, { platoon: pl.id }) ? v : 'An offboard radioless AFV must use Platoon Movement if possible (ASLRB D14.212)';
      },
    });
    r.contribute({
      id: 'asl.platoonMove.offboardAlone',
      query: 'vehicle.cannotStart',
      ref: 'ASLRB D14.212',
      apply(v, { vehicle: id, withPlatoon }, env) {
        if (v || withPlatoon || platoonOf(env, id) || !offboardRadioless(env, id) || moveState(env)?.units[0] === id) return v;
        const p = env.state.pieces[id]!;
        return platoonCandidates(env, p.side).some((m) => m.includes(id)) ? 'An offboard radioless AFV must use Platoon Movement if possible: form a platoon with the AFV entering beside it (ASLRB D14.212)' : v;
      },
    });

    // Q&A [K33] to A12.33, D14.3 & E1.16: reveals by the Impulse's entries and LOS wait for its end (`endImpulse`); a member's
    // A12.41 entry of a "?"/hidden Location is answered as its window opens: the DEFENDER's reveal or PAATC is one of the
    // "other actions by the DEFENDER" D14.32 holds to the Impulse's end.
    r.contribute({ id: 'asl.platoonMove.revealsHeld', query: 'impulse.revealsHeld', ref: 'Q&A [K33] to A12.33, D14.3 & E1.16', apply: (v, _c, env) => v || (!!platoonMoveState(env) && !platoonMoveState(env)!.dff && !platoonMoveState(env)!.waveEnded) });
    r.procedure<CzEntryHeldFn>(CZ_ENTRY_HELD, (next) => (ctx, ms, to) => {
      const st = platoonMoveState(ctx);
      const id = ms.units[0]!;
      if (!st || st.dff || !st.units.includes(id)) return next ? next(ctx, ms, to) : false;
      setState(ctx, { ...st, czHeld: { ...st.czHeld, [id]: to } });
      return true;
    });

    // D14.332: a Human Wave fills these (`asl/humanWave.ts`); alone they do what Platoon Movement does.
    r.procedure<WaveAfvDoneFn>(WAVE_AFV_DONE, (next) => (ctx) => (next ? next(ctx) : endImpulse(ctx)));
    r.procedure<WaveAfvNextFn>(WAVE_AFV_NEXT, (next) => (ctx) => (next ? next(ctx) : startImpulse(ctx)));

    // D14.331 "or vice versa": the platoon waits while the Infantry that broke off from a member finish their MPh; the
    // member taken up is put back, to act after them.
    r.procedure<AaPostponeVehiclesFn>(AA_POSTPONE_VEHICLES, (next) => (ctx, infantry) => {
      if (!platoonMoveState(ctx)) return next ? next(ctx, infantry) : false;
      stashActive(ctx);
      ctx.emit('sk1.move.state', { state: infantry });
      return true;
    });

    // A Stall the start of a member calls for is the platoon's one Stall DR (D14.21): German Vehicle Note H.
    r.on<CheckHeldEvent>({
      id: 'asl.platoonMove.held',
      event: CHECK_HELD_EVENT,
      handler(ctx, ev) {
        const st = platoonMoveState(ctx);
        if (!st) return;
        const { vehicle, kind } = ev.payload;
        const h: HeldCheck = kind === 'bog' ? { kind, vehicle, hex: ev.payload.hex!, drm: ev.payload.drm ?? 0, why: ev.payload.why ?? 'enter' } : { kind, vehicle };
        setState(ctx, { ...st, pending: [...(st.pending ?? []), h] });
      },
    });

    // A phase decision asked while the Impulse's windows run (a shot resolved, a unit gone) opens the next window instead.
    r.on<{ decision: { kind: string; id: string } }>({
      id: 'asl.platoonMove.next-window',
      event: 'decision.pushed',
      handler: (ctx, ev) => void impulseWindowAsked(ctx, DRIVER, ev.payload.decision),
    });
    // A9.222: "its Fire Lane Residual FP immediately attacks all other elements of that Impulse currently in any Location(s)
    // where that Residual FP now exists": a lane laid at a member's window attacks the other members in its Locations whose
    // window has opened (passed, or left to come back to), a DR each; those whose window has not opened yet meet it there,
    // after that Location's other Residual FP (A9.222: that is "resolved separately prior to the Fire Lane").
    r.on<{ lane: { id: string; locs: { loc: LocId }[] } }>({
      id: 'asl.platoonMove.lane',
      event: 'asl.fireLane.placed',
      handler(ctx, ev) {
        const st = platoonMoveState(ctx);
        const cur = moveState(ctx);
        if (!st?.dff || !cur) return;
        const locs = new Set(ev.payload.lane.locs.map((l) => l.loc as string));
        const late = st.units.filter((u) => u !== cur.units[0] && (!st.dff!.includes(u) || !!st.dffFired?.[u]) && !!vmsOf(st, u).hex && locs.has(vmsOf(st, u).hex!)).sort();
        if (!late.length) return;
        for (const u of late) {
          const w = windowState(ctx, u);
          if (!w?.hex) continue;
          ctx.emit('sk1.move.state', { state: w });
          fireLaneAttackAt(ctx, ev.payload.lane.id, w.hex as LocId, w.units);
        }
        ctx.emit('sk1.move.state', { state: cur });
      },
    });

    // The platoon record pruned (D14.22) while the platoon moves: its members are pruned at the Impulse's next start.
    r.on<{ phase: string }>({
      id: 'asl.platoonMove.cleanup',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase === 'MPh' && platoonMoveState(ctx)) setState(ctx, null);
      },
    });

    // D14.32: once the DEFENDER passed at the Impulse's end, the windows still to come offer no First Fire (the Impulse's
    // movers are one stack: one opportunity at all of them); what is automatic there still happens.
    r.contribute({ id: 'asl.platoonMove.passed', query: 'move.firstFireAvailable', ref: 'ASLRB D14.32', layer: 1000, when: (_c, env) => !!platoonMoveState(env)?.dffPassed, apply: () => false });

    // ---------------------------------------------------------------- actions
    // D14.32: at the Impulse's end the DEFENDER fires at the platoon's members in any order: from the open window to another
    // member's. Listed only from a window not yet left and toward one not yet left (`dffFired` records each one left), so a
    // run of switches ends.
    r.action<PlatoonWindowAction>({
      type: 'platoon.window',
      decisionKinds: [FIRST_FIRE],
      legal(env) {
        const st = platoonMoveState(env);
        const ms = moveState(env);
        if (!st?.dff || !ms || st.dffFired?.[ms.units[0]!]) return [];
        return platoonWindowsPending(env)
          .filter((v) => !st.dffFired?.[v] && !platoonWindowIllegal(env, v))
          .map((vehicle) => ({ type: 'platoon.window' as const, vehicle }));
      },
      validate: (env, a) => platoonWindowIllegal(env, a.vehicle),
      resolve(ctx, a) {
        const st = platoonMoveState(ctx)!;
        const ms = moveState(ctx)!;
        const here = ms.units[0]!;
        // The member left keeps the Residual FP that attacked it (A8.2: once), and what fired at it counts (D14.22 EX 2).
        const fired = { ...st.firedAll };
        for (const [id, n] of Object.entries(ms.firedHere)) fired[id as PieceId] = Math.max(fired[id as PieceId] ?? 0, n);
        setState(ctx, { ...st, firedAll: fired, vms: st.vms[here] ? { ...st.vms, [here]: { ...st.vms[here]!, residualDrmHere: ms.residualDrmHere } } : st.vms });
        impulseSwitchWindow(ctx, DRIVER, a.vehicle, here);
      },
    });
    // D14.32: the DEFENDER's pass at the Impulse's end is one for every member (one stack).
    r.action<PlatoonPassAction>({
      type: 'platoon.pass',
      decisionKinds: [FIRST_FIRE],
      legal: (env, d) => (platoonPassIllegal(env, d.owner) ? [] : [{ type: 'platoon.pass' as const }]),
      validate: (env, a) => platoonPassIllegal(env, a.side),
      resolve(ctx) {
        setState(ctx, { ...platoonMoveState(ctx)!, dffPassed: true });
        if (rofChoices(ctx).length) ctx.emit('sk1.rofChoice', { choices: null });
        ctx.popDecision();
        moveInternals.reAskMover(ctx);
      },
    });
    r.action<PlatoonMoveAction>({
      type: 'platoon.move',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh' || platoonMoveState(env) || moveState(env)) return [];
        const side = env.state.attacker;
        return Object.values(platoonsExt(env).list)
          .filter((rec) => rec.side === side)
          .sort((a, b) => (a.id < b.id ? -1 : 1))
          .flatMap((rec) => {
            const members = platoonMovers(env, rec.id);
            if (rec.convoy) {
              // E11.7 and the card's "some, none, or all may enter each Turn": the whole Convoy, or its lead vehicles only.
              const line = convoyLine(rec).filter((m) => members.includes(m));
              const sets = [line, ...line.slice(2, -1).map((_m, i) => line.slice(0, i + 2))].map((ms) => [...ms].sort());
              return sets.filter((ms) => ms.length >= 2 && !platoonMoveIllegal(env, side, { platoon: rec.id, members: ms })).map((ms) => ({ type: 'platoon.move' as const, platoon: rec.id, members: ms }));
            }
            if (members.length < 2 || platoonMoveIllegal(env, side, { platoon: rec.id, members })) return [];
            // D14.333: with the Infantry beneath a member in Armored Assault, plain, Double Timing or Assault Moving.
            const aas = members.flatMap((m) => {
              const units = armoredAssaultCandidates(env, m).map((p) => p.id);
              if (!units.length) return [];
              return [{}, { doubleTime: true }, { assault: true }].map((o) => ({ vehicle: m, units, ...o }) as PlatoonAa).filter((aa) => !platoonMoveIllegal(env, side, { platoon: rec.id, members, aa }));
            });
            return [{ type: 'platoon.move' as const, platoon: rec.id, members }, ...aas.map((aa) => ({ type: 'platoon.move' as const, platoon: rec.id, members, aa }))];
          });
      },
      validate: (env, a) => platoonMoveIllegal(env, a.side, a),
      resolve(ctx, a) {
        const rec = platoonRecord(ctx, a.platoon)!;
        const members = [...(a.members ?? rec.members)].sort();
        const behind = rec.members.filter((m) => !members.includes(m)).sort();
        // Q&A [K33-ARE] to D14.2 & D14.23: those that cannot move this MPh are left behind, out of the platoon, no NTC.
        if (behind.length) dropFromPlatoon(ctx, a.platoon, behind, 'behind');
        const vms: Record<PieceId, MoveState> = {};
        for (const m of members) {
          const p = pieceOf(ctx, m);
          vms[m] = { ...openVehicleMove(ctx, p, moverDef(ctx, p)!, {}), stack: `pl${a.platoon}.${ctx.state.turn}.${m}` };
        }
        if (a.aa) {
          vms[a.aa.vehicle] = { ...vms[a.aa.vehicle]!, armoredAssault: armoredAssaultRecord(ctx, a.aa.vehicle, a.aa.units, !!a.aa.doubleTime, !!a.aa.assault) };
          // Double Time's CX counter at once (A4.5).
          if (a.aa.doubleTime) for (const u of a.aa.units) if (doubleTiming({ doubleTime: true }, u)) setTags(ctx, u, { [T.cx]: true });
        }
        setState(ctx, {
          side: a.side,
          platoon: a.platoon,
          units: members,
          allowance: Object.fromEntries(members.map((m) => [m, vms[m]!.allowance[m] ?? 0])),
          spent: Object.fromEntries(members.map((m) => [m, vms[m]!.spent[m] ?? 0])),
          left: {},
          impulse: 0,
          moved: [],
          startSpent: {},
          vms,
          entered: {},
          trailAt: {},
        });
        // After the state: the members and the Infantry with them are acting, so shown to the other side as these are told
        // (A12.16 "verification of action(s) taken").
        if (a.aa) ctx.emit(ARMORED_ASSAULT_EVENT, { kind: 'start', vehicle: a.aa.vehicle, units: [...a.aa.units].sort() });
        ctx.emit('asl.platoon.moveStarted', { platoon: a.platoon, members, left: behind, ...(a.aa ? { aa: { vehicle: a.aa.vehicle, units: a.aa.units } } : {}) });
        startImpulse(ctx);
      },
    });
    r.action<PlatoonActAction>({
      type: 'platoon.act',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const st = platoonMoveState(env);
        if (!st) return [];
        return st.units.filter((u) => !platoonActIllegal(env, u)).map((vehicle) => ({ type: 'platoon.act' as const, vehicle }));
      },
      validate: (env, a) => platoonActIllegal(env, a.vehicle),
      resolve(ctx, a) {
        activate(ctx, a.vehicle);
        impulseReAsk(ctx);
      },
    });
    // The other side's Impulse Movement as he may read it (A12.1, A12.16): nothing while he sees none of its members (a Convoy
    // waiting, or moving, out of his view), else only what concerns the members he sees.
    r.redact({ id: 'asl.platoonMove.redactExt', ext: PLATOON_MOVE, redactExt: (slice, viewer, env) => redactMoveState(slice as PlatoonMoveState, viewer, env) });
    r.redact({ id: 'asl.platoonMove.redactWaiting', ext: PLATOON_WAITING_EXT, redactExt: (slice, viewer, env) => redactMoveState(slice as PlatoonMoveState, viewer, env) });
    r.event<{ state: PlatoonMoveState | null }>({
      type: PLATOON_WAITING_EVENT,
      apply(d, p) {
        if (p.state) d.ext[PLATOON_WAITING_EXT] = p.state;
        else delete d.ext[PLATOON_WAITING_EXT];
      },
    });
    r.action<ConvoyLeaveAction>({
      type: 'convoy.leave',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const st = platoonMoveState(env);
        if (!st?.units.length || st.moved.length || st.dff || !platoonRecord(env, st.platoon)?.convoy) return [];
        return st.units.filter((u) => !convoyLeaveIllegal(env, u)).map((vehicle) => ({ type: 'convoy.leave' as const, vehicle }));
      },
      validate: (env, a) => convoyLeaveIllegal(env, a.vehicle),
      resolve(ctx, a) {
        // E11.21: its leaving is a Gap; the vehicles ahead stay this Convoy, those behind wait as a new one.
        leavePlatoon(ctx, a.vehicle, 'leave');
        goSolo(ctx, a.vehicle);
      },
    });
    // The vehicle moving on its own is done: the Convoy's next Impulse, or (none left ahead of the Gap) the Convoys behind.
    r.afterAction({
      id: 'asl.platoonMove.soloDone',
      run(ctx) {
        const st = platoonWaiting(ctx);
        if (!st || moveState(ctx) || platoonMoveState(ctx)) return;
        ctx.emit(PLATOON_WAITING_EVENT, { state: null });
        const { leaving: _done, ...rest } = st;
        setState(ctx, rest);
        if (!st.units.length) endPlatoon(ctx, 'the vehicle ahead of the Gap has moved');
        else startImpulse(ctx, { again: true });
      },
    });
    r.action<PlatoonImpulseEndAction>({
      type: 'platoon.impulseEnd',
      decisionKinds: [PHASE_DECISION],
      legal: (env) => (impulseEndIllegal(env) ? [] : [{ type: 'platoon.impulseEnd' as const }]),
      validate: (env) => impulseEndIllegal(env),
      resolve(ctx) {
        const st = platoonMoveState(ctx)!;
        if (st.wave) {
          // With a Human Wave (D14.332): the AFV that have not acted spend this Impulse where they are.
          stashActive(ctx);
          setState(ctx, { ...platoonMoveState(ctx)!, moved: [...st.units] });
          ctx.proc<WaveAfvDoneFn>(WAVE_AFV_DONE)(ctx);
          return;
        }
        endImpulse(ctx);
      },
    });
    r.action<PlatoonEndAction>({
      type: 'platoon.end',
      decisionKinds: [PHASE_DECISION],
      legal: (env) => (platoonEndIllegal(env) ? [] : [{ type: 'platoon.end' as const }]),
      validate: (env) => platoonEndIllegal(env),
      resolve(ctx) {
        // A Stopped platoon spends the MP it has left in Delay, as a lone Stopped vehicle does (D2.17, `vmove.end`): a last
        // Impulse with its First Fire windows; a Non-Stopped one ends in Motion with MP unspent (D2.13, the D14.21 EX).
        const st = platoonMoveState(ctx)!;
        // With a Human Wave (D14.332): the AFV stop moving with it; it goes on alone.
        if (st.wave) {
          endPlatoon(ctx, 'declared over');
          ctx.proc<WaveAfvDoneFn>(WAVE_AFV_DONE)(ctx);
          return;
        }
        const k = Math.min(...st.units.map((u) => left(st, u)));
        if (k > 0 && st.units.every((u) => vmsOf(st, u).vehicle?.stopped && !vmsOf(st, u).halted && !!vmsOf(st, u).hex)) {
          stashActive(ctx);
          const cur = platoonMoveState(ctx)!;
          const vms = { ...cur.vms };
          for (const u of cur.units) {
            const ms = vmsOf(cur, u);
            vms[u] = { ...ms, spent: { ...ms.spent, [u]: (ms.spent[u] ?? 0) + k }, vehicle: { ...ms.vehicle, sinceTurret: ms.vehicle.sinceTurret + k, sinceBff: (ms.vehicle.sinceBff ?? 0) + k } };
          }
          ctx.emit('asl.platoon.finalDelay', { platoon: cur.platoon, mp: k });
          setState(ctx, { ...cur, vms, moved: [...cur.units], final: true });
          endImpulse(ctx);
          return;
        }
        endPlatoon(ctx, 'declared over');
      },
    });
  },
};

