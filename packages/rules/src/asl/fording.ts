import type { Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { hexOfLoc, isGroundLoc, type LocId } from '../common/location';
import { byId, defOf, isPersonnelDef, swHeldBy } from '../common/pieces';
import type { SwDef } from '../common/statics';
import { MOVE_ENTER, moveInternals, type MoveEnterFn } from '../sk1/movement';
import { P as MP, type UnitFn } from '../sk1/morale';
import { ROUT_ENTERED, type RoutEnteredFn } from '../sk1/rout';
import { isBroken, isDismantled, pieceOf } from '../sk1/status';
import { hexName } from '../labels';
import { againstCurrent, currentAt, fordableRiver, isWaterObstacle, printedWater } from './water';

/*
 * Fording (ASLRB B21.41-B21.43) and what a Water Obstacle does to the Personnel and weapons IN it (A9.74, A10.51, A10.52,
 * A19.12). Every rule here reads where the unit stands: a Personnel unit on the map IN a Water Obstacle hex is fording,
 * there being no other way for it to be there (swimming E6 and boats E5 are not built), so no marker has to be set or
 * cleared: it is fording from the step that takes it in until the step that takes it out.
 *
 * - B21.41: "Fording may be attempted by Infantry/Cavalry only in river hexes defined as both fordable and non-frigid"
 *   (`fordableRiver`). "Entrance of such a hex costs the unit's entire MF allotment": only a unit that has spent no MF
 *   this MPh enters, and the step takes all it has; it goes no further that MPh. It "is considered Hazardous Movement for
 *   as long as the unit is in that hex" (A4.62: -2 to every attack on it, never FFMO/FFNAM, cumulative with TEM).
 *   "There is no penalty for leaving a Water Obstacle hex other than the doubling of MF for each higher elevation entered"
 *   (the hill cost does it). "Fording units may not move upstream directly against a heavy current. Fording units are
 *   immune to Pin effects. A Water Obstacle cannot be entered (via fording) during the APh, but can be left in the APh.
 *   Mortars, MMG, and HMG must be dm to be portaged by fording Infantry/Cavalry" (Q&A [K33-ARE] to B21.41: a broken unit
 *   routing in with an assembled MMG drops it there, where A9.74 removes it). "Pushing motorcycles/Guns is not allowed
 *   while fording": a Gun is never pushed into water (C2.7, `asl/manhandle.ts`).
 * - B21.42: "Fording units may fire only their inherent FP and only as Area Fire (which would be halved again for AFPh fire)".
 * - B21.43: "Fording units which break may not use Low Crawl ... Broken units in a Water Obstacle must rout; they may not
 *   remain in their current Location even if Disrupted" (A19.12). A10.51: the rout may cross water "Only if Fordable"
 *   (Terrain Chart row 21): into the river at all its MF, so a router enters it only as its first step and ends there.
 *   A10.52: "Low Crawl cannot be used to enter Marsh or a Water Obstacle".
 * - A9.74: "unpossessed SW/Gun in any Water Obstacle ... are removed from play".
 */

/** Whether `p` is a Personnel unit standing IN a Water Obstacle hex (ASLRB B21.41: fording). */
export function isFording(env: QueryEnv, p: Piece | undefined): boolean {
  if (!p || p.loc.kind !== 'hex' || !isPersonnelDef(defOf(env, p))) return false;
  return isWaterObstacle(env, p.loc.hex);
}

/** The assembled Mortars, MMG and HMG `unit` holds: none may be portaged fording (ASLRB B21.41). */
export function unportageable(env: QueryEnv, unit: PieceId): Piece[] {
  return swHeldBy(env.state, unit).filter((w) => {
    const d = defOf(env, w);
    if (d.kind === 'gun') return !isDismantled(w);
    if (d.kind !== 'sw') return false;
    const t = (d as SwDef).type;
    return (t === 'MTR' || t === 'MMG' || t === 'HMG') && !isDismantled(w);
  });
}

const fordingStep = (env: QueryEnv, vehicle: boolean, to: LocId) => !vehicle && isGroundLoc(to) && fordableRiver(env, hexOfLoc(to));

/** Why the moving stack may not step from `from` into `to` for fording, or null. */
export function fordingStepIllegal(env: QueryEnv, ms: { units: PieceId[]; hex?: HexId | null; spent: Record<PieceId, number>; hexesEntered: number }, to: LocId): string | null {
  const toHex = hexOfLoc(to);
  if (ms.hex && isWaterObstacle(env, ms.hex) && ms.hexesEntered > 0) return `Entering ${hexName(env, ms.hex)} by fording took all MF: no further movement this MPh (ASLRB B21.41)`;
  if (ms.hex && isWaterObstacle(env, toHex) && isWaterObstacle(env, ms.hex) && currentAt(env, ms.hex)?.force === 'heavy' && againstCurrent(env, ms.hex, toHex))
    return 'Fording units may not move upstream directly against a heavy current (ASLRB B21.41)';
  if (!fordableRiver(env, toHex)) return null;
  const spent = ms.units.find((u) => (ms.spent[u] ?? 0) > 0);
  if (spent) return `Fording costs a unit's entire MF allotment: ${spent} has spent MF this MPh (ASLRB B21.41)`;
  for (const u of ms.units) {
    const w = unportageable(env, u)[0];
    if (w) return `${w.id} must be dismantled to be portaged fording (ASLRB B21.41)`;
  }
  return null;
}

/** A9.74: the unpossessed SW and Guns in Water Obstacle hexes, removed from play. */
function pruneWeapons(ctx: Ctx) {
  const lost = Object.values(ctx.state.pieces)
    .filter((p) => p.loc.kind === 'hex' && (defOf(ctx, p).kind === 'sw' || defOf(ctx, p).kind === 'gun') && !!printedWater(ctx, p.loc.hex) && isWaterObstacle(ctx, p.loc.hex))
    .sort(byId);
  for (const w of lost) ctx.emit('piece.eliminated', { id: w.id, reason: 'unpossessed in a Water Obstacle (ASLRB A9.74)' });
}

export const aslFordingModule: RuleModule = {
  id: 'asl.fording',
  ref: 'ASLRB B21.41-B21.43',
  summary: 'Fording a fordable river: all MF, Hazardous Movement, inherent FP as Area Fire only, no Pin, rout out of water, no Low Crawl; unpossessed weapons in water are lost.',
  requires: ['asl.water', 'sk1.movement', 'sk1.rout', 'sk1.fire', 'sk1.morale'],
  install(r) {
    // ---------------------------------------------------------------- B21.41 entry
    r.contribute({
      id: 'asl.fording.step',
      query: 'move.stepIllegal',
      ref: 'ASLRB B21.41',
      layer: -5,
      apply: (v, { ms, to }, env) => v ?? (ms.vehicle ? null : fordingStepIllegal(env, ms, to)),
    });
    r.contribute({
      id: 'asl.fording.cost',
      query: 'move.stepCost',
      ref: 'ASLRB B21.41',
      layer: 60,
      label: 'fording: the unit\'s entire MF allotment (B21.41)',
      when: ({ ms, to }, env) => fordingStep(env, !!ms.vehicle, to),
      apply: (_v, { ms }) => Math.min(...ms.units.map((u) => moveInternals.remaining(ms, u))),
    });
    // Hazardous Movement for as long as it is in the hex; the step itself is Hazardous Movement too.
    r.procedure<MoveEnterFn>(MOVE_ENTER, (next) => (ctx, ms, to, cost, woods, extra) =>
      next?.(ctx, ms, to, cost, woods, fordingStep(ctx, !!ms.vehicle, to) ? { ...extra, hazardous: true } : extra),
    );
    r.contribute({
      id: 'asl.fording.hazardous',
      query: 'fire.unitDrm',
      ref: 'ASLRB B21.41, A4.62',
      label: '-2 Hazardous Movement (fording, ASLRB B21.41)',
      when: ({ unit }, env) => isFording(env, env.state.pieces[unit]),
      apply: (v) => v - 2,
    });
    // Routing: into the river at all the router's MF (A10.51 "Only if Fordable"); the planner sees the cost.
    r.contribute({
      id: 'asl.fording.routCost',
      query: 'move.cost',
      ref: 'ASLRB A10.51, B21.41',
      layer: 900,
      when: ({ unit, to }, env) => fordableRiver(env, to) && isBroken(pieceOf(env, unit)),
      apply: (_v, { unit }, env) => env.query('rout.mf', { unit }, 6),
    });
    r.contribute({
      id: 'asl.fording.advance',
      query: 'advance.illegal',
      ref: 'ASLRB B21.41, B21.4',
      apply(v, { to }, env) {
        if (v) return v;
        const hex = hexOfLoc(to);
        if (!isWaterObstacle(env, hex)) return null;
        return fordableRiver(env, hex)
          ? `${hexName(env, hex)}: a Water Obstacle cannot be entered by fording in the APh (ASLRB B21.41)`
          : `${hexName(env, hex)}: Water Obstacle, only a bridge, boat or amphibian enters it (ASLRB B21.4)`;
      },
    });
    // The Q&A to B21.41: a router fording with an assembled MMG drops it in the river (where A9.74 removes it).
    r.procedure<RoutEnteredFn>(ROUT_ENTERED, (next) => (ctx, units, loc, beneath) => {
      next?.(ctx, units, loc, beneath);
      if (!isWaterObstacle(ctx, hexOfLoc(loc))) return;
      for (const u of [...units].sort()) for (const w of unportageable(ctx, u)) ctx.emit('piece.eliminated', { id: w.id, reason: 'dropped fording: not dismantled (ASLRB B21.41, A9.74)' });
    });

    // ---------------------------------------------------------------- B21.41 Pin immunity
    r.procedure<UnitFn>(MP.pin, (next) => (ctx, unit, reason) => {
      if (isFording(ctx, ctx.state.pieces[unit])) return;
      next?.(ctx, unit, reason);
    });

    // ---------------------------------------------------------------- B21.42 fire
    r.contribute({
      id: 'asl.fording.sw',
      query: 'fire.illegal',
      ref: 'ASLRB B21.42',
      apply(v, { decl }, env) {
        if (v) return v;
        for (const w of decl.sw) {
          const at = env.state.pieces[w]?.loc;
          const holder = at?.kind === 'held' ? env.state.pieces[at.by] : undefined;
          if (isFording(env, holder)) return `${holder!.id} is fording: it may fire only its inherent FP (ASLRB B21.42)`;
        }
        return null;
      },
    });
    r.contribute({
      id: 'asl.fording.areaFire',
      query: 'fire.partFp',
      ref: 'ASLRB B21.42',
      label: 'x½ Area Fire: fording (B21.42)',
      layer: 150,
      when: ({ part }, env) => part.kind === 'inherent' && isFording(env, env.state.pieces[part.firer]),
      apply: (v) => v / 2,
    });

    // ---------------------------------------------------------------- B21.43 rout, A10.52, A19.12
    r.contribute({
      id: 'asl.fording.mustRout',
      query: 'rout.mustLeave',
      ref: 'ASLRB B21.43, A19.12',
      apply: (v, { loc }, env) => v || (isGroundLoc(loc) && isWaterObstacle(env, hexOfLoc(loc))),
    });
    r.contribute({
      id: 'asl.fording.lowCrawl',
      query: 'rout.lowCrawlIllegal',
      ref: 'ASLRB B21.43, A10.52',
      apply(v, { unit, to }, env) {
        if (v) return v;
        if (isFording(env, env.state.pieces[unit])) return 'A unit IN a Water Obstacle may not use Low Crawl (ASLRB B21.43)';
        if (to && isWaterObstacle(env, hexOfLoc(to))) return 'Low Crawl cannot be used to enter a Water Obstacle (ASLRB A10.52)';
        return null;
      },
    });

    // ---------------------------------------------------------------- A9.74
    for (const event of ['piece.moved', 'piece.eliminated']) r.on({ id: `asl.fording.prune.${event}`, event, handler: (ctx) => pruneWeapons(ctx) });
  },
};

/** The Personnel units fording, for the hex readout and the AI. */
export const fordingUnits = (env: QueryEnv): PieceId[] =>
  Object.values(env.state.pieces)
    .filter((p) => isFording(env, p))
    .map((p) => p.id)
    .sort();

