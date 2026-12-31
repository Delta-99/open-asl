import type { Action, Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, defOf, isPersonnelDef, statics, swHeldBy } from '../common/pieces';
import { hexOfLoc, isGroundLoc, locKey, locOf } from '../common/location';
import type { IftResult, SwDef, VehicleDef } from '../common/statics';
import { PHASE_DECISION } from '../common/turn';
import { FP, type ApplyResultFn } from '../sk1/fire';
import { knownEnemyAt } from '../sk1/known';
import { MOVE_BEFORE_STEP, moveInternals, moveState, type MoveState, type MoveStepHoldFn, type StepAction } from '../sk1/movement';
import { P as MP, type UnitFn } from '../sk1/morale';
import { T, inMelee, isBroken, isPinned, mmc, pieceOf, setTags, smc } from '../sk1/status';
import { isWoodsRoad, terrainOf } from '../sk1/terrain';
import { inMotion, isWreck, vehicle } from '../sk3/status';
import { isCz } from './concealment';
import { wireKnownTo } from './wire';
import { BOARD_MF, BOARD_MP, afvRidersOf, isRider, placeBeneath } from './passengers';
import { bailOut } from './riders';
// `vehicle.secretBogExempt` (D8.23).
import type {} from './secretBog';

/*
 * Motorcycles (ASLRB D15-D15.7). Full ASL only: no Starter Kit counter is a motorcycle (`VehicleDef.movementType`
 * 'motorcycle', with its `motorcycle` record: size, sidecar, M#, target DRM).
 * - D15.1 "Motorcycles are vehicular because they transport Riders and expend MP (rather than MF) as per the Motorcycle column
 *   of the MP Entrance Cost section of the Terrain Chart": for the terrain of boards t-z that column is the Armored Car's
 *   (Open Ground and orchard 3, grain and brush 4, shellholes 2 + COT, road ½; `asl/vehicleColumns.ts`), except woods,
 *   buildings and rubble: "NA P" (entered only Pushed, below), not the Armored Car's ALL MP.
 * - D15.1 capacity (by the counter's size): three machines "transport a squad and ≤ four SMC", two "a HS or crew and ≤ four
 *   SMC", one "≤ two SMC (≤ three if a sidecar)". D15.4 "A Motorcycle counter may not be moved by an Infantry unit smaller
 *   than that which it can transport (excluding extra SMC)": a squad counter needs a squad aboard, a HS counter a HS or crew
 *   (Q&A to D15.4 & D15.82: a HS may not mount a squad cycle, nor a SMC Push one).
 * - D15.2 "Cycles have no portage capacity. A Sidecar may carry three PP of SW if squad size, two if HS size, and one PP if
 *   SMC size" (the counter's PP; Q&A: no PP beyond it).
 * - D15.3 "Only the Riders of a motorcycle count for stacking purposes"; "The presence of a motorcycle in a hex does not
 *   affect other vehicular entrance or movement costs" (D2.14, D10.2: `vehicle.entryCrowds`).
 * - D15.4 "Motorcycles have no Inherent Driver. To move they must be mounted (placed beneath) or Pushed by Infantry": no
 *   Rider, no start (`vehicle.cannotStart`), and no inherent crew (`vehicle.hasInherentCrew`). Riders are Riders (D6.2), on
 *   the Rider Location `{ kind: 'aboard', by, as: 'rider' }`.
 * - D15.41 "To mount or dismount a motorcycle requires one MF of the Personnel unit's basic four MF allotment plus 1/4 of
 *   the total MP allotment of the motorcycle. The Personnel unit also loses one MF of his basic MF allotment for every 1/4
 *   (FRU) of the motorcycle's total MP allotment which he uses during that MPh. Once a Personnel unit uses all of his basic
 *   MF allotment he cannot be carried farther by the motorcycle—regardless of the number of MP the latter may still have
 *   left unused." Mounting (`move.mountCycle`) is the boarding of `asl/passengers.ts` as a Rider: one MF, the cycle keeping
 *   ¼ of its MP for each MF the Riders have left (with the mount's own ¼ that is the same as ¾ of its MP, less ¼ per MF
 *   spent before). A Rider's basic MF used is the MF it spent before mounting (`boardMf`) plus one per ¼ of the MP the cycle
 *   has spent since (FRU); once that is four, the cycle takes no further step. Dismounting is `pass.unload` (one MF more, ¼
 *   of the MP), refused once it would pass four MF. The D15.41 EX: a leader moves one MF, mounts (one MF, 7 MP of 28), rides
 *   eleven road hexes with Start and Stop (7½ MP: two MF) and, having used all four MF, cannot dismount.
 * - D15.42 "A motorcycle may not use Reverse movement" (D2.2). "A motorcycle pays no MP penalty for entry of a hex
 *   containing a wreck/vehicle, but must pay normal MP costs for Starting, Stopping, and changing VCA."
 * - D15.43 "A motorcycle may not be voluntarily dismounted in the same Location with a Known enemy unit [EXC: in Melee]".
 * - D15.45 "terrain restrictions apply only to entry, not exit".
 * - D15.46 "A motorcycle being ridden into shellholes ... must check for wreck by making a dr. If it rolls a 6, the Rider
 *   breaks and is automatically dismounted at the Base Level of the hex it was attempting to leave ... The wreck result is
 *   implemented prior to the occurrence of Defensive Fire attacks prompted by that MP expenditure. Bail Out does not apply.
 *   The motorcycle is still usable": the dr as it enters a shellhole hex off the road; on a 6 the Riders break, both are put
 *   back in the hex it left, and its move is over.
 * - D15.47 "Motorcycles are not subject to Bog" (D8.23's Bog DR too: `vehicle.secretBogExempt`).
 * - D15.5 "Fire is directed at the Rider of the motorcycle—not at the motorcycle itself and therefore does not cause any
 *   Collateral Attack or Immobilization result. Motorcyclists are considered an Infantry Target Type with no Target Size
 *   modifier ... all fire vs a mounted motorcyclist is subject to a -1 To Hit DRM for ordnance or a -1 IFT DRM for
 *   non-ordnance weapons ... as Riders, motorcyclists are not subject to FFMO/FFNAM" (`asl/trucks.ts` already strips them
 *   from units aboard): an IFT attack on a Location (or on the moving cycle) attacks its Riders, each with its own DRM, and
 *   leaves the machine alone; no Vehicle Target Type shot names a motorcycle.
 * - D15.51 "Any KIA result vs a motorcyclist removes it and the motorcycle from play. Eliminated motorcycles do not create a
 *   wreck".
 * - D15.53 "A motorcycle does not take a MC but motorcyclists must. Should the motorcyclist fail the MC, he must Bail Out if
 *   the motorcycle is currently moving or in Motion ... If the motorcycle is stopped when the Rider breaks, the Rider
 *   automatically dismounts with no further side effects." D15.54 "A Pin result has no effect vs a motorcyclist"; D15.55
 *   "A LLMC/LLTC has no effect vs a motorcyclist" (`morale.exempt`).
 * - D15.6 "Riders mounted on cycles may not attack on the IFT or CCT. Riders mounted on sidecars may attack with half FP as
 *   Mounted Fire ... The only SW use allowed on sidecars is LMG/Thrown DC; a single sidecar would need two SMC Riders to be
 *   able to use a SW" (Q&A to A23.6 & D15.6: no DC as Bounding First Fire from a sidecar). The half FP is the Riders'
 *   Mounted Fire of `asl/prcFire.ts`.
 * - D15.7 "it is not captured like a vehicle—it is Recovered like any SW": a motorcycle of the other side is not mounted.
 */

