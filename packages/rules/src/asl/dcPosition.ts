import type { PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { locOf, type LocId } from '../common/location';
import { pieceOf, smc } from '../sk1/status';
import { heightOf } from '../sk2/elevation';
import { inMotion, vehicle } from '../sk3/status';
import { isConcealed } from '../sk4/status';
import { aerialAf } from './mines';

/*
 * The full ASL DC Position DR (ASLRB A23.5, C7.346) and the DC X# for every user (A23.2), for every DC.
 *
 * The Starter Kit's DC Placement vs AFV DR (ASLSK Combat Charts p.3) stays as built in `sk3/infantryVsAfv.ts`: ≤ 8 the AF
 * of the aspect hit, 9–11 the CE crew, ≥ 12 Area Fire on the others; +2 Motion, +1 CX, +1 CE, +1 hull front, -1 hull rear,
 * -2 immobile. C7.346 adds, here:
 * - ≤ 5 "Optimally Positioned; Use Aerial AF": the Aerial AF of the AFV's worst AF, hull or turret, whatever the aspect hit
 *   and even through its front (C7.12 and its EX: a T-50's worst AF 3 gives Aerial AF 2). The hit location from the same
 *   dice still decides hull or turret for the rest (Immobilization, Shock: C7.5, C7.41) and the rear's Case A +1 stays
 *   (C7.21 "attacked by FT/DC/MOL in its armored rear Target Facing").
 * - "+2 Non-Stopped or Motion or concealed AFV Target": one +2 whichever applies; the Starter Kit's +2 Motion is the Motion
 *   part, so the Non-Stopped (moving in its MPh, C.8) and concealed parts add it only to an AFV not in Motion.
 * - "-2 Immobile or OT AFV target (each)": the Starter Kit's -2 immobile is the Immobile part; an Open-Topped AFV -2 more.
 * - "-2 Vehicle target is in Bypass in same hex as Placing/Throwing unit" (A23.61's EXC).
 * - "-1 or -2 Case B": C7.22 applied inversely, when the DC is Placed/Thrown from at least a one level elevation advantage
 *   (-2 vs an Open-Topped AFV, C7.22 "or by two if the AFV is Open Topped").
 * The Thrown DC's own terms (+2, +3 from a Motion conveyance, +1 in the AFPh) belong to the Thrown DC.
 *
 * A23.2 "Non-elite Personnel must use the captured SW X# penalty (21.11) to attack with a DC": the Starter Kit names a
 * non-elite MMC (SK1/SK4 4.3); full ASL puts it on a SMC too, which has no Class (A1.25; SW Chart, DC row: SMC "1E", note E),
 * as the FT's A22.3 penalty is read (`asl.ft.x-non-elite`).
 */

/** The Aerial AF of an AFV (ASLRB C7.12): the C7.11 table's value beneath its worst AF, hull or turret. */
export function aerialAfOf(env: QueryEnv, v: PieceId): number | null {
  const d = vehicle(env, pieceOf(env, v));
  if (!d) return null;
  const all = [d.af.hull.front, d.af.hull.side, d.af.hull.rear, d.af.turret.front, d.af.turret.side, d.af.turret.rear];
  return aerialAf(Math.min(...all));
}

/** Case B (C7.22): the DC comes from a Location at least one level higher than the AFV's. */
const elevationAdvantage = (env: QueryEnv, v: PieceId, from: LocId) => {
  const at = locOf(env.state, pieceOf(env, v));
  return !!at && heightOf(env, from) - heightOf(env, at) >= 1;
};

export const aslDcPositionModule: RuleModule = {
  id: 'asl.dcPosition',
  ref: 'ASLRB A23.2, A23.5, C7.346, C7.12, C7.22',
  summary: 'The full ASL DC Position DR (Aerial AF on 5 or less; Non-Stopped/concealed, OT, Bypass and Case B DRM) and the DC X# penalty for a SMC.',
  requires: ['sk1.fire'],
  install(r) {
    r.contribute({
      id: 'asl.dc.position.aerial',
      query: 'dc.position.aerialAf',
      ref: 'ASLRB C7.346, C7.12',
      apply: (v, { vehicle: id, final }, env) => (final <= 5 ? aerialAfOf(env, id) : v),
    });
    r.contribute({
      id: 'asl.dc.position.nonStopped',
      query: 'dc.position.drm',
      ref: 'ASLRB C7.346',
      label: '+2 Non-Stopped AFV (ASLRB C7.346)',
      when: ({ vehicle: id, moving }, env) => moving && !inMotion(pieceOf(env, id)),
      apply: (v) => v + 2,
    });
    r.contribute({
      id: 'asl.dc.position.concealed',
      query: 'dc.position.drm',
      ref: 'ASLRB C7.346',
      label: '+2 concealed AFV (ASLRB C7.346)',
      when: ({ vehicle: id, moving }, env) => !moving && !inMotion(pieceOf(env, id)) && isConcealed(pieceOf(env, id)),
      apply: (v) => v + 2,
    });
    r.contribute({
      id: 'asl.dc.position.ot',
      query: 'dc.position.drm',
      ref: 'ASLRB C7.346',
      label: '-2 Open-Topped AFV (ASLRB C7.346)',
      when: ({ vehicle: id }, env) => !!vehicle(env, pieceOf(env, id))?.openTopped,
      apply: (v) => v - 2,
    });
    r.contribute({
      id: 'asl.dc.position.bypass',
      query: 'dc.position.drm',
      ref: 'ASLRB C7.346, A23.61',
      label: '-2 AFV in Bypass in the same hex (ASLRB C7.346)',
      when: ({ sameHexBypass }) => sameHexBypass,
      apply: (v) => v - 2,
    });
    for (const ot of [false, true]) {
      r.contribute({
        id: ot ? 'asl.dc.position.caseB-ot' : 'asl.dc.position.caseB',
        query: 'dc.position.drm',
        ref: 'ASLRB C7.346, C7.22',
        label: `-${ot ? 2 : 1} Case B: Placed from an elevation advantage${ot ? ' vs an Open-Topped AFV' : ''} (ASLRB C7.346, C7.22)`,
        when: ({ vehicle: id, from }, env) => !!vehicle(env, pieceOf(env, id))?.openTopped === ot && elevationAdvantage(env, id, from),
        apply: (v) => v - (ot ? 2 : 1),
      });
    }
    r.contribute({
      id: 'asl.dc.x-smc',
      query: 'dc.userXPenalty',
      ref: 'ASLRB A23.2, A1.25; SW Chart note E',
      label: 'X# -2 SMC using a DC (ASLRB A23.2)',
      apply: (v, { user }, env) => (env.state.pieces[user] && smc(env, pieceOf(env, user)) ? Math.max(v, 2) : v),
    });
  },
};
