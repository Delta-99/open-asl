import { cubeDistance, type Action, type Ctx, type HexId, type Piece, type PieceId, type QueryEnv, type RuleModule, type SideId } from '@asl/engine';
import { hiddenFrom, redactUnseenMembers } from '../sk1/known';
import { byId, statics } from '../common/pieces';
import { noteOriginalDr } from '../common/dice';
import { PHASE_DECISION, askPhaseOwner } from '../common/turn';
import { scenarioDate } from '../sk2/ammo';
import { MOVE_EXIT, moveInternals, type MoveExitFn, type MoveState, type VehicleMoveState } from '../sk1/movement';
import { moveState } from '../sk1/moveState';
import { SETUP_PLACED, type SetupAction, type SetupPlacedFn } from '../sk1/scenario';
import { T, pieceOf, setTags } from '../sk1/status';
import { inMotion, isMobile, isRecalled, isWreck, T3, vehicle, vehicleOfPart } from '../sk3/status';
import { crewMoraleOf } from '../sk3/vehicleStatus';
import { VEHICLE_BEFORE_MP, spendVehicle, type VehicleBeforeMpFn } from '../sk3/vehicleMove';
import { REVERSE_MOTION } from './reverse';
import type { PlatoonMoveState } from './platoonMove';

declare module '@asl/engine' {
  interface QueryCatalog {
    /** Why a member may not leave its platoon now, beyond the start-of-MPh rule (D14.23); full ASL: D14.212's offboard radioless AFV. */
    'platoon.leaveIllegal': { ctx: { vehicle: PieceId }; value: string | null };
  }
}

/*
 * Radioless AFV and Platoons (ASLRB D14.1, D14.2, D14.22-D14.24): the radio, the platoon record and its life.
 *
 * - D14.1 "All AFV are assumed to have an inherent radio unless they contain an ® on their reverse side": `radiolessAfv`
 *   reads the counter's ® (`VehicleDef.radioless`); a Vehicle Note that dates the radio ("no radio in scenarios set prior to
 *   1943", Russian Multi-Applicable Vehicle Note C) is `radioFrom`, and a scenario with no year in its dateline counts as
 *   radio-equipped for such an AFV (the ® without a dated note, the BT-7 M37's, applies whatever the date). "An AFV cannot use
 *   a radio counter to nullify its lack of an Inherent radio": nothing aboard is read. A Recalled radioless AFV "is thereafter
 *   treated as if radio-equipped" (D14.22): Recall lasts the game (`T3.recall`).
 * - D14.2 platoon: two or three AFV, formed at setup or at the start of their MPh, each meeting D14.21's requirements
 *   (`platoonReqs`): adjacent to (or in the hex of) another member that it sees (LOS ignoring SMOKE), all sharing one
 *   Stopped/Non-Stopped/Motion status and Forward/Reverse direction. The record is the ext `asl.platoons`; it lasts until the
 *   platoon is down to one AFV or dissolved.
 */

/** The lasting record of every platoon (ASLRB D14.2). */
export const PLATOONS_EXT = 'asl.platoons';
/** A platoon's Impulse Movement in progress in its MPh (ASLRB D14.21, D14.3): the moving module's own record. */
export const PLATOON_MOVE_EXT = 'asl.platoonMove';
/** Piece tag, `playerTurn`: a lone (or breaking-off) radioless AFV's NTC this MPh, 'passed' or 'failed' (ASLRB D14.23). */
export const RADIOLESS_NTC = 'radiolessNtc';

export const PLATOON_EVENT = {
  /** The whole `asl.platoons` record replaced (its only writer). */
  set: 'asl.platoons.set',
  formed: 'asl.platoon.formed',
  left: 'asl.platoon.left',
  dissolved: 'asl.platoon.dissolved',
  ntc: 'asl.platoon.ntc',
  /** One Impulse's expenditure (ASLRB D14.31): its MP and the members that acted. */
  impulse: 'asl.platoon.impulse',
  /** One Bog/Mechanical Reliability/Stall DR for the platoon, and its Random Selection (ASLRB D14.21). */
  check: 'asl.platoon.check',
  /** A Convoy vehicle exited the playing area as part of its Convoy (ASLRB E11.8). */
  convoyExit: 'asl.convoy.exit',
  /** A Convoy split at its Gaps (ASLRB E11.21): the Convoys made, lead first, and the vehicles left alone. */
  convoySplit: 'asl.convoy.split',
} as const;

export interface PlatoonRecord {
  id: string;
  side: SideId;
  /** Its AFV, in id order. */
  members: PieceId[];
  /** Two members left of three that do not meet D14.21 and must close up in their MPh (ASLRB D14.22). */
  gap?: true;
  /** The hex a member exited the playing area from: the others exit there or beside it (ASLRB D14.22 EX). */
  exitedVia?: HexId;
  /**
   * A Convoy (ASLRB E11.1), not an AFV platoon: its vehicles move by Impulses as one multi-hex stack (E11.2) with the
   * platoon machinery, but its line, Gaps and leaving are E11's (`asl/convoy.ts`).
   */
  convoy?: true;
  /** A Convoy's vehicles from its "lead" to its "rear" (ASLRB E11.1, E11.21). */
  line?: PieceId[];
  /** The road hex a Convoy enters the map by: "along any single road hex" (the card's SSR; ASLRB E11.7). */
  entryHex?: HexId;
  /** A Convoy some of whose vehicles have exited the playing area: its last vehicle is still in that Convoy (ASLRB E11.8). */
  exited?: true;
}
export interface PlatoonsExt {
  next: number;
  list: Record<string, PlatoonRecord>;
}

