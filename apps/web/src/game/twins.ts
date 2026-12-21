import type { Piece } from '@asl/engine';
import { t } from '../i18n';

/**
 * A unit's wheel label told apart from a same-named unit of its side beside it. Two 4-2-6s in one hex read the same on
 * the wheel, yet which of them breaks, routs or rallies matters when one holds a support weapon. A unit with no twin
 * keeps its plain label. Twins are told apart by the support weapons each holds ("4-2-6 with LMG", "4-2-6, no SW"); when
 * that does not separate them, by their order in the stack ("4-2-6 (2nd)"), the order the stack card lists them in.
 *
 * `label` names a piece as the wheel does; `held` names the support weapons a piece holds.
 */
export function twinLabel(p: Piece, peers: readonly Piece[], label: (p: Piece) => string, held: (p: Piece) => string[]): string {
  const name = label(p);
  const twins = peers.filter((q) => q.side === p.side && (q.id === p.id || label(q) === name));
  if (twins.length < 2 || !twins.some((q) => q.id === p.id)) return name;
  const sw = (q: Piece) => held(q).join(', ');
  const mine = sw(p);
  if (twins.filter((q) => sw(q) === mine).length === 1) return mine ? t('game.twins.with', { unit: name, sw: mine }) : t('game.twins.noSw', { unit: name });
  const same = twins.filter((q) => sw(q) === mine);
  const nth = same.findIndex((q) => q.id === p.id) + 1;
  const ordinal = t(nth === 1 ? 'game.twins.first' : nth === 2 ? 'game.twins.second' : nth === 3 ? 'game.twins.third' : 'game.twins.nth', { n: nth });
  return mine ? t('game.twins.withNth', { unit: name, sw: mine, nth: ordinal }) : t('game.twins.nthOnly', { unit: name, nth: ordinal });
}
