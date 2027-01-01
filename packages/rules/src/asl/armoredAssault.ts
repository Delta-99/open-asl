import type { Action, Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, defOf, isPersonnelDef, isVehicleDef } from '../common/pieces';
import type { VehicleDef } from '../common/statics';
import { hexOfLoc, isGroundLoc, locKey, locationAt, type LocId } from '../common/location';
import { PHASE_DECISION } from '../common/turn';
import { moveState } from '../sk1/moveState';
import { MOVE_BYPASS, MOVE_ENTERED, MOVE_FINISH, doubleTiming, mfCtx, moveInternals, type ArmoredAssaultState, type MoveBypassFn, type MoveEnteredFn, type MoveFinishFn, type MoveState } from '../sk1/movement';
import { T, isBroken, isPinned, mmc, setTags, smc } from '../sk1/status';
import { inMotion, isWreck } from '../sk3/status';
import { startVehicle } from '../sk3/vehicleMove';
import { EWD_ARMORED_ASSAULT, earlyWarDoctrine } from './nationality';
import { platoonOf } from './platoons';

/*
 * Armored Assault (ASLRB D9.31; full ASL only): "Infantry may take advantage of the +1 TEM afforded by a friendly AFV in the
 * same hex to move in a combined stack with that AFV, provided they begin their MPh beneath that AFV. If Infantry move in a
 * stack with the AFV, that AFV cannot move farther than if it were accompanied by that same Infantry throughout the move—even
 * if that Infantry fails to end its MPh in the same hex with the AFV. Infantry moving with an AFV across otherwise Open Ground
 * is not subject to FFMO but is subject to FFNAM (unless Assault Movement is declared) and +1 for the AFV for a combined DRM of
 * 0. A Stopped AFV continues to provide the +1 TEM during the DFPh to the units that moved with it."
 *
 * - `move.armoredAssault { vehicle, units, doubleTime? }`: before either has moved, unmoved Good Order Infantry in the AFV's
 *   ground Location (in its obstacle or in Bypass: Q&A [K33] to D9.31, "beneath") start the AFV's move with it. Their MF are
 *   worked out as for an Infantry move of their own (leader bonus, Double Time and its CX). One Infantry stack per AFV (Q&A to
 *   A4.2, D9.31 & D14.2). The AFV's start MP is no Defensive First Fire opportunity against them (Q&A to A8.1 & D9.31).
 * - Each hex the AFV enters (normally or in VBM, Q&A to D2.3 & D9.31) they enter with it, each paying its own Infantry MF
 *   cost (along the road where a road hexside is crossed: Q&A to D9.31 "can an AFV not use the road, but the Infantry use
 *   it? Yes"). A unit without the MF, or broken or pinned by Defensive First Fire, stays behind and its MPh is over.
 * - `cap`: the AFV may not enter a hex that would take the Infantry with the most MF (the leader's 6, Q&A to D9.31) past
 *   their MF, followed along its own path even after they have left it (D9.31 EX; Q&A to D9.31: a CX stack with 8 MF in P5
 *   after the tank's 9 MP cannot take it to P4).
 * - The Infantry are Defensive First Fire targets with the AFV (`firstFireTargets`), with FFNAM and no FFMO (`movingInfo`),
 *   and the +1 of the moving AFV (`vehicle.coverDespiteMotion`, D9.3 EXC "Armored Assault"). Q&A to A8.3 & D9.31: "the AFV
 *   spends three MP to enter a hex but the Infantry spends only one. Having First Fired once, may an enemy unit fire again at
 *   the same moving stack? Yes, but the second shot could only affect the AFV": each of them is attacked by a firer no more
 *   times than the MF it has spent in the Location (`mfHere`, `firstFireShotTargets`), the AFV as its MP allow.
 * - `assault`: Assault Movement declared with it (A4.61; D9.31 "subject to FFNAM (unless Assault Movement is declared)"): no
 *   FFNAM while one of them is unbroken (A4.61: one broken by Defensive First Fire no longer uses it); the Infantry move one
 *   hex at most without using all their MF, so the AFV may enter one hex only and no hex that would take all of theirs; with
 *   Double Time, never (A4.61). Concealment: Infantry with the AFV keep "?" in Open Ground (Q&A to A12.14, A12.141 & D9.31:
 *   a concealed unit combining Assault Movement with Armored Assault to enter an Open Ground hex does not lose it).
 * - Double Time declared on the way (A4.5 EXC; the D9.31 EX: "had the squad declared Double Time upon entering the building
 *   to gain one extra MF, the Tiger could get to R1 but no farther"): `move.doubleTime` by Infantry with the AFV, or by those
 *   that broke off to move first (D14.331), gives one MF more and raises the cap with it (`asl/doubleTime.ts`).
 * - `move.armoredAssault.leave { units, wait }`: they leave the combined stack (A4.2): `wait` to go on alone with the MF left
 *   once the AFV's move is over (Q&A to D8.2 & D9.31), else ending their MPh where they are; `postpone: 'vehicles'` "or vice
 *   versa" (D14.331): they finish their MPh first, the AFV (its platoon, `AA_POSTPONE_VEHICLES`) after them.
 * - The AFV's move over: those still with it end their MPh too, marked `armoredAssaulted` with its id. They keep its +1 while
 *   it is in their Location and not in Motion (the DFPh, D9.31; Q&A to D9.31: broken units too, none if it ended in Motion).
 *   The tag is gone when the next Player Turn begins.
 * - A25.212 Early War Doctrine: "Russian units may not use Armored Assault".
 * - Search (Q&A to A4.8, A12.152 & D9.31: "Yes, but the AFV must end its MPh with the searchers"): the Infantry with the AFV
 *   Search as a moving Infantry stack does (`asl/search.ts`), the MF theirs on this record (`spendInPlaceArmoredAssault`), and
 *   the AFV's move ends there with theirs.
 * Not built: Passengers (D6), bicycles (D15.8) and Human Wave with it (D14.332).
 * - D14.33: a platoon member's Armored Assault is its platoon's Impulse Movement (`asl/platoonMove.ts`, `platoon.move { aa }`);
 *   alone it is refused.
 */