/** Why a member left its platoon (ASLRB D14.22, D14.23, D14.24; Q&A to D14.2 & D14.23). */
export type PlatoonLeftReason = 'destroyed' | 'recalled' | 'immobile' | 'leave' | 'behind' | 'exited';
export type PlatoonFormAction = Action & { type: 'platoon.form'; members: PieceId[] };
export type PlatoonLeaveAction = Action & { type: 'platoon.leave'; vehicle: PieceId };
export type PlatoonFormedEvent = { platoon: string; side: SideId; members: PieceId[] };
export type PlatoonLeftEvent = { platoon: string; vehicle: PieceId; reason: PlatoonLeftReason };
export type PlatoonDissolvedEvent = { platoon: string; members: PieceId[]; reason: 'apart' | 'alone' };
export type PlatoonNtcEvent = { vehicle: PieceId; dr: [number, number]; morale: number; passed: boolean };

export const platoonsExt = (env: QueryEnv): PlatoonsExt => (env.state.ext[PLATOONS_EXT] as PlatoonsExt | undefined) ?? { next: 1, list: {} };

/** The platoon `id` belongs to, or null. */
export function platoonOf(env: QueryEnv, id: PieceId): PlatoonRecord | null {
  const ext = env.state.ext[PLATOONS_EXT] as PlatoonsExt | undefined;
  if (!ext) return null;
  for (const p of Object.values(ext.list)) if (p.members.includes(id)) return p;
  return null;
}

/** An AFV (an armored vehicle). */
export const isAfv = (env: QueryEnv, p: Piece): boolean => {
  const d = vehicle(env, p);
  return !!d && !d.unarmored;
};

/**
 * Whether `id` is a radioless AFV now (ASLRB D14.1): an ® on its counter, its Vehicle Note's radio date not yet come (an
 * undated scenario counts as come), not Recalled (D14.22).
 */
export function radiolessAfv(env: QueryEnv, id: PieceId): boolean {
  const p = env.state.pieces[id];
  if (!p || !isAfv(env, p)) return false;
  const d = vehicle(env, p)!;
  if (!d.radioless) return false;
  if (isRecalled(p)) return false;
  const from = d.radioFrom;
  if (from) {
    const { year, month } = scenarioDate(env);
    if (year === undefined) return false;
    if (year > from.year || (year === from.year && month >= (from.month ?? 1))) return false;
  }
  return true;
}

/** A member's movement status for D14.21: Stopped, or Non-Stopped/Motion Forward or in Reverse. */
export type PlatoonStatus = 'stopped' | 'forward' | 'reverse';
export function platoonStatusOf(env: QueryEnv, p: Piece): PlatoonStatus {
  const ms = moveState(env);
  if (ms?.vehicle && ms.units[0] === p.id) return ms.vehicle.stopped ? 'stopped' : ms.vehicle.reverse ? 'reverse' : 'forward';
  if (!inMotion(p)) return 'stopped';
  return p.tags[REVERSE_MOTION] === true ? 'reverse' : 'forward';
}

/** Where a member stands for D14.21: its map hex, or the offboard hex it waits in (ASLRB D14.212). */
const standing = (env: QueryEnv, p: Piece): HexId | null => {
  if (p.loc.kind === 'hex') return p.loc.hex;
  if (p.loc.kind === 'offboard' && p.loc.hex && p.loc.edge !== 'exited') return p.loc.hex;
  const ms = moveState(env);
  if (ms?.vehicle && ms.units[0] === p.id) return ms.hex ?? ms.off ?? null;
  return null;
};

export interface PlatoonReqsOpts {
  /** Where members stand, in place of where they are (an Impulse's planned end). */
  at?: Record<PieceId, HexId>;
  /** Members' statuses, in place of their present ones. */
  status?: Record<PieceId, PlatoonStatus>;
}

/**
 * Why `members` do not meet the requirements of ASLRB D14.21, or null: each adjacent to (or in the hex of) another member it
 * has a LOS to, ignoring SMOKE (an offboard member's LOS counts, D14.212), and all sharing one Stopped/Non-Stopped/Motion
 * status and Forward/Reverse direction.
 */
export function platoonReqs(env: QueryEnv, members: readonly PieceId[], opts: PlatoonReqsOpts = {}): string | null {
  const map = statics(env).map;
  const pieces = members.map((id) => env.state.pieces[id]).filter((p): p is Piece => !!p);
  if (pieces.length < 2) return 'A platoon has two or three AFV (ASLRB D14.2)';
  // By piece id: a player's interface names each with its ID letter ("T-34 M41 B"), one of several of a type.
  const name = (p: Piece) => p.id;
  const where = new Map<PieceId, HexId | null>(pieces.map((p) => [p.id, opts.at?.[p.id] ?? standing(env, p)]));
  const cube = (h: HexId) => (map.hex(h) ?? map.offboardHex(h))?.cube;
  const sees = (a: HexId, b: HexId) => {
    if (a === b || !map.hex(a) || !map.hex(b)) return true;
    return env.query('los.trace', { from: a, to: b, noSmoke: true }, { clear: true, hindrance: 0, parts: [] }).clear;
  };
  for (const p of pieces) {
    const a = where.get(p.id);
    if (!a) return `${name(p)} is not in play`;
    const ca = cube(a);
    let near = false;
    let seen = false;
    for (const q of pieces) {
      if (q.id === p.id) continue;
      const b = where.get(q.id);
      const cb = b && cube(b);
      if (!b || !ca || !cb || cubeDistance(ca, cb) > 1) continue;
      near = true;
      if (sees(a, b)) {
        seen = true;
        break;
      }
    }
    if (!near) return `${name(p)} is not adjacent to another AFV of the platoon (ASLRB D14.21)`;
    if (!seen) return `${name(p)} has no LOS to an adjacent AFV of the platoon (ASLRB D14.21)`;
  }
  const status = pieces.map((p) => opts.status?.[p.id] ?? platoonStatusOf(env, p));
  if (status.some((s) => s !== status[0])) {
    const odd = pieces[status.findIndex((s) => s !== status[0])]!;
    return status.includes('reverse') && status.some((s) => s === 'forward')
      ? `${name(odd)} does not share the platoon's Forward/Reverse Movement (ASLRB D14.21)`
      : `${name(odd)} does not share the platoon's Stopped/Non-Stopped/Motion status (ASLRB D14.21)`;
  }
  return null;
}

