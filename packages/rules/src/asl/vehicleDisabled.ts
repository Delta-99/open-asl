import type { Ctx, Piece, PieceId, QueryEnv } from '@asl/engine';
import { swHeldBy } from '../common/pieces';
import { T, pieceOf, setTags } from '../sk1/status';
import { T3, vehicle, vehicleMgDefId } from '../sk3/status';
import { secondaryAamgDefId } from '../sk3/vehicles';

/*
 * Disabled counters on a vehicle's weapons (ASLRB D5.41 "Place the appropriate Disabled counter(s)", D10.5 "all its
 * scroungeable weapons are Disabled", D6.631 Removal): the lasting vehicle tag `wpnDisabled` lists (comma-separated) the weapons that
 * carry a Disabled counter (art DisMA, DisBMG, DisCMG, DisAAMG, DisRMG, DisSA). Marking one also sets the weapon's own
 * Disabled state the fire rules already read: `maDisabled` on the vehicle, `mgDisabled` on the vehicular MG piece.
 */

/** A vehicle weapon that takes a Disabled counter. */
export type VehicleWeaponKey = 'MA' | 'BMG' | 'CMG' | 'AAMG' | 'AAMG2' | 'RMG' | 'SA';
export const WPN_DISABLED = 'wpnDisabled';
const MG_OF: Partial<Record<VehicleWeaponKey, 'bmg' | 'cmg' | 'aamg' | 'rmg'>> = { BMG: 'bmg', CMG: 'cmg', AAMG: 'aamg', RMG: 'rmg' };

/** The Disabled counters on vehicle `p`. */
export const disabledWeapons = (p: Piece): VehicleWeaponKey[] => (typeof p.tags[WPN_DISABLED] === 'string' && p.tags[WPN_DISABLED] ? ((p.tags[WPN_DISABLED] as string).split(',') as VehicleWeaponKey[]) : []);
export const isWeaponDisabled = (p: Piece, key: VehicleWeaponKey) => disabledWeapons(p).includes(key);

/**
 * The weapon piece the vehicle holds for an MG key (its vehicular MG counter), if any. `AAMG2` is its (first) secondary AAMG
 * (ASLRB U.S. Multi-Applicable Vehicle Notes H, I), whose Disabled counter is a "DisAAMG" too.
 */
export function vehicleMgPiece(env: QueryEnv, v: Piece, key: VehicleWeaponKey): Piece | undefined {
  const d = vehicle(env, v);
  const defId = !d ? undefined : key === 'AAMG2' ? secondaryAamgDefId(d.id, 0) : MG_OF[key] ? vehicleMgDefId(d.id, MG_OF[key]!) : undefined;
  if (!defId) return undefined;
  return swHeldBy(env.state, v.id).find((w) => w.defId === defId);
}

/** Place a Disabled counter on `key` of vehicle `vid` (D5.41, D10.5); its weapon is then Disabled. */
export function markDisabled(ctx: Ctx, vid: PieceId, key: VehicleWeaponKey) {
  const v = pieceOf(ctx, vid);
  if (isWeaponDisabled(v, key)) return;
  setTags(ctx, vid, { [WPN_DISABLED]: [...disabledWeapons(v), key].sort().join(',') });
  if (key === 'MA') setTags(ctx, vid, { [T3.maDisabled]: true, [T.malf]: null });
  const mg = vehicleMgPiece(ctx, v, key);
  if (mg) setTags(ctx, mg.id, { [T3.mgDisabled]: true, [T.malf]: null });
}
