import type { Action, Ctx, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { hexOfLoc, locOf, type LocId } from '../common/location';
import type { AmmoKind } from '../common/statics';
import { byId, otherSide, statics } from '../common/pieces';
import { movingInfo } from '../sk1/movement';
import { firstFireTargets, moveState } from '../sk1/moveState';
import { T, gun, isBroken, isPinned, pieceOf, setTags } from '../sk1/status';
import { pieceCovers, pieceNearestSpine } from '../sk2/arc';
import { ammoKinds, ammoStatus, defaultAmmo } from '../sk2/ammo';
import { woodsBuildingOrRubble, type OrdnanceShot } from '../sk2/ordnance';
import { coveredArc } from '../sk2/status';
import { isWreck } from '../sk3/status';
import { hiddenGunSpotAmong } from './concealment';
import { NO_FIRE, gunFireMarked, gunFiredThisTurn, isMannedGun, shotWithNmc } from './ovrReaction';
import { OVR_BEFORE, pendingOvr, resumeOvr, type OvrHoldFn, type PendingOvr } from './vehicleOvr';

/*
 * OVR Prevention (ASLRB C5.64, C5.641; C5.6, C5.63, C5.11, C2.241, C2.5), full ASL. The Starter Kit has no Overrun.
 * - C5.64: "Regardless of the number of shots a non-vehicular Gun has already taken during a Player Turn (including Intensive
 *   Fire), it is entitled to the possibility of one more Intensive Fire shot at a target in its own hex if it is about to be
 *   OVR [EXC: OVR Prevention cannot be used by a Gun with a "No IF" listing on the back of its counter; 5.63]. Immediately after
 *   the OVR MP expenditure (D7.1) is announced (but before the OVR is resolved) the Gun makes its To Hit DR vs the vehicle
 *   making the OVR, but not until its CA covers the hexside entered by the OVR vehicle": a decision of the DEFENDER's put
 *   before any other Defensive First Fire on that expenditure (`OVR_BEFORE`), one shot per Gun (`ovr.prevent`) or none
 *   (`ovr.preventPass`). The Gun turns as the shot is made (Case A for the turn, Case E within the hex: the Overrun
 *   Flowchart's notes i and o). "If a Gun has already fired from woods/building/rubble, it is not allowed to change its CA
 *   (5.11) and is not eligible for OVR Prevention vs an AFV entering its hex from outside the Gun's CA."
 * - C5.6: Intensive Fire needs a crew "not pinned, shocked, stunned" (5.63's No IF bars it in every form): a pinned crew has
 *   no C5.64 shot. C5.64's "only one set of Intensive Fire penalties" follows from the shot's one +2 and one B# -2.
 * - "The Original To Hit DR of the firing Gun also acts as a NMC vs its own manning Infantry. If the manning Infantry is pinned
 *   or broken as a result of that NMC, the To Hit attempt is voided (except for any Gun Malfunction or Low Ammo (D3.71) it may
 *   have caused) and the OVR vehicle resolves its OVR. If the NMC is passed by rolling < the manning Infantry's Morale Level,
 *   the To Hit DR is resolved vs the OVR vehicle and may possibly lessen the OVR attack (D7.11)" (`shotWithNmc`).
 * - "Regardless of the outcome of the To Hit DR, the Gun is marked with a "No Fire" counter to indicate that it may not fire
 *   again during that Player Turn—even if it is about to be OVR again" (`noFire`, refused by `ordnance.illegal`).
 * - C5.641: "A non-vehicular Gun not currently marked by a First/Final/Intensive Fire counter is subject to all the provisions
 *   of OVR Prevention when about to be OVR except that its shot is not penalized as Intensive Fire and it is not marked with a
 *   "No Fire" counter thereafter": a plain shot, marked First Fire; a pinned crew may take it, with Case D (A7.81). "All the
 *   provisions" include C5.64's EXC: no Gun with "No IF" makes it.
 * - The window opens where an eligible Gun stands, and wherever the card lets the DEFENDER hide a Gun (whether one is there or
 *   not), so its opening tells the ATTACKER nothing a hidden Gun would. Where it could hide only other units, none opens.
 * Cavalry entering a Gun's Location (A13.351): `asl/cavalryDefense.ts`.
 */

/** Decision kind: the DEFENDER's OVR Prevention shots (C5.64). */
export const OVR_PREVENTION = 'asl.ovr.prevention';
/** Event of an OVR Prevention shot declared. */
export const PREVENTION_EVENT = 'asl.ovr.preventionShot';
export type OvrPreventAction = Action & { type: 'ovr.prevent'; gun: PieceId; ammo?: AmmoKind };
export type OvrPreventPassAction = Action & { type: 'ovr.preventPass' };

/** One Gun's place in OVR Prevention: its crew, the shot it would make (C5.64 Intensive or C5.641 plain) or why not. */
export interface PreventionGun {
  gun: PieceId;
  crew: PieceId;
  /** The C5.64 Intensive Fire shot (the Gun is fire-marked), or the C5.641 plain shot. */
  intensive: boolean;
  /** The CA the Gun turns to, when it must turn. */
  ca?: number;
  why: string | null;
}

/** The DEFENDER's non-vehicular Guns in the Overrun Location and what OVR Prevention allows each (C5.64, C5.641). */
export function preventionGuns(env: QueryEnv, ovr: PendingOvr): PreventionGun[] {
  const side = otherSide(env.state, ovr.side);
  const v = env.state.pieces[ovr.vehicle];
  if (!side || !v || v.loc.kind !== 'hex' || isWreck(v)) return [];
  const out: PreventionGun[] = [];
  for (const g of Object.values(env.state.pieces).filter((p) => p.side === side && isMannedGun(env, p)).sort(byId)) {
    const crew = env.state.pieces[(g.loc as { by: PieceId }).by];
    if (!crew || crew.loc.kind !== 'hex' || locOf(env.state, crew) !== ovr.loc) continue;
    const def = gun(env, g)!;
    const intensive = gunFireMarked(g);
    const base = { gun: g.id, crew: crew.id, intensive };
    const no = (why: string): PreventionGun => ({ ...base, why });
    if (g.tags[NO_FIRE] === true) { out.push(no('The Gun is marked No Fire after an earlier OVR Prevention shot (ASLRB C5.64)')); continue; }
    if (def.noIntensive) { out.push(no(`${g.id} has "No IF" on its counter: no OVR Prevention (ASLRB C5.64, C5.63)`)); continue; }
    if (g.tags[T.malf] === true) { out.push(no(`${g.id} is malfunctioned (ASLRB C5.64)`)); continue; }
    if (isBroken(crew)) { out.push(no(`${crew.id} is broken: no OVR Prevention (ASLRB C5.64)`)); continue; }
    if (intensive && isPinned(crew)) { out.push(no(`${crew.id} is pinned: no Intensive Fire, so no OVR Prevention by a fire-marked Gun (ASLRB C5.6, C5.64)`)); continue; }
    // The CA must cover the hexside the vehicle entered by (C5.64), turning if it may (C5.11).
    const turn = caForEntry(env, g, ovr);
    if (turn === null) { out.push(no(`${g.id} cannot turn to cover the hexside the vehicle entered by (ASLRB C5.64)`)); continue; }
    if (turn !== undefined && gunFiredThisTurn(g) && woodsBuildingOrRubble(env, hexOfLoc(ovr.loc))) {
      out.push(no(`${g.id} has fired from woods/building/rubble: it may not change its CA, and the vehicle entered from outside it (ASLRB C5.64, C5.11)`));
      continue;
    }
    out.push({ ...base, ...(turn !== undefined ? { ca: turn } : {}), why: null });
  }
  return out;
}

/** The CA a Gun turns to so that it covers the hexside the Overrunning vehicle entered by: undefined if it already does, null if none. */
function caForEntry(env: QueryEnv, g: Piece, ovr: PendingOvr): number | null | undefined {
  const map = statics(env).map;
  const hex = hexOfLoc(ovr.loc);
  // The hex the Overrun entered from (`PendingOvr.from`, as its hexside TEM uses), else the move's last hex.
  const ms = moveState(env);
  const prior = ovr.from ?? ms?.from;
  const from = prior && prior !== hex ? prior : null;
  const at = map.hex(hex)?.cube;
  const aim = from ? (map.hex(from) ?? map.offboardHex(from))?.cube : null;
  if (!at || !aim || !from) return undefined;
  const ca = coveredArc(g);
  if (pieceCovers(env, g.id, at, ca, aim, from)) return undefined;
  return pieceNearestSpine(env, g.id, at, ca, aim, from);
}

/** The shots `ovr.prevent` offers a Gun: each ammunition kind it can fire now. */
function preventionShots(env: QueryEnv, ovr: PendingOvr, pg: PreventionGun): OrdnanceShot[] {
  const g = pieceOf(env, pg.gun);
  const def = gun(env, g)!;
  const kinds = ammoKinds(def).filter((k) => k !== 'CANISTER' && ammoStatus(env, g, def, k).available);
  const dflt = defaultAmmo(env, g, def);
  return (kinds.length ? kinds : [dflt]).map((ammo) => ({
    weapon: pg.gun,
    target: ovr.loc,
    targetType: 'VTT' as const,
    targetUnit: ovr.vehicle,
    ...(pg.ca !== undefined ? { ca: pg.ca } : {}),
    ...(pg.intensive ? { intensive: true } : {}),
    ...(ammo !== dflt ? { ammo } : {}),
  }));
}

/** Open OVR Prevention for the Overrun just declared: true when the DEFENDER is asked. */
function openPrevention(ctx: Ctx, ovr: PendingOvr): boolean {
  const side = otherSide(ctx.state, ovr.side);
  if (!side) return false;
  const guns = preventionGuns(ctx, ovr);
  // Only a Gun's crew makes the shot (C5.64): where the card could let the side hide a Gun the window opens whether one is
  // there or not; a Location where it could hide only other units opens none (no hidden unit there could answer it).
  if (!guns.some((g) => !g.why) && !hiddenGunSpotAmong(ctx, side, [ovr.loc])) return false;
  const top = ctx.state.decisions[ctx.state.decisions.length - 1];
  if (top?.kind === 'phase') ctx.popDecision(top.id);
  ctx.pushDecision({ kind: OVR_PREVENTION, owner: side, deadlineClass: 'interrupt', data: { vehicle: ovr.vehicle, hex: ovr.loc } });
  return true;
}

/** Why `a` may not be made now, or null. */
function preventIllegal(env: QueryEnv, a: { gun: PieceId; ammo?: AmmoKind; side: SideId }): string | null {
  const o = pendingOvr(env);
  if (!o || o.phase !== 'before') return 'No Overrun is about to be resolved';
  const pg = preventionGuns(env, o).find((g) => g.gun === a.gun);
  if (!pg) return `${a.gun} is no Gun of yours in the Overrun Location (ASLRB C5.64)`;
  if (pieceOf(env, a.gun).side !== a.side) return `${a.gun} is not yours`;
  if (pg.why) return pg.why;
  if (a.ammo !== undefined && !preventionShots(env, o, pg).some((s) => (s.ammo ?? defaultAmmo(env, pieceOf(env, a.gun), gun(env, pieceOf(env, a.gun))!)) === a.ammo)) return `${a.gun} cannot fire that ammunition now`;
  return null;
}

export const aslOvrPreventionModule: RuleModule = {
  id: 'asl.ovrPrevention',
  ref: 'ASLRB C5.64, C5.641',
  summary: 'OVR Prevention: one more To Hit shot by a Gun about to be overrun, its NMC, the No Fire counter.',
  requires: ['asl.vehicleOvr', 'asl.ovrReaction'],
  install(r) {
    r.event<{ gun: PieceId; crew: PieceId; vehicle: PieceId; intensive: boolean; ca?: number }>({ type: PREVENTION_EVENT, apply() {} });
    r.procedure<OvrHoldFn>(OVR_BEFORE, (next) => (ctx, ovr) => (next?.(ctx, ovr) ? true : openPrevention(ctx, ovr)));
    r.action<OvrPreventAction>({
      type: 'ovr.prevent',
      decisionKinds: [OVR_PREVENTION],
      legal(env, d) {
        const o = pendingOvr(env);
        if (!o || o.phase !== 'before') return [];
        const done = (d.data as { done?: PieceId[] }).done ?? [];
        return preventionGuns(env, o)
          .filter((g) => !g.why && !done.includes(g.gun))
          .flatMap((g) => preventionShots(env, o, g).map((s) => ({ type: 'ovr.prevent' as const, gun: g.gun, ...(s.ammo !== undefined ? { ammo: s.ammo } : {}) })));
      },
      validate: (env, a, d) => (((d.data as { done?: PieceId[] }).done ?? []).includes(a.gun) ? `${a.gun} has made its OVR Prevention shot (ASLRB C5.64)` : preventIllegal(env, a)),
      resolve(ctx, a, d) {
        const o = pendingOvr(ctx)!;
        const pg = preventionGuns(ctx, o).find((g) => g.gun === a.gun)!;
        const shot = preventionShots(ctx, o, pg).find((s) => s.ammo === a.ammo) ?? preventionShots(ctx, o, pg)[0]!;
        const ms = moveState(ctx);
        ctx.emit(PREVENTION_EVENT, { gun: pg.gun, crew: pg.crew, vehicle: o.vehicle, intensive: pg.intensive, ...(pg.ca !== undefined ? { ca: pg.ca } : {}) });
        // A C5.641 shot is an ordinary Defensive First Fire shot; a C5.64 one an Intensive Fire shot.
        shotWithNmc(ctx, shot, pg.intensive ? 'subsequentFirst' : 'first', `OVR Prevention To Hit ${pg.gun}`, ms ? { moving: firstFireTargets(ctx, ms), movingInfo: movingInfo(ctx, ms) } : {}, 'C5.64');
        if (pg.intensive && ctx.state.pieces[pg.gun]) setTags(ctx, pg.gun, { [NO_FIRE]: true });
        // One shot per Gun; others may still shoot. The window closes when none is left.
        ctx.popDecision(d.id);
        const cur = pendingOvr(ctx);
        const done = [...(((d.data as { done?: PieceId[] }).done) ?? []), pg.gun].sort();
        if (cur && cur.phase === 'before' && !ctx.state.result && preventionGuns(ctx, cur).some((g) => !g.why && !done.includes(g.gun))) {
          ctx.pushDecision({ kind: OVR_PREVENTION, owner: d.owner, deadlineClass: 'interrupt', data: { ...d.data, done } });
          return;
        }
        if (!ctx.state.result) resumeOvr(ctx);
      },
    });
    r.action<OvrPreventPassAction>({
      type: 'ovr.preventPass',
      decisionKinds: [OVR_PREVENTION],
      legal: () => [{ type: 'ovr.preventPass' }],
      resolve(ctx, _a, d) {
        ctx.popDecision(d.id);
        resumeOvr(ctx);
      },
    });
    // A clock running out, or the side's standing order to pass Defensive First Fire, passes it (as the Reaction window's does).
    r.autoResolver({
      id: 'asl.ovr.prevention-timeout',
      decisionKind: OVR_PREVENTION,
      resolve: (env, d, reason) => (reason === 'timeout' || (env.state.ext['sk1.orders'] as Record<SideId, string> | undefined)?.[d.owner] === 'pass' ? { type: 'ovr.preventPass' } : null),
    });
  },
};
