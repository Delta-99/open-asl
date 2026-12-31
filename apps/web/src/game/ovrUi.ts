import type { Action, PieceId, QueryEnv } from '@asl/engine';
import { fmtFp, hexNamer, mpText, hexOfLoc, locOf, ovrDeclOptions, ovrPreview, ovrSeenAt, pendingOvr, pieceLabel, type MoveState, type OvrPreview } from '@asl/rules';
import { t } from '../i18n';
import { ruleCite } from './ruleCites';

/*
 * Full ASL vehicular Overrun on screen (ASLRB D7.1-D7.17):
 * - on the wheel of a hex the moving vehicle could enter, beside "Move into", one entry per way to overrun it: with every
 *   Passenger/Rider able to add its FP, the vehicle alone (when it has such PRC), with its FT only (D7.11, D7.15); each names
 *   the MP of the entry plus the Overrun's ¼ and the frozen FP, and is greyed with the engine's reason where it may not be
 *   made (Bounding First Fire already, Reverse, a Minimum Move, too few MP, an unknown "?" there);
 * - in Bypass, the same for the Bypass step (D7.13: only vehicles in Bypass there are attacked);
 * - on the moving vehicle's own hex, after an entry that showed no Known enemy unit (A12.41), "Overrun here" (`vmove.ovr`).
 */

/** A wheel entry: its label, hint and the action it runs (none when greyed). */
export interface VehicleOvrEntry {
  label: string;
  hint: string;
  disabled?: true;
  action?: Omit<Action, 'side' | 'decisionId'>;
}

const fpText = fmtFp;

/**
 * How the Overrun's FP is made up (ASLRB D7.11): the vehicle's base, its MG/IFE tripled and halved, the Passengers'/Riders'
 * own printed FP (never a SW they carry), or the FT alone.
 */
function fpBreakdown(p: OvrPreview, ftOnly: boolean): string {
  const f = p.fp;
  if (ftOnly) return t('game.ovr.fpFt', { fp: fpText(f.ft) });
  const parts = [
    ...(f.base ? [t('game.ovr.fpBase', { fp: fpText(f.base) })] : []),
    ...(f.mg ? [t('game.ovr.fpMg', { fp: fpText(f.mg) })] : []),
    ...(f.ife ? [t('game.ovr.fpIfe', { fp: fpText(f.ife) })] : []),
    ...(f.ft ? [t('game.ovr.fpFtPart', { fp: fpText(f.ft) })] : []),
    ...(f.prc ? [t('game.ovr.fpPrc', { fp: fpText(f.prc) })] : []),
  ];
  return t('game.ovr.fpBreakdown', { total: fpText(f.total), parts: parts.join(' + ') });
}

/** The units a side would see attacked, its PRC that add, how its FP is made up, for the hint. */
function hintOf(env: QueryEnv, p: OvrPreview, ftOnly: boolean, kind: 'step' | 'bypass' | 'here'): string {
  const name = (id: PieceId) => pieceLabel(env, env.state.pieces[id]);
  const targets = p.targets.length ? p.targets.map(name).join(', ') : t('game.ovr.targetsUnknown');
  // A unit still concealed (or a "?" that passed its PAATC) is attacked as Area Fire, at half FP (A12.13, A7.23).
  const area = kind === 'here' && !p.targets.length;
  const parts = [
    t(kind === 'bypass' ? 'game.ovr.hintBypass' : kind === 'here' ? 'game.ovr.hintHere' : 'game.ovr.hint', { targets }),
    fpBreakdown(p, ftOnly),
    ...(area ? [t('game.ovr.hintArea')] : []),
    ...(p.prc.length ? [t('game.ovr.hintPrc', { prc: p.prc.map(name).join(', ') })] : []),
    ...(ftOnly ? [t('game.ovr.hintFtOnly')] : []),
    t('game.ovr.hintAfter', { rule: ruleCite('vehicleOvr', true) }),
  ];
  return parts.join(' ');
}

