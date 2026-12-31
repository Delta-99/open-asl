import type { Ctx, HexId, Piece, PieceId, RuleModule } from '@asl/engine';
import { hexOf, otherSide, statics } from '../common/pieces';
import { locOf, type LocId } from '../common/location';
import type { IftResult } from '../common/statics';
import { FP, afphMarker, attackFp, buildAttack, firerLos, iftColumn, leaveResidual, weaponRange, type FireDeclaration, type FireMode, type FireOutcome, type ResolveFireFn } from '../sk1/fire';
import { FPP, type ResolveDcFn } from '../sk1/firePhases';
import { T, drmNotes, mmc, pieceOf, setTags, sw } from '../sk1/status';
import { facingOf, hitLocation, type Facing } from './facing';
import { vcaOf } from './status';
import { T3, isCe, isImmobile, inMotion, isWreck, vehicle } from './status';
import { applyVehicleEffect, crewTakesResult, prcCollateralOf } from './vehicleStatus';
import { noteOriginalDr } from '../common/dice';

/*
 * Flamethrowers and Demolition Charges against AFVs (SK4 4.2, 4.3):
 *  - A FT predesignating an AFV attacks on the HE & Flame To Kill table (TK 8, halved at 2 hexes,
 *    +1 vs CE, +2 vs Open-Topped), ignoring Armor Factors: at or below the TK the AFV is destroyed;
 *    otherwise its CE crew suffers a Collateral Attack (SK4 7.12), and in Defensive First Fire the
 *    attempt leaves Residual FP (SK4 3.3.5).
 *  - A DC placed against an AFV first rolls on the DC Placement vs AFV table: ≤ 8 attacks the armor
 *    (TK 16, hull/turret from the same dice, the facing of the hexside it was placed through);
 *    9-11 a full-strength attack on a CE crew only; ≥ 12 an Area Fire attack on the other units that spares the AFV.
 */

/** HE & Flame To Kill Table: a Flamethrower's TK number (ASLSK Combat Charts p.12). */
export const FT_TK = 8;
/** A DC placed against an AFV attacks with TK 16 on the HE table (SK4 4.3). */
export const DC_TK = 16;

/**
 * A FT/DC hit on an AFV's Aspect that is unarmored (full ASL, a Partially Armored AFV: ASLRB D1.22, A7.308): the module that
 * knows it resolves the attack on the ★ Vehicle line with the weapon's `fp` and the DR `dr`, and returns true; false leaves the
 * To Kill attempt as it is. No Starter Kit AFV has an unarmored Aspect.
 */
export const VS_UNARMORED_ASPECT = 'sk3.vsUnarmoredAspect';
export type VsUnarmoredAspectFn = (ctx: Ctx, hit: { weapon: PieceId; vehicle: PieceId; location: 'hull' | 'turret'; facing: Facing; fp: number; dr: number }, results: Record<PieceId, IftResult>) => boolean;

