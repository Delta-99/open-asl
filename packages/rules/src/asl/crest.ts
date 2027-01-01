import { Layer, type Ctx, type HexId, type Piece, type PieceId, type QueryEnv, type RuleModule, type SideId } from '@asl/engine';
import { hexOfLoc, isGroundLoc, locId, locOf, locationAt, parseLoc, type LocId, type SubLoc } from '../common/location';
import { byId, defOf, isPersonnelDef, otherSide, personnelAt, statics } from '../common/pieces';
import { hexPixel } from '../common/map';
import { sidePoint, sideToward } from '../common/hexCorners';
import type { SwDef } from '../common/statics';
import { AP, type AdvanceAction, type AdvanceEnterFn } from '../sk1/advance';
import { ffmoApplies, partLoc, type FireAttackCtx } from '../sk1/fire';
import { hasLos, isVisibleTo, knownEnemyOccupantsAt } from '../sk1/known';
import { moveLoc } from '../sk1/moveState';
import { ROUT_START_SIDE, type RoutStartSideFn } from '../sk1/rout';
import { isBroken, isGoodOrder, isPinned, mmc, pieceOf, setTags, smc } from '../sk1/status';
import { terrainOf } from '../sk1/terrain';
import { heightAdvantage, heightOf, levelOf } from '../sk2/elevation';
import type { ShotCtx } from '../sk2/ordnance';
import { isCliffHexside } from './cliffs';
import { isCz } from './concealment';
import { isCavalry } from './cavalry';
import { depressionMf, inDepression, isBridgeOverDepression, isDepression } from './depressions';
import { rubbleState } from './rubble';

/*
 * Crest status (ASLRB B20.9-B20.98; A.6, A2.8, A2.9, A4.44, A8.21, A12.15 "forced back ... placed IN it", B24.2 gully-rubble).
 *
 * A Depression hex (gully or stream, B19, B20) holds units at two heights: IN the Depression, at its bottom, and in Crest
 * status at ground level along one side of it (A.6). Here Crest status is a Location of its own, `hex:crestK`, K the map
 * hexside its Crest counter's middle protected hexside is (B20.91: "the middle of the three hexsides it could conceivably
 * protect"), so LOS and height follow from the Location (`loc.height`: the hex's level plus one, ground level, B20.92 EX "a
 * ground level target"), as do A2.8 ("a Crest leader cannot affect units IN a Depression") and A4.43/A4.44 (no Transfer
 * or Recovery between Crest and IN). Where the rules treat the two as one ASL Location this module joins them:
 * - B20.98: both count toward the hex's stacking (`stack.sharedLocations`).
 * - A4.14: no MPh entry into IN or Crest status of a hex holding a Known enemy unit in the other.
 * - Close Combat: the hex's CC includes the units in Crest status (`cc.units`, `cc.across`, `advance.enemyThere`).
 * - B20.92: "All fire traced INTO a Depression hex affects units both IN the Depression and units in Crest status in the
 *   same hex with the same DR. However, same-level, non-adjacent Direct Fire which is valid against Crest status Infantry
 *   does not affect units IN that Depression" (`fire.targetLocations`). Fire at Crest status affects every Crest unit of
 *   the hex, whatever its direction (one Crest Location of the hex is as good as another to the LOF). Indirect Fire
 *   attacks them all (`fire.indirectLocations`).
 * - A8.21: "fire that cannot affect units IN a Depression leaves Residual FP only on a Crest counter": Residual FP is
 *   left on every Location the attack affected.
 *
 * The rules, sentence by sentence
 * - B20.9: Crest status in "any Depression hex that contains neither a ford nor a bridge" (no ford counter exists here),
 *   "never ... along a Depression Cliff hexside"; several Crest counters may face different ways in one hex.
 * - B20.91: Good Order Infantry IN the Depression claim Crest status in the APh (no MF; the counter is placed) or for two MF
 *   in the MPh (four in a gully-rubble hex, B24.2); Good Order Infantry outside a Depression claim it as they enter, across
 *   the hexside they cross, for one MF less than the normal COT of the hex (never across a Depression hexside). Units may
 *   set up in it (A2.9). The middle hexside may not be a Depression hexside.
 * - B20.91: "entrenched one level higher than the Depression against all Direct Fire attacks across any of the front three
 *   hexsides ... which are not crossed by a Depression hexside" (`crestTem`); B20.92: none against Indirect Fire, OVR, a
 *   firer with a LOS INTO the hex, or fire not traced through a protective hexside (a vertex with one is through it: Q&A
 *   to B20.92). No FFMO for an entrenched unit (B27.42). Not against a Sniper (Q&A to A14.21 & B20.92): a Sniper attack
 *   has no firer. In a gully-rubble hex the unit takes the rubble TEM instead (B24.2).
 * - B20.93: no move from one Crest status to another (APh included). Out to a non-Depression hex across one of the three
 *   front hexsides "as if ... leaving a foxhole (one MF & COT or normal APh capability)"; to any other hex, first out of
 *   Crest status INTO the Depression "as if ... entering it from an adjacent non-Depression hex" (its normal COT). In the
 *   APh such a move is one advance whose MF are added up (B20.93 EX: CX by A4.72 for the T4 case).
 * - B20.94: fire at a target not within the Crest front is Area Fire (x½; a target in the unit's own hex is not within
 *   it). In CC: -2 to attacks on Crest units and +2 to theirs unless their opponents had just entered the hex through a
 *   protected Crest hexside (`crestEntry`, set as they advance or move in this Player Turn); Crest units held in Melee drop
 *   to IN at once.
 * - B20.95: only LMG, DC, LATW, FT and inherent SW besides inherent FP may fire from Crest status; unpossessed SW fall IN.
 * - B20.96: broken Crest units must leave it in the RtPh: they are placed IN at the start of their side's RtPh (leaving
 *   Crest status within the hex) and rout from there as any unit IN the Depression; no router enters Crest status.
 * - B20.97: Fortifications are IN the Depression (no fortification counter is placed in a Crest Location).
 * - A12.15 (forced back by Detection): a unit forced back to a Depression Location is placed IN it.
 * Only Infantry hold Crest status (B20.9): no vehicle, Gun, Cavalry or unpossessed weapon is ever in it.
 */

