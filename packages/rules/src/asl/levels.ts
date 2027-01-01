import type { HexId, QueryEnv, RuleModule } from '@asl/engine';
import { adjacentLocs, hexOfLoc, isGroundLoc, levelOfLoc, locOf, locationsOf, parseLoc, type LocId } from '../common/location';
import { defOf, statics } from '../common/pieces';
import { acrossSide, mod6, sidePoint } from '../common/hexCorners';
import { GEO, hexPixel } from '../common/map';
import { heightOf } from '../sk2/elevation';
import { isMgOrdnance, ordnanceOf } from '../sk2/status';
import { vehicle } from '../sk3/status';
import { pieceOf, sw, vehicleIfe } from '../sk1/status';
import { terrainOf } from '../sk1/terrain';
import { hasLos } from '../sk1/known';
import { hexName } from '../labels';

/**
 * Multi-level buildings in full ASL: what an upper building level changes beyond the Location model
 * (`asl/locations.ts`) and the shared movement rules (`sk1/movement.ts`, `sk1/advance.ts`, `sk1/rout.ts`).
 *
 * - PBF between the levels of one hex (ASLRB A7.21): ground and level 1 of a Two Story House hex are ADJACENT.
 * - No LOS between non-ADJACENT Locations of the same building next to each other (B23.25).
 * - LOS between different hexes to a building Location only if, as it enters that hex, it crosses no hexside within the
 *   building depiction (B23.25): a higher firer seeing over one hex of a building into the next one beyond it.
 * - Indirect Fire (mortars, OBA; ASLRB C.1) on a building hex attacks every level with one DR, +1 DRM per non-rooftop
 *   level above the one attacked; an Interior Building Hex only at its highest level (B23.32).
 *
 * The Starter Kit has no upper levels ('hex.locations' gives one Location per hex), so none of these ever applies there.
 */
/** A hexside of a building hex the building depiction crosses: the hex across it is of the same building and the art
 * touches the hexside from both hexes (neither is open to Bypass there, A4.3). A "hexside of that building" (A24.6). */
export function insideDepiction(env: QueryEnv, hex: HexId, k: number): boolean {
  const map = statics(env).map;
  const h = map.hex(hex);
  const nb = acrossSide(map, hex, k);
  const n = nb ? map.hex(nb) : undefined;
  if (!h?.buildingId || !n || n.buildingId !== h.buildingId || !map.bypassSides) return false;
  const closed = (id: HexId, side: number) => (map.bypassSides!(id) & (1 << mod6(side))) === 0;
  return closed(hex, k) && closed(nb!, k + 3);
}

/**
 * The hexside (of `end`'s hex) within a building depiction that the LOS from `other` crosses as it enters `end`'s hex, if
 * `end` is a building Location (not a rooftop) and there is one; else null. Traced centre to centre: a LOS entering at a
 * vertex counts only when both hexsides there are within the depiction.
 */
function enteredAcrossBuilding(env: QueryEnv, end: LocId, other: LocId): number | null {
  const map = statics(env).map;
  const hex = hexOfLoc(end);
  const h = map.hex(hex);
  const o = map.hex(hexOfLoc(other));
  if (!h || !o || !h.buildingId || parseLoc(end).sub || !terrainOf(env, end).id.startsWith('building')) return null;
  // On regular hexes, not map pixels: the board's pixel hexes are slightly wider than regular ones, which would tip a LOS
  // through a vertex (Z5 to Y7 on board 1, 30° off the hex row) onto one of its two hexsides. In the K LOS course Y7 and
  // AA7 are seen from 1Z5, and W5 from 1Y8, each LOS entering at a vertex of the building's hexside and open ground.
  const reg = (p: { x: number; y: number }) => ({ x: (p.x / GEO.px.hexWidth) * 1.5, y: (p.y / GEO.px.hexHeight) * Math.sqrt(3) });
  const c = reg(hexPixel(h.cube));
  const t = reg(hexPixel(o.cube));
  const dir = { x: t.x - c.x, y: t.y - c.y };
  const len = Math.hypot(dir.x, dir.y);
  const score = [0, 1, 2, 3, 4, 5].map((k) => {
    const m = reg(sidePoint(h.cube, k));
    return ((m.x - c.x) * dir.x + (m.y - c.y) * dir.y) / (Math.hypot(m.x - c.x, m.y - c.y) * len);
  });
  const best = Math.max(...score);
  const sides = score.flatMap((v, k) => (best - v < 1e-6 ? [k] : []));
  return sides.every((k) => insideDepiction(env, hex, k)) ? sides[0]! : null;
}

