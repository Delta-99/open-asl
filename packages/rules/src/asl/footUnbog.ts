import type { Action, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, statics, vehiclesAt } from '../common/pieces';
import { hexOfLoc, locOf } from '../common/location';
import { PHASE_DECISION } from '../common/turn';
import { inPlaceIllegal, moveInternals, moveState } from '../sk1/movement';
import { T, isCx, mmc, setTags } from '../sk1/status';
import { isBogged, isWreck, vehicle } from '../sk3/status';

/*
 * Infantry helping a bogged low-ground-pressure vehicle out (German, Russian and U.S. Multi-Applicable Vehicle Note L: the
 * Kfz 1, the Jeep and others; the German and Russian wording, the U.S. one the same in substance): "Vehicle has Low Ground
 * Pressure (D1.41) ... Moreover, when this vehicle is bogged, one (only) CX squad (even a Prisoner—but not a Guard) on foot
 * expending ≥ four MF in the vehicle's hex Location (and declared to be assisting its unbogging) thereby allows the owning
 * player to subtract 2 (1 per crew/HS) from the colored dr of its immediately subsequent unbogging DR."
 *
 * - `move.assistUnbogFoot {vehicle}`: the moving Infantry stack, in the bogged friendly vehicle's Location, declares it and
 *   spends four MF there (each a chance for Defensive First Fire), then may go on with what it has left. The assisting
 *   MMC must be CX (the CX counter a Double Timing unit takes, A4.5) and on foot (not a Passenger, Rider or Cavalry: a moving
 *   Infantry stack on the map); a unit guarding prisoners is no assistant ("not a Guard"; a Prisoner moves with its Guard and
 *   is not offered). A squad gives -2, a crew or HS -1 each, "one (only)" squad's worth at most: -2.
 * - It must come before the vehicle's Bog Removal attempt this MPh (the "immediately subsequent unbogging DR"); one assist
 *   per vehicle. The drm rides on the vehicle (`FOOT_UNBOG`, Player Turn), spent by its next Bog Removal DR, else gone when
 *   the MPh ends.
 */

/** Tag on a bogged vehicle: the drm Infantry assisting its unbogging gives its next Bog Removal DR (Note L). Player Turn. */
export const FOOT_UNBOG = 'footUnbog';
export const FOOT_UNBOG_EVENT = 'asl.footUnbog';
export const FOOT_UNBOG_MF = 4;
export type FootUnbogAction = Action & { type: 'move.assistUnbogFoot'; vehicle: PieceId };

/** Whether a vehicle def carries its nationality's Note L (German, Russian, U.S. Multi-Applicable Vehicle Notes). */
export const footUnbogNote = (d: { nationality: string; noteLetters?: string[] } | null | undefined): boolean => !!d && ['ge', 'ru', 'am'].includes(d.nationality) && !!d.noteLetters?.includes('L');

/** The moving stack's units that may assist: its CX MMC on foot that guard no prisoner. */
function assistants(env: QueryEnv, units: PieceId[]): Piece[] {
  const guards = new Set(Object.values(env.state.pieces).flatMap((p) => (p.loc.kind === 'guarded' ? [p.loc.by] : [])));
  return units
    .map((u) => env.state.pieces[u])
    .filter((p): p is Piece => !!p && p.loc.kind === 'hex' && !!mmc(env, p) && isCx(p) && !guards.has(p.id))
    .sort(byId);
}

/** The drm the stack's assistants give: -2 for a squad, -1 for each crew or HS, -2 at most. */
const assistDrm = (env: QueryEnv, ps: Piece[]): number => -Math.min(2, ps.reduce((n, p) => n + (mmc(env, p)!.kind === 'squad' ? 2 : 1), 0));

/** The drm the moving stack's assistants would give (0 when none may assist). */
export function footUnbogDrm(env: QueryEnv): number {
  const ms = moveState(env);
  return ms ? assistDrm(env, assistants(env, ms.units)) : 0;
}

/** The bogged friendly Note L vehicles in the moving Infantry stack's Location (each a wheel candidate, greyed with its reason). */
export function footUnbogTargets(env: QueryEnv): PieceId[] {
  const ms = moveState(env);
  if (!ms?.hex || ms.vehicle) return [];
  const side = env.state.attacker;
  return vehiclesAt(env, ms.hex, side)
    .filter((p) => !isWreck(p) && isBogged(p) && footUnbogNote(vehicle(env, p)))
    .sort(byId)
    .map((p) => p.id);
}