declare module '@asl/engine' {
  interface QueryCatalog {
    /**
     * The aspect a FT To Kill attempt strikes, judged on its To Kill DR's dice (`dice`: white, colored). The Starter Kit's
     * HE & Flame table knows no hull or turret: the hull, side (SK4 4.2). Full ASL: the TK DR serves as the To Hit DR for
     * the hit location and Target Facing (C3.9; Q&A to A22.34 & C3.9), from the same hex the rear (D3.2).
     */
    'ft.vsAfv.aspect': { ctx: { vehicle: PieceId; from: HexId; dice: [number, number] }; value: { location: 'hull' | 'turret'; facing: Facing } };
    /** Whether a FT To Kill DR of this Original total destroys the AFV whatever its DRM: never in the Starter Kit; full ASL's 2 (ASLRB C7.344). */
    'ft.vsAfv.autoKill': { ctx: { dr: number }; value: boolean };
    /** The Final TK# of a FT To Kill attempt beyond SK4 4.2's (½ Long Range, +1 CE, +2 OT): full ASL's Case A (C7.21). */
    'ft.vsAfv.tk': { ctx: { vehicle: PieceId; location: 'hull' | 'turret'; facing: Facing }; value: number };
    /**
     * DRM to a FT To Kill DR: none in the Starter Kit (SK4 4.2); full ASL's To Hit Cases K and R and the moving target
     * (C7.344). `vehicle` is null when the attack predesignates what the firer cannot see (a "?", a possible hidden vehicle:
     * `unseen`), so the DRM never depends on what lies beneath.
     */
    'ft.vsAfv.drm': { ctx: { ft: PieceId; vehicle: PieceId | null; target: LocId; from: LocId; hindrance: number; moving: boolean; unseen: boolean }; value: number };
    /** The label of a FT To Kill DR. The Starter Kit names the TK# before the DR; full ASL's Case A depends on the DR's dice. */
    'ft.vsAfv.label': { ctx: { vehicle: PieceId; tk: number }; value: string };
    /**
     * DRM to a DC Position DR beyond the ASLSK chart's (+2 Motion, +1 CX, +1 CE, +1 hull front, -1 hull rear, -2 immobile):
     * none in the Starter Kit (ASLSK Combat Charts p.3). Full ASL adds C7.346's other terms. `from`: the Location the DC was
     * Placed from; `facing`: the Target Facing it attacks; `moving`: the AFV is moving in its MPh (Non-Stopped, C.8);
     * `sameHexBypass`: the AFV is in Bypass in the placer's own hex (A23.61). Full ASL: `thrown` a Thrown DC (+2), `afph` one
     * Thrown in the AFPh not as Opportunity Fire (+1) (C7.346, A23.62); absent for a Placed DC.
     */
    'dc.position.drm': { ctx: { dc: PieceId; vehicle: PieceId; from: LocId; facing: Facing; moving: boolean; sameHexBypass: boolean; thrown?: boolean; afph?: boolean }; value: number };
    /**
     * The AF a DC attacks through on a Final Position DR of `final`: null (the AF of the aspect hit) in the Starter Kit,
     * whose chart reads "≤ 8 Use Armor Factor"; full ASL: on ≤ 5 the AFV's Aerial AF (C7.346, C7.12).
     */
    'dc.position.aerialAf': { ctx: { vehicle: PieceId; final: number }; value: number | null };
  }
}

/**
 * What a FT attack predesignating a vehicle the firer cannot see finds there (full ASL: a 5/8" "?", ASLRB A12.2 and Q&A to
 * A22.34; a possible hidden vehicle, Q&A to A22.34): the vehicle, or null; `shown` when it is affected or found (a hidden
 * vehicle unaffected stays hidden); `none` when no vehicle was there.
 */
export interface FtUnseenTarget {
  kind: 'concealed' | 'hidden';
  vehicle: PieceId | null;
  /** The vehicle has been reached (before its To Kill result is told): the "?" lost, the hidden vehicle revealed. */
  shown(ctx: Ctx, vehicle: PieceId): void;
  /** No vehicle was there: a 5/8" Dummy stack removed, or nothing at all. */
  none(ctx: Ctx): void;
}

/**
 * A FT attack predesignating an AFV (SK4 4.2; ASLRB A22.34, C7.34, C7.344): exported for full ASL, which resolves an
 * attack predesignating a vehicle it cannot see through `unseen`.
 */
