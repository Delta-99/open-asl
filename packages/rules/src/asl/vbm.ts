import type { Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { hexPixel } from '../common/map';
import { cornerOffset, cornerPoint, mod6, sideHex } from '../common/hexCorners';
import { hexOfLoc, type LocId } from '../common/location';
import { defOf, hexOf, statics } from '../common/pieces';
import { MOVE_BYPASS, MOVE_ENTER, MOVE_FINISH, moveInternals, moveState, type MoveBypassFn, type MoveEnterFn, type MoveFinishFn, type MoveState, type VehicleMoveState } from '../sk1/movement';
import { pieceOf, setTags } from '../sk1/status';
import { FORTIFIED_DRM } from '../sk1/fortified';
import { inSmoke, terrainOf } from '../sk1/terrain';
import { levelOf } from '../sk2/elevation';
import { T2 } from '../sk2/status';
import { T3, isBogged, isWreck, moverDef, tcaOf, vcaOf, vehicle } from '../sk3/status';
import { VEHICLE_TURN, spendVehicle, type VehicleTurnFn } from '../sk3/vehicleMove';
import { enemyAfvStopBar } from '../sk3/enemyAfvHex';
import { BYPASS_CZ, type BypassCzFn } from './bypass';
import { esbIllegal } from './esb';
import { isAblaze } from './fire';
import { reversing } from './reverse';
import { roadblockObstacles } from './roadblocks';
import { rubbleAt } from './rubble';
import { towedGunOf } from './towing';
import { SETUP_PLACED, type SetupAction, type SetupPlacedFn } from '../sk1/scenario';

/*
 * Vehicular Bypass Movement (ASLRB D2.3-D2.34), full ASL only (the Starter Kit has no Bypass).
 *
 * A vehicle in Bypass straddles one hexside of the woods/building hex it occupies (D2.36: "it actually occupies the hex
 * containing the obstacle it is Bypassing"), its VCA corner on one vertex of that hexside, the Covered Arc Focal Point
 * (CAFP, D2.32). The position is the lasting piece tag `vbm` ({ hex, side, cafp }: hexside and corner of that hex, as in
 * `hexCorners.ts`); it stays through stationary Bypass (D2.34) and on the wreck (D2.31, D10.2), and comes off when the
 * vehicle leaves the hex or enters it outright. The VCA tag holds the direction the vehicle faces along the hexside.
 *
 * Moves (a vehicle goes one hexside per step, each its own MP expenditure):
 * - From a hex: along the hexside its VCA hexspine runs on into (the hexspine continues as the hexside of the two hexes
 *   ahead), in Bypass of either of those hexes: `move.step { to, bypass: [hex across] }` (D2.33 EX: K1 into K2 along
 *   K2-J1). In Reverse the same from the rear hexspine (D2.22: only the hexside joining the two rear hexes).
 * - From Bypass: straight on into the hex ahead of the CAFP (the base of its Bypass VCA), outright; or one MP to change
 *   its VCA to one of the two free hexspines at the CAFP and then along that hexside, in Bypass of either hex beside it
 *   (D2.33). It must then go on: no end of the MPh mid-change, and until it moves it is at its old CAFP and Target
 *   Facing (D2.33; Q&A to D2.33). In Reverse: straight back into the hex behind its rear vertex, or the same VCA change at
 *   the rear vertex (Q&A to D2.21: 9 MP for the BT-7 to turn and Bypass on in Reverse).
 * - Cost per hexside (D2.3): twice the hex's non-obstacle terrain (the Open Ground rate of its movement type), a move to
 *   higher elevation and SMOKE in the hex doubled with it; the Reverse multiplier on top (D2.21 EX: 9 MP with the start);
 *   the VCA change at the CAFP 1 MP whatever the obstacle (D2.11, D2 chart). No Bog Check for the obstacle (D2.3); Wire
 *   in the hex costs its MP and a Bog Check once, on entry (B26.44). No higher MP may be declared (Q&A to D2.18).
 * - D2.31: only in woods/building hexes to bypass them; not in rubble or a Blaze hex, not along a hexside touching a
 *   roadblock hexside at a vertex (B29.4), not along a hexside another Bypass vehicle or wreck occupies (a shared vertex
 *   is fine, Q&A to D2.31). C10.1: not while towing a Gun [EXC: a 5/8" 76-107mm MTR].
 * - Clearance (D2.3): only the hexsides the board art shows clear to a counter's depth (`GameMap.vbmSides`) are offered.
 *   A step along another is still resolved as the rule says: its MP are spent where the vehicle stands, and it must spend
 *   one more to stop there; with none left it does not stop (Q&A to D2.3 & D2.5: it must try ESB, which is its own move).
 * - D2.34: it may end its MPh in Bypass. D2.6: it may stop in an enemy AFV's hex on a hexside opposite that AFV's own
 *   Bypass hexside, out of its LOS.
 * - Moving target (D2.1, C.8; Q&A to C.8 & D2.3): each new hexside; the VCA change alone is not one.
 */

/** The lasting piece tag of a vehicle (or its wreck) in Bypass. */
export const VBM = 'vbm';
/** A Bypass position: the hex bypassed, the hexside of it straddled and the corner of that hexside that is the CAFP. */
export interface VbmPos {
  hex: HexId;
  side: number;
  cafp: number;
}
export const VBM_STEP_EVENT = 'asl.vbm.step';
export const VBM_REFUSED_EVENT = 'asl.vbm.refused';
export interface VbmStepEvent {
  vehicle: PieceId;
  pos: VbmPos;
  along: HexId;
  mp: number;
}

/** The tag's value: "hex:side:cafp". */
const encode = (v: VbmPos): string => `${v.hex}:${v.side}:${v.cafp}`;
/** The Bypass position a piece's tag records, wherever the piece is now. */
export function vbmTag(p: Piece | undefined): VbmPos | null {
  const v = p?.tags[VBM];
  if (typeof v !== 'string') return null;
  const [hex, side, cafp] = v.split(':');
  return hex && side !== undefined && cafp !== undefined ? { hex, side: Number(side), cafp: Number(cafp) } : null;
}
/** A vehicle's Bypass position, when it is in Bypass of the hex it stands in. */
export function vbmOf(state: { pieces: Record<PieceId, Piece> }, p: Piece | undefined): VbmPos | null {
  const v = vbmTag(p);
  if (!p || !v) return null;
  return p.loc.kind === 'hex' && hexOf(state as never, p) === v.hex ? v : null;
}

/** Every target is a vehicle in Bypass in its hex, or rides one (ASLRB D2.36, D2.38). */
export function allTargetsInVbm(env: QueryEnv, targets: readonly PieceId[]): boolean {
  if (!targets.length) return false;
  return targets.every((id) => {
    const p = env.state.pieces[id];
    const carrier = p?.loc.kind === 'aboard' ? env.state.pieces[p.loc.by] : p;
    return !!vbmOf(env.state, carrier);
  });
}

/**
 * Directions here are corners (`hexCorners.ts`: corner `k` and the direction from the centre to it); a VCA/TCA hexspine
 * `s` (`sk2/arc.ts`, between neighbour directions `s` and `s + 1`) points at corner `s - 1`.
 */
export const toCorner = (spine: number): number => mod6(spine - 1);
/** The VCA hexspine pointing at corner direction `dir`. */
export const toSpine = (dir: number): number => mod6(dir + 1);

/** The direction (0-5, a corner direction) a vehicle in Bypass at `pos` faces along its hexside. */
export const vbmFacing = (pos: Pick<VbmPos, 'side' | 'cafp'>): number => (pos.cafp === mod6(pos.side + 1) ? mod6(pos.side + 2) : mod6(pos.side - 1));
/** The corner at the other end of its hexside from the CAFP. */
export const vbmRear = (pos: Pick<VbmPos, 'side' | 'cafp'>): number => (pos.cafp === mod6(pos.side + 1) ? pos.side : mod6(pos.side + 1));
/** The CAFP on hexside `side` for a vehicle facing `dir` along it. */
const cafpFor = (side: number, dir: number): number | null => (dir === mod6(side + 2) ? mod6(side + 1) : dir === mod6(side - 1) ? side : null);

const near = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y) < 2;