declare module '@asl/engine' {
  interface QueryCatalog {
    /** Whether the moving `mover` pays the D2.14 MP for `other` in the hex it enters (ASLRB D15.42: a motorcycle neither pays nor causes one). */
    'vehicle.entryCrowds': { ctx: { mover: PieceId; other: PieceId }; value: boolean };
  }
}

export type CycleAction = Action & { type: 'move.mountCycle'; cycle: PieceId };

/** Event: a motorcycle's Wreck Check dr (D15.46). */
export const CYCLE_WRECK_EVENT = 'asl.cycles.wreck';
export interface CycleWreckEvent {
  cycle: PieceId;
  hex: HexId;
  dr: number;
  wrecked: boolean;
}
/** Event: a motorcycle removed with its KIA Riders (D15.51). */
export const CYCLE_REMOVED_EVENT = 'asl.cycles.removed';

/** Whether `d` is a motorcycle (cycle or sidecar, D15.1). */
export const isMotorcycleDef = (d: unknown): d is VehicleDef => !!d && (d as VehicleDef).kind === 'vehicle' && ((d as VehicleDef).movementType === 'motorcycle' || !!(d as VehicleDef).motorcycle);
/** Whether piece `id` is a motorcycle. */
export const isMotorcycle = (env: QueryEnv, id: PieceId | undefined): boolean => {
  const p = id ? env.state.pieces[id] : undefined;
  return !!p && isMotorcycleDef(vehicle(env, p));
};
/** The motorcycle `unit` rides, or null. */
export const cycleOf = (env: QueryEnv, unit: PieceId): Piece | null => {
  const p = env.state.pieces[unit];
  if (!p || !isRider(p)) return null;
  const by = (p.loc as { by: PieceId }).by;
  return isMotorcycle(env, by) ? env.state.pieces[by]! : null;
};
/** Whether `unit` is a motorcyclist (ASLRB D15.1): Infantry Riding a motorcycle. */
export function isMotorcyclist(env: QueryEnv, unit: PieceId): boolean {
  return !!cycleOf(env, unit);
}
/** The Riders of motorcycle `cycle`. */
export const cycleRiders = (env: QueryEnv, cycle: PieceId): Piece[] => afvRidersOf(env, cycle);

