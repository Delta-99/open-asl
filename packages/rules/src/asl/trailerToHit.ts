import type { Ctx, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { hexOf, statics } from '../common/pieces';
import { moveState } from '../sk1/movement';
import { setTags } from '../sk1/status';
import { ammoColumn } from '../sk2/ammo';
import { OP, toHitNumber, type HitInfo, type ResolveHitFn, type ShotCtx } from '../sk2/ordnance';
import { facingOf, type Facing } from '../sk3/facing';
import { isWreck, vcaOf, vehicle } from '../sk3/status';
import { aspectHit, tkNumber, type TkAmmo } from '../sk3/toKill';
import { VS, stopTags, type EffectAppliedFn } from '../sk3/vehicleStatus';
import { shotHullDown } from './hullDown';
import { TRAILER_IMMOB, hasTrailer } from './trailers';

export { TRAILER_IMMOB };

/*
 * A trailer as a To Hit target (ASLRB C10.41; British Vehicle Note 38). Full ASL only.
 * - "a trailer (not a towed Gun) may be targeted separately with a +3 size modifier if the towing vehicle presents a side
 *   Target Facing to the firer": `OrdnanceShot.trailer`, a Vehicle Target Type shot at the towing vehicle, legal only while
 *   its hull's Target Facing to the firer is a side (`trailerTargetIllegal`). The trailer's +3 takes the place of the
 *   vehicle's Target Size DRM; "All other To Hit DRM apply normally". Fired from within the vehicle's hex the facing is set by
 *   the To Hit DR's colored dr (`facingBySameHexDie`), so no side facing is known when the shot is declared: refused.
 * - "Any rear Target Facing hull hit is considered to have struck the trailer instead of the vehicle": a hull hit on the
 *   towing vehicle whose Target Facing is the rear goes to the trailer.
 * - "A trailer cannot be hit by Direct Fire through the towing vehicle's front Target Facing, nor if it is HD to the firer.
 *   Otherwise, if a hit is missed by one, the trailer is considered hit on a subsequent dr of 1": a Vehicle Target Type shot
 *   at the towing vehicle whose Final DR is one more than its To Hit number. "The trailer hit possibility is determined before
 *   any accidental hits vs overstacked vehicles (A5.132)": this module wraps `asl/overstacking.ts`'s.
 * - "Indirect Fire and non-ordnance do not attack the trailer separately": no mortar, no MG fired To Kill.
 * - The trailer's To Kill: its AF (`trailerAf`, the Crocodile's 6), "TK Case A never applies to a trailer" (British Note 38:
 *   no +1 for the rear), doubled for a Critical Hit. A Final DR below the Final TK# destroys it, equal to it (or one more with
 *   HE) immobilizes it, as a hull hit would a vehicle (C7.7); it has no crew, so nothing else. "Trailer hits do not cause
 *   Collateral Attacks, and a trailer never leaves a wreck when it (not the vehicle) is destroyed." A HE/HEAT hit leaves its
 *   Residual FP as one on the vehicle would.
 * - "If a trailer becomes immobilized its towing vehicle must stop (or remove its Motion counter) and disconnect it before it
 *   can expend a start MP": tag `trailerImmobilized` on the vehicle ('immobilized', or 'destroyed': a destroyed trailer rolls
 *   no further either, and British Note 38 has it disconnected "even if destroyed"), lasting until the trailer is disconnected
 *   (`asl/trailers.ts`) or the vehicle is wrecked. The hit stops the vehicle at once (no Stop MP; its Motion counter goes); a
 *   vehicle moving in its MPh then stands stopped and may disconnect, then start. A destroyed trailer is no target.
 */

export const TRAILER_HIT_EVENT = 'asl.trailer.hit';
export interface TrailerHitEvent {
  weapon: PieceId;
  vehicle: PieceId;
  /** How the trailer came to be hit: aimed at, a rear hull hit, or a miss by one and a dr of 1. */
  how: 'aimed' | 'rear' | 'missByOne';
  /** The subsequent dr of a miss by one. */
  dr1?: number;
  af: number;
  finalTk: number | null;
  dr: [number, number] | null;
  result: 'destroyed' | 'immobilized' | 'dud' | 'none' | 'missed';
  ch: boolean;
}

/** The trailer's state: undefined while it is intact. */
export const trailerState = (p: Piece | undefined): 'immobilized' | 'destroyed' | undefined => (p?.tags[TRAILER_IMMOB] as 'immobilized' | 'destroyed' | undefined) ?? undefined;

/** Whether `p` tows a trailer that can still be hit (not destroyed, not a wreck). */
const liveTrailer = (env: QueryEnv, p: Piece | undefined): p is Piece => !!p && hasTrailer(env, p) && !isWreck(p) && trailerState(p) !== 'destroyed';

/** Ordnance that may attack a trailer: Direct Fire ordnance, so no mortar (Indirect Fire) and no MG (non-ordnance). */
const trailerWeapon = (sc: ShotCtx): boolean => sc.def.type !== 'MTR' && sc.def.type !== 'MG';

/** The hull Target Facing the towing vehicle presents to a firer in another hex; null from within its hex. */
export function hullFacingTo(env: QueryEnv, v: Piece, firerHex: string): Facing | null {
  const at = hexOf(env.state, v);
  const d = vehicle(env, v);
  if (!at || !d || at === firerHex) return null;
  const map = statics(env).map;
  return env.query('vehicle.hitFacing', { vehicle: v.id, from: firerHex, location: 'hull' }, facingOf(map.hex(at)!.cube, vcaOf(v), map.hex(firerHex)!.cube, d.af.hull));
}

/** Why `sc` may not be aimed at a trailer (C10.41), or null. */
export function trailerTargetIllegal(env: QueryEnv, sc: ShotCtx): string | null {
  if (sc.shot.targetType !== 'VTT') return 'A trailer is fired at on the Vehicle Target Type (ASLRB C10.41)';
  if (!trailerWeapon(sc)) return 'Indirect Fire and non-ordnance do not attack a trailer separately (ASLRB C10.41)';
  const v = sc.targetVehicle ? env.state.pieces[sc.targetVehicle] : undefined;
  if (!v || !hasTrailer(env, v) || isWreck(v)) return 'No vehicle towing a trailer there (ASLRB C10.41)';
  if (trailerState(v) === 'destroyed') return 'Its trailer is destroyed (ASLRB C10.41)';
  const facing = hullFacingTo(env, v, sc.hex);
  if (facing === null) return 'Within its hex the Target Facing is set by the To Hit DR: no side Target Facing to aim at the trailer (ASLRB C10.41)';
  if (facing !== 'side') return `The towing vehicle presents its ${facing} Target Facing: a trailer is targeted only through a side Target Facing (ASLRB C10.41)`;
  if (shotHullDown(env, sc, v.id)) return 'The towing vehicle is Hull Down to the firer: its trailer cannot be hit (ASLRB C10.41)';
  return null;
}

/** The trailer's To Kill (C10.41, British Note 38): AF `trailerAf`, no Case A, no Collateral Attack, no wreck. */
function resolveTrailerHit(ctx: Ctx, sc: ShotCtx, h: HitInfo, how: TrailerHitEvent['how'], ch: boolean, dr1?: number): number[] {
  const v = ctx.state.pieces[sc.targetVehicle!]!;
  const af = vehicle(ctx, v)!.trailerAf!;
  const ammo = sc.ammo as TkAmmo;
  const tk = tkNumber(ctx, sc.def, ammo, sc.range);
  let finalTk: number | null = null;
  let dr: [number, number] | null = null;
  let result: TrailerHitEvent['result'] = 'none';
  if (tk !== null) {
    finalTk = tk * (ch ? 2 : 1) - af;
    const roll = h.effectsDice ? { dice: [...h.effectsDice], total: h.effectsDice[0] + h.effectsDice[1] } : ctx.roll(`To Kill ${v.id}'s trailer (Final TK ${finalTk})`);
    dr = roll.dice as [number, number];
    const total = roll.total;
    if (total === 12) result = 'dud';
    else if (total < finalTk) result = 'destroyed';
    else if (total === finalTk || (total === finalTk + 1 && ammo === 'HE')) result = 'immobilized';
  }
  ctx.emit(TRAILER_HIT_EVENT, { weapon: sc.weapon, vehicle: v.id, how, ...(dr1 !== undefined ? { dr1 } : {}), af, finalTk, dr, result, ch } satisfies TrailerHitEvent);
  if (result === 'destroyed' || result === 'immobilized') {
    const now = trailerState(v) === 'destroyed' ? 'destroyed' : result;
    setTags(ctx, v.id, { [TRAILER_IMMOB]: now, ...stopTags(ctx, v) });
    // "its towing vehicle must stop": a vehicle moving in its MPh now stands stopped, free to disconnect and then start.
    const ms = moveState(ctx);
    if (ms?.vehicle && ms.units[0] === v.id && !ms.vehicle.stopped) ctx.emit('sk1.move.state', { state: { ...ms, vehicle: { ...ms.vehicle, stopped: true, started: false, freeStop: false } } });
  }
  if (ammo === 'HE' || ammo === 'HEAT') {
    const column = ammoColumn(ctx, sc.def, ammo, 'ITT', false);
    return column === null ? [] : [column];
  }
  return [];
}

export const aslTrailerToHitModule: RuleModule = {
  id: 'asl.trailerToHit',
  ref: 'ASLRB C10.41',
  summary: 'A trailer as a To Hit target: +3 through a side Target Facing, rear hull hits and misses by one (then a dr 1) strike it; AF 6, no Collateral, no wreck; immobilized, it stops its vehicle until disconnected.',
  requires: ['asl.trailers', 'asl.hullDown', 'asl.overstacking'],
  install(r) {
    r.event<TrailerHitEvent>({ type: TRAILER_HIT_EVENT, apply() {} });
    r.contribute({ id: 'asl.trailer.target', query: 'ordnance.trailer', ref: 'ASLRB C10.41', apply: (_v, { sc }, env) => trailerTargetIllegal(env, sc) });
    r.suppress<'ordnance.thDrm'>({ id: 'asl.trailer.noVehicleSize', query: 'ordnance.thDrm', target: 'sk3.th.vehicleSize', ref: 'ASLRB C10.41', label: 'the trailer: its own +3 size', when: (sc) => !!sc.shot.trailer });
    r.contribute({ id: 'asl.trailer.size', query: 'ordnance.thDrm', ref: 'ASLRB C10.41', label: '+3 trailer target size (ASLRB C10.41)', when: (sc) => !!sc.shot.trailer, apply: (v) => v + 3 });

    r.procedure<ResolveHitFn>(OP.resolveHit, (next) => (ctx, sc, hit, targets, results) => {
      const v = sc.shot.targetType === 'VTT' && sc.targetVehicle ? ctx.state.pieces[sc.targetVehicle] : undefined;
      if (!liveTrailer(ctx, v) || !trailerWeapon(sc) || targets.length === 0) return next!(ctx, sc, hit, targets, results);
      // Aimed at the trailer: a hit is the trailer's, whatever its location.
      if (sc.shot.trailer) return hit.hit ? resolveTrailerHit(ctx, sc, hit, 'aimed', hit.ch) : next!(ctx, sc, hit, targets, results);
      if (hit.hit) {
        // HD: only a turret hit counts (D4.2), never the trailer; the HD rules resolve it.
        if (shotHullDown(ctx, sc, v.id)) return next!(ctx, sc, hit, targets, results);
        const { location, facing } = aspectHit(ctx, v.id, sc.hex, hit.locDice ?? hit.dice, hit.ch, sc.loc ?? sc.hex, hit);
        if (location === 'hull' && facing === 'rear' && !hit.af) return resolveTrailerHit(ctx, sc, hit, 'rear', hit.ch);
        return next!(ctx, sc, hit, targets, results);
      }
      // Missed by one, not through the front Target Facing nor HD: the trailer is hit on a dr of 1.
      const th = toHitNumber(ctx, sc);
      if (!th || hit.original + hit.drm - th.th !== 1) return next!(ctx, sc, hit, targets, results);
      if (shotHullDown(ctx, sc, v.id)) return next!(ctx, sc, hit, targets, results);
      const { facing } = aspectHit(ctx, v.id, sc.hex, hit.dice, false, sc.loc ?? sc.hex, { location: 'hull' });
      if (facing === 'front') return next!(ctx, sc, hit, targets, results);
      const dr1 = ctx.roll(`C10.41: missed by one; is ${v.id}'s trailer hit (dr 1)?`, 1).total;
      if (dr1 !== 1) {
        ctx.emit(TRAILER_HIT_EVENT, { weapon: sc.weapon, vehicle: v.id, how: 'missByOne', dr1, af: vehicle(ctx, v)!.trailerAf!, finalTk: null, dr: null, result: 'missed', ch: false } satisfies TrailerHitEvent);
        return next!(ctx, sc, hit, targets, results);
      }
      return resolveTrailerHit(ctx, sc, { ...hit, hit: true, ch: false }, 'missByOne', false, dr1);
    });

    // "must stop ... and disconnect it before it can expend a start MP".
    r.contribute({
      id: 'asl.trailer.noStart',
      query: 'vehicle.cannotStart',
      ref: 'ASLRB C10.41',
      apply: (v, { vehicle: id }, env) => v ?? (trailerState(env.state.pieces[id]) ? `Its trailer is ${trailerState(env.state.pieces[id])}: disconnect it before a start MP (ASLRB C10.41)` : null),
    });
    // The tag goes with the vehicle's wreck.
    r.procedure<EffectAppliedFn>(VS.effectApplied, (next) => (ctx, id, effect, before, opts) => {
      next?.(ctx, id, effect, before, opts);
      if (effect === 'wreck' && ctx.state.pieces[id]?.tags[TRAILER_IMMOB] !== undefined) setTags(ctx, id, { [TRAILER_IMMOB]: null });
    });
  },
};