/**
 * Why the platoon member `v` may not exit the playing area from `from`, or null: a member has exited, and "since a platoon
 * is a single entity" the others exit via the same hex or one adjacent to it (ASLRB D14.22 EX).
 */
export function platoonExitRefusal(env: QueryEnv, v: PieceId, from: HexId): string | null {
  const pl = platoonOf(env, v);
  if (!pl?.exitedVia || pl.exitedVia === from) return null;
  const map = statics(env).map;
  const a = map.hex(pl.exitedVia)?.cube;
  const b = map.hex(from)?.cube;
  if (a && b && cubeDistance(a, b) <= 1) return null;
  return `Its platoon exited via ${pl.exitedVia}: it exits there or beside it (ASLRB D14.22)`;
}

/** Every platoon of `side` (all sides when none), in id order. */
export const platoonsOf = (env: QueryEnv, side?: SideId): PlatoonRecord[] =>
  Object.values(platoonsExt(env).list)
    .filter((p) => side === undefined || p.side === side)
    .sort((a, b) => (a.id < b.id ? -1 : 1));

/** Whether a member is still a platoon member at all: a Mobile own AFV in play (ASLRB D14.22). */
export const memberFit = (env: QueryEnv, p: Piece | undefined): PlatoonLeftReason | null => {
  if (!p || p.loc.kind === 'eliminated' || isWreck(p)) return 'destroyed';
  if (isRecalled(p)) return 'recalled';
  if (!isMobile(p)) return 'immobile';
  return null;
};

/** The setup field naming the platoons formed at setup or offboard before entry (ASLRB D14.2, D14.212). */
export type PlatoonSetupAction = SetupAction & { platoons?: PieceId[][] };

/** Whether `p` has done anything in this MPh yet: moved, or its move is open, or its platoon is moving. */
function begunThisMph(env: QueryEnv, p: Piece): boolean {
  if (p.tags[T.moved]) return true;
  const ms = moveState(env);
  if (ms?.units.includes(p.id)) return true;
  const pm = env.state.ext[PLATOON_MOVE_EXT] as PlatoonMoveState | undefined;
  return !!pm && (pm.units.includes(p.id) || !!pm.vms[p.id]);
}

/** Why `p` may not be a member of a new platoon of `side` (before the requirements of D14.21 are judged), or null. */
function memberIllegal(env: QueryEnv, side: SideId, id: PieceId, setup: boolean): string | null {
  const p = env.state.pieces[id];
  if (!p || !vehicle(env, p)) return 'Only vehicles form a platoon';
  if (p.side !== side) return 'Not your AFV';
  if (!isAfv(env, p)) return 'Only AFV form a platoon (ASLRB D14.2)';
  if (platoonOf(env, id)) return `${id} is already in platoon ${platoonOf(env, id)!.id}`;
  if (isWreck(p) || !isMobile(p)) return `${id} is not Mobile (ASLRB D.7, D14.22)`;
  if (isRecalled(p)) return `${id} is Recalled (ASLRB D14.22)`;
  if (setup) return null;
  if (p.loc.kind === 'offboard' && (!p.loc.hex || p.loc.edge === 'exited' || ((p.tags['entryTurn'] as number | undefined) ?? 0) > env.state.turn)) return `${id} is not due to enter`;
  if (p.loc.kind !== 'hex' && p.loc.kind !== 'offboard') return `${id} is not in play`;
  if (begunThisMph(env, p)) return `${id} has already begun its MPh: platoons form at its start (ASLRB D14.2)`;
  return null;
}

/** Why `members` may not form a platoon of `side` now (`at`: where they will stand, at setup), or null (ASLRB D14.2, D14.21). */
export function platoonFormIllegal(env: QueryEnv, side: SideId, members: readonly PieceId[], opts: { setup?: boolean; at?: Record<PieceId, HexId> } = {}): string | null {
  const ids = [...new Set(members)];
  if (ids.length !== members.length || ids.length < 2 || ids.length > 3) return 'A platoon is two or three AFV (ASLRB D14.2)';
  if (!opts.setup) {
    if (env.state.phase !== 'MPh' || env.state.attacker !== side) return 'Platoons form at setup or at the start of their MPh (ASLRB D14.2)';
    if (moveState(env) || env.state.ext[PLATOON_MOVE_EXT]) return 'Finish the move in progress first';
  }
  for (const id of ids) {
    const why = memberIllegal(env, side, id, !!opts.setup);
    if (why) return why;
  }
  const offboard = ids.map((id) => (opts.at?.[id] ? !statics(env).map.hex(opts.at[id]!) : env.state.pieces[id]!.loc.kind === 'offboard'));
  if (offboard.some((o) => o) && !offboard.every((o) => o)) {
    // Entering units form a platoon offboard with each other (ASLRB D14.212); one onboard joins none of them yet.
    if (opts.setup) return 'An offboard AFV forms a platoon with the AFV entering beside it (ASLRB D14.212)';
  }
  return platoonReqs(env, ids, { ...(opts.at ? { at: opts.at } : {}) });
}

