import type { Action, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, statics } from '../common/pieces';
import { hexOfLoc } from '../common/location';
import type { IftResult, VehicleDef } from '../common/statics';
import { PHASE_DECISION } from '../common/turn';
import { FP, iftColumn, type ApplyResultFn } from '../sk1/fire';
import { eliminate } from '../sk1/morale';
import { moveState } from '../sk1/movement';
import { OFFBOARD_SETUP_DECISION, SETUP_DECISION } from '../sk1/scenario';
import { pieceOf, setTags } from '../sk1/status';
import { terrainOf } from '../sk1/terrain';
import { heightOf } from '../sk2/elevation';
import { friendlyEdges } from '../sk3/recall';
import { crewCanAct, isCe, isImmobile, isWreck, moverDef, vehicle } from '../sk3/status';
import { VS, type EffectAppliedFn } from '../sk3/vehicleStatus';
import { afvRidersOf, prcOf, weaponsAboard } from './passengers';
import { eliminateSmcCrew } from './smcCrew';
import { driftDue, driftStep, isWaterObstacle } from './water';

/*
 * DD tanks and amphibians (ASLRB D16-D16.8). Full ASL only: no Starter Kit vehicle is amphibious (`VehicleDef.amphibious`,
 * from the Chapter H Listings; its MP superscript is `waterMp`, D1.1).
 * - D16.1: a DD tank is amphibious only while its screens are erect. Tag `ddScreens` on a DD tank: absent = erect (they are
 *   erect from setup on), 'dropped' (D16.11, by `vmove.dropScreens` during setup or a friendly MPh on land, at no MP), or
 *   'worthless' (any non-Dud ordnance HE/HEAT hit while on land). No rule raises them again.
 * - D16.12: with screens erect a DD tank must be CE to move, may not fire, use VBM, carry Riders, or enter a building,
 *   rubble, woods, brush or orchard hex [EXC: along the road of a woods-, orchard- or brush-road], and pays +1 COT for land.
 * - D16.2: amphibious MP into a Water Obstacle, land MP onto land; "for every amphibious MP used, the vehicle loses half of
 *   its land MP allotment (the land MP loss is one-third for those amphibious vehicles with a water mode MP rate of three),
 *   and vice versa. Use of even a half land MP causes the loss of an amphibious MP". The move keeps one tally in land MP:
 *   an amphibious MP costs the land MP allotment divided by the water MP allotment (D16.21: one to enter a Water Obstacle,
 *   one per Start or hexspine there), so 13/2 leaves 6½ land MP after one, and ½ land MP spent leaves one water MP fewer.
 *   In a Water Obstacle it is always in Motion: it may not Stop, and ends its MPh in Motion with MP left; Stunned or
 *   Shocked (no Motion), it Starts again for an amphibious MP (D16.2).
 * - D16.23: from a Water Obstacle onto land, a Bog check in the land hex (Q&A to D8.2 & D16.23).
 * - D16.3: in a Water Obstacle a Very Small target (+2 To Hit; the Kfz 1/20 +3, German Vehicle Note 95) and HD, unless the
 *   firer's elevation advantage exceeds the range.
 * - D16.4: a DD tank (screens erect) or unarmored amphibian in a Water Obstacle is attacked as an unarmored vehicle on the
 *   IFT with non-ordnance FP halved. An armored amphibian (the LVT4) keeps its armor: Small Arms reach only its
 *   Vulnerable PRC, as on land.
 * - D16.5: eliminated in a Water Obstacle it sinks: no wreck, its crew and Passengers eliminated with it.
 * - D16.6: no LOS Hindrance in a Water Obstacle. D16.7: no Riders there. Q&A to D2.5: no ESB with amphibious MP.
 * - D16.22: in the APh an amphibian in a river hex Current affects drifts one hex downstream (B21.121, `driftStep`: in its
 *   own APh under a moderate current, in every APh under a heavy one), Immobilized or not; its owner picks between two
 *   downstream hexes only if it is not Immobile and its crew can act, else a dr does.
 * - D16.8: "DD tanks and unarmored amphibians ... even if listed as part of the setup OB in a scenario—may remain offboard
 *   until their owner wishes them to enter during a friendly MPh": `setup.holdOffboard` keeps those of the setup OB off (tag
 *   `heldOffboard`, off once on the map); they enter along the side's friendly board edge as A2.5 reinforcements, in any
 *   friendly MPh. One due to enter may always wait for a later Player Turn (`entry.mayEnterLater`).
 * Not built here: Wading and the Chapter G beach rules (G13.42, G14).
 */

