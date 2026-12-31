import type { Action, Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, defOf, isPersonnelDef, statics, swHeldBy } from '../common/pieces';
import { hexOfLoc, isGroundLoc, locKey, locOf } from '../common/location';
import type { SwDef, VehicleDef } from '../common/statics';
import { PHASE_DECISION } from '../common/turn';
import { FIRST_FIRE, MOVE_BEFORE_RESUME, MOVE_BEFORE_STEP, MOVE_ENTER, moveInternals, moveState, type MoveEnterFn, type MoveHoldFn, type MoveState, type MoveStepHoldFn, type StepAction } from '../sk1/movement';
import { P as MP, type CheckGroupFn } from '../sk1/morale';
import { T, isBroken, isPinned, mmc, pieceOf, setTags, smc } from '../sk1/status';
import { isWoodsRoad, terrainOf } from '../sk1/terrain';
import { scenarioDate } from '../sk2/ammo';
import { T2 } from '../sk2/status';
import { T3, inMotion, isAbandoned, isImmobile, isWreck, vcaOf, vehicle } from '../sk3/status';
import { isCz } from './concealment';
import { isArmoredCupola } from './dugIn';
import { hexsideKindBetween } from './hexsideTerrain';
import { afvRidersOf, isRider, passengerPpOf, placeBeneath, prcDisembarked } from './passengers';
import { isRubbled } from './rubble';
import { crewNationality, phaseKey } from './vehicleKills';

/*
 * Riders (ASLRB D6.2-D6.24): Personnel transported on the outside of an AFV. Full ASL only: no Starter Kit unit rides.
 * A Rider's Location is `{ kind: 'aboard', by: afv, as: 'rider' }`: where its AFV is, moving with it, in no rule's "units in a
 * Location" (`isAt`), as a Passenger is (`asl/passengers.ts`).
 * - D6.2 "AFV Riders cannot be used until 1942—and even then only by the Russians. In 1943 and thereafter, all nationalities
 *   may use Riders" (the AFV's crew nationality: a Lend-Lease AFV of a Russian side is Russian). "Riders are limited to
 *   tanks (not tankettes), TD, SPA, SPAA, Carriers (limited capacity; 6.81), and Assault Guns" (Chapter H's `riders`:
 *   'class'). "Rider capacity is limited to a maximum of 14 PP (as per 6.1); within those timeframes a vehicle not otherwise
 *   granted Rider capability can carry one SMC as a Rider and the two PP he possesses" ('smcOnly': an AFV outside the
 *   classes; an unarmored vehicle carries no Riders). Rider PP are counted apart from Passenger PP ("Rider PP cannot be
 *   used to satisfy the ammo PP reduction (C10.13)").
 * - D6.4 Riders board as Passengers do: the AFV stopped and not yet moved, one MF from the same Location, the AFV keeping
 *   ¼ of its MP for each MF the boarders have left (`move.ride`, the boarding of `asl/passengers.ts` with `as: 'rider'`).
 *   A20.51: a Guard's prisoners go along "only if the vehicle has sufficient Transport Capacity for them all".
 *   B13.43: "AFV Riders are not allowed in a woods hex [EXC: on a road or IN a stream] even if on a TB".
 * - D6.5 Riders unload as Passengers do (`pass.unload`); D6.9 they roll Survival as Passengers do, and need not Bail Out.
 * - D6.21 "Riders are not allowed while the AFV is moving through (not around via Bypass) woods, orchard, buildings [EXC:
 *   friendly Vehicular-Sized Entrance], rubble, or Water Obstacles or through Bocage [EXC: Breach], unless it is moving
 *   across a road hexside. Should any AFV enter/exit [errata] such terrain with Riders, the Riders must Bail Out in the last
 *   hex occupied prior to that prohibited terrain": before the step, in the hex it leaves. The step waits
 *   (`MOVE_BEFORE_STEP`, `heldStep`) while the DEFENDER may fire at their Bail Out expenditure there (D6.24), then is made
 *   unless that fire has stopped the AFV or barred the step. No board in play has a Vehicular-Sized Entrance, Breach or
 *   Water Obstacle. "A Rider on a turreted AFV must Bail Out if the AFV changes its TCA" (Q&A: relative to its VCA; not
 *   when it turns while spending MP to unload them): the vehicle's `riderTca` holds the turret's offset from the VCA while
 *   it carries Riders; the change Bails them Out the moment it is made, before the shot that turned the turret is resolved.
 *   In the AFV's own MPh the DEFENDER is then offered First Fire at them (`BAIL_FIRE_EXT`) before the mover goes on.
 * - D6.23 "AFV Riders must Bail Out if pinned or broken" (Q&A: a failed MC that does not break does not force it).
 * - D6.24 Bail Out (`bailOut`): never voluntary (Q&A). "for Defensive First Fire purposes the Rider is considered to spend
 *   all remaining (but at least one) MF subject to FFNAM": in its AFV's own move it joins the move's stopped units at the
 *   AFV's Location, a target of the DEFENDER's First Fire there with FFNAM and the AFV's TEM (D9.3 EXC, `riderBailOut` in
 *   `asl/afvCover.ts`), no Hazardous Movement DRM (Q&A). "Any Rider which Bails Out must take a NMC, be placed beneath the
 *   AFV in the AFV's current Location, is unable to move or fire further during that phase, and if unbroken is marked with
 *   either a Prep Fire or Final Fire counter as appropriate" (its side's: the ATTACKER's Prep Fire, the DEFENDER's Final
 *   Fire). "Any SW carried by a Bailing Out Rider is eliminated if the carrying unit breaks or is eliminated prior to or
 *   after Bail Out (errata). Even if the carrying unit does not break ... its SW must be removed from the AFV and checked for
 *   malfunction [dr 1-3 = ok; dr 4-6 = malfunction (or elimination if an X# SW)]" (Q&A: the unit keeps it). "Bailing out into
 *   an enemy-occupied hex is allowed" (a CC counter, D6.5); in Bypass, the CAFP for First Fire (`asl/vbmFire.ts`).
 * Not here: Rider fire (D6.22) and FG (D6.64) are the Passenger-fire rules'; Fanatic Riders (no SSR makes them).
 */

