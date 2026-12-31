import type { Action, Ctx, Decision, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { defOf, isVehicleDef, otherSide, personnelAt, statics } from '../common/pieces';
import { hexOfLoc, isGroundLoc, locOf, parseLoc, type LocId } from '../common/location';
import { noteOriginalDr } from '../common/dice';
import { PHASE_DECISION, askPhaseOwner } from '../common/turn';
import type { IftResult } from '../common/statics';
import {
  FP,
  attackFp,
  couldInflictNmc,
  discloseDrm,
  ffmoApplies,
  fireTargetsAt,
  firedOwnFpThisPhase,
  firerLos,
  iftColumn,
  leaderSwBar,
  leaveResidual,
  swFiredEarlier,
  type ApplyResultFn,
  type AttackResolvedFn,
  type FireAttackCtx,
  type FireDeclaration,
  type FireMode,
  type FireResolvedFn,
} from '../sk1/fire';
import { FORTIFIED_CH_DRM, FORTIFIED_DRM } from '../sk1/fortified';
import { knownEnemyAt, isVisibleTo } from '../sk1/known';
import { P as MP, type FlushFn } from '../sk1/morale';
import { FIRST_FIRE, finishDefensiveFire, firstFireTargetsAt, movingInfo } from '../sk1/movement';
import { moveLoc, moveState } from '../sk1/moveState';
import { phaseOwner } from '../sk1/firePhases';
import { T, drmNotes, fireMarker, hasDm, inMelee, isBroken, isGoodOrder, isPinned, mmc, pieceOf, setTags, smc } from '../sk1/status';
import { AFV_HINDRANCE } from './cz58';
import { markDcUser } from './dcThrown';
import { removeSetDc, revealSetDc, setDcDetonator, setDcRecordOf, setDcRecords, setThisPlayerTurn, shownRecord, setDcArea, setDcParams, type SetDcRecord } from './dcSet';
import { entrenchmentKnownTo, isEntrenched } from './entrenchments';
import { pillboxAt, removeFortification, roadblocks, shownCounter, wireAt } from './fortifications';
import { isHeroDef } from './heatOfBattle';
import { MOL_USED } from './molotov';
import { eliminatePillbox, pillboxKnownToSide } from './pillboxes';
import { isPrisoner, isUnarmedDef } from './prisoners';
import { isBuildingLoc, rubbleLocation } from './rubble';
import { removeWire } from './wire';

/*
 * A Set DC detonated (ASLRB A23.7, A23.71, A23.72; full ASL only: the Starter Kit only Places a DC, SK1/SK4 4.3).
 *
 * "A Set DC may be detonated using the 36+ IFT column during any friendly fire phase in a subsequent Player Turn by that
 * Good Order unit (or one of its derivative HS ...), provided it is within six hexes and LOS of the DC (but at least two
 * hexes away), and passes a NTC" (A23.7).
 * - When (`fire.detonate`, an action of its own): the owner's PFPh, AFPh and DFPh, and in the opponent's MPh inside the
 *   Defensive First Fire window "versus a moving target (A8.1)" in the Set DC's Location (Q&A [An95w; An96] to A23.7); never
 *   in the Player Turn it was Set; never as Subsequent First Fire or FPF (A8.3: Small Arms, MG and IFE only), so never by a
 *   unit marked First Fire (A8.4: its Final Fire is limited to ADJACENT Locations, and the DC is two or more hexes away).
 * - Who: its detonator alone (the side's record, `asl/dcSet.ts`), in Good Order, two to six hexes from the DC with a LOS to
 *   its Location; not a prisoner or an Unarmed unit; not confined to its own Location by a Known enemy unit there (Q&A [K33]
 *   to A7.212, A7.35 & A23.7). The NTC is a SW use, pass or fail, and is marked as one (Q&A [K33-ML] to A23.2 & A23.7): a
 *   SMC's one SW of the phase, a HS's or crew's weapon at the cost of its own FP (A7.352), one of a squad's two (A7.351),
 *   the unit's one FT/DC of the Player Turn (A22.3), a leader so using it directs no fire that phase (A9.12).
 * - The NTC: DR ≤ its Morale, the leadership of a Good Order leader in its Location applying (A10.7: never his own). A
 *   failure has no other penalty (Q&A [K33] to A23.2 & A23.7). The detonator keeps its "?" (Concealment Table Case C EXC;
 *   Q&A [K33-d] to A23.3 & A23.6), and the declaration names it to the other side only if that side can see it.
 * - Malfunction (A23.7, A23.2): the Original IFT DR, +1 for each enemy Infantry unit in the Location (for malfunction only),
 *   at or above its X# (12, less A23.2's penalties fixed when it was Set): removed without an attack.
 * - The attack (A23.71): 36 FP (18, the 16 column, against units concealed at the detonation, A23.1) at -3, with no TEM of
 *   any kind (A23.1: no hexside TEM either), no Hindrance (A23.1), and no firer DRM (no unit fires it). FFNAM/FFMO and the
 *   targets' own DRM that are no TEM apply. The Location's enemy units (and any in Melee) are attacked; in Defensive First
 *   Fire only the moving units there (A8.1). An AFV is not affected; its Vulnerable PRC is, with the CE DRM (Q&A [Gen25.2;
 *   An90; An95w; An96; Mw] to A23.71): the ordinary IFT attack on a vehicle does that.
 * - A Final KIA (on the attack's Final DR, before any unit's own DRM): a building Location is rubbled, and every level above
 *   it, without the B24.11 dr (Q&A [VFTT 27 Feb 1999] to A23.71; `rubbleLocation`); Wire in its Location is eliminated
 *   (B26.51); a roadblock whose counter is in its Location is removed (B29.5); a pillbox it is Set in, or in whose hex's
 *   ground Location it is Set, is eliminated with its contents, the Set DC applying no TEM (B30.31, B30.92, A23.71). A Flame
 *   follows the ordinary rule on its Original KIA (B25.13), unless the Location was rubbled (B24.6).
 * - Residual FP in Defensive First Fire: 12 (Q&A [An95w; An96] to A23.7), 8 when every target was attacked as Area Fire;
 *   its -3 never lowers it (A8.26).
 * - A hidden Set DC is revealed by its detonation (A23.72). The DC leaves play.
 *
 * Hidden information: the Defensive First Fire window never opens on a secret. A detonation's offer opens on a public
 * condition (`setDcOfferPublic`): an open Set DC of the DEFENDER's in the moving stack's Location, or a Location where the
 * special rule lets the DEFENDER hold a hidden one; never on whether one is there, nor on whether its detonator is able
 * (the detonator is the owner's record until the detonation is declared). This follows the hidden units' own offer (A12.1
 * footnote 18; `asl.hip.dffOffer`).
 *
 * Random SW Destruction (A9.74, A23.72): an Indirect Fire attack's Final KIA in a Set DC's Location makes a dr on the same IFT
 * column for it: KIA or K eliminates it (it has an X#). The dr of a hidden one is its owner's secret.
 *
 * Not here: a Set DC vs a bridge (A23.71, B6.33: no bridge in play); the A-T Set DC (G1.6121); a KIA on a Gun as a Direct
 * Hit (C11.4: built for no DC yet).
 */

/** A detonation declared and its NTC (A23.7). The detonator, its Location and its Morale are shown to a seat that sees it. */
export const DC_DETONATE_EVENT = 'asl.dc.detonate';
export interface DcDetonateEvent {
  dc: PieceId;
  loc: LocId;
  side: SideId;
  mode: FireMode;
  detonator?: PieceId;
  from?: LocId;
  dr: [number, number];
  drm?: number;
  morale?: number;
  passed: boolean;
  explain?: { id: string; label?: string }[];
}
/** A Set DC that malfunctioned (A23.7): its Original DR, the enemy Infantry units counted and its X#. */
export const DC_SET_MALFUNCTION_EVENT = 'asl.dc.setMalfunction';
export interface DcSetMalfunctionEvent {
  dc: PieceId;
  loc: LocId;
  dr: [number, number];
  enemies: number;
  x: number;
}
/** A Set DC's Random SW Destruction dr (A9.74, A23.72); the owner's alone when the Set DC is hidden from the other side. */
export const DC_SET_DESTRUCTION_EVENT = 'asl.dc.setDestruction';
export interface DcSetDestructionEvent {
  dc: PieceId;
  loc: LocId;
  side: SideId;
  dr: number;
  column: number;
  result: IftResult['kind'];
  destroyed: boolean;
  hidden?: true;
}

export type DetonateAction = Action & { type: 'fire.detonate'; dc: PieceId };

/** The Set DC's attack DRM (A23.71). */
const SET_DRM = 'asl.dcSet.drm';
/**
 * The DRM a Set DC's attack does not take (A23.71 "no TEM", A23.1 "TEM (not LOS Hindrances) ... [EXC: hexside TEM is NA if DC
 * Placed/Set]"): the TEM of the Location and of its terrain features, fortifications and positions, and the Hindrances, and
 * the firer's overstacking (no unit fires it).
 */
const NO_DRM = [
  'sk1.drm.tem',
  'sk1.drm.woods-road',
  FORTIFIED_DRM,
  FORTIFIED_CH_DRM,
  'asl.pb.dm',
  'asl.bypass.height-advantage',
  'asl.overstack.firer',
  'sk1.weather.fallingSnow',
  AFV_HINDRANCE,
];
const NO_UNIT_DRM = ['asl.ent.tem', 'asl.roadblock.tem', 'sk2.drm.emplacement', 'sk2.drm.gunshield', 'sk3.drm.afv-cover', 'ssr.prepared-positions.tem', 'sk2.drm.height-advantage', 'asl.bypass.unit', 'asl.bypass.height-advantage.ce'];

const kindOf = (env: QueryEnv, p: Piece): 'squad' | 'hs' | 'crew' | 'smc' | null => (smc(env, p) ? 'smc' : ((mmc(env, p)?.kind as 'squad' | 'hs' | 'crew' | undefined) ?? null));

/** The fire mode a detonation by `side` would be made in now, or null (A23.7: a friendly fire phase, or Defensive First Fire). */
export function detonationMode(env: QueryEnv, side: SideId, d?: Decision): FireMode | null {
  const { phase, attacker } = env.state;
  const top = d ?? env.state.decisions[env.state.decisions.length - 1];
  if (phase === 'MPh') return top?.kind === FIRST_FIRE && top.owner === side && side !== attacker ? 'first' : null;
  if (phase === 'PFPh' && side === attacker) return 'prep';
  if (phase === 'AFPh' && side === attacker) return 'advancing';
  if (phase === 'DFPh' && side !== attacker) return 'final';
  return null;
}

/** Why `unit` may not detonate a Set DC in this mode (A23.7, A22.3, A7.35, A7.351, A7.352, A8.3, A8.4, A7.212), or null. */
export function detonatorIllegal(env: QueryEnv, unit: PieceId, mode: FireMode, side: SideId): string | null {
  const p = env.state.pieces[unit];
  if (!p || p.side !== side || p.loc.kind !== 'hex') return 'Its detonator is not on the map (ASLRB A23.7)';
  const kind = kindOf(env, p);
  if (!kind || isVehicleDef(defOf(env, p))) return 'Only Infantry detonates a Set DC (ASLRB A23.7)';
  if (isPrisoner(p)) return 'A prisoner may use no SW (ASLRB A20.5)';
  if (isUnarmedDef(env, p)) return 'An Unarmed unit may use no SW (ASLRB A20.551)';
  if (isBroken(p)) return `${unit} is broken: only a Good Order unit detonates a Set DC (ASLRB A23.7)`;
  if (p.tags['berserk'] === true) return 'A berserk unit may only Throw a DC (ASLRB A15.431)';
  const loc = locOf(env.state, p)!;
  if (inMelee(env, loc) || !isGoodOrder(env, p)) return `${unit} is in Melee (ASLRB A7.212)`;
  if (knownEnemyAt(env, loc, side).some((e) => env.query('fire.confinesFire', { unit: e.id }, true)))
    return `${unit} shares its Location with a Known enemy unit: it may fire only there (ASLRB A7.212; Q&A to A7.212, A7.35 & A23.7)`;
  const m = fireMarker(p);
  if ((mode === 'first' || mode === 'final') && m === 'first') return `${unit} is marked First Fire: its Final Fire reaches only ADJACENT Locations (ASLRB A8.3, A8.4)`;
  if (mode === 'final' && m === 'final') return `${unit} is marked Final Fire`;
  if (mode === 'first' && m) return `${unit} is already marked ${m === 'final' ? 'Final' : m} Fire`;
  if (mode === 'prep' && m === 'opp') return `${unit} is designated for Opportunity Fire: it fires in the AFPh, not the PFPh (ASLRB A7.25)`;
  // A squad may use a SW in a phase it fires its own FP (A7.351); a HS, crew or SMC that fired may then use none (A7.352).
  if (mode === 'prep' && m && (kind !== 'squad' || m !== 'prep')) return `${unit} has already fired this Player Turn`;
  if (mode === 'advancing' && m && m !== 'opp' && (kind !== 'squad' || m !== 'adv')) return `${unit} has already fired this Player Turn`;
  const used = (p.tags[T.ftDcUsed] as PieceId | undefined) ?? null;
  if (used !== null) return `${unit} already used ${used} this Player Turn: a unit may use only one FT/DC in a Player Turn (ASLRB A22.3)`;
  if (p.tags[MOL_USED] === true) return `${unit} made a MOL Check this phase and may use no other SW (ASLRB A22.611, A7.353)`;
  const swUses = swFiredEarlier(env, unit, []) + ((p.tags[T.swDestroyed] as number | undefined) ?? 0) + (p.tags[T.mgHelped] === true ? 1 : 0) + (p.tags['heroSw'] === true ? 1 : 0);
  if (kind === 'smc') {
    if (swUses > 0) return 'A SMC may use only one SW per phase (ASLRB A7.35)';
    const bar = leaderSwBar(env, p, mode);
    if (bar) return bar;
  } else if (kind === 'squad') {
    if (swUses >= 2) return 'A squad may use at most two SW per phase (ASLRB A7.351)';
  } else {
    const who = kind === 'hs' ? 'half-squad' : 'crew';
    if (swUses > 0) return `A ${who} may use only one weapon per phase (ASLRB A7.352)`;
    if (p.tags[T.ownFpForfeit] === true || (firedOwnFpThisPhase(env, unit) && mode !== 'final')) return `A ${who} that fired its own FP may not then use a weapon (ASLRB A7.352)`;
  }
  return null;
}

/** Why `side` may not detonate Set DC `dc` now (A23.7), or null. A Set DC the side does not own reads as none there. */
export function detonateIllegal(env: QueryEnv, side: SideId, dc: PieceId, d?: Decision): string | null {
  const r = setDcRecordOf(env, dc);
  if (!r || r.side !== side) return 'No Set DC of yours there';
  const mode = detonationMode(env, side, d);
  if (!mode) return 'A Set DC is detonated in a friendly fire phase, or in Defensive First Fire at a moving stack in its Location (ASLRB A23.7)';
  if (mode === 'first') {
    const ms = moveState(env);
    if (!ms || moveLoc(ms) !== r.loc || firstFireTargetsAt(env, ms, r.loc).length === 0) return 'In Defensive First Fire a Set DC is detonated only against a moving stack in its Location (Q&A to ASLRB A23.7; A8.1)';
  }
  if (setThisPlayerTurn(env, r)) return 'Set this Player Turn: it may be detonated in a subsequent Player Turn (ASLRB A23.7)';
  const det = setDcDetonator(env, r);
  if (!det) return r.choose ? 'Record which HS keeps the ability to detonate it first (Q&A to ASLRB A23.7)' : 'No unit may detonate it: its detonator is gone, and the ability is never transferred (ASLRB A23.7; Q&A to A23.7)';
  const why = detonatorIllegal(env, det, mode, side);
  if (why) return why;
  const from = locOf(env.state, pieceOf(env, det))!;
  const range = statics(env).map.distance(hexOfLoc(from), hexOfLoc(r.loc));
  if (range < 2) return `Too close: ${range} hex${range === 1 ? '' : 'es'} from it (2-6) (ASLRB A23.7)`;
  if (range > 6) return `Out of range: ${range} hexes from it (2-6) (ASLRB A23.7)`;
  if (!firerLos(env, from, { target: r.loc }).clear) return `No LOS from ${det} to the Set DC (ASLRB A23.7)`;
  return null;
}

/** The NTC's DRM (A23.7, A10.7): the leadership of the best Good Order, unpinned leader in the detonator's Location. */
function ntcDrm(env: QueryEnv, det: PieceId): { drm: number; explain: { id: string; label: string }[] } {
  const p = pieceOf(env, det);
  const loc = locOf(env.state, p)!;
  const leaders = personnelAt(env, loc, p.side).filter((l) => l.id !== det && !!smc(env, l) && defOf(env, l).kind === 'leader' && !isHeroDef(env, l) && isGoodOrder(env, l) && !isPinned(l));
  if (!leaders.length) return { drm: 0, explain: [] };
  const best = Math.min(...leaders.map((l) => env.query('unit.leadership', { unit: l.id, for: det }, smc(env, l)!.leadership)));
  return best ? { drm: best, explain: [{ id: 'asl.dcSet.ntc.leader', label: `${best > 0 ? '+' : ''}${best} leadership` }] } : { drm: 0, explain: [] };
}
const ntcMorale = (env: QueryEnv, det: PieceId): number => {
  const p = pieceOf(env, det);
  return env.query('unit.morale', { unit: det, check: 'Set DC NTC' }, smc(env, p)?.morale ?? mmc(env, p)?.morale ?? 0);
};

/** One Set DC of a side as its owner may detonate it now: its detonator, the NTC's need, or the engine's reason it may not. */
export interface SetDcDetonation {
  dc: PieceId;
  loc: LocId;
  detonator: PieceId | null;
  /** The NTC's Morale, its DRM and the highest DR that passes. */
  morale: number | null;
  drm: number;
  need: number | null;
  why: string | null;
}

/**
 * Every Set DC `side` owns, each with whether it may be detonated now (A23.7): its detonator and the NTC it needs, or the
 * engine's reason it may not. The owner's alone: the detonator is his record.
 */
export function setDcDetonations(env: QueryEnv, side: SideId): SetDcDetonation[] {
  return setDcRecords(env)
    .filter((r) => r.side === side)
    .map((r) => {
      const det = setDcDetonator(env, r);
      const live = det ? env.state.pieces[det] : undefined;
      const morale = live && live.loc.kind === 'hex' && (mmc(env, live) || smc(env, live)) ? ntcMorale(env, det!) : null;
      const drm = morale !== null ? ntcDrm(env, det!).drm : 0;
      return { dc: r.dc, loc: r.loc, detonator: det, morale, drm, need: morale !== null ? morale - drm : null, why: detonateIllegal(env, side, r.dc) };
    });
}

/**
 * Whether a detonation could be offered to `side` in Defensive First Fire at a stack moving in `loc`, on a public condition
 * (A12.1 footnote 18): an open (or revealed) Set DC of `side` there, or a Location where `side`'s special rule lets it hold a
 * hidden one. Never whether a hidden one is there, nor whether its detonator could detonate it.
 */
export function setDcOfferPublic(env: QueryEnv, side: SideId, loc: LocId): boolean {
  const viewer = otherSide(env.state, side);
  if (setDcRecords(env).some((r) => r.side === side && r.loc === loc && !!shownRecord(r, viewer))) return true;
  const p = setDcParams(env, side);
  return !!p?.hidden && setDcArea(env, side).includes(hexOfLoc(loc));
}

/** The attack of a detonated Set DC on its Location (A23.71): the DC alone, at no range, on the Location's targets. */
function detonationAttack(ctx: Ctx, r: SetDcRecord, det: PieceId, mode: FireMode): FireAttackCtx {
  const ms = mode === 'first' ? moveState(ctx) : undefined;
  const targets = ms ? firstFireTargetsAt(ctx, ms, r.loc).filter((u) => ctx.state.pieces[u]?.tags['wreck'] !== true) : fireTargetsAt(ctx, r.loc, r.side, true).map((p) => p.id);
  return {
    mode,
    side: r.side,
    target: r.loc,
    parts: [{ piece: r.dc, firer: r.dc, kind: 'sw', hex: hexOfLoc(r.loc), range: 0, dist: 0 }],
    targets: [...targets].sort(),
    hindrance: 0,
    ...(ms ? { moving: movingInfo(ctx, ms) } : {}),
    dcSet: { dc: r.dc, detonator: det },
  };
}

/** The Set DC's own effects of a Final KIA (A23.71, B26.51, B29.5, B30.31, B30.92), beside the attack on the units. */
function finalKiaEffects(ctx: Ctx, r: SetDcRecord) {
  const hex = hexOfLoc(r.loc);
  if (isGroundLoc(r.loc)) {
    const w = wireAt(ctx, hex);
    if (w && shownCounter(w, r.side)) removeWire(ctx, w, 'a Set DC: Final KIA (ASLRB B26.51, A23.7)');
    for (const c of roadblocks(ctx).filter((x) => x.hex === hex && !!shownCounter(x, r.side)).sort((a, b) => (a.id < b.id ? -1 : 1))) removeFortification(ctx, c.id, 'a Set DC in its Location: Final KIA (ASLRB B29.5)');
  }
  const pb = pillboxAt(ctx, hex);
  const inOrAt = pb && (isGroundLoc(r.loc) || parseLoc(r.loc).sub === 'pb');
  if (pb && inOrAt && pillboxKnownToSide(ctx, hex, r.side)) eliminatePillbox(ctx, pb, 'a Set DC: Final KIA, no TEM applied (ASLRB B30.92, A23.71)');
}

/** A detonation declared: the reveal, the NTC, the SW use, then (on a pass) the malfunction DR and the attack (A23.7, A23.71). */
export function resolveDetonation(ctx: Ctx, dc: PieceId, mode: FireMode) {
  const r = setDcRecordOf(ctx, dc)!;
  const det = setDcDetonator(ctx, r)!;
  const side = r.side;
  // A hidden Set DC is revealed by its detonation (A23.72), at its declaration.
  revealSetDc(ctx, dc, 'detonation');
  const from = locOf(ctx.state, pieceOf(ctx, det))!;
  const morale = ntcMorale(ctx, det);
  const { drm, explain } = ntcDrm(ctx, det);
  const ntc = ctx.roll(`Set DC NTC for ${det} (ASLRB A23.7)`);
  noteOriginalDr(ctx, ntc, 'TC', side, det);
  const passed = ntc.total + drm <= morale;
  ctx.emit(DC_DETONATE_EVENT, { dc, loc: r.loc, side, mode, detonator: det, from, dr: ntc.dice as [number, number], drm, morale, passed, explain } satisfies DcDetonateEvent);
  const results: Record<PieceId, IftResult> = {};
  let dice: [number, number] | null = null;
  if (passed) {
    const attack = detonationAttack(ctx, r, det, mode);
    const x = r.x ?? 12;
    const enemy = otherSide(ctx.state, side);
    const enemies = enemy ? personnelAt(ctx, r.loc, enemy).length : 0;
    const fp = attackFp(ctx, attack);
    const column = iftColumn(ctx, fp)!;
    const fullDrm = ctx.explain('fire.drm', { attack }, 0);
    const desperate = couldInflictNmc(ctx, fp, fullDrm.value, 0) ? attack.targets.filter((u) => ctx.state.pieces[u] && isBroken(pieceOf(ctx, u)) && !hasDm(pieceOf(ctx, u))) : [];
    for (const u of desperate) setTags(ctx, u, { [T.dm]: true });
    const roll = ctx.roll(`Set DC attack on ${r.loc} (ASLRB A23.71)`);
    noteOriginalDr(ctx, roll, 'IFT', side);
    dice = roll.dice as [number, number];
    if (roll.total + enemies >= x) {
      ctx.emit(DC_SET_MALFUNCTION_EVENT, { dc, loc: r.loc, dr: dice, enemies, x } satisfies DcSetMalfunctionEvent);
      ctx.proc<AttackResolvedFn>(FP.attackResolved)(ctx, { target: r.loc, by: 'dc', result: null, malfunctioned: true, originalDr: roll.total, side, dc: { form: 'set', loc: 'target' } });
      removeSetDc(ctx, dc, 'malfunctioned (ASLRB A23.7)');
    } else {
      const drmRes = discloseDrm(ctx, attack, column, roll.total, fullDrm);
      const final = roll.total + drmRes.value;
      const areaFound = ctx.query('fire.areaTargets', { attack }, [] as PieceId[]);
      const areaShown = areaFound.length ? ctx.query('fire.areaShown', { attack, targets: areaFound }, areaFound) : [];
      const areaFp = areaShown.length ? attackFp(ctx, { ...attack, vsConcealed: true }) : 0;
      ctx.emit('sk1.fire.attack', {
        attack: { mode, target: r.loc, parts: [dc], dcSet: { detonator: det } },
        from: [r.loc],
        fp,
        column,
        dr: dice,
        drm: drmRes.value,
        cowered: false,
        fpExplain: [{ id: 'asl.dcSet.fp', label: 'Set DC 36 FP (ASLRB A23.71)' }],
        ...(areaShown.length ? { area: { targets: areaShown, fp: areaFp, column: iftColumn(ctx, areaFp), fpExplain: [{ id: 'sk4.fp.vs-concealed', label: '½ Area Fire (concealed target)' }] } } : {}),
        explain: drmNotes(drmRes),
      });
      if (desperate.length) ctx.emit('sk1.fire.dm', { units: desperate });
      // Residual FP first, while its attack is whole: 12 (8 when all of it was Area Fire), never lowered by the -3 (A8.26).
      const allArea = attack.targets.length > 0 && attack.targets.every((u) => areaFound.includes(u));
      const decl: FireDeclaration = { units: [], sw: [dc], target: r.loc };
      leaveResidual(ctx, decl, mode, [{ attack: allArea ? { ...attack, vsConcealed: true } : attack, column, drmRes }], [], [], 0);
      // It has detonated: the DC leaves play before the Location's fate is settled (no rubble buries it again).
      removeSetDc(ctx, dc, 'detonated (ASLRB A23.7)');
      const ift = statics(ctx).tables.ift;
      const kia = ift(column, final).kind === 'KIA';
      // A Final KIA rubbles a building Location and the levels above it, no B24.11 dr (Q&A to A23.71): its occupants with it.
      const rubbled = kia && isBuildingLoc(ctx, r.loc);
      if (rubbled) rubbleLocation(ctx, r.loc, { by: 'dc' });
      else if (attack.targets.length) {
        ctx.proc<ApplyResultFn>(FP.applyResult)(ctx, attack, column, final, results);
        ctx.proc<FlushFn>(MP.flushLeaderLoss)(ctx);
      }
      ctx.proc<AttackResolvedFn>(FP.attackResolved)(ctx, {
        target: r.loc,
        by: 'dc',
        result: ift(column, final).kind,
        malfunctioned: false,
        originalResult: ift(column, roll.total).kind,
        originalDr: roll.total,
        from: hexOfLoc(r.loc),
        side,
        ...(rubbled ? { rubbled: true } : {}),
        dc: { form: 'set', loc: 'target' },
      });
      if (kia) finalKiaEffects(ctx, r);
    }
  }
  markDcUser(ctx, det, dc, mode);
  // The NTC is a SW use, pass or fail: a hero's one SW too (A15.23).
  const use: FireAttackCtx = { mode, side, target: r.loc, parts: [{ piece: dc, firer: det, kind: 'sw', hex: hexOfLoc(from), range: 6, dist: statics(ctx).map.distance(hexOfLoc(from), hexOfLoc(r.loc)) }], targets: [], hindrance: 0 };
  ctx.proc<FireResolvedFn>(FP.fireResolved)(ctx, { attack: use, mode, dr: null });
  ctx.proc<FlushFn>(MP.flushLeaderLoss)(ctx);
  void results;
}

/**
 * The Set DC destroyed by Random SW Destruction (A9.74, A23.72): an Indirect Fire or OVR attack's Final KIA in its Location
 * (`drm` -1 for a fully-tracked AFV's OVR, A9.74; `asl/vehicleOvr.ts`).
 */
export function setDcRandomDestruction(ctx: Ctx, loc: LocId, column: number, drm = 0) {
  for (const r of setDcRecords(ctx).filter((x) => x.loc === loc)) {
    if (ctx.state.pieces[r.dc]?.loc.kind !== 'hex') continue;
    const enemy = otherSide(ctx.state, r.side);
    const hidden = !shownRecord(r, enemy);
    const dr = ctx.roll(`Random SW Destruction dr for the Set DC in ${loc} (ASLRB A9.74)`, 1, hidden ? { secret: r.side } : undefined).total;
    const result = statics(ctx).tables.ift(column, dr + drm).kind;
    // A KIA eliminates it; so does a K, "eliminated if ... it has an X#" (A9.74).
    const destroyed = result === 'KIA' || result === 'K';
    ctx.emit(DC_SET_DESTRUCTION_EVENT, { dc: r.dc, loc, side: r.side, dr, column, result, destroyed, ...(hidden ? { hidden: true as const } : {}) } satisfies DcSetDestructionEvent);
    if (destroyed) removeSetDc(ctx, r.dc, 'Random SW Destruction (ASLRB A9.74, A23.72)');
  }
}

export const aslDcDetonateModule: RuleModule = {
  id: 'asl.dcDetonate',
  ref: 'ASLRB A23.7, A23.71, A23.72, A9.74',
  summary: 'A Set DC detonated: by its detonator 2-6 hexes away in LOS after a NTC, in a friendly fire phase or Defensive First Fire; 36 FP at -3, no TEM; malfunction; Random SW Destruction.',
  requires: ['asl.dcSet', 'asl.dcThrown', 'asl.rubble', 'asl.wire', 'asl.roadblocks', 'asl.pillboxes', 'sk1.movement', 'sk1.firePhases'],
  install(r) {
    r.event<DcDetonateEvent>({ type: DC_DETONATE_EVENT, apply() {} });
    r.event<DcSetMalfunctionEvent>({ type: DC_SET_MALFUNCTION_EVENT, apply() {} });
    r.event<DcSetDestructionEvent>({ type: DC_SET_DESTRUCTION_EVENT, apply() {} });

    r.action<DetonateAction>({
      type: 'fire.detonate',
      decisionKinds: [PHASE_DECISION, FIRST_FIRE],
      legal(env, d) {
        if (!detonationMode(env, d.owner, d)) return [];
        return setDcRecords(env)
          .filter((x) => x.side === d.owner && !detonateIllegal(env, d.owner, x.dc, d))
          .map((x) => ({ type: 'fire.detonate', dc: x.dc }) as DetonateAction);
      },
      validate: (env, a, d) => detonateIllegal(env, a.side, a.dc, d),
      resolve(ctx, a, d) {
        const mode = detonationMode(ctx, a.side, d)!;
        resolveDetonation(ctx, a.dc, mode);
        if (ctx.state.result) return;
        // The DC's shot at the expenditure (as a Thrown DC's): the detonator's own FP is not spent by it (A7.351).
        if (mode === 'first') finishDefensiveFire(ctx, [a.dc]);
        else {
          ctx.popDecision();
          askPhaseOwner(ctx, phaseOwner(ctx));
        }
      },
    });

    // The attack (A23.71): 36 FP, -3, no TEM, no Hindrance, no firer's DRM.
    r.contribute({
      id: 'asl.dcSet.fp',
      query: 'fire.partFp',
      layer: 0,
      ref: 'ASLRB A23.71',
      label: 'Set DC 36 FP (ASLRB A23.71)',
      when: ({ attack, part }) => attack.dcSet?.dc === part.piece,
      apply: () => 36,
    });
    r.contribute({ id: SET_DRM, query: 'fire.drm', ref: 'ASLRB A23.71', label: '-3 Set DC (ASLRB A23.71)', when: ({ attack }) => !!attack.dcSet, apply: (v) => v - 3 });
    for (const target of NO_DRM) r.suppress<'fire.drm'>({ id: `asl.dcSet.no.${target}`, query: 'fire.drm', target, ref: 'ASLRB A23.71, A23.1', label: 'a Set DC: no TEM or Hindrance (ASLRB A23.71)', when: ({ attack }) => !!attack.dcSet });
    for (const target of NO_UNIT_DRM) r.suppress<'fire.unitDrm'>({ id: `asl.dcSet.noUnit.${target}`, query: 'fire.unitDrm', target, ref: 'ASLRB A23.71', label: 'a Set DC: no TEM (ASLRB A23.71)', when: ({ attack }) => !!attack.dcSet });
    // "No TEM" takes away the entrenchment's +2 only: a unit already beneath it was not attacked between entering the hex and
    // entering the entrenchment, so it gets no FFMO (B27.42: "The FFMO penalty applies only if Defensive First Fire is announced
    // after the MF expenditure for entry of the hex and prior to the MF expenditure for entry of the foxhole"). The entrenchment's
    // own term carries that, so with it suppressed the FFMO is given back here (a pinned mover's FFMO is already gone, A7.83).
    r.contribute({
      id: 'asl.dcSet.entNoFfmo',
      query: 'fire.unitDrm',
      ref: 'ASLRB B27.42, A23.71',
      label: 'no FFMO beneath the entrenchment (ASLRB B27.42)',
      when: ({ attack, unit }, env) => !!attack.dcSet && isEntrenched(pieceOf(env, unit)) && ffmoApplies(env, attack) && !isPinned(pieceOf(env, unit)),
      // A hidden entrenchment is the firer's secret until claimed (A12.33), as its TEM is.
      secret: ({ attack, unit }, env) => {
        const p = env.state.pieces[unit];
        return p?.loc.kind === 'hex' && !entrenchmentKnownTo(env, p.loc.hex, attack.side);
      },
      apply: (v) => v + 1,
    });

    // A detonation's Defensive First Fire offer opens on a public condition only (A12.1 footnote 18).
    r.contribute({
      id: 'asl.dcSet.dffOffer',
      query: 'move.firstFireAvailable',
      layer: 900,
      ref: 'ASLRB A23.7, A12.1',
      apply: (v, { hex, side }, env) => v || setDcOfferPublic(env, side, hex),
    });

    // Random SW Destruction of a Set DC (A9.74, A23.72).
    r.procedure<AttackResolvedFn>(FP.attackResolved, (next) => (ctx, info) => {
      next?.(ctx, info);
      if (!info.indirect || info.result !== 'KIA' || info.rubbled || info.malfunctioned) return;
      setDcRandomDestruction(ctx, info.target, info.indirect.column);
    });

    // What each side sees: the detonator only where that side sees it; a hidden Set DC's destruction dr its owner's alone.
    r.redact({
      id: 'asl.dcDetonate.redact',
      events: [DC_DETONATE_EVENT, DC_SET_DESTRUCTION_EVENT],
      redactEvent(ev, viewer, env) {
        if (ev.type === DC_SET_DESTRUCTION_EVENT) {
          const p = ev.payload as DcSetDestructionEvent;
          return !p.hidden || p.side === viewer ? ev : null;
        }
        const p = ev.payload as DcDetonateEvent;
        const det = p.detonator ? env.state.pieces[p.detonator] : undefined;
        if (p.side === viewer || (det && isVisibleTo(env, det, viewer))) return ev;
        const { detonator: _d, from: _f, morale: _m, drm: _r, explain: _e, ...rest } = p;
        return { ...ev, payload: rest };
      },
    });
  },
};
