import type { HexId, QueryEnv } from '@asl/engine';
import { drifts, sideToward, statics } from '@asl/rules';

/**
 * The Drift overlays drawn on the map (ASLRB E3.751: "A Drift affects only one hexside of its hex"): VASL's six Drift
 * overlays, one per hexside facing, numbered 1 for the north hexside and on clockwise. A Drift's hexside `k` counts from the
 * south-east one (`common/hexCorners.ts`: 0 south-east, 1 south, ..., 4 north, 5 north-east), so the art is `k - 4` on.
 */
export interface DriftArt {
  /** The Drift counter's hex, where the overlay is centred. */
  hex: HexId;
  /** The hexside of `hex` it lies on (`common/hexCorners.ts` numbering). */
  k: number;
  marker: string;
}

export const driftMarker = (k: number) => `DriftO${(((k - 4) % 6) + 6) % 6 + 1}`;

export function driftArt(env: QueryEnv): DriftArt[] {
  const map = statics(env).map;
  const out: DriftArt[] = [];
  for (const [a, b] of drifts(env)) {
    const k = sideToward(map, a, b);
    if (k === null) continue;
    out.push({ hex: a, k, marker: driftMarker(k) });
  }
  return out;
}
