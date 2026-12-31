import type { Action, Ctx, Piece, PieceId, QueryEnv, RuleBuilder } from '@asl/engine';
import { noteOriginalDr } from '../common/dice';
import { locOf } from '../common/location';
import { byId, statics, swHeldBy } from '../common/pieces';
import { PHASE_DECISION } from '../common/turn';
import { moveInternals } from '../sk1/movement';
import { moveState } from '../sk1/moveState';
import { T, fireMarker, isBroken, isPinned, pieceOf, setTags } from '../sk1/status';
import { VS, applyVehicleEffect, type CrewResultFn } from '../sk3/vehicleStatus';
import { T3, inMotion, isCe, isWreck, vehicle } from '../sk3/status';
import { OP_EXTRA_RADIO, OP_OBS_OUT, OP_OBS_STUN, OP_OBS_WOUNDED, isOpTank, opObserverInside, opTankBattery } from './oba';
import { freshId } from './freshId';
import { standingMoveState } from './passengerRecovery';

/*
 * ASLRB H1.461, the OP tank's inherent Observer as a man of his own:
 * - "The inherent Observer can leave the tank however; when he does so he takes counter form as an x-0 leader, with x
 *   equalling the Morale Level of that nationality's inherent AFV crews (D5.1). If the Observer leaves his OP tank for any
 *   reason, that tank cannot be used for Observation purposes until that same Observer re-enters it." He leaves as an
 *   inherent crew leaves its vehicle (D5.41: in its own MPh, the vehicle not yet moved, not in Motion, not having fired; all
 *   his MF spent beneath it, so he may be fired on there, D5.43), `oba.opLeave`; the radio stays in the tank ("it cannot be
 *   removed from the OP tank"). He re-enters as a crew does (D5.42: a Good Order unit in the tank's Location with MF to
 *   spend), `oba.opEnter`; his counter goes out of play, no casualty, and he Observes again. While he is out the tank is no
 *   Observer (`opTankObserverIllegal`); if he is eliminated or captured, it never will be again, and is Recalled ("Recalled
 *   immediately if its Observer cannot theoretically call in any further Fire Missions", `asl.oba.check`).
 * - "Whenever an OP tank is CE it is the Observer who is Vulnerable (assuming he is in the tank)": an attack on the CE crew
 *   (D5.31) is taken by him instead (`VS.crewResult`), and the Sniper's and falling rubble's Stun of a CE crew (A14.3,
 *   B24.121). The rule names only his Stun ("if the Observer is stunned while CE"): every result that would Stun (or STUN)
 *   the CE crew Stuns him instead, the crew untouched, the tank Buttoned Up as a Stunned crew's is (D5.34); a Pin or a failed
 *   PTC Buttons it Up, as for the crew. A Stunned Observer takes no OBA action that Player Turn (Q&A to H1.461: not "while it
 *   is stunned"), and "does not subsequently add the Stun +1 as a drm to his OBA Accuracy/Error dr" (none is added);
 *   "but if he leaves the OP tank he is treated as a wounded leader (including reduced morale)" (`OP_OBS_WOUNDED`).
 */

export const OP_LEAVE_ACTION = 'oba.opLeave';
export const OP_ENTER_ACTION = 'oba.opEnter';
export const OP_LEAVE_EVENT = 'asl.oba.opLeave';
export const OP_ENTER_EVENT = 'asl.oba.opEnter';
export const OP_OBS_HIT_EVENT = 'asl.oba.opObsHit';
/** On the Observer's counter while he is back inside his OP tank (out of play, no casualty): the tank's id. */
export const OP_OBSERVER_OF = 'opObserverOf';

export type OpObserverAction = Action & ({ type: typeof OP_LEAVE_ACTION; vehicle: PieceId; radio?: true } | { type: typeof OP_ENTER_ACTION; vehicle: PieceId; leader: PieceId });

/** A fire marker or Bounding First Fire on the piece: it fired this Player Turn. */
const firedNow = (p: Piece | undefined): boolean => !!p && (fireMarker(p) !== undefined || p.tags[T3.bff] !== undefined);

/** The x-0 leader counter the OP tank's Observer takes (H1.461): x the Morale Level of its nationality's inherent AFV crews (D5.1). */
export function opObserverDef(env: QueryEnv, tank: Piece): string | null {
  const d = vehicle(env, tank);
  const id = d ? `${d.nationality}.L${d.crewMorale}0` : null;
  return id && statics(env).counters[id]?.kind === 'leader' ? id : null;
}

