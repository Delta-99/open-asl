import type { HexId, Piece, QueryEnv, RuleModule } from '@asl/engine';
import { hexOfLoc, locOf, type LocId } from '../common/location';
import { defOf, statics } from '../common/pieces';
import type { GunDef, SwDef } from '../common/statics';
import { heightOf } from '../sk2/elevation';
import { pieceOf } from '../sk1/status';
import { isClimbLoc } from './climbing';

/*
 * Cliffs (ASLRB B11; the Terrain Chart row 11). Full ASL only: no Starter Kit board has one. The map carries each cliff
 * hexside (`HexGridMap.cliffSides`; boards 2 and 3); its LOS (B11.2, B11.21) is the map's (`common/depressions.ts`).
 *
 * - B11.4: "Only Good Order Infantry may cross a cliff hexside, and only in the act of Climbing"; the Terrain Chart: "CLIMB"
 *   for Infantry, "NA" for every other unit. A move, advance or rout step across one is refused, a vehicle's too; Infantry
 *   cross it by Climbing (`asl/climbing.ts`: Climb counters per level, the Falling DR, the advance off the counter).
 * - B11.3: "There is no additional TEM for a cliff hexside beyond that normally attributable to a hill Crest Line."
 * - B11.31: "No vehicle armament, IFE, or ordnance may fire through a cliff hexside to an adjacent lower level Location [EXC:
 *   LATW other than PIAT (C13.61) or MTR with minimum range of 1 hex]. Other SW and Small Arms Fire are not so restricted."
 * - B11.32: "Only an AA weapon, MG counter, SW ATR, PIAT, MTR with minimum range of 1 hex and/or inherent Small Arms Fire may
 *   fire through a cliff hexside to an adjacent higher level Location."
 * - D4.222: no Hull Down by Height Advantage across a cliff (`asl/hullDown.ts` reads `map.hexside`).
 */

/** Whether the hexside between two adjacent hexes is a cliff (B11.1). */
export const isCliffHexside = (env: QueryEnv, a: HexId, b: HexId): boolean => (statics(env).map.hexside?.(a, b) ?? []).some((s) => s.kind === 'cliff');

export const CLIFF_CROSS = 'A cliff hexside is crossed only by Climbing: Climb from the hex beside it at the start of the MPh (ASLRB B11.4, B11.43)';
export const CLIFF_VEHICLE = 'No vehicle may cross a cliff hexside (ASLRB B11, Terrain Chart)';

/** A mortar whose minimum range is one hex (B11.31, B11.32). */
const mtrMin1 = (d: { type?: string; minRange?: number }) => d.type === 'MTR' && d.minRange === 1;

/**
 * Whether the fire of `weapon` (a SW, a Gun, or a vehicle for its armament; `null`: inherent FP of `firer`) from `from` at
 * `to` across a cliff hexside is barred (B11.31 down, B11.32 up), and why.
 */
export function cliffFireIllegal(env: QueryEnv, firer: Piece, weapon: Piece | null, from: LocId, to: LocId): string | null {
  const a = hexOfLoc(from);
  const b = hexOfLoc(to);
  const map = statics(env).map;
  if (a === b || map.distance(a, b) !== 1 || !isCliffHexside(env, a, b)) return null;
  const up = heightOf(env, to) > heightOf(env, from);
  const down = heightOf(env, to) < heightOf(env, from);
  const fd = defOf(env, firer);
  const d = weapon ? defOf(env, weapon) : null;
  if (down) {
    if (fd.kind === 'vehicle') return 'No vehicle armament may fire through a cliff hexside at an adjacent lower Location (ASLRB B11.31)';
    if (d?.kind === 'gun') {
      const g = d as GunDef;
      if (mtrMin1(g)) return null;
      if (g.latw && g.type !== 'PIAT') return null;
      return 'No ordnance may fire through a cliff hexside at an adjacent lower Location (ASLRB B11.31)';
    }
    return null;
  }
  if (up) {
    if (!weapon) return fd.kind === 'vehicle' ? 'No vehicle armament may fire up through a cliff hexside at an adjacent Location (ASLRB B11.32)' : null;
    if (d?.kind === 'sw') {
      const s = d as SwDef;
      if (['LMG', 'MMG', 'HMG', 'ATR', 'PIAT', 'AAMG'].includes(s.type) || mtrMin1(s as { type: string; minRange?: number })) return null;
      return `A ${s.type} may not fire up through a cliff hexside at an adjacent Location (ASLRB B11.32)`;
    }
    if (d?.kind === 'gun') {
      const g = d as GunDef;
      if (g.type === 'AA' || g.type === 'MG' || g.type === 'ATR' || g.type === 'PIAT' || mtrMin1(g)) return null;
      return 'Only an AA weapon, MG, ATR, PIAT or a mortar of minimum range 1 may fire up through a cliff hexside at an adjacent Location (ASLRB B11.32)';
    }
    if (fd.kind === 'vehicle') return 'No vehicle armament may fire up through a cliff hexside at an adjacent Location (ASLRB B11.32)';
  }
  return null;
}

