import type { Action, Ctx, Decision, QueryEnv, RuleModule } from '@asl/engine';
import { statics } from '../common/pieces';
import { hexOfLoc, locOf } from '../common/location';
import { moveState, shotRefusal, weaponShotIds } from '../sk1/movement';
import { pieceOf } from '../sk1/status';
import type { LosTrace } from '../sk1/terrain';
import { inCoveredArc } from '../sk2/arc';
import { heightOf } from '../sk2/elevation';
import { isHidden } from '../sk2/status';
import { gunFirstFireMode, OP, simpleShots, type OrdnanceAction, type OrdnancePauseFn, type OrdnanceResumeFn, type OrdnanceShot, type ResolveHitFn, type ShotCtx } from '../sk2/ordnance';
import { hitLocation } from '../sk3/facing';
import { moverVca } from '../sk3/status';
import { aerialAfOf } from './dcPosition';
import { CROSSING_EXT, crossingCorners, crossingNow, type CrossingRecord } from './hexsideTerrain';
import { reversing } from './reverse';

/*
 * Underbelly Hits (ASLRB D4.3-D4.34; full ASL only).
 *
 * - D4.3: "As an AFV crosses a wall/bocage hexside (not via a road/breach) ... DEFENDING ordnance within six hexes of the hex
 *   being entered, at the same level as (or lower than) that hex, and within that AFV's VCA (or "rear" VCA if the AFV is
 *   using Reverse movement), may (if otherwise allowed) use the Vehicle Target Type or a LATW TH Table to attempt an
 *   Underbelly Hit." A hedge is no wall (B9.1): crossing one opens no Underbelly. The attempt is a Defensive First Fire shot
 *   (`OrdnanceShot.underbelly`) made while the crossing is open (`asl/hexsideTerrain.ts`: after the MP for the hexside, before
 *   the entry), so before any OVR of the hex entered. MG and mortars are no such ordnance.
 * - "if the firer is in the hex being entered, TH Case E does not apply" (Q&A [K33] to C5.5, D4.3 & F8.51: Case E is NA to an
 *   Underbelly Hit attempt): the shot is at the AFV's own hex, which the firer is not in, so Case E never arises.
 * - "The firer's LOS is traced to a specific vertex (C.5C) of the hexside being crossed (ATTACKER's choice ...), though once
 *   he chooses the vertex he may not change it vs another shot": the shot is declared, then the ATTACKER (the moving side)
 *   chooses (`ubVertex` decision, `ub.vertex`), and the vertex stays for every later shot at that crossing. Asking only once
 *   a shot is declared keeps a hidden firer hidden. "If the firer has no LOS to that vertex ... his shot is assumed to have
 *   missed (A6.11 applies)": a shot without LOS, still a shot for ROF and breakdown.
 * - "any such hit that would normally be a turret hit is instead an Underbelly Hit and uses the Aerial AF (C7.12). A hull hit
 *   is treated in the normal manner": the hit's location from the To Hit dice (C3.9, no Hull Down: the AFV is on the wall),
 *   a turret hit then struck at the Aerial AF beneath the AFV's worst AF, its effects those of a turret hit (Q&A [K33-ML] to
 *   C3.9 & D4.3: a TK DR equal to the TK# Shocks).
 * - "If the firer has Bore Sighted the Location being exited, that DRM applies": the shot is at the AFV in that Location.
 * - D4.31: a Deliberate Immobilization attempt may be one (Case G +5; a hull hit Immobilizes); a vehicle immobilized or
 *   destroyed by a hit is left in the hex it was entering (`asl/hexsideTerrain.ts`).
 * - D4.32: "Case Q/R TH DRM are based on the hex being entered. A wall/bocage being crossed does not add its TEM": the entered
 *   hex's TEM, the LOS Hindrance up to the vertex, no wall TEM or HD (B9.42: no wall/hedge TEM from any of the three
 *   hexsides at the target vertex).
 * - D4.33: only once the crossing's Bog DR (if any) is passed: a vehicle that bogs never crosses.
 * - The gully/stream exit (`asl/depressions.ts`): the crossing out of the Depression hex up its bank, the same window.
 * - D4.34 (Breach): no Breach exists in the engine.
 * - Q&A [VFTT 2 Feb 1998] to D4.3: a normal shot and an Underbelly shot by the same weapon at the same crossing, in either
 *   order. The shots a weapon has there are those of any Defensive First Fire at an expenditure: one per MP of it (A8.3).
 * TH range and Covered Arc stay the AFV's hex's (C.5C: a shot traced to a vertex keeps its target Location's range and CA).
 */

