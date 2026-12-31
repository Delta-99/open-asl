import type { Action, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { locOf } from '../common/location';
import { otherSide, swHeldBy } from '../common/pieces';
import { PHASE_DECISION, askPhaseOwner } from '../common/turn';
import { fireMarker, inMelee, type FireMarker } from '../sk1/status';
import { isShocked, isStunned, isWreck, T3, vehicle } from '../sk3/status';
import { AAMG_REMOUNTED, vehicleMgOf } from '../sk3/vehicleMg';

/*
 * The Carrier A's BMG repositioned as an AAMG (ASLRB Chapter H, British Vehicle Note 64).
 *
 * "The Carrier A's 2 FP BMG MA may be repositioned as a normal MA AAMG. This can be done only by placing an AA counter on the
 * Carrier at the end of any friendly fire phase (not MPh) in which the BMG has not fired and the Inherent MMC is not stunned,
 * shocked, broken, or in Melee. As long as the AA counter remains on the Carrier, its FP is assumed to be "-/-/2" with a zero
 * Multiple ROF. The AAMG may be repositioned as the BMG MA by using these same principles to remove the AA counter."
 *
 * - The owner declares it during a fire phase of his own (the ATTACKER's PFPh and AFPh, the DEFENDER's DFPh): `carrier.aa`
 *   records it, and it takes effect at the end of that phase if the BMG still has not fired in it and the crew is still able
 *   (stunned, shocked, broken inside, or in Melee: no change). Declared again, the record goes.
 * - The AA counter is the vehicle tag `aamgRemounted` (lasting: it stays until repositioned back). While it is on, the MG
 *   is an AAMG (`sk3/vehicleMg.ts` reads the tag: it fires all round, only while CE, D1.83; a Carrier is always CE, D6.84),
 *   still the MA, with 2 FP and no ROF.
 * - The Carrier is the vehicle whose Vehicle Note gives it this (`VehicleDef.bmgAsAamg`, from Chapter H), its BMG the MA.
 */

export const CARRIER_AA_EVENT = 'asl.carrierAa';
/** The Carriers whose MA is to be repositioned at the end of this phase (cleared as it ends). */
export const CARRIER_AA_PENDING_EXT = 'asl.carrierAa.pending';
export type CarrierAaAction = Action & { type: 'carrier.aa'; vehicle: PieceId };

/** Whether vehicle `v` is a Carrier A of British Vehicle Note 64 (its 2 FP BMG MA may become an AAMG). */
export function isCarrierA(env: QueryEnv, v: Piece | undefined): boolean {
  const d = v ? vehicle(env, v) : null;
  return !!d && !!d.bmgAsAamg && d.maMg?.mg === 'bmg' && !!d.mg.bmg;
}

/** The side that fires in the current phase: the ATTACKER in his PFPh/AFPh, the DEFENDER in the DFPh; null otherwise. */
function firingSide(env: QueryEnv, phase: string): SideId | null {
  const { attacker } = env.state;
  if (phase === 'PFPh' || phase === 'AFPh') return attacker;
  if (phase === 'DFPh') return otherSide(env.state, attacker) ?? null;
  return null;
}
const PHASE_MARKER: Record<string, FireMarker> = { PFPh: 'prep', AFPh: 'adv', DFPh: 'final' };

/** The Carrier's MG (BMG, or the AAMG it is now). */
const mgOf = (env: QueryEnv, v: Piece): Piece | undefined => swHeldBy(env.state, v.id).find((w) => vehicleMgOf(env, w.id));

/** Why the Carrier's MA may not be repositioned at the end of this phase by `side`, or null (Note 64). */
export function carrierAaIllegal(env: QueryEnv, id: PieceId, side: SideId, phase: string = env.state.phase): string | null {
  const v = env.state.pieces[id];
  if (!v || !isCarrierA(env, v) || v.side !== side) return 'Only a Carrier A\'s BMG MA may be repositioned as an AAMG (ASLRB British Vehicle Note 64)';
  if (isWreck(v) || v.loc.kind !== 'hex') return 'Not a Carrier in play';
  if (firingSide(env, phase) !== side) return 'Only at the end of a friendly fire phase, never the MPh (ASLRB British Vehicle Note 64)';
  const mg = mgOf(env, v);
  if (!mg) return 'Its MA is not on the Carrier (ASLRB British Vehicle Note 64)';
  if (fireMarker(mg) === PHASE_MARKER[phase]) return 'Its MA has fired this phase (ASLRB British Vehicle Note 64)';
  if (isStunned(v) || isShocked(v) || v.tags[T3.crewBroken] === true) return 'Its crew is stunned, shocked or broken (ASLRB British Vehicle Note 64)';
  if (inMelee(env, locOf(env.state, v) ?? null)) return 'Its crew is in Melee (ASLRB British Vehicle Note 64)';
  return null;
}

const pendingOf = (env: QueryEnv) => (env.state.ext[CARRIER_AA_PENDING_EXT] as PieceId[] | undefined) ?? [];
/** Whether the Carrier's MA is to be repositioned at the end of this phase. */
export const carrierAaPending = (env: QueryEnv, id: PieceId) => pendingOf(env).includes(id);

export const aslCarrierAaModule: RuleModule = {
  id: 'asl.carrierAa',
  ref: 'ASLRB British Vehicle Note 64',
  summary: 'The Carrier A\'s BMG MA repositioned as an AAMG (and back) at the end of a friendly fire phase in which it did not fire.',
  install(r) {
    r.event<{ pending: PieceId[] }>({
      type: 'asl.carrierAa.pending',
      apply(d, p) {
        if (p.pending.length) d.ext[CARRIER_AA_PENDING_EXT] = p.pending;
        else delete d.ext[CARRIER_AA_PENDING_EXT];
      },
    });
    r.event<{ vehicle: PieceId; aa: boolean }>({ type: CARRIER_AA_EVENT, apply() {} });

    r.action<CarrierAaAction>({
      type: 'carrier.aa',
      decisionKinds: [PHASE_DECISION],
      legal(env, d) {
        return Object.values(env.state.pieces)
          .filter((v) => v.side === d.owner && isCarrierA(env, v) && !carrierAaIllegal(env, v.id, d.owner))
          .sort((a, b) => (a.id < b.id ? -1 : 1))
          .map((v) => ({ type: 'carrier.aa' as const, vehicle: v.id }) as CarrierAaAction);
      },
      validate: (env, a) => carrierAaIllegal(env, a.vehicle, a.side),
      resolve(ctx, a, d) {
        const now = pendingOf(ctx);
        ctx.emit('asl.carrierAa.pending', { pending: now.includes(a.vehicle) ? now.filter((x) => x !== a.vehicle) : [...now, a.vehicle].sort() });
        ctx.popDecision();
        askPhaseOwner(ctx, d.owner);
      },
    });

    // At the end of the phase the AA counter goes on (or comes off) where the conditions still hold.
    r.on<{ phase: string; attacker: SideId }>({
      id: 'asl.carrierAa.phaseEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        const pending = pendingOf(ctx);
        if (!pending.length) return;
        for (const id of pending) {
          const v = ctx.state.pieces[id];
          if (!v || carrierAaIllegal(ctx, id, v.side, ev.payload.phase)) continue;
          const aa = v.tags[AAMG_REMOUNTED] !== true;
          ctx.emit('piece.tagged', { id, tags: { [AAMG_REMOUNTED]: aa ? true : null } });
          ctx.emit(CARRIER_AA_EVENT, { vehicle: id, aa });
        }
        ctx.emit('asl.carrierAa.pending', { pending: [] });
      },
    });

    // "-/-/2 with a zero Multiple ROF": no ROF while the AA counter is on.
    r.contribute({
      id: 'asl.carrierAa.rof',
      query: 'sw.rof',
      apply: (v, { sw }, env) => {
        const m = vehicleMgOf(env, sw);
        return m && env.state.pieces[m.vehicle]?.tags[AAMG_REMOUNTED] === true ? 0 : v;
      },
    });
  },
};