export const CREST_PREFIX = 'crest';
/** The tag of a unit that entered a hex this Player Turn holding enemy Crest units: `${hex}:${hexside}` crossed (B20.94). */
export const CREST_ENTRY = 'crestEntry';

const mapOf = (env: QueryEnv) => statics(env).map;

/** The Crest Location of `hex` whose middle protected hexside is `k`. */
export const crestLoc = (hex: HexId, k: number): LocId => locId(hex, 0, `${CREST_PREFIX}${k}` as SubLoc);
/** The middle hexside of a Crest Location, or null for any other Location. */
export function crestDirOf(loc: LocId): number | null {
  const sub = parseLoc(loc).sub;
  return sub && sub.startsWith(CREST_PREFIX) ? Number(sub.slice(CREST_PREFIX.length)) : null;
}
export const isCrestLoc = (loc: LocId): boolean => crestDirOf(loc) !== null;
export const inCrest = (p: Piece | undefined): boolean => !!p && p.loc.kind === 'hex' && !!p.loc.sub && p.loc.sub.startsWith(CREST_PREFIX);

const mod6 = (k: number) => ((k % 6) + 6) % 6;
const dirsCache = new WeakMap<object, Map<HexId, number[]>>();

/** The hexsides a Crest counter of `hex` may face (B20.9, B20.91): none in a bridge hex or outside a Depression. */
export function crestDirs(env: QueryEnv, hex: HexId): number[] {
  const map = mapOf(env);
  let cache = dirsCache.get(map);
  if (!cache) dirsCache.set(map, (cache = new Map()));
  let v = cache.get(hex);
  if (v) return v;
  v = [];
  if (isDepression(env, hex) && !isBridgeOverDepression(env, hex)) {
    const dep = map.depressionSides?.(hex) ?? 0;
    for (const nb of map.neighbors(hex)) {
      const k = sideToward(map, hex, nb);
      if (k === null || dep & (1 << k) || isCliffHexside(env, hex, nb)) continue;
      v.push(k);
    }
    v.sort((a, b) => a - b);
  }
  cache.set(hex, v);
  return v;
}
/** The Crest Locations of `hex`. */
export const crestLocs = (env: QueryEnv, hex: HexId): LocId[] => crestDirs(env, hex).map((k) => crestLoc(hex, k));
/** The Locations of one ASL Location of a Depression hex: IN it and its Crest statuses (A.6); `[loc]` for any other. */
export function depressionGroup(env: QueryEnv, loc: LocId): LocId[] {
  const hex = hexOfLoc(loc);
  if (!(isGroundLoc(loc) || isCrestLoc(loc))) return [loc];
  const crests = crestLocs(env, hex);
  return crests.length ? [hex, ...crests] : [loc];
}

/** The neighbour of `hex` across its hexside `k`. */
function across(env: QueryEnv, hex: HexId, k: number): HexId | undefined {
  const map = mapOf(env);
  return map.neighbors(hex).find((n) => sideToward(map, hex, n) === mod6(k));
}

/** The three hexsides a Crest counter facing `k` covers (B20.91). */
export const frontSides = (k: number): number[] => [mod6(k - 1), k, mod6(k + 1)];
/** Of those, the ones it protects: not crossed by a Depression hexside (B20.91). */
export const protectedSides = (env: QueryEnv, hex: HexId, k: number): number[] => {
  const dep = mapOf(env).depressionSides?.(hex) ?? 0;
  return frontSides(k).filter((s) => !(dep & (1 << s)));
};

/** The unit vector from the centre of `hex` toward the middle of its hexside `k`, and the vector toward `other`'s centre. */
function vectors(env: QueryEnv, hex: HexId, other: HexId, k: number) {
  const map = mapOf(env);
  const h = map.hex(hex)!;
  const o = map.hex(other) ?? map.offboardHex(other);
  const c = hexPixel(h.cube);
  const s = sidePoint(h.cube, k);
  const u = { x: s.x - c.x, y: s.y - c.y };
  const p = o ? hexPixel(o.cube) : c;
  const w = { x: p.x - c.x, y: p.y - c.y };
  return { u, w, lu: Math.hypot(u.x, u.y), lw: Math.hypot(w.x, w.y) };
}

