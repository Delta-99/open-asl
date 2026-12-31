import type { Ctx, PieceId, RuleModule, SideId } from '@asl/engine';
import { byId } from '../common/pieces';
import { noteOriginalDr } from '../common/dice';
import type { IftResult } from '../common/statics';
import { markRouted, ROUT_START_SIDE, type RoutStartSideFn } from '../sk1/rout';
import { T, pieceOf, setTags } from '../sk1/status';
import { T3, isAbandoned, isWreck, vehicle, vehicleHasCrew } from '../sk3/status';
import { OT_PINNED } from '../sk3/openTopped';
import { VS, crewMoraleOf, haltMover, stopTags, type CrewResultFn } from '../sk3/vehicleStatus';
import { forceAbandon } from './crewCarryover';
import { forcePassengerRouts } from './passengers';

/*
 * Unprotected crews (ASLRB D5.311): "The Inherent crew ... of a vehicle receiving fire ... through an unarmored Target
 * Facing/Aspect ... is Vulnerable even if BU, and receives no (or a reduced) CE DRM. Consequently the crew is not
 * susceptible to Stun/Recall from such an attack; it is instead subject to PTC/MC/K/KIA results. If it breaks it must rout
 * from the vehicle using normal Infantry rout procedures [EXC: it expends all its initial-RtPh MF to be placed beneath the
 * vehicle]. The vehicle automatically Stops (no Stop MP is spent) when its crew breaks. If the crew routs or is eliminated,
 * the vehicle is marked with an Abandoned counter."
 *
 * - The attacks that come through an unarmored facing call `crewTakesResult` with `exposed: 'unprotected'` (the A7.308
 *   and D.8 Collateral paths of `asl/trucks.ts`: an unarmored vehicle, a Partially Armored AFV's open facing, an OT AFV
 *   under Air Bursts). The Starter Kit has no such attack and keeps its Stun/STUN (SK4 7.7).
 * - The crew checks as Infantry: a failed PTC pins it; an MC whose Final DR equals its Morale pins it (A7.8); a failed MC
 *   breaks it (`crewBroken`, the vehicle Stops; A10.3: one already broken suffers Casualty Reduction instead); an Original
 *   12 (A10.31), a K (Casualty Reduction) or a KIA eliminates it, as Casualty Reduction eliminates a crew (A7.302), and the
 *   vehicle is Abandoned. A pinned crew carries the Open-Topped pin's penalties (`otPinned`: Case D +2, MG halved, no
 *   Intensive Fire; A7.82), gone as the Player Turn ends.
 * - A broken crew still inside can do nothing (`crewCanAct`), must stay BU (D5.33 EXC) and adds +1 to its Crew Survival DR
 *   (D5.6). At its side's next RtPh it always takes counter form beneath the vehicle, broken under DM, its rout spent
 *   there; the vehicle is Abandoned (D5.311, A10.5's MF for "placed beneath").
 * - A14.3 Sniper vs the Inherent crew of an unarmored vehicle or a Partially Armored AFV: dr 1 breaks it, dr 2 pins it
 *   (`breakCrew`, `pinCrew`); D5.311's "[EXC: Sniper attack]" leaves the Sniper's own lines in force.
 */

/** Events: the crew of a vehicle broke inside it, was pinned, or was eliminated, by `by` (D5.311, A14.3). */
export const CREW_BROKEN_EVENT = 'asl.crew.broken';
export const CREW_PINNED_EVENT = 'asl.crew.pinned';
export const CREW_KILLED_EVENT = 'asl.crew.eliminated';
/** The broken crew of `vehicle` took counter form beneath it in its RtPh (D5.311): `crew` is the new counter. */
export const CREW_ROUTED_OUT_EVENT = 'asl.crew.routedOut';

const VP_CREW = 2; // A26.211: "Each squad or crew is worth two VP"; A26.213: whether in counter form or inherently present.

/** A vehicle whose Inherent crew is broken inside it (D5.311). */
export const isCrewBroken = (p: { tags: Record<string, unknown> }) => p.tags[T3.crewBroken] === true;

/** The crew of `vehicleId` is eliminated (K, KIA, Casualty Reduction): the vehicle is Abandoned, with no crew counter (D5.311). */
export function killCrew(ctx: Ctx, vehicleId: PieceId, by: string) {
  const v = pieceOf(ctx, vehicleId);
  setTags(ctx, vehicleId, { [T3.abandoned]: true, [T3.crewBroken]: null, [T3.ce]: null, [OT_PINNED]: null, ...stopTags(ctx, v) });
  haltMover(ctx, vehicleId);
  ctx.emit(CREW_KILLED_EVENT, { vehicle: vehicleId, by });
  ctx.emit('sk1.casualty', { unit: vehicleId, side: v.side, kind: 'eliminated', defId: v.defId, vp: VP_CREW, turn: ctx.state.turn, phase: ctx.state.phase, reason: `${by}: its crew` });
}

/** The crew of `vehicleId` breaks inside it (a failed MC, Sniper dr 1); one already broken is eliminated (A10.3, A14.3). */
export function breakCrew(ctx: Ctx, vehicleId: PieceId, by: string) {
  const v = pieceOf(ctx, vehicleId);
  if (isCrewBroken(v)) return killCrew(ctx, vehicleId, by);
  setTags(ctx, vehicleId, { [T3.crewBroken]: true, [T3.ce]: null, [OT_PINNED]: null, ...stopTags(ctx, v) });
  haltMover(ctx, vehicleId);
  ctx.emit(CREW_BROKEN_EVENT, { vehicle: vehicleId, by });
}

