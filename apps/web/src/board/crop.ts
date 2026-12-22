import { GEO, columnIndex } from '@asl/rules';

/** A board as placed on the map, with the part of it the scenario plays on. */
export interface CropPlacement {
  board: string;
  x: number;
  y: number;
  /** Playable hexrows; the board art outside them is cropped. */
  columns?: [string, string];
  /** Playable hex numbers ("numbered ≤ 6"); the board art outside them is cropped. */
  rows?: [number, number];
  /** The board turned 180° in place (its art drawn upside down). */
  rotation?: 0 | 180;
  /** The board's art layers as asset paths, bottom first (`boardArtLayers`); without it, the board's base art. */
  art?: string[];
}

/** A pixel rectangle in board coordinates. */
export interface Rect {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/**
 * Pixel rectangle of a placement's playable hexes on the board art as printed: the cut hexrows' and
 * hex numbers' art is left out, a little of the neighbouring hexes kept so the edge hexes are whole.
 */
export function printedRect(p: CropPlacement): Rect {
  const { width: W, height: H, hexWidth, hexHeight } = GEO.px;
  let x0: number = 0;
  let x1: number = W;
  if (p.columns) {
    const rx = hexWidth * (2 / 3);
    const [a, b] = p.columns.map(columnIndex) as [number, number];
    x0 = Math.max(0, hexWidth * a - rx);
    x1 = Math.min(W, hexWidth * b + rx);
  }
  // Row n's centre is n hex heights down in an odd hexrow, half a hex higher in an even one.
  const y0 = p.rows ? Math.max(0, hexHeight * (p.rows[0] - 1)) : 0;
  const y1: number = p.rows ? Math.min(H, hexHeight * p.rows[1] + hexHeight / 2) : H;
  return { x0, x1, y0, y1 };
}

/** The same rectangle as placed on its board: a turned board's is mirrored both ways. */
export function playableRect(p: CropPlacement): Rect {
  const r = printedRect(p);
  if (p.rotation !== 180) return r;
  const { width: W, height: H } = GEO.px;
  return { x0: W - r.x1, x1: W - r.x0, y0: H - r.y1, y1: H - r.y0 };
}

/** Map pixel bounds of all placements' playable parts. */
export function playableBounds(placements: CropPlacement[]): Rect {
  const { width: W, height: H } = GEO.px;
  const rects = placements.map((p) => ({ p, r: playableRect(p) }));
  return {
    x0: Math.min(...rects.map(({ p, r }) => p.x * W + r.x0)),
    x1: Math.max(...rects.map(({ p, r }) => p.x * W + r.x1)),
    y0: Math.min(...rects.map(({ p, r }) => p.y * H + r.y0)),
    y1: Math.max(...rects.map(({ p, r }) => p.y * H + r.y1)),
  };
}

/**
 * Draw a placement's playable art onto a 2D canvas in map pixels (`img` at any multiple of the
 * VASL geometry). A turned board is drawn upside down with its crop's far corner pinned where
 * the turned board's near corner lands.
 */
export function drawPlacementArt(ctx: CanvasRenderingContext2D, img: HTMLImageElement, p: CropPlacement) {
  const { width: W, height: H } = GEO.px;
  const src = printedRect(p);
  const at = playableRect(p);
  const w = src.x1 - src.x0;
  const h = src.y1 - src.y0;
  const sx = img.naturalWidth / W;
  const sy = img.naturalHeight / H;
  ctx.save();
  if (p.rotation === 180) {
    ctx.translate(p.x * W + at.x0 + w, p.y * H + at.y0 + h);
    ctx.rotate(Math.PI);
    ctx.drawImage(img, src.x0 * sx, src.y0 * sy, w * sx, h * sy, 0, 0, w, h);
  } else {
    ctx.drawImage(img, src.x0 * sx, src.y0 * sy, w * sx, h * sy, p.x * W + src.x0, p.y * H + src.y0, w, h);
  }
  ctx.restore();
}

/**
 * A polygon (flat x, y list) clipped to a rectangle (Sutherland–Hodgman): a half hex at the map's edge is drawn as the half
 * on the board, not as a whole hexagon past the art. Empty when nothing of it is inside.
 */
export function clipPolygonToRect(poly: number[], r: Rect): number[] {
  let pts: [number, number][] = [];
  for (let i = 0; i + 1 < poly.length; i += 2) pts.push([poly[i]!, poly[i + 1]!]);
  const edges: [(p: [number, number]) => boolean, (a: [number, number], b: [number, number]) => [number, number]][] = [
    [(p) => p[0] >= r.x0, (a, b) => [r.x0, a[1] + ((b[1] - a[1]) * (r.x0 - a[0])) / (b[0] - a[0])]],
    [(p) => p[0] <= r.x1, (a, b) => [r.x1, a[1] + ((b[1] - a[1]) * (r.x1 - a[0])) / (b[0] - a[0])]],
    [(p) => p[1] >= r.y0, (a, b) => [a[0] + ((b[0] - a[0]) * (r.y0 - a[1])) / (b[1] - a[1]), r.y0]],
    [(p) => p[1] <= r.y1, (a, b) => [a[0] + ((b[0] - a[0]) * (r.y1 - a[1])) / (b[1] - a[1]), r.y1]],
  ];
  for (const [inside, cross] of edges) {
    const out: [number, number][] = [];
    for (let i = 0; i < pts.length; i++) {
      const cur = pts[i]!;
      const prev = pts[(i + pts.length - 1) % pts.length]!;
      if (inside(cur)) {
        if (!inside(prev)) out.push(cross(prev, cur));
        out.push(cur);
      } else if (inside(prev)) out.push(cross(prev, cur));
    }
    pts = out;
    if (!pts.length) return [];
  }
  return pts.flat();
}

/**
 * The map's playable area in view coordinates when it is one rectangle (boards butted edge to edge), else null: what an
 * edge hex's highlight is clipped to. `toView` maps map pixels to the view (the board's rotation).
 */
export function mapClipRect(placements: CropPlacement[], toView: (x: number, y: number) => { x: number; y: number }): Rect | null {
  const { width: W, height: H } = GEO.px;
  const rects = placements.map((p) => {
    const r = playableRect(p);
    const a = toView(p.x * W + r.x0, p.y * H + r.y0);
    const b = toView(p.x * W + r.x1, p.y * H + r.y1);
    return { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y) };
  });
  if (!rects.length) return null;
  const box = { x0: Math.min(...rects.map((r) => r.x0)), x1: Math.max(...rects.map((r) => r.x1)), y0: Math.min(...rects.map((r) => r.y0)), y1: Math.max(...rects.map((r) => r.y1)) };
  const area = (r: Rect) => (r.x1 - r.x0) * (r.y1 - r.y0);
  return Math.abs(rects.reduce((a, r) => a + area(r), 0) - area(box)) <= area(box) * 0.01 ? box : null;
}

/**
 * How far along the segment from `a` to `b` (0..1) it stays inside the rectangle, starting from `a` (Liang–Barsky): a line
 * drawn out from a hex on the map stops at the map's edge. 0 when `a` itself is outside.
 */
export function segmentInRect(a: { x: number; y: number }, b: { x: number; y: number }, r: Rect): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t1 = 1;
  for (const [p, q] of [[-dx, a.x - r.x0], [dx, r.x1 - a.x], [-dy, a.y - r.y0], [dy, r.y1 - a.y]] as [number, number][]) {
    if (q < 0) return 0;
    if (p > 0) t1 = Math.min(t1, q / p);
  }
  return Math.max(0, t1);
}
