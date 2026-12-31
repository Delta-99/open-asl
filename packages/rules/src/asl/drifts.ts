import { Layer, type Ctx, type HexId, type QueryEnv, type RuleModule } from '@asl/engine';
import { hexOfLoc, isGroundLoc } from '../common/location';
import { sideToward } from '../common/hexCorners';
import type { HexsideObstacle } from '../common/statics';
import { statics } from '../common/pieces';
import { MOVE_ENTERED, moveInternals, moveState, type MoveEnteredFn } from '../sk1/movement';
import { pieceOf } from '../sk1/status';
import { T3 } from '../sk3/status';
import { weatherOf } from '../sk1/weather';
import { levelOf } from '../sk2/elevation';
import { allMpOpen, bogCheck } from '../sk3/vehicleMove';
import { hexName } from '../labels';

/*
 * Drifts (ASLRB E3.75), placed by SSR on fixed hexsides (`drifts` params `{ hexsides: [a, b][] }`, the counter in `a`).
 * - E3.752: "A Drift hexside requires ALL of a unit's MF/MP to cross": a unit (or vehicle) with none of its MF (MP beyond
 *   its Start MP) spent, at all it has; it goes no further that MPh. A vehicle crossing also takes a Bog Check "with the
 *   Deep Snow DRM (+2; +1 each for Snow and Deep Snow; D8.21). If bogged, the vehicle is considered in the hex with the Drift
 *   counter".
 * - "the Drift hexside is treated as a hedge unless a wall/roadblock hexside also happens to co-exist there": a hedge
 *   hexside obstacle (`los.hexsides`: LOS, TEM, Wall Advantage), whose MF (B9.4) the all-MF crossing replaces.
 * - "Bypass is not allowed along a Drift hexside, but normal movement between building hexes of the same building can
 *   occur across a building-Drift hexside".
 * - E3.751: "Once placed, a Drift remains in play as is, regardless of Wind Changes or other events [EXC: a Drift can be
 *   removed through the normal Roadblock Clearance rules; B24.76]". The SSR places them; `asl/clearance.ts` clears one as a
 *   roadblock (kind `drift`), and the record `asl.drifts` lists the Drifts cleared (set at the Clearance DR, never
 *   cleared: a removed Drift stays gone for the rest of the scenario).
 * Not built: the six-per-board random Drift draw (E3.75; the Drift counters carry no hexrow letter on their art or in any
 *   data source), and the Drift made by Heavy Winds/Gusts in snow (E3.75, the same draw).
 */

export const DRIFTS_MODULE = 'drifts';
/** The Drifts removed by Clearance (E3.751, B24.76): their ids (`driftId`). */
export const DRIFTS_EXT = 'asl.drifts';
export const DRIFT_CLEARED_EVENT = 'asl.drift.cleared';
export interface DriftsRecord {
  cleared: string[];
}
/** A Drift's id: its counter hex, then the hex across its hexside. */
export const driftId = (a: HexId, b: HexId) => `drift:${a}|${b}`;
const clearedDrifts = (env: QueryEnv): string[] => (env.state.ext[DRIFTS_EXT] as DriftsRecord | undefined)?.cleared ?? [];

/** The Drift hexsides placed by SSR, cleared or not: `[counter hex, other hex]`. */
export function placedDrifts(env: QueryEnv): [HexId, HexId][] {
  const out: [HexId, HexId][] = [];
  for (const s of statics(env).scenario.ssr) if (s.module === DRIFTS_MODULE) for (const h of (s.params as { hexsides?: [HexId, HexId][] } | undefined)?.hexsides ?? []) out.push(h);
  return out;
}

/** The Drift hexsides in play: `[counter hex, other hex]`; one removed by Clearance is gone (E3.751). */
export function drifts(env: QueryEnv): [HexId, HexId][] {
  const gone = clearedDrifts(env);
  const all = placedDrifts(env);
  return gone.length ? all.filter(([a, b]) => !gone.includes(driftId(a, b))) : all;
}

