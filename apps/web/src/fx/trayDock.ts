import type { HexId } from '@asl/engine';
import type { BoardFx } from './useGameFx';

/** Which side of the board pane the dice tray stands on. */
export type TrayDock = 'left' | 'right';

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** How far (px) a point must stay from the tray's edge to count as clear of it: a counter, a ring or a handle around it. */
export const TRAY_CLEARANCE = 40;

/**
 * The hexes a Sniper sequence (ASLRB A14.2-A14.4) plays on, which the held Sniper toast and its card must not cover: the Sniper
 * counters, the line's start and end, the target ring, the words on the board, and the choice handles and lit hexes put to
 * a player.
 */
export function sniperAvoidHexes(o: { sniperHexes: (HexId | null | undefined)[]; boardFx: BoardFx[]; controls?: { hex: HexId }[]; highlights?: Iterable<HexId> }): HexId[] {
  const out = new Set<HexId>();
  for (const h of o.sniperHexes) if (h) out.add(h);
  for (const f of o.boardFx.slice(-24)) {
    if (f.kind === 'sniperRing') out.add(f.hex);
    else if (f.kind === 'sniperLine') {
      out.add(f.from);
      const end = [...f.path].reverse().find((h): h is HexId => !!h);
      if (end) out.add(end);
    } else if (f.kind === 'text' && f.hex) out.add(f.hex);
  }
  for (const c of o.controls ?? []) out.add(c.hex);
  let n = 0;
  for (const h of o.highlights ?? []) {
    if (n++ >= 40) break;
    out.add(h);
  }
  return [...out];
}

/**
 * The words a Sniper sequence writes on the board (the counter's "NO TARGET → NEAREST", "TEM +1", a result): each
 * centred over its hex, `half` its half-width and `rise` its height above the hex centre, in map pixels (the board's
 * 24 px words, 32 px when big, at about 0.55 em a letter).
 */
export function sniperAvoidWords(boardFx: BoardFx[]): { hex: HexId; half: number; rise: number }[] {
  const out: { hex: HexId; half: number; rise: number }[] = [];
  for (const f of boardFx.slice(-24)) if (f.kind === 'text' && f.hex) out.push({ hex: f.hex, half: Math.ceil((f.text.length * (f.big ? 32 : 24) * 0.55) / 2), rise: f.big ? 40 : 32 });
  return out;
}

/**
 * The side the tray goes to so it covers none of `points` (page pixels): it stays where it is while that side is clear, else
 * moves to the side that covers fewer of them (left on a tie). `tray` is its rect where it stands now, `pane` the board pane's.
 */
export function chooseTrayDock(current: TrayDock, tray: Rect, pane: Rect, points: { x: number; y: number }[], margin = 14): TrayDock {
  const width = tray.right - tray.left;
  const at = (dock: TrayDock): Rect => (dock === 'left' ? { left: pane.left + margin, right: pane.left + margin + width, top: tray.top, bottom: tray.bottom } : { left: pane.right - margin - width, right: pane.right - margin, top: tray.top, bottom: tray.bottom });
  const covered = (r: Rect) => points.filter((p) => p.x > r.left - TRAY_CLEARANCE && p.x < r.right + TRAY_CLEARANCE && p.y > r.top - TRAY_CLEARANCE && p.y < r.bottom + TRAY_CLEARANCE).length;
  const here = covered(at(current));
  if (here === 0) return current;
  const other: TrayDock = current === 'left' ? 'right' : 'left';
  const there = covered(at(other));
  return there < here ? other : current;
}
