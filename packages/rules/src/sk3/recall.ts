import type { HexId, Piece, PieceId, QueryEnv, RuleBuilder, SideId } from '@asl/engine';
import { ruleRef, statics, swHeldBy } from '../common/pieces';
import { knownEnemyAt } from '../sk1/known';
import { moveInternals, moveState, type MoveState, type VehicleMoveState } from '../sk1/movement';
import { T, fireMarker, pieceOf } from '../sk1/status';
import { inPlay } from '../sk1/terrain';
import { arcNeighbours, spineChange } from '../sk2/arc';
import { T3, crewCanAct, isAbandoned, isCe, isImmobile, isRecalled, isWreck, vcaOf, vehicle } from './status';
import { allMpOpen, vehicleEntryCost, vehicleTurnCost } from './vehicleMove';

/*
 * Recall (SK4 7.10; ASLRB D5.341): a Recalled AFV "must attempt to exit the playing area along a friendly board edge ...
 * via the shortest route in MP using Motion status ... as fast as possible". Readings:
 * - The friendly board edge (SK4 7.10, ASLRB A20.53): the edge the side's forces entered by; for a side that only set
 *   up on the map, each edge its setup area reaches that the enemy neither enters by nor sets up against, or, where its
 *   setup reaches none, each edge its forces are nearer on average than the enemy's.
 * - The shortest route is measured in MP by terrain from each hex to the edge (`recallDistances`), facing aside: every
 *   hex the AFV enters must lie on such a route, and it may leave the map off a friendly edge whatever the scenario's
 *   exit rules say (it earns no VP for it, 7.10).
 * - "As fast as possible": while it can make progress, it may not stop, Delay or end its move, and the MPh does not end
 *   until it has moved. A bogged Recalled AFV still tries to free itself (SK4 has no Abandonment, ASLRB D5.341).
 */

declare module '@asl/engine' {
  interface QueryCatalog {
    /**
     * The Friendly Board Edges of a side that set up on the board, from the setup areas (`edges`): full ASL leaves out those
     * "through which ... enemy units have entered" (ASLRB A20.53), a game-state test; the Starter Kit keeps them.
     */
    'edges.friendly': { ctx: { side: SideId; edges: string[] }; value: string[] };
    /**
     * How a Recalled vehicle's shortest route to its edge is measured. The Starter Kit (SK4 7.10, silent): around hexes it
     * knows hold the enemy, at its present CE/BU rate. Full ASL (Q&A D5.341): through hexes holding enemy units and Bog
     * hexes, and CE where that buys the road rate (`ceRoad`: it must go CE to take such a road step).
     */
    'vehicle.recallRoute': { ctx: { vehicle: PieceId }; value: RecallRoute };
    /**
     * What a Bogged/Immobilized Recalled vehicle does: the Starter Kit's 'unbog' (it still tries to free itself, SK4 7.10
     * being silent); full ASL's 'abandon' ("A bogged/immobilized Recalled AFV must be Abandoned instead", ASLRB D5.341).
     */
    'vehicle.recallImmobile': { ctx: { vehicle: PieceId }; value: 'unbog' | 'abandon' };
  }
}

/** The terms of a Recalled vehicle's shortest route (`vehicle.recallRoute`). */
export interface RecallRoute {
  /** Through hexes holding (Known) enemy units. */
  throughEnemy: boolean;
  /** Priced CE where the crew may go CE (the road rate, ASLRB D2.1), and it must then go CE to take a road step. */
  ceRoad: boolean;
}
const SK_ROUTE: RecallRoute = { throughEnemy: false, ceRoad: false };
const routeOf = (env: QueryEnv, p: Piece): RecallRoute => env.query('vehicle.recallRoute', { vehicle: p.id }, SK_ROUTE);

/**
 * Whether the crew of `p` could go CE now, as its route is priced (`ceRoad`): able to act, allowed CE, no change yet this
 * phase, and none barred by fire: no CE change "in a MPh following Prep or Bounding First Fire" (ASLRB D5.33).
 */
function mayGoCe(env: QueryEnv, p: Piece): boolean {
  const d = vehicle(env, p);
  if (!d || isCe(p) || !crewCanAct(p) || env.query('vehicle.cannotCe', { vehicle: p.id }, null)) return false;
  if (d.turret === '1MT' && p.tags[T3.stun] !== undefined) return false;
  if (env.state.phase === 'MPh' && (p.tags[T3.bff] || fireMarker(p) === 'prep' || swHeldBy(env.state, p.id).some((w) => fireMarker(w) === 'prep'))) return false;
  return p.tags[T3.ceChanged] !== `${env.state.turn}:${env.state.attacker}:${env.state.phase}`;
}

