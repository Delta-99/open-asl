import type { Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, isVehicleDef, defOf } from '../common/pieces';
import { hexOfLoc, levelOfLoc, type LocId } from '../common/location';
import { setTags } from '../sk1/status';
import { isWreck } from '../sk3/status';
import { applyVehicleEffect } from '../sk3/vehicleStatus';
import { blazeAt } from './fire';
import { horseOf, isCavalry } from './cavalry';

/*
 * Vehicles in a terrain Blaze (ASLRB B25.4; full ASL only): "Vehicular/Cavalry units in a terrain Blaze must leave in their
 * next friendly MPh or be eliminated. Any ground unit that enters a terrain Blaze is eliminated" (the entry is refused,
 * `asl/fire.ts`).
 *
 * - When a Location becomes a terrain Blaze, each vehicle in it (at ground level of the hex) is marked `inBlaze` with the
 *   Player Turn and phase it was caught in. The mark comes off when the vehicle is no longer in a Blaze Location.
 * - At the end of its side's MPh, a vehicle still in a Blaze that caught it before that MPh is eliminated: it becomes a
 *   Burning Wreck at once, since its Location is a Blaze (B25.14), with no Crew Survival (D5.6 EXC "turned into a Burning
 *   Wreck") and its PRC lost, and that wreck is removed (D10.41 "Any wreck in a terrain Blaze is removed"). An Immobile or
 *   Abandoned vehicle cannot leave and is eliminated so. Its Inherent crew may Abandon it in that MPh (D5.41) and then
 *   leaves as Infantry (B25.4 for Infantry).
 * - Cavalry (A13: Personnel Riding a Horse, not Infantry) are marked and eliminated the same way, Riders and Horse; one that
 *   dismounts is Infantry again and must leave by the end of the next RtPh (`asl/fire.ts`). Horse-drawn wagons and sledges
 *   are vehicles (D12) and need nothing more.
 */

export const IN_BLAZE_TAG = 'inBlaze';
export const VEHICLE_BLAZE_EVENT = 'asl.vehicleBlaze.eliminated';

const phaseKey = (env: QueryEnv) => `${env.state.turn}.${env.state.attacker}.${env.state.phase}`;
const groundLoc = (p: Piece): LocId | null => (p.loc.kind === 'hex' && !('level' in p.loc && p.loc.level) ? p.loc.hex : null);

/** A vehicle or a Cavalry unit: what must leave a terrain Blaze in its next friendly MPh (B25.4). */
const mustRideOut = (env: QueryEnv, p: Piece): boolean => isVehicleDef(defOf(env, p)) || isCavalry(env, p.id);
/** The vehicles (wrecks aside) and Cavalry on the ground level of `hex`. */
function vehiclesOn(env: QueryEnv, hex: HexId): Piece[] {
  return Object.values(env.state.pieces)
    .filter((p) => p.loc.kind === 'hex' && p.loc.hex === hex && !isWreck(p) && mustRideOut(env, p) && groundLoc(p) === hex)
    .sort(byId);
}

/** Whether `p` stands in a terrain Blaze (B25.4). */
export const vehicleInBlaze = (env: QueryEnv, p: Piece): boolean => {
  const loc = groundLoc(p);
  return !!loc && !!blazeAt(env, loc);
};

function eliminate(ctx: Ctx, p: Piece) {
  ctx.emit(VEHICLE_BLAZE_EVENT, { vehicle: p.id, hex: hexOfLoc(groundLoc(p)!) });
  if (isCavalry(ctx, p.id)) {
    const horse = horseOf(ctx, p.id)!;
    ctx.emit('piece.eliminated', { id: p.id, reason: 'Cavalry caught in a terrain Blaze (ASLRB B25.4)' });
    if (ctx.state.pieces[horse]?.loc.kind === 'hex' && !Object.values(ctx.state.pieces).some((x) => x.loc.kind === 'hex' && x.tags['cav.horse'] === horse)) ctx.emit('piece.eliminated', { id: horse, reason: 'caught in a terrain Blaze (ASLRB B25.4)' });
    return;
  }
  applyVehicleEffect(ctx, p.id, 'wreck', 'caught in a terrain Blaze (ASLRB B25.4)', { noSurvival: true });
  if (ctx.state.pieces[p.id]?.loc.kind === 'hex') ctx.emit('piece.eliminated', { id: p.id, reason: 'its Burning Wreck removed: its Location is a Blaze (ASLRB B25.4, B25.14, D10.41)', cvp: { side: p.side, vp: 0 } });
}

export const aslVehicleBlazeModule: RuleModule = {
  id: 'asl.vehicleBlaze',
  ref: 'ASLRB B25.4, B25.14, D10.41',
  summary: 'A vehicle or Cavalry in a terrain Blaze must leave in its next friendly MPh or be eliminated (a vehicle a Burning Wreck, removed).',
  requires: ['asl.fire'],
  install(r) {
    r.event<{ vehicle: PieceId; hex: HexId }>({ type: VEHICLE_BLAZE_EVENT, apply() {} });
    r.on<{ loc: LocId }>({
      id: 'asl.vehicleBlaze.caught',
      event: 'asl.fire.blaze',
      handler(ctx, ev) {
        const loc = ev.payload.loc;
        if (levelOfLoc(loc) !== 0) return;
        for (const p of vehiclesOn(ctx, hexOfLoc(loc))) if (p.tags[IN_BLAZE_TAG] === undefined) setTags(ctx, p.id, { [IN_BLAZE_TAG]: phaseKey(ctx) });
      },
    });
    for (const event of ['piece.moved', 'piece.tagged', 'asl.fire.blazeGone', 'turn.phaseEnded'])
      r.on({
        id: `asl.vehicleBlaze.clear.${event}`,
        event,
        handler(ctx) {
          for (const p of Object.values(ctx.state.pieces).sort(byId)) {
            if (p.tags[IN_BLAZE_TAG] === undefined) continue;
            if (p.loc.kind !== 'hex' || isWreck(p) || !vehicleInBlaze(ctx, p) || !mustRideOut(ctx, p)) setTags(ctx, p.id, { [IN_BLAZE_TAG]: null });
          }
        },
      });
    r.on<{ phase: string }>({
      id: 'asl.vehicleBlaze.mphEnd',
      event: 'turn.phaseEnded',
      priority: 1,
      handler(ctx, ev) {
        if (ev.payload.phase !== 'MPh') return;
        const key = phaseKey(ctx);
        for (const p of Object.values(ctx.state.pieces).sort(byId)) {
          const caught = p.tags[IN_BLAZE_TAG];
          if (caught === undefined || caught === key || p.side !== ctx.state.attacker || p.loc.kind !== 'hex' || isWreck(p)) continue;
          if (vehicleInBlaze(ctx, p) && ctx.state.pieces[p.id]?.loc.kind === 'hex') eliminate(ctx, p);
        }
      },
    });
  },
};
