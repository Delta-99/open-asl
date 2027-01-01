import { cubeEquals, type Action, type Ctx, type HexId, type Piece, type PieceId, type QueryEnv, type RuleModule, type SideId } from '@asl/engine';
import { isFireTargetFor, redactUnseenMembers } from '../sk1/known';
import { byId, hexOf, ruleRef, statics, swHeldBy, vehiclesInHex } from '../common/pieces';
import { PHASE_DECISION, askPhaseOwner } from '../common/turn';
import { hexOfLoc, isGroundLoc, type LocId, type SubLoc } from '../common/location';
import { mpText } from '../common/mpText';
import type { VehicleDef } from '../common/statics';
import {
  MOVE_ENTER,
  MOVE_ENTERED,
  MOVE_FINISH,
  moveInternals,
  moveState,
  type MoveEnterFn,
  type MoveEnteredFn,
  type MoveFinishFn,
  type MoveState,
  type VehicleMoveState,
} from '../sk1/movement';
import { T, fireMarker, isGoodOrder, pieceOf, setTags } from '../sk1/status';
import { inSmoke, isRoadHex, isWoodsRoad, smoke58Counters, smoke58Markers, terrainOf } from '../sk1/terrain';
import { SPINES, arcNeighbours, caChangeDrm, pieceArcChange, pieceCovers, pieceNearestSpine, spineChange } from '../sk2/arc';
import { levelOf } from '../sk2/elevation';
import { T2 } from '../sk2/status';
import { OP, simpleShots, woodsBuildingOrRubble, type OrdnanceFireFn, type OrdnancePauseFn, type OrdnanceResumeFn, type OrdnanceShot } from '../sk2/ordnance';
import { T3, TCA_TURN, abandonedReason, firePhaseKeyOf, crewBrokenReason, crewCanAct, inMotion, isBogged, isCe, isImmobile, isMobile, isAbandoned, isMovingTarget, isWreck, moverDef, moverVca, smokeDispenser, stunWord, tcaOf, vcaOf, vehicle } from './status';
import { applyVehicleEffect } from './vehicleStatus';
import { installRecall } from './recall';
import { enemyAfvStopBar } from './enemyAfvHex';

/*
 * Vehicle movement (SK4 3.3.2, 7.6, 1.1.1 MP costs). A vehicle rides in the SK1 move state
 * (`MoveState.vehicle`), so Defensive First Fire, Residual FP, "no more shots than MP spent here"
 * and exiting work as for Infantry. What is the vehicle's own: the start and stop MP, Delay, the
 * Vehicle Covered Arc it must move within and turns at a cost, the free turret turn, MP costs by
 * terrain, Bog Checks in woods and buildings, Mechanical Reliability (and the Russian Note M stall),
 * Motion at the end of the move, CE/BU, and the one-vehicle-per-hex rule at the end of the MPh.
 */

declare module '@asl/engine' {
  interface QueryCatalog {
    /** The MP `vehicle` pays per road hexside along a road (SK4 1.1.1: ½, 1 if Buttoned Up); full ASL wagons 1 (ASLRB D12.1). */
    'vehicle.roadRate': { ctx: { vehicle: PieceId }; value: number };
    /** The MP `vehicle` pays to start or stop (SK4 3.3.2: 1); full ASL wagons none (ASLRB D12.1). */
    'vehicle.startStopMp': { ctx: { vehicle: PieceId; kind: 'start' | 'stop' }; value: number };
    /**
     * The MP `vehicle` pays to enter a hex `levels` higher whose COT is `cost` (`road`: along a road), the Starter Kit's
     * answer being the default; full ASL wagons pay double the COT (ASLRB D12.1).
     */
    'vehicle.uphillMp': { ctx: { vehicle: PieceId; cost: number; levels: number; road: boolean }; value: number };
    /** Whether `vehicle` may end its MPh in Motion for no MP (full ASL wagons, ASLRB D12.1); no in the Starter Kit. */
    'vehicle.freeMotion': { ctx: { vehicle: PieceId }; value: boolean };
    /** A DRM to the colored dr of a Bog Removal attempt (SK4 7.6: none). Full ASL: an Armor Leader's leadership (ASLRB D3.44, D8.3). */
    'vehicle.bogRemovalDrm': { ctx: { vehicle: PieceId }; value: number };
    /** Why `vehicle` may not turn its turret in its MPh though it has the MP (none in the Starter Kit; full ASL, an AFV assisting a Bog Removal and the one it assists, ASLRB D8.3), or null. */
    'vehicle.turretRefusal': { ctx: { vehicle: PieceId }; value: string | null };
    /** Why a vehicle may never be Crew Exposed (full ASL: an unarmored vehicle, ASLRB D5.3), or null; never in the Starter Kit. */
    'vehicle.cannotCe': { ctx: { vehicle: PieceId }; value: string | null };
    /** Why a vehicle may never be Buttoned Up (full ASL: a Carrier, ASLRB D6.84), or null; never in the Starter Kit. */
    'vehicle.cannotBu': { ctx: { vehicle: PieceId }; value: string | null };
    /**
     * Whether the vehicle makes a Mechanical Reliability DR as it starts: its red MP number (SK4 3.3.2). Full ASL: also one
     * manned by another nationality's vehicular crew, which takes the red MP penalties (ASLRB A21.22, D2.51).
     */
    'vehicle.redMp': { ctx: { vehicle: PieceId }; value: boolean };
    /** Why a vehicle may not start (or restart) moving now, or null. */
    /** `withPlatoon`: asked for the start of its platoon's move (full ASL, ASLRB D14.2), which a member's own refusal to move alone leaves out. */
    'vehicle.cannotStart': { ctx: { vehicle: PieceId; withPlatoon?: boolean }; value: string | null };
    /** Why the attacker's vehicle may not begin its MPh where it stands now, after the Starter Kit's own tests (none there), or null. */
    'vehicle.cannotBegin': { ctx: { vehicle: PieceId }; value: string | null };
    /**
     * The parts of a vehicle's smoke usage DRM, were it to use its dispenser now (`target`: a Smoke Mortar's hex): +1 BU, +2 an
     * sM fired moving, the Hindrance to an sM's hex, Case A to turn the turret to it (SK4 7.5; ASLRB D13.32). Empty when none.
     */
    'vehicle.smokeDrms': { ctx: { vehicle: PieceId; target?: HexId; tca?: number; kind?: string }; value: SmokeDrms };
    /** Why a vehicle may never change its VCA, whatever the phase (a dug-in AFV by SSR), or null. Immobilization is checked apart. */
    'vehicle.cannotTurn': { ctx: { vehicle: PieceId }; value: string | null };
    /** Why a vehicle may never attempt Motion Status (a dug-in AFV by SSR), or null. Mobility is checked apart. */
    'vehicle.cannotAttemptMotion': { ctx: { vehicle: PieceId }; value: string | null };
    /**
     * Whether the moving units were in the vehicle's LOS earlier in this MPh, before they last entered it (ASLRB D2.401).
     * The Starter Kit checks only the start of the Player Turn (SK4 3.3.2.1): false.
     */
    'vehicle.motionSeenEarlier': { ctx: { vehicle: PieceId; ms: MoveState }; value: boolean };
    /**
     * Bog Check DRM for a vehicle entering `hex` (SK4 7.6; `halfMp`: it spent half its MP to enter woods/a building). Full ASL
     * `crossing`: the check is for crossing a wall/hedge/bocage hexside from `hex` into that hex (ASLRB B9.4, B9.54), so only
     * the DRM of the vehicle itself apply, none of the terrain entered. The Starter Kit never sets it.
     */
    'vehicle.bogDrm': { ctx: { vehicle: PieceId; hex: HexId; halfMp: boolean; crossing?: HexId }; value: number };
    /** The dr a Motion Status attempt by `vehicle` must make now: MF/MP the mover has spent in its LOS this MPh (SK4 3.3.2.1). */
    'vehicle.motionMp': { ctx: { vehicle: PieceId }; value: number };
    /** MP for `vehicle` to enter `hex` by its terrain, off a road and outside a building (an SSR may change it, S28 wetland). */
    'vehicle.terrainMp': { ctx: { vehicle: PieceId; hex: HexId; /** Full ASL: the Location entered when not the hex's ground (beneath a bridge, ASLRB B6.4). */ loc?: LocId }; value: number };
    /** Why the moving vehicle may not stop, Delay or end its move while it could go on (a Recalled AFV, SK4 7.10), or null. */
    'vehicle.mustMoveOn': { ctx: { ms: MoveState }; value: string | null };
    /**
     * MP a vehicle pays to enter `hex` (from `from`, when it comes from a hex on the map) on top of its COT, by road or not:
     * full ASL's Wire (ASLRB B26.43) and plowed road hexsides (E3.7331); a hexside crossed on the way (a hedge).
     * 0 in the Starter Kit.
     */
    'vehicle.extraMp': { ctx: { vehicle: PieceId; hex: HexId; from?: HexId; /** Full ASL: the step is along a hexside in VBM (ASLRB D2.3). */ vbm?: boolean }; value: number };
    /**
     * Whether `side`'s vehicles may end the MPh sharing a hex: no in the Starter Kit ("each side may have only one
     * non-wrecked vehicle in each hex at the end of the MPh", SK4 3.3.2); full ASL allows it with penalties (ASLRB A5.2).
     */
    'vehicle.overstackAllowed': { ctx: { side: SideId }; value: boolean };
    /** Whether entering `hex` (`turn`: changing VCA in it) calls for a Bog Check; the Starter Kit's woods, buildings and rubble (full ASL adds Wire, B26.43, D8.21). */
    'vehicle.bogIn': { ctx: { vehicle: PieceId; hex: HexId; turn: boolean }; value: boolean };
    /**
     * MP for `vehicle` to enter `hex` where the terrain query is not asked: an offboard hex (`offboard`), a road hex along the
     * road where the road rate does not apply (`roadOg`, the Open Ground rate), and the road rate itself (`road`). The
     * Starter Kit's values are the default: Fully Tracked 1, Armored Car 3; ½ MP along a road, 1 if Buttoned Up (SK4 1.1.1).
     */
    'vehicle.columnMp': { ctx: { vehicle: PieceId; hex: HexId; kind: 'offboard' | 'roadOg' | 'road' }; value: number };
    /** The MP a vehicle pays for the vehicles and wrecks already in the hex it enters (`others`; SK4 3.3.2, ASLRB D2.14). */
    'vehicle.crowdMp': { ctx: { vehicle: PieceId; hex: HexId; others: PieceId[] }; value: number };
    /**
     * The hexspine whose two hexes the moving vehicle may enter (SK4 3.3.2: its VCA); full ASL Reverse Movement turns it to
     * the rear Target Facing (ASLRB D2.22).
     */
    'vehicle.moveSpine': { ctx: { ms: MoveState }; value: number };
    /** The moving vehicle's whole cost to enter `to` before a Minimum Move or a declaration (full ASL multiplies it in Reverse, ASLRB D2.21). */
    'vehicle.stepEntryCost': { ctx: { ms: MoveState; to: HexId }; value: number };
    /**
     * Whether the moving vehicle's step into `to`, whose whole entry cost is `cost`, is a Minimum Move at all the MP it has left
     * (SK4 3.3.2: one hex, its first, no VCA change made, the cost above the MP left, not into woods/building/rubble); full ASL
     * judges it by the printed MP allotment and lets it into Bog terrain (ASLRB D2.15).
     */
    'vehicle.minimumMove': { ctx: { ms: MoveState; to: HexId; cost: number }; value: boolean };
    /** Whether a VCA change is announced one hexspine at a time, each its own expenditure (full ASL, ASLRB D2.11). */
    'vehicle.turnPerSpine': { ctx: { vehicle: PieceId }; value: boolean };
    /**
     * Whether the moving vehicle's CE counter placed or removed in its MPh reopens the DEFENDER's First Fire (and a
     * Residual FP attack) on its preceding MP expenditure (full ASL, ASLRB D5.33). The Starter Kit (SK4 3.3.2) is silent: no.
     */
    'vehicle.ceChangeFire': { ctx: { vehicle: PieceId }; value: boolean };
    /**
     * The MP the moving vehicle pays to change its VCA by `spines` hexspines in `hex` (SK4 3.3.2: one per hexspine, two in
     * woods or a building, `cost`). Full ASL: an amphibian in a Water Obstacle pays them as amphibious MP (ASLRB D16.2).
     */
    /**
     * The most hexspines a vehicle may change its VCA by at once outside its MPh (a Motion attempt, a turn to fire, the end
     * of a fire phase): any (3) in the Starter Kit; full ASL an Aerosan one (ASLRB D17.25).
     */
    /** Whether a vehicle never takes a Bog Check: none in the Starter Kit; full ASL an Aerosan (ASLRB D17.24). */
    'vehicle.bogExempt': { ctx: { vehicle: PieceId }; value: boolean };
    'vehicle.maxHullTurn': { ctx: { vehicle: PieceId }; value: number };
    /** Why the moving vehicle may not change its VCA by `spines` now, for a rule of its own (full ASL Aerosans, ASLRB D17.25), or null. */
    'vehicle.moveTurnIllegal': { ctx: { vehicle: PieceId; spines: number }; value: string | null };
    'vehicle.turnMp': { ctx: { vehicle: PieceId; hex: HexId | null; spines: number; cost: number }; value: number };
    /**
     * The MP a turret change during the MPh needs since the last one (SK4 3.3.2 "woods or building": 2, else 1); full ASL
     * D3.12 adds rubble and spares the road of a Woods-Road hex.
     */
    'vehicle.turretTurnMp': { ctx: { vehicle: PieceId; hex: HexId; trail: readonly { hex: HexId }[] }; value: number };
    /**
     * Whether `vehicle` is in (or entering) Vehicular Bypass of `hex` rather than its obstacle (full ASL, ASLRB D2.3): no Bog
     * Check for the obstacle, no all-MP or Minimum Move entry, the turret turned for one MP (D3.12). Never in the Starter Kit.
     */
    'vehicle.inBypass': { ctx: { vehicle: PieceId; hex: HexId }; value: boolean };
    /** Why the moving vehicle may not change its VCA to hexspine `vca` now; the default is the Starter Kit's answer (SK4 3.3.2). */
    'vehicle.turnRefusal': { ctx: { ms: MoveState; vehicle: PieceId; vca: number }; value: string | null };
    /** Why the moving vehicle may not end its move now, before the Starter Kit's own tests (full ASL: mid Bypass VCA change, ASLRB D2.33). */
    'vehicle.endIllegal': { ctx: { ms: MoveState }; value: string | null };
    /** Why the moving vehicle may not dispense smoke in its MPh now, before the Starter Kit's own tests; none in the Starter Kit. */
    'vehicle.mphSmokeIllegal': { ctx: { vehicle: PieceId }; value: string | null };
    /** MP costs of moves other than a step into an adjacent hex the moving vehicle could still make (full ASL VBM, ASLRB D2.3); none in the Starter Kit. */
    'vehicle.otherStepCosts': { ctx: { ms: MoveState; /** Only the ways into this hex. */ to?: HexId }; value: number[] };
    /**
     * A drm to a Motion attempt's dr (ASLRB D2.401): none in the Starter Kit (SK4 3.3.2.1). Full ASL: +1 for a lone radioless
     * AFV (D14.23), the number of AFV of a platoon (D14.211).
     */
    'vehicle.motionDrm': { ctx: { vehicle: PieceId }; value: number };
    /**
     * The vehicles one Motion attempt is made for (the asking vehicle among them); the Starter Kit: itself alone. Full ASL: the
     * AFV of a platoon, one dr for all, triggered by a unit in the LOS of any one of them (ASLRB D14.211).
     */
    'vehicle.motionGroup': { ctx: { vehicle: PieceId }; value: PieceId[] };
    /**
     * The Motion attempt `vehicle` would make now, as its owner is offered it: the vehicles it is made for (`vehicle` first;
     * one attempt for all, ASLRB D14.211), the dr it must make (`mp`) and the drm to it. Null when it may not attempt.
     */
    'vehicle.motionOffer': { ctx: { vehicle: PieceId }; value: { group: PieceId[]; mp: number; drm: number } | null };
    /**
     * Whether the moving vehicle's Bog Check and start Mechanical Reliability DR wait for the end of its Impulse, one DR for its
     * platoon (full ASL, ASLRB D14.21); never in the Starter Kit.
     */
    'vehicle.checksHeld': { ctx: { vehicle: PieceId }; value: boolean };
    /** Whether the moving vehicle may Delay though Non-Stopped (full ASL Platoon Movement, ASLRB D2.17, D14.21); never in the Starter Kit. */
    'vehicle.delayWhileMoving': { ctx: { vehicle: PieceId }; value: boolean };
    /** Why the moving vehicle may not Stop now, after the Starter Kit's own tests; none in the Starter Kit. Full ASL: a platoon's D14.21 requirements. */
    'vehicle.stopIllegal': { ctx: { ms: MoveState }; value: string | null };
    /** Why the moving vehicle may not Delay `mp` MP now, after the Starter Kit's own tests; none in the Starter Kit. Full ASL: a platoon's Impulse (ASLRB D14.21, D14.31). */
    'vehicle.delayIllegal': { ctx: { ms: MoveState; mp: number }; value: string | null };
    /**
     * Why `vehicle` may not use a smoke dispenser now (in its MPh, or `defending` in the enemy MPh), before the Starter Kit's own
     * tests; none in the Starter Kit. Full ASL: its Passengers/Riders fired this Player Turn (ASLRB D13.2).
     */
    'vehicle.smokeIllegal': { ctx: { vehicle: PieceId; defending: boolean }; value: string | null };
    /**
     * Why `vehicle`'s Smoke Mortar may not put its SMOKE into `target` for a rule of the target hex, or null; none in the
     * Starter Kit. Full ASL: no SMOKE in a Water Obstacle, marsh or sewer (ASLRB A24.1), nor in Mud/Deep Snow (E3.734).
     */
    'vehicle.smTargetIllegal': { ctx: { vehicle: PieceId; from: HexId; target: HexId }; value: string | null };
    /**
     * The smoke dispensers `vehicle` may choose among (each with its Usage Number at the scenario date): the first its counter
     * lists in the Starter Kit (SK4 7.5); full ASL, every one (a counter with both an sM and an sD, ASLRB D13.2).
     */
    'vehicle.smokeDispensers': { ctx: { vehicle: PieceId }; value: { kind: 'sD' | 'sM' | 'sP' | 'sN'; n: number }[] };
  }
}

