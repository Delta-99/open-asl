import type { Ctx, Piece, PieceId, QueryEnv, RuleBuilder, SideId } from '@asl/engine';
import { defOf } from '../common/pieces';
import type { LocId } from '../common/location';
import { FP, type FireDeclaration, type FireMode, type ResolveFireFn } from '../sk1/fire';
import { knownEnemyAt } from '../sk1/known';
import { OP, type OrdnanceFireFn, type OrdnanceShot } from '../sk2/ordnance';
import { coveredArc } from '../sk2/status';
import { vehicle } from '../sk3/status';
import { bowWeapons, turretWeapons } from '../sk3/vehicleMg';

/*
 * D3.51 Maintaining CA, its last limit (full ASL; the Starter Kit has no such sentence): "If, after firing, another
 * turret-mounted weapon (or the MA which has retained a Multiple ROF) wishes to fire at another target outside the current
 * TCA, the Case A TH DRM would be applicable based only on the move from the current TCA to the new TCA (C5.12) but only if
 * the preceding shot(s) were taken at a Known enemy unit; otherwise no further change in TCA is allowed during that phase.
 * These same principles also apply to bow-mounted weapons if changing the VCA to fire ... [EXC: Bounding First Fire does not
 * pay CA change DRM (C5.13) nor does it prevent further changes in TCA/VCA]."
 * - A turret weapon (a turreted MA or turret SA, the CMG, a turret RMG, the MA's IFE) or a bow weapon (an NT MA, a bow SA,
 *   the BMG) fired other than as Bounding First Fire at a Location holding no enemy unit Known to its side marks the vehicle
 *   (`asl.caFixed`, by turret or hull, for that phase): no later shot or attack that phase may turn that arc.
 * - A Known target is judged as the shot is made (a unit it then eliminates was Known).
 * The Case A of later turns and the paying of an earlier turn's Case A are `sk3/vehicleMg.ts`'s (the turn record).
 */

export const CA_FIXED_EXT = 'asl.caFixed';
export const CA_FIXED_EVENT = 'asl.caFixed';
/** Vehicle → the phase (`turn|attacker|phase`) after whose shot at no Known enemy unit its turret and/or hull may not turn. */
export type CaFixedRecord = Record<PieceId, { key: string; turret?: true; bow?: true }>;

const phaseKey = (env: QueryEnv): string => `${env.state.turn}|${env.state.attacker}|${env.state.phase}`;
const recordOf = (env: QueryEnv, v: PieceId) => {
  const r = (env.state.ext[CA_FIXED_EXT] as CaFixedRecord | undefined)?.[v];
  return r && r.key === phaseKey(env) ? r : null;
};

/** Which arc an ordnance weapon turns: the turret (a turreted MA, a turret SA) or the hull (an NT MA, a bow SA), with its vehicle. */
function ordnanceArc(env: QueryEnv, weapon: PieceId): { v: Piece; arc: 'turret' | 'bow' } | null {
  const w = env.state.pieces[weapon];
  if (!w) return null;
  const d = defOf(env, w) as { kind?: string; vehicleSa?: { mount: 'T' | 'B' } };
  if (d.kind === 'vehicle') {
    const vd = vehicle(env, w);
    return vd?.ma ? { v: w, arc: vd.turret === 'NT' ? 'bow' : 'turret' } : null;
  }
  if (d.vehicleSa && w.loc.kind === 'held') {
    const v = env.state.pieces[w.loc.by];
    return v ? { v, arc: d.vehicleSa.mount === 'B' || vehicle(env, v)?.turret === 'NT' ? 'bow' : 'turret' } : null;
  }
  return null;
}

const REFUSAL = (arc: 'turret' | 'bow') =>
  `An earlier shot this phase was not at a Known enemy unit: no further ${arc === 'turret' ? 'TCA' : 'VCA'} change is allowed this phase (ASLRB D3.51)`;

/** Why a non-Bounding First Fire shot by `shot.weapon` may not turn its arc (D3.51), or null. */
export function ordnanceTurnBar(env: QueryEnv, shot: OrdnanceShot, mode: FireMode): string | null {
  if (mode === 'bounding' || shot.ca === undefined) return null;
  const a = ordnanceArc(env, shot.weapon);
  const w = env.state.pieces[shot.weapon];
  if (!a || !w || shot.ca === coveredArc(w)) return null;
  return recordOf(env, a.v.id)?.[a.arc] ? REFUSAL(a.arc) : null;
}

