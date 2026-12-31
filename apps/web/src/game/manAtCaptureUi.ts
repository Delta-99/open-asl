import type { Action, Decision, HexId, Piece, PieceId, QueryEnv, SideId } from '@asl/engine';
import { MAN_AT_CAPTURE_DECISION, pieceLabel, smc, type ManOffer } from '@asl/rules';
import { t } from '../i18n';

/**
 * Full ASL: manning a vehicle at the moment of its capture (ASLRB D5.42 "[EXC: CCPh; A21.2]", A21.21, A21.22). The captor's
 * Infantry in the vehicle's Location may enter it at once; the choice is made on the map, on the vehicle's stack: one wheel
 * entry per unit that may man it, one for all its SMC together, and "Leave it unmanned" (none when SMC alone took an
 * unarmed vehicle: one of them drives it, A21.21). Greyed entries carry the engine's reason.
 */
export interface ManAtCaptureEntry {
  label: string;
  hint: string;
  icon: string;
  action: Omit<Action, 'side' | 'decisionId'>;
}

const short = (env: QueryEnv, p: Piece | undefined) => pieceLabel(env, p).replace(/^\S+ /, '');
type OfferData = ManOffer & { units?: PieceId[] };

/** The vehicle hex of the open man-at-capture choice for `owner`, if any. */
function manAtCaptureHex(env: QueryEnv, d: Decision | null | undefined, owner: SideId | null): HexId | null {
  if (!d || d.kind !== MAN_AT_CAPTURE_DECISION || !owner || d.owner !== owner) return null;
  const v = env.state.pieces[(d.data as unknown as OfferData).vehicle];
  return v?.loc.kind === 'hex' ? (v.loc.hex as HexId) : null;
}

/** The wheel entries of the man-at-capture choice on the stack in `hex`. */
export function manAtCaptureEntries(env: QueryEnv, d: Decision | null | undefined, owner: SideId | null, hex: HexId): ManAtCaptureEntry[] {
  if (manAtCaptureHex(env, d, owner) !== hex) return [];
  const o = d!.data as unknown as OfferData;
  const v = env.state.pieces[o.vehicle];
  const units = (o.units ?? []).map((id) => env.state.pieces[id]).filter((p): p is Piece => !!p);
  const out: ManAtCaptureEntry[] = [];
  for (const u of units) {
    const isSmc = !!smc(env, u);
    out.push({
      label: t('screen.manAtCapture.man', { unit: short(env, u), vehicle: short(env, v) }),
      hint: t(o.must ? 'screen.manAtCapture.driveHint' : isSmc ? 'screen.crew.manSmcHint' : 'screen.manAtCapture.manHint'),
      icon: '⇱',
      action: { type: 'vehicle.manAtCapture', vehicle: o.vehicle, unit: u.id },
    });
  }
  const smcs = units.filter((u) => !!smc(env, u));
  if (smcs.length > 1)
    out.push({
      label: t('screen.crew.manSmcAll', { n: smcs.length, vehicle: short(env, v) }),
      hint: t('screen.crew.manSmcAllHint'),
      icon: '⇱',
      action: { type: 'vehicle.manAtCapture', vehicle: o.vehicle, unit: smcs[0]!.id, smc: smcs.slice(1).map((u) => u.id) },
    });
  out.push({ label: t('screen.manAtCapture.leave'), hint: t('screen.manAtCapture.leaveHint'), icon: '✖', action: { type: 'vehicle.manAtCapture', vehicle: o.vehicle } });
  return out;
}

/** The map mark of the man-at-capture choice: the captured vehicle's hex. */
export function manAtCaptureMarks(env: QueryEnv, d: Decision | null | undefined, owner: SideId | null): { hex: HexId; text: string }[] {
  const hex = manAtCaptureHex(env, d, owner);
  return hex ? [{ hex, text: t('screen.manAtCapture.mark') }] : [];
}