export function ftVsVehicle(ctx: Ctx, decl: FireDeclaration, mode: FireMode, opts?: Parameters<ResolveFireFn>[3], unseen?: FtUnseenTarget): FireOutcome {
  const ft = pieceOf(ctx, decl.sw[0]!);
  const holder = pieceOf(ctx, (ft.loc as { by: PieceId }).by);
  const v = unseen ? (unseen.vehicle ? pieceOf(ctx, unseen.vehicle) : null) : pieceOf(ctx, decl.vsVehicle!);
  const d = v ? vehicle(ctx, v)! : null;
  const from = hexOf(ctx.state, ft)!;
  const range = statics(ctx).map.distance(from, decl.target);
  const long = range > weaponRange(ctx, ft.id);
  const explain: { id: string; label: string }[] = [{ id: 'sk3.ft.tk', label: `FT To Kill ${FT_TK}` }];
  let tk = FT_TK;
  if (long) {
    tk = Math.floor(tk / 2);
    explain.push({ id: 'sk3.ft.long', label: '½ long range' });
  }
  if (v && isCe(v)) {
    tk += 1;
    explain.push({ id: 'sk3.ft.ce', label: '+1 Crew Exposed' });
  }
  if (d?.openTopped) {
    tk += 2;
    explain.push({ id: 'sk3.ft.ot', label: '+2 Open-Topped' });
  }
  // What the firer names: the AFV, or what it cannot see (its id never in a label).
  const named = unseen ? (unseen.kind === 'hidden' ? `a hidden vehicle in ${decl.target}` : `the "?" in ${decl.target}`) : v!.id;
  // The LOS is traced only now the attack is declared (SK1 3.2; ASLRB A6.11). Through a blocked LOS the attack "is not
  // resolved", but the FT has fired "for all purposes, including possible breakdown": its DR is still made, for its X#, as
  // `resolveFire` does for any attack. No To Kill attempt, no Collateral Attack, no Residual FP.
  const fromLoc = locOf(ctx.state, holder)!;
  // The FT's X#, the same for its To Kill DR as for an IFT attack (SK1 4.2: "X# -2 for a non-elite MMC"; ASLRB A22.3, A22.5:
  // "an Original resolution DR ≥ its X#"): read from the attack's `fire.breakdown`, which carries the non-elite penalty.
  const attack = buildAttack(ctx, decl, mode, holder.side, opts?.moving, opts?.movingInfo);
  const x = ctx.query('fire.breakdown', { attack, sw: ft.id }, null) ?? sw(ctx, ft)?.x ?? 10;
  const los = firerLos(ctx, fromLoc, decl);
  if (!los.clear) {
    const roll = ctx.roll(`FT at ${named} (no LOS)`);
    ctx.emit('sk1.fire.noLos', { attack: { mode, target: decl.target, parts: [ft.id] }, from: [fromLoc], blockedBy: [los.blockedBy ?? 'blocked'], dr: roll.dice as [number, number], cowered: false });
    return ftFired(ctx, ft, holder, mode, x, roll.total, roll.dice as [number, number], {}, 0);
  }
  // DRM to the TK DR (none in the Starter Kit), judged on what the firer may know.
  const moving = !!v && (opts?.moving?.includes(v.id) ?? false);
  const drmRes = ctx.explain('ft.vsAfv.drm', { ft: ft.id, vehicle: unseen ? null : v!.id, target: decl.target, from: fromLoc, hindrance: los.hindrance, moving, unseen: !!unseen }, 0);
  const drm = drmRes.value;
  const drmExplain = drmRes.trace.filter((t) => t.label).map((t) => ({ id: t.id, label: t.label! }));
  const roll = ctx.roll(unseen ? `FT To Kill ${named}` : ctx.query('ft.vsAfv.label', { vehicle: v!.id, tk }, `FT To Kill ${v!.id} (TK ${tk})`));
  const dr = roll.total;
  const dice = roll.dice as [number, number];
  const results: Record<PieceId, IftResult> = {};
  if (!v || !d) unseen!.none(ctx);
  else {
    const { location, facing } = ctx.query('ft.vsAfv.aspect', { vehicle: v.id, from, dice }, { location: 'hull', facing: 'side' });
    // Full ASL: the TK DR placed the hit on an unarmored Aspect (Q&A [K33] to A22.34, A22.612, A23.5, C3.9 & D1.22).
    if (dr !== 12 && ctx.proc<VsUnarmoredAspectFn>(VS_UNARMORED_ASPECT)(ctx, { weapon: ft.id, vehicle: v.id, location, facing, fp: (sw(ctx, ft)?.fp ?? 0) / (long ? 2 : 1), dr: dr + drm }, results)) {
      unseen?.shown(ctx, v.id);
      const removedNow = dr >= x;
      const { residualFp } = leaveResidual(ctx, decl, mode, [{ attack, column: iftColumn(ctx, attackFp(ctx, attack)), drmRes: ctx.explain('fire.drm', { attack }, 0) }], removedNow ? [ft.id] : [], [], 0);
      return ftFired(ctx, ft, holder, mode, x, dr, dice, results, residualFp);
    }
    const tkRes = ctx.explain('ft.vsAfv.tk', { vehicle: v.id, location, facing }, tk);
    for (const t of tkRes.trace) if (t.label) explain.push({ id: t.id, label: t.label });
    const finalTk = tkRes.value;
    // The HE & Flame table knows no hull or turret in the Starter Kit. Below the Final TK# the AFV is destroyed; a DR equal to
    // it "eliminates the AFV" too (ASLRB C7.5; the ASLSK AFV Destruction Table's FT column: "= Final TK#: ELIM"), never a
    // Shock: SK4 7.10 names no FT among the causes of Shock, and a FT never Immobilizes. In the Starter Kit either way the AFV is
    // a wreck and its crew is lost; full ASL burns it below the TK# and rolls Crew Survival on an equal one (C7.5, C7.6, D5.6;
    // `asl/vehicleKills.ts`). An Original 12 is a Dud (C7.35) whatever the DRM.
    // Full ASL: "Any Original FT TK DR of 2 results in a burning wreck" (C7.344), whatever the DRM (`ft.vsAfv.autoKill`).
    const result = dr === 12 ? 'dud' : dr + drm <= finalTk || ctx.query('ft.vsAfv.autoKill', { dr }, false) ? 'kill' : 'none';
    // Specific Collateral Attack (SK4 7.12; ASLRB A22.34, D.8A): a predesignated FT attack that does not destroy the AFV
    // attacks its CE crew with the same Original DR on the FT's IFT FP (24, 12 at Long Range), with only the CE DRM. Neither
    // the To Kill DR nor this attack cowers (official Q&A to A7.9 & A22.34), and it is no new DR for a Sniper (Q&A to A14.1
    // & D.8).
    const collateral = result !== 'kill' && isCe(v) ? (() => {
      const column = iftColumn(ctx, (sw(ctx, ft)?.fp ?? 0) / (long ? 2 : 1));
      return column === null ? null : { column, res: statics(ctx).tables.ift(column, dr + d.ceDrm) };
    })() : null;
    // A hidden vehicle is revealed only if affected (Q&A to A22.34: "Not unless CE and the Collateral Attack against the PRC
    // gives a PTC or better"); a "?" predesignated is lost to the attack as to a hit (ASLRB A12.2, Concealment Table Case A).
    const affected = result === 'kill' || (!!collateral && collateral.res.kind !== 'none');
    if (unseen?.kind !== 'hidden' || affected) {
      unseen?.shown(ctx, v.id);
      ctx.emit('sk3.toKill', { weapon: ft.id, target: v.id, ammo: 'FT', ch: false, location, facing, af: 0, tk: FT_TK, modifiedTk: tk, finalTk, dr: dice, result, explain, ...(drm || drmExplain.length ? { drm, drmExplain } : {}) });
      if (result === 'kill')
        applyVehicleEffect(ctx, v.id, 'wreck', `Flamethrower (TK ${finalTk}, DR ${dr}${drm ? `${drm > 0 ? '+' : ''}${drm}` : ''})`, {
          repeat: (c, afv, extra) => ftRepeatOnAfv(c, { ft: ft.id, from: from as HexId, fromLoc, target: decl.target, long, hindrance: los.hindrance, dice }, afv, extra),
        });
      if (collateral) {
        ctx.emit('sk3.collateral', { weapon: ft.id, target: v.id, column: collateral.column, dr: dice, drm: d.ceDrm, result: collateral.res });
        results[v.id] = collateral.res;
      }
      // Full ASL: its Vulnerable Passengers and Riders too (ASLRB D.8A, the Collateral Attack Table's FT row); none in the
      // Starter Kit. Before the crew's result: the same attack, which the crew's Stun or Recall does not take from them (D.8).
      if (result === 'none') {
        const column = iftColumn(ctx, (sw(ctx, ft)?.fp ?? 0) / (long ? 2 : 1));
        if (column !== null) prcCollateralOf(ctx, { vehicle: v.id, column, originalDr: dr, kind: 'specific', reason: 'Specific Collateral Attack (FT, ASLRB D.8A)', out: results });
      }
      if (collateral) crewTakesResult(ctx, v.id, collateral.res, 'Collateral Attack');
    }
  }
  // Removed on its X# after the attack (SK1 4.2).
  const removed = dr >= x;
  // Residual FP (SK4 3.3.5; ASLRB A8.2): a To Kill attempt in Defensive First Fire leaves it as an IFT attack would, half
  // the FT's IFT column (24 → 12, 12 at Long Range → 6), less a column per point of positive DRM from outside the target
  // hex; none when the FT is used up (its X#, a Dud included: "a Weapon that malfunctions ... leaves no Residual FP").
  // Judged before the FT's fire marker is placed, which would make this attack read as a second shot.
  const { residualFp } = leaveResidual(ctx, decl, mode, [{ attack, column: iftColumn(ctx, attackFp(ctx, attack)), drmRes: ctx.explain('fire.drm', { attack }, 0) }], removed ? [ft.id] : [], [], 0);
  return ftFired(ctx, ft, holder, mode, x, dr, dice, results, residualFp);
}

