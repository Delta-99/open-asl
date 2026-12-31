/** A round handle on the map that a hint card must not cover. */
export interface TipDot {
  x: number;
  y: number;
  r: number;
}

export interface TipBox {
  /** The card's edge nearest its handle, and whether the card runs to the left of that edge. */
  edge: number;
  left: boolean;
  /** A vertical fallback when no horizontal placement fits. Otherwise keep the original top. */
  top?: number;
  /** No clear rectangle fits; the caller may reflow the text and try again. */
  crowded?: boolean;
}

/**
 * Where a handle's hint card goes so that it covers no handle, its own included: the card is pushed away from its
 * handle, past every dot it would lie on, on the side asked for. If that runs it off the pane (`min`..`max`), the other
 * side is tried. If neither fits, search bounded positions above/below the dots as well.
 */
export function clearTip(want: TipBox, other: number, width: number, top: number, bottom: number, dots: TipDot[], gap: number, min = -Infinity, max = Infinity, minY = -Infinity, maxY = Infinity): TipBox {
  const push = (edge: number, left: boolean): number => {
    for (let n = 0; n <= dots.length; n++) {
      const x0 = left ? edge - width : edge;
      const x1 = left ? edge : edge + width;
      const hit = dots.filter((d) => d.y + d.r > top && d.y - d.r < bottom && d.x + d.r > x0 && d.x - d.r < x1);
      if (!hit.length) break;
      edge = left ? Math.min(...hit.map((d) => d.x - d.r)) - gap : Math.max(...hit.map((d) => d.x + d.r)) + gap;
    }
    return edge;
  };
  const fits = (edge: number, left: boolean) => top >= minY && bottom <= maxY && (left ? edge - width >= min : edge + width <= max);
  const a = push(want.edge, want.left);
  if (fits(a, want.left)) return { edge: a, left: want.left };
  const b = push(other, !want.left);
  if (fits(b, !want.left)) return { edge: b, left: !want.left };

  const height = bottom - top;
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, Math.max(lo, hi)));
  const x = clamp(want.left ? want.edge - width : want.edge, min, max - width);
  const y = clamp(top, minY, maxY - height);
  // Every obstacle edge is a possible place to tuck the card. Include the pane's edges, so
  // a crowded group near its centre can use the free space above or below instead of clipping.
  const xs = [...new Set([x, min, max - width, ...dots.flatMap((d) => [d.x - d.r - gap - width, d.x + d.r + gap])])]
    .filter((v) => Number.isFinite(v) && v >= min && v + width <= max);
  const ys = [...new Set([y, minY, maxY - height, ...dots.flatMap((d) => [d.y - d.r - gap - height, d.y + d.r + gap])])]
    .filter((v) => Number.isFinite(v) && v >= minY && v + height <= maxY);
  let best: { x: number; y: number; distance: number } | undefined;
  for (const px of xs) for (const py of ys) {
    if (dots.some((d) => d.x + d.r + gap > px && d.x - d.r - gap < px + width && d.y + d.r + gap > py && d.y - d.r - gap < py + height)) continue;
    const distance = (px - x) ** 2 + (py - y) ** 2;
    if (!best || distance < best.distance) best = { x: px, y: py, distance };
  }
  // If the pane has no unobstructed rectangle large enough, keep the text in view. Hiding
  // part of the explanation off-screen does not make an impossible layout usable.
  const placed = best ?? { x, y };
  return { edge: want.left ? placed.x + width : placed.x, left: want.left, top: placed.y, ...(!best ? { crowded: true } : {}) };
}

/** A rectangle on the map (view space): a handle, its tag, or a badge. */
export interface PlaceBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/**
 * Where a hex badge's pill (its centre `x`, `w` × `h`) stands so that it covers none of `boxes` (the handles drawn about
 * the hex and their tags): the first of `spots` (centre ys, in the order wanted) clear of them all; if none is, the
 * first one pushed on, away from the hex centre `cy`, past every box it would lie on.
 */
export function badgeSpot(x: number, w: number, h: number, spots: number[], cy: number, boxes: PlaceBox[], gap: number): number {
  const hits = (y: number) => boxes.filter((b) => b.x1 > x - w / 2 && b.x0 < x + w / 2 && b.y1 > y - h / 2 && b.y0 < y + h / 2);
  const clear = spots.find((y) => !hits(y).length);
  if (clear !== undefined) return clear;
  let y = spots[0]!;
  for (let n = 0; n <= boxes.length; n++) {
    const hit = hits(y);
    if (!hit.length) break;
    y = y <= cy ? Math.min(...hit.map((b) => b.y0)) - gap - h / 2 : Math.max(...hit.map((b) => b.y1)) + gap + h / 2;
  }
  return y;
}

/**
 * The centre of a span `w` wide about `x`, moved just enough to lie within [`lo`, `hi`]; one wider than that range is
 * centred in it. A hex badge's pill near the edge of the pane keeps all its words in view.
 */
export function clampSpan(x: number, w: number, lo: number, hi: number): number {
  if (hi - lo <= w) return (lo + hi) / 2;
  return Math.min(Math.max(x, lo + w / 2), hi - w / 2);
}
