import type { Ctx, DiceRoll, PieceId, QueryEnv, RuleBuilder, SideId } from '@asl/engine';
import type { LocId } from './location';
import type { FireAttackCtx, FireMode } from '../sk1/fire';

/**
 * The kinds of Original DR that ASLRB A14.1 names as able to activate a Sniper: a To Hit DR, a Morale Check, a Task Check
 * (PTC, NTC, PAATC, LLTC, the Berserk TC...), a non-OBA IFT DR (fire, Residual FP, a Fire Lane, a DC, a minefield attack, the
 * IFT DR of an ordnance hit), or an Entrenching DR. `other` is any DR of no listed kind: it never activates one.
 */
export type OriginalDrKind = 'TH' | 'MC' | 'TC' | 'IFT' | 'Entrenching' | 'other';

/** One Original DR, as `dr.original` hears of it. */
export interface OriginalDr {
  kind: OriginalDrKind;
  /**
   * The side that makes the DR (A14.1: "whenever he makes a ... DR equal to the enemy SAN"): for a TH or IFT DR the firer
   * (the owner of Residual FP or a Fire Lane, the player who placed a DC, the owner of a minefield, B28.41); for a MC or
   * TC the owner of the unit taking it; for an Entrenching DR the entrencher's side.
   */
  by: SideId;
  /** The Original DR: the two dice, unmodified (A.8 Original DR). */
  total: number;
  /** The roll's label, as the `dice.rolled` event carries it. */
  label: string;
  /** The unit that takes the MC or TC (for instance, so a check made for a Prisoner is told apart, A14.1 EXC). */
  unit?: PieceId;
}

/**
 * Procedure `dr.original`, (ctx, dr) => void: told of every Original DR that A14.1 could count, just after the DR is made
 * and before any of its effects. It changes nothing in the roll or its resolution. A rule that acts on it (a Sniper
 * activation) records what it needs and acts later, once the action that rolled the DR has resolved
 * (`RuleBuilder.afterAction`), since A14.1 puts the Sniper attack after "all effects of the DR that activated it".
 * The default does nothing and rolls no dice.
 */
export const DR_ORIGINAL = 'dr.original';
export type DrOriginalFn = (ctx: Ctx, dr: OriginalDr) => void;

/** Installs the default `dr.original` (nothing happens), for every ruleset (`piecesModule`). */
export function installDrOriginal(r: RuleBuilder) {
  r.procedure<DrOriginalFn>(DR_ORIGINAL, (next) => next ?? (() => undefined));
}

/** Tell `dr.original` of `roll`, a DR of `kind` made by side `by`. */
export function noteOriginalDr(ctx: Ctx, roll: DiceRoll, kind: OriginalDrKind, by: SideId, unit?: PieceId) {
  ctx.proc<DrOriginalFn>(DR_ORIGINAL)(ctx, { kind, by, total: roll.total, label: roll.label, ...(unit !== undefined ? { unit } : {}) });
}

/**
 * An IFT attack whose DR `dr.needed` is asked about, for the rule to judge on what the firer's side may know: each
 * Location it attacks (one, or two for Spraying Fire), and the declaration's every part where a part could break down or
 * keep its ROF.
 */
export interface DrNeededFire {
  mode: FireMode;
  /**
   * Each Location attacked. `column`, where given, is the IFT column the attack is resolved on whatever its parts (Residual FP,
   * a Fire Lane, an ordnance hit): no Cowering, and no Area Fire halving against a concealed unit (ASLRB A12.13 EXC; an
   * ordnance hit is not Area Fire). Without it the column is the attack's FP, Cowering and Area Fire included.
   */
  attacks: { attack: FireAttackCtx; column?: number }[];
  /** Every part of the declaration, those firing without LOS included, for breakdown, ROF and Ammunition Shortage. */
  whole?: FireAttackCtx;
  /** What the hit's IFT DR could do to the terrain beside its units (an ordnance hit's HE: Rubble, Flame, a pillbox). */
  he?: boolean;
}

/** The context of `dr.needed`: the DR about to be made, by whom, and at which Location. */
export interface DrNeededCtx {
  kind: OriginalDrKind;
  by: SideId;
  /** The attack's target Location, where there is one. */
  target?: LocId;
  /**
   * What the DR's own code has worked out: whether any result other than a SAN could follow it (a KIA that removes a
   * roadblock, say). Unset where the DR can always have one, or where `fire` describes the attack for the rule to judge.
   */
  yields?: boolean;
  /** An IFT attack, judged by the rule on the firer's public information. */
  fire?: DrNeededFire;
}

declare module '@asl/engine' {
  interface QueryCatalog {
    /**
     * Whether a DR is made at all (ASLRB A14.1: "Any such DR that can yield no game result other than a SAN is not made"
     * [EXC: the DR of an attack negated by blocked LOS, A6.11]). Base true: every DR is made, as in the Starter Kit, which
     * has no Sniper and so no DR whose only possible result is one.
     */
    'dr.needed': { ctx: DrNeededCtx; value: boolean };
  }
}

/** `dr.needed` with its base (true: the DR is made). */
export const drNeeded = (env: QueryEnv, c: DrNeededCtx): boolean => env.query('dr.needed', c, true);