/**
 * The FT has fired: marked by mode, used as a SW and as its holder's one FT/DC of the Player Turn (ASLRB A22.3); removed on
 * its X# after the attack (SK1 4.2).
 */
function ftFired(ctx: Ctx, ft: Piece, holder: Piece, mode: FireMode, x: number, dr: number, dice: [number, number], results: Record<PieceId, IftResult>, residualFp: number): FireOutcome {
  const marker = mode === 'prep' ? 'prep' : mode === 'advancing' ? afphMarker(ctx, holder.id) : mode === 'first' ? 'first' : 'final';
  setTags(ctx, ft.id, { [T.fire]: marker });
  setTags(ctx, holder.id, { [T.fire]: marker, [T.firedSw]: true, [T.ftDcUsed]: ft.id });
  if (dr >= x) ctx.emit('piece.eliminated', { id: ft.id, reason: 'FT removed (X#)' });
  return { column: null, dr: dice, cowered: false, results, rofKept: [], malfunctioned: [], residualFp };
}

/** The label of the extra DRM of an attack repeated against an AFV aboard the LVT4 it destroyed. */
const LVT_REPEAT = { id: 'asl.lvt4.repeat', label: '+2 aboard a destroyed LVT4 (U.S. Vehicle Note 51)' };

/**
 * Full ASL (U.S. Vehicle Note 51 SURVIVAL): the FT To Kill attempt that destroyed an LVT4, repeated against the AFV aboard it with
 * its Original DR (the same dice place the hit), the TK# and DRM of a FT attack on that AFV, and `extra`. No Starter Kit rule
 * calls it.
 */
