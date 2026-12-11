import type { HexId, Piece, QueryEnv, SideId } from '@asl/engine';
import {
  CLEARANCE_RULE,
  clearanceCandidates,
  clearanceSideFor,
  clearanceTargets,
  clearanceUnitIllegal,
  clearers,
  defaultTbHexsides,
  defOf,
  fireAt,
  hexNamer,
  hexOfLoc,
  isWeaponDef,
  partialTbsAt,
  roadblockObstacles,
  type ClearanceKind,
  type LocId,
  type MoveState,
} from '@asl/rules';
import { locWords } from './demolition';

/*
 * The Location tasks of the MPh and DFPh on a hex's wheel (full ASL): fighting a Flame (ASLRB B24.72) and the Clearance
 * Tasks for Wire, roadblocks, rubble, minefields and a Set DC (B24.71, B24.73–B24.76). Each Location of the hex gets each of
 * them on its own conditions: a Clearance needs no Flame there, and a Flame no Clearance target. Pure functions of the
 * engine's view, so the app and its tests read the same answers.
 */

/** "Fight the fire…": the units joining the one Clearance DR, or the reason it may not be fought. */
export interface FlameTask {
  task: 'flame';
  label: string;
  loc: LocId;
  picks: string[];
  why: string | null;
  hint: string;
}

/** A Clearance Task: its counter, the units ticked (a hero as `hero:<id>`), the Trail Break hexsides, or the reason. */
export interface ClearanceTask {
  task: 'clearance';
  kind: ClearanceKind;
  counter: string;
  label: string;
  loc: LocId;
  picks: string[];
  hexsides?: [number, number];
  why: string | null;
  hint: string;
}

export type LocationTask = FlameTask | ClearanceTask;

interface TaskOpts {
  phase: string;
  /** The stack moving now, if any. */
  ms: MoveState | null | undefined;
  /** " (level 1)" after the label for an upper level Location, else "". */
  where: string;
  /** The engine's verdict on a Clearance declaration, made readable (null: allowed). */
  check: (action: Record<string, unknown>) => string | null;
}

/** Every task of `owner` in `loc` in the MPh or DFPh: the Flame there, then each Clearance target there. */
export function locationTasks(env: QueryEnv, loc: LocId, owner: SideId, o: TaskOpts): LocationTask[] {
  if (o.phase !== 'MPh' && o.phase !== 'DFPh') return [];
  const flame = flameTask(env, loc, owner, o);
  return [...(flame ? [flame] : []), ...clearanceTasks(env, loc, owner, o)];
}

/** "Fight the fire…" in `loc` (B24.72), or null without a Flame there. */
function flameTask(env: QueryEnv, loc: LocId, owner: SideId, o: TaskOpts): FlameTask | null {
  const f = fireAt(env, loc);
  if (!f) return null;
  const units = clearers(env, loc, owner);
  const why = f.blaze
    ? 'A Blaze cannot be extinguished (ASLRB B25.7)'
    : o.phase === 'MPh' && o.ms
      ? 'A Flame is fought before any stack moves (ASLRB B24.72)'
      : !units.some((p) => !isWeaponDef(defOf(env, p)) && defOf(env, p).kind !== 'leader')
        ? 'Needs an unpinned Good Order MMC here that has not moved or fired this Player Turn (ASLRB B24.72)'
        : null;
  return {
    task: 'flame',
    label: `Fight the fire…${o.where}`,
    loc,
    picks: units.map((p) => p.id),
    why,
    hint: why ?? 'One Clearance DR for every unit joining: ≤ 2 puts the Flame out, 3–6 Hampers it this Player Turn; the units are TI (ASLRB B24.72)',
  };
}