export const ARMORED_ASSAULTED = 'armoredAssaulted';
/** `doubleTime` or `assault` (Assault Movement, A4.61), never both: the Infantry's own declaration at the start of their MPh. */
export type ArmoredAssaultAction = Action & { type: 'move.armoredAssault'; vehicle: PieceId; units: PieceId[]; doubleTime?: boolean; assault?: boolean };
/**
 * `wait`: the Infantry go on alone later with the MF left; `postpone: 'vehicles'` (with `wait`): "or vice versa" (D14.331),
 * the Infantry finish their MPh first and the AFV (its platoon) after them.
 */
export type ArmoredAssaultLeaveAction = Action & { type: 'move.armoredAssault.leave'; units: PieceId[]; wait?: boolean; postpone?: 'vehicles' };
/** Procedure asked when the AFV postpones its MPh for the Infantry that broke off (D14.331): true when a module took it (a platoon). */
export const AA_POSTPONE_VEHICLES = 'asl.armoredAssault.postponeVehicles';
export type AaPostponeVehiclesFn = (ctx: Ctx, infantry: MoveState) => boolean;
export const ARMORED_ASSAULT_EVENT = 'asl.armoredAssault';

const isAfv = (env: QueryEnv, p: Piece) => {
  const d = defOf(env, p);
  return isVehicleDef(d) && !(d as VehicleDef).unarmored;
};
const isInfantry = (env: QueryEnv, p: Piece) => isPersonnelDef(defOf(env, p));
const beneath = (p: Piece, v: Piece) => p.loc.kind === 'hex' && v.loc.kind === 'hex' && p.loc.hex === v.loc.hex && !p.loc.level && !p.loc.sub;

/** The Infantry of `vehicle`'s side that could Armored Assault with it now: unmoved, beneath it (D9.31). */
export function armoredAssaultCandidates(env: QueryEnv, vehicle: PieceId): Piece[] {
  const v = env.state.pieces[vehicle];
  if (!v) return [];
  return Object.values(env.state.pieces)
    .filter((p) => p.side === v.side && p.id !== v.id && isInfantry(env, p) && beneath(p, v) && !p.tags[T.moved] && !isBroken(p) && !isPinned(p) && p.tags['berserk'] !== true)
    .sort(byId);
}