/** Every platoon `side` could form now with `with` among its members (two or three AFV), in id order. */
export function platoonCandidates(env: QueryEnv, side: SideId, opts: { setup?: boolean; at?: Record<PieceId, HexId>; with?: PieceId } = {}): PieceId[][] {
  const pool = Object.values(env.state.pieces)
    .filter((p) => p.side === side && isAfv(env, p) && !memberIllegal(env, side, p.id, !!opts.setup) && (!opts.at || opts.at[p.id] !== undefined))
    .sort(byId)
    .map((p) => p.id);
  const out: PieceId[][] = [];
  for (let i = 0; i < pool.length; i++)
    for (let j = i + 1; j < pool.length; j++) {
      const pair = [pool[i]!, pool[j]!];
      if (!platoonFormIllegal(env, side, pair, opts)) out.push(pair);
      for (let k = j + 1; k < pool.length; k++) {
        const three = [...pair, pool[k]!];
        if (!platoonFormIllegal(env, side, three, opts)) out.push(three);
      }
    }
  return opts.with ? out.filter((g) => g.includes(opts.with!)) : out;
}

/** Why the platoon member `id` may not leave its platoon now (ASLRB D14.23, D14.24: only at the start of its MPh), or null. */
export function platoonLeaveIllegal(env: QueryEnv, side: SideId, id: PieceId): string | null {
  const p = env.state.pieces[id];
  const pl = platoonOf(env, id);
  if (!p || !pl) return 'Not a platoon member';
  if (p.side !== side) return 'Not your AFV';
  if (env.state.phase !== 'MPh' || env.state.attacker !== side) return 'A member leaves its platoon only at the start of its MPh (ASLRB D14.23)';
  if (moveState(env) || env.state.ext[PLATOON_MOVE_EXT]) return 'Finish the move in progress first';
  if (begunThisMph(env, p)) return 'Only at the start of its MPh (ASLRB D14.23)';
  return env.query('platoon.leaveIllegal', { vehicle: id }, null);
}

const saveExt = (ctx: Ctx, ext: PlatoonsExt) => ctx.emit(PLATOON_EVENT.set, ext);

/** Form a platoon of `members` (sorted), with its event. */
function formPlatoon(ctx: Ctx, side: SideId, members: PieceId[]) {
  const ext = platoonsExt(ctx);
  const id = `P${ext.next}`;
  const sorted = [...members].sort();
  saveExt(ctx, { next: ext.next + 1, list: { ...ext.list, [id]: { id, side, members: sorted } } });
  ctx.emit(PLATOON_EVENT.formed, { platoon: id, side, members: sorted } satisfies PlatoonFormedEvent);
}

/**
 * Take `vehicle` out of its platoon (ASLRB D14.22, D14.23; Q&A to D14.2 & D14.23 for one left behind), then judge what is
 * left: one AFV is free (the record goes, unless its platoon has exited and it must follow, D14.22 EX); two of a former
 * three that no longer meet D14.21 must close up in their MPh, or cease Platoon Movement at once in any other phase.
 */
export function leavePlatoon(ctx: Ctx, vehicleId: PieceId, reason: PlatoonLeftReason) {
  const pl = platoonOf(ctx, vehicleId);
  if (!pl) return;
  ctx.emit(PLATOON_EVENT.left, { platoon: pl.id, vehicle: vehicleId, reason } satisfies PlatoonLeftEvent);
  // A Convoy vehicle eliminated, Immobilized or leaving is a Gap in its line wherever the others stand (ASLRB E11.21).
  if (pl.convoy) settleConvoy(ctx, { ...pl, members: pl.members.filter((m) => m !== vehicleId) }, reason === 'exited' ? null : vehicleId);
  else settle(ctx, { ...pl, members: pl.members.filter((m) => m !== vehicleId) });
}

/** A Convoy's line, lead first (ASLRB E11.1): its `line` order, members only. */
export const convoyLine = (pl: PlatoonRecord): PieceId[] => (pl.line ?? pl.members).filter((m) => pl.members.includes(m));

/**
 * A Convoy's line cut at each Gap (ASLRB E11.1, E11.21): two vehicles next to each other in the line more than one hex
 * apart (each in the hex of, or adjacent to, the next; an offboard vehicle by its offboard hex). `at`: places in place of
 * where they stand.
 */
export function convoySegments(env: QueryEnv, line: readonly PieceId[], at: Record<PieceId, HexId | null> = {}): PieceId[][] {
  const map = statics(env).map;
  const cube = (h: HexId | null | undefined) => (h ? (map.hex(h) ?? map.offboardHex(h))?.cube : undefined);
  const where = (id: PieceId) => (id in at ? at[id] : env.state.pieces[id] ? standing(env, env.state.pieces[id]!) : null);
  const out: PieceId[][] = [];
  let cur: PieceId[] = [];
  for (const id of line) {
    const prev = cur[cur.length - 1];
    if (prev) {
      const a = cube(where(prev));
      const b = cube(where(id));
      if (!a || !b || cubeDistance(a, b) > 1) {
        out.push(cur);
        cur = [];
      }
    }
    cur.push(id);
  }
  if (cur.length) out.push(cur);
  return out;
}

/**
 * A Convoy that lost a vehicle (`gap`), or whose line a move broke (judged between Impulses): each part of its line between
 * Gaps is a Convoy of its own, the "lead" part keeping the record (ASLRB E11.21); a part of one vehicle is no Convoy (E11.1,
 * E11.255) [EXC: the last vehicle of a Convoy whose others exited stays in it, E11.8]. Splits are told (`asl.convoy.split`).
 */
