import type { Action, Ctx, Decision, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, defOf, isVehicleDef, otherSide, statics } from '../common/pieces';
import { adjacentLocs, hexOfLoc, locKey, locationsOf, parseLoc, type LocId } from '../common/location';
import { PHASE_DECISION } from '../common/turn';
import { inPlaceIllegal, moveInternals, moveState, type MoveState } from '../sk1/movement';
import { P as MP, type CasualtyFn, type FlushFn, type RandomSelectFn } from '../sk1/morale';
import { bestLeadership, isBroken, isGoodOrder, isPinned, mmc, setTags, smc } from '../sk1/status';
import { fortifiedState, isFortified, revealFortified } from '../sk1/fortified';
import { isHidden } from '../sk2/status';
import { revealHex } from '../sk2/hip';
import { isConcealed } from '../sk4/status';
import { concealmentActive, dropConcealment } from '../sk4/concealment';
import { czAt, hiddenBeneathCz, realConcealedAt, removeDummies } from './concealment';
import { askCzWindow } from './czWindow';
import { fortificationsAt, minefieldAt, revealFortification } from './fortifications';
import { findDummy, revealMines } from './mines';
import { verifyLocations } from './controlView';
import { isLax, isStealthy } from './stealth';
import { tiIllegal } from './labor';
import { boobyTrapParams } from './boobyTraps';
import { revealSetDc, setDcRecords } from './dcSet';
import { blazeAt } from './fire';
import { ffeAtHex } from './ffeEnter';
import { isArmedPersonnel } from './prisoners';

/*
 * Searching and Search Casualties (ASLRB A12.152, A12.154; the Concealment Table's Cases A and F; A12.31; A12.33; B23.911;
 * B28.1, B28.47, B28.48; A26.15). Full ASL only: neither Starter Kit rulebook has Searching.
 *
 * - A12.152: "As each Good Order Infantry/Cavalry MMC, or moving stack that contains ≥ one MMC, ends its move it may
 *   attempt to reveal concealed enemy units ... in Accessible hexes (including its own) by expending one additional MF in
 *   its present hex and making a Search dr", none of the searchers Pinned or using Assault Movement. A TI unit may not
 *   (A4.8 "other labor tasks"). The Search is the moving stack's last act (`move.search`): the MF is spent in place and the
 *   move ends there; the stack (every unit of it, leaders included) is TI for the rest of the Player Turn "regardless of
 *   the outcome". A SMC alone never searches (the chart's "MMC only"); a leader with a MMC lends his leadership.
 * - Q&A [K33] to A4.8, A12.152 & D9.31: Infantry in Armored Assault may Search, "but the AFV must end its MPh with the
 *   searchers": the searchers are the Infantry with the AFV, their MF spent on its Armored Assault record, and the AFV's move
 *   ends there (the move halts as a Search ends any move).
 * - The Final dr is "the number of Accessible hexes other than its own of the ATTACKER's choice which the unit/stack may not
 *   Search": the dr comes first, then the choice (the `searchHexes` decision, asked only when the dr leaves a choice).
 *   Any Accessible hex may be left out ("such hexes may include those which the ATTACKER knows contain no hidden units").
 *   Q&A [K33] to A12.152: a searcher on a board edge has no change to the number left out.
 * - drm: -1 per Stealthy searching unit; -1 per HS equivalent beyond one HS (MMC only: a squad is two); + the best
 *   participating leader's leadership; +1 per Lax and per CX searching unit (each condition). The Japanese +2 (G1.63) is
 *   not in play.
 * - "All Searched hexes (including all above-ground Locations in those hexes) automatically reveal their contents,
 *   including the presence of minefields (but not their type and strength) and Fortified Buildings" (every Location of the
 *   hex, Q&A [J1] to A12.152). Hidden units are placed beneath a "?" (A12.31 names .152) and, being in a Location
 *   successfully Searched, lose it at once (the Concealment Table's Cases A and F, which take precedence, A12.121); concealed
 *   units lose their "?"; Dummies are removed. A hidden minefield is shown by a Known Minefield counter, strength down
 *   (B28.48); a Dummy minefield is announced and removed, an unmined hex of a belt marked with a Dummy (B28.47); other hidden
 *   Fortifications are revealed (A12.33); a Fortified Location is revealed (B23.911) and every other Location of the hex is
 *   thereby shown not to be one. The Control of each Location searched is verified (A26.15).
 * - A8.2: Residual FP waits until "Searching" is finished, so the reveal and the Casualty dr come before the Residual FP
 *   attack and the DEFENDER's First Fire at the Search MF (A8.1).
 * - A12.141 (Case C): a concealed searcher in the LOS of a Good Order enemy ground unit within 16 hexes loses its "?" (the
 *   Strip window or the First Fire prompt where none sees it, as for every such activity).
 * - A12.154: the DEFENDER "may make one Casualty dr per Search dr" when a Location searched holds an armed Good Order unit
 *   of his, a minefield, Residual FP or a HE FFE Blast Area (any side's: HE Concentration or Harassing Fire), or he has any Booby Trap capability (B28.9). The choice is the `searchCasualty`
 *   window. The drm are "based on the concealed status at the time of the Search dr" (Q&A [K33]: only units concealed then;
 *   an AFV is no HS): -1 per Stealthy concealed unit, -1 per HS equivalent beyond one HS, the best concealed leader's
 *   leadership if he is not alone (A10.7), +1 per Lax concealed unit. A Final dr ≤ 1 is Casualty Reduction to a searching
 *   unit by Random Selection, every tied unit affected (a leader included, Q&A [Gen25.6] to A12.154; a SMC is wounded). It is
 *   no "?"-loss action.
 *
 * - A23.72: "Searching will reveal ... a hidden Set DC": each one of the DEFENDER's in a Location searched is revealed (open
 *   from then on, its detonator still his record).
 *
 * Not in play (and so not built): Cavalry, the Japanese +2, cellars, rooftops, Night,
 * Gunflashes. Search by Infantry in Armored Assault (Q&A to A4.8, A12.152 & D9.31: allowed, the AFV then ends its MPh with the
 * searchers) is not offered: the combined stack's move is the AFV's (`asl/armoredAssault.ts`), with no Infantry action in it.
 */

