import type { Action, Ctx, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, statics, swHeldBy } from '../common/pieces';
import type { VehicleDef } from '../common/statics';
import { PHASE_DECISION, askPhaseOwner } from '../common/turn';
import { moveInternals, moveState, type MoveState } from '../sk1/movement';
import { pieceOf, setTags } from '../sk1/status';
import { crewCanAct, isAbandoned, isWreck, vehicle, vehicleMgDefId, type VehicleMgKind } from '../sk3/status';
import { rubbleAt } from './rubble';
import { markDisabled } from './vehicleDisabled';

/** The vehicle tag of an immobilized or destroyed trailer (ASLRB C10.41; `asl/trailerToHit.ts`). */
export const TRAILER_IMMOB = 'trailerImmobilized';

/*
 * Trailers (ASLRB C10.4, C10.41; British Vehicle Note 38, the Churchill Crocodile). Full ASL only.
 * - The counter back's "Trailer AF:6" (`trailerAf`) marks a vehicle towing a trailer; its Chapter H entry names the counter it
 *   becomes without it (`trailerOff`).
 * - C10.4 "A vehicle towing a trailer may traverse any terrain permitted were it not towing the trailer [EXC: it may not enter
 *   a building/rubble, nor may it use Reverse Movement or cross an unbreached wall/hedge]" (`vehicle.stepIllegal`,
 *   `vehicle.cannotReverse`; D2.2 "vehicles towing Guns or trailers, may not use Reverse Movement"). No wall or hedge is
 *   breached in the engine, so every one bars it.
 * - D8.21 Bog DRM "+1 Vehicle is towing ordnance or trailer" (`vehicle.bogDrm`).
 * - British Note 38: "The Crocodile's trailer has an AF of 6, and can be instantly disconnected (even if destroyed) by its
 *   non-shocked, non-stunned Inherent crew without need of MP expenditure or losing Motion status. Once the trailer is
 *   disconnected, replace the Crocodile with a Churchill VII counter marked with a BMG Disabled counter; the extra MP gained
 *   can be used immediately if the AFV is otherwise able (and allowed) to do so." `trailer.disconnect`: in its own MPh, before
 *   or during its own move; the counter is replaced (its MGs carried over, the FT gone with the trailer, the BMG Disabled)
 *   and a moving vehicle's MP allowance rises by the difference.
 * - C10.41's To Hit side (the trailer as a target, rear hull hits, a miss by one, its immobilization): `asl/trailerToHit.ts`.
 *   Disconnecting clears its `trailerImmobilized` tag.
 * Not built: a trailer unhooked in Bypass (B31.124).
 */

export const TRAILER_EVENT = 'asl.trailer.disconnected';

/** Whether vehicle `v` tows a trailer (C10.4). */
export const hasTrailer = (env: QueryEnv, v: Piece | undefined): boolean => !!v && vehicle(env, v)?.trailerAf !== undefined;

/** Why `vid` may not disconnect its trailer now (British Note 38), or null. */
export function disconnectIllegal(env: QueryEnv, vid: PieceId): string | null {
  const v = env.state.pieces[vid];
  const d = v && vehicle(env, v);
  if (!v || !d) return 'Not a vehicle';
  if (d.trailerAf === undefined) return 'It tows no trailer';
  if (!d.trailerOff || !statics(env).counters[d.trailerOff.defId]) return 'No counter for it without its trailer';
  if (v.side !== env.state.attacker || env.state.phase !== 'MPh') return 'Only in its own MPh';
  if (v.loc.kind !== 'hex' || isWreck(v)) return 'Not a vehicle on the map';
  if (!crewCanAct(v) || isAbandoned(v)) return 'Only its non-shocked, non-stunned Inherent crew disconnects the trailer (British Vehicle Note 38)';
  if (v.tags['tempCrew'] !== undefined) return 'Only its Inherent crew disconnects the trailer (British Vehicle Note 38)';
  const ms = moveState(env);
  if (ms && ms.units[0] !== vid) return 'Finish moving the current stack first';
  return null;
}

