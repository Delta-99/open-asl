import type { HexId, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { statics } from '../common/pieces';
import type { TerrainDef, HexsideCrossing } from '../common/statics';
import { hexOfLoc, levelOfLoc, type LocId } from '../common/location';

declare module '@asl/engine' {
  interface QueryCatalog {
    /** Effective terrain id of a hex (e.g. grain out of season becomes open ground). */
    /** The terrain of a hex; `loc` names a Location of it other than ground level (a cave, S70 SSR 2), when asked for one. */
    'hex.terrain': { ctx: { hex: HexId; loc?: LocId }; value: string };
    /** Base TEM of a Location for fire attacks into it (`hex` is a LocId: the hex id at ground level). */
    'hex.tem': { ctx: { hex: LocId }; value: number };
    /** Whether the Location counts as Open Ground for FFMO/Interdiction (before LOS hindrance); `hex` is a LocId. */
    'hex.openGround': { ctx: { hex: LocId }; value: boolean };
    /** Infantry MF to enter `to` from `from`. */
    /** `loc`: the Location entered in `to` when it is not the ground level (an upper floor, a cave). */
    /** `off`: the offboard hex a step onto the map comes from (`from` is null then), for terrain that extends offboard (a path). */
    'move.cost': { ctx: { unit: PieceId; from: HexId | null; to: HexId; viaRoad: boolean; loc?: LocId; off?: HexId; /** Full ASL: decline a Trail Break's reduced cost (ASLRB B13.4212). */ noTb?: boolean; /** Full ASL: the cost without what SMOKE adds (ASLRB A4.72 "MF cost (excluding SMOKE)"). */ noSmoke?: boolean; /** Full ASL: a shellhole hex entered at the Open Ground rate (ASLRB B2.4). */ openGround?: boolean }; value: number };
    /**
     * Whether roads give their road movement rate (the Infantry road bonus, a vehicle's road MP): true unless a rule
     * treats them as Open Ground (LMA5 SSR 3: snow-covered roads).
     */
    'move.roadRate': { ctx: Record<string, never>; value: boolean };
    /** Whether a map hex is in play: true unless a rule shrinks the playing area during the game (S36). */
    'hex.inPlay': { ctx: { hex: HexId }; value: boolean };
    /**
     * Full LOS evaluation between two Locations including counters (Smoke). `noSmoke`: as if there were no
     * Smoke (S22's victory conditions: "a LOS (disregarding Smoke hindrances)"). `from`/`to` are LocIds
     * (a hex id is the ground Location); outside full ASL's LOS with heights it is traced between their hexes.
     * `fromAt`/`toAt` (full ASL only): a corner or hexside point of that end's hex instead of its centre dot (Bypass,
     * ASLRB A4.34; the A4.132 road point). The Starter Kit never sets them. `noBlind` (full ASL, a Snap Shot): Blind Hex
     * rules off (ASLRB A8.15). `noTargetSmoke` (full ASL, a Snap Shot): Smoke in the target hex does not count, only Smoke
     * the LOF crosses on its way (A8.15). `ignoreNvr` (full ASL, at night): an Observer's LOS to a SR/FFE Blast Height, seen
     * regardless of NVR (ASLRB E1.87). `clearOnly`: only `clear` is read, so a blocked thread is not traced again to see
     * whether it is blocked only just (`near`).
     */
    'los.trace': { ctx: { from: LocId; to: LocId; noSmoke?: boolean; fromAt?: LosPoint; toAt?: LosPoint; noBlind?: boolean; noTargetSmoke?: boolean; ignoreNvr?: boolean; clearOnly?: boolean }; value: LosTrace };
    /**
     * The SMOKE counters' Hindrance in `hex` on a LOS between `from` and `to`, where a rule gives SMOKE heights (full ASL,
     * ASLRB A24.4: each counter two levels above its Location, WP four): null when none of them is on the LOS there. The
     * Starter Kit has no heights (SK4 1.2.5): no rule answers, so every counter in the hex hinders (undefined).
     */
    'smoke.losDrm': { ctx: { hex: HexId; from: LocId; to: LocId }; value: SmokeLosDrm | null | undefined };
  }
}

/**
 * The SMOKE Hindrance a LOS meets in one hex (`'smoke.losDrm'`): its DRM (at most +3 for any one Location, ASLRB A24.2),
 * the counter's name for the DRM label, and whether the end of the LOS in that hex is itself in the SMOKE (for the firer:
 * "out of", +1, A24.8), as opposed to a LOS only passing up or down through it.
 */
export interface SmokeLosDrm {
  drm: number;
  label: string;
  within: boolean;
}

/** A point of a hex other than its centre dot: a corner (0–5) or a hexside's road point (see `LosEnd`). */
export interface LosPoint {
  vertex?: number;
  side?: number;
}

export interface LosTrace {
  clear: boolean;
  /** Total LOS Hindrance DRM (terrain + Smoke). */
  hindrance: number;
  /** Labelled components of the hindrance DRM; `terrain` names the hindering terrain (not set for Smoke). */
  parts: { label: string; hex: HexId; drm: number; terrain?: string }[];
  /** Why the LOS is blocked, if it is. */
  blockedBy?: string;
  /** Blocked only just (see LosResult.near): fire may still be declared along it, and wasted. */
  near?: boolean;
  /** Where the thread met the obstacle, in map pixels, when the LOS data knows (see LosResult.blockedAt). */
  blockedAt?: { x: number; y: number };
  /** The end hexes whose woods depiction the thread crosses (see LosResult.woods). */
  woods?: HexId[];
  /** The end Orchard-Road hexes in which the thread leaves the road (see LosResult.orchard). */
  orchard?: HexId[];
  /** Full ASL: the hexside obstacles the thread crossed, ran along or ended at (see LosResult.hexsides). */
  hexsides?: HexsideCrossing[];
}

/** The target hex's own share of an attack's Hindrance DRM (`targetHexHindrance`). */
export interface TargetHindrance {
  drm: number;
  /** What hinders there, for the DRM label ("Smoke", "WP", "Blaze (smoke)"). */
  names: string[];
}

/**
 * The part of a LOS trace's Hindrance DRM that lies in the target hex itself: its Smoke (or a Blaze's smoke), which
 * applies to fire into that hex (SK1 3.3; ASLRB A24.2 "traced into, through, within, or out of", B25.2). It is a condition of the target hex, so it never lowers
 * the Residual FP an attack leaves (SK1 3.3.1, ASLRB A8.26: only "conditions outside the target hex" do), while Smoke in
 * an intervening hex, or in the firer's own hex ("firing out of Smoke"), does. Undefined when there is none.
 */
export function targetHexHindrance(los: LosTrace, target: HexId): TargetHindrance | undefined {
  const here = los.clear ? los.parts.filter((p) => p.hex === target) : [];
  if (!here.length) return undefined;
  const names = [...new Set(here.map((p) => p.label.replace(/^\+\d+\s*/, '')))];
  return { drm: here.reduce((a, p) => a + p.drm, 0), names };
}

/**
 * How much of `hindrance` lies in the target hex and how much outside it. Never more than the Hindrance itself: a preview
 * that zeroes the Hindrance (`losBlind`) zeroes both.
 */
export function splitHindrance(hindrance: number, inTarget: TargetHindrance | undefined): { outside: number; target: number } {
  const target = Math.max(0, Math.min(hindrance, inTarget?.drm ?? 0));
  return { outside: hindrance - target, target };
}

export const terrainOf = (env: QueryEnv, loc: HexId | LocId): TerrainDef => {
  // A Location is in its hex's terrain (an upper building level is in the building).
  const hex = hexOfLoc(loc);
  // An offboard hex is Open Ground unless the map gives it its printed terrain (SSR "off-board terrain exists").
  const map = statics(env).map;
  const id = env.query('hex.terrain', { hex, ...(loc !== hex ? { loc } : {}) }, map.hex(hex)?.terrain ?? map.offboardHex(hex)?.terrain ?? 'open');
  const t = statics(env).terrain[id];
  if (!t) throw new Error(`Unknown terrain "${id}" in ${hex}`);
  return t;
};

/** A hex's printed feature; a feature is the whole hex's, so an upper Location (`xN5:1`) reads its hex's. */
export const hasFeature = (env: QueryEnv, hex: HexId | LocId, f: string) =>
  statics(env).map.hex(hexOfLoc(hex))?.features.some((x) => x === f || x.startsWith(`${f}:`)) ?? false;

export const isRoadHex = (env: QueryEnv, hex: HexId) => hasFeature(env, hex, 'road');
/** Whether a map hex is in play (S36: the boards a secret game length leaves out are not). */
export const inPlay = (env: QueryEnv, hex: HexId) => env.query('hex.inPlay', { hex }, true);
export const isWoodsRoad = (env: QueryEnv, hex: HexId) => hasFeature(env, hex, 'woods-road');
/** A tree-lined road: an orchard hex with a road (SK4 1.1.1 Orchard-Road, ASLRB B14.6). */
export const isOrchardRoad = (env: QueryEnv, hex: HexId) => hasFeature(env, hex, 'orchard-road');

/** Is it grain season (June–September)? */
export const grainInSeason = (env: QueryEnv) => {
  const m = statics(env).scenario.month;
  return m >= 6 && m <= 9;
};

/**
 * Smoke counters in a hex (SK1 3.3, SK4 1.2.5): `smoke` is the ½" grenade counter (MPh only); `smoke58` the ⅝"
 * Ordnance and vehicle counters (see `smoke58Counters`). Older states held one ⅝" counter as `smoke58` ('smoke' or
 * 'wp') with `smoke58Disp` its Dispersed side and `smoke58Side` the side that placed it. Full ASL keeps its ½" counters by
 * Location in `smoke12` (see `smoke12Counters`).
 */
export const SMOKE58 = { kind: 'smoke58', dispersed: 'smoke58Disp', side: 'smoke58Side' } as const;

/**
 * One ⅝" Smoke or WP counter: it disperses at the start of the placing side's next PFPh (SK4 1.2.5). `inside` (full ASL):
 * placed inside a building from the same Location or from an ADJACENT Location of the same building across a hexside of
 * that building, so the weather does not remove it (ASLRB A24.6 EXC). `id` (full ASL): the counter's number in its hex,
 * given when it first drifts, so its drifting SMOKE names it as its source (A24.61).
 */
export interface Smoke58 { kind: 'smoke' | 'wp'; dispersed: boolean; side: string; inside?: true; id?: number }

/**
 * The ⅝" counters in a hex, oldest first. Any number may be placed in a hex (ASLRB A24.2), each with its own side
 * and Dispersed state, so `smoke58` holds them all as `kind[.d][.i]@side[#id]` joined by commas ("smoke@ge,wp.d@ru#2"):
 * `.d` Dispersed, `.i` inside a building (A24.6), `#id` its number in the hex once it has drifted (A24.61).
 */
export function smoke58Counters(m: Record<string, unknown> | undefined): Smoke58[] {
  const v = m?.[SMOKE58.kind];
  if (typeof v !== 'string' || v === '') return [];
  if (!v.includes('@')) return [{ kind: v === 'wp' ? 'wp' : 'smoke', dispersed: m?.[SMOKE58.dispersed] === true, side: String(m?.[SMOKE58.side] ?? '') }];
  return v.split(',').map((t) => {
    const at = t.indexOf('@');
    const [k = '', ...flags] = t.slice(0, at).split('.');
    const rest = t.slice(at + 1);
    const n = /#(\d+)$/.exec(rest);
    const side = n ? rest.slice(0, n.index) : rest;
    return { kind: k.startsWith('wp') ? 'wp' : 'smoke', dispersed: flags.includes('d'), side, ...(flags.includes('i') ? { inside: true as const } : {}), ...(n ? { id: Number(n[1]) } : {}) };
  });
}

/** The `hex.marker` events that store `counters` as the hex's ⅝" Smoke (clearing the older single-counter keys). */
export function smoke58Markers(hex: HexId, m: Record<string, unknown> | undefined, counters: Smoke58[]): { hex: HexId; key: string; value: string | null }[] {
  const value = counters.map((c) => `${c.kind}${c.dispersed ? '.d' : ''}${c.inside ? '.i' : ''}@${c.side}${c.id !== undefined ? `#${c.id}` : ''}`).join(',') || null;
  const out: { hex: HexId; key: string; value: string | null }[] = [];
  if ((m?.[SMOKE58.kind] ?? null) !== value) out.push({ hex, key: SMOKE58.kind, value });
  for (const key of [SMOKE58.dispersed, SMOKE58.side]) if (m?.[key] !== undefined) out.push({ hex, key, value: null });
  return out;
}

/** A ⅝" counter's Hindrance DRM: full Smoke +3, Dispersed Smoke or full WP +2, Dispersed WP +1 (SK4 1.2.5). */
export const smoke58CounterDrm = (c: Smoke58) => (c.kind === 'wp' ? (c.dispersed ? 1 : 2) : c.dispersed ? 2 : 3);

/**
 * Full ASL ½" grenade counters (ASLRB A24.11), each in a Location of its hex: `smoke12` holds them as `kind@level` joined
 * by commas, `s` Smoke and `w` WP, the level a building level of the hex (0 its ground): "s@0,w@1". They come off at the end
 * of the MPh with the Starter Kit's `smoke` count.
 */
export const SMOKE12 = 'smoke12';

/** One full ASL ½" grenade counter: Smoke (+2) or WP (+1), at a level of its hex (ASLRB A24.5, A24.11). */
export interface Smoke12 { kind: 'smoke' | 'wp'; level: number }

/** The full ASL ½" grenade counters of a hex, in the order placed. */
export function smoke12Counters(m: Record<string, unknown> | undefined): Smoke12[] {
  const v = m?.[SMOKE12];
  if (typeof v !== 'string' || v === '') return [];
  return v.split(',').map((t) => {
    const [k, level = '0'] = t.split('@');
    return { kind: k === 'w' ? 'wp' : 'smoke', level: Number(level) };
  });
}

/** The `smoke12` marker value for `counters` (null: none). */
export const smoke12Value = (counters: Smoke12[]): string | null => counters.map((c) => `${c.kind === 'wp' ? 'w' : 's'}@${c.level}`).join(',') || null;

/** A ½" grenade counter's Hindrance DRM: Smoke +2, WP +1 (ASLRB A24.5). */
export const smoke12CounterDrm = (c: Smoke12) => (c.kind === 'wp' ? 1 : 2);

/**
 * How many ½" Smoke grenade counters a hex holds: the `smoke` marker is their count (`true` in older states: one), plus the
 * full ASL counters by Location (`smoke12`). Any number may be placed in a hex (ASLRB A24.2); they come off at the end of
 * the MPh (SK1 3.3).
 */
export function smokeGrenades(m: Record<string, unknown> | undefined): number {
  const v = m?.['smoke'];
  return (v === true ? 1 : typeof v === 'number' ? v : 0) + smoke12Counters(m).length;
}

/** Whether a hex holds any SMOKE counter, in any of its Locations. */
export const smokeIn = (env: QueryEnv, hex: HexId) => smokeGrenades(env.state.hexMarkers[hex]) > 0 || smoke58Counters(env.state.hexMarkers[hex]).length > 0;

/** The ⅝" counters' Hindrance DRM, added up (ASLRB A24.2; `smokeDrm` applies the +3 cap). */
export function smoke58Drm(env: QueryEnv, hex: HexId): number {
  return smoke58Counters(env.state.hexMarkers[hex]).reduce((n, c) => n + smoke58CounterDrm(c), 0);
}

/**
 * Smoke Hindrance DRM of a hex: +2 per ½" Smoke grenade counter (+1 a full ASL WP grenade) plus each ⅝" counter's, at most
 * +3 per hex (SK4 1.2.5 "up to a maximum of +3 per hex"; ASLRB A24.2: cumulative for each SMOKE counter, never more than +3
 * for one Location). Fire traced out of the hex adds its +1 on top of this (A24.8). Full ASL reads a Location's SMOKE with
 * `smokeDrmAt`.
 */
export function smokeDrm(env: QueryEnv, hex: HexId): number {
  const m = env.state.hexMarkers[hex];
  const half = 2 * (smokeGrenades(m) - smoke12Counters(m).length) + smoke12Counters(m).reduce((n, c) => n + smoke12CounterDrm(c), 0);
  return Math.min(3, half + smoke58Drm(env, hex));
}

/**
 * Drifting SMOKE (ASLRB A24.61): a gray ⅝" counter whose side is `drift~<source>~<direction>`. The source is a Blaze's
 * Location ("uK4:1") or an original ⅝" counter, as its hex and number ("uM3#2").
 */
export const DRIFT = 'drift~';
/** A drifting counter's side for a source and a wind direction. */
export const driftSide = (source: string, dir: number) => `${DRIFT}${source}~${dir}`;
/**
 * The source and the wind direction of a drifting ⅝" counter, from its side; null for any other counter. `loc`: the
 * source's Location (a ⅝" counter lies at the ground of its hex, C8.52); `id`: the source counter's number, if a counter.
 */
export const driftOf = (side: string): { source: string; loc: LocId; id?: number; dir: number } | null => {
  if (!side.startsWith(DRIFT)) return null;
  const [, source, dir] = side.split('~');
  if (!source || dir === undefined) return null;
  const hash = source.indexOf('#');
  return hash < 0 ? { source, loc: source, dir: Number(dir) } : { source, loc: source.slice(0, hash), id: Number(source.slice(hash + 1)), dir: Number(dir) };
};

/**
 * One SMOKE counter of a hex and the column of levels it hinders (ASLRB A24.4): from `base` levels above the hex's ground,
 * `levels` high, "up to, but not through" its top. A ⅝" counter lies at the ground of its hex (C8.52), a full ASL ½" counter
 * in its Location; Smoke rises two levels, WP four (even in a Mild Breeze). Drifting SMOKE rises from the hex's ground but
 * "never [is] a Hindrance at levels below the Location of the original SMOKE source" (A24.61): its column starts at the
 * higher of the two (Q&A [Gen22.5] to A24.61: a level-4 source drifting to a level-1 hex hinders from level 4 up; Q&A
 * [VFTT #11] to A24.4: levels 4 and 5).
 */
export interface SmokeColumn {
  drm: number;
  base: number;
  levels: number;
  kind: 'smoke' | 'wp';
  grenade: boolean;
  dispersed: boolean;
}

/** The SMOKE counters of a hex as columns (`SmokeColumn`): the ½" counters first, then the ⅝" ones. */
export function smokeColumns(env: QueryEnv, hex: HexId): SmokeColumn[] {
  const m = env.state.hexMarkers[hex];
  const out: SmokeColumn[] = [];
  const sk = smokeGrenades(m) - smoke12Counters(m).length;
  for (let i = 0; i < sk; i++) out.push({ drm: 2, base: 0, levels: 2, kind: 'smoke', grenade: true, dispersed: false });
  for (const c of smoke12Counters(m)) out.push({ drm: smoke12CounterDrm(c), base: c.level, levels: c.kind === 'wp' ? 4 : 2, kind: c.kind, grenade: true, dispersed: false });
  for (const c of smoke58Counters(m)) {
    const d = driftOf(c.side);
    out.push({ drm: smoke58CounterDrm(c), base: d ? driftBase(env, hex, d.loc) : 0, levels: c.kind === 'wp' ? 4 : 2, kind: c.kind, grenade: false, dispersed: c.dispersed });
  }
  return out;
}

/** The height of the ground of a hex (its elevation), as the SMOKE columns measure from it. */
const groundOf = (env: QueryEnv, hex: HexId) => statics(env).map.hex(hex)?.elevation ?? 0;
/** The base of drifting SMOKE in `hex` from a source Location, in levels above the hex's ground (A24.61). */
const driftBase = (env: QueryEnv, hex: HexId, source: LocId) => Math.max(0, groundOf(env, hexOfLoc(source)) + levelOfLoc(source) - groundOf(env, hex));

/** Whether a column covers `level` (levels above its hex's ground): from its base up to, but not through, its top (A24.4). */
export const columnCovers = (c: SmokeColumn, level: number) => c.base <= level && level < c.base + c.levels;

/** The name of a SMOKE counter for a DRM label: "Smoke", "Dispersed WP" … */
export const smokeColumnName = (c: SmokeColumn) => `${c.dispersed ? 'Dispersed ' : ''}${c.kind === 'wp' ? 'WP' : 'Smoke'}`;

/** The columns of a hex that cover a Location of it. */
const columnsAt = (env: QueryEnv, loc: LocId) => smokeColumns(env, hexOfLoc(loc)).filter((c) => columnCovers(c, levelOfLoc(loc)));

/**
 * Whether a Location is a SMOKE Location (ASLRB A24.4, A24.7): some SMOKE counter of its hex rises to its level. Every
 * Starter Kit Location is a hex's ground, where every counter of the hex lies: there it is `smokeIn`.
 */
export const inSmoke = (env: QueryEnv, loc: LocId): boolean => columnsAt(env, loc).length > 0;

/**
 * The SMOKE Hindrance DRM of a Location (ASLRB A24.2, A24.4): each counter of its hex whose smoke rises to its level, at
 * most +3. At a Starter Kit hex's ground this is `smokeDrm`.
 */
export const smokeDrmAt = (env: QueryEnv, loc: LocId): number => Math.min(3, columnsAt(env, loc).reduce((n, c) => n + c.drm, 0));

function smoke58Label(env: QueryEnv, hex: HexId): string {
  const counters = smoke58Counters(env.state.hexMarkers[hex]);
  if (counters.length !== 1) return 'Smoke';
  return `${counters[0]!.dispersed ? 'Dispersed ' : ''}${counters[0]!.kind === 'wp' ? 'WP' : 'Smoke'}`;
}

export const terrainModule: RuleModule = {
  id: 'sk1.terrain',
  ref: 'SK1 1.1.1',
  summary: 'Terrain types: MF cost, TEM, LOS obstacles and hindrances, grain season.',
  requires: ['common.pieces'],
  install(r) {
    r.contribute({
      id: 'sk1.terrain.grain-season',
      query: 'hex.terrain',
      ref: 'SK1 1.1.1',
      label: 'grain out of season = Open Ground',
      when: ({ hex }, env) => !grainInSeason(env) && statics(env).map.hex(hex)?.terrain === 'grain',
      apply: () => 'open',
    });
    r.contribute({
      id: 'sk1.terrain.tem',
      query: 'hex.tem',
      layer: 0,
      apply: (_v, { hex }, env) => terrainOf(env, hex).tem,
    });
    r.contribute({
      id: 'sk1.terrain.open-ground',
      query: 'hex.openGround',
      layer: 0,
      apply: (_v, { hex }, env) => terrainOf(env, hex).openGround,
    });
    r.contribute({
      id: 'sk1.move.terrain-cost',
      query: 'move.cost',
      layer: 0,
      apply(_v, { to, viaRoad, loc }, env) {
        // Woods-Road entered along the road costs the road (Open Ground) rate.
        if (viaRoad && (isRoadHex(env, to) || isWoodsRoad(env, to))) return 1;
        return terrainOf(env, loc ?? to).mf;
      },
    });
    r.contribute({
      id: 'sk1.move.smoke-cost',
      query: 'move.cost',
      ref: 'SK1 3.3',
      label: '+1 MF entering Smoke',
      when: ({ to }, env) => smokeIn(env, to),
      apply: (v) => v + 1,
    });

    r.contribute({
      id: 'sk1.los.terrain',
      query: 'los.trace',
      layer: 0,
      ref: 'SK1 3.2',
      apply(_v, c, env) {
        const [from, to] = [hexOfLoc(c.from), hexOfLoc(c.to)];
        const map = statics(env).map;
        const res = map.los(from, to, c.clearOnly ? { clearOnly: true } : {});
        if (!res.clear) {
          return {
            clear: false,
            hindrance: 0,
            parts: [],
            blockedBy: res.crest ? 'higher ground (Crest Line)' : 'terrain obstacle',
            ...(res.near ? { near: true } : {}),
            ...(res.blockedAt ? { blockedAt: res.blockedAt } : {}),
          };
        }
        // SK4 1.1.1: a hex is at the level of its centre dot. Terrain below both hexes is overlooked
        // (two hill units see across the valley between them); with hex-level LOS, ground above the
        // lower hex in between is a hill in the way or a second Crest Line (pixel LOS has judged this).
        const lo = Math.min(map.hex(from)?.elevation ?? 0, map.hex(to)?.elevation ?? 0);
        const parts: LosTrace['parts'] = [];
        const seen = new Set<HexId>();
        for (const c of res.crossed) {
          if (seen.has(c.hex) || c.hex === from || c.hex === to) continue;
          const level = map.hex(c.hex)?.elevation ?? 0;
          if (level < lo) continue;
          if (level > lo && map.losMode !== 'pixel') {
            return { clear: false, hindrance: 0, parts: [], blockedBy: `higher ground in ${c.hex} (Crest Line)` };
          }
          const printed = statics(env).map.hex(c.hex)?.terrain;
          const hexTerrain = terrainOf(env, c.hex);
          // Pixel LOS has already judged the art under the thread: an obstacle depiction it met blocked it, and a hex
          // listed here was crossed only through the depiction recorded. A hex whose terrain at its centre is woods may
          // be crossed through its brush (a board-edge hex drawn half woods on one board, half brush on the other):
          // woods block only where the LOS crosses the woods depiction (ASLRB A6.1, B13), brush hinders where the LOS
          // crosses the Brush depiction (SK4 1.1.1 Brush). Terrain a rule changes for the whole hex (an SSR, a
          // collapsed hut, rubble) is not in the art, so the hex's terrain decides there.
          const t = map.losMode === 'pixel' && hexTerrain.id === printed ? (statics(env).terrain[c.terrain] ?? hexTerrain) : hexTerrain;
          if (t.los === 'obstacle') {
            return { clear: false, hindrance: 0, parts: [], blockedBy: `${t.name} in ${c.hex}` };
          }
          // The hex's own terrain hinders, or (pixel LOS) a hindrance depiction the thread crossed
          // inside a hex whose terrain at its centre is something else: grain spilling into open ground.
          const depicted = c.terrain !== printed ? statics(env).terrain[c.terrain] : undefined;
          const hind = t.los === 'hindrance' ? t : depicted?.los === 'hindrance' ? depicted : null;
          if (hind) {
            seen.add(c.hex);
            parts.push({ label: `+1 ${hind.name} hindrance`, hex: c.hex, drm: 1, terrain: hind.id });
          }
        }
        return { clear: true, hindrance: parts.reduce((a, p) => a + p.drm, 0), parts, ...(res.woods ? { woods: res.woods } : {}), ...(res.orchard ? { orchard: res.orchard } : {}) };
      },
    });
    r.contribute({
      id: 'sk1.los.smoke',
      query: 'los.trace',
      ref: 'SK1 3.3',
      apply(v, c, env) {
        if (!v.clear || c.noSmoke) return v;
        const [from, to] = [hexOfLoc(c.from), hexOfLoc(c.to)];
        const parts = [...v.parts];
        // The Smoke of one hex on this LOS: by its counters' heights where a rule gives them (full ASL), else all of it.
        const at = (hex: HexId): SmokeLosDrm | null => {
          const byHeight = env.query('smoke.losDrm', { hex, from: c.from, to: c.to }, undefined);
          if (byHeight !== undefined) return byHeight;
          return smokeIn(env, hex) ? { drm: smokeDrm(env, hex), label: smoke58Label(env, hex), within: true } : null;
        };
        // Fire traced out of a Smoke hex takes that hex's Smoke DRM +1 (SK1 3.3: "+3" for ½" Smoke). A LOS that only passes
        // down (or up) through the Smoke of the firer's own hex takes its DRM alone (ASLRB A24.4 EX: "firing down through
        // (but not out of) the Smoke").
        const own = at(from);
        if (own) parts.push(own.within ? { label: `+${own.drm + 1} firing out of Smoke`, hex: from, drm: own.drm + 1 } : { label: `+${own.drm} ${own.label}`, hex: from, drm: own.drm });
        // Every hex the line touches, whatever its terrain. A line exactly along a hexside, or through a vertex, of a
        // Smoke hex is affected by it (SK1 2.0; ASLRB A24.2, B.6); hexes at one range count as one: the larger DRM (A6.7).
        // No Smoke on the map: nothing to trace.
        if (!Object.keys(env.state.hexMarkers).some((h) => smokeIn(env, h))) return v;
        const map = statics(env).map;
        const steps = map.lineSteps
          ? map.lineSteps(from, to)
          : map.los(from, to).crossed.filter((c) => c.hex !== from && c.hex !== to).map((c) => [c.hex]);
        for (const step of c.noTargetSmoke ? steps : [...steps, [to]]) {
          let best: { hex: HexId; s: SmokeLosDrm } | null = null;
          for (const x of step) {
            const s = at(x);
            if (s && (!best || s.drm > best.s.drm)) best = { hex: x, s };
          }
          if (best) parts.push({ label: `+${best.s.drm} ${best.s.label}`, hex: best.hex, drm: best.s.drm });
        }
        return { ...v, parts, hindrance: parts.reduce((a, p) => a + p.drm, 0) };
      },
    });
    // Two Hindrance hexes at the same range from the firer (the LOS crossing both, or running along
    // their shared hexside) count once: the hex with the larger Hindrance DRM (ASLRB A6.7; SK4 is
    // silent). So the Hindrance hexes never outnumber the range. Hindrances in one hex still add up.
    r.contribute({
      id: 'sk1.los.hindrance-per-range',
      query: 'los.trace',
      layer: 850,
      ref: 'ASLRB A6.7',
      apply(v, { from }, env) {
        if (!v.clear || v.parts.length < 2) return v;
        const map = statics(env).map;
        const byHex = new Map<HexId, number>();
        for (const p of v.parts) byHex.set(p.hex, (byHex.get(p.hex) ?? 0) + p.drm);
        const best = new Map<number, HexId>();
        for (const [hex, drm] of byHex) {
          const range = map.distance(hexOfLoc(from), hex);
          const kept = best.get(range);
          if (kept === undefined || drm > byHex.get(kept)!) best.set(range, hex);
        }
        const keep = new Set(best.values());
        const parts = v.parts.filter((p) => keep.has(p.hex));
        return parts.length === v.parts.length ? v : { ...v, parts, hindrance: parts.reduce((a, p) => a + p.drm, 0) };
      },
    });
    r.contribute({
      id: 'sk1.los.hindrance-blocks-at-6',
      query: 'los.trace',
      layer: 900,
      ref: 'SK1 3.2',
      apply: (v) =>
        v.clear && v.hindrance >= 6 ? { ...v, clear: false, blockedBy: 'Hindrance DRM of +6 or more' } : v,
    });
  },
};
