import type { Ctx, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { defOf, statics } from '../common/pieces';
import { hexOfLoc, locOf, type LocId } from '../common/location';
import type { GunDef, IftResult } from '../common/statics';
import { iftColumn } from '../sk1/fire';
import { fireMarker, mmc, pieceOf, setTags, smc } from '../sk1/status';
import { smoke58Counters, smoke58Markers } from '../sk1/terrain';
import { heightOf } from '../sk2/elevation';
import { OP, sideFiredNonSmoke, type HitInfo, type OrdnanceFireFn, type ResolveHitFn, type ShotCtx } from '../sk2/ordnance';
import { ordnanceOf } from '../sk2/status';
import { aspectHit } from '../sk3/toKill';
import { isCe, vehicle } from '../sk3/status';
import { applyVehicleEffect, ceDrmOf, crewTakesResult } from '../sk3/vehicleStatus';
import { prcCollateral } from './prc';
import { placeFlame } from './fire';
import { isHeroLike } from './heatOfBattle';
import { MOL_TK } from './molotovAfv';
import { isUnarmored, vehicleLineHit } from './trucks';
import { RCL_PAIR } from './rcl';

/*
 * The Russian Molotov Projector (ASLRB C13.5-C13.59), a crewed 2PP LATW SW on its own To Hit Table (counter ru.MOLP: 4-4, B11,
 * X12, TH 10/9/8/6/4 at 0-4 hexes):
 *
 * - C13.51: "Only a Russian crew, or two Russian SMC (as per 12.21: 'if they direct no other fire during that Player Turn'), may use a MOL-Projector with neither Captured nor
 *   non-qualified use (A21.13) penalties. A Russian non-heroic leader may use one with non-qualified-use penalties. A Russian hero
 *   may use one as per A15.23" (+1, `asl/heroes.ts`); a squad or HS, non-qualified (A21.13); anyone else's use is Captured use.
 *   It is crew-served for A21.13 (`asl/smcGuns.ts`), save that a lone Russian leader may fire it. No Backblast, so no 13.8: it
 *   fires from a building, pillbox or rooftop (`asl/latw.ts`). "In the PFPh and DFPh it must fire before the first weapon firing
 *   other than SMOKE in that phase ... this restriction does not apply to firing in the enemy MPh." "Leadership DRM do not apply";
 *   no fire at a target whose elevation differs from the firer's by more than the range; no Bore Sighting (a SW: `asl/boreSight`),
 *   Target Acquisition, Intensive Fire (a LATW: none) or Deliberate Immobilization.
 * - C13.52: CH on an Original 2 (a LATW's). C13.53: an ordnance attack, never with a Small Arms attack.
 * - C13.54: an AFV hit is affected as if hit by a MOL (A22.612): Basic TK 6, modified only by +1 Open-Topped, +1 rear Target
 *   Facing and doubled for a CH; a DR below the Final TK leaves a burning wreck, equal to it eliminates (C7.5, C7.6); and "a
 *   4-FP Specific Collateral Attack vs an AFV's Vulnerable PRC" (a CE crew; the To Kill DR, the CE DRM).
 * - C13.56: Infantry or a non-vehicular Gun: a 4 FP attack, a CH 8 FP with reversed TEM (the LATW's FP column, doubled).
 * - C13.57: a hit kindles a Flame in Burnable Terrain per A22.6111 on a colored dr 1 of the TH DR. C13.58: a hit places a white
 *   Dispersed Smoke counter in the target Location. C13.59: malfunctions on an Original 11; an Original 12 eliminates it and
 *   places a Flame in its own Location if Burnable.
 *
 * - C13.55: an unarmored vehicle hit "is attacked on the ★ Vehicle Line of the IFT using a Kill number of 9. A CH doubles this
 *   Kill number to 18": one IFT DR, undrawn by any DRM as the AFV's MOL To Kill DR (A7.308's results; its Vulnerable PRC take
 *   the 4 FP Specific Collateral Attack with the same DR if it is not eliminated, D.8A).
 * Not here: a Partially Armored Vehicle's unarmored Aspect (C13.55; none in the counter set), PRC fire (D6).
 */

export const isMolp = (d: GunDef | null | undefined): d is GunDef => d?.type === 'MOLP';
const molpOf = (env: QueryEnv, weapon: PieceId): GunDef | null => {
  const w = env.state.pieces[weapon];
  const d = w ? ordnanceOf(env, w) : null;
  return isMolp(d) ? d : null;
};

export const MOLP_NO_LEADERSHIP = 'Leadership DRM do not apply to a MOL-Projector\'s To Hit DR (ASLRB C13.51)';
export const MOLP_FIRST = 'In the PFPh and DFPh a MOL-Projector fires before any weapon other than SMOKE fires (ASLRB C13.51)';
export const MOLP_PRC = 'A MOL-Projector may not be fired by Passengers or Riders, though they may carry it (ASLRB C13.51)';
export const MOLP_ELEVATION = 'A MOL-Projector may not fire at a target whose elevation differs from the firer\'s by more than the range (ASLRB C13.51)';
export const MOLP_TK_EVENT = 'asl.molp.toKill';

/** Whether the SMC possessing MOL-P `weapon` and `helper` fire it without penalty: two Russian SMC (ASLRB C13.51, "as per 12.21"). */
function molpPairFree(env: QueryEnv, weapon: PieceId, holder: PieceId, helper: PieceId | undefined): boolean {
  const a = env.state.pieces[holder];
  const b = helper !== undefined ? env.state.pieces[helper] : undefined;
  return !!a && !!b && !!smc(env, a) && !!smc(env, b) && [a, b].every((p) => defOf(env, p).nationality === 'ru' && (p.tags[RCL_PAIR] === weapon || !fireMarker(p) || fireMarker(p) === 'opp'));
}

/** Whether a lone Russian SMC possessing MOL-P `weapon` may fire it alone: a leader (non-qualified) or a hero (ASLRB C13.51). */
export function molpLoneSmc(env: QueryEnv, weapon: PieceId): boolean {
  const w = env.state.pieces[weapon];
  if (!w || w.loc.kind !== 'held' || !molpOf(env, weapon)) return false;
  const h = env.state.pieces[w.loc.by];
  return !!h && !!smc(env, h) && defOf(env, h).nationality === 'ru';
}

/** Why a MOL-P shot is refused (ASLRB C13.51), or null. */
export function molpShotIllegal(env: QueryEnv, sc: Pick<ShotCtx, 'weapon' | 'mode' | 'range'> & { loc: LocId; target: LocId }): string | null {
  const w = env.state.pieces[sc.weapon];
  if (!w) return null;
  // C13.51 "nor may it be fired by PRC (though it may be carried as a Passenger/Rider)".
  const holder = w.loc.kind === 'held' ? env.state.pieces[w.loc.by] : undefined;
  if (w.loc.kind === 'aboard' || holder?.loc.kind === 'aboard') return MOLP_PRC;
  if (Math.abs(heightOf(env, sc.loc) - heightOf(env, sc.target)) > sc.range) return MOLP_ELEVATION;
  const phase = env.state.phase;
  if ((phase === 'PFPh' || phase === 'DFPh') && w.tags['fire'] === undefined && sideFiredNonSmoke(env, w)) return MOLP_FIRST;
  return null;
}

/** The MOL-P To Kill against AFV `v` (ASLRB C13.54): 6, +1 Open-Topped, +1 rear Target Facing, doubled for a CH. */
export function molpTk(env: QueryEnv, v: PieceId, facing: 'front' | 'side' | 'rear', ch: boolean): { tk: number; explain: { id: string; label: string }[] } {
  const d = vehicle(env, pieceOf(env, v))!;
  const explain = [{ id: 'asl.molp.tk', label: `MOL-Projector To Kill ${MOL_TK} (ASLRB C13.54)` }];
  let tk = MOL_TK;
  if (d.openTopped) (tk += 1), explain.push({ id: 'asl.molp.ot', label: '+1 Open-Topped (ASLRB C13.54)' });
  if (facing === 'rear') (tk += 1), explain.push({ id: 'asl.molp.rear', label: '+1 rear Target Facing (ASLRB C13.54)' });
  if (ch) (tk *= 2), explain.push({ id: 'asl.molp.ch', label: 'x2 Critical Hit (ASLRB C13.54)' });
  return { tk, explain };
}

/** A white Dispersed Smoke counter in the hit's Location (ASLRB C13.58). */
function placeDispersedSmoke(ctx: Ctx, loc: LocId, side: string) {
  const hex = hexOfLoc(loc);
  const m = ctx.state.hexMarkers[hex];
  for (const e of smoke58Markers(hex, m, [...smoke58Counters(m), { kind: 'smoke', dispersed: true, side }])) ctx.emit('hex.marker', e);
}

function resolveVsAfv(ctx: Ctx, sc: ShotCtx, ch: boolean, dice: [number, number], results: Record<PieceId, IftResult>, hit?: HitInfo) {
  const v = sc.targetVehicle!;
  const d = vehicle(ctx, pieceOf(ctx, v));
  if (!d) return;
  const { location, facing } = aspectHit(ctx, v, sc.hex, dice, ch, sc.loc ?? sc.hex);
  const { tk, explain } = molpTk(ctx, v, facing, ch);
  const roll = ctx.roll(`To Kill ${v} (MOL-Projector, TK ${tk})`);
  const dr = roll.total;
  const result = dr <= tk ? 'kill' : 'none';
  ctx.emit('sk3.toKill', { weapon: sc.weapon, target: v, ammo: 'MOL', ch, location, facing, af: 0, tk: MOL_TK, modifiedTk: tk, finalTk: tk, dr: roll.dice as [number, number], result, explain });
  if (result === 'kill') {
    applyVehicleEffect(ctx, v, 'wreck', `MOL-Projector (TK ${tk}, DR ${dr}${dr === tk ? ': eliminated, ASLRB C7.5' : ': a burning wreck, ASLRB C7.6'})`, {
      // U.S. Vehicle Note 51 SURVIVAL: an ordnance attack, repeated against the AFV aboard the LVT4 it destroyed on its Original
      // To Hit DR, +2 (`asl/lvt4Cargo.ts`).
      ...(hit ? { ordnanceHit: { sc, hit } } : {}),
    });
    return;
  }
  // The 4 FP Specific Collateral Attack on the Vulnerable PRC (a CE crew), the To Kill DR with the CE DRM (C13.54, D.8A).
  const column = iftColumn(ctx, sc.def.latw!.fp);
  if (column === null) return;
  // Its Passengers and Riders too (`asl/prc.ts`).
  prcCollateral(ctx, { vehicle: v, column, originalDr: dr, kind: 'specific', reason: 'Specific Collateral Attack (MOL-Projector, ASLRB C13.54, D.8A)', out: results });
  if (!isCe(pieceOf(ctx, v))) return;
  // The CE DRM of the Target Facing the hit came through (D5.31).
  const ceDrm = ceDrmOf(ctx, v, { facing, location, from: sc.hex });
  const res: IftResult = statics(ctx).tables.ift(column, dr + ceDrm);
  ctx.emit('sk3.collateral', { weapon: sc.weapon, target: v, column, dr: roll.dice as [number, number], drm: ceDrm, result: res });
  results[v] = res;
  crewTakesResult(ctx, v, res, 'Collateral Attack (MOL-Projector, ASLRB C13.54)');
}

/** C13.55: an unarmored vehicle hit, on the ★ Vehicle line with Kill 9 (18 on a CH). */
function resolveVsUnarmored(ctx: Ctx, sc: ShotCtx, ch: boolean, results: Record<PieceId, IftResult>) {
  const v = sc.targetVehicle!;
  const column = iftColumn(ctx, sc.def.latw?.fp ?? 4);
  if (column === null) return;
  const dr = ctx.roll(`★ Vehicle line ${v} (MOL-Projector, Kill ${ch ? MOLP_UNARMORED_KILL * 2 : MOLP_UNARMORED_KILL})`).total;
  vehicleLineHit(ctx, sc.weapon, v, column, MOLP_UNARMORED_KILL * (ch ? 2 : 1), dr, results);
}

/** C13.55: the Kill number of a MOL-Projector hit on an unarmored vehicle. */
export const MOLP_UNARMORED_KILL = 9;

export const aslMolotovProjectorModule: RuleModule = {
  id: 'asl.molotovProjector',
  ref: 'ASLRB C13.5-C13.59',
  summary: 'The Russian Molotov Projector: crew-served, no leadership, fires first in the PFPh/DFPh, MOL To Kill vs AFV, 4 FP vs Infantry, Dispersed Smoke and Flame on a hit.',
  requires: ['asl.labor', 'asl.fire'],
  install(r) {
    // C13.51: a Russian crew or two Russian SMC without penalty; a lone leader, a squad or a HS non-qualified; a hero as A15.23.
    r.contribute({
      id: 'asl.molp.nonQualified',
      query: 'ordnance.nonQualified',
      ref: 'ASLRB C13.51, A21.13',
      apply(v, { weapon, firer, helper }, env) {
        if (!molpOf(env, weapon)) return v;
        const h = env.state.pieces[firer];
        if (!h) return v;
        if (smc(env, h)) {
          if (helper !== undefined) return !molpPairFree(env, weapon, firer, helper);
          return !isHeroLike(env, h);
        }
        const m = mmc(env, h);
        return !(m?.kind === 'crew' && defOf(env, h).nationality === 'ru');
      },
    });
    // It "does not fire HEAT" (C13.51): any Infantry target, not only one in a building (C8.31); a lone Russian SMC may fire it.
    r.contribute({ id: 'asl.molp.anyInfantry', query: 'ordnance.heatTarget', ref: 'ASLRB C13.51, C13.56', apply: (v, { weapon }, env) => v || (weapon !== undefined && !!molpOf(env, weapon)) });
    r.contribute({ id: 'asl.molp.loneSmc', query: 'ordnance.loneSmcLatw', ref: 'ASLRB C13.51', apply: (v, { weapon }, env) => v || molpLoneSmc(env, weapon) });
    r.contribute({ id: 'asl.molp.noLeadership', query: 'ordnance.directorIllegal', ref: 'ASLRB C13.51', apply: (v, { weapon }, env) => v ?? (molpOf(env, weapon) ? MOLP_NO_LEADERSHIP : null) });
    r.contribute({ id: 'asl.molp.noAcquisition', query: 'ordnance.acquires', ref: 'ASLRB C13.51', apply: (v, sc) => v && !isMolp(sc.def) });
    r.suppress<'ordnance.thDrm'>({ id: 'asl.molp.noAcqDrm', query: 'ordnance.thDrm', target: 'sk2.th.acquired', ref: 'ASLRB C13.51', when: (sc) => isMolp(sc.def) });
    r.contribute({
      id: 'asl.molp.shot',
      query: 'ordnance.illegal',
      ref: 'ASLRB C13.51',
      apply(v, { shot, mode }, env) {
        if (v || !molpOf(env, shot.weapon)) return v;
        const w = env.state.pieces[shot.weapon]!;
        const loc = locOf(env.state, w);
        if (!loc) return null;
        const range = statics(env).map.distance(hexOfLoc(loc), hexOfLoc(shot.target));
        return molpShotIllegal(env, { weapon: shot.weapon, mode, range, loc, target: shot.target });
      },
    });
    // C13.53-C13.58: what a hit does.
    r.procedure<ResolveHitFn>(OP.resolveHit, (next) => (ctx, sc, hit, targets, results) => {
      if (!isMolp(sc.def)) return next!(ctx, sc, hit, targets, results);
      if (!hit.hit) return [];
      let columns: number[] = [];
      if (sc.shot.targetType === 'VTT' && sc.targetVehicle && isUnarmored(ctx, sc.targetVehicle)) resolveVsUnarmored(ctx, sc, hit.ch, results);
      else if (sc.shot.targetType === 'VTT' && sc.targetVehicle) resolveVsAfv(ctx, sc, hit.ch, hit.dice, results, hit);
      else columns = next!(ctx, sc, hit, targets, results);
      // C13.57: a Flame on a colored dr 1 (A22.6111) in Burnable Terrain; C13.58: white Dispersed Smoke.
      if (hit.dice[1] === 1) placeFlame(ctx, sc.shot.target, { kindledBy: sc.side, source: 'mol', from: sc.loc ?? sc.hex });
      placeDispersedSmoke(ctx, sc.shot.target, sc.side);
      return columns;
    });
    // C13.59: an Original 12 eliminates it (X12, `shotBreakdown`) and places a Flame in its Location if Burnable.
    r.procedure<OrdnanceFireFn>(OP.fire, (next) => (ctx, shot, mode, opts) => {
      const d = molpOf(ctx, shot.weapon);
      const w = ctx.state.pieces[shot.weapon];
      const from = w ? locOf(ctx.state, w) : null;
      const side = w?.side ?? null;
      const holder = w?.loc.kind === 'held' ? w.loc.by : undefined;
      const free = !!d && holder !== undefined && molpPairFree(ctx, shot.weapon, holder, shot.helper);
      const out = next!(ctx, shot, mode, opts);
      // C13.51 "as per 12.21": the two SMC that fired it without penalty direct no other fire this Player Turn (`RCL_PAIR`).
      if (free && !out.noAmmo) for (const id of [holder!, shot.helper!]) if (ctx.state.pieces[id] && ctx.state.pieces[id]!.tags[RCL_PAIR] !== shot.weapon) setTags(ctx, id, { [RCL_PAIR]: shot.weapon });
      if (d && from && !out.noAmmo && out.dr[0] + out.dr[1] === 12) placeFlame(ctx, from, { kindledBy: side, source: 'mol' });
      return out;
    });
  },
};