declare module '@asl/engine' {
  interface QueryCatalog {
    /** The Rider PP an AFV may carry (ASLRB D6.2: 14 PP; a Carrier eight, D6.81). */
    'vehicle.riderCapacity': { ctx: { vehicle: PieceId }; value: number };
  }
}

/** Unit tag: the phase it Bailed Out in (ASLRB D6.24): FFNAM and the AFV's TEM for that phase, no Hazardous Movement. */
export const RIDER_BAIL_OUT = 'riderBailOut';
/** Vehicle tag: the turret's offset from the VCA while the AFV carries Riders (ASLRB D6.21; Q&A [K33-ML]). */
export const RIDER_TCA = 'riderTca';
export const BAIL_OUT_EVENT = 'asl.riders.bailOut';
export const BAIL_OUT_SW_EVENT = 'asl.riders.bailOutSw';
export const RIDE_EVENT = 'asl.riders.boarded';
/** The Riders Bailed Out of the moving AFV in its MPh whom the DEFENDER has yet to be offered First Fire at (D6.24); gone once he is. */
export const BAIL_FIRE_EXT = 'asl.riders.bailFire';
const BAIL_FIRE_EVENT = 'asl.riders.bailFire';
interface BailPending {
  vehicle: PieceId;
  units: PieceId[];
}

export interface BailOutEvent {
  vehicle: PieceId;
  units: PieceId[];
  cause: string;
}
export interface BailOutSwEvent {
  unit: PieceId;
  sw: PieceId;
  dr?: number;
  result: 'ok' | 'malfunctioned' | 'eliminated';
}

export type RideAction = Action & { type: 'move.ride'; vehicle: PieceId };

/** The Rider PP an AFV may carry by its Chapter H Rider class (D6.2, D6.81; D17.3's aerosan seven). */
const capacityByClass = (d: VehicleDef): number => (d.riders === 'class' ? 14 : d.riders === 'carrier' ? 8 : d.riders === 'aerosan' ? 7 : d.riders === 'crewOrHs' ? 5 : d.riders === 'smcOnly' ? 2 : 0);
/** `vehicle.riderCapacity`. */
export const riderCapacity = (env: QueryEnv, v: PieceId): number => {
  const d = vehicle(env, pieceOf(env, v));
  return d ? env.query('vehicle.riderCapacity', { vehicle: v }, capacityByClass(d)) : 0;
};