export const SEARCH_HEXES_DECISION = 'searchHexes';
export type SearchAction = Action & { type: 'move.search' };
export type SearchHexesAction = Action & { type: 'search.hexes'; leaveOut: HexId[] };

/** What the `searchHexes` decision carries: public (the dr and the hexes it may leave out are the table's). */
export interface SearchHexesData {
  loc: LocId;
  side: SideId;
  dr: number;
  final: number;
  /** How many of `hexes` are left out. */
  leaveOut: number;
  /** The Accessible hexes other than the searchers' own. */
  hexes: HexId[];
}

const isInfantry = (env: QueryEnv, p: Piece) => !!mmc(env, p) || !!smc(env, p);
const isLeader = (env: QueryEnv, p: Piece) => defOf(env, p).kind === 'leader';
/** HS equivalents of the MMC among `ps`: a squad two, a HS or crew one (A12.152, A12.154 drm). */
const hsEquivalents = (env: QueryEnv, ps: Piece[]) => ps.reduce((n, p) => n + (mmc(env, p) ? (mmc(env, p)!.kind === 'squad' ? 2 : 1) : 0), 0);

/** The searching units of a moving stack: its Infantry on the map. */
export const searchers = (env: QueryEnv, ms: MoveState): Piece[] =>
  // In Armored Assault the Infantry with the AFV search (Q&A to A4.8, A12.152 & D9.31), not the AFV.
  (ms.armoredAssault ? ms.armoredAssault.units : ms.units)
    .map((u) => env.state.pieces[u])
    .filter((p): p is Piece => !!p && p.loc.kind === 'hex' && isInfantry(env, p))
    .sort(byId);

/**
 * The Accessible hexes of a Location other than its own (A.8 and the Index "Accessible": an adjacent Location a
 * hypothetical Infantry unit could advance into under normal APh conditions, ignoring any enemy presence): the hexes of
 * its ADJACENT Locations, a Blaze excepted (B25.4: none may enter one). A hex with one Accessible Location is searched
 * whole (Q&A [J1] to A12.152). Public: the map and the Blazes decide it.
 */
export function accessibleHexes(env: QueryEnv, from: LocId): HexId[] {
  const map = statics(env).map;
  const own = hexOfLoc(from);
  const out = new Set<HexId>();
  for (const l of adjacentLocs(env, from)) {
    const h = hexOfLoc(l);
    if (h === own || !map.hex(h) || blazeAt(env, l)) continue;
    out.add(h);
  }
  return [...out].sort();
}