/**
 * A stand-in for the vehicle's move set out from `from` with its whole allotment unspent, to price a step of the route as
 * the move itself would (`vehicle.stepEntryCost`): forward, never Reverse, nothing yet entered.
 */
function routeMove(p: Piece, from: HexId, mp: number): MoveState & { vehicle: VehicleMoveState } {
  return {
    units: [p.id],
    started: [p.id],
    hex: from,
    from: null,
    allowance: { [p.id]: mp },
    spent: { [p.id]: 0 },
    doubleTime: false,
    assault: false,
    hexesEntered: 0,
    roadOnly: false,
    viaRoad: false,
    mfHere: 0,
    firedHere: {},
    residualDrmHere: null,
    smokeTried: false,
    leaderBonus: [],
    trail: [],
    vehicle: { started: true, stopped: false, sinceTurret: 0, origin: from },
  };
}

/**
 * What entering `to` from `from` costs on the route: the vehicle's own cost, or along a road, where `ceRoad` and it may
 * go CE, the CE road rate if that is less (a CE AFV pays no more anywhere else that matters here, and may not enter a
 * building, so only road steps are priced CE). A map step is priced as the move prices it (`vehicle.stepEntryCost`), so
 * that full ASL's hexside costs (a wall, hedge or Drift, ASLRB B9.4, E3.752), Abrupt Elevation Changes (B10.51) and an
 * Aerosan's own table (D17.2) lie on the route as they do on the step; no Starter Kit module contributes, so there it is
 * the plain entry cost.
 */
function routeStepCost(env: QueryEnv, p: Piece, from: HexId, to: HexId): number {
  const c = routeEntryCost(env, p, from, to);
  if (!(statics(env).map.roadHexside?.(from, to) ?? false) || !routeOf(env, p).ceRoad || !mayGoCe(env, p)) return c;
  return Math.min(c, routeEntryCost(env, { ...p, tags: { ...p.tags, [T3.ce]: true } }, from, to));
}

/** The step's cost on the route as `p` stands (CE or BU), with no CE road rate taken. */
function routeEntryCost(env: QueryEnv, p: Piece, from: HexId, to: HexId): number {
  const map = statics(env).map;
  const c = vehicleEntryCost(env, p, from, to, { viaRoad: map.roadHexside?.(from, to) ?? false });
  if (!map.hex(to)) return c;
  return env.query('vehicle.stepEntryCost', { ms: routeMove(p, from, vehicle(env, p)?.mp ?? 0), to }, c);
}

/** The friendly board edges of `side` (SK4 7.10; ASLRB A20.53). */
export function friendlyEdges(env: QueryEnv, side: SideId): string[] {
  const sc = statics(env).scenario;
  const entered = new Set<string>();
  for (const f of sc.forces) if (f.side === side && f.setup.kind === 'enter') entered.add(f.setup.edge);
  if (entered.size) return [...entered].sort();
  const bySide = setupCache.get(sc) ?? new Map<SideId, string[]>();
  setupCache.set(sc, bySide);
  const edges = bySide.get(side) ?? setupEdges(env, side);
  bySide.set(side, edges);
  return edges.length ? env.query('edges.friendly', { side, edges }, edges) : edges;
}

const setupCache = new WeakMap<object, Map<SideId, string[]>>();