export const aslLevelsModule: RuleModule = {
  id: 'asl.levels',
  ref: 'ASLRB A7.21, B23.25, B23.32',
  summary: 'Upper building levels: PBF between levels, LOS within a building, Indirect Fire against every level.',
  requires: ['asl.locations', 'sk1.fire', 'sk1.terrain'],
  install(r) {
    // A7.21: "doubled while ADJACENT to its target"; the level above or below in the same hex is ADJACENT (B23.25),
    // though at hex distance 0, which the Starter Kit's PBF (distance 1) does not see. Not for FT and DC, as there.
    r.contribute({
      id: 'asl.levels.pbf-between-levels',
      query: 'fire.partFp',
      layer: 200,
      ref: 'ASLRB A7.21, B23.25',
      label: 'x2 Point Blank Fire (the level above or below)',
      when: ({ part, attack }, env) => {
        if (part.dist !== 0 || attack.residual) return false;
        if (part.kind === 'sw' && ['FT', 'DC'].includes(sw(env, pieceOf(env, part.piece))?.type ?? '')) return false;
        const from = locOf(env.state, pieceOf(env, part.firer));
        return !!from && from !== attack.target && adjacentLocs(env, from).includes(attack.target);
      },
      apply: (v) => v * 2,
    });

    // B23.25: inside a building, LOS exists only between ADJACENT Locations, unless traced clear of the building
    // depiction through intervening hexes, which two Locations of one hex, or of two adjacent hexes, never are.
    // Farther apart, the ground-level trace decides as before (`asl/los.ts` adds heights).
    r.contribute({
      id: 'asl.levels.los-within-building',
      query: 'los.trace',
      layer: 160,
      ref: 'ASLRB B23.25',
      apply(v, { from, to }, env) {
        if (!v.clear || from === to || (isGroundLoc(from) && isGroundLoc(to))) return v;
        const map = statics(env).map;
        const a = hexOfLoc(from);
        const b = hexOfLoc(to);
        const ba = map.hex(a)?.buildingId;
        if (!ba || ba !== map.hex(b)?.buildingId || (a !== b && map.distance(a, b) > 1)) return v;
        if (adjacentLocs(env, from).includes(to)) return v;
        return { ...v, clear: false, blockedBy: 'the building: not ADJACENT Locations of one building (ASLRB B23.25)' };
      },
    });

    // B23.25: "LOS to a unit in a building Location ... can exist only if drawn to an ADJACENT unit or (for LOS between
    // different hexes) if the LOS as it enters the hex does not cross a hexside within the building depiction". Either end
    // (LOS is reciprocal, A6.5).
    r.contribute({
      id: 'asl.levels.los-entry-hexside',
      query: 'los.trace',
      layer: 161,
      ref: 'ASLRB B23.25',
      apply(v, { from, to }, env) {
        if (!v.clear || hexOfLoc(from) === hexOfLoc(to) || adjacentLocs(env, from).includes(to)) return v;
        for (const [end, other] of [[to, from], [from, to]] as const) {
          const k = enteredAcrossBuilding(env, end, other);
          if (k !== null) return { ...v, clear: false, blockedBy: `the building: the LOS enters ${hexName(env, hexOfLoc(end))} across a hexside within the building depiction (ASLRB B23.25)` };
        }
        return v;
      },
    });

    // B23.32: one Original Resolution DR against each level of the building hex hit (only its highest in an Interior
    // Building Hex), with +1 DRM for each non-rooftop level above the one attacked.
    r.contribute({
      id: 'asl.levels.indirect-every-level',
      query: 'fire.indirectLocations',
      ref: 'ASLRB B23.32',
      apply(v, { target }, env) {
        const hex = hexOfLoc(target);
        const levels = locationsOf(env, hex).filter((l) => !parseLoc(l).sub);
        if (levels.length < 2) return v;
        return interiorBuildingHex(env, hex) ? [levels[levels.length - 1]!] : levels;
      },
    });
    // C3.33, C3.4 (the C6.57 EX): a Direct Fire Area Target Type hit attacks every level of the target hex in the firer's
    // LOS ("All ... units in the target hex can be hit ... except for those immune as per 3.4": out of its LOS); a mortar's
    // Locations are B23.32's.
    r.contribute({
      id: 'asl.levels.area-levels-seen',
      query: 'fire.areaLocations',
      ref: 'ASLRB C3.33, C3.4, C6.57',
      apply(v, { target, from, indirect }, env) {
        if (indirect || !v.includes(target)) return v;
        const seen = locationsOf(env, hexOfLoc(target)).filter((l) => !parseLoc(l).sub && !v.includes(l) && hasLos(env, from, l));
        return seen.length ? [...v, ...seen] : v;
      },
    });
    r.contribute({
      id: 'asl.levels.indirect-levels-above',
      query: 'fire.drm',
      ref: 'ASLRB B23.32',
      label: ({ attack }, env) => `+${levelsAbove(env, attack.target)} Indirect Fire: ${levelsAbove(env, attack.target) === 1 ? 'a building level' : 'building levels'} above`,
      when: ({ attack }, env) => !!attack.ordnance?.indirect && levelsAbove(env, attack.target) > 0,
      apply: (v, { attack }, env) => v + levelsAbove(env, attack.target),
    });

    // C2.6 Gun depression/elevation: a Gun fires at a target on another level only at a range at least the difference
    // in levels [EXC: mortars and AA Guns at a higher target]; in a building hex never at a lower level of its own
    // hex, and at a higher level of its own hex only an AA Gun of at most 40mm. "The rules that follow are also applicable
    // to vehicular-mounted Guns" (C2.1); "These restrictions also apply to non-AA vehicular MG and to vehicular FT, but not to
    // SW [EXC: they do apply to MTR/INF/RCL ordnance SW]": a LATW, an ATR or an Infantry MG is free of them. A SW mortar
    // may fire at a higher target at any range, as a mortar Gun may (Q&A [K33] to C2.6). A vehicle whose MA is AA (the
    // PSW 234/1's 20L) is exempt as an AA Gun. Guns stand at an upper level only in a fortified stone building (B23.93).
    r.contribute({
      id: 'asl.levels.gun-elevation',
      query: 'ordnance.illegal',
      ref: 'ASLRB C2.6',
      apply(v, { shot }, env) {
        if (v) return v;
        const w = env.state.pieces[shot.weapon];
        const d = w ? ordnanceOf(env, w) : null;
        const from = w ? locOf(env.state, w) : null;
        if (!w || !d || !from) return null;
        if (d.latw || d.type === 'ATR' || isMgOrdnance(d)) return null;
        // A MA with AA capability by its Vehicle Note ("MA: AA", U.S. Multi-Applicable Vehicle Note AA: the M16 MGMC).
        const aa = d.type === 'AA' || (!!d.vehicle && !d.sa && (vehicle(env, w)?.ma?.type === 'AA' || !!vehicle(env, w)?.maAa));
        return elevationIllegal(env, from, shot.target, aa || d.type === 'MTR', aa && d.caliber <= 40, d.maMg ? 'A vehicular MG' : 'A Gun');
      },
    });
    // The same limits for a vehicle's BMG/CMG, its FT and its MA's IFE on the IFT (an AAMG is AA: exempt, C2.6).
    r.contribute({
      id: 'asl.levels.vehicle-mg-elevation',
      query: 'fire.illegal',
      ref: 'ASLRB C2.6',
      apply(v, { decl }, env) {
        if (v) return v;
        for (const id of decl.sw) {
          const p = env.state.pieces[id];
          if (!p) continue;
          const holder = p.loc.kind === 'held' ? env.state.pieces[p.loc.by] : undefined;
          const s = sw(env, p);
          const mounted = !!holder && defOf(env, holder).kind === 'vehicle' && !!s && (s.type === 'BMG' || s.type === 'CMG' || s.type === 'RMG' || s.type === 'FT');
          if (!mounted && !vehicleIfe(env, p)) continue;
          const from = locOf(env.state, holder ?? p);
          if (!from) continue;
          // "If a vehicle's MA has AA capability, then its CMG does too" (C2.6); so does that MA's IFE.
          const vd = vehicle(env, holder ?? p);
          const ma = vd?.ma;
          const aa = (ma?.type === 'AA' || !!vd?.maAa) && (!mounted || s!.type === 'CMG');
          const why = elevationIllegal(env, from, decl.target, aa, aa && (ma?.caliber ?? 99) <= 40, mounted && s!.type === 'FT' ? 'A vehicular FT' : mounted ? 'A vehicular MG' : 'A Gun');
          if (why) return why;
        }
        return null;
      },
    });
  },
};