/** Why the moving stack may not Search now (A12.152, A4.8, A4.32), or null. Judged on the searcher's own side only. */
export function searchIllegal(env: QueryEnv): string | null {
  if (env.state.phase !== 'MPh') return 'A Search is made by a stack ending its move in the MPh (ASLRB A12.152)';
  const ms = moveState(env);
  if (!ms || !ms.hex) return 'No stack is moving';
  // Q&A to A4.8, A12.152 & D9.31: the Infantry in Armored Assault may Search, "but the AFV must end its MPh with the searchers".
  const aa = ms.armoredAssault;
  if (ms.vehicle && !aa) return 'Only Infantry MMC Search (ASLRB A12.152)';
  if (aa && (!aa.units.length || aa.hex !== hexOfLoc(ms.hex))) return 'No Infantry is with the AFV in its hex to Search (ASLRB A12.152, D9.31)';
  if (!statics(env).map.hex(hexOfLoc(ms.hex))) return 'A Search is made on the map (ASLRB A12.152)';
  if (ms.halted || ms.ending) return 'The move is over';
  if (ms.dcPending) return 'Finish the DC placement first';
  // Sequence of Play 3.41A: "Non-Bypassing Good Order Infantry/Cavalry may Search"; Cavalry may end its move in Bypass (A13.3), Infantry may not (A4.32).
  if (ms.bypass) return 'A stack in Bypass does not Search: only a non-Bypassing one may (ASLRB A12.152)';
  if (ms.ovr || ms.charge) return 'Not during an Infantry OVR or a berserk charge (ASLRB A4.15, A15.43)';
  const units = searchers(env, ms);
  if (!units.some((p) => mmc(env, p))) return 'A SMC alone does not Search: a MMC, or a stack with one (ASLRB A12.152)';
  if (ms.assault) return 'Assault Movement: no Search (ASLRB A12.152)';
  for (const p of units) {
    if (isPinned(p)) return `${p.id} is pinned: no Search (ASLRB A12.152)`;
    if (isBroken(p) || !isGoodOrder(env, p)) return `${p.id} is not in Good Order: no Search (ASLRB A12.152)`;
    const ti = tiIllegal(p);
    if (ti) return ti;
    const left = aa ? (aa.allowance[p.id] ?? 0) - (aa.spent[p.id] ?? 0) : (ms.allowance[p.id] ?? 0) - (ms.spent[p.id] ?? 0);
    if (left < 1) return 'No MF left for the Search MF (ASLRB A12.152)';
  }
  return aa ? null : inPlaceIllegal(env, ms, 1);
}

/** A drm and its parts, each "label value". */
export interface DrmParts {
  drm: number;
  parts: string[];
}
const sgn = (n: number) => (n > 0 ? `+${n}` : `${n}`);

/** The Search dr's drm (A12.152). */
export function searchDrm(env: QueryEnv, units: Piece[]): DrmParts {
  const parts: string[] = [];
  let drm = 0;
  const stealthy = units.filter((p) => isStealthy(env, p)).length;
  if (stealthy) {
    drm -= stealthy;
    parts.push(`${sgn(-stealthy)} Stealthy`);
  }
  const hs = hsEquivalents(env, units);
  if (hs > 1) {
    drm -= hs - 1;
    parts.push(`${sgn(1 - hs)} HS equivalents beyond one`);
  }
  const lead = bestLeadership(
    env,
    units.filter((p) => isLeader(env, p)),
  );
  if (lead.leader && lead.drm) {
    drm += lead.drm;
    parts.push(`${sgn(lead.drm)} leader`);
  }
  const lax = units.filter((p) => isLax(env, p)).length;
  if (lax) {
    drm += lax;
    parts.push(`+${lax} Lax`);
  }
  const cx = units.filter((p) => p.tags['cx'] === true).length;
  if (cx) {
    drm += cx;
    parts.push(`+${cx} CX`);
  }
  return { drm, parts };
}

/**
 * The Search Casualty drm (A12.154), from the DEFENDING units concealed (or hidden: A12.3 "the equal of concealment") at
 * the time of the Search dr: -1 per Stealthy unit, -1 per HS equivalent beyond one HS, the best leader's leadership if he
 * is not alone (A10.7: another unit of his in his Location), +1 per Lax unit. Known units count nothing (Q&A [K33]).
 */
