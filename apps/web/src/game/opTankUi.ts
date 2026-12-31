import type { Piece, PieceId, QueryEnv } from '@asl/engine';
import { OBA_OP_REPAIR_ACTION, OP_ENTER_ACTION, OP_LEAVE_ACTION, OP_OBS_OUT, isOpTank, opRadioOf, pieceLabel, vehicle as vehicleDef } from '@asl/rules';
import { t } from '../i18n';

/*
 * Full ASL: an OP tank's broken-down radio (ASLRB C1.22) is Repaired in the RPh by the tank's inherent Observer, "as if it
 * were a radio SW counter" (H1.461, A9.72), not by its crew. One wheel entry, greyed with the engine's reason (already tried
 * this RPh, not the RPh).
 */

export interface OpRadioRepairEntry {
  label: string;
  hint: string;
  disabled?: true;
  action: { type: typeof OBA_OP_REPAIR_ACTION; vehicle: PieceId };
}

/** The radio this vehicle carries as an OP tank, when the wheel should leave it out of the crew's repair entries; full ASL only. */
export const opRadioHeld = (env: QueryEnv, v: Piece, fullAsl: boolean): Piece | null => (fullAsl ? opRadioOf(env, v.id) : null);

/** The OP tank `v`'s radio repair entry while its radio is broken down; none outside full ASL. `check` gives the engine's refusal, or null. */
export function opRadioRepairEntries(env: QueryEnv, v: Piece, fullAsl: boolean, check: (a: OpRadioRepairEntry['action']) => string | null): OpRadioRepairEntry[] {
  const radio = opRadioHeld(env, v, fullAsl);
  if (!radio || radio.tags['malf'] !== true || v.tags['wreck']) return [];
  const action = { type: OBA_OP_REPAIR_ACTION, vehicle: v.id } as const;
  const err = check(action);
  return [{ label: t('game.obaOp.repair', { vehicle: pieceLabel(env, v) }), hint: err ?? t('game.obaOp.repairHint'), action, ...(err ? { disabled: true as const } : {}) }];
}

export interface OpObserverEntry {
  label: string;
  hint: string;
  disabled?: true;
  action: { type: typeof OP_LEAVE_ACTION; vehicle: PieceId; radio?: true } | { type: typeof OP_ENTER_ACTION; vehicle: PieceId; leader: PieceId };
}

/**
 * The OP tank `v`'s Observer leaving it (ASLRB H1.461, D5.41): one wheel entry on the tank in its MPh while he is inside, greyed
 * with the engine's reason (it moved, fired, is in Motion). None outside full ASL or for a tank that is not an OP tank.
 */
export function opLeaveEntries(env: QueryEnv, v: Piece, fullAsl: boolean, check: (a: OpObserverEntry['action']) => string | null): OpObserverEntry[] {
  if (!fullAsl || env.state.phase !== 'MPh' || v.loc.kind !== 'hex' || !isOpTank(env, v) || v.tags[OP_OBS_OUT] !== undefined) return [];
  const action = { type: OP_LEAVE_ACTION, vehicle: v.id } as const;
  const err = check(action);
  const out: OpObserverEntry[] = [{ label: t('game.obaOp.leave', { vehicle: pieceLabel(env, v) }), hint: err ?? t('game.obaOp.leaveHint'), action, ...(err ? { disabled: true as const } : {}) }];
  // The Sherman (U.K.)/Cromwell OP: he may take its extra radio with him (H1.464).
  if (vehicleDef(env, v)?.opExtraRadio) {
    const withRadio = { type: OP_LEAVE_ACTION, vehicle: v.id, radio: true } as const;
    const why = check(withRadio);
    out.push({ label: t('game.obaOp.leaveRadio', { vehicle: pieceLabel(env, v) }), hint: why ?? t('game.obaOp.leaveRadioHint'), action: withRadio, ...(why ? { disabled: true as const } : {}) });
  }
  return out;
}

/**
 * The Observer `leader` re-entering his OP tank among `vehicles` (ASLRB H1.461, D5.42): an entry for the tank he left, greyed
 * with the engine's reason (moved, broken, holding SW). None for any other unit.
 */
export function opEnterEntries(env: QueryEnv, leader: Piece, vehicles: readonly Piece[], fullAsl: boolean, check: (a: OpObserverEntry['action']) => string | null): OpObserverEntry[] {
  if (!fullAsl || env.state.phase !== 'MPh') return [];
  return vehicles
    .filter((v) => v.tags[OP_OBS_OUT] === leader.id)
    .map((v) => {
      const action = { type: OP_ENTER_ACTION, vehicle: v.id, leader: leader.id } as const;
      const err = check(action);
      return { label: t('game.obaOp.enter', { leader: pieceLabel(env, leader), vehicle: pieceLabel(env, v) }), hint: err ?? t('game.obaOp.enterHint'), action, ...(err ? { disabled: true as const } : {}) };
    });
}
