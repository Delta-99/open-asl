import { type Ctx, type HexId, type Piece, type PieceId, type QueryEnv, type RuleModule, type SideId } from '@asl/engine';
import { byId, statics } from '../common/pieces';
import { hexOfLoc } from '../common/location';
import type { VictoryCondition } from '../common/statics';
import { hiddenFrom, knownEnemiesFrom } from '../sk1/known';
import { SETUP_PLACED, type SetupAction, type SetupPlacedFn } from '../sk1/scenario';
import { moveState } from '../sk1/moveState';
import type { MoveState } from '../sk1/movement';
import { setTags } from '../sk1/status';
import { isShocked, isStunned, isWreck, vehicle } from '../sk3/status';
import { PLATOON_EVENT, PLATOON_MOVE_EXT, convoyLine, convoySegments, isAfv, platoonOf, platoonsExt, radiolessAfv, type PlatoonRecord, type PlatoonsExt } from './platoons';
import { towedGunOf } from './towing';

/*
 * Convoys (ASLRB E11.1-E11.4, E11.6-E11.8), by SSR (E.1: Chapter E applies only where a scenario cites it).
 *
 * - E11.1: a Convoy is two or more motorized vehicles in a continuous line, one hex to the next, "lead" to "rear"; it is
 *   formed only at setup/entry (E11.8: "used only for scenario setup/entry/Victory Conditions"), never during play. The
 *   `convoy` SSR names the side and the forces that enter in Convoy; as those vehicles are set up offboard to enter, each
 *   line of them (the setup's `convoys`, lead first; by default the vehicles of each offboard hex, and of the next hex along
 *   the edge, in id order) becomes a Convoy: a platoon record with `convoy` and its `line` (`asl/platoons.ts`). Each vehicle
 *   carries the lasting `convoy` tag naming the Convoy it entered with.
 * - E11.2: the Convoy moves as a multi-hex stack by Impulses (D14.3): Platoon Movement's machinery (`asl/platoonMove.ts`),
 *   its one expenditure per vehicle each Impulse and Defensive First Fire at the Impulse's end. Each Convoy vehicle pays one
 *   extra MP per hex entered, or per hexside in VBM (as if towing a Gun; still one when it does tow one), its road rate is
 *   one MP at least, and once the Convoy has Stopped none of its vehicles Starts again that MPh. No Overrun.
 * - E11.21: a Gap (a vehicle eliminated, Immobilized, bogged or leaving, or the line broken by a move) splits the Convoy; a
 *   part of one vehicle is no Convoy. A Convoy split after an Impulse finishes the lead part's MPh before the rear part's
 *   (`platoonMove` parks the rear part and resumes it).
 * - E11.22: no Reverse; never back into the hex occupied just before the present one in the same MPh.
 * - E11.23: the D2.14 MP for vehicles/wrecks in the hex entered is doubled for a Convoy vehicle, and doubled for any vehicle
 *   entering a hex holding a Convoy vehicle (four times for a Convoy vehicle entering beside another).
 * - E11.24: Motion as one unit (the platoon's end puts every vehicle not Stopped in Motion); no DEFENDER Motion attempt.
 * - E11.25-E11.255: a vehicle may leave its Convoy only if it (or its PRC) sees a Known enemy ground unit, or a vehicle of its
 *   Convoy attacked at the end of the Convoy's preceding Impulse or eliminated/Immobilized this MPh (condition 1); or it is
 *   a radio AFV and another non-Shocked/Stunned friendly radio AFV's crew meets condition 1 (2); or it is Recalled (3). It
 *   leaves at the start of its MPh (`platoon.leave`), or before an Impulse begins (`convoy.leave`, `platoonMove`), moving
 *   on its own at once; or by moving so as to make a Gap (E11.254: the platoon machinery lets such a step through).
 * - E11.26: two Convoys never combine here: none is ever adjacent at the start of a MPh to another in a classic card's play,
 *   and combining is the owner's option ("can"), so none is offered.
 * - E11.3: a Convoy vehicle carries no Passengers, then or after it leaves (its `convoy` tag stays).
 * - E11.4: a Convoy vehicle is a LOS Hindrance even while a Moving Target (`vehicle.hindersMoving`).
 * - E11.6: at night only the lead vehicle may Stray (`convoyLeadOf` for the Straying rule).
 * - E11.7: vehicles still offboard as the MPh ends keep their Convoy and enter in a later MPh; they enter by the Convoy's one
 *   road hex (`entryHex`, set by its first vehicle to enter).
 * - The VC "exit N vehicles in one or two Convoys": a `custom` VC of module `convoy-exit` (`ConvoyExitVc`), counted by the
 *   Convoy each vehicle was part of as it exited.
 */