/** The decision a defending vehicle gets after a successful Motion Status attempt: change its VCA/TCA freely (SK4 3.3.2.1). */
export const MOTION_FACING = 'motionFacing';

export type VehicleMoveAction =
  | (Action & { type: 'vmove.start'; vehicle: PieceId })
  | (Action & { type: 'vmove.begin'; vehicle: PieceId })
  | (Action & { type: 'vmove.stop' })
  | (Action & { type: 'vmove.delay'; mp?: number })
  | (Action & { type: 'vmove.turn'; vca: number })
  | (Action & { type: 'vmove.turret'; tca: number })
  | (Action & { type: 'vmove.end'; toward?: HexId })
  | (Action & { type: 'vmove.ce'; vehicle: PieceId; ce: boolean })
  | (Action & { type: 'vmove.wreck'; vehicle: PieceId });

export type SmokeDispenser = { kind: 'sD' | 'sM' | 'sP' | 'sN'; n: number };
/** A smoke usage DR's DRM by part (SK4 7.5; ASLRB D13.3, D13.32): BU, an sM fired moving, Hindrance, Case A. */
export type SmokeDrms = { bu?: number; moving?: number; hindrance?: number; caseA?: number };
/**
 * The smoke dispensers `id` may choose among at the scenario date (`vehicle.smokeDispensers`): the first its counter lists
 * in the Starter Kit (SK4 7.5 speaks of one); full ASL offers each of a counter's two (ASLRB D13.1-D13.2).
 */
export function smokeDispensers(env: QueryEnv, id: PieceId): SmokeDispenser[] {
  const p = env.state.pieces[id];
  const d = p && vehicle(env, p);
  const first = d ? smokeDispenser(env, d) : undefined;
  return env.query('vehicle.smokeDispensers', { vehicle: id }, first ? [first] : []);
}
/** The dispenser of `kind` among `smokeDispensers`, or the first when no kind is named. */
export function dispenserOf(env: QueryEnv, id: PieceId, kind?: string): SmokeDispenser | undefined {
  const list = smokeDispensers(env, id);
  return kind ? list.find((x) => x.kind === kind) : list[0];
}

const MOVING_TARGET_EVENT = 'sk3.vehicle.move';
/** A Bog Check, Mechanical Reliability or Stall DR held for the end of an Impulse (`vehicle.checksHeld`; full ASL only). */
export const CHECK_HELD_EVENT = 'sk3.vehicle.checkHeld';
export type CheckHeldEvent = { vehicle: PieceId; kind: 'bog' | 'mr' | 'stall'; hex?: HexId; drm?: number; why?: 'enter' | 'turn' | 'exit' | 'rubble' };
/**
 * Procedure: a vehicle's smoke dispenser has fired successfully, before its result is told (nothing in the Starter Kit;
 * full ASL: a concealed AFV loses its "?" in a Good Order enemy's LOS, ASLRB A12.2, so its result reaches every side).
 */
export const VEHICLE_SMOKE_FIRED = 'sk3.vehicle.smokeFired';
export type VehicleSmokeFiredFn = (ctx: Ctx, vehicle: PieceId) => void;
/**
 * Procedure asked before the moving vehicle's first kinds of MP expenditure in its MPh (its start, a Delay, a smoke dispenser):
 * true to go on. False when it has itself ended the vehicle's move instead (full ASL: a lone radioless AFV that fails its NTC
 * spends the rest of its MP as Delay, ASLRB D14.23). The Starter Kit always goes on.
 */
export const VEHICLE_BEFORE_MP = 'sk3.vehicle.beforeMp';
export type VehicleBeforeMpFn = (ctx: Ctx, vehicle: PieceId) => boolean;
const beforeMp = (ctx: Ctx, id: PieceId): boolean => ctx.proc<VehicleBeforeMpFn>(VEHICLE_BEFORE_MP)(ctx, id);
/** Procedure that turns the moving vehicle's hull toward `vca` once the turn is legal: `turnHull` unless a module turns it otherwise (full ASL Bypass, ASLRB D2.33). */
export const VEHICLE_TURN = 'sk3.vehicle.turn';
export type VehicleTurnFn = (ctx: Ctx, vca: number) => void;

/** The moving vehicle, when a vehicle is what moves. */
export const movingVehicle = (env: QueryEnv): { ms: MoveState & { vehicle: VehicleMoveState }; p: Piece } | null => {
  const ms = moveState(env);
  // A concealed vehicle coming on is hidden in the other side's redacted view (A12.2, SK4 8.3): no mover there.
  if (!ms?.vehicle || !env.state.pieces[ms.units[0]!]) return null;
  return { ms: ms as MoveState & { vehicle: VehicleMoveState }, p: pieceOf(env, ms.units[0]!) };
};
const remaining = (ms: MoveState) => moveInternals.remaining(ms, ms.units[0]!);
/** The hex the moving vehicle stands in (map or offboard), with its cube. */
const whereIs = (env: QueryEnv, ms: MoveState) => {
  const map = statics(env).map;
  const id = ms.hex ?? ms.off ?? null;
  if (!id) return null;
  const h = map.hex(id) ?? map.offboardHex(id);
  return h ? { id, cube: h.cube } : null;
};
const isBuildingHex = (env: QueryEnv, hex: HexId) => !!statics(env).map.hex(hex)?.buildingId;
/** Woods, and under PTO Terrain jungle and bamboo (SK4 8.2.1: entered like woods, with a Bog Check). */
const WOODS_LIKE = new Set(['woods', 'jungle', 'jungle-light', 'bamboo']);
const isWoodsHex = (env: QueryEnv, hex: HexId) => WOODS_LIKE.has(terrainOf(env, hex).id) && !isWoodsRoad(env, hex);
/** A PTO hut (SK4 8.2.1): a building hex vehicles enter at 2/4 MP without a Bog Check, collapsing it. */
const isHutHex = (env: QueryEnv, hex: HexId) => !!terrainOf(env, hex).building;
const isRubbleHex = (env: QueryEnv, hex: HexId) => terrainOf(env, hex).id.startsWith('rubble');
/** A Bog Check is taken entering woods or a building (SK4 7.6), or rubble (S35 SSR 1). */
const bogTerrain = (env: QueryEnv, hex: HexId) => isWoodsHex(env, hex) || (isBuildingHex(env, hex) && !isHutHex(env, hex)) || isRubbleHex(env, hex);
/** In woods or a building a VCA change costs double and risks Bog; a TCA change needs 2 MP (SK4 3.3.2). */
export const closeTerrain = (env: QueryEnv, hex: HexId | null) => !!hex && !!statics(env).map.hex(hex) && (WOODS_LIKE.has(terrainOf(env, hex).id) || (isBuildingHex(env, hex) && !isHutHex(env, hex)));

/**
 * MP to enter `to` (SK4 1.1.1, 3.3.2, 7.4): Open Ground, orchard and grain 1 (an Armored Car 3,
 * grain 4), brush 2 (AC 4), a road hexside at the road rate (½ CE, 1 BU), woods half the printed MP
 * (`all`: all the MP left; an AC always all, and so does one with less than half left) or, once it has spent more than its
 * start MP (`fresh` false), only half (an AC not at all), a building half (tracked, BU), +4 across a Crest Line
 * into higher terrain (+2 via road), +1 per vehicle or wreck already there (+2 via road, doubled in
 * woods), +1 into Smoke. `Infinity` where the vehicle cannot go.
 */
export function vehicleEntryCost(env: QueryEnv, p: Piece, from: HexId | null, to: HexId, opts: { viaRoad: boolean; all?: boolean; remaining?: number; fresh?: boolean; loc?: LocId } = { viaRoad: false }): number {
  const d = moverDef(env, p)!;
  const map = statics(env).map;
  if (map.offboardHex(to) && !map.hex(to)) return env.query('vehicle.columnMp', { vehicle: p.id, hex: to, kind: 'offboard' }, d.tracked ? 1 : 3);
  const t = terrainOf(env, to).id;
  // A hut is a building the vehicle enters at its own rate (the PTO module's `vehicle.terrainMp`), not at half its MP. A
  // building hex rubbled at ground level (full ASL) is rubble, not a building (ASLRB B24.4).
  const building = isBuildingHex(env, to) && !isHutHex(env, to) && !isRubbleHex(env, to);
  // A Location other than the hex's ground (full ASL: beneath a bridge, ASLRB B6.4) is never reached along its road.
  const sub = !!opts.loc && !isGroundLoc(opts.loc);
  const alongRoad = !sub && opts.viaRoad && (isRoadHex(env, to) || isWoodsRoad(env, to));
  // Roads a rule treats as Open Ground (SSR): along one, the vehicle pays the Open Ground rate, also through woods.
  const roadRate = env.query('move.roadRate', {}, true);
  const road = alongRoad && roadRate;
  let cost: number;
  if (road) cost = env.query('vehicle.columnMp', { vehicle: p.id, hex: to, kind: 'road' }, env.query('vehicle.roadRate', { vehicle: p.id }, isCe(p) ? 0.5 : 1));
  else if (alongRoad) cost = env.query('vehicle.columnMp', { vehicle: p.id, hex: to, kind: 'roadOg' }, d.tracked ? 1 : 3);
  else if (building) cost = d.tracked && !isCe(p) ? d.mp / 2 : Infinity;
  // "All its total MP" is the whole allotment, so only the vehicle's one hex of its MPh, after its start MP alone (SK4
  // 1.1.1; ASLRB B13.41, D2.7; Q&A to B13.41: only as a Minimum Move). Without a word on it, a vehicle with its whole
  // allotment still to spend is taken to have spent nothing.
  else if (WOODS_LIKE.has(t)) {
    const fresh = opts.fresh ?? (opts.remaining === undefined || opts.remaining >= d.mp);
    if (!fresh) cost = d.tracked ? d.mp / 2 : Infinity;
    else cost = !d.tracked || opts.all || (opts.remaining !== undefined && opts.remaining < d.mp / 2) ? Math.max(1, opts.remaining ?? d.mp) : d.mp / 2;
  }
  else if (t === 'brush' || t === 'kunai') cost = d.tracked ? 2 : 4;
  else if (t === 'grain') cost = d.tracked ? 1 : 4;
  else if (t === 'open' || t === 'orchard' || t === 'palm' || t === 'plowed' || t === 'shellholes') cost = d.tracked ? 1 : 3;
  // Stone rubble (S35 SSR 1: "vehicles pay ½ of their MP allotment and risk Bog with a +3 DRM").
  else if (t.startsWith('rubble')) cost = d.mp / 2;
  else cost = Infinity;
  if (!alongRoad && !building) cost = env.query('vehicle.terrainMp', { vehicle: p.id, hex: to, ...(sub ? { loc: opts.loc! } : {}) }, cost);
  if (!Number.isFinite(cost)) return cost;
  // From offboard too: an offboard hex is at level 0 (ASLRB A2.51).
  if (from && (map.hex(from) || map.offboardHex(from)) && levelOf(env, to) > levelOf(env, from)) {
    const viaRoadUp = !sub && opts.viaRoad && roadRate;
    cost = env.query('vehicle.uphillMp', { vehicle: p.id, cost, levels: levelOf(env, to) - levelOf(env, from), road: viaRoadUp }, cost + (viaRoadUp ? 2 : 4));
  }
  // Full ASL's extra MP (snow, wire, a foxhole, overstacking, a towed Gun) come after the climb: a wagon's doubling for
  // higher terrain (ASLRB B10.4, D12.1) doubles the terrain's cost, not theirs. The Starter Kit adds none.
  if (map.hex(to)) cost += env.query('vehicle.extraMp', { vehicle: p.id, hex: to, ...(from ? { from } : {}) }, 0);
  // A hidden enemy vehicle is not on the map until it loses HIP, which the entry itself causes (SK4 6.4 "not placed
  // onboard until" it loses HIP; ASLRB A12.3 "by written side record rather than placing them on board"), so it adds
  // nothing to the cost of the entry that finds it.
  // Full ASL: a motorcycle neither pays nor causes it (ASLRB D15.42, `vehicle.entryCrowds`).
  const crowd = vehiclesInHex(env, to).filter((v) => v.id !== p.id && !(v.side !== p.side && v.tags[T2.hip] === true) && env.query('vehicle.entryCrowds', { mover: p.id, other: v.id }, true));
  const others = crowd.length;
  // Full ASL: a Convoy doubles it (ASLRB E11.23, `vehicle.crowdMp`); the Starter Kit has no Convoys.
  if (others) cost += env.query('vehicle.crowdMp', { vehicle: p.id, hex: to, others: crowd.map((v) => v.id) }, others * (road ? 2 : 1) * (t === 'woods' ? 2 : 1));
  if (inSmoke(env, to)) cost += 1;
  return cost;
}

/** The MP `vehicle` pays to stop (SK4 3.3.2: 1; full ASL wagons none, ASLRB D12.1). */
const stopMp = (env: QueryEnv, vehicle: PieceId): number => env.query('vehicle.startStopMp', { vehicle, kind: 'stop' }, 1);

/** MP to turn the hull `spines` hexspines in `hex` (SK4 3.3.2): 1 per hexspine, 2 in woods or a building. */
export const vehicleTurnCost = (env: QueryEnv, hex: HexId | null, spines: number): number => spines * (closeTerrain(env, hex) ? 2 : 1);

/**
 * The terrain whose rate fixes what a vehicle spends to enter `to`, so it may not declare a higher expenditure (SK4
 * 3.3.2) there: `woods` (woods, and under PTO Terrain jungle and bamboo), which a Fully Tracked vehicle enters at half its
 * MP with a Bog Check DRM or at all its MP without it and an Armored Car at all its MP (SK4 1.1.1; ASLRB B13.41-.42);
 * `building`, entered at half the printed MP allotment and no other cost (SK4 1.1.1; ASLRB B23.41). Null elsewhere,
 * along a road (the road rate applies, B13.41 "without using Road"), and for a hut or rubble, entered at their own rate.
 */
export function vehicleEntryTerrain(env: QueryEnv, ms: MoveState, to: HexId): 'woods' | 'building' | null {
  const alongRoad = !!(ms.hex ?? ms.off) && moveInternals.roadSideTo(env, ms, to) && (isRoadHex(env, to) || isWoodsRoad(env, to));
  return entryTerrain(env, to, alongRoad);
}
/**
 * Whether the moving vehicle may still spend all its MP to enter a hex: it has entered no hex and spent nothing but its
 * start MP this MPh (ASLRB D2.7: an ALL MP entry allows only the starting and stopping MP; SK4 1.1.1 "all its total MP").
 */
export function allMpOpen(ms: MoveState): boolean {
  if (!ms.vehicle || ms.hexesEntered > 0) return false;
  return (ms.spent[ms.units[0]!] ?? 0) <= (ms.vehicle.startMp ?? 0) + 1e-9;
}
const entryTerrain = (env: QueryEnv, to: HexId, alongRoad: boolean): 'woods' | 'building' | null => {
  if (alongRoad || !statics(env).map.hex(to)) return null;
  if (isBuildingHex(env, to)) return isHutHex(env, to) || isRubbleHex(env, to) ? null : 'building';
  return WOODS_LIKE.has(terrainOf(env, to).id) ? 'woods' : null;
};

/** The cost of the moving vehicle's step into `to` (`declared`: more MP than needed, SK4 3.3.2; the woods "all MP" choice is a declaration of all that is left). */
function vehicleStepCost(env: QueryEnv, ms: MoveState & { vehicle: VehicleMoveState }, toLoc: LocId, declared?: number): number {
  const p = pieceOf(env, ms.units[0]!);
  const from = ms.hex ?? null;
  const left = remaining(ms);
  // Full ASL: beneath a bridge (ASLRB B6.4), a Location of the hex reached along no road.
  const to = hexOfLoc(toLoc);
  const loc = isGroundLoc(toLoc) ? undefined : toLoc;
  const viaRoad = !loc && !!(from ?? ms.off) && moveInternals.roadSideTo(env, ms, to);
  // Onto the map from offboard: the step comes from the vehicle's offboard hex (its Crest Line, SK4 1.1.1).
  const fromHex = from ?? ms.off ?? null;
  const all = declared !== undefined && declared >= left;
  let cost = env.query('vehicle.stepEntryCost', { ms, to }, vehicleEntryCost(env, p, fromHex, to, { viaRoad, all, remaining: left, fresh: allMpOpen(ms), ...(loc ? { loc } : {}) }));
  if (minimumMoveStep(env, ms, to, cost)) cost = left;
  if (declared !== undefined && declared > cost) cost = declared;
  return cost;
}

