import type { PieceId, RuleModule } from '@asl/engine';
import { CHECK_HELD_EVENT, allMpOpen } from '../sk3/vehicleMove';
import { moveInternals, moveState, type VehicleMoveState } from '../sk1/movement';
import { pieceOf, setTags } from '../sk1/status';
import { T3, moverDef } from '../sk3/status';

/*
 * Vehicle Minimum Move (ASLRB D2.15), full ASL only. The Starter Kit's (SK4 3.3.2) allows it whenever the hex costs more than
 * the MP left; full ASL:
 * - "A Mobile vehicle may attempt to move just one hex per MPh into permissible terrain if the MP Entry cost of that hex is >
 *   the vehicle's printed MP allotment": judged against the printed allotment, not the MP left, and into any terrain the
 *   vehicle may enter (woods, buildings, rubble included).
 * - "... moving into the new hex while expending all its MP allotment (other than any towing MP/any starting MP required in the
 *   hex being exited)": it has spent nothing else this MPh (`allMpOpen`: the start MP at most) and pays all it has left.
 * - "making any Bog DR required for normal entry of that hex": the Bog Check of the hex, but the Minimum Move is no half-MP
 *   entry (Q&A [K33] to D2.15, D2.24 & D8.21: no +3 into woods; a stone building's +4 still applies), `sk3/vehicleMove.ts`.
 * - "(if still Mobile) being placed under a Motion counter": no free stop, no ESB after it (D2.7 "other than a Minimum Move
 *   which must end in Motion", `asl/esb.ts`).
 * - "VCA change ... prohibited to a vehicle during a MPh in which it attempts a Minimum Move": none made before it, none after
 *   (`VehicleMoveState.minimumMove`). One-Lane bridges and Sunken Lanes: no such terrain on the boards.
 * - "See 2.24 for Reverse Minimum Move": the Reverse entry cost (D2.21) is the one judged, so a Reverse step into a hex costing
 *   more than the allotment is a Reverse Minimum Move.
 * - "A vehicle which stalls (e.g., German Vehicle Listing Notes F and H, and Russian Note M in Chapter H) while attempting to
 *   start may not claim a Minimum Move during that Player Turn": the `stalled` tag (Player Turn). German Note H (`stallOn12`):
 *   "Each time a Panther G or Jagdpanther expends one MP to start, its owner must make a DR; if a 12 is rolled, the AFV has
 *   stalled and has not actually begun to move. The owner must then immediately make another DR, which equals the total number
 *   of Delay MP (including one MP to stop, but excluding the MP expended to start) ... Should a Stall result in more Delay MP
 *   being expended than the AFV has available, the AFV is considered to have expended its entire MP allotment in Delay."
 *   Note F (Hetzer/Marder stall on Mechanical Reliability) has no counter in the set.
 */

export const aslVehicleMinimumMoveModule: RuleModule = {
  id: 'asl.vehicleMinimumMove',
  ref: 'ASLRB D2.15, D2.24; German Vehicle Note H',
  summary: 'Vehicle Minimum Move into a hex costing more than the printed MP allotment, Bog terrain included; Note H stalls.',
  requires: ['sk1.status'],
  install(r) {
    r.contribute({
      id: 'asl.vehicle.minimumMove',
      query: 'vehicle.minimumMove',
      ref: 'ASLRB D2.15',
      apply(_v, { ms, cost }, env) {
        const v = ms.vehicle as VehicleMoveState | undefined;
        if (!v) return false;
        const p = pieceOf(env, ms.units[0]!);
        const d = moverDef(env, p);
        if (!d || p.tags[T3.stalled] === true) return false;
        const left = moveInternals.remaining(ms, p.id);
        return cost > d.mp && left > 0 && ms.hexesEntered === 0 && !v.turned && allMpOpen(ms);
      },
    });

    // German Vehicle Note H: a DR on each start MP; 12 stalls it.
    r.on<{ vehicle: PieceId; kind: string; mp: number }>({
      id: 'asl.vehicle.noteH',
      event: 'sk3.vehicle.move',
      handler(ctx, ev) {
        const { vehicle: id, kind, mp } = ev.payload;
        if ((kind !== 'start' && kind !== 'restart') || mp !== 1) return;
        const p = ctx.state.pieces[id];
        const d = p && moverDef(ctx, p);
        if (!d?.stallOn12 || d.redMp) return;
        // Platoon Movement: one Stall DR for the platoon at the end of the Impulse (ASLRB D14.21).
        if (ctx.query('vehicle.checksHeld', { vehicle: id }, false)) {
          ctx.emit(CHECK_HELD_EVENT, { vehicle: id, kind: 'stall' });
          return;
        }
        const roll = ctx.roll(`Stall DR for ${id} (German Vehicle Note H)`);
        if (roll.total !== 12) {
          ctx.emit('sk3.vehicle.reliability', { vehicle: id, dr: roll.dice as [number, number], result: 'ok' });
          return;
        }
        const ms = moveState(ctx);
        if (!ms?.vehicle) return;
        const wasted = ctx.roll(`Stall: Delay MP wasted by ${id}`).total;
        const left = moveInternals.remaining(ms, id);
        const spend = Math.min(wasted, left);
        setTags(ctx, id, { [T3.stalled]: true });
        ctx.emit('sk3.vehicle.reliability', { vehicle: id, dr: roll.dice as [number, number], result: 'stall', wasted });
        moveInternals.spendInPlace(ctx, ms, spend, { ...(left - spend <= 0 ? { halted: true } : {}), vehicle: { ...ms.vehicle, started: false, stopped: true, sinceTurret: ms.vehicle.sinceTurret + spend, turretTurned: false } });
      },
    });
  },
};