export const CONVOY_MODULE = 'convoy';
/** The custom VC module: exit so many vehicles in at most so many Convoys. */
export const CONVOY_EXIT_VC = 'convoy-exit';
/** Lasting piece tag: the Convoy (its first record id) a vehicle entered in (ASLRB E11.1); E11.3 keeps its PP capacity 0. */
export const CONVOY_TAG = 'convoy';
export const CONVOY_EXT = 'asl.convoy';

export interface ConvoyParams {
  side: SideId;
  /** The scenario forces (ids) whose vehicles set up/enter in Convoy. */
  forces: string[];
  rule?: string;
}
/** `{ kind: 'custom', module: 'convoy-exit', params }`: exit `count` vehicles off `edge` in at most `convoys` Convoys. */
export interface ConvoyExitVcParams {
  count: number;
  convoys: number;
  edge?: string;
}

export interface ConvoyExt {
  /** Vehicles attacked at the end of their Convoy's last Impulse (ASLRB E11.251 condition 1). */
  attacked?: PieceId[];
  /** Convoy vehicles eliminated or Immobilized this MPh, where, and their Convoy tag (E11.251 condition 1). */
  lost?: { vehicle: PieceId; hex: HexId; convoy: string }[];
  /** Vehicles of a Convoy that has expended a Stop MP this MPh (E11.2). */
  stopped?: PieceId[];
  /** The vehicles that exited as part of each Convoy (its record id then), in order, and the edge (E11.8, the VC). */
  exits?: Record<string, { vehicle: PieceId; edge: string | null }[]>;
}

const paramsCache = new WeakMap<object, ConvoyParams[]>();
export function convoyParams(env: QueryEnv): ConvoyParams[] {
  const sc = statics(env).scenario;
  const hit = paramsCache.get(sc);
  if (hit) return hit;
  const out = sc.ssr.filter((s) => s.module === CONVOY_MODULE && s.params).map((s) => s.params as unknown as ConvoyParams);
  paramsCache.set(sc, out);
  return out;
}
export const convoyExt = (env: QueryEnv): ConvoyExt => (env.state.ext[CONVOY_EXT] as ConvoyExt | undefined) ?? {};
const setExt = (ctx: Ctx, ext: ConvoyExt) => ctx.emit('asl.convoy.state', { ext });

/** The Convoy (a platoon record with `convoy`) `id` is part of now, or null. */
export function convoyOf(env: QueryEnv, id: PieceId): PlatoonRecord | null {
  const pl = platoonOf(env, id);
  return pl?.convoy ? pl : null;
}
/**
 * E11.22: "a Convoy vehicle may not, in the same MPh, re-enter its last previously-occupied hex" (the EX: having left Y6
 * for Z6, not back into Y6 until it has left Z6), whether it goes in outright or in Bypass.
 */
function reentryRefusal(ms: MoveState, to: HexId): string | null {
  const here = ms.hex;
  if (!here || to === here) return null;
  const trail = ms.trail ?? [];
  for (let i = trail.length - 1; i >= 0; i--) {
    if (trail[i]!.hex === here) continue;
    return trail[i]!.hex === to ? 'A Convoy vehicle may not re-enter the hex it last occupied in the same MPh (ASLRB E11.22)' : null;
  }
  return null;
}
export const isConvoyVehicle = (env: QueryEnv, id: PieceId): boolean => !!convoyOf(env, id);
/** ASLRB E11.6: the "lead" vehicle of `id`'s Convoy (only it may Stray at night), or null when it is in none. */
export function convoyLeadOf(env: QueryEnv, id: PieceId): PieceId | null {
  const pl = convoyOf(env, id);
  return pl ? (convoyLine(pl)[0] ?? null) : null;
}

