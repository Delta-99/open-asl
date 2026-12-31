import type { HexId, QueryEnv, RuleModule } from '@asl/engine';
import { statics } from '../common/pieces';

/*
 * A playing area smaller than the boards the card draws, bounded by a line the card gives rather than by whole hexrows
 * (only the hexes on or within a closed line of hex grains between named hexes are playable). The map holds the boards (cut to the
 * area's hexrows and numbers where they can be); hexes outside the area are out of play (`hex.inPlay`): nothing moves,
 * routs or advances into them, and the map greys them. Their printed terrain stays where the rules keep it (an entering
 * unit pays for the hex it enters, never for the hex it comes from).
 *
 * An edge of the area that is no edge of the map is a staging edge (`HexGridMapOptions.stagingEdges`, built in content's
 * `staticsFor` from `entry`): a force told to enter along the north edge between two hexes of the bounding hex grain
 * names it as its `edge`.
 */

export const PLAY_AREA_MODULE = 'play-area';

export interface PlayAreaParams {
  /** The hexes in play. */
  hexes: HexId[];
  /**
   * Entry edges inside the map: a staging edge named `name` along the area's edge hexes `hexes`, its offboard hexes on
   * the board-relative side `beyond` (name it by direction plus a tag, 'N1', so the screen says "north edge").
   */
  entry?: { name: string; hexes: HexId[]; beyond: 'N' | 'E' | 'S' | 'W' }[];
}

export function playAreaParams(env: QueryEnv): PlayAreaParams | null {
  const s = statics(env).scenario.ssr.find((r) => r.module === PLAY_AREA_MODULE);
  return s ? (s.params as unknown as PlayAreaParams) : null;
}

const areas = new WeakMap<PlayAreaParams, Set<HexId>>();
function areaOf(env: QueryEnv): Set<HexId> | null {
  const p = playAreaParams(env);
  if (!p) return null;
  let a = areas.get(p);
  if (!a) {
    const map = statics(env).map;
    a = new Set(p.hexes.map((h) => map.hex(h)?.id ?? h));
    areas.set(p, a);
  }
  return a;
}

export const playAreaModule: RuleModule = {
  id: 'ssr.play-area',
  summary: 'Only the hexes of the card’s playing area are in play (SSR / board configuration).',
  requires: ['sk1.terrain'],
  install(r) {
    r.contribute({
      id: 'ssr.play-area.in-play',
      query: 'hex.inPlay',
      apply: (v, { hex }, env) => {
        const area = areaOf(env);
        if (!area) return v;
        const map = statics(env).map;
        const h = map.hex(hex);
        // Offboard hexes (entry and exit) are judged by the rules of the map edge, not by the area.
        if (!h || map.offboardHex(hex)) return v;
        return v && area.has(h.id);
      },
    });
    // Nothing moves, routs or advances into a hex out of play.
    r.contribute({
      id: 'ssr.play-area.out-of-play-cost',
      query: 'move.cost',
      layer: 900,
      label: 'not in play',
      when: ({ to }, env) => {
        const area = areaOf(env);
        const map = statics(env).map;
        const h = map.hex(to);
        return !!area && !!h && !map.offboardHex(to) && !area.has(h.id);
      },
      apply: () => Infinity,
    });
  },
};