/** The hexside that runs from corner `corner` of `hex` in direction `dir`: each hex beside it, with its side index. */
export function sideAlong(env: QueryEnv, hex: HexId, corner: number, dir: number): { hex: HexId; side: number }[] {
  const map = statics(env).map;
  const h = map.hex(hex);
  if (!h) return [];
  const p = cornerPoint(h.cube, corner);
  const o = cornerOffset(dir);
  const q = { x: p.x + o.x, y: p.y + o.y };
  const out: { hex: HexId; side: number }[] = [];
  for (const id of [hex, ...map.neighbors(hex)]) {
    const c = map.hex(id);
    if (!c) continue;
    for (let k = 0; k < 6; k++) {
      const a = cornerPoint(c.cube, k);
      const b = cornerPoint(c.cube, k + 1);
      if ((near(a, p) && near(b, q)) || (near(a, q) && near(b, p))) out.push({ hex: id, side: k });
    }
  }
  return out;
}

/** The hex straight ahead of corner `corner` of `hex` in direction `dir` (its centre that way from the corner). */
export function hexAhead(env: QueryEnv, hex: HexId, corner: number, dir: number): HexId | null {
  const map = statics(env).map;
  const h = map.hex(hex);
  if (!h) return null;
  const p = cornerPoint(h.cube, corner);
  const o = cornerOffset(dir);
  const target = { x: p.x + o.x, y: p.y + o.y };
  return map.neighbors(hex).find((n) => map.hex(n) && near(hexPixel(map.hex(n)!.cube), target)) ?? null;
}

type Moving = MoveState & { vehicle: VehicleMoveState };
const movingVehicleOf = (env: QueryEnv, ms: MoveState | null | undefined): { ms: Moving; p: Piece } | null =>
  ms?.vehicle && env.state.pieces[ms.units[0]!] ? { ms: ms as Moving, p: pieceOf(env, ms.units[0]!) } : null;