/** The friendly board edges of a side that set up on the board, as its setup areas give them (SK4 7.10; ASLRB A20.53). */
function setupEdges(env: QueryEnv, side: SideId): string[] {
  const sc = statics(env).scenario;
  const map = statics(env).map;
  const touches = (hexes: HexId[], edge: string) => {
    const along = new Set(map.edge(edge));
    return hexes.some((h) => along.has(h));
  };
  const edges: string[] = [];
  for (const edge of ['N', 'E', 'S', 'W']) {
    if (!map.edge(edge).length) continue;
    let mine = false;
    let theirs = false;
    for (const f of sc.forces) {
      if (f.setup.kind === 'enter') {
        if (f.side !== side && f.setup.edge === edge) theirs = true;
        continue;
      }
      if (f.setup.kind !== 'area' && f.setup.kind !== 'hexes') continue;
      if (!touches(f.setup.hexes, edge)) continue;
      if (f.side === side) mine = true;
      else theirs = true;
    }
    if (mine && !theirs) edges.push(edge);
  }
  if (edges.length) return edges;
  // Set up clear of every edge (fixed hexes): the edges its forces stand in front of, nearer them on average than the
  // enemy's setup or entry hexes are.
  const hexesOf = (mine: boolean) =>
    sc.forces.filter((f) => (f.side === side) === mine).flatMap((f) => (f.setup.kind === 'enter' ? (f.setup.hexes?.length ? f.setup.hexes : map.edge(f.setup.edge)) : f.setup.kind === 'scatter' ? [] : f.setup.hexes)).filter((h) => map.hex(h));
  const own = hexesOf(true);
  const enemy = hexesOf(false);
  const mean = (hexes: HexId[], edge: string) => {
    const along = map.edge(edge);
    return hexes.reduce((a, h) => a + Math.min(...along.map((e) => map.distance(h, e))), 0) / hexes.length;
  };
  if (!own.length || !enemy.length) return [];
  return ['N', 'E', 'S', 'W'].filter((edge) => map.edge(edge).length && mean(own, edge) < mean(enemy, edge));
}

/** The offboard hexes beyond `side`'s friendly board edges. */
const friendlyExits = (env: QueryEnv, side: SideId): Set<HexId> => new Set(friendlyEdges(env, side).flatMap((e) => statics(env).map.offboard(e).map((o) => o.id)));

const cache = new WeakMap<object, Map<PieceId, Map<HexId, number>>>();

/**
 * The fewest MP the vehicle `p` needs from each hex to leave the map off a friendly board edge, by terrain (its own
 * table, a road along road hexsides), around hexes it knows hold the enemy; facing is not counted. Hexes with no
 * route are missing.
 */
export function recallDistances(env: QueryEnv, p: Piece): Map<HexId, number> {
  let byPiece = cache.get(env.state);
  if (!byPiece) cache.set(env.state, (byPiece = new Map()));
  const known = byPiece.get(p.id);
  if (known) return known;
  const map = statics(env).map;
  const dist = new Map<HexId, number>();
  const route = routeOf(env, p);
  const open = (h: HexId) => !!map.hex(h) && inPlay(env, h) && (route.throughEnemy || knownEnemyAt(env, h, p.side).length === 0);
  for (const o of friendlyExits(env, p.side)) {
    for (const h of map.offboardNeighbors(o).onboard) {
      if (!open(h)) continue;
      const c = routeStepCost(env, p, h, o);
      if (Number.isFinite(c) && c < (dist.get(h) ?? Infinity)) dist.set(h, c);
    }
  }
  // Dijkstra outward from the edge: a hex's distance is the cost of entering a neighbour plus that neighbour's.
  const done = new Set<HexId>();
  for (;;) {
    let n: HexId | null = null;
    for (const [h, d] of dist) if (!done.has(h) && (n === null || d < dist.get(n)!)) n = h;
    if (n === null) break;
    done.add(n);
    const dn = dist.get(n)!;
    for (const h of map.neighbors(n)) {
      if (done.has(h) || !open(h)) continue;
      const c = routeStepCost(env, p, h, n);
      if (Number.isFinite(c) && dn + c < (dist.get(h) ?? Infinity)) dist.set(h, dn + c);
    }
  }
  byPiece.set(p.id, dist);
  return dist;
}

const EPS = 1e-6;
const CE_FIRST = 'A Recalled AFV goes Crew Exposed to take the road at the road rate: become CE first (ASLRB D5.341)';

/** Why the Recalled vehicle `p` may not step from `from` into map hex `to`: it is off every shortest route to its edge. */
export function recallStepIllegal(env: QueryEnv, p: Piece, from: HexId, to: HexId): string | null {
  const dist = recallDistances(env, p);
  const here = dist.get(from);
  if (here === undefined) return null;
  const there = dist.get(to);
  const c = routeEntryCost(env, p, from, to);
  if (there !== undefined && there + c <= here + EPS) return null;
  // Full ASL: the step is on the route only at the CE road rate (Q&A D5.341: "Yes ... go CE to use road bonus").
  if (there !== undefined && there + routeStepCost(env, p, from, to) <= here + EPS) return CE_FIRST;
  return `A Recalled AFV heads for its friendly board edge by the shortest route (${ruleRef(env, 'SK4 7.10', 'ASLRB D5.341')})`;
}

