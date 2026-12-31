import type { Ctx, HexId, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { adjacentLoc, hexOfLoc, levelOfLoc, locOf, locationsOf, parseLoc, type LocId } from '../common/location';
import { statics } from '../common/pieces';
import { MOVE_SMOKE_PLACE, smokeCost, smokeTargetLoc, type MoveState, type SmokePlaceFn, type SmokeThrow } from '../sk1/movement';
import { moveLoc } from '../sk1/moveState';
import { pieceOf } from '../sk1/status';
import { SMOKE12, columnCovers, type SmokeColumn, smoke12Counters, smoke12Value, smokeColumnName, smokeColumns, terrainOf, type Smoke12, type SmokeLosDrm } from '../sk1/terrain';
import { heightOf } from '../sk2/elevation';
import { groundSmokeOn, threadHeight } from './fire';
import { interiorBuildingHex } from './levels';
import { inBuilding, sideTo, smokeInsideBuilding, windAt, windOf, windOffset } from './wind';
import { wpRefusal } from './wp';
import { smokelessGround } from './winterGround';
import { weatherOf } from '../sk1/weather';

/*
 * SMOKE grenades by Location, and the height of every SMOKE counter (ASLRB A24.1, A24.11, A24.2, A24.4, A24.6, A24.7,
 * A24.8). Full ASL only: the Starter Kit throws into a hex (SK1 3.3) and its Smoke has no height (SK4 1.2.5).
 *
 * - **The target is a Location** (A24.1): one MF into the placer's own Location, two into any other. Down to the next lower
 *   level of its building hex by a stairwell, or to the ground level of a non-Interior building hex; across a cliff or a
 *   Double-Crest Line into an adjacent lower hex (any lower ground hex here: no cliff data); up a stairwell, or into an
 *   adjacent hex one level higher across a single Crest Line, only on a subsequent dr of 1–3 (on 4–6 the SMOKE goes into
 *   the placer's own Location); never into a Location two or more levels higher; from an upper building level only into
 *   an ADJACENT Location (A.8; Q&A [K33-ML] to A24.1: no grenades from upper levels into adjacent hexes).
 * - **Wind** (A24.1): in a Mild Breeze not into the three hexes adjacent to the placer in an upwind direction, by the wind
 *   in effect at the target (No Wind in an Interior Building hex, B25.63). **Heavy Winds** (A24.6, A24.11): no grenades
 *   [EXC: SMOKE placed inside a building from the same Location, or from an ADJACENT Location of the same building across
 *   a hexside of that building]; a ⅝" counter fired so is marked `inside` and stays when Heavy Winds begin.
 * - **The ½" counter** (A24.11) is kept by Location in the `smoke12` hex marker and comes off at the end of the MPh with
 *   the Starter Kit's.
 * - **Heights** (A24.4): each SMOKE counter hinders the levels from its Location up to, but not through, two levels above
 *   it (WP four, even in a Mild Breeze): a ground counter levels 0 and 1 (Q&A [VFTT #11] to A24.4). A Location within
 *   that column is a SMOKE Location: one more MF to enter (A24.7), +1 for a LOS out of it (A24.8), no FFMO for a target
 *   there (A24.2), at most +3 for any one Location (A24.2). A LOS from or to a Location above (or below) the SMOKE of its
 *   own hex that passes through it takes its DRM, not the +1 (A24.4 EX: "firing down through (but not out of) the Smoke";
 *   Q&A [K33] to A24.4: still +3 from level 3, at any range; passing two SMOKE Locations of one hex adds no "extra" DRM).
 * - **From a hill** (A24.61 EX): a LOS passing a hex whose SMOKE stands on its ground is hindered as an obstacle of the
 *   SMOKE's height would block it: never when both ends are at or above its top, always when the higher end is no higher
 *   than its top, else only when the lower end is in one of the Blind Hexes it casts (A6.4: "the Smoke casts only two
 *   'Blind Hexes'" from level 3). SMOKE above its hex's ground (an upper level, drift from a higher source) hinders where the
 *   LOS thread passes through it. No board in play has a Location above height 2, where the two readings first differ.
 */

/**
 * Why SMOKE grenades thrown from Location `from` may not go into Location `to` of its own or an adjacent hex (ASLRB A24.1),
 * or null. The wind and the weather are `smokeWindRefusal`'s.
 */
export function grenadeLocRefusal(env: QueryEnv, from: LocId, to: LocId): string | null {
  if (parseLoc(to).sub) return `SMOKE grenades go into a building level or a hex's ground, never into ${to} (ASLRB A24.1, B30.34)`;
  if (from === to || parseLoc(from).sub) return null;
  const [a, b] = [hexOfLoc(from), hexOfLoc(to)];
  const [lf, lt] = [levelOfLoc(from), levelOfLoc(to)];
  const rise = heightOf(env, to) - heightOf(env, from);
  if (rise >= 2) return 'SMOKE grenades can never be placed in an adjacent Location two or more levels higher (ASLRB A24.1)';
  const stairwell = !!statics(env).map.hex(a)?.building?.stairwell;
  if (a === b) {
    if (lt === lf + 1) return stairwell ? null : 'SMOKE grenades go up to the next level only by a stairwell (ASLRB A24.1)';
    if (lt === lf - 1 && stairwell) return null;
    if (lt === 0 && !interiorBuildingHex(env, a)) return null;
    return 'SMOKE grenades go down only to the next lower level by a stairwell, or to the ground level of a non-Interior building hex (ASLRB A24.1)';
  }
  // From an upper building level only into an ADJACENT Location: the same level of the next hex of its building (A.8).
  if (lf > 0) return adjacentLoc(env, from, to) ? null : 'From an upper building level SMOKE grenades go only into its own hex or an ADJACENT Location of its building (ASLRB A24.1, A.8)';
  if (lt > 0) return `${to} is not ADJACENT: SMOKE grenades go into an upper building level only from within its building (ASLRB A24.1, A.8)`;
  return null;
}

/**
 * Whether a grenade into `to` goes up (ASLRB A24.1): up a stairwell, or into an adjacent hex of higher elevation across a
 * single Crest Line. It is placed there only on a subsequent dr of 1–3, else in the placer's own Location.
 */
export const grenadeGoesUp = (env: QueryEnv, from: LocId, to: LocId): boolean => from !== to && !parseLoc(from).sub && heightOf(env, to) > heightOf(env, from);

/**
 * Why the wind or the weather refuses SMOKE grenades from `from` into `to`, or null (ASLRB A24.1, A24.6, A24.11): Heavy
 * Winds outside a building (the A24.6 EXC), the three hexes upwind in a Mild Breeze. The wind is the one in effect at the
 * target (No Wind in an Interior Building hex, B25.63).
 */
export function smokeWindRefusal(env: QueryEnv, from: LocId, to: LocId): string | null {
  const w = windAt(env, to);
  if (w.force === 'heavy' && !smokeInsideBuilding(env, from, to)) return 'No SMOKE grenades in Heavy Winds, but inside a building from the same Location or an ADJACENT Location of that building across a building hexside (ASLRB A24.6, A24.11)';
  const [a, b] = [hexOfLoc(from), hexOfLoc(to)];
  if (w.force !== 'breeze' || w.dir === undefined || a === b) return null;
  const k = sideTo(env, a, b);
  return k !== null && windOffset(w.dir, k) >= 2 ? 'Upwind in a Mild Breeze: no SMOKE in the three hexes adjacent to the placer in an upwind direction (ASLRB A24.1)' : null;
}

/** Places one full ASL ½" grenade counter in a Location (ASLRB A24.11): Smoke +2 or WP +1. */
export function placeGrenade(ctx: Ctx, loc: LocId, kind: Smoke12['kind'] = 'smoke') {
  const hex = hexOfLoc(loc);
  const m = ctx.state.hexMarkers[hex];
  ctx.emit('hex.marker', { hex, key: SMOKE12, value: smoke12Value([...smoke12Counters(m), { kind, level: levelOfLoc(loc) }]) });
}

/** One Location a moving stack might throw SMOKE grenades into, its MF and whether the engine refuses it (and why). */
export interface SmokeTarget {
  target: HexId;
  loc: LocId;
  /** One MF into the stack's own Location, two into any other (ASLRB A24.1). */
  mf: 1 | 2;
  /** Placed there only on a subsequent dr of 1–3, else in the placer's own Location (A24.1). */
  up: boolean;
  why: string | null;
}

/**
 * Every Location of the moving stack's own hex and the hexes next to it, with what a grenade by `unit` costs there and the
 * engine's refusal, for the wheel and the map (a refused Location greys with its reason). `throws`: the throws already
 * planned for the same expenditure.
 */
export function smokeTargets(env: QueryEnv, ms: MoveState, unit: PieceId, check: (t: SmokeThrow[]) => string | null, throws: SmokeThrow[] = [], wp = false): SmokeTarget[] {
  if (!ms.hex) return [];
  const own = moveLoc(ms)!;
  const out: SmokeTarget[] = [];
  for (const hex of [ms.hex, ...statics(env).map.neighbors(ms.hex)]) {
    for (const loc of locationsOf(env, hex)) {
      if (loc === own && ms.sub === 'pb') continue;
      const t: SmokeThrow = { unit, target: hex, ...(loc !== smokeTargetLoc(env, ms, { unit, target: hex }) ? { loc } : {}), ...(wp ? { wp: true } : {}) };
      out.push({ target: hex, loc, mf: smokeCost(env, ms, [t]) as 1 | 2, up: grenadeGoesUp(env, own, loc), why: check([...throws, t]) });
    }
  }
  return out;
}

/**
 * Why no unit of the moving stack may throw SMOKE grenades at all, or null: the reason the wheel's entry greys with. Heavy
 * Winds name themselves for a stack outside a building (ASLRB A24.6, A24.11). `wp`: the "WP…" entry, greyed with the
 * reason no mover may place WP (A24.3, A25.34, A25.46: the WP exponent 0, the British before 1944); one attempt of either
 * kind a MPh (A24.1, A.16).
 */
export function smokeEntryIllegal(env: QueryEnv, ms: MoveState, opts: { wp?: boolean } = {}): string | null {
  const own = moveLoc(ms);
  if (!own) return 'No stack is moving on the map';
  const fresh = ms.units.filter((u) => !ms.smokeTriedBy?.includes(u));
  if (windOf(env).force === 'heavy' && !inBuilding(env, own)) return 'No SMOKE grenades in Heavy Winds outside a building (ASLRB A24.6, A24.11)';
  // E3.734: in Mud or Deep Snow SMOKE exists only placed inside a building (from that building's Location or the next one
  // of it), so a stack outside a building has no Location to put any in.
  if (smokelessGround(env) && !inBuilding(env, own)) return `No SMOKE in ${weatherOf(env).ground === 'mud' ? 'Mud' : 'Deep Snow'} outside a building (ASLRB E3.734)`;
  if (!fresh.some((u) => env.query('unit.smoke', { unit: u }, 0) > 0)) return ms.units.some((u) => env.query('unit.smoke', { unit: u }, 0) > 0) ? 'Every unit with a Smoke exponent has attempted Smoke this MPh' : 'No unit in the stack has a Smoke exponent';
  if (opts.wp && !fresh.some((u) => env.query('unit.wpExponent', { unit: u }, 0) > 0)) {
    if (ms.units.some((u) => env.query('unit.wpExponent', { unit: u }, 0) > 0)) return 'Every unit that may place WP has attempted SMOKE this MPh (ASLRB A24.1)';
    const why = fresh.map((u) => wpRefusal(env, u)).find((x) => x && x !== 'No SMOKE exponent');
    return why ?? 'No unit in the stack may place WP grenades (ASLRB A24.3)';
  }
  return null;
}

export const aslSmokeGrenadesModule: RuleModule = {
  id: 'asl.smokeGrenades',
  ref: 'ASLRB A24.1, A24.11, A24.2, A24.4, A24.6, A24.7, A24.8',
  summary: 'SMOKE grenades by Location (costs, stairwells, Crest Lines, the subsequent dr), wind and Heavy Winds, the height of every SMOKE counter.',
  requires: ['sk1.terrain', 'sk1.movement', 'asl.locations', 'asl.levels', 'asl.wind', 'asl.fire'],
  install(r) {
    // Random play lists every grenade attempt a unit may make, Smoke and WP, into each Location (A24.1, A24.3).
    r.contribute({ id: 'asl.smoke.listed', query: 'move.smokeListed', ref: 'ASLRB A24.1, A24.3', apply: () => true });
    // ---------------------------------------------------------------- A24.1: Locations, MF, the subsequent dr
    r.contribute({
      id: 'asl.smoke.otherLocation',
      query: 'move.smokeAdjacent',
      ref: 'ASLRB A24.1',
      apply: (v, { ms, loc }) => v || loc !== moveLoc(ms),
    });
    r.contribute({
      id: 'asl.smoke.locations',
      query: 'move.smokeIllegal',
      ref: 'ASLRB A24.1, A.8',
      apply: (v, { ms, loc }, env) => v ?? (ms.hex ? grenadeLocRefusal(env, moveLoc(ms)!, loc) : null),
    });
    r.contribute({
      id: 'asl.smoke.wind',
      query: 'move.smokeIllegal',
      ref: 'ASLRB A24.1, A24.6, A24.11',
      apply: (v, { ms, loc }, env) => v ?? (ms.hex ? smokeWindRefusal(env, moveLoc(ms)!, loc) : null),
    });
    r.procedure<SmokePlaceFn>(MOVE_SMOKE_PLACE, () => (ctx, ms, t, loc) => {
      const own = moveLoc(ms)!;
      let at = loc;
      if (grenadeGoesUp(ctx, own, loc)) {
        // The subsequent dr (A24.1): 1–3 up into the Location declared, 4–6 into the placer's own Location instead.
        const dr = ctx.roll(`${t.wp ? 'WP' : 'Smoke'} grenades by ${t.unit} up into ${loc}: subsequent dr (1–3, else into ${own})`, 1).total;
        if (dr > 3) at = own;
      }
      placeGrenade(ctx, at, t.wp ? 'wp' : 'smoke');
      return at;
    });

    // ---------------------------------------------------------------- A24.6: SMOKE placed inside a building
    r.contribute({
      id: 'asl.smoke.ordnanceInside',
      query: 'ordnance.smokeInside',
      ref: 'ASLRB A24.6',
      apply: (v, { sc }, env) => v || smokeInsideBuilding(env, sc.loc ?? locOf(env.state, pieceOf(env, sc.weapon)) ?? sc.hex, sc.target),
    });

    // ---------------------------------------------------------------- A24.2, A24.4, A24.8: heights
    r.contribute({
      id: 'asl.smoke.heights',
      query: 'smoke.losDrm',
      ref: 'ASLRB A24.2, A24.4, A24.8',
      apply(_v, { hex, from, to }, env): SmokeLosDrm | null {
        const cols = smokeColumns(env, hex);
        if (!cols.length) return null;
        const ground = statics(env).map.hex(hex)?.elevation ?? 0;
        const [a, b] = [hexOfLoc(from), hexOfLoc(to)];
        const [hf, ht] = [heightOf(env, from), heightOf(env, to)];
        // The heights of the LOS in this hex, above its ground: at an end, from that end toward the other (the LOS passes up
        // or down through its own hex's SMOKE, A24.4 EX); elsewhere the thread's height there.
        const end = hex === a ? hf : hex === b ? ht : null;
        const [lo, hi] = end !== null ? [Math.min(hf, ht) - ground, Math.max(hf, ht) - ground] : [threadHeight(env, hex, from, to) - ground, threadHeight(env, hex, from, to) - ground];
        // Passing the hex, a column standing on its ground hinders as an obstacle of its height would block (A24.61 EX: the
        // Blind Hexes it casts), at the levels it fills; one above the ground (an upper level, drift from a higher source)
        // where the thread passes through it.
        const standing = end === null ? cols.filter((c) => c.base === 0 && groundSmokeOn(env, hex, from, to, c.levels)) : [];
        const hinders = (c: SmokeColumn, y: number) => (end === null && c.base === 0 ? standing.includes(c) : true) && columnCovers(c, y);
        const ys = end === null ? [lo, ...(standing.length ? [0] : [])] : [lo, ...cols.map((c) => c.base).filter((x) => x > lo && x <= hi)];
        // The most SMOKE of any one Location the LOS passes, at most +3 (A24.2); it is greatest where a column begins.
        let best = 0;
        let names: string[] = [];
        for (const y of ys) {
          const here = cols.filter((c) => hinders(c, y));
          const drm = Math.min(3, here.reduce((n, c) => n + c.drm, 0));
          if (drm > best) [best, names] = [drm, here.map(smokeColumnName)];
        }
        if (best === 0) return null;
        return { drm: best, label: names.length === 1 ? names[0]! : 'Smoke', within: end !== null && cols.some((c) => columnCovers(c, end - ground)) };
      },
    });
  },
};