/** The label of one way to overrun: with PRC, vehicle only, FT only, in Bypass, or in place. */
function labelOf(hex: string, decl: { prc?: PieceId[]; ftOnly?: true }, prcExist: boolean, mp: number, fp: number, kind: 'step' | 'bypass' | 'here'): string {
  const params = { hex, mp: mpText(mp), fp: fpText(fp) };
  if (decl.ftOnly) return t(kind === 'here' ? 'game.ovr.hereFtOnly' : 'game.ovr.ftOnly', params);
  if (prcExist && !decl.prc?.length) return t(kind === 'here' ? 'game.ovr.hereVehicleOnly' : kind === 'bypass' ? 'game.ovr.bypassVehicleOnly' : 'game.ovr.vehicleOnly', params);
  return t(kind === 'here' ? 'game.ovr.here' : kind === 'bypass' ? 'game.ovr.bypass' : 'game.ovr.overrun', params);
}

/**
 * The Overrun entries of the wheel of `hex` while a vehicle moves (`legal`: the mover's legal actions; `check`: the engine's
 * refusal of an action). Empty where there is nothing it could overrun there that its side may see.
 */
export function vehicleOvrEntries(env: QueryEnv, ms: MoveState, hex: string, legal: readonly Record<string, unknown>[], check: (a: Record<string, unknown>) => string | null): VehicleOvrEntry[] {
  if (!ms.vehicle || env.state.phase !== 'MPh') return [];
  const v = env.state.pieces[ms.units[0]!];
  if (!v) return [];
  const name = hexNamer(env)(hex);
  const seen = ovrSeenAt(env, v, hex);
  const out: VehicleOvrEntry[] = [];
  // In place, after an A12.41 entry (`vmove.ovr`).
  if (ms.hex === hexOfLoc(hex)) {
    const loc = locOf(env.state, v);
    if (!loc) return [];
    const options = ovrDeclOptions(env, v, loc);
    const prcExist = options.some((d) => !!d.prc?.length);
    const offered = legal.filter((a) => a['type'] === 'vmove.ovr');
    if (!offered.length && !(seen || pendingOvr(env))) return [];
    for (const decl of options) {
      const action = { type: 'vmove.ovr', ...(decl.prc ? { prc: decl.prc } : {}), ...(decl.ftOnly ? { ftOnly: true } : {}) };
      const why = check(action);
      const p = ovrPreview(env, ms, loc, decl);
      if (why || !p) {
        // One greyed entry is enough to say why.
        if (!out.length) out.push({ label: t('game.ovr.hereNone'), hint: why ?? t('game.ovr.noneHint'), disabled: true });
        continue;
      }
      out.push({ label: labelOf(name, decl, prcExist, p.mp, p.fp.total, 'here'), hint: hintOf(env, p, !!decl.ftOnly, 'here'), action });
    }
    return out;
  }
  const steps = legal.filter((a) => a['type'] === 'move.step' && a['to'] === hex && a['vovr']);
  const prcExist = steps.some((a) => !!(a['vovr'] as { prc?: PieceId[] }).prc?.length);
  for (const a of steps) {
    const decl = a['vovr'] as { prc?: PieceId[]; ftOnly?: true };
    const bypass = a['bypass'] as string[] | undefined;
    const p = ovrPreview(env, ms, hex, decl, bypass);
    const mp = env.query('move.stepCost', { ms, to: hex, ovr: true, ...(bypass ? { bypass } : {}) }, 0);
    const action = { type: 'move.step', to: hex, vovr: decl, ...(bypass ? { bypass } : {}) };
    out.push({ label: labelOf(name, decl, prcExist, mp, p?.fp.total ?? 0, bypass ? 'bypass' : 'step'), hint: p ? hintOf(env, p, !!decl.ftOnly, bypass ? 'bypass' : 'step') : '', action });
  }
  // Something its side sees there but no Overrun offered: one greyed entry with the engine's reason.
  if (!out.length && seen && legal.some((a) => a['type'] === 'move.step' && a['to'] === hex)) {
    const why = check({ type: 'move.step', to: hex, vovr: {} });
    if (why) out.push({ label: t('game.ovr.none', { hex: name }), hint: why, disabled: true });
  }
  return out;
}