/** Whether `p` is a vehicle of a force the `convoy` SSR makes enter in Convoy. */
function convoyForceVehicle(env: QueryEnv, p: Piece): boolean {
  if (!vehicle(env, p)) return false;
  const force = statics(env).scenario.forces[p.tags['force'] as number];
  return !!force && convoyParams(env).some((c) => c.side === p.side && !!force.id && c.forces.includes(force.id));
}

const hexOfPiece = (p: Piece): HexId | null => (p.loc.kind === 'hex' ? p.loc.hex : p.loc.kind === 'offboard' && p.loc.edge !== 'exited' ? p.loc.hex ?? null : null);

/**
 * Whether `v` (or its PRC) has a LOS to a Known enemy ground unit, or to a vehicle of its own Convoy attacked at the end of the
 * Convoy's preceding Impulse or eliminated/Immobilized this MPh (ASLRB E11.251 condition 1). Offboard, it sees none.
 */
function condition1(env: QueryEnv, v: Piece): boolean {
  if (v.loc.kind !== 'hex') return false;
  const at = v.loc.hex;
  if (knownEnemiesFrom(env, v.side, at).length) return true;
  const ext = convoyExt(env);
  const mine = v.tags[CONVOY_TAG];
  const sees = (hex: HexId) => hex === at || env.query('los.trace', { from: at, to: hex }, { clear: true, hindrance: 0, parts: [] }).clear;
  for (const a of ext.attacked ?? []) {
    const q = env.state.pieces[a];
    const h = q && hexOfPiece(q);
    if (q && h && q.tags[CONVOY_TAG] === mine && sees(h)) return true;
  }
  return (ext.lost ?? []).some((l) => l.convoy === mine && sees(l.hex));
}

/**
 * Why Convoy vehicle `vehicleId` may not leave its Convoy (ASLRB E11.251), or null: condition 1 (a Known enemy ground unit, or an
 * attacked/lost vehicle of its Convoy, in its LOS), 2 (a radio AFV whose fellow radio AFV's crew meets condition 1) or 3
 * (Recalled: it leaves at once, `memberFit`).
 */
export function convoyLeaveReason(env: QueryEnv, vehicleId: PieceId): string | null {
  const p = env.state.pieces[vehicleId];
  if (!p || !convoyOf(env, vehicleId)) return 'Not a Convoy vehicle';
  if (condition1(env, p)) return null;
  if (isAfv(env, p) && !radiolessAfv(env, vehicleId)) {
    const others = Object.values(env.state.pieces).filter((q) => q.id !== p.id && q.side === p.side && q.loc.kind === 'hex' && isAfv(env, q) && !isWreck(q) && !radiolessAfv(env, q.id) && !isShocked(q) && !isStunned(q));
    if (others.some((q) => condition1(env, q))) return null;
  }
  return 'A Convoy vehicle may leave its Convoy only if it sees a Known enemy ground unit, or a vehicle of its Convoy attacked at the end of the last Impulse or lost this MPh (ASLRB E11.251)';
}

/** The vehicles each Convoy has exited (E11.8), off `edge` if given, largest first. */
export function convoyExitTally(env: QueryEnv, edge?: string): { convoy: string; vehicles: PieceId[] }[] {
  return Object.entries(convoyExt(env).exits ?? {})
    .map(([convoy, list]) => ({ convoy, vehicles: list.filter((x) => !edge || x.edge === edge).map((x) => x.vehicle) }))
    .filter((c) => c.vehicles.length)
    .sort((a, b) => b.vehicles.length - a.vehicles.length || (a.convoy < b.convoy ? -1 : 1));
}
/** The vehicles exited (off `edge`, if given) in the `convoys` Convoys that exited the most. */
export const convoyExitBest = (env: QueryEnv, convoys: number, edge?: string): number =>
  convoyExitTally(env, edge)
    .slice(0, convoys)
    .reduce((n, c) => n + c.vehicles.length, 0);