export function settleConvoy(ctx: Ctx, pl: PlatoonRecord, gap?: PieceId | null) {
  const ext = platoonsExt(ctx);
  const { [pl.id]: _old, ...rest } = ext.list;
  const raw = pl.line ?? pl.members;
  const cut = gap ? raw.indexOf(gap) : -1;
  const keep = (l: readonly PieceId[]) => l.filter((m) => pl.members.includes(m));
  // At a vehicle lost or leaving, the line is cut there only: where the others stand mid-Impulse is no Gap yet (the Impulse's
  // end judges that, `platoonMove`).
  // An exit (`null`) is no Gap: the rest of the line follows it off.
  const parts = gap === null ? [convoyLine(pl)].filter((l) => l.length) : cut >= 0 ? [keep(raw.slice(0, cut)), keep(raw.slice(cut + 1))].filter((l) => l.length) : convoySegments(ctx, convoyLine(pl));
  let next = ext.next;
  const list: Record<string, PlatoonRecord> = { ...rest };
  const made: { platoon: string; line: PieceId[] }[] = [];
  const alone: PieceId[] = [];
  parts.forEach((line, i) => {
    if (line.length < 2 && !(parts.length === 1 && pl.exited)) {
      alone.push(...line);
      return;
    }
    // The lead part keeps the record; a part behind a Gap is a new Convoy (the rear one moves after it, E11.21).
    const id = i === 0 ? pl.id : `P${next++}`;
    // A new Convoy keeps the entry hex of its parent (E11.7); only the lead part is the one some of whose vehicles exited.
    const rec: PlatoonRecord = { ...pl, id, members: [...line].sort(), line };
    if (made.length) delete rec.exited;
    list[id] = rec;
    made.push({ platoon: id, line });
  });
  saveExt(ctx, { next, list });
  if (parts.length > 1 || alone.length) ctx.emit(PLATOON_EVENT.convoySplit, { platoon: pl.id, convoys: made, alone });
  if (!made.some((m) => m.platoon === pl.id)) ctx.emit(PLATOON_EVENT.dissolved, { platoon: pl.id, members: alone, reason: 'alone' } satisfies PlatoonDissolvedEvent);
}

/**
 * A Convoy's vehicles moved in parts (some, none or all of a Convoy entering this Turn; those that cannot move left behind):
 * `moving` keeps the record (`pl.id`), each other part of the line is a Convoy of its own, or no Convoy if one vehicle
 * (ASLRB E11.1, E11.21).
 */
export function splitConvoyFor(ctx: Ctx, id: string, moving: readonly PieceId[]) {
  const pl = platoonsExt(ctx).list[id];
  if (!pl?.convoy) return;
  const line = convoyLine(pl);
  const parts: PieceId[][] = [];
  let cur: PieceId[] = [];
  let inMoving: boolean | null = null;
  for (const m of line) {
    const mv = moving.includes(m);
    if (inMoving !== null && mv !== inMoving) {
      parts.push(cur);
      cur = [];
    }
    inMoving = mv;
    cur.push(m);
  }
  if (cur.length) parts.push(cur);
  if (parts.length < 2) return;
  const ext = platoonsExt(ctx);
  let next = ext.next;
  const list = { ...ext.list };
  const made: { platoon: string; line: PieceId[] }[] = [];
  const alone: PieceId[] = [];
  for (const part of parts) {
    const own = part.every((m) => moving.includes(m));
    if (!own && part.length < 2) {
      alone.push(...part);
      continue;
    }
    const pid = own ? pl.id : `P${next++}`;
    const rec: PlatoonRecord = { ...pl, id: pid, members: [...part].sort(), line: part };
    if (!own) delete rec.exited;
    list[pid] = rec;
    made.push({ platoon: pid, line: part });
  }
  saveExt(ctx, { next, list });
  ctx.emit(PLATOON_EVENT.convoySplit, { platoon: pl.id, convoys: made, alone });
}

/** Put platoon `pl` (its members already pruned) back, or end it. */
function settle(ctx: Ctx, pl: PlatoonRecord) {
  if (pl.convoy) {
    settleConvoy(ctx, pl);
    return;
  }
  const ext = platoonsExt(ctx);
  const { [pl.id]: _old, ...rest } = ext.list;
  const ownMph = ctx.state.phase === 'MPh' && ctx.state.attacker === pl.side;
  if (pl.members.length === 0 || (pl.members.length === 1 && !pl.exitedVia)) {
    saveExt(ctx, { ...ext, list: rest });
    ctx.emit(PLATOON_EVENT.dissolved, { platoon: pl.id, members: pl.members, reason: 'alone' } satisfies PlatoonDissolvedEvent);
    // "If only one AFV is remaining, it is free from platoon restrictions for the remainder of its current MPh" (D14.22): one
    // that has already moved with its platoon this MPh takes no NTC now.
    const last = pl.members[0] && ctx.state.pieces[pl.members[0]];
    if (last && ownMph && begunThisMph(ctx, last) && !last.tags[RADIOLESS_NTC]) setTags(ctx, last.id, { [RADIOLESS_NTC]: 'passed' });
    return;
  }
  if (pl.members.length === 2 && platoonReqs(ctx, pl.members)) {
    if (!ownMph) {
      saveExt(ctx, { ...ext, list: rest });
      ctx.emit(PLATOON_EVENT.dissolved, { platoon: pl.id, members: pl.members, reason: 'apart' } satisfies PlatoonDissolvedEvent);
      return;
    }
    saveExt(ctx, { ...ext, list: { ...rest, [pl.id]: { ...pl, gap: true } } });
    return;
  }
  saveExt(ctx, { ...ext, list: { ...rest, [pl.id]: pl } });
}

/** Whether `id`, the moving vehicle of its side's MPh, is a radioless AFV that must pass a NTC to move (ASLRB D14.23). */
export function radiolessNtcDue(env: QueryEnv, id: PieceId): boolean {
  const p = env.state.pieces[id];
  if (!p || env.state.phase !== 'MPh' || p.side !== env.state.attacker) return false;
  if (p.tags[RADIOLESS_NTC] !== undefined) return false;
  // "Such an onboard Mobile AFV": an entering one takes none (Q&A to D14.23: penalties "once it is onboard").
  if (!isMobile(p) || !radiolessAfv(env, id) || platoonOf(env, id)) return false;
  const ms = moveState(env);
  const start = ms?.units[0] === id && ms.vehicle ? (ms.vehicle.origin ?? null) : p.loc.kind === 'hex' ? p.loc.hex : null;
  return !!start && !!statics(env).map.hex(start);
}

