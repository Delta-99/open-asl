import type { Ctx, GameEvent, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, statics } from '../common/pieces';
import { hexOfLoc } from '../common/location';
import type { FireAttackCtx } from '../sk1/fire';
import { hasLos } from '../sk1/known';
import { pieceOf } from '../sk1/status';
import type { ShotCtx } from '../sk2/ordnance';
import { acquisitionOf } from '../sk2/status';
import { boundingDrm, firerNonStopped } from '../sk3/vehicleFire';
import { inMotion, vehicle } from '../sk3/status';
import { vehicleMgOf } from '../sk3/vehicleMg';
import { isSaPiece } from './secondaryArmament';

/*
 * Gyrostabilizers (ASLRB D11.1-D11.13, C5.3, C5.35, C6.55; footnote 12), full ASL only, by SSR.
 * - D11.1 "Any AFV possibly equipped with a Gyrostabilizer (hereafter referred to as a Stabilized Gun) is indicated by the
 *   letter 'G' on the wreck side of its counter. Gyrostabilizers are considered in use only if specified by SSR or DYO
 *   purchases": the `gyrostabilizers` SSR names a side and (optionally) the counters; only a counter with the "G"
 *   (`VehicleDef.gyro`) is ever Stabilized. Q&A [K33] to D11.1: secret only if the SSR says so (`secret`), revealed when
 *   first used. The record is per vehicle (`asl.gyro`), the enemy's view of a secret one is empty until it is revealed.
 *   The optional availability dr (H1.42) is not built.
 * - U.S. Vehicle Note 7 (M3 Medium): "The MA and the SA both have Gyrostabilizer benefits or neither does": the SA of a
 *   Stabilized vehicle is Stabilized too.
 * - D11.11 "A stopped Stabilized Gun using Bounding First Fire uses the Case C To Hit DRM (C5.3) but as a 'Case B + 1' DRM"
 *   (C5 chart: "Case B plus [Stabilized Gun: +1] [T/ST: +2] [NT: +3]"): Case C is +3 whatever its Gun type, so the Case C
 *   DRM drops by 1 (T/ST) or 2 (NT). This is Case C itself, so it holds wherever Case C does: AFPh Bounding Fire too
 *   (the C5.3 EX). "A Stabilized Gun can also use Bounding First Fire while not stopped; to do so it must add a +1 DRM to the
 *   applicable Case C, C1, or C2 DRM of Case C4" (C5.35: "plus an additional +1 DRM" instead of doubling the lower dr).
 * - C2.2401 Q&A: a Gun Duel's DRM counts neither the Gyrostabilizer's +1 nor the C4 doubling: there a Stabilized Gun counts
 *   as one without (`ShotCtx.asUnstabilized`); its actual To Hit DR uses the Gyrostabilizer.
 * - D11.12, C6.55 "Only a Stabilized Gun may claim/retain its Acquisition DRM for Motion/Bounding-First Fire TH attempts,
 *   and only if it retains its LOS to that target (as per 6.15) during its move. If having Area Acquisition, it must
 *   transfer to a 1/2" Acquired counter before it can use that DRM for Motion/Bounding-First Fire": its shots on the move
 *   acquire, a move keeps its acquisition while the new hex sees the acquired hex, and a ⅝" acquisition gives no DRM to
 *   such a shot. D3 chart note 1 "Acquisition lost unless Stabilized Gun" is the same.
 * - D11.13 "The CMG of a Stabilized Gun is not halved for Bounding (First)/Motion Fire if it is firing at a target currently
 *   acquired by that Gun" (D3.31 EXC).
 * - Footnote 12: "players who feel Gyrostabilizers pose too strong an advantage may wish to consider lowering by one the
 *   Multiple ROF of all guns so equipped": the SSR's `rofMinusOne`, off unless given.
 */

export const GYRO_MODULE = 'gyrostabilizers';
export interface GyroParams {
  side: SideId;
  /** The counters whose Gyrostabilizers are in use; every "G" counter of the side when absent. */
  defs?: string[];
  /** Which AFV are Stabilized is hidden from the enemy until first used (Q&A to D11.1). */
  secret?: boolean;
  /** Footnote 12: the Multiple ROF of each Stabilized Gun is one less. */
  rofMinusOne?: boolean;
  /** The card's name for the rule, e.g. 'SSR 4'. */
  rule?: string;
}