/** Why the Observer of OP tank `vid` may not leave it now (H1.461, D5.41), or null. `radio`: with its extra radio (H1.464). */
export function opLeaveIllegal(env: QueryEnv, vid: PieceId, radio = false): string | null {
  if (env.state.phase !== 'MPh') return 'The Observer leaves his OP tank only in its own MPh (ASLRB H1.461, D5.41)';
  if (moveState(env)) return 'Finish moving the current stack first';
  const v = env.state.pieces[vid];
  if (!v || !vehicle(env, v) || !isOpTank(env, v)) return 'Not an OP tank (ASLRB H1.461)';
  if (v.side !== env.state.attacker) return 'Not your vehicle';
  if (v.loc.kind !== 'hex') return 'Only a vehicle on the map';
  if (isWreck(v)) return 'The OP tank is wrecked';
  if (!opObserverInside(v)) return 'Its Observer has already left it (ASLRB H1.461)';
  if (!opObserverDef(env, v)) return 'No leader counter for its Observer (ASLRB H1.461)';
  if (inMotion(v)) return 'Not from a vehicle in Motion (ASLRB D5.41)';
  if (v.tags[T.moved] || v.tags[T3.movingTarget] || v.tags[T3.mpTrail] !== undefined) return 'The OP tank has moved this Player Turn (ASLRB D5.41)';
  if (firedNow(v) || swHeldBy(env.state, vid).some(firedNow)) return 'The OP tank fired this Player Turn (ASLRB D5.41)';
  if (radio && !vehicle(env, v)!.opExtraRadio) return 'Only the Sherman (U.K.) and Cromwell OP carry an extra radio (ASLRB H1.464, H1.4641)';
  if (radio && !opTankBattery(env, v)?.radio) return 'No radio counter for its battery';
  return null;
}

/** Why leader `leader` may not re-enter OP tank `vid` now (H1.461, D5.42), or null: only the Observer who left it. */
export function opEnterIllegal(env: QueryEnv, vid: PieceId, leader: PieceId): string | null {
  if (env.state.phase !== 'MPh') return 'The Observer re-enters his OP tank only in its own MPh (ASLRB H1.461, D5.42)';
  if (moveState(env)) return 'Finish moving the current stack first';
  const v = env.state.pieces[vid];
  const l = env.state.pieces[leader];
  if (!v || !l || !vehicle(env, v)) return 'Not a vehicle';
  if (l.side !== env.state.attacker) return 'Not your unit';
  if (v.tags[OP_OBS_OUT] !== leader) return 'Only the Observer who left it re-enters an OP tank (ASLRB H1.461)';
  if (isWreck(v)) return 'The OP tank is wrecked';
  if (l.loc.kind !== 'hex' || v.loc.kind !== 'hex' || locOf(env.state, l) !== locOf(env.state, v)) return 'He must be in the OP tank\'s Location (ASLRB D5.42)';
  if (isBroken(l) || isPinned(l)) return 'Only an unpinned Good Order leader re-enters (ASLRB D5.42)';
  if (l.tags[T.moved]) return 'He has moved this MPh (ASLRB D5.42)';
  // The extra radio goes back in with him (H1.464); nothing else does.
  if (swHeldBy(env.state, leader).some((w) => w.tags[OP_EXTRA_RADIO] !== vid)) return 'Drop his SW first: the Observer takes nothing in with him (ASLRB H1.461)';
  return null;
}

/** Whether the OP tank's Observer takes a hit on its CE crew instead (H1.461): it is CE with him inside it. */
const observerTakesCeHit = (env: QueryEnv, v: Piece): boolean => isCe(v) && opObserverInside(v) && !isWreck(v) && isOpTank(env, v);

/** The Observer Stunned in place of the CE crew (H1.461): the tank Buttons Up, its crew untouched. */
function stunObserver(ctx: Ctx, v: Piece, by: string) {
  setTags(ctx, v.id, { [OP_OBS_STUN]: true, [OP_OBS_WOUNDED]: true });
  ctx.emit(OP_OBS_HIT_EVENT, { vehicle: v.id, result: 'stun', by });
  applyVehicleEffect(ctx, v.id, 'bu', `${by}: its Observer Stunned (ASLRB H1.461)`);
}

/**
 * A Stun of the CE crew by a Sniper or falling rubble (A14.3, B24.121): the OP tank's Observer takes it (H1.461). True when he
 * did, the vehicle untouched.
 */