/** Why `id` may do nothing more this MPh after failing its radioless NTC, or null (ASLRB D14.23). */
export function radiolessFailed(env: QueryEnv, id: PieceId): string | null {
  const p = env.state.pieces[id];
  return p && env.state.phase === 'MPh' && p.tags[RADIOLESS_NTC] === 'failed' ? 'It failed its radioless NTC and may do nothing more this MPh (ASLRB D14.23)' : null;
}

/** "Must immediately Stop (if currently Non-Stopped) and expend the rest of its MP allotment as Delay MP" (ASLRB D14.23). */
function failMove(ctx: Ctx, id: PieceId) {
  const ms = moveState(ctx) as (MoveState & { vehicle: VehicleMoveState }) | undefined;
  if (!ms?.vehicle || ms.units[0] !== id) return;
  const p = pieceOf(ctx, id);
  const left = Math.max(0, moveInternals.remaining(ms, id));
  if (inMotion(p)) setTags(ctx, id, { [T3.motion]: null, [T3.movingTarget]: true });
  spendVehicle(ctx, ms, left, { stopped: true, started: false, freeStop: false }, { halted: true });
  if (!ms.vehicle.stopped) ctx.emit('sk3.vehicle.move', { vehicle: id, kind: 'stop', mp: Math.min(1, left), hex: ms.hex });
  if (left > (ms.vehicle.stopped ? 0 : 1)) ctx.emit('sk3.vehicle.move', { vehicle: id, kind: 'delay', mp: left - (ms.vehicle.stopped ? 0 : 1), hex: ms.hex });
  if (left > 0) moveInternals.afterMfExpenditure(ctx);
  else moveInternals.reAskMover(ctx);
}

/** The lone radioless AFV's NTC on its first MP of the MPh (ASLRB D14.23): true when it may go on. */
function radiolessCheck(ctx: Ctx, id: PieceId): boolean {
  const p = pieceOf(ctx, id);
  if (p.tags[RADIOLESS_NTC] === 'failed' && ctx.state.phase === 'MPh') {
    failMove(ctx, id);
    return false;
  }
  if (!radiolessNtcDue(ctx, id)) return true;
  const morale = crewMoraleOf(ctx, id);
  const roll = ctx.roll(`Radioless NTC for ${id} (needs ≤ ${morale})`);
  noteOriginalDr(ctx, roll, 'TC', p.side, id);
  const passed = roll.total <= morale;
  setTags(ctx, id, { [RADIOLESS_NTC]: passed ? 'passed' : 'failed' });
  ctx.emit(PLATOON_EVENT.ntc, { vehicle: id, dr: roll.dice as [number, number], morale, passed } satisfies PlatoonNtcEvent);
  if (passed) return true;
  failMove(ctx, id);
  return false;
}

/** The firing vehicle of a declaration or shot, when one fires. */
const firingVehicles = (env: QueryEnv, ids: PieceId[]): Piece[] =>
  ids.map((id) => env.state.pieces[id]).flatMap((p) => (p ? [vehicleOfPart(env, p)].filter((v): v is Piece => !!v) : []));

/** `PLATOONS_EXT` for `viewer`: the other side's records cut to the members he sees, those with none left out. */
export function redactPlatoonRecords(ext: PlatoonsExt, viewer: SideId | null, env: QueryEnv): PlatoonsExt {
  const theirs = Object.values(ext.list).filter((r) => r.side !== viewer);
  if (!theirs.length) return ext;
  const hidden = hiddenFrom(env, env.state, viewer);
  const list: Record<string, PlatoonRecord> = {};
  for (const [id, rec] of Object.entries(ext.list)) {
    if (rec.side === viewer) {
      list[id] = rec;
      continue;
    }
    const members = rec.members.filter((m) => !hidden.has(m));
    if (!members.length) continue;
    list[id] = members.length === rec.members.length ? rec : { ...rec, members, ...(rec.line ? { line: rec.line.filter((m) => !hidden.has(m)) } : {}) };
  }
  return { ...ext, list };
}

