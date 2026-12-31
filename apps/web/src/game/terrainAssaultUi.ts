import type { Action, HexId, Piece, PieceId, QueryEnv, SideId } from '@asl/engine';
import { mpText, armoredAssaultCandidates, defOf, humanize, isTbWoods, isVehicleDef, isWreck, lateDoubleTimeIllegal, minefieldAt, moveState, pieceLabel, trailBreaks, woodsPartials, type VehicleDef } from '@asl/rules';
import type { TrailBreakHex } from '../board/BoardView';
import { t } from '../i18n';
import { ruleCite } from './ruleCites';

const isAfvPiece = (env: QueryEnv, p: Piece) => {
  const d = defOf(env, p);
  return isVehicleDef(d) && !(d as VehicleDef).unarmored;
};

/*
 * Full ASL vehicles in Chapter B terrain and Armored Assault in the client (ASLRB B13.421, B23.41, B24.121, B25.4, D9.31,
 * D9.5): the woods Trail Breaks drawn on the map, and the entries and notes those rules give the player.
 */

/** The woods hexes' Trail Breaks for the board (B13.421): rubble and minefield TBs are drawn with their own counters. */
export function woodsTrailBreaks(env: QueryEnv): TrailBreakHex[] {
  const partial = woodsPartials(env);
  const hexes = new Set([...Object.keys(trailBreaks(env)), ...Object.keys(partial)]);
  return [...hexes]
    .filter((hex) => isTbWoods(env, hex) && !minefieldAt(env, hex))
    .sort()
    .map((hex) => ({ hex, tbs: trailBreaks(env)[hex] ?? [], partial: (partial[hex] ?? []).map((p) => p.side) }));
}

/** A wheel entry: its label and hint, the action it sends, and why it is greyed (null: it is open). */
export interface AssaultEntry {
  label: string;
  hint: string;
  action: Action;
  disabled: string | null;
}

const name = (env: QueryEnv, id: PieceId) => (env.state.pieces[id] ? pieceLabel(env, env.state.pieces[id]!).replace(/^\S+ /, '') : id);

/**
 * Armored Assault on the wheel of a hex (ASLRB D9.31). With no stack moving: "Armored Assault with <AFV>" for each AFV of
 * the side there, greyed with the engine's reason (no unmoved Infantry beneath it, Early War Doctrine A25.212, the AFV may
 * not start), and the same declared with Double Time or with Assault Movement (A4.5, A4.61: the Infantry's own choice at the
 * start of their MPh). While it moves: the Infantry "stop here", "go on alone after the AFV" or "move on first, the AFV after
 * them" (D14.331 "or vice versa"), and "Double Time now" (A4.5 EXC; the D9.31 EX), greyed with the engine's reason.
 */
export function armoredAssaultEntries(env: QueryEnv, side: SideId | null, hex: HexId, check: (a: Action) => string | null): AssaultEntry[] {
  if (!side || env.state.phase !== 'MPh' || env.state.attacker !== side) return [];
  const ms = moveState(env);
  const cite = ruleCite('armoredAssault', true);
  if (ms) {
    const aa = ms.armoredAssault;
    if (!aa || !aa.units.length || aa.hex !== hex) return [];
    const units = [...aa.units];
    const who = units.map((u) => name(env, u)).join(', ');
    return [
      { label: t('screen.aa.stop', { units: who }), hint: t('screen.aa.stopHint', { rule: cite }), action: { type: 'move.armoredAssault.leave', units, wait: false } as unknown as unknown as Action, disabled: null },
      { label: t('screen.aa.split', { units: who }), hint: t('screen.aa.splitHint', { rule: cite }), action: { type: 'move.armoredAssault.leave', units, wait: true } as unknown as unknown as Action, disabled: null },
      { label: t('screen.aa.first', { units: who }), hint: t('screen.aa.firstHint', { rule: ruleCite('aaBreakOff', true) }), action: { type: 'move.armoredAssault.leave', units, wait: true, postpone: 'vehicles' } as unknown as unknown as Action, disabled: null },
      { label: t('screen.aa.doubleTimeNow', { units: who }), hint: t('screen.aa.doubleTimeNowHint', { rule: ruleCite('armoredAssault', true) }), action: { type: 'move.doubleTime', units } as unknown as Action, disabled: null },
    ].map((e) => {
      // Double Time is each unit's own: greyed with the first refusal among them (A4.5).
      const why = e.action.type === 'move.doubleTime' ? (units.map((u) => lateDoubleTimeIllegal(env, u)).find((w) => !!w) ?? check(e.action)) : check(e.action);
      return { ...e, disabled: humanize(env, why ?? '') || null };
    });
  }
  const out: AssaultEntry[] = [];
  for (const v of Object.values(env.state.pieces).filter((p) => p.side === side && p.loc.kind === 'hex' && p.loc.hex === hex && isAfvPiece(env, p) && !isWreck(p)).sort((a, b) => (a.id < b.id ? -1 : 1))) {
    const units = armoredAssaultCandidates(env, v.id).map((p) => p.id);
    const action = { type: 'move.armoredAssault', vehicle: v.id, units } as unknown as Action;
    const why = units.length ? check(action) : t('screen.aa.noInfantry');
    out.push({
      label: t('screen.aa.declare', { afv: name(env, v.id) }),
      hint: units.length ? t('screen.aa.declareHint', { units: units.map((u) => name(env, u)).join(', '), rule: cite }) : t('screen.aa.declareHintNone', { rule: cite }),
      action,
      disabled: why ? humanize(env, why) : null,
    });
    // The same move declared with Double Time or Assault Movement (A4.5, A4.61); greyed like the plain one when it is.
    for (const [mode, key] of [['doubleTime', 'declareDoubleTime'], ['assault', 'declareAssault']] as const) {
      const variant = { type: 'move.armoredAssault', vehicle: v.id, units, [mode]: true } as unknown as Action;
      const no = why ?? check(variant);
      out.push({ label: t(`screen.aa.${key}`, { afv: name(env, v.id) }), hint: t(`screen.aa.${key}Hint`, { rule: cite }), action: variant, disabled: no ? humanize(env, no) : null });
    }
  }
  return out;
}

/**
 * The move panel's line for the Infantry of an Armored Assault (ASLRB D9.31): the MF they have left of the cap that keeps the
 * AFV from going farther than they could, and who they are. Null when no Infantry move with the AFV.
 */
export function armoredAssaultMfLine(env: QueryEnv): string | null {
  const aa = moveState(env)?.armoredAssault;
  if (!aa || !aa.units.length) return null;
  return t('screen.aa.mfLeft', { left: mpText(Math.max(0, aa.cap - aa.capSpent)), cap: mpText(aa.cap), units: aa.units.map((u) => name(env, u)).join(', ') });
}
