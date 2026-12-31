import type { Action, Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { PHASE_DECISION } from '../common/turn';
import { spineChange } from '../sk2/arc';
import { hexOfLoc, isGroundLoc } from '../common/location';
import { byId, statics, vehiclesInHex } from '../common/pieces';
import { MOVE_ENTER, MOVE_ENTERED, moveInternals, moveState, type MoveEnterFn, type MoveEnteredFn, type MoveState } from '../sk1/movement';
import { setTags } from '../sk1/status';
import { hasFeature, inSmoke, isOrchardRoad, isRoadHex, isWoodsRoad, terrainOf } from '../sk1/terrain';
import { weatherOf } from '../sk1/weather';
import { levelOf } from '../sk2/elevation';
import { T2 } from '../sk2/status';
import { T3, isWreck, vcaOf, vehicle } from '../sk3/status';
import { movingVehicle, vehicleTurnCost } from '../sk3/vehicleMove';
import { ovrMp } from './vehicleOvr';
import { applyVehicleEffect } from '../sk3/vehicleStatus';
import { isEmbankmentRailroadHex } from '../sk1/embankmentRailroad';
import { crossesDrift } from './drifts';
import { overstackEntryMf } from './overstacking';
import { hexsideKindBetween } from './hexsideTerrain';
import { fortificationsAt, shownCounter, wireAt } from './fortifications';
import { afvRidersOf } from './passengers';
import { bailOut } from './riders';
import { towedGunOf } from './towing';
import { unprotectedCrewResult } from './unprotectedCrew';
import { plowedHexside } from './winterGround';
import type {} from './esb';
import type {} from './reverse';
import type {} from './secretBog';
import type {} from './vbm';
import type {} from './winterCamouflage';

/*
 * Aerosans (ASLRB D17): motorized sledges, `VehicleDef.movementType` 'aerosan' (the NKL-26 and RF-8-GAZ-98, Russian Vehicle
 * Note S). "Normal vehicle rules apply to Aerosans unless specified otherwise below" (D17.1).
 * - D17.2: one moves only while Ground or Deep Snow is in effect (`vehicle.cannotStart`), and only into the terrain of the
 *   Aerosan Movement Table, which replaces its entry cost (`vehicle.stepEntryCost`; "An Aerosan does not pay any extra MP for
 *   Snow"): 1 MP Open Ground (with frozen water, unplowed roads and what E3.65/E3.722/E3.73 make Open Ground: Deep Snow
 *   brush), shellholes; 2† across a Brush-/Orchard-/Woods-Road or plowed road hexside; 3† orchard off the road; +1 each
 *   Trench†, Foxhole and Pillbox; +4 into higher terrain (even along a road); a Drift DR† (below). The normal additions
 *   stay: +1 per vehicle or wreck there (D2.14), +1 Smoke; towing costs two MP more per hex, not one, unless an SSR gives the Gun transport-skis (D17.26, SSR `transport-skis`). Anything
 *   else (woods, buildings, rubble, grain, brush, a Water Obstacle) is refused.
 * - D17.21: no gully or stream (terrain or hex feature `gully`/`stream`), no entry to or exit from a Woods-/Brush-/Sunken-/
 *   Elevated-Road hex across a non-road hexside (features `sunken-road`, `elevated-road`), no unbreached wall or hedge
 *   hexside (B9; no Breach exists), no Reverse, no Bypass (`vbm` and `move.bypassIllegal`), no minefield Trail Break.
 * - D17.23: a GLRR hex or a RR hexside at a COT of 1 MP, with a Wreck Check in Ground Snow [EXC: via a RR Crossing]; an
 *   EmRR/ElRR/SuRR hex only across a RR hexside or via a RR Crossing (`railroadKind`: hex feature `railroad[:kind]`, or the
 *   Embankment Railroad SSR; two adjacent railroad hexes share a RR hexside).
 * - D17.22: a Wreck Check dr (no leader DRM) on entering across a road hexside of the 2† row spending ≤ 3 MP for the hex
 *   (`move.step`'s declared MP may be raised to 4 to avoid it; MP spent for an OVR and an announced VCA change are not counted), an orchard off the road, or a hex with a Trench; Wire fails
 *   it at once. On a 6 the Aerosan is Immobilized, its Riders Bail Out (D6.24) and its crew takes a NMC as if unprotected
 *   (D5.311). An Aerosan has no Passenger capacity (the Listing's PP cell is blank), so D17.22's Passenger NMC and SW
 *   check never arise.
 * - Drifts (E3.75): crossing one costs a DR more than the COT; the colored die is its Wreck Check dr. Short of those MP it
 *   ends its MPh in Motion where it is, not entering. Lane rules for other vehicles (all MP, a Bog Check) do not apply.
 * - D17.24: no Bog (`vehicle.bogIn`, `vehicle.bogExempt`, the D8.23 secret Bog DR).
 * - D17.25: outside its MPh it changes its VCA by one hexspine only (`vehicle.maxHullTurn`: a Motion attempt's free change,
 *   a hull turn to fire, the end of a fire phase). In its MPh one hexspine per hex, as an expenditure of its own made right
 *   after entering the hex or right after a Start MP (`vehicle.moveTurnIllegal`, tag `aerosanTurnAt`: the MP spent when that
 *   chance opened). A change "announced prior to entering" (`asl.aerosan.announceTurn`, tag `aerosanAnnounced`) is made with the
 *   entry for its MP, so Defensive First Fire at the entry sees the new VCA; no other change follows in that hex.
 * - D17.4: Winter Camouflage always (`unit.winterCamo`). D17.5: -1 to every CC attack against it (`cc.drm`).
 * - D17.3 (seven Rider PP, `riders: 'aerosan'`) is `asl/riders.ts`'s; the AAMG arcs (Russian Vehicle Notes 47.2, 47.3)
 *   `asl/vehicleMgArcs.ts`; Note Q `asl/stunRecall.ts`.
 * Not built: Straying (D17.27): it needs the night rules (E1.53, Chapter E).
 */

/** Piece tag: the MP an Aerosan had spent when its next VCA change opened (an entry or a Start, D17.25); off as its MPh ends. */
export const AEROSAN_TURN_AT = 'aerosanTurnAt';
/** Piece tag: the Aerosan has made its one-hexspine change outside its MPh (D17.25); off as the phase ends. */
export const AEROSAN_FACED = 'aerosanFaced';
/** Piece tag: the VCA an Aerosan has announced it takes on entering its next hex (D17.25); off with that entry or as the MPh ends. */
export const AEROSAN_ANNOUNCED = 'aerosanAnnounced';
/** Piece tag: the colored die of the Drift crossing being made, its Wreck Check dr (E3.75 in the D17 table); gone at once. */
const DRIFT_DR = 'aerosanDriftDr';

/** Scenario SSR module: the Guns (all, or `params.defs`) have transport-skis (ASLRB D17.26). */
export const TRANSPORT_SKIS_MODULE = 'transport-skis';
export const AEROSAN_WRECK_EVENT = 'asl.aerosan.wreckCheck';
export interface AerosanWreckEvent {
  vehicle: PieceId;
  hex: HexId;
  /** The dr, absent when Wire failed the check at once. */
  dr?: number;
  wire?: true;
  immobilized: boolean;
}
export const AEROSAN_DRIFT_EVENT = 'asl.aerosan.drift';
export interface AerosanDriftEvent {
  vehicle: PieceId;
  hex: HexId;
  dr: [number, number];
  /** The MP the crossing takes: the DR plus the COT. */
  mp: number;
  /** False: short of those MP, it ends its MPh in Motion where it is. */
  crossed: boolean;
}

export const isAerosan = (env: QueryEnv, id: PieceId | undefined): boolean => {
  const p = id ? env.state.pieces[id] : undefined;
  return !!p && vehicle(env, p)?.movementType === 'aerosan';
};
const snowOnGround = (env: QueryEnv): boolean => {
  const g = weatherOf(env).ground;
  return g === 'snow' || g === 'deepSnow';
};

/** The Aerosan Movement Table's Open Ground (after E3.722/E3.73 and frozen water read as Open Ground by `hex.terrain`). */
const OPEN = new Set(['open', 'plowed', 'shellholes']);
const isBrushRoad = (env: QueryEnv, hex: HexId) => hasFeature(env, hex, 'brush-road');

export interface AerosanEntry {
  /** MP to enter, the table's plus the normal additions; Infinity where refused. */
  mp: number;
  /** Why it may not enter, or null. */
  illegal: string | null;
  /** Its Wreck Check (D17.22): `slow` only when spending ≤ 3 MP for the hex, `always`, or `wire` (fails at once). */
  wreck: 'slow' | 'always' | 'wire' | null;
}

/** The railroad kind of `hex` (B32; ASLRB D17.23): hex feature `railroad` (Ground Level, or `railroad:embankment` / `:elevated` / `:sunken`), or an Embankment Railroad by SSR. */
export function railroadKind(env: QueryEnv, hex: HexId): 'ground' | 'embankment' | 'elevated' | 'sunken' | null {
  if (isEmbankmentRailroadHex(env, hex)) return 'embankment';
  const f = statics(env).map.hex(hex)?.features.find((x) => x === 'railroad' || x.startsWith('railroad:'));
  if (!f) return null;
  const k = f.split(':')[1];
  return k === 'embankment' || k === 'elevated' || k === 'sunken' ? k : 'ground';
}
/** A gully (B19) or stream (B20): its terrain, or a hex feature of that name. */
const gullyOrStream = (env: QueryEnv, hex: HexId): boolean => {
  const t = terrainOf(env, hex).id;
  return t === 'gully' || t === 'stream' || hasFeature(env, hex, 'gully') || hasFeature(env, hex, 'stream');
};
const sunkenOrElevatedRoad = (env: QueryEnv, hex: HexId): boolean => hasFeature(env, hex, 'sunken-road') || hasFeature(env, hex, 'elevated-road');
/** Whether the scenario gives the Guns transport-skis (SSR, ASLRB D17.26): towing costs the normal one MP more, not two. */
const transportSkis = (env: QueryEnv, gunDefId: string): boolean =>
  statics(env).scenario.ssr.some((x) => {
    if (x.module !== TRANSPORT_SKIS_MODULE) return false;
    const defs = (x.params as { defs?: string[] } | undefined)?.defs;
    return !defs || defs.includes(gunDefId);
  });

/** What entering `to` from `from` takes of Aerosan `p` (the D17 Aerosan Movement Table). */
export function aerosanEntry(env: QueryEnv, p: Piece, from: HexId | null, to: HexId): AerosanEntry {
  const map = statics(env).map;
  const refuse = (why: string): AerosanEntry => ({ mp: Infinity, illegal: why, wreck: null });
  if (!map.hex(to)) return { mp: 1, illegal: null, wreck: null };
  const onMap = !!from && !!map.hex(from);
  const viaRoad = onMap && !!map.roadHexside?.(from!, to);
  // D17.21: no gully or stream, no Sunken/Elevated/Woods/Brush Road across a non-road hexside, no unbreached wall/hedge.
  if (gullyOrStream(env, to)) return refuse('An Aerosan may not enter a gully or stream (ASLRB D17.21)');
  if (onMap && (isWoodsRoad(env, from!) || isBrushRoad(env, from!)) && !viaRoad) return refuse('An Aerosan leaves a Woods- or Brush-Road hex only along the road (ASLRB D17.21)');
  if (onMap && sunkenOrElevatedRoad(env, from!) && !viaRoad) return refuse('An Aerosan leaves a Sunken or Elevated Road hex only along the road (ASLRB D17.21)');
  const narrowRoad = isWoodsRoad(env, to) || isBrushRoad(env, to);
  if (narrowRoad && !viaRoad) return refuse('An Aerosan enters a Woods- or Brush-Road hex only along the road (ASLRB D17.21)');
  if (sunkenOrElevatedRoad(env, to) && !viaRoad) return refuse('An Aerosan enters a Sunken or Elevated Road hex only along the road (ASLRB D17.21)');
  if (onMap && !viaRoad && hexsideKindBetween(env, from!, to)) return refuse('An Aerosan may not cross an unbreached wall or hedge (ASLRB D17.21)');
  // D17.23: a GLRR hex or a RR hexside at a COT of 1 MP, with a Wreck Check in Ground Snow [EXC: via a RR Crossing]; an
  // EmRR/ElRR/SuRR hex only across a RR hexside or via a RR Crossing. Two adjacent railroad hexes share a RR hexside here.
  const rrTo = railroadKind(env, to);
  const rrSide = onMap && !!rrTo && !!railroadKind(env, from!);
  const rrCrossing = !!rrTo && viaRoad && isRoadHex(env, to);
  if (rrTo && rrTo !== 'ground' && !rrSide && !rrCrossing) return refuse('An Aerosan enters an Embankment, Elevated or Sunken Railroad hex only across a RR hexside or via a RR Crossing (ASLRB D17.23)');
  const t = terrainOf(env, to).id;
  let mp: number;
  let wreck: AerosanEntry['wreck'] = null;
  if ((rrTo === 'ground' || rrSide) && !rrCrossing) {
    mp = 1;
    if (weatherOf(env).ground === 'snow') wreck = 'always';
  } else if (viaRoad && (narrowRoad || isOrchardRoad(env, to) || plowedHexside(env, from, to))) {
    mp = 2;
    wreck = 'slow';
  } else if (viaRoad && isRoadHex(env, to)) mp = 1;
  else if (OPEN.has(t)) mp = 1;
  else if (t === 'orchard') {
    mp = 3;
    wreck = 'always';
  } else return refuse(`An Aerosan may not enter ${t} terrain (ASLRB D17.2, Aerosan Movement Table)`);
  if (from && levelOf(env, to) > levelOf(env, from)) mp += 4;
  for (const c of fortificationsAt(env, to)) {
    if (!shownCounter(c, p.side)) continue;
    if (c.kind === 'trench' || c.kind === 'foxhole' || c.kind === 'pillbox') mp += 1;
    if (c.kind === 'trench') wreck = 'always';
  }
  // D2.14 vehicles in the hex, as for any vehicle (a motorcycle neither pays nor causes it: `vehicle.entryCrowds`, D15.42).
  const others = vehiclesInHex(env, to).filter((v) => v.id !== p.id && !(v.side !== p.side && v.tags[T2.hip] === true) && env.query('vehicle.entryCrowds', { mover: p.id, other: v.id }, true)).length;
  mp += others * (viaRoad ? 2 : 1);
  // A5.11: one MP per Personnel excess in the hex entered (asl/overstacking's `vehicle.extraMp`, which this table replaces).
  mp += overstackEntryMf(env, to, [], p.side);
  if (inSmoke(env, to)) mp += 1;
  const towed = towedGunOf(env, p.id);
  if (towed) mp += transportSkis(env, towed.defId) ? 1 : 2;
  const w = wireAt(env, to);
  if (w && shownCounter(w, p.side)) wreck = 'wire';
  return { mp, illegal: null, wreck };
}

const fromOf = (ms: MoveState): HexId | null => ms.hex ?? ms.off ?? null;

/** The MP of a one-hexspine VCA change made in `hex` (two in woods or a building: SK4 3.3.2). */
const announcedTurnMp = (env: QueryEnv, hex: HexId): number => vehicleTurnCost(env, hex, 1);

/** Why the moving Aerosan may not announce a change to `vca` (or withdraw one: null) for its next entry (D17.25), or null. */
export function aerosanAnnounceIllegal(env: QueryEnv, vca: number | null): string | null {
  const m = movingVehicle(env);
  if (!m || !isAerosan(env, m.p.id)) return 'Only a moving Aerosan announces a VCA change for its next hex (ASLRB D17.25)';
  if (vca === null) return m.p.tags[AEROSAN_ANNOUNCED] !== undefined ? null : 'No VCA change is announced';
  if (!m.ms.vehicle.started) return 'Start the vehicle first (1 MP)';
  if (m.ms.halted) return 'The vehicle has come to a halt';
  if (!Number.isInteger(vca) || vca < 0 || vca > 5) return 'A Vehicle Covered Arc is a hexspine 0-5';
  if (spineChange(vcaOf(m.p), vca) !== 1) return 'An Aerosan changes its VCA one hexspine per hex (ASLRB D17.25)';
  if (m.p.tags[AEROSAN_ANNOUNCED] === vca) return 'That change is already announced';
  return null;
}

/** D17.22: the Wreck Check dr `dr` (or Wire's automatic failure) of Aerosan `id` on entering `hex`. */
function wreckCheck(ctx: Ctx, id: PieceId, hex: HexId, dr: number | 'wire') {
  const failed = dr === 'wire' || dr === 6;
  ctx.emit(AEROSAN_WRECK_EVENT, { vehicle: id, hex, ...(dr === 'wire' ? { wire: true as const } : { dr }), immobilized: failed } satisfies AerosanWreckEvent);
  if (!failed) return;
  const cause = 'Aerosan Wreck Check (ASLRB D17.22)';
  applyVehicleEffect(ctx, id, 'immobilized', cause);
  const riders = afvRidersOf(ctx, id).map((r) => r.id);
  if (riders.length) bailOut(ctx, riders, cause);
  unprotectedCrewResult(ctx, id, { kind: 'NMC' } as never, cause);
}

export const aslAerosansModule: RuleModule = {
  id: 'asl.aerosans',
  ref: 'ASLRB D17',
  summary: 'Aerosans: snow only, their own movement table, Wreck Checks, no Bog, Reverse or Bypass, one-hexspine VCA changes, Winter Camouflage, -1 CC.',
  requires: ['asl.riders', 'asl.drifts'],
  install(r) {
    r.event<AerosanWreckEvent>({ type: AEROSAN_WRECK_EVENT, apply() {} });
    r.event<AerosanDriftEvent>({ type: AEROSAN_DRIFT_EVENT, apply() {} });

    // ---------------------------------------------------------------- D17.2: snow only, the table
    r.contribute({
      id: 'asl.aerosan.snowOnly',
      query: 'vehicle.cannotStart',
      ref: 'ASLRB D17.2',
      apply: (v, { vehicle: id }, env) => v ?? (isAerosan(env, id) && !snowOnGround(env) ? 'An Aerosan moves only while Ground or Deep Snow is in effect (ASLRB D17.2)' : null),
    });
    r.contribute({
      id: 'asl.aerosan.cost',
      query: 'vehicle.stepEntryCost',
      ref: 'ASLRB D17.2, Aerosan Movement Table',
      layer: 950,
      when: ({ ms }, env) => isAerosan(env, ms.units[0]),
      apply: (_v, { ms, to }, env) => aerosanEntry(env, env.state.pieces[ms.units[0]!]!, fromOf(ms), to).mp,
    });
    r.contribute({
      id: 'asl.aerosan.step',
      query: 'vehicle.stepIllegal',
      ref: 'ASLRB D17.2, D17.21',
      layer: 50,
      apply: (v, { ms, to }, env) => (isAerosan(env, ms.units[0]) ? (aerosanEntry(env, env.state.pieces[ms.units[0]!]!, fromOf(ms), to).illegal ?? v) : v),
    });
    // A Drift is crossed for a DR more (below), not for all the MP.
    r.suppress<'vehicle.stepIllegal'>({ id: 'asl.aerosan.noDriftAll', query: 'vehicle.stepIllegal', target: 'asl.drift.vehicleStep', ref: 'ASLRB D17.2', when: ({ ms }, env) => isAerosan(env, ms.units[0]) });
    r.contribute({
      id: 'asl.aerosan.noBypassTb',
      query: 'move.stepIllegal',
      ref: 'ASLRB D17.21',
      apply: (v, { ms, mines }, env) => v ?? (ms.vehicle && mines === 'tb' && isAerosan(env, ms.units[0]) ? 'An Aerosan does not benefit from a Trail Break (ASLRB D17.21)' : null),
    });
    r.contribute({
      id: 'asl.aerosan.noBypass',
      query: 'move.bypassIllegal',
      ref: 'ASLRB D17.21',
      apply: (v, { ms, bypass }, env) => v ?? (bypass && ms.vehicle && isAerosan(env, ms.units[0]) ? 'An Aerosan may not use Bypass Movement (ASLRB D17.21)' : null),
    });
    r.contribute({ id: 'asl.aerosan.noVbm', query: 'vehicle.vbmIllegal', ref: 'ASLRB D17.21', apply: (v, { vehicle: id }, env) => v ?? (isAerosan(env, id) ? 'An Aerosan may not use Bypass Movement (ASLRB D17.21)' : null) });
    r.contribute({ id: 'asl.aerosan.noReverse', query: 'vehicle.cannotReverse', ref: 'ASLRB D17.21', apply: (v, { vehicle: id }, env) => v ?? (isAerosan(env, id) ? 'An Aerosan may not use Reverse Movement (ASLRB D17.21)' : null) });

    // ---------------------------------------------------------------- Drifts: a DR more; the Wreck Check
    r.procedure<MoveEnterFn>(MOVE_ENTER, (next) => (ctx, ms, to, cost, woods, extra) => {
      const id = ms.units[0];
      const from = fromOf(ms);
      if (!ms.vehicle || !isGroundLoc(to) || !isAerosan(ctx, id)) return next?.(ctx, ms, to, cost, woods, extra);
      const drift = crossesDrift(ctx, from, hexOfLoc(to));
      let mp = cost;
      if (drift) {
        const roll = ctx.roll(`Drift crossing by ${id} (ASLRB E3.75, D17)`);
        const dice = roll.dice as [number, number];
        mp = cost + roll.total;
        // "If the required MP (including any announced VCA change) are more than remaining": `cost` holds the change.
        const crossed = mp <= moveInternals.remaining(ms, id!);
        ctx.emit(AEROSAN_DRIFT_EVENT, { vehicle: id!, hex: hexOfLoc(to), dr: dice, mp, crossed } satisfies AerosanDriftEvent);
        if (!crossed) {
          // "the Aerosan immediately ends it MPh in Motion in its current Location".
          setTags(ctx, id!, { [AEROSAN_ANNOUNCED]: null });
          ctx.emit('sk1.move.state', { state: { ...ms, halted: true } });
          moveInternals.reAskMover(ctx);
          return;
        }
        setTags(ctx, id!, { [DRIFT_DR]: dice[1] });
      }
      // D17.25: the VCA change announced before entering is made with the entry, so fire at the entry sees the new VCA.
      const announced = ctx.state.pieces[id!]!.tags[AEROSAN_ANNOUNCED] as number | undefined;
      if (announced !== undefined) {
        const turnMp = announcedTurnMp(ctx, hexOfLoc(to));
        setTags(ctx, id!, { [T3.vca]: announced, [T2.ca]: announced });
        ctx.emit('sk3.vehicle.move', { vehicle: id!, kind: 'turn', mp: turnMp, vca: announced, tca: announced, spines: 1, hex: hexOfLoc(to) });
      }
      next?.(ctx, ms, to, mp, woods, extra);
    });
    r.procedure<MoveEnteredFn>(MOVE_ENTERED, (next) => (ctx, ms) => {
      next?.(ctx, ms);
      const id = ms.units[0];
      if (!ms.vehicle || !ms.hex || !isAerosan(ctx, id)) return;
      const p = ctx.state.pieces[id!]!;
      // D17.25: its one VCA change for this hex may follow the entry at once, unless it was announced with the entry.
      const announced = p.tags[AEROSAN_ANNOUNCED] !== undefined;
      setTags(ctx, id!, announced ? { [AEROSAN_ANNOUNCED]: null, [AEROSAN_TURN_AT]: null } : { [AEROSAN_TURN_AT]: ms.spent[id!] ?? 0 });
      const driftDr = p.tags[DRIFT_DR] as number | undefined;
      if (driftDr !== undefined) setTags(ctx, id!, { [DRIFT_DR]: null });
      const e = aerosanEntry(ctx, p, ms.from ?? null, ms.hex);
      // "spending ≤ 3 MP to enter the hex (excluding MP spent for OVR)": nor the announced VCA change, an expenditure of its own.
      const ovr = ms.vehicle.ovrHex === ms.hex ? ovrMp(ctx, p) : 0;
      const entryMp = (ms.mfHere ?? 0) - ovr - (announced ? announcedTurnMp(ctx, ms.hex) : 0);
      const wreck = e.wreck === 'wire' ? 'wire' : e.wreck === 'always' || (e.wreck === 'slow' && entryMp <= 3) ? 'roll' : null;
      if (wreck === 'wire') wreckCheck(ctx, id!, ms.hex, 'wire');
      else if (wreck === 'roll') wreckCheck(ctx, id!, ms.hex, ctx.roll(`Aerosan Wreck Check for ${id} (ASLRB D17.22)`, 1).total);
      if (driftDr !== undefined && !isWreck(ctx.state.pieces[id!]!) && ctx.state.pieces[id!]!.tags[T3.immob] === undefined) wreckCheck(ctx, id!, ms.hex, driftDr);
    });

    // D17.25: the VCA change announced before entering the next hex (`asl.aerosan.announceTurn`, one hexspine; null withdraws it).
    r.action<Action & { type: 'asl.aerosan.announceTurn'; vca: number | null }>({
      type: 'asl.aerosan.announceTurn',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const m = movingVehicle(env);
        if (!m || !isAerosan(env, m.p.id)) return [];
        const out: { type: 'asl.aerosan.announceTurn'; vca: number | null }[] = [];
        for (let vca = 0; vca < 6; vca++) if (!aerosanAnnounceIllegal(env, vca)) out.push({ type: 'asl.aerosan.announceTurn', vca });
        if (m.p.tags[AEROSAN_ANNOUNCED] !== undefined) out.push({ type: 'asl.aerosan.announceTurn', vca: null });
        return out;
      },
      validate: (env, a) => aerosanAnnounceIllegal(env, a.vca),
      resolve(ctx, a) {
        const m = movingVehicle(ctx)!;
        setTags(ctx, m.p.id, { [AEROSAN_ANNOUNCED]: a.vca });
        moveInternals.reAskMover(ctx);
      },
    });
    r.contribute({
      id: 'asl.aerosan.announcedTurnMp',
      query: 'vehicle.stepEntryCost',
      ref: 'ASLRB D17.25',
      layer: 960,
      when: ({ ms }, env) => isAerosan(env, ms.units[0]) && env.state.pieces[ms.units[0]!]!.tags[AEROSAN_ANNOUNCED] !== undefined,
      apply: (v, { to }, env) => v + announcedTurnMp(env, to),
    });
    r.on<{ phase: string }>({
      id: 'asl.aerosan.announceGone',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'MPh') return;
        for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags[AEROSAN_ANNOUNCED] !== undefined).sort(byId)) setTags(ctx, p.id, { [AEROSAN_ANNOUNCED]: null });
      },
    });

    // ---------------------------------------------------------------- D17.24: no Bog
    r.contribute({ id: 'asl.aerosan.noBogIn', query: 'vehicle.bogIn', ref: 'ASLRB D17.24', layer: 999, apply: (v, { vehicle: id }, env) => v && !isAerosan(env, id) });
    r.contribute({ id: 'asl.aerosan.bogExempt', query: 'vehicle.bogExempt', ref: 'ASLRB D17.24', apply: (v, { vehicle: id }, env) => v || isAerosan(env, id) });
    r.contribute({ id: 'asl.aerosan.noSecretBog', query: 'vehicle.secretBogExempt', ref: 'ASLRB D17.24, D8.23', apply: (v, { vehicle: id }, env) => v || isAerosan(env, id) });

    // ---------------------------------------------------------------- D17.25: VCA changes
    r.on<{ vehicle: PieceId; kind: string }>({
      id: 'asl.aerosan.startTurn',
      event: 'sk3.vehicle.move',
      handler(ctx, ev) {
        const { vehicle: id, kind } = ev.payload;
        if ((kind !== 'start' && kind !== 'restart') || !isAerosan(ctx, id)) return;
        const ms = moveState(ctx);
        if (ms?.vehicle && ms.units[0] === id) setTags(ctx, id, { [AEROSAN_TURN_AT]: ms.spent[id] ?? 0 });
      },
    });
    r.contribute({
      id: 'asl.aerosan.moveTurn',
      query: 'vehicle.moveTurnIllegal',
      ref: 'ASLRB D17.25',
      apply(v, { vehicle: id, spines }, env) {
        if (v || !isAerosan(env, id)) return v;
        if (spines > 1) return 'An Aerosan changes its VCA one hexspine per hex (ASLRB D17.25)';
        const ms = moveState(env);
        const at = env.state.pieces[id]!.tags[AEROSAN_TURN_AT];
        if (at === undefined || at !== (ms?.spent[id] ?? 0)) return 'An Aerosan changes its VCA (one hexspine) only right after entering a hex or after a Start MP (ASLRB D17.25)';
        return null;
      },
    });
    r.contribute({ id: 'asl.aerosan.maxHullTurn', query: 'vehicle.maxHullTurn', ref: 'ASLRB D17.25', apply: (v, { vehicle: id }, env) => (isAerosan(env, id) ? Math.min(v, env.state.pieces[id]!.tags[AEROSAN_FACED] === true ? 0 : 1) : v) });
    r.on<{ vehicle: PieceId; kind: string }>({
      id: 'asl.aerosan.faced',
      event: 'sk3.vehicle.motionTurn',
      handler(ctx, ev) {
        if (ev.payload.kind === 'hull' && isAerosan(ctx, ev.payload.vehicle)) setTags(ctx, ev.payload.vehicle, { [AEROSAN_FACED]: true });
      },
    });
    r.on<{ phase: string }>({
      id: 'asl.aerosan.phaseEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags[AEROSAN_FACED] !== undefined || (ev.payload.phase === 'MPh' && x.tags[AEROSAN_TURN_AT] !== undefined)).sort(byId))
          setTags(ctx, p.id, { [AEROSAN_FACED]: null, ...(ev.payload.phase === 'MPh' ? { [AEROSAN_TURN_AT]: null } : {}) });
      },
    });

    // ---------------------------------------------------------------- D17.4, D17.5
    r.contribute({ id: 'asl.aerosan.winterCamo', query: 'unit.winterCamo', ref: 'ASLRB D17.4', apply: (v, { unit }, env) => v || isAerosan(env, unit) });
    r.contribute({
      id: 'asl.aerosan.cc',
      query: 'cc.drm',
      ref: 'ASLRB D17.5',
      label: '-1 vs Aerosan (D17.5)',
      when: ({ targets }, env) => targets.some((t) => isAerosan(env, t)),
      apply: (v) => v - 1,
    });
  },
};