/** Whether a step at whole entry cost `cost` is a Minimum Move at all the MP left (SK4 3.3.2; full ASL ASLRB D2.15 by `vehicle.minimumMove`). */
function minimumMoveStep(env: QueryEnv, ms: MoveState & { vehicle: VehicleMoveState }, to: HexId, cost: number): boolean {
  if (!Number.isFinite(cost)) return false;
  const left = remaining(ms);
  // The minimum move: one hex at all its MP, no VCA change made (SK4 3.3.2).
  const sk = cost > left && ms.hexesEntered === 0 && !ms.vehicle.turned && left > 0 && !bogTerrain(env, to);
  return env.query('vehicle.minimumMove', { ms, to, cost }, sk);
}
/** Whether the moving vehicle's step into `to` would be a Minimum Move (its entry cost before the Minimum Move rule). */
export function isMinimumMoveInto(env: QueryEnv, ms: MoveState & { vehicle: VehicleMoveState }, toLoc: LocId): boolean {
  const p = pieceOf(env, ms.units[0]!);
  const fromHex = ms.hex ?? ms.off ?? null;
  const to = hexOfLoc(toLoc);
  const loc = isGroundLoc(toLoc) ? undefined : toLoc;
  const viaRoad = !loc && !!fromHex && moveInternals.roadSideTo(env, ms, to);
  const cost = env.query('vehicle.stepEntryCost', { ms, to }, vehicleEntryCost(env, p, fromHex, to, { viaRoad, remaining: remaining(ms), fresh: allMpOpen(ms), ...(loc ? { loc } : {}) }));
  return minimumMoveStep(env, ms, to, cost);
}

/** A vehicle that is not Fully Tracked, by its movement type (ASLRB D1.14, D1.15): an Armored Car in the Starter Kit. */
const nonTrackedName = (d: Pick<VehicleDef, 'movementType'>): string => (d.movementType === 'truck' ? 'A truck' : d.movementType === 'halftrack' ? 'A halftrack' : 'An Armored Car');

/** Why the moving vehicle may not step into `to` (SK4 3.3.2, 1.1.1). */
function vehicleStepIllegal(env: QueryEnv, ms: MoveState & { vehicle: VehicleMoveState }, to: HexId, declared?: number, ignoreMp = false, loc?: LocId): string | null {
  const p = pieceOf(env, ms.units[0]!);
  const d = moverDef(env, p)!;
  const v = ms.vehicle;
  if (!v.started) return v.stopped ? 'The vehicle is stopped: start it first (1 MP)' : 'The vehicle has not started';
  if (isBogged(p)) return 'A bogged vehicle may not leave its hex';
  const map = statics(env).map;
  const at = whereIs(env, ms);
  const toHex = map.hex(to);
  if (at && toHex) {
    // A vehicle moves within its VCA (SK4 3.3.2): into one of the two hexes its front points between.
    const front = arcNeighbours(at.cube, env.query('vehicle.moveSpine', { ms }, moverVca(env, p)));
    if (!front.some((c) => cubeEquals(c, toHex.cube))) return map.hex(at.id) ? 'A vehicle moves within its Vehicle Covered Arc: turn first' : 'A vehicle enters within its Vehicle Covered Arc: turn first';
  }
  if (map.hex(to)) {
    // A building hex rubbled at ground level (full ASL) is rubble, which a CE vehicle may enter (ASLRB B24.4).
    if (isBuildingHex(env, to) && !isHutHex(env, to) && !isRubbleHex(env, to)) {
      // Only a Fully Tracked vehicle enters a building (SK4 1.1.1; ASLRB B23.41): named by its own movement type.
      if (!d.tracked) return `${nonTrackedName(d)} may not enter a building: only a Fully Tracked vehicle may`;
      if (isCe(p)) return 'A Crew Exposed AFV may not enter a building: Button Up first';
    }
  }
  const cost = vehicleStepCost(env, ms, loc ?? to, declared);
  const woods = vehicleEntryTerrain(env, ms, to) === 'woods';
  if (woods && !d.tracked && !allMpOpen(ms)) return `${nonTrackedName(d)} enters woods only at all its MP, as its one hex of the MPh: it has already moved (SK4 1.1.1; ASLRB B13.41, D2.7)`;
  if (!Number.isFinite(cost)) return 'The vehicle cannot enter that terrain';
  // Whether the hex could be entered at all, MP apart (the hex a vehicle wishes to enter, SK4 3.3.2).
  if (ignoreMp) return null;
  const left = remaining(ms);
  // A declared expenditure above the terrain's rate (SK4 3.3.2) is not open in woods or a building: the Bog Check DRM
  // follows the choice the rule offers, not the MP spent (SK4 1.1.1, 7.6; ASLRB B13.41-.42, B23.41).
  const fixed = declared !== undefined && declared > vehicleStepCost(env, ms, loc ?? to) ? vehicleEntryTerrain(env, ms, to) : null;
  if (fixed === 'building') return 'A building costs half the printed MP: no more may be declared (SK4 1.1.1; ASLRB B23.41)';
  if (woods && !allMpOpen(ms)) {
    if (fixed === 'woods') return 'All MP into woods is open only as the first hex of the MPh: having moved, the vehicle pays half its MP allotment (SK4 1.1.1; ASLRB D2.7)';
    if (cost > left) return `Woods cost half the MP allotment, ${cost} MP (${left} left): all MP only as the first hex of the MPh (SK4 1.1.1; ASLRB D2.7)`;
  }
  if (fixed === 'woods' && declared !== left) return `Woods cost half the MP allotment or all ${left} MP left, nothing between (SK4 1.1.1; ASLRB B13.41)`;
  if (cost > left) return `Entering costs ${cost} MP (${left} left)`;
  return null;
}

/** The cheapest legal step the moving vehicle could still take, or null when none (SK4 3.3.2: ending in Motion with MP left). */
function cheapestStep(env: QueryEnv, ms: MoveState & { vehicle: VehicleMoveState }): number | null {
  const map = statics(env).map;
  const cands = ms.hex ? map.neighbors(ms.hex) : moveInternals.offboardTargets(env, ms);
  let best: number | null = null;
  for (const to of cands) {
    if (env.query('vehicle.stepIllegal', { ms, to }, null)) continue;
    const c = vehicleStepCost(env, ms, to);
    if (best === null || c < best) best = c;
  }
  for (const c of env.query('vehicle.otherStepCosts', { ms }, [])) if (best === null || c < best) best = c;
  return best;
}

/**
 * Why `to` is not a hex the moving vehicle lacks the MP to enter, as the next hex it wishes to enter (SK4 3.3.2: it "may end
 * its MPh in Motion without using all its MP only if it has insufficient MP remaining to enter the next hex it wishes to
 * enter"), or null. An adjacent hex of its VCA it could enter but for its MP, judged at the cheapest way in: a higher MP
 * expenditure may not be declared to qualify, nor a Bypass cost claimed it could avoid (Q&A to D2.1 & D2.4).
 */
function wishIllegal(env: QueryEnv, ms: MoveState & { vehicle: VehicleMoveState }, to: HexId): string | null {
  const map = statics(env).map;
  const cands = ms.hex ? map.neighbors(ms.hex) : moveInternals.offboardTargets(env, ms);
  if (!cands.includes(to)) return 'Name an adjacent hex the vehicle wishes to enter';
  const barred = env.query('vehicle.stepIllegal', { ms, to, ignoreMp: true }, null);
  const left = remaining(ms);
  if (barred) {
    // Full ASL: a hex entered only at another of its Locations (beneath a bridge, ASLRB B6.4) is judged by that way in.
    const ways = env.query('vehicle.otherStepCosts', { ms, to }, []);
    if (!ways.length) return barred;
    const fits = ways.filter((c) => c <= left);
    return fits.length ? `It has the ${Math.min(...fits)} MP to enter ${to} another way (${left} left): move on, stop (1 MP) or spend them all` : null;
  }
  const cost = vehicleStepCost(env, ms, to);
  if (cost <= left) return `It has the ${cost} MP to enter ${to} (${left} left): move on, stop (1 MP) or spend them all`;
  // Another way into that hex it can still pay for (full ASL: in Bypass, Q&A to D2.1 & D2.4).
  const other = env.query('vehicle.otherStepCosts', { ms, to }, []).filter((c) => c <= left);
  return other.length ? `It has the ${Math.min(...other)} MP to enter ${to} another way (${left} left): move on, stop (1 MP) or spend them all` : null;
}

/**
 * Why a vehicle may not turn its hull outside its MPh (to fire outside its VCA, or at the end of a fire phase), or null:
 * an Immobilized or Bogged vehicle may not change its VCA (SK4 glossary, 7.6), nor one a rule forbids (dug in).
 */
/** Why `p` may not turn its hull to `vca` outside its MPh for the hexspines it would change (`vehicle.maxHullTurn`), or null. */
export function hullTurnTooFar(env: QueryEnv, p: Piece, vca: number): string | null {
  const max = env.query('vehicle.maxHullTurn', { vehicle: p.id }, SPINES);
  if (spineChange(vcaOf(p), vca) <= max) return null;
  return max <= 0 ? 'It has already changed its VCA (ASLRB D17.25)' : `An Aerosan changes its VCA by one hexspine only outside its MPh (ASLRB D17.25)`;
}

export function hullTurnRefusal(env: QueryEnv, p: Piece): string | null {
  if (isImmobile(p)) return 'An Immobilized or Bogged vehicle may not turn its hull';
  return env.query('vehicle.cannotTurn', { vehicle: p.id }, null);
}

/** Spend MP in place and update the vehicle's state in one event. */
export function spendVehicle(ctx: Ctx, ms: MoveState & { vehicle: VehicleMoveState }, cost: number, patch: Partial<VehicleMoveState>, more: Partial<MoveState> = {}) {
  moveInternals.spendInPlace(ctx, ms, cost, { ...more, vehicle: { ...ms.vehicle, sinceTurret: ms.vehicle.sinceTurret + cost, turretTurned: false, sinceBff: (ms.vehicle.sinceBff ?? 0) + cost, ...patch } });
}

/**
 * Turn `p`'s hull toward `to` in woods or a building one hexspine at a time, a Bog Check before each ("one Bog DR
 * per hexspine", ASLRB D8.2; SK4 7.6: the change does not occur if it bogs; tester report 2026-11-06): the VCA it
 * reached, the hexspines it tried (the one it bogged on included) and whether it bogged.
 */
export function turnRiskingBog(ctx: Ctx, p: Piece, hex: HexId, to: number): { vca: number; tried: number; bogged: boolean } {
  let vca = vcaOf(p);
  const n = spineChange(vca, to);
  const step = (to - vca + SPINES) % SPINES <= 3 ? 1 : SPINES - 1;
  for (let i = 1; i <= n; i++) {
    if (bogCheck(ctx, p, hex, false, 'turn')) return { vca, tried: i, bogged: true };
    vca = (vca + step) % SPINES;
  }
  return { vca, tried: n, bogged: false };
}

/**
 * Bog Check (SK4 7.6) for the moving vehicle entering or turning in `hex`: true when it bogs. Full ASL also checks on leaving
 * a woods hex off its Trail Break or road (`exit`, ASLRB B13.421) and under falling rubble (`rubble`, B24.121: the DRM of the
 * vehicle alone, `crossing` set to the hex).
 */
export function bogCheck(ctx: Ctx, p: Piece, hex: HexId, halfMp: boolean, why: 'enter' | 'turn' | 'exit' | 'rubble'): boolean {
  // Full ASL: an Aerosan is not subject to Bog (ASLRB D17.24); every vehicle is in the Starter Kit.
  if (ctx.query('vehicle.bogExempt', { vehicle: p.id }, false)) return false;
  const drmRes = ctx.explain('vehicle.bogDrm', { vehicle: p.id, hex, halfMp, ...(why === 'rubble' ? { crossing: hex } : {}) }, 0);
  // Full ASL Platoon Movement: the check waits for the end of the Impulse, one DR for the platoon (ASLRB D14.21).
  if (ctx.query('vehicle.checksHeld', { vehicle: p.id }, false)) {
    ctx.emit(CHECK_HELD_EVENT, { vehicle: p.id, kind: 'bog', hex, drm: drmRes.value, why });
    return false;
  }
  const roll = ctx.roll(`Bog Check in ${hex}`);
  const bogged = roll.total + drmRes.value >= 12;
  ctx.emit('sk3.vehicle.bog', { vehicle: p.id, hex, dr: roll.dice as [number, number], drm: drmRes.value, explain: drmRes.trace.filter((t) => !t.suppressedBy && t.label).map((t) => ({ id: t.id, label: t.label! })), bogged, why });
  if (bogged) setTags(ctx, p.id, { [T3.bog]: 'bogged', [T3.motion]: null });
  return bogged;
}

/** MF/MP the moving enemy has spent this MPh in hexes `p` can see: what a Motion Status attempt's dr must not exceed (SK4 3.3.2.1). */
function motionMp(env: QueryEnv, p: Piece): number {
  const ms = moveState(env);
  const at = hexOf(env.state, p);
  if (!ms || !at) return 0;
  return (ms.trail ?? []).filter((t) => env.query('los.trace', { from: at, to: t.hex }, { clear: true, hindrance: 0, parts: [] }).clear).reduce((n, t) => n + t.mp, 0);
}

/** Map hexes holding two or more non-wrecked vehicles of `side` (SK4 3.3.2 forbids that at the end of the MPh). */
/** Whether `side`'s vehicles may end the MPh sharing a hex (see the `'vehicle.overstackAllowed'` query). */
const overstackAllowed = (env: QueryEnv, side: SideId) => env.query('vehicle.overstackAllowed', { side }, false);

export function overstackedHexes(env: QueryEnv, side: SideId): HexId[] {
  const count = new Map<HexId, number>();
  for (const p of Object.values(env.state.pieces)) {
    if (p.side !== side || p.loc.kind !== 'hex' || !vehicle(env, p) || isWreck(p)) continue;
    count.set(p.loc.hex, (count.get(p.loc.hex) ?? 0) + 1);
  }
  return [...count].filter(([, n]) => n > 1).map(([h]) => h).sort();
}

/** Why `id` may not be flipped to its wreck side as the surplus vehicle of a shared hex (SK4 3.3.2). */
function wreckIllegal(env: QueryEnv, id: PieceId): string | null {
  const p = env.state.pieces[id];
  if (!p || !vehicle(env, p)) return 'Not a vehicle';
  if (p.side !== env.state.attacker) return 'Not your vehicle';
  if (env.state.phase !== 'MPh') return 'Only at the end of the Movement Phase';
  if (isWreck(p)) return 'Already a wreck';
  if (p.loc.kind !== 'hex') return 'The vehicle is not on the map';
  if (!overstackedHexes(env, p.side).includes(p.loc.hex)) return 'The vehicle does not share its hex with another friendly vehicle';
  if (overstackAllowed(env, p.side)) return 'Vehicles may share a hex with overstacking penalties (ASLRB A5.2)';
  return null;
}

/** Why a vehicle cannot start moving now (SK4 3.3.2, 7.6, 7.10); `as`: the vehicle type it would move as (`moverDef`). */
/**
 * The attacker's vehicles on the map in Motion that have not moved this MPh and can (SK4 3.3.2: one that starts its Player
 * Turn in Motion "must expend MP even if it is just to stop and Delay"). None while a stack is moving.
 */
export function motionToMove(env: QueryEnv): Piece[] {
  if (env.state.phase !== 'MPh' || moveState(env)) return [];
  return Object.values(env.state.pieces)
    .filter((p) => p.side === env.state.attacker && p.loc.kind === 'hex' && !!vehicle(env, p) && inMotion(p) && !isWreck(p) && !p.tags[T.moved] && !env.query('vehicle.cannotStart', { vehicle: p.id }, null))
    .sort(byId);
}

export function vehicleCannotStart(env: QueryEnv, id: PieceId, as?: VehicleDef): string | null {
  const p = env.state.pieces[id];
  const d = p && (as ?? moverDef(env, p));
  if (!p || !d) return 'Not a vehicle';
  if (p.side !== env.state.attacker) return 'Not your vehicle';
  if (env.state.phase !== 'MPh') return 'Not the Movement Phase';
  if (isWreck(p)) return 'A wreck does not move';
  if (p.tags[T3.immob]) return 'The vehicle is Immobilized';
  if (p.tags[T3.dugIn]) return 'A dug-in vehicle never moves';
  if (!crewCanAct(p)) return isAbandoned(p) ? abandonedReason('move it') : p.tags[T3.crewBroken] === true ? crewBrokenReason('move it') : p.tags[T3.shock] ? 'A Shocked vehicle may not move' : `A ${stunWord(p, 'Stunned')} vehicle may not move this Player Turn`;
  const ms = moveState(env);
  if (ms) {
    if (ms.units[0] !== id) return 'Finish moving the current stack first';
    if (!ms.vehicle!.stopped) return 'The vehicle is already moving';
    if (ms.vehicle!.ending) return 'The vehicle has ended its move';
    if (remaining(ms) < 1) return 'No MP left to start again';
    return null;
  }
  if (p.loc.kind !== 'hex' && p.loc.kind !== 'offboard') return 'The vehicle cannot move';
  if (p.tags[T.moved]) return 'The vehicle has already moved this phase';
  if (p.loc.kind === 'offboard' && ((p.tags['entryTurn'] as number | undefined) ?? 0) > env.state.turn) return `Enters on turn ${p.tags['entryTurn']}`;
  if (p.loc.kind === 'offboard' && (p.loc.edge === 'setup' || p.loc.edge === 'exited')) return 'The vehicle cannot move';
  if (p.loc.kind === 'offboard' && !p.loc.hex) return 'The vehicle has not been set up offboard';
  // A vehicle that Prep Fired (MA or MG) does not move (SK4 3.3); a Bogged one may try to free itself only if it did not fire.
  const fired = firedReason(env, p);
  if (fired) return fired;
  // Its Covered Arc changed without MP at the end of the PFPh: no movement this Player Turn (ASLRB C3.22, "even a
  // vehicular Gun"; SK4 3.3.2 is silent).
  if (p.tags[T2.caLocked]) return 'It turned without MP at the end of the PFPh and does not move this Player Turn (ASLRB C3.22)';
  return null;
}

