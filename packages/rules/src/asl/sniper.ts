import type { Action, Ctx, Decision, HexId, Piece, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { DR_ORIGINAL, type DrOriginalFn, type OriginalDr } from '../common/dice';
import { defOf, otherSide, statics } from '../common/pieces';
import { CZ_START_ANSWER, CZ_WINDOW, type CzStartAnswerFn, type CzWindowData } from './czWindow';
import { isHidden } from '../sk2/status';
import { isWreck } from '../sk3/status';
import type { SniperSequence } from './sniperTarget';

/*
 * Snipers (ASLRB A14.01, A14.1, A14.2): who has one, the record each side's Sniper keeps, and its placement before play.
 *
 * - A14.01: "Snipers are an inherent part of every scenario OB that has a designated SAN (14.1) of ≥ 2 ... A Sniper counter
 *   is not a unit, and cannot be used to claim LOS." The counter is no piece: it lives in the `asl.sniper` record only, so no
 *   rule that looks at pieces (LOS, stacking, Control, "?" loss, movement) ever sees it.
 * - A14.1: "Each side's SAN is given in brackets in its scenario OB. A SAN is never > 7 ... If a SAN is (reduced to) < 2,
 *   that Sniper counter is removed from play". The record holds the current SAN (the printed one until reduced, A14.4).
 * - A14.2: "Prior to the start of play, each player (DEFENDER first) places one friendly Sniper Counter in an unoccupied hex
 *   within six hexes of ≥ six enemy-occupied (including enemy "?", but excluding the enemy Sniper counter) hexes if
 *   possible. If this is not possible, it must be placed in an unoccupied hex within six hexes of ≥ five enemy-occupied
 *   hexes, etc., (thus it may be set up anywhere if no enemy unit sets up onboard)."
 *
 * Placement is a decision of each side with a Sniper, once the setup is done and its non-OB "?" are on (A12.12), before
 * the first RPh: the DEFENDER's (the side not moving first) and then the ATTACKER's. The legal hexes are worked out from
 * what the placer can see, so they never depend on a secret: his own units occupy their hexes (hidden ones too: he knows
 * where they are); the enemy's units he can see, and every enemy "?" (a Dummy stack too: to him it is a "?"), occupy their
 * hexes and count; an enemy hidden unit neither occupies its hex nor counts, as it is not on the map for him (A12.3). A
 * "unit" is a counter with its own MF/MP allotment (Index "Unit"): Personnel and vehicles, not a SW, a Gun or a wreck.
 *
 * Activation (A14.1): "A player is subject to Sniper attack during any PFPh, MPh, DFPh or AFPh whenever he makes a TH, MC,
 * TC, non-OBA IFT, or Entrenching, Original DR [EXC: those made for Prisoners] equal to the enemy SAN." Each such DR is
 * heard through `dr.original` (the roll sites name its kind and maker; prisoners' DRs are never noted there) and queued
 * in the record (`pending`), first come first served. "The Sniper attack occurs after resolving all effects of the DR that
 * activated it, but not before resolving (14.3) all (if any) Sniper attacks made prior to it": the queue is drained once
 * the action that rolled the DR has resolved (an after-action hook), oldest first, and an activation made while one is
 * being resolved waits behind it. The DR of an attack negated by blocked LOS is made (A6.11, A14.1 EXC) and so counts.
 *
 * The Sniper dr (A14.2): "Whenever a Sniper attack is called for, a dr (∆) is made to determine the result of the attack
 * (14.3)." It comes first, before any hex is found (∆: no leadership modifies it). A 3–6 has no effect. A 1 or 2 is
 * effective, and the Sniper player "may" forfeit it to reposition his counter "(within the same placement requirements)
 * ... prior to selecting the hex for that forfeited Sniper attack": a window of the Sniper player (`sniperForfeit`; it
 * hides nothing, and its standing order attacks), then, on a forfeit, a choice of hex among those placement allows at
 * that moment. An effective dr not forfeited goes on to the attack itself (`SNIPER_ATTACK`).
 *
 * The forfeit is a choice made knowing the dr: the window and the repositioning are decisions pushed once the dr is made and
 * emitted, so both players have seen the dr (and the DR that called for it) before the Sniper player is asked. The Sniper
 * record keeps where the attack stands while they are open (`awaiting`, public), and the queue waits for them (A14.1). The
 * target side's windows later in the attack (A14.21's reveal, A14.4's Sniper Check) are asked the same way.
 *
 * A pinned Sniper (A14.31) "has its counter flipped to its red-on-white side, and forfeits all further attack and
 * repositioning (14.2) opportunities during that Player Turn": a DR equal to its SAN calls for nothing (it is logged as
 * forfeit), and an attack called for before the pin is still made (Q&A [Kiri Naiman] to A14.1: "the Sniper attack still
 * occurs. The SAN was indeed rolled") but with no forfeit to reposition. The pin is part of the record and comes off as
 * the next Player Turn begins. An eliminated Sniper lowers its side's SAN by one (A14.4); below 2 the counter is removed
 * and "that side may make no (further) Sniper attacks" (A14.1): an attack called for but not yet made when that happens is
 * a further one, dropped as it reaches the head of the queue (logged, no Sniper dr).
 *
 * Starter Kit games never install this module: the Starter Kit has no Sniper of A14 (a card's sniper is its own SSR).
 */

export const SNIPER_EXT = 'asl.sniper';
export const SNIPER_PLACE_DECISION = 'asl.sniperPlace';
export const SNIPER_PLACED_EVENT = 'asl.sniper.placed';
/** A14.2: the choice of a new hex for a Sniper counter whose effective dr was forfeited. */
export const SNIPER_REPOSITION_DECISION = 'asl.sniperReposition';
/** A14.1: a DR equal to the enemy SAN calls for a Sniper attack (queued in the record). */
export const SNIPER_ACTIVATED_EVENT = 'asl.sniper.activated';
/** A14.2: the Sniper dr of the oldest queued activation (it leaves the queue). */
export const SNIPER_DR_EVENT = 'asl.sniper.dr';
/** A14.2: an effective Sniper dr forfeited to reposition the counter. */
export const SNIPER_FORFEIT_EVENT = 'asl.sniper.forfeit';
/** A14.2: the Sniper counter moves (repositioned after a forfeit). */
export const SNIPER_MOVED_EVENT = 'asl.sniper.moved';
/**
 * Procedure `asl.sniper.attack`, (ctx, attack) => void: an effective Sniper dr the Sniper player did not forfeit, to be
 * made: the Random Location DR, the target and the result (A14.2–A14.3; `asl/sniperTarget.ts`).
 */
export const SNIPER_ATTACK = 'asl.sniper.attack';
/**
 * Procedure `asl.sniper.done`, (ctx, done) => void: a Sniper attack whose every target has been resolved, or that found no
 * target (A14.2, A14.21, A14.3). Called once per attack that reached the Random Location DR.
 */
export const SNIPER_DONE = 'asl.sniper.done';
/** A14.31: a Sniper pinned (its counter flipped to its red-on-white side) for the rest of the Player Turn. */
export const SNIPER_PINNED_EVENT = 'asl.sniper.pinned';
/** A14.31: a pinned Sniper returns to normal as the next Player Turn begins. */
export const SNIPER_UNPINNED_EVENT = 'asl.sniper.unpinned';
/** A14.31, A14.4: a Sniper eliminated: its side's SAN goes down by one; below 2 its counter is removed (A14.1). */
export const SNIPER_ELIMINATED_EVENT = 'asl.sniper.eliminated';
/** A14.1: an attack called for before its Sniper's SAN fell below 2, dropped unmade ("no (further) Sniper attacks"). */
export const SNIPER_DROPPED_EVENT = 'asl.sniper.dropped';
/** A14.31: a DR equal to the SAN of a pinned Sniper calls for no attack: the pinned Sniper forfeits it. */
export const SNIPER_PINNED_FORFEIT_EVENT = 'asl.sniper.pinnedForfeit';
/**
 * ASLRB E1.76: a captured MG fired at night subjects its Location to an automatic Sniper attack dr by the enemy's Sniper,
 * queued like any other (`SniperActivation` with `loc`; `MistakenFireEvent`).
 */
export const MISTAKEN_FIRE_EVENT = 'asl.sniper.mistaken';
export interface MistakenFireEvent {
  /** The side whose Sniper attacks (the enemy of the MG's user). */
  side: SideId;
  /** The side that fired the captured MG. */
  by: SideId;
  /** The Location the captured MG fired from (its Gunflash's, E1.8: public). */
  loc: string;
}
/** A14.1: the phases in which a DR may call for a Sniper attack. */
export const SNIPER_PHASES: readonly string[] = ['PFPh', 'MPh', 'DFPh', 'AFPh'];
/** A14.2: the Sniper dr of an effective attack ("dr 1 or 2"). */
export const SNIPER_EFFECTIVE_DR = 2;
/** A14.2: the Sniper counter goes within six hexes of the enemy-occupied hexes it counts. */
export const SNIPER_REACH = 6;
/** A14.2: six enemy-occupied hexes within reach "if possible", else five, and so on. */
export const SNIPER_PLACE_TARGET = 6;
/** A14.01: a SAN of 2 or more gives a side a Sniper. */
export const MIN_SAN = 2;

/** One side's Sniper: its current SAN (A14.1, A14.4) and the hex of its counter (null once removed, A14.1). */
export interface SniperRecord {
  san: number;
  hex: HexId | null;
  /** A14.31: pinned for the rest of this Player Turn (the counter on its red-on-white side); cleared as the next begins. */
  pinned?: boolean;
}
/**
 * A Sniper attack called for and not yet made (A14.1): whose Sniper attacks (`side`), the DR that called it and the side
 * that made it. Nothing that tells of a hidden unit (the roll's label, the unit) is kept: the DR itself is public.
 */
export interface SniperActivation {
  side: SideId;
  by: SideId;
  total: number;
  /**
   * An automatic Sniper attack dr aimed at this Location, called for by no DR (ASLRB E1.76: a captured MG fired at night;
   * `MISTAKEN_FIRE_EVENT`): no forfeit or repositioning, no Random Location DR; the counter stays where it is.
   */
  loc?: string;
}
export interface SniperState {
  sides: Record<SideId, SniperRecord>;
  /**
   * The Sniper attacks called for and not yet made, oldest first (A14.1). Empty once every action has resolved, but while
   * the Sniper player makes a choice of an attack's target (`current`): the later attacks wait for it (A14.1).
   */
  pending?: SniperActivation[];
  /** The target sequence of the attack being made, while its Sniper player chooses (A14.2, A14.21; `asl/sniperTarget.ts`). */
  current?: SniperSequence;
  /** A window or the repositioning open in the attack being made (public: no secret is kept); cleared as it is answered. */
  awaiting?: SniperAwait;
}
/**
 * Where an attack stands while a choice about it is open, every part public:
 * - `forfeit`: the Sniper player's forfeit window on an effective dr (A14.2);
 * - `reposition`: the new hex of a Sniper whose dr was forfeited (A14.2);
 * - `reveal`: the target side's window to reveal hidden Fortifications in the equidistant `hexes` (A14.21);
 * - `check`: the target side's Sniper Check window after the attack on `loc` (A14.4).
 */
export type SniperAwait =
  | { kind: 'forfeit'; side: SideId; dr: number }
  | { kind: 'reposition'; side: SideId; dr: number }
  | { kind: 'reveal'; side: SideId; dr: number; hexes: HexId[] }
  | { kind: 'check'; side: SideId; loc: string };
/** Sets (or, with no `awaiting`, clears) the record's `awaiting`. */
export const SNIPER_AWAIT_EVENT = 'asl.sniper.awaiting';
export interface SniperAwaitEvent {
  awaiting?: SniperAwait;
}
export interface SniperPlacedEvent {
  side: SideId;
  hex: HexId;
  san: number;
}
export type SniperPlaceAction = Action & { type: 'sniper.place'; hex: HexId };
export type SniperRepositionAction = Action & { type: 'sniper.reposition'; hex: HexId };
export type SniperActivatedEvent = SniperActivation;
export interface SniperDrEvent {
  side: SideId;
  dr: number;
  /** A14.2: a 1 or 2. */
  effective: boolean;
}
export interface SniperForfeitEvent {
  side: SideId;
  dr: number;
}
export interface SniperMovedEvent {
  side: SideId;
  from: HexId;
  to: HexId;
  /** A14.2: moved by the Sniper player after forfeiting an effective dr. */
  reposition?: boolean;
  /** A14.21: moved on from a target hex holding no target, to the Alternate Target. */
  alternate?: boolean;
}
/** An effective Sniper dr to be resolved (`SNIPER_ATTACK`). */
export interface SniperAttack {
  side: SideId;
  dr: number;
  /** ASLRB E1.76: the Location the attack is aimed at (no Random Location DR). */
  loc?: string;
}
export type SniperAttackFn = (ctx: Ctx, attack: SniperAttack) => void;
/** A Sniper attack made (`SNIPER_DONE`): its Sniper, its dr and the Location attacked (null: no target found). */
export interface SniperDone {
  side: SideId;
  dr: number;
  loc: string | null;
}
export type SniperDoneFn = (ctx: Ctx, done: SniperDone) => void;
/** How a Sniper was pinned or eliminated: by an enemy Sniper attack (A14.31) or by a Sniper Check (A14.4). */
export type SniperLossHow = 'attack' | 'check';
export interface SniperPinnedEvent {
  side: SideId;
  /** The side whose Sniper attack or Sniper Check did it. */
  by: SideId;
  how: SniperLossHow;
}
export interface SniperEliminatedEvent {
  side: SideId;
  by: SideId;
  how: SniperLossHow;
  /** The side's SAN from now on (A14.4); below 2 the counter is removed (A14.1). */
  san: number;
}

export const sniperState = (env: QueryEnv): SniperState | undefined => env.state.ext[SNIPER_EXT] as SniperState | undefined;
/** The SAN the scenario OB gives `side` (A14.1), or undefined when it gives none. */
export const printedSan = (env: QueryEnv, side: SideId): number | undefined => statics(env).scenario.sides.find((s) => s.side === side)?.san;
declare module '@asl/engine' {
  interface QueryCatalog {
    /** The SAN `side` plays with, its printed one by default (full ASL night: two more, ASLRB E1.76). */
    'sniper.playSan': { ctx: { side: SideId; printed: number }; value: number };
    /** The lowest a SAN may be reduced to (full ASL night: the printed SAN, ASLRB E1.76); 0 by default. */
    'sniper.sanFloor': { ctx: { side: SideId }; value: number };
  }
}
/** The SAN `side` plays with from the start (A14.1; at night E1.76's two more). */
export const playSan = (env: QueryEnv, side: SideId): number | undefined => {
  const printed = printedSan(env, side);
  return printed === undefined ? undefined : env.query('sniper.playSan', { side, printed }, printed);
};
/** `side`'s SAN now: the record's once its Sniper is placed, else the OB's (A14.1, A14.4). */
export const currentSan = (env: QueryEnv, side: SideId): number | undefined => sniperState(env)?.sides[side]?.san ?? playSan(env, side);
/**
 * The SAN `side`'s eliminated Sniper leaves (A14.4: one less), or null when it may not be reduced (E1.76 at night: never
 * below the printed SAN; Q&A to E1.76: a Sniper attack eliminating a Sniper already at its printed SAN does nothing).
 */
export function reducedSan(env: QueryEnv, side: SideId): number | null {
  const cur = currentSan(env, side) ?? MIN_SAN;
  const next = Math.max(cur - 1, env.query('sniper.sanFloor', { side }, 0));
  return next < cur ? next : null;
}
/** Whether `side`'s OB gives it a Sniper (A14.01: a SAN ≥ 2). */
export const hasSniper = (env: QueryEnv, side: SideId): boolean => (printedSan(env, side) ?? 0) >= MIN_SAN;
/** The hex of `side`'s Sniper counter, or null (not placed yet, removed, or no Sniper). */
export const sniperHex = (env: QueryEnv, side: SideId): HexId | null => sniperState(env)?.sides[side]?.hex ?? null;
/** Whether `side`'s Sniper is pinned this Player Turn (A14.31). */
export const sniperPinned = (env: QueryEnv, side: SideId): boolean => !!sniperState(env)?.sides[side]?.pinned;

/** The window or repositioning open in the attack being made, if any. */
export const sniperAwaiting = (env: QueryEnv): SniperAwait | undefined => sniperState(env)?.awaiting;
/** Opens (or closes, with none) the record's `awaiting`. */
export const setSniperAwait = (ctx: Ctx, awaiting?: SniperAwait) => ctx.emit(SNIPER_AWAIT_EVENT, (awaiting ? { awaiting } : {}) satisfies SniperAwaitEvent);
/**
 * Ask a window of the Sniper sequence as a decision of its own (`CZ_START_ANSWER` answers it), once the events before it are
 * made, so its owner and the other side have seen them: the record's `awaiting` keeps where the attack stands.
 */
export function askSniperWindow(ctx: Ctx, owner: SideId, awaiting: SniperAwait, data: Omit<CzWindowData, 'start'>) {
  setSniperAwait(ctx, awaiting);
  ctx.pushDecision({ kind: CZ_WINDOW, owner, deadlineClass: 'window', data: { ...data, start: 0 } as unknown as Record<string, unknown> });
}

/** The Sniper attacks called for and not yet made, oldest first (A14.1). */
export const pendingSnipers = (env: QueryEnv): SniperActivation[] => sniperState(env)?.pending ?? [];

/**
 * Whose Sniper an Original DR calls for, or null (A14.1): a TH, MC, TC, non-OBA IFT or Entrenching DR, made in a PFPh, MPh,
 * DFPh or AFPh, equal to the SAN of the enemy of the side that made it, while that enemy's Sniper counter is on the map.
 */
export function sniperCalledBy(env: QueryEnv, dr: OriginalDr): SideId | null {
  if (dr.kind === 'other' || !SNIPER_PHASES.includes(env.state.phase)) return null;
  const enemy = otherSide(env.state, dr.by);
  if (!enemy || !hasSniper(env, enemy) || !sniperHex(env, enemy)) return null;
  const san = currentSan(env, enemy);
  return san !== undefined && san >= MIN_SAN && dr.total === san ? enemy : null;
}

/**
 * Make every Sniper attack called for, oldest first (A14.1), each from its Sniper dr (A14.2). Run once an action's effects
 * are resolved; an attack called for while one is being made joins the end of the queue and is made in its turn.
 */
export function drainSnipers(ctx: Ctx) {
  for (let guard = 0; guard < 1000; guard++) {
    const next = pendingSnipers(ctx)[0];
    // An attack whose Sniper player is choosing its target, or with a window open, holds the queue until it is made (A14.1).
    if (!next || ctx.state.result || sniperState(ctx)?.current || sniperState(ctx)?.awaiting) return;
    // A14.1: "If a SAN is (reduced to) < 2, that Sniper counter is removed from play and that side may make no (further)
    // Sniper attacks": one called for before then but not yet made is dropped.
    if (!sniperHex(ctx, next.side)) ctx.emit(SNIPER_DROPPED_EVENT, { side: next.side, by: next.by, total: next.total } satisfies SniperActivatedEvent);
    else sniperDr(ctx, next);
  }
  throw new Error('Sniper attacks did not run out');
}

/** One Sniper attack called for: its dr (A14.2), the forfeit window on a 1 or 2, then the repositioning or the attack. */
function sniperDr(ctx: Ctx, a: SniperActivation) {
  const dr = ctx.roll('Sniper dr', 1).total;
  const effective = dr <= SNIPER_EFFECTIVE_DR;
  ctx.emit(SNIPER_DR_EVENT, { side: a.side, dr, effective } satisfies SniperDrEvent);
  if (!effective) return;
  // E1.76: the automatic attack is aimed at the captured MG's Location. It is no attack of the Sniper counter's ("It does not
  // reflect increased enemy Sniper activity", E1.76 footnote 9): nothing to forfeit for a repositioning, nothing located.
  if (a.loc) {
    ctx.proc<SniperAttackFn>(SNIPER_ATTACK)(ctx, { side: a.side, dr, loc: a.loc });
    return;
  }
  const from = sniperHex(ctx, a.side)!;
  // A14.2: the Sniper player "may" forfeit an effective dr to reposition, before the hex of that attack is selected. A
  // pinned Sniper "forfeits all further ... repositioning (14.2) opportunities during that Player Turn" (A14.31): an attack
  // called for before the pin is still made (Q&A [Kiri Naiman] to A14.1), from where the counter is.
  if (sniperPinned(ctx, a.side) || !sniperPlacement(ctx, a.side).hexes.length) {
    ctx.proc<SniperAttackFn>(SNIPER_ATTACK)(ctx, { side: a.side, dr });
    return;
  }
  askSniperWindow(ctx, a.side, { kind: 'forfeit', side: a.side, dr }, { window: 'sniperForfeit', loc: from, fallback: { yes: false } });
}

/** The answer to the forfeit window (A14.2): the attack, or the forfeit and the choice of the counter's new hex. */
function forfeitAnswered(ctx: Ctx, w: Extract<SniperAwait, { kind: 'forfeit' }>, yes: boolean) {
  setSniperAwait(ctx);
  if (!yes) {
    ctx.proc<SniperAttackFn>(SNIPER_ATTACK)(ctx, { side: w.side, dr: w.dr });
    return;
  }
  ctx.emit(SNIPER_FORFEIT_EVENT, { side: w.side, dr: w.dr } satisfies SniperForfeitEvent);
  setSniperAwait(ctx, { kind: 'reposition', side: w.side, dr: w.dr });
  ctx.pushDecision({ kind: SNIPER_REPOSITION_DECISION, owner: w.side, deadlineClass: 'turn', data: { dr: w.dr } });
}

/** Whether `p` is a unit (Index "Unit": its own MF/MP allotment): Personnel, a vehicle, a "?"; not a SW, Gun or wreck. */
function isUnit(env: QueryEnv, p: Piece): boolean {
  const d = defOf(env, p);
  if (d.kind === 'sw' || d.kind === 'gun') return false;
  if (d.kind === 'vehicle') return !isWreck(p);
  return true;
}

/**
 * The map as `side` sees it for its Sniper's placement (A14.2): the hexes his own units occupy, and the enemy-occupied
 * hexes he can see (an enemy unit not hidden, or any enemy "?"). An enemy hidden unit is in neither (see the header).
 */
export function sniperView(env: QueryEnv, side: SideId): { occupied: Set<HexId>; enemy: Set<HexId> } {
  const occupied = new Set<HexId>();
  const enemy = new Set<HexId>();
  const map = statics(env).map;
  for (const p of Object.values(env.state.pieces)) {
    if (p.loc.kind !== 'hex' || !map.hex(p.loc.hex) || !isUnit(env, p)) continue;
    if (p.side === side) occupied.add(p.loc.hex);
    else if (!isHidden(p)) {
      occupied.add(p.loc.hex);
      enemy.add(p.loc.hex);
    }
  }
  return { occupied, enemy };
}

/**
 * Where `side` may place its Sniper counter (A14.2): every unoccupied hex on the map within six hexes of the most
 * enemy-occupied hexes any such hex reaches, capped at six (so with six or more reachable, every hex reaching six); with
 * no enemy onboard, any unoccupied hex. `need` is that number. On the placer's view only (`sniperView`).
 */
export function sniperPlacement(env: QueryEnv, side: SideId): { hexes: HexId[]; need: number; reach: Map<HexId, number> } {
  const map = statics(env).map;
  const { occupied, enemy } = sniperView(env, side);
  const enemyHexes = [...enemy];
  const reach = new Map<HexId, number>();
  for (const h of map.hexes()) {
    if (occupied.has(h.id) || map.isHidden?.(h.id)) continue;
    reach.set(h.id, enemyHexes.filter((e) => map.distance(h.id, e) <= SNIPER_REACH).length);
  }
  const best = Math.max(0, ...reach.values());
  const need = Math.min(SNIPER_PLACE_TARGET, best);
  const hexes = [...reach].filter(([, n]) => n >= need).map(([h]) => h).sort();
  return { hexes, need, reach };
}

/** Why `side` may not place its Sniper counter in `hex` now, or null (A14.2). */
export function sniperPlaceIllegal(env: QueryEnv, side: SideId, hex: HexId): string | null {
  const map = statics(env).map;
  if (!map.hex(hex) || map.isHidden?.(hex)) return `${hex} is not a hex of the map`;
  const { occupied } = sniperView(env, side);
  if (occupied.has(hex)) return 'The Sniper counter is placed in an unoccupied hex (ASLRB A14.2)';
  const { need, reach } = sniperPlacement(env, side);
  const n = reach.get(hex) ?? 0;
  if (n < need) return `Within six hexes of ${need} enemy-occupied hex${need === 1 ? '' : 'es'} where possible: ${hex} reaches ${n} (ASLRB A14.2)`;
  return null;
}

/** The next side to place its Sniper counter (A14.2: the DEFENDER first), or null when all with a Sniper have. */
export function nextSniperPlacer(env: QueryEnv): SideId | null {
  const attacker = statics(env).scenario.firstSide;
  const defender = otherSide(env.state, attacker);
  for (const side of [defender, attacker]) if (side && hasSniper(env, side) && !sniperState(env)?.sides[side]) return side;
  return null;
}

/** Pushes the next Sniper placement decision; false when every side with a Sniper has placed it. */
export function askSniperPlacement(ctx: Ctx): boolean {
  const side = nextSniperPlacer(ctx);
  if (!side) return false;
  ctx.pushDecision({ kind: SNIPER_PLACE_DECISION, owner: side, deadlineClass: 'turn', data: { phase: 'setup' } });
  return true;
}

export const aslSniperModule: RuleModule = {
  id: 'asl.sniper',
  ref: 'ASLRB A14.01, A14.1, A14.2',
  summary: 'Snipers: a side with a SAN of 2 or more places its Sniper counter before play, DEFENDER first, near the most enemy-occupied hexes it can; an enemy DR equal to its SAN calls for a Sniper dr, whose 1 or 2 the Sniper player may forfeit to reposition the counter.',
  requires: ['sk1.scenario'],
  install(r) {
    r.event<SniperPlacedEvent>({
      type: SNIPER_PLACED_EVENT,
      apply(d, p) {
        const st = (d.ext[SNIPER_EXT] as SniperState | undefined) ?? { sides: {} };
        d.ext[SNIPER_EXT] = { ...st, sides: { ...st.sides, [p.side]: { san: p.san, hex: p.hex } } };
      },
    });
    const setRecord = (d: { ext: Record<string, unknown> }, side: SideId, f: (r: SniperRecord) => SniperRecord) => {
      const st = d.ext[SNIPER_EXT] as SniperState;
      const { pinned, ...rest } = f(st.sides[side]!);
      d.ext[SNIPER_EXT] = { ...st, sides: { ...st.sides, [side]: pinned ? { ...rest, pinned } : rest } };
    };
    r.event<SniperPinnedEvent>({ type: SNIPER_PINNED_EVENT, apply: (d, p) => setRecord(d, p.side, (rec) => ({ ...rec, pinned: true })) });
    r.event<{ side: SideId }>({ type: SNIPER_UNPINNED_EVENT, apply: (d, p) => setRecord(d, p.side, (rec) => ({ ...rec, pinned: false })) });
    // A SAN below 2 removes the counter (A14.1); the record keeps the SAN, so the side's Sniper attacks no more.
    r.event<SniperEliminatedEvent>({
      type: SNIPER_ELIMINATED_EVENT,
      apply: (d, p) => setRecord(d, p.side, (rec) => (p.san < MIN_SAN ? { ...rec, san: p.san, hex: null, pinned: false } : { ...rec, san: p.san })),
    });
    r.event<SniperActivatedEvent>({
      type: SNIPER_DROPPED_EVENT,
      apply(d) {
        const { pending, ...st } = d.ext[SNIPER_EXT] as SniperState;
        const rest = (pending ?? []).slice(1);
        d.ext[SNIPER_EXT] = rest.length ? { ...st, pending: rest } : st;
      },
    });
    r.event<SniperActivatedEvent>({ type: SNIPER_PINNED_FORFEIT_EVENT, apply() {} });
    r.event<MistakenFireEvent>({
      type: MISTAKEN_FIRE_EVENT,
      apply(d, p) {
        const st = d.ext[SNIPER_EXT] as SniperState;
        d.ext[SNIPER_EXT] = { ...st, pending: [...(st.pending ?? []), { side: p.side, by: p.by, total: 0, loc: p.loc }] };
      },
    });
    // A14.31: the pin lasts "during that Player Turn"; the counter is turned back as the next Player Turn begins.
    r.on({
      id: 'asl.sniper.unpin',
      event: 'turn.playerTurn',
      handler(ctx) {
        for (const [side, rec] of Object.entries(sniperState(ctx)?.sides ?? {}).sort(([a], [b]) => (a < b ? -1 : 1))) if (rec.pinned) ctx.emit(SNIPER_UNPINNED_EVENT, { side });
      },
    });

    r.event<SniperActivatedEvent>({
      type: SNIPER_ACTIVATED_EVENT,
      apply(d, p) {
        const st = d.ext[SNIPER_EXT] as SniperState;
        d.ext[SNIPER_EXT] = { ...st, pending: [...(st.pending ?? []), { side: p.side, by: p.by, total: p.total }] };
      },
    });
    r.event<SniperDrEvent>({
      type: SNIPER_DR_EVENT,
      apply(d) {
        const { pending, ...st } = d.ext[SNIPER_EXT] as SniperState;
        const rest = (pending ?? []).slice(1);
        d.ext[SNIPER_EXT] = rest.length ? { ...st, pending: rest } : st;
      },
    });
    r.event<SniperForfeitEvent>({ type: SNIPER_FORFEIT_EVENT, apply() {} });
    r.event<SniperAwaitEvent>({
      type: SNIPER_AWAIT_EVENT,
      apply(d, p) {
        const { awaiting: _a, ...st } = d.ext[SNIPER_EXT] as SniperState;
        void _a;
        d.ext[SNIPER_EXT] = p.awaiting ? { ...st, awaiting: p.awaiting } : st;
      },
    });
    // The forfeit window, asked once the dr is made (A14.2).
    r.procedure<CzStartAnswerFn>(CZ_START_ANSWER, (next) => (ctx, d, choice) => {
      const w = sniperAwaiting(ctx);
      if ((d.data as unknown as CzWindowData).window !== 'sniperForfeit' || w?.kind !== 'forfeit') {
        if (!next) throw new Error(`no rule answers the "${(d.data as unknown as CzWindowData).window}" window asked as a decision`);
        return next(ctx, d, choice);
      }
      ctx.popDecision(d.id);
      forfeitAnswered(ctx, w, !!choice.yes);
    });
    r.event<SniperMovedEvent>({
      type: SNIPER_MOVED_EVENT,
      apply(d, p) {
        const st = d.ext[SNIPER_EXT] as SniperState;
        const rec = st.sides[p.side]!;
        d.ext[SNIPER_EXT] = { ...st, sides: { ...st.sides, [p.side]: { ...rec, hex: p.to } } };
      },
    });

    // A14.1: an Original DR equal to the enemy SAN calls for that enemy's Sniper attack, made once the action has resolved.
    r.procedure<DrOriginalFn>(DR_ORIGINAL, (next) => (ctx, dr) => {
      next?.(ctx, dr);
      const side = sniperCalledBy(ctx, dr);
      if (!side) return;
      // A14.31: a pinned Sniper "forfeits all further attack ... opportunities during that Player Turn".
      ctx.emit(sniperPinned(ctx, side) ? SNIPER_PINNED_FORFEIT_EVENT : SNIPER_ACTIVATED_EVENT, { side, by: dr.by, total: dr.total } satisfies SniperActivatedEvent);
    });
    r.afterAction({ id: 'asl.sniper.drain', run: drainSnipers });
    // The attack itself (A14.2–A14.3) is the target module's (`asl/sniperTarget.ts`); without it an effective dr ends here.
    r.procedure<SniperAttackFn>(SNIPER_ATTACK, (next) => next ?? (() => undefined));
    // The end of each attack made (the Sniper Check follows it, A14.4); nothing here.
    r.procedure<SniperDoneFn>(SNIPER_DONE, (next) => next ?? (() => undefined));

    // A14.2: the new hex of a Sniper whose effective dr was forfeited, "within the same placement requirements". The
    // attacks still queued are made after it (the drain runs again once this action has resolved).
    r.action<SniperRepositionAction>({
      type: 'sniper.reposition',
      decisionKinds: [SNIPER_REPOSITION_DECISION],
      legal: (env, d) => sniperPlacement(env, d.owner).hexes.map((hex) => ({ type: 'sniper.reposition' as const, hex })),
      validate: (env, a, d) => sniperPlaceIllegal(env, d.owner, a.hex),
      resolve(ctx, a, d) {
        ctx.popDecision(d.id);
        const from = sniperHex(ctx, d.owner)!;
        setSniperAwait(ctx);
        ctx.emit(SNIPER_MOVED_EVENT, { side: d.owner, from, to: a.hex, reposition: true } satisfies SniperMovedEvent);
      },
    });
    // A player whose time runs out leaves the counter where it is when the rule allows it there, else the first hex it does.
    r.autoResolver({
      id: 'asl.sniper.reposition-timeout',
      decisionKind: SNIPER_REPOSITION_DECISION,
      resolve: (env, d, reason) => {
        if (reason !== 'timeout') return null;
        const here = sniperHex(env, d.owner);
        const hex = here && !sniperPlaceIllegal(env, d.owner, here) ? here : sniperPlacement(env, d.owner).hexes[0];
        return hex ? { type: 'sniper.reposition', hex } : null;
      },
    });

    // After the setup, and its non-OB "?" (A12.12; the concealment rules wrap this procedure and run first), and before
    // the first RPh: each side with a Sniper places it. The turn begins once the last has (`sniper.place` below).
    r.procedure<(c: Ctx) => void>('sk1.scenario.begin', (next) => (ctx) => {
      if (askSniperPlacement(ctx)) return;
      next?.(ctx);
    });

    r.action<SniperPlaceAction>({
      type: 'sniper.place',
      decisionKinds: [SNIPER_PLACE_DECISION],
      legal: (env, d) => sniperPlacement(env, d.owner).hexes.map((hex) => ({ type: 'sniper.place' as const, hex })),
      validate: (env, a, d) => sniperPlaceIllegal(env, d.owner, a.hex),
      resolve(ctx, a, d: Decision) {
        ctx.emit(SNIPER_PLACED_EVENT, { side: d.owner, hex: a.hex, san: playSan(ctx, d.owner)! } satisfies SniperPlacedEvent);
        ctx.popDecision(d.id);
        if (ctx.state.decisions.length) return;
        if (askSniperPlacement(ctx)) return;
        // Every Sniper is placed: play begins (the procedure runs again, now with nothing left to place).
        ctx.proc<(c: Ctx) => void>('sk1.scenario.begin')(ctx);
      },
    });
    // A player whose time runs out places it in the first hex the rule allows.
    r.autoResolver({
      id: 'asl.sniper.place-timeout',
      decisionKind: SNIPER_PLACE_DECISION,
      resolve: (env, d, reason) => {
        const hex = reason === 'timeout' ? sniperPlacement(env, d.owner).hexes[0] : undefined;
        return hex ? { type: 'sniper.place', hex } : null;
      },
    });
  },
};
