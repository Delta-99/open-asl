import type { Action, HexId, Piece, PieceId, QueryEnv, SideId } from '@asl/engine';
import type { FireDeclaration, FireMode } from '@asl/rules';
import { attackFp, buildAttack, defOf, directorsOf, hexOf, isGoodOrder, passengerRecoverIllegal, passengersOf, pieceLabel, prcBffDeclarations, prcFireRefusal, prcVehicleOf, swHeldBy, weaponsAboard } from '@asl/rules';
import { t } from '../i18n';
import { ruleCite } from './ruleCites';
import { ownFpForfeitBarred } from './fireSelection';

/*
 * Full ASL Passengers and Riders firing from their vehicle (ASLRB D6.1, D6.22, D6.64, D3.3) on the wheel: in a fire phase
 * (or Defensive First Fire) a "Passengers of …" / "Riders on …" entry per vehicle in the hex declares their fire as a stack of
 * its own, the target then clicked on the map; in the vehicle's MPh the clicked hex offers their Bounding First Fire there.
 * Each entry is greyed with the engine's reason.
 */

/** A wheel entry: its label, hint, and what it declares (the firers, or the action to run). */
export interface PrcFireEntry {
  label: string;
  hint: string;
  disabled?: true;
  ids?: PieceId[];
  action?: Omit<Action, 'side' | 'decisionId'>;
}

const name = (env: QueryEnv, p: Piece | undefined) => pieceLabel(env, p).replace(/^\S+ /, '');
const isRider = (p: Piece) => p.loc.kind === 'aboard' && p.loc.as === 'rider';

/** `side`'s PRC in `hex`, grouped by vehicle, Riders apart from Passengers. */
function prcGroups(env: QueryEnv, side: SideId, hex: HexId): { v: Piece; rider: boolean; units: Piece[] }[] {
  const groups = new Map<string, { v: Piece; rider: boolean; units: Piece[] }>();
  for (const p of Object.values(env.state.pieces).sort((a, b) => (a.id < b.id ? -1 : 1))) {
    if (p.side !== side) continue;
    const v = prcVehicleOf(env, p);
    if (!v || hexOf(env.state, v) !== hex) continue;
    const key = `${v.id}|${isRider(p)}`;
    const g = groups.get(key) ?? { v, rider: isRider(p), units: [] };
    g.units.push(p);
    groups.set(key, g);
  }
  return [...groups.values()];
}

/**
 * The fire-phase entries of `side`'s Passengers/Riders in `hex` for `mode`: each vehicle's PRC that may fire, with the SW
 * they may fire, as one declaration; greyed with the first unit's reason when none may.
 */
export function prcFireEntries(env: QueryEnv, side: SideId, hex: HexId, mode: FireMode): PrcFireEntry[] {
  const out: PrcFireEntry[] = [];
  for (const g of prcGroups(env, side, hex)) {
    const label = t(g.rider ? 'screen.prcFire.riders' : 'screen.prcFire.passengers', { vehicle: name(env, g.v) });
    // A BU halftrack's Passengers are offered when some firer is high enough above them to fire back at (A6.5, D6.61).
    const any = { anyTarget: true as const };
    const ready = g.units.filter((u) => isGoodOrder(env, u) && !prcFireRefusal(env, u.id, mode, undefined, any));
    const ids = ready.flatMap((u) => [u.id, ...swHeldBy(env.state, u.id).filter((w) => !w.tags['malf'] && (defOf(env, w) as { type?: string }).type !== 'DC' && !prcFireRefusal(env, u.id, mode, w.id, any)).map((w) => w.id)]);
    // A hero Rider who has used a SW this phase (his AFV's AAMG) has forfeited his own FP in it (A15.23).
    const forfeit = ids.length ? ownFpForfeitBarred(env, ids) : null;
    if (forfeit) {
      out.push({ label, hint: forfeit, disabled: true });
      continue;
    }
    if (!ids.length) {
      const why = g.units.map((u) => (isGoodOrder(env, u) ? prcFireRefusal(env, u.id, mode, undefined, any) : t('screen.prcFire.notGoodOrder', { unit: name(env, u) }))).find((x) => !!x);
      out.push({ label, hint: why ?? t('screen.prcFire.none'), disabled: true });
      continue;
    }
    out.push({ label, hint: t('screen.prcFire.hint', { rule: ruleCite('prcFire', true) }), ids });
  }
  return out;
}

