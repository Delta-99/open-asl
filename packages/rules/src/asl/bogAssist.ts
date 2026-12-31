import type { Action, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, vehiclesAt } from '../common/pieces';
import { locOf } from '../common/location';
import { PHASE_DECISION } from '../common/turn';
import { moveInternals, moveState } from '../sk1/movement';
import { T, setTags } from '../sk1/status';
import { isBogged, isCe, isMobile, isWreck, vehicle } from '../sk3/status';
import { movingVehicle, spendVehicle } from '../sk3/vehicleMove';
import { bogRemovalLeader } from './armorLeaders';

/*
 * Assisting a Bog Removal (ASLRB D8.3): "A -1 drm also applies to the colored dr if, in the same Location as the bogged/mired
 * vehicle, there is a Mobile AFV (whose weight is ≥ 90% of the bogged/mired vehicle's weight) that has not Prep Fired, is CE,
 * Stopped, and expends all its MP in Delay to assist in the other vehicle's unbogging attempt. However, if this other AFV
 * assists thusly, both vehicles are then TI for the rest of that Player Turn, regardless of the Bog Removal DR's outcome. Both
 * vehicles remain Stopped, and may not change CA, throughout their MPh—but may be Defensive First Fired on due to their MP
 * expenditure. One armor leader in either AFV also modifies the colored dr."
 * - `vmove.assistUnbog {target}`: the assisting AFV, begun where it stands and having spent no MP, spends all its MP in Delay
 *   (each a Defensive First Fire chance; no Case J, it never starts). It must come before the bogged vehicle's attempt, so
 *   the bogged one has not yet moved this phase. Weights are Chapter H WGT: with none listed the 90% cannot be told.
 * - Neither rolls for Mechanical Reliability (Q&A [K33] to D8.3: "Both vehicles remain Stopped" says it all).
 * - The bogged vehicle's attempt takes the -1. Freed, it still "remain[s] Stopped": its move ends there, its MP left as
 *   Delay. Neither turns hull or turret in that MPh. Both are TI (the `ti` tag, A4.8: no fire, no movement) until the end
 *   of the CCPh; the bogged one from its attempt, or the end of the MPh if it never made one.
 * - "One armor leader in either AFV": the bogged vehicle's own (Q&A [K33-ARE] to D8.3: with no assistant too), else the
 *   assisting AFV's (`bogRemovalLeader`). A secret one counts too (D3.44); the opponent's view of the Bog Removal DR leaves
 *   his modifier out unless it decided the outcome, which reveals him (D3.41).
 * - The record (`asl.bogAssist`) is set by the assist and cleared at the end of that MPh.
 */

export const BOG_ASSIST_EXT = 'asl.bogAssist';
export const BOG_ASSIST_EVENT = 'asl.bog.assist';
export type AssistUnbogAction = Action & { type: 'vmove.assistUnbog'; target: PieceId };
export interface BogAssistRecord {
  /** `stop`: the assisted vehicle was just freed and is yet to be held Stopped. */
  assists: { assistant: PieceId; target: PieceId; stop?: true }[];
}

export const bogAssists = (env: QueryEnv): BogAssistRecord['assists'] => (env.state.ext[BOG_ASSIST_EXT] as BogAssistRecord | undefined)?.assists ?? [];
const assisted = (env: QueryEnv, target: PieceId) => bogAssists(env).find((x) => x.target === target);
const inAssist = (env: QueryEnv, id: PieceId) => bogAssists(env).some((x) => x.assistant === id || x.target === id);
const NO_CA = 'It assists, or is assisted in, a Bog Removal: it stays Stopped and may not change CA this MPh (ASLRB D8.3)';

/** The bogged friendly vehicles in the moving vehicle's Location (each a candidate the wheel lists, greyed with its reason). */
export function boggedBeside(env: QueryEnv): PieceId[] {
  const m = movingVehicle(env);
  if (!m || m.p.loc.kind !== 'hex') return [];
  const at = locOf(env.state, m.p);
  return at ? vehiclesAt(env, at, m.p.side).filter((p) => p.id !== m.p.id && !isWreck(p) && isBogged(p)).sort(byId).map((p) => p.id) : [];
}

