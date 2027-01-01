import type { Action, Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { hexOfLoc, isGroundLoc, locId, locKey, locOf, locationAt, type LocId } from '../common/location';
import { byId, defOf, otherSide, personnelAt, statics, swHeldBy, unitsAt, unpossessedWeaponsAt } from '../common/pieces';
import { noteOriginalDr } from '../common/dice';
import { PHASE_DECISION } from '../common/turn';
import { T, isBroken, isGoodOrder, isPinned, mmc, pieceOf, setTags, smc } from '../sk1/status';
import { eliminate } from '../sk1/morale';
import { FP, type BeforeApplyFn, type BeforeApplyInfo } from '../sk1/fire';
import { hasFeature } from '../sk1/terrain';
import { ppCarried } from '../sk1/movement';
import { moveState } from '../sk1/moveState';
import { AP, type AdvanceEnterFn } from '../sk1/advance';
import { hasLos } from '../sk1/known';
import { isHidden } from '../sk2/status';
import { hiddenActs } from '../sk2/hip';
import { isConcealed } from '../sk4/status';
import { gainConcealment } from '../sk4/concealment';
import { czAt, hiddenPossibleLocs, isCz, revealBeneathCz, settle } from './concealment';
import { isWaterObstacle } from './water';
import { isEncircled } from './encirclement';
import { onWire } from './wire';
import { blazeAt } from './fire';
import { isRubbled } from './rubble';

/*
 * Sewers (ASLRB B8.1–B8.5), usable only where a scenario's SSR (or its balance) says so: the `sewers` SSR module, with the
 * sides granted Sewer Movement capability (`SewersParams.sides`).
 *
 * - **Manhole Locations** (B8.1): the ground level Location of a hex marked with a black circle (`manhole` feature), or of a
 *   paved road hex where at least three hexsides are crossed by a road (EX: 1Y9). A Manhole covered by rubble or a Blaze is
 *   treated as no Manhole (B8.5): no entrance or exit through it and no Sewer Emergence dr beneath it; the Sewer Location
 *   beneath it still exists.
 * - **The Sewer Location** (B8.2) `<hex>:sewer` beneath each Manhole: a Location of its own, one level below its Manhole.
 *   It has LOS only to Sewer Locations of the same or an adjacent hex, and to the Manhole Location directly above once a
 *   Sewer Emergence dr has discovered its units earlier that Player Turn (reciprocal, A6.5). Never overstacked (A5.6 per side,
 *   `stack.limit` already). It is ADJACENT (A.8) to its Manhole (the APh's vertical advance) and to the Sewer Locations of
 *   adjacent Manhole hexes (B8.44); no ordinary move, rout, advance or withdrawal enters it (B8.4, B8.45, Q&A to A11.41).
 * - **Attacks** (B8.3): only by a unit with LOS; all fire vs a unit in a sewer is PBF and takes -2 (the Terrain Chart's -2,
 *   which incorporates Hazardous Movement, Q&A to B8.3) whatever the phase; the Sewer Location has no TEM; no vehicle,
 *   ordnance, IFE or OBA fires into it. A discovered stack is subject only to Defensive Fire from opposing Infantry in its
 *   Manhole Location, Final Fire in the DFPh (Q&A to the ASOP & B8.42: no First Fire from above ground), without the benefit
 *   of concealment, though its "?" stays (B8.42). Sewer units attack the Manhole above only in the AFPh after a dr ≥ 7
 *   discovered them (B8.43); opposing sewer units in ADJACENT Sewer Locations fire at each other in the DFPh and AFPh
 *   (B8.44), halved as Area Fire only in the AFPh (Q&A to B8.44).
 * - **Sewer Movement** (B8.4, B8.41), `sewer.move`: Good Order Infantry or a Dummy stack in a Manhole Location at the start
 *   of its MPh enters at the cost of all its MF; a side not granted the capability enters only with a leader in the stack
 *   who passes a 4TC first (Q&A to B8.4: the stack is formed first; a leader failing it takes no other action that phase).
 *   Units portaging more than their IPC, pushing a Gun, broken or berserk (B8.45), or on Wire (B26.4) may not. Units moving
 *   together form one stack beneath a "?" (always concealed). A dr (∆) decides who moves it: 6–7 (+1 while lost) the stack is
 *   lost and the DEFENDER chooses where it goes; a lost stack's Final dr ≤ 5 is found again. The destination is a Sewer
 *   Location within three hexes, reached without passing beneath a Water Obstacle hex, not the one it is in, not enemy
 *   occupied, ending ADJACENT to an enemy one only if both are beneath Manholes (B8.44, always true of a Sewer Location
 *   here), and not one a DC has rubbled (B8.5). Units in a sewer must move each MPh (`phase.endBlocked` while one can); a
 *   stack that cannot is eliminated at the MPh's end.
 * - **Sewer Emergence** (B8.42) at the end of the MPh (ASOP 3.41A): one dr per stack, the chart's drm applied; ≤ 4 may
 *   emerge concealed in the APh (the vertical advance into the Manhole Location, even an enemy-occupied one, not a Fortified
 *   Building Location it could not enter from outside, Q&A to B8.44 & B23.922); 5–6 not this Game Turn; ≥ 7 discovered.
 *   Units that left an Encircled Location that turn are pinned and CX upon advancing out (B8.41). The APh's other use is an
 *   advance into CC with an ADJACENT enemy sewer stack (B8.44); sewer units are never locked in Melee.
 * - **Broken or berserk** in a sewer: eliminated (B8.45). **DC** in a Sewer Location (B8.5): a rubble result as for a stone
 *   building eliminates all units and SW there, and no Sewer Movement may enter that hex afterwards.
 */

export const SEWERS_MODULE = 'sewers';
export const SEWER_MOVE = 'sewer.move';
export const SEWER_DEST_DECISION = 'asl.sewerDest';
export const SEWER_DEST = 'sewer.dest';
/** B8.42's asterisked drm: the DEFENDER, after the dr, chooses which concealed/hidden units (if any) to reveal for them. */
export const SEWER_REVEAL_DECISION = 'asl.sewerReveal';
export const SEWER_REVEAL = 'sewer.reveal';
export interface SewerRevealQuestion {
  /** The sewer stack's Location and side, its dr and the drm already applied (the lines that need no reveal). */
  loc: LocId;
  side: SideId;
  dr: number;
  drm: number;
  /** The DEFENDER's concealed/hidden Good Order MMC in the Manhole Location (+1 each) and non-Dummy units in an adjacent
   * Sewer Location (+1 once): the owner's view only. */
  go: PieceId[];
  adj: PieceId[];
}
export type SewerRevealAction = Action & { type: typeof SEWER_REVEAL; units: PieceId[] };
export const SEWER_EXT = 'asl.sewers';
export const SEWER_RANGE = 3;

export interface SewersParams {
  /** The sides granted Sewer Movement capability (B8.4); any other side enters only with a leader passing a 4TC. */
  sides: SideId[];
  /** The card's name for the rule (e.g. 'Balance'), for messages. */
  rule?: string;
}

export type EmergenceResult = 'emerge' | 'wait' | 'discovered';

export interface SewerState {
  /** Sewer Locations whose stack is lost (the "Lost ?" side up). */
  lost?: LocId[];
  /** This Player Turn's Sewer Emergence results, by Sewer Location (B8.42). */
  emergence?: Record<LocId, EmergenceResult>;
  /** Units that entered the sewer this Player Turn from an Encircled Location (B8.41). */
  encircled?: PieceId[];
  /** Units that advanced out of a sewer this APh (they may keep their "?", B8.42). */
  emerged?: PieceId[];
  /** The Manhole Locations units entered the sewer from this Player Turn: one combined stack each (B8.41). */
  entered?: LocId[];
  /** Hexes whose Sewer Location a DC rubbled (B8.5): no Sewer Movement into them. */
  rubbled?: HexId[];
}

export interface SewerMoveAction extends Action {
  type: 'sewer.move';
  units: PieceId[];
}
export interface SewerDestAction extends Action {
  type: 'sewer.dest';
  to: LocId;
}
export interface SewerDestQuestion {
  /** The moving side: only it is shown `units` (the stack is concealed, B8.41). */
  side: SideId;
  units: PieceId[];
  from: LocId;
  options: LocId[];
  lost: boolean;
  dr: number;
  drm: number;
}

export const sewersParams = (env: QueryEnv): SewersParams | null => {
  const s = statics(env).scenario.ssr.find((r) => r.module === SEWERS_MODULE);
  return s ? ((s.params as unknown as SewersParams | undefined) ?? { sides: [] }) : null;
};
export const sewersActive = (env: QueryEnv): boolean => sewersParams(env) !== null;
export const sewerState = (env: QueryEnv): SewerState => (env.state.ext[SEWER_EXT] as SewerState | undefined) ?? {};
const setState = (ctx: Ctx, patch: Partial<SewerState>) => ctx.emit(SEWER_EXT, { state: { ...sewerState(ctx), ...patch } });

export const sewerLoc = (hex: HexId): LocId => locId(hex, 0, 'sewer');
export const isSewerLoc = (loc: LocId | null | undefined): boolean => !!loc && loc.endsWith(':sewer');
const ruleName = (env: QueryEnv) => sewersParams(env)?.rule ?? 'SSR';

/** The number of a hex's hexsides crossed by a road (B8.1). */
function roadHexsides(env: QueryEnv, hex: HexId): number {
  const map = statics(env).map;
  if (!map.roadHexside) return 0;
  return map.neighbors(hex).filter((n) => map.roadHexside!(hex, n)).length;
}

/** Whether a hex is printed as a Manhole: a black circle, or a paved road hex with ≥ 3 road hexsides (B8.1). */
export function isManholeHex(env: QueryEnv, hex: HexId): boolean {
  const h = statics(env).map.hex(hex);
  if (!h) return false;
  if (h.features.includes('manhole')) return true;
  return h.features.includes('road:paved') && roadHexsides(env, hex) >= 3;
}

/** Whether a hex's Sewer Location exists (sewers in use and a Manhole printed there). */
export const hasSewer = (env: QueryEnv, hex: HexId): boolean => sewersActive(env) && isManholeHex(env, hex);

/** Whether a Manhole may be used to enter or leave the sewer: not covered by rubble or a Blaze (B8.5, B24.4). */
export function manholeOpen(env: QueryEnv, hex: HexId): boolean {
  if (!hasSewer(env, hex)) return false;
  if (blazeAt(env, hex)) return false;
  if (isRubbled(env, hex) || hasFeature(env, hex, 'rubble')) return false;
  return true;
}

/** The Sewer Locations of the hexes adjacent to `hex`. */
const adjacentSewers = (env: QueryEnv, hex: HexId): LocId[] => statics(env).map.neighbors(hex).filter((n) => hasSewer(env, n)).map(sewerLoc);

/** Units of `side` in a Sewer Location: personnel and "?". */
const sewerStack = (env: QueryEnv, loc: LocId, side: SideId): Piece[] =>
  Object.values(env.state.pieces)
    .filter((p) => p.side === side && p.loc.kind === 'hex' && locKey(p.loc) === loc && (isCz(p) || !!mmc(env, p) || !!smc(env, p)))
    .sort(byId);
const enemyIn = (env: QueryEnv, loc: LocId, side: SideId): boolean => sewerStack(env, loc, otherSide(env.state, side)).length > 0;

/**
 * The Sewer Locations a stack in `from` may move to (B8.41, B8.44, B8.5, B8.4): within three hexes along Sewer Locations that
 * are not beneath a Water Obstacle hex, not `from` itself, not enemy-occupied, not rubbled by a DC.
 */
export function sewerDestinations(env: QueryEnv, from: LocId, side: SideId): LocId[] {
  const start = hexOfLoc(from);
  const rubbled = new Set(sewerState(env).rubbled ?? []);
  const map = statics(env).map;
  // Sewer movement "cannot be used to move beneath any Water Obstacle hex" (B8.4): the three hexes are counted through
  // hexes that are not Water Obstacles.
  const dist = new Map<HexId, number>([[start, 0]]);
  let frontier = [start];
  for (let d = 1; d <= SEWER_RANGE; d++) {
    const next: HexId[] = [];
    for (const h of frontier) {
      for (const n of map.neighbors(h)) {
        if (dist.has(n) || !map.hex(n) || isWaterObstacle(env, n)) continue;
        dist.set(n, d);
        next.push(n);
      }
    }
    frontier = next;
  }
  return [...dist.keys()]
    .filter((h) => h !== start && hasSewer(env, h) && !rubbled.has(h) && env.query('hex.inPlay', { hex: h }, true))
    .map(sewerLoc)
    .filter((l) => !enemyIn(env, l, side))
    .sort();
}

/** Why `units` may not use Sewer Movement now, or null (B8.4, B8.41, B8.45, B26.4). */
export function sewerMoveIllegal(env: QueryEnv, units: PieceId[]): string | null {
  const q = sewersParams(env);
  if (!q) return `Sewers are not usable in this scenario (ASLRB B8.1)`;
  if (env.state.phase !== 'MPh') return 'Sewer Movement starts at the start of the MPh (ASLRB B8.4)';
  if (moveState(env)) return 'Finish moving the current stack first';
  if (!units.length) return 'Select units to move';
  const pieces = units.map((u) => env.state.pieces[u]);
  if (pieces.some((p) => !p || p.side !== env.state.attacker || p.loc.kind !== 'hex')) return 'Not your units on the map';
  const locs = new Set(pieces.map((p) => locKey(p!.loc as never)));
  if (locs.size !== 1) return 'Units using Sewer Movement together start in one Location (ASLRB B8.41)';
  const from = [...locs][0]!;
  const side = pieces[0]!.side;
  const inSewer = isSewerLoc(from);
  const hex = hexOfLoc(from);
  if (!inSewer) {
    if (!isGroundLoc(from) || !hasSewer(env, hex)) return 'Sewer Movement starts in or beneath a Manhole Location (ASLRB B8.1, B8.41)';
    if (!manholeOpen(env, hex)) return 'This Manhole is covered by rubble or a Blaze: it is treated as no Manhole (ASLRB B8.5)';
    if ((sewerState(env).entered ?? []).includes(from)) return 'Units starting their MPh in one Location use Sewer Movement as one combined stack: it has gone already (ASLRB B8.41)';
  } else {
    // The whole stack moves, every MPh (B8.41); its "?" go with it.
    const all = sewerStack(env, from, side).filter((p) => !isCz(p)).map((p) => p.id);
    if (all.some((u) => !units.includes(u))) return 'Units in a sewer move as one stack (ASLRB B8.41)';
  }
  const real = pieces.filter((p) => !isCz(p)) as Piece[];
  for (const p of real) {
    if (!mmc(env, p) && !smc(env, p)) return `${p.id} is not Infantry: only Good Order Infantry use the sewers (ASLRB B8.4)`;
    if (isBroken(p) || p.tags['berserk'] === true) return `${p.id} is broken or berserk: it may never enter a sewer (ASLRB B8.45)`;
    if (!isGoodOrder(env, p)) return `${p.id} is not in Good Order (ASLRB B8.4)`;
    if (isPinned(p)) return `${p.id} is pinned`;
    if (p.tags[T.moved]) return `${p.id} has already moved this phase`;
    if (onWire(p)) return `${p.id} is on Wire: no Sewer Movement (ASLRB B26.4)`;
    if (swHeldBy(env.state, p.id).some((w) => defOf(env, w).kind === 'gun')) return `${p.id} pushes a Gun: none may enter a sewer (ASLRB B8.4)`;
    if (ppCarried(env, p.id) > env.query('unit.ipc', { unit: p.id }, 0)) return `${p.id} portages more than its IPC (ASLRB B8.4)`;
  }
  if (!inSewer) {
    // The ordinary start-of-move refusals still hold (fire markers, Melee, entry turns...).
    const why = real.length ? env.query('move.cannotStart', { units: real.map((p) => p.id), doubleTime: false, assault: false }, null) : null;
    if (why) return why;
    if (!q.sides.includes(side) && !real.some((p) => isTcLeader(env, p))) {
      return `Only units granted Sewer Movement by ${ruleName(env)}, or a stack with a Good Order leader who passes a 4TC, may enter the sewer (ASLRB B8.4)`;
    }
  }
  if (!sewerDestinations(env, from, side).length) return 'No Sewer Location within three hexes may be entered (ASLRB B8.41)';
  return null;
}

const isTcLeader = (env: QueryEnv, p: Piece) => !!smc(env, p) && defOf(env, p).kind === 'leader' && isGoodOrder(env, p) && !isPinned(p);

/** The stacks of `side` in a sewer that have not moved this MPh. */
export function sewerStacksToMove(env: QueryEnv, side: SideId): { loc: LocId; units: PieceId[] }[] {
  const byLoc = new Map<LocId, PieceId[]>();
  for (const p of Object.values(env.state.pieces).sort(byId)) {
    if (p.side !== side || p.loc.kind !== 'hex' || !isSewerLoc(locKey(p.loc))) continue;
    if (!isCz(p) && !mmc(env, p) && !smc(env, p)) continue;
    const l = locKey(p.loc);
    byLoc.set(l, [...(byLoc.get(l) ?? []), p.id]);
  }
  return [...byLoc].filter(([, us]) => us.every((u) => isCz(env.state.pieces[u]) || !env.state.pieces[u]!.tags[T.moved]) && us.some((u) => !env.state.pieces[u]!.tags[T.moved])).map(([loc, units]) => ({ loc, units }));
}

/**
 * The Sewer Emergence dr's drm for a stack in `loc` (B8.42): the chart's lines that apply as things are seen, with their
 * labels, and the enemy units whose asterisked drm apply only if they are revealed: "* Any such concealed unit must be
 * momentarily revealed (and hidden units placed on board) for this drm to apply, but the DEFENDER may do so at his own
 * option after the dr is made." `go`: concealed or hidden Good Order MMC in the Manhole Location (+1 each); `adj`: the
 * non-Dummy units in an adjacent Sewer Location (always concealed there, B8.41), +1 once, unless an unconcealed one
 * already gives it.
 */
export function emergenceDrm(env: QueryEnv, loc: LocId, side: SideId): { drm: number; lines: { label: string; drm: number }[]; go: PieceId[]; adj: PieceId[] } {
  const hex = hexOfLoc(loc);
  const enemy = otherSide(env.state, side);
  const lines: { label: string; drm: number }[] = [];
  const above = unitsAt(env, hex);
  if (above.some((p) => p.side === side)) lines.push({ label: 'Manhole Location occupied by other friendly units', drm: -1 });
  const building = /building/.test(statics(env).terrain[statics(env).map.hex(hex)?.terrain ?? '']?.id ?? '') && statics(env).map.hex(hex)?.buildingId;
  // Enemy units seen by the rule: hidden ones are not in LOS (A12.3: Hidden status is the equal of concealment, and the
  // asterisked lines below are the only ones that reveal).
  const enemies = Object.values(env.state.pieces).filter((p) => p.side === enemy && p.loc.kind === 'hex' && !isHidden(p) && (!!mmc(env, p) || !!smc(env, p) || defOf(env, p).kind === 'vehicle') && p.tags['wreck'] !== true);
  if (building) {
    if (!above.some((p) => p.side === enemy)) lines.push({ label: 'Manhole in a building Location unoccupied by enemy units', drm: -1 });
  } else {
    const seen = enemies.some((e) => {
      const from = locOf(env.state, e);
      if (!from || isSewerLoc(from)) return false;
      const tr = from === hex ? { clear: true, hindrance: 0 } : env.query('los.trace', { from, to: hex }, { clear: true, hindrance: 0, parts: [] });
      return tr.clear && tr.hindrance < 2;
    });
    if (!seen) lines.push({ label: 'Manhole not in enemy LOS (or every such LOS Hindered by ≥ +2)', drm: -1 });
  }
  if ((sewerState(env).lost ?? []).includes(loc)) lines.push({ label: 'lost', drm: 1 });
  const veiled = (p: Piece) => isConcealed(p) || isHidden(p);
  const goMmc = personnelAt(env, hex, enemy).filter((p) => !!mmc(env, p) && isGoodOrder(env, p));
  const goShown = goMmc.filter((p) => !veiled(p));
  if (goShown.length) lines.push({ label: `${goShown.length} enemy Good Order MMC in the Manhole Location`, drm: goShown.length });
  const adjUnits = adjacentSewers(env, hex).flatMap((l) => personnelAt(env, l, enemy));
  const adjShown = adjUnits.some((p) => !veiled(p));
  if (adjShown) lines.push({ label: 'enemy units in an adjacent Sewer Location', drm: 1 });
  return {
    drm: lines.reduce((n, l) => n + l.drm, 0),
    lines,
    go: goMmc.filter(veiled).map((p) => p.id).sort(),
    adj: adjShown ? [] : adjUnits.filter(veiled).map((p) => p.id).sort(),
  };
}

/**
 * Whether the DEFENDER is asked about revealing for a stack's Sewer Emergence dr, judged on what both players see, so
 * neither the question nor its absence tells the sewer side anything: a "?" of his in the Manhole Location or in an
 * adjacent Sewer Location, or a Manhole Location where the card lets him hold hidden units; and a result short of
 * "discovered" (a higher Final dr changes nothing there).
 */
function revealAsked(env: QueryEnv, loc: LocId, side: SideId, final: number): boolean {
  if (emergenceOf(final) === 'discovered') return false;
  const hex = hexOfLoc(loc);
  const enemy = otherSide(env.state, side);
  if (czAt(env, hex, enemy).length || adjacentSewers(env, hex).some((l) => czAt(env, l, enemy).length)) return true;
  const spots = hiddenPossibleLocs(env, enemy);
  return spots === 'anywhere' || spots.some((l) => hexOfLoc(l) === hex && !isSewerLoc(l));
}

/** The reveals worth offering: for each result better for the DEFENDER than declining, the fewest units that reach it. */
export function revealOptions(q: SewerRevealQuestion): PieceId[][] {
  const base = emergenceOf(q.dr + q.drm);
  const out: PieceId[][] = [];
  const seen = new Set<EmergenceResult>([base]);
  for (let g = 0; g <= q.go.length; g++) {
    for (const a of q.adj.length ? [0, 1] : [0]) {
      const res = emergenceOf(q.dr + q.drm + g + a);
      if (seen.has(res)) continue;
      seen.add(res);
      out.push([...q.go.slice(0, g), ...(a ? [q.adj[0]!] : [])].sort());
    }
  }
  // The best (the highest Final dr) first.
  return out.reverse();
}

const emergenceOf = (dr: number): EmergenceResult => (dr <= 4 ? 'emerge' : dr <= 6 ? 'wait' : 'discovered');

/** The pieces that move with `units` into a sewer: the "?" of their stack when the whole concealed stack goes. */
function moversOf(env: QueryEnv, units: PieceId[], from: LocId, side: SideId): PieceId[] {
  const set = new Set(units);
  const leftConcealed = Object.values(env.state.pieces).some((p) => p.side === side && p.loc.kind === 'hex' && locKey(p.loc) === from && !isCz(p) && isConcealed(p) && !set.has(p.id));
  if (!leftConcealed) for (const c of czAt(env, from, side)) set.add(c.id);
  return [...set].sort();
}

function resolveSewerMove(ctx: Ctx, a: SewerMoveAction) {
  const q = sewersParams(ctx)!;
  const first = pieceOf(ctx, a.units[0]!);
  const side = first.side;
  const from = locKey(first.loc as never);
  const inSewer = isSewerLoc(from);
  const real = a.units.filter((u) => !isCz(ctx.state.pieces[u]));
  // B8.4: a side not granted the capability enters only behind a leader passing a 4TC (the stack formed first, Q&A to B8.4).
  if (!inSewer && !q.sides.includes(side)) {
    const leaders = real.map((u) => pieceOf(ctx, u)).filter((p) => isTcLeader(ctx, p));
    const leader = leaders.sort((x, y) => (smc(ctx, y)?.morale ?? 0) - (smc(ctx, x)?.morale ?? 0) || byId(x, y))[0]!;
    const morale = ctx.query('unit.morale', { unit: leader.id, check: 'Sewer Movement 4TC' }, smc(ctx, leader)?.morale ?? 0);
    const tc = ctx.roll(`Sewer Movement 4TC for ${leader.id} (ASLRB B8.4)`);
    noteOriginalDr(ctx, tc, 'TC', side, leader.id);
    const passed = tc.total + 4 <= morale;
    ctx.emit('asl.sewer.tc', { side, leader: leader.id, units: real, dr: tc.dice, drm: 4, morale, passed });
    if (!passed) {
      // "A leader failing the 4TC can't do another action that phase" (Q&A to B8.4); the others may still act.
      setTags(ctx, leader.id, { [T.moved]: true });
      return;
    }
  }
  const lost = (sewerState(ctx).lost ?? []).includes(from);
  const roll = ctx.roll(`Sewer Movement dr (ASLRB B8.41)`, 1);
  const drm = lost ? 1 : 0;
  const final = roll.total + drm;
  const nowLost = final >= 6;
  const options = sewerDestinations(ctx, from, side);
  const chooser = nowLost ? otherSide(ctx.state, side) : side;
  const question: SewerDestQuestion = { side, units: [...a.units].sort(), from, options, lost: nowLost, dr: roll.total, drm };
  const answer = (ctx.answer() ?? ctx.suspend({ kind: SEWER_DEST_DECISION, owner: chooser, deadlineClass: 'interrupt', data: question as unknown as Record<string, unknown> })) as SewerDestAction;
  const to = options.includes(answer.to) ? answer.to : options[0]!;
  const movers = inSewer ? sewerStack(ctx, from, side).map((p) => p.id) : moversOf(ctx, a.units, from, side);
  const encircled = inSewer ? [] : real.filter((u) => isEncircled(ctx, u));
  ctx.emit('asl.sewer.moved', { units: movers.filter((u) => !isCz(ctx.state.pieces[u])), side, from, to, dr: roll.total, drm, lost: nowLost, by: chooser });
  // A hidden unit about to move is first placed beneath a "?" (A12.32).
  for (const u of real) hiddenActs(ctx, u, 'moved');
  // The "?" first, so no stack is ever left with a lone "?" (which `settle` would remove) part way through; a piece a rule
  // took off meanwhile stays off.
  for (const u of [...movers].sort((x, y) => Number(!isCz(ctx.state.pieces[x])) - Number(!isCz(ctx.state.pieces[y])))) {
    if (ctx.state.pieces[u]?.loc.kind === 'hex') ctx.emit('piece.moved', { id: u, loc: locationAt(to) });
  }
  // "A unit using Sewer Movement is always concealed ... even if not concealed prior to entry" (B8.41).
  gainConcealment(ctx, real, 'Sewer Movement (ASLRB B8.41)');
  settle(ctx, to, side);
  settle(ctx, from, side);
  for (const u of real) setTags(ctx, u, { [T.moved]: true });
  const st = sewerState(ctx);
  const lostNow = new Set((st.lost ?? []).filter((l) => l !== from));
  if (nowLost) lostNow.add(to);
  setState(ctx, {
    lost: [...lostNow].sort(),
    ...(encircled.length ? { encircled: [...new Set([...(st.encircled ?? []), ...encircled])].sort() } : {}),
    ...(inSewer ? {} : { entered: [...new Set([...(st.entered ?? []), from])].sort() }),
  });
}

/** The Sewer Emergence drs of `side`'s stacks at the end of its MPh, after eliminating those that could not move (B8.41, B8.42). */
function endOfMph(ctx: Ctx) {
  const side = ctx.state.attacker;
  // "If they are unable to move to a new Sewer Location, they are eliminated."
  for (const s of sewerStacksToMove(ctx, side)) {
    for (const u of s.units) {
      const p = ctx.state.pieces[u];
      if (!p || p.loc.kind !== 'hex') continue;
      for (const w of swHeldBy(ctx.state, u)) ctx.emit('piece.eliminated', { id: w.id, reason: 'unable to move in the sewer (ASLRB B8.41)' });
      if (isCz(p)) ctx.emit('piece.eliminated', { id: u, reason: 'unable to move in the sewer (ASLRB B8.41)' });
      else eliminate(ctx, u, 'unable to move to a new Sewer Location (ASLRB B8.41)');
    }
  }
  const locs = [...new Set(Object.values(ctx.state.pieces).filter((p) => p.side === side && p.loc.kind === 'hex' && isSewerLoc(locKey(p.loc)) && (isCz(p) || !!mmc(ctx, p) || !!smc(ctx, p))).map((p) => locKey(p.loc as never)))].sort();
  const emergence: Record<LocId, EmergenceResult> = { ...(sewerState(ctx).emergence ?? {}) };
  for (const loc of locs) {
    // No Sewer Emergence dr beneath a Manhole covered by rubble or a Blaze (B8.5).
    if (!manholeOpen(ctx, hexOfLoc(loc))) {
      ctx.emit('asl.sewer.emergence', { loc, side, none: true });
      continue;
    }
    const { drm: seenDrm, lines, go, adj } = emergenceDrm(ctx, loc, side);
    const dr = ctx.roll(`Sewer Emergence dr for ${loc} (ASLRB B8.42)`, 1).total;
    let drm = seenDrm;
    const revealed: PieceId[] = [];
    // The asterisked drm: the DEFENDER may reveal, after the dr, the concealed units ("momentarily", their "?" kept) and
    // place hidden ones on board (beneath a "?", A12.3) for them to apply.
    if (revealAsked(ctx, loc, side, dr + drm)) {
      const enemy = otherSide(ctx.state, side);
      const question: SewerRevealQuestion = { loc, side, dr, drm, go, adj };
      const answer = (ctx.answer() ?? ctx.suspend({ kind: SEWER_REVEAL_DECISION, owner: enemy, deadlineClass: 'interrupt', data: question as unknown as Record<string, unknown> })) as SewerRevealAction;
      const chosen = new Set((answer.units ?? []).filter((u) => go.includes(u) || adj.includes(u)));
      const g = go.filter((u) => chosen.has(u));
      const a = adj.filter((u) => chosen.has(u));
      if (g.length) lines.push({ label: `${g.length} enemy Good Order MMC in the Manhole Location (revealed)`, drm: g.length });
      if (a.length) lines.push({ label: 'enemy units in an adjacent Sewer Location (revealed)', drm: 1 });
      drm += g.length + (a.length ? 1 : 0);
      for (const u of [...g, ...a].sort()) {
        const p = ctx.state.pieces[u]!;
        if (isHidden(p)) revealBeneathCz(ctx, p);
        ctx.emit('asl.cz.shown', { loc: locKey(ctx.state.pieces[u]!.loc as never), side: enemy, def: p.defId, reason: 'sewer' });
        revealed.push(u);
      }
    }
    const result = emergenceOf(dr + drm);
    ctx.emit('asl.sewer.emergence', { loc, side, dr, drm, lines, result, ...(revealed.length ? { revealed } : {}) });
    emergence[loc] = result;
  }
  setState(ctx, { emergence });
}

/** Whether a Sewer Location's stack was discovered by this Player Turn's Sewer Emergence dr (B8.2, B8.42). */
export const isDiscovered = (env: QueryEnv, loc: LocId): boolean => sewerState(env).emergence?.[loc] === 'discovered';

/** LOS to or from a Sewer Location (B8.2), or null when neither end is one. */
function sewerLos(env: QueryEnv, from: LocId, to: LocId): { clear: boolean; why?: string } | null {
  const a = isSewerLoc(from);
  const b = isSewerLoc(to);
  if (!a && !b) return null;
  const ha = hexOfLoc(from);
  const hb = hexOfLoc(to);
  if (a && b) return ha === hb || statics(env).map.distance(ha, hb) === 1 ? { clear: true } : { clear: false, why: 'Sewer Locations see only those of the same or an adjacent hex (ASLRB B8.2)' };
  const sewer = a ? from : to;
  const other = a ? to : from;
  if (other === hexOfLoc(sewer) && isDiscovered(env, sewer)) return { clear: true };
  return { clear: false, why: 'A unit in a sewer is out of LOS of units above ground until a Sewer Emergence dr discovers it (ASLRB B8.2)' };
}

/** Why a fire attack at or from a Sewer Location may not be made, or null (B8.3, B8.42, B8.43, B8.44). */
export function sewerFireIllegal(env: QueryEnv, firers: Piece[], target: LocId, side: SideId, mode: string, ordnanceLike: boolean): string | null {
  const into = isSewerLoc(target);
  const fromLocs = [...new Set(firers.map((p) => locOf(env.state, p)).filter((l): l is LocId => !!l))];
  const outOf = fromLocs.some(isSewerLoc);
  if (!into && !outOf) return null;
  const phase = env.state.phase;
  if (into) {
    if (ordnanceLike) return 'Neither a vehicle nor ordnance, IFE or OBA may fire into a sewer (ASLRB B8.3)';
    if (firers.some((p) => defOf(env, p).kind === 'vehicle')) return 'Neither a vehicle nor ordnance, IFE or OBA may fire into a sewer (ASLRB B8.3)';
  }
  for (const from of fromLocs) {
    if (isSewerLoc(from) && isSewerLoc(target)) {
      if (from === target) continue;
      if (phase !== 'DFPh' && phase !== 'AFPh') return 'Units in ADJACENT Sewer Locations fire at each other in the DFPh and AFPh only (ASLRB B8.44)';
      continue;
    }
    if (isSewerLoc(from)) {
      // Up into the Manhole Location: only in the AFPh, after a dr ≥ 7 discovered the stack (B8.43).
      if (!(phase === 'AFPh' && hexOfLoc(from) === target && isDiscovered(env, from))) return 'A unit in a sewer attacks the Manhole Location above it only in the AFPh after a Sewer Emergence dr ≥ 7 (ASLRB B8.43)';
      continue;
    }
    // Down into the sewer from the Manhole Location: Defensive (Final) Fire by Infantry at a discovered stack (B8.42; Q&A
    // to the ASOP & B8.42: no First Fire from above ground).
    if (!(phase === 'DFPh' && mode === 'final' && from === hexOfLoc(target) && isDiscovered(env, target) && side !== env.state.attacker)) {
      return 'A sewer stack is attacked from above only by Defensive Fire from opposing Infantry in its Manhole Location after a Sewer Emergence dr ≥ 7 (ASLRB B8.42, B8.3)';
    }
  }
  return null;
}

/** Whether a piece stands in a Sewer Location. */
export const inSewer = (env: QueryEnv, id: PieceId): boolean => isSewerLoc(locOf(env.state, pieceOf(env, id)));

export const SEWER_TERRAIN_ID = 'sewer';

export const aslSewersModule: RuleModule = {
  id: 'asl.sewers',
  ref: 'ASLRB B8.1–B8.5',
  summary: 'Sewers by SSR: Manhole and Sewer Locations, Sewer Movement, lost stacks, Sewer Emergence, sewer fire and CC.',
  requires: ['asl.locations', 'sk1.movement', 'sk1.advance', 'sk1.fire', 'asl.concealment'],
  install(r) {
    r.event<{ state: SewerState }>({
      type: SEWER_EXT,
      apply(d, p) {
        // A key set to undefined is dropped, so the slice never carries empty records.
        const st = Object.fromEntries(Object.entries(p.state).filter(([, v]) => v !== undefined && !(Array.isArray(v) && v.length === 0)));
        if (Object.keys(st).length) d.ext[SEWER_EXT] = st;
        else delete d.ext[SEWER_EXT];
      },
    });
    for (const type of ['asl.sewer.tc', 'asl.sewer.moved', 'asl.sewer.emergence', 'asl.sewer.rubble']) r.event({ type, apply() {} });
    // The stack is concealed (B8.41): the other side sees where it went and the dice, never which units it holds.
    r.redact({
      id: 'asl.sewers.redact',
      events: ['asl.sewer.moved', 'asl.sewer.tc'],
      redactEvent: (ev, viewer) => {
        const p = ev.payload as { side?: SideId; units?: PieceId[]; leader?: PieceId };
        if (viewer === p.side) return ev;
        const { units: _u, leader: _l, ...rest } = p;
        void _u;
        void _l;
        return { ...ev, payload: { ...rest, units: [] } };
      },
      redactDecision: (d, viewer) => {
        // The reveal question names the DEFENDER's concealed and hidden units: his alone.
        if (d.kind === SEWER_REVEAL_DECISION) return viewer === d.owner ? d : { ...d, data: { ...d.data, go: [], adj: [] } };
        if (d.kind !== SEWER_DEST_DECISION) return d;
        const q = d.data as unknown as SewerDestQuestion;
        return viewer === q.side ? d : { ...d, data: { ...d.data, units: [] } };
      },
    });

    // ---------------------------------------------------------------- Locations (B8.1, B8.2)
    r.contribute({ id: 'asl.sewers.locations', query: 'hex.locations', ref: 'ASLRB B8.2', layer: 90, apply: (v, { hex }, env) => (hasSewer(env, hex) ? [...v, sewerLoc(hex)] : v) });
    r.contribute({
      id: 'asl.sewers.adjacent',
      query: 'loc.adjacent',
      ref: 'ASLRB A.8, B8.2, B8.44',
      layer: 990,
      apply: (v, { loc }, env) => (isSewerLoc(loc) ? [hexOfLoc(loc), ...adjacentSewers(env, hexOfLoc(loc))] : isGroundLoc(loc) && hasSewer(env, loc) && !v.includes(sewerLoc(loc)) ? [...v, sewerLoc(loc)] : v),
    });
    r.contribute({ id: 'asl.sewers.height', query: 'loc.height', ref: 'ASLRB B8.2', layer: 990, apply: (v, { loc }, env) => (isSewerLoc(loc) ? (statics(env).map.hex(hexOfLoc(loc))?.elevation ?? 0) - 1 : v) });
    r.contribute({ id: 'asl.sewers.terrain', query: 'hex.terrain', ref: 'ASLRB B8.2, B8.3', layer: 990, apply: (v, { loc }) => (loc && isSewerLoc(loc) ? SEWER_TERRAIN_ID : v) });
    r.contribute({
      id: 'asl.sewers.los',
      query: 'los.trace',
      ref: 'ASLRB B8.2',
      layer: 990,
      apply(v, { from, to }, env) {
        const s = sewerLos(env, from, to);
        if (!s) return v;
        return s.clear ? { clear: true, hindrance: 0, parts: [] } : { ...v, clear: false, hindrance: 0, parts: [], blockedBy: s.why! };
      },
    });

    // ---------------------------------------------------------------- no ordinary move, rout, advance or withdrawal (B8.4, B8.41)
    r.contribute({
      id: 'asl.sewers.noMoveStart',
      query: 'move.cannotStart',
      ref: 'ASLRB B8.41',
      apply: (v, { units }, env) => v ?? (units.some((u) => env.state.pieces[u] && inSewer(env, u)) ? 'Units in a sewer move only by Sewer Movement (ASLRB B8.41)' : null),
    });
    r.contribute({ id: 'asl.sewers.noStep', query: 'move.stepIllegal', ref: 'ASLRB B8.4', apply: (v, { to }) => v ?? (isSewerLoc(to) ? 'A sewer is entered only by Sewer Movement at the start of the MPh (ASLRB B8.4)' : null) });
    r.contribute({ id: 'asl.sewers.noRout', query: 'rout.stepIllegal', ref: 'ASLRB B8.45', apply: (v, ctx) => v ?? (isSewerLoc((ctx as { to?: LocId }).to) ? 'A broken unit may never enter a sewer (ASLRB B8.45)' : null) });
    r.contribute({
      id: 'asl.sewers.advance',
      query: 'advance.illegal',
      ref: 'ASLRB B8.41, B8.42, B8.44, B23.922',
      apply(v, { units, to, side }, env) {
        if (v) return v;
        const first = env.state.pieces[units[0]!];
        const from = first ? locOf(env.state, first) : null;
        if (!from) return v;
        if (!isSewerLoc(from)) return isSewerLoc(to) ? 'A sewer is entered only by Sewer Movement at the start of the MPh (ASLRB B8.4, A11.41)' : null;
        if (isSewerLoc(to)) {
          // B8.44: the ATTACKER advances into CC with an ADJACENT enemy sewer stack.
          return enemyIn(env, to, side) ? null : 'From a sewer, the APh advances only up into the Manhole Location or into CC with an ADJACENT enemy sewer stack (ASLRB B8.41, B8.44)';
        }
        if (to !== hexOfLoc(from)) return 'From a sewer, the APh advances only up into the Manhole Location above (ASLRB B8.41)';
        if (!manholeOpen(env, hexOfLoc(from))) return 'This Manhole is covered by rubble or a Blaze: no exit through it (ASLRB B8.5)';
        const res = sewerState(env).emergence?.[from];
        if (res !== 'emerge') return res === 'discovered' ? 'Discovered by the Sewer Emergence dr: no emergence this Game Turn (ASLRB B8.42)' : res === 'wait' ? 'Sewer Emergence dr 5–6: no emergence this Game Turn (ASLRB B8.42)' : 'No Sewer Emergence dr allowed this stack to emerge (ASLRB B8.42)';
        return null;
      },
    });
    // Emerging units keep their "?" at the owner's option (B8.42 "may emerge concealed"): never lost for advancing out.
    r.contribute({ id: 'asl.sewers.emergeConcealed', query: 'concealment.openExempt', ref: 'ASLRB B8.42', apply: (v, { unit }, env) => v || (sewerState(env).emerged ?? []).includes(unit) });
    // Units in a sewer are always concealed (B8.41, B8.44): their "?" never comes off there.
    r.contribute({ id: 'asl.sewers.alwaysConcealed', query: 'concealment.kept', ref: 'ASLRB B8.41, B8.44', apply: (v, { units }, env) => v || (units.length > 0 && units.every((u) => env.state.pieces[u] && inSewer(env, u))) });

    // ---------------------------------------------------------------- Sewer Movement (B8.4, B8.41)
    r.action<SewerMoveAction>({
      type: SEWER_MOVE,
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (!sewersActive(env) || env.state.phase !== 'MPh' || moveState(env)) return [];
        const side = env.state.attacker;
        const out: { type: 'sewer.move'; units: PieceId[] }[] = [];
        for (const s of sewerStacksToMove(env, side)) if (!sewerMoveIllegal(env, s.units)) out.push({ type: SEWER_MOVE, units: s.units });
        const byLoc = new Map<LocId, PieceId[]>();
        for (const p of Object.values(env.state.pieces).sort(byId)) {
          if (p.side !== side || p.loc.kind !== 'hex' || !isGroundLoc(locKey(p.loc)) || !hasSewer(env, p.loc.hex)) continue;
          if (!isCz(p) && !mmc(env, p) && !smc(env, p)) continue;
          byLoc.set(locKey(p.loc), [...(byLoc.get(locKey(p.loc)) ?? []), p.id]);
        }
        for (const [, ids] of byLoc) {
          const real = ids.filter((u) => !isCz(env.state.pieces[u]));
          const whole = real.length ? real : ids;
          if (!sewerMoveIllegal(env, whole)) out.push({ type: SEWER_MOVE, units: whole });
          if (real.length > 1) for (const u of real) if (!sewerMoveIllegal(env, [u])) out.push({ type: SEWER_MOVE, units: [u] });
        }
        return out;
      },
      validate: (env, a) => (Array.isArray(a.units) ? sewerMoveIllegal(env, [...new Set(a.units)]) : 'Select units to move'),
      resolve: resolveSewerMove,
    });
    r.action<SewerDestAction>({
      type: SEWER_DEST,
      decisionKinds: [SEWER_DEST_DECISION],
      legal: (_env, d) => ((d.data as unknown as SewerDestQuestion).options ?? []).map((to) => ({ type: SEWER_DEST, to }) as SewerDestAction),
      validate: (_env, a, d) => ((d.data as unknown as SewerDestQuestion).options ?? []).includes(a.to) ? null : 'Choose a Sewer Location within three hexes (ASLRB B8.41)',
      resolve: () => {
        throw new Error('answered through the suspended resolution');
      },
    });
    r.autoResolver({
      id: 'asl.sewers.dest.timeout',
      decisionKind: SEWER_DEST_DECISION,
      resolve: (_env, d, reason) => (reason === 'timeout' ? { type: SEWER_DEST, to: (d.data as unknown as SewerDestQuestion).options[0]! } : null),
    });
    // B8.42's asterisked drm: the DEFENDER's reveal, answered into the suspended end of the MPh.
    r.action<SewerRevealAction>({
      type: SEWER_REVEAL,
      decisionKinds: [SEWER_REVEAL_DECISION],
      legal: (_env, d) => [...revealOptions(d.data as unknown as SewerRevealQuestion), []].map((units) => ({ type: SEWER_REVEAL, units }) as SewerRevealAction),
      validate(_env, a, d) {
        const q = d.data as unknown as SewerRevealQuestion;
        if (!Array.isArray(a.units)) return 'Choose the units to reveal, or none';
        return a.units.every((u) => q.go.includes(u) || q.adj.includes(u)) ? null : 'Only concealed or hidden Good Order MMC in the Manhole Location, or units in an adjacent Sewer Location, may be revealed for this drm (ASLRB B8.42)';
      },
      resolve: () => {
        throw new Error('answered through the suspended resolution');
      },
    });
    r.autoResolver({
      id: 'asl.sewers.reveal.timeout',
      decisionKind: SEWER_REVEAL_DECISION,
      resolve: (_env, _d, reason) => (reason === 'timeout' ? { type: SEWER_REVEAL, units: [] as PieceId[] } : null),
    });
    // Units in a sewer must move each MPh (B8.41).
    r.contribute({
      id: 'asl.sewers.mustMove',
      query: 'phase.endBlocked',
      ref: 'ASLRB B8.41',
      apply(v, _c, env) {
        if (v || env.state.phase !== 'MPh' || !sewersActive(env) || moveState(env)) return v;
        const due = sewerStacksToMove(env, env.state.attacker).find((s) => !sewerMoveIllegal(env, s.units));
        return due ? `Units in the sewer at ${due.loc.replace(':sewer', '')} must move (ASLRB B8.41)` : null;
      },
    });
    r.on<{ phase: string }>({
      id: 'asl.sewers.mphEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'MPh' || !sewersActive(ctx)) return;
        endOfMph(ctx);
      },
    });
    // This Player Turn's emergence results and Encircled entries end with it.
    r.on<{ phase: string }>({
      id: 'asl.sewers.turnStart',
      event: 'turn.phaseStarted',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'RPh' || !sewersActive(ctx)) return;
        const st = sewerState(ctx);
        if (st.emergence || st.encircled || st.emerged || st.entered) setState(ctx, { emergence: undefined, encircled: undefined, emerged: undefined, entered: undefined });
      },
    });

    // ---------------------------------------------------------------- emerging (B8.41, B8.42)
    r.procedure<AdvanceEnterFn>(AP.enter, (next) => (ctx, a) => {
      const from = a.units.length ? locOf(ctx.state, pieceOf(ctx, a.units[0]!)) : null;
      const out = !!from && isSewerLoc(from) && a.to === hexOfLoc(from);
      if (out) setState(ctx, { emerged: [...new Set([...(sewerState(ctx).emerged ?? []), ...a.units])].sort() });
      next?.(ctx, a);
      if (!out) return;
      // "If the non-sewer Location left that turn was Encircled, units become pinned and CX upon advancing out" (B8.41).
      const enc = new Set(sewerState(ctx).encircled ?? []);
      for (const u of a.units) if (enc.has(u) && ctx.state.pieces[u] && locOf(ctx.state, pieceOf(ctx, u)) === a.to) setTags(ctx, u, { [T.pinned]: true, [T.cx]: true });
    });

    // ---------------------------------------------------------------- attacks (B8.3, B8.42–B8.44)
    r.contribute({
      id: 'asl.sewers.fire',
      query: 'fire.illegal',
      ref: 'ASLRB B8.3, B8.42, B8.43, B8.44',
      apply(v, { decl, mode, side }, env) {
        if (v) return v;
        const firers = [...decl.units, ...decl.sw].map((id) => env.state.pieces[id]).filter((p): p is Piece => !!p).map((p) => (p.loc.kind === 'held' ? (env.state.pieces[p.loc.by] ?? p) : p));
        const ordnanceLike = decl.sw.some((w) => {
          const d = defOf(env, pieceOf(env, w)) as { kind: string; type?: string };
          return d.kind === 'gun' || d.type === 'MTR';
        });
        return sewerFireIllegal(env, firers, decl.target, side, mode, ordnanceLike);
      },
    });
    r.contribute({ id: 'asl.sewers.ordnance', query: 'ordnance.illegal', ref: 'ASLRB B8.3', apply: (v, { shot }) => v ?? (isSewerLoc(shot.target) ? 'Neither a vehicle nor ordnance, IFE or OBA may fire into a sewer (ASLRB B8.3)' : null) });
    r.contribute({ id: 'asl.sewers.pf', query: 'pf.illegal', ref: 'ASLRB B8.3', apply: (v, { pf }) => v ?? (isSewerLoc(pf.target) ? 'No LATW fires into a sewer (ASLRB B8.3)' : null) });
    r.contribute({ id: 'asl.sewers.indirect', query: 'fire.indirectLocations', ref: 'ASLRB B8.3', layer: 990, apply: (v) => v.filter((l) => !isSewerLoc(l)) });
    r.contribute({ id: 'asl.sewers.area', query: 'fire.areaLocations', ref: 'ASLRB B8.3', layer: 990, apply: (v, { target }) => (isSewerLoc(target) ? v : v.filter((l) => !isSewerLoc(l))) });
    // All fire vs a sewer unit is PBF (B8.3): from the ADJACENT Manhole above at hex distance 0 (`asl.levels.pbf-between-levels`)
    // or from an ADJACENT Sewer Location (`sk1.fp.pbf`); no other unit has a LOS to it.
    r.contribute({
      id: 'asl.sewers.drm',
      query: 'fire.unitDrm',
      ref: 'ASLRB B8.3; Q&A to B8.3',
      label: '-2 sewer (Hazardous Movement)',
      when: ({ attack }) => isSewerLoc(attack.target),
      apply: (v) => v - 2,
    });
    // A discovered stack is fired on "without benefit of concealment" (B8.42); between ADJACENT sewers the PBF is halved for
    // Area Fire only in the AFPh, not in Final Fire (Q&A to B8.44).
    r.contribute({
      id: 'asl.sewers.areaTargets',
      query: 'fire.areaTargets',
      layer: 990,
      ref: 'ASLRB B8.42; Q&A to B8.44',
      apply: (v, { attack }, env) => (isSewerLoc(attack.target) && env.state.phase !== 'AFPh' ? v.filter((u) => !inSewer(env, u)) : v),
    });
    for (const target of ['sk2.drm.height-advantage']) {
      r.suppress<'fire.unitDrm'>({ id: `asl.sewers.no.${target}`, query: 'fire.unitDrm', target, ref: 'ASLRB B8.3', label: 'sewer: no TEM', when: ({ attack }, env) => isSewerLoc(attack.target) || attack.parts.some((p) => inSewer(env, p.firer)) });
    }

    // ---------------------------------------------------------------- Control (A26.11-A26.14, B8.2, B8.45)
    // The Sewer Location is "a different Location for all purposes" (B8.2) and units above are unaware of the units beneath
    // them (B8.45): a sewer unit neither gains nor denies the Control of the hex or the building above; only of its own
    // Sewer Location (A26.11).
    for (const query of ['control.gains', 'control.denies'] as const) {
      r.contribute({ id: `asl.sewers.${query}`, query, ref: 'ASLRB B8.2, B8.45, A26.11', layer: 990, apply: (v, { unit, scope }, env) => (v && scope !== 'location' && env.state.pieces[unit] && inSewer(env, unit) ? false : v) });
    }

    // ---------------------------------------------------------------- CC: never locked in Melee (B8.44)
    r.contribute({ id: 'asl.sewers.noMelee', query: 'cc.meleeHolds', ref: 'ASLRB B8.44', layer: 990, apply: (v, { hex }) => (isSewerLoc(hex) ? false : v) });

    // ---------------------------------------------------------------- broken or berserk in a sewer (B8.45)
    r.afterAction({
      id: 'asl.sewers.brokenGone',
      run(ctx) {
        if (!sewersActive(ctx)) return;
        for (const p of Object.values(ctx.state.pieces).sort(byId)) {
          if (p.loc.kind !== 'hex' || !isSewerLoc(locKey(p.loc)) || (!mmc(ctx, p) && !smc(ctx, p))) continue;
          if (isBroken(p) || p.tags['berserk'] === true) eliminate(ctx, p.id, 'broken or berserk in a sewer (ASLRB B8.45)');
        }
      },
    });

    // ---------------------------------------------------------------- a DC in a Sewer Location (B8.5)
    r.procedure<BeforeApplyFn>(FP.beforeApply, (next) => (ctx, info) => {
      if (isSewerLoc(info.target) && info.by === 'dc') return sewerDcRubble(ctx, info) || (next?.(ctx, info) ?? false);
      return next?.(ctx, info) ?? false;
    });
  },
};

