import type { HexId, Piece, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { defOf, otherSide, statics } from '../common/pieces';
import { hexOfLoc } from '../common/location';
import type { VictoryCondition } from '../common/statics';
import { achieved, buildingLocationsOf, casualtyVp, controlState, exitRows, exitedPieces, locationControlOf } from './scenario';
import { isBroken, isGoodOrder, mmc } from './status';

/*
 * Victory condition kinds of the classic scenarios' cards that need no vehicle or Gun rules (those are answered through
 * `vc.achieved` by sk2/sk3): building Control swings, squad ratios, a CVP lead and a cleared road path.
 */

type Vc<K extends VictoryCondition['kind']> = Extract<VictoryCondition, { kind: K }>;

/** Whether any Location of a hex holds a Melee (ASLRB A11.7; the Melee counter is per Location, A2.8). */
export function hexInMelee(env: QueryEnv, hex: HexId): boolean {
  for (const [loc, m] of Object.entries(env.state.hexMarkers)) if (m?.['melee'] === true && hexOfLoc(loc) === hex) return true;
  return false;
}

/**
 * Who holds a hex of a `controlHexes` condition, as the condition counts it: its Hex Control (A26.13); nobody in a Melee
 * where the card says so (B); with `allLocations`, the side Controlling every building Location of the hex, else nobody
 * (A26.11). `hex` is a map hex id or name.
 */
export function controlHexHolder(env: QueryEnv, vc: Vc<'controlHexes'>, hex: HexId): SideId | null {
  const h = statics(env).map.hex(hex)?.id ?? hex;
  if (vc.meleeNeutral && hexInMelee(env, h)) return null;
  if (!vc.allLocations) return controlState(env).hexes[h] ?? null;
  const holders = new Set(buildingLocationsOf(env, h).map((l) => locationControlOf(env, l) ?? null));
  return holders.size === 1 ? [...holders][0]! : null;
}

/** The hexes of a `controlHexes` condition `side` holds (`controlHexHolder`). */
export const controlHexesHeld = (env: QueryEnv, vc: Vc<'controlHexes'>): number => vc.hexes.filter((h) => controlHexHolder(env, vc, h) === vc.side).length;

/** A `controlSwing` tally: enemy starting buildings `side` Controls, and its own starting buildings the enemy Controls. */
export function controlSwingTally(env: QueryEnv, vc: Vc<'controlSwing'>): { taken: number; lost: number } {
  const ctl = controlState(env);
  const enemy = otherSide(env.state, vc.side);
  return { taken: vc.taken.filter((b) => ctl.buildings[b] === vc.side).length, lost: vc.held.filter((b) => ctl.buildings[b] === enemy).length };
}

/**
 * A side's unbroken Infantry MMC on the map: squad-equivalents (ASLRB A5.5: a squad one, a HS or crew ½) or squads alone.
 * Units off the map (exited, waiting to enter) are not on the field.
 */
export function unbrokenStrength(env: QueryEnv, side: SideId, measure: 'squadEquivalents' | 'squads' = 'squadEquivalents'): number {
  let n = 0;
  for (const p of Object.values(env.state.pieces)) {
    if (p.side !== side || p.loc.kind !== 'hex' || isBroken(p)) continue;
    const m = mmc(env, p);
    if (!m) continue;
    if (m.kind === 'squad') n += 1;
    else if (measure === 'squadEquivalents') n += 0.5;
  }
  return n;
}

/** A `squadRatio` tally: `side`'s strength and the enemy's. */
export function squadRatioTally(env: QueryEnv, vc: Vc<'squadRatio'>): { mine: number; theirs: number } {
  return { mine: unbrokenStrength(env, vc.side, vc.measure), theirs: unbrokenStrength(env, otherSide(env.state, vc.side), vc.measure) };
}

/** "A favorable 3:1 ratio": at least `ratio` to one, and some unbroken units at all. */
export const squadRatioMet = (env: QueryEnv, vc: Vc<'squadRatio'>): boolean => {
  const t = squadRatioTally(env, vc);
  return t.mine > 0 && t.mine >= vc.ratio * t.theirs;
};

/** A `cvpLead` tally: the CVP `side` has amassed (the enemy's losses) and lost. */
export function cvpLeadTally(env: QueryEnv, vc: Vc<'cvpLead'>): { amassed: number; lost: number } {
  return { amassed: casualtyVp(env, otherSide(env.state, vc.side)), lost: casualtyVp(env, vc.side) };
}

/** Good Order enemy MMC standing in a hex (ASLRB A.7 Good Order). */
const goodOrderMmcIn = (env: QueryEnv, hex: HexId, side: SideId): boolean =>
  Object.values(env.state.pieces).some((p: Piece) => p.side === side && p.loc.kind === 'hex' && hexOfLoc(p.loc.hex) === hex && !!mmc(env, p) && isGoodOrder(env, p));

/**
 * A road path for `roadPath`: contiguous road hexes joined by road hexsides (ASLRB B3.1), from a `from` hex to a `to` hex,
 * none of them with a Good Order enemy MMC on or ADJACENT to it. The path found (empty when there is none).
 */
export function clearRoadPath(env: QueryEnv, vc: Vc<'roadPath'>): HexId[] {
  const map = statics(env).map;
  const enemy = otherSide(env.state, vc.side);
  const blocked = new Set<HexId>();
  for (const p of Object.values(env.state.pieces)) {
    if (p.side !== enemy || p.loc.kind !== 'hex' || !mmc(env, p) || !isGoodOrder(env, p)) continue;
    const at = hexOfLoc(p.loc.hex);
    blocked.add(at);
    for (const n of map.neighbors(at)) blocked.add(n);
  }
  const canon = (h: HexId) => map.hex(h)?.id ?? h;
  const goal = new Set(vc.to.map(canon));
  const prev = new Map<HexId, HexId | null>();
  const queue: HexId[] = [];
  for (const h of vc.from.map(canon)) if (map.hex(h) && !blocked.has(h) && !prev.has(h)) (prev.set(h, null), queue.push(h));
  while (queue.length) {
    const h = queue.shift()!;
    if (goal.has(h)) {
      const out: HexId[] = [];
      for (let c: HexId | null = h; c; c = prev.get(c) ?? null) out.unshift(c);
      return out;
    }
    for (const n of map.neighbors(h)) {
      if (prev.has(n) || blocked.has(n) || !map.roadHexside?.(h, n)) continue;
      prev.set(n, h);
      queue.push(n);
    }
  }
  return [];
}

/** Whether `side`'s units hold a path for `roadPath` now. */
export const roadPathMet = (env: QueryEnv, vc: Vc<'roadPath'>): boolean => clearRoadPath(env, vc).length > 0;

/** Exit rows that count for a condition limited to exits from some hexes (`from`); every row without one. */
export function exitedFrom(env: QueryEnv, side: SideId, from?: HexId[]): Piece[] {
  if (!from?.length) return exitedPieces(env, side);
  const map = statics(env).map;
  const ok = new Set(from.map((h) => map.hex(h)?.id ?? h));
  const units = new Set(exitRows(env, side).filter((r) => !r.prisoner && r.from && ok.has(map.hex(r.from)?.id ?? r.from)).map((r) => r.unit));
  return exitedPieces(env, side).filter((p) => units.has(p.id));
}

/** Whether a piece is a vehicle (for the tallies that leave vehicles to sk3). */
export const isVehiclePiece = (env: QueryEnv, p: Piece) => defOf(env, p).kind === 'vehicle';

/** The `draw-break` SSR: a game the victory conditions leave drawn is lost by `loser` unless `unless` holds (C SSR 6). */
export const DRAW_BREAK_MODULE = 'draw-break';
export interface DrawBreakParams {
  loser: SideId;
  /** "unless he has a favorable 3:1 ratio of unbroken squads at the end of play": then the draw stands. */
  unless?: VictoryCondition;
  rule?: string;
}

/**
 * "Prior to play, both players may agree that if the game is a draw by the standard victory conditions above, then the
 * Russian loses unless he has a favorable 3:1 ratio of unbroken squads at the end of play" (C SSR 6): an optional rule the
 * players agree on before play (ASLRB A.4), off unless they turn it on.
 */
export const drawBreakModule: RuleModule = {
  id: 'ssr.draw-break',
  summary: 'A drawn game is lost by one side unless a condition holds (SSR, agreed before play).',
  requires: ['sk1.scenario'],
  install(r) {
    r.contribute({
      id: 'ssr.draw-break',
      query: 'vc.drawBreak',
      apply(v, _c, env) {
        if (v) return v;
        const q = statics(env).scenario.ssr.find((x) => x.module === DRAW_BREAK_MODULE)?.params as DrawBreakParams | undefined;
        if (!q) return v;
        if (q.unless && achieved(env, q.unless)) return v;
        return otherSide(env.state, q.loser);
      },
    });
  },
};