export function ftRepeatOnAfv(ctx: Ctx, o: { ft: PieceId; from: HexId; fromLoc: LocId; target: LocId; long: boolean; hindrance: number; dice: [number, number] }, afvId: PieceId, extra: number) {
  const v = pieceOf(ctx, afvId);
  const d = vehicle(ctx, v);
  if (!d) return;
  const tk = (o.long ? Math.floor(FT_TK / 2) : FT_TK) + (isCe(v) ? 1 : 0) + (d.openTopped ? 2 : 0);
  const own = ctx.explain('ft.vsAfv.drm', { ft: o.ft, vehicle: afvId, target: o.target, from: o.fromLoc, hindrance: o.hindrance, moving: false, unseen: false }, 0);
  const drm = own.value + extra;
  const drmExplain = [...own.trace.filter((t) => t.label).map((t) => ({ id: t.id, label: t.label! })), LVT_REPEAT];
  const { location, facing } = ctx.query('ft.vsAfv.aspect', { vehicle: afvId, from: o.from, dice: o.dice }, { location: 'hull', facing: 'side' });
  const finalTk = ctx.query('ft.vsAfv.tk', { vehicle: afvId, location, facing }, tk);
  const dr = o.dice[0] + o.dice[1];
  const result = dr === 12 ? 'dud' : dr + drm <= finalTk || ctx.query('ft.vsAfv.autoKill', { dr }, false) ? 'kill' : 'none';
  ctx.emit('sk3.toKill', { weapon: o.ft, target: afvId, ammo: 'FT', ch: false, location, facing, af: 0, tk: FT_TK, modifiedTk: tk, finalTk, dr: o.dice, result, explain: [], drm, drmExplain });
  if (result === 'kill') applyVehicleEffect(ctx, afvId, 'wreck', `Flamethrower, repeated on the AFV aboard the LVT4 (TK ${finalTk}, DR ${dr}+${drm})`);
}

/** The DC Position DRM of the Starter Kit chart that belong to the target AFV (SK4 4.3): Motion, CE, the hull facing, immobile. */
function dcTargetDrm(v: Piece, facing: Facing): number {
  return (inMotion(v) ? 2 : 0) + (isCe(v) ? 1 : 0) + (facing === 'front' ? 1 : facing === 'rear' ? -1 : 0) + (isImmobile(v) ? -2 : 0);
}

/**
 * Full ASL (U.S. Vehicle Note 51 SURVIVAL): the DC attack (Placed or Thrown) that destroyed an LVT4, repeated against the AFV
 * aboard it with its Original Position DR and To Kill DR. The Position DRM are the placer's own (`firerDrm`: CX) and those of
 * a DC at that AFV (its Motion, CE, facing, immobility, and `dc.position.drm` judged on it), plus `extra`. A Final Position
 * DR ≥ 9 attacks only the crew or the other units, so the AFV itself comes through. No Starter Kit rule calls it.
 */