export function opObserverTakesCeStun(ctx: Ctx, vid: PieceId, by: string): boolean {
  const v = ctx.state.pieces[vid];
  if (!v || !observerTakesCeHit(ctx, v)) return false;
  stunObserver(ctx, v, by);
  return true;
}

/** The OP tank's Observer's rules (H1.461), installed with the OBA module (`asl.oba`). */
export function installOpObserver(r: RuleBuilder) {
    r.event<{ vehicle: PieceId; leader: PieceId; wounded: boolean; radio?: PieceId }>({ type: OP_LEAVE_EVENT, apply() {} });
    // His counter goes back into the tank: out of play, no casualty (as a crew re-entering, D5.42).
    r.event<{ vehicle: PieceId; leader: PieceId }>({
      type: OP_ENTER_EVENT,
      apply(d, p) {
        const l = d.pieces[p.leader];
        if (!l) return;
        l.loc = { kind: 'eliminated' };
        l.tags = { [OP_OBSERVER_OF]: p.vehicle, ...(typeof l.tags[T.wounds] === 'number' ? { [T.wounds]: l.tags[T.wounds] } : {}) };
        // The extra radio he carries goes back into the tank, out of counter form (H1.464); its breakdown stays with it.
        for (const w of Object.values(d.pieces)) {
          if (w.tags[OP_EXTRA_RADIO] !== p.vehicle || w.loc.kind !== 'held' || w.loc.by !== p.leader) continue;
          w.loc = { kind: 'eliminated' };
          w.tags = { [OP_EXTRA_RADIO]: p.vehicle, ...(w.tags['malf'] === true ? { malf: true } : {}) };
        }
      },
    });
    r.event<{ vehicle: PieceId; result: 'stun' | 'bu' | 'none'; by: string }>({ type: OP_OBS_HIT_EVENT, apply() {} });

    r.procedure<CrewResultFn>(VS.crewResult, (next) => (ctx, vehicleId, res, reason, exposed, afterRoll) => {
      const v = ctx.state.pieces[vehicleId];
      if (!v || exposed === 'unprotected' || !observerTakesCeHit(ctx, v)) return next!(ctx, vehicleId, res, reason, exposed, afterRoll);
      const morale = vehicle(ctx, v)!.crewMorale;
      switch (res.kind) {
        case 'none':
          return;
        case 'KIA':
        case 'K':
          stunObserver(ctx, v, `${reason}: ${res.kind} on the CE Observer`);
          return;
        case 'PTC': {
          const roll = ctx.roll(`PTC for the Observer of ${vehicleId}`);
          noteOriginalDr(ctx, roll, 'TC', v.side, vehicleId);
          const passed = roll.total <= morale;
          ctx.emit('sk3.vehicle.check', { vehicle: vehicleId, kind: 'PTC', dr: roll.dice as [number, number], morale, passed, reason });
          if (!passed) {
            ctx.emit(OP_OBS_HIT_EVENT, { vehicle: vehicleId, result: 'bu', by: reason });
            applyVehicleEffect(ctx, vehicleId, 'bu', `${reason}: the Observer pinned (ASLRB H1.461)`);
          }
          return;
        }
        case 'NMC':
        case 'MC': {
          const roll = ctx.roll(`${res.n ? `${res.n}MC` : 'NMC'} for the Observer of ${vehicleId}`);
          noteOriginalDr(ctx, roll, 'MC', v.side, vehicleId);
          const mod = (res.n ?? 0) + (afterRoll?.(roll.dice) ?? 0);
          const final = roll.total + mod;
          const passed = final <= morale;
          ctx.emit('sk3.vehicle.check', { vehicle: vehicleId, kind: 'MC', dr: roll.dice as [number, number], mod, morale, passed, reason });
          if (roll.total === 12 || !passed) stunObserver(ctx, v, `${reason}: the CE Observer failed his MC`);
          else if (final === morale) {
            ctx.emit(OP_OBS_HIT_EVENT, { vehicle: vehicleId, result: 'bu', by: reason });
            applyVehicleEffect(ctx, vehicleId, 'bu', `${reason}: the Observer pinned (ASLRB H1.461)`);
          }
          return;
        }
      }
    });

    r.action<OpObserverAction & { type: typeof OP_LEAVE_ACTION }>({
      type: OP_LEAVE_ACTION,
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh' || moveState(env)) return [];
        return Object.values(env.state.pieces)
          .filter((p) => p.side === env.state.attacker && p.loc.kind === 'hex' && vehicle(env, p) && !opLeaveIllegal(env, p.id))
          .sort(byId)
          .flatMap((p) => [{ type: OP_LEAVE_ACTION, vehicle: p.id }, ...(opLeaveIllegal(env, p.id, true) ? [] : [{ type: OP_LEAVE_ACTION, vehicle: p.id, radio: true as const }])]);
      },
      validate: (env, a) => opLeaveIllegal(env, a.vehicle, !!a.radio),
      resolve(ctx, a) {
        const v = pieceOf(ctx, a.vehicle);
        const def = opObserverDef(ctx, v)!;
        const wounded = v.tags[OP_OBS_WOUNDED] === true;
        // The same Observer each time he leaves: his counter, out of play while he is inside, comes back with its wounds.
        const back = Object.values(ctx.state.pieces).find((p) => p.tags[OP_OBSERVER_OF] === v.id);
        const hexLoc = { ...(v.loc as { kind: 'hex'; hex: string; level?: number }) };
        const id = back?.id ?? freshId(ctx, `${v.side}.opObs`);
        const tags = { [T.moved]: true, ...(wounded ? { [T.wounds]: 1 } : {}) };
        if (back) {
          ctx.emit('piece.moved', { id, loc: hexLoc });
          setTags(ctx, id, { [OP_OBSERVER_OF]: null, ...tags });
        } else ctx.emit('piece.created', { piece: { id, defId: def, side: v.side, loc: hexLoc, tags } });
        setTags(ctx, v.id, { [OP_OBS_OUT]: id });
        // H1.464: the extra radio takes counter form with him, the same counter each time.
        let radio: PieceId | undefined;
        if (a.radio) {
          const old = Object.values(ctx.state.pieces).find((p) => p.tags[OP_EXTRA_RADIO] === v.id);
          radio = old?.id ?? freshId(ctx, `${v.side}.opRadio`);
          if (old) ctx.emit('piece.moved', { id: radio, loc: { kind: 'held', by: id } });
          else ctx.emit('piece.created', { piece: { id: radio, defId: opTankBattery(ctx, v)!.radio!, side: v.side, loc: { kind: 'held', by: id }, tags: { [OP_EXTRA_RADIO]: v.id } } });
        }
        ctx.emit(OP_LEAVE_EVENT, { vehicle: v.id, leader: id, wounded, ...(radio ? { radio } : {}) });
        // All his MF spent beneath the tank: the DEFENDER may fire at him there (D5.43).
        ctx.emit('sk1.move.state', { state: standingMoveState(v, [id]) });
        moveInternals.afterMfExpenditure(ctx);
      },
    });

    r.action<OpObserverAction & { type: typeof OP_ENTER_ACTION }>({
      type: OP_ENTER_ACTION,
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh' || moveState(env)) return [];
        const out: { type: typeof OP_ENTER_ACTION; vehicle: PieceId; leader: PieceId }[] = [];
        for (const v of Object.values(env.state.pieces).sort(byId)) {
          const l = v.tags[OP_OBS_OUT];
          if (v.side === env.state.attacker && typeof l === 'string' && !opEnterIllegal(env, v.id, l)) out.push({ type: OP_ENTER_ACTION, vehicle: v.id, leader: l });
        }
        return out;
      },
      validate: (env, a) => opEnterIllegal(env, a.vehicle, a.leader),
      resolve(ctx, a) {
        const v = pieceOf(ctx, a.vehicle);
        const l = pieceOf(ctx, a.leader);
        // A wound he took outside stays with him: if he leaves again he is a wounded leader again.
        const wounded = v.tags[OP_OBS_WOUNDED] === true || (typeof l.tags[T.wounds] === 'number' && (l.tags[T.wounds] as number) > 0);
        setTags(ctx, v.id, { [OP_OBS_OUT]: null, ...(wounded ? { [OP_OBS_WOUNDED]: true } : {}) });
        ctx.emit(OP_ENTER_EVENT, { vehicle: v.id, leader: l.id });
        // The MF he spends entering: the DEFENDER may fire at the tank's Location (D5.42, A8.1).
        ctx.emit('sk1.move.state', { state: standingMoveState(v, [v.id]) });
        moveInternals.afterMfExpenditure(ctx);
      },
    });

    // The Observer's Stun lasts the Player Turn (as a crew's Stun, flipped at its end, D5.34).
    r.on<{ phase: string }>({
      id: 'asl.oba.opObserver.stunEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'CCPh') return;
        for (const p of Object.values(ctx.state.pieces).sort(byId)) if (p.tags[OP_OBS_STUN] !== undefined) setTags(ctx, p.id, { [OP_OBS_STUN]: null });
      },
    });
}