/** The Drifts in play on a hexside of `hex` (E3.751: a Clearance target from either hex, as a roadblock is; B24.76). */
export const driftsAt = (env: QueryEnv, hex: HexId): { id: string; a: HexId; b: HexId }[] =>
  drifts(env)
    .filter(([a, b]) => a === hex || b === hex)
    .map(([a, b]) => ({ id: driftId(a, b), a, b }));

/** Remove the Drift `id` (E3.751, B24.76). */
export function clearDrift(ctx: Ctx, id: string, reason: string) {
  const d = drifts(ctx).find(([a, b]) => driftId(a, b) === id);
  if (!d) return;
  ctx.emit(DRIFT_CLEARED_EVENT, { id, a: d[0], b: d[1], reason });
}

/** The Drift on the hexside `a`-`b`, if any. */
export function driftBetween(env: QueryEnv, a: HexId | null | undefined, b: HexId): [HexId, HexId] | null {
  if (!a) return null;
  return drifts(env).find(([x, y]) => (x === a && y === b) || (x === b && y === a)) ?? null;
}

function sameBuilding(env: QueryEnv, a: HexId, b: HexId): boolean {
  const map = statics(env).map;
  const id = map.hex(a)?.buildingId;
  return !!id && id === map.hex(b)?.buildingId;
}

/** Whether the step from `from` to `to` crosses a Drift (not between two hexes of one building, E3.752). */
export const crossesDrift = (env: QueryEnv, from: HexId | null | undefined, to: HexId): boolean => !!from && !!driftBetween(env, from, to) && !sameBuilding(env, from, to);

export function driftObstacles(env: QueryEnv): HexsideObstacle[] {
  const map = statics(env).map;
  const out: HexsideObstacle[] = [];
  for (const [a, b] of drifts(env)) {
    const k = sideToward(map, a, b);
    if (k === null || !map.hex(a) || !map.hex(b)) continue;
    const la = levelOf(env, a);
    const lb = levelOf(env, b);
    out.push({ id: driftId(a, b), kind: 'hedge', a, b, k, level: Math.max(la, lb), hillside: la !== lb, tem: 1, extension: [] });
  }
  return out;
}

const ALL_MF = 'A Drift hexside takes ALL of a unit\'s MF/MP to cross: only one that has spent none this MPh (ASLRB E3.752)';

