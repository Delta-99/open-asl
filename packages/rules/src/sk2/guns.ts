import type { Ctx, Decision, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, hexOf, isPersonnelDef, defOf, otherSide, personnelAt, personnelInHex, statics } from '../common/pieces';
import { hexOfLoc, isGroundLoc, locOf, type LocId } from '../common/location';
import { PHASE_DECISION, askPhaseOwner } from '../common/turn';
import { scenarioRuleset, type VictoryCondition } from '../common/statics';
import type { FireAttackCtx } from '../sk1/fire';
import { SETUP_PLACED, achieved, isImmediate, setupGeography, type SetupAction, type SetupPlacedFn } from '../sk1/scenario';
import { phaseOwner } from '../sk1/firePhases';
import { T, fireMarker, gun, gunHeldBy, isGoodOrder, isPinned, mmc, pieceOf, setTags } from '../sk1/status';
import { hasFeature, terrainOf } from '../sk1/terrain';
import { SPINES, inCoveredArc, nearestSpine, spineChange } from './arc';
import { T2, caTurnedIllegal, coveredArc, firePhaseKey, gunHex, gunManner, gunsOf, isEmplaced, isHidden, acqClearOf } from './status';

/*
 * Guns (SK4 1.2.6, 6.0): the state a Gun carries beyond a SW's: its Covered Arc, Emplacement and
 * Hidden Initial Placement at setup, capture, and the victory conditions cards write about Guns.
 * Firing them is `sk2.ordnance`; moving them `sk2.manhandle`.
 */

declare module '@asl/engine' {
  interface QueryCatalog {
    /** Why a Gun may not set up in a Location, given the Starter Kit's answer as the default (null: it may). */
    'gun.setupIllegal': { ctx: { gun: PieceId; loc: LocId }; value: string | null };
    /** Why a Gun may not change its Covered Arc now (without firing), or null. */
    'gun.canChangeCa': { ctx: { gun: PieceId }; value: string | null };
    /** Whether a Gun set up in `hex` may use Hidden Initial Placement (SK4 6.4). */
    'hip.allowed': { ctx: { gun: PieceId; hex: HexId; holder?: PieceId }; value: boolean };
    /**
     * The gunshield DRM a Gun's manning unit adds to the IFT DR of `attack`, given the Starter Kit's answer (SK4 6.6) as the
     * default. Full ASL reads it from ASLRB C11.5 (Indirect Fire, attacks from the Gun's own hex, Direct Hits).
     */
    'gun.shieldDrm': { ctx: { unit: PieceId; attack: FireAttackCtx }; value: number };
  }
}

export type ChangeCaAction = { type: 'gun.changeCa'; gun: PieceId; ca: number };

/** Who may fire now: the phase owner of a fire phase. */
const firePhase = (env: QueryEnv) => env.state.phase === 'PFPh' || env.state.phase === 'DFPh' || env.state.phase === 'AFPh';

/** Why a Gun cannot change its CA (SK4 3.2.4: only at the end of a friendly fire phase, if it could still fire normally). */
export function caChangeIllegal(env: QueryEnv, gunId: PieceId, side: SideId): string | null {
  const g = env.state.pieces[gunId];
  if (!g || !gun(env, g)) return 'Not a Gun';
  if (g.side !== side) return 'Not your Gun';
  if (!firePhase(env) || phaseOwner(env) !== side) return 'A Covered Arc can only be changed in your own fire phase';
  const manner = gunManner(env, g);
  if (!manner || !(mmc(env, manner) || env.query('gun.smcMans', { gun: g.id, unit: manner.id }, false))) return 'The Gun is not manned';
  if (!isGoodOrder(env, manner) || isPinned(manner)) return 'A pinned or broken unit cannot change a Covered Arc';
  // An Opportunity Firer's Gun "cannot change its CA until actually resolving its To Hit attempt during the AFPh" (ASLRB A7.25).
  if (fireMarker(g) === 'opp' || fireMarker(manner) === 'opp') return 'Opportunity Fire: the CA turns only with the AFPh shot (ASLRB A7.25)';
  if (fireMarker(g) || g.tags[T2.intensive]) return 'The Gun has fired this phase';
  if (fireMarker(manner)) return 'The manning unit has fired its inherent FP';
  if (g.tags[T2.caLocked]) return 'The Covered Arc has already been changed this Player Turn';
  return null;
}