export const UB_VERTEX_DECISION = 'ubVertex';
export const UB_VERTEX_EVENT = 'asl.ub.vertex';
export const UB_HIT_EVENT = 'asl.ub.hit';
const PENDING_EXT = 'asl.ub.pending';
export type UbVertexAction = Action & { type: 'ub.vertex'; corner: number };
export interface UbHitEvent {
  weapon: string;
  target: string;
  af: number;
}

/** The crossing open to an Underbelly Hit now: an AFV crossing a wall or bocage hexside or leaving a gully/stream (D4.3), its Bog DR passed (D4.33). */
export function underbellyCrossing(env: QueryEnv): CrossingRecord | null {
  const ms = moveState(env);
  const rec = ms?.vehicle ? crossingNow(env, ms.units[0]!) : null;
  return rec && rec.afv && (rec.kind === 'wall' || rec.kind === 'bocage' || rec.kind === 'depression') ? rec : null;
}

/** Why `sc` may not be an Underbelly Hit attempt (D4.3), or null. */
export function underbellyIllegal(env: QueryEnv, sc: ShotCtx): string | null {
  const rec = underbellyCrossing(env);
  if (!rec) return 'An Underbelly Hit is attempted only at an AFV crossing a wall or bocage hexside or leaving a gully/stream (ASLRB D4.3)';
  if (sc.mode !== 'first' && sc.mode !== 'subsequentFirst') return 'An Underbelly Hit is a Defensive First Fire shot (ASLRB D4.3)';
  if (sc.shot.targetType !== 'VTT' || sc.targetVehicle !== rec.vehicle || hexOfLoc(sc.target) !== rec.from) return 'An Underbelly Hit is aimed at the crossing AFV on the Vehicle Target Type (ASLRB D4.3)';
  if (sc.def.type === 'MG' || sc.def.type === 'MTR') return 'Only ordnance on the Vehicle Target Type or a LATW To Hit Table attempts an Underbelly Hit (ASLRB D4.3)';
  const map = statics(env).map;
  if (map.distance(sc.hex, rec.to) > 6) return 'An Underbelly Hit needs the firer within six hexes of the hex being entered (ASLRB D4.3)';
  if (heightOf(env, sc.loc ?? sc.hex) > heightOf(env, rec.to)) return 'An Underbelly Hit needs the firer at the level of the hex being entered or lower (ASLRB D4.3)';
  const v = pieceOf(env, rec.vehicle);
  const ms = moveState(env);
  const spine = (moverVca(env, v) + (reversing(ms) ? 3 : 0)) % 6;
  if (!inCoveredArc(map.hex(rec.from)!.cube, spine, map.hex(sc.hex)!.cube)) return reversing(ms) ? 'An Underbelly Hit at an AFV in Reverse needs the firer within its rear VCA (ASLRB D4.3)' : "An Underbelly Hit needs the firer within the AFV's VCA (ASLRB D4.3)";
  return null;
}

/** The LOS of an Underbelly Hit attempt: to the vertex the ATTACKER chose, or before he chooses, to the better one (D4.3, C.5C). */
function underbellyLos(env: QueryEnv, from: string, rec: CrossingRecord): LosTrace {
  const corners = rec.corner !== undefined ? [rec.corner] : crossingCorners(env, rec);
  const traces = corners.map((k) => env.query('los.trace', { from, to: rec.to, toAt: { vertex: k } }, { clear: true, hindrance: 0, parts: [] }));
  return traces.find((t) => t.clear) ?? traces[0]!;
}

/**
 * The Underbelly Hit attempts the DEFENDER could make now at the crossing (D4.3): a Gun whose normal shot is blocked (the
 * hex entered in the way) may still see the vertex. Used to ask him at all (`move.firstFireAvailable`).
 */