export const aslDriftsModule: RuleModule = {
  id: 'asl.drifts',
  ref: 'ASLRB E3.75',
  summary: 'Drifts by SSR: a hedge hexside that takes all MF/MP to cross, a Bog Check for vehicles, no Bypass along it.',
  requires: ['sk1.movement'],
  install(r) {
    r.event<{ id: string; a: HexId; b: HexId; reason: string }>({
      type: DRIFT_CLEARED_EVENT,
      apply(d, p) {
        const cur = (d.ext[DRIFTS_EXT] as DriftsRecord | undefined)?.cleared ?? [];
        d.ext[DRIFTS_EXT] = { cleared: [...cur, p.id] } satisfies DriftsRecord;
      },
    });
    r.contribute({ id: 'asl.drift.los', query: 'los.hexsides', ref: 'ASLRB E3.752', apply: (v, _c, env) => (drifts(env).length ? [...v, ...driftObstacles(env)] : v) });
    // Infantry/Cavalry: all MF.
    r.contribute({
      id: 'asl.drift.step',
      query: 'move.stepIllegal',
      ref: 'ASLRB E3.752',
      apply(v, { ms, to }, env) {
        if (v || ms.vehicle || !isGroundLoc(to)) return v;
        if (!crossesDrift(env, ms.hex, hexOfLoc(to))) return null;
        return ms.units.some((u) => (ms.spent[u] ?? 0) > 0) ? ALL_MF : null;
      },
    });
    // ALL its MF, whatever else the step would add (Deep Snow's ½ MF per hexside included, E3.733): the last word.
    r.contribute({
      id: 'asl.drift.cost',
      query: 'move.stepCost',
      ref: 'ASLRB E3.752',
      layer: Layer.Clamp + 50,
      label: 'all MF across a Drift (E3.752)',
      when: ({ ms, to }, env) => !ms.vehicle && isGroundLoc(to) && crossesDrift(env, ms.hex, hexOfLoc(to)),
      apply: (_v, { ms }) => Math.min(...ms.units.map((u) => moveInternals.remaining(ms, u))),
    });
    // A4.5: no Double Time after an entry that cost ALL its MF.
    r.contribute({
      id: 'asl.drift.allCost',
      query: 'move.allCostEntered',
      ref: 'ASLRB E3.752, A4.5',
      apply: (v, { unit }, env) => {
        if (v) return v;
        const ms = moveState(env);
        return ms && !ms.vehicle && ms.units.includes(unit) && ms.hex && crossesDrift(env, ms.from, ms.hex) ? 'a Drift crossing, E3.752' : null;
      },
    });
    // Vehicles: all MP, then a Bog Check.
    r.contribute({
      id: 'asl.drift.vehicleStep',
      query: 'vehicle.stepIllegal',
      ref: 'ASLRB E3.752',
      apply: (v, { ms, to }, env) => v ?? (crossesDrift(env, ms.hex, to) && !allMpOpen(ms) ? ALL_MF : null),
    });
    r.contribute({
      id: 'asl.drift.vehicleCost',
      query: 'vehicle.stepEntryCost',
      ref: 'ASLRB E3.752',
      layer: 900,
      when: ({ ms, to }, env) => crossesDrift(env, ms.hex, to),
      apply: (v, { ms }) => Math.max(v, (ms.allowance[ms.units[0]!] ?? 0) - (ms.spent[ms.units[0]!] ?? 0)),
    });
    // D2.7: "further movement is NA even if ESB ... is declared" after an entry that took ALL its MP.
    r.contribute({
      id: 'asl.drift.noEsb',
      query: 'vehicle.esbIllegal',
      ref: 'ASLRB D2.7, E3.752',
      apply: (v, _c, env) => {
        if (v) return v;
        const ms = moveState(env);
        return ms?.vehicle && ms.hex && crossesDrift(env, ms.from, ms.hex) ? 'ALL MP spent crossing a Drift: no further movement, even by ESB (ASLRB D2.7, E3.752)' : null;
      },
    });
    r.contribute({
      id: 'asl.drift.bogDrm',
      query: 'vehicle.bogDrm',
      ref: 'ASLRB D8.21, E3.752',
      label: '+1 vehicle is crossing a Drift',
      when: ({ hex, crossing }, env) => {
        const ms = moveState(env);
        return !crossing && weatherOf(env).ground !== 'deepSnow' && !!ms?.vehicle && ms.hex === hex && crossesDrift(env, ms.from, hex);
      },
      apply: (v) => v + 1,
    });
    r.procedure<MoveEnteredFn>(MOVE_ENTERED, (next) => (ctx, ms) => {
      next?.(ctx, ms);
      if (!ms.vehicle || !ms.hex || !crossesDrift(ctx, ms.from, ms.hex)) return;
      const p = pieceOf(ctx, ms.units[0]!);
      // Already bogged on this entry (the D8.23 secret Bog DR): no second Bog Check.
      if (p.tags[T3.bog]) return;
      if (!bogCheck(ctx, p, ms.hex, false, 'enter')) return;
      const after = moveState(ctx)!;
      ctx.emit('sk1.move.state', { state: { ...after, halted: true, vehicle: { ...after.vehicle!, stopped: true, started: false, freeStop: false } } });
      // Bogged in the hex with the Drift counter.
      const [counter] = driftBetween(ctx, ms.from, ms.hex)!;
      if (counter !== ms.hex) ctx.emit('piece.moved', { id: p.id, loc: { kind: 'hex', hex: counter } });
    });
    r.contribute({
      id: 'asl.drift.bypass',
      query: 'move.bypassIllegal',
      ref: 'ASLRB E3.752',
      apply(v, { to, bypass }, env) {
        if (v || !bypass) return v;
        const along = bypass.find((h) => !!driftBetween(env, hexOfLoc(to), h));
        return along ? `No Bypass along the Drift hexside of ${hexName(env, hexOfLoc(to))} (ASLRB E3.752)` : null;
      },
    });
  },
};