export const GYRO_EXT = 'asl.gyro';
export const GYRO_FITTED_EVENT = 'asl.gyro.fitted';
export const GYRO_REVEALED_EVENT = 'asl.gyro.revealed';
/** Stabilized vehicle → its side, whether that is secret, and whether it has been revealed. */
export type GyroRecord = Record<PieceId, { side: SideId; secret?: true; revealed?: true }>;

const paramsOf = (env: QueryEnv): GyroParams[] =>
  statics(env)
    .scenario.ssr.filter((s) => s.module === GYRO_MODULE && s.params)
    .map((s) => s.params as unknown as GyroParams);
const recordOf = (env: QueryEnv): GyroRecord => (env.state.ext[GYRO_EXT] as GyroRecord | undefined) ?? {};

/** Whether vehicle `id` is Stabilized (as the viewer of `env` knows it). */
export const isStabilized = (env: QueryEnv, id: PieceId | undefined): boolean => !!id && !!recordOf(env)[id];

/** The vehicle whose Stabilized Gun fires `sc`'s shot (its MA, or its SA: U.S. Note 7), unless counted as one without. */
function stabilizedFirer(env: QueryEnv, sc: ShotCtx): PieceId | null {
  const v = sc.firerVehicle;
  if (!v || sc.asUnstabilized || sc.def.maMg || !env.query('vehicle.stabilized', { vehicle: v }, false)) return null;
  const w = env.state.pieces[sc.weapon];
  return sc.weapon === v || (!!w && isSaPiece(env, w)) ? v : null;
}

/** The C4 Motion/Non-Stopped firer (C5.35): a vehicle in Motion, or moving and not stopped. */
const nonStopped = (sc: ShotCtx, env: QueryEnv): boolean => firerNonStopped(sc, env);
/** The Case C base (T/ST +4, NT +5) inside a Case C/C1/C2 DRM: C1 and C2 add +1/+2 to it. */
function caseCBase(sc: ShotCtx, env: QueryEnv): number {
  const nt = sc.def.sa ? sc.def.mount === 'NT' : vehicle(env, pieceOf(env, sc.firerVehicle!))!.turret === 'NT';
  return nt ? 5 : 4;
}

/** The vehicle a vehicle MG part belongs to when it is the CMG of a Stabilized Gun firing at a target that Gun has acquired (D11.13). */
function stabilizedCmgVsAcquired(env: QueryEnv, attack: FireAttackCtx, piece: PieceId): PieceId | null {
  const m = vehicleMgOf(env, piece);
  if (!m || m.kind !== 'cmg' || !env.query('vehicle.stabilized', { vehicle: m.vehicle }, false)) return null;
  const a = acquisitionOf(pieceOf(env, m.vehicle));
  if (!a || a.hex !== hexOfLoc(attack.target)) return null;
  return a.type === 'ATT' || attack.targets.some((t) => a.units.includes(t)) ? m.vehicle : null;
}

/** Whether a vehicle MG attack part is Bounding (First) or Motion Fire (D3.31, Motion Fire). */
function boundingOrMotion(env: QueryEnv, attack: FireAttackCtx, vehicleId: PieceId): boolean {
  return attack.mode === 'bounding' || inMotion(pieceOf(env, vehicleId));
}

function reveal(ctx: Ctx, id: PieceId, why: 'fire' | 'acquisition') {
  const rec = recordOf(ctx)[id];
  if (!rec || !rec.secret || rec.revealed) return;
  ctx.emit(GYRO_REVEALED_EVENT, { vehicle: id, side: rec.side, why });
}

const GYRO_IDS = new Set(['asl.gyro.caseC', 'asl.gyro.motion']);