/**
 * Why a vehicle that fired this Player Turn does not move, or null: its (or its MGs') fire counter. A Prep Fire counter keeps
 * it from moving (SK4 3.3); a full ASL Bounding First Fire counter alone (its Passengers firing a secondary AAMG at the
 * outset of its MPh, ASLRB D3.3) is named as such.
 */
function firedReason(env: QueryEnv, p: Piece): string | null {
  const marks = [fireMarker(p), ...swHeldBy(env.state, p.id).map((w) => fireMarker(w))].filter(Boolean);
  if (!marks.length) return null;
  return marks.every((m) => m === 'bff') ? 'The vehicle fired Bounding First Fire this MPh: its move is over' : 'The vehicle fired in the PFPh';
}

/**
 * Why the attacker's stopped vehicle on the map may not begin its MPh where it stands without starting, or null. Begun,
 * it may Delay (and turn its turret with that MP), fire Bounding First Fire, use its smoke dispenser, and start later or
 * never: "The vehicle can expend additional Delay MP while stopped (including at the outset of its MPh prior to
 * movement)" (ASLRB D3.3, D2.17; SK4 3.3.2.2). A Bogged or Immobilized one too, which may not start: "A bogged vehicle can
 * still expend MP for non-movement related activities (smoke dispensers) and can fire normally" (SK4 7.6; ASLRB D13.2).
 */
export function vehicleCannotBegin(env: QueryEnv, id: PieceId): string | null {
  const p = env.state.pieces[id];
  const d = p && moverDef(env, p);
  if (!p || !d) return 'Not a vehicle';
  if (p.side !== env.state.attacker) return 'Not your vehicle';
  if (env.state.phase !== 'MPh') return 'Not the Movement Phase';
  if (moveState(env)) return 'Finish moving the current stack first';
  if (isWreck(p)) return 'A wreck does nothing';
  if (p.loc.kind !== 'hex') return 'Only a vehicle on the map stays where it is';
  if (inMotion(p)) return 'In Motion it carries on without a start MP';
  if (p.tags[T.moved]) return 'The vehicle has already moved this phase';
  if (!crewCanAct(p)) return isAbandoned(p) ? abandonedReason('act') : p.tags[T3.crewBroken] === true ? crewBrokenReason('act') : p.tags[T3.shock] ? 'A Shocked crew does nothing' : `A ${stunWord(p, 'Stunned')} crew does nothing this Player Turn`;
  const fired = firedReason(env, p);
  if (fired) return fired;
  if (p.tags[T2.caLocked]) return 'It turned without MP at the end of the PFPh (ASLRB C3.22)';
  return env.query('vehicle.cannotBegin', { vehicle: id }, null);
}

/** A vehicle's MP allowance less what the card says it has already expended on entering. */
export function entrySpent(env: QueryEnv, p: Piece, mp: number): number {
  if (p.loc.kind !== 'offboard') return 0;
  const spec = p.tags['entryMfSpent'];
  if (spec === 'half') return mp / 2;
  return typeof spec === 'number' ? spec : 0;
}

/** The expenditure a defender may fire at: Residual FP and Defensive First Fire follow it. */
const exposed = (ctx: Ctx) => moveInternals.afterMfExpenditure(ctx);

/** The move state of a vehicle taken up to move: stopped (or in Motion), nothing spent yet. */
export function openVehicleMove(ctx: Ctx, p: Piece, d: VehicleDef, opts: { def?: VehicleDef; czAs?: string }): MoveState & { vehicle: VehicleMoveState } {
  const motion = inMotion(p);
  const originAt = ctx.query('vehicle.losPoint', { vehicle: p.id }, null)?.vertex;
  return {
    units: [p.id],
    started: [p.id],
    hex: p.loc.kind === 'hex' ? p.loc.hex : null,
    // Full ASL: beneath a bridge (ASLRB B6.4), the vehicle's Location; the Starter Kit's vehicles are always on the ground.
    ...(p.loc.kind === 'hex' && p.loc.sub ? { sub: p.loc.sub as SubLoc } : {}),
    off: p.loc.kind === 'offboard' ? (p.loc.hex ?? null) : null,
    allowance: { [p.id]: opts.def ? d.mp : ctx.query('unit.mf', { unit: p.id, stack: [p.id], doubleTime: false }, d.mp) },
    spent: { [p.id]: entrySpent(ctx, p, d.mp) },
    doubleTime: false,
    assault: false,
    hexesEntered: 0,
    roadOnly: false,
    viaRoad: false,
    mfHere: 0,
    firedHere: {},
    residualDrmHere: null,
    smokeTried: false,
    leaderBonus: [],
    from: null,
    trail: [],
    vehicle: { started: motion, stopped: !motion, sinceTurret: 0, origin: p.loc.kind === 'hex' ? p.loc.hex : null, ...(originAt !== undefined ? { originAt } : {}) },
    ...(opts.czAs ? { czAs: opts.czAs } : {}),
  };
}

/**
 * Start (or restart) `id` moving (SK4 3.3.2): the move opened on its first start, the start MP or the carry-on in Motion, a
 * Bog removal attempt (7.6), Mechanical Reliability (Russian Vehicle Note M); `vmove.start`'s resolution.
 */
export function startVehicle(ctx: Ctx, id: PieceId, opts: { def?: VehicleDef; czAs?: string } = {}) {
  const p = pieceOf(ctx, id);
  const d = opts.def ?? moverDef(ctx, p)!;
  let ms = moveState(ctx) as (MoveState & { vehicle: VehicleMoveState }) | undefined;
  if (!ms) {
    const motion = inMotion(p);
    ms = openVehicleMove(ctx, p, d, opts);
    ctx.emit('sk1.move.state', { state: ms });
    if (motion) {
      if (!beforeMp(ctx, p.id)) return;
      // Already in Motion: no start MP, it simply goes on (SK4 3.3.2).
      ctx.emit(MOVING_TARGET_EVENT, { vehicle: p.id, kind: 'start', mp: 0, motion: true, hex: ms.hex });
      moveInternals.reAskMover(ctx);
      return;
    }
  }
  // A Bogged vehicle spends its start MP trying to free itself (SK4 7.6).
  if (isBogged(p)) {
    const roll = ctx.roll(`Bog removal for ${p.id}`);
    const [white, colored] = roll.dice as [number, number];
    const mired = p.tags[T3.bog] === 'mired';
    const drmRes = ctx.explain('vehicle.bogRemovalDrm', { vehicle: p.id }, 0);
    const drm = drmRes.value;
    const c = colored + (mired ? 1 : 0) + drm;
    // The die as rolled and each modifier of the colored dr, for the log: SK4 7.6's +1 Mired, and full ASL's (D8.3, D3.44).
    const explain = [
      ...(mired ? [{ id: 'sk3.bog.mired', label: '+1 Mired' }] : []),
      ...drmRes.trace
        .filter((t) => !t.suppressedBy && t.label && t.after !== t.before)
        .map((t) => {
          const n = (t.after as number) - (t.before as number);
          return { id: t.id, label: `${n > 0 ? '+' : ''}${n} ${t.label!}` };
        }),
    ];
    const shown = { die: colored, ...(explain.length ? { explain } : {}) };
    let mp = colored * white * (d.tracked ? 1 : 2);
    const left = remaining(ms);
    if (c <= 4) {
      setTags(ctx, p.id, { [T3.bog]: null });
      mp = Math.min(mp, left);
      ctx.emit('sk3.vehicle.unbog', { vehicle: p.id, colored: c, white, result: 'freed', mp, ...(drm ? { drm } : {}), ...shown });
      spendVehicle(ctx, ms, mp, { started: true, stopped: false, startMp: mp });
    } else if (c === 5) {
      setTags(ctx, p.id, { [T3.bog]: 'mired' });
      ctx.emit('sk3.vehicle.unbog', { vehicle: p.id, colored: c, white, result: 'mired', mp: 0, ...(drm ? { drm } : {}), ...shown });
      ctx.emit('sk1.move.state', { state: { ...ms, halted: true } });
    } else {
      setTags(ctx, p.id, { [T3.bog]: null, [T3.immob]: true });
      ctx.emit('sk3.vehicle.unbog', { vehicle: p.id, colored: c, white, result: 'immobilized', mp: 0, ...(drm ? { drm } : {}), ...shown });
      ctx.emit('sk1.move.state', { state: { ...ms, halted: true } });
    }
    exposed(ctx);
    return;
  }
  // The start MP, in the hex it stands in (not yet a moving target), then Mechanical Reliability (SK4 3.3.2).
  if (!beforeMp(ctx, p.id)) return;
  const restart = ms.hexesEntered > 0 || ms.spent[p.id]! > entrySpent(ctx, p, d.mp);
  const startMp = ctx.query('vehicle.startStopMp', { vehicle: p.id, kind: 'start' }, 1);
  spendVehicle(ctx, ms, startMp, { started: true, stopped: false, freeStop: false, startMp });
  ctx.emit(MOVING_TARGET_EVENT, { vehicle: p.id, kind: restart ? 'restart' : 'start', mp: startMp, hex: ms.hex });
  if (ctx.query('vehicle.redMp', { vehicle: p.id }, !!d.redMp) && ctx.query('vehicle.checksHeld', { vehicle: p.id }, false)) {
    // Full ASL Platoon Movement: one DR for the platoon at the end of the Impulse (ASLRB D14.21).
    ctx.emit(CHECK_HELD_EVENT, { vehicle: p.id, kind: 'mr' });
  } else if (ctx.query('vehicle.redMp', { vehicle: p.id }, !!d.redMp)) {
    const roll = ctx.roll(`Mechanical Reliability for ${p.id}`);
    const cur = moveState(ctx) as MoveState & { vehicle: VehicleMoveState };
    if (roll.total === 12) {
      setTags(ctx, p.id, { [T3.immob]: true, [T3.motion]: null });
      ctx.emit('sk3.vehicle.reliability', { vehicle: p.id, dr: roll.dice as [number, number], result: 'immobilized' });
      ctx.emit('sk1.move.state', { state: { ...cur, halted: true, vehicle: { ...cur.vehicle, stopped: true, started: false } } });
    } else if (roll.total === 11 && d.stallOn11) {
      // Russian Vehicle Note M: a stall; a second DR is the Delay MP wasted (the stop MP among them).
      const wasted = ctx.roll(`Stall: MP wasted by ${p.id}`).total;
      const spend = Math.min(wasted, remaining(cur));
      setTags(ctx, p.id, { [T3.stalled]: true });
      ctx.emit('sk3.vehicle.reliability', { vehicle: p.id, dr: roll.dice as [number, number], result: 'stall', wasted });
      spendVehicle(ctx, cur, spend, { started: false, stopped: true }, remaining(cur) - spend <= 0 ? { halted: true } : {});
    } else ctx.emit('sk3.vehicle.reliability', { vehicle: p.id, dr: roll.dice as [number, number], result: 'ok' });
  }
  exposed(ctx);
}

