import type { GunDuelQuestion } from '@asl/rules';
import { t } from '../i18n';

/*
 * Full ASL C5.33 with D7.21 (Q&A to C2.2401, C5.33 & D7.21): against a vehicle's Bounding First Fire declared before any MP,
 * the DEFENDER's Gun Duel options include CC Reaction Fire at the vehicle by a unit in its Location (an MMC alone or with a
 * SMC). The Gun Duel panel shows each as its own button; its PAATC is taken as it is declared.
 */

type Option = GunDuelQuestion['options'][number];

/** What declaring `o` sends: the option's attack (`gunDuel.declare`). */
export function gunDuelDeclared(o: Option): Record<string, unknown> {
  if (o.shot) return { shot: o.shot };
  if (o.pf) return { pf: o.pf };
  if (o.ccrf) return { ccrf: o.ccrf };
  return { decl: o.decl };
}

/** The button label of a CC Reaction Fire option, or null for any other option; `names` labels pieces. */
export function ccRfDuelLabel(o: Option, names: (ids: string[]) => string, drm: string): string | null {
  if (!o.ccrf) return null;
  const units = names(o.ccrf.with !== undefined ? [o.ccrf.unit, o.ccrf.with] : [o.ccrf.unit]);
  return t(o.order === 'defender' ? 'screen.gunDuel.ccRfFirst' : 'screen.gunDuel.ccRfDrOff', { units, drm });
}

/** The button hint of a CC Reaction Fire option, or null for any other option. */
export const ccRfDuelHint = (o: Option): string | null => (o.ccrf ? t('screen.gunDuel.ccRfHint') : null);