/**
 * Whether `other` is within the Crest front of a Crest counter of `hex` facing `k` (B20.94): beyond its three front
 * hexsides, a line from the hex centre crossing one of them or their outer vertices. A target in the hex itself is not.
 */
export function inCrestFront(env: QueryEnv, hex: HexId, k: number, other: HexId): boolean {
  if (other === hex) return false;
  const { u, w, lu, lw } = vectors(env, hex, other, k);
  return (u.x * w.x + u.y * w.y) / (lu * lw) >= -1e-6;
}

/** Whether a LOF from `from` enters `hex` through its hexside `k` or one of that hexside's vertices. */
function throughSide(env: QueryEnv, hex: HexId, k: number, from: HexId): boolean {
  if (from === hex) return false;
  const { u, w, lu, lw } = vectors(env, hex, from, k);
  return (u.x * w.x + u.y * w.y) / (lu * lw) >= Math.cos(Math.PI / 6) - 1e-6;
}

/** Whether a LOF from `from` to the Crest Location facing `k` of `hex` crosses one of its protective hexsides (B20.91; a vertex with one: Q&A to B20.92). */
export const throughProtected = (env: QueryEnv, hex: HexId, k: number, from: HexId): boolean => protectedSides(env, hex, k).some((s) => throughSide(env, hex, s, from));

/** A gully-rubble hex: a Crest unit takes the rubble TEM, never the entrenchment (B24.2, "a combination gully-rubble hex"). */
const rubbled = (env: QueryEnv, hex: HexId) => !!rubbleState(env)[hex];

/** Whether a firer at `from` has a LOS INTO the Depression `hex` (A6.3, B20.92). */
const losInto = (env: QueryEnv, from: LocId, hex: HexId) => hexOfLoc(from) !== hex && hasLos(env, from, hex);

/**
 * The entrenchment benefit of Crest status a Direct Fire attack's target `unit` takes (B20.91, B20.92): +2, less the
 * firer's elevation advantage (B9.33, as any entrenchment), or 0. A Fire Group from several positions gives it the kindest.
 */
export function crestTem(env: QueryEnv, attack: Pick<FireAttackCtx, 'parts' | 'ordnance' | 'ovr' | 'snap' | 'target'>, unit: PieceId): number {
  const p = env.state.pieces[unit];
  if (!p || !inCrest(p) || !attack.parts.length || attack.ordnance?.indirect || attack.ovr || attack.snap) return 0;
  const loc = locOf(env.state, p)!;
  const hex = hexOfLoc(loc);
  if (rubbled(env, hex)) return 0;
  if (attack.parts.some((x) => x.kind === 'sw' && (defOf(env, pieceOf(env, x.piece)) as SwDef).type === 'FT')) return 0;
  const k = crestDirOf(loc)!;
  let best = 0;
  for (const part of attack.parts) {
    const from = partLoc(env, part);
    if (losInto(env, from, hex) || !throughProtected(env, hex, k, hexOfLoc(from))) continue;
    const red = Math.max(0, Math.floor(heightOf(env, from) - heightOf(env, loc)) - mapOf(env).distance(hexOfLoc(from), hex));
    best = Math.max(best, 2 - red);
  }
  return Math.max(0, best);
}

/** The Locations a Direct Fire attack on `target` from `from` affects in a Depression hex with Crest status (B20.92). */
export function crestTargetLocations(env: QueryEnv, target: LocId, from?: LocId[]): LocId[] {
  const group = depressionGroup(env, target);
  if (group.length < 2) return [target];
  const hex = hexOfLoc(target);
  // No firer (a DC, Residual FP: the Location itself) or fire traced INTO the hex by every firer: all of it.
  if (!from || !from.length || from.every((f) => losInto(env, f, hex) || hexOfLoc(f) === hex)) return group;
  return group.filter(isCrestLoc);
}

// ---------------------------------------------------------------- movement

/** Whether `p` is Infantry that may claim Crest status: Good Order, not Cavalry (B20.91). */
const crestCapable = (env: QueryEnv, p: Piece | undefined): boolean => !!p && isPersonnelDef(defOf(env, p)) && !!(mmc(env, p) || smc(env, p)) && isGoodOrder(env, p) && !isCavalry(env, p.id);

/** The ordinary MF of entering INTO the Depression `hex` (B19.4, B20.42-.43, the COT of its other terrain added). */
function intoMf(env: QueryEnv, unit: PieceId, from: HexId | null, hex: HexId): number {
  return env.query('move.cost', { unit, from, to: hex, viaRoad: false }, depressionMf(env, hex));
}

