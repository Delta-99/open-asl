import type { HexId } from '@asl/engine';
import type { HexsideObstacle, LosEnd, LosResult, MapHex } from './statics';

/*
 * The map side of Depressions (ASLRB A6.3, B19 gullies, B20 streams), printed bridges over them (B6) and cliffs (B11), for
 * the full ASL LOS between heights (`HexGridMap.losAt`). The rules for units (movement, TEM, fire) are `asl/depressions.ts`,
 * `asl/bridges.ts` and `asl/cliffs.ts`; the Starter Kit has none of this terrain and never calls `losAt`.
 *
 * A Depression hex carries the feature `gully` or `stream` and its level (usually -1, B19.2, B20.2). A unit is IN it
 * (A.6) when it stands at the bottom: its height is the hex's level. A Location above that in such a hex (a bridge, B6.1;
 * Crest status, B20.9) is at ground level and sees as any ground level unit does.
 *
 * The tracers (pixel and hex-level) already treat a whole Depression hex as its level, so a Depression is no obstacle to a
 * LOS between units at or above ground level (A6.3) and the ground between a higher viewer and a unit IN one is a Crest
 * Line. What they cannot see is told here, after the trace (`depressionLos`):
 * - A6.3: "A unit must be at least one level higher for every hex of range to units IN a Depression to have a LOS to them
 *   [EXC: Units with a clear LOS between them through other continuous Depression hexsides (exclusive of vertices) need not
 *   count those intervening Depression hexes]": the range counted is that from the viewer to the hex in which the thread,
 *   followed from the unit IN the Depression, leaves the Depression depiction (A6.3 EX: 5GG7 sees INTO EE8 along FF7, 5FF6
 *   does not).
 * - B19.2, B20.2: "A unit IN a gully cannot see any other Depression hex unless it is adjacent and connected by a
 *   Depression hexside, or the LOS can be drawn to another gully hex without leaving the ... gully depiction": between two
 *   units IN Depressions the thread must stay in the depiction from end to end (an adjacent pair is connected only through a
 *   Depression hexside, A6.3 EX 12BB4/AA5).
 * - B19.21, B13.2: woods (brush) in a Depression hex are "still a one level obstacle" ("a 0 level LOS Hindrance") "and the
 *   same is true at level -1": a LOS between units IN the Depression through such a hex is blocked (hindered). (The
 *   tracers raise the hex's terrain to its rim for LOS at and above ground level.)
 * - B6.2: "a non-pontoon bridge does Hinder any LOS drawn through it between units which are at the same level as the Bridge
 *   or units only one of which is below the level of the Bridge (unless that LOS is traced only through the road depiction of
 *   the Bridge)", and "An unobstructed LOS exists beneath" it.
 * - B11.21: "Unlike normal Crest Lines (10.23), the Blind Hexes caused by a cliff hexside to a non-adjacent viewer can never be
 *   reduced below one regardless of elevation advantage": the hex at the foot of a cliff hexside the thread crosses, below its
 *   top, is a Blind Hex to a viewer in neither of its two hexes.
 */

/** Whether a map hex is a Depression hex (B19.1 gully, B20.1 stream). */
export const isDepressionHex = (h: MapHex | undefined): boolean => !!h && (h.features.includes('gully') || h.features.includes('stream'));

/** Whether a map hex holds a printed bridge (B6.1: "All bridges depicted on the map (such as 5Z9 and 13K6)"). */
export const isPrintedBridgeHex = (h: MapHex | undefined): boolean => !!h && h.features.some((f) => f.startsWith('bridge:'));

/** A LOS end IN its Depression hex (A.6): at the bottom, not at ground level above it. */
export const isInDepression = (h: MapHex | undefined, e: LosEnd): boolean => isDepressionHex(h) && e.height <= (h!.elevation ?? 0);

/**
 * The level of a hex's own terrain (woods, brush, a building) for LOS: its centre dot's level, or the rim of a Depression
 * (B13.2: "a woods hex in a Depression hex is still a level 1 LOS obstacle because the woods occurs on the higher fringes of
 * the Depression hex as well as IN it"; B19.21).
 */
export const terrainBase = (h: MapHex): number => (h.elevation ?? 0) + (isDepressionHex(h) ? 1 : 0);

/**
 * The thread followed from a unit IN a Depression toward the other end (`depressionTrace`): the hexes it passes through
 * while it stays in the Depression depiction (its own hex first), whether it reaches the other end's hex that way, and the
 * printed bridge hexes whose bridge depiction (not only its road) it crosses anywhere along its length.
 */