/** Why a weapon at `from` may not fire at `target` on another level (ASLRB C2.6), or null. */
function elevationIllegal(env: QueryEnv, from: LocId, target: LocId, mayFireUp: boolean, ownHexUp: boolean, what: string): string | null {
  const fromHex = hexOfLoc(from);
  const toHex = hexOfLoc(target);
  const diff = heightOf(env, target) - heightOf(env, from);
  if (diff === 0) return null;
  if (fromHex === toHex) {
    if (diff < 0) return `${what} in a building hex may not fire at a lower level of its own hex (ASLRB C2.6)`;
    return ownHexUp ? null : 'Only an AA Gun of at most 40mm may fire at a higher level of its own hex (ASLRB C2.6)';
  }
  const range = statics(env).map.distance(fromHex, toHex);
  if (range >= Math.abs(diff) || (diff > 0 && mayFireUp)) return null;
  return `${what} may fire at a target ${Math.abs(diff)} level${Math.abs(diff) === 1 ? '' : 's'} ${diff > 0 ? 'above' : 'below'} it only at a range of at least ${Math.abs(diff)} (ASLRB C2.6)`;
}

/** Non-rooftop building levels above a Location in its hex (ASLRB B23.32). */
function levelsAbove(env: QueryEnv, loc: LocId): number {
  const top = Math.max(0, ...locationsOf(env, hexOfLoc(loc)).filter((l) => !parseLoc(l).sub).map(levelOfLoc));
  return Math.max(0, top - levelOfLoc(loc));
}

/** A building hex completely surrounded by hexes of the same building (ASLRB B23.32, Index "Interior Building Hex"). */
export function interiorBuildingHex(env: QueryEnv, hex: HexId): boolean {
  const map = statics(env).map;
  const b = map.hex(hex)?.buildingId;
  const n = map.neighbors(hex);
  return !!b && n.length === 6 && n.every((h) => map.hex(h)?.buildingId === b);
}
