import type { Ctx, HexId, PieceId, RuleModule } from '@asl/engine';
import { statics } from '../common/pieces';
import { MOVE_ENTERED, type MoveEnteredFn } from '../sk1/movement';
import { terrainOf } from '../sk1/terrain';
import { applyVehicleEffect } from '../sk3/vehicleStatus';
import { isBuildingLoc, rubbleLocation } from './rubble';
import { factoryEntryEffects, isFactoryHex } from './factory';

/*
 * An AFV entering a building (ASLRB B23.41; full ASL only): "Such non-VBM entry of a building hex requires an immediate Bog
 * Check DR with a +3 DRM to the Bog Check only (+4 for stone buildings). If the AFV rolls ≤ 0 on the colored dr of the Bog
 * Check DR, the building hex has been rubbled. A -1 drm to the colored dr of the Bog Check DR applies if the building is
 * wooden/a Single Story House (per each applicable case) only for purposes of determining rubble creation. Rubbling a Single
 * Story House has no effect upon any occupants of the building, but if a rubbled building has an upper level, 24.11-.121
 * applies. If the AFV rolls an Original 6 on the colored dr of the Bog Check DR, the AFV has fallen through the floor to the
 * cellar and is removed. Should the AFV crew survive, it is automatically placed at ground level subject to Hazardous
 * Movement for any subsequent fire during that phase (D5.6). Cellars have no other use in the game. An AFV falling into a
 * cellar does not in itself create rubble."
 *
 * The entry's own Bog Check (`sk3/vehicleMove.ts`, why 'enter') is the one read: a VCA change in the building, a Bypass (VBM)
 * entry and set up are none (Q&A to A2.9 & B23.41: no cellar roll for setting up). A Single Story House is a building hex
 * with no upper level (B23.21). The cellar: the AFV is eliminated (its CVP), its crew rolls for Survival as for any
 * eliminated vehicle (D5.6, `asl/vehicleKills.ts`: placed at ground level, Hazardous Movement that phase), and the wreck is
 * removed. The Fortified-building Breach (Q&A to B23.41 & B23.9221) is not built.
 * Platoon Movement (D14.21): the platoon's one Bog DR is made at the Impulse's end (`asl/platoonMove.ts`); an Original 6 on
 * its colored dr drops one of the members that entered a building by Random Selection (Q&A to B23.41, B26.53 & D14.21:
 * "Random Selection applies in all those circumstances: Bog, Cellar, Wire Removal"); each other member's hex is rubbled
 * by the colored dr with its own drm (`buildingEntryEffect`).
 */

/** The colored dr of the entry's Bog Check, kept until the entry is over (one MPh step). */
export const BUILDING_ENTRY_EXT = 'asl.buildingEntry.pending';
interface Pending {
  vehicle: PieceId;
  hex: HexId;
  colored: number;
  /** A Factory: no cellar (ASLRB B23.742). */
  noCellar?: true;
}

/** Whether `hex` is a building `vehicle` entered with this Bog Check (B23.41: a non-VBM entry). */
export function buildingEntered(env: Parameters<typeof isBuildingLoc>[0], hex: HexId, why: string): boolean {
  return why === 'enter' && isBuildingLoc(env, hex);
}

/**
 * The entry's colored dr read for `vehicle` in building `hex` (B23.41): into the cellar when `cellar` (an Original 6; for a
 * platoon, the member Random Selection picked), else the hex rubbled on a colored dr + drm ≤ 0.
 */
export function buildingEntryEffect(ctx: Ctx, vehicle: PieceId, hex: HexId, colored: number, cellar: boolean) {
  const p = ctx.state.pieces[vehicle];
  if (!p || p.loc.kind !== 'hex' || p.loc.hex !== hex) return;
  if (cellar) {
    ctx.emit(CELLAR_EVENT, { vehicle: p.id, hex, colored: 6 });
    applyVehicleEffect(ctx, p.id, 'wreck', 'fell through the floor into the cellar (ASLRB B23.41)');
    if (ctx.state.pieces[p.id]?.loc.kind === 'hex') ctx.emit('piece.eliminated', { id: p.id, reason: 'fell through the floor into the cellar (ASLRB B23.41)', cvp: { side: p.side, vp: 0 } });
    return;
  }
  if (colored === 6) return;
  const drm = buildingRubbleDrm(ctx, hex);
  if (colored + drm > 0) return;
  ctx.emit(BUILDING_RUBBLE_EVENT, { vehicle: p.id, hex, colored, drm });
  rubbleLocation(ctx, hex, { by: 'vehicle' });
}

export const CELLAR_EVENT = 'asl.buildingEntry.cellar';
export const BUILDING_RUBBLE_EVENT = 'asl.buildingEntry.rubble';

/** The rubble drm of a building hex (B23.41): -1 wooden, -1 Single Story House. */
export function buildingRubbleDrm(env: Parameters<typeof terrainOf>[0], hex: HexId): number {
  const wooden = terrainOf(env, hex).id === 'building-wood' ? 1 : 0;
  // A Factory has no upper floors (B23.74) but is no Single Story House.
  const ssh = (statics(env).map.hex(hex)?.building?.upper ?? 0) === 0 && !isFactoryHex(env, hex) ? 1 : 0;
  return -(wooden + ssh);
}

export const aslBuildingEntryModule: RuleModule = {
  id: 'asl.buildingEntry',
  ref: 'ASLRB B23.41',
  summary: 'An AFV entering a building: a colored Bog dr ≤ 0 (−1 wooden, −1 Single Story House) rubbles it; an Original 6 drops it into the cellar.',
  requires: ['asl.rubble'],
  install(r) {
    r.event<{ pending: Pending | null }>({
      type: BUILDING_ENTRY_EXT,
      apply(d, p) {
        if (p.pending) d.ext[BUILDING_ENTRY_EXT] = p.pending;
        else delete d.ext[BUILDING_ENTRY_EXT];
      },
    });
    r.event<{ vehicle: PieceId; hex: HexId; colored: number }>({ type: CELLAR_EVENT, apply() {} });
    r.event<{ vehicle: PieceId; hex: HexId; colored: number; drm: number }>({ type: BUILDING_RUBBLE_EVENT, apply() {} });
    r.on<{ vehicle: PieceId; hex: HexId; dr: [number, number]; why: string; held?: boolean }>({
      id: 'asl.buildingEntry.dr',
      event: 'sk3.vehicle.bog',
      handler(ctx, ev) {
        const { vehicle: vid, hex, dr, why, held } = ev.payload;
        if (held || why !== 'enter' || !isBuildingLoc(ctx, hex)) return;
        // A Factory has no cellars, and a move inside it is no entry of the building (B23.742).
        const fx = factoryEntryEffects(ctx, vid, hex);
        if (!fx.rubble) return;
        ctx.emit(BUILDING_ENTRY_EXT, { pending: { vehicle: vid, hex, colored: dr[1], ...(fx.cellar ? {} : { noCellar: true }) } });
      },
    });
    r.procedure<MoveEnteredFn>(MOVE_ENTERED, (next) => (ctx, ms) => {
      next?.(ctx, ms);
      const pending = ctx.state.ext[BUILDING_ENTRY_EXT] as Pending | undefined;
      if (!pending) return;
      ctx.emit(BUILDING_ENTRY_EXT, { pending: null });
      buildingEntryEffect(ctx, pending.vehicle, pending.hex, pending.colored, pending.colored === 6 && !pending.noCellar);
    });
  },
};