/** Vehicle tag: a DD tank's screens, 'dropped' or 'worthless' (ASLRB D16.1, D16.11); absent on a DD tank = erect. */
export const DD_SCREENS = 'ddScreens';
export const SCREENS_EVENT = 'asl.dd.screens';
export const SUNK_EVENT = 'asl.amphibian.sunk';

export type DropScreensAction = Action & { type: 'vmove.dropScreens'; vehicle: PieceId };
/** Keep DD tanks and unarmored amphibians of the setup OB offboard, to enter in a later friendly MPh (ASLRB D16.8). */
export type HoldOffboardAction = Action & { type: 'setup.holdOffboard'; pieces: PieceId[] };

/** Piece tag: a DD tank or unarmored amphibian of the setup OB kept offboard (D16.8); off once it is on the map. */
export const HELD_OFFBOARD = 'heldOffboard';
/** Log event: units due to enter kept offboard to a later Player Turn (ASLRB D16.8). */
export const HOLD_OFFBOARD_EVENT = 'asl.amphibian.heldOffboard';

/** Whether a vehicle is a DD tank or an unarmored amphibian, which may stay offboard until its owner wishes (D16.8). */
export const mayHoldOffboard = (env: QueryEnv, id: PieceId): boolean => {
  const d = defOfVehicle(env, id);
  return !!d && (d.amphibious === 'DD' || (d.amphibious === 'amphibian' && !!d.unarmored));
};

/** Why `pieces` may not be kept offboard at setup now (D16.8), or null. */
export function holdOffboardIllegal(env: QueryEnv, side: SideId, pieces: PieceId[]): string | null {
  // At setup (a vehicle of the setup OB), or in the RPh offboard setup of the units due to enter this Player Turn.
  const offboardSetup = env.state.phase === 'RPh' && env.state.decisions.at(-1)?.kind === OFFBOARD_SETUP_DECISION;
  if (env.state.phase !== 'setup' && !offboardSetup) return 'Only at setup, or while setting up the units due to enter (ASLRB D16.8)';
  if (!pieces.length) return 'Choose the vehicles to keep offboard';
  if (!offboardSetup && !friendlyEdges(env, side).length) return 'This side has no friendly board edge to enter by';
  for (const id of pieces) {
    const p = env.state.pieces[id];
    if (!p || p.side !== side) return 'Not your unit';
    if (offboardSetup ? !dueToEnter(env, p) : p.loc.kind !== 'offboard' || p.loc.edge !== 'setup') return `${id} is not waiting to set up`;
    if (!mayHoldOffboard(env, id)) return 'Only DD tanks and unarmored amphibians may stay offboard (ASLRB D16.8)';
  }
  return null;
}

/** A unit due to enter this Player Turn and not yet set up offboard (the RPh offboard setup's own list, A2.5). */
const dueToEnter = (env: QueryEnv, p: Piece): boolean =>
  p.loc.kind === 'offboard' && !p.loc.hex && p.loc.edge !== 'setup' && p.tags['entryTurn'] === env.state.turn;

