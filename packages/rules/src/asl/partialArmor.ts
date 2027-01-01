import type { Ctx, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import type { IftResult } from '../common/statics';
import { defOf, hexOf, statics, swHeldBy } from '../common/pieces';
import { iftColumn, weaponFp, type FireAttackCtx } from '../sk1/fire';
import { pieceOf } from '../sk1/status';
import { facingOf } from '../sk3/facing';
import { T3, aamgManned, crewCanAct, tcaOf, vcaOf, vehicle } from '../sk3/status';
import { vehicleMgOf } from '../sk3/vehicleMg';
import { unarmoredOrdnanceHit, vehicleLineHit, vehicleLineKill } from './trucks';
import { OP, type ResolveHitFn } from '../sk2/ordnance';
import { aspectHit } from '../sk3/toKill';
import { VS_UNARMORED_ASPECT, type VsUnarmoredAspectFn } from '../sk3/infantryVsAfv';
import type { Facing } from '../sk3/facing';

/*
 * Partially Armored AFV (ASLRB D1.22, A7.308, D5.311), full ASL only (no Starter Kit vehicle is one):
 * - D1.22 "An AFV that has armor protection along only its front and side Target Facings is recognizable by the presence of a
 *   ★ symbol along the right-hand margin beneath its Side/Rear AF. If a 'T' appears beside the ★, only the turret/upper-
 *   superstructure Aspect (C3.9) of the rear Target Facing is unarmored (EX: German Marder III(t)H)." The Index: "This unit
 *   is treated as an armored target unless specifically attacked through a non-armored Target Facing".
 * - A7.308: non-ordnance Direct Fire through that Facing takes the AFV on the ★ Vehicle line as an unarmored vehicle, its
 *   crew Vulnerable to the General Collateral Attack (D5.311, D.8B) even if Buttoned Up (`asl/trucks.ts` takes it from
 *   `vehicle.unarmoredAspect`). A ★T AFV's open aspect is its turret/upper-superstructure rear, so the Facing is read from the
 *   TCA (C3.9: "use the TCA for a Turret Hit"); Small Arms from that rear qualify (Q&A to A7.308 & D1.22).
 * - The firers judged are every part of the attack: all of them must lie in the unarmored Facing (a firer on a hexspine
 *   bounding the rear takes the armored side, the facing least favourable to the attacker, D3.2).
 * - FT/MOL/DC: their To Kill DR (a DC's Position DR) places the hit (C3.9); on an unarmored Aspect the AFV is attacked per
 *   A7.308 instead (`vsUnarmoredAspect`, Q&A [K33] to A22.34, A22.612, A23.5, C3.9 & D1.22). "FT/MOL/DC attacks made from within
 *   the same hex attack the Rear Target Facing" (D3.2), so from the AFV's own hex a ★ AFV is always open to them, a ★T one on a
 *   turret hit. Small Arms on the IFT from the same hex have no Target Facing (D3.2 reads it off a To Hit DR, which they have
 *   not): they take it as armored.
 * - C7.31: "An AFV hit in an unarmored Target Facing/Aspect by ordnance is treated as an unarmored vehicle, including use of
 *   the appropriate Unarmored Vehicle TK# [EXC: an Area Target Type hit; 3.332]": a Vehicle Target Type hit whose aspect and
 *   Target Facing (`aspectHit`) are unarmored goes to `unarmoredOrdnanceHit`. OBA and the Area Target Type find no such
 *   Aspect: "An AFV's vulnerability is not increased by its being Partially Armored" (C1.55).
 * - D2.6: a vehicle entering its hex through the open Facing may stop there when its MGs would destroy it (`killsOnIftFive`).
 */

/** Whether a shot from `firerHex` strikes the Partially Armored AFV `v` through its unarmored Target Facing (D1.22). */
export function throughUnarmoredFacing(env: QueryEnv, v: Piece, firerHex: string): boolean {
  const d = vehicle(env, v);
  const pa = d?.partiallyArmored;
  if (!pa) return false;
  const at = hexOf(env.state, v);
  if (!at || at === firerHex) return false;
  const map = statics(env).map;
  const a = map.hex(at);
  const f = map.hex(firerHex);
  if (!a || !f) return false;
  // A vehicle in Bypass has its Target Facings by its Bypass VCA/TCA (D2.32, `vehicle.hitFacing`), not by its hexspine.
  const location = pa === 'turretRear' ? 'turret' : 'hull';
  const facing = env.query('vehicle.hitFacing', { vehicle: v.id, from: firerHex, location }, facingOf(a.cube, pa === 'turretRear' ? tcaOf(env, v) : vcaOf(v), f.cube, { front: 1, side: 1, rear: 1 }));
  return facing === 'rear' || (pa === 'sideRear' && facing === 'side');
}

/**
 * Whether a hit on `v`'s `location` Aspect in its `facing` Target Facing strikes armor that is not there (D1.22): its rear
 * (a ★), only the turret/upper-superstructure rear (★T), its side or rear (the Aerosan, D17).
 */
export function unarmoredAspect(env: QueryEnv, v: Piece, location: 'hull' | 'turret', facing: Facing): boolean {
  const pa = vehicle(env, v)?.partiallyArmored;
  if (!pa) return false;
  if (pa === 'sideRear') return facing !== 'front';
  return facing === 'rear' && (pa === 'rear' || location === 'turret');
}

/**
 * A FT/MOL/DC hit on an unarmored Aspect (Q&A [K33] to A22.34, A22.612, A23.5, C3.9 & D1.22: "If hit in an unarmored Aspect,
 * the AFV is attacked in accordance with A7.308"): the ★ Vehicle line with the weapon's FP and the same DR, a survivor's crew
 * Vulnerable to the Specific Collateral Attack through the unarmored Facing (D5.311). True when it was such a hit.
 */
export function vsUnarmoredAspect(ctx: Ctx, hit: { weapon: PieceId; vehicle: PieceId; location: 'hull' | 'turret'; facing: Facing; fp: number; dr: number }, results: Record<PieceId, IftResult>): boolean {
  const v = ctx.state.pieces[hit.vehicle];
  if (!v || !unarmoredAspect(ctx, v, hit.location, hit.facing)) return false;
  const column = iftColumn(ctx, hit.fp);
  if (column === null) return false;
  vehicleLineHit(ctx, hit.weapon, hit.vehicle, column, vehicleLineKill(column), hit.dr, results);
  return true;
}

/** Whether an IFT attack is non-ordnance Direct Fire whose every part strikes `v` through its unarmored Facing (A7.308). */
export function attackThroughUnarmoredFacing(env: QueryEnv, attack: FireAttackCtx, v: Piece): boolean {
  if (attack.ordnance || attack.parts.length === 0) return false;
  return attack.parts.every((p) => throughUnarmoredFacing(env, v, p.hex));
}

/**
 * Whether the moving vehicle `mover`, as it enters the Partially Armored AFV `target`'s hex from `from`, could destroy it with an
 * Original IFT DR of 5 (ASLRB D2.6 "an Original TK or IFT DR of 5"): Small Arms through its unarmored Target Facing take it on
 * the ★ Vehicle line (A7.308). The attack is the mover's own MGs at that moment and position: Bounding First Fire by a Non-Stopped
 * vehicle (a quarter of their FP, SK4 3.3.2.2), tripled as Point Blank Fire in the same Location (A7.21); an AAMG only while
 * manned (CE, D1.83; BU for a remote-controlled one, German Vehicle Note O). It destroys the AFV if 5 is below the ★ Vehicle
 * line Kill Number of that IFT column; its DRM are not counted, as the To Kill test counts no To Hit ("regardless of its To
 * Hit possibility").
 */
export function killsOnIftFive(env: QueryEnv, mover: Piece, target: Piece, from: string | null): boolean {
  if (!from || !throughUnarmoredFacing(env, target, from) || !crewCanAct(mover)) return false;
  let fp = 0;
  for (const w of swHeldBy(env.state, mover.id)) {
    const m = vehicleMgOf(env, w.id);
    if (!m || (defOf(env, w) as { vehicleFt?: unknown }).vehicleFt || w.tags['malf'] || w.tags[T3.mgDisabled]) continue;
    if (m.kind === 'aamg' && !aamgManned(env, mover)) continue;
    fp += weaponFp(env, w.id);
  }
  const column = fp > 0 ? iftColumn(env, (fp / 4) * 3) : null;
  return column !== null && 5 < vehicleLineKill(column);
}

export const aslPartialArmorModule: RuleModule = {
  id: 'asl.partialArmor',
  ref: 'ASLRB D1.22, A7.308',
  summary: 'A Partially Armored AFV fired on through its unarmored rear Target Facing is attacked as an unarmored vehicle; D2.6 counts that kill.',
  requires: ['sk1.status'],
  install(r) {
    r.contribute({
      id: 'asl.pa.unarmoredAspect',
      query: 'vehicle.unarmoredAspect',
      ref: 'ASLRB D1.22, A7.308',
      apply: (v, { attack, vehicle: id }, env) => v || (!!env.state.pieces[id] && attackThroughUnarmoredFacing(env, attack, pieceOf(env, id))),
    });
    // FT/DC To Kill DR (Position DR for the DC) placing the hit on an unarmored Aspect.
    r.procedure<VsUnarmoredAspectFn>(VS_UNARMORED_ASPECT, (next) => (ctx, hit, results) => vsUnarmoredAspect(ctx, hit, results) || (next?.(ctx, hit, results) ?? false));
    // C7.31: an ordnance hit (Vehicle Target Type: never an Area Target Type hit, C3.332) on an unarmored Aspect.
    r.procedure<ResolveHitFn>(OP.resolveHit, (next) => (ctx, sc, hit, targets, results) => {
      const vid = sc.targetVehicle;
      if (sc.shot.targetType === 'VTT' && hit.hit && vid && ctx.state.pieces[vid] && vehicle(ctx, pieceOf(ctx, vid))?.partiallyArmored) {
        const a = aspectHit(ctx, vid, sc.hex, hit.dice, hit.ch, sc.loc ?? sc.hex, hit);
        if (unarmoredAspect(ctx, pieceOf(ctx, vid), a.location, a.facing)) return unarmoredOrdnanceHit(ctx, sc, hit, results);
      }
      return next?.(ctx, sc, hit, targets, results) ?? [];
    });
    // D2.6: stopping in a Partially Armored AFV's hex entered through its unarmored Facing, with MGs that kill it on an IFT DR of 5.
    r.contribute({
      id: 'asl.pa.killsOnFive',
      query: 'vehicle.killsOnFive',
      ref: 'ASLRB D2.6, A7.308',
      apply: (v, { vehicle: id, target, from }, env) => v || (!!env.state.pieces[id] && !!env.state.pieces[target] && killsOnIftFive(env, pieceOf(env, id), pieceOf(env, target), from)),
    });
  },
};