/** Why a non-Bounding First Fire vehicle MG/IFE attack may not turn the turret (`tca`) or hull (`vca`) (D3.51), or null. */
export function mgTurnBar(env: QueryEnv, decl: FireDeclaration, mode: FireMode): string | null {
  if (mode === 'bounding') return null;
  const tw = decl.tca !== undefined ? turretWeapons(env, decl.sw) : null;
  if (tw && recordOf(env, tw.v.id)?.turret) return REFUSAL('turret');
  const bw = decl.vca !== undefined ? bowWeapons(env, decl.sw) : null;
  if (bw && recordOf(env, bw.v.id)?.bow) return REFUSAL('bow');
  return null;
}

function mark(ctx: Ctx, v: PieceId, arc: 'turret' | 'bow') {
  const cur = recordOf(ctx, v);
  if (cur?.[arc]) return;
  ctx.emit(CA_FIXED_EVENT, { vehicle: v, record: { key: phaseKey(ctx), ...(cur ?? {}), [arc]: true } });
}
const unknownTarget = (env: QueryEnv, target: LocId, side: SideId | undefined) => !!side && knownEnemyAt(env, target, side).length === 0;

/**
 * Installs D3.51's limit (part of the Gun Duel module, whose turret turns it shares): after a vehicle weapon fires at no
 * Known enemy unit, its turret (or hull, for bow weapons) may not turn again that phase.
 */
export function installMaintainCa(r: RuleBuilder): void {
  {
    r.event<{ vehicle: PieceId; record: CaFixedRecord[string] | null }>({
      type: CA_FIXED_EVENT,
      apply(d, p) {
        const cur = { ...((d.ext[CA_FIXED_EXT] as CaFixedRecord | undefined) ?? {}) };
        if (p.record) cur[p.vehicle] = p.record;
        else delete cur[p.vehicle];
        if (Object.keys(cur).length) d.ext[CA_FIXED_EXT] = cur;
        else delete d.ext[CA_FIXED_EXT];
      },
    });
    r.contribute({ id: 'asl.maintainCa.ordnance', query: 'ordnance.illegal', ref: 'ASLRB D3.51', apply: (v, { shot, mode }, env) => v ?? ordnanceTurnBar(env, shot, mode) });
    r.contribute({ id: 'asl.maintainCa.mg', query: 'fire.illegal', ref: 'ASLRB D3.51', apply: (v, { decl, mode }, env) => v ?? mgTurnBar(env, decl, mode) });
    r.procedure<OrdnanceFireFn>(OP.fire, (next) => (ctx, shot, mode, opts) => {
      const a = mode === 'bounding' ? null : ordnanceArc(ctx, shot.weapon);
      const unknown = !!a && unknownTarget(ctx, shot.target, a.v.side);
      const out = next!(ctx, shot, mode, opts);
      if (a && unknown && ctx.state.pieces[a.v.id]?.loc.kind === 'hex') mark(ctx, a.v.id, a.arc);
      return out;
    });
    r.procedure<ResolveFireFn>(FP.resolve, (next) => (ctx, decl, mode, opts) => {
      const tw = mode === 'bounding' ? null : turretWeapons(ctx, decl.sw);
      const bw = mode === 'bounding' ? null : bowWeapons(ctx, decl.sw);
      const side = (tw ?? bw)?.v.side;
      const unknown = (!!tw || !!bw) && unknownTarget(ctx, decl.target, side);
      const out = next!(ctx, decl, mode, opts);
      if (unknown && tw && ctx.state.pieces[tw.v.id]?.loc.kind === 'hex') mark(ctx, tw.v.id, 'turret');
      if (unknown && bw && ctx.state.pieces[bw.v.id]?.loc.kind === 'hex') mark(ctx, bw.v.id, 'bow');
      return out;
    });
    // Its phase only.
    r.on<{ phase: string }>({
      id: 'asl.maintainCa.clear',
      event: 'turn.phaseEnded',
      handler(ctx) {
        for (const v of Object.keys((ctx.state.ext[CA_FIXED_EXT] as CaFixedRecord | undefined) ?? {}).sort()) ctx.emit(CA_FIXED_EVENT, { vehicle: v, record: null });
      },
    });
  }
}