const defOfVehicle = (env: QueryEnv, id: PieceId): VehicleDef | undefined => {
  const p = env.state.pieces[id];
  return (p && (moverDef(env, p) ?? vehicle(env, p))) || undefined;
};
/** Whether `id` is a DD tank whose screens are erect (ASLRB D16.1). */
export function screensErect(env: QueryEnv, id: PieceId): boolean {
  const p = env.state.pieces[id];
  return !!p && defOfVehicle(env, id)?.amphibious === 'DD' && p.tags[DD_SCREENS] === undefined && !isWreck(p);
}
/** Whether `id` is amphibious now (ASLRB D16.1): an amphibian, or a DD tank with its screens erect. */
export function isAmphibiousNow(env: QueryEnv, id: PieceId): boolean {
  const d = defOfVehicle(env, id);
  if (!d?.amphibious || !d.waterMp) return false;
  return d.amphibious === 'amphibian' || screensErect(env, id);
}
const hexOfPiece = (p: Piece | undefined): HexId | null => (p && p.loc.kind === 'hex' ? p.loc.hex : null);
/** Whether amphibious vehicle `id` stands in a Water Obstacle now. */
export function afloat(env: QueryEnv, id: PieceId): boolean {
  const h = hexOfPiece(env.state.pieces[id]);
  return !!h && !!statics(env).map.hex(h) && isWaterObstacle(env, h) && isAmphibiousNow(env, id);
}
/** The land MP one amphibious MP costs (ASLRB D16.2): the land allotment over the water allotment. */
export function waterMpRate(env: QueryEnv, id: PieceId): number {
  const d = defOfVehicle(env, id)!;
  return d.mp / d.waterMp!;
}
/** The amphibious MP left to the moving amphibian (ASLRB D16.2), for the panel: whole water MP its land MP tally still buys. */
export function waterMpLeft(env: QueryEnv, id: PieceId): number | null {
  const ms = moveState(env);
  if (!ms?.vehicle || ms.units[0] !== id || !isAmphibiousNow(env, id)) return null;
  const left = (ms.allowance[id] ?? 0) - (ms.spent[id] ?? 0);
  return Math.floor(left / waterMpRate(env, id) + 1e-9);
}

/** Terrain a DD tank with screens erect may not enter (ASLRB D16.12) but along a road. */
const SCREEN_BARRED = new Set(['woods', 'jungle', 'jungle-light', 'bamboo', 'orchard', 'brush']);
function screenTerrainIllegal(env: QueryEnv, from: HexId | null, to: HexId): string | null {
  const map = statics(env).map;
  const h = map.hex(to);
  if (!h) return null;
  const t = terrainOf(env, to);
  if (h.buildingId || t.building || t.id.startsWith('building')) return 'A DD tank with screens erect may not enter a building hex (ASLRB D16.12)';
  if (t.id.startsWith('rubble')) return 'A DD tank with screens erect may not enter rubble (ASLRB D16.12)';
  if (SCREEN_BARRED.has(t.id) && !(from && map.roadHexside?.(from, to))) return 'A DD tank with screens erect may not enter woods, brush or orchard but along its road (ASLRB D16.12)';
  return null;
}

/** Why `vehicle`'s screens may not be dropped now (ASLRB D16.11), or null. */
export function dropScreensIllegal(env: QueryEnv, id: PieceId, side?: string): string | null {
  const p = env.state.pieces[id];
  if (!p || defOfVehicle(env, id)?.amphibious !== 'DD') return 'Not a DD tank';
  if (side && p.side !== side) return 'Not your vehicle';
  if (!screensErect(env, id)) return 'Its screens are already down (ASLRB D16.11)';
  if (env.state.phase === 'setup') return null;
  if (env.state.phase !== 'MPh' || p.side !== env.state.attacker) return 'The screens are dropped in a friendly MPh (ASLRB D16.11)';
  const hex = hexOfPiece(p);
  if (!hex) return 'Only on the map';
  if (isWaterObstacle(env, hex)) return 'The screens are dropped only on a land hex (ASLRB D16.11)';
  const ms = moveState(env);
  if (ms && !ms.units.includes(id)) return 'Finish moving the current stack first';
  return null;
}

/** The vehicle a weapon or firer id belongs to: the vehicle itself, or the one holding it. */
const ownerVehicle = (env: QueryEnv, id: PieceId): PieceId | null => {
  const p = env.state.pieces[id];
  if (!p) return null;
  if (vehicle(env, p)) return p.id;
  if (p.loc.kind === 'held' && env.state.pieces[p.loc.by] && vehicle(env, env.state.pieces[p.loc.by]!)) return p.loc.by;
  return null;
};
const screensFireBar = (env: QueryEnv, ids: PieceId[]): string | null =>
  ids.some((id) => {
    const v = ownerVehicle(env, id);
    return !!v && screensErect(env, v);
  })
    ? 'A DD tank with screens erect may not fire (ASLRB D16.12)'
    : null;