export const vehicleMoveModule: RuleModule = {
  id: 'sk3.vehicleMove',
  ref: 'SK4 1.1.1, 3.3.2, 7.6, 7.7, 7.10; SK3 Russian Vehicle Note M; ASLRB D5.341',
  summary: 'Vehicle movement: start/stop/Delay MP, VCA and TCA changes, MP costs, Bog, Mechanical Reliability, Motion, CE/BU.',
  requires: ['sk1.movement', 'sk3.vehicles', 'sk2.elevation'],
  install(r) {
    r.event<{ vehicle: PieceId; kind: 'begin' | 'start' | 'restart' | 'stop' | 'delay' | 'turn' | 'turret' | 'end' | 'motion'; mp: number; /** A start of a vehicle already in Motion (no start MP). */ motion?: true; vca?: number; tca?: number; spines?: number; hex: HexId | null }>({ type: MOVING_TARGET_EVENT, apply() {} });
    r.event<{ vehicle: PieceId; dr: [number, number]; result: 'ok' | 'stall' | 'immobilized'; wasted?: number }>({ type: 'sk3.vehicle.reliability', apply() {} });
    r.event<CheckHeldEvent>({ type: CHECK_HELD_EVENT, apply() {} });
    r.event<{ vehicle: PieceId; hex: HexId; dr: [number, number]; drm: number; explain: { id: string; label: string }[]; bogged: boolean; why: 'enter' | 'turn' | 'exit' | 'rubble'; /** Full ASL: one DR for a platoon's Impulse (D14.21), its colored-dr effects resolved by Random Selection there. */ held?: boolean }>({ type: 'sk3.vehicle.bog', apply() {} });
    // `colored` is the modified colored dr; `die` the colored die as rolled, `explain` its modifiers (+1 Mired, SK4 7.6).
    r.event<{ vehicle: PieceId; colored: number; white: number; result: 'freed' | 'mired' | 'immobilized'; mp: number; drm?: number; die?: number; explain?: { id: string; label: string }[] }>({ type: 'sk3.vehicle.unbog', apply() {} });
    r.event<{ vehicle: PieceId; ce: boolean; phase: string }>({ type: 'sk3.vehicle.ce', apply() {} });
    // The CE/BU change is once per phase (SK4 3.7; ASLRB D5.33): its record is that phase's alone, gone when the next Player
    // Turn begins.
    r.on({
      id: 'sk3.vehicle.ceChanged-clear',
      event: 'turn.playerTurn',
      handler(ctx) {
        for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags[T3.ceChanged] !== undefined).sort(byId)) setTags(ctx, p.id, { [T3.ceChanged]: null });
      },
    });

    r.contribute({ id: 'sk3.vehicle.cannotStart.base', query: 'vehicle.cannotStart', layer: 0, apply: (v, { vehicle: id }, env) => v ?? vehicleCannotStart(env, id) });
    r.procedure<VehicleTurnFn>(VEHICLE_TURN, () => (ctx, vca) => turnHull(ctx, vca));
    r.procedure<VehicleBeforeMpFn>(VEHICLE_BEFORE_MP, () => () => true);
    r.procedure<VehicleSmokeFiredFn>(VEHICLE_SMOKE_FIRED, () => () => {});
    // A dug-in AFV (S28/S35 SSR) never changes its VCA nor attempts Motion.
    r.contribute({ id: 'sk3.vehicle.cannotTurn.dugIn', query: 'vehicle.cannotTurn', layer: 0, apply: (v, { vehicle: id }, env) => v ?? (env.state.pieces[id]?.tags[T3.dugIn] ? 'A dug-in vehicle never changes its VCA' : null) });
    r.contribute({ id: 'sk3.vehicle.cannotAttemptMotion.dugIn', query: 'vehicle.cannotAttemptMotion', layer: 0, apply: (v, { vehicle: id }, env) => v ?? (env.state.pieces[id]?.tags[T3.dugIn] ? 'Only a mobile vehicle may attempt Motion' : null) });
    // A Recalled AFV drives for its friendly board edge (SK4 7.10).
    installRecall(r);
    // The stack move's own end (`move.end`) ends a moving vehicle's move only where the vehicle's end would: "A vehicle may
    // end its MPh in Motion without using all its MP only if it has insufficient MP remaining to enter the next hex it
    // wishes to enter" (SK4 3.3.2), never in an enemy AFV's hex it may not stop in, and a stopped vehicle's MP left are
    // spent as Delay first, which only the vehicle's end does.
    r.contribute({
      id: 'sk3.vehicle.move-end',
      query: 'move.endIllegal',
      ref: 'SK4 3.3.2',
      layer: 900,
      apply: (v, _c, env) => {
        if (v) return v;
        const m = movingVehicle(env);
        if (!m) return null;
        const why = endIllegal(env, m.ms, m.p);
        if (why) return why;
        return m.ms.vehicle.stopped && remaining(m.ms) > 0 && m.ms.hex ? 'A stopped vehicle spends its MP left as Delay: end the move with the vehicle' : null;
      },
    });

    // ---------------------------------------------------------------- one vehicle per hex at the end of the MPh
    // Vehicles may share a hex while moving (an extra MP per vehicle there), but "each side may have only
    // one non-wrecked vehicle in each hex at the end of the MPh; if two friendly AFV occupy the same hex
    // at the end of the MPh, the owner must flip one over to its wreck side" (SK4 3.3.2). The phase
    // cannot end while such a hex exists: move one on, or `vmove.wreck` one.
    r.contribute({
      id: 'sk3.vehicle.overstack.end-blocked',
      query: 'phase.endBlocked',
      when: (_c, env) => env.state.phase === 'MPh' && overstackedHexes(env, env.state.attacker).length > 0 && !overstackAllowed(env, env.state.attacker),
      apply: (v, _c, env) => v ?? `Two vehicles in ${overstackedHexes(env, env.state.attacker).join(', ')}: move one on or flip one to its wreck side (SK4 3.3.2)`,
    });
    // "A vehicle that starts its Player Turn in Motion may not Prep Fire and must expend MP even if it is just to stop and
    // Delay" (SK4 3.3.2): the MPh does not end while one that can still move has not.
    r.contribute({
      id: 'sk3.vehicle.motion.end-blocked',
      query: 'phase.endBlocked',
      when: (_c, env) => env.state.phase === 'MPh',
      apply: (v, _c, env) => {
        if (v) return v;
        const due = motionToMove(env);
        return due.length ? `${due.map((p) => vehicle(env, p)!.name).join(', ')} is in Motion: it must expend MP, if only to stop (SK4 3.3.2)` : null;
      },
    });
    r.action<VehicleMoveAction & { type: 'vmove.wreck' }>({
      type: 'vmove.wreck',
      decisionKinds: [PHASE_DECISION],
      legal: (env) =>
        env.state.phase === 'MPh' && !overstackAllowed(env, env.state.attacker)
          ? overstackedHexes(env, env.state.attacker).flatMap((h) => vehiclesInHex(env, h, env.state.attacker, true).sort(byId).map((v) => ({ type: 'vmove.wreck' as const, vehicle: v.id })))
          : [],
      validate: (env, a) => wreckIllegal(env, a.vehicle),
      resolve(ctx, a) {
        const hex = hexOf(ctx.state, pieceOf(ctx, a.vehicle))!;
        applyVehicleEffect(ctx, a.vehicle, 'wreck', `two friendly vehicles in ${hex} at the end of the MPh (SK4 3.3.2)`);
      },
    });

    // ---------------------------------------------------------------- MP allowance and costs
    r.contribute({
      id: 'sk3.mf.vehicle',
      query: 'unit.mf',
      layer: 5,
      when: ({ unit }, env) => !!vehicle(env, pieceOf(env, unit)),
      apply: (_v, { unit }, env) => vehicle(env, pieceOf(env, unit))!.mp,
    });
    // Generic costs (exiting, a DC's placer) for a vehicle: by its own table.
    r.contribute({
      id: 'sk3.move.cost.vehicle',
      query: 'move.cost',
      layer: 5,
      when: ({ unit }, env) => !!moverDef(env, pieceOf(env, unit)),
      apply: (_v, { unit, from, off, to, viaRoad }, env) => vehicleEntryCost(env, pieceOf(env, unit), from ?? off ?? null, to, { viaRoad }),
    });
    r.contribute({
      id: 'sk3.move.stepCost.vehicle',
      query: 'move.stepCost',
      layer: 5,
      when: ({ ms }) => !!ms.vehicle,
      apply: (_v, { ms, to, declared }, env) => vehicleStepCost(env, ms as MoveState & { vehicle: VehicleMoveState }, to, declared),
    });
    r.contribute({
      id: 'sk3.vehicle.stepIllegal.base',
      query: 'vehicle.stepIllegal',
      layer: 0,
      // A concealed vehicle coming on is hidden in the other side's redacted view (A12.2, SK4 8.3): no step of it to judge.
      apply: (_v, { ms, to, declared, ignoreMp, loc }, env) => (env.state.pieces[ms.units[0]!] ? vehicleStepIllegal(env, ms as MoveState & { vehicle: VehicleMoveState }, to, declared, !!ignoreMp, loc) : 'The moving vehicle is not in view'),
    });
    // Bog Check DRM (ASLSK chart p.3): ground pressure, entering woods/a building at half MP, higher terrain.
    type BogCtx = { vehicle: PieceId; hex: HexId; halfMp: boolean; crossing?: HexId };
    // `terrain`: a DRM for the terrain entered, which a hexside crossing (full ASL `crossing`) does not enter.
    const bog = (id: string, label: string | ((c: BogCtx, env: QueryEnv) => string), when: (c: BogCtx, env: QueryEnv) => boolean, drm: (c: BogCtx, env: QueryEnv) => number, terrain = true) =>
      r.contribute({ id: `sk3.bog.${id}`, query: 'vehicle.bogDrm', ref: 'SK4 7.6', label, when: (c, env) => !(terrain && c.crossing) && when(c, env), apply: (v, c, env) => v + drm(c, env) });
    bog('ground-pressure', (c, env) => (vehicle(env, pieceOf(env, c.vehicle))!.groundPressure === 'high' ? '+2 high ground pressure' : '+1 normal ground pressure'), (c, env) => vehicle(env, pieceOf(env, c.vehicle))!.groundPressure !== 'low', (c, env) => (vehicle(env, pieceOf(env, c.vehicle))!.groundPressure === 'high' ? 2 : 1), false);
    bog('tracked', '+1 not Fully Tracked', (c, env) => !vehicle(env, pieceOf(env, c.vehicle))!.tracked, () => 1, false);
    bog('half-mp', (c, env) => (isBuildingHex(env, c.hex) && terrainOf(env, c.hex).id === 'building-stone' ? '+4 entering a stone building at half MP' : `+3 entering ${isBuildingHex(env, c.hex) ? 'a wooden building' : 'woods'} at half MP`), (c, env) => c.halfMp && !isRubbleHex(env, c.hex), (c, env) => (isBuildingHex(env, c.hex) && terrainOf(env, c.hex).id === 'building-stone' ? 4 : 3));
    // A building rubbled at ground level (full ASL) is a rubble hex too (ASLRB B24.4).
    bog('rubble', '+3 entering rubble', (c, env) => isRubbleHex(env, c.hex), () => 3);
    bog('elevation', '+1 gaining elevation into woods', (c, env) => {
      const ms = moveState(env);
      return isWoodsHex(env, c.hex) && !!ms?.from && levelOf(env, c.hex) > levelOf(env, ms.from);
    }, () => 1);

    // ---------------------------------------------------------------- entering a hex: Bog Check, moving target
    // Into woods at all its MP (an Armored Car always so; a Fully Tracked vehicle by declaring all it has left), a vehicle
    // may still spend 1 MP to stop (SK4 1.1.1, 3.3.2; ASLRB B13.41 "other than for ... stopping"): `freeStop`, which
    // also marks the entry for the Bog Check as not at half MP. Any other entry clears it; so do the stop and a start.
    r.procedure<MoveEnterFn>(MOVE_ENTER, (next) => (ctx, ms, to, cost, woods, extra) => {
      if (!ms.vehicle) return next?.(ctx, ms, to, cost, woods, extra);
      const hex = hexOfLoc(to);
      // An entry into woods that spends every MP left, its first hex of the MPh, is the all-MP one, also where that equals
      // half the allotment: it has spent "all of its movement capability" (B13.41, D2.7). After moving, it is the half-MP one.
      // A Minimum Move ends in Motion (ASLRB D2.15, D2.7): no free stop after it, and it is no half-MP entry for the Bog DRM
      // (Q&A [K33] to D2.15, D2.24 & D8.21: no +3 into woods; a stone building's +4 still applies).
      // Into Bypass of the hex (full ASL VBM): neither, the obstacle is not entered (ASLRB D2.3).
      const bypass = ctx.query('vehicle.inBypass', { vehicle: ms.units[0]!, hex }, false);
      const minimum = !bypass && cost >= remaining(ms) && isMinimumMoveInto(ctx, ms as MoveState & { vehicle: VehicleMoveState }, to);
      const allMp = !bypass && vehicleEntryTerrain(ctx, ms, hex) === 'woods' && allMpOpen(ms) && cost >= remaining(ms) && !minimum;
      const v = extra?.vehicle ?? ms.vehicle;
      next?.(ctx, ms, to, cost, woods, { ...extra, vehicle: { ...v, freeStop: allMp, ...(minimum ? { minimumMove: true } : {}) } });
    });
    r.procedure<MoveEnteredFn>(MOVE_ENTERED, (next) => (ctx, ms) => {
      next?.(ctx, ms);
      if (!ms.vehicle || !ms.hex) return;
      const p = pieceOf(ctx, ms.units[0]!);
      // Once a vehicle has moved to a new hex it is a moving target for any Defensive Fire that turn (SK4 3.3.2).
      setTags(ctx, p.id, { [T3.movingTarget]: true });
      // Entering the hex is an MP expenditure like any other: it earns a turret change (SK4 3.3.2) and
      // another Bounding First Fire shot (SK4 3.3.2.2), which the in-place spends count the same way.
      const cost = ms.mfHere;
      ctx.emit('sk1.move.state', { state: { ...ms, vehicle: { ...ms.vehicle, sinceTurret: ms.vehicle.sinceTurret + cost, turretTurned: false, sinceBff: (ms.vehicle.sinceBff ?? 0) + cost } } });
      const bypass = ctx.query('vehicle.inBypass', { vehicle: p.id, hex: ms.hex }, false);
      if (ctx.query('vehicle.bogIn', { vehicle: p.id, hex: ms.hex, turn: false }, bogTerrain(ctx, ms.hex) && !bypass)) {
        // Half MP is the choice the terrain offered, not the MP spent: a vehicle or wreck already there, a Crest Line or
        // Smoke add to the cost of a half-MP entry without making it an all-MP one (SK4 1.1.1, 7.6; ASLRB B13.42, B23.41).
        // Wire or a trench in other terrain is no half-MP entry (ASLRB B26.43, B27.55).
        const terrain = entryTerrain(ctx, ms.hex, ms.viaRoad);
        const halfMp = !bypass && (terrain === 'building' ? !ms.vehicle.freeStop : !!terrain && !ms.vehicle.freeStop && !ms.vehicle.minimumMove);
        if (bogCheck(ctx, p, ms.hex, halfMp, 'enter')) {
          const after = moveState(ctx)!;
          ctx.emit('sk1.move.state', { state: { ...after, halted: true, vehicle: { ...after.vehicle!, stopped: true, started: false, freeStop: false } } });
        }
      }
    });
    // Finishing the move: a vehicle that did not stop is in Motion (SK4 3.3.2).
    r.procedure<MoveFinishFn>(MOVE_FINISH, (next) => (ctx) => {
      const ms = moveState(ctx);
      if (ms?.vehicle) {
        const p = pieceOf(ctx, ms.units[0]!);
        const motion = !ms.vehicle.stopped && !isImmobile(p) && p.loc.kind !== 'eliminated';
        setTags(ctx, p.id, { [T3.motion]: motion ? true : null, ...(motion ? { [T3.movingTarget]: true } : {}) });
        ctx.emit(MOVING_TARGET_EVENT, { vehicle: p.id, kind: motion ? 'motion' : 'end', mp: remaining(ms), hex: ms.hex });
      }
      next?.(ctx);
    });

    // ---------------------------------------------------------------- start
    r.action<VehicleMoveAction & { type: 'vmove.start' }>({
      type: 'vmove.start',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh') return [];
        const ms = moveState(env);
        if (ms) return ms.vehicle && !env.query('vehicle.cannotStart', { vehicle: ms.units[0]! }, null) ? [{ type: 'vmove.start', vehicle: ms.units[0]! }] : [];
        return Object.values(env.state.pieces)
          .filter((p) => p.side === env.state.attacker && vehicle(env, p) && !env.query('vehicle.cannotStart', { vehicle: p.id }, null))
          .sort(byId)
          .map((p) => ({ type: 'vmove.start', vehicle: p.id }));
      },
      validate: (env, a) => env.query('vehicle.cannotStart', { vehicle: a.vehicle }, null),
      resolve: (ctx, a) => startVehicle(ctx, a.vehicle),
    });

    // Begin the MPh where it stands, stopped, without paying the start MP (`vehicleCannotBegin`).
    r.action<VehicleMoveAction & { type: 'vmove.begin' }>({
      type: 'vmove.begin',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh' || moveState(env)) return [];
        return Object.values(env.state.pieces)
          .filter((p) => p.side === env.state.attacker && vehicle(env, p) && !vehicleCannotBegin(env, p.id))
          .sort(byId)
          .map((p) => ({ type: 'vmove.begin', vehicle: p.id }));
      },
      validate: (env, a) => vehicleCannotBegin(env, a.vehicle),
      resolve(ctx, a) {
        const p = pieceOf(ctx, a.vehicle);
        const ms = openVehicleMove(ctx, p, moverDef(ctx, p)!, {});
        // Taken back with `move.cancel` until it does anything (`cancelRefusal`).
        ctx.emit('sk1.move.state', { state: { ...ms, cancel: { spent: { ...ms.spent }, tags: {} } } });
        ctx.emit(MOVING_TARGET_EVENT, { vehicle: p.id, kind: 'begin', mp: 0, hex: ms.hex });
        moveInternals.reAskMover(ctx);
      },
    });

    // ---------------------------------------------------------------- stop, Delay
    r.action<VehicleMoveAction & { type: 'vmove.stop' }>({
      type: 'vmove.stop',
      decisionKinds: [PHASE_DECISION],
      legal: (env) => {
        const m = movingVehicle(env);
        return m && m.ms.vehicle.started && !m.ms.vehicle.stopped && !m.ms.halted && (m.ms.vehicle.freeStop || remaining(m.ms) >= stopMp(env, m.p.id)) && !env.query('vehicle.mustMoveOn', { ms: m.ms }, null) && !enemyAfvStopBar(env, m.ms, m.p) && !env.query('vehicle.stopIllegal', { ms: m.ms }, null) ? [{ type: 'vmove.stop' }] : [];
      },
      validate(env) {
        const m = movingVehicle(env);
        if (!m) return 'No vehicle is moving';
        if (!m.ms.vehicle.started || m.ms.vehicle.stopped) return 'The vehicle is already stopped';
        if (m.ms.halted) return 'The vehicle has already come to a halt';
        if (!m.ms.vehicle.freeStop && remaining(m.ms) < stopMp(env, m.p.id)) return 'Stopping costs 1 MP';
        return env.query('vehicle.mustMoveOn', { ms: m.ms }, null) ?? enemyAfvStopBar(env, m.ms, m.p) ?? env.query('vehicle.stopIllegal', { ms: m.ms }, null);
      },
      resolve(ctx) {
        const m = movingVehicle(ctx)!;
        const cost = m.ms.vehicle.freeStop ? 0 : stopMp(ctx, m.p.id);
        spendVehicle(ctx, m.ms, cost, { stopped: true, started: false, freeStop: false });
        // Motion status ends with the stop (SK4 2.0: "started since the last time it stopped"); it stays a moving target this turn.
        if (inMotion(m.p)) setTags(ctx, m.p.id, { [T3.motion]: null, [T3.movingTarget]: true });
        ctx.emit(MOVING_TARGET_EVENT, { vehicle: m.p.id, kind: 'stop', mp: cost, hex: m.ms.hex });
        if (cost > 0) exposed(ctx);
        else moveInternals.reAskMover(ctx);
      },
    });
    // Delay while Non-Stopped: full ASL Platoon Movement (ASLRB D2.17 "only while the vehicle is stopped or using platoon movement").
    const delayMoving = (env: QueryEnv, id: PieceId) => env.query('vehicle.delayWhileMoving', { vehicle: id }, false);
    r.action<VehicleMoveAction & { type: 'vmove.delay' }>({
      type: 'vmove.delay',
      decisionKinds: [PHASE_DECISION],
      legal: (env) => {
        const m = movingVehicle(env);
        return m && (m.ms.vehicle.stopped || delayMoving(env, m.p.id)) && !m.ms.halted && remaining(m.ms) >= 1 && !env.query('vehicle.mustMoveOn', { ms: m.ms }, null) && !env.query('vehicle.delayIllegal', { ms: m.ms, mp: 1 }, null) ? [{ type: 'vmove.delay', mp: 1 }] : [];
      },
      validate(env, a) {
        const m = movingVehicle(env);
        if (!m) return 'No vehicle is moving';
        if (!m.ms.vehicle.stopped && !delayMoving(env, m.p.id)) return 'Only a stopped vehicle may Delay';
        if (m.ms.halted) return 'The vehicle has come to a halt';
        const mp = a.mp ?? 1;
        if (!(mp > 0) || mp > remaining(m.ms)) return `Delay 1 to ${remaining(m.ms)} MP`;
        return env.query('vehicle.mustMoveOn', { ms: m.ms }, null) ?? env.query('vehicle.delayIllegal', { ms: m.ms, mp }, null);
      },
      resolve(ctx, a) {
        if (!beforeMp(ctx, movingVehicle(ctx)!.p.id)) return;
        const m = movingVehicle(ctx)!;
        const mp = a.mp ?? 1;
        spendVehicle(ctx, m.ms, mp, {});
        ctx.emit(MOVING_TARGET_EVENT, { vehicle: m.p.id, kind: 'delay', mp, hex: m.ms.hex });
        exposed(ctx);
      },
    });

    // ---------------------------------------------------------------- turning the hull and the turret
    r.action<VehicleMoveAction & { type: 'vmove.turn' }>({
      type: 'vmove.turn',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const m = movingVehicle(env);
        if (!m || !m.ms.vehicle.started || m.ms.halted) return [];
        const out: { type: 'vmove.turn'; vca: number }[] = [];
        for (let vca = 0; vca < SPINES; vca++) if (!turnRefusal(env, m.ms, m.p, vca)) out.push({ type: 'vmove.turn', vca });
        return out;
      },
      validate(env, a) {
        const m = movingVehicle(env);
        if (!m) return 'No vehicle is moving';
        return turnRefusal(env, m.ms, m.p, a.vca);
      },
      resolve(ctx, a) {
        ctx.proc<VehicleTurnFn>(VEHICLE_TURN)(ctx, a.vca);
      },
    });
    r.action<VehicleMoveAction & { type: 'vmove.turret' }>({
      type: 'vmove.turret',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const m = movingVehicle(env);
        if (!m || turretIllegal(env, m.ms, m.p, null)) return [];
        return [0, 1, 2, 3, 4, 5].filter((tca) => tca !== tcaOf(env, m.p)).map((tca) => ({ type: 'vmove.turret' as const, tca }));
      },
      validate(env, a) {
        const m = movingVehicle(env);
        if (!m) return 'No vehicle is moving';
        return turretIllegal(env, m.ms, m.p, a.tca);
      },
      resolve(ctx, a) {
        const m = movingVehicle(ctx)!;
        setTags(ctx, m.p.id, { [T2.ca]: a.tca });
        // The first turn after an expenditure uses it up; later ones before the next expenditure refine it.
        ctx.emit('sk1.move.state', { state: { ...m.ms, vehicle: { ...m.ms.vehicle, sinceTurret: m.ms.vehicle.turretTurned ? m.ms.vehicle.sinceTurret : 0, turretTurned: true } } });
        ctx.emit(MOVING_TARGET_EVENT, { vehicle: m.p.id, kind: 'turret', mp: 0, tca: a.tca, hex: m.ms.hex });
        moveInternals.reAskMover(ctx);
      },
    });

    // ---------------------------------------------------------------- ending the move
    r.action<VehicleMoveAction & { type: 'vmove.end' }>({
      type: 'vmove.end',
      decisionKinds: [PHASE_DECISION],
      legal: (env) => {
        const m = movingVehicle(env);
        if (!m) return [];
        if (!endIllegal(env, m.ms, m.p)) return [{ type: 'vmove.end' }];
        // Short of the MP for the hex it wishes to enter (SK4 3.3.2): one way to end in Motion per such hex.
        const cands = m.ms.hex ? statics(env).map.neighbors(m.ms.hex) : moveInternals.offboardTargets(env, m.ms);
        return cands.filter((to) => !endIllegal(env, m.ms, m.p, to)).map((toward) => ({ type: 'vmove.end' as const, toward }));
      },
      validate(env, a) {
        const m = movingVehicle(env);
        if (!m) return 'No vehicle is moving';
        return endIllegal(env, m.ms, m.p, a.toward);
      },
      resolve(ctx) {
        const m = movingVehicle(ctx)!;
        const left = remaining(m.ms);
        if (m.ms.vehicle.stopped && left > 0 && m.ms.hex) {
          if (!beforeMp(ctx, m.p.id)) return;
          // MP left when the move ends are spent in that hex as Delay (SK4 3.3.2): one more First Fire chance.
          spendVehicle(ctx, m.ms, left, { ending: true });
          ctx.emit(MOVING_TARGET_EVENT, { vehicle: m.p.id, kind: 'delay', mp: left, hex: m.ms.hex });
          exposed(ctx);
          return;
        }
        // No MP to Delay: the move is over where it stands, and the defender may still fire at it there (SK1 3.3.1).
        ctx.emit('sk1.move.state', { state: { ...m.ms, vehicle: { ...m.ms.vehicle, ending: true } } });
        moveInternals.endStack(ctx);
      },
    });

    // ---------------------------------------------------------------- Bounding First Fire (SK4 3.3.2.2)
    // The moving vehicle's MA; full ASL, its ordnance Secondary Armament too (`vehicle.bffWeapon`, ASLRB D3.3).
    const bffWeapon = (env: QueryEnv, v: PieceId, w: PieceId) => env.query('vehicle.bffWeapon', { vehicle: v, weapon: w }, w === v);
    r.action<Action & { type: 'vmove.bff'; shot: OrdnanceShot }>({
      type: 'vmove.bff',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const m = movingVehicle(env);
        if (!m || !m.ms.hex) return [];
        // Enemy-held hexes the vehicle can see from where it stands (a blocked shot would still count as its fire).
        const from = m.ms.hex;
        // Only hexes holding an enemy unit or "?" it may fire at (`piece.fireTarget`): a hidden one is never offered.
        const targets = [...new Set(Object.values(env.state.pieces).filter((p) => p.side !== m.p.side && p.loc.kind === 'hex' && isFireTargetFor(env, p, m.p.side)).map((p) => (p.loc as { hex: HexId }).hex))].filter(
          (t) => t === from || env.query('los.trace', { from, to: t }, { clear: true, hindrance: 0, parts: [] }).clear,
        );
        // The Area Target Type is never Bounding First Fire (SK4 3.3.2.2).
        return simpleShots(env, m.p.side, targets, 'bounding').filter((s) => bffWeapon(env, m.p.id, s.weapon) && s.targetType !== 'ATT').map((shot) => ({ type: 'vmove.bff' as const, shot }));
      },
      validate(env, a) {
        const m = movingVehicle(env);
        if (!m) return 'No vehicle is moving';
        if (!bffWeapon(env, m.p.id, a.shot.weapon)) return 'Only the moving vehicle fires Bounding First Fire';
        if (!m.ms.hex) return 'Fire from the map';
        if (a.shot.targetType === 'ATT') return 'The Area Target Type cannot be used as Bounding First Fire';
        return env.query('ordnance.illegal', { shot: a.shot, mode: 'bounding', side: m.p.side }, null);
      },
      resolve(ctx, a, d) {
        if (!ctx.proc<OrdnancePauseFn>(OP.pause)(ctx, a, d)) resolveBff(ctx, a);
      },
    });
    const resolveBff = (ctx: Ctx, a: { shot: OrdnanceShot }) => {
      ctx.proc<OrdnanceFireFn>(OP.fire)(ctx, a.shot, 'bounding');
      if (!ctx.state.result) moveInternals.reAskMover(ctx);
    };
    r.procedure<OrdnanceResumeFn>(OP.resume, (next) => (ctx, a, d) => (a.type === 'vmove.bff' ? resolveBff(ctx, a as Action & { shot: OrdnanceShot }) : next?.(ctx, a, d)));

    // ---------------------------------------------------------------- vehicular smoke dispensers (SK4 7.5)
    r.event<{ vehicle: PieceId; kind: 'sD' | 'sM' | 'sP' | 'sN'; dr: [number, number]; drm: number; n: number; placed: boolean; hex: HexId; drms?: SmokeDrms; caChange?: { tca: number; spines: number; drm: number } }>({ type: 'sk3.vehicle.smoke', apply() {} });
    const SM_NO_TARGET = 'Choose a hex for the Smoke Mortar';
    /**
     * The TCA a Smoke Mortar at `at` fires into `target` with: the current one if it covers the hex, else `tca` when given,
     * else the nearest that does. "If the AFV changes its TCA to fire a sM, a DRM will apply to the usage DR as if it were
     * firing" (SK4 7.5; ASLRB D13.32 "Whenever an AFV changes its CA to fire its sM, the appropriate Case A TH DRM
     * applies"). Null when no turn can cover it: an NT AFV's sM fires within its VCA (SK4 7.5 speaks of a TCA change).
     */
    const smSpine = (env: QueryEnv, p: Piece, at: HexId, target: HexId, tca?: number): number | null => {
      const map = statics(env).map;
      const from = map.hex(at)!.cube;
      const to = map.hex(target)!.cube;
      const now = tcaOf(env, p);
      if (tca === undefined && pieceCovers(env, p.id, from, now, to, target)) return now;
      if (vehicle(env, p)!.turret === 'NT') return null;
      if (tca !== undefined) return Number.isInteger(tca) && tca >= 0 && tca < SPINES && pieceCovers(env, p.id, from, tca, to, target) ? tca : null;
      return pieceNearestSpine(env, p.id, from, now, to, target);
    };
    /** The Case A DRM of a turret turned `spines` hexspines, doubled in woods, a building or rubble (ASLRB C5.11), as the MA's. */
    const smCaDrm = (env: QueryEnv, p: Piece, at: HexId, spines: number): number => {
      const close = woodsBuildingOrRubble(env, at) && !isWoodsRoad(env, at) && !env.query('vehicle.inBypass', { vehicle: p.id, hex: at }, false);
      return caChangeDrm(vehicle(env, p)!.turret, spines) * (close ? 2 : 1);
    };
    // "any hex of the firer's choice that is at a range of 1-3 hexes from the AFV within its LOS and TCA" (turning the TCA
    // to it if need be); "An AFV may not fire a sM from inside a building" (SK4 7.5). The cheap tests first: the LOS last.
    const smTargetIllegal = (env: QueryEnv, p: Piece, at: HexId, target: HexId, tca?: number): string | null => {
      const map = statics(env).map;
      const dist = map.distance(at, target);
      if (!map.hex(target) || dist < 1 || dist > 3) return 'A Smoke Mortar reaches 1 to 3 hexes';
      if (smSpine(env, p, at, target, tca) === null)
        return tca !== undefined ? 'That Turret Covered Arc does not hold the target hex' : 'A Smoke Mortar fires within the TCA (this AFV has no turret to turn)';
      if (isBuildingHex(env, at)) return 'A Smoke Mortar cannot fire from inside a building';
      const hexRule = env.query('vehicle.smTargetIllegal', { vehicle: p.id, from: at, target }, null);
      if (hexRule) return hexRule;
      if (!env.query('los.trace', { from: at, to: target }, { clear: true, hindrance: 0, parts: [] }).clear) return "The Smoke Mortar's target hex is out of the AFV's LOS";
      return null;
    };
    /** The hexes a Smoke Mortar at `at` may fire into, as validation accepts them (1 to 3 hexes away, TCA, LOS). */
    const smTargets = (env: QueryEnv, p: Piece, at: HexId): HexId[] => {
      const map = statics(env).map;
      const near = new Set<HexId>([at]);
      let ring: HexId[] = [at];
      for (let i = 0; i < 3; i++) ring = ring.flatMap((h) => map.neighbors(h)).filter((h) => !near.has(h) && !!near.add(h));
      near.delete(at);
      return [...near].sort().filter((h) => !smTargetIllegal(env, p, at, h));
    };
    const smokeIllegal = (env: QueryEnv, id: PieceId, side: string, target: HexId | undefined, defending: boolean, tca?: number, kind?: string): string | null => {
      const p = env.state.pieces[id];
      const d = p && vehicle(env, p);
      if (!p || !d) return 'Not a vehicle';
      if (p.side !== side) return 'Not your vehicle';
      const disp = dispenserOf(env, id, kind);
      if (!disp) return kind && smokeDispensers(env, id).length ? `The vehicle has no ${kind} it may use` : 'The vehicle has no smoke dispenser';
      if (isWreck(p) || !crewCanAct(p)) return 'The crew cannot use the dispenser now';
      if (p.tags[T3.smokeUsed]) return 'The dispenser was used this Player Turn';
      if (fireMarker(p) || p.tags[T3.bff] || swHeldBy(env.state, id).some((w) => fireMarker(w))) return 'A vehicle that has fired a weapon this Player Turn may not dispense smoke';
      const barred = env.query('vehicle.smokeIllegal', { vehicle: id, defending }, null);
      if (barred) return barred;
      if (disp.kind === 'sP' && !isCe(p)) return 'Smoke Pots need a Crew Exposed crew';
      if (disp.kind === 'sN' && isCe(p)) return 'The Nahverteidigungswaffe needs a Buttoned Up crew';
      const at = hexOf(env.state, p);
      if (!at || !statics(env).map.hex(at)) return 'The vehicle is not on the map';
      if (!defending) {
        const ms = moveState(env);
        if (!ms?.vehicle || ms.units[0] !== id) return 'In your MPh the vehicle must be the one moving';
        const bar = env.query('vehicle.mphSmokeIllegal', { vehicle: id }, null);
        if (bar) return bar;
        if (!disp || remaining(ms) < 1) return 'Dispensing smoke costs 1 MP';
      }
      if (disp.kind === 'sM') {
        if (!target) return SM_NO_TARGET;
        return smTargetIllegal(env, p, at, target, tca);
      } else if (target && target !== at) return 'This dispenser smokes its own hex';
      return null;
    };
    /** The usage DRM's parts of `p`'s dispenser `disp` at `hex` (its own hex, or an sM's target), and the sM's TCA turn. */
    const smokeDrms = (env: QueryEnv, p: Piece, disp: SmokeDispenser, at: HexId, hex: HexId, tca?: number) => {
      const out: SmokeDrms = {};
      if (!isCe(p)) out.bu = 1;
      const ms = moveState(env);
      // "A moving/Non-Stopped AFV must add +2 to its sM usage DR" (SK4 7.5; ASLRB D13.32): moving as a Moving Target is
      // (C.8: it entered a new hex this Player Turn or is in Motion), even if it has Stopped since (Q&A to D13.32).
      if (disp.kind === 'sM' && (inMotion(p) || isMovingTarget(p) || (ms?.vehicle && ms.units[0] === p.id && !ms.vehicle.stopped))) out.moving = 2;
      if (disp.kind === 'sM') {
        const h = env.query('los.trace', { from: at, to: hex }, { clear: true, hindrance: 0, parts: [] }).hindrance;
        if (h) out.hindrance = h;
      }
      // A TCA change to fire the sM pays Case A on the usage DR (SK4 7.5; ASLRB D13.32).
      const spine = disp.kind === 'sM' ? smSpine(env, p, at, hex, tca) : null;
      const spines = spine === null ? 0 : pieceArcChange(env, p.id, tcaOf(env, p), spine);
      if (spines > 0) out.caseA = smCaDrm(env, p, at, spines);
      return { drms: out, spine, spines };
    };
    const dispense = (ctx: Ctx, id: PieceId, target: HexId | undefined, defending: boolean, tca?: number, kind?: string) => {
      const p = pieceOf(ctx, id);
      const d = vehicle(ctx, p)!;
      const disp = dispenserOf(ctx, id, kind)!;
      const at = hexOf(ctx.state, p)!;
      const hex = disp.kind === 'sM' ? target! : at;
      const ms = moveState(ctx);
      const { drms, spine, spines } = smokeDrms(ctx, p, disp, at, hex, tca);
      const caDrm = drms.caseA ?? 0;
      const drm = (drms.bu ?? 0) + (drms.moving ?? 0) + (drms.hindrance ?? 0) + caDrm;
      const roll = ctx.roll(`${disp.kind}${disp.n} smoke by ${id}`);
      const placed = roll.total + drm <= disp.n;
      setTags(ctx, id, { [T3.smokeUsed]: true });
      if (placed) ctx.proc<VehicleSmokeFiredFn>(VEHICLE_SMOKE_FIRED)(ctx, id);
      ctx.emit('sk3.vehicle.smoke', { vehicle: id, kind: disp.kind, dr: roll.dice as [number, number], drm, n: disp.n, placed, hex, ...(drm ? { drms } : {}), ...(spines > 0 ? { caChange: { tca: spine!, spines, drm: caDrm } } : {}) });
      // "in all cases the CA actually changes ... only if the sM successfully fires" (ASLRB D13.32). In the opponent's MPh the
      // turn is this phase's, owed by its later Defensive First Fire by CA-restricted weapons (D3.51, the turret's turn record,
      // no weapon having paid); in its own MPh its Bounding First Fire pays no Case A (C5.13) and the turn uses the turret
      // change its 1 MP earns (3.3.2).
      if (placed && spines > 0) setTags(ctx, id, { [T2.ca]: spine!, ...(defending ? { [TCA_TURN.phase]: firePhaseKeyOf(ctx), [TCA_TURN.spines]: spines, [TCA_TURN.paid]: '' } : {}) });
      if (placed) {
        // Dispersed Smoke, a +2 ⅝" counter (SK4 1.2.5, 7.5), added to any already in the hex (ASLRB A24.2).
        const m = ctx.state.hexMarkers[hex];
        for (const e of smoke58Markers(hex, m, [...smoke58Counters(m), { kind: 'smoke', dispersed: true, side: p.side }])) ctx.emit('hex.marker', e);
        ctx.emit('sk2.smoke.placed', { hex, kind: 'smoke', dispersed: true, side: p.side });
      }
      // In its own MPh a successful attempt costs 1 MP (an opportunity for Defensive First Fire).
      if (!defending && placed && ms?.vehicle) {
        spendVehicle(ctx, ms as MoveState & { vehicle: VehicleMoveState }, 1, spines > 0 ? { sinceTurret: 0 } : {});
        exposed(ctx);
        return;
      }
      if (!defending) moveInternals.reAskMover(ctx);
    };
    r.contribute({
      id: 'sk3.vehicle.smokeDrms',
      query: 'vehicle.smokeDrms',
      ref: 'SK4 7.5',
      apply(v, { vehicle: id, target, tca, kind }, env) {
        const p = env.state.pieces[id];
        const disp = p && dispenserOf(env, id, kind);
        const at = p && hexOf(env.state, p);
        if (!p || !disp || !at) return v;
        return smokeDrms(env, p, disp, at, disp.kind === 'sM' ? (target ?? at) : at, tca).drms;
      },
    });
    // `kind` names the dispenser when the vehicle may choose among several (`vehicle.smokeDispensers`; full ASL only).
    r.action<Action & { type: 'vmove.smoke'; target?: HexId; tca?: number; kind?: SmokeDispenser['kind'] }>({
      type: 'vmove.smoke',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const m = movingVehicle(env);
        if (!m || !m.ms.hex) return [];
        const list = smokeDispensers(env, m.p.id);
        return list.flatMap((disp) => {
          const kind = list.length > 1 ? { kind: disp.kind } : {};
          if (disp.kind !== 'sM') return smokeIllegal(env, m.p.id, m.p.side, undefined, false, undefined, disp.kind) ? [] : [{ type: 'vmove.smoke' as const, ...kind }];
          // A Smoke Mortar's target: any hex 1 to 3 hexes away (SK4 7.5), as validation accepts. The vehicle's own
          // conditions are judged once, then each hex.
          if (smokeIllegal(env, m.p.id, m.p.side, undefined, false, undefined, disp.kind) !== SM_NO_TARGET) return [];
          return smTargets(env, m.p, m.ms.hex!).map((target) => ({ type: 'vmove.smoke' as const, target, ...kind }));
        });
      },
      validate(env, a) {
        const m = movingVehicle(env);
        if (!m) return 'No vehicle is moving';
        return smokeIllegal(env, m.p.id, m.p.side, a.target, false, a.tca, a.kind);
      },
      resolve: (ctx, a) => {
        if (beforeMp(ctx, movingVehicle(ctx)!.p.id)) dispense(ctx, movingVehicle(ctx)!.p.id, a.target, false, a.tca, a.kind);
      },
    });
    // During the enemy MPh any dispenser, a Smoke Mortar too, may be used like Defensive First Fire, after a MF/MP
    // expenditure in the vehicle's LOS ("a smoke dispenser usage attempt can be made following any MP/MF expenditure by an
    // opposing unit in the vehicle's LOS as if it were intervening with Defensive First Fire", SK4 7.5; ASLRB D13.2).
    r.action<Action & { type: 'defSmoke'; vehicle: PieceId; target?: HexId; tca?: number; kind?: SmokeDispenser['kind'] }>({
      type: 'defSmoke',
      decisionKinds: ['firstFire'],
      legal(env) {
        const ms = moveState(env);
        if (!ms?.hex) return [];
        const side = env.state.sides.find((s) => s !== env.state.attacker)!;
        return Object.values(env.state.pieces)
          .filter((p) => p.side === side && !!vehicle(env, p))
          .sort(byId)
          .flatMap((p) => {
            const at = hexOf(env.state, p);
            const list = smokeDispensers(env, p.id);
            if (!at || !list.length) return [];
            if (!env.query('los.trace', { from: at, to: ms.hex! }, { clear: true, hindrance: 0, parts: [] }).clear) return [];
            return list.flatMap((disp) => {
              const kind = list.length > 1 ? { kind: disp.kind } : {};
              const why = smokeIllegal(env, p.id, side, undefined, true, undefined, disp.kind);
              if (why && !(disp.kind === 'sM' && why === SM_NO_TARGET)) return [];
              if (disp.kind !== 'sM') return [{ type: 'defSmoke' as const, vehicle: p.id, ...kind }];
              return smTargets(env, p, at).map((target) => ({ type: 'defSmoke' as const, vehicle: p.id, target, ...kind }));
            });
          });
      },
      validate(env, a) {
        const ms = moveState(env);
        if (!ms?.hex) return 'Nothing is moving';
        const p = env.state.pieces[a.vehicle];
        const at = p && hexOf(env.state, p);
        if (!at || !env.query('los.trace', { from: at, to: ms.hex }, { clear: true, hindrance: 0, parts: [] }).clear) return 'The moving unit is not in the vehicle\'s LOS';
        return smokeIllegal(env, a.vehicle, a.side, a.target, true, a.tca, a.kind);
      },
      resolve(ctx, a) {
        dispense(ctx, a.vehicle, a.target, true, a.tca, a.kind);
        // The defender keeps the floor: the dispenser is no weapon, it may still fire.
        ctx.popDecision();
        moveInternals.offerFirstFire(ctx);
      },
    });

    // ---------------------------------------------------------------- Motion Status attempt (SK4 3.3.2.1)
    // `group`: the vehicles of one group attempt (full ASL, ASLRB D14.211), each with an event of its own.
    r.event<{ vehicle: PieceId; dr: number; mp: number; success: boolean; drm?: number; group?: PieceId[] }>({ type: 'sk3.vehicle.motionAttempt', apply() {} });
    // The other side reads a group attempt with the vehicles he sees (a "?" member left out, A12.1); the event of a
    // vehicle he does not see is not told at all.
    r.redact({ id: 'sk3.vehicle.motionAttempt.redact', events: ['sk3.vehicle.motionAttempt'], redactEvent: redactUnseenMembers });
    /** Why vehicle `id` itself may not take part in a Motion attempt, whatever moves. */
    const motionSelfIllegal = (env: QueryEnv, id: PieceId, side: string): string | null => {
      const p = env.state.pieces[id];
      if (!p || !vehicle(env, p)) return 'Not a vehicle';
      if (p.side !== side) return 'Not your vehicle';
      if (!isMobile(p)) return 'Only a mobile vehicle may attempt Motion';
      const never = env.query('vehicle.cannotAttemptMotion', { vehicle: id }, null);
      if (never) return never;
      if (fireMarker(p) || p.tags[T2.intensive] || swHeldBy(env.state, id).some((w) => fireMarker(w) && !env.query('vehicle.mgFiredByOther', { mg: w.id }, false))) return 'A vehicle marked First/Final/Intensive Fire may not attempt Motion';
      if (p.tags[MOTION_TRIED]) return 'One Motion attempt per enemy MPh';
      return null;
    };
    /** The vehicles of `id`'s Motion attempt that may take part in it (`id` first). */
    const motionGroup = (env: QueryEnv, id: PieceId, side: string): PieceId[] => {
      const group = env.query('vehicle.motionGroup', { vehicle: id }, [id]);
      return [id, ...group.filter((g) => g !== id).sort()].filter((g) => !motionSelfIllegal(env, g, side));
    };
    const motionIllegal = (env: QueryEnv, id: PieceId, side: string): string | null => {
      const self = motionSelfIllegal(env, id, side);
      if (self) return self;
      const group = motionGroup(env, id, side);
      if (group.length <= 1) return motionTriggerIllegal(env, id);
      // One AFV of the group in whose LOS the unit spent its MF/MP suffices (ASLRB D14.211).
      const whys = group.map((g) => motionTriggerIllegal(env, g));
      return whys.every(Boolean) ? whys[0]! : null;
    };
    /** Why the enemy unit now moving is no trigger for `id`'s Motion attempt. */
    const motionTriggerIllegal = (env: QueryEnv, id: PieceId): string | null => {
      const p = env.state.pieces[id]!;
      const ms = moveState(env);
      if (!ms?.hex) return 'Nothing is moving';
      const at = hexOf(env.state, p);
      if (!at || !env.query('los.trace', { from: at, to: ms.hex }, { clear: true, hindrance: 0, parts: [] }).clear) return 'The moving unit is not in the vehicle\'s LOS';
      // The enemy unit must not have been in the AFV's LOS at the start of the Player Turn.
      const seen = (env.state.ext['sk3.losStart'] as Record<PieceId, PieceId[]> | undefined)?.[id] ?? [];
      if (ms.units.some((u) => seen.includes(u))) return 'That unit was already in the vehicle\'s LOS when the Player Turn began';
      if (env.query('vehicle.motionSeenEarlier', { vehicle: id, ms }, false)) return 'That unit was in the vehicle\'s LOS earlier in this MPh, before it entered it again (ASLRB D2.401)';
      return null;
    };
    /**
     * The MF/MP the enemy unit spent in the LOS of a member it may trigger the attempt for (D14.211: "in the LOS of only one
     * AFV in that platoon"): a member that saw it at the start of the Player Turn adds nothing (Q&A [K33] to D2.401 & D14.2).
     */
    const groupMp = (env: QueryEnv, group: PieceId[]): number => Math.max(0, ...group.filter((id) => !motionTriggerIllegal(env, id)).map((id) => motionMp(env, pieceOf(env, id))));
    r.contribute({
      id: 'sk3.vehicle.motionOffer',
      query: 'vehicle.motionOffer',
      layer: 0,
      apply: (_v, { vehicle: id }, env) => {
        const p = env.state.pieces[id];
        if (!p || motionIllegal(env, id, p.side)) return null;
        const group = motionGroup(env, id, p.side);
        return { group, mp: group.length > 1 ? groupMp(env, group) : motionMp(env, p), drm: env.query('vehicle.motionDrm', { vehicle: id }, 0) };
      },
    });
    r.action<Action & { type: 'defMotion'; vehicle: PieceId }>({
      type: 'defMotion',
      decisionKinds: ['firstFire'],
      legal(env) {
        const side = env.state.sides.find((s) => s !== env.state.attacker)!;
        return Object.values(env.state.pieces).filter((p) => p.side === side && vehicle(env, p) && !motionIllegal(env, p.id, side)).sort(byId).map((p) => ({ type: 'defMotion' as const, vehicle: p.id }));
      },
      validate: (env, a) => motionIllegal(env, a.vehicle, a.side),
      resolve(ctx, a) {
        const p = pieceOf(ctx, a.vehicle);
        const at = hexOf(ctx.state, p)!;
        const group = motionGroup(ctx, a.vehicle, a.side);
        if (group.length > 1) {
          motionGroupAttempt(ctx, a.side, group);
          return;
        }
        const mp = motionMp(ctx, p);
        // A drm to the dr (none in the Starter Kit; full ASL radioless AFV, ASLRB D14.23, D14.211).
        const drm = ctx.query('vehicle.motionDrm', { vehicle: a.vehicle }, 0);
        const dr = ctx.roll(`Motion attempt by ${a.vehicle} (needs ≤ ${mp}${drm ? `, drm ${drm > 0 ? '+' : ''}${drm}` : ''})`, 1).dice[0]!;
        const success = dr + drm <= mp;
        setTags(ctx, a.vehicle, { [MOTION_TRIED]: true });
        ctx.emit('sk3.vehicle.motionAttempt', { vehicle: a.vehicle, dr, mp, success, ...(drm ? { drm } : {}) });
        // "Each time a vehicle with a red MP number expends a start MP or makes a successful Motion Attempt, its owner must
        // make a DR" (SK4 3.3.2), a vehicle already in Motion that attempts to change its facing among them (3.3.2.1: "A
        // vehicle already in Motion may also attempt"; ASLRB D2.401 "In any case"). A 12 Immobilizes it and a stall (11 for a
        // Russian Vehicle Note M AFV) fails the attempt: "neither Motion nor VCA change" (D2.401).
        let moving = false;
        if (success) {
          const d = vehicle(ctx, p)!;
          const roll = ctx.query('vehicle.redMp', { vehicle: a.vehicle }, !!d.redMp) ? ctx.roll(`Mechanical Reliability for ${a.vehicle}`) : null;
          if (roll && roll.total === 12) {
            setTags(ctx, a.vehicle, { [T3.immob]: true, [T3.motion]: null });
            ctx.emit('sk3.vehicle.reliability', { vehicle: a.vehicle, dr: roll.dice as [number, number], result: 'immobilized' });
          } else if (roll && roll.total === 11 && d.stallOn11) {
            ctx.emit('sk3.vehicle.reliability', { vehicle: a.vehicle, dr: roll.dice as [number, number], result: 'stall' });
          } else {
            if (roll) ctx.emit('sk3.vehicle.reliability', { vehicle: a.vehicle, dr: roll.dice as [number, number], result: 'ok' });
            setTags(ctx, a.vehicle, { [T3.motion]: true, [T3.movingTarget]: true });
            moving = true;
          }
        }
        ctx.popDecision();
        // Success: the AFV may now freely change its VCA/TCA, a decision of its own before the defender
        // gets back to the First Fire question.
        if (success && moving) {
          ctx.pushDecision({ kind: MOTION_FACING, owner: a.side, deadlineClass: 'interrupt', data: { vehicle: a.vehicle, hex: at } });
          return;
        }
        moveInternals.offerFirstFire(ctx);
      },
    });
    r.contribute({ id: 'sk3.vehicle.motionMp', query: 'vehicle.motionMp', layer: 0, apply: (_v, { vehicle: id }, env) => motionMp(env, pieceOf(env, id)) });

    // ---------------------------------------------------------------- facing after a Motion attempt (SK4 3.3.2.1)
    // The AFV "may freely change its VCA/TCA except that if required to by terrain restrictions, it must first
    // pass a Bog Check": any number of hexspines, no MP; in woods or a building a Bog Check (7.6) before each
    // hexspine the hull turns ("one Bog DR per hexspine", ASLRB D8.2), and bogging ends the change. The turret
    // alone needs no check.
    r.event<{ vehicle: PieceId; kind: 'hull' | 'turret'; vca: number; tca: number; spines: number; hex: HexId }>({ type: 'sk3.vehicle.motionTurn', apply() {} });
    const facingVehicle = (env: QueryEnv): Piece | null => {
      const top = env.state.decisions[env.state.decisions.length - 1];
      if (top?.kind !== MOTION_FACING) return null;
      const p = env.state.pieces[top.data?.['vehicle'] as PieceId];
      return p && isMobile(p) && hexOf(env.state, p) ? p : null;
    };
    const facingIllegal = (env: QueryEnv, a: { vehicle: PieceId; side: SideId }): string | null => {
      const p = facingVehicle(env);
      if (!p) return 'No vehicle is changing its facing';
      if (p.id !== a.vehicle) return 'Not the vehicle that went into Motion';
      if (p.side !== a.side) return 'Not your vehicle';
      return null;
    };
    const endFacing = (ctx: Ctx, id: PieceId) => {
      const top = ctx.state.decisions[ctx.state.decisions.length - 1];
      const queue = (top?.data?.['queue'] as PieceId[] | undefined) ?? [];
      ctx.popDecision();
      // The next vehicle of a group's Motion attempt turns in its turn (ASLRB D14.211).
      const next = queue.filter((q) => { const n = ctx.state.pieces[q]; return !!n && isMobile(n) && !!hexOf(ctx.state, n); });
      if (next.length && top) {
        ctx.pushDecision({ kind: MOTION_FACING, owner: top.owner, deadlineClass: 'interrupt', data: { vehicle: next[0]!, hex: hexOf(ctx.state, pieceOf(ctx, next[0]!))!, queue: next.slice(1) } });
        return;
      }
      moveInternals.offerFirstFire(ctx);
    };
    /**
     * A group's one Motion attempt (full ASL, ASLRB D14.211): one dr with the group's drm, for all; one Mechanical Reliability DR for those with red MP that succeed (D14.21: one DR per condition, Random
     * Selection, A.9, for a 12; a stall fails the attempt for all, D2.401); then each in Motion changes its facing in turn.
     */
    const motionGroupAttempt = (ctx: Ctx, side: SideId, group: PieceId[]) => {
      const drm = ctx.query('vehicle.motionDrm', { vehicle: group[0]! }, 0);
      const dr = ctx.roll(`Motion attempt by ${group.join(', ')}${drm ? ` (drm ${drm > 0 ? '+' : ''}${drm})` : ''}`, 1).dice[0]!;
      const mp = groupMp(ctx, group);
      const success = dr + drm <= mp;
      for (const id of group) {
        setTags(ctx, id, { [MOTION_TRIED]: true });
        ctx.emit('sk3.vehicle.motionAttempt', { vehicle: id, dr, mp, success, ...(drm ? { drm } : {}), group });
      }
      const ok: PieceId[] = success ? group : [];
      const red = ok.filter((id) => ctx.query('vehicle.redMp', { vehicle: id }, !!vehicle(ctx, pieceOf(ctx, id))!.redMp));
      let moving = ok;
      if (red.length) {
        const roll = ctx.roll(`Mechanical Reliability for ${red.join(', ')}`);
        if (roll.total === 12) {
          let hit = red;
          if (red.length > 1) {
            const rolls = red.map((id) => ({ id, dr: ctx.roll(`Random Selection (Mechanical Reliability): ${id}`, 1).total }));
            const top = Math.max(...rolls.map((r) => r.dr));
            hit = rolls.filter((r) => r.dr === top).map((r) => r.id);
          }
          for (const id of red) {
            if (hit.includes(id)) {
              setTags(ctx, id, { [T3.immob]: true, [T3.motion]: null });
              ctx.emit('sk3.vehicle.reliability', { vehicle: id, dr: roll.dice as [number, number], result: 'immobilized' });
            } else ctx.emit('sk3.vehicle.reliability', { vehicle: id, dr: roll.dice as [number, number], result: 'ok' });
          }
          moving = ok.filter((id) => !hit.includes(id));
        } else if (roll.total === 11 && red.some((id) => vehicle(ctx, pieceOf(ctx, id))!.stallOn11)) {
          for (const id of red) ctx.emit('sk3.vehicle.reliability', { vehicle: id, dr: roll.dice as [number, number], result: 'stall' });
          moving = [];
        } else for (const id of red) ctx.emit('sk3.vehicle.reliability', { vehicle: id, dr: roll.dice as [number, number], result: 'ok' });
      }
      for (const id of moving) setTags(ctx, id, { [T3.motion]: true, [T3.movingTarget]: true });
      ctx.popDecision();
      if (moving.length) {
        ctx.pushDecision({ kind: MOTION_FACING, owner: side, deadlineClass: 'interrupt', data: { vehicle: moving[0]!, hex: hexOf(ctx.state, pieceOf(ctx, moving[0]!))!, queue: moving.slice(1) } });
        return;
      }
      moveInternals.offerFirstFire(ctx);
    };
    r.action<Action & { type: 'defMotion.turn'; vehicle: PieceId; vca: number }>({
      type: 'defMotion.turn',
      decisionKinds: [MOTION_FACING],
      legal(env) {
        const p = facingVehicle(env);
        return p ? [0, 1, 2, 3, 4, 5].filter((vca) => vca !== vcaOf(p) && !hullTurnTooFar(env, p, vca)).map((vca) => ({ type: 'defMotion.turn' as const, vehicle: p.id, vca })) : [];
      },
      validate(env, a) {
        const err = facingIllegal(env, a);
        if (err) return err;
        if (!Number.isInteger(a.vca) || a.vca < 0 || a.vca >= SPINES) return 'A Vehicle Covered Arc is a hexspine 0-5';
        if (a.vca === vcaOf(env.state.pieces[a.vehicle]!)) return 'The vehicle already faces that way';
        return hullTurnTooFar(env, env.state.pieces[a.vehicle]!, a.vca);
      },
      resolve(ctx, a) {
        const p = pieceOf(ctx, a.vehicle);
        const hex = hexOf(ctx.state, p)!;
        const from = vcaOf(p);
        const turn = ctx.query('vehicle.bogIn', { vehicle: p.id, hex, turn: true }, closeTerrain(ctx, hex)) ? turnRiskingBog(ctx, p, hex, a.vca) : { vca: a.vca, tried: spineChange(from, a.vca), bogged: false };
        const d = vehicle(ctx, p)!;
        const delta = ((turn.vca - from) % 6 + 6) % 6;
        // The turret turns with the hull, as on a hull turn in the MPh.
        const tca = d.turret === 'NT' ? turn.vca : (tcaOf(ctx, p) + delta) % 6;
        if (turn.vca !== from) {
          setTags(ctx, p.id, { [T3.vca]: turn.vca, [T2.ca]: tca });
          ctx.emit('sk3.vehicle.motionTurn', { vehicle: p.id, kind: 'hull', vca: turn.vca, tca, spines: spineChange(from, turn.vca), hex });
        }
        if (turn.bogged) endFacing(ctx, a.vehicle);
      },
    });
    r.action<Action & { type: 'defMotion.turret'; vehicle: PieceId; tca: number }>({
      type: 'defMotion.turret',
      decisionKinds: [MOTION_FACING],
      legal(env) {
        const p = facingVehicle(env);
        if (!p || vehicle(env, p)!.turret === 'NT') return [];
        return [0, 1, 2, 3, 4, 5].filter((tca) => tca !== tcaOf(env, p)).map((tca) => ({ type: 'defMotion.turret' as const, vehicle: p.id, tca }));
      },
      validate(env, a) {
        const err = facingIllegal(env, a);
        if (err) return err;
        const p = env.state.pieces[a.vehicle]!;
        if (vehicle(env, p)!.turret === 'NT') return 'The vehicle has no turret';
        if (!Number.isInteger(a.tca) || a.tca < 0 || a.tca >= SPINES) return 'A Turret Covered Arc is a hexspine 0-5';
        if (a.tca === tcaOf(env, p)) return 'The turret already points that way';
        return null;
      },
      resolve(ctx, a) {
        const p = pieceOf(ctx, a.vehicle);
        const spines = spineChange(tcaOf(ctx, p), a.tca);
        setTags(ctx, p.id, { [T2.ca]: a.tca });
        ctx.emit('sk3.vehicle.motionTurn', { vehicle: p.id, kind: 'turret', vca: vcaOf(p), tca: a.tca, spines, hex: hexOf(ctx.state, p)! });
      },
    });
    r.action<Action & { type: 'defMotion.done'; vehicle: PieceId }>({
      type: 'defMotion.done',
      decisionKinds: [MOTION_FACING],
      legal(env) {
        const p = facingVehicle(env);
        return p ? [{ type: 'defMotion.done' as const, vehicle: p.id }] : [];
      },
      validate: (env, a) => facingIllegal(env, a),
      resolve(ctx, a) {
        endFacing(ctx, a.vehicle);
      },
    });
    const MOTION_TRIED = 'motionTried';
    /** Passed the one Bog Check its facing change after a Motion attempt needed; cleared when that change ends. */
    // What each vehicle could see when the Player Turn began (3.3.2.1), and the per-MPh attempt flag.
    r.on<{ phase: string; attacker: string }>({
      id: 'sk3.vehicleMove.los-start',
      event: 'turn.phaseStarted',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'RPh') return;
        const defender = ctx.state.sides.find((s) => s !== ev.payload.attacker)!;
        const seen: Record<PieceId, PieceId[]> = {};
        const enemies = Object.values(ctx.state.pieces).filter((p) => p.side === ev.payload.attacker && p.loc.kind === 'hex').sort(byId);
        for (const v of Object.values(ctx.state.pieces).filter((p) => p.side === defender && vehicle(ctx, p) && p.loc.kind === 'hex').sort(byId)) {
          const at = (v.loc as { hex: HexId }).hex;
          seen[v.id] = enemies.filter((e) => ctx.query('los.trace', { from: at, to: (e.loc as { hex: HexId }).hex }, { clear: true, hindrance: 0, parts: [] }).clear).map((e) => e.id);
        }
        ctx.emit('sk3.losStart', { seen });
      },
    });
    r.event<{ seen: Record<PieceId, PieceId[]> }>({
      type: 'sk3.losStart',
      apply(d, p) {
        d.ext['sk3.losStart'] = p.seen;
      },
    });

    // ---------------------------------------------------------------- Crew Exposed / Buttoned Up
    r.action<VehicleMoveAction & { type: 'vmove.ce' }>({
      type: 'vmove.ce',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh' && env.state.phase !== 'APh') return [];
        return Object.values(env.state.pieces)
          .filter((p) => p.side === env.state.attacker && vehicle(env, p) && !ceIllegal(env, p.id, !isCe(p)))
          .sort(byId)
          .map((p) => ({ type: 'vmove.ce' as const, vehicle: p.id, ce: !isCe(p) }));
      },
      validate: (env, a) => ceIllegal(env, a.vehicle, a.ce),
      resolve(ctx, a) {
        setTags(ctx, a.vehicle, { [T3.ce]: a.ce ? true : null, [T3.ceChanged]: `${ctx.state.turn}:${ctx.state.attacker}:${ctx.state.phase}` });
        ctx.emit('sk3.vehicle.ce', { vehicle: a.vehicle, ce: a.ce, phase: ctx.state.phase });
        const ms = moveState(ctx);
        if (ms && ms.units[0] === a.vehicle) {
          if (ctx.state.phase === 'MPh' && ctx.query('vehicle.ceChangeFire', { vehicle: a.vehicle }, false)) moveInternals.afterMfExpenditure(ctx);
          else moveInternals.reAskMover(ctx);
          return;
        }
        ctx.popDecision();
        askPhaseOwner(ctx, ctx.state.attacker);
      },
    });

    // ---------------------------------------------------------------- per-phase cleanup
    r.on<{ phase: string }>({
      id: 'sk3.vehicleMove.mph-end',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'MPh') return;
        for (const p of Object.values(ctx.state.pieces).sort(byId)) {
          const clear = [T3.stalled, MOTION_TRIED].filter((k) => p.tags[k] !== undefined);
          if (clear.length) setTags(ctx, p.id, Object.fromEntries(clear.map((k) => [k, null])));
        }
      },
    });
    r.on<{ phase: string }>({
      id: 'sk3.vehicleMove.turn-end',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'CCPh') return;
        // Moving-target status lasts the Player Turn (SK4 3.3.2); a vehicle in Motion stays one. Smoke dispensers reset.
        for (const p of Object.values(ctx.state.pieces).sort(byId)) {
          const tags: Record<string, null> = {};
          if (p.tags[T3.movingTarget] && !inMotion(p)) tags[T3.movingTarget] = null;
          if (p.tags[T3.smokeUsed]) tags[T3.smokeUsed] = null;
          if (Object.keys(tags).length) setTags(ctx, p.id, tags);
        }
      },
    });
  },
};