const isConvoyVc = (vc: VictoryCondition): vc is VictoryCondition & { kind: 'custom'; params?: Record<string, unknown> } => vc.kind === 'custom' && vc.module === CONVOY_EXIT_VC;

/** The offboard hexes of a line placed (or the map hexes), for the default grouping and the check. */
function lineOk(env: QueryEnv, line: PieceId[], at: Record<PieceId, HexId>): boolean {
  return convoySegments(env, line, at).length === 1;
}

/**
 * The Convoys a setup forms: its `convoys` (lead first), or by default each run of the placed Convoy vehicles along the edge
 * (by offboard hex, then id) with no Gap in it.
 */
function setupConvoys(env: QueryEnv, side: SideId, a: SetupAction & { convoys?: PieceId[][] }): { groups: PieceId[][]; at: Record<PieceId, HexId> } {
  const placed = Object.keys(a.placements)
    .map((id) => env.state.pieces[id])
    .filter((p): p is Piece => !!p && p.side === side && convoyForceVehicle(env, p))
    .sort(byId);
  const at: Record<PieceId, HexId> = Object.fromEntries(placed.map((p) => [p.id, hexOfLoc(String(a.placements[p.id]))]));
  if (a.convoys) return { groups: a.convoys, at };
  const map = statics(env).map;
  const cube = (h: HexId) => (map.hex(h) ?? map.offboardHex(h))?.cube;
  // Along the edge: by the hex's position (q, then r), then id.
  const key = (id: PieceId) => {
    const c = cube(at[id]!);
    return c ? [c.q, c.r] : [0, 0];
  };
  const order = [...placed].map((p) => p.id).sort((x, y) => {
    const [a1, b1] = key(x);
    const [a2, b2] = key(y);
    return a1! - a2! || b1! - b2! || (x < y ? -1 : 1);
  });
  return { groups: convoySegments(env, order, at), at };
}

/** Why the setup's Convoys are not legal (ASLRB E11.1: two or more, a continuous line; every Convoy vehicle in one), or null. */
export function convoySetupIllegal(env: QueryEnv, side: SideId, a: SetupAction & { convoys?: PieceId[][] }): string | null {
  if (!convoyParams(env).some((c) => c.side === side)) return null;
  const { groups, at } = setupConvoys(env, side, a);
  const seen = new Set<PieceId>();
  for (const g of groups) {
    for (const id of g) {
      if (seen.has(id)) return 'A vehicle is in one Convoy only';
      seen.add(id);
      const p = env.state.pieces[id];
      if (!p || !at[id] || !convoyForceVehicle(env, p)) return `${id} does not enter in Convoy`;
    }
    if (g.length < 2) return `A Convoy is two or more vehicles in a continuous line (ASLRB E11.1): ${g.join(', ')} has none beside it`;
    if (!lineOk(env, g, at)) return 'A Convoy is a continuous line, each vehicle in the hex of or adjacent to the next (ASLRB E11.1)';
  }
  const missing = Object.keys(at).filter((id) => !seen.has(id));
  if (missing.length) return `${missing.join(', ')} must enter in a Convoy (ASLRB E11.1)`;
  return null;
}

/** Form the setup's Convoys (records and tags). */
function formConvoys(ctx: Ctx, side: SideId, a: SetupAction & { convoys?: PieceId[][] }) {
  if (!convoyParams(ctx).some((c) => c.side === side)) return;
  const { groups } = setupConvoys(ctx, side, a);
  if (!groups.length) return;
  let ext: PlatoonsExt = platoonsExt(ctx);
  for (const line of groups) {
    if (line.length < 2) continue;
    const id = `P${ext.next}`;
    ext = { next: ext.next + 1, list: { ...ext.list, [id]: { id, side, members: [...line].sort(), convoy: true, line } } };
    ctx.emit(PLATOON_EVENT.set, ext);
    ctx.emit(PLATOON_EVENT.formed, { platoon: id, side, members: [...line].sort(), convoy: true });
    for (const v of line) setTags(ctx, v, { [CONVOY_TAG]: id });
  }
}

