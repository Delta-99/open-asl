import type { Ctx, GameEvent, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { statics } from '../common/pieces';
import { hasLos } from '../sk1/known';
import { moveState, type MoveState } from '../sk1/movement';
import { OP, shotContext, type OrdnanceFireFn, type ShotCtx } from '../sk2/ordnance';
import { continuousMpInLos } from '../sk3/vehicleFire';
import { facingOf } from '../sk3/facing';
import { T3, vehicle } from '../sk3/status';
import { otherSide } from '../common/pieces';
import { gunDuelResolving } from './gunDuel';

/*
 * C6.17, the MP a moving vehicle spends in one Location and the Defensive First Fire shots at it there:
 * - "An ordnance weapon may not Defensive First Fire at the same target in the same Location more times (including the use
 *   of Multiple-ROF/Intensive-Fire) than the number of MF/MP ... expended by that target ... in that Location (FRD, but a
 *   minimum of once per hex). Within this restriction, all MF/MP thusly expended by the target in that Location before the
 *   firer takes his first shot may ... be used to minimize the application of Case J1/J2 DRM to that first shot, or ... may
 *   be applied in increments to a series of shots at it." The C6.17 EX: five MP spent entering W6 in the Gun's LOS; the
 *   first shot takes Case J alone by using 3½ of them, so "it can fire only one more time (again using Case J) because the
 *   tank has expended only an additional 1½ MP"; or five shots at J2, J1, J1, J, J.
 * - Each shot is credited MP of the vehicle's Location: at least one (the once-per-MP limit), or what is left for a first
 *   shot (the once-per-hex minimum), and as many more as the lowest Case J DRM the Location's MP allow needs: J beyond three
 *   MP in the continuous LOS, J1 beyond one (C6.11, C6.12). The Case uses the MP in LOS before this Location plus those
 *   credited so far; a shot is refused once less than one MP is left uncredited. Firing earlier in the move (after each MP)
 *   is how a series of shots at the higher DRM is taken.
 * - "... or (if not engaging in a Gun Duel) may be applied in increments to a series of shots at it": a shot declared with
 *   `mpSplit` is credited one MP (or what is left, if less) whatever Case J that gives, so the rest stay for more shots (the
 *   EX's J2, J1, J1, J, J). Offered only where it changes the credit (the fewest MP for the best Case J are more than one),
 *   never in a Gun Duel ("must, if engaging in a Gun Duel" minimize; a duel declared on a split shot credits it as any other).
 * - The MP before the Location keep the C6.15 count (`sk3/vehicleFire.ts`: a vehicle that began its MPh in the firer's LOS
 *   takes Case J alone, nothing credited).
 * - "... expended by that target (in its current Target Facing, if an AFV) in that Location": each trail entry keeps the
 *   vehicle's VCA after it (`move.trailVca`; an MP spent turning counts in the VCA it leaves the vehicle in), and only the
 *   trailing MP whose hull Target Facing toward this firer is the vehicle's present one count (the hull's: a turret turn
 *   changes no Target Facing). The EX: a tank that spent 2 MP, turned (1 MP) and now shows its side to the Gun counts 1 MP,
 *   while a Gun it still faces with the same Target Facing counts all 3. In Bypass (D2.32: the Target Facings are those of
 *   the straddled hexside) an MP counts only if spent at the same CAFP with the same VCA.
 */

const CASE_J_EXT = 'asl.caseJ';
interface CaseJLedger {
  /** The moving stack's Location (`locKey`) the credits are for. */
  key: string;
  /** Weapon → MP of that Location credited to its shots. */
  used: Record<PieceId, number>;
  /** The firing side: the record is its own (a hidden Gun's id is never shown to the enemy, A12.1). */
  side?: SideId;
}
const DFF = new Set(['first', 'subsequentFirst', 'fpf']);
const locKey = (ms: MoveState) => `${ms.hex}|${ms.level ?? 0}|${ms.hexesEntered}`;
const ledgerOf = (env: QueryEnv): CaseJLedger | undefined => env.state.ext[CASE_J_EXT] as CaseJLedger | undefined;

/** The MP spent by the moving vehicle in the firer's continuous LOS before its present Location, and in it. */
function caseJPool(env: QueryEnv, sc: ShotCtx, vehicle: PieceId, mp: number): { prior: number; pool: number; ms: MoveState } | null {
  if (!DFF.has(sc.mode)) return null;
  const ms = moveState(env);
  if (!ms?.vehicle || ms.units[0] !== vehicle || !ms.hex) return null;
  const trail = ms.trail ?? [];
  const v = env.state.pieces[vehicle];
  const now = v ? facingKey(env, v, sc.hex, { vca: v.tags[T3.vca] as number | undefined, at: trail[trail.length - 1]?.at }) : null;
  let pool = 0;
  for (let i = trail.length - 1; i >= 0 && trail[i]!.hex === ms.hex; i--) {
    const t = trail[i]!;
    if (v && now !== null && t.vca !== undefined && facingKey(env, v, sc.hex, t) !== now) break;
    pool += t.mp;
  }
  if (pool <= 0 || (!sc.losBlind && !hasLos(env, sc.hex, ms.hex))) return null;
  return { prior: Math.max(0, mp - pool), pool, ms };
}

/**
 * The hull Target Facing of moving vehicle `v` toward a firer in `firerHex` with VCA `t.vca` (C6.17, D3.2): front, side or
 * rear; in Bypass (`t.at`, its CAFP) the CAFP and VCA themselves. Null when it cannot be told (no VCA, firer off the map).
 */
function facingKey(env: QueryEnv, v: Piece, firerHex: HexId, t: { vca?: number | undefined; at?: number | undefined }): string | null {
  if (t.vca === undefined) return null;
  if (t.at !== undefined) return `bypass:${t.at}:${t.vca}`;
  const map = statics(env).map;
  const at = v.loc.kind === 'hex' ? map.hex(v.loc.hex) : undefined;
  const from = map.hex(firerHex);
  const d = vehicle(env, v);
  if (!at || !from || !d) return null;
  return v.loc.kind === 'hex' && v.loc.hex === firerHex ? 'same' : facingOf(at.cube, t.vca, from.cube, d.af.hull);
}

/** What weapon `sc.weapon`'s shot is credited (C6.17), and the MP Case J1/J2 then count; null when C6.17 does not apply. */
export function caseJCredit(env: QueryEnv, sc: ShotCtx, vehicle: PieceId, mp: number): { credit: number; mp: number; used: number; pool: number } | null {
  const j = caseJPool(env, sc, vehicle, mp);
  if (!j) return null;
  const ledger = ledgerOf(env);
  const used = ledger && ledger.key === locKey(j.ms) ? (ledger.used[sc.weapon] ?? 0) : 0;
  const avail = j.pool - used;
  const base = j.prior + used;
  const best = base + avail;
  const needed = best > 3 ? 3.5 - base : best > 1 ? 1.5 - base : 0;
  const split = sc.shot.mpSplit === true && !gunDuelResolving(env);
  const credit = Math.min(avail, split ? 1 : Math.max(1, needed));
  return { credit, mp: base + credit, used, pool: j.pool };
}

/** Why `sc`'s shot may not be credited a single MP (C6.17 "applied in increments to a series of shots"), or null. */
export function mpSplitRefusal(env: QueryEnv, sc: ShotCtx): string | null {
  const v = sc.targetVehicle;
  if (!DFF.has(sc.mode) || !v || sc.shot.targetType !== 'VTT') return 'Only Defensive First Fire at a moving vehicle splits its MP (ASLRB C6.17)';
  if (gunDuelResolving(env)) return 'A Gun Duel shot must minimize its Case J (ASLRB C6.17, C2.2401)';
  const mp = continuousMpInLos(env, sc, env.state.pieces[v]!);
  const j = mp === null ? null : caseJCredit(env, { ...sc, shot: { ...sc.shot, mpSplit: undefined } }, v, mp);
  if (!j) return 'Only Defensive First Fire at a moving vehicle splits its MP (ASLRB C6.17)';
  if (j.credit <= 1) return 'Its MP here give no more shots than the best Case J does (ASLRB C6.17)';
  return null;
}

/** Why `sc`'s shot at the moving vehicle is refused by C6.17's MP left in its Location, or null. */
function caseJRefusal(env: QueryEnv, sc: ShotCtx): string | null {
  const v = sc.targetVehicle;
  if (!v || sc.shot.targetType !== 'VTT') return null;
  const ms = moveState(env);
  if (!ms?.vehicle || ms.units[0] !== v) return null;
  const mp = continuousMpInLos(env, sc, env.state.pieces[v]!);
  const j = mp === null ? null : caseJCredit(env, sc, v, mp);
  if (!j || j.used === 0 || j.pool - j.used >= 1) return null;
  return `${v} has spent only ${j.pool - j.used} MP here since the MP this weapon's earlier shots used (ASLRB C6.17)`;
}

export const caseJModule: RuleModule = {
  id: 'asl.caseJ',
  ref: 'ASLRB C6.17',
  summary: 'Defensive First Fire at a moving vehicle: each shot is credited MP of its Location for Cases J1/J2, one at least.',
  requires: ['sk1.fire'],
  install(r) {
    r.event<{ ext: CaseJLedger | null; side?: SideId }>({
      type: 'asl.caseJ.ledger',
      apply(d, p) {
        if (p.ext) d.ext[CASE_J_EXT] = p.ext;
        else delete d.ext[CASE_J_EXT];
      },
    });
    // Each MP keeps the VCA the vehicle has after it: the Target Facing it was spent in (C6.17). Read from the mover's VCA
    // tag whatever it is, so a 5/8" Dummy stack driving as a vehicle records alike (A12.1: it reads as the vehicle would).
    r.contribute({
      id: 'asl.caseJ.trailVca',
      query: 'move.trailVca',
      ref: 'ASLRB C6.17',
      apply: (v, { unit }, env) => {
        const p = env.state.pieces[unit];
        return v ?? (p ? ((p.tags[T3.vca] as number | undefined) ?? 0) : null);
      },
    });
    r.contribute({
      id: 'asl.caseJ.mp',
      query: 'ordnance.caseJMp',
      ref: 'ASLRB C6.17',
      apply: (v, { sc, vehicle, mp }, env) => caseJCredit(env, sc, vehicle, mp)?.mp ?? v,
    });
    r.contribute({
      id: 'asl.caseJ.split',
      query: 'ordnance.mpSplitIllegal',
      ref: 'ASLRB C6.17',
      apply: (_v, { shot, mode, side, moving }, env) => mpSplitRefusal(env, shotContext(env, shot, mode, side, moving ? { moving } : {})),
    });
    r.contribute({
      id: 'asl.caseJ.limit',
      query: 'ordnance.illegal',
      ref: 'ASLRB C6.17',
      apply(v, { shot, mode, side, moving }, env) {
        if (v || !DFF.has(mode)) return v;
        return caseJRefusal(env, shotContext(env, shot, mode, side, moving ? { moving } : {}));
      },
    });
    // The shot made: its credit is recorded against the weapon for the vehicle's present Location.
    r.procedure<OrdnanceFireFn>(OP.fire, (next) => (ctx, shot, mode, opts) => {
      const credit = DFF.has(mode) ? creditBefore(ctx, shot, mode, opts) : null;
      const out = next!(ctx, shot, mode, opts);
      if (credit) {
        const ms = moveState(ctx);
        if (ms) {
          const key = locKey(ms);
          const prev = ledgerOf(ctx);
          const used = prev && prev.key === key ? prev.used : {};
          const side = ctx.state.pieces[shot.weapon]?.side;
          ctx.emit('asl.caseJ.ledger', { ext: { key, used: { ...used, [shot.weapon]: credit.used + credit.credit }, ...(side ? { side } : {}) } });
        }
      }
      return out;
    });
    r.redact({
      id: 'asl.caseJ.redact',
      ext: CASE_J_EXT,
      redactExt: (slice, viewer) => ((slice as CaseJLedger).side === viewer ? slice : undefined),
      events: ['asl.caseJ.ledger'],
      redactEvent: (ev: GameEvent, viewer) => {
        const p = ev.payload as { ext: CaseJLedger | null; side?: SideId };
        return (p.ext?.side ?? p.side) === viewer ? ev : null;
      },
      quietWhenUnchanged: () => true,
    });
    // Off when the phase ends: the next move starts afresh.
    r.on<{ phase: string }>({
      id: 'asl.caseJ.clear',
      event: 'turn.phaseEnded',
      handler(ctx) {
        const l = ledgerOf(ctx);
        if (l) ctx.emit('asl.caseJ.ledger', { ext: null, ...(l.side ? { side: l.side } : {}) });
      },
    });
  },
};

function creditBefore(ctx: Ctx, shot: Parameters<OrdnanceFireFn>[1], mode: Parameters<OrdnanceFireFn>[2], opts: Parameters<OrdnanceFireFn>[3]) {
  const side = otherSide(ctx.state, ctx.state.attacker);
  if (!side || shot.targetType !== 'VTT') return null;
  const sc = shotContext(ctx, shot, mode, side, opts ?? {});
  const v = sc.targetVehicle;
  const mp = v ? continuousMpInLos(ctx, sc, ctx.state.pieces[v]!) : null;
  return v && mp !== null ? caseJCredit(ctx, sc, v, mp) : null;
}