/**
 * Why the moving Recalled vehicle may not stop, Delay or end its move yet: it can still make progress toward its friendly
 * board edge with the MP it has (turning first if it must), or leave the map. Null when it may. An Immobilized or Bogged
 * vehicle may not leave its hex nor change its VCA (ASLRB D8.1, D8.2): it heads nowhere, however it is Recalled, and so
 * may always end a move it opened to turn its turret or change CE.
 */
export function recallMustMoveOn(env: QueryEnv, ms: MoveState & { vehicle: VehicleMoveState }, p: Piece): string | null {
  if (!isRecalled(p) || !ms.hex || ms.halted || isImmobile(p) || ms.vehicle.ending) return null;
  const dist = recallDistances(env, p);
  if (!dist.has(ms.hex)) return null;
  const map = statics(env).map;
  const left = moveInternals.remaining(ms, p.id) + (ms.vehicle.stopped ? -1 : 0);
  const at = map.hex(ms.hex)!;
  const exits = friendlyExits(env, p.side);
  for (const o of map.offboard('N,E,S,W')) {
    if (exits.has(o.id) && map.offboardNeighbors(o.id).onboard.includes(ms.hex) && vehicleEntryCost(env, p, ms.hex, o.id) <= left + EPS) return `A Recalled AFV leaves the map now, off its friendly board edge (${ruleRef(env, 'SK4 7.10', 'ASLRB D5.341')})`;
  }
  // Full ASL: from Bypass it turns only at its CAFP and onto a hexside, and drives out only into the hex the rule lets it
  // (ASLRB D2.33): only a step the move itself allows, with no hull turn first, counts. Never in the Starter Kit.
  const bypass = env.query('vehicle.inBypass', { vehicle: p.id, hex: ms.hex }, false);
  let goCe: string | null = null;
  // The cheapest turn that brings the hex `to` into its Vehicle Covered Arc.
  const turnTo = (to: HexId): number => {
    let turn = Infinity;
    const cube = map.hex(to)!.cube;
    for (let vca = 0; vca < 6; vca++) {
      if (bypass && vca !== vcaOf(p)) continue;
      if (!arcNeighbours(at.cube, vca).some((c) => c.q === cube.q && c.r === cube.r)) continue;
      turn = Math.min(turn, vehicleTurnCost(env, ms.hex!, spineChange(vcaOf(p), vca)));
    }
    return turn;
  };
  for (const to of map.neighbors(ms.hex)) {
    if (!map.hex(to)) continue;
    const off = recallStepIllegal(env, p, ms.hex, to);
    // A step on the route only at the CE road rate asks the crew to go CE, only when the step, at that rate, is still
    // within the MP it has left: one it cannot afford, it need not go CE for.
    if (off === CE_FIRST && routeStepCost(env, p, ms.hex, to) + turnTo(to) <= left + EPS) goCe = off;
    if (off) continue;
    if (bypass && env.query('vehicle.stepIllegal', { ms, to }, null)) continue;
    // What the step costs the move itself (`vehicle.stepEntryCost`): full ASL prices some vehicles by their own table
    // (an Aerosan's, ASLRB D17.2, Infinity where it may not go) and adds hexside and elevation costs. No Starter Kit
    // module contributes, so there it is the plain entry cost.
    const cost = env.query('vehicle.stepEntryCost', { ms, to }, vehicleEntryCost(env, p, ms.hex, to, { viaRoad: map.roadHexside?.(ms.hex, to) ?? false, remaining: left, fresh: allMpOpen(ms) }));
    if (cost + turnTo(to) <= left + EPS) return `A Recalled AFV keeps moving toward its friendly board edge while it can (${ruleRef(env, 'SK4 7.10', 'ASLRB D5.341')})`;
  }
  return goCe;
}

/** The attacker's Recalled AFV that has not yet moved this MPh and could set off for its edge. */
export function recalledToMove(env: QueryEnv): Piece[] {
  if (env.state.phase !== 'MPh' || moveState(env)) return [];
  return Object.values(env.state.pieces).filter(
    (p) =>
      p.side === env.state.attacker &&
      p.loc.kind === 'hex' &&
      !!vehicle(env, p) &&
      isRecalled(p) &&
      !isWreck(p) &&
      // Full ASL: an Abandoned one has no crew to drive it, a broken crew can do nothing (ASLRB D5.341, D5.311).
      !isAbandoned(p) &&
      p.tags[T3.crewBroken] !== true &&
      !p.tags[T.moved] &&
      !env.query('vehicle.cannotStart', { vehicle: p.id }, null) &&
      recallDistances(env, p).has(p.loc.hex),
  );
}