/** Where the moving vehicle's travel starts from and which way it goes: a corner of its hex and a direction. */
function travel(env: QueryEnv, ms: Moving, p: Piece): { corner: number; dir: number; pos: VbmPos | null } | null {
  if (!ms.hex) return null;
  const pos = vbmOf(env.state, p);
  const back = reversing(ms);
  if (pos && pos.hex === ms.hex) {
    const face = vbmFacing(pos);
    if (ms.vehicle.vbmTurn !== undefined) return { corner: back ? vbmRear(pos) : pos.cafp, dir: ms.vehicle.vbmTurn, pos };
    return { corner: back ? vbmRear(pos) : pos.cafp, dir: back ? mod6(face + 3) : face, pos };
  }
  const dir = toCorner(env.query('vehicle.moveSpine', { ms }, vcaOf(p)));
  return { corner: dir, dir, pos: null };
}

const BYPASS_TERRAIN = (id: string) => id === 'woods' || id.startsWith('building');
/** Whether `hex` is woods or building terrain, which a vehicle may Bypass (D2.3, D2.31). */
export const vbmTerrain = (env: QueryEnv, hex: HexId): boolean => BYPASS_TERRAIN(terrainOf(env, hex).id);

/** One way the moving vehicle could go along a hexside in Bypass now. */
export interface VbmOption {
  to: HexId;
  along: HexId;
  pos: VbmPos;
  /** The VCA hexspine it will have once there. */
  vca: number;
  newHex: boolean;
}

/** Every hexside step in Bypass the moving vehicle's position and heading allow, legal or not. */
declare module '@asl/engine' {
  interface QueryCatalog {
    /** Why `vehicle` may not use VBM at all, or null: a DD tank with screens erect (ASLRB D16.12), an Aerosan (D17.21). */
    'vehicle.vbmIllegal': { ctx: { vehicle: PieceId }; value: string | null };
    /**
     * MP a vehicle pays for each hexside it moves along in VBM, on top of the step's cost (ASLRB E11.2: a Convoy vehicle's
     * extra MP "per hexside if using VBM"); 0 by default. A rule that charges it so leaves `vehicle.extraMp` alone when that
     * query's `vbm` is set.
     */
    'vehicle.vbmSideMp': { ctx: { vehicle: PieceId }; value: number };
  }
}

export function vbmOptions(env: QueryEnv, ms: Moving, p: Piece): VbmOption[] {
  if (env.query('vehicle.vbmIllegal', { vehicle: p.id }, null)) return [];
  const t = travel(env, ms, p);
  if (!t) return [];
  // From Bypass it goes along a new hexside only after its VCA change at the CAFP (D2.33).
  if (t.pos && ms.vehicle.vbmTurn === undefined) return [];
  const face = reversing(ms) ? mod6(t.dir + 3) : t.dir;
  const map = statics(env).map;
  const out: VbmOption[] = [];
  for (const s of sideAlong(env, t.pos?.hex ?? ms.hex!, t.corner, t.dir)) {
    const cafp = cafpFor(s.side, face);
    const along = sideHex(map, s.hex, s.side);
    if (cafp === null || !along) continue;
    out.push({ to: s.hex, along, pos: { hex: s.hex, side: s.side, cafp }, vca: toSpine(face), newHex: s.hex !== ms.hex });
  }
  return out;
}

/** The same hexside, seen from either hex. */
const sameSide = (env: QueryEnv, a: { hex: HexId; side: number }, b: { hex: HexId; side: number }): boolean => {
  if (a.hex === b.hex) return a.side === b.side;
  const map = statics(env).map;
  const ha = map.hex(a.hex);
  const hb = map.hex(b.hex);
  if (!ha || !hb) return false;
  const pa = [cornerPoint(ha.cube, a.side), cornerPoint(ha.cube, a.side + 1)];
  const pb = [cornerPoint(hb.cube, b.side), cornerPoint(hb.cube, b.side + 1)];
  return (near(pa[0]!, pb[0]!) && near(pa[1]!, pb[1]!)) || (near(pa[0]!, pb[1]!) && near(pa[1]!, pb[0]!));
};

/** Whether a vehicle may not use VBM while towing (C10.1 [EXC: a 5/8" 76-107mm MTR]). */
function towingBars(env: QueryEnv, id: PieceId): boolean {
  const gun = towedGunOf(env, id);
  if (!gun) return false;
  const g = defOf(env, gun) as { type?: string; caliber?: number };
  return !(g.type === 'MTR' && (g.caliber ?? 0) >= 76 && (g.caliber ?? 0) <= 107);
}

/** MP for the step (D2.3, D2.21): twice the non-obstacle cost of the hex, its SMOKE and a climb into it, multiplied in Reverse. */
export function vbmCost(env: QueryEnv, ms: Moving, p: Piece, o: VbmOption): number {
  const d = moverDef(env, p)!;
  const og = env.query('vehicle.columnMp', { vehicle: p.id, hex: o.to, kind: 'roadOg' }, d.tracked ? 1 : 3);
  const climb = o.newHex && ms.hex && levelOf(env, o.to) > levelOf(env, ms.hex) ? 4 : 0;
  const smoke = inSmoke(env, o.to) ? 1 : 0;
  // Penalties for entering the hex itself (Wire B26.44, overstacking A5.11) once, on the first hexside.
  const extra = (o.newHex ? env.query('vehicle.extraMp', { vehicle: p.id, hex: o.to, vbm: true }, 0) : 0) + env.query('vehicle.vbmSideMp', { vehicle: p.id }, 0);
  return env.query('vehicle.stepEntryCost', { ms, to: o.to }, 2 * (og + climb + smoke) + extra);
}