/** The Clearance Tasks of `owner` in `loc` (B24.7): Wire, a roadblock, rubble, a minefield, a Set DC. */
function clearanceTasks(env: QueryEnv, loc: LocId, owner: SideId, o: TaskOpts): ClearanceTask[] {
  const { phase, ms } = o;
  const hexLabel = hexNamer(env);
  const hex: HexId = hexOfLoc(loc);
  const mine = Object.values(env.state.pieces).filter((p: Piece) => p.side === owner && p.loc.kind === 'hex' && p.loc.hex === hex && !isWeaponDef(defOf(env, p)));
  const out: ClearanceTask[] = [];
  for (const t of clearanceTargets(env, loc, owner)) {
    const { mmcs, leaders, heroes } = clearanceCandidates(env, t.kind, loc, owner);
    const first = mine.map((p) => clearanceUnitIllegal(env, p, t.kind, loc)).find((x) => x);
    const moving = t.kind === 'rubble' && ms ? ms.units : null;
    // A hero takes part as `hero:<id>` (-1, ASLRB A15.24, B24.7): a heroic leader directs or takes part, never both.
    const lead = leaders.find((l) => !heroes.includes(l));
    const picks = moving ?? [...mmcs.map((p) => p.id), ...(lead ? [lead.id] : []), ...heroes.map((p) => `hero:${p.id}`)];
    // A minefield's units that entered by a partial TB name its hexside as one of the two (ASLRB B24.74).
    const partialSide = t.kind === 'mines' ? partialTbsAt(env, hex).find((x) => x.units?.some((u) => picks.includes(u)))?.side : undefined;
    const hexsides = t.kind === 'rubble' || t.kind === 'mines' ? defaultTbHexsides(env, hex, partialSide) : undefined;
    const director = leaders.find((l) => picks.includes(l.id));
    const probe = {
      type: 'clearance.declare',
      kind: t.kind,
      counter: t.counter.id,
      loc,
      units: [...picks.filter((id) => mmcs.some((p) => p.id === id)), ...heroes.filter((p) => picks.includes(`hero:${p.id}`)).map((p) => p.id)],
      ...(director ? { director: director.id } : {}),
      ...(hexsides ? { hexsides } : {}),
    };
    const why =
      clearanceSideFor(env, t.kind) !== owner
        ? t.kind === 'rubble' || t.kind === 'mines'
          ? t.kind === 'mines'
            ? phase === 'MPh' && ms
              ? 'Minefield Clearance is declared before any stack moves (or by entering it with all MF: click the hex while moving) (ASLRB B24.74)'
              : 'Minefields are cleared in your own MPh (ASLRB B24.74)'
            : 'Rubble is cleared in your own MPh (ASLRB B24.71)'
          : phase === 'MPh' && ms
            ? 'Clearance is declared before any stack moves (ASLRB B24.73, B24.76)'
            : 'Not your Clearance phase'
        : !mmcs.length
          ? (first ?? 'Needs an unpinned Good Order MMC here that has not moved or fired this Player Turn (ASLRB B24.7)')
          : o.check(probe);
    const label =
      t.kind === 'wire'
        ? 'Clear the Wire…'
        : t.kind === 'rubble'
          ? 'Clear the rubble (Trail Break)…'
          : t.kind === 'mines'
            ? 'Clear the minefield (Trail Break)…'
            : t.kind === 'setDc'
              ? `Clear the Set DC${o.where}…`
              : `Remove the roadblock (${roadblockObstacles(env)
                  .filter((x) => x.id === t.counter.id)
                  .map((x) => `${hexLabel(x.a)}–${hexLabel(x.b)}`)
                  .join('')})…`;
    const hint =
      why ??
      (t.kind === 'setDc'
        ? `Set DC Clearance in ${locWords(env, loc)}: unpinned Good Order Infantry here that has not moved or fired this Player Turn; Final DR ≤ 2 at the end of the CCPh removes it (-1 per hero taking part); every unit ticked is TI for the Player Turn (A4.8); either side may clear a Set DC it knows of (ASLRB B24.75, A23.72)`
        : t.kind === 'mines'
          ? 'No MF, so no First Fire; TI; Final DR ≤ 2 at the end of the CCPh places a Trail Break across two hexsides you choose; an Original 12 (11–12 Inexperienced) Casualty Reduces the clearers (ASLRB B24.74)'
          : t.kind === 'rubble'
            ? 'Spends all MF in the hex as Hazardous Movement (-2 to attacks on them, no FFMO/FFNAM); Final DR ≤ 2 at the end of the CCPh places a Trail Break across two hexsides you choose (ASLRB B24.71)'
            : `Final DR ≤ 2 at the end of the CCPh; every unit ticked is TI for the Player Turn (A4.8)${t.kind === 'roadblock' ? '; Hazardous Movement: -2 to attacks on them, no FFMO/FFNAM (A4.62)' : ''} (ASLRB ${CLEARANCE_RULE[t.kind]})`);
    out.push({ task: 'clearance', kind: t.kind, counter: t.counter.id, label, loc, picks, ...(hexsides ? { hexsides } : {}), why, hint });
  }
  return out;
}