/**
 * The positive TEM of `hex` an attack is subject to. A Mortar Air Burst replaces the woods TEM with a -1 (SK4 1.1.1;
 * ASLRB B13.3), so against it the hex has no positive TEM for Emplacement or a Gunshield to be chosen against: the -1
 * applies on top of either (SK4 6.3: "The negative DRM from an Air Burst does apply cumulatively with Emplacement TEM";
 * ASLRB B13.3 "always applicable", C11.5 the choice is against positive TEM only).
 */
function positiveTem(env: QueryEnv, hex: HexId, attack?: Pick<FireAttackCtx, 'ordnance'>): number {
  if (attack?.ordnance?.airBurst) return 0;
  return Math.max(0, env.query('hex.tem', { hex }, 0));
}

/**
 * Emplacement TEM (SK4 6.3) a crew manning an emplaced Gun gets on top of the hex's own: the better of the two, never
 * both. Under an Air Burst it is the whole +2 (with the -1 Air Burst beside it).
 */
export function emplacementDrm(env: QueryEnv, unit: PieceId, attack?: Pick<FireAttackCtx, 'ordnance'>): number {
  const p = env.state.pieces[unit];
  if (!p || mmc(env, p)?.kind !== 'crew') return 0;
  const g = gunHeldBy(env, unit);
  if (!g || !isEmplaced(g)) return 0;
  const hex = hexOf(env.state, p);
  if (!hex) return 0;
  return Math.max(0, 2 - positiveTem(env, hex, attack));
}

/**
 * The Emplacement TEM's label. Where the hex has TEM of its own, Emplacement only tops it up to +2 (SK4 6.3: one or the other,
 * never both), and the label says so, as "+1" alone reads as the smaller of the two.
 */
export function emplacementLabel(env: QueryEnv, hex: HexId | undefined, n: number): string {
  const tem = hex ? env.query('hex.tem', { hex }, 0) : 0;
  return tem > 0 && n < 2 ? `+${n} Emplacement TEM (+2 in place of the +${tem} TEM)` : `+${n} Emplacement TEM`;
}

/**
 * Gunshield (SK4 6.6): +2 to the IFT DR for the Good Order crew of an AT/INF Gun against attacks
 * through the Gun's Covered Arc (not while manhandling), "+1 vs Mortar fire; 0 vs FT"; never on top of
 * other TEM, but on top of TEM that went on an ordnance To Hit DR. Full ASL gives the same +1 against
 * Indirect Fire (ASLRB C11.4, C11.5), which mortar fire is (C.1).
 */
export function gunshieldDrm(env: QueryEnv, unit: PieceId, attack: FireAttackCtx): number {
  return env.query('gun.shieldDrm', { unit, attack }, skGunshieldDrm(env, unit, attack));
}