const cycleDef = (env: QueryEnv, id: PieceId): VehicleDef => vehicle(env, pieceOf(env, id))!;
const quarterOf = (d: VehicleDef) => d.mp / 4;
/** The MF its Riders spent this MPh before mounting (D15.41): the most of any of them. */
const boardedMf = (env: QueryEnv, cycle: PieceId) => Math.max(0, ...cycleRiders(env, cycle).map((p) => (typeof p.tags[BOARD_MF] === 'number' ? (p.tags[BOARD_MF] as number) : 0)));

/** The basic MF its Riders have used this MPh after the cycle spent `spent` MP (D15.41: one per ¼ of its MP, FRU). */
export function riderMfUsed(env: QueryEnv, cycle: PieceId, spent: number): number {
  return boardedMf(env, cycle) + Math.ceil(spent / quarterOf(cycleDef(env, cycle)) - 1e-9);
}

/** Whether the moving motorcycle's Riders have used all four basic MF: it carries them no farther (D15.41). */
export function ridersSpent(env: QueryEnv, ms: MoveState): boolean {
  const id = ms.units[0];
  if (!ms.vehicle || !id || !isMotorcycle(env, id) || !cycleRiders(env, id).length) return false;
  return riderMfUsed(env, id, ms.spent[id] ?? 0) >= 4;
}

/** The terrain a motorcycle enters only Pushed (Terrain Chart "NA P"; B13.4 "[EXC: Motorcycles must be pushed]"). */
function pushOnly(env: QueryEnv, hex: HexId, alongRoad: boolean): boolean {
  const t = terrainOf(env, hex);
  if (t.id.startsWith('rubble')) return true;
  if (alongRoad) return false;
  return ['woods', 'jungle', 'jungle-light', 'bamboo'].includes(t.id) && !isWoodsRoad(env, hex);
}