export function casualtyDrm(env: QueryEnv, concealed: Piece[]): DrmParts {
  const parts: string[] = [];
  let drm = 0;
  const stealthy = concealed.filter((p) => isStealthy(env, p)).length;
  if (stealthy) {
    drm -= stealthy;
    parts.push(`${sgn(-stealthy)} Stealthy`);
  }
  const hs = hsEquivalents(env, concealed);
  if (hs > 1) {
    drm -= hs - 1;
    parts.push(`${sgn(1 - hs)} HS equivalents beyond one`);
  }
  const notAlone = concealed.filter((l) => isLeader(env, l) && Object.values(env.state.pieces).some((o) => o.id !== l.id && o.side === l.side && o.loc.kind === 'hex' && locKey(o.loc) === locKey(l.loc as never) && isInfantry(env, o)));
  const lead = bestLeadership(env, notAlone);
  if (lead.leader && lead.drm) {
    drm += lead.drm;
    parts.push(`${sgn(lead.drm)} leader`);
  }
  const lax = concealed.filter((p) => isLax(env, p)).length;
  if (lax) {
    drm += lax;
    parts.push(`+${lax} Lax`);
  }
  return { drm, parts };
}

/** The DEFENDING Personnel of `side` concealed or hidden in `locs` now (A12.154 "concealed status"). */
export const concealedDefenders = (env: QueryEnv, locs: LocId[], side: SideId): Piece[] => {
  const set = new Set(locs);
  return Object.values(env.state.pieces)
    .filter((p) => p.side === side && p.loc.kind === 'hex' && set.has(locKey(p.loc)) && isInfantry(env, p) && (isConcealed(p) || isHidden(p)))
    .sort(byId);
};

/**
 * Whether the DEFENDER may make a Casualty dr (A12.154): a Location of `locs` holds an armed Good Order unit of his, a
 * minefield of his (a Dummy is none), Residual FP or a HE FFE Blast Area (any side's), or he has any Booby Trap capability (B28.9; "any": on any board).
 */
export function casualtyEntitled(env: QueryEnv, locs: LocId[], defender: SideId): boolean {
  const set = new Set(locs);
  const armed = Object.values(env.state.pieces).some((p) => p.side === defender && p.loc.kind === 'hex' && set.has(locKey(p.loc)) && isInfantry(env, p) && isGoodOrder(env, p) && isArmedPersonnel(env, p));
  if (armed) return true;
  for (const loc of locs) {
    const c = minefieldAt(env, hexOfLoc(loc));
    if (c && c.side === defender && !c.mines?.dummy && parseLoc(loc).level === 0 && !parseLoc(loc).sub) return true;
    if (((env.state.hexMarkers[loc]?.['residualFp'] as number | undefined) ?? 0) > 0) return true;
    if (ffeAtHex(env, hexOfLoc(loc), 'he')) return true;
  }
  return boobyTrapParams(env).some((b) => b.side === defender);
}

/** The Search Casualty dr event (A12.154). `hiddenDrm`: its drm counts units still concealed, shown only when it decided. */
export interface SearchCasualtyEvent {
  side: SideId;
  by: 'search' | 'mopUp';
  loc: LocId;
  dr: number;
  drm?: number;
  final?: number;
  parts?: string[];
  hit: boolean;
  victims: PieceId[];
  hiddenDrm?: true;
}

/**
 * The DEFENDER's Search Casualty dr, asked through the `searchCasualty` window (A12.154 "may"): rolled when he answers yes
 * and something entitles it; a Final dr ≤ 1 Casualty Reduces one of `pool` by Random Selection (ties all, A.9).
 * `open`: whether the window opens at all (its public condition).
 */