/**
 * Turn the moving vehicle's hull toward `vca` (SK4 3.3.2, 7.6): in woods or a building each hexspine risks Bog and the turn
 * stops where it bogs. Full ASL announces each hexspine separately "so that the DEFENDER may intervene to Defensive First
 * Fire at the target at that point" (ASLRB D2.11, `vehicle.turnPerSpine`): one hexspine is spent now, and the rest of the
 * change waits in `turnTo` until the DEFENDER has had its chance (`continueTurn`).
 */
export function turnHull(ctx: Ctx, vca: number) {
  const m = movingVehicle(ctx)!;
  const from = moverVca(ctx, m.p);
  const perSpine = spineChange(from, vca) > 1 && ctx.query('vehicle.turnPerSpine', { vehicle: m.p.id }, false);
  const to = perSpine ? (from + ((vca - from + SPINES) % SPINES <= 3 ? 1 : SPINES - 1)) % SPINES : vca;
  const close = closeTerrain(ctx, m.ms.hex);
  // In woods or a building each hexspine risks Bog, and the turn stops where the vehicle bogs (SK4 7.6, D8.2).
  const bogRisk = !!m.ms.hex && ctx.query('vehicle.bogIn', { vehicle: m.p.id, hex: m.ms.hex, turn: true }, close);
  const turn = bogRisk && m.ms.hex ? turnRiskingBog(ctx, m.p, m.ms.hex, to) : { vca: to, tried: spineChange(from, to), bogged: false };
  const base = turn.tried * (close ? 2 : 1);
  const cost = ctx.query('vehicle.turnMp', { vehicle: m.p.id, hex: m.ms.hex ?? null, spines: turn.tried, cost: base }, base);
  const d = moverDef(ctx, m.p)!;
  const delta = ((turn.vca - from) % 6 + 6) % 6;
  const newTca = d.turret === 'NT' ? turn.vca : (tcaOf(ctx, m.p) + delta) % 6;
  if (turn.vca !== from) setTags(ctx, m.p.id, { [T3.vca]: turn.vca, [T2.ca]: newTca });
  if (turn.bogged) {
    spendVehicle(ctx, m.ms, cost, { stopped: true, started: false }, { halted: true });
    exposed(ctx);
    return;
  }
  spendVehicle(ctx, m.ms, cost, { turned: true });
  if (turn.vca !== vca) {
    const cur = moveState(ctx) as MoveState & { vehicle: VehicleMoveState };
    ctx.emit('sk1.move.state', { state: { ...cur, vehicle: { ...cur.vehicle, turnTo: { vca, fired: firedRecord(cur) } } } });
  }
  ctx.emit(MOVING_TARGET_EVENT, { vehicle: m.p.id, kind: 'turn', mp: cost, vca: turn.vca, tca: newTca, spines: turn.tried, hex: m.ms.hex });
  exposed(ctx);
}

