import type { Action, Ctx, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, defOf, isFixedWeapon, isVehicleDef, swHeldBy } from '../common/pieces';
import { adjacentLocs, locOf } from '../common/location';
import { PHASE_DECISION, askPhaseOwner } from '../common/turn';
import { knownEnemyAt } from '../sk1/known';
import { phaseOwner, swUsedThisPhase } from '../sk1/firePhases';
import { T, actionIllegal, fireMarker, firedMarker, gun, isGoodOrder, isMalf, mmc, pieceOf, setTags, smc, sw } from '../sk1/status';
import { T3, isWreck, vehicle } from '../sk3/status';

/*
 * SW self-destruction and deliberate malfunction (ASLRB A9.73): "A SW/Gun/vehicular-weapon may be destroyed or deliberately
 * malfunctioned (instead of firing it) by the unit or inherent crew possessing it during any PFPh/DFPh in which the weapon and
 * possessing unit would otherwise still be allowed to fire it (see 8.4 for DFPh restrictions). A unit/inherent crew may
 * malfunction/destroy only as many weapons as it could fire were it not engaged in their malfunction/destruction. Such
 * destruction counts as use of a SW."
 * - Who and what: a possessed SW or Gun by its Good Order possessor; a vehicle's MG or MA (the vehicle piece) by its inherent
 *   crew (not a wreck, not Shocked or Stunned). The Starter Kit (SK1 4.0) allows only possessed SW and Guns, `sw.destroy`.
 * - When: the owner's PFPh or DFPh, while the weapon could still fire: in the PFPh neither it nor its possessor has fired (or
 *   been designated an Opportunity Firer); in the DFPh one marked Final Fire may not, one marked First Fire only with a Known
 *   enemy unit in its own or an ADJACENT Location (A8.4; official Q&A [J1] to A9.73 "Yes. No."). A malfunctioned weapon may
 *   still be destroyed (Q&A [K33]).
 * - How many: a squad two weapons, any other unit one, counting the SW it fired or destroyed this phase and those it
 *   malfunctioned; a vehicle's crew each of its weapons.
 * - Deliberate malfunction is "instead of firing it" and counts only against that number: "Such destruction counts as use of a
 *   SW" names destruction alone, so a malfunction leaves the unit's own FP and a leader's direction as they were. Only a weapon
 *   that can be repaired may be malfunctioned (A9.7: one without a repair number "cannot be repaired"; it may be destroyed).
 *   The malfunctioned weapon is repaired as any other (A9.72).
 */

/** Tag on a possessor: how many weapons it deliberately malfunctioned this fire phase (A9.73). Cleared as each phase ends. */
export const SW_MALFED = 'swMalfed';
export const SW_MALFUNCTION_EVENT = 'asl.sw.malfunctioned';

export type SwMalfunctionAction = Action & { type: 'sw.malfunction'; sw: PieceId };

/** How many weapons a possessor may fire in a phase: a squad two, any other unit one (A7.35, A9.11, A9.12); a vehicle all. */
const weaponLimit = (env: QueryEnv, holder: Piece) => (isVehicleDef(defOf(env, holder)) ? Infinity : mmc(env, holder)?.kind === 'squad' ? 2 : 1);

/**
 * The weapons `holder` has used this phase: fired or destroyed (`swUsedThisPhase`), helped fire (a SMC, A9.12) and deliberately
 * malfunctioned.
 */
export const weaponsHandled = (env: QueryEnv, holder: Piece) => swUsedThisPhase(env, holder) + (holder.tags[T.mgHelped] ? 1 : 0) + ((holder.tags[SW_MALFED] as number | undefined) ?? 0);

/** The weapon's possessor: the unit holding a SW or Gun, the vehicle for its MG or (the vehicle itself) its MA. */
function possessorOf(env: QueryEnv, w: Piece): Piece | null {
  if (isVehicleDef(defOf(env, w))) return vehicle(env, w)?.ma ? w : null;
  if (w.loc.kind !== 'held') return null;
  return env.state.pieces[w.loc.by] ?? null;
}