export function searchCasualty(ctx: Ctx, opts: Pick<CasualtyPending, 'defender' | 'by' | 'loc' | 'locs' | 'pool' | 'drm' | 'open' | 'hiddenDrm'>) {
  if (!opts.open) return;
  const choice = askCzWindow(ctx, opts.defender, { window: 'searchCasualty', loc: opts.loc, fallback: { yes: true } });
  if (!choice.yes || !casualtyEntitled(ctx, opts.locs, opts.defender)) return;
  const roll = ctx.roll('Search Casualty dr', 1);
  const final = roll.total + opts.drm.drm;
  const hit = final <= 1;
  const pool = opts.pool.filter((u) => ctx.state.pieces[u]?.loc.kind === 'hex').sort();
  const victims = hit && pool.length ? ctx.proc<RandomSelectFn>(MP.randomSelect)(ctx, pool, 1, 'Search Casualty', { ties: true }) : [];
  ctx.emit('asl.search.casualty', {
    side: opts.defender,
    by: opts.by,
    loc: opts.loc,
    dr: roll.total,
    drm: opts.drm.drm,
    final,
    parts: opts.drm.parts,
    hit,
    victims,
    ...(opts.hiddenDrm && opts.drm.drm !== 0 ? { hiddenDrm: true } : {}),
  } satisfies SearchCasualtyEvent);
  for (const v of [...victims].sort()) if (ctx.state.pieces[v]?.loc.kind === 'hex') ctx.proc<CasualtyFn>(MP.casualtyReduce)(ctx, v, 'Search Casualty (ASLRB A12.154)');
  ctx.proc<FlushFn>(MP.flushLeaderLoss)(ctx);
}

/**
 * The Casualty dr waiting for its step (A12.154): what it needs, kept off every view (it names the searchers and counts
 * units still concealed). The step is a decision of its own, resolved at once, so the reveal before it reaches both seats
 * before the window opens; the window's pause then follows a reveal every seat has seen.
 */
export interface CasualtyPending {
  by: 'search' | 'mopUp';
  defender: SideId;
  loc: LocId;
  locs: LocId[];
  pool: PieceId[];
  drm: DrmParts;
  open: boolean;
  hiddenDrm: boolean;
  /** Mopping Up: the building, and the broken units that surrender once the dr is made. */
  building?: string;
  surrender?: PieceId[];
}
export const CASUALTY_EXT = 'asl.search.pending';
export const SEARCH_CASUALTY_STEP = 'searchCasualtyStep';
export const casualtyPending = (env: QueryEnv): CasualtyPending | undefined => env.state.ext[CASUALTY_EXT] as CasualtyPending | undefined;

/** Put the Casualty dr in its step (`kind`: the module's own step decision). */
export function queueCasualty(ctx: Ctx, p: CasualtyPending, kind: string) {
  ctx.emit('asl.search.pending', { state: p });
  ctx.pushDecision({ kind, owner: p.defender, deadlineClass: 'interrupt', data: { by: p.by, loc: p.loc } });
}
/** The step's resolution: the window and the dr; the pending record cleared. Returns what was pending. */
export function runCasualty(ctx: Ctx): CasualtyPending {
  const p = casualtyPending(ctx)!;
  searchCasualty(ctx, p);
  ctx.emit('asl.search.pending', { state: null });
  return p;
}

/** What a searched hex showed (one log line per hex): every count and counter is public by the reveal. */
export interface SearchFoundEvent {
  hex: HexId;
  side: SideId;
  /** Dummy "?" removed. */
  dummies: number;
  /** Concealed units revealed, and hidden ones placed beneath a "?" and revealed, as counters (defs) and Locations. */
  units: { def: string; loc: LocId }[];
  hidden: { def: string; loc: LocId }[];
  mines?: 'presence' | 'dummy';
  forts: string[];
  fortified: LocId[];
  /** The Locations of the hidden Set DC revealed (ASLRB A23.72). */
  setDc?: LocId[];
}

/** Every Location of `hexes` (upper levels and pillboxes included). */
const locsOf = (env: QueryEnv, hexes: HexId[]): LocId[] => hexes.flatMap((h) => locationsOf(env, h));

