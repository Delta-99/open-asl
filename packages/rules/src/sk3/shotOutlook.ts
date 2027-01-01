import type { PieceId, QueryEnv, SideId } from '@asl/engine';
import type { FireMode } from '../sk1/fire';
import { withoutSecrets } from '../sk1/fire';
import { firstFireView, moveState, movingInfo } from '../sk1/movement';
import { ammoColumn, isSmokeAmmo } from '../sk2/ammo';
import { caseKPerUnit, chartThOutcome, shotContext, thCaseLabel, toHitNumber, type OrdnanceShot } from '../sk2/ordnance';
import { vehicle } from './status';
import { toKillNumbers } from './toKill';
import type { Facing } from './facing';

/**
 * What a shot would need, before it is fired: the To Hit number, the DRM the engine would apply
 * (hindrance apart, since the LOS is only traced when the shot is fired), the original DR a hit
 * needs, and against a vehicle the To Kill number with the target's Armor Factors (SK4 7.9). The
 * same reading serves the shot composer and any player's planning.
 */
export interface ShotOutlook {
  illegal: string | null;
  th: number | null;
  red: boolean;
  ch: number | null;
  drm: number;
  parts: string[];
  /** The original DR a hit needs (TH − DRM). */
  hitOn: number | null;
  caChange: number;
  /** The firer is a Non-Stopped or Motion vehicle: the lower die is added to the DR again (SK4 case 16). */
  nonStopped: boolean;
  /** A Vehicle Target Type shot: the To Kill number and the target's Armor Factors per aspect. */
  /** `drCount`: the To Kill DR a hit makes, the lowest used, when more than one (full ASL "4 TK DR", `ordnance.tkDrCount`). */
  tk?: { target: string; tk: number | null; hull: Record<Facing, number>; turret: Record<Facing, number>; turretType: string; wreck?: true; drCount?: number } | null;
  /**
   * On the Infantry or Area Target Type, the IFT column a hit attacks on with this ammunition (SK4 3.2.4, the To Hit
   * Chart's HE FP columns) and a Critical Hit's (6.1), so the player need not look them up; absent for Smoke and WP.
   */
  ift?: { fp: number; ch: number | null };
  /** What else the shot attacks (ASLRB B29.5: a roadblock, with the original DR that hits it). */
  also?: string[];
  /**
   * Full ASL: the Vehicle Target Type at a concealed target (a 5/8" "?" stack, real or Dummy; ASLRB C3.31, A12.2, A12.11):
   * what is beneath is not the firer's to know, so no To Kill is read; a real vehicle, a Gun and a Dummy read alike.
   */
  concealedTarget?: true;
  /** A Deliberate Immobilization attempt (full ASL, ASLRB C5.72): a hull hit Immobilizes, nothing else has an effect, no To Kill DR. */
  deliberateImmobilization?: true;
  /**
   * Full ASL: a "?" stands beside Known units in the target Location (ASLRB A12.13, A12.121 EX): the units beneath it are
   * hit only on an original DR at most this (Case K's +2, C6.2).
   */
  caseKHitOn?: number;
  /** Full ASL: the C3 Basic TH# and the C4 modifications that make `th` the Modified TH# (ASLRB C3.3, C4.5). */
  basic?: number;
  thMods?: string[];
  /**
   * Full ASL: what an Original 2 does when it needs a subsequent dr (ASLRB C3.6, C3.7): `improbable`, no Final DR can hit
   * (dr 1 CH, 2 turret, 3 hull); `lowestOnly`, only the Original 2 hits (CH on a dr 1, else a normal hit); `itt`, an
   * Original 2 short of a CH on the Infantry Target Type (CH on a dr of 1 or at most `half`).
   */
  originalTwo?: { kind: 'improbable' | 'lowestOnly' | 'itt'; half?: number };
}