/** Why `units` (moving or advancing from `from`) may not enter `to`, as far as Crest status goes (B20.9-B20.93), or null. */
export function crestStepIllegal(env: QueryEnv, units: PieceId[], from: LocId, to: LocId, side: SideId): string | null {
  const toCrest = crestDirOf(to);
  const fromCrest = crestDirOf(from);
  const fromHex = hexOfLoc(from);
  const toHex = hexOfLoc(to);
  if (toCrest === null && fromCrest === null) {
    // A.6, A4.14: IN a Depression and its Crest status are one ASL Location.
    if (inDepression(env, to) && crestLocs(env, toHex).some((l) => knownEnemyOccupantsAt(env, l, side).length > 0) && fromHex !== toHex) return 'An enemy unit holds Crest status in that hex: it is the same Location (ASLRB A.6, A4.14)';
    return null;
  }
  if (toCrest !== null && fromCrest !== null) return 'No move from one Crest status to another (ASLRB B20.93)';
  if (toCrest !== null) {
    for (const u of units) if (!crestCapable(env, env.state.pieces[u])) return `${u}: only Good Order Infantry may claim Crest status (ASLRB B20.91)`;
    const enemy = [toHex, ...crestLocs(env, toHex)].some((l) => knownEnemyOccupantsAt(env, l, side).length > 0);
    if (enemy) return 'An enemy unit is in that Depression hex: Crest status is claimed only in a hex free of the enemy (ASLRB A.6, A4.14)';
    if (fromHex === toHex) return isGroundLoc(from) ? null : 'Crest status is claimed from IN the Depression of the hex';
    if (inDepression(env, from) || isDepression(env, fromHex) && isGroundLoc(from) && !isBridgeOverDepression(env, fromHex)) return 'Crest status is claimed on entering from outside a Depression (ASLRB B20.91)';
    if (sideToward(mapOf(env), toHex, fromHex) !== toCrest) return 'Crest status is claimed facing the hexside crossed to enter (ASLRB B20.91)';
    return null;
  }
  // Out of Crest status.
  if (to === fromHex) return null;
  const k = fromCrest!;
  const side_ = sideToward(mapOf(env), fromHex, toHex);
  if (side_ === null || !frontSides(k).includes(side_) || isDepression(env, toHex) || !isGroundLoc(to)) return 'Out of Crest status to another hex only across a front hexside into a non-Depression hex; otherwise move INTO the Depression first (ASLRB B20.93)';
  return null;
}

/** Whether `unit`, in Crest status in `from`, steps across one of its front hexsides into the non-Depression `to` (B20.93). */
function frontStep(env: QueryEnv, unit: PieceId, from: HexId | null, to: HexId): boolean {
  const p = env.state.pieces[unit];
  if (!from || from === to || !inCrest(p)) return false;
  const loc = locOf(env.state, p!)!;
  if (hexOfLoc(loc) !== from) return false;
  const s = sideToward(mapOf(env), from, to);
  return s !== null && frontSides(crestDirOf(loc)!).includes(s) && !isDepression(env, to);
}

/** The MF of a step within or out of Crest status that `move.cost` does not give (B20.91, B20.93), or null. */
function crestInHexCost(env: QueryEnv, unit: PieceId, from: LocId, to: LocId): number | null {
  const hex = hexOfLoc(from);
  if (hexOfLoc(to) !== hex) return null;
  // IN -> Crest status: two MF (four in gully-rubble, B24.2).
  if (isCrestLoc(to) && isGroundLoc(from)) return rubbled(env, hex) ? 4 : 2;
  // Crest status -> IN: as if entering from an adjacent non-Depression hex (B20.93).
  if (isCrestLoc(from) && isGroundLoc(to)) return intoMf(env, unit, across(env, hex, crestDirOf(from)!) ?? null, hex);
  return null;
}

/** What an advance from Crest status to another hex costs: out of Crest status, then the entry (B20.93 EX), or null. */
function crestAdvanceCost(env: QueryEnv, unit: PieceId, from: LocId, to: LocId, cost: number): number {
  const k = crestDirOf(from);
  if (k === null || hexOfLoc(to) === hexOfLoc(from)) return cost;
  const hex = hexOfLoc(from);
  const toHex = hexOfLoc(to);
  const s = sideToward(mapOf(env), hex, toHex);
  // Across a front hexside into a non-Depression hex: as leaving a foxhole, one MF and the COT (B20.93).
  if (s !== null && frontSides(k).includes(s) && !isDepression(env, toHex)) return cost;
  // Otherwise out of Crest status INTO the Depression, then on (B20.93 EX: "two MF ... plus another two MF to enter T4").
  return intoMf(env, unit, across(env, hex, k) ?? null, hex) + env.query('move.cost', { unit, from: hex, to: toHex, viaRoad: false, ...(isGroundLoc(to) ? {} : { loc: to }) }, cost);
}

// ---------------------------------------------------------------- the module