export function underbellyShots(env: QueryEnv, side: string, hiddenToo = true): OrdnanceShot[] {
  const rec = underbellyCrossing(env);
  const ms = moveState(env);
  if (!rec || !ms) return [];
  return simpleShots(env, side, [rec.from], 'first', ms.units)
    .filter((shot) => shot.targetType === 'VTT')
    .map((shot) => ({ ...shot, underbelly: true as const }))
    .filter((shot) => {
      const mode = gunFirstFireMode(env, shot);
      if (mode === 'subsequentFirst' && !shot.intensive) return false;
      if (env.query('ordnance.illegal', { shot, mode, side, moving: ms.units }, null)) return false;
      if (weaponShotIds(env, shot.weapon).some((id) => shotRefusal(env, ms, id))) return false;
      const g = pieceOf(env, shot.weapon);
      if (!hiddenToo && (isHidden(g) || (g.loc.kind === 'held' && isHidden(pieceOf(env, g.loc.by))))) return false;
      const from = locOf(env.state, g);
      return !!from && underbellyLos(env, from, rec).clear;
    });
}

/** The vertex the ATTACKER picks when time runs out: one the firer has no LOS to, else the first (D4.3). */
function defaultCorner(env: QueryEnv, rec: CrossingRecord, shot: OrdnanceShot | undefined): number {
  const corners = crossingCorners(env, rec);
  if (!shot) return corners[0];
  const g = env.state.pieces[shot.weapon];
  const from = g ? locOf(env.state, g) : undefined;
  if (!from) return corners[0];
  return corners.find((k) => !env.query('los.trace', { from, to: rec.to, toAt: { vertex: k } }, { clear: true, hindrance: 0, parts: [] }).clear) ?? corners[0];
}