/** The prisoners a Guard takes along (ASLRB A20.5). */
export const prisonersOf = (env: QueryEnv, guard: PieceId): Piece[] => Object.values(env.state.pieces).filter((p) => p.loc.kind === 'guarded' && p.loc.by === guard).sort(byId);

/** The Rider PP an AFV carries now (D6.2, "as per 6.1"). */
export const riderPpAboard = (env: QueryEnv, v: PieceId): number => passengerPpOf(env, afvRidersOf(env, v));

/** Why Riders may not ride `v` at the scenario date (D6.2), or null. */
export function riderDateIllegal(env: QueryEnv, v: Piece, units: Piece[]): string | null {
  const d = vehicle(env, v)!;
  if (d.riders === 'aerosan') return null;
  // A Kettenkrad's crew or HS rides whatever the date (German Vehicle Note 97).
  if (d.riders === 'crewOrHs' && units.length === 1 && ['hs', 'crew'].includes(mmc(env, units[0]!)?.kind ?? '')) return null;
  const { year } = scenarioDate(env);
  if (year === undefined || year >= 1943) return null;
  if (year === 1942 && crewNationality(env, v) === 'ru') return null;
  return year === 1942 ? 'AFV Riders may be used in 1942 only by the Russians (ASLRB D6.2)' : 'No AFV Riders before 1942 (ASLRB D6.2)';
}

/** Whether a woods hex bars Riders (B13.43): woods-like and not on a road. */
const woodsNoRoad = (env: QueryEnv, hex: HexId): boolean => ['woods', 'jungle', 'jungle-light', 'bamboo'].includes(terrainOf(env, hex).id) && !isWoodsRoad(env, hex);

/** Why the moving stack may not ride `vehicleId` now (ASLRB D6.2, D6.4, B13.43, A20.51), or null. */
declare module '@asl/engine' {
  interface QueryCatalog {
    /** Why `vehicle` may carry no Riders now for a rule of its own, or null (a DD tank with screens erect, ASLRB D16.12). */
    'vehicle.rideIllegal': { ctx: { vehicle: PieceId }; value: string | null };
  }
}