export const aslPlatoonsModule: RuleModule = {
  id: 'asl.platoons',
  ref: 'ASLRB D14.1, D14.2, D14.22-D14.24',
  summary: 'Radioless AFV and platoons: forming, leaving, gaps, and a lone radioless AFV\'s NTC.',
  install(r) {
    r.event<PlatoonsExt>({
      type: PLATOON_EVENT.set,
      apply(d, p) {
        if (Object.keys(p.list).length) d.ext[PLATOONS_EXT] = p;
        else delete d.ext[PLATOONS_EXT];
      },
    });
    r.event<PlatoonFormedEvent>({ type: PLATOON_EVENT.formed, apply() {} });
    r.event<PlatoonLeftEvent>({ type: PLATOON_EVENT.left, apply() {} });
    r.event<PlatoonDissolvedEvent>({ type: PLATOON_EVENT.dissolved, apply() {} });
    r.event<PlatoonNtcEvent>({ type: PLATOON_EVENT.ntc, apply() {} });
    r.event<{ platoon: string; vehicle: PieceId; edge: string | null }>({ type: PLATOON_EVENT.convoyExit, apply() {} });
    r.event<{ platoon: string; convoys: { platoon: string; line: PieceId[] }[]; alone: PieceId[] }>({ type: PLATOON_EVENT.convoySplit, apply() {} });
    // A platoon formed, left or ended is told to the other side with the members he sees (a member beneath a stack he may
    // not inspect, A12.16, or under a "?", A12.1, left out); a line about one unseen AFV alone is not told.
    r.redact({ id: 'asl.platoons.redact', events: [PLATOON_EVENT.formed, PLATOON_EVENT.left, PLATOON_EVENT.dissolved, PLATOON_EVENT.ntc], redactEvent: redactUnseenMembers });
    // The records as the other side may read them: only the members he sees, and no record of which he sees none (a
    // Convoy waiting offboard to enter, a platoon whose AFV are all concealed or out of view, A12.1): nothing of it is told.
    r.redact({ id: 'asl.platoons.redactExt', ext: PLATOONS_EXT, redactExt: (slice, viewer, env) => redactPlatoonRecords(slice as PlatoonsExt, viewer, env) });

    // ---------------------------------------------------------------- forming at setup (D14.2, D14.212)
    r.contribute({
      id: 'asl.platoons.setup',
      query: 'setup.illegal',
      ref: 'ASLRB D14.2',
      apply(v, { side, action }, env) {
        if (v) return v;
        const groups = (action as PlatoonSetupAction).platoons ?? [];
        const seen = new Set<PieceId>();
        for (const g of groups) {
          for (const id of g) {
            if (seen.has(id)) return 'An AFV is in one platoon only';
            seen.add(id);
            if (!action.placements[id]) return 'A platoon is formed of AFV set up now';
          }
          const at = Object.fromEntries(g.map((id) => [id, String(action.placements[id]).split(':')[0]!]));
          const why = platoonFormIllegal(env, side, g, { setup: true, at });
          if (why) return why;
        }
        return null;
      },
    });
    r.procedure<SetupPlacedFn>(SETUP_PLACED, (next) => (ctx, action, decision) => {
      next?.(ctx, action, decision);
      for (const g of (action as PlatoonSetupAction).platoons ?? []) formPlatoon(ctx, decision.owner, g);
    });

    // ---------------------------------------------------------------- forming and leaving at the start of the MPh
    r.action<PlatoonFormAction>({
      type: 'platoon.form',
      decisionKinds: [PHASE_DECISION],
      legal(env, d) {
        if (env.state.phase !== 'MPh' || d.owner !== env.state.attacker || moveState(env)) return [];
        return platoonCandidates(env, d.owner).map((members) => ({ type: 'platoon.form' as const, members }) as PlatoonFormAction);
      },
      validate: (env, a) => platoonFormIllegal(env, a.side, a.members),
      resolve(ctx, a, d) {
        formPlatoon(ctx, a.side, a.members);
        ctx.popDecision();
        askPhaseOwner(ctx, d.owner);
      },
    });
    r.action<PlatoonLeaveAction>({
      type: 'platoon.leave',
      decisionKinds: [PHASE_DECISION],
      legal(env, d) {
        if (env.state.phase !== 'MPh' || d.owner !== env.state.attacker) return [];
        return platoonsOf(env, d.owner)
          .flatMap((pl) => pl.members)
          .filter((id) => !platoonLeaveIllegal(env, d.owner, id))
          .map((vehicle) => ({ type: 'platoon.leave' as const, vehicle }) as PlatoonLeaveAction);
      },
      validate: (env, a) => platoonLeaveIllegal(env, a.side, a.vehicle),
      resolve(ctx, a, d) {
        // A radioless AFV breaking off takes its NTC on its first MP (D14.23); a radio-equipped one none (D14.24).
        leavePlatoon(ctx, a.vehicle, 'leave');
        ctx.popDecision();
        askPhaseOwner(ctx, d.owner);
      },
    });

    // A member moves with its platoon: its own move, alone, is refused while it is a member (D14.2).
    const memberMoveRefusal = (env: QueryEnv, id: PieceId): string | null => {
      const pl = platoonOf(env, id);
      if (!pl) return null;
      const pm = env.state.ext[PLATOON_MOVE_EXT] as PlatoonMoveState | undefined;
      if (pm?.platoon === pl.id) return null;
      return 'A platoon member moves with its platoon, or leaves it at the start of its MPh (ASLRB D14.2, D14.23)';
    };
    r.contribute({ id: 'asl.platoons.memberStart', query: 'vehicle.cannotStart', ref: 'ASLRB D14.2', apply: (v, { vehicle: id, withPlatoon }, env) => v ?? (withPlatoon || moveState(env)?.units[0] === id ? null : memberMoveRefusal(env, id)) ?? radiolessFailed(env, id) });
    r.contribute({ id: 'asl.platoons.memberBegin', query: 'vehicle.cannotBegin', ref: 'ASLRB D14.2', apply: (v, { vehicle: id }, env) => v ?? memberMoveRefusal(env, id) ?? radiolessFailed(env, id) });

    // ---------------------------------------------------------------- the lone radioless AFV (D14.23)
    r.procedure<VehicleBeforeMpFn>(VEHICLE_BEFORE_MP, (next) => (ctx, id) => radiolessCheck(ctx, id) && (next ? next(ctx, id) : true));
    // "A lone radioless AFV need not pass a NTC before attempting a Motion dr (2.401), but must always add a +1 drm".
    r.contribute({
      id: 'asl.platoons.motionDrm',
      query: 'vehicle.motionDrm',
      ref: 'ASLRB D14.23',
      label: '+1 lone radioless AFV',
      apply: (v, { vehicle: id }, env) => (radiolessAfv(env, id) && !platoonOf(env, id) ? v + 1 : v),
    });
    // After a failed NTC it "may not perform any other action during that MPh, though Passengers/Riders may unload".
    r.contribute({ id: 'asl.platoons.failedTurret', query: 'vehicle.turretRefusal', ref: 'ASLRB D14.23', apply: (v, { vehicle: id }, env) => v ?? radiolessFailed(env, id) });
    r.contribute({ id: 'asl.platoons.failedSmoke', query: 'vehicle.mphSmokeIllegal', ref: 'ASLRB D14.23', apply: (v, { vehicle: id }, env) => v ?? radiolessFailed(env, id) });
    r.contribute({ id: 'asl.platoons.failedCe', query: 'vehicle.cannotCe', ref: 'ASLRB D14.23', apply: (v, { vehicle: id }, env) => v ?? radiolessFailed(env, id) });
    r.contribute({ id: 'asl.platoons.failedBu', query: 'vehicle.cannotBu', ref: 'ASLRB D14.23', apply: (v, { vehicle: id }, env) => v ?? radiolessFailed(env, id) });
    r.contribute({
      id: 'asl.platoons.failedBffOrdnance',
      query: 'ordnance.illegal',
      ref: 'ASLRB D14.23',
      apply: (v, { shot, mode }, env) => v ?? (mode === 'bounding' ? firingVehicles(env, [shot.weapon]).map((p) => radiolessFailed(env, p.id)).find(Boolean) ?? null : null),
    });
    r.contribute({
      id: 'asl.platoons.failedBffFire',
      query: 'fire.illegal',
      ref: 'ASLRB D14.23',
      apply: (v, { decl, mode }, env) => v ?? (mode === 'bounding' ? firingVehicles(env, [...decl.units, ...decl.sw]).map((p) => radiolessFailed(env, p.id)).find(Boolean) ?? null : null),
    });

    // ---------------------------------------------------------------- gaps (D14.22)
    // After every action: a member destroyed, Recalled or no longer Mobile is out of its platoon.
    r.afterAction({
      id: 'asl.platoons.prune',
      run(ctx) {
        const ext = ctx.state.ext[PLATOONS_EXT] as PlatoonsExt | undefined;
        if (!ext) return;
        for (const pl of Object.values(ext.list).sort((a, b) => (a.id < b.id ? -1 : 1))) {
          const out = pl.members.map((m) => [m, memberFit(ctx, ctx.state.pieces[m])] as const).filter(([, why]) => why);
          if (!out.length) continue;
          // A Convoy: each one lost is a Gap in its line (ASLRB E11.21).
          if (pl.convoy) {
            for (const [m, why] of out) leavePlatoon(ctx, m, why!);
            continue;
          }
          for (const [m, why] of out) ctx.emit(PLATOON_EVENT.left, { platoon: pl.id, vehicle: m, reason: why! } satisfies PlatoonLeftEvent);
          settle(ctx, { ...pl, members: pl.members.filter((m) => !out.some(([o]) => o === m)) });
        }
      },
    });
    // A member exits: the rest of its platoon exits via that hex or one beside it (D14.22 EX).
    r.procedure<MoveExitFn>(MOVE_EXIT, (next) => (ctx, ms, to, cost) => {
      const gone = ms.units.filter((u) => platoonOf(ctx, u));
      for (const u of gone) {
        const pl = platoonOf(ctx, u)!;
        // A Convoy's vehicles exit one by one along its road, no D14.22 EX hex (ASLRB E11.8: `asl/convoy.ts` counts them).
        if (pl.convoy) {
          const map = statics(ctx).map;
          const edge = (['N', 'E', 'S', 'W'] as const).find((e) => map.offboard(e).some((o) => o.id === to)) ?? null;
          ctx.emit(PLATOON_EVENT.convoyExit, { platoon: pl.id, vehicle: u, edge });
          const ext = platoonsExt(ctx);
          saveExt(ctx, { ...ext, list: { ...ext.list, [pl.id]: { ...pl, exited: true } } });
          leavePlatoon(ctx, u, 'exited');
          continue;
        }
        const via = ms.hex && statics(ctx).map.hex(ms.hex) ? ms.hex : pl.exitedVia;
        const ext = platoonsExt(ctx);
        saveExt(ctx, { ...ext, list: { ...ext.list, [pl.id]: { ...pl, ...(via ? { exitedVia: via } : {}) } } });
        leavePlatoon(ctx, u, 'exited');
      }
      next?.(ctx, ms, to, cost);
    });
    // At the end of its MPh, two that have not closed up cease Platoon Movement (D14.22); the NTC tags come off as the Player
    // Turn ends.
    r.on<{ phase: string; attacker: SideId }>({
      id: 'asl.platoons.phaseEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase === 'MPh') {
          for (const pl of platoonsOf(ctx, ev.payload.attacker)) {
            // The last vehicle of a Convoy whose others exited is a lone vehicle once its MPh is over (ASLRB E11.1, E11.255).
            if (pl.convoy && pl.members.length < 2) {
              const ext = platoonsExt(ctx);
              const { [pl.id]: _gone, ...rest } = ext.list;
              saveExt(ctx, { ...ext, list: rest });
              ctx.emit(PLATOON_EVENT.dissolved, { platoon: pl.id, members: pl.members, reason: 'alone' } satisfies PlatoonDissolvedEvent);
              continue;
            }
            if (!pl.gap) continue;
            const ext = platoonsExt(ctx);
            const { [pl.id]: _old, ...rest } = ext.list;
            if (platoonReqs(ctx, pl.members)) {
              saveExt(ctx, { ...ext, list: rest });
              ctx.emit(PLATOON_EVENT.dissolved, { platoon: pl.id, members: pl.members, reason: 'apart' } satisfies PlatoonDissolvedEvent);
            } else {
              const { gap: _g, ...kept } = pl;
              saveExt(ctx, { ...ext, list: { ...rest, [pl.id]: kept } });
            }
          }
        }
        if (ev.payload.phase !== 'CCPh') return;
        for (const p of Object.values(ctx.state.pieces).sort(byId)) if (p.tags[RADIOLESS_NTC] !== undefined) setTags(ctx, p.id, { [RADIOLESS_NTC]: null });
      },
    });
  },
};