export const aslCliffsModule: RuleModule = {
  id: 'asl.cliffs',
  ref: 'ASLRB B11',
  summary: 'Cliff hexsides: no unit crosses one (Climbing is not available); fire through one to an adjacent Location limited to the weapons B11.31/B11.32 allow.',
  requires: ['sk1.movement', 'sk1.fire', 'sk1.rout'],
  install(r) {
    r.contribute({
      id: 'asl.cliff.step',
      query: 'move.stepIllegal',
      ref: 'ASLRB B11.4',
      layer: -5,
      apply: (v, { ms, to }, env) => v ?? (ms.hex && !ms.vehicle && hexOfLoc(to) !== ms.hex && isCliffHexside(env, ms.hex, hexOfLoc(to)) ? CLIFF_CROSS : null),
    });
    r.contribute({
      id: 'asl.cliff.vehicleStep',
      query: 'vehicle.stepIllegal',
      ref: 'ASLRB B11, Terrain Chart',
      apply: (v, { ms, to }, env) => v ?? (ms.hex && ms.hex !== to && isCliffHexside(env, ms.hex, to) ? CLIFF_VEHICLE : null),
    });
    r.contribute({
      id: 'asl.cliff.rout',
      query: 'rout.stepIllegal',
      ref: 'ASLRB B11.4',
      apply: (v, { from, to }, env) => v ?? (hexOfLoc(from) !== hexOfLoc(to) && isCliffHexside(env, hexOfLoc(from), hexOfLoc(to)) ? CLIFF_CROSS : null),
    });
    r.contribute({
      id: 'asl.cliff.advance',
      query: 'advance.illegal',
      ref: 'ASLRB B11.4, B11.432',
      apply(v, { units, to }, env) {
        if (v) return v;
        const p = env.state.pieces[units[0]!];
        const from = p ? locOf(env.state, p) : null;
        // B11.432: a Climbing unit at the top of the cliff advances across it off its Climb counter (`asl/climbing.ts`).
        if (isClimbLoc(from)) return null;
        return from && hexOfLoc(from) !== hexOfLoc(to) && isCliffHexside(env, hexOfLoc(from), hexOfLoc(to)) ? CLIFF_CROSS : null;
      },
    });
    r.contribute({
      id: 'asl.cliff.fire',
      query: 'fire.illegal',
      ref: 'ASLRB B11.31, B11.32',
      apply(v, { decl }, env) {
        if (v) return v;
        for (const u of decl.units) {
          const p = env.state.pieces[u];
          const from = p ? locOf(env.state, p) : null;
          const why = p && from ? cliffFireIllegal(env, p, null, from, decl.target) : null;
          if (why) return why;
        }
        for (const w of decl.sw) {
          const sw = env.state.pieces[w];
          if (!sw) continue;
          const holder = sw.loc.kind === 'held' ? pieceOf(env, sw.loc.by) : sw;
          const from = locOf(env.state, holder);
          const why = from ? cliffFireIllegal(env, holder, sw, from, decl.target) : null;
          if (why) return why;
        }
        return null;
      },
    });
    r.contribute({
      id: 'asl.cliff.ordnance',
      query: 'ordnance.illegal',
      ref: 'ASLRB B11.31, B11.32',
      apply(v, { shot }, env) {
        if (v) return v;
        const g = env.state.pieces[shot.weapon];
        if (!g) return null;
        const holder = g.loc.kind === 'held' ? pieceOf(env, g.loc.by) : g;
        const from = locOf(env.state, holder);
        return from ? cliffFireIllegal(env, holder, g, from, shot.target) : null;
      },
    });
  },
};