export function rideIllegal(env: QueryEnv, vehicleId: PieceId): string | null {
  if (env.state.phase !== 'MPh') return 'Infantry mount an AFV only in the MPh (ASLRB D6.4)';
  const ms = moveState(env);
  if (!ms || ms.vehicle || !ms.units.length) return 'Move the Infantry into the AFV\'s Location first';
  const v = env.state.pieces[vehicleId];
  const d = v && vehicle(env, v);
  if (!v || !d) return 'Not a vehicle';
  if (v.side !== env.state.attacker) return 'Not your vehicle';
  if (isArmoredCupola(env, v)) return 'An Armored Cupola can hold no other unit—even a SMC—than its inherent Infantry crew (ASLRB D9.51)';
  if (d.unarmored) return 'Riders ride only on the outside of an AFV (ASLRB D6.2)';
  const own = env.query('vehicle.rideIllegal', { vehicle: vehicleId }, null);
  if (own) return own;
  if (!d.riders || d.riders === 'motorcycle' || capacityByClass(d) === 0) return 'This vehicle carries no Riders (ASLRB D6.2)';
  if (v.loc.kind !== 'hex' || !ms.hex || locOf(env.state, v) !== moveLoc(ms)) return 'The AFV is not in the moving stack\'s Location (ASLRB D6.4)';
  if (isWreck(v)) return 'A wreck carries no one';
  if (isAbandoned(v)) return 'The vehicle is Abandoned (ASLRB D5.4)';
  if (inMotion(v)) return 'The AFV is in Motion: it must be stopped to embark Riders (ASLRB D6.4)';
  if (v.tags[T.moved]) return 'The AFV has already moved this MPh: it may not move before its Riders load (ASLRB D6.4)';
  if (ms.manhandle || ms.dash || ms.bypass) return 'This stack cannot mount now';
  if (woodsNoRoad(env, v.loc.hex)) return 'AFV Riders are not allowed in a woods hex unless on a road (ASLRB B13.43)';
  // A concealed stack's "?" counter moves with it but mounts nothing: its units mount, and keep or lose their "?" as when
  // they load (A12.2; Q&A to A12., A12.2 & D6.).
  const units = ms.units.map((u) => pieceOf(env, u)).filter((u) => !isCz(u));
  if (!units.length) return 'Move the Infantry into the AFV\'s Location first';
  for (const u of units) {
    if (!isPersonnelDef(defOf(env, u))) return `${u.id} is not Personnel: only Infantry ride (ASLRB D6.2)`;
    const left = moveInternals.remaining(ms, u.id) - (ms.leaderBonus.includes(u.id) ? 2 : 0);
    if (left < 1) return `${u.id} has no MF left to mount (one MF, ASLRB D6.4; no leader MF bonus, A4.12)`;
  }
  const dated = riderDateIllegal(env, v, units);
  if (dated) return dated;
  const riders = afvRidersOf(env, vehicleId);
  const going = [...units, ...units.flatMap((u) => prisonersOf(env, u.id))];
  if (d.riders === 'smcOnly') {
    // "one SMC as a Rider and the two PP he possesses".
    if (riders.length || units.length !== 1 || !smc(env, units[0]!) || going.length !== 1) return 'This AFV may carry only one SMC as a Rider (ASLRB D6.2)';
    const pp = swHeldBy(env.state, units[0]!.id).reduce((n, w) => n + (defOf(env, w) as SwDef).pp, 0);
    if (pp > 2) return `A SMC Rider takes only the two PP he possesses: ${pp} PP (ASLRB D6.2)`;
    return null;
  }
  const room = riderCapacity(env, vehicleId) - riderPpAboard(env, vehicleId);
  const smcAboard = riders.filter((p) => smc(env, p)).length;
  const need = passengerPpOf(env, going, smcAboard);
  if (need > room) return `Not enough Rider room: ${need} PP to mount${going.length > units.length ? ' (with the prisoners, ASLRB A20.51)' : ''}, ${Math.max(0, room)} of ${riderCapacity(env, vehicleId)} PP free (ASLRB D6.2)`;
  return null;
}

const moveLoc = (ms: MoveState) => (ms.hex ? locKey({ kind: 'hex', hex: ms.hex, ...(ms.level ? { level: ms.level } : {}), ...(ms.sub ? { sub: ms.sub } : {}) }) : null);

/** The terrain a Rider may not be carried through (D6.21): woods, orchard, buildings, rubble (Water Obstacles: none on the boards). */
function ridersBarredIn(env: QueryEnv, hex: HexId): boolean {
  const map = statics(env).map;
  if (!map.hex(hex)) return false;
  const t = terrainOf(env, hex);
  if (['woods', 'jungle', 'jungle-light', 'bamboo', 'orchard'].includes(t.id)) return true;
  if (map.hex(hex)?.buildingId || t.id.startsWith('building') || t.building) return true;
  return t.id.startsWith('rubble') || isRubbled(env, hex);
}

/** Whether an AFV stepping from `from` to `to` (not in Bypass) must shed its Riders first (D6.21, B9.5). */
export function stepBarsRiders(env: QueryEnv, from: HexId, to: HexId): boolean {
  const map = statics(env).map;
  if (!map.hex(to) && !map.offboardHex(to)) return false;
  // "unless it is moving across a road hexside".
  if (map.roadHexside?.(from, to)) return false;
  if (hexsideKindBetween(env, from, to) === 'bocage') return true;
  return ridersBarredIn(env, to) || ridersBarredIn(env, from);
}

/** The turret's offset from the VCA (D6.21; Q&A [K33-ML]). */
const turretOffset = (env: QueryEnv, v: Piece): number | null => {
  const d = vehicle(env, v);
  if (!d || d.turret === 'NT' || !d.turret) return null;
  const tca = (v.tags[T2.ca] as number | undefined) ?? vcaOf(v);
  return (((tca - vcaOf(v)) % 6) + 6) % 6;
};