/** The crew of `vehicleId` is pinned (a failed PTC, an MC passed on its Morale, Sniper dr 2; A7.8, A7.82); no effect on a broken one. */
export function pinCrew(ctx: Ctx, vehicleId: PieceId, by: string) {
  const v = pieceOf(ctx, vehicleId);
  if (isCrewBroken(v) || v.tags[OT_PINNED] === true) return;
  setTags(ctx, vehicleId, { [OT_PINNED]: true });
  ctx.emit(CREW_PINNED_EVENT, { vehicle: vehicleId, by });
}

/** D5.311: the crew attacked through an unarmored Target Facing/Aspect takes the IFT result as Infantry. */
export function unprotectedCrewResult(ctx: Ctx, vehicleId: PieceId, res: IftResult, reason: string, afterRoll?: (dice: readonly number[]) => number) {
  const p = pieceOf(ctx, vehicleId);
  if (isWreck(p) || isAbandoned(p) || !vehicleHasCrew(ctx, vehicleId)) return;
  const morale = crewMoraleOf(ctx, vehicleId);
  switch (res.kind) {
    case 'none':
      return;
    case 'KIA':
    case 'K':
      killCrew(ctx, vehicleId, `${reason}: ${res.kind} on the unprotected crew`);
      return;
    case 'PTC': {
      if (isCrewBroken(p)) return;
      const roll = ctx.roll(`PTC for the crew of ${vehicleId}`);
      noteOriginalDr(ctx, roll, 'TC', p.side, vehicleId);
      const passed = roll.total <= morale;
      ctx.emit('sk3.vehicle.check', { vehicle: vehicleId, kind: 'PTC', dr: roll.dice as [number, number], morale, passed, reason });
      if (!passed) pinCrew(ctx, vehicleId, `${reason}: pinned crew`);
      return;
    }
    case 'NMC':
    case 'MC': {
      const roll = ctx.roll(`${res.n ? `${res.n}MC` : 'NMC'} for the crew of ${vehicleId}`);
      noteOriginalDr(ctx, roll, 'MC', p.side, vehicleId);
      const mod = (res.n ?? 0) + (afterRoll?.(roll.dice) ?? 0);
      const final = roll.total + mod;
      const passed = final <= morale;
      ctx.emit('sk3.vehicle.check', { vehicle: vehicleId, kind: 'MC', dr: roll.dice as [number, number], mod, morale, passed, reason });
      if (roll.total === 12) killCrew(ctx, vehicleId, `${reason}: an Original 12 on the crew's MC (Casualty Reduction)`);
      else if (!passed) breakCrew(ctx, vehicleId, `${reason}: the crew failed its MC`);
      else if (final === morale) pinCrew(ctx, vehicleId, `${reason}: the crew pinned`);
      return;
    }
  }
}

/** At the start of `side`'s RtPh, each of its vehicles' broken crews takes counter form beneath it, broken under DM (D5.311). */
function routOut(ctx: Ctx, side: SideId): boolean {
  const vs = Object.values(ctx.state.pieces)
    .filter((p) => p.side === side && p.loc.kind === 'hex' && isCrewBroken(p) && !!vehicle(ctx, p))
    .sort(byId);
  for (const v of vs) {
    const crew = forceAbandon(ctx, v.id, 'rout', { [T.broken]: true, [T.dm]: true });
    if (!crew) continue;
    markRouted(ctx, crew);
    ctx.emit(CREW_ROUTED_OUT_EVENT, { vehicle: v.id, crew });
  }
  return vs.length > 0;
}

export const aslUnprotectedCrewModule: RuleModule = {
  id: 'asl.unprotectedCrew',
  ref: 'ASLRB D5.311',
  summary: 'A crew attacked through an unarmored Target Facing takes PTC/MC/K/KIA as Infantry: it breaks inside, routs out beneath the vehicle at its RtPh, and the vehicle is Abandoned.',
  requires: ['asl.towing', 'asl.crewCarryover'],
  install(r) {
    r.event<{ vehicle: PieceId; by: string }>({ type: CREW_BROKEN_EVENT, apply() {} });
    r.event<{ vehicle: PieceId; by: string }>({ type: CREW_PINNED_EVENT, apply() {} });
    r.event<{ vehicle: PieceId; by: string }>({ type: CREW_KILLED_EVENT, apply() {} });
    r.event<{ vehicle: PieceId; crew: PieceId }>({ type: CREW_ROUTED_OUT_EVENT, apply() {} });
    r.procedure<CrewResultFn>(VS.crewResult, (next) => (ctx, vehicleId, res, reason, exposed, afterRoll) =>
      exposed === 'unprotected' ? unprotectedCrewResult(ctx, vehicleId, res, reason, afterRoll) : next!(ctx, vehicleId, res, reason, exposed, afterRoll),
    );
    // After the RtPh's own start (its rout state), so that the crew's rout is recorded; then the broken Passengers of the
    // vehicles it Abandoned rout beneath them too (D6.1).
    r.procedure<RoutStartSideFn>(ROUT_START_SIDE, (next) => (ctx, side) => {
      next?.(ctx, side);
      if (routOut(ctx, side)) forcePassengerRouts(ctx, side);
    });
  },
};