function skGunshieldDrm(env: QueryEnv, unit: PieceId, attack: FireAttackCtx): number {
  const p = env.state.pieces[unit];
  if (!p || mmc(env, p)?.kind !== 'crew' || !isGoodOrder(env, p) || p.tags[T2.hazardous]) return 0;
  const g = gunHeldBy(env, unit);
  if (!g || !gun(env, g)!.gunshield) return 0;
  const map = statics(env).map;
  const hex = hexOf(env.state, p);
  if (!hex || attack.parts.length === 0) return 0;
  const through = attack.parts.every((part) => inCoveredArc(map.hex(hex)!.cube, coveredArc(g), map.hex(part.hex)!.cube));
  if (!through) return 0;
  if (attack.parts.some((part) => part.kind === 'sw' && defOf(env, pieceOf(env, part.piece)).kind === 'sw' && (defOf(env, pieceOf(env, part.piece)) as { type?: string }).type === 'FT')) return 0;
  // Full ASL: nor a FG made only of units attacking from outside the CA "and/or using MOL" (ASLRB C11.51; the C7.34 chart note:
  // "Gunshield is NA to FT/MOL-'only' attack"). Every part here is inside the CA, so it is NA when all are the MOL thrower's.
  if (attack.mol !== undefined && attack.parts.every((part) => part.firer === attack.mol)) return 0;
  const shield = attack.parts.some((part) => isMortarPiece(env, part.piece)) ? 1 : 2;
  if (attack.ordnance?.targetType === 'ITT') return shield;
  return Math.max(0, shield - positiveTem(env, hex, attack) - emplacementDrm(env, unit, attack));
}

/** A Mortar, Gun or SW (SK4 6.9). */
function isMortarPiece(env: QueryEnv, piece: PieceId): boolean {
  const p = env.state.pieces[piece];
  if (!p) return false;
  const d = defOf(env, p) as { kind: string; type?: string };
  return (d.kind === 'sw' || d.kind === 'gun') && d.type === 'MTR';
}

/** The Emplacement TEM an ordnance To Hit DR takes against a hex holding an emplaced Gun's crew (SK4 6.3 example). */
export function emplacementThDrm(env: QueryEnv, hex: HexId, side: SideId): number {
  let best = 0;
  for (const p of personnelAt(env, hex, otherSide(env.state, side))) best = Math.max(best, emplacementDrm(env, p.id));
  return best;
}

/** The Guns a victory condition is about: `of`'s Guns of the listed defs (all its Guns by default), captured ones included. */
export function victoryGuns(env: QueryEnv, vc: Extract<VictoryCondition, { kind: 'gunsEliminatedOrCaptured' | 'occupyGunHexes' }>) {
  // A captured Gun has changed side: find Guns by their counter nationality and original owner.
  const ownerNats = new Set(
    (statics(env).scenario.sides.find((s) => s.side === vc.of)?.nationalities ?? [statics(env).scenario.sides.find((s) => s.side === vc.of)?.nationality]).filter(Boolean),
  );
  return Object.values(env.state.pieces)
    .filter((p) => gun(env, p) && ownerNats.has(defOf(env, p).nationality) && (!vc.defs || vc.defs.includes(p.defId)))
    .sort(byId);
}

function gunVictory(env: QueryEnv, vc: VictoryCondition): boolean | null {
  if (vc.kind === 'gunsEliminatedOrCaptured') {
    const guns = victoryGuns(env, vc);
    if (guns.length === 0) return false;
    return guns.every((g) => g.loc.kind === 'eliminated' || (!vc.eliminatedOnly && g.side === vc.side));
  }
  if (vc.kind === 'occupyGunHexes') {
    const guns = victoryGuns(env, vc).filter((g) => g.loc.kind !== 'eliminated' && g.side !== vc.side);
    if (guns.length === 0) return false;
    return guns.every((g) => {
      const hex = gunHex(env, g);
      if (!hex) return false;
      // "Occupy the hex": any Location of it.
      return personnelInHex(env, hex, vc.side).length > 0 && personnelInHex(env, hex, vc.of).length === 0;
    });
  }
  if (vc.kind === 'gunsSilenced') return gunsManned(env, vc).length === 0;
  return null;
}

/**
 * The Guns that keep a `gunsSilenced` condition from holding: Guns of `of` (its `defs`) that are functioning (not
 * malfunctioned) and possessed by a Good Order crew of that side ("functioning and possessed by a Good Order 2-2-8").
 */
