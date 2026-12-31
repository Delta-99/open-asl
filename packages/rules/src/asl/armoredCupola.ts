import type { HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { isVehicleDef } from '../common/pieces';
import type { ArmorFacings, CounterDef, VehicleDef } from '../common/statics';
import { isRubbled } from './rubble';
import { setTags } from '../sk1/status';
import { terrainOf } from '../sk1/terrain';
import { statics } from '../common/pieces';
import { T3, isWreck } from '../sk3/status';
import { isArmoredCupola } from './dugIn';

/*
 * Armored Cupolas (ASLRB D9.5-D9.53; full ASL only). "An Armored Cupola represents a Dug-In AFV (9.54) or ground-mounted
 * turret or specially constructed bunker with a rotating turret, and is represented in a scenario OB by a BU TCA counter. A
 * corresponding SSR is necessary to define its armament, turret type, and AF ... An Armored Cupola is considered the
 * equivalent of an Immobile tank in every way except as modified below or by SSR."
 *
 * - The `armored-cupola` SSR (`ArmoredCupolaParams`): the content builds the piece's def at load (`armoredCupolaDef`) from the
 *   turret of a vehicle def (its MA, its CMG/coaxial MG, its turret type), the SSR's AF for every aspect (one AF all round),
 *   a small Target Size, and the Morale of the Infantry crew counter that mans it (D9.51 "an inherent Infantry (not
 *   vehicular) crew counter"); no MP, no CS#, no CE (D9.51 "CE status and CS# do not exist ... BU To Hit DRM always apply").
 * - It is Dug-In for everything that makes it an Immobile tank: it never moves or changes its VCA, turns its turret freely
 *   (D9.52), takes no Immobilization TC (D9.51), is never concealed (D9.52; nor HIP), and all its MG are usable in CC (D9.51)
 *   (`asl/dugIn.ts`, `sk3/vehicleMove.ts`). Unlike a Dug-In AFV it is not HD (D9.53), it hinders LOS and gives Infantry in its
 *   Location its +1 (Q&A [K33] to D9.3, D9.4 & D9.5), and its Target Size is +1 (D9.53).
 * - D9.52 "leaves no wreck": a cupola wrecked is removed, its CVP counted as for any AFV.
 * - D9.52 placement "only in brush, grain, woods, orchard, shellhole, debris (O1.), or Open Ground hexes as if it were a pillbox
 *   (B30.1)": refused elsewhere at setup.
 * - D9.53 "Hit Location (C3.9) is NA": with one AF all round a hull or turret hit is the same; not being HD, no hit is a miss.
 * - Its MG (the turret's CMG) is a vehicular MG piece like any vehicle's (the content registers its def) and fires as the
 *   cupola's armament; manned by the Infantry crew it may lay a Fire Lane (Q&A [Cocke] to A9.22 & D9.5, Q&A [K33] to A7.9 &
 *   D9.5), though a Dug-In tank's MG may not (`asl/fireLanes.ts`).
 * - D9.51 "it can hold no other unit—even a SMC—and therefore is not subject to any leadership DRM": no Armor Leader is
 *   assigned to it (`alVehicleIllegal`), no Passenger boards it (`boardIllegal`) and no unit enters it as a new crew
 *   (`reenterIllegal`).
 * Not built: Wall Advantage (no wall on any board).
 */

const isBuildingHex = (env: QueryEnv, hex: HexId) => !!statics(env).map.hex(hex)?.buildingId || terrainOf(env, hex).id.startsWith('building');

export const ARMORED_CUPOLA_MODULE = 'armored-cupola';
/** `armored-cupola`: `count` cupolas of `side`, armed as `turretOf`'s turret, AF `af` all round, manned by Infantry crew `crew`. */
export interface ArmoredCupolaParams {
  side: SideId;
  count: number;
  turretOf: string;
  af: ArmorFacings;
  crew: string;
}

/** The def id of the Armored Cupola a `armored-cupola` SSR describes. */
export const armoredCupolaDefId = (q: Pick<ArmoredCupolaParams, 'side' | 'turretOf'>): string => `${q.side}.cupola.${q.turretOf.replace(/^[^.]*\./, '')}`;

/** The Armored Cupola's def (D9.5, D9.51, D9.53), or null when `turretOf` or `crew` is no such counter. */
export function armoredCupolaDef(q: ArmoredCupolaParams, defs: Record<string, CounterDef>): VehicleDef | null {
  const base = defs[q.turretOf];
  const crew = defs[q.crew];
  if (!base || base.kind !== 'vehicle' || base.turret === 'NT' || !crew || crew.kind !== 'crew') return null;
  const { cs: _cs, csRed: _csRed, csPassengersOnly: _cpo, pp: _pp, tow: _tow, movementType: _mt, redMp: _red, smoke: _smoke, unitId: _unit, variant: _var, amphibious: _amph, waterMp: _water, sa: _sa, ...rest } = base;
  return {
    ...rest,
    id: armoredCupolaDefId(q),
    name: `Armored Cupola (${base.name} turret)`,
    mp: 0,
    tracked: true,
    groundPressure: 'normal',
    openTopped: false,
    af: { hull: { ...q.af }, turret: { ...q.af } },
    targetSize: 'small',
    mg: { ...(base.mg.cmg !== undefined ? { cmg: base.mg.cmg } : {}) },
    ceDrm: 0,
    crewMorale: crew.morale,
    armoredCupola: { crew: q.crew },
  };
}

/** Terrain an Armored Cupola may be placed in (D9.52, B30.1): brush, grain, woods, orchard, shellholes or Open Ground; never a building or rubble. */
export function cupolaPlacementIllegal(env: QueryEnv, hex: HexId): string | null {
  const t = terrainOf(env, hex);
  if (isBuildingHex(env, hex) || isRubbled(env, hex) || t.id.startsWith('rubble')) return `An Armored Cupola is placed only in brush, grain, woods, orchard, shellhole or Open Ground hexes (ASLRB D9.52)`;
  const ok = ['brush', 'grain', 'woods', 'orchard', 'shellholes'].includes(t.id) || (t.openGround && Number.isFinite(t.mf));
  return ok ? null : `An Armored Cupola is placed only in brush, grain, woods, orchard, shellhole or Open Ground hexes (ASLRB D9.52)`;
}

/** Why an Armored Cupola is never dug in by a side's dig-in rule (D9.5, D9.53, D9.54). */
export const CUPOLA_NO_DIG_IN = 'An Armored Cupola is a fortification, not a Dug-In AFV: it is never Hull Down (ASLRB D9.5, D9.53)';
/** Why an Armored Cupola has no Vehicle Covered Arc to face: only its turret turns, 360 degrees (D9.52). */
export const CUPOLA_NO_HULL = 'An Armored Cupola has no hull to face: only its turret turns (ASLRB D9.52)';

const cupolaPiece = (env: QueryEnv, id: PieceId): Piece | undefined => {
  const p = env.state.pieces[id];
  return p && isArmoredCupola(env, p) ? p : undefined;
};

export const aslArmoredCupolaModule: RuleModule = {
  id: 'asl.armoredCupola',
  ref: 'ASLRB D9.5-D9.53',
  summary: 'Armored Cupolas: an Immobile, BU, small, not-HD turret manned by an Infantry crew; placed as a pillbox; leaves no wreck.',
  requires: ['asl.dugIn'],
  install(r) {
    r.event<{ vehicle: PieceId; hex: HexId }>({ type: 'asl.cupola.removed', apply() {} });
    // Set up as a Dug-In (Immobile) tank, never CE (D9.5, D9.51).
    r.on<{ vehicle: PieceId }>({
      id: 'asl.cupola.setup',
      event: 'sk3.vehicle.setup',
      handler(ctx, ev) {
        const p = cupolaPiece(ctx, ev.payload.vehicle);
        if (p && (p.tags[T3.dugIn] !== true || p.tags[T3.ce] !== undefined)) setTags(ctx, p.id, { [T3.dugIn]: true, [T3.ce]: null });
      },
    });
    r.contribute({ id: 'asl.cupola.noCe', query: 'vehicle.cannotCe', ref: 'ASLRB D9.51', apply: (v, { vehicle }, env) => v ?? (cupolaPiece(env, vehicle) ? 'An Armored Cupola is never CE (ASLRB D9.51)' : null) });
    // A cupola is no Dug-In AFV (D9.54) a side may elect: it is never HD (D9.53) and has no hull to dig in or to face (D9.52).
    r.contribute({ id: 'asl.cupola.noDigIn', query: 'vehicle.digIn', ref: 'ASLRB D9.5, D9.53', apply: (v, { vehicle }, env) => (cupolaPiece(env, vehicle) ? CUPOLA_NO_DIG_IN : v) });
    r.suppress<'vehicle.digIn'>({ id: 'asl.cupola.noSsrDigIn', query: 'vehicle.digIn', target: 'ssr.dig-in.allowed', ref: 'ASLRB D9.5', when: ({ vehicle }, env) => !!cupolaPiece(env, vehicle) });
    r.contribute({ id: 'asl.cupola.noStart', query: 'vehicle.cannotStart', ref: 'ASLRB D9.5, D9.52', apply: (v, { vehicle }, env) => v ?? (cupolaPiece(env, vehicle) ? 'An Armored Cupola never leaves its hex (ASLRB D9.52)' : null) });
    // D9.52 placement.
    r.contribute({
      id: 'asl.cupola.placementHex',
      query: 'setup.hexIllegal',
      ref: 'ASLRB D9.52',
      apply: (v, { unit, hex }, env) => v ?? (cupolaPiece(env, unit) ? cupolaPlacementIllegal(env, hex) : null),
    });
    r.contribute({
      id: 'asl.cupola.placement',
      query: 'setup.illegal',
      ref: 'ASLRB D9.52',
      apply(v, { action }, env) {
        if (v) return v;
        for (const [id, hex] of Object.entries(action.placements ?? {}).sort()) {
          if (!cupolaPiece(env, id)) continue;
          const why = cupolaPlacementIllegal(env, hex as HexId);
          if (why) return `${id}: ${why}`;
        }
        return null;
      },
    });
    // D9.52 "leaves no wreck".
    r.on<{ id: PieceId; tags: Record<string, unknown> }>({
      id: 'asl.cupola.noWreck',
      event: 'piece.tagged',
      handler(ctx, ev) {
        const p = ctx.state.pieces[ev.payload.id];
        if (!p || p.loc.kind !== 'hex' || !isWreck(p) || !isArmoredCupola(ctx, p)) return;
        ctx.emit('asl.cupola.removed', { vehicle: p.id, hex: p.loc.hex });
        ctx.emit('piece.eliminated', { id: p.id, reason: 'an Armored Cupola leaves no wreck (ASLRB D9.52)', cvp: { side: p.side, vp: 0 } });
      },
    });
  },
};

/** The cupolas a `armored-cupola` SSR names, for the content to build (`armoredCupolaDef`). */
export const isCupolaDef = (d: CounterDef | undefined): d is VehicleDef => !!d && isVehicleDef(d) && !!(d as VehicleDef).armoredCupola;
export { isArmoredCupola };
