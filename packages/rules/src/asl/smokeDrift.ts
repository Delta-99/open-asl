import type { Ctx, HexId, QueryEnv, RuleModule } from '@asl/engine';
import { hexOfLoc, type LocId } from '../common/location';
import { statics } from '../common/pieces';
import { SMOKE58, driftOf, driftSide, smoke58CounterDrm, smoke58Counters, smoke58Markers, type Smoke58 } from '../sk1/terrain';
import { blazeAt, blazeLocations } from './fire';
import { downwind, noWindHex, windAt } from './wind';

/*
 * Drifting SMOKE (ASLRB A24.61; B25.2): full ASL only.
 *
 * - **Sources**: every original ⅝" SMOKE counter (ordnance, vehicle dispensers: "Original SMOKE sources (other than SMOKE
 *   Grenades which do not last long enough to drift)"), Dispersed or not ("even if the original SMOKE source was
 *   Dispersed"), and every terrain Blaze ("Smoke drifting from a Wreck/Terrain Blaze is treated identically to that from an
 *   original white Smoke counter"; Wreck Blazes are not built). A drifting counter is never a source.
 * - **When**: in a Mild Breeze, at the start of the game's first RPh and of every AFPh, from each source that has none
 *   drifting from it (the ASOP's 5.11B "of each white SMOKE counter that has none"). None from or into the non-rooftop
 *   Locations of an Interior Building hex (No Wind there, B25.63): such a hex in the chain holds nothing, and the chain
 *   does not shift past it.
 * - **How many**: "a number of Dispersed SMOKE counters equal to the Hindrance DRM of the original SMOKE source", one a hex
 *   "directly downwind": a white +3 Smoke or a Blaze three, Dispersed Smoke or full WP two, Dispersed WP one. Drifting
 *   Smoke is gray Dispersed Smoke (+2), drifting WP gray Dispersed WP (+1; the Smoke Summary errata: no NMC).
 * - **Height**: up to two levels (WP four) above the Location it occupies, never below the source's Location
 *   (`smokeColumns`).
 * - **Removal**: "immediately when the original SMOKE source is removed or when the wind changes direction or force";
 *   "Whenever the original SMOKE source becomes Dispersed SMOKE, ... removal of the furthest Dispersed SMOKE counter
 *   emanating from it (thus keeping the number of drifting SMOKE counters equal to the Hindrance DRM ...)": a drifting
 *   counter further downwind than its source's DRM goes. Gusts remove it as Dispersed SMOKE (A24.62), Heavy Winds as
 *   SMOKE (A24.6). These are kept by `syncDrift`, run whenever a ⅝" counter, a Blaze or the wind changes.
 * - **Identity**: a Blaze is named by its Location; a ⅝" counter by its hex and a number given it in that hex when it first
 *   drifts (`Smoke58.id`), so each drifting counter names its own source (`driftSide`).
 */

/** An original SMOKE source (A24.61): its name in a drifting counter's side, Location, kind and Hindrance DRM. */
export interface DriftSource {
  source: string;
  loc: LocId;
  kind: 'smoke' | 'wp';
  drm: number;
  blaze: boolean;
}

/** A terrain Blaze's smoke is +3 (A24.5; Q&A [K33] to A24.5 & B25.2). */
const BLAZE_DRM = 3;

/** Every original SMOKE source on the board: the ⅝" counters (named once they have drifted) and the Blazes. */
export function driftSources(env: QueryEnv): DriftSource[] {
  const out: DriftSource[] = [];
  for (const [hex, m] of Object.entries(env.state.hexMarkers).sort()) {
    for (const c of smoke58Counters(m)) {
      if (driftOf(c.side) || c.id === undefined) continue;
      out.push({ source: `${hex}#${c.id}`, loc: hex, kind: c.kind, drm: smoke58CounterDrm(c), blaze: false });
    }
  }
  for (const loc of blazeLocations(env)) out.push({ source: loc, loc, kind: 'smoke', drm: BLAZE_DRM, blaze: true });
  return out;
}