export function dcRepeatOnAfv(ctx: Ctx, o: { dc: PieceId; from: HexId; fromLoc: LocId; sameHex: boolean; posDice: [number, number]; firerDrm: number; tkDice: [number, number]; thrown?: true; afph?: boolean }, afvId: PieceId, extra: number) {
  const v = pieceOf(ctx, afvId);
  const d = vehicle(ctx, v);
  const hex = hexOf(ctx.state, v);
  if (!d || !hex) return;
  const map = statics(ctx).map;
  const facing: Facing = o.sameHex ? 'rear' : ctx.query('vehicle.hitFacing', { vehicle: afvId, from: o.from, location: 'hull' }, facingOf(map.hex(hex)!.cube, vcaOf(v), map.hex(o.from)!.cube, d.af.hull));
  const sameHexBypass = o.sameHex && ctx.query('dc.bypassSameLocation', { vehicle: afvId, loc: o.fromLoc }, false);
  const more = ctx.explain('dc.position.drm', { dc: o.dc, vehicle: afvId, from: o.fromLoc, facing, moving: false, sameHexBypass, ...(o.thrown ? { thrown: true, afph: !!o.afph } : {}) }, 0);
  const drm = o.firerDrm + dcTargetDrm(v, facing) + more.value + extra;
  const final = o.posDice[0] + o.posDice[1] + drm;
  const kind = final <= 8 ? 'armor' : final <= 11 ? 'crew' : 'area';
  const aerial = kind === 'armor' ? ctx.query('dc.position.aerialAf', { vehicle: afvId, final }, null) : null;
  ctx.emit('sk3.dcPlacement', { dc: o.dc, vehicle: afvId, dr: o.posDice, drm, explain: [...drmNotes(more), LVT_REPEAT], final, result: kind, ...(aerial !== null ? { aerialAf: aerial } : {}), ...(o.thrown ? { thrown: true } : {}) });
  if (kind !== 'armor') return;
  const location = hitLocation(o.posDice[0], o.posDice[1]);
  const af = aerial ?? (location === 'turret' ? d.af.turret[facing] : d.af.hull[facing]);
  const modifiedTk = DC_TK + (facing === 'rear' ? 1 : 0);
  const finalTk = modifiedTk - af;
  const dr = o.tkDice[0] + o.tkDice[1];
  const result = dr === 12 ? 'dud' : dr < finalTk ? 'kill' : dr === finalTk || dr === finalTk + 1 ? (location === 'hull' ? 'immobilized' : 'shock') : 'none';
  ctx.emit('sk3.toKill', { weapon: o.dc, target: afvId, ammo: 'DC', ch: false, location, facing, af, tk: DC_TK, modifiedTk, finalTk, dr: o.tkDice, result, ...(o.thrown ? { thrown: true } : {}) });
  const by = `${o.thrown ? 'Thrown ' : ''}DC, repeated on the AFV aboard the LVT4 (${location} ${facing}, TK ${finalTk}, DR ${dr})`;
  if (result === 'kill') applyVehicleEffect(ctx, afvId, 'wreck', by);
  else if (result === 'immobilized') applyVehicleEffect(ctx, afvId, 'immobilized', by);
  else if (result === 'shock') applyVehicleEffect(ctx, afvId, 'shock', by);
}