export function gunsManned(env: QueryEnv, vc: Extract<VictoryCondition, { kind: 'gunsSilenced' }>): Piece[] {
  return gunsOf(env, vc.of).filter((g) => {
    if ((vc.defs && !vc.defs.includes(g.defId)) || g.tags[T.malf] !== undefined) return false;
    const by = gunManner(env, g);
    return !!by && by.side === vc.of && mmc(env, by)?.kind === 'crew' && isGoodOrder(env, by);
  });
}

/** End the game at once when an immediate Gun condition holds (SK S13: "win immediately"). */
function checkImmediateGunVictory(ctx: Ctx) {
  if (ctx.state.result) return;
  for (const vc of statics(ctx).scenario.victory) {
    if (!isImmediate(vc)) continue;
    const kinds = vc.kind === 'any' || vc.kind === 'all' ? vc.of.map((c) => c.kind) : [vc.kind];
    if (!kinds.some((k) => k === 'gunsEliminatedOrCaptured' || k === 'occupyGunHexes')) continue;
    if (achieved(ctx, vc)) {
      ctx.endGame({ winner: vc.side, reason: 'sudden death' });
      return;
    }
  }
}

/**
 * Why `holder` may not set up possessing the Gun `g` in `loc`: only a MMC may possess a Gun at setup (SK4 1.2.6), and
 * the Gun must be allowed in that Location. The setup check and the setup screen's carrier choices share it.
 */
export function gunSetupHolderIllegal(env: QueryEnv, g: Piece, holder: Piece, loc?: LocId): string | null {
  if (!mmc(env, holder)) return `${g.id}: only a MMC may possess a Gun`;
  return loc ? gunBuildingIllegal(env, g, loc) : null;
}

/**
 * Why a Gun may not set up in `loc` (a hex, or a Location in full ASL): only small target Guns and (not large) AT/INF
 * Guns may set up in a building hex (SK4 1.2.6; ASLRB C2.7), never at an upper level (B23.423). The full ASL rules
 * except Fortified Building Locations (B23.93) through the query.
 */
export function gunBuildingIllegal(env: QueryEnv, g: Piece, loc: LocId): string | null {
  const d = gun(env, g)!;
  const building = !!statics(env).map.hex(hexOfLoc(loc))?.buildingId;
  const base = !isGroundLoc(loc)
    ? `${g.id}: a Gun cannot occupy an upper building level (ASLRB B23.423)`
    : building && d.targetSize !== 'small' && !((d.type === 'AT' || d.type === 'INF') && d.targetSize !== 'large')
      ? `${g.id}: only small target Guns and AT/INF Guns may set up in a building hex`
      : null;
  return env.query('gun.setupIllegal', { gun: g.id, loc }, base);
}

/**
 * Why a Gun possessed by `holder` (else its manning unit) sets up neither Emplaced nor hidden, or null: only a crew gives
 * it either (SK4 6.3–6.4, Emplacement and Manhandling example p. 22; ASLRB C11.2 "set up manned by a crew", A12.34 "An
 * Emplaced ... Gun and its manning crew").
 */
export function gunCrewRefusal(env: QueryEnv, id: PieceId, holder?: PieceId): string | null {
  const manning = holder ? env.state.pieces[holder] : gunManner(env, pieceOf(env, id));
  if (manning && mmc(env, manning)?.kind === 'crew') return null;
  return scenarioRuleset(statics(env).scenario) === 'full-asl'
    ? 'Only a crew can set up a Gun emplaced or hidden (ASLRB C11.2–11.3, A12.34)'
    : 'Only a crew can set up a Gun emplaced or hidden (SK4 6.3–6.4)';
}