/** Why the moving Infantry stack may not assist `vehicleId`'s unbogging now, or null (Note L). */
export function footUnbogIllegal(env: QueryEnv, vehicleId: PieceId): string | null {
  if (env.state.phase !== 'MPh') return 'Not the Movement Phase';
  const ms = moveState(env);
  if (!ms?.hex || ms.vehicle) return 'No Infantry stack is moving';
  if (!statics(env).map.hex(hexOfLoc(ms.hex))) return 'Only on the map';
  if (ms.halted || ms.ending) return 'The move is over';
  if (ms.bypass) return 'Not in Bypass: the stack must be in the vehicle’s Location';
  const v = env.state.pieces[vehicleId];
  const d = v && vehicle(env, v);
  if (!v || !d || isWreck(v) || v.side !== env.state.attacker) return 'Only a friendly vehicle may be assisted';
  if (!footUnbogNote(d)) return 'Only a vehicle with Low Ground Pressure whose Vehicle Note allows it (Vehicle Note L)';
  if (!isBogged(v)) return 'That vehicle is not bogged';
  if (locOf(env.state, v) !== ms.hex) return 'Only in the bogged vehicle’s Location (Vehicle Note L)';
  if (v.tags[T.moved]) return 'That vehicle has already moved this phase: assist before its Bog Removal attempt (Vehicle Note L)';
  if (v.tags[FOOT_UNBOG] !== undefined) return 'One (only) squad may assist its unbogging, and it has been assisted (Vehicle Note L)';
  const helpers = assistants(env, ms.units);
  if (!helpers.length) return 'Only a CX squad (or crew/HS) on foot may assist: Double Time first (Vehicle Note L)';
  for (const p of helpers) if ((ms.allowance[p.id] ?? 0) - (ms.spent[p.id] ?? 0) < FOOT_UNBOG_MF) return `Assisting costs ${FOOT_UNBOG_MF} MF in the vehicle’s Location (Vehicle Note L)`;
  return inPlaceIllegal(env, ms, FOOT_UNBOG_MF);
}

export const aslFootUnbogModule: RuleModule = {
  id: 'asl.footUnbog',
  ref: 'ASLRB German/Russian/U.S. Multi-Applicable Vehicle Note L',
  summary: 'A CX squad on foot spending four MF in a bogged Low Ground Pressure vehicle’s Location: -2 (-1 per crew/HS) to its next Bog Removal colored dr.',
  install(r) {
    r.event<{ vehicle: PieceId; units: PieceId[]; drm: number }>({ type: FOOT_UNBOG_EVENT, apply() {} });
    r.action<FootUnbogAction>({
      type: 'move.assistUnbogFoot',
      decisionKinds: [PHASE_DECISION],
      legal: (env) => footUnbogTargets(env).filter((v) => !footUnbogIllegal(env, v)).map((vehicle) => ({ type: 'move.assistUnbogFoot' as const, vehicle })),
      validate: (env, a) => footUnbogIllegal(env, a.vehicle),
      resolve(ctx, a) {
        const ms = moveState(ctx)!;
        const helpers = assistants(ctx, ms.units);
        const drm = assistDrm(ctx, helpers);
        setTags(ctx, a.vehicle, { [FOOT_UNBOG]: drm });
        ctx.emit(FOOT_UNBOG_EVENT, { vehicle: a.vehicle, units: helpers.map((p) => p.id), drm });
        moveInternals.spendInPlace(ctx, ms, FOOT_UNBOG_MF, {});
        moveInternals.afterMfExpenditure(ctx);
      },
    });
    r.contribute({
      id: 'asl.footUnbog.drm',
      query: 'vehicle.bogRemovalDrm',
      ref: 'Vehicle Note L',
      label: 'Infantry assisting (Vehicle Note L)',
      apply: (v, { vehicle: id }, env) => v + (Number(env.state.pieces[id]?.tags[FOOT_UNBOG] ?? 0) || 0),
    });
    // Spent by the next Bog Removal DR.
    r.on<{ vehicle: PieceId }>({
      id: 'asl.footUnbog.spent',
      event: 'sk3.vehicle.unbog',
      handler(ctx, ev) {
        if (ctx.state.pieces[ev.payload.vehicle]?.tags[FOOT_UNBOG] !== undefined) setTags(ctx, ev.payload.vehicle, { [FOOT_UNBOG]: null });
      },
    });
    // Gone at the end of the MPh, if the vehicle never tried.
    r.on<{ phase: string }>({
      id: 'asl.footUnbog.mphEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'MPh') return;
        for (const p of Object.values(ctx.state.pieces).sort(byId)) if (p.tags[FOOT_UNBOG] !== undefined) setTags(ctx, p.id, { [FOOT_UNBOG]: null });
      },
    });
  },
};
