import type { HexId, Piece, PieceId, QueryEnv, SideId } from '@asl/engine';
import type { FireMode } from '@asl/rules';
import { armorLeaderOf, defOf, fireGroupIllegal, fireMarker, halftrackFgAlVehicle, hexOf, isGoodOrder, mgDirectionIllegal, pieceLabel, swHeldBy, vehicle, vehicleBffAfphBar, vehicleCrewFireRefusal, vehicleMgOf } from '@asl/rules';
import { t } from '../i18n';
import { ruleCite } from './ruleCites';

/*
 * Full ASL Fire Groups with a vehicle's MGs (ASLRB D6.64, D6.65) on the fire wheel: for each friendly vehicle in the hex
 * with MGs ready to fire, "<vehicle> MGs with the units here" (a CE Carrier/armored halftrack's MGs and the Infantry on foot
 * in its Location) and "<vehicle> MGs with its Passengers" (any vehicle's, Q&A to D6.64), each also led by a leader who may
 * direct it: a leader on foot, a Passenger leader (with other Passengers only), the vehicle's Armor Leader (his halftrack's
 * FG with other units' FP). Each entry declares the group; the target is then clicked on the map. Greyed with the engine's
 * reason when the group could fire at no target.
 */

export interface HalftrackFgEntry {
  label: string;
  hint: string;
  disabled?: true;
  /** The firers and weapons to select. */
  ids: PieceId[];
  /** The leader directing, if any. */
  leader?: PieceId;
  /** The vehicle's Armor Leader directs (D3.44, D6.65). */
  armorLeader?: true;
}

const name = (env: QueryEnv, p: Piece | undefined) => pieceLabel(env, p).replace(/^\S+ /, '');
const swType = (env: QueryEnv, w: Piece) => (defOf(env, w) as { type?: string; vehicleFt?: unknown });
/** A unit's SW that fire on the IFT with it (no DC or FT: they fire alone). */
const firerSw = (env: QueryEnv, u: Piece) => swHeldBy(env.state, u.id).filter((w) => !w.tags['malf'] && !fireMarker(w) && swType(env, w).type !== 'DC' && swType(env, w).type !== 'FT').map((w) => w.id);
/** A vehicle's MGs ready to fire (no FT: it fires alone). */
const readyMgs = (env: QueryEnv, v: Piece) => swHeldBy(env.state, v.id).filter((w) => !!vehicleMgOf(env, w.id) && swType(env, w).vehicleFt === undefined && !w.tags['malf'] && !fireMarker(w)).map((w) => w.id);
const isLeader = (env: QueryEnv, p: Piece) => defOf(env, p).kind === 'leader';

/**
 * The wheel entries of `side`'s Fire Groups with vehicle MGs in `hex` in `mode` (full ASL only). In the AFPh a vehicle whose
 * PRC (or itself) fired Bounding First Fire fires nothing (ASLRB D3.3): its entries are greyed with that reason.
 */
export function halftrackFgEntries(env: QueryEnv, side: SideId, hex: HexId, mode?: FireMode): HalftrackFgEntry[] {
  const out: HalftrackFgEntry[] = [];
  const here = Object.values(env.state.pieces)
    .filter((p) => p.side === side && hexOf(env.state, p) === hex)
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  const foot = here.filter((p) => p.loc.kind === 'hex' && !vehicle(env, p) && isGoodOrder(env, p) && !fireMarker(p) && !isLeader(env, p) && defOf(env, p).kind !== 'gun' && defOf(env, p).kind !== 'sw');
  const footLeaders = here.filter((p) => p.loc.kind === 'hex' && isLeader(env, p) && isGoodOrder(env, p));
  const rule = ruleCite('halftrackFg', true);
  for (const v of here.filter((p) => p.loc.kind === 'hex' && !!vehicle(env, p) && !p.tags['wreck'])) {
    const mgs = readyMgs(env, v);
    if (!mgs.length) continue;
    const crew = vehicleCrewFireRefusal(v) ?? (mode ? vehicleBffAfphBar(env, v.id, mode) : null);
    const groups: { label: string; units: Piece[]; leaders: Piece[] }[] = [];
    if (foot.length) groups.push({ label: t('screen.halftrackFg.withUnits', { vehicle: name(env, v) }), units: foot, leaders: footLeaders });
    const pax = here.filter((p) => p.loc.kind === 'aboard' && p.loc.by === v.id && !p.loc.as && isGoodOrder(env, p) && !fireMarker(p));
    const paxUnits = pax.filter((p) => !isLeader(env, p));
    if (paxUnits.length) groups.push({ label: t('screen.halftrackFg.withPassengers', { vehicle: name(env, v) }), units: paxUnits, leaders: pax.filter((p) => isLeader(env, p)) });
    for (const g of groups) {
      const units = g.units.map((p) => p.id);
      const ids = [...units, ...g.units.flatMap((u) => firerSw(env, u)), ...mgs];
      const why = crew ?? fireGroupIllegal(env, { units, sw: mgs });
      out.push({ label: g.label, hint: why ?? t('screen.halftrackFg.hint', { rule }), ids, ...(why ? { disabled: true as const } : {}) });
      if (why) continue;
      for (const l of g.leaders) {
        const lWhy = mgDirectionIllegal(env, { units, sw: mgs, target: hex, directors: [l.id] });
        out.push({ label: t('screen.halftrackFg.ledBy', { group: g.label, leader: name(env, l) }), hint: lWhy ?? t('screen.halftrackFg.ledHint', { rule }), ids, leader: l.id, ...(lWhy ? { disabled: true as const } : {}) });
      }
      const al = armorLeaderOf(env, v.id);
      if (al && !al.quasi && halftrackFgAlVehicle(env, units, mgs)?.id === v.id)
        out.push({ label: t('screen.halftrackFg.armorLeader', { group: g.label, drm: al.drm }), hint: t('screen.halftrackFg.armorLeaderHint', { rule: ruleCite('halftrackFgAl', true) }), ids, armorLeader: true });
    }
  }
  return out;
}