export interface DepressionTrace {
  /** The hexes passed through in the Depression depiction, the start hex first; the last is where the thread leaves it. */
  chain: HexId[];
  /** The thread reached the other end's hex without leaving the depiction. */
  reached: boolean;
  /** Intervening printed bridge hexes whose bridge depiction the thread crosses (B6.2). */
  bridges: HexId[];
}

export interface DepressionMap {
  hex(id: HexId): MapHex | undefined;
  distance(a: HexId, b: HexId): number;
  losEffect(h: MapHex): 'none' | 'hindrance' | 'obstacle';
  /** The thread from `from` (the end IN a Depression, or either end for bridges) to `to`. */
  depressionTrace(from: LosEnd, to: LosEnd): DepressionTrace;
  /** The cliff hexsides (B11.1), `a` the higher hex. */
  cliffSides(): readonly { a: HexId; b: HexId; k: number }[];
  /** Whether the thread from `hi` to `lo` crosses the hexside (`hexsideCrossing`). */
  crosses(hi: LosEnd, lo: LosEnd, side: HexsideObstacle): boolean;
}

const blocked = (res: LosResult, hex: HexId, terrain: string, blind = false): LosResult => ({ clear: false, crossed: res.crossed, obstacle: { hex, terrain, ...(blind ? { blind: true } : {}) }, ...(blind ? { crest: true } : {}) });

/** The A6.3, B19.2, B19.21, B20.2, B6.2 and B11.21 rules on a LOS the tracer found clear (`hi` the higher end). */
export function depressionLos(map: DepressionMap, hi: LosEnd, lo: LosEnd, res: LosResult): LosResult {
  if (!res.clear || hi.hex === lo.hex) return res;
  const hh = map.hex(hi.hex);
  const lh = map.hex(lo.hex);
  if (!hh || !lh) return res;
  const hiIn = isInDepression(hh, hi);
  const loIn = isInDepression(lh, lo);
  let out = res;
  if (hiIn || loIn) {
    // Followed from the end IN the Depression (the lower one when both are).
    const [inEnd, other] = loIn ? [lo, hi] : [hi, lo];
    const t = map.depressionTrace(inEnd, other);
    const leftIn = t.chain[t.chain.length - 1] ?? inEnd.hex;
    if (hiIn && loIn) {
      // B19.2, B20.2: two units IN Depressions see each other only along the depiction.
      if (!t.reached) return blocked(res, leftIn, 'depression');
    } else {
      // A6.3: a level of elevation advantage for every hex of range not run along the Depression.
      const counted = t.reached ? 0 : map.distance(other.hex, leftIn);
      if (other.height - inEnd.height < counted) return blocked(res, leftIn, 'depression');
    }
    // B19.21: woods/brush of an intervening Depression hex the thread runs along, at the bottom of the Depression.
    const crossed = [...out.crossed];
    for (const id of t.chain) {
      if (id === hi.hex || id === lo.hex) continue;
      const h = map.hex(id)!;
      const e = map.losEffect(h);
      if (e === 'obstacle') return blocked(res, id, h.terrain);
      if (e === 'hindrance' && !crossed.some((c) => c.hex === id)) crossed.push({ hex: id, terrain: h.terrain });
    }
    if (crossed.length !== out.crossed.length) out = { ...out, crossed };
  }
  // B6.2: a bridge hinders a LOS through it between units at its level, or one of which is below it.
  const bridges = map.depressionTrace(lo, hi).bridges;
  if (bridges.length) {
    const crossed = [...out.crossed];
    for (const id of bridges) {
      if (id === hi.hex || id === lo.hex || crossed.some((c) => c.hex === id)) continue;
      const level = terrainBase(map.hex(id)!);
      const hinders = (hi.height === level && lo.height === level) || ((hi.height < level) !== (lo.height < level));
      if (hinders) crossed.push({ hex: id, terrain: 'bridge' });
    }
    if (crossed.length !== out.crossed.length) out = { ...out, crossed };
  }
  // B11.21: the hex at the foot of a cliff hexside the thread crosses is a Blind Hex to a viewer in neither hex of it.
  for (const c of map.cliffSides()) {
    if (c.b !== lo.hex || hi.hex === c.a || hi.hex === c.b) continue;
    const top = map.hex(c.a)?.elevation ?? 0;
    if (lo.height >= top || hi.height < top) continue;
    if (map.crosses(hi, lo, { id: `cliff:${c.a}|${c.b}`, kind: 'wall', a: c.a, b: c.b, k: c.k, level: top, hillside: true, tem: 0, extension: [] })) return blocked(out, c.a, 'cliff', true);
  }
  return out;
}