/**
 * Why the weapon may not be destroyed (`kind` 'destroy') or deliberately malfunctioned ('malfunction') now by its possessor,
 * or null (A9.73).
 */
export function selfDestructIllegal(env: QueryEnv, weaponId: PieceId, side: SideId, kind: 'destroy' | 'malfunction'): string | null {
  const what = kind === 'destroy' ? 'destroyed' : 'deliberately malfunctioned';
  if (env.state.phase !== 'PFPh' && env.state.phase !== 'DFPh') return `A weapon is ${what} only in the PFPh or DFPh (ASLRB A9.73)`;
  const w = env.state.pieces[weaponId];
  if (!w) return 'No such weapon';
  const isMa = isVehicleDef(defOf(env, w));
  const fixed = isFixedWeapon(env, w);
  if (!isMa && !fixed && !(sw(env, w) || gun(env, w))) return 'Not a SW, Gun or vehicular weapon';
  const holder = possessorOf(env, w);
  if (!holder) return isMa ? 'The vehicle has no Main Armament' : 'Not a possessed weapon';
  if (holder.side !== phaseOwner(env) || holder.side !== side || w.side !== side) return 'Not your weapon';
  if (isMa || fixed) {
    // A vehicle's inherent crew (A9.73): a working crew, as for firing (SK4 7.2, 7.10).
    if (isWreck(holder)) return 'A wreck has no crew';
    if (holder.tags[T3.shock] !== undefined) return 'A Shocked crew may not use its weapons';
    if (holder.tags[T3.stun] !== undefined) return 'A Stunned crew may not use its weapons';
    if (isMa && holder.tags[T3.maDisabled]) return 'The Main Armament is disabled';
    if (fixed && w.tags[T3.mgDisabled]) return 'That MG is disabled';
  } else {
    if (!isGoodOrder(env, holder)) return 'Only a Good Order unit may do that';
    const halted = actionIllegal(env, [holder.id]);
    if (halted) return halted;
  }
  if (kind === 'malfunction') {
    if (isMalf(w)) return 'It is already malfunctioned';
    const d = defOf(env, w) as { repair?: number };
    if (!isMa && !fixed && d.repair === undefined) return 'It has no repair number and cannot be repaired: it may only be destroyed (ASLRB A9.7)';
  }
  // "would otherwise still be allowed to fire it" (A9.73; A8.4 in the DFPh).
  // A vehicle's MG and MA fire apart (SK4 7.8): each is judged by its own marker; a possessed weapon by its possessor's too.
  const marks = (fixed ? [fireMarker(w)] : isMa ? [fireMarker(holder)] : [fireMarker(holder), firedMarker(w)]).filter((m): m is NonNullable<typeof m> => !!m);
  if (env.state.phase === 'PFPh') {
    if (marks.includes('opp')) return 'Designated for Opportunity Fire: its weapons wait for the AFPh (ASLRB A7.25)';
    if (marks.length) return `It has already fired this phase: it could not fire again (ASLRB A9.73)`;
  } else {
    if (marks.includes('final')) return 'Marked Final Fire: it could not fire in the DFPh (ASLRB A9.73, A8.4)';
    if (marks.includes('first')) {
      const loc = locOf(env.state, holder);
      const near = !!loc && [loc, ...adjacentLocs(env, loc)].some((l) => knownEnemyAt(env, l, side).length > 0);
      if (!near) return 'Marked First Fire: in the DFPh it could fire only at an adjacent or same-Location enemy unit, and none is there (ASLRB A8.4, A9.73)';
    }
  }
  // A leader who directed this phase has spent his leadership; a SW use now is refused as firing one is (SK1 4.0, A9.12).
  if (kind === 'destroy' && smc(env, holder) && env.state.phase === 'DFPh' && fireMarker(holder) === 'final') return 'A leader marked Final Fire cannot use a SW (A9.12)';
  if (weaponsHandled(env, holder) + 1 > weaponLimit(env, holder)) {
    return `${holder.id} may ${kind === 'destroy' ? 'destroy' : 'malfunction'} only as many weapons as it could fire: ${weaponLimit(env, holder)} this phase (ASLRB A9.73)`;
  }
  return null;
}