/** Why `vehicle` may not Armored Assault with `units` now (D9.31, A25.212), or null. */
export function armoredAssaultIllegal(env: QueryEnv, vehicle: PieceId, units: PieceId[], doubleTime = false, opts: { platoon?: boolean; assault?: boolean } = {}): string | null {
  if (env.state.phase !== 'MPh') return 'Armored Assault is a Movement Phase move (ASLRB D9.31)';
  if (moveState(env)) return 'Finish moving the current stack first';
  const v = env.state.pieces[vehicle];
  if (!v || v.side !== env.state.attacker || v.loc.kind !== 'hex') return 'No such vehicle of yours on the map';
  if (!isAfv(env, v) || isWreck(v)) return 'Only an AFV shelters Infantry in Armored Assault (ASLRB D9.31)';
  if (earlyWarDoctrine(env, v.side)) return EWD_ARMORED_ASSAULT;
  // "The only forms of Impulse Movement that can be combined with Armored Assault are Human Wave ... and Platoon Movement"
  // (D14.33): a platoon member's Armored Assault is its platoon's (`platoon.move { aa }`), which has checked its start.
  if (!opts.platoon && platoonOf(env, vehicle)) return "A platoon member Armored Assaults only in its platoon's Impulse Movement (ASLRB D14.33)";
  const cannot = opts.platoon ? null : env.query('vehicle.cannotStart', { vehicle }, null);
  if (cannot) return cannot;
  if (!units.length) return 'Choose the Infantry that move with it';
  const ok = new Set(armoredAssaultCandidates(env, vehicle).map((p) => p.id));
  for (const u of units) {
    const p = env.state.pieces[u];
    if (!p || p.side !== v.side || !isInfantry(env, p)) return `${u} is no Infantry of yours`;
    if (!beneath(p, v)) return `${u} does not begin its MPh beneath the AFV (ASLRB D9.31)`;
    if (!ok.has(u)) return `${u} cannot move now`;
  }
  return env.query('move.cannotStart', { units, doubleTime, assault: !!opts.assault }, null);
}

/**
 * The Armored Assault record of `units` starting their MPh beneath `vehicle` (D9.31): their MF as for an Infantry move of their
 * own (leader bonus, Double Time), the cap set by the one with the most MF.
 */
export function armoredAssaultRecord(ctx: QueryEnv, vehicle: PieceId, units: PieceId[], doubleTime = false, assault = false): ArmoredAssaultState {
  const sorted = [...units].sort();
  const dt = { doubleTime };
  const allowance: Record<PieceId, number> = {};
  for (const u of sorted) allowance[u] = ctx.query('unit.mf', mfCtx(dt, u, sorted), 0);
  const leaderBonus = sorted.filter((u) => mmc(ctx, ctx.state.pieces[u]!) && sorted.some((l) => l !== u && !!smc(ctx, ctx.state.pieces[l]!) && ctx.query('move.leaderBonusFrom', { leader: l, unit: u }, true)));
  const capUnit = [...sorted].sort((x, y) => (allowance[y] ?? 0) - (allowance[x] ?? 0) || (x < y ? -1 : 1))[0]!;
  const v = ctx.state.pieces[vehicle]!;
  return { afv: vehicle, units: sorted, hex: (v.loc as { hex: HexId }).hex, allowance, spent: Object.fromEntries(sorted.map((u) => [u, 0])), leaderBonus, doubleTime, capUnit, cap: allowance[capUnit] ?? 0, capSpent: 0, ...(assault ? { assault: true as const } : {}), mfHere: {} };
}

/** What the Infantry would pay to go with the AFV from `from` into `to`: its own MF cost (A4.1), along the road where it runs. */
function infantryCost(env: QueryEnv, ms: MoveState, unit: PieceId, from: HexId, toLoc: LocId, bypass = false): number {
  // Beneath a bridge (ASLRB B6.4) the Infantry go where the AFV goes, at that Location's cost, along no road.
  const to = hexOfLoc(toLoc);
  const sub = !isGroundLoc(toLoc);
  const viaRoad = !sub && moveInternals.roadSideTo(env, { ...ms, hex: from, level: undefined, sub: undefined }, to);
  const cost = env.query('move.cost', { unit, from, to, viaRoad, ...(sub ? { loc: toLoc } : {}) }, 0);
  // With the AFV in VBM they may Bypass too, at the Open Ground hexside's 1 MF (A4.3), or enter the obstacle (Q&A to D2.3 & D9.31).
  return bypass ? Math.min(cost, 1) : cost;
}