/** The road hex a Convoy entering now must use (ASLRB E11.7 with the card's "along any single road hex"), or null. */
const entryHexOf = (env: QueryEnv, id: PieceId): HexId | null => convoyOf(env, id)?.entryHex ?? null;

/** `CONVOY_EXT` for `viewer`: the Stops, attacks and losses of vehicles of the other side he does not see are left out. */
export function redactConvoyExt(ext: ConvoyExt, viewer: SideId | null, env: QueryEnv): ConvoyExt | undefined {
  const hidden = hiddenFrom(env, env.state, viewer);
  if (!hidden.size) return ext;
  const seen = (id: PieceId) => !hidden.has(id) || env.state.pieces[id]?.side === viewer;
  const out: ConvoyExt = {};
  const keep = <T,>(k: keyof ConvoyExt, list: T[] | undefined, f: (x: T) => boolean) => {
    const l = (list ?? []).filter(f);
    if (l.length) (out as Record<string, unknown>)[k] = l;
  };
  keep('attacked', ext.attacked, seen);
  keep('stopped', ext.stopped, seen);
  keep('lost', ext.lost, (l) => seen(l.vehicle));
  // Exits are public (the VC's tally, E11.8): kept as they are.
  if (ext.exits) out.exits = ext.exits;
  return Object.keys(out).length ? out : undefined;
}