/** British Note 38: the trailer goes; the vehicle becomes `trailerOff.defId`, its weapons carried over. */
function disconnect(ctx: Ctx, v: Piece, d: VehicleDef) {
  const off = d.trailerOff!;
  const nd = statics(ctx).counters[off.defId] as VehicleDef;
  // First, so the log heads the counter changes that follow with the disconnection itself.
  ctx.emit(TRAILER_EVENT, { vehicle: v.id, from: d.id, to: nd.id });
  const kinds: VehicleMgKind[] = ['bmg', 'cmg', 'aamg', 'rmg'];
  for (const w of swHeldBy(ctx.state, v.id).sort(byId)) {
    if (!w.defId.startsWith(`${d.id}.`)) continue;
    const kind = w.defId.slice(d.id.length + 1) as VehicleMgKind;
    const to = kinds.includes(kind) ? vehicleMgDefId(nd.id, kind) : null;
    // The FT and its fuel went with the trailer; a MG the new counter also mounts stays (with its Malfunction).
    if (to && statics(ctx).counters[to]) ctx.emit('piece.replaced', { id: w.id, defId: to, from: w.defId, reason: 'trailer disconnected (British Vehicle Note 38)' });
    else ctx.emit('piece.eliminated', { id: w.id, reason: 'trailer disconnected (British Vehicle Note 38)' });
  }
  ctx.emit('piece.replaced', { id: v.id, defId: nd.id, from: d.id, reason: 'trailer disconnected (British Vehicle Note 38)' });
  // An immobilized or destroyed trailer no longer holds the vehicle (ASLRB C10.41).
  if (v.tags[TRAILER_IMMOB] !== undefined) setTags(ctx, v.id, { [TRAILER_IMMOB]: null });
  // The new counter's MGs it lacked (the Churchill VII's BMG), then Disabled.
  const have = new Set(swHeldBy(ctx.state, v.id).map((w) => w.defId));
  for (const k of kinds) {
    const id = vehicleMgDefId(nd.id, k);
    if ((nd.mg as Record<string, number | undefined>)[k] === undefined || have.has(id) || !statics(ctx).counters[id]) continue;
    ctx.emit('piece.created', { piece: { id: `${v.id}.${k}`, defId: id, side: v.side, loc: { kind: 'held', by: v.id }, tags: {} } });
  }
  for (const k of off.disabled) markDisabled(ctx, v.id, k);
  const ms = moveState(ctx);
  if (ms?.vehicle && ms.units[0] === v.id && nd.mp > d.mp) {
    // "the extra MP gained can be used immediately".
    ctx.emit('sk1.move.state', { state: { ...ms, allowance: { ...ms.allowance, [v.id]: (ms.allowance[v.id] ?? d.mp) + (nd.mp - d.mp) } } satisfies MoveState });
  }
}

export type TrailerAction = Action & { type: 'trailer.disconnect'; vehicle: PieceId };

export const aslTrailersModule: RuleModule = {
  id: 'asl.trailers',
  ref: 'ASLRB C10.4, C10.41',
  summary: 'Trailers: no building, rubble, wall or hedge, no Reverse, +1 Bog DRM; the Crocodile disconnects its trailer at no cost and becomes a Churchill VII with its BMG Disabled.',
  install(r) {
    r.event<{ vehicle: PieceId; from: string; to: string }>({ type: TRAILER_EVENT, apply() {} });
    r.contribute({
      id: 'asl.trailers.step',
      query: 'vehicle.stepIllegal',
      ref: 'ASLRB C10.4',
      layer: 20,
      apply(v, { ms, to }, env) {
        if (v || !hasTrailer(env, env.state.pieces[ms.units[0]!])) return v;
        const map = statics(env).map;
        const h = map.hex(to);
        if ((h && (h.buildingId || h.terrain.startsWith('building') || h.terrain.startsWith('rubble'))) || rubbleAt(env, to)) return 'A vehicle towing a trailer may not enter a building or rubble (ASLRB C10.4)';
        const sides = ms.hex ? ((map.hexside?.(ms.hex, to) as unknown as { kind: string }[] | undefined) ?? []) : [];
        if (sides.some((s) => s.kind === 'wall' || s.kind === 'hedge' || s.kind === 'bocage')) return 'A vehicle towing a trailer may not cross an unbreached wall or hedge (ASLRB C10.4)';
        return null;
      },
    });
    r.contribute({
      id: 'asl.trailers.reverse',
      query: 'vehicle.cannotReverse',
      ref: 'ASLRB C10.4, D2.2',
      apply: (v, { vehicle: id }, env) => v ?? (hasTrailer(env, env.state.pieces[id]) ? 'A vehicle towing a trailer may not use Reverse Movement (ASLRB C10.4, D2.2)' : null),
    });
    r.contribute({
      id: 'asl.trailers.bog',
      query: 'vehicle.bogDrm',
      ref: 'ASLRB D8.21',
      label: '+1 towing a trailer',
      when: ({ vehicle: id }, env) => hasTrailer(env, env.state.pieces[id]),
      apply: (v) => v + 1,
    });
    r.action<TrailerAction>({
      type: 'trailer.disconnect',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh') return [];
        return Object.values(env.state.pieces)
          .filter((p) => p.side === env.state.attacker && hasTrailer(env, p) && !disconnectIllegal(env, p.id))
          .sort(byId)
          .map((p) => ({ type: 'trailer.disconnect' as const, vehicle: p.id }));
      },
      validate: (env, a) => disconnectIllegal(env, a.vehicle),
      resolve(ctx, a) {
        const v = pieceOf(ctx, a.vehicle);
        disconnect(ctx, v, vehicle(ctx, v)!);
        // No MP, no loss of Motion: the same decision is asked again.
        if (moveState(ctx)) {
          moveInternals.reAskMover(ctx);
          return;
        }
        ctx.popDecision();
        askPhaseOwner(ctx, ctx.state.attacker);
      },
    });
  },
};