export const aslUnderbellyModule: RuleModule = {
  id: 'asl.underbelly',
  ref: 'ASLRB D4.3-D4.34',
  summary: 'Underbelly Hits at an AFV crossing a wall or bocage hexside: the ATTACKER chooses the vertex, a turret hit strikes the Aerial AF, Case Q/R by the hex entered.',
  requires: ['asl.hexsideTerrain', 'asl.hullDown'],
  install(r) {
    r.event<{ action: Action | null; decisionId?: string }>({
      type: 'asl.ub.pending',
      apply(d, p) {
        if (p.action) d.ext[PENDING_EXT] = { action: p.action, decisionId: p.decisionId! };
        else delete d.ext[PENDING_EXT];
      },
    });
    r.event<{ vehicle: string; corner: number; to: string }>({
      type: UB_VERTEX_EVENT,
      apply(d, p) {
        const rec = d.ext[CROSSING_EXT] as CrossingRecord | undefined;
        if (rec && rec.vehicle === p.vehicle) d.ext[CROSSING_EXT] = { ...rec, corner: p.corner };
      },
    });
    r.event<UbHitEvent>({ type: UB_HIT_EVENT, apply() {} });

    r.contribute({
      id: 'asl.ub.offered',
      query: 'move.firstFireAvailable',
      ref: 'ASLRB D4.3',
      apply: (v, { side }, env) => v || (!!underbellyCrossing(env) && underbellyShots(env, side, env.query('move.firstFireCountsHidden', {}, true)).length > 0),
    });
    r.contribute({ id: 'asl.ub.legal', query: 'ordnance.underbelly', ref: 'ASLRB D4.3', apply: (_v, { sc }, env) => underbellyIllegal(env, sc) });
    r.contribute({
      id: 'asl.ub.los',
      query: 'ordnance.los',
      ref: 'ASLRB D4.3, C.5C',
      layer: 300,
      apply(v, { from, shot }, env) {
        if (!shot.underbelly) return v;
        const rec = underbellyCrossing(env);
        return rec ? underbellyLos(env, from, rec) : v;
      },
    });
    // D4.32: Case Q by the hex being entered; no wall TEM, no HD (`shotHullDown`).
    r.suppress<'ordnance.thDrm'>({ id: 'asl.ub.noCaseQ', query: 'ordnance.thDrm', target: 'sk2.th.tem', ref: 'ASLRB D4.32', label: 'Underbelly: Case Q by the hex entered', when: (sc) => !!sc.shot.underbelly });
    r.contribute({
      id: 'asl.ub.caseQ',
      query: 'ordnance.thDrm',
      ref: 'ASLRB D4.32',
      label: (sc, env) => `+${env.query('hex.tem', { hex: underbellyCrossing(env)!.to }, 0)} TEM of the hex entered (Underbelly, D4.32)`,
      when: (sc, env) => !!sc.shot.underbelly && !!underbellyCrossing(env) && env.query('hex.tem', { hex: underbellyCrossing(env)!.to }, 0) !== 0,
      apply: (v, _sc, env) => v + env.query('hex.tem', { hex: underbellyCrossing(env)!.to }, 0),
    });

    // The ATTACKER chooses the vertex once the first Underbelly shot is declared, before anything else is asked of the shot
    // (a Gun Duel, C2.2401, asked as it resumes through `OP.resume`); it holds for the later ones. No Hull Down choice
    // arises: an Underbelly target is never HD (`shotHullDown`).
    r.procedure<OrdnancePauseFn>(OP.pause, (next) => (ctx: Ctx, a, d) => {
      const shot = (a as OrdnanceAction).shot as OrdnanceShot | undefined;
      const rec = a.type === 'defFire.ordnance' && shot?.underbelly ? underbellyCrossing(ctx) : null;
      if (!rec || rec.corner !== undefined) return !!next?.(ctx, a, d);
      ctx.emit('asl.ub.pending', { action: a, decisionId: d.id });
      ctx.pushDecision({ kind: UB_VERTEX_DECISION, owner: ctx.state.attacker, deadlineClass: 'interrupt', data: { vehicle: rec.vehicle, hex: rec.to, from: rec.from, corners: crossingCorners(ctx, rec), firer: shot!.weapon } });
      return true;
    });
    r.action<UbVertexAction>({
      type: 'ub.vertex',
      decisionKinds: [UB_VERTEX_DECISION],
      legal: (_env, d: Decision) => ((d.data?.['corners'] as number[] | undefined) ?? []).map((corner) => ({ type: 'ub.vertex' as const, corner })),
      validate: (_env, a, d: Decision) => (((d.data?.['corners'] as number[] | undefined) ?? []).includes(a.corner) ? null : 'Choose a vertex of the hexside being crossed (ASLRB D4.3)'),
      resolve(ctx, a, d: Decision) {
        const pending = ctx.state.ext[PENDING_EXT] as { action: Action; decisionId: string } | undefined;
        ctx.popDecision();
        ctx.emit('asl.ub.pending', { action: null });
        ctx.emit(UB_VERTEX_EVENT, { vehicle: d.data?.['vehicle'] as string, corner: a.corner, to: d.data?.['hex'] as string });
        if (!pending) return;
        const original = ctx.state.decisions.find((x) => x.id === pending.decisionId) ?? ctx.state.decisions[ctx.state.decisions.length - 1]!;
        ctx.proc<OrdnanceResumeFn>(OP.resume)(ctx, pending.action, original);
      },
    });
    r.autoResolver({
      id: 'asl.ub.vertex.auto',
      decisionKind: UB_VERTEX_DECISION,
      resolve: (env, d, reason) => {
        if (reason !== 'timeout') return null;
        const rec = underbellyCrossing(env);
        const pending = env.state.ext[PENDING_EXT] as { action: OrdnanceAction } | undefined;
        return { type: 'ub.vertex', corner: rec ? defaultCorner(env, rec, pending?.action.shot) : ((d.data?.['corners'] as number[])[0] ?? 0) };
      },
    });

    // A turret hit is an Underbelly Hit at the Aerial AF (D4.3, C7.12); a hull hit is normal. No HD: the dice place it.
    r.procedure<ResolveHitFn>(OP.resolveHit, (next) => (ctx, sc, hit, targets, results) => {
      if (!sc.shot.underbelly || !hit.hit || !sc.targetVehicle || !ctx.state.pieces[sc.targetVehicle]) return next!(ctx, sc, hit, targets, results);
      const dice = hit.locDice ?? hit.dice;
      const location = hit.location ?? hitLocation(dice[0], dice[1]);
      if (location !== 'turret') return next!(ctx, sc, { ...hit, location }, targets, results);
      const af = aerialAfOf(ctx, sc.targetVehicle);
      if (af === null) return next!(ctx, sc, { ...hit, location }, targets, results);
      ctx.emit(UB_HIT_EVENT, { weapon: sc.weapon, target: sc.targetVehicle, af } satisfies UbHitEvent);
      return next!(ctx, sc, { ...hit, location, af }, targets, results);
    });
  },
};

/** The point an Underbelly shot's LOS ends at, for the map: the crossing's hex entered and the chosen vertex, if any. */
export function underbellyAim(env: QueryEnv): { hex: string; corners: [number, number]; corner?: number } | null {
  const rec = underbellyCrossing(env);
  return rec ? { hex: rec.to, corners: crossingCorners(env, rec), ...(rec.corner !== undefined ? { corner: rec.corner } : {}) } : null;
}