/** Why the stack's units may not ride motorcycle `cycleId` once all aboard (D15.1 capacity, D15.2 SW, D15.4 mover size), or null. */
export function cycleLoadIllegal(env: QueryEnv, cycleId: PieceId, riders: Piece[]): string | null {
  const d = cycleDef(env, cycleId);
  const m = d.motorcycle;
  const size = m?.size ?? 3;
  const mmcs = riders.filter((p) => !!mmc(env, p));
  const smcs = riders.filter((p) => !!smc(env, p));
  if (riders.some((p) => !mmc(env, p) && !smc(env, p))) return 'Only Infantry ride a motorcycle (ASLRB D15.1)';
  const name = size === 3 ? 'A squad motorcycle' : size === 2 ? 'A HS motorcycle' : 'A single motorcycle';
  if (mmcs.length > 1) return `${name} carries one MMC (ASLRB D15.1)`;
  const kind = mmcs[0] ? mmc(env, mmcs[0])!.kind : null;
  if (size === 3 && kind !== 'squad') return 'A squad motorcycle is moved only by a squad: no smaller unit may mount it (ASLRB D15.1, D15.4)';
  if (size === 2 && kind !== 'hs' && kind !== 'crew') return kind === 'squad' ? 'A squad does not fit a HS motorcycle (ASLRB D15.1)' : 'A HS motorcycle is moved only by a HS or crew: no SMC alone may mount it (ASLRB D15.1, D15.4)';
  if (size === 1 && kind) return 'A single motorcycle carries only SMC (ASLRB D15.1)';
  const smcCap = size === 1 ? (m?.sidecar ? 3 : 2) : 4;
  if (smcs.length > smcCap) return `${name} carries ≤ ${smcCap} SMC (ASLRB D15.1)`;
  if (size === 1 && !smcs.length) return 'Mount a SMC on a single motorcycle (ASLRB D15.1)';
  const sws = riders.flatMap((p) => swHeldBy(env.state, p.id));
  if (sws.length && !m?.sidecar) return 'A cycle carries no SW: drop them before mounting (ASLRB D15.2)';
  const pp = sws.reduce((n, w) => n + ((defOf(env, w) as SwDef).pp ?? 0), 0);
  const cap = d.pp ?? size;
  if (pp > cap) return `A sidecar carries ${cap} PP of SW: ${pp} PP (ASLRB D15.2)`;
  return null;
}

/** Why the moving stack may not mount motorcycle `cycleId` now (D15.1-D15.41, D15.7, D6.4), or null. */
export function mountCycleIllegal(env: QueryEnv, cycleId: PieceId): string | null {
  if (env.state.phase !== 'MPh') return 'A motorcycle is mounted only in the MPh (ASLRB D15.4)';
  const ms = moveState(env);
  if (!ms || ms.vehicle || !ms.units.length || !ms.hex) return 'Move the Infantry into the motorcycle\'s Location first';
  const v = env.state.pieces[cycleId];
  if (!v || !isMotorcycle(env, cycleId)) return 'Not a motorcycle';
  if (v.side !== env.state.attacker) return 'An enemy motorcycle must be Recovered first, as a SW (ASLRB D15.7)';
  if (v.loc.kind !== 'hex' || locOf(env.state, v) !== locKey({ kind: 'hex', hex: ms.hex, ...(ms.level ? { level: ms.level } : {}), ...(ms.sub ? { sub: ms.sub } : {}) }))
    return 'The motorcycle is not in the moving stack\'s Location (ASLRB D15.41)';
  if (isWreck(v)) return 'A wreck carries no one';
  if (inMotion(v)) return 'The motorcycle is in Motion: it must be stopped to be mounted (ASLRB D6.4)';
  if (v.tags[T.moved]) return 'The motorcycle has already moved this MPh (ASLRB D6.4)';
  if (ms.manhandle || ms.dash || ms.bypass) return 'This stack cannot mount now';
  const units = ms.units.map((u) => pieceOf(env, u)).filter((u) => !isCz(u));
  if (!units.length) return 'Move the Infantry into the motorcycle\'s Location first';
  for (const u of units) {
    if (!isPersonnelDef(defOf(env, u))) return `${u.id} is not Infantry: only Infantry ride a motorcycle (ASLRB D15.1)`;
    const left = moveInternals.remaining(ms, u.id) - (ms.leaderBonus.includes(u.id) ? 2 : 0);
    if (left < 1) return `${u.id} has no MF left to mount (one MF of its basic four, ASLRB D15.41)`;
  }
  return cycleLoadIllegal(env, cycleId, [...cycleRiders(env, cycleId), ...units]);
}

/** Why `units` may not dismount motorcycle `cycleId` now beyond the unloading rules (D15.41, D15.43), or null. */
function dismountIllegal(env: QueryEnv, cycleId: PieceId): string | null {
  const v = pieceOf(env, cycleId);
  const loc = locOf(env.state, v);
  if (loc && !inMelee(env, loc) && knownEnemyAt(env, loc, v.side).length) return 'A motorcycle may not be dismounted in a Location with a Known enemy unit (ASLRB D15.43)';
  const ms = moveState(env);
  const spent = ms?.vehicle && ms.units[0] === cycleId ? (ms.spent[cycleId] ?? 0) : 0;
  const used = riderMfUsed(env, cycleId, spent);
  if (used + 1 > 4) return `The Riders have used ${used} of their four basic MF: dismounting needs one more (ASLRB D15.41)`;
  return null;
}