export const aslCrestModule: RuleModule = {
  id: 'asl.crest',
  ref: 'ASLRB B20.9-B20.98, A.6, A2.8',
  summary: 'Crest status in Depression hexes: claiming and leaving it, its entrenchment TEM through the protected hexsides, the fire it is reached by, Area Fire and SW limits, CC DRM, broken units and stacking.',
  requires: ['sk1.movement', 'sk1.fire', 'sk1.advance', 'sk1.rout', 'asl.locations', 'asl.depressions'],
  install(r) {
    // ---------------------------------------------------------------- Locations (A.6, B20.9)
    r.contribute({ id: 'asl.crest.locations', query: 'hex.locations', ref: 'ASLRB A.6, B20.9', layer: 60, apply: (v, { hex }, env) => {
      const c = crestLocs(env, hex);
      return c.length ? [...v, ...c.filter((l) => !v.includes(l))] : v;
    } });
    r.contribute({ id: 'asl.crest.height', query: 'loc.height', ref: 'ASLRB B20.92', layer: 60, apply: (v, { loc }, env) => (isCrestLoc(loc) ? levelOf(env, hexOfLoc(loc)) + 1 : v) });
    // A.8: Crest status is ADJACENT to IN its hex and to the neighbouring hexes (an APh may go there, B20.93); the ground of
    // a hex is ADJACENT to the Crest Locations of the Depression hexes beside it and of its own.
    r.contribute({
      id: 'asl.crest.adjacent',
      query: 'loc.adjacent',
      ref: 'ASLRB A.8, B20.91, B20.93',
      layer: 60,
      apply(v, { loc }, env) {
        const hex = hexOfLoc(loc);
        if (isCrestLoc(loc)) return [hex, ...mapOf(env).neighbors(hex)];
        if (!isGroundLoc(loc)) return v;
        const extra = [...crestLocs(env, hex), ...mapOf(env).neighbors(hex).flatMap((n) => crestLocs(env, n))];
        return extra.length ? [...v, ...extra.filter((l) => !v.includes(l))] : v;
      },
    });

    // ---------------------------------------------------------------- MPh (B20.91, B20.93)
    r.contribute({
      id: 'asl.crest.step',
      query: 'move.stepIllegal',
      ref: 'ASLRB B20.91, B20.93',
      apply: (v, { ms, to }, env) => v ?? (ms.vehicle && isCrestLoc(to) ? 'Only Infantry hold Crest status (ASLRB B20.9)' : ms.vehicle || !ms.hex ? null : crestStepIllegal(env, ms.units, moveLoc(ms)!, to, env.state.attacker)),
    });
    r.contribute({ id: 'asl.crest.vehicleLoc', query: 'vehicle.locAllowed', ref: 'ASLRB B20.9', layer: 900, apply: (v, { to }) => v && !isCrestLoc(to) });
    r.contribute({
      id: 'asl.crest.stepCost',
      query: 'move.stepCost',
      ref: 'ASLRB B20.91, B20.93',
      apply(v, { ms, to }, env) {
        if (ms.vehicle || !ms.hex) return v;
        const from = moveLoc(ms)!;
        const costs = ms.units.map((u) => crestInHexCost(env, u, from, to)).filter((c): c is number => c !== null);
        return costs.length ? Math.max(...costs) : v;
      },
    });
    // Into Crest status from outside: one MF less than the normal COT INTO the hex (B20.91 EX: one MF instead of two).
    r.contribute({
      id: 'asl.crest.entryMf',
      query: 'move.cost',
      ref: 'ASLRB B20.91',
      layer: Layer.Base + 10,
      label: () => 'one MF less than INTO the Depression: claiming Crest status (B20.91)',
      when: ({ loc }) => !!loc && isCrestLoc(loc),
      apply: (_v, { unit, from, to }, env) => Math.max(0, intoMf(env, unit, from, to) - 1),
    });
    // Out of Crest status across a front hexside: from ground level, one MF and the COT (B20.93), no Crest Line climbed
    // unless the hex entered is higher than ground level.
    r.suppress<'move.cost'>({
      id: 'asl.crest.noUphill',
      query: 'move.cost',
      target: 'sk2.move.crest',
      ref: 'ASLRB B20.93',
      when: ({ unit, from, to, loc }, env) => !loc && frontStep(env, unit, from, to) && levelOf(env, to) <= levelOf(env, from!) + 1,
    });
    r.contribute({
      id: 'asl.crest.leaveMf',
      query: 'move.cost',
      ref: 'ASLRB B20.93',
      layer: Layer.Base + 600,
      label: () => '+1 MF out of Crest status (B20.93)',
      when: ({ unit, from, to, loc }, env) => !loc && frontStep(env, unit, from, to),
      apply: (v) => v + 1,
    });

    // ---------------------------------------------------------------- APh (B20.91, B20.93)
    r.contribute({
      id: 'asl.crest.advance',
      query: 'advance.illegal',
      ref: 'ASLRB B20.91, B20.93',
      apply(v, { units, to, side }, env) {
        if (v) return v;
        const p = env.state.pieces[units[0]!];
        const from = p ? locOf(env.state, p) : null;
        if (!from) return null;
        // An advance may meet the enemy (CC): only a claim of Crest status needs a hex free of him.
        if (!isCrestLoc(from) && !isCrestLoc(to)) return null;
        // Out of Crest status to any ADJACENT ground Location, its MF added up (B20.93 EX).
        if (isCrestLoc(from) && !isCrestLoc(to)) return hexOfLoc(to) !== hexOfLoc(from) && !isGroundLoc(to) ? 'Out of Crest status only to the ground Location of a hex (ASLRB B20.93)' : null;
        return crestStepIllegal(env, units, from, to, side);
      },
    });
    r.contribute({
      id: 'asl.crest.advanceCost',
      query: 'advance.cost',
      ref: 'ASLRB B20.91, B20.93',
      apply(v, { unit, to }, env) {
        const from = locOf(env.state, pieceOf(env, unit));
        if (!from) return v;
        // In the APh IN a Depression a unit claims Crest status by staying in the hex and placing the counter (B20.91).
        if (isCrestLoc(to) && hexOfLoc(to) === hexOfLoc(from)) return 0;
        const inHex = crestInHexCost(env, unit, from, to);
        if (inHex !== null) return inHex;
        return crestAdvanceCost(env, unit, from, to, v);
      },
    });
    r.contribute({ id: 'asl.crest.advanceEnemy', query: 'advance.enemyThere', ref: 'ASLRB A.6, B20.9', apply: (v, { to, side }, env) => v || (inDepression(env, to) && crestLocs(env, hexOfLoc(to)).some((l) => personnelAt(env, l, otherSide(env.state, side)).length > 0)) });
    // B20.94: note the hexside of entry of units advancing into a hex where enemy units hold Crest status.
    r.procedure<AdvanceEnterFn>(AP.enter, (next) => (ctx, a) => {
      const hex = hexOfLoc(a.to);
      const before = Object.fromEntries(a.units.map((u) => [u, ctx.state.pieces[u] ? locOf(ctx.state, ctx.state.pieces[u]!) : null]));
      const enemyCrest = crestLocs(ctx, hex).some((l) => personnelAt(ctx, l, otherSide(ctx.state, a.side)).length > 0);
      next!(ctx, a);
      if (enemyCrest) noteEntry(ctx, a, before);
    });

    // ---------------------------------------------------------------- stacking (B20.98)
    r.contribute({ id: 'asl.crest.stacking', query: 'stack.sharedLocations', ref: 'ASLRB B20.98', apply: (v, { loc }, env) => (v.length === 1 && v[0] === loc ? depressionGroup(env, loc) : v) });

    // ---------------------------------------------------------------- RtPh (B20.96)
    r.contribute({ id: 'asl.crest.noRoutIn', query: 'rout.stepIllegal', ref: 'ASLRB B20.96', apply: (v, { to }) => v ?? (isCrestLoc(to) ? 'A routing unit never enters Crest status (ASLRB B20.96)' : null) });
    r.procedure<RoutStartSideFn>(ROUT_START_SIDE, (next) => (ctx, side) => {
      const broken = Object.values(ctx.state.pieces).filter((p) => p.side === side && inCrest(p) && isBroken(p)).sort(byId);
      for (const p of broken) dropToIn(ctx, p, 'broken');
      next!(ctx, side);
    });

    // ---------------------------------------------------------------- fire (B20.91, B20.92, B20.94, B20.95)
    r.contribute({ id: 'asl.crest.targets', query: 'fire.targetLocations', ref: 'ASLRB B20.92', apply: (v, { target, from }, env) => (v.length === 1 && v[0] === target ? crestTargetLocations(env, target, from) : v) });
    r.contribute({
      id: 'asl.crest.indirect',
      query: 'fire.indirectLocations',
      ref: 'ASLRB B20.92, C1.52',
      layer: 300,
      apply: (v, { target }, env) => {
        const g = depressionGroup(env, target);
        return g.length > 1 && v.includes(target) ? [...v, ...g.filter((l) => !v.includes(l))] : v;
      },
    });
    r.contribute({
      id: 'asl.crest.tem',
      query: 'fire.unitDrm',
      ref: 'ASLRB B20.91, B20.92, B27.3, B9.33',
      label: ({ attack, unit }, env) => `+${crestTem(env, attack, unit)} Crest status (entrenched, B20.91)${env.query('hex.tem', { hex: attack.target }, 0) > 0 ? `, not with the ${terrainOf(env, hexOfLoc(attack.target)).name} TEM` : ''}`,
      when: ({ attack, unit }, env) => attack.ordnance?.targetType !== 'ITT' && crestTem(env, attack, unit) > 0,
      apply(v, { attack, unit }, env) {
        const p = pieceOf(env, unit);
        const tem = env.query('hex.tem', { hex: hexOfLoc(locOf(env.state, p)!) }, 0);
        // Not cumulative with a positive TEM (B27.3); no Height Advantage against it (B10.31); no FFMO (B27.42).
        let drm = v + crestTem(env, attack, unit) - Math.max(0, tem);
        if (tem <= 0 && heightAdvantage(env, attack)) drm -= 1;
        if (ffmoApplies(env, attack) && !isPinned(p)) drm += 1;
        return drm;
      },
    });
    r.contribute({
      id: 'asl.crest.th',
      query: 'ordnance.thDrm',
      ref: 'ASLRB B20.91, B27.3, C3.33',
      label: '+ Crest status (entrenched, B20.91)',
      when: (sc, env) => sc.shot.targetType === 'ITT' && isCrestLoc(sc.target) && crestTh(env, sc) > 0,
      apply: (v, sc, env) => v + crestTh(env, sc),
    });
    r.contribute({
      id: 'asl.crest.areaFire',
      query: 'fire.partFp',
      ref: 'ASLRB B20.94',
      label: 'x½ Area Fire: from Crest status at a target outside its front (B20.94)',
      layer: 150,
      when: ({ attack, part }, env) => {
        if (part.kind !== 'inherent' && part.kind !== 'sw') return false;
        const p = env.state.pieces[part.firer];
        if (!inCrest(p)) return false;
        const loc = locOf(env.state, p!)!;
        return !inCrestFront(env, hexOfLoc(loc), crestDirOf(loc)!, hexOfLoc(attack.target));
      },
      apply: (v) => v / 2,
    });
    r.contribute({
      id: 'asl.crest.sw',
      query: 'fire.illegal',
      ref: 'ASLRB B20.95',
      apply(v, { decl }, env) {
        if (v) return v;
        for (const w of decl.sw) {
          const at = env.state.pieces[w];
          if (!at) continue;
          const holder = at.loc.kind === 'held' ? env.state.pieces[at.loc.by] : at;
          if (!inCrest(holder)) continue;
          const d = defOf(env, at);
          if (d.kind === 'sw' && CREST_SW.has((d as SwDef).type)) continue;
          return `${holder!.id} is in Crest status: only its inherent FP, LMG, DC, LATW, FT or inherent SW may fire (ASLRB B20.95)`;
        }
        return null;
      },
    });
    r.contribute({
      id: 'asl.crest.ordnance',
      query: 'ordnance.illegal',
      ref: 'ASLRB B20.95',
      apply(v, { shot }, env) {
        if (v) return v;
        const w = env.state.pieces[shot.weapon];
        if (!w) return v;
        const holder = w.loc.kind === 'held' ? env.state.pieces[w.loc.by] : w;
        if (!inCrest(holder)) return null;
        const d = defOf(env, w);
        return d.kind === 'sw' && CREST_SW.has((d as SwDef).type) ? null : 'From Crest status only LMG, DC, LATW, FT or inherent SW may fire (ASLRB B20.95)';
      },
    });
    // A8.21: Residual FP on every Location the attack affected.
    r.event<{ target: LocId; locs: LocId[] | null }>({
      type: CREST_FIRE_EVENT,
      apply(d, p) {
        if (p.locs) d.ext[CREST_EXT] = { target: p.target, locs: p.locs };
        else delete d.ext[CREST_EXT];
      },
    });
    r.event<{ id: PieceId; hex: HexId; why: 'melee' | 'sw' | 'broken' }>({ type: CREST_DROP_EVENT, apply() {} });
    // A hidden unit's drop INTO the Depression is not told to the side that may not see it (A12.3).
    r.redact({
      id: 'asl.crest.redact',
      events: [CREST_DROP_EVENT],
      redactEvent: (ev, viewer, env) => {
        const p = env.state.pieces[(ev.payload as { id: PieceId }).id];
        return !p || isVisibleTo(env, p, viewer) ? ev : null;
      },
    });
    r.on<{ attack: { target: LocId; parts: PieceId[] } }>({
      id: 'asl.crest.fireNote',
      event: 'sk1.fire.attack',
      handler(ctx, ev) {
        const { target, parts } = ev.payload.attack;
        const g = depressionGroup(ctx, target);
        const had = !!ctx.state.ext[CREST_EXT];
        if (g.length < 2) {
          if (had) ctx.emit(CREST_FIRE_EVENT, { target, locs: null });
          return;
        }
        const from = [...new Set(parts.map((id) => ctx.state.pieces[id]).filter((p): p is Piece => !!p).map((p) => locOf(ctx.state, p)).filter((l): l is LocId => !!l))];
        ctx.emit(CREST_FIRE_EVENT, { target, locs: crestTargetLocations(ctx, target, from.length ? from : undefined) });
      },
    });
    r.on<{ hex: LocId; key: string; value: unknown }>({
      id: 'asl.crest.residual',
      event: 'hex.marker',
      handler(ctx, ev) {
        const { hex: loc, key, value } = ev.payload;
        if (key !== 'residualFp' || typeof value !== 'number' || value <= 0) return;
        const note = ctx.state.ext[CREST_EXT] as { target: LocId; locs: LocId[] } | undefined;
        if (!note || note.target !== loc) return;
        for (const l of note.locs) {
          if (l === loc) continue;
          const had = (ctx.state.hexMarkers[l]?.['residualFp'] as number | undefined) ?? 0;
          if (value > had) ctx.emit('hex.marker', { hex: l, key: 'residualFp', value });
        }
      },
    });
    r.on({ id: 'asl.crest.fireNoteClear', event: 'turn.phaseEnded', handler: (ctx) => (ctx.state.ext[CREST_EXT] ? ctx.emit(CREST_FIRE_EVENT, { target: '', locs: null }) : undefined) });

    // ---------------------------------------------------------------- Close Combat (A.6, B20.94)
    r.contribute({
      id: 'asl.crest.ccUnits',
      query: 'cc.units',
      ref: 'ASLRB A.6, B20.94',
      apply(v, { hex, side }, env) {
        if (isCrestLoc(hex)) return [];
        if (!isGroundLoc(hex)) return v;
        const extra = crestLocs(env, hex).flatMap((l) => personnelAt(env, l, side).map((p) => p.id));
        return extra.length ? [...v, ...extra.filter((id) => !v.includes(id))] : v;
      },
    });
    r.contribute({ id: 'asl.crest.ccAcross', query: 'cc.across', ref: 'ASLRB A.6', apply: (v, { hex, unit }, env) => v || (isGroundLoc(hex) && inCrest(env.state.pieces[unit]) && hexOfLoc(locOf(env.state, pieceOf(env, unit))!) === hex) });
    r.contribute({
      id: 'asl.crest.ccVs',
      query: 'cc.targetDrm',
      ref: 'ASLRB B20.94',
      label: '-2 vs Crest status (B20.94)',
      when: ({ target, attackers }, env) => inCrest(env.state.pieces[target]) && !enteredThroughFront(env, attackers, locOf(env.state, pieceOf(env, target))!),
      apply: (v) => v - 2,
    });
    r.contribute({
      id: 'asl.crest.ccBy',
      query: 'cc.drm',
      ref: 'ASLRB B20.94',
      label: '+2 attacking from Crest status (B20.94)',
      when: ({ attackers, targets }, env) => attackers.some((a) => inCrest(env.state.pieces[a]) && !enteredThroughFront(env, targets, locOf(env.state, pieceOf(env, a))!)),
      apply: (v) => v + 2,
    });
    r.on({
      id: 'asl.crest.entryClear',
      event: 'turn.playerTurn',
      handler(ctx) {
        for (const p of Object.values(ctx.state.pieces).sort(byId)) if (p.tags[CREST_ENTRY] !== undefined) setTags(ctx, p.id, { [CREST_ENTRY]: null });
      },
    });

    // ---------------------------------------------------------------- Melee, unpossessed SW (B20.94, B20.95)
    r.afterAction({
      id: 'asl.crest.sweep',
      run(ctx) {
        for (const p of Object.values(ctx.state.pieces).sort(byId)) {
          if (!inCrest(p)) continue;
          const hex = (p.loc as { hex: HexId }).hex;
          // A "?" over a concealed Crest stack is that stack's (A12.11), not an unpossessed SW.
          if (isCz(p)) continue;
          if (!isPersonnelDef(defOf(ctx, p))) dropToIn(ctx, p, 'sw');
          else if (ctx.state.hexMarkers[hex]?.['melee']) dropToIn(ctx, p, 'melee');
        }
      },
    });
  },
};