/** The DEFENDER's First Fire record at the moving stack (a shot changes it). */
const firedRecord = (ms: MoveState): string => JSON.stringify([ms.firedHere ?? null, ms.firedNow ?? null]);

/**
 * The next hexspine of a VCA change announced one hexspine at a time (full ASL, ASLRB D2.11), once the DEFENDER has had its
 * chance at the last one; true when it went on. A shot at the vehicle in between, or anything that halted it, leaves the rest
 * of the change to the mover: it decides again.
 */
export function continueTurn(ctx: Ctx): boolean {
  const m = movingVehicle(ctx);
  const t = m?.ms.vehicle.turnTo;
  if (!m || !t) return false;
  const { turnTo: _t, ...rest } = m.ms.vehicle;
  void _t;
  ctx.emit('sk1.move.state', { state: { ...m.ms, vehicle: rest } });
  const now = movingVehicle(ctx)!;
  if (firedRecord(now.ms) !== t.fired || turnRefusal(ctx, now.ms, now.p, t.vca)) return false;
  turnHull(ctx, t.vca);
  return true;
}

/** Why the moving vehicle may not turn to `vca` (the Starter Kit's answer, which a full ASL module may replace: `vehicle.turnRefusal`). */
const turnRefusal = (env: QueryEnv, ms: MoveState & { vehicle: VehicleMoveState }, p: Piece, vca: number): string | null =>
  env.query('vehicle.turnRefusal', { ms, vehicle: p.id, vca }, turnIllegal(env, ms, p, vca));

