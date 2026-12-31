import type { Action, PieceId, QueryEnv } from '@asl/engine';
import { DD_SCREENS, DRIFT_EXT, hexNamer, mayHoldOffboard, mpText, pieceLabel, screensErect, vehicle, waterMpLeft, type DriftPending } from '@asl/rules';
import { t } from '../i18n';

/*
 * DD tanks and amphibians (ASLRB D16-D16.12) in the interface: the "Drop screens" entry of a DD tank, on its wheel in its
 * MPh and on the setup wheel, greyed with the engine's reason; the setup wheel's "keep offboard" of a DD tank or unarmored
 * amphibian (D16.8); and the amphibious MP the moving amphibian has left.
 */

export interface ScreensEntry {
  action: { type: 'vmove.dropScreens'; vehicle: PieceId };
  label: string;
  disabled: string | null;
  hint: string;
}

/** The "Drop screens" entry of `vehicleId`, or null when it is no DD tank with its screens erect (D16.1, D16.11). */
export function screensEntry(env: QueryEnv, vehicleId: PieceId, check: (a: Omit<Action, 'decisionId' | 'side'>) => string | null): ScreensEntry | null {
  const p = env.state.pieces[vehicleId];
  if (!p || vehicle(env, p)?.amphibious !== 'DD' || !screensErect(env, vehicleId)) return null;
  const action = { type: 'vmove.dropScreens' as const, vehicle: vehicleId };
  return { action, label: t('game.amphibians.dropScreens', { vehicle: pieceLabel(env, p).replace(/^\S+ /, '') }), disabled: check(action), hint: t('game.amphibians.dropScreensHint') };
}

/** The setup wheel's "keep offboard (enter later)" entry of `vehicleId`, or null when it is no DD tank or unarmored amphibian (D16.8). */
export function holdOffboardEntry(env: QueryEnv, vehicleId: PieceId, check: (a: Omit<Action, 'decisionId' | 'side'>) => string | null): { action: { type: 'setup.holdOffboard'; pieces: PieceId[] }; label: string; disabled: string | null; hint: string } | null {
  const p = env.state.pieces[vehicleId];
  if (!p || !mayHoldOffboard(env, vehicleId)) return null;
  const action = { type: 'setup.holdOffboard' as const, pieces: [vehicleId] };
  // At setup it enters by the friendly board edge; one due to enter this Player Turn waits by its own entry edge.
  const hint = env.state.phase === 'setup' ? t('game.amphibians.holdOffboardHint') : t('game.amphibians.holdOffboardLaterHint');
  return { action, label: t('game.amphibians.holdOffboard', { vehicle: pieceLabel(env, p).replace(/^\S+ /, '') }), disabled: check(action), hint };
}

/** The moving stack's badge with the amphibious MP its amphibian has left (D16.2), or the badge as it was. */
export function amphibianBadge(env: QueryEnv, vehicleId: PieceId | undefined, badge: string): string {
  const left = vehicleId ? waterMpLeft(env, vehicleId) : null;
  return left === null ? badge : t('game.amphibians.badge', { badge, left: mpText(left) });
}

/** The stack card's note of a DD tank's screens (D16.1): erect, dropped or worthless. */
export function screensNote(env: QueryEnv, vehicleId: PieceId): string | null {
  const p = env.state.pieces[vehicleId];
  if (!p || vehicle(env, p)?.amphibious !== 'DD') return null;
  const s = p.tags[DD_SCREENS];
  return s === 'worthless' ? t('game.amphibians.screensWorthless') : s === 'dropped' ? t('game.amphibians.screensDropped') : t('game.amphibians.screensErect');
}

/** A drift choice of the wheel (ASLRB B21.121): on a downstream hex, "drift here"; on the amphibian's own hex, a note. */
export interface DriftEntry {
  action: { type: 'asl.drift.choose'; vehicle: PieceId; hex: string } | null;
  label: string;
  hint: string;
}

/**
 * The drift choices of `side` on the wheel of `hex` (ASLRB B21.121: "If there is more than one adjacent downstream hex to
 * drift to, ... non-Immobile amphibious vehicles may choose the drift hex"). The hex is picked on the map: each downstream
 * hex's wheel offers "drift here"; the amphibian's own hex says which hexes to click.
 */
export function driftEntries(env: QueryEnv, side: string, hex: string): DriftEntry[] {
  const pending = (env.state.ext[DRIFT_EXT] as DriftPending | undefined) ?? {};
  const name = hexNamer(env);
  const out: DriftEntry[] = [];
  for (const [vehicleId, hexes] of Object.entries(pending).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const p = env.state.pieces[vehicleId];
    if (!p || p.side !== side) continue;
    const label = pieceLabel(env, p).replace(/^\S+ /, '');
    if (hexes.includes(hex)) out.push({ action: { type: 'asl.drift.choose', vehicle: vehicleId, hex }, label: t('game.amphibians.driftHere', { vehicle: label }), hint: t('game.amphibians.driftHereHint') });
    if (p.loc.kind === 'hex' && p.loc.hex === hex) out.push({ action: null, label: t('game.amphibians.driftPick', { vehicle: label }), hint: t('game.amphibians.driftPickHint', { hexes: hexes.map(name).join(', ') }) });
  }
  return out;
}