/** Why the moving vehicle may not assist `targetId`'s Bog Removal now, or null (D8.3). */
export function assistUnbogIllegal(env: QueryEnv, targetId: PieceId): string | null {
  if (env.state.phase !== 'MPh') return 'Not the Movement Phase';
  const m = movingVehicle(env);
  if (!m) return 'No vehicle is moving';
  const { ms, p } = m;
  const t = env.state.pieces[targetId];
  if (!t || !vehicle(env, t) || isWreck(t) || t.side !== p.side || t.id === p.id) return 'Only a friendly vehicle may be assisted';
  if (!isBogged(t)) return 'That vehicle is not bogged or mired (ASLRB D8.3)';
  if (p.loc.kind !== 'hex' || locOf(env.state, t) !== locOf(env.state, p)) return 'Only in the same Location as the bogged vehicle (ASLRB D8.3)';
  if (t.tags[T.moved]) return 'That vehicle has already moved this phase: assist before its Bog Removal attempt (ASLRB D8.3)';
  if (assisted(env, targetId)) return 'Another AFV already assists it (ASLRB D8.3)';
  const d = vehicle(env, p)!;
  if (d.unarmored) return 'Only an AFV may assist (ASLRB D8.3)';
  if (!isMobile(p)) return 'Only a Mobile AFV may assist (ASLRB D8.3)';
  if (ms.vehicle.started || !ms.vehicle.stopped || (ms.spent[p.id] ?? 0) > 0 || (ms.trail?.length ?? 0) > 0) return 'Only a Stopped AFV that has spent no MP, as it spends all of them in Delay (ASLRB D8.3)';
  if (ms.halted || ms.vehicle.ending) return 'The vehicle has ended its move';
  if (!isCe(p)) return 'Only a CE AFV may assist: go CE first (ASLRB D8.3)';
  const td = vehicle(env, t)!;
  if (d.weight === undefined) return 'Its weight is not listed, so it cannot be told to be at least 90% of the bogged vehicle’s (ASLRB D8.3)';
  if (td.weight === undefined) return 'The bogged vehicle’s weight is not listed (ASLRB D8.3)';
  if (d.weight < 0.9 * td.weight) return `It weighs ${d.weight} tons, under 90% of the bogged vehicle’s ${td.weight} (ASLRB D8.3)`;
  if (moveInternals.remaining(ms, p.id) < 1) return 'No MP to spend in Delay';
  return env.query('vehicle.mustMoveOn', { ms }, null);
}

