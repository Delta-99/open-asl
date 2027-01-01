import { Layer, type HexId, type Piece, type QueryEnv, type RuleModule } from '@asl/engine';
import { byId, defOf, hexOf, isVehicleDef, statics, swHeldBy } from '../common/pieces';
import { adjacentFor, hexOfLoc, isGroundLoc, levelOfLoc, locOf, type LocId } from '../common/location';
import { hasLos, knownEnemyAt, knownEnemyUnits } from '../sk1/known';
import { inMelee, isBroken, isCx, isGoodOrder, isMalf, isPinned, mmc, pieceOf, smc, sw } from '../sk1/status';
import { heightAdvantageHex } from '../sk2/elevation';
import { hexName, pieceLabel } from '../labels';
import { normalRange } from './volBreak';

/**
 * Full ASL rout (ASLRB A10.5–A10.533) on top of the shared rout planner (`sk1/rout.ts`), which works by Location.
 *
 * - A10.5: a broken unit must rout from Open Ground in the LOS and Normal Range (A10.532: 16 hexes at most) of a Known
 *   non-Melee enemy unit, or its SW or Gun, that could apply FFMO there in a hypothetical Defensive First Fire (A10.531),
 *   whether or not it could Interdict: a pinned, CX, Encircled or halved enemy counts, and a lone SMC with a SW (the
 *   Comprehensive Rout Example: one SMC manning the HMG "would still force this rout but would not be able to
 *   Interdict"); a broken enemy (no fire), one in Melee, or a leader with no SW ("A leader without a SW has no range") do
 *   not. And from beside (ADJACENT per A.8, or in the same Location) a Known enemy unit "that is both unbroken and armed".
 * - A10.51: no rout that decreases the range in hexes to a Known *armed* enemy unit in its LOS (or seen this RtPh); "A
 *   routing unit may never move ADJACENT to a Known enemy unit, unless in doing so it is leaving that enemy unit's
 *   Location" (Known here: one the router has seen, the Comprehensive Example's "K6 was not Known to J4"); the destination
 *   designated at the start and re-figured on a newly-Known enemy unit (the shared planner, `rout.designates`).
 * - A10.52: a Low Crawl is one Location, never out of an enemy-occupied Location, and ends nearer the destination in MF.
 * - A10.532: a unit sharing its Location with an armed Known enemy unit cannot Interdict (A7.212 confines its fire there);
 *   two SMC in a Location manning a MG Interdict with it at full FP (A9.1), where one alone cannot (halved, Area Fire).
 * - ADJACENT and LOS per Location (A.8, B23.25): a building level is its own rout node.
 */

/**
 * Whether a unit is "armed" for the rout rules (ASLRB A10.5: "A leader with no SW is still considered 'armed'"): all
 * Personnel; a vehicle that is no wreck and carries any weapon (Q&A to A10.5 & C7.42: a shocked AFV, a BU vehicle with
 * only an AAMG, if manned). An unarmed vehicle (a truck) is not.
 */
export function isArmed(env: QueryEnv, p: Piece): boolean {
  if (mmc(env, p) || smc(env, p)) return true;
  const d = defOf(env, p);
  // An Abandoned vehicle has no crew to fire it (D5.41) and is not an enemy unit (Q&A A7.4 & D5.4).
  if (!isVehicleDef(d) || p.tags['wreck'] === true || p.tags['abandoned'] === true) return false;
  const mg = Object.values((d as { mg?: Record<string, unknown> }).mg ?? {}).some((x) => typeof x === 'number' && x > 0);
  const ma = !!(d as { ma?: unknown }).ma;
  return ma || mg;
}

/**
 * Known enemy units of `side` in id order, kept per state: the rout planner asks the rout rules below for every step it
 * weighs, and each would otherwise list them anew. A state is never changed in place, so the answer stays good for it.
 */
const knownMemo = new WeakMap<object, Map<string, Piece[]>>();
/** `knownEnemiesById` with each unit's rout node (`rout.enemyNode`), kept per state and side. */
const nodesMemo = new WeakMap<object, Map<string, { e: Piece; el: LocId }[]>>();
function knownEnemyNodesById(env: QueryEnv, side: string): { e: Piece; el: LocId }[] {
  let m = nodesMemo.get(env.state);
  if (!m) nodesMemo.set(env.state, (m = new Map()));
  let v = m.get(side);
  if (!v) m.set(side, (v = knownEnemiesById(env, side).map((e) => ({ e, el: env.query('rout.enemyNode', { loc: locOf(env.state, e)! }, hexOf(env.state, e)!) }))));
  return v;
}
/** Whether rout node `to` is ADJACENT to (or is) the enemy node `el` (`rout.enemyNear`), kept per state. */
const nearMemo = new WeakMap<object, Map<string, boolean>>();
function routNear(env: QueryEnv, to: LocId, el: LocId): boolean {
  let m = nearMemo.get(env.state);
  if (!m) nearMemo.set(env.state, (m = new Map()));
  const k = `${to}>${el}`;
  let v = m.get(k);
  if (v === undefined) m.set(k, (v = env.query('rout.enemyNear', { a: to, b: el }, el === to || statics(env).map.distance(hexOfLoc(el), hexOfLoc(to)) === 1)));
  return v;
}
function knownEnemiesById(env: QueryEnv, side: string): Piece[] {
  let m = knownMemo.get(env.state);
  if (!m) knownMemo.set(env.state, (m = new Map()));
  let v = m.get(side);
  if (!v) m.set(side, (v = knownEnemyUnits(env, side).sort(byId)));
  return v;
}

