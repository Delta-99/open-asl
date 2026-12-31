import type { Decision, HexId, PieceId, QueryEnv, SideId } from '@asl/engine';
import type { FireMode } from '@asl/rules';
import {
  AL_DECISION,
  alCandidates,
  alDirectionIllegal,
  alPending,
  alState,
  alWeapon,
  armorLeaderOf,
  defOf,
  hexOf,
  humanize,
  isInexperienced,
  pieceLabel,
  statics,
  type AlRecord,
} from '@asl/rules';
import { t } from '../i18n';
import type { ShotOption } from './ordnance';

/** A leadership DRM as printed on a counter: "-1", "+1". */
const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

/** An Armor Leader's counter name ("9-1 Armor Leader"), from his def: Morale, then leadership as printed (D3.4). */
export function armorLeaderName(env: QueryEnv, rec: AlRecord): string {
  const d = statics(env).counters[rec.def] as { morale?: number; leadership?: number } | undefined;
  const l = d?.leadership ?? 0;
  return t('game.armorLeader.name', { grade: `${d?.morale ?? '?'}${l <= 0 ? `-${-l}` : `+${l}`}` });
}

/**
 * Full ASL Armor Leader direction (ASLRB D3.44; optional, A10.72): each shot of a vehicle whose Armor Leader the viewer
 * knows of, listed again "with the Armor Leader (-n)". Only the MA (or its MG/FT MA, or an M3's SA by U.S. Vehicle Note 7 /
 * British Note 11) takes him; an Inexperienced Crew's +1 needs no entry (it always applies, D3.45). A shot that may not
 * take him is greyed with the engine's reason, read for the shot's fire `mode` (Note 7's "first to fire in a phase" is by
 * phase). Leader-directed shots (a Gun's SMC director) add none.
 */
export function armorLeaderShotOptions(
  env: QueryEnv,
  weapon: PieceId,
  options: ShotOption[],
  mode: FireMode,
): ShotOption[] {
  const firer = vehicleOfWeapon(env, weapon);
  const al = firer ? armorLeaderOf(env, firer) : null;
  if (!firer || !al || al.quasi || !alWeapon(env, weapon)) return options;
  const why = alDirectionIllegal(env, [weapon], mode);
  const out: ShotOption[] = [];
  for (const o of options) {
    out.push(o);
    if (o.director || o.spotter) continue;
    out.push({
      ...o,
      armorLeader: true,
      label: t('game.armorLeader.shot', { shot: o.label, drm: signed(al.drm) }),
      hint: !o.available
        ? o.hint
        : why
          ? humanize(env, why)
          : t('game.armorLeader.shotHint', { hint: o.hint, drm: signed(al.drm) }),
      available: o.available && !why,
    });
  }
  return out;
}

/** The vehicle firing `weapon`: the vehicle itself, or the vehicle holding it (its SA, MA MG or FT). */
function vehicleOfWeapon(env: QueryEnv, weapon: PieceId): PieceId | null {
  const w = env.state.pieces[weapon];
  if (!w) return null;
  if (defOf(env, w).kind === 'vehicle') return w.id;
  const by = w.loc.kind === 'held' ? env.state.pieces[w.loc.by] : undefined;
  return by && defOf(env, by).kind === 'vehicle' ? by.id : null;
}

/**
 * The stack card's note for a vehicle's Armor Leader (as its owner, or anyone once he is revealed, knows him) or
 * Inexperienced Crew (public: D3.45 "is not shown in counter form", but the SSR names it).
 */
export function armorLeaderNote(env: QueryEnv, vehicleId: PieceId): string | null {
  const al = armorLeaderOf(env, vehicleId);
  if (!al) {
    const v = env.state.pieces[vehicleId];
    return v && isInexperienced(v) ? t('game.armorLeader.inexperienced') : null;
  }
  if (al.quasi)
    return t('game.armorLeader.inexperiencedFull', { drm: signed(al.drm), morale: al.morale });
  const rec = alState(env).records.find((r) => r.id === al.id);
  return t('game.armorLeader.note', {
    name: rec ? armorLeaderName(env, rec) : '',
    drm: signed(al.drm),
    morale: al.morale,
  });
}

/** The stack card's tag for a vehicle's Armor Leader or Inexperienced Crew: short text, and the note as its title. */
export function armorLeaderTag(
  env: QueryEnv,
  vehicleId: PieceId,
): { text: string; title: string } | null {
  const title = armorLeaderNote(env, vehicleId);
  if (!title) return null;
  const al = armorLeaderOf(env, vehicleId);
  const rec = al && !al.quasi ? alState(env).records.find((r) => r.id === al.id) : undefined;
  return { text: rec ? armorLeaderName(env, rec) : t('game.armorLeader.inexperiencedTag'), title };
}

export interface AlAssignUi {
  decision: Decision;
  /** The Armor Leaders this decision asks about, assigned or not. */
  pending: AlRecord[];
  /** The one picked to assign next: the picked one, else the first not yet assigned. */
  sel: AlRecord | null;
  /** The AFV the picked one may go into, and their hexes. */
  candidates: PieceId[];
  candidateHexes: HexId[];
  /** The AFV already holding one of them, by hex. */
  assigned: { al: AlRecord; vehicle: PieceId; hex: HexId }[];
  /** Why the assignment may not end yet, or null. */
  doneWhy: string | null;
}

/**
 * The Armor Leader assignment (ASLRB D3.41: "secretly recorded ... after all setup", or as a reinforcement group is placed
 * or due to enter): for the deciding side only. `picked`: the Armor Leader chosen on the panel, if any.
 */
export function alAssignUi(
  env: QueryEnv,
  decision: Decision | undefined | null,
  owner: SideId | undefined,
  picked: string | null,
): AlAssignUi | null {
  if (!decision || decision.kind !== AL_DECISION || !owner || decision.owner !== owner) return null;
  const pending = alPending(env, decision);
  const open = pending.filter((r) => !r.vehicle && !r.crew);
  const sel = pending.find((r) => r.id === picked && !r.vehicle) ?? open[0] ?? null;
  const candidates = sel ? alCandidates(env, decision, sel.id) : [];
  const hexes = (ids: PieceId[]) => [
    ...new Set(
      ids.map((id) => hexOf(env.state, env.state.pieces[id]!)).filter((h): h is HexId => !!h),
    ),
  ];
  const assigned = pending.flatMap((r) => {
    const h = r.vehicle ? hexOf(env.state, env.state.pieces[r.vehicle]!) : null;
    return r.vehicle && h ? [{ al: r, vehicle: r.vehicle, hex: h }] : [];
  });
  const doneWhy =
    open.length && alCandidates(env, decision).length ? t('game.armorLeader.assignAll') : null;
  return {
    decision,
    pending,
    sel,
    candidates,
    candidateHexes: hexes(candidates),
    assigned,
    doneWhy,
  };
}

/** The badge of an AFV holding an Armor Leader during assignment ("AL 9-1"). */
export const alBadge = (env: QueryEnv, rec: AlRecord, vehicleId: PieceId): string =>
  t('game.armorLeader.badge', {
    name: armorLeaderName(env, rec),
    vehicle: pieceLabel(env, env.state.pieces[vehicleId]),
  });