/** One hex searched by `side` (A12.152): its contents revealed. */
function searchHex(ctx: Ctx, hex: HexId, side: SideId) {
  const enemy = otherSide(ctx.state, side)!;
  const found: SearchFoundEvent = { hex, side: enemy, dummies: 0, units: [], hidden: [], forts: [], fortified: [] };
  const fst = fortifiedState(ctx);
  const ruledOut: LocId[] = [];
  for (const loc of locationsOf(ctx, hex)) {
    const here = (p: Piece) => p.side === enemy && p.loc.kind === 'hex' && locKey(p.loc) === loc;
    // Hidden units, a vehicle among them, are placed beneath a "?" (A12.31; a 5/8" one over a vehicle, A12.2), then the
    // Table's Case A/F takes it.
    const hidden = Object.values(ctx.state.pieces).filter((p) => here(p) && isHidden(p) && (isInfantry(ctx, p) || (isVehicleDef(defOf(ctx, p)) && p.tags['wreck'] !== true))).sort(byId);
    for (const p of hidden) found.hidden.push({ def: p.defId, loc });
    if (hidden.length) hiddenBeneathCz(ctx, loc, enemy);
    // Anything else hidden there (a Gun no unit mans) is revealed outright.
    revealHex(ctx, hex, side, 'search', loc);
    // The Dummies first: then the last real unit's "?" goes with its loss.
    found.dummies += removeDummies(ctx, loc, enemy, 'searched');
    const real = realConcealedAt(ctx, loc, enemy);
    for (const p of real) if (!hidden.some((h) => h.id === p.id)) found.units.push({ def: p.defId, loc });
    if (real.length) dropConcealment(ctx, real.map((p) => p.id), 'searched');
    // A Dummy stack left with nothing beneath (none should be): gone too.
    if (czAt(ctx, loc, enemy).length && !realConcealedAt(ctx, loc, enemy).length) found.dummies += removeDummies(ctx, loc, enemy, 'searched');
    // A hidden Set DC (A23.72).
    for (const r of setDcRecords(ctx).filter((x) => x.loc === loc && x.side === enemy && x.hidden && !x.revealed)) {
      revealSetDc(ctx, r.dc, 'search');
      (found.setDc ??= []).push(loc);
    }
    if (fst && fst.side === enemy && !parseLoc(loc).sub && statics(ctx).map.hex(hex)?.buildingId) {
      if (isFortified(ctx, loc)) {
        revealFortified(ctx, loc, 'search');
        found.fortified.push(loc);
      } else ruledOut.push(loc);
    }
  }
  const c = minefieldAt(ctx, hex);
  if (c && c.side === enemy) {
    if (c.mines?.dummy && !c.mines.found) {
      findDummy(ctx, hex, 'a Dummy minefield found by a Search (ASLRB A12.152, B28.47)');
      found.mines = 'dummy';
    } else if (!c.mines?.dummy && c.hidden && !c.revealed) {
      revealMines(ctx, c, false, 'search');
      found.mines = 'presence';
    }
  }
  for (const f of fortificationsAt(ctx, hex)) {
    if (f.side !== enemy || f.kind === 'mines' || !f.hidden || f.revealed) continue;
    revealFortification(ctx, f.id, 'search');
    found.forts.push(f.kind);
  }
  if (ruledOut.length) ctx.emit('asl.fortified.ruledOut', { locs: ruledOut });
  ctx.emit('asl.search.found', found);
}

/** The searched hexes revealed and the Control verified; then the Casualty dr's step (A12.154). */
function finishSearch(ctx: Ctx, ms: MoveState, searched: HexId[], leftOut: HexId[]) {
  const side = ctx.state.attacker;
  const enemy = otherSide(ctx.state, side)!;
  const loc = ms.hex!;
  ctx.emit('asl.search.hexes', { loc, side, searched, leftOut });
  const locs = locsOf(ctx, searched);
  // "based on the concealed status at the time of the Search dr" (A12.154): before the reveal.
  const drm = casualtyDrm(ctx, concealedDefenders(ctx, locs, enemy));
  for (const h of searched) searchHex(ctx, h, side);
  verifyLocations(ctx, locs.filter((l) => !parseLoc(l).sub));
  // Every unit counted is now revealed, and so is everything that entitles the dr: the window's condition is public.
  const pool = searchers(ctx, moveState(ctx) ?? ms).map((p) => p.id);
  queueCasualty(ctx, { by: 'search', defender: enemy, loc, locs, pool, drm, open: casualtyEntitled(ctx, locs, enemy), hiddenDrm: false }, SEARCH_CASUALTY_STEP);
}

/** After the Casualty dr: Residual FP and the First Fire at the Search MF (A8.2, A8.1); the move then ends. */
function afterSearch(ctx: Ctx) {
  moveInternals.afterMfExpenditure(ctx);
  const after = moveState(ctx);
  if (after && ctx.state.decisions[ctx.state.decisions.length - 1]?.kind !== 'firstFire') {
    moveInternals.finishStack(ctx);
    moveInternals.reAskMover(ctx);
  }
}