/** Why vehicle `id` may not be in Bypass at `pos` (whatever brings it there), the board art's clearance aside, or null. */
function positionRefusal(env: QueryEnv, id: PieceId, pos: VbmPos): string | null {
  const map = statics(env).map;
  const name = map.hex(pos.hex)?.id ?? pos.hex;
  if (!BYPASS_TERRAIN(terrainOf(env, pos.hex).id)) return `VBM is allowed only in woods and building hexes, to bypass those obstacles: ${name} is neither (ASLRB D2.31)`;
  if (rubbleAt(env, pos.hex)) return `No VBM in a rubble hex (ASLRB D2.31)`;
  if (isAblaze(env, pos.hex)) return `No VBM in a hex containing a Blaze (ASLRB D2.31)`;
  const here = map.hex(pos.hex)!;
  const ends = [cornerPoint(here.cube, pos.side), cornerPoint(here.cube, pos.side + 1)];
  for (const rb of roadblockObstacles(env)) {
    const h = map.hex(rb.a);
    if (!h) continue;
    const r = [cornerPoint(h.cube, rb.k), cornerPoint(h.cube, rb.k + 1)];
    if (r.some((a) => ends.some((b) => near(a, b)))) return 'No VBM along a hexside that meets a roadblock hexside, vertices included (ASLRB D2.31, B29.4)';
  }
  for (const v of Object.values(env.state.pieces)) {
    if (v.id === id || !vehicle(env, v)) continue;
    const at = vbmOf(env.state, v);
    if (at && sameSide(env, at, pos)) return `${isWreck(v) ? 'A wreck' : 'Another vehicle'} in Bypass already occupies that hexside (ASLRB D2.31)`;
  }
  return null;
}
const clearOf = (env: QueryEnv, pos: VbmPos): boolean => ((statics(env).map.vbmSides?.(pos.hex) ?? 0) & (1 << pos.side)) !== 0;

/** One way vehicle `p` could set up in Bypass in `hex` (Q&A to A2.9 & D2.34), with its VCA and why not, if not. */
export interface VbmSetupOption {
  pos: VbmPos;
  along: HexId;
  vca: number;
  refusal: string | null;
}

/** Every hexside and CAFP vehicle `p` might set up in Bypass at in `hex` (each hexside twice, one per heading). */
export function vbmSetupOptions(env: QueryEnv, p: Piece, hex: HexId): VbmSetupOption[] {
  const map = statics(env).map;
  if (!map.hex(hex)) return [];
  const out: VbmSetupOption[] = [];
  for (let side = 0; side < 6; side++) {
    const along = sideHex(map, hex, side);
    if (!along) continue;
    for (const cafp of [side, mod6(side + 1)]) {
      const pos = { hex, side, cafp };
      const refusal = positionRefusal(env, p.id, pos) ?? (clearOf(env, pos) ? null : CLEARANCE_TEXT);
      out.push({ pos, along, vca: toSpine(vbmFacing(pos)), refusal });
    }
  }
  return out;
}

/** Why a setup's vehicles may not start in Bypass as it says (Q&A to A2.9 & D2.34), or null. */
export function vbmSetupIllegal(env: QueryEnv, action: SetupAction): string | null {
  for (const [id, x] of Object.entries(action.vehicles ?? {})) {
    if (!x.bypass) continue;
    const p = env.state.pieces[id];
    const at = action.placements[id];
    if (!p || !vehicle(env, p) || !at) return 'Only a vehicle set up on the map may start in Bypass';
    const hex = hexOfLoc(at);
    const o = vbmSetupOptions(env, p, hex).find((y) => y.pos.side === x.bypass!.side && y.pos.cafp === x.bypass!.cafp);
    if (!o) return 'In Bypass a vehicle lies along a hexside of its hex, its CAFP one end of it (ASLRB D2.3)';
    if (o.refusal) return o.refusal;
    if (x.vca !== o.vca) return 'In Bypass the VCA lies along its hexside toward the CAFP (ASLRB D2.3, D2.34)';
    const tow = Object.entries(action.guns ?? {}).find(([, g]) => g.tow === id)?.[0];
    if (tow) {
      const g = defOf(env, env.state.pieces[tow]!) as { type?: string; caliber?: number };
      if (!(g.type === 'MTR' && (g.caliber ?? 0) >= 76 && (g.caliber ?? 0) <= 107)) return 'A vehicle towing a Gun may not use VBM (ASLRB C10.1)';
    }
  }
  return null;
}

/** Why the step is refused, `clearance` when only the hexside's clearance (the board art) stops it, or null. */
function optionRefusal(env: QueryEnv, ms: Moving, p: Piece, o: VbmOption): string | null {
  const why = positionRefusal(env, p.id, o.pos);
  if (why) return why;
  const cost = vbmCost(env, ms, p, o);
  const left = moveInternals.remaining(ms, p.id);
  if (cost > left) return `VBM along that hexside costs ${cost} MP (${left} left)`;
  if (!clearOf(env, o.pos)) return 'clearance';
  return null;
}
const CLEARANCE_TEXT = 'The obstacle comes within a counter\'s edge of that hexside: no VBM along it (ASLRB D2.3)';