/** D6.21: the vehicle's TCA has just changed against its hull: its Riders Bail Out now. */
function tcaChanged(ctx: Ctx, vid: PieceId) {
  const v = ctx.state.pieces[vid];
  if (!v || v.tags[RIDER_TCA] === undefined) return;
  const off = turretOffset(ctx, v);
  if (off === null || off === v.tags[RIDER_TCA]) return;
  setTags(ctx, v.id, { [RIDER_TCA]: null });
  const riders = afvRidersOf(ctx, v.id).map((p) => p.id);
  if (riders.length) bailOut(ctx, riders, 'its AFV changed its TCA (ASLRB D6.21)');
}

/**
 * D6.24: `units` (Riders of one AFV) Bail Out: beneath the AFV, a NMC each, their SW kept, dropped or lost, marked as having
 * fired (if unbroken), unable to move or fire further this phase. In the AFV's own move, a target of the DEFENDER's First
 * Fire at its Location (FFNAM).
 */
export function bailOut(ctx: Ctx, units: PieceId[], cause: string) {
  const riders = units.map((u) => ctx.state.pieces[u]).filter((p): p is Piece => isRider(p));
  if (!riders.length) return;
  const vid = (riders[0]!.loc as { by: PieceId }).by;
  const v = pieceOf(ctx, vid);
  if (v.loc.kind !== 'hex') return;
  bailOutFrom(ctx, vid, riders.map((p) => p.id), cause, (c, ids) => placeBeneath(c, v, ids, false), { disembark: true });
}

/**
 * The Bail Out of `units` from `from` (D6.24), for any mount that has them Bail Out (Riders of an AFV here; full ASL Cavalry
 * from its Horse, A13.6; motorcyclists from their machine, D15.53): `place` puts them in its Location, then a NMC each, their
 * SW kept, malfunctioned or eliminated by a dr, marked as having fired (if unbroken), unable to move or fire further this
 * phase; in the vehicle's own move, a target of the DEFENDER's First Fire there (FFNAM). `disembark`: they leave a vehicle
 * and so enter its Location's A-P minefield (B28.43); Cavalry is in its Location already.
 */
export function bailOutFrom(ctx: Ctx, from: PieceId, units: PieceId[], cause: string, place: (ctx: Ctx, ids: PieceId[]) => void, opts: { disembark?: boolean } = {}) {
  const vid = from;
  const ids = [...units].sort();
  if (!ids.length) return;
  const wasBroken = new Set(ids.filter((u) => isBroken(pieceOf(ctx, u))));
  const sws = new Map(ids.map((u) => [u, swHeldBy(ctx.state, u).sort(byId).map((w) => w.id)]));
  ctx.emit(BAIL_OUT_EVENT, { vehicle: vid, units: ids, cause } satisfies BailOutEvent);
  place(ctx, ids);
  const mph = ctx.state.phase === 'MPh';
  for (const u of ids) setTags(ctx, u, { [RIDER_BAIL_OUT]: phaseKey(ctx) });
  ctx.proc<CheckGroupFn>(MP.checkGroup)(ctx, ids, { kind: 'MC', mod: 0, reason: 'Bail Out NMC (ASLRB D6.24)' });
  for (const u of ids) {
    const p = ctx.state.pieces[u];
    const gone = !p || p.loc.kind === 'eliminated';
    const broken = !gone && isBroken(p);
    for (const w of sws.get(u) ?? []) {
      const sw = ctx.state.pieces[w];
      if (!sw || sw.loc.kind === 'eliminated') continue;
      if (gone || broken || wasBroken.has(u)) {
        ctx.emit('piece.eliminated', { id: w, reason: 'SW of a Rider broken or eliminated Bailing Out (ASLRB D6.24)' });
        ctx.emit(BAIL_OUT_SW_EVENT, { unit: u, sw: w, result: 'eliminated' } satisfies BailOutSwEvent);
        continue;
      }
      const dr = ctx.roll(`Bail Out SW check for ${w}`, 1).total;
      if (dr <= 3) {
        ctx.emit(BAIL_OUT_SW_EVENT, { unit: u, sw: w, dr, result: 'ok' } satisfies BailOutSwEvent);
        continue;
      }
      if ((defOf(ctx, sw) as SwDef).x !== undefined) {
        ctx.emit('piece.eliminated', { id: w, reason: 'X# SW malfunctioned Bailing Out (ASLRB D6.24)' });
        ctx.emit(BAIL_OUT_SW_EVENT, { unit: u, sw: w, dr, result: 'eliminated' } satisfies BailOutSwEvent);
      } else {
        setTags(ctx, w, { [T.malf]: true });
        ctx.emit(BAIL_OUT_SW_EVENT, { unit: u, sw: w, dr, result: 'malfunctioned' } satisfies BailOutSwEvent);
      }
    }
    if (gone) continue;
    // "unable to move or fire further during that phase, and if unbroken is marked with either a Prep Fire or Final Fire
    // counter as appropriate".
    const attacker = p!.side === ctx.state.attacker;
    setTags(ctx, u, { ...(!broken ? { [T.fire]: attacker ? 'prep' : 'final' } : {}), ...(mph && attacker ? { [T.moved]: true } : {}) });
  }
  // B28.43: into an A-P minefield, as if entering the hex for the first time (after the Bail Out NMC, Q&A to B13.4211 & B28.61).
  if (opts.disembark) prcDisembarked(ctx, vid, ids.filter((u) => ctx.state.pieces[u]?.loc.kind === 'hex'));
  // In the AFV's own move: the DEFENDER may fire at them there, at this expenditure (FFNAM). Noted apart from the move's
  // state, which the action under way (a turret turn, a Bounding First Fire shot) may still write over.
  const ms = moveState(ctx);
  const left = ids.filter((u) => ctx.state.pieces[u]?.loc.kind === 'hex');
  if (mph && ms?.vehicle && ms.units[0] === vid && left.length) {
    const was = bailPending(ctx);
    ctx.emit(BAIL_FIRE_EVENT, { pending: { vehicle: vid, units: [...new Set([...(was?.vehicle === vid ? was.units : []), ...left])].sort() } });
    joinStopped(ctx);
  }
}