/** The weapons `side` may deliberately malfunction now, for `legal()`. */
export function malfunctionCandidates(env: QueryEnv, side: SideId): PieceId[] {
  if (env.state.phase !== 'PFPh' && env.state.phase !== 'DFPh') return [];
  const out: PieceId[] = [];
  for (const p of Object.values(env.state.pieces).filter((x) => x.side === side && x.loc.kind === 'hex').sort(byId)) {
    if (isVehicleDef(defOf(env, p)) && !selfDestructIllegal(env, p.id, side, 'malfunction')) out.push(p.id);
    for (const w of swHeldBy(env.state, p.id).sort(byId)) if (!selfDestructIllegal(env, w.id, side, 'malfunction')) out.push(w.id);
  }
  return out;
}

export const aslSwSelfDestructionModule: RuleModule = {
  id: 'asl.swSelfDestruction',
  ref: 'ASLRB A9.73, A8.4, A9.7',
  summary: 'Weapons destroyed or deliberately malfunctioned by their possessor (vehicular weapons too) while they could still fire.',
  requires: ['sk1.firePhases'],
  install(r) {
    r.contribute({
      id: 'asl.sw.destroyIllegal',
      query: 'sw.destroyIllegal',
      ref: 'ASLRB A9.73',
      apply: (_v, { sw: id, side }, env) => selfDestructIllegal(env, id, side, 'destroy'),
    });
    // A unit that malfunctioned a weapon may fire only as many others as its limit allows (A9.73).
    r.contribute({
      id: 'asl.sw.malfedLimit',
      query: 'fire.illegal',
      layer: 50,
      ref: 'ASLRB A9.73',
      apply: (v, { decl }, env) => {
        if (v) return v;
        const byHolder = new Map<PieceId, number>();
        for (const id of decl.sw) {
          const w = env.state.pieces[id];
          if (w?.loc.kind === 'held') byHolder.set(w.loc.by, (byHolder.get(w.loc.by) ?? 0) + 1);
        }
        for (const [h, n] of byHolder) {
          const holder = pieceOf(env, h);
          const malfed = (holder.tags[SW_MALFED] as number | undefined) ?? 0;
          if (malfed && malfed + swUsedThisPhase(env, holder) + n > weaponLimit(env, holder)) return `${h} deliberately malfunctioned a weapon this phase: it may fire only ${weaponLimit(env, holder) - malfed} more (ASLRB A9.73)`;
        }
        return null;
      },
    });
    r.event<{ sw: PieceId; by: PieceId }>({ type: SW_MALFUNCTION_EVENT, apply() {} });
    r.action<SwMalfunctionAction>({
      type: 'sw.malfunction',
      decisionKinds: [PHASE_DECISION],
      legal: (env, d) => malfunctionCandidates(env, d.owner).map((sw) => ({ type: 'sw.malfunction' as const, sw })),
      validate: (env, a) => selfDestructIllegal(env, a.sw, a.side, 'malfunction'),
      resolve(ctx: Ctx, a) {
        const w = pieceOf(ctx, a.sw);
        const holder = possessorOf(ctx, w)!;
        setTags(ctx, w.id, { [T.malf]: true });
        if (holder.id !== w.id || !isVehicleDef(defOf(ctx, w))) setTags(ctx, holder.id, { [SW_MALFED]: ((holder.tags[SW_MALFED] as number | undefined) ?? 0) + 1 });
        ctx.emit(SW_MALFUNCTION_EVENT, { sw: w.id, by: holder.id });
        ctx.popDecision();
        askPhaseOwner(ctx, phaseOwner(ctx));
      },
    });
    r.on<{ phase: string }>({
      id: 'asl.sw.malfed.clear',
      event: 'turn.phaseEnded',
      handler(ctx) {
        for (const p of Object.values(ctx.state.pieces).sort(byId)) if (p.tags[SW_MALFED] !== undefined) setTags(ctx, p.id, { [SW_MALFED]: null });
      },
    });
  },
};