export const aslBogAssistModule: RuleModule = {
  id: 'asl.bogAssist',
  ref: 'ASLRB D8.3',
  summary: 'A Stopped CE AFV of 90% the weight in the Location spends all its MP in Delay: -1 to the bogged vehicle’s colored dr; both TI and Stopped, no CA change.',
  requires: ['asl.armorLeaders', 'asl.labor'],
  install(r) {
    r.event<{ assistant: PieceId; target: PieceId; mp: number } | { clear: true } | { target: PieceId; stop: boolean }>({
      type: BOG_ASSIST_EVENT,
      apply(d, p) {
        if ('clear' in p) {
          delete d.ext[BOG_ASSIST_EXT];
          return;
        }
        const st = (d.ext[BOG_ASSIST_EXT] as BogAssistRecord | undefined) ?? { assists: [] };
        if ('stop' in p) {
          d.ext[BOG_ASSIST_EXT] = { assists: st.assists.map((x) => (x.target !== p.target ? x : p.stop ? { ...x, stop: true as const } : { assistant: x.assistant, target: x.target })) } satisfies BogAssistRecord;
          return;
        }
        d.ext[BOG_ASSIST_EXT] = { assists: [...st.assists, { assistant: p.assistant, target: p.target }] } satisfies BogAssistRecord;
      },
    });

    r.action<AssistUnbogAction>({
      type: 'vmove.assistUnbog',
      decisionKinds: [PHASE_DECISION],
      legal: (env) => boggedBeside(env).filter((t) => !assistUnbogIllegal(env, t)).map((target) => ({ type: 'vmove.assistUnbog' as const, target })),
      validate: (env, a) => assistUnbogIllegal(env, a.target),
      resolve(ctx, a) {
        const m = movingVehicle(ctx)!;
        const mp = moveInternals.remaining(m.ms, m.p.id);
        ctx.emit(BOG_ASSIST_EVENT, { assistant: m.p.id, target: a.target, mp });
        setTags(ctx, m.p.id, { ti: true });
        spendVehicle(ctx, m.ms, mp, {});
        ctx.emit('sk3.vehicle.move', { vehicle: m.p.id, kind: 'delay', mp, hex: m.ms.hex });
        moveInternals.afterMfExpenditure(ctx);
      },
    });

    r.contribute({
      id: 'asl.bogAssist.drm',
      query: 'vehicle.bogRemovalDrm',
      ref: 'ASLRB D8.3',
      label: 'assisting AFV (D8.3)',
      apply: (v, { vehicle: id }, env) => v - (assisted(env, id) ? 1 : 0),
    });
    r.contribute({
      id: 'asl.bogAssist.leader',
      query: 'vehicle.bogRemovalDrm',
      ref: 'ASLRB D8.3',
      label: 'Armor Leader in the assisting AFV (D8.3)',
      apply(v, { vehicle: id }, env) {
        const lead = bogRemovalLeader(env, id);
        return lead && lead.vehicle !== id ? v + lead.al.drm : v;
      },
    });
    r.contribute({ id: 'asl.bogAssist.assistant', query: 'vehicle.bogAssistant', ref: 'ASLRB D8.3', apply: (v, { vehicle: id }, env) => v ?? assisted(env, id)?.assistant ?? null });

    // TI "may not ... fire" (A4.8): the vehicle's own Main Armament neither (its MGs are held weapons, refused by `asl/labor.ts`).
    r.contribute({
      id: 'asl.bogAssist.tiMa',
      query: 'ordnance.maIllegal',
      ref: 'ASLRB D8.3, A4.8',
      apply: (v, { shot }, env) => v ?? (env.state.pieces[shot.weapon]?.tags['ti'] === true ? `${shot.weapon} is TI this Player Turn and may not fire (ASLRB D8.3, A4.8)` : null),
    });

    // "Both vehicles remain Stopped, and may not change CA, throughout their MPh" (D8.3).
    r.contribute({ id: 'asl.bogAssist.noTurn', query: 'vehicle.cannotTurn', ref: 'ASLRB D8.3', apply: (v, { vehicle: id }, env) => v ?? (env.state.phase === 'MPh' && inAssist(env, id) ? NO_CA : null) });
    r.contribute({ id: 'asl.bogAssist.noTurnMph', query: 'vehicle.turnRefusal', ref: 'ASLRB D8.3', apply: (v, { vehicle: id }, env) => v ?? (inAssist(env, id) ? NO_CA : null) });
    r.contribute({ id: 'asl.bogAssist.noTurret', query: 'vehicle.turretRefusal', ref: 'ASLRB D8.3', apply: (v, { vehicle: id }, env) => v ?? (env.state.phase === 'MPh' && inAssist(env, id) ? NO_CA : null) });
    r.on<{ vehicle: PieceId; result: string }>({
      id: 'asl.bogAssist.attempt',
      event: 'sk3.vehicle.unbog',
      handler(ctx, ev) {
        if (!assisted(ctx, ev.payload.vehicle)) return;
        setTags(ctx, ev.payload.vehicle, { ti: true });
        if (ev.payload.result === 'freed') ctx.emit(BOG_ASSIST_EVENT, { target: ev.payload.vehicle, stop: true });
      },
    });
    // Freed, it stays Stopped: its move ends where it is (its MP left are Delay at the end), once the start MP are spent.
    r.afterAction({
      id: 'asl.bogAssist.stopped',
      run(ctx) {
        const x = bogAssists(ctx).find((a) => a.stop);
        if (!x) return;
        const ms = moveState(ctx);
        if (ms?.vehicle && ms.units[0] === x.target) ctx.emit('sk1.move.state', { state: { ...ms, halted: true, vehicle: { ...ms.vehicle, started: false, stopped: true } } });
        ctx.emit(BOG_ASSIST_EVENT, { target: x.target, stop: false });
      },
    });
    r.on<{ phase: string }>({
      id: 'asl.bogAssist.phaseEnd',
      event: 'turn.phaseEnded',
      handler(ctx) {
        const assists = bogAssists(ctx);
        if (!assists.length) return;
        for (const x of assists) {
          const t = ctx.state.pieces[x.target];
          if (t && t.loc.kind === 'hex' && t.tags['ti'] !== true) setTags(ctx, t.id, { ti: true });
        }
        ctx.emit(BOG_ASSIST_EVENT, { clear: true });
      },
    });
  },
};