/** The Riders who Bailed Out of the moving AFV that the DEFENDER has not yet been offered First Fire at (D6.24). */
const bailPending = (env: QueryEnv) => env.state.ext[BAIL_FIRE_EXT] as BailPending | undefined;

/** Put the pending Bailed-Out Riders among the moving stack's units stopped in its Location (First Fire targets there). */
function joinStopped(ctx: Ctx) {
  const pend = bailPending(ctx);
  const ms = moveState(ctx);
  if (!pend || !ms?.vehicle || ms.units[0] !== pend.vehicle) return;
  const v = ctx.state.pieces[pend.vehicle];
  const here = pend.units.filter((u) => {
    const p = ctx.state.pieces[u];
    return !!p && !!v && p.loc.kind === 'hex' && v.loc.kind === 'hex' && locOf(ctx.state, p) === locOf(ctx.state, v);
  });
  const stopped = ms.stopped ?? [];
  if (here.some((u) => !stopped.includes(u))) ctx.emit('sk1.move.state', { state: { ...ms, stopped: [...new Set([...stopped, ...here])] } });
}

/** The DEFENDER's First Fire question at the Bail Out expenditure of the moving AFV's Riders (D6.24), as the mover would go on. */
function offerBailFire(ctx: Ctx) {
  if (!bailPending(ctx)) return false;
  joinStopped(ctx);
  ctx.emit(BAIL_FIRE_EVENT, { pending: null });
  if (!moveState(ctx)) return false;
  moveInternals.offerFirstFire(ctx);
  return true;
}

/** Hold the moving AFV's step into (or out of) terrain barred to its Riders: they Bail Out first, in the hex it leaves (D6.21, D6.24). */
function riderStepHold(ctx: Ctx, a: StepAction): boolean {
  const ms = moveState(ctx);
  const vid = ms?.vehicle ? ms.units[0] : undefined;
  if (!ms || !vid || !ms.hex || ms.bypass || a.bypass || !isGroundLoc(a.to)) return false;
  const riders = afvRidersOf(ctx, vid).map((p) => p.id);
  if (!riders.length || !stepBarsRiders(ctx, ms.hex, hexOfLoc(a.to))) return false;
  bailOut(ctx, riders, 'its AFV moves through terrain barred to Riders (ASLRB D6.21)');
  const cur = moveState(ctx);
  if (!cur) return false;
  ctx.emit('sk1.move.state', { state: { ...cur, heldStep: a } });
  if (!offerBailFire(ctx)) moveInternals.offerFirstFire(ctx);
  return true;
}

