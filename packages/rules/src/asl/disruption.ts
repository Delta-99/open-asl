import type { Ctx, GameEvent, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, defOf, isVehicleDef, otherSide, personnelAt, statics } from '../common/pieces';
import { adjacentFor, adjacentLocs, isGroundLoc, locOf, type LocId } from '../common/location';
import { isKnownTo } from '../sk1/known';
import { P as MP, eliminate, type FailMcFn, type FlushFn, type UnitFn } from '../sk1/morale';
import { ROUT_START_SIDE, activeRout, type RoutStartSideFn } from '../sk1/rout';
import { T, inMelee, isBroken, isGoodOrder, mmc, pieceOf, setTags, sideSetup, smc } from '../sk1/status';
import { blazeAt } from './fire';
import { openGroundBy } from './rout';

/**
 * Disruption and the underscored-Morale Replacement in full ASL (ASLRB A19.12, A19.13, A1.23, A25.31, A25.42).
 *
 * - A1.23: an MMC with an underlined Morale (the counter's, or an SSR's) has an ELR of 5 (A25.31's 7-4-7 and A25.42's 6-4-8
 *   "regardless"); failing a MC by more than it, a squad is Replaced by its two broken HS "(even if its ELR has dropped below
 *   5)" and a HS is Disrupted (A19.13 EXC). The Starter Kit's "not subject to ELR" (SK1/SK4 5.1) stays the Starter Kit's.
 * - A19.12: an unbroken squad/HS/6+1 leader "which cannot be Replaced by a lower quality unit" failing a MC by more than its
 *   ELR "is broken and marked with a Disrupted counter" [EXC: Fanatic units; Partisans, Commissars, Gurkhas, U.S. Marines,
 *   Japanese, SS vs Russians and PRC are not in full ASL play]. Crews are never Replaced (A19.11) nor Disrupted.
 * - A Disrupted unit: no Self-Rally (a leader may rally it, which ends it: the `disrupted` tag goes with `broken`); it
 *   surrenders at the start of a RtPh it begins ADJACENT to, or in any phase it shares a Location with, a Good Order armed
 *   Known enemy Personnel unit not in Melee. Prisoners (A20) are not in play: it is removed as eliminated (CVP), and as a
 *   capture causes no LLMC (Q&A to A10.2 & A20.21), none is queued. The Disrupted units surrender before the routs
 *   (Comprehensive Rout Example, Q2), after the Voluntary Breaks.
 * - It routs only from a Blaze, from Open Ground, or when the only armed enemies ADJACENT are in Melee or vehicular
 *   (berserk units are not in play); once begun it routs normally (Q&A); never by Low Crawl (Night is not in play).
 * - It does not stop enemy movement into its Location (A4.14) or Bypass of its obstacle (A4.3 "armed non-Disrupted"), nor
 *   bar a pillbox (B30.44, B30.6); it does stop a rout toward or through it (A10.51, shared) and confines fire (A7.212).
 * - In Melee it may not Withdraw (A11.2, not built) and is eliminated at the end of the CCPh if still in Melee (A11.16 and
 *   its official Q&A).
 * Not here: No Quarter (A20.3), Heat of Battle (A15), A19.132's SSR ELR for underlined units.
 */

export const DISRUPTED = 'disrupted';
export const DISRUPTED_EVENT = 'asl.disrupted';
export const SURRENDER_EVENT = 'asl.disrupted.surrender';
export const ELR_SPLIT_EVENT = 'asl.elr.split';
export interface DisruptedEvent {
  unit: PieceId;
  failedBy: number;
  elr: number;
}
export interface SurrenderEvent {
  unit: PieceId;
  /** The enemy unit it surrendered to, and where that one stood. */
  to: PieceId;
  at: LocId;
  /** 'adjacent' at the start of a RtPh, 'same' when an enemy shares its Location. */
  why: 'adjacent' | 'same';
}
export interface ElrSplitEvent {
  unit: PieceId;
  second: PieceId;
  from: string;
  to: string;
  failedBy: number;
  elr: number;
}

export const isDisrupted = (p: Piece) => p.tags[DISRUPTED] === true;

/** The ELR a unit fails against: 5 for an MMC with an underlined Morale (A1.23), else its side's (by nationality). */
export function aslElr(env: QueryEnv, p: Piece): number {
  if (underlined(env, p)) return 5;
  const setup = sideSetup(env, p.side);
  return setup.elrs?.[defOf(env, p).nationality] ?? setup.elr;
}

