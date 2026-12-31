import type { HexId, Piece, QueryEnv } from '@asl/engine';
import { aerosanEntry, hexOfLoc, isAerosan, mpText, type MoveState } from '@asl/rules';
import { t } from '../i18n';

/**
 * The Aerosan's "Turn on entering…" wheel entry (ASLRB D17.25): a one-hexspine VCA change announced before entering the next
 * hex, made with that entry. Shown for a moving Aerosan only; greyed with the engine's reason when no hexspine may be chosen.
 */
export function announceTurnEntry(env: QueryEnv, v: Piece, check: (a: { type: 'asl.aerosan.announceTurn'; vca: number | null }) => string | null) {
  if (!isAerosan(env, v.id)) return null;
  const vca = Number(v.tags['vca'] ?? 0);
  const announced = v.tags['aerosanAnnounced'] as number | undefined;
  const why = [1, 5].every((k) => check({ type: 'asl.aerosan.announceTurn', vca: (vca + k) % 6 }) !== null) ? check({ type: 'asl.aerosan.announceTurn', vca: (vca + 1) % 6 }) : null;
  return {
    label: t('game.aerosan.announceTurn'),
    disabled: !!why,
    hint: why ?? (announced !== undefined ? t('game.aerosan.announcedHint') : t('game.aerosan.announceHint')),
    announced,
    action: (spine: number) => (spine === vca ? (announced !== undefined ? { type: 'asl.aerosan.announceTurn' as const, vca: null } : null) : { type: 'asl.aerosan.announceTurn' as const, vca: spine }),
  };
}

/**
 * The Aerosan's "Enter … spending 4 MP" wheel entry (ASLRB D17.22): a Wreck Check is made on entering across a road hexside
 * of the 2† row "spending ≤ 3 MP to enter the hex", so declaring 4 MP for that hex avoids it. Shown only where the entry
 * would otherwise cost ≤ 3 MP and call for that check; greyed with the engine's reason when 4 MP may not be declared.
 */
export function aerosanFourMpEntry(env: QueryEnv, ms: MoveState, to: HexId, hexLabel: (hex: HexId) => string, check: (a: { type: 'move.step'; to: HexId; declared: number }) => string | null) {
  const id = ms.units[0];
  const v = id ? env.state.pieces[id] : undefined;
  if (!v || !ms.vehicle || !isAerosan(env, v.id)) return null;
  const e = aerosanEntry(env, v, ms.hex ? hexOfLoc(ms.hex) : null, to);
  if (e.illegal || e.wreck !== 'slow' || e.mp > 3) return null;
  const action = { type: 'move.step' as const, to, declared: 4 };
  const why = check(action);
  return { label: t('game.aerosan.fourMp', { hex: hexLabel(to) }), disabled: why, hint: why ?? t('game.aerosan.fourMpHint', { mp: mpText(e.mp) }), action };
}
