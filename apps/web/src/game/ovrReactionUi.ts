import type { Action, Decision, Piece, PieceId, QueryEnv, SideId } from '@asl/engine';
import { OVR_PREVENTION, isBroken, lanesCancelledByReaction, pendingOvr, personnelAt, pieceLabel, preventionGuns } from '@asl/rules';
import { t } from '../i18n';
import { CAV_PREVENTION, cavalryPreventionCall } from './cavalryUi';
import { ruleCite } from './ruleCites';

/*
 * Full ASL OVR Prevention (ASLRB C5.64, C5.641) and the Reaction window after an Overrun (D7.2-D7.23) on screen:
 * - the OVR Prevention decision puts an entry per Gun in the Overrun Location on the wheel of that hex ("Fire at the
 *   overrunning vehicle", one per ammunition), each greyed with the engine's reason when that Gun may not, and a Pass;
 * - the Reaction window is a Defensive First Fire decision of its own: its call names the Overrun and the units that must
 *   react, and the Pass entry is greyed with the engine's reason while one still must (D7.212, D7.221, D7.23);
 * - a CC Reaction Fire entry for a unit crewing a Fire Lane says the lane will be cancelled (A9.223).
 */

/** A wheel entry: its label, hint and the action it runs (none when greyed). */
export interface OvrUiEntry {
  label: string;
  hint: string;
  disabled?: true;
  action?: Omit<Action, 'side' | 'decisionId'>;
}

export { OVR_PREVENTION };

const name = (env: QueryEnv, p: Piece | undefined) => pieceLabel(env, p).replace(/^\S+ /, '');

/** The OVR Prevention entries for the wheel of `hex`: one per Gun and ammunition, greyed with its reason; then Pass. */
export function preventionEntries(env: QueryEnv, decision: Decision | null | undefined, hex: string, legal: readonly Action[], ammoName: (k: string) => string): OvrUiEntry[] {
  if (decision?.kind !== OVR_PREVENTION) return [];
  const ovr = pendingOvr(env);
  if (!ovr || ovr.loc.split(':')[0] !== hex.split(':')[0]) return [];
  const vehicle = name(env, env.state.pieces[ovr.vehicle]);
  const out: OvrUiEntry[] = [];
  const done = ((decision.data as { done?: PieceId[] } | undefined)?.done ?? []) as PieceId[];
  for (const g of preventionGuns(env, ovr)) {
    const gun = name(env, env.state.pieces[g.gun]);
    const hint = t(g.intensive ? 'screen.ovrPrevention.intensiveHint' : 'screen.ovrPrevention.plainHint', { rule: ruleCite('ovrPrevention', true) });
    if (done.includes(g.gun)) {
      out.push({ label: t('screen.ovrPrevention.fire', { gun, vehicle }), hint: t('screen.ovrPrevention.done', { gun }), disabled: true });
      continue;
    }
    if (g.why) {
      out.push({ label: t('screen.ovrPrevention.fire', { gun, vehicle }), hint: g.why, disabled: true });
      continue;
    }
    const shots = legal.filter((a) => a.type === 'ovr.prevent' && a['gun'] === g.gun);
    for (const a of shots) {
      const ammo = a['ammo'] as string | undefined;
      out.push({
        label: ammo !== undefined && shots.length > 1 ? t('screen.ovrPrevention.fireAmmo', { gun, vehicle, ammo: ammoName(ammo) }) : t('screen.ovrPrevention.fire', { gun, vehicle }),
        hint,
        action: { type: 'ovr.prevent', gun: g.gun, ...(ammo !== undefined ? { ammo } : {}) },
      });
    }
  }
  out.push({ label: t('screen.ovrPrevention.pass'), hint: t('screen.ovrPrevention.passHint'), action: { type: 'ovr.preventPass' } });
  return out;
}

/** The "your call" text of the OVR Prevention decision. */
/**
 * The side panel's text while an OVR Prevention decision is open (C5.64; A13.351 against Cavalry): what to do for its
 * owner, who is choosing for the other player. Null for any other decision.
 */
export function preventionPanelText(env: QueryEnv, decision: Decision, viewer: SideId | null, at: string, sideName: string): string | null {
  if (decision.kind !== OVR_PREVENTION && decision.kind !== CAV_PREVENTION) return null;
  if (viewer !== decision.owner) return t('screen.ovrPrevention.waiting', { side: sideName, at });
  const call = decision.kind === CAV_PREVENTION ? cavalryPreventionCall(at) : preventionCall(env, at);
  return call?.text ?? null;
}

export function preventionCall(env: QueryEnv, at: string): { title: string; text: string } | null {
  const ovr = pendingOvr(env);
  if (!ovr) return null;
  const usable = preventionGuns(env, ovr).some((g) => !g.why);
  return {
    title: t('screen.ovrPrevention.title', { at }),
    text: t(usable ? 'screen.ovrPrevention.text' : 'screen.ovrPrevention.textNone', { vehicle: name(env, env.state.pieces[ovr.vehicle]) }),
  };
}

/** Whether `decision` is the Reaction window after an Overrun (D7.2). */
export const isReactionWindow = (decision: Decision | null | undefined): boolean => decision?.kind === 'firstFire' && (decision.data as { ovrReaction?: boolean } | undefined)?.ovrReaction === true;

/**
 * The "your call" text of the Reaction window: the vehicle, and the units that must react. None when no unit of the
 * DEFENDER is left in the Overrun Location able to react (D7.2), the broken ones (which "may neither attack in any way", A10.4) aside: the
 * window is then only the Defensive First Fire it continues.
 */
export function reactionCall(env: QueryEnv, at: string): { title: string; text: string } | null {
  const ovr = pendingOvr(env);
  if (!ovr) return null;
  if (!personnelAt(env, ovr.loc).some((p) => p.side !== ovr.side && !isBroken(p))) return null;
  const vehicle = name(env, env.state.pieces[ovr.vehicle]);
  const must = (ovr.must ?? []).filter((u) => !(ovr.rfBy ?? []).includes(u)).map((u) => name(env, env.state.pieces[u]));
  return {
    title: t('screen.ovrReaction.title', { at }),
    text: must.length ? t('screen.ovrReaction.textMust', { vehicle, units: must.join(', ') }) : t('screen.ovrReaction.text', { vehicle }),
  };
}

/** The note added to a CC Reaction Fire entry's hint when the unit crews a Fire Lane it would cancel (A9.223), or null. */
export function laneCancelNote(env: QueryEnv, unit: PieceId): string | null {
  const lanes = lanesCancelledByReaction(env, unit);
  return lanes.length ? t('screen.ovrReaction.cancelsLane', { lanes: lanes.join(', ') }) : null;
}