/** Why the moving vehicle may not start a VBM step at all now, or null. */
function moverRefusal(env: QueryEnv, ms: Moving, p: Piece): string | null {
  if (!ms.vehicle.started) return 'Start the vehicle first (1 MP)';
  if (ms.halted) return 'The vehicle has come to a halt';
  if (isBogged(p)) return 'A bogged vehicle may not leave its position';
  if (ms.vehicle.minimumMove) return 'No further move after a Minimum Move (ASLRB D2.15)';
  if (towingBars(env, p.id)) return 'A vehicle towing a Gun may not use Bypass (ASLRB C10.1)';
  return null;
}

/** The legal VBM step the action names, or why it is refused. */
function stepFor(env: QueryEnv, ms: Moving, p: Piece, to: HexId, via: HexId[], declared?: number): { o: VbmOption; clear: boolean } | string {
  const pre = moverRefusal(env, ms, p);
  if (pre) return pre;
  if (declared !== undefined) return 'No higher MP expenditure may be declared for a VBM hexside (Q&A to D2.18)';
  if (via.length !== 1) return 'A vehicle goes along one hexside at a time in Bypass (ASLRB D2.3)';
  const all = vbmOptions(env, ms, p);
  const o = all.find((x) => x.to === to && x.along === via[0]);
  if (!o) {
    const pos = vbmOf(env.state, p);
    if (pos && pos.hex === ms.hex && ms.vehicle.vbmTurn === undefined) return 'In Bypass the vehicle goes on along a new hexside only after a VCA change (1 MP) to a free hexspine of its CAFP (ASLRB D2.33)';
    return 'VBM goes along the hexside straight ahead of the vehicle\'s VCA (or, in Reverse, behind it) (ASLRB D2.3, D2.22, D2.33)';
  }
  const why = optionRefusal(env, ms, p, o);
  if (why && why !== 'clearance') return why;
  return { o, clear: why !== 'clearance' };
}

/** The legal VBM steps now (clear hexsides only: the art is public, D2.3). */
function legalSteps(env: QueryEnv, ms: Moving, p: Piece): { o: VbmOption; cost: number }[] {
  if (moverRefusal(env, ms, p)) return [];
  return vbmOptions(env, ms, p)
    .filter((o) => !optionRefusal(env, ms, p, o))
    .map((o) => ({ o, cost: vbmCost(env, ms, p, o) }));
}

/** Set the vehicle's Bypass position and facing (its turret turned with the hull). */
function placeAt(ctx: Ctx, p: Piece, o: VbmOption) {
  const d = moverDef(ctx, p)!;
  const from = vcaOf(p);
  const delta = mod6(o.vca - from);
  setTags(ctx, p.id, { [VBM]: encode(o.pos), ...(delta ? { [T3.vca]: o.vca, [T2.ca]: d.turret === 'NT' ? o.vca : mod6(tcaOf(ctx, p) + delta) } : {}) });
}

function vbmStep(ctx: Ctx, ms: Moving, p: Piece, to: LocId, via: HexId[], cost: number) {
  const s = stepFor(ctx, ms, p, hexOfLoc(to), via);
  if (typeof s === 'string') throw new Error(s);
  const { turnTo: _t, vbmTurn: _v, ...vrest } = ms.vehicle;
  void _t;
  void _v;
  if (!s.clear) {
    // D2.3: the MP are spent where it stands (the erratum's "previously occupied hex/hexside"), and one more to stop there.
    ctx.emit(VBM_REFUSED_EVENT, { vehicle: p.id, pos: s.o.pos, along: s.o.along, mp: cost } satisfies VbmStepEvent);
    spendVehicle(ctx, ms, cost, {}, {});
    const after = moveState(ctx) as Moving;
    const left = moveInternals.remaining(after, p.id);
    // Not in an enemy AFV's hex it may not stop in: there it ends non-stopped in that Location (Q&A to D2.3 & D2.6).
    const barred = !!enemyAfvStopBar(ctx, after, p);
    if (left < 1 && !barred) ctx.emit('sk1.move.state', { state: { ...after, vehicle: { ...after.vehicle, vbmEsb: true } } });
    else if (left >= 1 && !barred) {
      spendVehicle(ctx, after, 1, { ...vrest, stopped: true, started: false, freeStop: false });
      if (p.tags[T3.motion]) setTags(ctx, p.id, { [T3.motion]: null, [T3.movingTarget]: true });
      ctx.emit('sk3.vehicle.move', { vehicle: p.id, kind: 'stop', mp: 1, hex: ms.hex });
    }
    moveInternals.afterMfExpenditure(ctx);
    return;
  }
  placeAt(ctx, p, s.o);
  ctx.emit(VBM_STEP_EVENT, { vehicle: p.id, pos: s.o.pos, along: s.o.along, mp: cost } satisfies VbmStepEvent);
  if (s.o.newHex) {
    const next: MoveState = { ...ms, vehicle: vrest };
    ctx.emit('sk1.move.state', { state: next });
    ctx.proc<MoveEnterFn>(MOVE_ENTER)(ctx, next, s.o.to, cost, false, undefined);
    return;
  }
  // Along another hexside of the same hex: an expenditure where it stands, and a new hexside (D2.1, C.8).
  spendVehicle(ctx, { ...ms, vehicle: vrest } as Moving, cost, {});
  setTags(ctx, p.id, { [T3.movingTarget]: true });
  moveInternals.afterMfExpenditure(ctx);
}