export const aslAmphibiansModule: RuleModule = {
  id: 'asl.amphibians',
  ref: 'ASLRB D16-D16.7',
  summary: 'DD tanks and amphibians: screens, amphibious MP, always in Motion afloat, Very Small and HD in water, sinking.',
  requires: ['asl.water', 'asl.passengers', 'asl.riders'],
  install(r) {
    r.event<{ vehicle: PieceId; screens: 'dropped' | 'worthless' }>({ type: SCREENS_EVENT, apply() {} });
    r.event<{ vehicle: PieceId; units: PieceId[] }>({ type: SUNK_EVENT, apply() {} });
    r.event<{ side: SideId; pieces: PieceId[]; turn: number }>({ type: HOLD_OFFBOARD_EVENT, apply() {} });

    r.action<DropScreensAction>({
      type: 'vmove.dropScreens',
      decisionKinds: [PHASE_DECISION, SETUP_DECISION, OFFBOARD_SETUP_DECISION],
      legal(env, d) {
        return Object.values(env.state.pieces)
          .filter((p) => p.side === d.owner && !dropScreensIllegal(env, p.id, d.owner))
          .sort(byId)
          .map((p) => ({ type: 'vmove.dropScreens' as const, vehicle: p.id }));
      },
      validate: (env, a) => dropScreensIllegal(env, a.vehicle, a.side),
      resolve(ctx, a) {
        setTags(ctx, a.vehicle, { [DD_SCREENS]: 'dropped' });
        ctx.emit(SCREENS_EVENT, { vehicle: a.vehicle, screens: 'dropped' });
      },
    });

    // ---------------------------------------------------------------- D16.8: offboard until its owner wishes it to enter
    r.action<HoldOffboardAction>({
      type: 'setup.holdOffboard',
      decisionKinds: [SETUP_DECISION, OFFBOARD_SETUP_DECISION],
      legal(env, d) {
        const waiting = (p: Piece) => (d.kind === OFFBOARD_SETUP_DECISION ? dueToEnter(env, p) : p.loc.kind === 'offboard' && p.loc.edge === 'setup');
        const ids = Object.values(env.state.pieces)
          .filter((p) => p.side === d.owner && waiting(p) && mayHoldOffboard(env, p.id))
          .sort(byId)
          .map((p) => p.id);
        return ids.length && !holdOffboardIllegal(env, d.owner, ids) ? [{ type: 'setup.holdOffboard' as const, pieces: ids }] : [];
      },
      validate: (env, a, d) => holdOffboardIllegal(env, d.owner, a.pieces),
      resolve(ctx, a, d) {
        // Due to enter this Player Turn: it waits offboard, by its own entry edge, and is asked again at the next friendly
        // RPh (it "may remain offboard until [its] owner wishes [it] to enter during a friendly MPh").
        if (d.kind === OFFBOARD_SETUP_DECISION) {
          for (const id of [...a.pieces].sort()) setTags(ctx, id, { entryTurn: ctx.state.turn + 1, [HELD_OFFBOARD]: true });
          ctx.emit(HOLD_OFFBOARD_EVENT, { side: d.owner, pieces: [...a.pieces].sort(), turn: ctx.state.turn + 1 });
          // Every unit due now kept back: the offboard setup has nothing left to place.
          if (!Object.values(ctx.state.pieces).some((p) => p.side === d.owner && dueToEnter(ctx, p))) ctx.popDecision();
          return;
        }
        const edges = friendlyEdges(ctx, d.owner);
        const map = statics(ctx).map;
        const hexes = [...new Set(edges.flatMap((e) => map.edge(e)))].join(',');
        // Entering by the side's friendly board edge, as A2.5 reinforcements do, in any friendly MPh from the first.
        for (const id of [...a.pieces].sort()) {
          ctx.emit('piece.moved', { id, loc: { kind: 'offboard', edge: edges.join(',') } });
          setTags(ctx, id, { entryTurn: ctx.state.turn, entryEdge: edges.join(','), entryHexes: hexes, [HELD_OFFBOARD]: true });
        }
      },
    });
    r.contribute({ id: 'asl.amph.enterLater', query: 'entry.mayEnterLater', ref: 'ASLRB D16.8', apply: (v, { unit }, env) => v || mayHoldOffboard(env, unit) });
    r.afterAction({
      id: 'asl.amph.heldEntered',
      run(ctx) {
        for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags[HELD_OFFBOARD] !== undefined && x.loc.kind !== 'offboard').sort(byId)) setTags(ctx, p.id, { [HELD_OFFBOARD]: null });
      },
    });

    // ---------------------------------------------------------------- movement
    r.contribute({ id: 'asl.amph.waterEntry', query: 'vehicle.waterEntry', ref: 'ASLRB D16.1, D16.21', apply: (v, { vehicle: id }, env) => v || isAmphibiousNow(env, id) });
    // D16.21: one amphibious MP into a Water Obstacle; D16.12: +1 COT for land with screens erect.
    r.contribute({
      id: 'asl.amph.entry',
      query: 'vehicle.stepEntryCost',
      layer: 800,
      ref: 'ASLRB D16.2, D16.21, D16.12',
      apply(v, { ms, to }, env) {
        const id = ms.units[0];
        if (!id || !isAmphibiousNow(env, id) || !statics(env).map.hex(to)) return v;
        if (isWaterObstacle(env, to)) return waterMpRate(env, id);
        return screensErect(env, id) && Number.isFinite(v) ? v + 1 : v;
      },
    });
    r.contribute({
      id: 'asl.amph.start',
      query: 'vehicle.startStopMp',
      ref: 'ASLRB D16.2',
      apply: (v, { vehicle: id, kind }, env) => (kind === 'start' && afloat(env, id) ? waterMpRate(env, id) : v),
    });
    r.contribute({
      id: 'asl.amph.turn',
      query: 'vehicle.turnMp',
      ref: 'ASLRB D16.2',
      apply: (v, { vehicle: id, hex, spines }, env) => (hex && afloat(env, id) ? spines * waterMpRate(env, id) : v),
    });
    r.contribute({
      id: 'asl.amph.noStop',
      query: 'vehicle.stopIllegal',
      ref: 'ASLRB D16.2',
      apply: (v, { ms }, env) => v ?? (ms.units[0] && afloat(env, ms.units[0]) ? 'An amphibian in a Water Obstacle is always in Motion: it may not Stop (ASLRB D16.2)' : null),
    });
    r.contribute({ id: 'asl.amph.motion', query: 'vehicle.freeMotion', ref: 'ASLRB D16.2', apply: (v, { vehicle: id }, env) => v || afloat(env, id) });
    // D16.12: CE to move with screens erect.
    r.contribute({
      id: 'asl.dd.ceToMove',
      query: 'vehicle.cannotStart',
      ref: 'ASLRB D16.12',
      apply: (v, { vehicle: id }, env) => v ?? (screensErect(env, id) && !isCe(pieceOf(env, id)) ? 'A DD tank with screens erect must be CE to move (ASLRB D16.12)' : null),
    });
    r.contribute({
      id: 'asl.dd.noBu',
      query: 'vehicle.cannotBu',
      ref: 'ASLRB D16.12',
      apply: (v, { vehicle: id }, env) => {
        if (v || !screensErect(env, id)) return v;
        const moving = moveState(env)?.units[0] === id;
        return moving || afloat(env, id) ? 'A DD tank with screens erect must be CE to move (ASLRB D16.12)' : null;
      },
    });
    r.contribute({
      id: 'asl.amph.step',
      query: 'vehicle.stepIllegal',
      ref: 'ASLRB D16.12, D16.7',
      apply(v, { ms, to }, env) {
        const id = ms.units[0];
        if (v || !id || !isAmphibiousNow(env, id) || !statics(env).map.hex(to)) return v;
        if (isWaterObstacle(env, to) && afvRidersOf(env, id).length) return 'An amphibian may not carry Riders in a Water Obstacle (ASLRB D16.7)';
        return screensErect(env, id) ? screenTerrainIllegal(env, ms.hex ?? null, to) : null;
      },
    });
    // D16.23: climbing out of the water, a Bog check in the land hex.
    r.contribute({
      id: 'asl.amph.bog',
      query: 'vehicle.bogIn',
      ref: 'ASLRB D16.23',
      apply(v, { vehicle: id, hex, turn }, env) {
        if (v || turn || isWaterObstacle(env, hex)) return v;
        // Asked as the hex is entered: the hex it came from is the last one MP were spent in before this one.
        const ms = moveState(env);
        if (!ms?.vehicle || ms.units[0] !== id || !isAmphibiousNow(env, id)) return false;
        const prev = [...(ms.trail ?? [])].reverse().find((t) => t.hex !== hex)?.hex;
        return !!prev && !!statics(env).map.hex(prev) && isWaterObstacle(env, prev);
      },
    });
    r.contribute({ id: 'asl.amph.noEsb', query: 'vehicle.esbIllegal', ref: 'Q&A to D2.5', apply: (v, { vehicle: id }, env) => v ?? (afloat(env, id) ? 'No Excessive Speed Breakdown with amphibious MP (Q&A to D2.5)' : null) });
    r.contribute({ id: 'asl.dd.noVbm', query: 'vehicle.vbmIllegal', ref: 'ASLRB D16.12', apply: (v, { vehicle: id }, env) => v ?? (screensErect(env, id) ? 'A DD tank with screens erect may not use VBM (ASLRB D16.12)' : null) });
    r.contribute({ id: 'asl.dd.noRiders', query: 'vehicle.rideIllegal', ref: 'ASLRB D16.12, D16.7', apply: (v, { vehicle: id }, env) => v ?? (screensErect(env, id) ? 'A DD tank with screens erect may not carry Riders (ASLRB D16.12)' : afloat(env, id) ? 'An amphibian may not carry Riders in a Water Obstacle (ASLRB D16.7)' : null) });

    // ---------------------------------------------------------------- fire by a DD tank (D16.12)
    r.contribute({ id: 'asl.dd.noFire', query: 'fire.illegal', ref: 'ASLRB D16.12', apply: (v, { decl }, env) => screensFireBar(env, [...decl.units, ...decl.sw]) ?? v });
    r.contribute({ id: 'asl.dd.noOrdnance', query: 'ordnance.illegal', ref: 'ASLRB D16.12', apply: (v, { shot }, env) => screensFireBar(env, [shot.weapon]) ?? v });
    r.contribute({ id: 'asl.dd.noMg', query: 'vehicle.mgFirerIllegal', ref: 'ASLRB D16.12', apply: (v, { vehicle: id }, env) => screensFireBar(env, [id]) ?? v });
    // ...one reason for every weapon, so the fire menus grey what the engine refuses (the Bounding First Fire entry too).
    r.contribute({ id: 'asl.dd.weaponsBarred', query: 'vehicle.weaponsBarred', ref: 'ASLRB D16.12', apply: (v, { vehicle: id }, env) => v ?? screensFireBar(env, [id]) });
    // Smoke dispensers and vehicular smoke grenades are fired (D13.3 "it has fired"; D13.35 "using the same rules as
    // attempting to fire a Smoke Dispenser"): not while the screens are erect.
    r.contribute({
      id: 'asl.dd.noSmoke',
      query: 'vehicle.smokeIllegal',
      ref: 'ASLRB D16.12, D13.3, D13.35',
      apply: (v, { vehicle: id }, env) => v ?? (screensErect(env, id) ? 'A DD tank with screens erect may not fire, and smoke dispensers and grenades are fired (ASLRB D16.12, D13.3, D13.35)' : null),
    });

    // ---------------------------------------------------------------- fire at an amphibian afloat (D16.3, D16.4, D16.6)
    const afloatTarget = (sc: { shot: { targetType: string }; targetVehicle?: PieceId }, env: QueryEnv) => sc.shot.targetType === 'VTT' && !!sc.targetVehicle && afloat(env, sc.targetVehicle);
    r.suppress<'ordnance.thDrm'>({ id: 'asl.amph.noOwnSize', query: 'ordnance.thDrm', target: 'sk3.th.vehicleSize', ref: 'ASLRB D16.3', when: afloatTarget });
    r.contribute({
      id: 'asl.amph.size',
      query: 'ordnance.thDrm',
      ref: 'ASLRB D16.3; German Vehicle Note 95',
      label: 'Very Small target afloat (D16.3)',
      when: afloatTarget,
      apply: (v, sc, env) => v + (defOfVehicle(env, sc.targetVehicle!)?.waterTargetDrm ?? 2),
    });
    r.contribute({
      id: 'asl.amph.hd',
      query: 'vehicle.waterHd',
      ref: 'ASLRB D16.3',
      apply(v, { vehicle: id, from }, env) {
        if (v || !afloat(env, id)) return v;
        const hex = hexOfPiece(env.state.pieces[id])!;
        // "not applicable to any firer with an elevation advantage over the target which is > the range to that target".
        return heightOf(env, from) - heightOf(env, hex) <= statics(env).map.distance(hexOfLoc(from), hex);
      },
    });
    r.contribute({
      id: 'asl.amph.unarmored',
      query: 'vehicle.unarmoredAspect',
      ref: 'ASLRB D16.4',
      apply: (v, { vehicle: id }, env) => v || (screensErect(env, id) && afloat(env, id)),
    });
    r.contribute({ id: 'asl.amph.noHindrance', query: 'vehicle.hindersLos', ref: 'ASLRB D16.6', apply: (v, { vehicle: id }, env) => v && !afloat(env, id) });
    // D16.4 "but non-ordnance FP against it is halved": those targets take the attack on the column of half its FP.
    r.procedure<ApplyResultFn>(FP.applyResult, (next) => (ctx, attack, column, baseFinal, out) => {
      if (attack.ordnance || (attack as { collateralOf?: PieceId }).collateralOf) return next!(ctx, attack, column, baseFinal, out);
      const halved = attack.targets.filter((u) => {
        const d = defOfVehicle(ctx, u);
        return !!d && afloat(ctx, u) && (screensErect(ctx, u) || !!d.unarmored);
      });
      if (!halved.length) return next!(ctx, attack, column, baseFinal, out);
      const rest = attack.targets.filter((u) => !halved.includes(u));
      if (rest.length) next!(ctx, { ...attack, targets: rest }, column, baseFinal, out);
      const half = iftColumn(ctx, column / 2);
      if (half === null) {
        for (const u of halved) out[u] = { kind: 'none' } as IftResult;
        return;
      }
      next!(ctx, { ...attack, targets: halved }, half, baseFinal, out);
    });

    // ---------------------------------------------------------------- screens made worthless (D16.1)
    r.on<{ weapon: PieceId; target: PieceId; ammo: string; result: string }>({
      id: 'asl.dd.worthless',
      event: 'sk3.toKill',
      handler(ctx, ev) {
        const { target, ammo, result } = ev.payload;
        if ((ammo !== 'HE' && ammo !== 'HEAT') || result === 'dud' || !screensErect(ctx, target)) return;
        const hex = hexOfPiece(ctx.state.pieces[target]);
        if (!hex || isWaterObstacle(ctx, hex)) return;
        setTags(ctx, target, { [DD_SCREENS]: 'worthless' });
        ctx.emit(SCREENS_EVENT, { vehicle: target, screens: 'worthless' });
      },
    });

    // ---------------------------------------------------------------- drift (D16.22)
    r.on<{ phase: string }>({
      id: 'asl.amph.drift',
      event: 'turn.phaseStarted',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'APh') return;
        for (const p of Object.values(ctx.state.pieces).sort(byId)) {
          const hex = hexOfPiece(p);
          if (!hex || isWreck(p) || !vehicle(ctx, p) || !afloat(ctx, p.id) || !driftDue(ctx, hex, p.side)) continue;
          driftStep(ctx, p.id, !isImmobile(p) && crewCanAct(p));
        }
      },
    });

    // ---------------------------------------------------------------- sinking (D16.5)
    r.procedure<EffectAppliedFn>(VS.effectApplied, (next) => (ctx, id, effect, before, opts) => {
      const hex = hexOfPiece(before);
      const d = defOfVehicle(ctx, id);
      const wasAmphibious = d?.amphibious === 'amphibian' || (d?.amphibious === 'DD' && before.tags[DD_SCREENS] === undefined);
      if (effect !== 'wreck' || !hex || !isWaterObstacle(ctx, hex) || !wasAmphibious) return next?.(ctx, id, effect, before, opts);
      const lost = prcOf(ctx, id).map((p) => p.id);
      for (const u of lost) eliminate(ctx, u, 'went down with its sunk amphibian (ASLRB D16.5)');
      eliminateSmcCrew(ctx, id, 'went down with the amphibian he crewed (ASLRB D16.5)');
      for (const w of weaponsAboard(ctx, id)) ctx.emit('piece.eliminated', { id: w.id, reason: 'sunk with its amphibian (ASLRB D16.5)' });
      next?.(ctx, id, effect, before, { ...opts, noSurvival: true });
      ctx.emit(SUNK_EVENT, { vehicle: id, units: lost });
      if (ctx.state.pieces[id]) ctx.emit('piece.eliminated', { id, reason: 'sunk in a Water Obstacle: no wreck (ASLRB D16.5)' });
    });
  },
};