/**
 * The Known enemy unit (lowest id first) in whose LOS and Normal Range Location `loc` is Open Ground for a broken unit of
 * `side` (ASLRB A10.5, A10.531, A10.532): one that could apply FFMO there in a hypothetical Defensive First Fire. Null
 * when none. Not a building level, nor a Location the router's cover negates FFMO in (SK4 7.4; a wreck); not across a
 * Hindrance (A10.531 EX), nor from below to a Height Advantage (B10.31).
 */
export function openGroundBy(env: QueryEnv, side: string, loc: LocId): Piece | null {
  if (!isGroundLoc(loc) || !env.query('hex.openGround', { hex: loc as HexId }, false)) return null;
  if (env.query('rout.openGroundCovered', { side, hex: loc as HexId }, false)) return null;
  const map = statics(env).map;
  for (const e of knownEnemiesById(env, side)) {
    if (isBroken(e) || !isArmed(env, e)) continue;
    const el = locOf(env.state, e);
    if (!el || inMelee(env, el)) continue;
    const range = normalRange(env, e);
    if (range <= 0 || map.distance(hexOfLoc(el), hexOfLoc(loc)) > range) continue;
    const los = env.query('los.trace', { from: el, to: loc }, { clear: true, hindrance: 0, parts: [] });
    if (!los.clear || los.hindrance > 0) continue;
    if (heightAdvantageHex(env, loc, [el])) continue;
    return e;
  }
  return null;
}

/** Whether a Known enemy unit the interdictor's side knows of, and armed, shares its Location (ASLRB A7.212). */
function armedEnemyWith(env: QueryEnv, p: Piece): boolean {
  const loc = locOf(env.state, p);
  return !!loc && knownEnemyAt(env, loc, p.side).some((e) => isArmed(env, e));
}

/**
 * Two Good Order SMC in one Location, at least one holding a functioning MG with `hex` in its range: they fire it at full
 * FP (ASLRB A9.1), so they may Interdict with it (A10.532: only a halved FP may not; the Comprehensive Rout Example's "If
 * the HMG were manned by just one SMC it would ... not be able to Interdict").
 */
function smcPairMg(env: QueryEnv, p: Piece, hex: HexId): boolean {
  if (mmc(env, p) || !smc(env, p)) return false;
  const loc = locOf(env.state, p);
  const at = hexOf(env.state, p);
  if (!loc || !at) return false;
  const dist = statics(env).map.distance(at, hex);
  const ready = (x: Piece) => !!smc(env, x) && !mmc(env, x) && !isBroken(x) && !isPinned(x) && isGoodOrder(env, x) && !isCx(x);
  const pair = Object.values(env.state.pieces).filter((x) => x.side === p.side && x.loc.kind === 'hex' && locOf(env.state, x) === loc && ready(x));
  if (pair.length < 2 || !ready(p)) return false;
  return pair.some((x) => swHeldBy(env.state, x.id).some((w) => !isMalf(w) && ['LMG', 'MMG', 'HMG'].includes(sw(env, w)?.type ?? '') && (sw(env, w)?.range ?? 0) >= dist && dist <= 16));
}

export const LOW_CRAWL_ENEMY_LOCATION = 'Low Crawl cannot leave an enemy-occupied Location (ASLRB A10.52)';