/** After the DEFENDER's say at the Bail Out: the held step, unless his fire stopped the AFV or now bars it (D6.21). */
function resumeHeldStep(ctx: Ctx): boolean {
  const ms = moveState(ctx);
  if (!ms?.heldStep) return false;
  const { heldStep: a, ...rest } = ms;
  ctx.emit('sk1.move.state', { state: rest });
  const cur = moveState(ctx)!;
  const vid = cur.vehicle ? cur.units[0] : undefined;
  if (!vid || cur.halted || cur.vehicle?.ending || cur.vehicle?.stopped || isImmobile(pieceOf(ctx, vid)) || moveInternals.stepActionRefusal(ctx, a)) return false;
  moveInternals.step(ctx, a);
  return true;
}


/** D6.23: of `units`, the Riders pinned or broken Bail Out (a failed MC that does not break does not force it). */
export function bailOutIfForced(ctx: Ctx, units: PieceId[], cause: string) {
  const forced = units.map((u) => ctx.state.pieces[u]).filter((p): p is Piece => !!p && isRider(p) && (isPinned(p) || isBroken(p)));
  const byVehicle = new Map<PieceId, PieceId[]>();
  for (const p of forced) {
    const by = (p.loc as { by: PieceId }).by;
    byVehicle.set(by, [...(byVehicle.get(by) ?? []), p.id]);
  }
  for (const [, us] of [...byVehicle].sort((a, b) => a[0].localeCompare(b[0]))) bailOut(ctx, us, cause);
}