export const aslGyroModule: RuleModule = {
  id: 'asl.gyro',
  ref: 'ASLRB D11.1-D11.13',
  summary: 'Gyrostabilizers by SSR: Case C as Case B +1, Motion Fire +1 instead of the lower dr doubled, Acquisition kept on the move, the CMG not halved at an acquired target.',
  requires: ['sk2.ordnance', 'sk3.vehicleFire', 'sk3.vehicleMg', 'asl.secondaryArmament'],
  install(r) {
    r.event<{ vehicle: PieceId; side: SideId; secret?: true }>({
      type: GYRO_FITTED_EVENT,
      apply(d, p) {
        d.ext[GYRO_EXT] = { ...((d.ext[GYRO_EXT] as GyroRecord | undefined) ?? {}), [p.vehicle]: { side: p.side, ...(p.secret ? { secret: true as const } : {}) } };
      },
    });
    r.event<{ vehicle: PieceId; side: SideId; why: string }>({
      type: GYRO_REVEALED_EVENT,
      apply(d, p) {
        const rec = (d.ext[GYRO_EXT] as GyroRecord | undefined) ?? {};
        if (rec[p.vehicle]) d.ext[GYRO_EXT] = { ...rec, [p.vehicle]: { ...rec[p.vehicle]!, revealed: true } };
      },
    });
    // Every "G" counter the SSR names, as it comes into the game (set up or entering later).
    r.on<{ piece: Piece }>({
      id: 'asl.gyro.fit',
      event: 'piece.created',
      handler(ctx, ev) {
        const p = ev.payload.piece;
        const d = vehicle(ctx, p);
        if (!d?.gyro || recordOf(ctx)[p.id]) return;
        const rule = paramsOf(ctx).find((q) => q.side === p.side && (!q.defs || q.defs.includes(p.defId)));
        if (rule) ctx.emit(GYRO_FITTED_EVENT, { vehicle: p.id, side: p.side, ...(rule.secret ? { secret: true } : {}) });
      },
    });
    // A secret Gyrostabilizer is the owner's until revealed (Q&A to D11.1).
    const visible = (rec: GyroRecord[string], viewer: SideId | null) => !rec.secret || rec.revealed || rec.side === viewer;
    r.redact({
      id: 'asl.gyro.redact',
      ext: GYRO_EXT,
      redactExt(slice, viewer) {
        const out = Object.fromEntries(Object.entries(slice as GyroRecord).filter(([, rec]) => visible(rec, viewer)));
        return Object.keys(out).length ? out : undefined;
      },
      events: [GYRO_FITTED_EVENT],
      redactEvent: (ev: GameEvent, viewer) => {
        const p = ev.payload as { side: SideId; secret?: true };
        return !p.secret || p.side === viewer ? ev : null;
      },
      quietWhenUnchanged: () => true,
    });
    r.contribute({ id: 'asl.gyro.stabilized', query: 'vehicle.stabilized', ref: 'ASLRB D11.1', apply: (v, { vehicle: id }, env) => v || isStabilized(env, id) });

    // ---------------------------------------------------------------- D11.11, C5.3, C5.35: Case C and C4
    r.contribute({
      id: 'asl.gyro.caseC',
      query: 'ordnance.thDrm',
      ref: 'ASLRB D11.11, C5.3',
      label: (sc, env) => `${3 - caseCBase(sc, env)} Stabilized Gun: Case C is Case B +1`,
      when: (sc, env) => !!stabilizedFirer(env, sc) && boundingDrm(sc, env) > 0,
      apply: (v, sc, env) => v + 3 - caseCBase(sc, env),
    });
    r.contribute({
      id: 'asl.gyro.motion',
      query: 'ordnance.thDrm',
      ref: 'ASLRB D11.11, C5.35',
      label: '+1 Stabilized Gun firing while not stopped (instead of the lower dr doubled)',
      when: (sc, env) => !!stabilizedFirer(env, sc) && nonStopped(sc, env),
      apply: (v) => v + 1,
    });
    r.suppress<'ordnance.thExtra'>({ id: 'asl.gyro.noLowerDie', query: 'ordnance.thExtra', target: 'sk3.th.extra.lower-die', when: ({ sc }, env) => !!stabilizedFirer(env, sc) });

    // ---------------------------------------------------------------- D11.12, C6.55: Acquisition on the move
    r.suppress<'ordnance.acquires'>({ id: 'asl.gyro.acquires', query: 'ordnance.acquires', target: 'sk3.ordnance.acquires.vehicle', when: (sc, env) => !!stabilizedFirer(env, sc) });
    // A ⅝" (Area) acquisition must first become a ½" one: no DRM for a Motion/Bounding First Fire shot.
    r.suppress<'ordnance.thDrm'>({
      id: 'asl.gyro.noAreaAcq',
      query: 'ordnance.thDrm',
      target: 'sk2.th.acquired',
      when: (sc, env) => !!sc.firerVehicle && (sc.mode === 'bounding' || nonStopped(sc, env)) && acquisitionOf(pieceOf(env, sc.weapon))?.type === 'ATT',
    });
    r.contribute({
      id: 'asl.gyro.keepAcq',
      query: 'ordnance.keepsAcqOnMove',
      ref: 'ASLRB D11.12, C6.55',
      apply(v, { gun, to }, env) {
        if (v) return v;
        const g = env.state.pieces[gun];
        const holder = g && g.loc.kind === 'held' ? g.loc.by : gun;
        if (!env.query('vehicle.stabilized', { vehicle: holder }, false) || (g && g.id !== holder && !isSaPiece(env, g))) return false;
        const a = g && acquisitionOf(g);
        return !!a && !!to && hasLos(env, to, a.hex);
      },
    });
    r.on<{ id: PieceId }>({
      id: 'asl.gyro.revealAcq',
      event: 'piece.moved',
      handler(ctx, ev) {
        const p = ctx.state.pieces[ev.payload.id];
        if (p && isStabilized(ctx, p.id) && [p, ...Object.values(ctx.state.pieces).filter((w) => w.loc.kind === 'held' && w.loc.by === p.id).sort(byId)].some((g) => acquisitionOf(g))) reveal(ctx, p.id, 'acquisition');
      },
    });

    // ---------------------------------------------------------------- D11.13: the CMG at an acquired target
    for (const target of ['sk3.fp.bounding-mg', 'sk3.fp.motion-mg'])
      r.suppress<'fire.partFp'>({
        id: `asl.gyro.cmg.${target.split('.').pop()}`,
        query: 'fire.partFp',
        target,
        when: ({ attack, part }, env) => {
          const v = stabilizedCmgVsAcquired(env, attack, part.piece);
          return !!v && boundingOrMotion(env, attack, v);
        },
      });

    // ---------------------------------------------------------------- footnote 12 (optional)
    r.contribute({
      id: 'asl.gyro.rof',
      query: 'ordnance.rof',
      ref: 'ASLRB D11.1 footnote 12',
      label: '-1 Multiple ROF: Stabilized Gun (SSR)',
      when: (sc, env) => {
        const v = stabilizedFirer(env, { ...sc, asUnstabilized: undefined } as ShotCtx);
        return !!v && paramsOf(env).some((q) => q.rofMinusOne && q.side === pieceOf(env, v).side);
      },
      apply: (v) => Math.max(0, v - 1),
    });

    // ---------------------------------------------------------------- reveal on first use
    r.on<{ weapon: PieceId; firer: PieceId; explain?: { id: string }[] }>({
      id: 'asl.gyro.revealShot',
      event: 'sk2.ordnance.shot',
      handler(ctx, ev) {
        if (ev.payload.explain?.some((e) => GYRO_IDS.has(e.id))) reveal(ctx, ev.payload.firer, 'fire');
      },
    });
    r.on<{ attack: { parts: PieceId[]; target: string; mode: string; targets?: PieceId[] } }>({
      id: 'asl.gyro.revealCmg',
      event: 'sk1.fire.attack',
      handler(ctx, ev) {
        const a = ev.payload.attack;
        for (const id of a.parts) {
          const m = vehicleMgOf(ctx, id);
          if (!m || m.kind !== 'cmg' || !isStabilized(ctx, m.vehicle)) continue;
          const acq = acquisitionOf(pieceOf(ctx, m.vehicle));
          if (acq && acq.hex === hexOfLoc(a.target as never) && (a.mode === 'bounding' || inMotion(pieceOf(ctx, m.vehicle)))) reveal(ctx, m.vehicle, 'fire');
        }
      },
    });
  },
};

/** The Gyrostabilizer records of `side` a view holds (the stack card's "G"). */
export const stabilizedOf = (env: QueryEnv): PieceId[] => Object.keys(recordOf(env)).sort();
