import type { HexId, RuleModule } from '@asl/engine';
import { hexOf } from '../common/pieces';
import { platoonOf } from './platoons';

/*
 * The Motion attempt (ASLRB D2.401): "The enemy unit must be one that had not been in the vehicle's LOS during that Player
 * Turn prior to entering it during that MPh." The Starter Kit checks the start of the Player Turn only (`sk3.losStart`); full
 * ASL also looks back along this move: walking back from where the units stand over the hexes in the vehicle's LOS (the
 * stretch since they last entered it), any earlier hex of the move also in its LOS means they had been seen and came back,
 * so no attempt. The hexes of the move are `MoveState.trail` (each hex the stack spent MP in, in order).
 *
 * D14.211: a platoon makes one Motion attempt: "the enemy unit triggering that attempt need have expended MF/MP in the LOS
 * of only one AFV in that platoon; one Motion Attempt dr suffices for the entire platoon, but it is subject to a drm equal to
 * the number of AFV in that platoon" (`vehicle.motionGroup`, `vehicle.motionDrm`). Being the DEFENDER's action, it comes only
 * at the end of an attacking Impulse (D14.32): the Impulse windows are the only First Fire opportunities then.
 */
const platoonAfv = (env: Parameters<typeof platoonOf>[0], id: string) => {
  const pl = platoonOf(env, id);
  return pl ? pl.members.filter((m) => { const p = env.state.pieces[m]; return !!p && p.loc.kind === 'hex'; }).sort() : [];
};
export const aslMotionAttemptModule: RuleModule = {
  id: 'asl.motionAttempt',
  ref: 'ASLRB D2.401',
  summary: 'A Motion attempt only for a mover not in the vehicle\'s LOS earlier in the Player Turn, its own MPh included.',
  requires: ['sk1.status'],
  install(r) {
    r.contribute({ id: 'asl.motionAttempt.platoon', query: 'vehicle.motionGroup', ref: 'ASLRB D14.211', apply: (v, { vehicle }, env) => { const m = platoonAfv(env, vehicle); return m.length > 1 ? [...new Set([...v, ...m])] : v; } });
    r.contribute({ id: 'asl.motionAttempt.platoonDrm', query: 'vehicle.motionDrm', ref: 'ASLRB D14.211', label: '+n AFV in the platoon', apply: (v, { vehicle }, env) => { const n = platoonAfv(env, vehicle).length; return n > 1 ? v + n : v; } });
    r.contribute({
      id: 'asl.motionAttempt.seenEarlier',
      query: 'vehicle.motionSeenEarlier',
      layer: 0,
      ref: 'ASLRB D2.401',
      apply(v, { vehicle, ms }, env) {
        if (v) return v;
        const p = env.state.pieces[vehicle];
        const at = p && hexOf(env.state, p);
        const trail = ms.trail ?? [];
        if (!at || !trail.length) return false;
        const sees = (hex: HexId) => env.query('los.trace', { from: at, to: hex }, { clear: true, hindrance: 0, parts: [] }).clear;
        let i = trail.length - 1;
        while (i >= 0 && sees(trail[i]!.hex)) i--;
        for (; i >= 0; i--) if (sees(trail[i]!.hex)) return true;
        return false;
      },
    });
  },
};