export const gunsModule: RuleModule = {
  id: 'sk2.guns',
  ref: 'SK4 1.2.6, 3.2.4, 5.5, 6.3, 6.4, 6.7',
  summary: 'Guns: Covered Arc, Emplacement and HIP at setup, capture, Gun victory conditions.',
  requires: ['sk1.scenario', 'sk1.fire', 'sk1.firePhases'],
  install(r) {
    r.event<{ gun: PieceId; from: number | null; to: number; spines: number; reason: 'setup' | 'phase' | 'fire' | 'manhandle' | 'limber' | 'tow' | 'vehicle' }>({
      type: 'sk2.gun.ca',
      apply(d, p) {
        d.pieces[p.gun]!.tags[T2.ca] = p.to;
      },
    });
    r.event<{ gun: PieceId; by: PieceId; side: SideId }>({ type: 'sk2.gun.captured', apply() {} });
    r.event<{ gun: PieceId; reason: string }>({ type: 'sk2.gun.destroyed', apply() {} });

    // ------------------------------------------------------------ setup
    r.contribute({
      id: 'sk2.hip.allowed.base',
      query: 'hip.allowed',
      layer: 0,
      // SK4 6.3–6.4 (example, p. 22): a non-crew gets neither Emplacement nor Gun HIP.
      // A paved road also prevents Gun HIP, even with a crew. HIP is a setup on the map: a Gun set up offboard to enter is never
      // hidden: HIP is Initial Placement, and "Hidden units may not move" (A12.3, A12.32) onto the map.
      apply: (_v, { gun, hex, holder }, env) => !!statics(env).map.hex(hexOfLoc(hex)) && !hasFeature(env, hex, 'road:paved') && !gunCrewRefusal(env, gun, holder),
    });
    // A Gun's default post faces the enemy's front and hides where the rules allow (SK4 6.4): what a player would do.
    r.contribute({
      id: 'sk2.setup.defaults.guns',
      query: 'setup.defaults',
      apply(v, { side, todo, placements }, env) {
        const guns: Record<PieceId, { ca: number; hip?: boolean }> = {};
        const map = statics(env).map;
        const { front } = setupGeography(env, side);
        for (const id of todo) {
          const hex = placements[id];
          if (!hex) continue;
          for (const g of gunsOf(env)) {
            if (g.loc.kind !== 'held' || g.loc.by !== id) continue;
            const at = map.hex(hex);
            const near = at && front.length ? front.map((f) => map.hex(f)).filter((x): x is NonNullable<typeof x> => !!x).sort((a, b) => map.distance(hex, a.id) - map.distance(hex, b.id))[0] : undefined;
            const ca = at && near ? (nearestSpine(at.cube, 0, near.cube) ?? 0) : 0;
            const hip = env.query('hip.allowed', { gun: g.id, hex }, false);
            guns[g.id] = { ca, ...(hip ? { hip: true } : {}) };
          }
        }
        return Object.keys(guns).length ? { ...v, guns } : v;
      },
    });
    // The default placement keeps a Gun that may not be in a building out of building hexes.
    r.contribute({
      id: 'sk2.setup.hexIllegal.guns',
      query: 'setup.hexIllegal',
      apply(v, { unit, hex, sw }, env) {
        if (v) return v;
        // The Gun the setup hands the unit, which need not be the card's.
        for (const g of gunsOf(env)) if ((sw?.[g.id] ?? (g.loc.kind === 'held' ? g.loc.by : null)) === unit) return gunBuildingIllegal(env, g, hex);
        return null;
      },
    });
    r.contribute({
      id: 'sk2.setup.illegal.guns',
      query: 'setup.illegal',
      apply(v, { todo, action }, env) {
        if (v) return v;
        const a = action as SetupAction;
        for (const id of todo) {
          const hex = a.placements[id];
          if (!hex) continue;
          const holder = pieceOf(env, id);
          for (const g of gunsOf(env)) {
            const by = a.sw?.[g.id] ?? (g.loc.kind === 'held' ? g.loc.by : null);
            if (by !== id) continue;
            const refused = gunSetupHolderIllegal(env, g, holder, hex);
            if (refused) return refused;
            const spec = a.guns?.[g.id];
            if (!spec || !Number.isInteger(spec.ca) || spec.ca < 0 || spec.ca >= SPINES) return `${g.id} needs a Covered Arc (hexspine 0-5)`;
            const refusal = spec.hip && gunCrewRefusal(env, g.id, id);
            if (refusal) return refusal;
            // Full ASL only: a Gun qualified for Emplacement may set up non-Emplaced (ASLRB C11.3), and then not hidden (A12.34).
            if (spec.notEmplaced && scenarioRuleset(statics(env).scenario) !== 'full-asl') return `${g.id}: every Gun that qualifies sets up Emplaced (SK4 6.3)`;
            // Full ASL only: a Gun may start hooked up or en portee (ASLRB C10.1, C10.5, C11.3); the Starter Kit has no towing.
            if ((spec.tow !== undefined || spec.portee !== undefined) && scenarioRuleset(statics(env).scenario) !== 'full-asl') return `${g.id}: no Gun sets up in tow or en portee in the Starter Kit`;
            if (spec.notEmplaced && spec.hip) return `${g.id}: a Gun set up non-Emplaced may not use HIP (ASLRB A12.34)`;
            if (spec.hip && !env.query('hip.allowed', { gun: g.id, hex, holder: id }, false)) return `${g.id} may not use Hidden Initial Placement there`;
          }
        }
        return null;
      },
    });
    r.procedure<SetupPlacedFn>(SETUP_PLACED, (next) => (ctx, action, decision: Decision) => {
      next?.(ctx, action, decision);
      for (const [id, spec] of Object.entries(action.guns ?? {}).sort()) {
        const g = ctx.state.pieces[id];
        if (!g || !gun(ctx, g)) continue;
        const hex = gunHex(ctx, g);
        if (!hex) continue;
        ctx.emit('sk2.gun.ca', { gun: id, from: null, to: spec.ca, spines: 0, reason: 'setup' });
        // Emplaced unless set up on a paved road (SK4 6.3); HIP on the Gun and its manning unit (6.4).
        const tags: Record<string, true> = {};
        // Not on a paved road (SK4 6.3), nor in bamboo (SK4 8.2.1: a Gun may set up HIP in bamboo but cannot be Emplaced).
        // Full ASL: a recoilless rifle is never Emplaced (ASLRB C11.3 "If a Gun is a RCL ..."); no Starter Kit Gun is one.
        if (!spec.notEmplaced && !gunCrewRefusal(ctx, id) && !hasFeature(ctx, hex, 'road:paved') && terrainOf(ctx, hex).id !== 'bamboo' && gun(ctx, g)!.type !== 'RCL') tags[T2.emplaced] = true;
        if (spec.hip) tags[T2.hip] = true;
        if (Object.keys(tags).length) setTags(ctx, id, tags);
        const manner = gunManner(ctx, g);
        if (spec.hip && manner) setTags(ctx, manner.id, { [T2.hip]: true });
      }
    });

    // ------------------------------------------------------------ emplacement
    r.contribute({
      id: 'sk2.drm.emplacement',
      query: 'fire.unitDrm',
      ref: 'SK4 6.3',
      label: ({ unit, attack }, env) => emplacementLabel(env, hexOf(env.state, pieceOf(env, unit)) ?? undefined, emplacementDrm(env, unit, attack)),
      when: ({ unit, attack }, env) => emplacementDrm(env, unit, attack) > 0,
      apply: (v, { unit, attack }, env) => v + emplacementDrm(env, unit, attack),
    });
    // On the Infantry Target Type the TEM (Emplacement included) went on the To Hit DR.
    r.suppress<'fire.unitDrm'>({ id: 'sk2.drm.emplacement.itt', query: 'fire.unitDrm', target: 'sk2.drm.emplacement', ref: 'SK4 6.3', when: ({ attack }) => attack.ordnance?.targetType === 'ITT' });
    r.contribute({
      id: 'sk2.drm.gunshield',
      query: 'fire.unitDrm',
      ref: 'SK4 6.6',
      label: ({ unit, attack }, env) => `+${gunshieldDrm(env, unit, attack)} Gunshield`,
      when: ({ unit, attack }, env) => gunshieldDrm(env, unit, attack) > 0,
      apply: (v, { unit, attack }, env) => v + gunshieldDrm(env, unit, attack),
    });
    // A Gun interdicts (SK4 3.6) when its crew could hit the hex through the To Hit process at under 17
    // hexes (or by IFE within 16) without a positive DRM: in its Covered Arc, manned by a crew, unpinned. Having
    // fired this Player Turn, by Intensive Fire too, does not stop it (SK1/SK4 3.6, "even if they have exhausted all
    // other fire options").
    r.contribute({
      id: 'sk2.rout.gun-interdicts',
      query: 'rout.canInterdict',
      ref: 'SK4 3.6',
      when: ({ interdictor, hex }, env) => {
        const e = pieceOf(env, interdictor);
        const eh = hexOf(env.state, e);
        if (!eh || mmc(env, e)?.kind !== 'crew' || isPinned(e) || !isGoodOrder(env, e) || e.tags[T.cx]) return false;
        const g = gunHeldBy(env, interdictor);
        if (!g || g.tags[T.malf]) return false;
        const map = statics(env).map;
        if (map.distance(eh, hex) > 16) return false;
        return inCoveredArc(map.hex(eh)!.cube, coveredArc(g), map.hex(hex)!.cube);
      },
      apply: () => true,
    });
    r.contribute({
      id: 'sk2.rout.emplaced',
      query: 'rout.exemptOpenGround',
      ref: 'SK4 3.6',
      when: ({ unit }, env) => {
        const g = gunHeldBy(env, unit);
        return !!g && isEmplaced(g) && mmc(env, pieceOf(env, unit))?.kind === 'crew';
      },
      apply: () => true,
    });

    // ------------------------------------------------------------ Covered Arc change without firing
    // The Gun's crew may not fire its inherent FP (or another SW) after the end-of-phase CA change either.
    r.contribute({
      id: 'sk2.fire.illegal.caTurned',
      query: 'fire.illegal',
      apply: (v, { decl }, env) => {
        if (v) return v;
        for (const id of [...decl.units, ...decl.sw]) {
          const p = env.state.pieces[id];
          const why = p ? caTurnedIllegal(env, p) : null;
          if (why) return why;
        }
        return null;
      },
    });
    r.contribute({
      id: 'sk2.gun.canChangeCa.base',
      query: 'gun.canChangeCa',
      layer: 0,
      apply: (_v, { gun: id }, env) => caChangeIllegal(env, id, env.state.pieces[id]?.side ?? ''),
    });
    r.action<ChangeCaAction & { side: SideId; decisionId: string }>({
      type: 'gun.changeCa',
      decisionKinds: [PHASE_DECISION],
      // Each Gun that may still turn (SK4 3.2.4), to each of the five other hexspines.
      legal(env, d) {
        const out: ChangeCaAction[] = [];
        for (const g of gunsOf(env).sort(byId)) {
          if (g.side !== d.owner || caChangeIllegal(env, g.id, d.owner) || env.query('gun.canChangeCa', { gun: g.id }, null)) continue;
          const from = coveredArc(g);
          for (let ca = 0; ca < SPINES; ca++) if (ca !== from) out.push({ type: 'gun.changeCa', gun: g.id, ca });
        }
        return out;
      },
      validate(env, a) {
        const why = caChangeIllegal(env, a.gun, a.side) ?? env.query('gun.canChangeCa', { gun: a.gun }, null);
        if (why) return why;
        if (!Number.isInteger(a.ca) || a.ca < 0 || a.ca >= SPINES) return 'Covered Arc is a hexspine 0-5';
        if (coveredArc(pieceOf(env, a.gun)) === a.ca) return 'The Gun already faces that way';
        return null;
      },
      resolve(ctx, a) {
        const g = pieceOf(ctx, a.gun);
        const from = coveredArc(g);
        ctx.emit('sk2.gun.ca', { gun: a.gun, from, to: a.ca, spines: spineChange(from, a.ca), reason: 'phase' });
        // The Gun and its manning Infantry cannot move this Player Turn; acquisition is lost (SK4 3.2.4, 6.10). The change
        // comes "at the end of a friendly fire phase", so neither fires again this phase (`caTurned`).
        const phase = firePhaseKey(ctx);
        setTags(ctx, a.gun, { [T2.caLocked]: true, [T2.caTurned]: phase, ...acqClearOf(g) });
        const manner = gunManner(ctx, g);
        if (manner) setTags(ctx, manner.id, { [T2.caLocked]: true, [T2.caTurned]: phase });
        if (isHidden(g)) revealGun(ctx, g.id, 'ca');
        ctx.popDecision();
        askPhaseOwner(ctx, phaseOwner(ctx));
      },
    });

    // ------------------------------------------------------------ capture (SK1 5.5): recovery by the enemy changes the owner
    r.on<{ id: PieceId; side: SideId }>({
      id: 'sk2.gun.capture',
      event: 'sk1.sw.owner',
      handler(ctx, ev) {
        const g = ctx.state.pieces[ev.payload.id];
        if (!g || !gun(ctx, g) || g.loc.kind !== 'held') return;
        ctx.emit('sk2.gun.captured', { gun: g.id, by: g.loc.by, side: ev.payload.side });
        checkImmediateGunVictory(ctx);
      },
    });

    // ------------------------------------------------------------ victory
    r.contribute({
      id: 'sk2.vc.guns',
      query: 'vc.achieved',
      apply: (v, { vc }, env) => v ?? gunVictory(env, vc),
    });
    for (const event of ['piece.eliminated', 'piece.moved', 'sk2.gun.destroyed']) {
      r.on({ id: `sk2.vc.immediate.${event}`, event, handler: (ctx) => checkImmediateGunVictory(ctx) });
    }

    // ------------------------------------------------------------ Player Turn cleanup
    r.on<{ phase: string }>({
      id: 'sk2.guns.cleanup',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'CCPh') return;
        for (const p of Object.values(ctx.state.pieces).sort(byId)) {
          const keys = [T2.caLocked, T2.caTurned, T2.intensive, T2.manhandled, T2.hazardous].filter((k) => p.tags[k] !== undefined);
          if (keys.length) setTags(ctx, p.id, Object.fromEntries(keys.map((k) => [k, null])));
        }
      },
    });
  },
};

