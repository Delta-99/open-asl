import type { PieceId, QueryEnv } from '@asl/engine';
import { t } from '../i18n';
import { pieceLabel } from './describe';

/** One Motion attempt the owner may make now (SK4 3.3.2.1; full ASL D2.401, D14.211). */
export interface MotionOffer {
  /** The vehicle the attempt is asked for (the first of its group). */
  vehicle: PieceId;
  /** Its vehicles, named. */
  label: string;
  /** The dr it must make: the MF/MP the mover has spent in the LOS of (any of) its vehicles. */
  mp: number;
  drm: number;
  hint: string;
}

/**
 * The Motion attempts `vehicles` may make, one per attempt: a platoon's members make one attempt together (D14.211: one dr
 * with +n drm, triggered by MF/MP spent in the LOS of any member), so they are offered once, naming them all.
 */
export function motionOffers(env: QueryEnv, vehicles: PieceId[]): MotionOffer[] {
  const out: MotionOffer[] = [];
  const done = new Set<PieceId>();
  for (const id of vehicles) {
    if (done.has(id)) continue;
    const o = env.query('vehicle.motionOffer', { vehicle: id }, null);
    if (!o) continue;
    for (const g of o.group) done.add(g);
    const names = o.group.map((g) => env.state.pieces[g]).filter((p) => !!p).map((p) => pieceLabel(env, p).replace(/^\S+ /, ''));
    const label = names.length > 1 ? names.join(', ') : (names[0] ?? id);
    const inMotion = env.state.pieces[id]?.tags['motion'] === true;
    // A dr is 1 to 6: with the drm, a need below 1 cannot be met.
    const need = o.mp - o.drm;
    const chance = need >= 1 ? t('screen.motion.succeedsOn', { need: Math.min(6, need) }) : t('screen.motion.cannotSucceed');
    const hint =
      o.group.length > 1 ? t('screen.motion.attemptHintGroup', { mp: o.mp, drm: `+${o.drm}`, chance })
      : o.drm ? t('screen.motion.attemptHintDrm', { mp: o.mp, drm: `${o.drm > 0 ? '+' : ''}${o.drm}`, chance })
      : t(inMotion ? 'screen.defVehicle.motionHintInMotion' : 'screen.defVehicle.motionHint', { mp: o.mp });
    out.push({ vehicle: id, label, mp: o.mp, drm: o.drm, hint });
  }
  return out;
}