/** The DC Placement vs AFV DR (ASLSK Combat Charts p.3) and what it leads to. */
function dcVsVehicle(ctx: Ctx, dc: Piece, next: ResolveDcFn) {
  const v = ctx.state.pieces[dc.tags['dcVehicle'] as PieceId];
  const hex = (dc.loc as { hex: string }).hex;
  if (!v || !vehicle(ctx, v) || (isWreck(v) && !ctx.query('fire.wreckTarget', { piece: v.id }, false)) || v.loc.kind !== 'hex' || v.loc.hex !== hex) {
    next(ctx, dc);
    return;
  }
  const d = vehicle(ctx, v)!;
  const map = statics(ctx).map;
  const from = dc.tags['dcFrom'] as string;
  const vca = (dc.tags['dcVca'] as number | undefined) ?? 0;
  // Full ASL: Placed from within the same hex (a vehicle in Bypass there, A23.61), the Target Facing is the rear (A23.5, D3.2).
  const same = from === hex;
  const facing = same ? 'rear' : ctx.query('vehicle.hitFacing', { vehicle: v.id, from, location: 'hull' }, facingOf(map.hex(hex)!.cube, vca, map.hex(from)!.cube, d.af.hull));
  const explain: { id: string; label?: string }[] = [];
  let drm = 0;
  const add = (id: string, label: string, n: number) => {
    drm += n;
    explain.push({ id, label });
  };
  if (inMotion(v)) add('sk3.dc.motion', '+2 Motion AFV', 2);
  if (dc.tags['dcCx']) add('sk3.dc.cx', '+1 CX placer', 1);
  if (isCe(v)) add('sk3.dc.ce', '+1 target AFV is CE', 1);
  if (facing === 'front') add('sk3.dc.front', '+1 placed through the hull front', 1);
  if (facing === 'rear') add('sk3.dc.rear', '-1 placed through the hull rear', -1);
  if (isImmobile(v)) add('sk3.dc.immobile', '-2 immobile AFV', -2);
  // Full ASL: the rest of C7.346's DRM (`dc.position.drm`). A Placed DC is Placed from the ground Location of an ADJACENT hex.
  const more = ctx.explain('dc.position.drm', { dc: dc.id, vehicle: v.id, from, facing, moving: false, sameHexBypass: same && ctx.query('dc.bypassSameLocation', { vehicle: v.id, loc: from }, false) }, 0);
  drm += more.value;
  explain.push(...drmNotes(more));
  const roll = ctx.roll(`DC placement vs ${v.id}`);
  const final = roll.total + drm;
  const kind = final <= 8 ? 'armor' : final <= 11 ? 'crew' : 'area';
  const aerial = kind === 'armor' ? ctx.query('dc.position.aerialAf', { vehicle: v.id, final }, null) : null;
  ctx.emit('sk3.dcPlacement', { dc: dc.id, vehicle: v.id, dr: roll.dice as [number, number], drm, explain, final, result: kind, ...(aerial !== null ? { aerialAf: aerial } : {}) });
  if (kind === 'area') {
    // ≥ 12: no effect on the AFV or its crew; the other unarmored units in its Location are attacked as Area Fire (ASLRB
    // C7.346 note @: "Resolve only vs other unarmored units in AFV's Location, and as an Area Fire attack"; the ASLSK chart's
    // "Area Attack vs non-Armored units only" read as the same Area Fire, SK4 4.3 being silent on the halving).
    next(ctx, dc, { areaFire: `DC Position DR ${final} ≥ 12` });
    return;
  }
  if (kind === 'armor') {
    const [white, colored] = roll.dice as [number, number];
    const location = hitLocation(white, colored);
    // Optimally Positioned (full ASL, ≤ 5): the Aerial AF whatever the aspect (C7.12); the hit location still counts for the rest.
    const af = aerial ?? (location === 'turret' ? d.af.turret[facing] : d.af.hull[facing]);
    const modifiedTk = DC_TK + (facing === 'rear' ? 1 : 0);
    const finalTk = modifiedTk - af;
    const tkRoll = ctx.roll(`DC To Kill ${v.id} (${location} ${facing}, Final TK ${finalTk})`);
    const dr = tkRoll.total;
    // Full ASL: the Position DR placed the hit on an unarmored Aspect (Q&A [K33] to A22.34, A22.612, A23.5, C3.9 & D1.22).
    if (dr !== 12 && aerial === null && ctx.proc<VsUnarmoredAspectFn>(VS_UNARMORED_ASPECT)(ctx, { weapon: dc.id, vehicle: v.id, location, facing, fp: sw(ctx, dc)?.fp ?? 0, dr }, {})) {
      ctx.emit('piece.eliminated', { id: dc.id, reason: 'DC detonated' });
      return;
    }
    const result = dr === 12 ? 'dud' : dr < finalTk ? 'kill' : dr === finalTk || dr === finalTk + 1 ? (location === 'hull' ? 'immobilized' : 'shock') : 'none';
    ctx.emit('sk3.toKill', { weapon: dc.id, target: v.id, ammo: 'DC', ch: false, location, facing, af, tk: DC_TK, modifiedTk, finalTk, dr: tkRoll.dice as [number, number], result });
    const by = `DC (${location} ${facing}, TK ${finalTk}, DR ${dr})`;
    if (result === 'kill')
      applyVehicleEffect(ctx, v.id, 'wreck', by, {
        repeat: (c, afv, extra) => dcRepeatOnAfv(c, { dc: dc.id, from: from as HexId, fromLoc: from as LocId, sameHex: same, posDice: roll.dice as [number, number], firerDrm: dc.tags['dcCx'] ? 1 : 0, tkDice: tkRoll.dice as [number, number] }, afv, extra),
      });
    else if (result === 'immobilized') applyVehicleEffect(ctx, v.id, 'immobilized', by);
    else if (result === 'shock') applyVehicleEffect(ctx, v.id, 'shock', by);
    // Full ASL: the Specific Collateral Attack on its Vulnerable PRC with the To Kill DR (ASLRB D.8A; table notes 6, 7); none
    // in the Starter Kit.
    const column = iftColumn(ctx, sw(ctx, dc)?.fp ?? 0);
    if (result !== 'kill' && result !== 'dud' && column !== null) prcCollateralOf(ctx, { vehicle: v.id, column, originalDr: dr, kind: 'specific', reason: 'Specific Collateral Attack (DC, ASLRB D.8A)', out: {} });
  } else {
    // Full ASL: "If a Final Position DR (C7.346) was ≥ 9, a new DR is made to resolve the Collateral Attack" on its
    // Vulnerable PRC (ASLRB D.8 table note 6): the crew's DR below if it is CE, else one of its own; none in the Starter Kit.
    const column = iftColumn(ctx, sw(ctx, dc)?.fp ?? 0);
    if (!isCe(v) && column !== null) prcCollateralOf(ctx, { vehicle: v.id, column, originalDr: 0, rollLabel: `DC attack on the PRC of ${v.id}`, kind: 'specific', reason: 'Specific Collateral Attack (DC, ASLRB D.8A)', out: {} });
  }
  if (kind === 'crew' && isCe(v)) {
    // 9-11: a full-strength attack on the CE crew alone, a new DR with only the CE DRM (SK4 4.3).
    const def = sw(ctx, dc)!;
    const column = iftColumn(ctx, def.fp);
    const crewRoll = ctx.roll(`DC attack on the crew of ${v.id}`);
    noteOriginalDr(ctx, crewRoll, 'IFT', ctx.state.pieces[dc.tags['dcPlacer'] as PieceId]?.side ?? dc.side);
    const res: IftResult = column === null ? { kind: 'none' } : statics(ctx).tables.ift(column, crewRoll.total + d.ceDrm);
    ctx.emit('sk1.fire.attack', { attack: { mode: 'advancing', target: hex, parts: [dc.id] }, fp: def.fp, column, dr: crewRoll.dice as [number, number], drm: d.ceDrm, cowered: false, explain: [{ id: 'sk3.dc.crew', label: `DC ${def.fp} FP on the CE crew` }, { id: 'sk3.ce', label: `+${d.ceDrm} Crew Exposed` }] });
    ctx.emit('sk1.fire.result', { unit: v.id, result: res, finalDr: crewRoll.total + d.ceDrm });
    // Its Passengers and Riders first: the same attack, which the crew's Stun or Recall does not take from them (D.8).
    if (column !== null) prcCollateralOf(ctx, { vehicle: v.id, column, originalDr: crewRoll.total, kind: 'specific', reason: 'Specific Collateral Attack (DC, ASLRB D.8A)', out: {} });
    crewTakesResult(ctx, v.id, res, 'DC on the CE crew');
  }
  ctx.emit('piece.eliminated', { id: dc.id, reason: 'DC detonated' });
}

