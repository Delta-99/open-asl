import type { Action, Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { locOf } from '../common/location';
import { byId, otherSide, personnelAt, swHeldBy } from '../common/pieces';
import { PHASE_DECISION } from '../common/turn';
import { moveInternals, type MoveState } from '../sk1/movement';
import { moveState } from '../sk1/moveState';
import { recoverDrm } from '../sk1/rally';
import { fireMarker, gun, isGoodOrder, isPinned, pieceOf, ppOf, setTags, smc } from '../sk1/status';
import { ppCarried } from '../sk1/movement';
import { crewCanAct, vcaOf, vehicle } from '../sk3/status';
import { BOARD_MF, isPassenger, weaponsAboard } from './passengers';

/*
 * Passengers and Riders with SW (ASLRB D6.31, A4.44, A4.431, D6.5).
 * - D6.31 "PRC may not Recover SW not already in their vehicle": in the MPh a Good Order, unpinned Passenger may spend its
 *   Recovery attempt (A4.44: one per unit per weapon a MPh, "after an expenditure of one extra MF", dr < 6) on a SW lying in
 *   its own vehicle (`passenger.recover`), never on one beneath it; the RPh Recovery aboard is `passengers.ts`'.
 *   SW tag `paxRecoverTried` (the units that tried, comma-separated) is cleared at the MPh's end.
 * - When: during the vehicle's own move ("expenditures of MF during vehicle movement", D6.5), as unloading is: the vehicle is
 *   taken up first (Stay put or Start), and never once its move is over. A vehicle that cannot be taken up (it Prep Fired, or
 *   its crew cannot act) lets its Passengers spend the MF where it stands, as it lets them unload (D6.5). A4.431:
 *   "Transfer/Recovery of a SW/Gun on a vehicle in Motion can be achieved only by Passenger(s)/Rider(s) of that vehicle": a
 *   vehicle in Motion does not bar it.
 * - Defensive First Fire (A8.1): the Recovery MF is an expenditure in the vehicle's Location: a new entry (0 MP: the vehicle
 *   spent none) on the move's trail, so the defender may fire at the vehicle and its PRC on it as on any other expenditure.
 * - The MF (D6.5): a Passenger "is considered to have already expended one MF for every one-fourth of the MP allotment (FRU)
 *   used by the vehicle during that turn", within "its overall limit of four MF and expenditures of MF during vehicle
 *   movement": the Recovery's MF must fit within four, with the MF it spent before boarding (`boardMf`), to which it is added
 *   (an unload later this MPh counts it, D6.5).
 * - A4.44: not "in the same Location as an armed, Known enemy unit" (as on foot, any enemy unit there), nor by a unit in
 *   Bypass (a vehicle moving in Bypass).
 * - D6.31 "they may transfer SW in their possession to other friendly Infantry/Cavalry in the same Location or other PRC on
 *   the same vehicle": a Transfer between PRC of two vehicles is refused, and one into another vehicle's PRC from outside.
 */

export const PAX_RECOVER_TRIED = 'paxRecoverTried';
export type PassengerRecoverAction = Action & { type: 'passenger.recover'; unit: PieceId; sw: PieceId };

const tried = (env: QueryEnv, sw: PieceId): string[] => String(env.state.pieces[sw]?.tags[PAX_RECOVER_TRIED] ?? '').split(',').filter(Boolean);

/** The MF Passenger `unit` has spent this MPh (D6.5): one per quarter (FRU) of its vehicle's MP used, and those it spent before boarding or on a Recovery. */
export function passengerMfSpent(env: QueryEnv, unit: PieceId): number {
  const p = pieceOf(env, unit);
  const v = p.loc.kind === 'aboard' ? env.state.pieces[p.loc.by] : undefined;
  const d = v ? vehicle(env, v) : null;
  const ms = moveState(env);
  const spent = v && d && ms?.vehicle && ms.units[0] === v.id ? (ms.spent[v.id] ?? 0) : 0;
  const quarters = d && spent > 0 ? Math.ceil(spent / (d.mp / 4) - 1e-9) : 0;
  return quarters + (typeof p.tags[BOARD_MF] === 'number' ? (p.tags[BOARD_MF] as number) : 0);
}

/** A vehicle that cannot be taken up this MPh but lets its Passengers act where it stands: it Prep Fired, or its crew cannot act (D6.5). */
const standsStill = (env: QueryEnv, vid: PieceId): boolean => {
  const v = pieceOf(env, vid);
  return !!fireMarker(v) || swHeldBy(env.state, vid).some((w) => !!fireMarker(w)) || !crewCanAct(v);
};

/** Why Passenger `unit` may not try to Recover `sw` lying in its vehicle in this MPh (D6.31, A4.44, A4.431, D6.5), or null. */
export function passengerRecoverIllegal(env: QueryEnv, unit: PieceId, sw: PieceId): string | null {
  if (env.state.phase !== 'MPh') return 'A Passenger Recovers a SW in its vehicle in the MPh or RPh (ASLRB D6.31, A4.44)';
  const p = env.state.pieces[unit];
  if (!p || p.side !== env.state.attacker || p.loc.kind !== 'aboard' || !isPassenger(env, unit)) return 'Only a Passenger of your vehicle';
  const v = pieceOf(env, p.loc.by);
  if (v.loc.kind !== 'hex') return 'The vehicle is not on the map';
  const ms = moveState(env);
  const ownMove = !!ms?.vehicle && ms.units[0] === v.id;
  if (ms && !ownMove) return 'Finish moving the current stack first';
  // D6.5: its MF are spent during its vehicle's movement; once that is over, it has moved with it.
  if (!ownMove && v.tags['moved']) return 'Its vehicle has ended its move: a Passenger Recovers during its vehicle\'s move (ASLRB D6.5, A4.44)';
  if (!ownMove && !standsStill(env, v.id)) return 'Take the vehicle up first (Stay put or Start): a Passenger spends its Recovery MF during its vehicle\'s move (ASLRB D6.5, A4.44)';
  if (ownMove && ms!.bypass) return 'A unit in Bypass may not Recover a SW (ASLRB A4.44)';
  if (!isGoodOrder(env, p) || isPinned(p)) return 'Only an unpinned Good Order unit Recovers a SW (ASLRB A4.44)';
  if (p.tags['moved']) return `${unit} has already moved this MPh`;
  if (!weaponsAboard(env, v.id).some((w) => w.id === sw)) return 'A Passenger may Recover only a SW already in its vehicle (ASLRB D6.31)';
  const w = pieceOf(env, sw);
  if (gun(env, w)) return 'A Gun is not Recovered aboard';
  if (tried(env, sw).includes(unit)) return 'Already attempted this MPh (ASLRB A4.44)';
  if (smc(env, p) && ppCarried(env, unit) + ppOf(env, w) > 2) return 'A SMC may never carry more than 2 PP';
  const loc = locOf(env.state, v);
  if (loc && personnelAt(env, loc, otherSide(env.state, p.side)).length) return 'No Recovery in a Location with an enemy unit (ASLRB A4.44)';
  if (passengerMfSpent(env, unit) + 1 > 4) return 'No MF left for the Recovery: a Passenger has four MF, one spent per quarter of its vehicle\'s MP (ASLRB D6.5, A4.44)';
  return env.query('recover.illegal', { unit, sw }, null);
}

/** Every MPh Recovery aboard open to the ATTACKER's Passengers now. */
export function passengerRecoveries(env: QueryEnv): PassengerRecoverAction[] {
  if (env.state.phase !== 'MPh') return [];
  const ms = moveState(env);
  if (ms && !ms.vehicle) return [];
  const out: PassengerRecoverAction[] = [];
  for (const p of Object.values(env.state.pieces).filter((x) => x.side === env.state.attacker && x.loc.kind === 'aboard' && x.loc.as === undefined && (!ms || x.loc.by === ms.units[0])).sort(byId))
    for (const w of weaponsAboard(env, (p.loc as { by: PieceId }).by)) if (!passengerRecoverIllegal(env, p.id, w.id)) out.push({ type: 'passenger.recover', unit: p.id, sw: w.id } as PassengerRecoverAction);
  return out;
}

/**
 * A move of no stack, made only so the defender may fire at what stands in vehicle `v`'s Location (A8.1): an expenditure of
 * one MF there (`stopped`: the targets), halted, so it is finished once the defender has had his say.
 */
export function standingMoveState(v: Piece, stopped: PieceId[]): MoveState {
  const loc = v.loc as { kind: 'hex'; hex: HexId; level?: number };
  return {
    units: [],
    stopped,
    started: [],
    hex: loc.hex,
    ...(loc.level ? { level: loc.level } : {}),
    off: null,
    allowance: {},
    spent: {},
    doubleTime: false,
    assault: false,
    hexesEntered: 0,
    roadOnly: false,
    viaRoad: false,
    mfHere: 1,
    firedHere: {},
    residualDrmHere: null,
    smokeTried: false,
    leaderBonus: [],
    from: null,
    trail: [{ hex: loc.hex, mp: 0 }],
    halted: true,
    ending: true,
  };
}

/**
 * The Recovery MF as an expenditure in the vehicle's Location (A8.1): during the vehicle's move, a 0-MP trail entry (a new
 * expenditure; the MF in the Location counted); from a vehicle that stands still, a move of its own, the vehicle the target
 * as the unloading units are from such a vehicle (D6.5). Then the defender's First Fire chance.
 */
function spendRecoveryMf(ctx: Ctx, unit: PieceId) {
  const p = pieceOf(ctx, unit);
  const v = pieceOf(ctx, (p.loc as { by: PieceId }).by);
  if (v.loc.kind !== 'hex') return;
  const ms = moveState(ctx);
  if (ms?.vehicle && ms.units[0] === v.id && ms.hex) {
    ctx.emit('sk1.move.state', { state: { ...ms, mfHere: ms.mfHere + 1, trail: [...(ms.trail ?? []), { hex: ms.hex, mp: 0, vca: vcaOf(v) }] } satisfies MoveState });
  } else {
    ctx.emit('sk1.move.state', { state: standingMoveState(v, [v.id]) });
  }
  moveInternals.afterMfExpenditure(ctx);
}

/** Why `from` may not Transfer a SW to `to` by D6.31 (PRC of another vehicle), or null. */
export function prcTransferIllegal(env: QueryEnv, from: PieceId, to: PieceId): string | null {
  const a = env.state.pieces[from];
  const b = env.state.pieces[to];
  if (!a || !b || b.loc.kind !== 'aboard') return null;
  if (a.loc.kind === 'aboard' && a.loc.by === b.loc.by) return null;
  return 'A SW goes only to Infantry in the same Location or to other PRC on the same vehicle (ASLRB D6.31)';
}

export const aslPassengerRecoveryModule: RuleModule = {
  id: 'asl.passengerRecovery',
  ref: 'ASLRB D6.31, A4.44',
  summary: 'Passengers Recover SW lying in their vehicle in the MPh; SW pass only to Infantry in the Location or PRC of the same vehicle.',
  requires: ['asl.passengers'],
  install(r) {
    r.action<PassengerRecoverAction>({
      type: 'passenger.recover',
      decisionKinds: [PHASE_DECISION],
      legal: (env) => passengerRecoveries(env),
      validate: (env, a) => passengerRecoverIllegal(env, a.unit, a.sw),
      resolve(ctx, a) {
        const dr = ctx.roll(`Recover ${a.sw} aboard`, 1).total + recoverDrm(ctx, a.unit);
        setTags(ctx, a.sw, { [PAX_RECOVER_TRIED]: [...tried(ctx, a.sw), a.unit].sort().join(',') });
        // The extra MF is the Passenger's own, not its vehicle's MP: it counts against its four MF (D6.5).
        const before = pieceOf(ctx, a.unit).tags[BOARD_MF];
        setTags(ctx, a.unit, { [BOARD_MF]: (typeof before === 'number' ? before : 0) + 1 });
        spendRecoveryMf(ctx, a.unit);
        if (dr < 6) ctx.emit('piece.moved', { id: a.sw, loc: { kind: 'held', by: a.unit } });
      },
    });
    r.contribute({ id: 'asl.passengerRecovery.transfer', query: 'transfer.illegal', ref: 'ASLRB D6.31', apply: (v, { from, to }, env) => v ?? prcTransferIllegal(env, from, to) });
    r.on<{ phase: string }>({
      id: 'asl.passengerRecovery.mphEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'MPh') return;
        for (const p of Object.values(ctx.state.pieces).sort(byId)) if (p.tags[PAX_RECOVER_TRIED] !== undefined) setTags(ctx, p.id, { [PAX_RECOVER_TRIED]: null });
      },
    });
  },
};