/** An MMC other than a crew with an underlined Morale Factor (the counter's, or a card's SSR) (A1.23). */
export const underlined = (env: QueryEnv, p: Piece): boolean => {
  const m = mmc(env, p);
  return !!m && m.kind !== 'crew' && env.query('unit.elrExempt', { unit: p.id }, m.elrExempt);
};

/** A 6+1 leader (A19.12: the leader no lower one can Replace). */
const isSixPlusOne = (env: QueryEnv, p: Piece) => {
  const l = smc(env, p);
  return !!l && !l.elrReplacement && l.morale === 6 && l.leadership === 1;
};

/** Whether `a` and `b` are ADJACENT Locations (A.8; the same test DM uses). */
export function adjacent(env: QueryEnv, a: LocId, b: LocId): boolean {
  if (a === b) return false;
  if (isGroundLoc(a) && isGroundLoc(b)) return statics(env).map.distance(a, b) === 1;
  return adjacentLocs(env, a).includes(b) || adjacentFor(env, a, b, 'dm');
}

/** Personnel that are "armed" (A20.5: unarmed units are not in play). */
const isPersonnel = (env: QueryEnv, p: Piece) => !!mmc(env, p) || !!smc(env, p);

/** A Good Order armed Known enemy Personnel unit not in Melee that `p` surrenders to: in its Location, or (`adjacentToo`) ADJACENT. */
export function surrenderTo(env: QueryEnv, p: Piece, adjacentToo: boolean): { to: Piece; why: SurrenderEvent['why'] } | null {
  const loc = locOf(env.state, p);
  if (!loc || !isDisrupted(p) || p.tags['fanatic'] === true) return null;
  const enemy = otherSide(env.state, p.side);
  const takers = Object.values(env.state.pieces)
    .filter((e) => e.side === enemy && e.loc.kind === 'hex' && isPersonnel(env, e) && isGoodOrder(env, e) && isKnownTo(env, e, p.side))
    .sort(byId);
  const same = takers.find((e) => locOf(env.state, e) === loc);
  if (same) return { to: same, why: 'same' };
  if (!adjacentToo) return null;
  const adj = takers.find((e) => adjacent(env, loc, locOf(env.state, e)!));
  return adj ? { to: adj, why: 'adjacent' } : null;
}

function surrender(ctx: Ctx, p: Piece, by: { to: Piece; why: SurrenderEvent['why'] }) {
  ctx.emit(SURRENDER_EVENT, { unit: p.id, to: by.to.id, at: locOf(ctx.state, by.to)!, why: by.why } satisfies SurrenderEvent);
  // Prisoners (A20) are not in play: the unit is removed as eliminated, with no LLMC (a capture causes none).
  ctx.emit('piece.eliminated', { id: p.id, reason: 'surrendered (ASLRB A19.12); Prisoners are not in play: removed' });
}

/** Disrupted units of `side` (or of both sides) that surrender now: sharing a Location with such an enemy, or (`adjacentToo`) ADJACENT. */
function surrenders(ctx: Ctx, side: SideId | null, adjacentToo: boolean) {
  for (const p of Object.values(ctx.state.pieces).filter((x) => x.loc.kind === 'hex' && isDisrupted(x) && (side === null || x.side === side)).sort(byId)) {
    const cur = ctx.state.pieces[p.id];
    if (!cur || cur.loc.kind !== 'hex') continue;
    const by = surrenderTo(ctx, cur, adjacentToo);
    if (by) surrender(ctx, cur, by);
  }
}

/**
 * Whether a Disrupted unit may rout from where it stands (A19.12): in a Blaze (B25.4), in Open Ground (A10.531), or when
 * every armed enemy unit ADJACENT is in Melee or a vehicle (and one is).
 */
export function disruptedMayRout(env: QueryEnv, p: Piece): boolean {
  const loc = locOf(env.state, p);
  if (!loc) return false;
  if (blazeAt(env, loc)) return true;
  // Open Ground per A10.531: where a Known enemy unit could apply FFMO, in its LOS and Normal Range (A10.5).
  if (openGroundBy(env, p.side, loc)) return true;
  const enemy = otherSide(env.state, p.side);
  const near = Object.values(env.state.pieces).filter((e) => e.side === enemy && e.loc.kind === 'hex' && !isBroken(e) && (isPersonnel(env, e) || (isVehicleDef(defOf(env, e)) && e.tags['wreck'] !== true)) && isKnownTo(env, e, p.side) && adjacent(env, loc, locOf(env.state, e)!));
  return near.length > 0 && near.every((e) => isVehicleDef(defOf(env, e)) || inMelee(env, locOf(env.state, e)));
}