export const infantryVsAfvModule: RuleModule = {
  id: 'sk3.infantryVsAfv',
  ref: 'SK4 4.2, 4.3',
  summary: 'Flamethrower and Demolition Charge attacks predesignated against an AFV.',
  requires: ['sk1.fire', 'sk1.firePhases', 'sk3.toKill', 'sk3.vehicleStatus'],
  install(r) {
    r.event<{ dc: PieceId; vehicle: PieceId; dr: [number, number]; drm: number; explain: { id: string; label?: string }[]; final: number; result: 'armor' | 'crew' | 'area'; aerialAf?: number }>({ type: 'sk3.dcPlacement', apply() {} });
    r.procedure<VsUnarmoredAspectFn>(VS_UNARMORED_ASPECT, () => () => false);
    r.procedure<ResolveFireFn>(FP.resolve, (next) => (ctx, decl, mode, opts) => {
      const ft = decl.vsVehicle && decl.sw.length === 1 ? pieceOf(ctx, decl.sw[0]!) : null;
      if (ft && sw(ctx, ft)?.type === 'FT') return ftVsVehicle(ctx, decl, mode, opts);
      return next!(ctx, decl, mode, opts);
    });
    r.procedure<ResolveDcFn>(FPP.resolveDc, (next) => (ctx, dc, opts) => {
      if (dc.tags['dcVehicle']) dcVsVehicle(ctx, dc, next!);
      else next!(ctx, dc, opts);
    });
    void mmc;
    void otherSide;
    void T3;
  },
};