/** Each source's drifting counters by hex, nearest first: the chain a dashed line on the map can follow back to it. */
export function driftChains(env: QueryEnv): Map<string, { loc: LocId; dir: number; hexes: HexId[] }> {
  const map = statics(env).map;
  const out = new Map<string, { loc: LocId; dir: number; hexes: HexId[] }>();
  for (const [hex, m] of Object.entries(env.state.hexMarkers)) {
    for (const c of smoke58Counters(m)) {
      const d = driftOf(c.side);
      if (!d) continue;
      const chain = out.get(d.source) ?? { loc: d.loc, dir: d.dir, hexes: [] };
      if (!chain.hexes.includes(hex)) chain.hexes.push(hex);
      out.set(d.source, chain);
    }
  }
  for (const chain of out.values()) chain.hexes.sort((a, b) => map.distance(hexOfLoc(chain.loc), a) - map.distance(hexOfLoc(chain.loc), b) || a.localeCompare(b));
  return out;
}

/** Why a drifting counter must go, or null: its source gone, the wind changed, or further out than its source's DRM. */
function staleReason(env: QueryEnv, hex: HexId, c: Smoke58): 'source' | 'wind' | 'dispersed' | null {
  const d = driftOf(c.side);
  if (!d) return null;
  let drm: number;
  if (d.id === undefined) {
    if (!blazeAt(env, d.loc)) return 'source';
    drm = BLAZE_DRM;
  } else {
    const src = smoke58Counters(env.state.hexMarkers[d.loc]).find((x) => x.id === d.id && !driftOf(x.side));
    if (!src) return 'source';
    drm = smoke58CounterDrm(src);
  }
  const w = windAt(env, d.loc);
  if (w.force !== 'breeze' || w.dir !== d.dir) return 'wind';
  return statics(env).map.distance(hexOfLoc(d.loc), hex) > drm ? 'dispersed' : null;
}

let syncing = false;

/** Removes every drifting counter whose source is gone, whose wind has changed, or that lies beyond its source's DRM. */
export function syncDrift(ctx: Ctx) {
  if (syncing) return;
  syncing = true;
  try {
    const gone = new Map<string, { loc: LocId; reason: string; hexes: HexId[] }>();
    for (const hex of Object.keys(ctx.state.hexMarkers).sort()) {
      const m = ctx.state.hexMarkers[hex];
      const counters = smoke58Counters(m);
      const kept = counters.filter((c) => {
        const why = staleReason(ctx, hex, c);
        if (!why) return true;
        const d = driftOf(c.side)!;
        const g = gone.get(d.source) ?? { loc: d.loc, reason: why, hexes: [] };
        g.hexes.push(hex);
        gone.set(d.source, g);
        return false;
      });
      if (kept.length !== counters.length) for (const e of smoke58Markers(hex, m, kept)) ctx.emit('hex.marker', e);
    }
    for (const [source, g] of [...gone].sort(([a], [b]) => a.localeCompare(b))) ctx.emit('asl.smoke.driftGone', { source, loc: g.loc, hexes: g.hexes, reason: g.reason });
  } finally {
    syncing = false;
  }
}

/** Gives the original ⅝" counter at `index` of a hex its number there (the lowest not taken), and returns its source name. */
function nameSource(ctx: Ctx, hex: HexId, index: number): string {
  const m = ctx.state.hexMarkers[hex];
  const counters = smoke58Counters(m);
  const c = counters[index]!;
  if (c.id !== undefined) return `${hex}#${c.id}`;
  const taken = new Set(counters.map((x) => x.id));
  let n = 1;
  while (taken.has(n)) n++;
  for (const e of smoke58Markers(hex, m, counters.map((x, i) => (i === index ? { ...x, id: n } : x)))) ctx.emit('hex.marker', e);
  return `${hex}#${n}`;
}