/** Every way to leave `n` of `hexes` out (the legal list of the `searchHexes` decision). */
export function leaveOutChoices(hexes: HexId[], n: number): HexId[][] {
  const out: HexId[][] = [];
  const pick = (from: number, acc: HexId[]) => {
    if (acc.length === n) {
      out.push([...acc]);
      return;
    }
    for (let i = from; i < hexes.length; i++) pick(i + 1, [...acc, hexes[i]!]);
  };
  pick(0, []);
  return out;
}

export const searchHexesData = (d: Decision): SearchHexesData => d.data as unknown as SearchHexesData;

/** Why `leaveOut` cannot answer the `searchHexes` decision, or null. */
export function leaveOutIllegal(d: SearchHexesData, leaveOut: HexId[] | undefined): string | null {
  if (!Array.isArray(leaveOut)) return 'Name the hexes left out';
  if (new Set(leaveOut).size !== leaveOut.length) return 'A hex is left out once';
  if (leaveOut.some((h) => !d.hexes.includes(h))) return leaveOut.includes(hexOfLoc(d.loc)) ? 'The searchers\' own hex is always searched (ASLRB A12.152)' : 'Only Accessible hexes are left out (ASLRB A12.152)';
  if (leaveOut.length !== d.leaveOut) return `Leave out exactly ${d.leaveOut} hex${d.leaveOut === 1 ? '' : 'es'}: the Final dr (ASLRB A12.152)`;
  return null;
}

