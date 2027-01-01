import type { HexId, PieceId, QueryEnv, SideId } from '@asl/engine';
import { hasSewer, isCz, isSewerLoc, locKey, sewerLoc, sewersActive, sewersParams, type SewerDestQuestion } from '@asl/rules';
import { t } from '../i18n';

/**
 * The wheel's "Sewer Movement" entry for `side`'s units in `hex` (ASLRB B8.4, B8.41), or null where sewers are not in use
 * or the hex has no Manhole. The units are the stack in the Sewer Location beneath the hex when it holds one (it must move as
 * one), otherwise the chosen units at ground level. Greyed with the engine's reason when it may not be made.
 */
export function sewerEntry(
  env: QueryEnv,
  hex: HexId,
  side: SideId,
  chosen: PieceId[],
  check: (a: { type: 'sewer.move'; units: PieceId[] }) => string | null,
): { label: string; units: PieceId[]; disabled: string | null; hint: string } | null {
  if (!sewersActive(env) || !hasSewer(env, hex)) return null;
  const below = Object.values(env.state.pieces)
    .filter((p) => p.side === side && p.loc.kind === 'hex' && locKey(p.loc) === sewerLoc(hex))
    .map((p) => p.id)
    .sort();
  const units = below.length ? below : chosen.filter((u) => {
    const p = env.state.pieces[u];
    return !!p && p.loc.kind === 'hex' && locKey(p.loc) === hex;
  });
  if (!units.length) return null;
  const granted = sewersParams(env)?.sides.includes(side) ?? false;
  const real = units.filter((u) => !isCz(env.state.pieces[u]));
  return {
    label: below.length ? t('screen.sewer.moveOn') : t('screen.sewer.enter', { count: real.length || units.length }),
    units,
    disabled: check({ type: 'sewer.move', units }),
    hint: below.length ? t('screen.sewer.moveOnHint') : granted ? t('screen.sewer.enterHint') : t('screen.sewer.enterTcHint'),
  };
}

/** The hexes a pending Sewer Movement destination question offers (amber on the map), and its Location per hex. */
export function sewerDestHexes(data: Record<string, unknown> | undefined): Map<HexId, string> {
  const q = data as unknown as SewerDestQuestion | undefined;
  return new Map((q?.options ?? []).filter(isSewerLoc).map((l) => [l.slice(0, l.indexOf(':')) as HexId, l]));
}