/** Why the moving vehicle in Bypass may not change its VCA to `vca` (D2.33), or null. */
function bypassTurnRefusal(env: QueryEnv, ms: Moving, p: Piece, pos: VbmPos, vca: number): string | null {
  if (!Number.isInteger(vca) || vca < 0 || vca > 5) return 'A Vehicle Covered Arc is a hexspine 0-5';
  if (!ms.vehicle.started) return 'Start the vehicle first (1 MP)';
  if (ms.halted) return 'The vehicle has come to a halt';
  if (isBogged(p)) return 'A bogged vehicle may not change its VCA';
  if (ms.vehicle.minimumMove) return 'No VCA change in the MPh of a Minimum Move (ASLRB D2.15)';
  if (ms.vehicle.vbmTurn !== undefined) return 'It has changed its VCA at the CAFP: it must now go along that hexside (ASLRB D2.33)';
  const face = vbmFacing(pos);
  if (toCorner(vca) !== mod6(face + 1) && toCorner(vca) !== mod6(face - 1)) return 'In Bypass the VCA may change only to the two free hexspines of its CAFP (ASLRB D2.33)';
  const left = moveInternals.remaining(ms, p.id);
  if (left < 1) return 'A VCA change in Bypass costs 1 MP';
  const back = reversing(ms);
  const dir = toCorner(back ? mod6(vca + 3) : vca);
  const after: Moving = { ...ms, spent: { ...ms.spent, [p.id]: (ms.spent[p.id] ?? 0) + 1 }, vehicle: { ...ms.vehicle, vbmTurn: dir } };
  if (!legalSteps(env, after, p).length) return 'After that VCA change it could not go on along that hexside in Bypass (the art, its MP, or D2.31): it must move to the next CAFP (ASLRB D2.33)';
  return null;
}

/** Whether `v`, a vehicle in Bypass, and `t` sit on opposite hexsides of the same hex (D2.6: out of each other's LOS). */
function oppositeInHex(env: QueryEnv, v: Piece, t: Piece): boolean {
  const a = vbmOf(env.state, v);
  const b = vbmOf(env.state, t);
  return !!a && !!b && a.hex === b.hex && mod6(a.side - b.side) === 3;
}

