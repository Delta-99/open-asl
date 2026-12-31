import { Layer, type RuleModule } from '@asl/engine';

/*
 * Residual FP that has grown (ASLRB A8.2): "A unit can be attacked by Residual FP only once per Location [EXC: if, since that
 * first Residual FP attack, the Residual FP has increased in strength or the unit is subject to more-negative-DRM/
 * less-positive-DRM, it will be attacked again by that Residual FP upon further MF/MP expenditure ...]". The DRM half is the
 * Starter Kit's too (SK1 3.3.1); the increase half is full ASL's alone: a larger Residual FP counter placed in the moving
 * stack's Location since its last Residual FP attack there attacks it again at its next MF/MP expenditure
 * (`move.residualAgainOnMoreFp`, read in `sk1/movement.ts`).
 */
export const aslResidualIncreaseModule: RuleModule = {
  id: 'asl.residualIncrease',
  ref: 'ASLRB A8.2',
  summary: 'A unit already attacked by Residual FP in a Location is attacked again by it once that Residual FP has increased.',
  requires: ['sk1.movement'],
  install(r) {
    r.contribute({ id: 'asl.residualIncrease', query: 'move.residualAgainOnMoreFp', layer: Layer.Clamp, ref: 'ASLRB A8.2', apply: () => true });
  },
};
