import type { Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { isVehicleDef, defOf, otherSide, statics, vehiclesInHex } from '../common/pieces';
import { pieceOf } from '../sk1/status';
import { attackOnWoodsRoad, onWoodsRoad } from '../sk1/fire';
import { woodsRoadMover, type ShotCtx } from '../sk2/ordnance';
import { hexOfLoc, locOf, type LocId } from '../common/location';
import { inMotion, isMovingTarget, isWreck, vehicle } from './status';

import { heightOf } from '../sk2/elevation';

/** The phases of a Player Turn after its Advancing Fire Phase. */
const AFTER_AFPH = new Set(['RtPh', 'APh', 'CCPh']);

/**
 * Whether a vehicle or wreck stands as cover and Hindrance now as far as its movement goes: "unless the wreck/AFV is a Moving
 * Target. If it is a Moving Target, then there is no TEM until it stops and then only after the AFPh" (SK4 7.4, 7.4.1). A
 * wreck left by a vehicle that moved this Player Turn is such a Moving Target too (ASLRB D9.3, D9.4: "a Stopped AFV or wreck
 * which has moved/was in Motion during the current Player Turn's MPh" gives its +1 in the phases after the AFPh).
 */
export const standsAsTerrain = (env: QueryEnv, v: Piece): boolean => !isMovingTarget(v) || (!inMotion(v) && AFTER_AFPH.has(env.state.phase));

/*
 * AFVs and wrecks as terrain (SK4 7.4, 7.4.1): Infantry in a hex with a friendly AFV or a wreck get
 * +1 TEM when they have no other positive TEM (and FFMO does not apply to them); a same-level LOS
 * through (not into or out of) a hex holding an AFV or wreck is hindered +1. A Moving Target gives
 * neither until it stops, and then only after the Advancing Fire Phase.
 */

declare module '@asl/engine' {
  interface QueryCatalog {
    /** Whether a vehicle (or its wreck) gives cover and hinders LOS (an SSR may say not: S35's dug-in T-34). */
    'vehicle.isTerrain': { ctx: { vehicle: PieceId }; value: boolean };
    /** Whether a vehicle that is terrain gives Infantry in its hex the +1 TEM (full ASL D9.3: not an entrenched AFV, B27.52); its Hindrance is apart. */
    'vehicle.givesCover': { ctx: { vehicle: PieceId }; value: boolean };
    /**
     * Whether a vehicle's (or wreck's) Hindrance is part of every LOS traced through its hex: yes in the Starter Kit; full ASL,
     * a concealed or hidden AFV's Hindrance is a secret of the attack it would change instead (ASLRB D9.4).
     */
    'vehicle.hindersOpenly': { ctx: { vehicle: PieceId }; value: boolean };
    /** Whether a moving vehicle (a Moving Target, which gives no Hindrance in the Starter Kit) hinders LOS all the same: full ASL, a Convoy vehicle (ASLRB E11.4). */
    'vehicle.hindersMoving': { ctx: { vehicle: PieceId }; value: boolean };
    /**
     * Whether a vehicle (or wreck) hinders this LOS through its hex at all: yes in the Starter Kit; full ASL, not one in
     * Bypass when the LOS does not touch the hexside it bypasses (ASLRB D9.4).
     */
    'vehicle.hindersLos': { ctx: { vehicle: PieceId; los: QueryCatalog['los.trace']['ctx'] }; value: boolean };
    /**
     * Whether a vehicle or wreck's +1 TEM is open to Infantry of `side` in its hex (`unit` one of them, when one is named;
     * `from` the firing Locations of the attack): a wreck or an AFV of their own side (SK4 7.4). Full ASL also an Abandoned
     * enemy AFV, and none against fire from within that same Location (ASLRB D9.3).
     */
    'vehicle.coversUnit': { ctx: { vehicle: PieceId; side: SideId; unit?: PieceId; from?: LocId[] }; value: boolean };
    /**
     * Whether `unit` takes the +1 TEM of `vehicle` though the vehicle is a Moving Target (or a moving vehicle's wreck) that
     * gives none yet: never in the Starter Kit (SK4 7.4); full ASL, units Abandoning, Surviving, unloading or Bailing Out from
     * it (ASLRB D9.3 EXC).
     */
    'vehicle.coverDespiteMotion': { ctx: { unit: PieceId; vehicle: PieceId }; value: boolean };
  }
}

export const wrecksModule: RuleModule = {
  id: 'sk3.wrecks',
  ref: 'SK4 7.4, 7.4.1',
  summary: 'AFVs and wrecks as cover and as LOS Hindrances.',
  requires: ['sk1.terrain', 'sk1.fire', 'sk2.ordnance', 'sk3.vehicles'],
  install(r) {
    /**
     * A vehicle or wreck in `hex` that counts as cover/hindrance now. A Moving Target, or the wreck of one, gives none "until it
     * stops and then only after the AFPh" (SK4 7.4): one that has stopped (not in Motion) counts again from the Rout Phase of
     * the Player Turn it moved in (`standsAsTerrain`).
     */
    const coverAt = (env: Parameters<typeof vehiclesInHex>[0], hex: string, side?: string) =>
      vehiclesInHex(env, hex, side).filter((v) => (standsAsTerrain(env, v) || env.query('vehicle.hindersMoving', { vehicle: v.id }, false)) && env.query('vehicle.isTerrain', { vehicle: v.id }, true));
    /**
     * Whether Infantry of `side` in `hex` (`unit`, when one is named) have the +1 TEM of a vehicle or wreck there against fire
     * from `from`: one of `coverAt` (or a Moving Target a rule lets this unit shelter by) that a rule does not exclude, open
     * to that side (`'vehicle.coversUnit'`: a wreck or one of its own AFV in the Starter Kit).
     */
    const covered = (env: QueryEnv, hex: string, side: SideId, unit?: PieceId, from?: LocId[]) =>
      vehiclesInHex(env, hex).some(
        (v) =>
          env.query('vehicle.isTerrain', { vehicle: v.id }, true) &&
          (standsAsTerrain(env, v) || (!!unit && env.query('vehicle.coverDespiteMotion', { unit, vehicle: v.id }, false))) &&
          env.query('vehicle.givesCover', { vehicle: v.id }, true) &&
          env.query('vehicle.coversUnit', { vehicle: v.id, side, ...(unit ? { unit } : {}), ...(from ? { from } : {}) }, isWreck(v) || v.side === side),
      );
    /** The firing Locations of an IFT attack. */
    const firingLocs = (env: QueryEnv, attack: { parts: { firer: PieceId }[] }): LocId[] =>
      [...new Set(attack.parts.map((x) => (env.state.pieces[x.firer] ? locOf(env.state, env.state.pieces[x.firer]!) : null)).filter((l): l is LocId => !!l))];
    r.contribute({
      id: 'sk3.los.vehicles',
      query: 'los.trace',
      ref: 'SK4 7.4.1',
      apply(v, ctx, env) {
        if (!v.clear) return v;
        const [from, to] = [hexOfLoc(ctx.from), hexOfLoc(ctx.to)];
        const map = statics(env).map;
        // Only a same-level LOS: firer and target at the same Location height (hex elevation plus building level; the
        // hex's in SK). A shot up or down a level is not hindered (SK4 7.4.1 "same level LOS"; ASLRB A6.7).
        const lo = heightOf(env, ctx.from);
        if (heightOf(env, ctx.to) !== lo) return v;
        // The hexes holding a vehicle or wreck, found once: most traces have none along them.
        const vehicleHexes = new Set<string>();
        for (const p of Object.values(env.state.pieces)) if (p.loc.kind === 'hex' && isVehicleDef(defOf(env, p))) vehicleHexes.add(p.loc.hex);
        if (vehicleHexes.size === 0) return v;
        // Every hex the line passes through, whatever its terrain: the pixel trace's `crossed` lists only hexes whose
        // art hinders, and a vehicle in open ground hinders all the same: the Hindrance is the hex "containing" it (D9.4).
        // A line exactly along a hexside of, or through a vertex of, a vehicle hex is hindered by it, once per range (as
        // Smoke, ASLRB B.6, A6.7).
        const steps = map.lineSteps ? map.lineSteps(from, to) : map.los(from, to).crossed.filter((c) => c.hex !== from && c.hex !== to).map((c) => [c.hex]);
        // "The Hindrance does not apply if the wreck/AFV hex cannot be seen by both the firer and the target" (SK4 7.4.1).
        const seenByBoth = (hex: string) => map.los(from, hex).clear && map.los(to, hex).clear;
        const parts = [...v.parts];
        for (const step of steps) {
          const open = (h: string) => coverAt(env, h).filter((x) => env.query('vehicle.hindersOpenly', { vehicle: x.id }, true) && env.query('vehicle.hindersLos', { vehicle: x.id, los: ctx }, true));
          const hex = step.find((h) => vehicleHexes.has(h) && (map.hex(h)?.elevation ?? 0) === lo && open(h).length && seenByBoth(h));
          if (!hex) continue;
          parts.push({ label: `+1 ${open(hex).some(isWreck) ? 'wreck' : 'vehicle'} hindrance`, hex, drm: 1 });
        }
        return parts.length === v.parts.length ? v : { ...v, parts, hindrance: parts.reduce((a, p) => a + p.drm, 0) };
      },
    });
    r.contribute({
      id: 'sk3.drm.afv-cover',
      query: 'fire.unitDrm',
      ref: 'SK4 7.4',
      label: '+1 behind a vehicle or wreck',
      when: ({ unit, attack }, env) => {
        const p = pieceOf(env, unit);
        if (isVehicleDef(defOf(env, p)) || p.loc.kind !== 'hex') return false;
        // "applicable only if the unit can claim no other positive TEM": none moving along a Woods-Road (SK1 1.1.1).
        if (!attackOnWoodsRoad(env, attack) && env.query('hex.tem', { hex: attack.target }, 0) > 0) return false;
        // On the Infantry Target Type the TEM went on the To Hit DR.
        if (attack.ordnance?.targetType === 'ITT') return false;
        return covered(env, p.loc.hex, p.side, p.id, firingLocs(env, attack));
      },
      apply: (v) => v + 1,
    });
    // On the Infantry Target Type the TEM goes on the To Hit DR (SK4 3.2.4 Case 17), the +1 of a wreck or of an AFV friendly
    // to the target among it: the units in the target hex are the firer's enemy, so an AFV of any side but the firer's. As
    // on the IFT, only where the hex has no other positive TEM; a Woods-Road mover claims none from the woods (SK1 1.1.1).
    const ittCover = (sc: ShotCtx, env: QueryEnv) => {
      if (sc.shot.targetType !== 'ITT') return false;
      if (env.query('hex.tem', { hex: sc.target }, 0) > 0 && !onWoodsRoad(env, woodsRoadMover(env, sc), [sc.loc ?? sc.hex], sc.target, !!sc.losBlind)) return false;
      return covered(env, hexOfLoc(sc.target), otherSide(env.state, sc.side), undefined, [sc.loc ?? sc.hex]);
    };
    r.contribute({ id: 'sk3.th.afv-cover', query: 'ordnance.thDrm', ref: 'SK4 7.4', label: '+1 behind a vehicle or wreck', when: ittCover, apply: (v) => v + 1 });
    r.suppress<'ordnance.thDrm'>({ id: 'sk3.suppress.th-ffmo-afv-cover', query: 'ordnance.thDrm', target: 'sk2.th.ffmo', ref: 'SK4 7.4', when: ittCover });
    // Cover from an AFV or wreck is a positive TEM: no FFMO (SK4 7.4 "negating FFMO").
    r.suppress<'fire.drm'>({
      id: 'sk3.suppress.ffmo-afv-cover',
      query: 'fire.drm',
      target: 'sk1.drm.ffmo',
      ref: 'SK4 7.4',
      when: ({ attack }, env) => attack.targets.some((u) => {
        const p = env.state.pieces[u];
        return !!p && p.loc.kind === 'hex' && !vehicle(env, p) && covered(env, p.loc.hex, p.side, p.id, firingLocs(env, attack));
      }),
    });
    // With FFMO negated the hex is not Open Ground for Interdiction either (ASLRB Index "Open Ground": a hex in which an
    // Interdictor could apply the -1 FFMO DRM; A10.531): a broken unit routing through or sheltering by a wreck or a
    // friendly AFV is not interdicted there, nor made to rout from it.
    r.contribute({
      id: 'sk3.rout.afv-cover',
      query: 'rout.openGroundCovered',
      ref: 'SK4 7.4',
      apply: (v, { side, hex }, env) => v || covered(env, hex, side),
    });
  },
};