/**
 * D15.46: the Wreck Check dr of a motorcycle ridden into shellholes off the road, before the step (and the Defensive Fire it
 * would prompt). On a 6 its Riders break and are dismounted in the hex it was leaving, the cycle with them, its move over;
 * the DEFENDER may then fire at them there. True when the step was taken over.
 */
function shellholeWreck(ctx: Ctx, a: StepAction): boolean {
  const ms = moveState(ctx);
  const id = ms?.units[0];
  if (!ms?.vehicle || !id || !isMotorcycle(ctx, id) || !ms.hex || !isGroundLoc(a.to)) return false;
  const to = hexOfLoc(a.to);
  if (!statics(ctx).map.hex(to) || terrainOf(ctx, to).id !== 'shellholes' || moveInternals.roadSideTo(ctx, ms, to)) return false;
  const riders = cycleRiders(ctx, id).map((p) => p.id);
  if (!riders.length) return false;
  const dr = ctx.roll(`Motorcycle Wreck Check dr for ${id}`, 1).total;
  const wrecked = dr === 6;
  ctx.emit(CYCLE_WRECK_EVENT, { cycle: id, hex: to, dr, wrecked } satisfies CycleWreckEvent);
  if (!wrecked) return false;
  // "Bail Out does not apply. The motorcycle is still usable."
  placeBeneath(ctx, pieceOf(ctx, id), riders);
  for (const u of riders) {
    const p = ctx.state.pieces[u];
    if (p && p.loc.kind === 'hex' && !isBroken(p)) ctx.proc<UnitFn>(MP.breakUnit)(ctx, u, 'Motorcycle Wreck Check (ASLRB D15.46)');
  }
  const cur = moveState(ctx);
  if (cur) {
    ctx.emit('sk1.move.state', { state: { ...cur, halted: true, stopped: [...new Set([...(cur.stopped ?? []), ...riders])] } });
    moveInternals.offerFirstFire(ctx);
  }
  return true;
}