/** Why the AFV may not enter `to` with the Infantry's MF spent (D9.31 "cannot move farther"), or null. */
export function armoredAssaultCapRefusal(env: QueryEnv, ms: MoveState, to: LocId, bypass = false): string | null {
  const aa = ms.armoredAssault;
  if (!aa || !ms.hex || hexOfLoc(to) === ms.hex) return null;
  const cost = infantryCost(env, ms, aa.capUnit, ms.hex, to, bypass);
  // With Assault Movement the Infantry move one Location at most, without using all their MF (A4.61): no farther for the AFV.
  if (aa.assault && aa.capSpent > 0) return 'With Assault Movement its Infantry could have gone one hex only, so the AFV goes no farther (ASLRB A4.61, D9.31)';
  if (aa.assault && aa.capSpent + cost >= aa.cap - 1e-9) return `With Assault Movement its Infantry could not have used all their MF: ${aa.cap - aa.capSpent} MF, ${cost} needed (ASLRB A4.61, D9.31)`;
  return aa.capSpent + cost > aa.cap + 1e-9 ? `The AFV may go no farther than its Armored Assault Infantry could have gone with it: ${aa.cap - aa.capSpent} MF left, ${cost} needed (ASLRB D9.31)` : null;
}

function setAa(ctx: Ctx, aa: ArmoredAssaultState | undefined) {
  const ms = moveState(ctx);
  if (!ms) return;
  const next: MoveState = { ...ms };
  if (aa) next.armoredAssault = aa;
  else delete next.armoredAssault;
  ctx.emit('sk1.move.state', { state: next });
}

/** Of `units`, those that declared Double Time during the Armored Assault (A4.5 EXC; the AFV's move record holds them). */
const lateDtOf = (env: QueryEnv, units: PieceId[]): PieceId[] => (moveState(env)?.lateDt ?? []).filter((u) => units.includes(u));

/** Units leaving the combined stack: `wait` to move on alone after the AFV, else their MPh is over (A4.2, D9.31). */
function leave(ctx: Ctx, aa: ArmoredAssaultState, units: PieceId[], wait: boolean, announce = true): ArmoredAssaultState {
  const going = units.filter((u) => aa.units.includes(u)).sort();
  if (!going.length) return aa;
  const v = ctx.state.pieces[aa.afv];
  const live = going.filter((u) => ctx.state.pieces[u]?.loc.kind === 'hex');
  const movers = wait ? live.filter((u) => { const p = ctx.state.pieces[u]!; return !isBroken(p) && !isPinned(p) && (aa.allowance[u] ?? 0) - (aa.spent[u] ?? 0) > 0; }) : [];
  for (const u of live.filter((x) => !movers.includes(x))) {
    setTags(ctx, u, { [T.moved]: true });
    // Left where the AFV still stands, they keep its +1 there (D9.31).
    const p = ctx.state.pieces[u]!;
    if (v && beneath(p, v)) setTags(ctx, u, { [ARMORED_ASSAULTED]: aa.afv });
  }
  if (movers.length) {
    const first = ctx.state.pieces[movers[0]!]!;
    const waiting: MoveState = {
      units: movers,
      hex: first.loc.kind === 'hex' ? first.loc.hex : null,
      off: null,
      allowance: Object.fromEntries(movers.map((u) => [u, aa.allowance[u] ?? 0])),
      spent: Object.fromEntries(movers.map((u) => [u, aa.spent[u] ?? 0])),
      started: movers,
      doubleTime: aa.doubleTime,
      // Assault Movement declared with the AFV stays theirs (A4.61: "cannot be voluntarily voided"): one Location at most.
      assault: !!aa.assault,
      ...(lateDtOf(ctx, movers).length ? { lateDt: lateDtOf(ctx, movers) } : {}),
      hexesEntered: 1,
      roadOnly: false,
      viaRoad: false,
      mfHere: 0,
      firedHere: {},
      residualDrmHere: null,
      smokeTried: false,
      leaderBonus: aa.leaderBonus.filter((u) => movers.includes(u)),
      from: null,
    };
    const stacks = (ctx.state.ext['sk1.move.waiting'] as MoveState[] | undefined) ?? [];
    ctx.emit('sk1.move.waiting', { stacks: [...stacks, waiting] });
  }
  if (announce) ctx.emit(ARMORED_ASSAULT_EVENT, { kind: wait && movers.length ? 'split' : 'stop', vehicle: aa.afv, units: going });
  return { ...aa, units: aa.units.filter((u) => !going.includes(u)) };
}

