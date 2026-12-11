import type { Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { sideToward } from '../common/hexCorners';
import { adjacentLocs, hexOfLoc, isGroundLoc, locOf, type LocId } from '../common/location';
import { isVehicleDef, defOf, statics, swHeldBy } from '../common/pieces';
import { FP, afphMarker, ftVehicleTargets, opportunityFirer, swFiredEarlier, type FireAttackCtx, type FireDeclaration, type FireMode, type FireOutcome, type FireResolvedFn, type FireVoidedFn, type ResolveFireFn } from '../sk1/fire';
import { isFortified, revealFortified } from '../sk1/fortified';
import { P, type UnitFn } from '../sk1/morale';
import { T, fireMarker, inMelee, isBroken, isCx, isPinned, mmc, pieceOf, setTags, smc, sw } from '../sk1/status';
import { terrainOf } from '../sk1/terrain';
import { vehicle } from '../sk3/status';
import { FIRE_PROC, blazeAt, burnable, placeFlame, type KindleMolFn } from './fire';
import { isPrisoner, isUnarmedDef } from './prisoners';
import { ecDrm } from './wind';

/*
 * Molotov Cocktails (ASLRB A22.6, A22.61, A22.611, A22.6111, A22.62), against unarmored targets:
 * - Available only by special rule (`molotov`, params `{ side?, rule? }`; every side when `side` is left out) (A22.61; H1.25
 *   DYO is not in play). A MOL is no counter: an inherent SW of any Personnel unit of that side (A22.61): squads, HS, crews,
 *   leaders, heroes; used by an unpinned Good Order (or berserk) unit, never in CC, never by an Unarmed unit or a prisoner
 *   (A20.551, Index "Unarmed"; A7.8).
 * - Declared with a PBF/TPBF attack, the FG and target named first (A22.611): `FireDeclaration.mol` names the unit making the
 *   MOL Check. Not through an orchard hexside shared by two orchard hexes, nor a woods hexside shared by two connected woods
 *   hexes [EXC: across a road hexside vs a unit on the road]. Never in Subsequent First Fire or FPF, nor in Final Fire by a
 *   unit that made a check in Defensive First Fire (A22.611 and its Q&A: per unit).
 * - The MOL Check dr ≤ 3 (A22.611), +1 HS/crew, +2 SMC, +1 CX (A4.51), +1 vs a non-AFV; no leadership or heroic modifier
 *   (A22.62). It is a SW use (A22.611): the unit's SW for the phase (a squad fires no other SW; a HS, crew or SMC attacks with
 *   the MOL alone, A7.353, SW Chart note B), the hero's SW (A15.23), a Case C "?"-loss act (A12.141).
 * - A passed check adds 4 FP to the attack after every other FP modification, never itself modified (A22.611): even in Final
 *   Fire, TPBF, the AFPh or Area Fire. A failed check: a squad still attacks with its own FP (Mandatory FG); a HS, crew or SMC
 *   does not attack at all, and the rest of the FG goes on (A22.611). A SMC may attack alone without the FG of its Location.
 * - The coloured dr of the attack's Original IFT DR (A22.6111): a 6 breaks the thrower (a berserk one unaffected, Q&A to A15.42
 *   & A22.6111; a hero is wounded as any break makes him) and voids its FP and the MOL, the rest of the FG attacking on the same
 *   DR; a Flame goes into its Location. A 1 places a Flame in the target Location. Each only in Burnable Terrain; in a Fortified
 *   Building Location -1 to the white dr (B23.94 EXC MOL), in a non-building Location under adverse weather the EC DRM (B25.5),
 *   the Flame placed only on a Final white dr ≥ 1.
 * - Leadership applies to a FG with FP beyond the MOL's (A22.62), never to an attack whose only FP is the MOL's.
 */

export const MOLOTOV_MODULE = 'molotov';
export interface MolotovParams {
  /** The side with MOL capability; every side when left out. */
  side?: SideId;
  rule?: string;
}
/** The MOL Check dr's event (A22.611). */
export const MOL_CHECK_EVENT = 'asl.mol.check';
export interface MolCheckEvent {
  unit: PieceId;
  target: LocId;
  mode: FireMode;
  dr: number;
  drm: number;
  final: number;
  notes: string[];
  passed: boolean;
  /** What the MOL is for when not an attack on a non-AFV target: a predesignated AFV (A22.612), a Kindling attempt (A22.613). */
  use?: 'afv' | 'kindle';
  /** A failed check that leaves no attack: a HS, crew or SMC "may not attack at all" and no other unit fires with it (A22.611). */
  noAttack?: true;
}
/** The Original coloured dr's MOL effects (A22.6111). */
export const MOL_COLOURED_EVENT = 'asl.mol.coloured';
export interface MolColouredEvent {
  thrower: PieceId;
  target: LocId;
  colored: number;
  white: number;
  /** 6: the thrower breaks (unless berserk) and its FP and the MOL are voided; 1: a Flame may go into the target Location. */
  breaks: boolean;
  /** Where the Flame was tried, and its Final white dr. */
  flame: { loc: LocId; white: number; drm: number; explain: string[]; placed: boolean } | null;
}
/** A unit that made a MOL Check this phase: it uses no other SW in it (A22.611, A7.353); off as the phase ends. */
export const MOL_USED = 'molUsed';
/** A unit that made a MOL Check in Defensive First Fire: none in that Player Turn's Final Fire (A22.611); off as the DFPh ends. */
export const MOL_DFF = 'molDff';
/** A MOL Check passes on a Final dr ≤ 3 (A22.611). */
export const MOL_CHECK_NEED = 3;

/** Whether `side` has MOL capability (the `molotov` special rule; A22.61). */
export function molCapable(env: QueryEnv, side: SideId): boolean {
  return statics(env).scenario.ssr.some((s) => s.module === MOLOTOV_MODULE && ((s.params as MolotovParams | undefined)?.side ?? side) === side);
}

/** The MOL Check drm (A22.611; SW Chart Cases F–H; A4.51): HS/crew +1, SMC +2, CX +1, vs a non-AFV +1. */
export function molCheckDrm(env: QueryEnv, unit: PieceId, vsAfv: boolean): { drm: number; notes: string[] } {
  const p = pieceOf(env, unit);
  const notes: string[] = [];
  let drm = 0;
  const kind = mmc(env, p)?.kind;
  if (kind === 'hs' || kind === 'crew') {
    drm += 1;
    notes.push(`+1 ${kind === 'hs' ? 'half-squad' : 'crew'}`);
  } else if (smc(env, p)) {
    drm += 2;
    notes.push('+2 SMC');
  }
  if (isCx(p)) {
    drm += 1;
    notes.push('+1 CX');
  }
  if (!vsAfv) {
    drm += 1;
    notes.push('+1 vs non-AFV');
  }
  return { drm, notes };
}

/** The highest dr that passes the MOL Check with `drm` (0 or less: it cannot pass). */
export const molNeed = (drm: number) => MOL_CHECK_NEED - drm;

/**
 * Why `unit` may not make a MOL Check in this fire mode, whatever the target, or null (A22.61, A22.611, A7.8, A20.551): for
 * the declaration and for the thrower choice shown to a player.
 */
export function molThrowerIllegal(env: QueryEnv, unit: PieceId, mode: FireMode, side: SideId): string | null {
  if (!molCapable(env, side)) return 'This side has no Molotov Cocktails (ASLRB A22.61: by special rule only)';
  const p = env.state.pieces[unit];
  if (!p || p.side !== side) return `${unit} is not yours`;
  if (p.loc.kind !== 'hex') return `${unit} is not on the map`;
  if (isVehicleDef(defOf(env, p)) || !(mmc(env, p) || smc(env, p))) return 'Only a Personnel unit may use a MOL (ASLRB A22.61)';
  if (isPrisoner(p)) return 'A prisoner has no MOL (ASLRB A20.5)';
  if (isUnarmedDef(env, p)) return 'An Unarmed unit has no inherent SW, so no MOL (ASLRB A20.551)';
  if (isBroken(p) && p.tags['berserk'] !== true) return `${unit} is not in Good Order`;
  if (inMelee(env, locOf(env.state, p))) return 'A MOL cannot be used in Close Combat (ASLRB A22.61)';
  if (isPinned(p)) return 'A pinned unit cannot use a MOL (ASLRB A7.8)';
  if (mode === 'subsequentFirst' || mode === 'fpf') return 'A MOL Check cannot be made in Subsequent First Fire or FPF (ASLRB A22.611)';
  if (mode === 'bounding') return 'No MOL in Bounding First Fire';
  if (mode === 'final' && p.tags[MOL_DFF] === true) return `${unit} made a MOL Check in Defensive First Fire: none in Final Fire (ASLRB A22.611)`;
  if (p.tags[MOL_USED] === true || swFiredEarlier(env, unit, []) > 0 || weaponFiredThisPhase(env, unit, mode) || ((p.tags[T.swDestroyed] as number | undefined) ?? 0) > 0 || p.tags[T.mgHelped] === true || p.tags['heroSw'] === true) {
    return `${unit} has used a SW this phase: a MOL Check is a SW use (ASLRB A22.611, A7.353)`;
  }
  const m = fireMarker(p);
  if (mode === 'prep' && m) return `${unit} has already fired this Player Turn`;
  if (mode === 'advancing' && m && m !== 'opp') return `${unit} has already fired this Player Turn`;
  if (mode === 'first' && m) return `${unit} is already marked ${m === 'first' ? 'First' : 'Final'} Fire`;
  if (mode === 'final' && m === 'final') return `${unit} is marked Final Fire`;
  return null;
}

/**
 * Whether a weapon `unit` holds has fired in this fire phase outside the Fire Group log (an ordnance SW: a mortar, ATR or LATW,
 * SK4 4.4; ASLRB A7.35): its fire marker is this phase's, or it kept ROF. A PF check counts through `swDestroyed`.
 */
function weaponFiredThisPhase(env: QueryEnv, unit: PieceId, mode: FireMode): boolean {
  // A weapon it fired this phase and no longer holds (removed on its X#, say): the unit's `firedSwAs` is this phase's marker.
  const as = env.state.pieces[unit]?.tags[T.firedSwAs];
  if (env.state.pieces[unit]?.tags[T.firedSw] === true && as !== undefined && as === (mode === 'prep' ? 'prep' : mode === 'advancing' ? afphMarker(env, unit) : mode === 'final' ? 'final' : 'first')) return true;
  return swHeldBy(env.state, unit).some((w) => {
    if (w.tags[T.rofFired] !== undefined) return true;
    const m = fireMarker(w);
    if (!m) return false;
    switch (mode) {
      case 'prep':
        return m === 'prep';
      case 'advancing':
        return m === 'adv' || (m === 'prep' && opportunityFirer(env, w.id));
      case 'first':
      case 'subsequentFirst':
      case 'fpf':
        return m === 'first' || m === 'final';
      default:
        return m === 'final';
    }
  });
}

/** Why `unit`'s use of another SW is refused after its MOL Check this phase (ASLRB A22.611, A7.353), or null. */
const molUsedBar = (env: QueryEnv, unit: PieceId | undefined): string | null =>
  unit !== undefined && env.state.pieces[unit]?.tags[MOL_USED] === true ? `${unit} made a MOL Check this phase and may use no other SW (ASLRB A22.611, A7.353)` : null;

/** Whether two woods hexes are "connected": the woods depiction crosses their common hexside (Q&A to A22.611). */
function woodsConnected(env: QueryEnv, a: HexId, b: HexId): boolean {
  const map = statics(env).map;
  const ka = sideToward(map, a, b);
  const kb = sideToward(map, b, a);
  if (ka === null || kb === null) return false;
  // `bypassSides` marks a hexside the hex's obstacle depiction does not reach (A4.3): connected when it reaches it from both.
  const open = (h: HexId, k: number) => ((map.bypassSides?.(h) ?? 0) & (1 << k)) !== 0;
  return !open(a, ka) && !open(b, kb);
}

/**
 * Why a MOL cannot be thrown from `from` into `target` across their hexside, or null (A22.611): an orchard hexside shared by
 * two orchard hexes, or a woods hexside shared by two connected woods hexes, unless across a road hexside at a unit on the
 * road. Within one hex (TPBF, the level above or below) no hexside is crossed.
 */
export function molHexsideIllegal(env: QueryEnv, from: LocId, target: LocId): string | null {
  const a = hexOfLoc(from);
  const b = hexOfLoc(target);
  if (a === b) return null;
  const ta = terrainOf(env, a).id;
  const tb = terrainOf(env, b).id;
  const kind = ta === 'orchard' && tb === 'orchard' ? 'orchard' : ta === 'woods' && tb === 'woods' && woodsConnected(env, a, b) ? 'woods' : null;
  if (!kind) return null;
  if (statics(env).map.roadHexside?.(a, b) && isGroundLoc(from) && isGroundLoc(target)) return null;
  return kind === 'orchard'
    ? 'A MOL cannot be thrown through an orchard hexside shared by two orchard hexes (ASLRB A22.611)'
    : 'A MOL cannot be thrown through a woods hexside shared by two connected woods hexes (ASLRB A22.611)';
}

const vehicleOf = (env: QueryEnv, id: PieceId) => vehicle(env, pieceOf(env, id));
const kindOf = (env: QueryEnv, p: Piece): 'squad' | 'hs' | 'crew' | 'smc' => (smc(env, p) ? 'smc' : (mmc(env, p)!.kind as 'squad' | 'hs' | 'crew'));
const holderOf = (env: QueryEnv, w: PieceId): PieceId | undefined => {
  const l = env.state.pieces[w]?.loc;
  return l?.kind === 'held' ? l.by : undefined;
};

/** Why a declaration with a MOL Check may not be made, or null (A22.61, A22.611, A22.62, A7.353, A7.55). */
export function molIllegal(env: QueryEnv, decl: FireDeclaration, mode: FireMode, side: SideId): string | null {
  const id = decl.mol!;
  const why = molThrowerIllegal(env, id, mode, side);
  if (why) return why;
  const p = pieceOf(env, id);
  const from = locOf(env.state, p)!;
  if (decl.spray !== undefined) return 'A MOL attacks the one announced target: no Spraying Fire (ASLRB A22.611)';
  if (decl.fireLane?.length) return 'A MOL attack lays no Fire Lane (ASLRB A22.611)';
  if (decl.sw.some((w) => sw(env, pieceOf(env, w))?.type === 'FT')) return 'A FT may not combine with any other attack (ASLRB A22.31)';
  // PBF or TPBF only (A22.611; A7.22: no Long Range for a MOL): the ADJACENT Locations, the level above or below included.
  if (decl.target === from) {
    if (!env.query('fire.ownLocation', { target: from, side, firer: id }, false)) return 'No enemy unit to attack in its own Location';
  } else if (!adjacentLocs(env, from).includes(decl.target)) {
    return 'A MOL is thrown only in a PBF or TPBF attack: at an ADJACENT Location or its own (ASLRB A22.611)';
  }
  const hexside = molHexsideIllegal(env, from, decl.target);
  if (hexside) return hexside;
  const need = molNeed(molCheckDrm(env, id, !!decl.vsVehicle).drm);
  if (need < 1) return `${id} cannot pass the MOL Check against this target: it needs dr ≤ ${need} (ASLRB A22.611)`;
  const kind = kindOf(env, p);
  const ownSw = decl.sw.filter((w) => holderOf(env, w) === id);
  if (kind === 'squad') {
    if (!decl.units.includes(id)) return 'A squad making a MOL Check must add its own FP (ASLRB A22.611, A7.55)';
    if (ownSw.length) return 'A squad making a MOL Check may not fire any other SW (ASLRB A22.611)';
  } else {
    const who = kind === 'hs' ? 'half-squad' : kind === 'crew' ? 'crew' : 'SMC';
    if (decl.units.includes(id)) return `A ${who} making a MOL Check attacks with the MOL alone, at the cost of its own FP (ASLRB A7.353; SW Chart note B)`;
    if (ownSw.length) return `A ${who} making a MOL Check may use no other SW (ASLRB A7.353)`;
    if (kind === 'smc' && (decl.directors ?? []).includes(id)) return 'A leader using a SW cannot direct fire';
  }
  // "Leadership modifiers ... do apply to any FG attack containing more than four FP factors from a MOL" (A22.62): never to
  // an attack whose only FP is the MOL's.
  if ((decl.directors ?? []).length && decl.sw.length === 0 && decl.units.length === 0) {
    return 'Leadership does not modify an attack whose only FP is the MOL (ASLRB A22.62)';
  }
  return null;
}

/**
 * A Flame from a MOL's coloured dr (A22.6111) in `loc`: only in Burnable Terrain and not where a Blaze is; the white dr -1 in a
 * Fortified Building Location (B23.94 EXC MOL; secret until it decides, then revealed) and plus the EC DRM in a non-building
 * Location under adverse weather (B25.5: the negative ones; Dry and Very Dry stop no Flame), placed on a Final white dr ≥ 1.
 */
export function placeMolFlame(ctx: Ctx, loc: LocId, white: number): MolColouredEvent['flame'] {
  if (!burnable(ctx, loc) || blazeAt(ctx, loc)) return null;
  const building = terrainOf(ctx, loc).id.startsWith('building');
  const ec = building ? 0 : Math.min(0, ecDrm(ctx));
  const fort = isFortified(ctx, loc) ? -1 : 0;
  const placed = white + ec + fort >= 1;
  const decides = !!fort && placed !== white + ec >= 1;
  if (decides) revealFortified(ctx, loc, 'fire');
  const explain = [...(ec ? [`EC ${ec}`] : []), ...(decides ? ['-1 Fortified Building (ASLRB B23.94)'] : [])];
  if (placed) placeFlame(ctx, loc, { kindledBy: null, source: 'mol' });
  return { loc, white, drm: ec + (decides ? fort : 0), explain, placed };
}

/** A thrower dropped from the attack (a failed HS, crew or SMC) has still used its SW and fired (A22.611, A7.353). */
function markThrower(ctx: Ctx, unit: PieceId, mode: FireMode) {
  const p = pieceOf(ctx, unit);
  const marker = mode === 'prep' ? 'prep' : mode === 'advancing' ? afphMarker(ctx, unit) : mode === 'first' ? 'first' : 'final';
  const kind = mmc(ctx, p)?.kind;
  setTags(ctx, unit, {
    [T.fire]: marker,
    ...(p.tags[T.firedSw] !== true ? { [T.firedSw]: true, [T.firedSwAs]: marker } : {}),
    ...(kind === 'hs' || kind === 'crew' ? { [T.ownFpForfeit]: true } : {}),
  });
}

const NO_ATTACK: FireOutcome = { column: null, dr: null, cowered: false, results: {}, rofKept: [], malfunctioned: [], residualFp: 0 };

export const aslMolotovModule: RuleModule = {
  id: 'asl.molotov',
  ref: 'ASLRB A22.6, A22.61, A22.611, A22.6111, A22.62',
  summary: 'Molotov Cocktails by special rule: the MOL Check, the 4 FP added to a PBF/TPBF attack, the coloured dr.',
  requires: ['sk1.fire', 'asl.fire'],
  install(r) {
    r.event<MolCheckEvent>({ type: MOL_CHECK_EVENT, apply() {} });
    r.event<MolColouredEvent>({ type: MOL_COLOURED_EVENT, apply() {} });

    r.contribute({ id: 'asl.mol.illegal', query: 'fire.molIllegal', ref: 'ASLRB A22.611', apply: (_v, { decl, mode, side }, env) => molIllegal(env, decl, mode, side) });
    // What a player (and random play) is offered: the stack's attack with each unit's MOL Check, and a HS's, crew's or SMC's
    // alone; a leader alone next to a moving stack is thereby a possible Defensive First Firer (A22.611, A8.1).
    r.contribute({
      id: 'asl.mol.variants',
      query: 'fire.molVariants',
      ref: 'ASLRB A22.611',
      apply(v, { base, stack, mode, side }, env) {
        if (!molCapable(env, side) || base.spray !== undefined || base.sw.some((w) => sw(env, pieceOf(env, w))?.type === 'FT')) return v;
        const mine: FireDeclaration[] = [];
        for (const id of stack) {
          if (molThrowerIllegal(env, id, mode, side)) continue;
          const p = pieceOf(env, id);
          const sws = base.sw.filter((w) => holderOf(env, w) !== id);
          if (kindOf(env, p) === 'squad') mine.push({ ...base, units: [...new Set([...base.units, id])].sort(), sw: sws, mol: id });
          else {
            const units = base.units.filter((u) => u !== id);
            if (units.length + sws.length) mine.push({ ...base, units, sw: sws, mol: id });
            mine.push({ units: [], sw: [], target: base.target, mol: id });
          }
        }
        // Each also at every AFV there the side may predesignate (A22.612): one it sees, or a 5/8" "?" (Q&A to A22.34).
        const afvs = mine.length ? ftVehicleTargets(env, base.target, side).filter((id) => !env.state.pieces[id] || !vehicleOf(env, id)?.unarmored) : [];
        return [...v, ...mine, ...mine.flatMap((d) => afvs.map((a) => ({ ...d, vsVehicle: a })))];
      },
    });
    // "A squad that makes a MOL Check may not fire any other SW" (A22.611); a HS, crew or SMC has used its one (A7.353).
    r.contribute({
      id: 'asl.mol.noOtherSw',
      query: 'fire.illegal',
      ref: 'ASLRB A22.611, A7.353',
      layer: 40,
      apply(v, { decl }, env) {
        if (v) return v;
        const used = decl.sw.map((w) => holderOf(env, w)).find((h) => !!h && env.state.pieces[h]?.tags[MOL_USED] === true);
        return used ? `${used} made a MOL Check this phase and may fire no other SW (ASLRB A22.611)` : null;
      },
    });
    // The same for the SW fired outside the IFT: an ordnance SW (a mortar, ATR or LATW) and a Panzerfaust check (A22.611; the
    // MOL Check is the unit's SW use, A7.353; SK4 4.4.2: a PF check is a SW use).
    r.contribute({ id: 'asl.mol.noOrdnanceSw', query: 'ordnance.weaponIllegal', ref: 'ASLRB A22.611, A7.353', apply: (v, { weapon }, env) => v ?? molUsedBar(env, holderOf(env, weapon)) });
    r.contribute({ id: 'asl.mol.noOrdnanceShot', query: 'ordnance.illegal', ref: 'ASLRB A22.611, A7.353', apply: (v, { shot }, env) => v ?? molUsedBar(env, holderOf(env, shot.weapon)) });
    r.contribute({ id: 'asl.mol.noPf', query: 'pf.unitIllegal', ref: 'ASLRB A22.611, A7.353', apply: (v, { unit }, env) => v ?? molUsedBar(env, unit) });

    // The MOL Check, before the attack it is declared with (A22.611): one action, nothing chosen after the dr.
    r.procedure<ResolveFireFn>(FP.resolve, (next) => (ctx, decl, mode, opts) => {
      if (decl.mol === undefined) return next!(ctx, decl, mode, opts);
      const unit = decl.mol;
      const { drm, notes } = molCheckDrm(ctx, unit, !!decl.vsVehicle);
      const dr = ctx.roll(`MOL Check ${unit}: dr ≤ ${molNeed(drm)}`, 1).total;
      const passed = dr + drm <= MOL_CHECK_NEED;
      const { mol: _mol, ...rest } = decl;
      const p = pieceOf(ctx, unit);
      const noAttack = !passed && kindOf(ctx, p) !== 'squad' && rest.units.length + rest.sw.length === 0;
      ctx.emit(MOL_CHECK_EVENT, { unit, target: decl.target, mode, dr, drm, final: dr + drm, notes, passed, ...(decl.vsVehicle ? { use: 'afv' as const } : {}), ...(noAttack ? { noAttack: true as const } : {}) } satisfies MolCheckEvent);
      setTags(ctx, unit, { [MOL_USED]: true, ...(mode === 'first' ? { [MOL_DFF]: true } : {}) });
      if (passed) return next!(ctx, decl, mode, opts);
      if (kindOf(ctx, p) === 'squad') {
        // The squad still attacks with its own FP, the MOL Check its SW use (A22.611).
        setTags(ctx, unit, { ...(p.tags[T.firedSw] !== true ? { [T.firedSw]: true, [T.firedSwAs]: mode === 'prep' ? 'prep' : mode === 'advancing' ? afphMarker(ctx, unit) : mode === 'first' ? 'first' : 'final' } : {}) });
        return next!(ctx, rest, mode, opts);
      }
      // A HS, crew or SMC that fails "may not attack at all"; the rest of its FG still attacks (A22.611).
      markThrower(ctx, unit, mode);
      if (rest.units.length + rest.sw.length === 0) return NO_ATTACK;
      return next!(ctx, rest, mode, opts);
    });

    // A coloured 6 voids the thrower's FP and the MOL before the attack is resolved on the same DR (A22.6111).
    r.procedure<FireVoidedFn>(FP.voided, (next) => (ctx, attack: FireAttackCtx, dice) => {
      const out = next!(ctx, attack, dice);
      return attack.mol !== undefined && dice[1] === 6 && attack.parts.some((p) => p.kind === 'mol') ? [...out, attack.mol] : out;
    });

    // The thrower's break and the Flames, once the attack is resolved (A22.6111; the EX: TPBF, one Flame in the one Location).
    r.procedure<FireResolvedFn>(FP.fireResolved, (next) => (ctx, info) => {
      next?.(ctx, info);
      const thrower = info.attack.mol;
      if (thrower === undefined || !info.dr || !info.attack.parts.some((p) => p.kind === 'mol')) return;
      const [white, colored] = info.dr;
      if (colored !== 6 && colored !== 1) return;
      const p = ctx.state.pieces[thrower];
      const from = p ? locOf(ctx.state, p) : null;
      const breaks = colored === 6;
      const flameLoc = breaks ? from : info.attack.target;
      const flame = flameLoc ? placeMolFlame(ctx, flameLoc, white) : null;
      ctx.emit(MOL_COLOURED_EVENT, { thrower, target: info.attack.target, colored, white, breaks: breaks && !!p && p.tags['berserk'] !== true, flame } satisfies MolColouredEvent);
      // A berserk thrower suffers no Casualty Reduction (Q&A to A15.42 & A22.6111): it is unaffected.
      if (breaks && p && p.loc.kind === 'hex' && !isBroken(p) && p.tags['berserk'] !== true) ctx.proc<UnitFn>(P.breakUnit)(ctx, thrower, 'MOL thrower: coloured dr 6 (ASLRB A22.6111)');
    });

    // A22.613: "Any Infantry unit with a MOL (ascertained by making the MOL Check dr of 22.611) may add +2 to its Kindling
    // Attempt DR (B25.11). Unlike the other uses of a MOL, [its] user is in no jeopardy of breaking": the check's drm are
    // A22.611's, "+1 vs non-AFV" included (the EX: a squad passes on ≤ 2), so a SMC kindling alone can never pass; no
    // coloured dr; a failed check still kindles, with no DRM (the EX; Q&A [VFTT 27 Feb 1999] to A22.611 & B25.11: a HS too).
    r.contribute({
      id: 'asl.mol.kindleIllegal',
      query: 'fire.kindleMolIllegal',
      ref: 'ASLRB A22.613',
      apply(_v, { unit, side }, env) {
        const why = molThrowerIllegal(env, unit, 'prep', side);
        if (why) return why;
        const need = molNeed(molCheckDrm(env, unit, false).drm);
        return need < 1 ? `${unit} cannot pass the MOL Check: it needs dr ≤ ${need} (ASLRB A22.611, A22.613)` : null;
      },
    });
    r.procedure<KindleMolFn>(FIRE_PROC.kindleMol, () => (ctx, unit, loc) => {
      const { drm, notes } = molCheckDrm(ctx, unit, false);
      const dr = ctx.roll(`MOL Check ${unit} (Kindling): dr ≤ ${molNeed(drm)}`, 1).total;
      const passed = dr + drm <= MOL_CHECK_NEED;
      ctx.emit(MOL_CHECK_EVENT, { unit, target: loc, mode: 'prep', dr, drm, final: dr + drm, notes, passed, use: 'kindle' } satisfies MolCheckEvent);
      setTags(ctx, unit, { [MOL_USED]: true });
      return passed;
    });
    r.contribute({ id: 'asl.mol.kindleDrm', query: 'fire.kindlingDrm', ref: 'ASLRB A22.613', label: '+2 MOL (ASLRB A22.613)', when: ({ mol }) => !!mol, apply: (v) => v + 2 });

    r.on<{ phase: string }>({
      id: 'asl.mol.phaseEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        for (const p of Object.values(ctx.state.pieces).sort((a, b) => (a.id < b.id ? -1 : 1))) {
          const clear = { ...(p.tags[MOL_USED] !== undefined ? { [MOL_USED]: null } : {}), ...(p.tags[MOL_DFF] !== undefined && ev.payload.phase === 'DFPh' ? { [MOL_DFF]: null } : {}) };
          if (Object.keys(clear).length) setTags(ctx, p.id, clear);
        }
      },
    });
  },
};