export const aslVbmModule: RuleModule = {
  id: 'asl.vbm',
  ref: 'ASLRB D2.3-D2.34, D2.6, C10.1, B26.44, B29.4',
  summary: 'Vehicular Bypass Movement: along hexsides of woods and building hexes, at twice the Open Ground cost; stationary Bypass.',
  requires: ['asl.bypass', 'asl.reverse'],
  install(r) {
    r.event<VbmStepEvent>({ type: VBM_STEP_EVENT, apply() {} });
    r.event<VbmStepEvent>({ type: VBM_REFUSED_EVENT, apply() {} });

    // ------------------------------------------------------------ setup in Bypass (Q&A to A2.9 & D2.34)
    r.contribute({
      id: 'asl.vbm.setup',
      query: 'setup.illegal',
      ref: 'ASLRB D2.34',
      apply(v, { action }, env) {
        if (v) return v;
        return vbmSetupIllegal(env, action);
      },
    });
    r.procedure<SetupPlacedFn>(SETUP_PLACED, (next) => (ctx, action, decision) => {
      next?.(ctx, action, decision);
      for (const [id, x] of Object.entries(action.vehicles ?? {}).sort(([a], [b]) => (a < b ? -1 : 1))) {
        const p = ctx.state.pieces[id];
        if (!x.bypass || !p || p.loc.kind !== 'hex') continue;
        setTags(ctx, id, { [VBM]: encode({ hex: p.loc.hex, side: x.bypass.side, cafp: x.bypass.cafp }) });
      }
    });

    // ------------------------------------------------------------ the steps
    r.contribute({
      id: 'asl.vbm.steps',
      query: 'move.bypassSteps',
      ref: 'ASLRB D2.3',
      apply(v, { ms }, env) {
        const m = movingVehicleOf(env, ms);
        if (!m) return v;
        return [...v, ...legalSteps(env, m.ms, m.p).map(({ o }) => ({ type: 'move.step' as const, to: o.to, bypass: [o.along] }))];
      },
    });
    r.contribute({
      id: 'asl.vbm.illegal',
      query: 'move.bypassIllegal',
      ref: 'ASLRB D2.3, D2.31, D2.33',
      layer: 200,
      apply(v, { ms, to, bypass }, env) {
        const m = movingVehicleOf(env, ms);
        if (!m) return v;
        if (!bypass) return v;
        const s = stepFor(env, m.ms, m.p, hexOfLoc(to), bypass);
        return typeof s === 'string' ? s : null;
      },
    });
    r.contribute({
      id: 'asl.vbm.fromBypass',
      query: 'vehicle.stepIllegal',
      ref: 'ASLRB D2.33',
      layer: 30,
      apply(v, { ms, to }, env) {
        if (v) return v;
        const m = movingVehicleOf(env, ms);
        if (!m) return v;
        const t = travel(env, m.ms, m.p);
        if (!t?.pos) return v;
        if (m.ms.vehicle.vbmTurn !== undefined) return 'After its VCA change at the CAFP it must go along that hexside (ASLRB D2.33)';
        const ahead = hexAhead(env, t.pos.hex, t.corner, t.dir);
        return to === ahead ? v : `From Bypass the vehicle enters only ${ahead ?? 'the hex'} ${reversing(m.ms) ? 'behind its rear vertex' : 'ahead of its CAFP'} outright, or changes its VCA at the CAFP to Bypass on (ASLRB D2.33)`;
      },
    });
    r.contribute({
      id: 'asl.vbm.cost',
      query: 'move.stepCost',
      layer: 700,
      ref: 'ASLRB D2.3, D2.21',
      when: ({ ms, bypass }) => !!ms.vehicle && !!bypass,
      apply(v, { ms, to, bypass }, env) {
        const m = movingVehicleOf(env, ms)!;
        const s = stepFor(env, m.ms, m.p, hexOfLoc(to), bypass!);
        return typeof s === 'string' ? v : vbmCost(env, m.ms, m.p, s.o);
      },
    });
    r.procedure<MoveBypassFn>(MOVE_BYPASS, (next) => (ctx, ms, to, via, cost) => {
      const m = movingVehicleOf(ctx, ms);
      if (!m || !via) return next?.(ctx, ms, to, via, cost);
      vbmStep(ctx, m.ms, m.p, to, via, cost);
    });
    // The cheapest move it could still make includes a VBM step (Q&A to D2.1 & D2.4: no ending in Motion short of a hex it
    // could still reach in Bypass).
    r.contribute({
      id: 'asl.vbm.otherSteps',
      query: 'vehicle.otherStepCosts',
      ref: 'ASLRB D2.4',
      apply(v, { ms, to }, env) {
        const m = movingVehicleOf(env, ms);
        return m ? [...v, ...legalSteps(env, m.ms, m.p).filter((s) => to === undefined || s.o.to === to).map((s) => s.cost)] : v;
      },
    });
    // No Bog Check for the obstacle, no all-MP or Minimum Move entry, the turret turned for 1 MP: in Bypass of the hex.
    r.contribute({
      id: 'asl.vbm.inBypass',
      query: 'vehicle.inBypass',
      ref: 'ASLRB D2.3, D3.12',
      apply: (v, { vehicle: id, hex }, env) => v || vbmTag(env.state.pieces[id])?.hex === hex,
    });
    // Wire in the hex still calls for its Bog Check (B26.44): `asl.wire.bogIn` comes after this.
    r.contribute({
      id: 'asl.vbm.noBog',
      query: 'vehicle.bogIn',
      layer: 50,
      ref: 'ASLRB D2.3, B26.44',
      apply: (v, { vehicle: id, hex }, env) => v && vbmTag(env.state.pieces[id])?.hex !== hex,
    });

    // ------------------------------------------------------------ VCA change at the CAFP (D2.33)
    r.contribute({
      id: 'asl.vbm.turn',
      query: 'vehicle.turnRefusal',
      ref: 'ASLRB D2.33',
      apply(v, { ms, vehicle: id, vca }, env) {
        const m = movingVehicleOf(env, ms);
        const pos = m && m.p.id === id ? vbmOf(env.state, m.p) : null;
        if (!m || !pos || pos.hex !== m.ms.hex) return v;
        return bypassTurnRefusal(env, m.ms, m.p, pos, vca);
      },
    });
    r.procedure<VehicleTurnFn>(VEHICLE_TURN, (next) => (ctx, vca) => {
      const m = movingVehicleOf(ctx, moveState(ctx));
      const pos = m ? vbmOf(ctx.state, m.p) : null;
      if (!m || !pos || pos.hex !== m.ms.hex) return next?.(ctx, vca);
      const dir = toCorner(reversing(m.ms) ? mod6(vca + 3) : vca);
      // Spent at its CAFP, which it keeps (with its Target Facing) until it moves on (D2.33; Q&A to D2.33).
      spendVehicle(ctx, m.ms, 1, { turned: true, vbmTurn: dir });
      ctx.emit('sk3.vehicle.move', { vehicle: m.p.id, kind: 'turn', mp: 1, vca: vcaOf(m.p), tca: tcaOf(ctx, m.p), spines: 1, hex: m.ms.hex });
      moveInternals.afterMfExpenditure(ctx);
    });
    r.contribute({
      id: 'asl.vbm.midTurn',
      query: 'vehicle.endIllegal',
      ref: 'ASLRB D2.33',
      apply: (v, { ms }, env) =>
        v ??
        (ms.vehicle?.vbmTurn !== undefined
          ? 'A vehicle changing its VCA in Bypass may not end its MPh there: it must go on to the next CAFP, or stop and reverse (ASLRB D2.33)'
          : ms.vehicle?.vbmEsb && !esbIllegal(env)
            ? 'Refused its Bypass with no MP left to stop, it must attempt Excessive Speed Breakdown to stop (Q&A to ASLRB D2.3 & D2.5)'
            : null),
    });
    // A stop leaves it where it was: at its old CAFP, its VCA change not taken up.
    r.on<{ vehicle: PieceId; kind: string }>({
      id: 'asl.vbm.stop',
      event: 'sk3.vehicle.move',
      handler(ctx, ev) {
        if (ev.payload.kind !== 'stop') return;
        const ms = moveState(ctx);
        if (ms?.vehicle?.vbmTurn === undefined) return;
        const { vbmTurn: _v, ...rest } = ms.vehicle;
        void _v;
        ctx.emit('sk1.move.state', { state: { ...ms, vehicle: rest } });
      },
    });
    // D2.33: a vehicle in stationary Bypass "can only change VCA if exiting that Bypass hexside": not to fire.
    r.contribute({
      id: 'asl.vbm.stationaryTurn',
      query: 'vehicle.cannotTurn',
      ref: 'ASLRB D2.33',
      apply(v, { vehicle: id }, env) {
        if (v) return v;
        const p = env.state.pieces[id];
        if (!vbmOf(env.state, p)) return null;
        return moveState(env)?.units[0] === id ? null : 'A vehicle in stationary Bypass cannot change its VCA to take a shot (ASLRB D2.33)';
      },
    });

    // ------------------------------------------------------------ D2.6: out of the enemy AFV's LOS
    r.contribute({ id: 'asl.vbm.outOfLos', query: 'vehicle.outOfLosOf', ref: 'ASLRB D2.6', apply: (v, { vehicle: id, target }, env) => v || oppositeInHex(env, pieceOf(env, id), pieceOf(env, target)) });

    // ------------------------------------------------------------ D2.38 TEM: in the Open Ground part of the hex
    // A vehicle in Bypass, and whoever rides it (D2.36: it never is in the obstacle), gets no beneficial TEM of the woods
    // or building it Bypasses, but against Residual FP (A8.2). One DR serves the whole Location, so a stack only partly in
    // Bypass keeps the TEM, as for Infantry (A4.3).
    r.suppress<'fire.drm'>({ id: 'asl.vbm.no-tem', query: 'fire.drm', target: 'sk1.drm.tem', ref: 'ASLRB D2.38', label: 'in Bypass: Open Ground part of the hex', when: ({ attack }, env) => !attack.residual && allTargetsInVbm(env, attack.targets) });
    r.suppress<'fire.drm'>({ id: 'asl.vbm.no-fortified', query: 'fire.drm', target: FORTIFIED_DRM, ref: 'ASLRB D2.38', when: ({ attack }, env) => !attack.residual && allTargetsInVbm(env, attack.targets) });
    r.suppress<'ordnance.thDrm'>({ id: 'asl.vbm.no-th-tem', query: 'ordnance.thDrm', target: 'sk2.th.tem', ref: 'ASLRB D2.38', label: 'in Bypass: Open Ground part of the hex', when: (sc, env) => !!sc.targetVehicle && allTargetsInVbm(env, [sc.targetVehicle]) });

    // A23.61: a DC may be Placed or Thrown at a vehicle in Bypass in the thrower's own Location (its Target Facing the rear).
    r.contribute({ id: 'asl.vbm.dcSameLocation', query: 'dc.bypassSameLocation', ref: 'ASLRB A23.61, D2.36', apply: (v, { vehicle: id, loc }, env) => v || vbmOf(env.state, env.state.pieces[id])?.hex === hexOfLoc(loc) });

    // A12.42: a vehicle that ends its MPh in Bypass of a concealed enemy's Location makes them take the PAATC (A12.41) then,
    // or reveal themselves; it is told nothing of hidden units as it enters, and has no effect on the hex beside it.
    r.procedure<MoveFinishFn>(MOVE_FINISH, (next) => (ctx) => {
      const m = movingVehicleOf(ctx, moveState(ctx));
      if (m?.ms.hex && vbmOf(ctx.state, m.p)?.hex === m.ms.hex) ctx.proc<BypassCzFn>(BYPASS_CZ)(ctx, m.ms, m.ms.hex, 'end');
      next?.(ctx);
    });

    // ------------------------------------------------------------ the position comes off when the vehicle leaves the hex
    r.on<{ id: PieceId }>({
      id: 'asl.vbm.moved',
      event: 'piece.moved',
      handler(ctx, ev) {
        const p = ctx.state.pieces[ev.payload.id];
        const tag = vbmTag(p);
        if (p && tag && (p.loc.kind !== 'hex' || hexOf(ctx.state, p) !== tag.hex)) setTags(ctx, p.id, { [VBM]: null });
      },
    });
    // Exiting the map from Bypass (D2.33: straight on off the edge) moves the counter off without a piece.moved.
    r.on<{ unit: PieceId }>({
      id: 'asl.vbm.exited',
      event: 'sk1.exited',
      handler(ctx, ev) {
        const p = ctx.state.pieces[ev.payload.unit];
        if (p && vbmTag(p) && p.loc.kind !== 'hex') setTags(ctx, p.id, { [VBM]: null });
      },
    });
    // Entering a hex outright (not in Bypass of it) leaves Bypass, also of a hex it stood in (a vehicle never re-enters
    // its own hex, D2.33, but a module moving it in place would).
    r.procedure<MoveEnterFn>(MOVE_ENTER, (next) => (ctx, ms, to, cost, woods, extra) => {
      const m = movingVehicleOf(ctx, ms);
      const tag = vbmTag(m?.p);
      if (m && tag && tag.hex !== hexOfLoc(to)) setTags(ctx, m.p.id, { [VBM]: null });
      next?.(ctx, ms, to, cost, woods, extra);
    });
  },
};