/**
 * Before the AFV's Overrun entry (D7.1; Q&A [K33] to D7 & D9.31: the Infantry "would not ordinarily be able to enter the
 * enemy-occupied Location during the MPh"): the Infantry leave the combined stack where they are and may go on alone once
 * the AFV's move is over (A4.2). The moving state is returned for the entry to go on with.
 */
export function armoredAssaultLeaveForOvr(ctx: Ctx): MoveState | null {
  const ms = moveState(ctx);
  const aa = ms?.armoredAssault;
  if (!ms || !aa || ms.units[0] !== aa.afv || !aa.units.length) return null;
  setAa(ctx, leave(ctx, aa, aa.units, true));
  return moveState(ctx) ?? null;
}

/** After the AFV has stepped: the Infantry go with it into its hex, or stay behind (D9.31). */
function follow(ctx: Ctx) {
  const ms = moveState(ctx);
  let aa = ms?.armoredAssault;
  if (!ms || !aa || ms.units[0] !== aa.afv) return;
  const v = ctx.state.pieces[aa.afv];
  if (!v || v.loc.kind !== 'hex') return;
  const to = v.loc.hex;
  if (to === aa.hex) return;
  // The AFV's Location: beneath a bridge (ASLRB B6.4) its Infantry go beneath it too.
  const toLoc = locKey(v.loc);
  const from = aa.hex;
  // The cap follows the AFV's path whoever is still with it.
  const vbm = !!ms.bypass && ms.bypass.hex === to;
  const capSpent = aa.capSpent + infantryCost(ctx, ms, aa.capUnit, from, toLoc, vbm);
  const behind: PieceId[] = [];
  const going: PieceId[] = [];
  const spent = { ...aa.spent };
  const mfHere: Record<PieceId, number> = {};
  for (const u of aa.units) {
    const p = ctx.state.pieces[u];
    if (!p || p.loc.kind !== 'hex') continue;
    const cost = infantryCost(ctx, ms, u, from, toLoc, vbm);
    const left = (aa.allowance[u] ?? 0) - (spent[u] ?? 0);
    // Assault Movement never uses all the unit's MF (A4.61).
    if (isBroken(p) || isPinned(p) || p.tags['berserk'] === true || left < cost - 1e-9 || (aa.assault && left <= cost + 1e-9)) behind.push(u);
    else {
      going.push(u);
      spent[u] = (spent[u] ?? 0) + cost;
      mfHere[u] = cost;
    }
  }
  if (behind.length) aa = leave(ctx, aa, behind, false);
  for (const u of going) ctx.emit('piece.moved', { id: u, loc: locationAt(toLoc) });
  if (going.length) ctx.emit(ARMORED_ASSAULT_EVENT, { kind: 'enter', vehicle: aa.afv, units: going, hex: to });
  setAa(ctx, { ...aa, units: going, spent, hex: to, capSpent, exposed: true, mfHere });
}

/** The AFV's move is over: those still with it end their MPh, with its +1 while it stays Stopped by them (D9.31). */
function finish(ctx: Ctx) {
  const ms = moveState(ctx);
  const aa = ms?.armoredAssault;
  if (!aa) return;
  const v = ctx.state.pieces[aa.afv];
  for (const u of aa.units) {
    const p = ctx.state.pieces[u];
    if (!p || p.loc.kind !== 'hex') continue;
    setTags(ctx, u, { [T.moved]: true, ...(v && beneath(p, v) ? { [ARMORED_ASSAULTED]: aa.afv } : {}) });
  }
}