/** Places the drifting SMOKE of every source that has none, in a Mild Breeze (A24.61: the first RPh and each AFPh start). */
export function placeDrift(ctx: Ctx) {
  syncDrift(ctx);
  const map = statics(ctx).map;
  const drifting = new Set(driftChains(ctx).keys());
  // Every original ⅝" counter, then every Blaze; a counter is named when it first drifts.
  const candidates: { loc: LocId; kind: 'smoke' | 'wp'; drm: number; name: () => string; known?: string }[] = [];
  for (const [hex, m] of Object.entries(ctx.state.hexMarkers).sort()) {
    smoke58Counters(m).forEach((c, i) => {
      if (driftOf(c.side)) return;
      candidates.push({ loc: hex, kind: c.kind, drm: smoke58CounterDrm(c), name: () => nameSource(ctx, hex, i), ...(c.id !== undefined ? { known: `${hex}#${c.id}` } : {}) });
    });
  }
  for (const loc of blazeLocations(ctx)) candidates.push({ loc, kind: 'smoke', drm: BLAZE_DRM, name: () => loc, known: loc });
  syncing = true;
  try {
    for (const src of candidates) {
      const w = windAt(ctx, src.loc);
      // None from (or into) the non-rooftop Locations of an Interior Building hex (A24.61 EXC), where there is No Wind.
      if (w.force !== 'breeze' || w.dir === undefined || (src.known && drifting.has(src.known))) continue;
      const chain: HexId[] = [];
      let at: HexId | undefined = hexOfLoc(src.loc);
      for (let n = 0; n < src.drm; n++) {
        at = at ? downwind(ctx, at, w.dir) : undefined;
        if (!at || !map.hex(at)) break;
        if (!noWindHex(ctx, at)) chain.push(at);
      }
      if (!chain.length) continue;
      const source = src.name();
      for (const h of chain) {
        const m = ctx.state.hexMarkers[h];
        for (const e of smoke58Markers(h, m, [...smoke58Counters(m), { kind: src.kind, dispersed: true, side: driftSide(source, w.dir) }])) ctx.emit('hex.marker', e);
      }
      ctx.emit('asl.smoke.drift', { source, loc: src.loc, kind: src.kind, drm: src.kind === 'wp' ? 1 : 2, hexes: chain });
    }
  } finally {
    syncing = false;
  }
}

export const aslSmokeDriftModule: RuleModule = {
  id: 'asl.smokeDrift',
  ref: 'ASLRB A24.61, A24.62, B25.2',
  summary: 'Drifting SMOKE in a Mild Breeze from every original ⅝" SMOKE counter and every Blaze: placed, trimmed as its source disperses, removed with its source or a wind change.',
  requires: ['sk1.terrain', 'asl.wind', 'asl.fire'],
  install(r) {
    r.event<{ source: string; loc: LocId; kind: 'smoke' | 'wp'; drm: number; hexes: HexId[] }>({ type: 'asl.smoke.drift', apply() {} });
    r.event<{ source: string; loc: LocId; hexes: HexId[]; reason: 'source' | 'wind' | 'dispersed' }>({ type: 'asl.smoke.driftGone', apply() {} });
    r.on<{ phase: string }>({
      id: 'asl.smoke.drift.place',
      event: 'turn.phaseStarted',
      handler(ctx, ev) {
        const first = ev.payload.phase === 'RPh' && ctx.state.turn === 1 && ctx.state.attacker === statics(ctx).scenario.firstSide;
        if (ev.payload.phase === 'AFPh' || first) placeDrift(ctx);
      },
    });
    // A ⅝" counter placed, flipped or removed (the PFPh's dispersal, Gusts, Heavy Winds), a Blaze, rubble or a new wind.
    r.on<{ key: string }>({
      id: 'asl.smoke.drift.sync.marker',
      event: 'hex.marker',
      handler: (ctx, ev) => void (ev.payload.key === SMOKE58.kind && syncDrift(ctx)),
    });
    for (const event of ['asl.wind.set', 'asl.fire.blaze', 'asl.rubble']) r.on({ id: `asl.smoke.drift.sync.${event}`, event, handler: (ctx) => syncDrift(ctx) });
  },
};