export const aslConvoyModule: RuleModule = {
  id: 'asl.convoy',
  ref: 'ASLRB E11.1-E11.4, E11.6-E11.8',
  summary: 'Convoys (by SSR): set up/enter as a line, move by Impulses as one multi-hex stack, split at Gaps, exit for the VC.',
  requires: ['asl.platoons', PLATOON_MOVE_EXT],
  install(r) {
    r.event<{ ext: ConvoyExt }>({
      type: 'asl.convoy.state',
      apply(d, p) {
        if (Object.keys(p.ext).length) d.ext[CONVOY_EXT] = p.ext;
        else delete d.ext[CONVOY_EXT];
      },
    });
    r.event<{ platoon: string; vehicle: PieceId; hex: HexId }>({ type: 'asl.convoy.entryHex', apply() {} });
    // The records as the other side may read them: the vehicles he does not see (concealed, out of view, offboard) and where
    // they were lost or exited are left out.
    r.redact({ id: 'asl.convoy.redactExt', ext: CONVOY_EXT, redactExt: (slice, viewer, env) => redactConvoyExt(slice as ConvoyExt, viewer, env) });

    // ---------------------------------------------------------------- setup (E11.1, E11.8)
    r.contribute({ id: 'asl.convoy.setup', query: 'setup.illegal', ref: 'ASLRB E11.1', apply: (v, { side, action }, env) => v ?? convoySetupIllegal(env, side, action as SetupAction) });
    r.procedure<SetupPlacedFn>(SETUP_PLACED, (next) => (ctx, action, decision) => {
      next?.(ctx, action, decision);
      formConvoys(ctx, decision.owner, action as SetupAction);
    });

    // ---------------------------------------------------------------- movement (E11.2, E11.22-E11.24)
    // One extra MP per hex entered, as if towing a Gun, "or per hexside if using VBM"; a Convoy vehicle towing one pays that
    // one only (towing's own).
    const convoyExtra = (env: QueryEnv, id: PieceId) => (isConvoyVehicle(env, id) && !towedGunOf(env, id) ? 1 : 0);
    r.contribute({ id: 'asl.convoy.extraMp', query: 'vehicle.extraMp', ref: 'ASLRB E11.2', apply: (v, { vehicle: id, vbm }, env) => v + (vbm ? 0 : convoyExtra(env, id)) });
    r.contribute({ id: 'asl.convoy.vbmSideMp', query: 'vehicle.vbmSideMp', ref: 'ASLRB E11.2', apply: (v, { vehicle: id }, env) => v + convoyExtra(env, id) });
    // "The minimum road rate for a Convoy vehicle is one MP, rather than 1/2 MP."
    r.contribute({ id: 'asl.convoy.roadRate', query: 'vehicle.columnMp', ref: 'ASLRB E11.2', layer: 200, apply: (v, { vehicle: id, kind }, env) => (kind === 'road' && isConvoyVehicle(env, id) ? Math.max(1, v) : v) });
    // E11.23: the D2.14 MP doubled for a Convoy vehicle, and again where the hex holds a Convoy vehicle.
    r.contribute({
      id: 'asl.convoy.crowd',
      query: 'vehicle.crowdMp',
      ref: 'ASLRB E11.23',
      apply: (v, { vehicle: id, others }, env) => v * (isConvoyVehicle(env, id) ? 2 : 1) * (others.some((o) => isConvoyVehicle(env, o)) ? 2 : 1),
    });
    r.contribute({ id: 'asl.convoy.noReverse', query: 'vehicle.cannotReverse', ref: 'ASLRB E11.22', apply: (v, { vehicle: id }, env) => v ?? (isConvoyVehicle(env, id) ? 'A Convoy vehicle may not use Reverse movement (ASLRB E11.22)' : null) });
    r.contribute({
      id: 'asl.convoy.step',
      query: 'vehicle.stepIllegal',
      ref: 'ASLRB E11.22, E11.7',
      apply(v, { ms, to }, env) {
        const id = ms.units[0]!;
        if (v || !isConvoyVehicle(env, id)) return v;
        const back = reentryRefusal(ms, to);
        if (back) return back;
        const here = ms.hex;
        // Entering from offboard: by the Convoy's one road hex.
        const map = statics(env).map;
        if (!here && ms.off && map.hex(to)) {
          const entry = entryHexOf(env, id);
          if (entry && entry !== to) return `This Convoy enters by ${entry}: along a single road hex (ASLRB E11.7)`;
        }
        return null;
      },
    });
    // E11.22 again for a step into a hex in Bypass (D2.3), which `vehicle.stepIllegal` does not judge: after the VBM rules
    // (`asl.vbm.illegal`, layer 200), which answer for every vehicular Bypass step.
    r.contribute({
      id: 'asl.convoy.bypassStep',
      query: 'move.bypassIllegal',
      ref: 'ASLRB E11.22',
      layer: 300,
      apply(v, { ms, to, bypass }, env) {
        if (v || !bypass || !ms.vehicle || !ms.units[0] || !isConvoyVehicle(env, ms.units[0])) return v;
        return reentryRefusal(ms, hexOfLoc(to));
      },
    });
    r.contribute({ id: 'asl.convoy.noOverrun', query: 'move.vovrIllegal', ref: 'ASLRB E11.2', layer: 50, apply: (v, { ms }, env) => v ?? (isConvoyVehicle(env, ms.units[0]!) ? 'A vehicle may not conduct an Overrun while part of a Convoy (ASLRB E11.2)' : null) });
    r.contribute({ id: 'asl.convoy.noMotionAttempt', query: 'vehicle.cannotAttemptMotion', ref: 'ASLRB E11.24', apply: (v, { vehicle: id }, env) => v ?? (isConvoyVehicle(env, id) ? 'A Convoy vehicle may not make a DEFENDER Motion attempt (ASLRB E11.24)' : null) });
    r.contribute({
      id: 'asl.convoy.noRestart',
      query: 'vehicle.cannotStart',
      ref: 'ASLRB E11.2',
      apply: (v, { vehicle: id }, env) => v ?? (env.state.phase === 'MPh' && (convoyExt(env).stopped ?? []).includes(id) ? 'Once a Convoy expends a Stop MP, none of its vehicles may Start again this MPh (ASLRB E11.2)' : null),
    });
    r.contribute({ id: 'asl.convoy.pp', query: 'vehicle.ppCapacity', ref: 'ASLRB E11.3', layer: 200, apply: (v, { vehicle: id }, env) => (typeof env.state.pieces[id]?.tags[CONVOY_TAG] === 'string' ? 0 : v) });
    r.contribute({ id: 'asl.convoy.hindrance', query: 'vehicle.hindersMoving', ref: 'ASLRB E11.4', apply: (v, { vehicle: id }, env) => v || isConvoyVehicle(env, id) });
    r.contribute({ id: 'asl.convoy.leave', query: 'platoon.leaveIllegal', ref: 'ASLRB E11.251', apply: (v, { vehicle: id }, env) => v ?? (isConvoyVehicle(env, id) ? convoyLeaveReason(env, id) : null) });

    // ---------------------------------------------------------------- what E11.251 and E11.2 look back on
    // The Convoy's first vehicle onboard fixes its road hex (E11.7).
    r.on<{ id: PieceId }>({
      id: 'asl.convoy.entered',
      event: 'piece.moved',
      handler(ctx, ev) {
        const pl = convoyOf(ctx, ev.payload.id);
        const p = ctx.state.pieces[ev.payload.id];
        if (!pl || pl.entryHex || !p || p.loc.kind !== 'hex') return;
        // Only while some of its vehicles are still offboard: it is entering.
        if (!pl.members.some((m) => ctx.state.pieces[m]?.loc.kind === 'offboard')) return;
        const ext = platoonsExt(ctx);
        ctx.emit(PLATOON_EVENT.set, { ...ext, list: { ...ext.list, [pl.id]: { ...pl, entryHex: p.loc.hex } } });
        ctx.emit('asl.convoy.entryHex', { platoon: pl.id, vehicle: p.id, hex: p.loc.hex });
      },
    });
    // A Stop by any vehicle of a Convoy moving by Impulses: none of them Starts again this MPh.
    r.on<{ vehicle: PieceId; kind: string }>({
      id: 'asl.convoy.stop',
      event: 'sk3.vehicle.move',
      handler(ctx, ev) {
        if (ev.payload.kind !== 'stop' || ctx.state.phase !== 'MPh') return;
        const pl = convoyOf(ctx, ev.payload.vehicle);
        if (!pl) return;
        const ext = convoyExt(ctx);
        const stopped = [...new Set([...(ext.stopped ?? []), ...pl.members])].sort();
        if (stopped.length !== (ext.stopped ?? []).length) setExt(ctx, { ...ext, stopped });
      },
    });
    // Attacks on a Convoy vehicle at the end of its Convoy's Impulse (the Impulse-end windows, D14.32).
    const noteAttacked = (ctx: Ctx, ids: PieceId[]) => {
      const pm = ctx.state.ext[PLATOON_MOVE_EXT] as { dff?: string[]; units: PieceId[] } | undefined;
      if (!pm?.dff) return;
      const hit = ids.filter((id) => pm.units.includes(id) && isConvoyVehicle(ctx, id));
      if (!hit.length) return;
      const ext = convoyExt(ctx);
      setExt(ctx, { ...ext, attacked: [...new Set([...(ext.attacked ?? []), ...hit])].sort() });
    };
    r.on<{ attack: { target: string } }>({
      id: 'asl.convoy.attackedIft',
      event: 'sk1.fire.attack',
      handler(ctx, ev) {
        const hex = hexOfLoc(ev.payload.attack.target);
        noteAttacked(ctx, Object.values(ctx.state.pieces).filter((p) => p.loc.kind === 'hex' && p.loc.hex === hex).map((p) => p.id));
      },
    });
    r.on<{ targets?: PieceId[]; target?: string }>({
      id: 'asl.convoy.attackedShot',
      event: 'sk2.ordnance.shot',
      handler(ctx, ev) {
        const hex = ev.payload.target ? hexOfLoc(ev.payload.target) : null;
        noteAttacked(ctx, [...(ev.payload.targets ?? []), ...(hex ? Object.values(ctx.state.pieces).filter((p) => p.loc.kind === 'hex' && p.loc.hex === hex).map((p) => p.id) : [])]);
      },
    });
    // A Convoy's Impulse is over: what was attacked at the end of its previous one is forgotten (its windows come next).
    r.on<{ members: PieceId[] }>({
      id: 'asl.convoy.impulse',
      event: PLATOON_EVENT.impulse,
      handler(ctx, ev) {
        const ext = convoyExt(ctx);
        if (!ext.attacked?.some((a) => ev.payload.members.includes(a))) return;
        const attacked = ext.attacked.filter((a) => !ev.payload.members.includes(a));
        const next: ConvoyExt = { ...ext, attacked };
        if (!attacked.length) delete next.attacked;
        setExt(ctx, next);
      },
    });
    // A Convoy vehicle eliminated or Immobilized in the MPh (E11.251 condition 1), as the platoon record loses it.
    r.on<{ vehicle: PieceId; reason: string }>({
      id: 'asl.convoy.lost',
      event: PLATOON_EVENT.left,
      handler(ctx, ev) {
        if (ctx.state.phase !== 'MPh' || (ev.payload.reason !== 'destroyed' && ev.payload.reason !== 'immobile')) return;
        const p = ctx.state.pieces[ev.payload.vehicle];
        const tag = p?.tags[CONVOY_TAG];
        if (!p || typeof tag !== 'string') return;
        // Eliminated, it has no hex left: where its Convoy's move last had it.
        const pm = ctx.state.ext[PLATOON_MOVE_EXT] as { vms?: Record<PieceId, { hex: HexId | null }> } | undefined;
        const hex = p.loc.kind === 'hex' ? p.loc.hex : (pm?.vms?.[p.id]?.hex ?? moveState(ctx)?.hex ?? null);
        if (!hex) return;
        const ext = convoyExt(ctx);
        setExt(ctx, { ...ext, lost: [...(ext.lost ?? []), { vehicle: p.id, hex, convoy: tag }] });
      },
    });
    // E11.8: an exit as part of the Convoy counts for the card's VC.
    r.on<{ platoon: string; vehicle: PieceId; edge: string | null }>({
      id: 'asl.convoy.exit',
      event: PLATOON_EVENT.convoyExit,
      handler(ctx, ev) {
        const ext = convoyExt(ctx);
        const exits = { ...(ext.exits ?? {}) };
        exits[ev.payload.platoon] = [...(exits[ev.payload.platoon] ?? []), { vehicle: ev.payload.vehicle, edge: ev.payload.edge }];
        setExt(ctx, { ...ext, exits });
      },
    });
    // The MPh's records come off as it ends: Stops and lost vehicles (the attacks wait for the Convoy's next Impulse).
    r.on<{ phase: string }>({
      id: 'asl.convoy.mphEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'MPh') return;
        const ext = convoyExt(ctx);
        if (!ext.stopped && !ext.lost) return;
        const next: ConvoyExt = { ...ext };
        delete next.stopped;
        delete next.lost;
        setExt(ctx, next);
      },
    });

    // ---------------------------------------------------------------- the VC (E11.8)
    r.contribute({
      id: 'asl.convoy.vc',
      query: 'vc.achieved',
      apply(v, { vc }, env) {
        if (v !== null || !isConvoyVc(vc)) return v;
        const p = vc.params as unknown as ConvoyExitVcParams;
        return convoyExitBest(env, p.convoys, p.edge) >= p.count;
      },
    });
    r.contribute({
      id: 'asl.convoy.vcObserve',
      query: 'vc.observe',
      apply(v, { vc }, env) {
        if (v || !isConvoyVc(vc)) return v;
        const p = vc.params as unknown as ConvoyExitVcParams;
        return { metrics: [{ id: 'convoyExit', current: convoyExitBest(env, p.convoys, p.edge), required: p.count, comparison: '>=' as const, unit: 'units' as const }], targets: [] };
      },
    });
  },
};