export const aslArmoredAssaultModule: RuleModule = {
  id: 'asl.armoredAssault',
  ref: 'ASLRB D9.31',
  summary: 'Armored Assault: Infantry beneath an AFV move with it as one stack, with its +1 and no FFMO; the AFV goes no farther than they could.',
  requires: ['asl.afvCover', 'asl.nationality'],
  install(r) {
    r.event<{ kind: 'start' | 'enter' | 'stop' | 'split' | 'postpone'; vehicle: PieceId; units: PieceId[]; hex?: HexId }>({ type: ARMORED_ASSAULT_EVENT, apply() {} });

    r.action<ArmoredAssaultAction>({
      type: 'move.armoredAssault',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh' || moveState(env)) return [];
        const out: Omit<ArmoredAssaultAction, 'side' | 'decisionId'>[] = [];
        for (const v of Object.values(env.state.pieces).filter((p) => p.side === env.state.attacker && p.loc.kind === 'hex' && isAfv(env, p)).sort(byId)) {
          const units = armoredAssaultCandidates(env, v.id).map((p) => p.id);
          if (!units.length || armoredAssaultIllegal(env, v.id, units)) continue;
          out.push({ type: 'move.armoredAssault', vehicle: v.id, units });
          // With Double Time or Assault Movement (A4.5, A4.61), where they may.
          if (!armoredAssaultIllegal(env, v.id, units, true)) out.push({ type: 'move.armoredAssault', vehicle: v.id, units, doubleTime: true });
          if (!armoredAssaultIllegal(env, v.id, units, false, { assault: true })) out.push({ type: 'move.armoredAssault', vehicle: v.id, units, assault: true });
        }
        return out;
      },
      validate: (env, a) => armoredAssaultIllegal(env, a.vehicle, a.units, !!a.doubleTime, { assault: !!a.assault }),
      resolve(ctx, a) {
        const units = [...a.units].sort();
        const dt = { doubleTime: !!a.doubleTime };
        const aa = armoredAssaultRecord(ctx, a.vehicle, units, dt.doubleTime, !!a.assault);
        for (const u of units) if (doubleTiming(dt, u)) setTags(ctx, u, { [T.cx]: true });
        ctx.emit(ARMORED_ASSAULT_EVENT, { kind: 'start', vehicle: a.vehicle, units });
        // The AFV starts (its start MP and any Mechanical Reliability DR); the Infantry are not yet exposed by it.
        startVehicle(ctx, a.vehicle);
        const ms = moveState(ctx);
        if (!ms || ms.units[0] !== a.vehicle || ms.halted) {
          // It could not get going: the Infantry have not moved and may still move on their own.
          for (const u of units) if (doubleTiming(dt, u)) setTags(ctx, u, { [T.cx]: null });
          return;
        }
        setAa(ctx, aa);
      },
    });

    r.procedure<AaPostponeVehiclesFn>(AA_POSTPONE_VEHICLES, (next) => (ctx, infantry) => next?.(ctx, infantry) ?? false);
    r.action<ArmoredAssaultLeaveAction>({
      type: 'move.armoredAssault.leave',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const aa = moveState(env)?.armoredAssault;
        if (!aa || !aa.units.length) return [];
        return [
          { type: 'move.armoredAssault.leave', units: [...aa.units], wait: true },
          { type: 'move.armoredAssault.leave', units: [...aa.units], wait: true, postpone: 'vehicles' as const },
          { type: 'move.armoredAssault.leave', units: [...aa.units], wait: false },
        ];
      },
      validate(env, a) {
        const aa = moveState(env)?.armoredAssault;
        if (!aa) return 'No Armored Assault is under way';
        if (!a.units.length || !a.units.every((u) => aa.units.includes(u))) return 'Those units are not moving with the AFV';
        if (a.postpone === 'vehicles' && !a.wait) return 'The Infantry move first only if they go on (ASLRB D14.331)';
        if (a.postpone === 'vehicles' && a.units.length !== aa.units.length) return 'The AFV waits only when all its Infantry break off (ASLRB D14.331)';
        return null;
      },
      resolve(ctx, a) {
        const ms = moveState(ctx)!;
        const before = ((ctx.state.ext['sk1.move.waiting'] as MoveState[] | undefined) ?? []).length;
        // D14.331 "or vice versa": a break-off whose Infantry then move first is announced once, as such.
        const postpone = a.postpone === 'vehicles';
        const aa = leave(ctx, ms.armoredAssault!, a.units, !!a.wait, !postpone);
        setAa(ctx, aa);
        const stacks = (ctx.state.ext['sk1.move.waiting'] as MoveState[] | undefined) ?? [];
        if (postpone && stacks.length <= before) ctx.emit(ARMORED_ASSAULT_EVENT, { kind: 'split', vehicle: aa.afv, units: [...a.units].sort() });
        // The Infantry that broke off finish their MPh first; the AFV waits.
        if (postpone && stacks.length > before) {
          const infantry = stacks[stacks.length - 1]!;
          ctx.emit('sk1.move.waiting', { stacks: stacks.slice(0, -1) });
          if (!ctx.proc<AaPostponeVehiclesFn>(AA_POSTPONE_VEHICLES)(ctx, infantry)) {
            const afv = moveState(ctx)!;
            ctx.emit('sk1.move.waiting', { stacks: [afv, ...((ctx.state.ext['sk1.move.waiting'] as MoveState[] | undefined) ?? [])] });
            ctx.emit('sk1.move.state', { state: infantry });
          }
          ctx.emit(ARMORED_ASSAULT_EVENT, { kind: 'postpone', vehicle: aa.afv, units: [...a.units].sort() });
        }
        moveInternals.reAskMover(ctx);
      },
    });

    // The AFV's cap (D9.31).
    r.contribute({
      id: 'asl.armoredAssault.cap',
      query: 'vehicle.stepIllegal',
      ref: 'ASLRB D9.31',
      layer: 300,
      apply: (v, { ms, to, loc }, env) => v ?? armoredAssaultCapRefusal(env, ms, loc ?? to),
    });
    r.contribute({
      id: 'asl.armoredAssault.capVbm',
      query: 'move.bypassIllegal',
      ref: 'ASLRB D9.31',
      layer: 300,
      apply: (v, { ms, to, bypass }, env) => v ?? (bypass && ms.armoredAssault ? armoredAssaultCapRefusal(env, ms, hexOfLoc(to), true) : null),
    });
    r.contribute({
      id: 'asl.armoredAssault.capVbmSteps',
      query: 'move.bypassSteps',
      ref: 'ASLRB D9.31',
      layer: 300,
      apply: (v, { ms }, env) => (ms.armoredAssault ? v.filter((x) => !armoredAssaultCapRefusal(env, ms, hexOfLoc(x.to), true)) : v),
    });

    r.procedure<MoveEnteredFn>(MOVE_ENTERED, (next) => (ctx, ms) => {
      next?.(ctx, ms);
      follow(ctx);
    });
    r.procedure<MoveBypassFn>(MOVE_BYPASS, (next) => (ctx, ms, to, bypass, cost) => {
      next?.(ctx, ms, to, bypass, cost);
      follow(ctx);
    });
    r.procedure<MoveFinishFn>(MOVE_FINISH, (next) => (ctx) => {
      finish(ctx);
      next?.(ctx);
    });

    // The +1 of the AFV they move with, and of the Stopped AFV in the DFPh (D9.3 EXC, D9.31).
    r.contribute({
      id: 'asl.armoredAssault.cover',
      query: 'vehicle.coverDespiteMotion',
      ref: 'ASLRB D9.3, D9.31',
      apply(v, { unit, vehicle: id }, env) {
        if (v) return v;
        const aa = moveState(env)?.armoredAssault;
        if (aa?.afv === id && aa.units.includes(unit)) return true;
        const p = env.state.pieces[unit];
        const afv = env.state.pieces[id];
        return !!p && !!afv && p.tags[ARMORED_ASSAULTED] === id && !inMotion(afv) && !isWreck(afv);
      },
    });

    r.on({
      id: 'asl.armoredAssault.clear',
      event: 'turn.playerTurn',
      handler(ctx) {
        for (const p of Object.values(ctx.state.pieces).sort(byId)) if (p.tags[ARMORED_ASSAULTED] !== undefined) setTags(ctx, p.id, { [ARMORED_ASSAULTED]: null });
      },
    });
  },
};