/**
 * The FP of the moving vehicle's PRC firing `decl` as Bounding First Fire now: halved as Mounted Fire on a Rider or truck
 * Passenger, and again once the vehicle has expended MP (D6.22, D6.63, D3.3); an armored halftrack's Passengers unhalved
 * before it moves.
 */
function bffFp(env: QueryEnv, decl: FireDeclaration): string {
  const side = env.state.attacker;
  try {
    return String(attackFp(env, buildAttack(env, decl, 'bounding', side)));
  } catch {
    return '?';
  }
}

/** In the MPh, the moving vehicle's PRC firing Bounding First Fire at `hex` (D3.3): one entry per declaration offered. */
export function prcBffEntries(env: QueryEnv, hex: HexId): PrcFireEntry[] {
  const decls = prcBffDeclarations(env).filter((d) => d.target.split(':')[0] === hex);
  return decls.map((decl) => {
    const firers = decl.units.map((id) => name(env, env.state.pieces[id]));
    const sw = decl.sw.map((id) => name(env, env.state.pieces[id]));
    // A declaration led by a Passenger leader names him: it reads like the unled one otherwise.
    const leaders = directorsOf(decl).map((id) => name(env, env.state.pieces[id]));
    const label = leaders.length ? t('screen.prcFire.bffLed', { firers: [...firers, ...sw].join(', '), leader: leaders.join(', ') }) : t('screen.prcFire.bff', { firers: [...firers, ...sw].join(', ') });
    return { label, hint: t('screen.prcFire.bffHint', { fp: bffFp(env, decl), rule: ruleCite('prcFire', true) }), action: { type: 'prc.bff', decl } };
  });
}

/**
 * The MPh entries for the Passengers of vehicle `v` to Recover a SW lying in it (ASLRB D6.31, A4.44): one per Passenger
 * and weapon, greyed with the engine's reason.
 */
export function passengerRecoverEntries(env: QueryEnv, v: Piece): PrcFireEntry[] {
  const out: PrcFireEntry[] = [];
  const weapons = weaponsAboard(env, v.id);
  if (!weapons.length) return out;
  for (const p of passengersOf(env, v.id))
    for (const w of weapons) {
      const why = passengerRecoverIllegal(env, p.id, w.id);
      out.push({
        label: t('screen.prcFire.recover', { unit: name(env, p), sw: name(env, w) }),
        hint: why ?? t('screen.prcFire.recoverHint', { rule: ruleCite('passengerRecover', true) }),
        ...(why ? { disabled: true as const } : {}),
        action: { type: 'passenger.recover', unit: p.id, sw: w.id },
      });
    }
  return out;
}

/**
 * The German Infantry among `units` (a hex's stack, its Passengers listed with their vehicle) that may be offered a
 * Panzerfaust, each once: units on foot and, in full ASL, Passengers (ASLRB D6.1, C13.8); never a Rider (D6.22: Riders may
 * not use SW) or a SMC manning a vehicle as its crew (A21.22).
 */
export function pfFirersHere(env: QueryEnv, units: readonly Piece[], side: SideId, fullAsl: boolean): Piece[] {
  const seen = new Set<PieceId>();
  return units.filter((p) => {
    if (seen.has(p.id) || p.side !== side) return false;
    seen.add(p.id);
    if (p.loc.kind === 'aboard' && (!fullAsl || p.loc.as !== undefined)) return false;
    const d = defOf(env, p);
    return d.kind !== 'vehicle' && ['squad', 'hs', 'crew', 'leader'].includes(d.kind) && d.nationality === 'ge';
  });
}
