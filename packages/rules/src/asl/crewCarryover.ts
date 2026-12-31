import type { Ctx, PieceId, RuleModule } from '@asl/engine';
import { pieceOf, setTags } from '../sk1/status';
import { T3, vehicle } from '../sk3/status';
import { freshId } from './freshId';
import { ABANDON_EVENT, ABANDONED_TURN, CREW_ENTERED } from './towing';
import { releaseSmcCrew } from './smcCrew';
import { IMMOB_TC_EVENT, vehicleCrewDef } from './vehicleKills';
import { prcDisembarked } from './passengers';

/*
 * What a crew takes with it out of its vehicle, and back into another (ASLRB D5.34, D5.341, D5.311).
 *
 * - D5.34: "The '+1' counter remains on the AFV until the AFV is Abandoned, at which point it remains on the crew counter to
 *   signify its lessened vehicular capabilities in case it should re-crew another vehicle. The +1 counter has no other effect
 *   on the unit while outside a vehicle." At every Abandonment (D5.41 voluntary, D5.5 a failed Immobilization TC, D5.311 a
 *   broken crew's rout, D5.341 a Recalled AFV that cannot leave) the vehicle's Stun (a fresh one too: it would have become
 *   the "+1" as the Player Turn ended) moves to the crew counter as `stunPlus1`; it comes back as the vehicle's "+1" when
 *   that crew enters a vehicle (D5.42). Survival from a wreck is no Abandonment: the counter stays with the wreck. Recall
 *   and its STUN stay with the vehicle's former crew only as the "+1" (D5.341: "its crew is no longer obliged to leave").
 * - D5.341: "A bogged/immobilized Recalled AFV must be Abandoned instead; its crew is no longer obliged to leave the board,
 *   but may not re-crew that AFV": `noRecrew` (the vehicle's id) on the crew counter, read by `reenterIllegal`.
 */

/** The crew counter's "+1" Stun counter, carried out of an Abandoned vehicle (D5.34). */
export const STUN_PLUS1 = 'stunPlus1';
/** The vehicle this crew counter may never re-crew (D5.341: Abandoned as a bogged/immobilized Recalled AFV). */
export const NO_RECREW = 'noRecrew';

/** Why a crew left its vehicle without choosing to: its D5.311 rout, or a Recalled AFV that cannot leave (D5.341). */
export type ForcedAbandon = 'rout' | 'recall';

/**
 * Put `vehicleId`'s Inherent crew beneath it as a vehicular crew counter and mark the vehicle Abandoned, not by the crew's
 * choice (D5.311, D5.341): no weapon is Removed (D5.5's "A crew thus forced to leave its vehicle may not Remove ... any
 * weapons"), and none is destroyed (D5.411: only a voluntary Abandonment). `tags` go on the crew counter.
 */
export function forceAbandon(ctx: Ctx, vehicleId: PieceId, forced: ForcedAbandon, tags: Record<string, unknown> = {}): PieceId | null {
  const v = pieceOf(ctx, vehicleId);
  const defId = vehicleCrewDef(ctx, v);
  if (v.loc.kind !== 'hex' || !vehicle(ctx, v)) return null;
  // A SMC crew comes out himself, as he entered (A21.22; Q&A to A21.22, D5.4 & D5.6).
  const smcs = releaseSmcCrew(ctx, v, tags);
  if (smcs.length) {
    setTags(ctx, v.id, { [T3.abandoned]: true, [ABANDONED_TURN]: true, [T3.ce]: null, [T3.crewBroken]: null });
    ctx.emit(ABANDON_EVENT, { vehicle: v.id, crew: smcs[0]!, forced });
    prcDisembarked(ctx, v.id, smcs);
    return smcs[0]!;
  }
  if (!defId) {
    // No crew counter for the nationality in this counter set: the crew leaves, with no counter to show it.
    setTags(ctx, v.id, { [T3.abandoned]: true, [ABANDONED_TURN]: true, [T3.ce]: null, [T3.crewBroken]: null });
    return null;
  }
  const id = freshId(ctx, `${v.side}.crew`);
  const loc = { kind: 'hex' as const, hex: v.loc.hex, ...('level' in v.loc && v.loc.level !== undefined ? { level: v.loc.level } : {}) };
  ctx.emit('piece.created', { piece: { id, defId, side: v.side, loc, tags } });
  setTags(ctx, v.id, { [T3.abandoned]: true, [ABANDONED_TURN]: true, [T3.ce]: null, [T3.crewBroken]: null });
  ctx.emit(ABANDON_EVENT, { vehicle: v.id, crew: id, forced });
  prcDisembarked(ctx, v.id, [id]);
  return id;
}

/** Move the vehicle's Stun "+1" (and its Recall) onto the crew counter that has just left it (D5.34, D5.341). */
function carryOut(ctx: Ctx, vehicleId: PieceId, crew: PieceId | undefined) {
  const v = ctx.state.pieces[vehicleId];
  if (!v || !crew || !ctx.state.pieces[crew] || v.tags[T3.stun] === undefined) return;
  setTags(ctx, crew, { [STUN_PLUS1]: true });
  setTags(ctx, vehicleId, { [T3.stun]: null, [T3.stunRecall]: null, [T3.recall]: null });
}

export const aslCrewCarryoverModule: RuleModule = {
  id: 'asl.crewCarryover',
  ref: 'ASLRB D5.34, D5.341',
  summary: 'An Abandoned vehicle\'s Stun "+1" stays on its crew counter, and returns to the vehicle that crew re-crews; a crew forced out of its Recalled AFV may not re-crew it.',
  requires: ['asl.towing', 'asl.vehicleKills'],
  install(r) {
    r.on<{ vehicle: PieceId; crew: PieceId }>({ id: 'asl.crewCarryover.abandon', event: ABANDON_EVENT, handler: (ctx, ev) => carryOut(ctx, ev.payload.vehicle, ev.payload.crew) });
    r.on<{ vehicle: PieceId; crew?: PieceId }>({ id: 'asl.crewCarryover.tc', event: IMMOB_TC_EVENT, handler: (ctx, ev) => carryOut(ctx, ev.payload.vehicle, ev.payload.crew) });
    r.on<{ crew: PieceId; vehicle: PieceId }>({
      id: 'asl.crewCarryover.recrew',
      event: CREW_ENTERED,
      handler(ctx, ev) {
        const crew = ctx.state.pieces[ev.payload.crew];
        if (crew?.tags[STUN_PLUS1] !== true) return;
        setTags(ctx, ev.payload.vehicle, { [T3.stun]: 'plus1' });
        setTags(ctx, crew.id, { [STUN_PLUS1]: null });
      },
    });
  },
};