export const aslRoutModule: RuleModule = {
  id: 'asl.rout',
  ref: 'ASLRB A10.5, A10.51, A10.52, A10.531, A10.532',
  summary: 'Full ASL rout: the Open Ground trigger, ADJACENT per Location to an armed enemy, never moving ADJACENT, the designated destination, Low Crawl by Location, Interdiction by two SMC with a MG.',
  requires: ['sk1.rout', 'asl.locations', 'asl.volBreak'],
  install(r) {
    // A.8, B23.25: an enemy on a building level is its own rout node, ADJACENT by Location; the range stays in hexes.
    r.contribute({ id: 'asl.rout.enemyNode', query: 'rout.enemyNode', layer: Layer.Base, ref: 'ASLRB A.8, A10.51', apply: (v, { loc }) => (levelOfLoc(loc) > 0 ? loc : v) });
    r.contribute({
      id: 'asl.rout.enemyNear',
      query: 'rout.enemyNear',
      layer: Layer.Base,
      ref: 'ASLRB A.8, A10.5, B23.25',
      apply: (v, { a, b }, env) => (levelOfLoc(a) > 0 || levelOfLoc(b) > 0 ? a === b || adjacentFor(env, a, b, 'rout') : v),
    });
    // A10.5: "ADJACENT to or in the same Location with a Known enemy unit that is both unbroken and armed".
    r.contribute({ id: 'asl.rout.forcesArmed', query: 'rout.forcesAdjacent', ref: 'ASLRB A10.5', apply: (v, { enemy }, env) => v && isArmed(env, pieceOf(env, enemy)) });
    // A10.51: "toward a Known armed enemy unit (even if that enemy unit is broken or disrupted)".
    r.contribute({ id: 'asl.rout.directsArmed', query: 'rout.directs', ref: 'ASLRB A10.51', apply: (v, { enemy }, env) => v && isArmed(env, pieceOf(env, enemy)) });
    // A10.5, A10.531: Open Ground is where a Known enemy could apply FFMO, in its LOS and Normal Range.
    r.contribute({
      id: 'asl.rout.openGround',
      query: 'rout.openGroundBy',
      ref: 'ASLRB A10.5, A10.531, A10.532',
      apply: (_v, { unit, loc }, env) => openGroundBy(env, pieceOf(env, unit).side, loc)?.id ?? null,
    });
    // A10.51: "A routing unit may never move ADJACENT to a Known enemy unit, unless in doing so it is leaving that enemy
    // unit's Location" (Q&A to A10.51: "such ADJACENCY must be to the unit"); Known: in its LOS so far this RtPh.
    r.contribute({
      id: 'asl.rout.neverAdjacent',
      query: 'rout.newAdjacencyIllegal',
      ref: 'ASLRB A10.51',
      apply(v, { unit, from, to, seen }, env) {
        if (v) return v;
        const side = pieceOf(env, unit).side;
        for (const { e, el } of knownEnemyNodesById(env, side)) {
          if (el === from) continue;
          // ADJACENT first: the LOS traces are asked only of an enemy unit the step would come beside.
          if (!routNear(env, to, el)) continue;
          if (!seen.has(el) && !hasLos(env, from, el)) continue;
          if (hasLos(env, to, el)) return `Cannot move ADJACENT to the Known ${pieceLabel(env, e)} in ${hexName(env, el)} (ASLRB A10.51: a routing unit may never move ADJACENT to a Known enemy unit)`;
        }
        return null;
      },
    });
    // A10.51: "At the start of its RtPh, a routing unit must designate its destination and must attempt to reach it".
    r.contribute({ id: 'asl.rout.designates', query: 'rout.designates', ref: 'ASLRB A10.51', apply: () => true });
    // A10.52 "towards the nearest woods/building Location"; Q&A to A10.52: not necessarily along the shortest path.
    r.contribute({ id: 'asl.rout.crawlToward', query: 'rout.crawlToward', ref: 'ASLRB A10.52', apply: () => 'nearer' as const });
    // A10.52: Low Crawl "cannot be used to exit an enemy-occupied Location" (the Comprehensive Example's L8 squad).
    r.contribute({
      id: 'asl.rout.noCrawlOut',
      query: 'rout.lowCrawlIllegal',
      ref: 'ASLRB A10.52',
      apply(v, { unit }, env) {
        if (v) return v;
        const p = pieceOf(env, unit);
        const loc = locOf(env.state, p);
        return loc && knownEnemyAt(env, loc, p.side).length > 0 ? LOW_CRAWL_ENEMY_LOCATION : null;
      },
    });
    // A10.532 with A9.1: two SMC manning a MG fire it at full FP, so they Interdict with it.
    r.contribute({
      id: 'asl.rout.smcPairMg',
      query: 'rout.canInterdict',
      layer: 10,
      ref: 'ASLRB A10.532, A9.1',
      apply: (v, { interdictor, hex }, env) => v || smcPairMg(env, pieceOf(env, interdictor), hexOfLoc(hex)),
    });
    // A7.212: a unit with an armed Known enemy unit in its Location may fire only there, so it cannot Interdict (Q&A to
    // A7.212 & A10.53).
    r.contribute({
      id: 'asl.rout.confinedNoInterdict',
      query: 'rout.canInterdict',
      layer: 900,
      ref: 'ASLRB A7.212, A10.53',
      apply: (v, { interdictor }, env) => v && !armedEnemyWith(env, pieceOf(env, interdictor)),
    });
  },
};