const CREST_EXT = 'asl.crest';
const CREST_FIRE_EVENT = 'asl.crest.fire';
export const CREST_DROP_EVENT = 'asl.crest.drop';

/** B20.95: the SW a Crest unit may fire besides its inherent FP (LMG, DC, LATW, FT; inherent SW are not counters here). */
const CREST_SW = new Set<SwDef['type']>(['LMG', 'DC', 'FT', 'BAZ', 'PSK', 'PIAT', 'ATR', 'PF', 'MOLP']);

/** The To Hit DRM of Crest status against an ordnance shot on the Infantry Target Type (C3.33), its units all in Crest status. */
function crestTh(env: QueryEnv, sc: ShotCtx): number {
  const hex = hexOfLoc(sc.target);
  const units = crestLocs(env, hex).flatMap((l) => personnelAt(env, l, otherSide(env.state, sc.side)));
  if (!units.length) return 0;
  const tem = Math.max(0, env.query('hex.tem', { hex }, 0));
  const parts = [{ piece: sc.weapon, firer: sc.firer, kind: 'ordnance' as const, hex: sc.hex, range: 0, dist: sc.range }];
  const each = units.map((u) => crestTem(env, { parts, target: sc.target }, u.id));
  return Math.max(0, Math.min(...each) - tem);
}