export const aslCyclesModule: RuleModule = {
  id: 'asl.cycles',
  ref: 'ASLRB D15-D15.7',
  summary: 'Motorcycles: mounting and dismounting, the Riders\' basic MF, the Motorcycle MP column, and fire at motorcyclists.',
  requires: ['asl.passengers', 'asl.riders'],
  install(r) {
    r.event<CycleWreckEvent>({ type: CYCLE_WRECK_EVENT, apply() {} });
    r.event<{ cycle: PieceId; units: PieceId[] }>({ type: CYCLE_REMOVED_EVENT, apply() {} });

    // D15.41: the Riders' basic four MF, not a leader's six (A4.12), bound the MP the cycle may spend once mounted: ¼ of its
    // MP for each MF they have left after the mount's (the mount's own ¼ MP is part of it).
    r.on<{ vehicle: PieceId; units: PieceId[] }>({
      id: 'asl.cycles.boarded',
      event: 'asl.passengers.boarded',
      handler(ctx, ev) {
        const id = ev.payload.vehicle;
        if (!isMotorcycle(ctx, id)) return;
        const mp = quarterOf(cycleDef(ctx, id)) * Math.max(0, 4 - boardedMf(ctx, id));
        const prev = ctx.state.pieces[id]!.tags[BOARD_MP];
        setTags(ctx, id, { [BOARD_MP]: typeof prev === 'number' ? Math.min(prev, mp) : mp });
      },
    });

    r.action<CycleAction>({
      type: 'move.mountCycle',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const ms = moveState(env);
        if (!ms || ms.vehicle || !ms.hex) return [];
        return Object.values(env.state.pieces)
          .filter((p) => p.side === env.state.attacker && p.loc.kind === 'hex' && p.loc.hex === ms.hex && isMotorcycleDef(vehicle(env, p)) && !mountCycleIllegal(env, p.id))
          .sort(byId)
          .map((p) => ({ type: 'move.mountCycle' as const, cycle: p.id }));
      },
      validate: (env, a) => mountCycleIllegal(env, a.cycle),
      resolve(ctx, a) {
        const ms = moveState(ctx)!;
        // D15.41: one MF in place (FFNAM, A4.6), mounting as Riders as the move ends; the cycle keeps ¼ of its MP per MF left.
        moveInternals.spendInPlace(ctx, ms, 1, { board: a.cycle, boardAs: 'rider', halted: true, stopped: [...new Set([...(ms.stopped ?? []), a.cycle])] } as Partial<MoveState>);
        moveInternals.afterMfExpenditure(ctx);
      },
    });

    const moverIsCycle = (env: QueryEnv, ms: MoveState) => !!ms.vehicle && isMotorcycle(env, ms.units[0]);

    // D15.4: no Inherent Driver, no crew.
    r.contribute({
      id: 'asl.cycles.noCrew',
      query: 'vehicle.hasInherentCrew',
      ref: 'ASLRB D15.4',
      apply: (v, { vehicle: id }, env) => v && !isMotorcycle(env, id),
    });
    // Nor does a riderless motorcycle stay put as a moving vehicle (Delay, a stop): it moves only mounted or Pushed (D15.4).
    r.contribute({
      id: 'asl.cycles.noRiderBegin',
      query: 'vehicle.cannotBegin',
      ref: 'ASLRB D15.4',
      apply: (v, { vehicle: id }, env) => v ?? (isMotorcycle(env, id) && !cycleRiders(env, id).length ? 'A motorcycle has no Inherent Driver: Infantry must mount it to ride it, or Push it (ASLRB D15.4)' : null),
    });
    r.contribute({
      id: 'asl.cycles.noRider',
      query: 'vehicle.cannotStart',
      layer: 1,
      ref: 'ASLRB D15.4',
      apply: (v, { vehicle: id }, env) => {
        if (v || !isMotorcycle(env, id)) return v;
        if (!cycleRiders(env, id).length) return 'A motorcycle has no Inherent Driver: Infantry must mount it to ride it (ASLRB D15.4)';
        const ms = moveState(env);
        if (ms?.vehicle && ms.units[0] === id && ridersSpent(env, ms)) return 'The Riders have used all four basic MF (ASLRB D15.41)';
        return null;
      },
    });
    r.contribute({
      id: 'asl.cycles.noReverse',
      query: 'vehicle.cannotReverse',
      ref: 'ASLRB D15.42, D2.2',
      apply: (v, { vehicle: id }, env) => v ?? (isMotorcycle(env, id) ? 'A motorcycle may not use Reverse movement (ASLRB D15.42)' : null),
    });
    // D15.47.
    r.contribute({ id: 'asl.cycles.noBog', query: 'vehicle.bogIn', layer: 900, ref: 'ASLRB D15.47', apply: (v, { vehicle: id }, env) => v && !isMotorcycle(env, id) });
    r.contribute({ id: 'asl.cycles.noSecretBog', query: 'vehicle.secretBogExempt', ref: 'ASLRB D15.47, D8.23', apply: (v, { vehicle: id }, env) => v || isMotorcycle(env, id) });
    // D15.42, D2.14: neither pays for the vehicles and wrecks of the hex it enters nor counts for another's entry.
    r.contribute({
      id: 'asl.cycles.noCrowding',
      query: 'vehicle.entryCrowds',
      ref: 'ASLRB D15.3, D15.42, D2.14',
      apply: (v, { mover, other }, env) => v && !isMotorcycle(env, mover) && !isMotorcycle(env, other),
    });
    // Terrain Chart "NA P": woods and rubble are Pushed into, never ridden (buildings: no vehicle but a Fully Tracked one).
    r.contribute({
      id: 'asl.cycles.pushOnlyMp',
      query: 'vehicle.terrainMp',
      layer: 50,
      ref: 'ASLRB D15.1, Terrain Chart',
      when: ({ vehicle: id }, env) => isMotorcycle(env, id),
      apply: (v, { hex }, env) => (pushOnly(env, hex, false) ? Infinity : v),
    });
    r.contribute({
      id: 'asl.cycles.stepIllegal',
      query: 'vehicle.stepIllegal',
      layer: 10,
      ref: 'ASLRB D15.1, D15.41, Terrain Chart',
      when: ({ ms }, env) => moverIsCycle(env, ms),
      apply: (v, { ms, to, ignoreMp }, env) => {
        if (!isGroundLoc(to) || !ms.vehicle?.started) return v;
        const h = statics(env).map.hex(to);
        if (h) {
          const alongRoad = !!(ms.hex ?? ms.off) && moveInternals.roadSideTo(env, ms, to);
          if (pushOnly(env, to, alongRoad) || !!h.buildingId || !!terrainOf(env, to).building)
            return 'A motorcycle is not ridden into woods, buildings or rubble: it may only be Pushed there (ASLRB D15.4, Terrain Chart)';
        }
        if (h && wireKnownTo(env, to, env.state.attacker)) return 'A motorcycle may not enter a Wire Location (ASLRB B26.42)';
        if (!ignoreMp && ridersSpent(env, ms)) return 'Its Riders have used all four basic MF: the motorcycle carries them no farther (ASLRB D15.41)';
        return v;
      },
    });
    // D15.41 dismounting: the unloading rules of `asl/passengers.ts` and these.
    r.contribute({
      id: 'asl.cycles.dismount',
      query: 'vehicle.unloadIllegal',
      ref: 'ASLRB D15.41, D15.43',
      apply: (v, { vehicle: id }, env) => v ?? (isMotorcycle(env, id) ? dismountIllegal(env, id) : null),
    });

    // D15.46: the Wreck Check dr entering shellholes, made before the Defensive Fire that entry prompts.
    r.procedure<MoveStepHoldFn>(MOVE_BEFORE_STEP, (next) => (ctx, a) => shellholeWreck(ctx, a) || next!(ctx, a));

    // D15.5: fire is directed at the Riders, never at the machine: no Collateral Attack, no Immobilization, no wreck.
    r.procedure<ApplyResultFn>(FP.applyResult, (next) => (ctx, attack, column, baseFinal, out) => {
      const cycles = attack.targets.filter((u) => isMotorcycle(ctx, u));
      if (!cycles.length || (attack as { collateralOf?: PieceId }).collateralOf) return next!(ctx, attack, column, baseFinal, out);
      const ridersOf = new Map(cycles.map((c) => [c, cycleRiders(ctx, c).map((p) => p.id)]));
      const riders = [...ridersOf.values()].flat();
      const targets = [...new Set([...attack.targets.filter((u) => !cycles.includes(u)), ...riders])].sort();
      const res: Record<PieceId, IftResult> = out;
      if (targets.length) next!(ctx, { ...attack, targets }, column, baseFinal, res);
      // D15.51: a KIA on a motorcyclist removes the motorcycle, with no wreck.
      for (const c of cycles.sort()) {
        const killed = (ridersOf.get(c) ?? []).filter((u) => res[u]?.kind === 'KIA');
        if (!killed.length) continue;
        const v = ctx.state.pieces[c];
        if (!v || v.loc.kind === 'eliminated') continue;
        ctx.emit(CYCLE_REMOVED_EVENT, { cycle: c, units: killed });
        ctx.emit('piece.eliminated', { id: c, reason: 'KIA vs its motorcyclist (ASLRB D15.51)' });
      }
    });

    // D15.5: -1 to fire at a mounted motorcyclist (IFT; the To Hit DRM is the ordnance's).
    r.contribute({
      id: 'asl.cycles.targetDrm',
      query: 'fire.unitDrm',
      ref: 'ASLRB D15.5',
      label: '-1 vs Motorcyclist (ASLRB D15.5)',
      // Fire, not a minefield's attack (B28.3: no DRM).
      when: ({ unit, attack }, env) => !attack.mine && isMotorcyclist(env, unit),
      apply: (v) => v - 1,
    });
    // No Vehicle Target Type shot at a motorcycle: its Riders are an Infantry target (D15.5).
    r.contribute({
      id: 'asl.cycles.noVtt',
      query: 'ordnance.vttTargets',
      layer: 900,
      ref: 'ASLRB D15.5',
      apply: (v, _c, env) => v.filter((id) => !isMotorcycle(env, id)),
    });

    // Q&A to D15.5: a motorcycle is never a CC target or attacker: only its Riders, as Riders (A11.611); cycle Riders do not
    // attack on the CCT (D15.6), so no ATMM either (C13.7 "[EXC: wagon or motorcycle]").
    r.contribute({
      id: 'asl.cycles.ccUnits',
      query: 'cc.units',
      layer: 900,
      ref: 'ASLRB D15.5, D15.6',
      apply: (v, _c, env) => v.filter((id) => !isMotorcycle(env, id)),
    });
    r.contribute({
      id: 'asl.cycles.ccAttack',
      query: 'cc.mayAttack',
      ref: 'ASLRB D15.6',
      apply: (v, { unit }, env) => {
        const c = cycleOf(env, unit);
        return v && !(c && !vehicle(env, c)?.motorcycle?.sidecar);
      },
    });

    // A26.212 "Each vehicle (... but excluding motorcycle ...) is worth one VP": its Riders count as Infantry.
    r.contribute({ id: 'asl.cycles.noVp', query: 'vp.casualty', layer: 900, ref: 'ASLRB A26.212', apply: (v, { unit }, env) => (isMotorcycle(env, unit) ? 0 : v) });

    // D15.54, D15.55: no Pin, PTC or LLMC/LLTC vs a motorcyclist.
    r.contribute({
      id: 'asl.cycles.moraleExempt',
      query: 'morale.exempt',
      ref: 'ASLRB D15.54, D15.55',
      apply: (v, { unit, kind }, env) => v || (kind !== 'hob' && isMotorcyclist(env, unit)),
    });

    // D15.6: cycle Riders do not attack; sidecar Riders fire only a LMG or a Thrown DC, two SMC on a single sidecar.
    r.contribute({
      id: 'asl.cycles.fire',
      query: 'prc.fireRefusal',
      layer: 1,
      ref: 'ASLRB D15.6',
      apply: (v, { unit, mode, sw }, env) => {
        const c = cycleOf(env, unit);
        if (!c) return v;
        const m = vehicle(env, c)?.motorcycle;
        if (!m?.sidecar) return 'Riders mounted on a cycle may not attack (ASLRB D15.6)';
        if (!sw) return v;
        if (v && v !== 'Riders may not use SW (ASLRB D6.22)') return v;
        const t = (defOf(env, pieceOf(env, sw)) as SwDef).type;
        if (t !== 'LMG' && t !== 'DC') return 'The only SW use allowed on sidecars is LMG/Thrown DC (ASLRB D15.6)';
        if (t === 'DC' && mode === 'bounding') return 'No Thrown DC from a sidecar while it moves (ASLRB D15.6, A23.6)';
        if (m.size === 1 && cycleRiders(env, c.id).filter((p) => !!smc(env, p)).length < 2) return 'A single sidecar needs two SMC Riders to use a SW (ASLRB D15.6)';
        return null;
      },
    });

    // D15.53, D15.54: before the Riders' own Bail Out rule (D6.23): a Pin has no effect; a broken motorcyclist Bails Out
    // if his motorcycle is moving or in Motion, else dismounts with no further effect.
    r.afterAction({
      id: 'asl.cycles.after',
      priority: 4,
      run(ctx) {
        const riders = Object.values(ctx.state.pieces).filter((p) => isRider(p) && isMotorcyclist(ctx, p.id)).sort(byId);
        for (const p of riders) if (isPinned(p)) setTags(ctx, p.id, { [T.pinned]: null });
        const broken = riders.filter((p) => isBroken(ctx.state.pieces[p.id]!));
        const byCycle = new Map<PieceId, PieceId[]>();
        for (const p of broken) {
          const c = (p.loc as { by: PieceId }).by;
          byCycle.set(c, [...(byCycle.get(c) ?? []), p.id]);
        }
        for (const [c, us] of [...byCycle].sort((a, b) => a[0].localeCompare(b[0]))) {
          const v = ctx.state.pieces[c]!;
          const ms = moveState(ctx);
          const moving = inMotion(v) || (!!ms?.vehicle && ms.units[0] === c && !ms.vehicle.stopped);
          // D15.53 "if a single machine carrying two SMC receives fire causing one of the two SMC to break, both SMC must Bail Out".
          const single = vehicle(ctx, v)?.motorcycle?.size === 1;
          const all = single && moving ? cycleRiders(ctx, c).map((x) => x.id) : us;
          if (moving) bailOut(ctx, all, 'a motorcyclist broken while his motorcycle moves (ASLRB D15.53)');
          else placeBeneath(ctx, v, us);
        }
      },
    });
  },
};
