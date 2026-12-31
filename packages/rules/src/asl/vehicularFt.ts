import type { Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { defOf, hexOf, statics, swHeldBy } from '../common/pieces';
import { hexOfLoc } from '../common/location';
import type { SwDef, VehicleDef } from '../common/statics';
import { pieceOf, setTags } from '../sk1/status';
import { T3, inMotion, tcaOf, vcaOf, vehicle } from '../sk3/status';
import { FP, type ResolveFireFn } from '../sk1/fire';
import { moveState } from '../sk1/movement';
import { pieceArcChange } from '../sk2/arc';
import { T2 } from '../sk2/status';
import { firerNonStoppedVehicle } from '../sk3/vehicleFire';
import { hullDrm, turretDrm } from '../sk3/vehicleMg';
import { closeTerrain, turnRiskingBog } from '../sk3/vehicleMove';
import { saPieceOf } from './secondaryArmament';

/*
 * The vehicular Flamethrower (ASLRB D1.8, D3.6, D3.31, D2.42, A22, C7.344), full ASL only (no Starter Kit vehicle has one):
 * - D1.8 "If a vehicle has an Inherent FT, its mounting configuration (B = Bow NT; T = Turret; S = Side-hull [see the pertinent
 *   Vehicle Note]), FP, and X# are printed in red; if the FP is underscored, its Normal Range is two hexes (see A22.1)". The FT
 *   is a `fixed` weapon piece its vehicle holds (`${vehicle}.ft`), firing on the IFT as the vehicle's MGs do: a bow FT through
 *   the VCA (turning the hull pays NT Case A), a turret FT through the TCA (`vehicleMgOf` bears it as the BMG or the CMG).
 * - D3.6 "Vehicular-mounted FT ... may have more FP, range, and different X# as depicted on the counter, but otherwise work
 *   the same [EXC: Motion Fire; 2.42]. Case A To Hit DRM apply as IFT DRM unless using Bounding First Fire (C5.13)."
 * - A22.1 "Long Range Fire for a FT (even vehicular FT) is always limited to one hex beyond its Normal Range"; A22.32 "A
 *   vehicular FT with a Normal Range of two hexes can attack either an adjacent hex or one two hexes away with full FP, or
 *   one three hexes away with halved (Long Range) FP"; A22.31 "A FT may not combine FP with any other unit/weapon".
 * - D3.31 "Any non-ordnance weapon [EXC: FT ...] using Bounding (or Bounding First) Fire has its FP halved": not the FT. D2.42
 *   "All other types of FP from such a [Motion/Non-Stopped] vehicle (including FT/canister) ... are halved as Motion Fire".
 * - A22.4 "The PRC of a vehicle equipped with a FT are not penalized by the presence of that vehicular FT" (`sk1.drm.vs-ft`).
 * - D3.7: its X# disables it for good (`sk1/fire.ts` `applyBreakdown`); an MA FT disabled with every SA Recalls the vehicle
 *   unless it has Passenger/Towing capability.
 * - C7.344 vs an AFV: "+2 DRM if the Firer is in-Motion/Non-Stopped" on the FT TK DR; its TK# is not halved for Motion Fire
 *   (Q&A [K33] to C7.344, D2.42 & D3.6).
 * - A FT predesignating an AFV turns its arc as it fires (the hull for a bow FT, carrying the turret round; the turret for a
 *   turret FT), and "To Hit Cases A, K, and R apply as DRM to the FT TK DR" (C7.344): the turn's Case A is kept on the FT
 *   (`ftCaseA`) for that one attack. A bow FT's hull turn in woods or a building takes a Bog Check per hexspine (D8.2, as a
 *   MG's hull turn does, SK4 7.6): bogging stops the hull short, and the attack is not made.
 * Not built: a side-hull (S) FT (each Vehicle Note says where it fires; none in the counter set).
 */

export const FT_TYPE = 'FT';
/** The Case A DRM of the turn a vehicular FT made for the To Kill attack being resolved (C7.344); cleared at once. */
export const FT_CASE_A = 'ftCaseA';
/** The def id of a vehicle def's FT weapon piece. */
export const vehicleFtDefId = (vehicleDefId: string): string => `${vehicleDefId}.ft`;

/** The FT weapon def of a vehicle def (none without an Inherent FT). The content package registers it as a counter. */
export function vehicleFtDefs(d: Pick<VehicleDef, 'id' | 'nationality' | 'ft'>): SwDef[] {
  const f = d.ft;
  if (!f) return [];
  return [{ id: vehicleFtDefId(d.id), nationality: d.nationality, kind: 'sw', type: FT_TYPE, fp: f.fp, range: f.range, pp: 0, fixed: true, x: f.x, vehicleFt: { mount: f.mount, ...(f.ma ? { ma: true as const } : {}) } }];
}

const ftDefOf = (env: QueryEnv, w: Piece): SwDef | null => {
  const d = defOf(env, w) as SwDef;
  return d.kind === 'sw' && d.vehicleFt ? d : null;
};
/** Whether `w` is a vehicle's own FT. */
export const isVehicleFtPiece = (env: QueryEnv, w: Piece): boolean => !!ftDefOf(env, w);
/** A vehicle's FT piece, if it has one. */
export const vehicleFtOf = (env: QueryEnv, vehicleId: PieceId): Piece | undefined => swHeldBy(env.state, vehicleId).find((w) => !!ftDefOf(env, w));

const isVehicleFtId = (env: QueryEnv, id: PieceId) => !!env.state.pieces[id] && isVehicleFtPiece(env, env.state.pieces[id]!);
const passengerOrTow = (d: VehicleDef) => (d.pp ?? 0) > 0 || d.tow !== undefined;

/** Why a fire declaration with a vehicular FT may not be made, beyond the vehicle MG rules (A22.1, A22.31), or null. */
export function vehicularFtIllegal(env: QueryEnv, decl: { units: PieceId[]; sw: PieceId[]; target: string }): string | null {
  const ft = decl.sw.find((id) => isVehicleFtId(env, id));
  if (!ft) return null;
  if (decl.units.length > 0 || decl.sw.length > 1) return 'A FT never combines its FP with any other unit or weapon (ASLRB A22.31)';
  const w = pieceOf(env, ft);
  const d = ftDefOf(env, w)!;
  if (d.vehicleFt!.mount === 'S') return 'A side-hull FT fires where its Vehicle Note says (ASLRB D1.8): not built';
  const v = w.loc.kind === 'held' ? env.state.pieces[w.loc.by] : undefined;
  const at = v && hexOf(env.state, v);
  const map = statics(env).map;
  if (at && map.hex(hexOfLoc(decl.target)) && map.distance(at, hexOfLoc(decl.target)) > d.range + 1)
    return `A FT's Long Range reaches only one hex beyond its Normal Range of ${d.range} (ASLRB A22.1)`;
  return null;
}

export const aslVehicularFtModule: RuleModule = {
  id: 'asl.vehicularFt',
  ref: 'ASLRB D1.8, D3.6, D3.31, D2.42',
  summary: 'A vehicle’s Inherent FT fires on the IFT through the VCA (bow) or TCA (turret), alone, never halved for Bounding Fire.',
  requires: ['sk1.status'],
  install(r) {
    // The FT comes with its vehicle, as its MGs do.
    r.on<{ piece: Piece }>({
      id: 'asl.vft.create',
      event: 'piece.created',
      handler(ctx, ev) {
        const v = ev.payload.piece;
        const d = vehicle(ctx, v);
        if (!d?.ft || vehicleFtOf(ctx, v.id)) return;
        for (const f of vehicleFtDefs(d)) {
          if (!statics(ctx).counters[f.id]) continue;
          ctx.emit('piece.created', { piece: { id: `${v.id}.ft`, defId: f.id, side: v.side, loc: { kind: 'held', by: v.id }, tags: {} } });
        }
      },
    });
    // D3.7: an MA FT disabled for good, with every SA, Recalls its vehicle.
    r.on<{ id: PieceId; tags: Record<string, unknown> }>({
      id: 'asl.vft.recall',
      event: 'piece.tagged',
      handler(ctx, ev) {
        if (ev.payload.tags[T3.mgDisabled] !== true) return;
        const w = ctx.state.pieces[ev.payload.id];
        if (!w || w.loc.kind !== 'held' || !ftDefOf(ctx, w)?.vehicleFt?.ma) return;
        const v = pieceOf(ctx, w.loc.by);
        const d = vehicle(ctx, v);
        const sa = saPieceOf(ctx, v.id);
        if (d && !passengerOrTow(d) && (!sa || sa.tags[T3.mgDisabled] === true) && v.tags[T3.recall] !== true) setTags(ctx, v.id, { [T3.recall]: true });
      },
    });
    r.contribute({
      id: 'asl.vft.illegal',
      query: 'fire.illegal',
      ref: 'ASLRB A22.1, A22.31, D1.8',
      apply: (v, { decl }, env) => v ?? vehicularFtIllegal(env, decl),
    });
    // D3.31: never halved for Bounding (First) Fire...
    r.suppress<'fire.partFp'>({
      id: 'asl.vft.noBoundingHalving',
      query: 'fire.partFp',
      target: 'sk3.fp.bounding-mg',
      ref: 'ASLRB D3.31',
      label: 'a FT is not halved for Bounding Fire',
      when: ({ part }, env) => isVehicleFtId(env, part.piece),
    });
    // ...but halved as Motion Fire while its vehicle is in Motion or Non-Stopped (D2.42), also as it moves.
    r.contribute({
      id: 'asl.vft.motionBounding',
      query: 'fire.partFp',
      ref: 'ASLRB D2.42',
      label: '½ FT fired from a vehicle in Motion/Non-Stopped',
      when: ({ attack, part }, env) => attack.mode === 'bounding' && isVehicleFtId(env, part.piece) && firerNonStoppedVehicle(env, attack),
      apply: (v) => v / 2,
    });
    // A FT predesignating an AFV: the vehicle MG rules turn the arc only for IFT attacks, so the turn is made here.
    r.procedure<ResolveFireFn>(FP.resolve, (next) => (ctx, decl, mode, opts) => {
      const w = decl.vsVehicle && decl.sw.length === 1 ? ctx.state.pieces[decl.sw[0]!] : undefined;
      if (!w || !isVehicleFtPiece(ctx, w) || w.loc.kind !== 'held' || (decl.vca === undefined && decl.tca === undefined)) return next!(ctx, decl, mode, opts);
      const v = pieceOf(ctx, w.loc.by);
      const d = vehicle(ctx, v)!;
      let caseA = 0;
      if (decl.vca !== undefined) {
        const from = vcaOf(v);
        const spines = pieceArcChange(ctx, v.id, from, decl.vca);
        const hex = hexOf(ctx.state, v);
        const reached = closeTerrain(ctx, hex) ? turnRiskingBog(ctx, v, hex!, decl.vca) : { vca: decl.vca, bogged: false };
        const delta = (reached.vca - from + 6) % 6;
        ctx.emit('sk3.vehicle.hullTurnToFire', { vehicle: v.id, from, to: reached.vca, spines, bogged: reached.bogged });
        setTags(ctx, v.id, { [T3.vca]: reached.vca, [T2.ca]: d.turret === 'NT' ? reached.vca : (tcaOf(ctx, v) + delta) % 6 });
        if (reached.vca !== decl.vca) return { column: null, dr: [0, 0], cowered: false, results: {}, rofKept: [], malfunctioned: [], residualFp: 0 };
        caseA = hullDrm(ctx, v, spines);
      } else if (decl.tca !== undefined) {
        const from = tcaOf(ctx, v);
        const spines = pieceArcChange(ctx, v.id, from, decl.tca);
        ctx.emit('sk2.gun.ca', { gun: v.id, from, to: decl.tca, spines, reason: 'fire' });
        caseA = turretDrm(ctx, v, spines);
      }
      const { tca: _t, vca: _v, ...rest } = decl;
      if (caseA > 0) setTags(ctx, w.id, { [FT_CASE_A]: caseA });
      const out = next!(ctx, rest, mode, opts);
      if (ctx.state.pieces[w.id]?.tags[FT_CASE_A] !== undefined) setTags(ctx, w.id, { [FT_CASE_A]: null });
      return out;
    });
    r.contribute({
      id: 'asl.vft.tkCaseA',
      query: 'ft.vsAfv.drm',
      ref: 'ASLRB C7.344',
      label: ({ ft }, env) => `+${Number(env.state.pieces[ft]?.tags[FT_CASE_A] ?? 0)} Case A: the FT turned to fire`,
      when: ({ ft }, env) => typeof env.state.pieces[ft]?.tags[FT_CASE_A] === 'number',
      apply: (v, { ft }, env) => v + Number(env.state.pieces[ft]!.tags[FT_CASE_A]),
    });
    // C7.344: +2 to the FT TK DR from a firer in Motion/Non-Stopped.
    r.contribute({
      id: 'asl.vft.tkMotion',
      query: 'ft.vsAfv.drm',
      ref: 'ASLRB C7.344',
      label: '+2 FT fired from a vehicle in Motion/Non-Stopped',
      when: ({ ft }, env) => {
        const w = env.state.pieces[ft];
        if (!w || !isVehicleFtPiece(env, w) || w.loc.kind !== 'held') return false;
        const v = env.state.pieces[w.loc.by];
        if (!v) return false;
        // Non-Stopped: in Motion, or moving in its own MPh without having stopped (ASLRB D2.4: a vehicle is under a Motion
        // counter only before or after its MPh).
        const ms = moveState(env);
        return inMotion(v) || (!!ms?.vehicle && ms.units[0] === v.id && !ms.vehicle.stopped);
      },
      apply: (v) => v + 2,
    });
  },
};