/**
 * Take a Gun (and its manning unit) out of Hidden Initial Placement. The HIP module wraps this
 * to report it; without it, the tags simply come off.
 */
export function revealGun(ctx: Ctx, gunId: PieceId, reason: string) {
  const g = ctx.state.pieces[gunId];
  if (!g || !isHidden(g)) return;
  ctx.proc<(c: Ctx, gun: PieceId, reason: string) => void>(REVEAL_GUN)(ctx, gunId, reason);
}
export const REVEAL_GUN = 'sk2.gun.reveal';

/** Base reveal: clear the HIP tags on the Gun and whatever unit mans it. */
export const revealBase: RuleModule = {
  id: 'sk2.guns.reveal',
  requires: ['sk2.guns'],
  install(r) {
    r.procedure<(c: Ctx, gun: PieceId, reason: string) => void>(REVEAL_GUN, () => (ctx, gunId) => {
      const g = pieceOf(ctx, gunId);
      const formerCrew = ctx.state.pieces[g.tags[T2.hipCrew] as PieceId];
      setTags(ctx, gunId, { [T2.hip]: null, [T2.hipCrew]: null });
      const manner = gunManner(ctx, g);
      if (manner && isHidden(manner)) setTags(ctx, manner.id, { [T2.hip]: null });
      if (formerCrew && isHidden(formerCrew)) setTags(ctx, formerCrew.id, { [T2.hip]: null });
    });
  },
};

export const isPersonnel = (env: QueryEnv, id: PieceId) => isPersonnelDef(defOf(env, pieceOf(env, id)));