export const aslRidersModule: RuleModule = {
  id: 'asl.riders',
  ref: 'ASLRB D6.2-D6.24, B13.43, A20.51',
  summary: 'Riders: riding on the outside of an AFV, their limits, and Bailing Out.',
  requires: ['asl.passengers'],
  install(r) {
    r.event<BailOutEvent>({ type: BAIL_OUT_EVENT, apply() {} });
    r.event<BailOutSwEvent>({ type: BAIL_OUT_SW_EVENT, apply() {} });
    r.event<{ pending: BailPending | null }>({
      type: BAIL_FIRE_EVENT,
      apply(d, p) {
        if (p.pending) d.ext[BAIL_FIRE_EXT] = p.pending;
        else delete d.ext[BAIL_FIRE_EXT];
      },
    });

    r.action<RideAction>({
      type: 'move.ride',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const ms = moveState(env);
        if (!ms || ms.vehicle || !ms.hex) return [];
        return Object.values(env.state.pieces)
          .filter((p) => p.side === env.state.attacker && p.loc.kind === 'hex' && p.loc.hex === ms.hex && !!vehicle(env, p)?.riders && !rideIllegal(env, p.id))
          .sort(byId)
          .map((p) => ({ type: 'move.ride' as const, vehicle: p.id }));
      },
      validate: (env, a) => rideIllegal(env, a.vehicle),
      resolve(ctx, a) {
        const ms = moveState(ctx)!;
        // As boarding (D6.4): one MF in place, the AFV a First Fire target for it, not a moving one; they mount as the move ends.
        moveInternals.spendInPlace(ctx, ms, 1, { board: a.vehicle, boardAs: 'rider', halted: true, stopped: [...new Set([...(ms.stopped ?? []), a.vehicle])] } as Partial<MoveState>);
        moveInternals.afterMfExpenditure(ctx);
      },
    });

    // D6.24: "for Defensive First Fire purposes the Rider is considered to spend all remaining (but at least one) MF subject
    // to FFNAM": at First Fire in its AFV's move (whose attack, at a vehicle, carries none), each Bailed-Out Rider has it;
    // FFMO never (Q&A [K33] to A4.6: Riders are not FFMO).
    r.contribute({
      id: 'asl.riders.bailFfnam',
      query: 'fire.unitDrm',
      ref: 'ASLRB D6.24',
      label: '-1 FFNAM (Bailing Out, D6.24)',
      when: ({ attack, unit }, env) => attack.mode === 'first' && !!attack.moving?.vehicle && !attack.residual && env.state.pieces[unit]?.tags[RIDER_BAIL_OUT] === phaseKey(env),
      apply: (v) => v - 1,
    });

    // D6.21: before an AFV carrying Riders steps into (or out of) barred terrain, they Bail Out in the hex it leaves, and the
    // DEFENDER may fire at them there before the step is made (D6.24).
    r.procedure<MoveStepHoldFn>(MOVE_BEFORE_STEP, (next) => (ctx, a) => riderStepHold(ctx, a) || next!(ctx, a));
    r.procedure<MoveHoldFn>(MOVE_BEFORE_RESUME, (next) => (ctx) => offerBailFire(ctx) || resumeHeldStep(ctx) || next!(ctx));
    // An entry made other than by a step (a module moving the AFV itself): they Bail Out as it enters.
    r.procedure<MoveEnterFn>(MOVE_ENTER, (next) => (ctx, ms, to, cost, woods, extra) => {
      const vid = ms.vehicle ? ms.units[0] : undefined;
      if (vid && ms.hex && !ms.bypass && afvRidersOf(ctx, vid).length && stepBarsRiders(ctx, ms.hex, hexOfLoc(to))) {
        bailOut(ctx, afvRidersOf(ctx, vid).map((p) => p.id), 'its AFV moves through terrain barred to Riders (ASLRB D6.21)');
        const now = moveState(ctx) ?? ms;
        return next?.(ctx, now, to, cost, woods, extra);
      }
      return next?.(ctx, ms, to, cost, woods, extra);
    });

    // D6.21: the turret turned against the hull sheds the Riders the moment it turns, before any shot it turned for.
    r.on<{ id: PieceId; tags: Record<string, unknown> }>({
      id: 'asl.riders.tca',
      event: 'piece.tagged',
      handler(ctx, ev) {
        const t = ev.payload.tags;
        if (T2.ca in t || T3.vca in t) tcaChanged(ctx, ev.payload.id);
      },
    });
    r.on<{ gun: PieceId }>({ id: 'asl.riders.tcaFire', event: 'sk2.gun.ca', handler: (ctx, ev) => tcaChanged(ctx, ev.payload.gun) });

    // Once an action is over: Riders pinned or broken by any cause Bail Out (D6.23); the turret record follows the Riders;
    // a Bail Out in the AFV's own MPh gives the DEFENDER his First Fire at it, unless he is being asked already (D6.24).
    r.afterAction({
      id: 'asl.riders.after',
      priority: 5,
      run(ctx) {
        const all = Object.values(ctx.state.pieces).filter((p) => isRider(p)).sort(byId);
        bailOutIfForced(ctx, all.map((p) => p.id), 'pinned or broken (ASLRB D6.23)');
        const carriers = new Set(Object.values(ctx.state.pieces).filter((p) => isRider(p)).map((p) => (p.loc as { by: PieceId }).by));
        for (const v of Object.values(ctx.state.pieces).filter((p) => p.tags[RIDER_TCA] !== undefined || carriers.has(p.id)).sort(byId)) {
          if (!carriers.has(v.id) || isWreck(v)) {
            if (v.tags[RIDER_TCA] !== undefined) setTags(ctx, v.id, { [RIDER_TCA]: null });
            continue;
          }
          const off = turretOffset(ctx, v);
          if (off === null) continue;
          if (v.tags[RIDER_TCA] === undefined) setTags(ctx, v.id, { [RIDER_TCA]: off });
        }
        if (!bailPending(ctx)) return;
        joinStopped(ctx);
        const top = ctx.state.decisions[ctx.state.decisions.length - 1];
        // The mover was asked again already: the DEFENDER first. Being asked for First Fire already, he has them as targets.
        if (top?.kind === PHASE_DECISION && top.owner === ctx.state.attacker) offerBailFire(ctx);
        else if (top?.kind === FIRST_FIRE || !moveState(ctx)) ctx.emit(BAIL_FIRE_EVENT, { pending: null });
      },
    });

    // The Bail Out record lasts for the phase it was made in.
    r.on({
      id: 'asl.riders.phaseEnd',
      event: 'turn.phaseEnded',
      handler(ctx) {
        for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags[RIDER_BAIL_OUT] !== undefined).sort(byId)) setTags(ctx, p.id, { [RIDER_BAIL_OUT]: null });
        if (bailPending(ctx)) ctx.emit(BAIL_FIRE_EVENT, { pending: null });
      },
    });
  },
};