/** Whether every unit of `units` entered the hex of `crest` this Player Turn through one of its protected hexsides (B20.94). */
function enteredThroughFront(env: QueryEnv, units: PieceId[], crest: LocId): boolean {
  const hex = hexOfLoc(crest);
  const k = crestDirOf(crest);
  if (k === null || !units.length) return false;
  const prot = protectedSides(env, hex, k);
  return units.every((u) => {
    const t = env.state.pieces[u]?.tags[CREST_ENTRY];
    if (typeof t !== 'string') return false;
    const [h, s] = t.split('>');
    return h === hex && prot.includes(Number(s));
  });
}

/** Tag the units of an advance into a hex holding enemy Crest units with the hexside they crossed (B20.94). */
function noteEntry(ctx: Ctx, a: AdvanceAction, before: Record<PieceId, LocId | null>) {
  const hex = hexOfLoc(a.to);
  for (const u of [...a.units].sort()) {
    const p = ctx.state.pieces[u];
    const from = before[u];
    if (!p || !from || locOf(ctx.state, p) !== a.to || hexOfLoc(from) === hex) continue;
    const s = sideToward(mapOf(ctx), hex, hexOfLoc(from));
    if (s !== null) setTags(ctx, u, { [CREST_ENTRY]: `${hex}>${s}` });
  }
}

/** Put a unit (or unpossessed weapon) in Crest status IN its Depression (B20.94 Melee, B20.95 SW, B20.96 broken). */
function dropToIn(ctx: Ctx, p: Piece, why: 'melee' | 'sw' | 'broken') {
  const hex = (p.loc as { hex: HexId }).hex;
  ctx.emit('piece.moved', { id: p.id, loc: locationAt(hex) });
  ctx.emit(CREST_DROP_EVENT, { id: p.id, hex, why });
}