export const aslSearchModule: RuleModule = {
  id: 'asl.search',
  ref: 'ASLRB A12.152, A12.154',
  summary: 'Searching: one MF at the end of a move, the Search dr, the hexes left out, every Location of the rest revealed; the Search Casualty dr.',
  requires: ['asl.concealment', 'asl.labor', 'sk1.movement'],
  install(r) {
    r.event<{ side: SideId; loc: LocId; dr: number; drm: number; final: number; parts: string[]; units: PieceId[]; hexes: HexId[]; leaveOut: number; concealed?: true }>({ type: 'asl.search', apply() {} });
    r.event<{ loc: LocId; side: SideId; searched: HexId[]; leftOut: HexId[] }>({ type: 'asl.search.hexes', apply() {} });
    r.event<SearchFoundEvent>({ type: 'asl.search.found', apply() {} });
    r.event<SearchCasualtyEvent>({ type: 'asl.search.casualty', apply() {} });
    r.event<{ state: CasualtyPending | null }>({
      type: 'asl.search.pending',
      apply(d, p) {
        if (p.state) d.ext[CASUALTY_EXT] = p.state;
        else delete d.ext[CASUALTY_EXT];
      },
    });
    // Nobody's: it names the searchers and counts the DEFENDER's concealed units (it lives within one action).
    r.redact({ id: 'asl.search.pending.redact', ext: CASUALTY_EXT, redactExt: () => undefined, events: ['asl.search.pending'], redactEvent: () => null });
    r.action<Action & { type: 'search.casualty' }>({
      type: 'search.casualty',
      decisionKinds: [SEARCH_CASUALTY_STEP],
      legal: () => [{ type: 'search.casualty' }],
      resolve(ctx, _a, d) {
        ctx.popDecision(d.id);
        runCasualty(ctx);
        afterSearch(ctx);
      },
    });
    r.autoResolver({ id: 'asl.search.casualty.step', decisionKind: SEARCH_CASUALTY_STEP, resolve: () => ({ type: 'search.casualty' }) });
    // A concealed searcher's units and the drm's parts are its owner's (A12.16: verification is "limited to showing only
    // the information needed"): the other side reads the dr, its total drm and the number of hexes left out.
    r.redact({
      id: 'asl.search.redact',
      events: ['asl.search', 'asl.search.casualty'],
      redactEvent(ev, viewer) {
        if (ev.type === 'asl.search') {
          const p = ev.payload as { side: SideId; concealed?: true };
          if (viewer === p.side || !p.concealed) return ev;
          const { units: _u, parts: _p, ...rest } = ev.payload as Record<string, unknown>;
          void _u;
          void _p;
          return { ...ev, payload: rest };
        }
        // A drm counting units still under "?" is shown to the searching side only when it decided the result (A12.2,
        // A12.13 EX: such modifiers are disclosed only when they change the outcome).
        const p = ev.payload as unknown as SearchCasualtyEvent;
        if (viewer === p.side || !p.hiddenDrm) return ev;
        if (p.dr <= 1 !== (p.final ?? p.dr) <= 1) return ev;
        const { drm: _d, final: _f, parts: _q, hiddenDrm: _h, ...rest } = p;
        void _d;
        void _f;
        void _q;
        void _h;
        return { ...ev, payload: rest as unknown as Record<string, unknown> };
      },
    });

    r.action<SearchAction>({
      type: 'move.search',
      decisionKinds: [PHASE_DECISION],
      legal: (env) => (searchIllegal(env) ? [] : [{ type: 'move.search' }]),
      validate: (env) => searchIllegal(env),
      resolve(ctx) {
        const side = ctx.state.attacker;
        const ms0 = moveState(ctx)!;
        const units = searchers(ctx, ms0);
        // A12.141 Case C: Searching costs a concealed searcher its "?" in a Good Order enemy's LOS within 16 hexes.
        if (concealmentActive(ctx)) dropConcealment(ctx, units.map((p) => p.id), 'search', [ms0.hex!]);
        // The MF, in place: the move ends here (A12.152 "ends its move"), its First Fire waiting for the Search (A8.2).
        // In Armored Assault the MF is the Infantry's, on the AFV's record, and the AFV's move ends with theirs (Q&A to A4.8,
        // A12.152 & D9.31).
        if (ms0.armoredAssault) moveInternals.spendInPlaceArmoredAssault(ctx, moveState(ctx) ?? ms0, 1, { halted: true });
        else moveInternals.spendInPlace(ctx, moveState(ctx) ?? ms0, 1, { halted: true });
        const ms = moveState(ctx)!;
        const now = searchers(ctx, ms);
        const { drm, parts } = searchDrm(ctx, now);
        const roll = ctx.roll('Search dr', 1);
        const final = roll.total + drm;
        const hexes = accessibleHexes(ctx, ms.hex!);
        const leaveOut = Math.max(0, Math.min(final, hexes.length));
        const concealed = now.some((p) => isConcealed(p));
        ctx.emit('asl.search', { side, loc: ms.hex!, dr: roll.total, drm, final, parts, units: now.map((p) => p.id), hexes, leaveOut, ...(concealed ? { concealed: true as const } : {}) });
        // "Regardless of the outcome, that unit or moving stack is TI for the remainder of that Player Turn."
        for (const p of now) setTags(ctx, p.id, { ti: true });
        const own = hexOfLoc(ms.hex!);
        if (leaveOut > 0 && leaveOut < hexes.length) {
          ctx.pushDecision({ kind: SEARCH_HEXES_DECISION, owner: side, deadlineClass: 'interrupt', data: { loc: ms.hex!, side, dr: roll.total, final, leaveOut, hexes } satisfies SearchHexesData as unknown as Record<string, unknown> });
          return;
        }
        const searched = leaveOut <= 0 ? [own, ...hexes] : [own];
        finishSearch(ctx, ms, searched, leaveOut <= 0 ? [] : hexes);
      },
    });

    r.action<SearchHexesAction>({
      type: 'search.hexes',
      decisionKinds: [SEARCH_HEXES_DECISION],
      legal: (_env, d) => leaveOutChoices(searchHexesData(d).hexes, searchHexesData(d).leaveOut).map((leaveOut) => ({ type: 'search.hexes', leaveOut }) as SearchHexesAction),
      validate: (_env, a, d) => leaveOutIllegal(searchHexesData(d), a.leaveOut),
      resolve(ctx, a, d) {
        const data = searchHexesData(d);
        ctx.popDecision(d.id);
        const ms = moveState(ctx)!;
        const searched = [hexOfLoc(data.loc), ...data.hexes.filter((h) => !a.leaveOut.includes(h))];
        finishSearch(ctx, ms, searched, [...a.leaveOut].sort());
      },
    });
    // Unanswered: the first hexes by name are left out.
    r.autoResolver({
      id: 'asl.search.hexes.timeout',
      decisionKind: SEARCH_HEXES_DECISION,
      resolve: (_env, d, reason) => (reason === 'timeout' ? { type: 'search.hexes', leaveOut: searchHexesData(d).hexes.slice(0, searchHexesData(d).leaveOut) } : null),
    });
  },
};
