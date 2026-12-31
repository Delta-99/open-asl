import type { RuleModule } from '@asl/engine';
import { locOf } from '../common/location';
import { isAbandoned, isWreck, vehicle } from '../sk3/status';
import { BAILED_OUT, phaseKey } from './vehicleKills';
import { RIDER_BAIL_OUT } from './riders';

/*
 * The AFV/wreck +1 TEM in full ASL (ASLRB D9.3), beyond the Starter Kit's wreck or friendly AFV (SK4 7.4):
 * - "All Infantry in the same Location with a wreck/friendly-AFV/abandoned-enemy-AFV are entitled to a +1 TEM": an Abandoned
 *   enemy AFV shelters them too (an Abandoned vehicle stays its owner's piece; D5.41).
 * - "unless ... they are being fired on from within that same Location": none against an attack any of whose firers is in
 *   the target's Location (a TPBF attack by Infantry or a vehicle there, A7.21).
 * - "[EXC: Armored Assault (9.31); units Abandoning/Surviving/unloading/Bailing-Out from an AFV (5.5, 5.6, 6.5, & 6.24)]":
 *   such a unit has the +1 though the AFV is a Moving Target (or a moving vehicle's wreck) that gives none yet (Case J). Here
 *   it is the unit that left a vehicle this phase (the `bailedOut` record of D5.5, D5.6, D6.5); Armored Assault is its own.
 * The burning wreck, the entrenched/Dug-In AFV and the unarmored vehicle are `vehicle.givesCover`'s (`asl/wreckBlaze.ts`,
 * `asl/entrenchments.ts`, `asl/dugIn.ts`, `asl/trucks.ts`).
 */

export const aslAfvCoverModule: RuleModule = {
  id: 'asl.afvCover',
  ref: 'ASLRB D9.3',
  summary: 'AFV/wreck +1 TEM: an Abandoned enemy AFV gives it too; none vs fire from within the same Location; units leaving an AFV take it from a moving one.',
  requires: ['asl.vehicleKills'],
  install(r) {
    r.contribute({
      id: 'asl.afvCover.abandonedEnemy',
      query: 'vehicle.coversUnit',
      ref: 'ASLRB D9.3',
      apply: (v, { vehicle: id }, env) => {
        if (v) return v;
        const p = env.state.pieces[id];
        return !!p && !isWreck(p) && isAbandoned(p) && !vehicle(env, p)?.unarmored;
      },
    });
    r.contribute({
      id: 'asl.afvCover.sameLocation',
      query: 'vehicle.coversUnit',
      layer: 100,
      ref: 'ASLRB D9.3',
      apply: (v, { unit, from, vehicle: id }, env) => {
        if (!v || !from?.length) return v;
        const at = unit && env.state.pieces[unit] ? locOf(env.state, env.state.pieces[unit]!) : env.state.pieces[id] ? locOf(env.state, env.state.pieces[id]!) : null;
        return !at || !from.includes(at);
      },
    });
    r.contribute({
      id: 'asl.afvCover.leaving',
      query: 'vehicle.coverDespiteMotion',
      ref: 'ASLRB D9.3, D5.5, D5.6, D6.5, D6.24',
      // A Rider Bailing Out (D6.24) has it too, with no Hazardous Movement DRM (`riderBailOut`, Q&A [VFTT] to D6.24).
      apply: (v, { unit }, env) => v || env.state.pieces[unit]?.tags[BAILED_OUT] === phaseKey(env) || env.state.pieces[unit]?.tags[RIDER_BAIL_OUT] === phaseKey(env),
    });
  },
};