/** The SSR entry of the `molotov` special rule: the capability itself is read from the scenario (`molCapable`). */
export const molotovSsrModule: RuleModule = {
  id: 'ssr.molotov',
  ref: 'ASLRB A22.61',
  summary: 'A side (or every side) has Molotov Cocktail capability (special rule).',
  install() {},
};

/** One unit's place in the choice of who throws a MOL (Q1: handles on the map), with its need or the reason it cannot. */
export interface MolThrowerChoice {
  unit: PieceId;
  /** The declaration made if this unit throws. */
  decl: FireDeclaration;
  /** The highest MOL Check dr that passes (A22.611). */
  need: number;
  /** Why this unit cannot throw in this attack, or null. */
  why: string | null;
}

/**
 * Who may throw the MOL in an attack (A22.611): every Personnel unit of `side` in the firing Locations of `base` (the FG and
 * its target, without `mol`; its directing leaders' Locations and those of the units in `also`, the ones the player picked,
 * count too), each with the declaration its throw makes (a squad adds its own FP; a HS, crew or SMC leaves its own out, and a
 * leader who throws directs no fire, A7.353) and its need, or the engine's refusal. One enabled choice is used at once; with
 * several the player picks.
 */
export function molThrowerChoices(env: QueryEnv, base: FireDeclaration, mode: FireMode, side: SideId, moving?: PieceId[], also: PieceId[] = []): MolThrowerChoice[] {
  const { mol: _mol, ...plain } = base;
  const firers = [...plain.units, ...plain.sw.map((w) => holderOf(env, w)).filter((h): h is PieceId => !!h), ...(plain.directors ?? []), ...also.filter((id) => env.state.pieces[id]?.side === side)];
  const locs = new Set(firers.map((id) => locOf(env.state, pieceOf(env, id))).filter((l): l is LocId => !!l));
  const candidates = Object.values(env.state.pieces)
    .filter((p) => p.side === side && p.loc.kind === 'hex' && (mmc(env, p) || smc(env, p)) && locs.has(locOf(env.state, p)!))
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  return candidates.map((p) => {
    const sws = plain.sw.filter((w) => holderOf(env, w) !== p.id);
    const { directors: ds, ...noDirectors } = plain;
    const directors = (ds ?? []).filter((d) => d !== p.id);
    const rest: FireDeclaration = directors.length ? { ...noDirectors, directors } : noDirectors;
    const decl: FireDeclaration = kindOf(env, p) === 'squad' ? { ...rest, units: [...new Set([...plain.units, p.id])].sort(), sw: sws, mol: p.id } : { ...rest, units: plain.units.filter((u) => u !== p.id), sw: sws, mol: p.id };
    const need = molNeed(molCheckDrm(env, p.id, !!plain.vsVehicle).drm);
    const why = env.query('fire.illegal', { decl, mode, side, ...(moving ? { moving } : {}) }, null);
    return { unit: p.id, decl, need, why };
  });
}