export const DISRUPTED_ROUT = 'Disrupted: routs only from Open Ground or a Blaze, or with only in-Melee or vehicular enemies ADJACENT (ASLRB A19.12)';
export const DISRUPTED_NO_SELF_RALLY = 'Disrupted: only a leader may rally it (ASLRB A19.12)';
export const DISRUPTED_NO_LOW_CRAWL = 'Disrupted: no Low Crawl (ASLRB A19.12)';

export const aslDisruptionModule: RuleModule = {
  id: 'asl.disruption',
  ref: 'ASLRB A19.12, A19.13, A1.23, A25.31, A25.42',
  summary: 'Disruption, the underscored-Morale Replacement and ELR 5, the interim surrender, and the Disrupted unit in rout, rally, movement and Melee.',
  requires: ['sk1.morale', 'sk1.rout', 'sk1.rally', 'asl.fire', 'asl.leaderLoss'],
  install(r) {
    r.event<DisruptedEvent>({ type: DISRUPTED_EVENT, apply() {} });
    r.event<SurrenderEvent>({ type: SURRENDER_EVENT, apply() {} });
    r.event<ElrSplitEvent>({ type: ELR_SPLIT_EVENT, apply() {} });

    r.procedure<FailMcFn>(MP.failMc, (next) => (ctx, unit, failedBy, reason) => {
      const p = pieceOf(ctx, unit);
      const m = mmc(ctx, p);
      const fanatic = p.tags['fanatic'] === true;
      const disrupt = (elr: number) => {
        ctx.proc<UnitFn>(MP.breakUnit)(ctx, unit);
        if (fanatic || !ctx.state.pieces[unit]) return;
        setTags(ctx, unit, { [DISRUPTED]: true, [T.dm]: true });
        ctx.emit(DISRUPTED_EVENT, { unit, failedBy, elr } satisfies DisruptedEvent);
      };
      if (m && m.kind !== 'crew' && !m.noBrokenSide) {
        const elr = aslElr(ctx, p);
        if (failedBy <= elr) return next!(ctx, unit, failedBy, reason);
        if (underlined(ctx, p)) {
          // A19.13 EXC: a squad is Replaced by its two broken HS, a HS Disrupted.
          if (m.kind === 'squad' && m.reducesTo) {
            ctx.proc<UnitFn>(MP.breakUnit)(ctx, unit);
            let second = `${unit}.e`;
            for (let n = 2; ctx.state.pieces[second]; n++) second = `${unit}.e${n}`;
            const now = pieceOf(ctx, unit);
            ctx.emit('piece.replaced', { id: unit, defId: m.reducesTo, from: p.defId, reason: 'elr' });
            ctx.emit('piece.created', { piece: { id: second, defId: m.reducesTo, side: p.side, loc: { ...now.loc }, tags: { ...pieceOf(ctx, unit).tags } } });
            ctx.emit(ELR_SPLIT_EVENT, { unit, second, from: p.defId, to: m.reducesTo, failedBy, elr } satisfies ElrSplitEvent);
            return;
          }
          if (m.kind === 'hs') return disrupt(elr);
          return next!(ctx, unit, failedBy, reason);
        }
        // A unit no lower quality unit can Replace (the end of its chain).
        if (!m.elrReplacement && !ctx.query('unit.elrExempt', { unit }, false)) return disrupt(elr);
        return next!(ctx, unit, failedBy, reason);
      }
      if (isSixPlusOne(ctx, p) && failedBy > aslElr(ctx, p) && !ctx.query('unit.elrExempt', { unit }, false)) return disrupt(aslElr(ctx, p));
      return next!(ctx, unit, failedBy, reason);
    });

    // Rallied (or otherwise no longer broken), it is no longer Disrupted (A19.12 "remain Disrupted until rallied").
    r.replace<{ id: PieceId; tags: Record<string, unknown> }>({
      id: 'asl.disruption.rallied',
      event: 'piece.tagged',
      when: (env, ev) => ev.payload.tags[T.broken] === null && !!env.state.pieces[ev.payload.id] && isDisrupted(env.state.pieces[ev.payload.id]!),
      replace: (_env, ev) => [{ ...ev, payload: { ...ev.payload, tags: { ...ev.payload.tags, [DISRUPTED]: null } } } as GameEvent],
    });

    r.contribute({ id: 'asl.disruption.noSelfRally', query: 'rally.selfIllegal', ref: 'ASLRB A19.12', apply: (v, { unit }, env) => v ?? (isDisrupted(pieceOf(env, unit)) ? DISRUPTED_NO_SELF_RALLY : null) });
    r.contribute({ id: 'asl.disruption.noLowCrawl', query: 'rout.lowCrawlIllegal', ref: 'ASLRB A19.12', apply: (v, { unit }, env) => v ?? (isDisrupted(pieceOf(env, unit)) ? DISRUPTED_NO_LOW_CRAWL : null) });
    r.contribute({
      id: 'asl.disruption.notForced',
      query: 'rout.notForced',
      ref: 'ASLRB A19.12',
      apply: (v, { unit }, env) => v || (isDisrupted(pieceOf(env, unit)) && !disruptedMayRout(env, pieceOf(env, unit))),
    });
    r.contribute({
      id: 'asl.disruption.noRout',
      query: 'rout.stepIllegal',
      ref: 'ASLRB A19.12',
      apply(v, { unit }, env) {
        if (v) return v;
        const p = env.state.pieces[unit];
        if (!p || !isDisrupted(p) || activeRout(env)?.unit === unit) return v;
        return disruptedMayRout(env, p) ? null : DISRUPTED_ROUT;
      },
    });
    // A4.14: a Location holding only Disrupted enemy units may be entered in the MPh (they surrender at once).
    r.contribute({
      id: 'asl.disruption.entry',
      query: 'move.enemyEntryAllowed',
      ref: 'ASLRB A4.14, A19.12',
      apply(v, { to }, env) {
        if (v) return v;
        const there = personnelAt(env, to, otherSide(env.state, env.state.attacker)).filter((e) => isKnownTo(env, e, env.state.attacker));
        const vehicles = Object.values(env.state.pieces).some((e) => e.side !== env.state.attacker && e.loc.kind === 'hex' && locOf(env.state, e) === to && isVehicleDef(defOf(env, e)) && e.tags['wreck'] !== true);
        return there.length > 0 && !vehicles && there.every(isDisrupted);
      },
    });

    // The surrender to an enemy sharing its Location, in any phase.
    for (const event of ['piece.moved', 'piece.created']) {
      r.on({
        id: `asl.disruption.surrender.${event}`,
        event,
        handler(ctx) {
          // "during any phase": not while the game is set up (a test bed or fixture placing its units).
          if (ctx.state.phase === 'setup' || !Object.values(ctx.state.pieces).some((p) => p.loc.kind === 'hex' && isDisrupted(p))) return;
          surrenders(ctx, null, false);
        },
      });
    }
    // And at the start of each side's rout step, to one ADJACENT (after the Voluntary Breaks, before the routs).
    r.procedure<RoutStartSideFn>(ROUT_START_SIDE, (next) => (ctx, side) => {
      surrenders(ctx, side, true);
      next!(ctx, side);
    });

    // A19.12, A11.16: a Disrupted unit still in Melee at the end of the CCPh is eliminated (for Failure to Rout).
    r.on<{ phase: string }>({
      id: 'asl.disruption.melee',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'CCPh') return;
        const doomed = Object.values(ctx.state.pieces).filter((p) => p.loc.kind === 'hex' && isDisrupted(p) && inMelee(ctx, locOf(ctx.state, p))).sort(byId);
        const locs = [...new Set(doomed.map((p) => locOf(ctx.state, p)!))].sort();
        for (const p of doomed) if (ctx.state.pieces[p.id]?.loc.kind === 'hex') eliminate(ctx, p.id, 'Disrupted and still in Melee at the end of the CCPh (ASLRB A19.12, A11.16)');
        if (doomed.length) ctx.proc<FlushFn>(MP.flushLeaderLoss)(ctx);
        for (const loc of locs) {
          if (ctx.state.hexMarkers[loc]?.['melee'] && !ctx.query('cc.meleeHolds', { hex: loc as HexId }, false)) ctx.emit('hex.marker', { hex: loc, key: 'melee', value: null });
        }
      },
    });
  },
};
