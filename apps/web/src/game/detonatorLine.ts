import type { HexId, QueryEnv, SideId } from '@asl/engine';
import { hexOfLoc, setDcDetonator, setDcRecords, statics } from '@asl/rules';

/*
 * The line from a Set DC to its detonator (full ASL, ASLRB A23.7). Its owner sees it whenever the DC's hex is selected or
 * hovered, whoever is to act: the detonation is often made in the other side's Movement Phase (Defensive First Fire), and a
 * glance at the range should not wait for a decision of one's own. The other side's view has no detonator in its record, so
 * it gets no line.
 */

export interface DetonatorLine {
  /** The Set DC's hex. */
  from: HexId;
  /** The detonator's hex. */
  to: HexId;
  /** The range between them, in hexes. */
  range: number;
}

/** Whether `viewer` has a Set DC in `hex`. */
export function ownSetDcAt(env: QueryEnv, viewer: SideId | null | undefined, hex: HexId): boolean {
  return !!viewer && setDcRecords(env).some((r) => r.side === viewer && hexOfLoc(r.loc) === hex);
}

/** The lines to draw for `viewer`'s Set DCs in any of `hexes` (the selected and the hovered hex), each hex once. */
export function detonatorLines(env: QueryEnv, viewer: SideId | null | undefined, hexes: (HexId | null | undefined)[]): DetonatorLine[] {
  if (!viewer) return [];
  const want = new Set(hexes.filter((h): h is HexId => !!h));
  const lines: DetonatorLine[] = [];
  const seen = new Set<string>();
  for (const r of setDcRecords(env)) {
    const from = hexOfLoc(r.loc);
    if (r.side !== viewer || !want.has(from)) continue;
    const det = setDcDetonator(env, r);
    const p = det ? env.state.pieces[det] : undefined;
    const to = p?.loc.kind === 'hex' ? p.loc.hex : null;
    if (!to || to === from || seen.has(`${from}>${to}`)) continue;
    seen.add(`${from}>${to}`);
    lines.push({ from, to, range: statics(env).map.distance(to, from) });
  }
  return lines;
}
