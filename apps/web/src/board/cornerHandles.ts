import type { HexControl } from './BoardView';

/** How far in from a shared corner each of its handles is drawn (`HexControl.inset`). */
export const SHARED_CORNER_INSET = 0.3;

/**
 * Corner handles of different hexes can stand on one map point: a Bypass handle of each of two hexes that meet at a
 * vertex (ASLRB D2.3, A4.3: each hex's obstacle is bypassed along its own hexside). Drawn on the point they would cover
 * each other, and one could never be picked. Every handle sharing its point with another is drawn a little way in
 * toward its own hex's centre instead.
 */
export function insetSharedCorners(controls: HexControl[], pointOf: (hex: HexControl['hex'], corner: number) => { x: number; y: number }): HexControl[] {
  const key = (c: HexControl) => {
    const p = pointOf(c.hex, c.corner!);
    return `${Math.round(p.x)},${Math.round(p.y)}`;
  };
  const count = new Map<string, Set<string>>();
  for (const c of controls) {
    if (c.corner === undefined) continue;
    const k = key(c);
    count.set(k, (count.get(k) ?? new Set()).add(c.hex));
  }
  return controls.map((c) => (c.corner !== undefined && (count.get(key(c))?.size ?? 0) > 1 ? { ...c, inset: SHARED_CORNER_INSET } : c));
}

/**
 * Where a corner handle's `tag` goes, as an offset from the handle's centre in view pixels. `off` is the corner's offset
 * from its hex's centre, `r` the dot's radius, `w` the tag's width and `k` one screen pixel. A handle on its corner has its
 * tag out beyond the corner. A handle drawn in from a shared corner (`inset`) has it further in toward its own hex instead:
 * out beyond the corner it would lie over the other hex's handle on that corner.
 */
export function cornerTagOffset(c: Pick<HexControl, 'inset'>, off: { x: number; y: number }, r: number, w: number, k: number): { x: number; y: number } {
  const len = Math.hypot(off.x, off.y) || 1;
  const dir = c.inset ? -1 : 1;
  return { x: (dir * off.x * (r + 6 * k + w / 2)) / len, y: (dir * off.y * (r + 10 * k)) / len };
}