function turnIllegal(env: QueryEnv, ms: MoveState & { vehicle: VehicleMoveState }, p: Piece, vca: number): string | null {
  if (!Number.isInteger(vca) || vca < 0 || vca >= SPINES) return 'A Vehicle Covered Arc is a hexspine 0-5';
  if (!ms.vehicle.started) return 'Start the vehicle first (1 MP)';
  if (ms.halted) return 'The vehicle has come to a halt';
  if (isBogged(p)) return 'A bogged vehicle may not change its VCA';
  const spines = spineChange(moverVca(env, p), vca);
  if (spines === 0) return 'The vehicle already faces that way';
  const own = env.query('vehicle.moveTurnIllegal', { vehicle: p.id, spines }, null);
  if (own) return own;
  const base = vehicleTurnCost(env, ms.hex, spines);
  const cost = env.query('vehicle.turnMp', { vehicle: p.id, hex: ms.hex ?? null, spines, cost: base }, base);
  if (cost > remaining(ms)) return `Turning ${spines} hexspine${spines > 1 ? 's' : ''} costs ${mpText(cost)} MP (${mpText(remaining(ms))} left)`;
  if (ms.vehicle.minimumMove) return 'No VCA change in the MPh of a Minimum Move (ASLRB D2.15)';
  return null;
}

function turretIllegal(env: QueryEnv, ms: MoveState & { vehicle: VehicleMoveState }, p: Piece, tca: number | null): string | null {
  const d = moverDef(env, p)!;
  if (d.turret === 'NT') return 'The vehicle has no turret';
  if (!crewCanAct(p)) return 'The crew cannot act';
  if (tca !== null && (!Number.isInteger(tca) || tca < 0 || tca >= SPINES)) return 'A Turret Covered Arc is a hexspine 0-5';
  if (tca !== null && tca === tcaOf(env, p)) return 'The turret already points that way';
  const barred = env.query('vehicle.turretRefusal', { vehicle: p.id }, null);
  if (barred) return barred;
  // A change already announced on the last expenditure may be refined freely (any number of hexspines, 3.3.2).
  if (ms.vehicle.turretTurned) return null;
  // Not in Bypass of the woods or building (full ASL, ASLRB D3.12: "not when Bypassing the obstacle").
  const base = closeTerrain(env, ms.hex) && !(ms.hex && env.query('vehicle.inBypass', { vehicle: p.id, hex: ms.hex }, false)) ? 2 : 1;
  const need = ms.hex ? env.query('vehicle.turretTurnMp', { vehicle: p.id, hex: ms.hex, trail: ms.trail ?? [] }, base) : base;
  if (ms.vehicle.sinceTurret < need)
    return need === 2 ? (base === 2 ? 'In woods or a building the turret turns only after 2 MP are spent' : 'In rubble the turret turns only after 2 MP are spent (ASLRB D3.12)') : 'The turret turns as MP are spent: spend MP first';
  return null;
}

function endIllegal(env: QueryEnv, ms: MoveState & { vehicle: VehicleMoveState }, p: Piece, toward?: HexId): string | null {
  if (ms.vehicle.ending) return 'The move is ending';
  if (ms.halted) return null;
  const mid = env.query('vehicle.endIllegal', { ms }, null);
  if (mid) return mid;
  const left = remaining(ms);
  if (!ms.vehicle.stopped && left > 0 && !ms.vehicle.freeStop && !env.query('vehicle.freeMotion', { vehicle: p.id }, false)) {
    const cheapest = cheapestStep(env, ms);
    const free = cheapest === null || cheapest > left;
    if (toward !== undefined && !free) {
      const why = wishIllegal(env, ms, toward);
      if (why) return why;
      // A vehicle that could still move on ends in Motion by choice: not in an enemy AFV's hex it may not stop in (SK4 3.3.2).
      const bar = enemyAfvStopBar(env, ms, p);
      if (bar) return bar;
    } else if (!free) return `A moving vehicle spends all its MP, stops (1 MP) or ends in Motion only when it cannot enter another hex (${mpText(left)} MP left), or short of the MP for the hex it wishes to enter: name that hex`;
  }
  const onward = env.query('vehicle.mustMoveOn', { ms }, null);
  if (onward) return onward;
  // One vehicle per side per hex at the end of the MPh (SK4 3.3.2).
  if (ms.hex && vehiclesInHex(env, ms.hex, p.side, true).some((v) => v.id !== p.id) && !overstackAllowed(env, p.side)) return 'Only one vehicle per side may end the MPh in a hex: move on';
  return null;
}

function ceIllegal(env: QueryEnv, id: PieceId, ce: boolean): string | null {
  const p = env.state.pieces[id];
  const d = p && vehicle(env, p);
  if (!p || !d) return 'Not a vehicle';
  if (p.side !== env.state.attacker) return 'Not your vehicle';
  if (p.loc.kind === 'eliminated') return 'The vehicle is out of play';
  if (env.state.phase !== 'MPh' && env.state.phase !== 'APh') return 'CE/BU changes in your Movement or Advance Phase';
  if (isWreck(p)) return 'A wreck has no crew';
  const never = env.query(ce ? 'vehicle.cannotCe' : 'vehicle.cannotBu', { vehicle: id }, null);
  if (never) return never;
  // "A 1MT AFV that has been Stunned is automatically Recalled and may not become CE for the remainder of its time onboard"
  // (SK4 7.10; ASLRB D1.322): the Stun counter, fresh or flipped to +1, stays with it for the rest of the game.
  if (ce && d.turret === '1MT' && p.tags[T3.stun] !== undefined) return `A One Man Turret AFV that has been ${stunWord(p, 'Stunned')} may not become CE again (${ruleRef(env, 'SK4 7.10', 'ASLRB D1.322')})`;
  if (!crewCanAct(p)) return isAbandoned(p) ? abandonedReason('change its CE status') : p.tags[T3.crewBroken] === true ? crewBrokenReason('change its CE status') : p.tags[T3.shock] ? 'A Shocked crew stays Buttoned Up' : `A ${stunWord(p, 'Stunned')} crew stays Buttoned Up`;
  if (isCe(p) === ce) return ce ? 'Already Crew Exposed' : 'Already Buttoned Up';
  if (p.tags[T3.ceChanged] === `${env.state.turn}:${env.state.attacker}:${env.state.phase}`) return 'CE/BU may change once per phase';
  if (env.state.phase === 'MPh' && (fireMarker(p) === 'prep' || swHeldBy(env.state, id).some((w) => fireMarker(w) === 'prep'))) return 'No CE/BU change in the MPh after Prep Fire';
  // ASLRB D5.33: no change "in a MPh following Prep or Bounding First Fire"; the APh is free.
  if (env.state.phase === 'MPh' && p.tags[T3.bff]) return 'No CE/BU change after Bounding First Fire';
  const ms = moveState(env);
  if (ms && ms.units[0] !== id) return 'Finish moving the current stack first';
  const hex = hexOf(env.state, p);
  if (ce && hex && isBuildingHex(env, hex) && p.loc.kind === 'hex' && !isMobile(p)) return null;
  return null;
}
