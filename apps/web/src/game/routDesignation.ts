import type { HexId, PieceId, QueryEnv } from '@asl/engine';
import { hexNamer, hexOfLoc, levelOfLoc, refusedDestinations, routDesignations, routPreview } from '@asl/rules';

/*
 * Full ASL: a routing unit designates its destination at the start of its rout, and again after a re-figure (ASLRB
 * A10.51). The board lights each legal destination faintly with its MF (a building level by a handle on its hex), the
 * pointer over one previews the way there and where Interdiction could fall, and a click designates it; the unit's
 * wheel lists the same choices with the shelters it may not choose, greyed with the engine's reason. In the Starter Kit
 * there is nothing to designate (SK1 3.6) and all of these are empty.
 */

/** The legal destinations in one hex: its ground (or other ground-level Location) and its building levels. */
export interface DestinationMark {
  hex: HexId;
  ground: { to: string; mf: number } | null;
  levels: { to: string; mf: number; level: number }[];
  /** The badge on the hex. */
  text: string;
}

/** The legal destinations of `unit` now, by hex (empty when it has nothing to designate). */
export function destinationMarks(env: QueryEnv, unit: PieceId): Map<HexId, DestinationMark> {
  const marks = new Map<HexId, DestinationMark>();
  for (const d of routDesignations(env, unit)) {
    const hex = hexOfLoc(d.to);
    const m = marks.get(hex) ?? { hex, ground: null, levels: [], text: '' };
    const level = levelOfLoc(d.to);
    if (level > 0) m.levels.push({ to: d.to, mf: d.mf, level });
    else m.ground = { to: d.to, mf: d.mf };
    marks.set(hex, m);
  }
  for (const m of marks.values()) {
    const parts = [...(m.ground ? [`${m.ground.mf} MF`] : []), ...m.levels.map((l) => `level ${l.level} · ${l.mf} MF`)];
    m.text = `rout end · ${parts.join(' / ')}`;
  }
  return marks;
}

/** What a click on `hex` designates: its ground destination, else its lowest level (the handle picks a level). */
export function clickDestination(marks: Map<HexId, DestinationMark>, hex: HexId): string | null {
  const m = marks.get(hex);
  return m ? (m.ground?.to ?? m.levels[0]?.to ?? null) : null;
}

/** A wheel entry for a destination: legal ("Rout toward ...") or greyed with why. */
export interface DestinationEntry {
  to: string;
  label: string;
  disabled: boolean;
  hint: string;
}

/** The unit's wheel entries: each legal destination with its MF, then up to `limit` shelters it may not choose, with why. */
export function destinationEntries(env: QueryEnv, unit: PieceId, limit = 4): DestinationEntry[] {
  const name = hexNamer(env);
  const legal = routDesignations(env, unit).map((d) => ({
    to: d.to,
    label: `Rout toward ${name(d.to)} · ${d.mf} MF (A10.51)`,
    disabled: false,
    hint: `Designate ${name(d.to)} as its destination: it must attempt to reach it this Rout Phase (ASLRB A10.51)`,
  }));
  if (!legal.length) return [];
  const refused = refusedDestinations(env, unit, limit).map((r) => ({ to: r.to, label: `Rout toward ${name(r.to)} (A10.51)`, disabled: true, hint: r.why }));
  return [...legal, ...refused];
}

/** The pointer over a legal destination: the way there (as hex-to-hex arrows), its MF, and where Interdiction could fall. */
export function destinationPreview(env: QueryEnv, unit: PieceId, to: string): { arrows: { from: HexId; to: HexId }[]; interdiction: HexId[]; text: string } | null {
  const p = routPreview(env, unit, to);
  if (!p) return null;
  const name = hexNamer(env);
  const arrows: { from: HexId; to: HexId }[] = [];
  for (let i = 1; i < p.path.length; i++) {
    const a = hexOfLoc(p.path[i - 1]!);
    const b = hexOfLoc(p.path[i]!);
    if (a !== b) arrows.push({ from: a, to: b });
  }
  const interdiction = [...new Set(p.interdiction.map((l) => hexOfLoc(l)))];
  const via = p.path.slice(1, -1).map(name);
  const text = `Rout toward ${name(to)}: ${p.mf} MF${via.length ? ` via ${via.join(', ')}` : ''}${interdiction.length ? `; Interdiction could fall in ${interdiction.map(name).join(', ')}` : '; no Interdiction on the way'}. Click to designate it (ASLRB A10.51).`;
  return { arrows, interdiction, text };
}