/**
 * Why the attacker's Recalled AFV `p` may not Prep Fire: that would keep it from moving in the MPh, while it "must attempt
 * to exit ... as fast as possible" (SK4 7.10). A bogged one must still try to free itself there; one that will not move
 * (Immobilized, dug in, no route to its edge) may fire.
 */
export function recallPrepRefusal(env: QueryEnv, p: Piece): string | null {
  if (env.state.phase !== 'PFPh' || p.side !== env.state.attacker || p.loc.kind !== 'hex' || !isRecalled(p) || isWreck(p) || isAbandoned(p)) return null;
  if (p.tags[T3.immob] || p.tags[T3.dugIn] || !recallDistances(env, p).has(p.loc.hex)) return null;
  return `A Recalled AFV must head for its friendly board edge in the MPh, so it may not Prep Fire (${ruleRef(env, 'SK4 7.10', 'ASLRB D5.341')})`;
}

// A viewer's redacted state may hold the move of a vehicle hidden from that viewer: no mover to judge there.
const onward = (env: QueryEnv, ms: MoveState) => (ms.vehicle && ms.units[0] && env.state.pieces[ms.units[0]] ? recallMustMoveOn(env, ms as MoveState & { vehicle: VehicleMoveState }, pieceOf(env, ms.units[0])) : null);

/**
 * Installed by the vehicle movement module (`sk3.vehicleMove`), not as a module of its own: the ruleset's version hash
 * follows its module list, and live matches are pinned to it.
 */
export function installRecall(r: RuleBuilder): void {
  r.contribute({
    id: 'sk3.recall.step',
    query: 'vehicle.stepIllegal',
    layer: 900,
    apply: (v, { ms, to }, env) => {
      if (v || !ms.hex || !statics(env).map.hex(to)) return v;
      const p = pieceOf(env, ms.units[0]!);
      return isRecalled(p) ? recallStepIllegal(env, p, ms.hex, to) : null;
    },
  });
  // Off the map: only off a friendly board edge, and there whatever the scenario's exit rules say.
  r.contribute({
    id: 'sk3.recall.exit',
    query: 'move.exitIllegal',
    layer: 900,
    when: ({ ms }, env) => !!ms.vehicle && isRecalled(pieceOf(env, ms.units[0]!)),
    apply: (_v, { ms, to }, env) => {
      const p = pieceOf(env, ms.units[0]!);
      if (env.state.phase !== 'MPh') return 'Units exit during the MPh';
      if (!friendlyExits(env, p.side).has(to)) return `A Recalled AFV leaves only off its friendly board edge (${friendlyEdges(env, p.side).join(', ') || 'none'}; ${ruleRef(env, 'SK4 7.10', 'ASLRB D5.341')})`;
      if (!ms.vehicle!.started) return 'The vehicle is stopped: start it first (1 MP)';
      const cost = vehicleEntryCost(env, p, ms.hex ?? null, to);
      const left = moveInternals.remaining(ms, p.id);
      return cost > left + EPS ? `Leaving the map costs ${cost} MP (${left} left)` : null;
    },
  });
  r.contribute({ id: 'sk3.recall.must-move-on', query: 'vehicle.mustMoveOn', layer: 900, apply: (v, { ms }, env) => v ?? onward(env, ms) });
  r.contribute({ id: 'sk3.recall.move-end', query: 'move.endIllegal', layer: 900, apply: (v, { ms }, env) => v ?? onward(env, ms) });
  r.contribute({
    id: 'sk3.recall.end-blocked',
    query: 'phase.endBlocked',
    when: (_c, env) => env.state.phase === 'MPh',
    apply: (v, _c, env) => {
      if (v) return v;
      const ms = moveState(env);
      if (ms) return onward(env, ms);
      const due = recalledToMove(env);
      return due.length ? `${due.map((p) => vehicle(env, p)!.name).join(', ')} is Recalled: it must move toward its friendly board edge first (${ruleRef(env, 'SK4 7.10', 'ASLRB D5.341')})` : null;
    },
  });
}