export function shotOutlook(env: QueryEnv, shot: OrdnanceShot, mode: FireMode, side: SideId, moving?: PieceId[]): ShotOutlook {
  const illegal = env.query('ordnance.illegal', { shot, mode, side, ...(moving ? { moving } : {}) }, null);
  const none: ShotOutlook = { illegal, th: null, red: false, ch: null, drm: 0, parts: [], hitOn: null, caChange: 0, nonStopped: false };
  if (shot.targetType === 'IFE') return none;
  try {
    // Before the shot is declared nothing that needs the LOS is worked out (ASLRB A6.11, SK4 3.2.1).
    // At a moving stack the DRM of its move count as they will when it is fired (FFNAM, FFMO: SK4 To Hit case 19), so
    // the shot is read with the move the resolution reads (`movingInfo` of the stack's view in the target Location).
    const ms = moving ? moveState(env) : null;
    const view = ms ? firstFireView(env, ms, shot.target) : null;
    const opts = moving ? { moving, ...(view ? { movingInfo: movingInfo(env, view) } : {}) } : {};
    const sc = { ...shotContext(env, shot, mode, side, opts), hindrance: 0, losBlind: true };
    const thn = toHitNumber(env, sc);
    const drm = withoutSecrets(env.explain('ordnance.thDrm', sc, 0));
    // Case 16 shows as an extra on the dice: with a 1 and a 1 the extra is the lower die, 1.
    const nonStopped = env.query('ordnance.thExtra', { sc, dice: [1, 1] as [number, number] }, 0) > 0;
    const tv0 = sc.targetVehicle ? env.state.pieces[sc.targetVehicle] : undefined;
    // A vehicle the firing side cannot see (concealed, beneath a 5/8" "?") or a "?" standing in for one: nothing of it is read.
    const unseen = shot.targetType === 'VTT' && !!tv0 && env.query('concealment.fullAsl', {}, false) && (!vehicle(env, tv0) || !env.query('piece.visibleTo', { piece: tv0.id, viewer: side }, true));
    const tv = unseen ? undefined : tv0;
    const tvd = tv ? vehicle(env, tv) : null;
    const caseK = env.query('ordnance.caseK', { sc, targets: [] }, { present: false, units: [] });
    const tkn = tvd ? toKillNumbers(env, sc) : null;
    const drCount = tvd ? env.query('ordnance.tkDrCount', sc, 1) : 1;
    const also = env.query('ordnance.alsoAttacks', sc, []);
    // An Original 2 that waits on a subsequent dr (full ASL, ASLRB C3.6, C3.7): read with the dice 1-1.
    const final2 = thn ? 2 + drm.value + env.query('ordnance.thExtra', { sc, dice: [1, 1] as [number, number] }, 0) : 0;
    const two = thn ? env.query('ordnance.thOutcome', { sc, original: 2, final: final2, th: thn.th, ch: thn.ch }, chartThOutcome(sc, 2, final2, thn.th, thn.ch)) : null;
    const originalTwo = two?.needsDr && thn ? (final2 > thn.th ? { kind: 'improbable' as const } : shot.targetType === 'ITT' && !sc.def.latw ? { kind: 'itt' as const, half: Math.floor(thn.th / 2) } : { kind: 'lowestOnly' as const }) : null;
    const fp = (shot.targetType === 'ITT' || shot.targetType === 'ATT') && !isSmokeAmmo(sc.ammo) ? ammoColumn(env, sc.def, sc.ammo, shot.targetType, false) : null;
    return {
      illegal,
      th: thn?.th ?? null,
      red: thn?.red ?? false,
      ch: thn?.ch ?? null,
      drm: drm.value,
      parts: drm.trace.filter((t) => !t.suppressedBy && t.label).map((t) => thCaseLabel(env, sc, t.id, t.label!)),
      hitOn: thn ? thn.th - drm.value : null,
      caChange: sc.spines,
      nonStopped,
      ...(also.length ? { also } : {}),
      ...(fp !== null ? { ift: { fp, ch: ammoColumn(env, sc.def, sc.ammo, shot.targetType as 'ITT' | 'ATT', true) } } : {}),
      ...(shot.targetType === 'VTT' ? { tk: tvd && tkn ? { target: tvd.name, tk: tkn.tk, hull: tkn.hull, turret: tkn.turret, turretType: tvd.turret, ...(tv!.tags['wreck'] === true ? { wreck: true as const } : {}), ...(drCount > 1 ? { drCount } : {}) } : null } : {}),
      ...(unseen ? { concealedTarget: true as const } : {}),
      ...(shot.deliberateImmobilization ? { deliberateImmobilization: true as const } : {}),
      ...(caseK.present && thn && caseKPerUnit(shot.targetType, sc.ammo) ? { caseKHitOn: thn.th - drm.value - 2 } : {}),
      ...(thn?.basic !== undefined ? { basic: thn.basic, thMods: (thn.mods ?? []).map((m) => m.label) } : {}),
      ...(originalTwo ? { originalTwo } : {}),
    };
  } catch (e) {
    return { ...none, illegal: illegal ?? (e as Error).message };
  }
}