/** B8.5: a DC attack in a Sewer Location rubbles it as a stone building would (B24.11: dr +1 ≤ the KIA#). */
function sewerDcRubble(ctx: Ctx, info: BeforeApplyInfo): boolean {
  const res = statics(ctx).tables.ift(info.column, info.originalDr);
  if (res.kind !== 'KIA') return false;
  const kia = res.n ?? 1;
  const dr = ctx.roll(`Rubble dr for ${info.target} (ASLRB B8.5)`, 1).total;
  const rubbled = dr + 1 <= kia;
  ctx.emit('asl.sewer.rubble', { loc: info.target, dr, drm: 1, kia, rubbled });
  if (!rubbled) return false;
  const why = 'DC rubbled the Sewer Location (ASLRB B8.5)';
  for (const w of unpossessedWeaponsAt(ctx, info.target)) ctx.emit('piece.eliminated', { id: w.id, reason: why });
  for (const p of Object.values(ctx.state.pieces).filter((x) => x.loc.kind === 'hex' && locKey(x.loc) === info.target).sort(byId)) {
    for (const w of swHeldBy(ctx.state, p.id)) ctx.emit('piece.eliminated', { id: w.id, reason: why });
    if (mmc(ctx, p) || smc(ctx, p)) eliminate(ctx, p.id, why);
    else ctx.emit('piece.eliminated', { id: p.id, reason: why });
  }
  const st = sewerState(ctx);
  setState(ctx, { rubbled: [...new Set([...(st.rubbled ?? []), hexOfLoc(info.target)])].sort() });
  return true;
}

